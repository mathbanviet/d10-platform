/**
 * Trạng thái một phòng học trực tuyến (một buổi) và luật quyền của nó.
 *
 * Mọi thay đổi đi qua applyRoomOp(trạng thái, người làm, lệnh). Hàm này vừa áp lệnh vừa kiểm quyền,
 * nên "trao bút cho HS" là quyền thật chứ không chỉ là nút ẩn hiện. Ở bản chạy thử, hàm chạy ngay trong
 * trình duyệt; bản thật phải chạy ở máy chủ (đây là phần cần anh duyệt theo AGENTS.md: auth, quyền).
 *
 * viewFor(trạng thái, người xem) cắt bớt những gì người đó không được thấy: HS không thấy vở và bài
 * của bạn, không thấy đáp án đề khi GV chưa bấm hiện.
 */
import { applyBoardOp, findItem, newDoc, parseDoc, type BoardDoc, type BoardItem, type BoardOp, type ExamItem, type Paper } from './board'
import { hideAnswers } from './exam'
import { validateQuiz } from './quiz'
import { DEFAULT_FLAGS, type BusinessFlags } from './flags'
import type { Actor, ClassSession } from './types'

export type Phase = 'waiting' | 'live' | 'ended'

export interface PresenceEvent { t: 'join' | 'leave'; at: string }

export interface HandUp { studentId: string; at: string }

export interface QuickAnswer {
  text: string
  assetId: string | null
  at: string
  /** Câu trắc nghiệm: chỉ số lựa chọn theo thứ tự gốc (không phải thứ tự đã đảo trên máy em). */
  choice?: number | null
}

/** Phần trắc nghiệm của câu hỏi nhanh. Đáp án chỉ GV thấy cho đến khi bấm hiện. */
export interface QuickQuiz {
  choices: string[]
  /** null trong bản gửi cho HS khi chưa hiện đáp án. */
  correct: number | null
  shuffle: boolean
  revealed: boolean
  sourceLabel: string
}

/** Bài giao nhanh trong buổi: GV đặt câu hỏi, HS trả lời ngay trong vở hoặc chụp ảnh, GV xem ở lưới. */
export interface QuickTask {
  id: string
  prompt: string
  createdAt: string
  closedAt: string | null
  answers: Record<string, QuickAnswer>
  /** Có khi là câu trắc nghiệm; không có là câu trả lời tự do (gõ hoặc chụp ảnh). */
  quiz?: QuickQuiz | null
}

export interface RoomState {
  sessionId: string
  phase: Phase
  startedAt: string | null
  endedAt: string | null
  teacherId: string
  studentIds: string[]
  board: BoardDoc
  /** Trang GV đang giảng. Máy HS luôn đi theo trang này. */
  currentPageId: string
  /** HS đang được trao bút, hoặc null. Mỗi lúc chỉ một em. */
  penHolder: string | null
  hands: HandUp[]
  presence: Record<string, PresenceEvent[]>
  /** Vở của em: mỗi HS một bảng riêng, chỉ HS đó và GV xem được. */
  notebooks: Record<string, BoardDoc>
  quickTasks: QuickTask[]
  /** GV đang chiếu vở của em nào lên bảng chung (đã hỏi ý HS bằng cách bấm "Chiếu vở"), hoặc null. */
  spotlight: string | null
}

export type RoomOp =
  | { t: 'start' }
  | { t: 'join' }
  | { t: 'leave' }
  | { t: 'board'; op: BoardOp }
  | { t: 'gotoPage'; pageId: string }
  | { t: 'givePen'; studentId: string | null }
  | { t: 'raiseHand' }
  | { t: 'lowerHand'; studentId: string }
  | { t: 'notebook'; op: BoardOp }
  | { t: 'notebookFor'; studentId: string; op: BoardOp }
  | { t: 'spotlight'; studentId: string | null }
  | { t: 'quickTask'; id: string; prompt: string; quiz?: { choices: string[]; correct: number; shuffle: boolean; sourceLabel: string } }
  | { t: 'answerQuickTask'; taskId: string; text: string; assetId: string | null; choice?: number }
  | { t: 'revealQuickTask'; taskId: string }
  /** Mở lại bảng từ tệp buổi đã xuất (hoặc nháp trên máy). Chỉ khi đang soạn trước giờ, HS chưa vào. */
  | { t: 'loadBoard'; doc: BoardDoc }
  | { t: 'closeQuickTask'; taskId: string }
  | { t: 'end' }

export type RoomResult = { ok: true; state: RoomState } | { ok: false; error: string }

export function createRoom(session: ClassSession, now: Date, paper: Paper = 'grid'): RoomState {
  const notebooks: Record<string, BoardDoc> = {}
  for (const sid of session.studentIds) notebooks[sid] = newDoc(`vo_${session.id}_${sid}`, `vo_${sid}_p1`, now, 'grid')
  return {
    sessionId: session.id,
    phase: 'waiting',
    startedAt: null,
    endedAt: null,
    teacherId: session.teacherId,
    studentIds: [...session.studentIds],
    board: newDoc(`bang_${session.id}`, `${session.id}_p1`, now, paper),
    currentPageId: `${session.id}_p1`,
    penHolder: null,
    hands: [],
    presence: {},
    notebooks,
    quickTasks: [],
    spotlight: null,
  }
}

const deny = (error: string): RoomResult => ({ ok: false, error })
const ok = (state: RoomState): RoomResult => ({ ok: true, state })

export function isTeacher(s: RoomState, a: Actor): boolean {
  return a.role === 'teacher' && a.id === s.teacherId
}
export function isStudent(s: RoomState, a: Actor): boolean {
  return a.role === 'student' && s.studentIds.includes(a.id)
}
export function isPresent(s: RoomState, personId: string): boolean {
  const ev = s.presence[personId]
  return !!ev && ev.length > 0 && ev[ev.length - 1].t === 'join'
}

/** Loại đối tượng HS cầm bút được thêm lên bảng chung. Đề, hình động, đồ thị, ảnh là việc của GV. */
const STUDENT_KINDS = new Set<BoardItem['kind']>(['stroke', 'shape', 'text', 'formula'])

/**
 * Kiểm một lệnh bảng của HS đang cầm bút. Trả về câu lỗi tiếng Việt, hoặc null nếu được phép.
 * Luật: chỉ trên trang GV đang giảng; chỉ thêm nét, hình, chữ, công thức mang tên chính mình;
 * chỉ sửa / xoá đối tượng của chính mình (và chỉ khi anh cho xoá); không đổi trang, giấy, nền.
 */
export function checkPenHolderOp(s: RoomState, actorId: string, op: BoardOp, flags: BusinessFlags): string | null {
  if (op.t === 'addPage' || op.t === 'removePage' || op.t === 'setPaper' || op.t === 'setBackground') {
    return 'Chỉ giáo viên được thêm trang, đổi giấy hay đặt PDF nền.'
  }
  if (op.pageId !== s.currentPageId) return 'Em chỉ viết được trên trang cô đang giảng.'
  switch (op.t) {
    case 'add':
      if (op.item.by !== actorId) return 'Đối tượng phải mang tên người viết.'
      if (!STUDENT_KINDS.has(op.item.kind)) return 'Em chỉ thêm được nét bút, hình, chữ và công thức.'
      return null
    case 'insert':
      if (!op.entries.every((e) => e.item.by === actorId && STUDENT_KINDS.has(e.item.kind))) return 'Em chỉ khôi phục được nét của chính mình.'
      return null
    case 'remove': {
      if (!flags.penHolderCanEraseOwn) return 'Lớp này chưa cho học sinh xoá trên bảng.'
      const page = s.board.pages.find((p) => p.id === op.pageId)
      const mine = op.ids.every((id) => page?.items.find((i) => i.id === id)?.by === actorId)
      return mine ? null : 'Em chỉ xoá được nét của chính mình.'
    }
    case 'update': {
      const item = findItem(s.board, op.pageId, op.id)
      if (!item) return 'Không thấy đối tượng.'
      if (item.kind === 'geo' && flags.studentCanDragGeometry) return null
      if (item.by !== actorId) return 'Em chỉ sửa được nét của chính mình.'
      return null
    }
  }
}

/** HS chỉ thêm nét, hình, chữ, công thức vào vở; không đặt PDF nền hay thêm đề. */
function checkNotebookOp(op: BoardOp, actorId: string): string | null {
  if (op.t === 'setBackground') return 'Vở chưa nhận PDF nền.'
  if (op.t === 'add' && (op.item.by !== actorId || !STUDENT_KINDS.has(op.item.kind))) return 'Vở chỉ nhận nét bút, hình, chữ và công thức.'
  if (op.t === 'insert' && !op.entries.every((e) => e.item.by === actorId)) return 'Không khôi phục được nét này.'
  return null
}

function addPresence(s: RoomState, personId: string, t: 'join' | 'leave', at: string): RoomState {
  const ev = s.presence[personId] ?? []
  const last = ev[ev.length - 1]
  if (t === 'join' && last?.t === 'join') return s
  if (t === 'leave' && (!last || last.t === 'leave')) return s
  return { ...s, presence: { ...s.presence, [personId]: [...ev, { t, at }] } }
}

export function applyRoomOp(
  s: RoomState,
  actor: Actor,
  op: RoomOp,
  now: Date,
  flags: BusinessFlags = DEFAULT_FLAGS,
): RoomResult {
  const at = now.toISOString()
  const teacher = isTeacher(s, actor)
  const student = isStudent(s, actor)
  if (!teacher && !student) return deny('Bạn không có tên trong buổi học này.')
  if (s.phase === 'ended' && op.t !== 'leave') return deny('Buổi học đã kết thúc.')

  switch (op.t) {
    case 'start':
      if (!teacher) return deny('Chỉ giáo viên mở phòng.')
      if (s.phase !== 'waiting') return deny('Phòng đã mở rồi.')
      return ok(addPresence({ ...s, phase: 'live', startedAt: at }, actor.id, 'join', at))

    case 'join':
      if (student && s.phase === 'waiting') return deny('Cô chưa mở phòng, em chờ chút nhé.')
      return ok(addPresence(s, actor.id, 'join', at))

    case 'leave': {
      let next = addPresence(s, actor.id, 'leave', at)
      if (next.penHolder === actor.id) next = { ...next, penHolder: null }
      next = { ...next, hands: next.hands.filter((h) => h.studentId !== actor.id) }
      return ok(next)
    }

    case 'board': {
      /* GV soạn bảng trước giờ học khi phòng còn ở trạng thái chờ; HS chỉ viết khi phòng đã mở. */
      if (s.phase !== 'live' && !(teacher && s.phase === 'waiting')) return deny('Phòng chưa mở.')
      if (!teacher) {
        if (s.penHolder !== actor.id) return deny('Em chưa được trao bút.')
        const why = checkPenHolderOp(s, actor.id, op.op, flags)
        if (why) return deny(why)
      }
      const board = applyBoardOp(s.board, op.op, now)
      if (board === s.board) return deny('Lệnh không áp được lên bảng.')
      let next: RoomState = { ...s, board }
      /* Xoá trang đang giảng thì chuyển sang trang gần nhất. */
      if (!board.pages.some((p) => p.id === s.currentPageId)) {
        const idx = Math.max(0, s.board.pages.findIndex((p) => p.id === s.currentPageId) - 1)
        next = { ...next, currentPageId: board.pages[Math.min(idx, board.pages.length - 1)].id }
      }
      return ok(next)
    }

    case 'gotoPage':
      if (!teacher) return deny('Chỉ giáo viên chuyển trang.')
      if (!s.board.pages.some((p) => p.id === op.pageId)) return deny('Không có trang này.')
      return ok({ ...s, currentPageId: op.pageId })

    case 'givePen':
      if (!teacher) return deny('Chỉ giáo viên trao bút.')
      if (op.studentId !== null) {
        if (!s.studentIds.includes(op.studentId)) return deny('Học sinh không có trong buổi.')
        if (!isPresent(s, op.studentId)) return deny('Em này chưa vào phòng.')
      }
      return ok({ ...s, penHolder: op.studentId, hands: op.studentId ? s.hands.filter((h) => h.studentId !== op.studentId) : s.hands })

    case 'raiseHand':
      if (!student) return deny('Chỉ học sinh giơ tay.')
      if (s.phase !== 'live') return deny('Phòng chưa mở.')
      if (s.hands.some((h) => h.studentId === actor.id)) return ok(s)
      return ok({ ...s, hands: [...s.hands, { studentId: actor.id, at }] })

    case 'lowerHand':
      if (!teacher && actor.id !== op.studentId) return deny('Em chỉ hạ tay của mình.')
      return ok({ ...s, hands: s.hands.filter((h) => h.studentId !== op.studentId) })

    case 'notebook': {
      if (!student) return deny('Vở của em chỉ dành cho học sinh.')
      const why = checkNotebookOp(op.op, actor.id)
      if (why) return deny(why)
      const cur = s.notebooks[actor.id]
      if (!cur) return deny('Chưa có vở.')
      const nb = applyBoardOp(cur, op.op, now)
      if (nb === cur) return deny('Lệnh không áp được lên vở.')
      return ok({ ...s, notebooks: { ...s.notebooks, [actor.id]: nb } })
    }

    case 'notebookFor': {
      /* GV chữa ngay vào vở của em (thường là bút đỏ). Chỉ thêm, sửa, xoá nét của GV. */
      if (!teacher) return deny('Chỉ giáo viên chữa vào vở học sinh.')
      const cur = s.notebooks[op.studentId]
      if (!cur) return deny('Chưa có vở.')
      const o = op.op
      if (o.t === 'add' && o.item.by !== actor.id) return deny('Nét chữa phải mang tên giáo viên.')
      if (o.t === 'remove') {
        const page = cur.pages.find((p) => p.id === o.pageId)
        if (!o.ids.every((id) => page?.items.find((i) => i.id === id)?.by === actor.id)) return deny('Cô chỉ xoá nét chữa của cô, không xoá bài em.')
      }
      if (o.t === 'update' && findItem(cur, o.pageId, o.id)?.by !== actor.id) return deny('Cô chỉ sửa nét chữa của cô.')
      if (o.t === 'addPage' || o.t === 'removePage' || o.t === 'setPaper' || o.t === 'setBackground') return deny('Không đổi trang vở của học sinh.')
      const nb = applyBoardOp(cur, o, now)
      if (nb === cur) return deny('Lệnh không áp được lên vở.')
      return ok({ ...s, notebooks: { ...s.notebooks, [op.studentId]: nb } })
    }

    case 'spotlight':
      if (!teacher) return deny('Chỉ giáo viên chiếu vở lên bảng.')
      if (op.studentId !== null && !s.studentIds.includes(op.studentId)) return deny('Học sinh không có trong buổi.')
      return ok({ ...s, spotlight: op.studentId })

    case 'quickTask': {
      if (!teacher) return deny('Chỉ giáo viên giao bài.')
      const prompt = op.prompt.trim()
      if (!prompt) return deny('Chưa có nội dung câu hỏi.')
      if (prompt.length > 1000) return deny('Câu hỏi dài quá 1000 ký tự.')
      if (s.quickTasks.some((q) => q.id === op.id)) return ok(s)
      let quiz: QuickQuiz | null = null
      if (op.quiz) {
        const bad = validateQuiz({ prompt, choices: op.quiz.choices, correct: op.quiz.correct })
        if (bad) return deny(bad)
        quiz = { choices: op.quiz.choices.map((c) => c.trim()), correct: op.quiz.correct, shuffle: !!op.quiz.shuffle, revealed: false, sourceLabel: op.quiz.sourceLabel.slice(0, 200) }
      }
      /* Giao câu mới thì đóng câu đang mở: mỗi lúc một câu cho cả lớp. */
      const tasks = s.quickTasks.map((q) => (q.closedAt ? q : { ...q, closedAt: at }))
      return ok({ ...s, quickTasks: [...tasks, { id: op.id, prompt, createdAt: at, closedAt: null, answers: {}, quiz }] })
    }

    case 'answerQuickTask': {
      if (!student) return deny('Chỉ học sinh trả lời.')
      const task = s.quickTasks.find((q) => q.id === op.taskId)
      if (!task) return deny('Không có câu hỏi này.')
      if (task.closedAt) return deny('Cô đã đóng câu hỏi này.')
      const text = op.text.trim()
      if (text.length > 2000) return deny('Câu trả lời dài quá 2000 ký tự.')
      let choice: number | null = null
      if (task.quiz) {
        if (task.quiz.revealed) return deny('Cô đã hiện đáp án, không đổi lựa chọn được nữa.')
        if (typeof op.choice !== 'number' || !Number.isInteger(op.choice) || op.choice < 0 || op.choice >= task.quiz.choices.length) return deny('Em chưa chọn đáp án.')
        choice = op.choice
      } else if (!text && !op.assetId) return deny('Em chưa viết câu trả lời.')
      const answers = { ...task.answers, [actor.id]: { text, assetId: op.assetId, at, choice } }
      return ok({ ...s, quickTasks: s.quickTasks.map((q) => (q.id === task.id ? { ...q, answers } : q)) })
    }

    case 'loadBoard': {
      if (!teacher) return deny('Chỉ giáo viên mở bảng từ tệp.')
      if (s.phase !== 'waiting') return deny('Chỉ mở bảng từ tệp khi đang soạn trước giờ, để không thay bảng lúc HS đang học.')
      const doc = parseDoc(op.doc)
      if (!doc || !doc.pages.length) return deny('Tệp bảng không hợp lệ.')
      const board: BoardDoc = { ...doc, id: s.board.id, rev: s.board.rev + 1, updatedAt: at }
      return ok({ ...s, board, currentPageId: board.pages[0].id })
    }

    case 'revealQuickTask': {
      if (!teacher) return deny('Chỉ giáo viên hiện đáp án.')
      const task = s.quickTasks.find((q) => q.id === op.taskId)
      if (!task?.quiz) return deny('Câu này không có đáp án để hiện.')
      if (task.quiz.revealed) return ok(s)
      return ok({ ...s, quickTasks: s.quickTasks.map((q) => (q.id === task.id ? { ...q, quiz: { ...task.quiz!, revealed: true } } : q)) })
    }

    case 'closeQuickTask': {
      if (!teacher) return deny('Chỉ giáo viên đóng câu hỏi.')
      const task = s.quickTasks.find((q) => q.id === op.taskId)
      if (!task || task.closedAt) return ok(s)
      return ok({ ...s, quickTasks: s.quickTasks.map((q) => (q.id === task.id ? { ...q, closedAt: at } : q)) })
    }

    case 'end': {
      if (!teacher) return deny('Chỉ giáo viên kết thúc buổi.')
      if (s.phase !== 'live') return deny('Phòng chưa mở.')
      let next: RoomState = { ...s, phase: 'ended', endedAt: at, penHolder: null, hands: [], spotlight: null }
      for (const pid of Object.keys(next.presence)) next = addPresence(next, pid, 'leave', at)
      next = { ...next, quickTasks: next.quickTasks.map((q) => (q.closedAt ? q : { ...q, closedAt: at })) }
      return ok(next)
    }
  }
}

/** Bản đề HS thấy: câu chưa được bấm hiện thì giấu đáp án và lời giải. */
function redactBoard(doc: BoardDoc): BoardDoc {
  let touched = false
  const pages = doc.pages.map((p) => {
    if (!p.items.some((i) => i.kind === 'exam')) return p
    touched = true
    return {
      ...p,
      items: p.items.map((i) => {
        if (i.kind !== 'exam') return i
        const ex = i as ExamItem
        return { ...ex, questions: ex.questions.map((q) => (ex.revealed.includes(q.id) ? q : hideAnswers(q))) }
      }),
    }
  })
  return touched ? { ...doc, pages } : doc
}

/**
 * Phần trạng thái người xem được nhận. GV thấy tất cả. HS thấy bảng chung (đã giấu đáp án chưa hiện),
 * vở của mình (và vở bạn chỉ khi GV đang chiếu vở đó), câu trả lời của mình.
 */
export function viewFor(s: RoomState, viewer: Actor): RoomState {
  if (isTeacher(s, viewer)) return s
  const notebooks: Record<string, BoardDoc> = {}
  if (s.notebooks[viewer.id]) notebooks[viewer.id] = s.notebooks[viewer.id]
  if (s.spotlight && s.notebooks[s.spotlight]) notebooks[s.spotlight] = s.notebooks[s.spotlight]
  return {
    ...s,
    board: redactBoard(s.board),
    notebooks,
    quickTasks: s.quickTasks.map((q) => ({
      ...q,
      answers: q.answers[viewer.id] ? { [viewer.id]: q.answers[viewer.id] } : {},
      quiz: q.quiz ? { ...q.quiz, correct: q.quiz.revealed ? q.quiz.correct : null } : q.quiz,
    })),
  }
}

/** Số phút có mặt (cộng các đoạn vào - ra), tính tới `until`. */
export function minutesPresent(events: PresenceEvent[], until: Date): number {
  let ms = 0
  let open: number | null = null
  for (const e of events) {
    const t = Date.parse(e.at)
    if (e.t === 'join' && open === null) open = t
    if (e.t === 'leave' && open !== null) {
      ms += t - open
      open = null
    }
  }
  if (open !== null) ms += until.getTime() - open
  return Math.max(0, Math.round(ms / 60000))
}
