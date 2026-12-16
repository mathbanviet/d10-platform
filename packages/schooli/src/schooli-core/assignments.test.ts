import { describe, expect, it } from 'vitest'
import {
  createAssignment, grantExtraAttempt, questionsForStudent, reviewAttempt, sameShortAnswer, scoreObjective, statusOf,
  submitAttempt, suggestDecision, suggestTotal, tfPoints, type Assignment, type Submission,
} from './assignments'
import { emptyState, reduce, type AppState } from './app'
import { parseExTest, SAMPLE_EXAM } from './exam'
import { sessionsForDay, STUDENTS, TEACHER } from './fixtures'
import { DEFAULT_FLAGS, normalizeFlags } from './flags'
import type { Actor } from './types'

const now = new Date('2026-12-11T13:00:00Z')
const later = (h: number) => new Date(now.getTime() + h * 3600000)
const gv: Actor = { id: TEACHER.id, role: 'teacher' }
const hs: Actor = { id: STUDENTS[0].id, role: 'student' }
const hs2: Actor = { id: STUDENTS[1].id, role: 'student' }
let n = 0
const id = () => `id${++n}`

function homework(over: Partial<Parameters<typeof createAssignment>[0]> = {}): Assignment {
  const r = createAssignment({
    id: 'bt1', classId: 'lop', sessionId: null, source: 'homework', title: 'Bài về nhà: đồ thị',
    instructions: 'Làm vào vở, chụp ảnh nộp.', questions: [], dueAt: later(24).toISOString(),
    studentIds: [hs.id, hs2.id], ...over,
  }, gv, DEFAULT_FLAGS, now)
  if (!r.ok) throw new Error(r.error)
  return r.value
}
function submit(a: Assignment, sub: Submission | undefined, at = later(1), who = hs): Submission {
  const r = submitAttempt(a, sub, who, { answers: {}, text: '', photoIds: ['anh1'] }, at, id)
  if (!r.ok) throw new Error(r.error)
  return r.value
}
function review(a: Assignment, sub: Submission, decision: 'pass' | 'redo', total?: number): Submission {
  const r = reviewAttempt(a, sub, gv, { marks: {}, scores: { ketqua: 2, lapluan: 2, trinhbay: 1 }, total, comment: 'Xem lại bước 2', decision }, later(2))
  if (!r.ok) throw new Error(r.error)
  return r.value
}

describe('giao bài', () => {
  it('lấy điểm đạt, số lần, tiêu chí từ cờ anh quyết', () => {
    const a = homework()
    expect(a.passScore).toBe(6)
    expect(a.maxAttempts).toBe(2)
    expect(a.rubric.map((c) => c.max)).toEqual([4, 4, 2])
  })
  it('chặn điểm đạt ngoài 5 đến 8, số lần ngoài 1 đến 3, bài về nhà thiếu hạn', () => {
    const base = { id: 'x', classId: 'l', sessionId: null, source: 'homework' as const, title: 'B', instructions: 'L', questions: [], studentIds: [hs.id] }
    expect(createAssignment({ ...base, dueAt: later(5).toISOString(), passScore: 9 }, gv, DEFAULT_FLAGS, now).ok).toBe(false)
    expect(createAssignment({ ...base, dueAt: later(5).toISOString(), maxAttempts: 4 }, gv, DEFAULT_FLAGS, now).ok).toBe(false)
    expect(createAssignment({ ...base, dueAt: null }, gv, DEFAULT_FLAGS, now).ok).toBe(false)
    expect(createAssignment({ ...base, dueAt: later(-1).toISOString() }, gv, DEFAULT_FLAGS, now).ok).toBe(false)
    expect(createAssignment({ ...base, dueAt: later(5).toISOString() }, hs, DEFAULT_FLAGS, now).ok).toBe(false)
  })
})

describe('vòng nộp, chấm, nộp lại', () => {
  it('đi đủ vòng: nộp → chờ chấm → làm lại → nộp lần 2 → đạt; lịch sử giữ nguyên', () => {
    const a = homework()
    let sub = submit(a, undefined)
    expect(statusOf(a, sub, later(1))).toBe('waiting')
    expect(submitAttempt(a, sub, hs, { answers: {}, text: 'x', photoIds: [] }, later(1), id).ok).toBe(false)
    sub = review(a, sub, 'redo')
    expect(statusOf(a, sub, later(2))).toBe('redo')
    sub = submit(a, sub, later(3))
    expect(sub.attempts.map((x) => x.no)).toEqual([1, 2])
    expect(sub.attempts[0].review?.comment).toBe('Xem lại bước 2')
    sub = review(a, sub, 'pass', 8)
    expect(statusOf(a, sub, later(4))).toBe('passed')
    expect(submitAttempt(a, sub, hs, { answers: {}, text: 'x', photoIds: [] }, later(5), id).ok).toBe(false)
  })

  it('hết lượt thì khoá; GV mở thêm lượt thì nộp được', () => {
    let a = homework({ maxAttempts: 1 })
    let sub = review(a, submit(a, undefined), 'redo')
    expect(statusOf(a, sub, later(2))).toBe('locked')
    const r = grantExtraAttempt(a, gv, hs.id)
    expect(r.ok).toBe(true)
    if (r.ok) a = r.value
    expect(statusOf(a, sub, later(2))).toBe('redo')
    sub = submit(a, sub, later(3))
    expect(sub.attempts).toHaveLength(2)
  })

  it('nộp sau hạn được gắn nhãn muộn; cờ tắt thì khoá', () => {
    const a = homework()
    const sub = submit(a, undefined, later(30))
    expect(sub.attempts[0].late).toBe(true)
    const strict = createAssignment({ id: 's', classId: 'l', sessionId: null, source: 'homework', title: 'B', instructions: 'L', questions: [], dueAt: later(1).toISOString(), studentIds: [hs.id] }, gv, { ...DEFAULT_FLAGS, allowLateSubmission: false }, now)
    if (!strict.ok) throw new Error()
    expect(statusOf(strict.value, undefined, later(2))).toBe('closed')
    expect(submitAttempt(strict.value, undefined, hs, { answers: {}, text: 'x', photoIds: [] }, later(2), id).ok).toBe(false)
  })

  it('không nộp thay bạn, không nộp rỗng, HS ngoài danh sách bị chặn', () => {
    const a = homework()
    const sub = submit(a, undefined)
    expect(submitAttempt(a, sub, hs2, { answers: {}, text: 'x', photoIds: [] }, later(1), id).ok).toBe(false)
    expect(submitAttempt(a, undefined, hs2, { answers: {}, text: '  ', photoIds: [] }, later(1), id).ok).toBe(false)
    expect(submitAttempt(a, undefined, { id: STUDENTS[5].id, role: 'student' }, { answers: {}, text: 'x', photoIds: [] }, later(1), id).ok).toBe(false)
  })

  it('điểm tiêu chí vượt mức bị chặn; chấm lại lần đã chấm bị chặn', () => {
    const a = homework()
    const sub = submit(a, undefined)
    expect(reviewAttempt(a, sub, gv, { marks: {}, scores: { ketqua: 5 }, comment: '', decision: 'pass' }, later(2)).ok).toBe(false)
    const done = review(a, sub, 'pass')
    expect(reviewAttempt(a, done, gv, { marks: {}, scores: {}, comment: '', decision: 'pass' }, later(2)).ok).toBe(false)
    expect(done.attempts[0].review?.total).toBe(5)
  })
})

describe('tự chấm câu khách quan', () => {
  const qs = parseExTest(SAMPLE_EXAM).questions

  it('đúng sai tính điểm từng phần', () => {
    expect([0, 1, 2, 3, 4].map(tfPoints)).toEqual([0, 0.1, 0.25, 0.5, 1])
  })

  it('chấm đủ ba loại câu', () => {
    const s = scoreObjective(qs, { q1: '1', q2: 'DSDS', q3: '2' })
    expect(s?.earned).toBe(3)
    const s2 = scoreObjective(qs, { q1: '0', q2: 'DSSS', q3: '2,0' })
    expect(s2?.perQuestion.q1.earned).toBe(0)
    expect(s2?.perQuestion.q2.earned).toBe(0.5)
    expect(s2?.perQuestion.q3.earned).toBe(1)
  })

  it('so đáp án ngắn bỏ khoảng trắng, phẩy chấm như nhau', () => {
    expect(sameShortAnswer(' 0,5 ', '0.5')).toBe(true)
    expect(sameShortAnswer('', '0')).toBe(false)
    expect(sameShortAnswer('1/2', '0.5')).toBe(false)
  })

  it('gợi ý điểm thang 10 và gợi ý quyết định theo điểm đạt', () => {
    const a = homework({ questions: qs, instructions: '' })
    const sub = submitAttempt(a, undefined, hs, { answers: { q1: '1', q2: 'DSDS', q3: '5' }, text: '', photoIds: [] }, later(1), id)
    if (!sub.ok) throw new Error(sub.error)
    const total = suggestTotal(a, sub.value.attempts[0], true)
    expect(total).toBe(6.7)
    expect(suggestDecision(a, total!)).toBe('pass')
    expect(suggestTotal(a, sub.value.attempts[0], false)).toBeNull()
  })

  it('HS chưa thấy đáp án khi bài còn làm được', () => {
    const a = homework({ questions: qs, instructions: '' })
    expect(questionsForStudent(a, 'todo')[0].choices.some((c) => c.correct)).toBe(false)
    expect(questionsForStudent(a, 'passed')[0].choices.some((c) => c.correct)).toBe(true)
  })
})

describe('bộ xử lý lệnh chung', () => {
  const session = sessionsForDay(new Date('2026-12-11T00:00:00+07:00'), 3)[0]
  const run = (s: AppState, actor: Actor, action: Parameters<typeof reduce>[2], at = now) => {
    const r = reduce(s, actor, action, at, (p) => `${p}_${++n}`)
    if (!r.ok) throw new Error(r.error)
    return r.state
  }

  it('mở phòng, kết thúc buổi: báo cáo nằm ở hàng chờ, chưa gửi', () => {
    let s = run(emptyState(), gv, { t: 'openRoom', session, paper: 'grid' })
    s = run(s, hs, { t: 'room', sessionId: session.id, op: { t: 'join' } })
    s = run(s, gv, { t: 'endSession', session, note: '' }, later(2))
    expect(s.outbox[0].status).toBe('held')
    expect(s.rooms[session.id].phase).toBe('ended')
  })

  it('bật cờ gửi EMS thì mục mới ở trạng thái xếp hàng gửi', () => {
    let s = run(emptyState(), gv, { t: 'setFlags', flags: { sendReportToEms: true } })
    s = run(s, gv, { t: 'openRoom', session, paper: 'grid' })
    s = run(s, gv, { t: 'endSession', session, note: '' }, later(2))
    expect(s.outbox[0].status).toBe('queued')
  })

  it('HS không mở phòng, không kết thúc buổi', () => {
    expect(reduce(emptyState(), hs, { t: 'openRoom', session, paper: 'grid' }, now, id).ok).toBe(false)
    const s = run(emptyState(), gv, { t: 'openRoom', session, paper: 'grid' })
    expect(reduce(s, hs, { t: 'endSession', session, note: '' }, now, id).ok).toBe(false)
    expect(reduce(s, gv, { t: 'room', sessionId: session.id, op: { t: 'end' } }, now, id).ok).toBe(false)
  })

  it('GV khác không chấm bài của GV này', () => {
    let s = run(emptyState(), gv, { t: 'assign', input: { id: 'b', classId: 'l', sessionId: null, source: 'homework', title: 'B', instructions: 'L', questions: [], dueAt: later(5).toISOString(), studentIds: [hs.id] } })
    s = run(s, hs, { t: 'submit', assignmentId: 'b', input: { answers: {}, text: 'bài', photoIds: [] } })
    const r = reduce(s, { id: 'gv_khac', role: 'teacher' }, { t: 'review', submissionId: s.submissions[0].id, input: { marks: {}, scores: {}, comment: '', decision: 'pass' } }, now, id)
    expect(r.ok).toBe(false)
  })

  it('cờ được kẹp về khoảng hợp lệ', () => {
    const f = normalizeFlags({ defaultPassScore: 12, defaultMaxAttempts: 0, classSize: 4 as 3 })
    expect([f.defaultPassScore, f.defaultMaxAttempts, f.classSize]).toEqual([8, 1, 3])
  })
})
