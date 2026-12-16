/**
 * Vòng giao bài, nộp bài, chấm chữa, nộp lại của Schooli (anh chốt: Schooli giữ phần này).
 *
 * - Mỗi lần nộp là một "lần làm" không sửa được nữa; nộp lại tạo lần mới, lịch sử giữ nguyên.
 * - GV chấm: nét bút đỏ trên ảnh bài, điểm theo tiêu chí (hoặc tự chấm câu khách quan), nhận xét,
 *   rồi bấm Đạt hoặc Làm lại. Hết lượt mà chưa đạt thì khoá; GV mở thêm lượt được.
 * - Điểm đạt, số lần làm, nộp muộn, tiêu chí lấy từ cờ "anh quyết" lúc giao, rồi chốt vào bài.
 */
import type { ExamQuestion } from './exam'
import { rubricMax, type BusinessFlags, type Criterion } from './flags'
import type { Actor } from './types'

export type AssignmentSource = 'session' | 'homework'

export interface Assignment {
  id: string
  classId: string
  sessionId: string | null
  source: AssignmentSource
  title: string
  instructions: string
  questions: ExamQuestion[]
  createdAt: string
  createdBy: string
  dueAt: string | null
  passScore: number
  maxAttempts: number
  allowLate: boolean
  rubric: Criterion[]
  studentIds: string[]
  /** Lượt làm thêm GV mở cho từng em. */
  extraAttempts: Record<string, number>
}

/** Nét bút đỏ, toạ độ chuẩn hoá 0..1 theo khung ảnh để ảnh to nhỏ thế nào cũng khớp. */
export interface RedMark { points: number[] }

export interface Review {
  at: string
  by: string
  /** Nét chữa theo từng ảnh (khoá là mã ảnh). */
  marks: Record<string, RedMark[]>
  scores: Record<string, number>
  objective: ObjectiveScore | null
  total: number
  comment: string
  decision: 'pass' | 'redo'
}

export interface Attempt {
  no: number
  submittedAt: string
  late: boolean
  /** Trả lời từng câu: trắc nghiệm là số thứ tự lựa chọn ("0".."3"), đúng sai là chuỗi Đ/S ("DSDS"), trả lời ngắn là chữ. */
  answers: Record<string, string>
  text: string
  photoIds: string[]
  review: Review | null
}

export interface Submission {
  id: string
  assignmentId: string
  studentId: string
  attempts: Attempt[]
}

export type SubmissionStatus = 'todo' | 'overdue' | 'closed' | 'waiting' | 'redo' | 'locked' | 'passed'

export const STATUS_LABEL: Record<SubmissionStatus, string> = {
  todo: 'Chưa nộp',
  overdue: 'Quá hạn, chưa nộp',
  closed: 'Hết hạn',
  waiting: 'Chờ chấm',
  redo: 'Cần làm lại',
  locked: 'Hết lượt',
  passed: 'Đạt',
}

export type Result<T> = { ok: true; value: T } | { ok: false; error: string }
const fail = <T>(error: string): Result<T> => ({ ok: false, error })

export interface NewAssignmentInput {
  id: string
  classId: string
  sessionId: string | null
  source: AssignmentSource
  title: string
  instructions: string
  questions: ExamQuestion[]
  dueAt: string | null
  passScore?: number
  maxAttempts?: number
  studentIds: string[]
}

export function createAssignment(input: NewAssignmentInput, actor: Actor, flags: BusinessFlags, now: Date): Result<Assignment> {
  if (actor.role !== 'teacher') return fail('Chỉ giáo viên giao bài.')
  const title = input.title.trim()
  if (!title) return fail('Bài cần có tên.')
  if (title.length > 200) return fail('Tên bài dài quá 200 ký tự.')
  if (!input.instructions.trim() && input.questions.length === 0) return fail('Bài cần có đề hoặc lời dặn.')
  if (input.studentIds.length === 0) return fail('Chưa chọn học sinh nhận bài.')
  const passScore = input.passScore ?? flags.defaultPassScore
  const maxAttempts = input.maxAttempts ?? flags.defaultMaxAttempts
  if (passScore < 5 || passScore > 8) return fail('Điểm đạt trong khoảng 5 đến 8.')
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1 || maxAttempts > 3) return fail('Số lần làm từ 1 đến 3.')
  if (input.source === 'homework' && !input.dueAt) return fail('Bài về nhà cần có hạn nộp.')
  if (input.dueAt && Date.parse(input.dueAt) <= now.getTime()) return fail('Hạn nộp phải sau lúc này.')
  return {
    ok: true,
    value: {
      id: input.id,
      classId: input.classId,
      sessionId: input.sessionId,
      source: input.source,
      title,
      instructions: input.instructions.trim(),
      questions: input.questions,
      createdAt: now.toISOString(),
      createdBy: actor.id,
      dueAt: input.dueAt,
      passScore,
      maxAttempts,
      allowLate: flags.allowLateSubmission,
      rubric: flags.rubric.map((c) => ({ ...c })),
      studentIds: [...input.studentIds],
      extraAttempts: {},
    },
  }
}

export function attemptsAllowed(a: Assignment, studentId: string): number {
  return a.maxAttempts + (a.extraAttempts[studentId] ?? 0)
}

export function statusOf(a: Assignment, sub: Submission | undefined, now: Date): SubmissionStatus {
  const attempts = sub?.attempts ?? []
  const last = attempts[attempts.length - 1]
  if (!last) {
    if (a.dueAt && Date.parse(a.dueAt) < now.getTime()) return a.allowLate ? 'overdue' : 'closed'
    return 'todo'
  }
  if (!last.review) return 'waiting'
  if (last.review.decision === 'pass') return 'passed'
  return attempts.length >= attemptsAllowed(a, sub!.studentId) ? 'locked' : 'redo'
}

export interface AttemptInput { answers: Record<string, string>; text: string; photoIds: string[] }

export function submitAttempt(a: Assignment, sub: Submission | undefined, actor: Actor, input: AttemptInput, now: Date, newId: () => string): Result<Submission> {
  if (actor.role !== 'student' || !a.studentIds.includes(actor.id)) return fail('Em không có trong danh sách nhận bài này.')
  if (sub && sub.studentId !== actor.id) return fail('Không nộp thay bạn khác được.')
  const st = statusOf(a, sub, now)
  if (st === 'waiting') return fail('Bài đang chờ cô chấm, em chưa nộp lại được.')
  if (st === 'passed') return fail('Bài đã đạt rồi.')
  if (st === 'locked') return fail('Em đã dùng hết lượt làm. Cô có thể mở thêm lượt.')
  if (st === 'closed') return fail('Đã hết hạn nộp.')
  const text = input.text.trim()
  const answered = Object.values(input.answers).some((v) => v.trim() !== '')
  if (!text && !answered && input.photoIds.length === 0) return fail('Em chưa làm gì để nộp.')
  if (text.length > 5000) return fail('Bài viết dài quá 5000 ký tự.')
  if (input.photoIds.length > 6) return fail('Tối đa 6 ảnh mỗi lần nộp.')
  const base: Submission = sub ?? { id: newId(), assignmentId: a.id, studentId: actor.id, attempts: [] }
  const attempt: Attempt = {
    no: base.attempts.length + 1,
    submittedAt: now.toISOString(),
    late: !!a.dueAt && Date.parse(a.dueAt) < now.getTime(),
    answers: { ...input.answers },
    text,
    photoIds: [...input.photoIds],
    review: null,
  }
  return { ok: true, value: { ...base, attempts: [...base.attempts, attempt] } }
}

/* ---------- Tự chấm câu khách quan ---------- */

export interface ObjectiveScore {
  earned: number
  max: number
  perQuestion: Record<string, { earned: number; max: number }>
}

/** Đúng sai 4 ý theo cách tính của đề thi mới: đúng 1 ý 0,1; 2 ý 0,25; 3 ý 0,5; 4 ý 1 điểm. */
export function tfPoints(rightCount: number): number {
  return [0, 0.1, 0.25, 0.5, 1][Math.max(0, Math.min(4, rightCount))]
}

/** So đáp án trả lời ngắn: bỏ khoảng trắng, coi dấu phẩy và dấu chấm thập phân như nhau. */
export function sameShortAnswer(given: string, expected: string): boolean {
  const norm = (s: string) => s.replace(/\$/g, '').replace(/\s+/g, '').replace(',', '.').toLowerCase()
  const g = norm(given)
  const e = norm(expected)
  if (!g) return false
  if (g === e) return true
  const gn = Number(g)
  const en = Number(e)
  return Number.isFinite(gn) && Number.isFinite(en) && Math.abs(gn - en) < 1e-9
}

/** Chấm phần khách quan; trả null nếu bài không có câu khách quan. Câu tự luận không tính ở đây. */
export function scoreObjective(questions: ExamQuestion[], answers: Record<string, string>): ObjectiveScore | null {
  const per: Record<string, { earned: number; max: number }> = {}
  let earned = 0
  let max = 0
  for (const q of questions) {
    const given = answers[q.id] ?? ''
    let e = 0
    if (q.type === 'mc') {
      const idx = Number(given)
      e = given !== '' && q.choices[idx]?.correct ? 1 : 0
    } else if (q.type === 'tf') {
      const right = q.choices.filter((c, i) => (given[i] === 'D' ? true : given[i] === 'S' ? false : null) === c.correct).length
      e = tfPoints(right)
    } else if (q.type === 'short') {
      e = q.answer && sameShortAnswer(given, q.answer) ? 1 : 0
    } else continue
    per[q.id] = { earned: e, max: 1 }
    earned += e
    max += 1
  }
  return max === 0 ? null : { earned: Math.round(earned * 100) / 100, max, perQuestion: per }
}

/** Bài chỉ gồm câu khách quan (trắc nghiệm, đúng sai, trả lời ngắn) thì gợi ý điểm được ngay. */
export function isObjectiveOnly(a: Assignment): boolean {
  return a.questions.length > 0 && a.questions.every((q) => q.type !== 'essay')
}

/** Gợi ý điểm thang 10 cho lần làm: bài toàn khách quan thì quy đổi tự chấm; còn lại để GV chấm theo tiêu chí. */
export function suggestTotal(a: Assignment, attempt: Attempt, autoScore: boolean): number | null {
  if (!autoScore || !isObjectiveOnly(a)) return null
  const obj = scoreObjective(a.questions, attempt.answers)
  return obj ? Math.round((obj.earned / obj.max) * 100) / 10 : null
}

export interface ReviewInput {
  marks: Record<string, RedMark[]>
  scores: Record<string, number>
  /** Điểm tổng GV chốt (thang 10). Bỏ trống thì lấy tổng điểm tiêu chí. */
  total?: number
  comment: string
  decision: 'pass' | 'redo'
}

export function reviewAttempt(a: Assignment, sub: Submission, actor: Actor, input: ReviewInput, now: Date): Result<Submission> {
  if (actor.role !== 'teacher') return fail('Chỉ giáo viên chấm bài.')
  const last = sub.attempts[sub.attempts.length - 1]
  if (!last) return fail('Chưa có bài nộp.')
  if (last.review) return fail('Lần nộp này đã chấm rồi.')
  for (const c of a.rubric) {
    const v = input.scores[c.id]
    if (v !== undefined && (!Number.isFinite(v) || v < 0 || v > c.max)) return fail(`Điểm "${c.label}" phải từ 0 đến ${c.max}.`)
  }
  const rubricSum = a.rubric.reduce((s, c) => s + (input.scores[c.id] ?? 0), 0)
  const total = input.total ?? rubricSum
  if (!Number.isFinite(total) || total < 0 || total > 10) return fail('Điểm tổng phải từ 0 đến 10.')
  if (rubricMax(a.rubric) !== 10 && input.total === undefined) return fail('Tiêu chí chưa cộng đủ 10, cô nhập điểm tổng.')
  if (input.comment.length > 2000) return fail('Nhận xét dài quá 2000 ký tự.')
  const review: Review = {
    at: now.toISOString(),
    by: actor.id,
    marks: input.marks,
    scores: { ...input.scores },
    objective: scoreObjective(a.questions, last.answers),
    total: Math.round(total * 10) / 10,
    comment: input.comment.trim(),
    decision: input.decision,
  }
  const attempts = [...sub.attempts.slice(0, -1), { ...last, review }]
  return { ok: true, value: { ...sub, attempts } }
}

/** GV mở thêm một lượt cho em đã hết lượt. */
export function grantExtraAttempt(a: Assignment, actor: Actor, studentId: string): Result<Assignment> {
  if (actor.role !== 'teacher') return fail('Chỉ giáo viên mở thêm lượt.')
  if (!a.studentIds.includes(studentId)) return fail('Học sinh không nhận bài này.')
  const cur = a.extraAttempts[studentId] ?? 0
  if (cur >= 3) return fail('Đã mở thêm 3 lượt, cô xem lại cách giao bài nhé.')
  return { ok: true, value: { ...a, extraAttempts: { ...a.extraAttempts, [studentId]: cur + 1 } } }
}

/** Gợi ý quyết định theo điểm đạt; GV vẫn là người bấm. */
export function suggestDecision(a: Assignment, total: number): 'pass' | 'redo' {
  return total >= a.passScore ? 'pass' : 'redo'
}

/** Bản bài HS được xem: giấu đáp án và lời giải tới khi bài đã đạt hoặc hết lượt. */
export function questionsForStudent(a: Assignment, status: SubmissionStatus): ExamQuestion[] {
  if (status === 'passed' || status === 'locked') return a.questions
  return a.questions.map((q) => ({ ...q, choices: q.choices.map((c) => ({ ...c, correct: false })), answer: null, solution: null }))
}
