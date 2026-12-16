import { describe, expect, it } from 'vitest'
import { newDoc, type BoardDoc, type ImageItem } from './board'
import { assetIdsOf, buildSessionFile, draftIsAhead, parseSessionFile, remapAssets, sessionFileName } from './draft'
import { parseExTest, SAMPLE_EXAM } from './exam'
import { sessionsForDay, STUDENTS, TEACHER } from './fixtures'
import { choiceOrder, fromBank, fromExam, SAMPLE_BANK, tallyQuiz, validateQuiz } from './quiz'
import { applyRoomOp, createRoom, viewFor, type RoomOp, type RoomState } from './room'
import type { Actor } from './types'

const day = new Date('2026-12-11T00:00:00+07:00')
const session = sessionsForDay(day, 3)[0]
const t = (min: number) => new Date(Date.parse(session.startsAt) + min * 60000)
const gv: Actor = { id: TEACHER.id, role: 'teacher' }
const [hs1, hs2] = STUDENTS.slice(0, 2).map((s): Actor => ({ id: s.id, role: 'student' }))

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
function liveRoom(): RoomState {
  let s = createRoom(session, t(-5))
  s = run(s, gv, { t: 'start' }, t(-2))
  s = run(s, hs1, { t: 'join' }, t(0))
  return run(s, hs2, { t: 'join' }, t(1))
}

describe('hỏi nhanh trắc nghiệm', () => {
  const spec = fromBank(SAMPLE_BANK[2])

  it('đảo phương án ổn định theo từng em, và là hoán vị đủ', () => {
    const a = choiceOrder('cau1', 'hs_a', 4, true)
    expect(choiceOrder('cau1', 'hs_a', 4, true)).toEqual(a)
    expect([...a].sort()).toEqual([0, 1, 2, 3])
    expect(choiceOrder('cau1', 'hs_a', 4, false)).toEqual([0, 1, 2, 3])
    const many = new Set(STUDENTS.map((s) => choiceOrder('cau1', s.id, 4, true).join('')))
    expect(many.size).toBeGreaterThan(1)
  })

  it('kiểm câu: thiếu đáp án, lựa chọn trống thì báo lỗi tiếng Việt', () => {
    expect(validateQuiz({ prompt: 'Hỏi', choices: ['1', '2'], correct: -1 })).toMatch(/đáp án/)
    expect(validateQuiz({ prompt: 'Hỏi', choices: ['1', ' '], correct: 0 })).toMatch(/trống/)
    expect(validateQuiz({ prompt: '', choices: ['1', '2'], correct: 0 })).toMatch(/đề/)
    expect(validateQuiz({ prompt: 'Hỏi', choices: ['1', '2'], correct: 1 })).toBeNull()
  })

  it('lấy câu trắc nghiệm từ đề trên bảng, bỏ câu loại khác', () => {
    const qs = parseExTest(SAMPLE_EXAM).questions
    expect(fromExam(qs[0], 'Luyện tập')?.correct).toBe(1)
    expect(fromExam(qs[1], 'Luyện tập')).toBeNull()
  })

  it('HS không thấy đáp án trước khi cô hiện; chọn xong cô thấy thống kê', () => {
    let s = run(liveRoom(), gv, { t: 'quickTask', id: 'q1', prompt: spec.prompt, quiz: spec })
    expect(viewFor(s, hs1).quickTasks[0].quiz?.correct).toBeNull()
    expect(viewFor(s, gv).quickTasks[0].quiz?.correct).toBe(0)
    s = run(s, hs1, { t: 'answerQuickTask', taskId: 'q1', text: '', assetId: null, choice: 0 })
    s = run(s, hs2, { t: 'answerQuickTask', taskId: 'q1', text: '', assetId: null, choice: 2 })
    s = run(s, hs2, { t: 'answerQuickTask', taskId: 'q1', text: '', assetId: null, choice: 3 })
    const tally = tallyQuiz(4, 0, s.quickTasks[0].answers, s.studentIds)
    expect(tally.counts).toEqual([1, 0, 0, 1])
    expect(tally.right).toBe(1)
    expect(tally.answered).toBe(2)
    expect(tally.missing).toHaveLength(s.studentIds.length - 2)
    s = run(s, gv, { t: 'revealQuickTask', taskId: 'q1' })
    expect(viewFor(s, hs1).quickTasks[0].quiz?.correct).toBe(0)
    expect(err(s, hs1, { t: 'answerQuickTask', taskId: 'q1', text: '', assetId: null, choice: 1 })).toMatch(/hiện đáp án/)
  })

  it('chặn lựa chọn ngoài khoảng, chặn HS hiện đáp án, chặn câu hỏng', () => {
    const s = run(liveRoom(), gv, { t: 'quickTask', id: 'q1', prompt: spec.prompt, quiz: spec })
    expect(err(s, hs1, { t: 'answerQuickTask', taskId: 'q1', text: '', assetId: null, choice: 7 })).toMatch(/chưa chọn/)
    expect(err(s, hs1, { t: 'answerQuickTask', taskId: 'q1', text: 'gõ chữ', assetId: null })).toMatch(/chưa chọn/)
    expect(err(s, hs1, { t: 'revealQuickTask', taskId: 'q1' })).toMatch(/Chỉ giáo viên/)
    expect(err(liveRoom(), gv, { t: 'quickTask', id: 'q2', prompt: 'Hỏi', quiz: { choices: ['1'], correct: 0, shuffle: false, sourceLabel: '' } })).toMatch(/ít nhất 2/)
  })

  it('câu hỏi tự do cũ vẫn chạy như trước', () => {
    let s = run(liveRoom(), gv, { t: 'quickTask', id: 'q1', prompt: 'Tính Δ' })
    s = run(s, hs1, { t: 'answerQuickTask', taskId: 'q1', text: 'Δ = 1', assetId: null })
    expect(s.quickTasks[0].answers[hs1.id].text).toBe('Δ = 1')
    expect(err(s, gv, { t: 'revealQuickTask', taskId: 'q1' })).toMatch(/không có đáp án/)
  })
})

describe('nháp và tệp buổi', () => {
  const now = new Date('2026-12-13T08:00:00Z')
  const img: ImageItem = { id: 'anh1', by: gv.id, kind: 'image', x: 10, y: 10, w: 100, h: 80, assetId: 'tep_1' }
  const board = (): BoardDoc => {
    const d = newDoc('bang_x', 'p1', now, 'grid')
    return { ...d, pages: [{ ...d.pages[0], items: [img], background: { assetId: 'tep_2', source: 'De.pdf', pageNo: 1 } }] }
  }
  const PNG = 'data:image/png;base64,iVBORw0KGgo='

  it('xuất rồi đọc lại tệp buổi giữ đủ bảng và ảnh', () => {
    const f = buildSessionFile(board(), { className: 'Toán 9A', topic: 'Hàm số' }, { tep_1: PNG, tep_2: PNG, tep_la: PNG }, now)
    expect(Object.keys(f.assets).sort()).toEqual(['tep_1', 'tep_2'])
    const back = parseSessionFile(JSON.stringify(f))
    expect(back.ok).toBe(true)
    if (back.ok) {
      expect(back.file.board.pages[0].items).toHaveLength(1)
      expect(assetIdsOf(back.file.board)).toEqual(['tep_2', 'tep_1'])
    }
  })

  it('tệp không chứa vở hay tên học sinh', () => {
    const f = buildSessionFile(board(), { className: 'Toán 9A', topic: 'Hàm số' }, {}, now)
    const text = JSON.stringify(f)
    for (const s of STUDENTS) expect(text).not.toContain(s.id)
    expect(text).not.toContain('notebook')
  })

  it('từ chối tệp lạ, bỏ ảnh không phải ảnh và ảnh thiếu dữ liệu', () => {
    expect(parseSessionFile('{"a":1}').ok).toBe(false)
    expect(parseSessionFile('không phải json').ok).toBe(false)
    const f = buildSessionFile(board(), { className: 'L', topic: 'T' }, { tep_1: PNG, tep_2: PNG }, now)
    const evil = { ...f, assets: { tep_1: 'data:text/html;base64,PHNjcmlwdD4=', tep_2: PNG } }
    const r = parseSessionFile(JSON.stringify(evil))
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.file.assets.tep_1).toBeUndefined()
      expect(r.file.board.pages[0].items).toHaveLength(0)
      expect(r.file.board.pages[0].background?.assetId).toBe('tep_2')
    }
  })

  it('đổi mã ảnh sau khi lưu lại, tên tệp không dấu', () => {
    const d = remapAssets(board(), { tep_1: 'moi_1', tep_2: 'moi_2' })
    expect(assetIdsOf(d)).toEqual(['moi_2', 'moi_1'])
    expect(sessionFileName({ className: 'Toán 9A', topic: 'Đồ thị y = ax²' }, now)).toBe('Toan-9A_Do-thi-y-ax_2026-12-13.schooli.json')
  })

  it('nháp chỉ được đề nghị khôi phục khi có nội dung mà bảng không có', () => {
    const empty = newDoc('b', 'p1', now)
    expect(draftIsAhead({ sessionId: 's', savedAt: '', board: board() }, empty)).toBe(true)
    expect(draftIsAhead({ sessionId: 's', savedAt: '', board: empty }, board())).toBe(false)
    expect(draftIsAhead(null, empty)).toBe(false)
  })

  it('mở bảng từ tệp chỉ khi đang soạn trước giờ', () => {
    let s = createRoom(session, t(-10))
    s = run(s, gv, { t: 'loadBoard', doc: board() })
    expect(s.board.id).toBe(`bang_${session.id}`)
    expect(s.board.pages[0].items).toHaveLength(1)
    expect(err(s, hs1, { t: 'loadBoard', doc: board() })).toMatch(/Chỉ giáo viên/)
    s = run(s, gv, { t: 'start' })
    expect(err(s, gv, { t: 'loadBoard', doc: board() })).toMatch(/soạn trước giờ/)
  })
})
