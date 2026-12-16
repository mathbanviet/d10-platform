import { describe, expect, it } from 'vitest'
import { hideAnswers, parseExTest, readGroup, SAMPLE_EXAM, splitMath } from './exam'

describe('đọc đề dán theo khuôn ex_test', () => {
  it('đề mẫu ra 3 câu đúng loại, không lỗi', () => {
    const r = parseExTest(SAMPLE_EXAM)
    expect(r.errors).toEqual([])
    expect(r.questions.map((q) => q.type)).toEqual(['mc', 'tf', 'short'])
  })

  it('trắc nghiệm nhận đúng đáp án \\True và giữ ngoặc lồng nhau', () => {
    const q = parseExTest(SAMPLE_EXAM).questions[0]
    expect(q.choices).toHaveLength(4)
    expect(q.choices.findIndex((c) => c.correct)).toBe(1)
    expect(q.choices[1].text).toBe('$a = \\dfrac{1}{2}$')
    expect(q.solution).toContain('2 = 4a')
    expect(q.stem).toContain('A(2; 2)')
  })

  it('đúng sai đọc 4 ý', () => {
    const q = parseExTest(SAMPLE_EXAM).questions[1]
    expect(q.choices.map((c) => c.correct)).toEqual([true, false, true, false])
  })

  it('trả lời ngắn lấy đáp án', () => {
    expect(parseExTest(SAMPLE_EXAM).questions[2].answer).toBe('2')
  })

  it('báo lỗi đúng câu khi trắc nghiệm thiếu hoặc thừa đáp án', () => {
    const r = parseExTest('\\begin{ex}Câu hỏi\\choice{A}{B}{C}{D}\\end{ex}\\begin{ex}Câu 2\\choice{\\True A}{\\True B}\\end{ex}')
    expect(r.errors[0]).toMatch(/^Câu 1:/)
    expect(r.errors[1]).toMatch(/^Câu 2:.*có 2/)
  })

  it('báo thiếu \\end{ex}', () => {
    const r = parseExTest('\\begin{ex}A\\end{ex}\\begin{ex}B')
    expect(r.errors.some((e) => e.includes('thiếu \\end{ex}'))).toBe(true)
  })

  it('không có \\begin{ex} thì coi cả đoạn là một câu tự luận', () => {
    const r = parseExTest('Giải phương trình $x^2 - 5x + 6 = 0$.')
    expect(r.questions).toHaveLength(1)
    expect(r.questions[0].type).toBe('essay')
  })

  it('đề rỗng báo lỗi', () => {
    expect(parseExTest('   ').errors).toEqual(['Chưa có nội dung đề.'])
  })

  it('đọc nhóm ngoặc bỏ qua \\{ \\}', () => {
    expect(readGroup('{a\\}b{c}}x', 0)).toEqual({ body: 'a\\}b{c}', end: 9 })
    expect(readGroup('{chưa đóng', 0)).toBeNull()
  })

  it('giấu đáp án cho máy HS', () => {
    const q = hideAnswers(parseExTest(SAMPLE_EXAM).questions[0])
    expect(q.choices.some((c) => c.correct)).toBe(false)
    expect(q.solution).toBeNull()
  })

  it('tách chữ và toán, dấu \\$ là tiền', () => {
    const segs = splitMath('Giá \\$5, tính $x^2$ và $$y=1$$')
    expect(segs).toEqual([
      { math: false, text: 'Giá $5, tính ' },
      { math: true, text: 'x^2', display: false },
      { math: false, text: ' và ' },
      { math: true, text: 'y=1', display: true },
    ])
  })
})
