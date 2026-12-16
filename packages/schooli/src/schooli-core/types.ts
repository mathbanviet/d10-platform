/**
 * Kiểu dữ liệu dùng chung của Schooli bản đầu.
 *
 * Ranh giới đã chốt: Schooli KHÔNG giữ hồ sơ học sinh, học phí hay số điện thoại phụ huynh.
 * Người (Person) ở đây chỉ là bản sao tối thiểu để hiển thị trong phòng: mã, tên gọi, vai.
 * Nguồn gốc của người, lớp, buổi là EMS / Academic Core (xem src/ems/emsAdapter.ts).
 */

/** Quản lý cơ sở (giáo vụ) chỉ theo dõi và xem báo cáo; không vào phòng học, không chấm bài. */
export type Role = 'teacher' | 'student' | 'manager'

export interface Person {
  id: string
  /** Tên hiển thị trong phòng, ví dụ "Minh Anh". Không có SĐT, email, ngày sinh. */
  name: string
  role: Role
}

/** Người đang thao tác. Ở bản chạy thử là "đăng nhập giả lập"; bản thật lấy từ phiên đăng nhập máy chủ. */
export interface Actor {
  id: string
  role: Role
}

/** Buổi học như EMS gửi sang: lịch là kế hoạch, buổi là thực tế (quyết định C-03). */
export interface ClassSession {
  id: string
  classId: string
  className: string
  subject: string
  /** Tên bài trong buổi, ví dụ "Hàm số y = ax² (a ≠ 0)". */
  topic: string
  startsAt: string
  endsAt: string
  teacherId: string
  studentIds: string[]
}

export const ROLE_LABEL: Record<Role, string> = { teacher: 'Giáo viên', student: 'Học sinh', manager: 'Quản lý cơ sở' }
