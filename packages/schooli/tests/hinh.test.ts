/// <reference types="node" />
/**
 * Hình SVG của câu mẫu được vẽ từ tệp .ve bằng src/hinh/ve-hinh.ts.
 * Đổi tệp .ve thì chạy `npm run tao-hinh` để vẽ lại .svg, rồi `npm test`.
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { docMa, sangTikz, veSvg } from '../src/tich-hop'

const THU_MUC = new URL('../mau/hinh/', import.meta.url)
const tep = readdirSync(THU_MUC).filter((f) => f.endsWith('.ve'))

describe('hình SVG từ ngôn ngữ vẽ', () => {
  it('có 3 hình mẫu', () => expect(tep.length).toBe(3))
  for (const f of tep) {
    it(f, () => {
      const m = docMa(readFileSync(new URL(f, THU_MUC), 'utf8'))
      expect(m.loi).toEqual([])
      const svg = veSvg(m)
      expect(svg.startsWith('<svg')).toBe(true)
      expect(svg).not.toMatch(/<script|on\w+=|javascript:/i)
      expect(svg).toContain('fill="#fff')
      expect(sangTikz(m)).toContain('\\begin{tikzpicture}')
      const dich = new URL(f.replace(/\.ve$/, '.svg'), THU_MUC)
      if (process.env.TAO_HINH === '1') writeFileSync(dich, svg + '\n')
      expect(readFileSync(dich, 'utf8').trim()).toBe(svg.trim())
    })
  }
})
