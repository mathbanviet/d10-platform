import { describe, expect, it } from 'vitest'
import { angleDeg, makeTemplate, measureText, movePoint, solve, GEO_TEMPLATES, type Construction } from './geometry'
import { fmtNum, intersect, lineLatex, parabolaLatex, parseGraphSpec } from './graph'
import { renderFormula } from './formula'

describe('hình học động', () => {
  it('mọi hình mẫu dựng được hết điểm', () => {
    for (const t of GEO_TEMPLATES) {
      const c = makeTemplate(t.key)
      const s = solve(c)
      for (const p of c.points) expect(s[p.id], `${t.key}.${p.id}`).not.toBeNull()
    }
  })

  it('chân đường cao luôn vuông góc khi kéo đỉnh', () => {
    let c = makeTemplate('altitude')
    c = movePoint(c, 'A', 300, 40)
    const s = solve(c)
    expect(angleDeg(s.A!, s.H!, s.C!)).toBeCloseTo(90, 6)
  })

  it('tam giác vuông giữ góc A vuông khi kéo B, C hoặc điểm phụ', () => {
    let c = makeTemplate('rightTriangleAltitude')
    for (const [id, x, y] of [['B', 90, 250], ['C', 380, 300], ['P', 260, 70]] as const) {
      c = movePoint(c, id, x, y)
      const s = solve(c)
      expect(angleDeg(s.B!, s.A!, s.C!)).toBeCloseTo(90, 6)
      /* Hệ thức lượng: AH² = HB · HC */
      const ah = Math.hypot(s.A!.x - s.H!.x, s.A!.y - s.H!.y)
      const hb = Math.hypot(s.B!.x - s.H!.x, s.B!.y - s.H!.y)
      const hc = Math.hypot(s.C!.x - s.H!.x, s.C!.y - s.H!.y)
      expect(ah * ah).toBeCloseTo(hb * hc, 3)
    }
  })

  it('tâm ngoại tiếp cách đều ba đỉnh', () => {
    const s = solve(makeTemplate('circumcircle'))
    const r = (p: string) => Math.hypot(s[p]!.x - s.O!.x, s[p]!.y - s.O!.y)
    expect(r('A')).toBeCloseTo(r('B'), 6)
    expect(r('B')).toBeCloseTo(r('C'), 6)
  })

  it('không kéo được điểm dựng', () => {
    const c = makeTemplate('median')
    expect(movePoint(c, 'M', 10, 10)).toBe(c)
  })

  it('ba điểm thẳng hàng thì không có tâm ngoại tiếp, không treo', () => {
    let c = makeTemplate('circumcircle')
    c = movePoint(movePoint(movePoint(c, 'A', 100, 100), 'B', 200, 100), 'C', 300, 100)
    expect(solve(c).O).toBeNull()
  })

  it('phụ thuộc vòng tròn trả null', () => {
    const c: Construction = {
      points: [{ id: 'X', label: 'X', def: { t: 'mid', a: 'Y', b: 'Y' } }, { id: 'Y', label: 'Y', def: { t: 'mid', a: 'X', b: 'X' } }],
      objects: [], measures: [],
    }
    expect(solve(c)).toEqual({ X: null, Y: null })
  })

  it('số đo viết kiểu Việt Nam', () => {
    const c = makeTemplate('median')
    expect(measureText(c, { t: 'length', a: 'B', b: 'C' })).toMatch(/^BC ≈ \d+,\d cm$/)
  })
})

describe('đồ thị y = ax² và đường thẳng', () => {
  it('cắt tại hai điểm: x² = x + 2', () => {
    const r = intersect(1, { m: 1, n: 2 })
    expect(r.delta).toBe(9)
    expect(r.points.map((p) => p.x)).toEqual([-1, 2])
    expect(r.points.map((p) => p.y)).toEqual([1, 4])
  })

  it('tiếp xúc: x² = 2x - 1', () => {
    const r = intersect(1, { m: 2, n: -1 })
    expect(r.points).toEqual([{ x: 1, y: 1 }])
    expect(r.verdict).toMatch(/tiếp xúc/)
  })

  it('không cắt: -x² = x + 1', () => {
    expect(intersect(-1, { m: 1, n: 1 }).points).toEqual([])
  })

  it('a = 0 thì không có parabol', () => {
    expect(intersect(0, { m: 1, n: 1 }).points).toEqual([])
  })

  it('viết số và công thức đúng kiểu', () => {
    expect(fmtNum(-0.5)).toBe('−0,5')
    expect(fmtNum(2)).toBe('2')
    expect(parabolaLatex(-0.5)).toBe('y = -0{,}5x^{2}')
    expect(lineLatex({ m: 1, n: -2 })).toBe('y = x - 2')
    expect(lineLatex({ m: 0, n: 3 })).toBe('y = 3')
  })

  it('đọc cấu hình đồ thị, kẹp khoảng vẽ', () => {
    expect(parseGraphSpec({ a: 1, range: 50, lines: [] })?.range).toBe(10)
    expect(parseGraphSpec({ a: 'x', range: 4, lines: [] })).toBeNull()
  })
})

describe('công thức', () => {
  it('vẽ được công thức đúng', () => {
    const r = renderFormula('\\dfrac{-b \\pm \\sqrt{\\Delta}}{2a}')
    expect(r.ok).toBe(true)
  })
  it('lỗi cú pháp ra câu tiếng Việt', () => {
    const r = renderFormula('\\frac{1')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toMatch(/chưa đúng cú pháp/)
  })
  it('không cho chèn đường link', () => {
    const r = renderFormula('\\href{javascript:alert(1)}{x}')
    if (r.ok) expect(r.html).not.toContain('javascript:')
  })
})
