/**
 * Những chỗ đụng nghiệp vụ, em làm sẵn nhưng để anh Hành quyết.
 * Mỗi mục có giá trị mặc định an toàn và lý do. Trang "Anh quyết" trong app cho bật/tắt để xem thử.
 * Đổi ở đây không đụng EMS, không gửi gì ra ngoài.
 */

export interface Criterion { id: string; label: string; max: number }

export interface BusinessFlags {
  /** Tiêu chí chấm bài tự luận và điểm tối đa từng tiêu chí, tổng 10. */
  rubric: Criterion[]
  /** Điểm đạt mặc định khi giao bài về nhà (GV đổi được trong khoảng 5 đến 8). */
  defaultPassScore: number
  /** Số lần làm mặc định (1 đến 3). Hết lượt mà chưa đạt thì khoá, GV mở lại được. */
  defaultMaxAttempts: number
  /** Cho nộp sau hạn, gắn nhãn "Nộp muộn". Tắt thì hết hạn là khoá nộp. */
  allowLateSubmission: boolean
  /** Vào lớp sau số phút này thì gợi ý "Muộn". Chỉ là gợi ý, EMS xác nhận điểm danh. */
  lateAfterMinutes: number
  /** Có mặt dưới số phút này thì gợi ý "Vắng" dù có vào phòng. */
  minPresentMinutes: number
  /** Kết thúc buổi thì gửi nhật ký + gợi ý điểm danh sang EMS. Tắt: chỉ xếp vào hàng chờ để xem trước. */
  sendReportToEms: boolean
  /** HS cầm bút được xoá nét của chính mình. Không bao giờ xoá được nét của GV hay bạn khác. */
  penHolderCanEraseOwn: boolean
  /** HS được kéo điểm trên hình động. Bản đầu: tắt, chỉ GV kéo. */
  studentCanDragGeometry: boolean
  /** Sĩ số thiết kế (lưới quan sát): 3 cho thí điểm, 6 cho thiết kế đầy đủ. */
  classSize: 3 | 6
  /** Đáp án trắc nghiệm, đúng sai, trả lời ngắn tự chấm và gợi ý điểm. GV vẫn bấm Đạt / Làm lại. */
  autoScoreObjective: boolean
  /** Quá giờ học số phút này mà GV chưa mở phòng thì báo đỏ cho GV và quản lý. */
  teacherLateAlertMinutes: number
  /** Bài nộp chờ chấm quá số giờ này thì báo cho GV và quản lý. */
  gradingDueHours: number
}

export const DEFAULT_RUBRIC: Criterion[] = [
  { id: 'ketqua', label: 'Kết quả đúng', max: 4 },
  { id: 'lapluan', label: 'Lập luận, các bước', max: 4 },
  { id: 'trinhbay', label: 'Trình bày, ký hiệu', max: 2 },
]

export const DEFAULT_FLAGS: BusinessFlags = {
  rubric: DEFAULT_RUBRIC,
  defaultPassScore: 6,
  defaultMaxAttempts: 2,
  allowLateSubmission: true,
  lateAfterMinutes: 10,
  minPresentMinutes: 20,
  sendReportToEms: false,
  penHolderCanEraseOwn: true,
  studentCanDragGeometry: false,
  classSize: 3,
  autoScoreObjective: true,
  teacherLateAlertMinutes: 5,
  gradingDueHours: 48,
}

export interface FlagInfo { key: keyof BusinessFlags; title: string; proposal: string; why: string }

/** Danh sách hiện ở trang "Anh quyết", đúng thứ tự em đề xuất anh xem. */
export const FLAG_INFO: FlagInfo[] = [
  { key: 'rubric', title: 'Tiêu chí chấm tự luận', proposal: 'Kết quả đúng 4, Lập luận 4, Trình bày 2 (tổng 10).', why: 'Thống nhất cách chấm giữa các GV, HS biết mình mất điểm ở đâu.' },
  { key: 'defaultPassScore', title: 'Điểm đạt bài về nhà', proposal: 'Mặc định 6, GV chỉnh từ 5 đến 8 cho từng bài.', why: 'Dưới điểm đạt thì HS làm lại, đúng tinh thần làm tới khi hiểu.' },
  { key: 'defaultMaxAttempts', title: 'Số lần làm', proposal: 'Mặc định 2, tối đa 3. Hết lượt thì khoá, GV mở lại được.', why: 'Đủ để sửa sai, không thành nộp đại cho qua.' },
  { key: 'allowLateSubmission', title: 'Nộp sau hạn', proposal: 'Cho nộp, gắn nhãn "Nộp muộn".', why: 'Không mất dấu bài của HS; GV và PH vẫn thấy rõ là muộn.' },
  { key: 'lateAfterMinutes', title: 'Gợi ý điểm danh muộn', proposal: 'Vào sau 10 phút thì gợi ý "Muộn"; có mặt dưới 20 phút thì gợi ý "Vắng".', why: 'Chỉ là gợi ý từ lần vào/ra phòng. EMS vẫn là nơi xác nhận điểm danh.' },
  { key: 'sendReportToEms', title: 'Gửi báo cáo buổi sang EMS', proposal: 'Tắt. Kết thúc buổi chỉ xếp vào hàng chờ để xem trước.', why: 'Chưa nối EMS thật; bật khi anh duyệt cách đồng bộ.' },
  { key: 'penHolderCanEraseOwn', title: 'HS cầm bút được xoá', proposal: 'Chỉ xoá nét của chính mình.', why: 'Tránh HS lỡ tay xoá bài GV đang giảng.' },
  { key: 'studentCanDragGeometry', title: 'HS kéo hình động', proposal: 'Tắt ở bản đầu, chỉ GV kéo.', why: 'Doc chốt phạm vi để phần này sau.' },
  { key: 'classSize', title: 'Sĩ số lưới quan sát', proposal: 'Thí điểm 3, thiết kế sẵn cho 6.', why: 'Hồ sơ đang vênh 1:3 và 1:6.' },
  { key: 'teacherLateAlertMinutes', title: 'Báo GV chưa mở phòng (mới)', proposal: 'Quá giờ 5 phút mà phòng chưa mở thì báo đỏ cho GV và quản lý.', why: 'Lớp online không có ai đứng ở cửa; HS ngồi chờ mà không ai biết.' },
  { key: 'gradingDueHours', title: 'Hạn chấm bài (mới)', proposal: 'Bài chờ chấm quá 48 giờ thì báo cho GV và quản lý.', why: 'Chấm chậm thì vòng nộp lại mất tác dụng, HS quên bài.' },
  { key: 'autoScoreObjective', title: 'Tự chấm câu khách quan', proposal: 'Bật: trắc nghiệm, đúng sai, trả lời ngắn được gợi ý điểm.', why: 'GV đỡ việc, vẫn là người bấm Đạt / Làm lại.' },
]

export function rubricMax(rubric: Criterion[]): number {
  return rubric.reduce((s, c) => s + c.max, 0)
}

/** Kẹp các giá trị về khoảng hợp lệ, phòng khi dữ liệu lưu cũ hoặc bị sửa tay. */
export function normalizeFlags(raw: Partial<BusinessFlags> | null | undefined): BusinessFlags {
  const f = { ...DEFAULT_FLAGS, ...(raw ?? {}) }
  const clamp = (v: number, lo: number, hi: number) => (Number.isFinite(v) ? Math.min(hi, Math.max(lo, Math.round(v))) : lo)
  return {
    ...f,
    rubric: Array.isArray(f.rubric) && f.rubric.length > 0 ? f.rubric : DEFAULT_RUBRIC,
    defaultPassScore: clamp(f.defaultPassScore, 5, 8),
    defaultMaxAttempts: clamp(f.defaultMaxAttempts, 1, 3),
    lateAfterMinutes: clamp(f.lateAfterMinutes, 0, 60),
    minPresentMinutes: clamp(f.minPresentMinutes, 0, 90),
    classSize: f.classSize === 6 ? 6 : 3,
    teacherLateAlertMinutes: clamp(f.teacherLateAlertMinutes, 0, 60),
    gradingDueHours: clamp(f.gradingDueHours, 1, 168),
  }
}
