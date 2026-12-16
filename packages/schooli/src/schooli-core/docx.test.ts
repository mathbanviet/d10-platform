// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import { readDocx } from './docx'
import { parseExTest } from './exam'

const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:v="urn:schemas-microsoft-com:vml"'

const t = (s: string, pr = '') => `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${s}</w:t></w:r>`
const p = (...runs: string[]) => `<w:p>${runs.join('')}</w:p>`
const mr = (s: string) => `<m:r><m:t>${s}</m:t></m:r>`
const math = (inner: string) => `<m:oMath>${inner}</m:oMath>`
const frac = (n: string, d: string) => `<m:f><m:num>${n}</m:num><m:den>${d}</m:den></m:f>`
const sup = (e: string, s: string) => `<m:sSup><m:e>${e}</m:e><m:sup>${s}</m:sup></m:sSup>`
const UNDER = '<w:u w:val="single"/>'
const RED = '<w:color w:val="FF0000"/>'

function docx(bodyXml: string, extra: Record<string, Uint8Array> = {}, rels = ''): Uint8Array {
  return zipSync({
    '[Content_Types].xml': strToU8('<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"/>'),
    'word/document.xml': strToU8(`<?xml version="1.0" encoding="UTF-8"?><w:document ${NS}><w:body>${bodyXml}</w:body></w:document>`),
    'word/_rels/document.xml.rels': strToU8(`<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels}</Relationships>`),
    ...extra,
  })
}

describe('đọc đề Word', () => {
  it('tách câu trắc nghiệm, chuyển công thức Word sang LaTeX, nhận đáp án gạch chân', () => {
    const body = [
      p(t('Câu 1. Cho hàm số '), math(`${mr('y=a')}${sup(mr('x'), mr('2'))}`), t(' đi qua '), math(mr('A(2;2)')), t('. Giá trị của a là')),
      p(t('A. '), math(mr('a=2')), t('\t'), t('B.', UNDER), t(' '), math(`${mr('a=')}${frac(mr('1'), mr('2'))}`), t('\tC. '), math(mr('a=4')), t('\tD. '), math(mr('a=−2'))),
      p(t('Lời giải: Thay vào được 2 = 4a.')),
      p(t('Câu 2: Tìm nghiệm dương của phương trình '), math(`${sup(mr('x'), mr('2'))}${mr('−x−2=0')}`), t('.')),
      p(t('Đáp số: 2')),
    ].join('')
    const r = readDocx(docx(body))
    expect(r.stats.questions).toBe(2)
    expect(r.stats.formulas).toBe(7)
    const parsed = parseExTest(r.exTest)
    expect(parsed.errors).toEqual([])
    const [q1, q2] = parsed.questions
    expect(q1.type).toBe('mc')
    expect(q1.stem).toContain('$y=a{x}^{2}$')
    expect(q1.choices.map((c) => c.correct)).toEqual([false, true, false, false])
    expect(q1.choices[1].text).toContain('\\dfrac{1}{2}')
    expect(q1.choices[3].text).toContain('a=-2')
    expect(q1.solution).toContain('2 = 4a')
    expect(q2.type).toBe('short')
    expect(q2.answer).toBe('2')
  })

  it('nhận đúng sai a) b) c) d) với đáp án chữ đỏ, lựa chọn mỗi dòng một đoạn', () => {
    const body = [
      p(t('Câu 1. Cho hàm số y = −x². Xét tính đúng sai.')),
      p(t('a) Đồ thị nằm dưới trục hoành.', RED)),
      p(t('b) Hàm số đồng biến khi x > 0.')),
      p(t('c) Điểm M(−1; −1) thuộc đồ thị.', RED)),
      p(t('d) Giá trị lớn nhất là 1.')),
    ].join('')
    const parsed = parseExTest(readDocx(docx(body)).exTest)
    expect(parsed.errors).toEqual([])
    expect(parsed.questions[0].type).toBe('tf')
    expect(parsed.questions[0].choices.map((c) => c.correct)).toEqual([true, false, true, false])
  })

  it('lựa chọn trên nhiều đoạn (A, B một dòng; C, D dòng sau)', () => {
    const body = [
      p(t('Câu 3. Căn bậc hai số học của 9 là')),
      p(t('A. −3\tB. 3', '')),
      p(t('C. ±3\t'), t('D.', UNDER), t(' 81')),
    ].join('')
    const q = parseExTest(readDocx(docx(body)).exTest).questions[0]
    expect(q.choices.map((c) => c.text)).toEqual(['−3', '3', '±3', '81'])
    expect(q.choices.map((c) => c.correct)).toEqual([false, false, false, true])
  })

  it('báo câu chưa đánh dấu đáp án, đếm MathType, lấy hình png', () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3])
    const body = [
      p(t('Câu 1. Xem hình rồi chọn')),
      p(`<w:r><w:drawing><a:blip r:embed="rId5"/></w:drawing></w:r>`),
      p(t('A. 1 B. 2 C. 3 D. 4')),
      p(t('Câu 2. Tính '), `<w:r><w:object><o:OLEObject ProgID="Equation.DSMT4" r:id="rId9"/></w:object></w:r>`),
    ].join('')
    const r = readDocx(docx(body, { 'word/media/image1.png': png }, '<Relationship Id="rId5" Target="media/image1.png"/>'))
    expect(r.images).toHaveLength(1)
    expect(r.images[0].mime).toBe('image/png')
    expect(r.exTest).toContain('[Hình 1]')
    expect(r.stats.mathType).toBe(1)
    expect(r.exTest).toContain('[MathType chưa đọc]')
    expect(r.warnings.join(' ')).toMatch(/MathType/)
    expect(r.warnings.join(' ')).toMatch(/Câu 1 chưa thấy đáp án/)
  })

  it('công thức phức tạp: căn, ngoặc, hệ phương trình, tổng', () => {
    const rad = `<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/><m:e>${mr('x+1')}</m:e></m:rad>`
    const sys = `<m:d><m:dPr><m:begChr m:val="{"/><m:endChr m:val=""/></m:dPr><m:e><m:eqArr><m:e>${mr('x+y=3')}</m:e><m:e>${mr('x−y=1')}</m:e></m:eqArr></m:e></m:d>`
    const sum = `<m:nary><m:naryPr><m:chr m:val="∑"/></m:naryPr><m:sub>${mr('k=1')}</m:sub><m:sup>${mr('n')}</m:sup><m:e>${mr('k')}</m:e></m:nary>`
    const r = readDocx(docx(p(t('Câu 1. '), math(rad), t(' và '), math(sys), t(' và '), math(sum), t(' và '), math(mr('x≤3')))))
    expect(r.exTest).toContain('\\sqrt{x+1}')
    expect(r.exTest).toContain('\\begin{cases}x+y=3 \\\\ x-y=1\\end{cases}')
    expect(r.exTest).toContain('\\sum_{k=1}^{n}')
    expect(r.exTest).toContain('x\\le 3')
  })

  it('không có "Câu N" thì cả tệp thành một câu tự luận, có báo', () => {
    const r = readDocx(docx(p(t('Chứng minh rằng tam giác ABC cân.'))))
    expect(parseExTest(r.exTest).questions[0].type).toBe('essay')
    expect(r.warnings.join(' ')).toMatch(/một câu tự luận/)
  })

  it('từ chối tệp không phải docx', () => {
    expect(() => readDocx(new Uint8Array([0x25, 0x50, 0x44, 0x46]))).toThrow(/không phải tệp .docx/)
  })
})
