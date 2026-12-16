import type { ClassSession, Person } from './types'

/**
 * Dữ liệu GIẢ cho bản chạy thử. Tên là tên gọi thông dụng, không phải học sinh thật,
 * không có số điện thoại hay thông tin phụ huynh.
 */
export const TEACHER: Person = { id: 'gv_thanhha', name: 'Cô Thanh Hà', role: 'teacher' }
/** GV thứ hai, dạy lớp khác: để quản lý thấy được tình huống ngoại lệ (quá giờ chưa mở phòng). */
export const TEACHER_2: Person = { id: 'gv_minhquan', name: 'Thầy Minh Quân', role: 'teacher' }
export const MANAGER: Person = { id: 'ql_thumai', name: 'Cô Thu Mai', role: 'manager' }

/** Học sinh lớp Toán 9 Nhóm A (3 em thí điểm, 6 em khi chọn sĩ số 6). */
export const STUDENTS: Person[] = [
  { id: 'hs_minhanh', name: 'Minh Anh', role: 'student' },
  { id: 'hs_giabao', name: 'Gia Bảo', role: 'student' },
  { id: 'hs_khanhlinh', name: 'Khánh Linh', role: 'student' },
  { id: 'hs_duchuy', name: 'Đức Huy', role: 'student' },
  { id: 'hs_ngoctram', name: 'Ngọc Trâm', role: 'student' },
  { id: 'hs_quocviet', name: 'Quốc Việt', role: 'student' },
]

/** Học sinh lớp Toán 8 Nhóm B của thầy Minh Quân. */
export const STUDENTS_B: Person[] = [
  { id: 'hs_baongoc', name: 'Bảo Ngọc', role: 'student' },
  { id: 'hs_tuanan', name: 'Tuấn An', role: 'student' },
  { id: 'hs_hailong', name: 'Hải Long', role: 'student' },
]

export const PEOPLE: Person[] = [TEACHER, ...STUDENTS, TEACHER_2, ...STUDENTS_B, MANAGER]

/** Người hiện ở ô "Đăng nhập thử": mỗi vai một người tiêu biểu để anh đổi nhanh. */
export const DEMO_LOGINS: Person[] = [TEACHER, STUDENTS[0], STUDENTS[1], STUDENTS[2], TEACHER_2, MANAGER]

export function personById(id: string): Person | undefined {
  return PEOPLE.find((p) => p.id === id)
}

export function personName(id: string): string {
  return personById(id)?.name ?? 'Người lạ'
}

/** Chữ viết tắt cho ô camera và hình đại diện: "Minh Anh" thành "MA". */
export function initials(name: string): string {
  const words = name.replace(/^(Cô|Thầy)\s+/u, '').trim().split(/\s+/u)
  return words.slice(-2).map((w) => w[0]?.toUpperCase() ?? '').join('')
}

/**
 * Mốc giờ của bản chạy thử: làm tròn xuống 30 phút. Giờ các buổi tính quanh mốc này để lúc nào
 * mở bản thử cũng thấy đủ tình huống: một buổi sắp học, một buổi đã quá giờ chưa mở, một buổi sau.
 */
export function demoAnchor(now: Date): Date {
  const d = new Date(now)
  d.setMinutes(d.getMinutes() < 30 ? 0 : 30, 0, 0)
  return d
}

const ymd = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`

/**
 * Buổi học giả quanh mốc giờ `anchor`. Buổi đầu danh sách là buổi chính để thử (cô Thanh Hà).
 * Sĩ số mặc định 3 (thí điểm 1:3); đổi sang 6 ở trang Anh quyết.
 */
export function sessionsForDay(anchor: Date, classSize: 3 | 6 = 3): ClassSession[] {
  const base = demoAnchor(anchor)
  const at = (min: number) => new Date(base.getTime() + min * 60000).toISOString()
  const day = ymd(base)
  const ids = STUDENTS.slice(0, classSize).map((s) => s.id)
  return [
    {
      id: `buoi_toan9_b7_${day}`, classId: 'lop_toan9_a', className: 'Toán 9 · Nhóm A', subject: 'Toán',
      topic: 'Hàm số y = ax² (a ≠ 0) và đồ thị', startsAt: at(30), endsAt: at(120),
      teacherId: TEACHER.id, studentIds: ids,
    },
    {
      id: `buoi_toan9_b8_${day}`, classId: 'lop_toan9_a', className: 'Toán 9 · Nhóm A', subject: 'Toán',
      topic: 'Ôn tập: hệ thức lượng trong tam giác vuông', startsAt: at(180), endsAt: at(270),
      teacherId: TEACHER.id, studentIds: ids,
    },
    {
      id: `buoi_toan8_b5_${day}`, classId: 'lop_toan8_b', className: 'Toán 8 · Nhóm B', subject: 'Toán',
      topic: 'Phân tích đa thức thành nhân tử', startsAt: at(-30), endsAt: at(60),
      teacherId: TEACHER_2.id, studentIds: STUDENTS_B.map((s) => s.id),
    },
  ]
}
