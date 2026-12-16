/**
 * Đọc đề dán theo khuôn ex_test (khuôn LaTeX quen thuộc của GV Toán, cũng là khuôn kho đề LMS TS10 xuất ra).
 * Bản gọn của bản đầu: trắc nghiệm (\choice), đúng sai (\choiceTF), trả lời ngắn (\shortans),
 * tự luận (không có lựa chọn), và lời giải (\loigiai). Đáp án đánh dấu bằng \True.
 *
 * Không chạy LaTeX: chỉ tách cấu trúc. Phần toán $...$ trong câu do KaTeX vẽ ở giao diện.
 * Viết lại riêng cho Schooli, không chép mã LMS (LMS_TS10 chỉ đọc tham chiếu).
 */

export type QuestionType = 'mc' | 'tf' | 'short' | 'essay'

export interface ExamChoice { text: string; correct: boolean }

export interface ExamQuestion {
  id: string
  no: number
  type: QuestionType
  stem: string
  choices: ExamChoice[]
  /** Đáp án trả lời ngắn. */
  answer: string | null
  solution: string | null
}

export interface ParseResult {
  questions: ExamQuestion[]
  /** Lỗi bằng tiếng Việt, kèm số câu, để GV sửa đúng chỗ. */
  errors: string[]
}

export const QUESTION_TYPE_LABEL: Record<QuestionType, string> = {
  mc: 'Trắc nghiệm', tf: 'Đúng / Sai', short: 'Trả lời ngắn', essay: 'Tự luận',
}

export const MAX_EXAM_CHARS = 30000
export const MAX_QUESTIONS = 40

/** Đọc một nhóm {…} bắt đầu tại vị trí `open` (ký tự '{'). Bỏ qua \{ và \}. Trả về nội dung và vị trí sau '}'. */
export function readGroup(src: string, open: number): { body: string; end: number } | null {
  if (src[open] !== '{') return null
  let depth = 0
  for (let i = open; i < src.length; i++) {
    const ch = src[i]
    if (ch === '\\') { i++; continue }
    if (ch === '{') depth++
    else if (ch === '}') {
      depth--
      if (depth === 0) return { body: src.slice(open + 1, i), end: i + 1 }
    }
  }
  return null
}

/** Đọc liên tiếp các nhóm {…}{…} sau lệnh, cho phép khoảng trắng và xuống dòng giữa các nhóm. */
function readGroups(src: string, from: number): { groups: string[]; end: number } {
  const groups: string[] = []
  let i = from
  for (;;) {
    let j = i
    while (j < src.length && /\s/.test(src[j])) j++
    /* Bỏ qua tham số tuỳ chọn [..] như \shortans[oly]{...} */
    if (src[j] === '[') {
      const close = src.indexOf(']', j)
      if (close < 0) break
      j = close + 1
      while (j < src.length && /\s/.test(src[j])) j++
    }
    const g = readGroup(src, j)
    if (!g) break
    groups.push(g.body)
    i = g.end
  }
  return { groups, end: i }
}

/** Tìm lệnh \name rồi lấy các nhóm theo sau; trả về phần văn bản đã bỏ lệnh đó. */
function takeCommand(src: string, name: string): { groups: string[]; rest: string } | null {
  const re = new RegExp(`\\\\${name}(?![A-Za-z])`)
  const m = re.exec(src)
  if (!m) return null
  const { groups, end } = readGroups(src, m.index + m[0].length)
  return { groups, rest: src.slice(0, m.index) + src.slice(end) }
}

function cleanText(s: string): string {
  return s
    .replace(/(^|[^\\])%[^\n]*/g, '$1') // bỏ chú thích %
    .replace(/\\(begin|end)\{(center|enumerate|itemize)\}/g, '')
    .replace(/\\item\[([^\]]*)\]/g, '\n$1 ')
    .replace(/\\item\b/g, '\n• ')
    .replace(/\\(textbf|textit|emph)\{([^{}]*)\}/g, '$2')
    .replace(/\\\\(\s|$)/g, '\n')
    .replace(/\\(hfill|par|noindent|medskip|bigskip|smallskip)\b/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function parseChoices(groups: string[]): ExamChoice[] {
  return groups.map((g) => {
    const correct = /\\True(?![A-Za-z])/.test(g)
    return { text: cleanText(g.replace(/\\True(?![A-Za-z])/g, '')), correct }
  })
}

/** Tách đề dán thành các câu. Không có \begin{ex} nào thì coi cả đoạn là một câu tự luận. */
export function parseExTest(input: string): ParseResult {
  const errors: string[] = []
  if (input.length > MAX_EXAM_CHARS) return { questions: [], errors: [`Đề dài quá ${MAX_EXAM_CHARS.toLocaleString('vi-VN')} ký tự, anh/chị tách thành nhiều lần dán.`] }
  const src = input.replace(/\r/g, '')
  const blocks: string[] = []
  const re = /\\begin\{ex\}([\s\S]*?)\\end\{ex\}/g
  let m: RegExpExecArray | null
  while ((m = re.exec(src))) blocks.push(m[1])
  const opens = (src.match(/\\begin\{ex\}/g) ?? []).length
  if (opens > blocks.length) errors.push(`Có ${opens - blocks.length} câu thiếu \\end{ex}.`)
  if (blocks.length === 0) {
    const text = cleanText(src)
    if (!text) return { questions: [], errors: ['Chưa có nội dung đề.'] }
    blocks.push(src)
  }

  const questions: ExamQuestion[] = []
  blocks.slice(0, MAX_QUESTIONS).forEach((raw, idx) => {
    const no = idx + 1
    let body = raw.replace(/^\s*%\[[^\]]*\](%\[[^\]]*\])*/, '')
    let solution: string | null = null
    const lg = takeCommand(body, 'loigiai')
    if (lg) {
      solution = cleanText(lg.groups[0] ?? '') || null
      body = lg.rest
    }
    let type: QuestionType = 'essay'
    let choices: ExamChoice[] = []
    let answer: string | null = null
    const tf = takeCommand(body, 'choiceTF')
    const mc = tf ? null : takeCommand(body, 'choice')
    const sa = tf || mc ? null : takeCommand(body, 'shortans')
    if (tf) {
      type = 'tf'
      choices = parseChoices(tf.groups)
      body = tf.rest
      if (choices.length !== 4) errors.push(`Câu ${no}: câu đúng sai thường có 4 ý, đề này có ${choices.length}.`)
    } else if (mc) {
      type = 'mc'
      choices = parseChoices(mc.groups)
      body = mc.rest
      const right = choices.filter((c) => c.correct).length
      if (choices.length < 2) errors.push(`Câu ${no}: trắc nghiệm cần ít nhất 2 lựa chọn.`)
      if (right !== 1) errors.push(`Câu ${no}: trắc nghiệm cần đúng 1 đáp án đánh dấu \\True, đề này có ${right}.`)
    } else if (sa) {
      type = 'short'
      answer = cleanText(sa.groups[0] ?? '') || null
      body = sa.rest
      if (!answer) errors.push(`Câu ${no}: \\shortans chưa có đáp án.`)
    }
    const stem = cleanText(body)
    if (!stem) errors.push(`Câu ${no}: chưa có đề bài.`)
    questions.push({ id: `q${no}`, no, type, stem, choices, answer, solution })
  })
  if (blocks.length > MAX_QUESTIONS) errors.push(`Chỉ lấy ${MAX_QUESTIONS} câu đầu, còn ${blocks.length - MAX_QUESTIONS} câu chưa lấy.`)
  return { questions, errors }
}

/** Câu đã giấu đáp án và lời giải: bản gửi cho máy HS khi GV chưa bấm hiện. */
export function hideAnswers(q: ExamQuestion): ExamQuestion {
  return { ...q, choices: q.choices.map((c) => ({ ...c, correct: false })), answer: null, solution: null }
}

/**
 * Tách văn bản thành đoạn chữ và đoạn toán ($...$, $$...$$, \(...\), \[...\]) để giao diện vẽ bằng KaTeX.
 * Dấu \$ là ký hiệu tiền, không phải toán.
 */
export type Segment = { math: false; text: string } | { math: true; text: string; display: boolean }

export function splitMath(s: string): Segment[] {
  const out: Segment[] = []
  const re = /\$\$([\s\S]+?)\$\$|(?<!\\)\$([^$]+?)(?<!\\)\$|\\\(([\s\S]+?)\\\)|\\\[([\s\S]+?)\\\]/g
  let last = 0
  let m: RegExpExecArray | null
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ math: false, text: s.slice(last, m.index).replace(/\\\$/g, '$') })
    const display = m[1] !== undefined || m[4] !== undefined
    out.push({ math: true, text: (m[1] ?? m[2] ?? m[3] ?? m[4]).trim(), display })
    last = m.index + m[0].length
  }
  if (last < s.length) out.push({ math: false, text: s.slice(last).replace(/\\\$/g, '$') })
  return out
}

export const SAMPLE_EXAM = String.raw`\begin{ex}%[9D4-1]
Cho hàm số $y = ax^2$ có đồ thị đi qua điểm $A(2; 2)$. Giá trị của $a$ là
\choice
{$a = 2$}
{\True $a = \dfrac{1}{2}$}
{$a = 4$}
{$a = -\dfrac{1}{2}$}
\loigiai{Thay $x = 2$, $y = 2$ vào $y = ax^2$: $2 = 4a$ nên $a = \dfrac{1}{2}$.}
\end{ex}

\begin{ex}%[9D4-2]
Cho hàm số $y = -x^2$. Xét tính đúng sai của các mệnh đề sau.
\choiceTF
{\True Đồ thị nằm phía dưới trục hoành.}
{Hàm số đồng biến khi $x > 0$.}
{\True Điểm $M(-1; -1)$ thuộc đồ thị.}
{Giá trị lớn nhất của hàm số là $1$.}
\loigiai{$a = -1 < 0$ nên đồ thị nằm dưới trục hoành, hàm nghịch biến khi $x > 0$, giá trị lớn nhất là $0$ tại $x = 0$.}
\end{ex}

\begin{ex}%[9D4-3]
Tìm hoành độ dương của giao điểm giữa $(P)\colon y = x^2$ và $(d)\colon y = x + 2$.
\shortans{2}
\loigiai{Phương trình hoành độ giao điểm $x^2 - x - 2 = 0$ có nghiệm $x = -1$ và $x = 2$.}
\end{ex}`
