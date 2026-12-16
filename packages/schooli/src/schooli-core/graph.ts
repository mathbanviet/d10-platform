/**
 * Đồ thị Toán 9: parabol y = ax² (a ≠ 0) và các đường thẳng y = mx + n, kèm giao điểm và Δ.
 * Đúng dạng bài TS10 "tìm toạ độ giao điểm của (P) và (d)". Hàm thuần, kiểm thử được.
 */

export interface LineSpec { m: number; n: number }
export interface GraphSpec {
  /** Hệ số a của parabol; 0 nghĩa là không vẽ parabol. */
  a: number
  lines: LineSpec[]
  /** Khoảng x hiển thị, đối xứng: từ -range đến range. */
  range: number
  showIntersections: boolean
}

export const DEFAULT_GRAPH: GraphSpec = { a: 1, lines: [{ m: 1, n: 2 }], range: 4, showIntersections: true }

export interface Intersection { x: number; y: number }

export interface IntersectResult {
  /** Δ của phương trình hoành độ giao điểm ax² - mx - n = 0. */
  delta: number
  points: Intersection[]
  /** Câu tiếng Việt: "(d) cắt (P) tại hai điểm", "tiếp xúc", "không cắt". */
  verdict: string
}

const EPS = 1e-9

/** Giao điểm của (P): y = ax² và (d): y = mx + n. */
export function intersect(a: number, line: LineSpec): IntersectResult {
  if (Math.abs(a) < EPS) {
    return { delta: Number.NaN, points: [], verdict: 'Chưa có parabol (a = 0).' }
  }
  const { m, n } = line
  /* ax² - mx - n = 0 */
  const delta = m * m + 4 * a * n
  if (delta < -EPS) return { delta, points: [], verdict: '(d) không cắt (P).' }
  if (Math.abs(delta) <= EPS) {
    const x = m / (2 * a)
    return { delta: 0, points: [{ x, y: a * x * x }], verdict: '(d) tiếp xúc với (P).' }
  }
  const s = Math.sqrt(delta)
  const xs = [(m - s) / (2 * a), (m + s) / (2 * a)].sort((p, q) => p - q)
  return { delta, points: xs.map((x) => ({ x, y: a * x * x })), verdict: '(d) cắt (P) tại hai điểm phân biệt.' }
}

/** Số hiển thị kiểu Việt Nam: dấu phẩy thập phân, tối đa 2 chữ số, bỏ số 0 thừa. */
export function fmtNum(v: number): string {
  if (!Number.isFinite(v)) return '?'
  const r = Math.round(v * 100) / 100
  const s = (Object.is(r, -0) ? 0 : r).toString()
  return s.replace('-', '−').replace('.', ',')
}

/** Công thức LaTeX của parabol, ví dụ y = -\frac{1}{2}x^2 viết gọn thành y = -0,5x^{2}. */
export function parabolaLatex(a: number): string {
  if (a === 1) return 'y = x^{2}'
  if (a === -1) return 'y = -x^{2}'
  return `y = ${fmtNum(a).replace('−', '-').replace(',', '{,}')}x^{2}`
}

export function lineLatex({ m, n }: LineSpec): string {
  const num = (v: number) => fmtNum(v).replace('−', '-').replace(',', '{,}')
  const mx = m === 0 ? '' : m === 1 ? 'x' : m === -1 ? '-x' : `${num(m)}x`
  const nn = n === 0 ? '' : n > 0 ? (mx ? ` + ${num(n)}` : num(n)) : (mx ? ` - ${num(-n)}` : num(n))
  return `y = ${mx || nn ? `${mx}${nn}` : '0'}`
}

/** Dãy điểm của parabol để vẽ bằng SVG, trong khung toạ độ toán học. */
export function parabolaPoints(a: number, range: number, steps = 80): Intersection[] {
  const out: Intersection[] = []
  for (let i = 0; i <= steps; i++) {
    const x = -range + (2 * range * i) / steps
    out.push({ x, y: a * x * x })
  }
  return out
}

/** Phép đổi từ toạ độ toán học sang toạ độ khung vẽ w x h, gốc O ở giữa, y hướng lên. */
export function toView(spec: GraphSpec, w: number, h: number): (p: Intersection) => { x: number; y: number } {
  const sx = w / (2 * spec.range)
  const yRange = (spec.range * h) / w
  const sy = h / (2 * yRange)
  return (p) => ({ x: w / 2 + p.x * sx, y: h / 2 - p.y * sy })
}

export function parseGraphSpec(v: unknown): GraphSpec | null {
  if (!v || typeof v !== 'object') return null
  const g = v as Record<string, unknown>
  const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x)
  if (!num(g.a) || !num(g.range) || !Array.isArray(g.lines)) return null
  if (!g.lines.every((l) => l && typeof l === 'object' && num((l as LineSpec).m) && num((l as LineSpec).n))) return null
  return { a: g.a as number, range: Math.min(10, Math.max(1, g.range as number)), lines: (g.lines as LineSpec[]).slice(0, 3), showIntersections: g.showIntersections !== false }
}
