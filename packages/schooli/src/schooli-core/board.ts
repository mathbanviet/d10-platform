/**
 * Tài liệu bảng của Schooli: nhiều trang, mỗi trang là danh sách đối tượng sửa tiếp được
 * (nét bút, hình cơ bản, chữ, công thức, đề, hình học động, đồ thị, ảnh). Không lưu bảng dưới dạng ảnh,
 * nên người vào muộn hay rớt mạng vẫn mở lại đúng bảng và sửa tiếp.
 *
 * Mọi thay đổi đi qua một "lệnh" (BoardOp). Lệnh là dữ liệu thuần nên gửi được qua mạng,
 * kiểm quyền được ở máy chủ, và tính được lệnh ngược để hoàn tác.
 *
 * Hệ toạ độ cố định BOARD_W x BOARD_H (16:9). Màn hình to nhỏ thế nào cũng co giãn theo,
 * nên nét GV viết trên laptop nằm đúng chỗ trên máy HS. Kế thừa ý từ PR #2 (brain/board.ts của EMS).
 */
import type { Construction } from './geometry'
import type { GraphSpec } from './graph'
import type { ExamQuestion } from './exam'

export const BOARD_W = 1600
export const BOARD_H = 900
export const MAX_PAGES = 40
export const MAX_ITEMS_PER_PAGE = 3000
export const MAX_POINTS_PER_STROKE = 4000

export type InkColor = 'ink' | 'blue' | 'red' | 'green' | 'orange'
export const INK: { key: InkColor; label: string; css: string }[] = [
  { key: 'ink', label: 'Đen', css: '#1d1d1f' },
  { key: 'blue', label: 'Xanh', css: '#2f45c4' },
  { key: 'red', label: 'Đỏ', css: '#c9302c' },
  { key: 'green', label: 'Xanh lá', css: '#1f7a3a' },
  { key: 'orange', label: 'Cam', css: '#c25e00' },
]
export const inkCss = (c: InkColor): string => INK.find((i) => i.key === c)?.css ?? '#1d1d1f'

/** Ba loại giấy của bản đầu (Doc chốt phạm vi): trắng, ô li, hai cột Đề / Lời giải. */
export type Paper = 'blank' | 'grid' | 'twoCol'
export const PAPERS: { key: Paper; label: string }[] = [
  { key: 'blank', label: 'Giấy trắng' },
  { key: 'grid', label: 'Ô li' },
  { key: 'twoCol', label: 'Hai cột Đề / Lời giải' },
]

interface Base {
  id: string
  /** Ai tạo. Dùng cho quyền (HS cầm bút chỉ xoá được nét của mình) và cho hoàn tác. */
  by: string
}
export interface StrokeItem extends Base { kind: 'stroke'; color: InkColor; width: number; points: number[] }
export type ShapeType = 'line' | 'arrow' | 'rect' | 'ellipse'
export interface ShapeItem extends Base { kind: 'shape'; shape: ShapeType; x1: number; y1: number; x2: number; y2: number; color: InkColor; width: number }
export interface TextItem extends Base { kind: 'text'; x: number; y: number; text: string; color: InkColor; size: number }
export interface FormulaItem extends Base { kind: 'formula'; x: number; y: number; latex: string; color: InkColor; size: number }
export interface ExamItem extends Base {
  kind: 'exam'; x: number; y: number; w: number
  title: string
  questions: ExamQuestion[]
  /** Mã câu đã được GV bấm hiện đáp án / lời giải. HS chỉ thấy phần này khi mã có trong danh sách. */
  revealed: string[]
}
export interface GeoItem extends Base { kind: 'geo'; x: number; y: number; w: number; h: number; construction: Construction }
export interface GraphItem extends Base { kind: 'graph'; x: number; y: number; w: number; h: number; spec: GraphSpec }
export interface ImageItem extends Base { kind: 'image'; x: number; y: number; w: number; h: number; assetId: string }

export type BoardItem = StrokeItem | ShapeItem | TextItem | FormulaItem | ExamItem | GeoItem | GraphItem | ImageItem
export type ItemKind = BoardItem['kind']

export interface PageBackground {
  /** Ảnh trang PDF (hoặc ảnh) đã dựng sẵn, lưu ở kho tệp. PDF gốc không bị sửa. */
  assetId: string
  /** Tên tệp gốc và số trang, để hiện "De_on_tap.pdf · trang 2". */
  source: string
  pageNo: number
}

export interface BoardPage {
  id: string
  paper: Paper
  background: PageBackground | null
  items: BoardItem[]
}

export interface BoardDoc {
  id: string
  pages: BoardPage[]
  /** Tăng mỗi lần đổi. Máy nào thấy số lớn hơn thì đọc lại. */
  rev: number
  updatedAt: string
}

export type BoardOp =
  | { t: 'add'; pageId: string; item: BoardItem }
  | { t: 'insert'; pageId: string; entries: { index: number; item: BoardItem }[] }
  | { t: 'remove'; pageId: string; ids: string[] }
  | { t: 'update'; pageId: string; id: string; patch: Partial<BoardItem> }
  | { t: 'addPage'; page: BoardPage; index: number }
  | { t: 'removePage'; pageId: string }
  | { t: 'setPaper'; pageId: string; paper: Paper }
  | { t: 'setBackground'; pageId: string; background: PageBackground | null }

export function emptyPage(id: string, paper: Paper = 'blank'): BoardPage {
  return { id, paper, background: null, items: [] }
}

export function newDoc(id: string, firstPageId: string, now: Date, paper: Paper = 'blank'): BoardDoc {
  return { id, pages: [emptyPage(firstPageId, paper)], rev: 0, updatedAt: now.toISOString() }
}

export const clampX = (v: number): number => Math.min(BOARD_W, Math.max(0, v))
export const clampY = (v: number): number => Math.min(BOARD_H, Math.max(0, v))

export function findPage(doc: BoardDoc, pageId: string): BoardPage | undefined {
  return doc.pages.find((p) => p.id === pageId)
}

export function findItem(doc: BoardDoc, pageId: string, id: string): BoardItem | undefined {
  return findPage(doc, pageId)?.items.find((i) => i.id === id)
}

/** Kẹp toạ độ của đối tượng vào trong bảng, để không ai đẩy đối tượng ra ngoài khung rồi mất. */
function clampItem(item: BoardItem): BoardItem {
  switch (item.kind) {
    case 'stroke':
      return { ...item, points: item.points.map((v, i) => Math.round((i % 2 === 0 ? clampX(v) : clampY(v)) * 10) / 10) }
    case 'shape':
      return { ...item, x1: clampX(item.x1), y1: clampY(item.y1), x2: clampX(item.x2), y2: clampY(item.y2) }
    default:
      return { ...item, x: clampX(item.x), y: clampY(item.y) } as BoardItem
  }
}

function itemIsValid(item: BoardItem): boolean {
  if (!item.id || !item.by) return false
  if (item.kind === 'stroke') return item.points.length >= 2 && item.points.length % 2 === 0 && item.points.length <= MAX_POINTS_PER_STROKE * 2
  if (item.kind === 'text') return item.text.trim().length > 0 && item.text.length <= 2000
  if (item.kind === 'formula') return item.latex.trim().length > 0 && item.latex.length <= 1000
  return true
}

function mapPage(doc: BoardDoc, pageId: string, fn: (p: BoardPage) => BoardPage | null): BoardDoc | null {
  let changed = false
  const pages = doc.pages.map((p) => {
    if (p.id !== pageId) return p
    const next = fn(p)
    if (!next || next === p) return p
    changed = true
    return next
  })
  return changed ? { ...doc, pages } : null
}

/**
 * Áp một lệnh lên bảng. Lệnh sai (trang không có, đối tượng không có, vượt giới hạn) thì trả lại
 * đúng bảng cũ, không ném lỗi: máy khác gửi lệnh trễ không làm hỏng bảng.
 */
export function applyBoardOp(doc: BoardDoc, op: BoardOp, now: Date = new Date()): BoardDoc {
  const next = applyInner(doc, op)
  if (!next) return doc
  return { ...next, rev: doc.rev + 1, updatedAt: now.toISOString() }
}

function applyInner(doc: BoardDoc, op: BoardOp): BoardDoc | null {
  switch (op.t) {
    case 'add':
      if (!itemIsValid(op.item)) return null
      return mapPage(doc, op.pageId, (p) => {
        if (p.items.length >= MAX_ITEMS_PER_PAGE || p.items.some((i) => i.id === op.item.id)) return null
        return { ...p, items: [...p.items, clampItem(op.item)] }
      })
    case 'insert':
      return mapPage(doc, op.pageId, (p) => {
        const fresh = op.entries.filter((e) => itemIsValid(e.item) && !p.items.some((i) => i.id === e.item.id))
        if (fresh.length === 0 || p.items.length + fresh.length > MAX_ITEMS_PER_PAGE) return null
        const items = [...p.items]
        for (const e of [...fresh].sort((a, b) => a.index - b.index)) {
          items.splice(Math.max(0, Math.min(items.length, e.index)), 0, clampItem(e.item))
        }
        return { ...p, items }
      })
    case 'remove': {
      const drop = new Set(op.ids)
      return mapPage(doc, op.pageId, (p) => {
        const items = p.items.filter((i) => !drop.has(i.id))
        return items.length === p.items.length ? null : { ...p, items }
      })
    }
    case 'update':
      return mapPage(doc, op.pageId, (p) => {
        const at = p.items.findIndex((i) => i.id === op.id)
        if (at < 0) return null
        const cur = p.items[at]
        /* Không cho đổi mã, loại hay người tạo bằng lệnh sửa. */
        const { id: _i, kind: _k, by: _b, ...patch } = op.patch as Record<string, unknown>
        void _i; void _k; void _b
        const merged = clampItem({ ...cur, ...patch } as BoardItem)
        if (!itemIsValid(merged)) return null
        const items = [...p.items]
        items[at] = merged
        return { ...p, items }
      })
    case 'addPage': {
      if (doc.pages.length >= MAX_PAGES || doc.pages.some((p) => p.id === op.page.id)) return null
      const at = Math.max(0, Math.min(doc.pages.length, op.index))
      return { ...doc, pages: [...doc.pages.slice(0, at), op.page, ...doc.pages.slice(at)] }
    }
    case 'removePage': {
      if (doc.pages.length <= 1 || !doc.pages.some((p) => p.id === op.pageId)) return null
      return { ...doc, pages: doc.pages.filter((p) => p.id !== op.pageId) }
    }
    case 'setPaper':
      return mapPage(doc, op.pageId, (p) => (p.paper === op.paper ? null : { ...p, paper: op.paper }))
    case 'setBackground':
      return mapPage(doc, op.pageId, (p) => ({ ...p, background: op.background }))
  }
}

/**
 * Lệnh ngược của một lệnh, tính TRƯỚC khi áp. Dùng cho hoàn tác: mỗi máy giữ ngăn xếp lệnh ngược
 * của chính mình, nên GV hoàn tác không xoá nhầm nét HS vừa viết. Trả null khi lệnh không đổi gì.
 */
export function inverseOf(doc: BoardDoc, op: BoardOp): BoardOp | null {
  switch (op.t) {
    case 'add':
      return findPage(doc, op.pageId) ? { t: 'remove', pageId: op.pageId, ids: [op.item.id] } : null
    case 'insert':
      return { t: 'remove', pageId: op.pageId, ids: op.entries.map((e) => e.item.id) }
    case 'remove': {
      const page = findPage(doc, op.pageId)
      if (!page) return null
      const ids = new Set(op.ids)
      const entries = page.items.map((item, index) => ({ index, item })).filter((e) => ids.has(e.item.id))
      return entries.length ? { t: 'insert', pageId: op.pageId, entries } : null
    }
    case 'update': {
      const cur = findItem(doc, op.pageId, op.id)
      if (!cur) return null
      const before: Record<string, unknown> = {}
      for (const k of Object.keys(op.patch)) before[k] = (cur as unknown as Record<string, unknown>)[k]
      return { t: 'update', pageId: op.pageId, id: op.id, patch: before as Partial<BoardItem> }
    }
    case 'addPage':
      return { t: 'removePage', pageId: op.page.id }
    case 'removePage': {
      const index = doc.pages.findIndex((p) => p.id === op.pageId)
      return index < 0 || doc.pages.length <= 1 ? null : { t: 'addPage', page: doc.pages[index], index }
    }
    case 'setPaper': {
      const page = findPage(doc, op.pageId)
      return page ? { t: 'setPaper', pageId: op.pageId, paper: page.paper } : null
    }
    case 'setBackground': {
      const page = findPage(doc, op.pageId)
      return page ? { t: 'setBackground', pageId: op.pageId, background: page.background } : null
    }
  }
}

/** Khoảng cách từ điểm tới đoạn thẳng AB. */
export function distToSegment(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax
  const dy = by - ay
  const len2 = dx * dx + dy * dy
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

/** Khung bao của đối tượng, dùng để chọn, kéo và tẩy. Công thức và chữ ước lượng theo cỡ chữ. */
export function itemBounds(item: BoardItem): { x: number; y: number; w: number; h: number } {
  switch (item.kind) {
    case 'stroke': {
      const xs = item.points.filter((_, i) => i % 2 === 0)
      const ys = item.points.filter((_, i) => i % 2 === 1)
      const x = Math.min(...xs)
      const y = Math.min(...ys)
      return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
    }
    case 'shape':
      return { x: Math.min(item.x1, item.x2), y: Math.min(item.y1, item.y2), w: Math.abs(item.x2 - item.x1), h: Math.abs(item.y2 - item.y1) }
    case 'text':
      return { x: item.x, y: item.y, w: Math.max(40, item.text.length * item.size * 0.55), h: item.size * 1.4 * item.text.split('\n').length }
    case 'formula':
      return { x: item.x, y: item.y, w: Math.max(60, item.latex.length * item.size * 0.45), h: item.size * 2 }
    case 'exam':
      return { x: item.x, y: item.y, w: item.w, h: 120 + item.questions.length * 110 }
    default:
      return { x: item.x, y: item.y, w: item.w, h: item.h }
  }
}

/** Đối tượng có chạm vòng tròn (x, y, r) không. Nét và đường thẳng tính theo khoảng cách thật. */
export function itemHit(item: BoardItem, x: number, y: number, r: number): boolean {
  if (item.kind === 'stroke') {
    const p = item.points
    const reach = r + item.width / 2
    if (p.length === 2) return Math.hypot(p[0] - x, p[1] - y) <= reach
    for (let i = 0; i + 3 < p.length; i += 2) if (distToSegment(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) <= reach) return true
    return false
  }
  if (item.kind === 'shape' && (item.shape === 'line' || item.shape === 'arrow')) {
    return distToSegment(x, y, item.x1, item.y1, item.x2, item.y2) <= r + item.width / 2
  }
  const b = itemBounds(item)
  return x >= b.x - r && x <= b.x + b.w + r && y >= b.y - r && y <= b.y + b.h + r
}

/** Dời đối tượng một khoảng (dx, dy): trả về phần cần sửa để gửi lệnh 'update'. */
export function movePatch(item: BoardItem, dx: number, dy: number): Partial<BoardItem> {
  switch (item.kind) {
    case 'stroke':
      return { points: item.points.map((v, i) => v + (i % 2 === 0 ? dx : dy)) } as Partial<BoardItem>
    case 'shape':
      return { x1: item.x1 + dx, y1: item.y1 + dy, x2: item.x2 + dx, y2: item.y2 + dy } as Partial<BoardItem>
    default:
      return { x: item.x + dx, y: item.y + dy } as Partial<BoardItem>
  }
}

/**
 * Bỏ bớt điểm sát nhau để nét gọn khi lưu và gửi. Giữ điểm đầu và điểm cuối.
 */
export function simplifyPoints(points: number[], minGap = 2): number[] {
  if (points.length < 6) return points.map((v) => Math.round(v * 10) / 10)
  const out: number[] = []
  let lx = Number.NaN
  let ly = Number.NaN
  const last = points.length - 2
  for (let i = 0; i < points.length; i += 2) {
    const x = Math.round(points[i] * 10) / 10
    const y = Math.round(points[i + 1] * 10) / 10
    if (i === 0 || i === last || Math.hypot(x - lx, y - ly) >= minGap) {
      out.push(x, y)
      lx = x
      ly = y
    }
  }
  return out
}

export function pageSummary(page: BoardPage): string {
  const n = page.items.length
  return n === 0 ? 'Trang trống' : `${n} đối tượng`
}

/* ---------- Đọc bảng đã lưu: sai dạng thì trả null, không đoán, không vá ---------- */

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const KINDS = new Set<ItemKind>(['stroke', 'shape', 'text', 'formula', 'exam', 'geo', 'graph', 'image'])
const PAPER_KEYS = new Set<string>(PAPERS.map((p) => p.key))

export function parseDoc(raw: unknown): BoardDoc | null {
  if (!raw || typeof raw !== 'object') return null
  const d = raw as Record<string, unknown>
  if (!isStr(d.id) || !isNum(d.rev) || !isStr(d.updatedAt) || !Array.isArray(d.pages) || d.pages.length === 0) return null
  for (const p of d.pages) {
    if (!p || typeof p !== 'object') return null
    const pg = p as Record<string, unknown>
    if (!isStr(pg.id) || !isStr(pg.paper) || !PAPER_KEYS.has(pg.paper) || !Array.isArray(pg.items)) return null
    for (const it of pg.items) {
      if (!it || typeof it !== 'object') return null
      const o = it as Record<string, unknown>
      if (!isStr(o.id) || !isStr(o.by) || !isStr(o.kind) || !KINDS.has(o.kind as ItemKind)) return null
      if (o.kind === 'stroke' && (!Array.isArray(o.points) || !o.points.every(isNum))) return null
    }
  }
  return raw as BoardDoc
}
