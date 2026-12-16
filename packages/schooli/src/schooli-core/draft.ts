/**
 * Nháp bảng trên máy GV và tệp buổi học.
 *
 * - Nháp: mỗi lần bảng đổi, máy GV giữ một bản sao. Mất mạng vẫn viết tiếp được; có mạng lại thì
 *   bản thật đẩy các lệnh còn chờ lên máy chủ. Bản đầu chưa có máy chủ nên nháp chủ yếu để mở lại bảng
 *   khi dữ liệu trong trình duyệt bị xoá.
 * - Tệp buổi (.schooli.json): chỉ chứa bảng giảng của GV (kèm ảnh nền PDF, ảnh chèn). Không chứa vở,
 *   câu trả lời hay tên học sinh, vì đó là dữ liệu của trẻ, không được mang ra ngoài theo tệp.
 */
import { MAX_PAGES, parseDoc, type BoardDoc } from './board'

export const SESSION_FILE_FORMAT = 'schooli.bang.v1'
export const MAX_SESSION_FILE_CHARS = 40 * 1024 * 1024

export interface SessionFile {
  format: typeof SESSION_FILE_FORMAT
  savedAt: string
  className: string
  topic: string
  board: BoardDoc
  /** Ảnh của bảng: mã tệp → data URL. */
  assets: Record<string, string>
}

export function assetIdsOf(doc: BoardDoc): string[] {
  const ids = new Set<string>()
  for (const p of doc.pages) {
    if (p.background?.assetId) ids.add(p.background.assetId)
    for (const it of p.items) if (it.kind === 'image') ids.add(it.assetId)
  }
  return [...ids]
}

export function buildSessionFile(board: BoardDoc, meta: { className: string; topic: string }, assets: Record<string, string>, now: Date): SessionFile {
  const keep: Record<string, string> = {}
  for (const id of assetIdsOf(board)) if (assets[id]) keep[id] = assets[id]
  return { format: SESSION_FILE_FORMAT, savedAt: now.toISOString(), className: meta.className, topic: meta.topic, board, assets: keep }
}

/** Tên tệp gợi ý: lớp, chủ đề, ngày. Bỏ dấu và ký tự lạ để mọi máy đọc được. */
export function sessionFileName(meta: { className: string; topic: string }, now: Date): string {
  const plain = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)
  const d = now.toISOString().slice(0, 10)
  return `${plain(meta.className) || 'lop'}_${plain(meta.topic) || 'bang'}_${d}.schooli.json`
}

export type ParsedSessionFile = { ok: true; file: SessionFile } | { ok: false; error: string }

export function parseSessionFile(text: string): ParsedSessionFile {
  if (text.length > MAX_SESSION_FILE_CHARS) return { ok: false, error: 'Tệp lớn quá 40 MB.' }
  let raw: unknown
  try { raw = JSON.parse(text) } catch { return { ok: false, error: 'Đây không phải tệp bảng của Schooli.' } }
  if (!raw || typeof raw !== 'object') return { ok: false, error: 'Đây không phải tệp bảng của Schooli.' }
  const r = raw as Record<string, unknown>
  if (r.format !== SESSION_FILE_FORMAT) return { ok: false, error: 'Tệp không đúng dạng bảng Schooli (thiếu dấu nhận dạng).' }
  const board = parseDoc(r.board)
  if (!board) return { ok: false, error: 'Bảng trong tệp bị hỏng.' }
  if (board.pages.length > MAX_PAGES) return { ok: false, error: `Tệp có ${board.pages.length} trang, bảng chỉ nhận tối đa ${MAX_PAGES}.` }
  const assets: Record<string, string> = {}
  if (r.assets && typeof r.assets === 'object') {
    for (const [k, v] of Object.entries(r.assets as Record<string, unknown>)) {
      /* Chỉ nhận ảnh. Không nhận tệp chạy được hay trang web. */
      if (typeof v === 'string' && /^data:image\/(png|jpeg|gif|webp);base64,/.test(v)) assets[k] = v
    }
  }
  const missing = assetIdsOf(board).filter((id) => !assets[id])
  return {
    ok: true,
    file: {
      format: SESSION_FILE_FORMAT,
      savedAt: typeof r.savedAt === 'string' ? r.savedAt : '',
      className: typeof r.className === 'string' ? r.className.slice(0, 120) : '',
      topic: typeof r.topic === 'string' ? r.topic.slice(0, 200) : '',
      board: missing.length ? stripAssets(board, new Set(missing)) : board,
      assets,
    },
  }
}

/** Bỏ ảnh thiếu dữ liệu (tệp bị cắt) thay vì để ô trống không rõ lý do. */
function stripAssets(doc: BoardDoc, missing: Set<string>): BoardDoc {
  return {
    ...doc,
    pages: doc.pages.map((p) => ({
      ...p,
      background: p.background && missing.has(p.background.assetId) ? null : p.background,
      items: p.items.filter((i) => !(i.kind === 'image' && missing.has(i.assetId))),
    })),
  }
}

/** Đổi mã ảnh sau khi lưu lại vào kho tệp của máy này. */
export function remapAssets(doc: BoardDoc, map: Record<string, string>): BoardDoc {
  return {
    ...doc,
    pages: doc.pages.map((p) => ({
      ...p,
      background: p.background ? { ...p.background, assetId: map[p.background.assetId] ?? p.background.assetId } : null,
      items: p.items.map((i) => (i.kind === 'image' ? { ...i, assetId: map[i.assetId] ?? i.assetId } : i)),
    })),
  }
}

export interface Draft { sessionId: string; savedAt: string; board: BoardDoc }

/** Nháp có nội dung mà bảng hiện tại không có (bảng trống, hoặc nháp mới hơn). */
export function draftIsAhead(draft: Draft | null, board: BoardDoc): boolean {
  if (!draft) return false
  const items = (d: BoardDoc) => d.pages.reduce((n, p) => n + p.items.length + (p.background ? 1 : 0), 0)
  if (items(draft.board) === 0) return false
  if (items(board) === 0) return true
  return Date.parse(draft.board.updatedAt) > Date.parse(board.updatedAt) + 1000
}
