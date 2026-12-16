/**
 * Toàn bộ dữ liệu của bản chạy thử và bộ xử lý lệnh duy nhất (reduce).
 * Mọi màn hình chỉ gửi lệnh; reduce kiểm quyền rồi trả trạng thái mới. Bản thật thay phần lưu trữ
 * bằng máy chủ, còn reduce giữ nguyên ý: một chỗ duy nhất quyết định ai được làm gì.
 */
import {
  createAssignment, grantExtraAttempt, reviewAttempt, submitAttempt,
  type Assignment, type AttemptInput, type NewAssignmentInput, type ReviewInput, type Submission,
} from './assignments'
import type { Paper } from './board'
import { DEFAULT_FLAGS, normalizeFlags, type BusinessFlags } from './flags'
import { buildReport, type OutboxItem } from './report'
import { applyRoomOp, createRoom, isTeacher, type RoomOp, type RoomState } from './room'
import type { Actor, ClassSession } from './types'

export const STATE_VERSION = 1

export interface AppState {
  version: number
  /** Tăng mỗi lần đổi, để tab khác biết mà đọc lại. */
  rev: number
  rooms: Record<string, RoomState>
  assignments: Assignment[]
  submissions: Submission[]
  outbox: OutboxItem[]
  flags: BusinessFlags
}

export function emptyState(): AppState {
  return { version: STATE_VERSION, rev: 0, rooms: {}, assignments: [], submissions: [], outbox: [], flags: DEFAULT_FLAGS }
}

export type AppAction =
  | { t: 'prepareRoom'; session: ClassSession; paper: Paper }
  | { t: 'openRoom'; session: ClassSession; paper: Paper }
  | { t: 'room'; sessionId: string; op: RoomOp }
  | { t: 'endSession'; session: ClassSession; note: string }
  | { t: 'assign'; input: NewAssignmentInput }
  | { t: 'submit'; assignmentId: string; input: AttemptInput }
  | { t: 'review'; submissionId: string; input: ReviewInput }
  | { t: 'extraAttempt'; assignmentId: string; studentId: string }
  | { t: 'setFlags'; flags: Partial<BusinessFlags> }
  | { t: 'resetDemo' }

export type AppResult = { ok: true; state: AppState } | { ok: false; error: string }

const bump = (s: AppState, patch: Partial<AppState>): AppResult => ({ ok: true, state: { ...s, ...patch, rev: s.rev + 1 } })

export function reduce(s: AppState, actor: Actor, action: AppAction, now: Date, newId: (prefix: string) => string): AppResult {
  switch (action.t) {
    case 'prepareRoom': {
      /* Soạn bảng trước giờ: phòng được tạo ở trạng thái chờ, HS chưa vào được. */
      if (actor.role !== 'teacher' || action.session.teacherId !== actor.id) return { ok: false, error: 'Chỉ giáo viên của buổi soạn bảng.' }
      const existing = s.rooms[action.session.id]
      if (existing) return existing.phase === 'ended' ? { ok: false, error: 'Buổi này đã kết thúc.' } : { ok: true, state: s }
      return bump(s, { rooms: { ...s.rooms, [action.session.id]: createRoom(action.session, now, action.paper) } })
    }

    case 'openRoom': {
      if (actor.role !== 'teacher' || action.session.teacherId !== actor.id) return { ok: false, error: 'Chỉ giáo viên của buổi mở phòng.' }
      const existing = s.rooms[action.session.id]
      const room = existing ?? createRoom(action.session, now, action.paper)
      if (room.phase === 'ended') return { ok: false, error: 'Buổi này đã kết thúc.' }
      if (room.phase === 'live') {
        const r = applyRoomOp(room, actor, { t: 'join' }, now, s.flags)
        return r.ok ? bump(s, { rooms: { ...s.rooms, [room.sessionId]: r.state } }) : r
      }
      const r = applyRoomOp(room, actor, { t: 'start' }, now, s.flags)
      return r.ok ? bump(s, { rooms: { ...s.rooms, [room.sessionId]: r.state } }) : r
    }

    case 'room': {
      const room = s.rooms[action.sessionId]
      if (!room) return { ok: false, error: 'Cô chưa mở phòng, em chờ chút nhé.' }
      if (action.op.t === 'end') return { ok: false, error: 'Dùng "Kết thúc buổi" để chốt buổi.' }
      const r = applyRoomOp(room, actor, action.op, now, s.flags)
      return r.ok ? bump(s, { rooms: { ...s.rooms, [room.sessionId]: r.state } }) : r
    }

    case 'endSession': {
      const room = s.rooms[action.session.id]
      if (!room) return { ok: false, error: 'Phòng chưa mở.' }
      if (!isTeacher(room, actor)) return { ok: false, error: 'Chỉ giáo viên kết thúc buổi.' }
      const r = applyRoomOp(room, actor, { t: 'end' }, now, s.flags)
      if (!r.ok) return r
      const report = buildReport(r.state, action.session, s.flags, now, action.note)
      const item: OutboxItem = { id: newId('ems'), kind: 'session_report', createdAt: now.toISOString(), status: s.flags.sendReportToEms ? 'queued' : 'held', report }
      return bump(s, { rooms: { ...s.rooms, [room.sessionId]: r.state }, outbox: [item, ...s.outbox] })
    }

    case 'assign': {
      const r = createAssignment(action.input, actor, s.flags, now)
      if (!r.ok) return r
      if (s.assignments.some((a) => a.id === r.value.id)) return { ok: true, state: s }
      return bump(s, { assignments: [r.value, ...s.assignments] })
    }

    case 'submit': {
      const a = s.assignments.find((x) => x.id === action.assignmentId)
      if (!a) return { ok: false, error: 'Không thấy bài này.' }
      const cur = s.submissions.find((x) => x.assignmentId === a.id && x.studentId === actor.id)
      const r = submitAttempt(a, cur, actor, action.input, now, () => newId('nop'))
      if (!r.ok) return r
      const submissions = cur ? s.submissions.map((x) => (x.id === cur.id ? r.value : x)) : [r.value, ...s.submissions]
      return bump(s, { submissions })
    }

    case 'review': {
      const sub = s.submissions.find((x) => x.id === action.submissionId)
      if (!sub) return { ok: false, error: 'Không thấy bài nộp.' }
      const a = s.assignments.find((x) => x.id === sub.assignmentId)
      if (!a) return { ok: false, error: 'Không thấy bài.' }
      if (a.createdBy !== actor.id) return { ok: false, error: 'Chỉ giáo viên giao bài này được chấm.' }
      const r = reviewAttempt(a, sub, actor, action.input, now)
      if (!r.ok) return r
      return bump(s, { submissions: s.submissions.map((x) => (x.id === sub.id ? r.value : x)) })
    }

    case 'extraAttempt': {
      const a = s.assignments.find((x) => x.id === action.assignmentId)
      if (!a) return { ok: false, error: 'Không thấy bài.' }
      if (a.createdBy !== actor.id) return { ok: false, error: 'Chỉ giáo viên giao bài này được mở thêm lượt.' }
      const r = grantExtraAttempt(a, actor, action.studentId)
      if (!r.ok) return r
      return bump(s, { assignments: s.assignments.map((x) => (x.id === a.id ? r.value : x)) })
    }

    case 'setFlags':
      /* Bản chạy thử: ai cũng đổi được để anh xem thử. Bản thật: chỉ quản lý cơ sở. */
      return bump(s, { flags: normalizeFlags({ ...s.flags, ...action.flags }) })

    case 'resetDemo':
      return { ok: true, state: { ...emptyState(), rev: s.rev + 1, flags: s.flags } }
  }
}

/** Đọc dữ liệu đã lưu; sai phiên bản hay sai dạng thì bắt đầu lại sạch, không đoán. */
export function parseState(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object') return null
  const s = raw as Partial<AppState>
  if (s.version !== STATE_VERSION || typeof s.rev !== 'number' || !s.rooms || !Array.isArray(s.assignments) || !Array.isArray(s.submissions) || !Array.isArray(s.outbox)) return null
  return { ...(s as AppState), flags: normalizeFlags(s.flags) }
}
