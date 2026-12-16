import { describe, expect, it } from 'vitest'
import { codeMatches, newPairCode, pairPayload, pairStatus, PAIR_TTL_MS, secondsLeft, spacedCode } from './pairing'

describe('ghép điện thoại (bản thử)', () => {
  const seq = (vals: number[]) => { let i = 0; return () => vals[i++ % vals.length] }
  it('tạo mã 6 chữ số, hết hạn sau 5 phút', () => {
    const p = newPairCode(1000, seq([0.48, 0.21, 0.99, 0.0, 0.5, 0.33]))
    expect(p.code).toBe('429053')
    expect(p.expiresAt - p.createdAt).toBe(PAIR_TTL_MS)
    expect(pairStatus(p, 1000, false)).toBe('waiting')
    expect(pairStatus(p, 1000 + PAIR_TTL_MS, false)).toBe('expired')
    expect(pairStatus(p, 1000 + PAIR_TTL_MS, true)).toBe('connected')
    expect(secondsLeft(p, 1000 + 61_500)).toBe(239)
  })
  it('rnd trả về sát 1 vẫn chỉ ra chữ số', () => {
    expect(newPairCode(0, () => 0.9999999).code).toBe('999999')
  })
  it('nội dung QR không phải đường dẫn', () => {
    const p = newPairCode(0, () => 0.1)
    const s = pairPayload(p)
    expect(s.startsWith('SCHOOLI-GHEP-111111')).toBe(true)
    expect(s).not.toMatch(/https?:|www\./)
  })
  it('gõ tay mã có khoảng trắng; mã hết hạn thì không nhận', () => {
    const p = newPairCode(0, () => 0.4)
    expect(spacedCode(p.code)).toBe('444 444')
    expect(codeMatches(p, '444 444', 10)).toBe(true)
    expect(codeMatches(p, '444445', 10)).toBe(false)
    expect(codeMatches(p, '444444', PAIR_TTL_MS)).toBe(false)
  })
})
