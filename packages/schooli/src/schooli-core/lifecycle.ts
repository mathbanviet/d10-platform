/**
 * Vòng đời một ca dạy / ca học và các thông báo ngoại lệ.
 *
 * Bốn chặng của một buổi: Chuẩn bị (trước giờ) → Lên lớp (trong buổi) → Kết thúc (chốt buổi,
 * nhật ký, gợi ý điểm danh) → Sau buổi (giao bài, nộp, chấm chữa, nộp lại, báo cáo).
 * Hàm ở đây chỉ đọc trạng thái, không đổi gì, nên GV, HS và quản lý cùng dùng chung một cách hiểu.
 */
import type { AppState } from './app'
import { statusOf, type Submission } from './assignments'
import { personName } from './fixtures'
import type { BusinessFlags } from './flags'
import { isPresent, type RoomState } from './room'
import type { Actor, ClassSession } from './types'

/** Còn bao nhiêu phút trước giờ học thì coi là "sắp đến giờ". */
export const SOON_MINUTES = 15
/** Quá giờ kết thúc bao nhiêu phút mà phòng còn mở thì nhắc GV. */
export const OVERTIME_MINUTES = 10

export type Stage =
  | 'upcoming' // còn xa giờ học
  | 'soon' // còn dưới 15 phút
  | 'due' // đã đến giờ, chưa mở phòng, chưa quá ngưỡng báo
  | 'late' // quá giờ, chưa mở phòng
  | 'live'
  | 'overtime' // phòng còn mở sau giờ kết thúc
  | 'missed' // hết giờ học mà chưa từng mở phòng
  | 'ended'

export const STAGE_LABEL: Record<Stage, string> = {
  upcoming: 'Sắp tới', soon: 'Sắp đến giờ', due: 'Đến giờ học', late: 'Quá giờ chưa mở',
  live: 'Đang học', overtime: 'Quá giờ kết thúc', missed: 'Chưa diễn ra', ended: 'Đã kết thúc',
}
export const STAGE_TONE: Record<Stage, 'neutral' | 'info' | 'ok' | 'warn' | 'bad'> = {
  upcoming: 'neutral', soon: 'info', due: 'warn', late: 'bad', live: 'ok', overtime: 'warn', missed: 'bad', ended: 'neutral',
}

const minutesBetween = (a: number, b: number) => Math.round((b - a) / 60000)

export function sessionStage(session: ClassSession, room: RoomState | undefined, now: Date, flags: BusinessFlags): Stage {
  const t = now.getTime()
  const start = Date.parse(session.startsAt)
  const end = Date.parse(session.endsAt)
  if (room?.phase === 'ended') return 'ended'
  if (room?.phase === 'live') return t > end + OVERTIME_MINUTES * 60000 ? 'overtime' : 'live'
  if (t > end) return 'missed'
  if (t >= start + flags.teacherLateAlertMinutes * 60000) return 'late'
  if (t >= start) return 'due'
  if (t >= start - SOON_MINUTES * 60000) return 'soon'
  return 'upcoming'
}

export type StepState = 'done' | 'current' | 'todo' | 'warn'
export interface LifeStep { key: 'prep' | 'live' | 'end' | 'after'; label: string; state: StepState; hint: string }

/** Bài về nhà gắn với buổi (tạo từ màn kết thúc buổi). */
export function homeworkOf(state: AppState, sessionId: string) {
  return state.assignments.filter((a) => a.sessionId === sessionId)
}

function lastAttemptReviewed(sub: Submission): boolean {
  return !!sub.attempts[sub.attempts.length - 1]?.review
}

export function lifecycleSteps(session: ClassSession, state: AppState, now: Date): LifeStep[] {
  const room = state.rooms[session.id]
  const stage = sessionStage(session, room, now, state.flags)
  const prepared = !!room && room.board.pages.some((p) => p.items.length > 0 || p.background)
  const hw = homeworkOf(state, session.id)
  const subs = state.submissions.filter((s) => hw.some((a) => a.id === s.assignmentId))
  const waiting = subs.filter((s) => !lastAttemptReviewed(s)).length
  const report = state.outbox.some((o) => o.report.sessionId === session.id)
  const started = room?.phase === 'live' || room?.phase === 'ended'

  const prep: LifeStep = {
    key: 'prep', label: 'Chuẩn bị',
    state: started ? 'done' : prepared ? 'done' : stage === 'late' || stage === 'missed' ? 'warn' : 'current',
    hint: prepared ? 'Bảng đã soạn trước' : started ? 'Mở phòng không soạn trước' : 'Soạn bảng, đề, PDF trước giờ học',
  }
  const live: LifeStep = {
    key: 'live', label: 'Lên lớp',
    state: room?.phase === 'ended' ? 'done' : room?.phase === 'live' ? (stage === 'overtime' ? 'warn' : 'current') : stage === 'late' || stage === 'missed' ? 'warn' : 'todo',
    hint: room?.phase === 'live' ? `${room.studentIds.filter((s) => isPresent(room, s)).length}/${room.studentIds.length} em trong phòng` : stage === 'late' ? 'Quá giờ, chưa mở phòng' : 'Mở phòng, HS vào lớp',
  }
  const end: LifeStep = {
    key: 'end', label: 'Kết thúc',
    state: room?.phase === 'ended' ? 'done' : 'todo',
    hint: report ? 'Đã có nhật ký và gợi ý điểm danh' : 'Chốt buổi, ghi chú, gợi ý điểm danh',
  }
  const after: LifeStep = {
    key: 'after', label: 'Sau buổi',
    state: room?.phase !== 'ended' ? 'todo' : hw.length === 0 ? 'current' : waiting > 0 ? 'current' : 'done',
    hint: room?.phase !== 'ended' ? 'Giao bài, chấm chữa' : hw.length === 0 ? 'Chưa giao bài về nhà' : waiting > 0 ? `${waiting} bài chờ chấm` : subs.length ? 'Đã chấm hết bài nộp' : 'Đã giao bài, chờ HS nộp',
  }
  return [prep, live, end, after]
}

/* ---------- Thông báo ngoại lệ ---------- */

export type AlertLevel = 'bad' | 'warn' | 'info'
export interface Alert {
  id: string
  level: AlertLevel
  title: string
  detail: string
  /** Chỗ để bấm tới. */
  target?: { kind: 'session'; sessionId: string } | { kind: 'assignment'; assignmentId: string } | { kind: 'outbox' }
}

const LEVEL_ORDER: Record<AlertLevel, number> = { bad: 0, warn: 1, info: 2 }

/**
 * Thông báo cho đúng người xem: GV thấy buổi và bài của mình, HS thấy lớp và bài của em,
 * quản lý thấy toàn bộ buổi hôm nay, bài chấm chậm và báo cáo đang giữ.
 */
export function alertsFor(state: AppState, sessions: ClassSession[], viewer: Actor, now: Date): Alert[] {
  const f = state.flags
  const t = now.getTime()
  const out: Alert[] = []
  const manager = viewer.role === 'manager'
  const teacher = viewer.role === 'teacher'

  for (const s of sessions) {
    const mineAsTeacher = teacher && s.teacherId === viewer.id
    const mineAsStudent = viewer.role === 'student' && s.studentIds.includes(viewer.id)
    if (!manager && !mineAsTeacher && !mineAsStudent) continue
    const room = state.rooms[s.id]
    const stage = sessionStage(s, room, now, f)
    const start = Date.parse(s.startsAt)
    const lateBy = minutesBetween(start, t)
    const who = manager ? `${personName(s.teacherId)} · ${s.className}` : s.className
    const target = { kind: 'session' as const, sessionId: s.id }

    if (stage === 'late') {
      out.push({
        id: `late:${s.id}`, level: 'bad', target,
        title: mineAsStudent ? `Lớp ${s.className} đã quá giờ ${lateBy} phút` : `Quá giờ ${lateBy} phút, phòng chưa mở`,
        detail: mineAsStudent ? 'Cô chưa mở phòng. Em giữ trang này, phòng mở là vào được ngay.' : `${who}: ${s.topic}. ${s.studentIds.length} học sinh đang chờ.`,
      })
    } else if (stage === 'missed' && !mineAsStudent) {
      out.push({ id: `missed:${s.id}`, level: 'bad', target, title: 'Hết giờ học mà phòng chưa mở', detail: `${who}: ${s.topic}. Cần ghi nhận ở EMS (dạy bù hoặc báo nghỉ).` })
    } else if (stage === 'soon' && (mineAsTeacher || mineAsStudent)) {
      const left = Math.max(1, minutesBetween(t, start))
      const prepared = !!room && room.board.pages.some((p) => p.items.length > 0 || p.background)
      out.push({
        id: `soon:${s.id}`, level: 'info', target,
        title: `Còn ${left} phút đến buổi ${s.className}`,
        detail: mineAsStudent ? 'Em chuẩn bị vở, bút và máy. Cô mở phòng thì nút Vào lớp sáng lên.' : prepared ? 'Bảng đã soạn trước. Đến giờ cô bấm Mở phòng.' : 'Cô có thể soạn bảng trước khi mở phòng cho HS vào.',
      })
    } else if (stage === 'due' && mineAsTeacher) {
      out.push({ id: `due:${s.id}`, level: 'warn', target, title: 'Đã đến giờ học', detail: `${s.className}: HS đang chờ cô mở phòng.` })
    }

    if (room && (stage === 'live' || stage === 'overtime')) {
      if (stage === 'overtime' && !mineAsStudent) {
        out.push({ id: `over:${s.id}`, level: 'warn', target, title: `Quá giờ kết thúc ${minutesBetween(Date.parse(s.endsAt), t)} phút`, detail: `${who}: phòng vẫn mở. Kết thúc buổi để chốt nhật ký và gợi ý điểm danh.` })
      }
      if (mineAsStudent && !isPresent(room, viewer.id)) {
        out.push({ id: `join:${s.id}`, level: lateBy > f.lateAfterMinutes ? 'warn' : 'info', target, title: lateBy > 0 ? `Lớp đã bắt đầu ${lateBy} phút` : 'Cô đã mở phòng', detail: 'Bấm Vào lớp để học cùng cả lớp.' })
      }
      if (!mineAsStudent) {
        const missing = room.studentIds.filter((sid) => !(room.presence[sid]?.length))
        if (missing.length && lateBy > f.lateAfterMinutes) {
          out.push({ id: `absent:${s.id}`, level: 'warn', target, title: `${missing.length} em chưa vào phòng`, detail: `${who}: ${missing.map(personName).join(', ')}. Đã quá ${f.lateAfterMinutes} phút từ giờ học.` })
        }
        const left = room.studentIds.filter((sid) => {
          const ev = room.presence[sid]
          return !!ev?.length && ev[ev.length - 1].t === 'leave'
        })
        if (left.length && mineAsTeacher) {
          out.push({ id: `left:${s.id}`, level: 'info', target, title: `${left.map(personName).join(', ')} đã rời phòng`, detail: 'Có thể do mất mạng. Lần vào lại sẽ được ghi nhận.' })
        }
      }
    }

    if (room?.phase === 'ended' && mineAsTeacher && homeworkOf(state, s.id).length === 0) {
      out.push({ id: `hw:${s.id}`, level: 'info', target, title: 'Buổi đã kết thúc, chưa giao bài về nhà', detail: `${s.className}: ${s.topic}.` })
    }
  }

  /* Bài tập. */
  for (const a of state.assignments) {
    if (viewer.role === 'student') {
      if (!a.studentIds.includes(viewer.id)) continue
      const sub = state.submissions.find((x) => x.assignmentId === a.id && x.studentId === viewer.id)
      const st = statusOf(a, sub, now)
      if (st === 'overdue') out.push({ id: `od:${a.id}`, level: 'warn', target: { kind: 'assignment', assignmentId: a.id }, title: `Bài "${a.title}" đã quá hạn`, detail: 'Em vẫn nộp được, bài ghi là nộp muộn.' })
      if (st === 'redo') out.push({ id: `redo:${a.id}`, level: 'info', target: { kind: 'assignment', assignmentId: a.id }, title: `Cô cho làm lại bài "${a.title}"`, detail: 'Em xem lời chữa bút đỏ rồi nộp lại.' })
      continue
    }
    if (teacher && a.createdBy !== viewer.id) continue
    const slow = state.submissions.filter((x) => x.assignmentId === a.id && !lastAttemptReviewed(x)).filter((x) => {
      const last = x.attempts[x.attempts.length - 1]
      return last && t - Date.parse(last.submittedAt) > f.gradingDueHours * 3600000
    })
    if (slow.length) {
      out.push({ id: `slow:${a.id}`, level: 'warn', target: { kind: 'assignment', assignmentId: a.id }, title: `${slow.length} bài chờ chấm quá ${f.gradingDueHours} giờ`, detail: `${manager ? `${personName(a.createdBy)} · ` : ''}${a.title}.` })
    }
  }

  if (manager) {
    const held = state.outbox.filter((o) => o.status === 'held').length
    if (held) out.push({ id: 'held', level: 'info', target: { kind: 'outbox' }, title: `${held} báo cáo buổi đang giữ, chưa gửi EMS`, detail: 'Cờ gửi EMS đang tắt (anh quyết). Điểm danh vẫn xác nhận ở EMS.' })
  }

  return out.sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level])
}
