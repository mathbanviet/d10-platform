/**
 * Đổi chữ có công thức ($...$) thành HTML để chèn vào trang, không phụ thuộc React hay khung nào.
 * Phần chữ được thoát ký tự HTML; phần toán vẽ bằng KaTeX (trust tắt). Công thức sai cú pháp
 * hiện nguyên văn trong khung đỏ nhạt để GV sửa, không làm vỡ trang.
 *
 * Trang cần nạp CSS của KaTeX một lần: import 'katex/dist/katex.min.css' (hoặc thẻ <link> tương đương).
 */
import { splitMath } from '../schooli-core/exam'
import { renderFormula } from '../schooli-core/formula'

export function thoatHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

export function hienNoiDung(text: string): string {
  return splitMath(text ?? '').map((seg) => {
    if (!seg.math) return thoatHtml(seg.text).replace(/\n/g, '<br>')
    const r = renderFormula(seg.text, seg.display)
    return r.ok ? r.html : `<code class="loi-cong-thuc" title="${thoatHtml(r.error)}">${thoatHtml(seg.text)}</code>`
  }).join('')
}

/** Đếm công thức lỗi trong một đoạn: dùng ở màn GV xem trước khi phát mã. */
export function congThucLoi(text: string): string[] {
  return splitMath(text ?? '').flatMap((seg) => {
    if (!seg.math) return []
    const r = renderFormula(seg.text, seg.display)
    return r.ok ? [] : [`${seg.text}: ${r.error}`]
  })
}
