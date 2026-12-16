// @vitest-environment jsdom
/// <reference types="node" />
/**
 * Kiểm toàn bộ mẫu dữ liệu trong mau/ và các hàm ở src/tich-hop.
 * AI tích hợp: chạy `npm test` sau mỗi lần đổi; tất cả phải xanh trước khi nối vào trang.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import Ajv2020 from 'ajv/dist/2020'
import {
  banGuiHS, chamBai, chamCau, congThucLoi, duocHienChoHS, hienNoiDung, kiemCau, parseExTest,
  readDocx, sangExamQuestion, tuExamQuestion, tuGoiMathBank, type CauHoi, type GoiMathBank,
} from '../src/tich-hop'

// Chạy từ thư mục gốc của gói (npm test). Môi trường jsdom đổi import.meta.url nên dùng cwd.
const MAU = join(process.cwd(), 'mau')
const doc = (p: string) => readFileSync(join(MAU, p), 'utf8')
const json = <T>(p: string): T => JSON.parse(doc(p)) as T
const csvCot = (p: string, cot: string) => {
  const [dau, ...dong] = doc(p).trim().split('\n')
  const i = dau.split(',').indexOf(cot)
  return new Set(dong.map((d) => d.split(',')[i]))
}
const CAU = json<{ cau: CauHoi[] }>('cau-mau.json').cau
const tim = (id: string) => CAU.find((c) => c.id === id)!

describe('16 câu mẫu', () => {
  it('đủ 4 dạng, có công thức, có hình, đều đánh dấu là mẫu', () => {
    const dem = (l: string) => CAU.filter((c) => c.loai === l).length
    expect(CAU.length).toBe(16)
    expect([dem('tn'), dem('dung_sai'), dem('tra_loi_ngan'), dem('tu_luan')]).toEqual([5, 4, 4, 3])
    expect(CAU.every((c) => c.trang_thai === 'mau' && c.nguon.loai === 'mau')).toBe(true)
    expect(CAU.every((c) => JSON.stringify(c).includes('$'))).toBe(true)
    expect(CAU.filter((c) => c.hinh?.length).length).toBe(3)
    expect(CAU.some(duocHienChoHS)).toBe(false)
  })

  it('khớp JSON Schema', () => {
    const ajv = new Ajv2020({ allErrors: true })
    const ok = ajv.compile(json('cau-hoi.schema.json'))
    for (const c of CAU) expect(ok(c), `${c.id}: ${JSON.stringify(ok.errors)}`).toBe(true)
  })

  it('kiemCau không ra lỗi nào, mọi công thức vẽ được bằng KaTeX', () => {
    for (const c of CAU) {
      expect(kiemCau(c).filter((l) => l.muc === 'loi'), c.id).toEqual([])
      const chu = [c.noi_dung, c.loi_giai ?? '', ...Object.values(c.phuong_an ?? {}), ...(c.menh_de ?? []).flatMap((m) => [m.noi_dung, m.loi_giai ?? ''])]
      for (const t of chu) expect(congThucLoi(t), c.id).toEqual([])
    }
  })

  it('nhãn trỏ tới mã có thật trong kho Toán 9', () => {
    const nut = csvCot('kho-toan9/KNOWLEDGE-MAP.csv', 'node_id')
    const dang = csvCot('kho-toan9/TS10-HCM-DANG.csv', 'ma')
    const loi = csvCot('kho-toan9/ERROR-CODES.csv', 'ma_loi')
    for (const c of CAU) {
      expect(nut.has(c.nhan.ma_nut), c.id).toBe(true)
      if (c.nhan.dang_ts10) expect(dang.has(c.nhan.dang_ts10), c.id).toBe(true)
      for (const m of c.nhan.ma_loi ?? []) expect(loi.has(m), `${c.id} ${m}`).toBe(true)
    }
  })

  it('kiemCau bắt câu hỏng', () => {
    const hong: CauHoi = { ...tim('mau-tn-01'), phuong_an: { A: '$1$', B: '$1$', C: '', D: '$x^{2$' }, dap_an: 'E' }
    const l = kiemCau(hong).filter((x) => x.muc === 'loi').map((x) => x.noi_dung).join(' | ')
    expect(l).toContain('đủ 4 phương án')
    expect(l).toContain('đáp án phải là một chữ A–D')
    const ds: CauHoi = { ...tim('mau-ds-01'), dap_an: 'ĐĐĐĐ' }
    expect(kiemCau(ds).some((x) => x.noi_dung.includes('khác đáp án các mệnh đề'))).toBe(true)
    const tln: CauHoi = { ...tim('mau-tln-03'), dap_an: '113' }
    expect(kiemCau(tln).some((x) => x.noi_dung.includes('chữ số thập phân'))).toBe(true)
  })
})

describe('chấm ở máy chủ', () => {
  it('trắc nghiệm, đúng sai theo bậc 0,1 / 0,25 / 0,5 / 1, trả lời ngắn chấp nhận dấu chấm', () => {
    expect(chamCau(tim('mau-tn-01'), 'A')?.dat).toBe(0.25)
    expect(chamCau(tim('mau-tn-01'), 'B')?.dat).toBe(0)
    const ds = tim('mau-ds-01') // đáp án ĐSĐS
    expect(chamCau(ds, 'ĐSĐS')?.dat).toBe(1)
    expect(chamCau(ds, 'ĐSĐĐ')?.dat).toBe(0.5)
    expect(chamCau(ds, 'ĐĐĐĐ')?.dat).toBe(0.25)
    expect(chamCau(ds, 'SĐSĐ')?.dat).toBe(0)
    expect(chamCau(tim('mau-tln-03'), '113.0')?.dat).toBe(0.5)
    expect(chamCau(tim('mau-tln-03'), '113')?.dat).toBe(0.5)
    expect(chamCau(tim('mau-tln-03'), '113,1')?.dat).toBe(0)
    expect(chamCau(tim('mau-tl-01'), 'bất kỳ')).toBeNull()
  })

  it('chấm cả bài, câu tự luận để GV chấm', () => {
    const tl: Record<string, string> = {}
    for (const c of CAU) if (c.loai !== 'tu_luan') tl[c.id] = c.dap_an!
    const r = chamBai(CAU, tl)
    expect(r.dat).toBe(r.toi_da)
    expect(r.toi_da).toBe(5 * 0.25 + 4 * 1 + 4 * 0.5)
    expect(r.cho_gv_cham).toEqual(['mau-tl-01', 'mau-tl-02', 'mau-tl-03'])
  })
})

describe('bản gửi xuống máy học sinh', () => {
  it('không còn đáp án, lời giải, đáp án mệnh đề, hình lời giải', () => {
    for (const c of CAU) {
      const s = JSON.stringify(banGuiHS(c))
      expect(s).not.toContain('"dap_an"')
      expect(s).not.toContain('"loi_giai"')
      expect(s).not.toContain('"vi_tri":"loi_giai"')
    }
    expect(banGuiHS(tim('mau-ds-04')).hinh?.length).toBe(1)
    expect(banGuiHS(tim('mau-tln-04')).hinh).toEqual([])
  })
})

describe('hiện công thức', () => {
  it('thoát HTML ở phần chữ, vẽ KaTeX ở phần toán, công thức lỗi không làm vỡ trang', () => {
    const h = hienNoiDung('<script>x</script> và $x^2 + 1$')
    expect(h).not.toContain('<script>')
    expect(h).toContain('&lt;script&gt;')
    expect(h).toContain('class="katex"')
    expect(hienNoiDung('$\\frac{1}{$')).toContain('loi-cong-thuc')
  })
})

describe('phần 1: dán đề LaTeX ex_test', () => {
  it('đọc đúng 4 câu và đổi qua lại giữa ExamQuestion và CauHoi', () => {
    const mong = json<{ so_cau: number; cau: { type: string; dung?: boolean[]; answer?: string }[] }>('de-mau-ex-test.ket-qua.json')
    const r = parseExTest(doc('de-mau-ex-test.tex'))
    expect(r.errors).toEqual([])
    expect(r.questions.length).toBe(mong.so_cau)
    r.questions.forEach((q, i) => {
      expect(q.type).toBe(mong.cau[i].type)
      if (mong.cau[i].dung) expect(q.choices.map((c) => c.correct)).toEqual(mong.cau[i].dung)
      if (mong.cau[i].answer) expect(q.answer).toBe(mong.cau[i].answer)
    })
    const ds = r.questions.map((q) => tuExamQuestion(q, { nhan: { ma_nut: 'K9-PT2-02', muc_do: 'TH' }, tienToId: 'dan' }))
    expect(ds.map((c) => c.loai)).toEqual(['tn', 'dung_sai', 'tra_loi_ngan', 'tu_luan'])
    expect(ds.every((c) => c.trang_thai === 'chua_duyet')).toBe(true)
    expect(ds[0].dap_an).toBe('A')
    expect(ds[1].dap_an).toBe('ĐĐSĐ')
    expect(ds[2]).toMatchObject({ dap_an: '113,0', quy_tac_dien: { so_chu_so_thap_phan: 1 } })
    for (const c of ds) expect(kiemCau(c).filter((l) => l.muc === 'loi'), c.id).toEqual([])
    const lai = sangExamQuestion(ds[1])
    expect(lai.choices.map((c) => c.correct)).toEqual([true, true, false, true])
  })
})

describe('phần 2: nhập Word có Equation', () => {
  it('đọc 4 câu, đổi Equation sang LaTeX, nhận đáp án gạch chân và chữ đỏ', () => {
    const bytes = new Uint8Array(readFileSync(join(MAU, 'de-mau-equation.docx')))
    const r = readDocx(bytes)
    expect(r.stats.questions).toBe(4)
    expect(r.stats.formulas).toBeGreaterThanOrEqual(10)
    expect(r.stats.mathType).toBe(0)
    const p = parseExTest(r.exTest)
    expect(p.errors).toEqual([])
    const [q1, q2, q3, q4] = p.questions
    expect(q1.type).toBe('mc')
    expect(q1.choices.map((c) => c.correct)).toEqual([false, true, false, false])
    expect(q1.stem).toContain('{x}^{2}')
    expect(q1.solution).toContain('\\Delta')
    expect(q2.type).toBe('tf')
    expect(q2.choices.map((c) => c.correct)).toEqual([true, false, true, false])
    expect(q2.stem).toContain('\\dfrac{1}{2}')
    expect(q3.type).toBe('short')
    expect(q3.answer).toBe('16')
    expect(q3.stem).toContain('\\sqrt{49}')
    expect(q4.type).toBe('essay')
  })
})

describe('gói goi.json của MathBank', () => {
  it('mỗi ý thành một câu, giữ đề chung của bài tự luận', () => {
    const ds = tuGoiMathBank(json<GoiMathBank>('goi-mau.json'))
    expect(ds.map((c) => c.id)).toEqual(['MAU-GOI-01-b1a', 'MAU-GOI-01-b1b', 'MAU-GOI-01-b2a', 'MAU-GOI-01-b3a', 'MAU-GOI-01-b4a', 'MAU-GOI-01-b4b'])
    expect(ds.every((c) => c.trang_thai === 'chua_duyet' && c.nguon.loai === 'mathbank')).toBe(true)
    expect(ds[5].noi_dung.startsWith('Cho phương trình')).toBe(true)
    for (const c of ds) expect(kiemCau(c).filter((l) => l.muc === 'loi'), c.id).toEqual([])
    expect(chamCau(ds[2], 'ĐĐSS')?.dat).toBe(1)
    expect(chamCau(ds[3], '1.5')?.dat).toBe(0.5)
  })
})

describe('bảng nối chuyên đề trang ↔ kho', () => {
  it('mọi mã nút có thật và 57 nút đều được nối', () => {
    const nut = csvCot('kho-toan9/KNOWLEDGE-MAP.csv', 'node_id')
    const dong = doc('bang-noi-chuyen-de.csv').trim().split('\n').slice(1)
    const dung = new Set<string>()
    for (const d of dong) {
      const ma = d.match(/(K9-[A-Z0-9-]+(;K9-[A-Z0-9-]+)*)/)?.[1]
      for (const m of ma?.split(';') ?? []) { expect(nut.has(m), m).toBe(true); dung.add(m) }
    }
    expect(dung.size).toBe(nut.size)
  })
})
