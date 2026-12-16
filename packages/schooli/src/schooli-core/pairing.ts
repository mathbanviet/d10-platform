/*
 * Ghép điện thoại bằng mã QR để chiếu vở giấy. BẢN THỬ: chưa có máy chủ chuyển hình,
 * nên mã chỉ dùng trong trang này; "điện thoại" là ảnh giả lập.
 * Khi làm thật cần dịch vụ chuyển hình (TURN/SFU). Giá tham khảo đọc ngày 13/12/2026 ở
 * developers.cloudflare.com/realtime/pricing: 1.000 GB đầu mỗi tháng miễn phí, sau đó 0,05 USD/GB.
 * Việc mở tài khoản dịch vụ chờ anh Hành duyệt.
 */

export const PAIR_TTL_MS = 5 * 60 * 1000
export const PAIR_CODE_LEN = 6

export interface PairCode { code: string; createdAt: number; expiresAt: number }
export type PairStatus = 'waiting' | 'connected' | 'expired'

/** Mã 6 chữ số. rnd trả về số trong [0,1). */
export function newPairCode(now: number, rnd: () => number = Math.random): PairCode {
  let code = ''
  for (let i = 0; i < PAIR_CODE_LEN; i++) code += String(Math.min(9, Math.floor(rnd() * 10)))
  return { code, createdAt: now, expiresAt: now + PAIR_TTL_MS }
}

export function pairStatus(p: PairCode, now: number, connected: boolean): PairStatus {
  if (connected) return 'connected'
  return now >= p.expiresAt ? 'expired' : 'waiting'
}

export function secondsLeft(p: PairCode, now: number): number {
  return Math.max(0, Math.ceil((p.expiresAt - now) / 1000))
}

/** Nội dung mã QR ở bản thử: chỉ là chữ, không phải đường dẫn, quét ra không mở trang nào. */
export function pairPayload(p: PairCode): string {
  return `SCHOOLI-GHEP-${p.code} (ban thu, chua co may chu)`
}

/** Mã cô đọc to cho em gõ tay khi điện thoại không quét được: "482 913". */
export function spacedCode(code: string): string {
  return code.length === 6 ? `${code.slice(0, 3)} ${code.slice(3)}` : code
}

/** Kiểm tra mã em gõ tay (bỏ khoảng trắng). */
export function codeMatches(p: PairCode, typed: string, now: number): boolean {
  return now < p.expiresAt && typed.replace(/\s+/g, '') === p.code
}
