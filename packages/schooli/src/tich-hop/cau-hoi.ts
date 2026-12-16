/**
 * Mô hình câu hỏi chung cho trang lms.d10hub (bản đề xuất trong gói bàn giao 16/12/2026).
 *
 * Tên trường lấy theo kho MathBank (goi.json) để khỏi phải đổi tên hai lần.
 * Bản JSON Schema tương đương: mau/cau-hoi.schema.json. Hai nơi phải khớp nhau
 * (tests/mau-du-lieu.test.ts kiểm điều này trên câu mẫu).
 *
 * Quy ước công thức: LaTeX đặt trong $...$ (dòng) hoặc $$...$$ (khối). Không dùng ký tự
 * thường kiểu x², √Δ cho câu mới; câu cũ của trang vẫn hiện được vì không có dấu $.
 */

export type LoaiCau = 'tn' | 'dung_sai' | 'tra_loi_ngan' | 'tu_luan'
export type MucDo = 'NB' | 'TH' | 'VD' | 'VDC'
/** mau = dữ liệu giả để thử; chua_duyet = từ kho nhưng GV chưa duyệt; da_duyet = được hiện cho HS. */
export type TrangThai = 'mau' | 'chua_duyet' | 'da_duyet'

export interface MenhDe {
  nhan: 'a' | 'b' | 'c' | 'd'
  noi_dung: string
  /** Đ hoặc S. Bị xoá khi gửi xuống máy HS (xem banGuiHS). */
  dap_an?: 'Đ' | 'S'
  loi_giai?: string
}

export interface HinhCau {
  /** Hình nằm ở đề hay ở lời giải. Hình lời giải cũng phải giấu khi gửi đề cho HS. */
  vi_tri: 'de' | 'loi_giai'
  /** Đường dẫn tương đối tới tệp SVG (đã vẽ sẵn ở phía kho). */
  tep: string
  /** Mã vẽ nguồn (ngôn ngữ vẽ của src/hinh/ve-hinh.ts) để vẽ lại khi cần. Không bắt buộc. */
  ma_ve?: string
  mo_ta?: string
}

export interface NhanCau {
  /** Mã nút khung Toán 9 KNTT, vd K9-PT2-02 (mau/kho-toan9/KNOWLEDGE-MAP.csv). */
  ma_nut: string
  /** Mã dạng TS10 TP.HCM, vd DS-PT2-03 (mau/kho-toan9/TS10-HCM-DANG.csv). */
  dang_ts10?: string
  muc_do: MucDo
  /** Mã lỗi HS hay mắc (mau/kho-toan9/ERROR-CODES.csv). */
  ma_loi?: string[]
}

export interface CauHoi {
  id: string
  loai: LoaiCau
  noi_dung: string
  /** Chỉ câu tn: đủ 4 phương án A–D. */
  phuong_an?: { A: string; B: string; C: string; D: string }
  /** Chỉ câu dung_sai: đủ 4 mệnh đề a–d. */
  menh_de?: MenhDe[]
  /**
   * tn: một chữ A–D. dung_sai: chuỗi 4 chữ Đ/S theo a–d (vd "ĐSĐS").
   * tra_loi_ngan: một số, dấu phẩy thập phân (vd "12,5"). tu_luan: đáp số gọn, không bắt buộc.
   */
  dap_an?: string
  /** Chỉ câu tra_loi_ngan. */
  quy_tac_dien?: { so_chu_so_thap_phan?: number; don_vi?: string }
  loi_giai?: string
  diem: number
  hinh?: HinhCau[]
  nhan: NhanCau
  nguon: { loai: 'mau' | 'mathbank' | 'schooli' | 'trang'; ma?: string; ghi_chu?: string }
  trang_thai: TrangThai
}

export const LOAI_CAU: LoaiCau[] = ['tn', 'dung_sai', 'tra_loi_ngan', 'tu_luan']
export const MUC_DO: MucDo[] = ['NB', 'TH', 'VD', 'VDC']
export const TEN_LOAI: Record<LoaiCau, string> = {
  tn: 'Trắc nghiệm', dung_sai: 'Đúng / Sai', tra_loi_ngan: 'Trả lời ngắn', tu_luan: 'Tự luận',
}

export interface LoiKiem { id: string; muc: 'loi' | 'canh_bao'; noi_dung: string }

/** Lệch $ hoặc ngoặc nhọn (theo kiem_goi.py của MathBank). Trả null nếu ổn. */
export function latexLech(s: string | undefined): string | null {
  if (typeof s !== 'string') return null
  const t = s.replace(/\\\$/g, '').replace(/\\\{/g, '').replace(/\\\}/g, '')
  if ((t.match(/\$/g) ?? []).length % 2) return 'số dấu $ lẻ'
  let d = 0
  for (const c of t) {
    d += c === '{' ? 1 : c === '}' ? -1 : 0
    if (d < 0) return 'ngoặc nhọn đóng trước khi mở'
  }
  if (d) return 'ngoặc nhọn lệch'
  if ((t.match(/\\left/g) ?? []).length !== (t.match(/\\right/g) ?? []).length) return '\\left / \\right lệch'
  return null
}

/** Số viết trên phiếu trả lời ngắn: "12,5" -> 12.5, "-3" -> -3. Không phải số -> null. */
export function docSo(s: string | undefined): number | null {
  const t = (s ?? '').replace(/\$/g, '').replace(/−/g, '-').replace(/\s/g, '')
  return /^-?\d+(,\d+)?$/.test(t) ? Number(t.replace(',', '.')) : null
}

const chuanHoaPa = (s: string) => s.normalize('NFC').replace(/[\s$]|\\[,;!]/g, '').replace(/\\d?t?frac/g, 'frac')

/** Kiểm một câu. "loi" = không được nạp; "canh_bao" = nạp được nhưng nên sửa. */
export function kiemCau(c: CauHoi): LoiKiem[] {
  const L: LoiKiem[] = []
  const loi = (noi_dung: string) => L.push({ id: c.id, muc: 'loi', noi_dung })
  const canh = (noi_dung: string) => L.push({ id: c.id, muc: 'canh_bao', noi_dung })
  if (!c.id) loi('thiếu id')
  if (!LOAI_CAU.includes(c.loai)) { loi(`loai không hợp lệ: ${String(c.loai)}`); return L }
  if (!c.noi_dung?.trim()) loi('thiếu nội dung câu')
  if (!(c.diem > 0)) loi('điểm phải lớn hơn 0')
  if (!c.nhan?.ma_nut) canh('thiếu nhãn ma_nut')
  if (!c.nhan || !MUC_DO.includes(c.nhan.muc_do)) loi('muc_do phải là NB, TH, VD hoặc VDC')
  for (const [ten, v] of [['noi_dung', c.noi_dung], ['loi_giai', c.loi_giai], ['dap_an', c.dap_an]] as const) {
    const e = latexLech(v)
    if (e) loi(`${ten}: ${e}`)
  }
  if (c.loai === 'tn') {
    const pa = c.phuong_an
    if (!pa || ['A', 'B', 'C', 'D'].some((k) => !String(pa[k as 'A'] ?? '').trim())) loi('trắc nghiệm phải đủ 4 phương án A–D, không để trống')
    else {
      const ch = Object.values(pa).map(chuanHoaPa)
      if (new Set(ch).size < ch.length) loi('trắc nghiệm có hai phương án trùng nhau')
      for (const [k, v] of Object.entries(pa)) { const e = latexLech(v); if (e) loi(`phương án ${k}: ${e}`) }
    }
    if (!['A', 'B', 'C', 'D'].includes(c.dap_an ?? '')) loi(`trắc nghiệm: đáp án phải là một chữ A–D (đang là ${JSON.stringify(c.dap_an)})`)
  } else if (c.loai === 'dung_sai') {
    const md = c.menh_de ?? []
    if (md.map((m) => m.nhan).join('') !== 'abcd') loi('Đúng/Sai phải có đủ 4 mệnh đề a–d theo thứ tự')
    const da = md.map((m) => m.dap_an ?? '?').join('')
    if (/[^ĐS]/.test(da)) loi(`đáp án mệnh đề chỉ được là Đ hoặc S (đang là ${da})`)
    if (c.dap_an && c.dap_an.normalize('NFC') !== da.normalize('NFC')) loi(`dap_an của câu (${c.dap_an}) khác đáp án các mệnh đề (${da})`)
    if (da.length === 4 && new Set(da).size === 1) canh(`cả 4 mệnh đề cùng là ${da[0]}`)
    for (const m of md) {
      const e = latexLech(m.noi_dung)
      if (e) loi(`mệnh đề ${m.nhan}: ${e}`)
      if (!m.loi_giai) canh(`mệnh đề ${m.nhan} thiếu lời giải`)
    }
  } else if (c.loai === 'tra_loi_ngan') {
    if (docSo(c.dap_an) === null) loi(`trả lời ngắn: đáp án phải là một số (đang là ${JSON.stringify(c.dap_an)})`)
    else {
      const n = c.quy_tac_dien?.so_chu_so_thap_phan
      const tp = (c.dap_an ?? '').replace(/\$/g, '').split(',')[1] ?? ''
      if (n !== undefined && tp.length !== n) loi(`đáp án có ${tp.length} chữ số thập phân, quy tắc yêu cầu ${n}`)
      if ((c.dap_an ?? '').replace(/[$,\-]/g, '').length > 4) canh('phiếu trả lời ngắn của Bộ chỉ có 4 ô; đáp án dài hơn 4 ký tự')
    }
    if (!c.quy_tac_dien) canh('trả lời ngắn thiếu quy_tac_dien (làm tròn, đơn vị)')
  } else if (!c.dap_an && !c.loi_giai) canh('tự luận thiếu cả đáp số lẫn lời giải')
  for (const h of c.hinh ?? []) if (!/\.svg$/i.test(h.tep)) loi(`hình ${h.tep}: chỉ nhận tệp .svg`)
  return L
}

/** Chỉ câu đã duyệt mới được hiện cho học sinh. Câu mẫu và câu chưa duyệt chỉ dùng để thử. */
export function duocHienChoHS(c: CauHoi): boolean {
  return c.trang_thai === 'da_duyet'
}

/**
 * Bản câu gửi xuống máy HS khi đang làm bài: bỏ đáp án, lời giải, đáp án từng mệnh đề, hình lời giải.
 * Chấm phải làm ở máy chủ bằng bản đầy đủ. Không gửi bản đầy đủ xuống trình duyệt HS.
 */
export function banGuiHS(c: CauHoi): CauHoi {
  const { dap_an: _a, loi_giai: _l, ...con } = c
  void _a; void _l
  return {
    ...con,
    menh_de: c.menh_de?.map(({ nhan, noi_dung }) => ({ nhan, noi_dung })),
    hinh: c.hinh?.filter((h) => h.vi_tri === 'de'),
  }
}
