/**
 * Vẽ công thức LaTeX bằng KaTeX, an toàn: trust tắt (không \href, \url, \includegraphics),
 * lỗi cú pháp trả về thông báo tiếng Việt thay vì làm vỡ bảng. Kế thừa ý từ PR #2 (EMS).
 */
import katex from 'katex'

export const MAX_FORMULA_LENGTH = 1000

export type FormulaResult = { ok: true; html: string } | { ok: false; error: string }

export function renderFormula(latex: string, display = false): FormulaResult {
  const src = latex.trim()
  if (!src) return { ok: false, error: 'Chưa có công thức.' }
  if (src.length > MAX_FORMULA_LENGTH) return { ok: false, error: `Công thức dài quá ${MAX_FORMULA_LENGTH} ký tự.` }
  try {
    const html = katex.renderToString(src, {
      displayMode: display,
      throwOnError: true,
      trust: false,
      strict: 'ignore',
      maxSize: 20,
      maxExpand: 200,
      output: 'html',
    })
    return { ok: true, html }
  } catch (e) {
    const msg = e instanceof Error ? e.message.replace(/^KaTeX parse error:\s*/, '') : String(e)
    return { ok: false, error: `Công thức chưa đúng cú pháp: ${msg}` }
  }
}

/** Mẫu chèn nhanh hay dùng trong Toán 9 và TS10. */
export const FORMULA_SNIPPETS: { label: string; latex: string }[] = [
  { label: 'Phân số', latex: '\\dfrac{a}{b}' },
  { label: 'Căn bậc hai', latex: '\\sqrt{x}' },
  { label: 'Luỹ thừa', latex: 'x^{2}' },
  { label: 'Hệ phương trình', latex: '\\begin{cases} x + y = 5 \\\\ 2x - y = 1 \\end{cases}' },
  { label: 'Nghiệm bậc hai', latex: 'x_{1,2} = \\dfrac{-b \\pm \\sqrt{\\Delta}}{2a}' },
  { label: 'Delta', latex: '\\Delta = b^{2} - 4ac' },
  { label: 'Vi-ét', latex: 'x_1 + x_2 = -\\dfrac{b}{a},\\quad x_1 x_2 = \\dfrac{c}{a}' },
  { label: 'Góc', latex: '\\widehat{ABC}' },
  { label: 'Tam giác', latex: '\\triangle ABC' },
  { label: 'Vuông góc', latex: 'AH \\perp BC' },
  { label: 'Song song', latex: 'a \\parallel b' },
  { label: 'Hệ thức lượng', latex: 'AH^{2} = HB \\cdot HC' },
  { label: 'sin, cos', latex: '\\sin \\alpha = \\dfrac{AC}{BC}' },
  { label: 'Hàm số', latex: 'y = ax^{2}\\ (a \\ne 0)' },
]
