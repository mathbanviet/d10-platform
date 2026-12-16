/** Mã ngẫu nhiên ngắn cho nét vẽ, trang, bài nộp. Có tiền tố để đọc log dễ hơn. */
export function newId(prefix: string): string {
  const rnd = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
    : Math.random().toString(36).slice(2, 14)
  return `${prefix}_${rnd}`
}
