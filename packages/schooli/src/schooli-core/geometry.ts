/**
 * Hình học 2D động: điểm tự do (GV kéo được) và điểm dựng phụ thuộc (trung điểm, chân đường vuông góc,
 * tâm đường tròn ngoại tiếp, trọng tâm, giao điểm hai đường thẳng). Kéo điểm tự do thì mọi thứ phụ thuộc
 * tính lại theo, máy HS nhận cùng dữ liệu dựng hình nên thấy y hệt.
 *
 * Tự viết, không dùng thư viện ngoài, để dữ liệu hình gọn (chỉ toạ độ điểm tự do + quan hệ dựng)
 * và gửi qua mạng được. Toạ độ trong khung riêng của hình (GEO_W x GEO_H), y hướng xuống như màn hình.
 */

export const GEO_W = 480
export const GEO_H = 340

export type PointDef =
  | { t: 'free'; x: number; y: number }
  | { t: 'mid'; a: string; b: string }
  /** Chân đường vuông góc hạ từ p xuống đường thẳng ab. */
  | { t: 'foot'; p: string; a: string; b: string }
  | { t: 'circumcenter'; a: string; b: string; c: string }
  | { t: 'centroid'; a: string; b: string; c: string }
  /** Giao điểm của đường thẳng ab và đường thẳng cd. */
  | { t: 'intersect'; a: string; b: string; c: string; d: string }

export interface GPoint {
  id: string
  label: string
  def: PointDef
}

export type GObject =
  | { t: 'segment'; a: string; b: string; dashed?: boolean }
  | { t: 'polygon'; pts: string[] }
  | { t: 'circle'; center: string; through: string }
  /** Ký hiệu góc vuông tại `at`, giữa hai tia at→a và at→b. */
  | { t: 'right'; at: string; a: string; b: string }

export interface Construction {
  points: GPoint[]
  objects: GObject[]
  /** Hiện số đo (độ dài, góc) dưới hình. */
  measures: Measure[]
}

export type Measure =
  | { t: 'length'; a: string; b: string }
  | { t: 'angle'; a: string; at: string; b: string }

export interface XY { x: number; y: number }
export type Solved = Record<string, XY | null>

function deps(def: PointDef): string[] {
  switch (def.t) {
    case 'free': return []
    case 'mid': return [def.a, def.b]
    case 'foot': return [def.p, def.a, def.b]
    case 'circumcenter':
    case 'centroid': return [def.a, def.b, def.c]
    case 'intersect': return [def.a, def.b, def.c, def.d]
  }
}

/** Giao của hai đường thẳng AB và CD; song song thì null. */
export function lineIntersection(a: XY, b: XY, c: XY, d: XY): XY | null {
  const den = (a.x - b.x) * (c.y - d.y) - (a.y - b.y) * (c.x - d.x)
  if (Math.abs(den) < 1e-9) return null
  const t = ((a.x - c.x) * (c.y - d.y) - (a.y - c.y) * (c.x - d.x)) / den
  return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) }
}

export function footOf(p: XY, a: XY, b: XY): XY | null {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len2 = dx * dx + dy * dy
  if (len2 < 1e-12) return null
  const t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2
  return { x: a.x + t * dx, y: a.y + t * dy }
}

export function circumcenter(a: XY, b: XY, c: XY): XY | null {
  const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y))
  if (Math.abs(d) < 1e-9) return null
  const a2 = a.x * a.x + a.y * a.y
  const b2 = b.x * b.x + b.y * b.y
  const c2 = c.x * c.x + c.y * c.y
  return {
    x: (a2 * (b.y - c.y) + b2 * (c.y - a.y) + c2 * (a.y - b.y)) / d,
    y: (a2 * (c.x - b.x) + b2 * (a.x - c.x) + c2 * (b.x - a.x)) / d,
  }
}

/**
 * Tính toạ độ mọi điểm theo thứ tự phụ thuộc. Điểm nào không dựng được (ba điểm thẳng hàng nên không
 * có tâm ngoại tiếp, hai đường song song) thì là null; điểm phụ thuộc vào nó cũng null. Vòng phụ thuộc
 * (A dựa vào B, B dựa vào A) cũng ra null, không treo máy.
 */
export function solve(c: Construction): Solved {
  const byId = new Map(c.points.map((p) => [p.id, p]))
  const out: Solved = {}
  const visiting = new Set<string>()

  const calc = (id: string): XY | null => {
    if (id in out) return out[id]
    const p = byId.get(id)
    if (!p || visiting.has(id)) return null
    visiting.add(id)
    const ds = deps(p.def).map(calc)
    visiting.delete(id)
    let v: XY | null = null
    if (!ds.includes(null)) {
      const q = ds as XY[]
      const def = p.def
      switch (def.t) {
        case 'free': v = { x: def.x, y: def.y }; break
        case 'mid': v = { x: (q[0].x + q[1].x) / 2, y: (q[0].y + q[1].y) / 2 }; break
        case 'foot': v = footOf(q[0], q[1], q[2]); break
        case 'circumcenter': v = circumcenter(q[0], q[1], q[2]); break
        case 'centroid': v = { x: (q[0].x + q[1].x + q[2].x) / 3, y: (q[0].y + q[1].y + q[2].y) / 3 }; break
        case 'intersect': v = lineIntersection(q[0], q[1], q[2], q[3]); break
      }
    }
    out[id] = v
    return v
  }
  for (const p of c.points) calc(p.id)
  return out
}

/** Kéo một điểm tự do. Điểm dựng (trung điểm, chân đường cao...) thì không kéo được: trả lại đúng hình cũ. */
export function movePoint(c: Construction, id: string, x: number, y: number): Construction {
  const p = c.points.find((q) => q.id === id)
  if (!p || p.def.t !== 'free') return c
  const nx = Math.round(Math.min(GEO_W - 8, Math.max(8, x)) * 10) / 10
  const ny = Math.round(Math.min(GEO_H - 8, Math.max(8, y)) * 10) / 10
  return { ...c, points: c.points.map((q) => (q.id === id ? { ...q, def: { t: 'free', x: nx, y: ny } } : q)) }
}

export function freePointIds(c: Construction): string[] {
  return c.points.filter((p) => p.def.t === 'free').map((p) => p.id)
}

export function distance(a: XY, b: XY): number {
  return Math.hypot(a.x - b.x, a.y - b.y)
}

/** Góc tại đỉnh `at` (độ), giữa hai tia at→a và at→b. */
export function angleDeg(a: XY, at: XY, b: XY): number {
  const v1 = { x: a.x - at.x, y: a.y - at.y }
  const v2 = { x: b.x - at.x, y: b.y - at.y }
  const n = Math.hypot(v1.x, v1.y) * Math.hypot(v2.x, v2.y)
  if (n < 1e-12) return 0
  const cos = Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y) / n))
  return (Math.acos(cos) * 180) / Math.PI
}

/** Đơn vị hiển thị: 40 đơn vị toạ độ = 1 cm, để số đo đọc như trên vở. */
export const UNITS_PER_CM = 40

export function measureText(c: Construction, m: Measure, solved: Solved = solve(c)): string {
  const lab = (id: string) => c.points.find((p) => p.id === id)?.label ?? '?'
  if (m.t === 'length') {
    const a = solved[m.a]
    const b = solved[m.b]
    if (!a || !b) return `${lab(m.a)}${lab(m.b)} = ?`
    return `${lab(m.a)}${lab(m.b)} ≈ ${(distance(a, b) / UNITS_PER_CM).toFixed(1).replace('.', ',')} cm`
  }
  const a = solved[m.a]
  const at = solved[m.at]
  const b = solved[m.b]
  if (!a || !at || !b) return `góc ${lab(m.a)}${lab(m.at)}${lab(m.b)} = ?`
  return `∠${lab(m.a)}${lab(m.at)}${lab(m.b)} ≈ ${Math.round(angleDeg(a, at, b))}°`
}

/* ---------- Hình mẫu cho bài Toán 9 ---------- */

const free = (id: string, label: string, x: number, y: number): GPoint => ({ id, label, def: { t: 'free', x, y } })
const tri = (): GPoint[] => [free('A', 'A', 170, 50), free('B', 'B', 70, 280), free('C', 'C', 400, 280)]

export type GeoTemplate = 'triangle' | 'altitude' | 'median' | 'circumcircle' | 'rightTriangleAltitude'

export const GEO_TEMPLATES: { key: GeoTemplate; label: string; hint: string }[] = [
  { key: 'triangle', label: 'Tam giác ABC', hint: 'Ba đỉnh kéo được, có số đo góc' },
  { key: 'altitude', label: 'Đường cao AH', hint: 'H là chân đường vuông góc từ A xuống BC' },
  { key: 'median', label: 'Trung tuyến AM', hint: 'M là trung điểm BC' },
  { key: 'circumcircle', label: 'Đường tròn ngoại tiếp', hint: 'O là giao ba đường trung trực' },
  { key: 'rightTriangleAltitude', label: 'Tam giác vuông, đường cao', hint: 'Hệ thức lượng: góc A vuông, kéo B, C' },
]

export function makeTemplate(key: GeoTemplate): Construction {
  switch (key) {
    case 'triangle':
      return {
        points: tri(),
        objects: [{ t: 'polygon', pts: ['A', 'B', 'C'] }],
        measures: [{ t: 'angle', a: 'B', at: 'A', b: 'C' }, { t: 'angle', a: 'A', at: 'B', b: 'C' }, { t: 'angle', a: 'A', at: 'C', b: 'B' }],
      }
    case 'altitude':
      return {
        points: [...tri(), { id: 'H', label: 'H', def: { t: 'foot', p: 'A', a: 'B', b: 'C' } }],
        objects: [{ t: 'polygon', pts: ['A', 'B', 'C'] }, { t: 'segment', a: 'A', b: 'H', dashed: true }, { t: 'right', at: 'H', a: 'A', b: 'C' }],
        measures: [{ t: 'length', a: 'A', b: 'H' }, { t: 'length', a: 'B', b: 'C' }],
      }
    case 'median':
      return {
        points: [...tri(), { id: 'M', label: 'M', def: { t: 'mid', a: 'B', b: 'C' } }],
        objects: [{ t: 'polygon', pts: ['A', 'B', 'C'] }, { t: 'segment', a: 'A', b: 'M' }],
        measures: [{ t: 'length', a: 'B', b: 'M' }, { t: 'length', a: 'M', b: 'C' }],
      }
    case 'circumcircle':
      return {
        points: [...tri(), { id: 'O', label: 'O', def: { t: 'circumcenter', a: 'A', b: 'B', c: 'C' } }],
        objects: [{ t: 'polygon', pts: ['A', 'B', 'C'] }, { t: 'circle', center: 'O', through: 'A' }],
        measures: [{ t: 'length', a: 'O', b: 'A' }, { t: 'length', a: 'O', b: 'B' }, { t: 'length', a: 'O', b: 'C' }],
      }
    case 'rightTriangleAltitude':
      /* Góc A luôn vuông khi kéo: A là chân đường vuông góc hạ từ C xuống đường thẳng BP,
         với P là điểm phụ không nhãn (kéo P để đổi hình dạng tam giác). */
      return {
        points: [
          free('B', 'B', 60, 290), free('C', 'C', 420, 290), free('P', '', 190, 60),
          { id: 'A', label: 'A', def: { t: 'foot', p: 'C', a: 'B', b: 'P' } },
          { id: 'H', label: 'H', def: { t: 'foot', p: 'A', a: 'B', b: 'C' } },
        ],
        objects: [
          { t: 'polygon', pts: ['A', 'B', 'C'] }, { t: 'segment', a: 'A', b: 'H', dashed: true },
          { t: 'right', at: 'A', a: 'B', b: 'C' }, { t: 'right', at: 'H', a: 'A', b: 'C' },
        ],
        measures: [{ t: 'length', a: 'A', b: 'H' }, { t: 'length', a: 'B', b: 'H' }, { t: 'length', a: 'H', b: 'C' }],
      }
  }
}

/** Điểm nào hiện chấm kéo được. Điểm phụ không nhãn (dùng để dựng) thì ẩn nhãn nhưng vẫn kéo được. */
export function isDraggable(c: Construction, id: string): boolean {
  return c.points.find((p) => p.id === id)?.def.t === 'free'
}
