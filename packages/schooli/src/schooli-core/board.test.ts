import { describe, expect, it } from 'vitest'
import {
  applyBoardOp, BOARD_W, emptyPage, inverseOf, itemHit, movePatch, newDoc, parseDoc, simplifyPoints,
  type BoardDoc, type BoardItem, type BoardOp, type StrokeItem,
} from './board'

const now = new Date('2026-12-11T12:00:00Z')
const stroke = (id: string, by = 'gv', points = [10, 10, 50, 50]): StrokeItem => ({ id, by, kind: 'stroke', color: 'ink', width: 3, points })
const doc0 = (): BoardDoc => newDoc('d', 'p1', now)

describe('bảng nhiều trang', () => {
  it('thêm nét tăng rev và lưu đúng trang', () => {
    const d = applyBoardOp(doc0(), { t: 'add', pageId: 'p1', item: stroke('s1') }, now)
    expect(d.rev).toBe(1)
    expect(d.pages[0].items).toHaveLength(1)
  })

  it('lệnh sai trang hoặc trùng mã thì trả lại đúng bảng cũ', () => {
    const d = doc0()
    expect(applyBoardOp(d, { t: 'add', pageId: 'khong_co', item: stroke('s1') }, now)).toBe(d)
    const d1 = applyBoardOp(d, { t: 'add', pageId: 'p1', item: stroke('s1') }, now)
    expect(applyBoardOp(d1, { t: 'add', pageId: 'p1', item: stroke('s1') }, now)).toBe(d1)
  })

  it('nét thiếu điểm hay chữ rỗng bị từ chối', () => {
    const d = doc0()
    expect(applyBoardOp(d, { t: 'add', pageId: 'p1', item: stroke('s1', 'gv', [1]) }, now)).toBe(d)
    const text: BoardItem = { id: 't', by: 'gv', kind: 'text', x: 0, y: 0, text: '   ', color: 'ink', size: 24 }
    expect(applyBoardOp(d, { t: 'add', pageId: 'p1', item: text }, now)).toBe(d)
  })

  it('kẹp toạ độ trong khung bảng', () => {
    const d = applyBoardOp(doc0(), { t: 'add', pageId: 'p1', item: stroke('s1', 'gv', [-50, 10, 99999, 20]) }, now)
    const pts = (d.pages[0].items[0] as StrokeItem).points
    expect(pts[0]).toBe(0)
    expect(pts[2]).toBe(BOARD_W)
  })

  it('lệnh sửa không đổi được mã, loại, người tạo', () => {
    const d = applyBoardOp(doc0(), { t: 'add', pageId: 'p1', item: stroke('s1') }, now)
    const d2 = applyBoardOp(d, { t: 'update', pageId: 'p1', id: 's1', patch: { by: 'hs', kind: 'text', width: 8 } as Partial<BoardItem> }, now)
    const it0 = d2.pages[0].items[0] as StrokeItem
    expect(it0.by).toBe('gv')
    expect(it0.kind).toBe('stroke')
    expect(it0.width).toBe(8)
  })

  it('không xoá được trang cuối cùng', () => {
    const d = doc0()
    expect(applyBoardOp(d, { t: 'removePage', pageId: 'p1' }, now)).toBe(d)
  })

  it('mọi lệnh đều hoàn tác được về đúng trạng thái trước', () => {
    let d = applyBoardOp(doc0(), { t: 'add', pageId: 'p1', item: stroke('s1') }, now)
    d = applyBoardOp(d, { t: 'add', pageId: 'p1', item: stroke('s2') }, now)
    const ops: BoardOp[] = [
      { t: 'add', pageId: 'p1', item: stroke('s3') },
      { t: 'remove', pageId: 'p1', ids: ['s1'] },
      { t: 'update', pageId: 'p1', id: 's2', patch: movePatch(d.pages[0].items[1], 30, 40) },
      { t: 'addPage', page: emptyPage('p2', 'grid'), index: 1 },
      { t: 'setPaper', pageId: 'p1', paper: 'twoCol' },
      { t: 'setBackground', pageId: 'p1', background: { assetId: 'a1', source: 'de.pdf', pageNo: 1 } },
    ]
    for (const op of ops) {
      const inv = inverseOf(d, op)
      expect(inv).not.toBeNull()
      const after = applyBoardOp(d, op, now)
      const back = applyBoardOp(after, inv!, now)
      expect(back.pages).toEqual(d.pages)
    }
  })

  it('hoàn tác xoá giữ đúng vị trí cũ trong danh sách', () => {
    let d = doc0()
    for (const id of ['a', 'b', 'c']) d = applyBoardOp(d, { t: 'add', pageId: 'p1', item: stroke(id) }, now)
    const op: BoardOp = { t: 'remove', pageId: 'p1', ids: ['b'] }
    const back = applyBoardOp(applyBoardOp(d, op, now), inverseOf(d, op)!, now)
    expect(back.pages[0].items.map((i) => i.id)).toEqual(['a', 'b', 'c'])
  })

  it('tẩy chạm đúng nét, không chạm nét ở xa', () => {
    const s = stroke('s', 'gv', [0, 0, 100, 0])
    expect(itemHit(s, 50, 3, 4)).toBe(true)
    expect(itemHit(s, 50, 30, 4)).toBe(false)
  })

  it('rút gọn nét giữ điểm đầu và cuối', () => {
    const pts = [0, 0, 0.5, 0, 1, 0, 1.2, 0, 10, 0]
    const out = simplifyPoints(pts, 2)
    expect(out.slice(0, 2)).toEqual([0, 0])
    expect(out.slice(-2)).toEqual([10, 0])
    expect(out.length).toBeLessThan(pts.length)
  })

  it('đọc lại bảng đã lưu, sai dạng thì null', () => {
    const d = applyBoardOp(doc0(), { t: 'add', pageId: 'p1', item: stroke('s1') }, now)
    expect(parseDoc(JSON.parse(JSON.stringify(d)))).not.toBeNull()
    expect(parseDoc({ id: 'x' })).toBeNull()
    expect(parseDoc({ ...d, pages: [{ id: 'p', paper: 'giay_la', items: [] }] })).toBeNull()
  })
})
