/**
 * Bộ chuyển giữa ba định dạng:
 *  - ExamQuestion của Schooli (src/schooli-core/exam.ts, đọc từ khuôn ex_test và từ file Word);
 *  - CauHoi chung cho trang (src/tich-hop/cau-hoi.ts);
 *  - gói goi.json của kho MathBank (mỗi gói là một đề, gồm các bài, mỗi bài gồm các ý).
 *
 * Câu đi qua đây mặc định ở trạng thái "chua_duyet": GV duyệt xong mới đổi sang "da_duyet".
 */
import type { ExamQuestion } from '../schooli-core/exam'
import type { CauHoi, LoaiCau, MenhDe, MucDo, NhanCau } from './cau-hoi'

const CHU = ['A', 'B', 'C', 'D'] as const
const NHAN_MD = ['a', 'b', 'c', 'd'] as const

export interface TuyChonChuyen {
  /** Nhãn gắn cho câu (GV chọn khi nạp). Thiếu thì để trống ma_nut, mức TH, và kiemCau sẽ cảnh báo. */
  nhan?: Partial<NhanCau>
  diem?: number
  tienToId?: string
  nguon?: CauHoi['nguon']
}

/** ExamQuestion (Schooli) -> CauHoi. Trắc nghiệm có khác 4 lựa chọn vẫn chuyển, kiemCau sẽ báo lỗi. */
export function tuExamQuestion(q: ExamQuestion, tc: TuyChonChuyen = {}): CauHoi {
  const loai: LoaiCau = q.type === 'mc' ? 'tn' : q.type === 'tf' ? 'dung_sai' : q.type === 'short' ? 'tra_loi_ngan' : 'tu_luan'
  const c: CauHoi = {
    id: `${tc.tienToId ?? 'cau'}-${q.no}`,
    loai,
    noi_dung: q.stem,
    diem: tc.diem ?? 1,
    nhan: { ma_nut: tc.nhan?.ma_nut ?? '', dang_ts10: tc.nhan?.dang_ts10, muc_do: (tc.nhan?.muc_do ?? 'TH') as MucDo, ma_loi: tc.nhan?.ma_loi },
    nguon: tc.nguon ?? { loai: 'schooli' },
    trang_thai: 'chua_duyet',
  }
  if (q.solution) c.loi_giai = q.solution
  if (loai === 'tn') {
    c.phuong_an = { A: q.choices[0]?.text ?? '', B: q.choices[1]?.text ?? '', C: q.choices[2]?.text ?? '', D: q.choices[3]?.text ?? '' }
    const i = q.choices.findIndex((x) => x.correct)
    c.dap_an = i >= 0 && i < 4 ? CHU[i] : undefined
  } else if (loai === 'dung_sai') {
    c.menh_de = q.choices.slice(0, 4).map((x, i): MenhDe => ({ nhan: NHAN_MD[i], noi_dung: x.text, dap_an: x.correct ? 'Đ' : 'S' }))
    c.dap_an = c.menh_de.map((m) => m.dap_an).join('')
  } else if (loai === 'tra_loi_ngan') {
    c.dap_an = (q.answer ?? '').replace('.', ',')
    const tp = c.dap_an.split(',')[1]
    c.quy_tac_dien = { so_chu_so_thap_phan: tp ? tp.length : 0 }
  }
  return c
}

/** CauHoi -> ExamQuestion, để dùng lại bộ chấm scoreObjective và hideAnswers của Schooli. */
export function sangExamQuestion(c: CauHoi): ExamQuestion {
  const base = { id: c.id, no: 0, stem: c.noi_dung, answer: null as string | null, solution: c.loi_giai ?? null }
  if (c.loai === 'tn') {
    const pa = c.phuong_an ?? { A: '', B: '', C: '', D: '' }
    return { ...base, type: 'mc', choices: CHU.map((k) => ({ text: pa[k], correct: c.dap_an === k })) }
  }
  if (c.loai === 'dung_sai') {
    return { ...base, type: 'tf', choices: (c.menh_de ?? []).map((m) => ({ text: m.noi_dung, correct: m.dap_an === 'Đ' })) }
  }
  if (c.loai === 'tra_loi_ngan') return { ...base, type: 'short', choices: [], answer: c.dap_an ?? null }
  return { ...base, type: 'essay', choices: [] }
}

/**
 * Câu trả lời HS theo cách trang lưu -> cách Schooli chấm.
 * tn: "B" -> "1". dung_sai: "ĐSĐS" -> "DSDS" (ô bỏ trống ghi "-"). tra_loi_ngan: giữ nguyên.
 */
export function traLoiSangSchooli(c: CauHoi, traLoi: string): string {
  const t = (traLoi ?? '').trim()
  if (c.loai === 'tn') { const i = CHU.indexOf(t.toUpperCase() as 'A'); return i < 0 ? '' : String(i) }
  if (c.loai === 'dung_sai') return [...t.normalize('NFC')].map((x) => (x === 'Đ' || x === 'D' ? 'D' : x === 'S' ? 'S' : '-')).join('')
  return t
}

/* ---------- Gói goi.json của MathBank ---------- */

export interface YGoi {
  nhan: string
  noi_dung?: string
  dap_an?: string
  loi_giai?: string
  diem?: number
  phuong_an?: Record<string, string>
  menh_de?: { nhan: string; noi_dung: string; dap_an?: string; loi_giai?: string }[]
  quy_tac_dien?: { so_chu_so_thap_phan?: number; don_vi?: string }
  ma_dang_toan9?: string
  dang_ts10_54?: string
  muc_do?: string
  ma_loi?: string[]
  ghi_chu_nguon?: string
}
export interface BaiGoi { so_bai: number; loai?: string; diem?: number; de_chung?: string; y: YGoi[] }
export interface GoiMathBank { ma_goi?: string; ten?: string; tong_diem?: number; bai: BaiGoi[] }

/**
 * goi.json -> danh sách CauHoi, mỗi ý một câu. Câu tự luận giữ phần đề chung của bài (de_chung) ở đầu nội dung.
 * Không đổi nội dung đề gốc; ghi_chu_nguon được chép sang nguon.ghi_chu.
 */
export function tuGoiMathBank(g: GoiMathBank): CauHoi[] {
  const ma = g.ma_goi ?? 'goi'
  const out: CauHoi[] = []
  for (const b of g.bai ?? []) {
    const loai = (b.loai ?? 'tu_luan') as LoaiCau
    for (const y of b.y ?? []) {
      const nd = [b.de_chung, y.noi_dung].filter((s) => s && s.trim()).join('\n')
      const c: CauHoi = {
        id: `${ma}-b${b.so_bai}${y.nhan}`,
        loai,
        noi_dung: nd,
        diem: y.diem ?? 0,
        nhan: { ma_nut: y.ma_dang_toan9 ?? '', dang_ts10: y.dang_ts10_54, muc_do: (y.muc_do ?? '') as MucDo, ma_loi: y.ma_loi },
        nguon: { loai: 'mathbank', ma, ghi_chu: y.ghi_chu_nguon },
        trang_thai: 'chua_duyet',
      }
      if (y.dap_an !== undefined) c.dap_an = y.dap_an
      if (y.loi_giai) c.loi_giai = y.loi_giai
      if (loai === 'tn' && y.phuong_an) c.phuong_an = { A: y.phuong_an.A ?? '', B: y.phuong_an.B ?? '', C: y.phuong_an.C ?? '', D: y.phuong_an.D ?? '' }
      if (loai === 'dung_sai' && y.menh_de) c.menh_de = y.menh_de.map((m) => ({ nhan: m.nhan as MenhDe['nhan'], noi_dung: m.noi_dung, dap_an: m.dap_an as MenhDe['dap_an'], loi_giai: m.loi_giai }))
      if (loai === 'tra_loi_ngan' && y.quy_tac_dien) c.quy_tac_dien = y.quy_tac_dien
      out.push(c)
    }
  }
  return out
}
