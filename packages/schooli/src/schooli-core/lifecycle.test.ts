import { describe, expect, it } from 'vitest'
import { emptyState, reduce, type AppAction, type AppState } from './app'
import { MANAGER, sessionsForDay, STUDENTS, TEACHER, TEACHER_2 } from './fixtures'
import { alertsFor, lifecycleSteps, sessionStage } from './lifecycle'
import type { Actor } from './types'

const anchor = new Date('2026-12-11T19:00:00+07:00')
const sessions = sessionsForDay(anchor, 3)
const [main, , other] = sessions
const gv: Actor = { id: TEACHER.id, role: 'teacher' }
const gv2: Actor = { id: TEACHER_2.id, role: 'teacher' }
const ql: Actor = { id: MANAGER.id, role: 'manager' }
const hs: Actor = { id: STUDENTS[0].id, role: 'student' }
const at = (min: number) => new Date(Date.parse(main.startsAt) + min * 60000)
let n = 0
function run(s: AppState, actor: Actor, action: AppAction, when: Date): AppState {
  const r = reduce(s, actor, action, when, (p) => `${p}_${++n}`)
  if (!r.ok) throw new Error(r.error)
  return r.state
}

describe('chặng của buổi học', () => {
  const f = emptyState().flags
  it('theo giờ khi chưa mở phòng', () => {
    expect(sessionStage(main, undefined, at(-60), f)).toBe('upcoming')
    expect(sessionStage(main, undefined, at(-10), f)).toBe('soon')
    expect(sessionStage(main, undefined, at(2), f)).toBe('due')
    expect(sessionStage(main, undefined, at(6), f)).toBe('late')
    expect(sessionStage(main, undefined, at(200), f)).toBe('missed')
  })
  it('theo phòng khi đã mở', () => {
    let s = run(emptyState(), gv, { t: 'openRoom', session: main, paper: 'grid' }, at(0))
    expect(sessionStage(main, s.rooms[main.id], at(30), f)).toBe('live')
    expect(sessionStage(main, s.rooms[main.id], at(110), f)).toBe('overtime')
    s = run(s, gv, { t: 'endSession', session: main, note: '' }, at(90))
    expect(sessionStage(main, s.rooms[main.id], at(95), f)).toBe('ended')
  })
})

describe('bốn bước vòng đời', () => {
  it('chuẩn bị, lên lớp, kết thúc, sau buổi', () => {
    let s = run(emptyState(), gv, { t: 'prepareRoom', session: main, paper: 'grid' }, at(-20))
    s = run(s, gv, { t: 'room', sessionId: main.id, op: { t: 'board', op: { t: 'add', pageId: `${main.id}_p1`, item: { id: 'x', by: gv.id, kind: 'stroke', color: 'ink', width: 3, points: [1, 1, 5, 5] } } } }, at(-15))
    expect(lifecycleSteps(main, s, at(-10)).map((x) => x.state)).toEqual(['done', 'todo', 'todo', 'todo'])
    s = run(s, gv, { t: 'openRoom', session: main, paper: 'grid' }, at(0))
    expect(lifecycleSteps(main, s, at(5))[1].state).toBe('current')
    s = run(s, gv, { t: 'endSession', session: main, note: '' }, at(90))
    const steps = lifecycleSteps(main, s, at(91))
    expect(steps.map((x) => x.state)).toEqual(['done', 'done', 'done', 'current'])
    expect(steps[3].hint).toBe('Chưa giao bài về nhà')
  })
})

describe('thông báo ngoại lệ', () => {
  it('quản lý thấy buổi của GV khác quá giờ chưa mở; GV đó cũng thấy; GV khác thì không', () => {
    const now = at(-10) // buổi của thầy Minh Quân đã bắt đầu 50 phút trước
    const s = emptyState()
    expect(alertsFor(s, sessions, ql, now).some((a) => a.id === `late:${other.id}` && a.level === 'bad')).toBe(true)
    expect(alertsFor(s, sessions, gv2, now).some((a) => a.id === `late:${other.id}`)).toBe(true)
    expect(alertsFor(s, sessions, gv, now).some((a) => a.id === `late:${other.id}`)).toBe(false)
    expect(alertsFor(s, sessions, gv, now).some((a) => a.id === `soon:${main.id}`)).toBe(true)
  })
  it('HS chưa vào phòng sau ngưỡng muộn thì GV được báo; HS được nhắc vào lớp', () => {
    let s = run(emptyState(), gv, { t: 'openRoom', session: main, paper: 'grid' }, at(0))
    expect(alertsFor(s, sessions, gv, at(12)).find((a) => a.id === `absent:${main.id}`)?.title).toBe('3 em chưa vào phòng')
    expect(alertsFor(s, sessions, hs, at(12)).find((a) => a.id === `join:${main.id}`)?.level).toBe('warn')
    s = run(s, hs, { t: 'room', sessionId: main.id, op: { t: 'join' } }, at(12))
    s = run(s, hs, { t: 'room', sessionId: main.id, op: { t: 'leave' } }, at(20))
    expect(alertsFor(s, sessions, gv, at(21)).some((a) => a.id === `left:${main.id}`)).toBe(true)
  })
  it('bài chờ chấm quá hạn chấm thì báo; báo cáo đang giữ thì quản lý thấy', () => {
    let s = run(emptyState(), gv, { t: 'assign', input: { id: 'b1', classId: 'l', sessionId: null, source: 'homework', title: 'Bài 1', instructions: 'Làm', questions: [], dueAt: at(60 * 24).toISOString(), studentIds: [hs.id] } }, at(0))
    s = run(s, hs, { t: 'submit', assignmentId: 'b1', input: { answers: {}, text: 'bài', photoIds: [] } }, at(10))
    expect(alertsFor(s, sessions, gv, at(60)).some((a) => a.id === 'slow:b1')).toBe(false)
    expect(alertsFor(s, sessions, gv, at(60 * 50)).some((a) => a.id === 'slow:b1')).toBe(true)
    expect(alertsFor(s, sessions, ql, at(60 * 50)).some((a) => a.id === 'slow:b1')).toBe(true)
    s = run(s, gv, { t: 'openRoom', session: main, paper: 'grid' }, at(0))
    s = run(s, gv, { t: 'endSession', session: main, note: '' }, at(90))
    expect(alertsFor(s, sessions, ql, at(91)).some((a) => a.id === 'held')).toBe(true)
    expect(alertsFor(s, sessions, gv, at(91)).some((a) => a.id === `hw:${main.id}`)).toBe(true)
  })
  it('quản lý không mở phòng, không giao bài', () => {
    expect(reduce(emptyState(), ql, { t: 'openRoom', session: main, paper: 'grid' }, at(0), () => 'x').ok).toBe(false)
    expect(reduce(emptyState(), ql, { t: 'assign', input: { id: 'b', classId: 'l', sessionId: null, source: 'homework', title: 'B', instructions: 'L', questions: [], dueAt: at(600).toISOString(), studentIds: [hs.id] } }, at(0), () => 'x').ok).toBe(false)
  })
})
