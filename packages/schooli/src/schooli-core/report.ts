/**
 * Báo cáo cuối buổi Schooli gửi sang EMS: nhật ký buổi + GỢI Ý điểm danh.
 *
 * Theo quyết định C-03: lần vào/ra phòng chỉ là bằng chứng, không tự thành điểm danh.
 * Schooli chỉ gợi ý (Có mặt / Muộn / Vắng) kèm lý do; EMS là nơi GV hoặc giáo vụ xác nhận.
 * Mặc định không gửi đi (cờ sendReportToEms tắt), chỉ xếp vào hàng chờ để xem trước.
 */
import type { BusinessFlags } from './flags'
import { minutesPresent, type RoomState } from './room'
import type { ClassSession } from './types'

export type AttendanceSuggestion = 'present' | 'late' | 'absent'

export const SUGGESTION_LABEL: Record<AttendanceSuggestion, string> = { present: 'Có mặt', late: 'Muộn', absent: 'Vắng' }

export interface AttendanceLine {
  studentId: string
  suggestion: AttendanceSuggestion
  firstJoinAt: string | null
  minutes: number
  /** Lý do gợi ý, để người xác nhận ở EMS hiểu vì sao. */
  reason: string
}

export interface SessionReport {
  sessionId: string
  classId: string
  topic: string
  startedAt: string | null
  endedAt: string
  pagesUsed: number
  itemsOnBoard: number
  quickTasks: { prompt: string; answered: number; total: number }[]
  notebooksWritten: number
  attendance: AttendanceLine[]
  /** Ghi chú GV gõ thêm ở hộp thoại kết thúc buổi. */
  teacherNote: string
}

export function suggestAttendance(room: RoomState, session: ClassSession, flags: BusinessFlags, until: Date): AttendanceLine[] {
  const startMs = Date.parse(session.startsAt)
  return session.studentIds.map((sid) => {
    const ev = room.presence[sid] ?? []
    const first = ev.find((e) => e.t === 'join')
    if (!first) return { studentId: sid, suggestion: 'absent', firstJoinAt: null, minutes: 0, reason: 'Không vào phòng.' }
    const minutes = minutesPresent(ev, until)
    const lateBy = Math.round((Date.parse(first.at) - startMs) / 60000)
    if (minutes < flags.minPresentMinutes) {
      return { studentId: sid, suggestion: 'absent', firstJoinAt: first.at, minutes, reason: `Có mặt ${minutes} phút, dưới ${flags.minPresentMinutes} phút.` }
    }
    if (lateBy > flags.lateAfterMinutes) {
      return { studentId: sid, suggestion: 'late', firstJoinAt: first.at, minutes, reason: `Vào sau giờ học ${lateBy} phút.` }
    }
    return { studentId: sid, suggestion: 'present', firstJoinAt: first.at, minutes, reason: `Có mặt ${minutes} phút.` }
  })
}

export function buildReport(room: RoomState, session: ClassSession, flags: BusinessFlags, now: Date, teacherNote = ''): SessionReport {
  const until = room.endedAt ? new Date(room.endedAt) : now
  return {
    sessionId: session.id,
    classId: session.classId,
    topic: session.topic,
    startedAt: room.startedAt,
    endedAt: until.toISOString(),
    pagesUsed: room.board.pages.filter((p) => p.items.length > 0 || p.background).length,
    itemsOnBoard: room.board.pages.reduce((n, p) => n + p.items.length, 0),
    quickTasks: room.quickTasks.map((q) => ({ prompt: q.prompt, answered: Object.keys(q.answers).length, total: session.studentIds.length })),
    notebooksWritten: Object.values(room.notebooks).filter((nb) => nb.pages.some((p) => p.items.length > 0)).length,
    attendance: suggestAttendance(room, session, flags, until),
    teacherNote: teacherNote.trim().slice(0, 2000),
  }
}

/** Một mục trong hàng chờ gửi EMS. status 'held' nghĩa là chưa gửi vì cờ đang tắt. */
export interface OutboxItem {
  id: string
  kind: 'session_report'
  createdAt: string
  status: 'held' | 'queued'
  report: SessionReport
}
