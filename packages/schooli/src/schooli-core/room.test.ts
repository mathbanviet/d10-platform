import { describe, expect, it } from 'vitest'
import type { ExamItem, StrokeItem } from './board'
import { parseExTest, SAMPLE_EXAM } from './exam'
import { sessionsForDay, STUDENTS, TEACHER } from './fixtures'
import { DEFAULT_FLAGS } from './flags'
import { applyRoomOp, createRoom, minutesPresent, viewFor, type RoomOp, type RoomState } from './room'
import { buildReport } from './report'
import type { Actor } from './types'

const day = new Date('2026-12-11T00:00:00+07:00')
const session = sessionsForDay(day, 3)[0]
const t = (min: number) => new Date(Date.parse(session.startsAt) + min * 60000)
const gv: Actor = { id: TEACHER.id, role: 'teacher' }
const [hs1, hs2] = STUDENTS.slice(0, 2).map((s): Actor => ({ id: s.id, role: 'student' }))
const outsider: Actor = { id: STUDENTS[5].id, role: 'student' }
const PAGE = `${session.id}_p1`

function run(s: RoomState, actor: Actor, op: RoomOp, at = t(0)): RoomState {
  const r = applyRoomOp(s, actor, op, at)
  if (!r.ok) throw new Error(r.error)
  return r.state
}
function err(s: RoomState, actor: Actor, op: RoomOp, at = t(0)): string {
  const r = applyRoomOp(s, actor, op, at)
  if (r.ok) throw new Error('lẽ ra bị chặn')
  return r.error
}
const stroke = (id: string, by: string): StrokeItem => ({ id, by, kind: 'stroke', color: 'ink', width: 3, points: [1, 1, 20, 20] })

function liveRoom(): RoomState {
  let s = createRoom(session, t(-5))
  s = run(s, gv, { t: 'start' }, t(-2))
  s = run(s, hs1, { t: 'join' }, t(0))
  s = run(s, hs2, { t: 'join' }, t(1))
  return s
}

describe('mở phòng và vào phòng', () => {
  it('HS không vào được khi GV chưa mở', () => {
    expect(err(createRoom(session, t(0)), hs1, { t: 'join' })).toMatch(/chưa mở phòng/)
  })
  it('HS không mở được phòng', () => {
    expect(err(createRoom(session, t(0)), hs1, { t: 'start' })).toMatch(/Chỉ giáo viên/)
  })
  it('người ngoài danh sách bị chặn', () => {
    expect(err(liveRoom(), outsider, { t: 'join' })).toMatch(/không có tên/)
  })
})

describe('trao bút là quyền thật', () => {
  it('HS chưa được trao bút thì không viết được lên bảng', () => {
    expect(err(liveRoom(), hs1, { t: 'board', op: { t: 'add', pageId: PAGE, item: stroke('a', hs1.id) } })).toMatch(/chưa được trao bút/)
  })

  it('HS cầm bút viết được nét của mình, không xoá được nét GV hay bạn', () => {
    let s = liveRoom()
    s = run(s, gv, { t: 'board', op: { t: 'add', pageId: PAGE, item: stroke('g1', gv.id) } })
    s = run(s, gv, { t: 'givePen', studentId: hs1.id })
    s = run(s, hs1, { t: 'board', op: { t: 'add', pageId: PAGE, item: stroke('h1', hs1.id) } })
    expect(s.board.pages[0].items.map((i) => i.id)).toEqual(['g1', 'h1'])
    expect(err(s, hs1, { t: 'board', op: { t: 'remove', pageId: PAGE, ids: ['g1'] } })).toMatch(/chính mình/)
    expect(err(s, hs1, { t: 'board', op: { t: 'add', pageId: PAGE, item: stroke('h2', hs2.id) } })).toMatch(/tên người viết/)
    expect(err(s, hs2, { t: 'board', op: { t: 'add', pageId: PAGE, item: stroke('h3', hs2.id) } })).toMatch(/chưa được trao bút/)
    s = run(s, hs1, { t: 'board', op: { t: 'remove', pageId: PAGE, ids: ['h1'] } })
    expect(s.board.pages[0].items.map((i) => i.id)).toEqual(['g1'])
  })

  it('HS cầm bút không thêm trang, không đổi giấy, không thêm đề', () => {
    let s = run(liveRoom(), gv, { t: 'givePen', studentId: hs1.id })
    expect(err(s, hs1, { t: 'board', op: { t: 'setPaper', pageId: PAGE, paper: 'blank' } })).toMatch(/Chỉ giáo viên/)
    const exam: ExamItem = { id: 'e', by: hs1.id, kind: 'exam', x: 0, y: 0, w: 500, title: 'Đề', questions: [], revealed: [] }
    expect(err(s, hs1, { t: 'board', op: { t: 'add', pageId: PAGE, item: exam } })).toMatch(/chỉ thêm được/)
    s = run(s, gv, { t: 'board', op: { t: 'addPage', page: { id: 'p2', paper: 'grid', background: null, items: [] }, index: 1 } })
    expect(err(s, hs1, { t: 'board', op: { t: 'add', pageId: 'p2', item: stroke('x', hs1.id) } })).toMatch(/trang cô đang giảng/)
  })

  it('tắt cờ cho xoá thì HS không xoá được cả nét của mình', () => {
    let s = run(liveRoom(), gv, { t: 'givePen', studentId: hs1.id })
    s = run(s, hs1, { t: 'board', op: { t: 'add', pageId: PAGE, item: stroke('h1', hs1.id) } })
    const r = applyRoomOp(s, hs1, { t: 'board', op: { t: 'remove', pageId: PAGE, ids: ['h1'] } }, t(2), { ...DEFAULT_FLAGS, penHolderCanEraseOwn: false })
    expect(r.ok).toBe(false)
  })

  it('không trao bút cho em chưa vào phòng; em rời phòng thì mất bút và hạ tay', () => {
    let s = createRoom(session, t(0))
    s = run(s, gv, { t: 'start' })
    expect(err(s, gv, { t: 'givePen', studentId: hs1.id })).toMatch(/chưa vào phòng/)
    s = run(s, hs1, { t: 'join' })
    s = run(s, hs1, { t: 'raiseHand' })
    s = run(s, gv, { t: 'givePen', studentId: hs1.id })
    expect(s.hands).toEqual([])
    s = run(s, hs1, { t: 'raiseHand' })
    s = run(s, hs1, { t: 'leave' })
    expect(s.penHolder).toBeNull()
    expect(s.hands).toEqual([])
  })
})

describe('vở của em và quyền xem', () => {
  it('HS chỉ thấy vở mình; GV thấy hết; chiếu vở thì cả lớp thấy vở đó', () => {
    let s = liveRoom()
    const nbPage = s.notebooks[hs1.id].pages[0].id
    s = run(s, hs1, { t: 'notebook', op: { t: 'add', pageId: nbPage, item: stroke('n1', hs1.id) } })
    expect(Object.keys(viewFor(s, hs2).notebooks)).toEqual([hs2.id])
    expect(Object.keys(viewFor(s, gv).notebooks).length).toBe(3)
    s = run(s, gv, { t: 'spotlight', studentId: hs1.id })
    expect(Object.keys(viewFor(s, hs2).notebooks).sort()).toEqual([hs1.id, hs2.id].sort())
  })

  it('GV chữa bút đỏ vào vở, không xoá được bài của em', () => {
    let s = liveRoom()
    const nbPage = s.notebooks[hs1.id].pages[0].id
    s = run(s, hs1, { t: 'notebook', op: { t: 'add', pageId: nbPage, item: stroke('n1', hs1.id) } })
    s = run(s, gv, { t: 'notebookFor', studentId: hs1.id, op: { t: 'add', pageId: nbPage, item: { ...stroke('r1', gv.id), color: 'red' } } })
    expect(s.notebooks[hs1.id].pages[0].items).toHaveLength(2)
    expect(err(s, gv, { t: 'notebookFor', studentId: hs1.id, op: { t: 'remove', pageId: nbPage, ids: ['n1'] } })).toMatch(/không xoá bài em/)
  })

  it('HS không thấy đáp án đề cho tới khi GV bấm hiện', () => {
    let s = liveRoom()
    const questions = parseExTest(SAMPLE_EXAM).questions
    const exam: ExamItem = { id: 'de', by: gv.id, kind: 'exam', x: 40, y: 40, w: 700, title: 'Luyện tập', questions, revealed: [] }
    s = run(s, gv, { t: 'board', op: { t: 'add', pageId: PAGE, item: exam } })
    const hsView = () => viewFor(s, hs1).board.pages[0].items[0] as ExamItem
    expect(hsView().questions[0].choices.some((c) => c.correct)).toBe(false)
    expect(hsView().questions[0].solution).toBeNull()
    s = run(s, gv, { t: 'board', op: { t: 'update', pageId: PAGE, id: 'de', patch: { revealed: ['q1'] } } })
    expect(hsView().questions[0].choices[1].correct).toBe(true)
    expect(hsView().questions[1].solution).toBeNull()
    /* GV vẫn thấy đủ */
    expect((viewFor(s, gv).board.pages[0].items[0] as ExamItem).questions[1].solution).not.toBeNull()
  })
})

describe('bài giao nhanh trong buổi', () => {
  it('HS trả lời câu đang mở, không trả lời câu đã đóng, không thấy câu của bạn', () => {
    let s = run(liveRoom(), gv, { t: 'quickTask', id: 'q1', prompt: 'Tính Δ của x² - 5x + 6 = 0' })
    s = run(s, hs1, { t: 'answerQuickTask', taskId: 'q1', text: 'Δ = 1', assetId: null })
    s = run(s, hs2, { t: 'answerQuickTask', taskId: 'q1', text: 'Δ = 25 - 24 = 1', assetId: null })
    expect(Object.keys(viewFor(s, hs1).quickTasks[0].answers)).toEqual([hs1.id])
    s = run(s, gv, { t: 'quickTask', id: 'q2', prompt: 'Tìm hai nghiệm' })
    expect(s.quickTasks[0].closedAt).not.toBeNull()
    expect(err(s, hs1, { t: 'answerQuickTask', taskId: 'q1', text: 'sửa', assetId: null })).toMatch(/đã đóng/)
  })
})

describe('kết thúc buổi và gợi ý điểm danh', () => {
  it('tính phút có mặt qua nhiều lần vào ra', () => {
    expect(minutesPresent([
      { t: 'join', at: t(0).toISOString() }, { t: 'leave', at: t(10).toISOString() },
      { t: 'join', at: t(20).toISOString() }, { t: 'leave', at: t(50).toISOString() },
    ], t(90))).toBe(40)
  })

  it('gợi ý Có mặt / Muộn / Vắng; chỉ là gợi ý', () => {
    let s = createRoom(session, t(-5))
    s = run(s, gv, { t: 'start' }, t(-2))
    s = run(s, hs1, { t: 'join' }, t(1))
    s = run(s, hs2, { t: 'join' }, t(25))
    s = run(s, gv, { t: 'end' }, t(90))
    expect(s.phase).toBe('ended')
    const rep = buildReport(s, session, DEFAULT_FLAGS, t(90), 'Lớp làm tốt phần đồ thị')
    expect(rep.attendance.map((a) => a.suggestion)).toEqual(['present', 'late', 'absent'])
    expect(rep.attendance[2].reason).toBe('Không vào phòng.')
    expect(rep.teacherNote).toBe('Lớp làm tốt phần đồ thị')
  })

  it('sau khi kết thúc thì không ai thao tác được nữa', () => {
    const s = run(liveRoom(), gv, { t: 'end' }, t(90))
    expect(err(s, gv, { t: 'gotoPage', pageId: PAGE })).toMatch(/đã kết thúc/)
    expect(s.quickTasks.every((q) => q.closedAt)).toBe(true)
  })
})

describe('soạn bảng trước giờ học', () => {
  it('GV viết bảng khi phòng còn chờ; HS chưa vào, chưa viết được', () => {
    let s = createRoom(session, t(-30))
    s = run(s, gv, { t: 'board', op: { t: 'add', pageId: PAGE, item: stroke('n1', gv.id) } }, t(-20))
    expect(s.phase).toBe('waiting')
    expect(s.board.pages[0].items).toHaveLength(1)
    expect(err(s, hs1, { t: 'join' }, t(-10))).toContain('chưa mở phòng')
    expect(err(s, hs1, { t: 'board', op: { t: 'add', pageId: PAGE, item: stroke('n2', hs1.id) } }, t(-10))).toBe('Phòng chưa mở.')
    s = run(s, gv, { t: 'start' }, t(0))
    expect(s.board.pages[0].items).toHaveLength(1)
  })
})
