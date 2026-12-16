/**
 * Đọc đề Word (.docx) thành khuôn ex_test để đưa vào hộp "Dán đề" (bản tối thiểu).
 *
 * Làm được:
 * - Chữ, công thức Word (OMML, loại gõ bằng Insert > Equation) chuyển sang LaTeX đặt trong $...$.
 * - Tách câu theo "Câu 1.", "Câu 2:"... Trắc nghiệm A. B. C. D.; đúng sai a) b) c) d);
 *   "Đáp số:" thành trả lời ngắn; "Lời giải" / "Hướng dẫn" thành lời giải.
 * - Đáp án đúng nhận theo cách GV hay đánh dấu trong Word: gạch chân, tô màu đỏ, hoặc tô nền chữ.
 * - Hình (png, jpg, gif) lấy ra kèm thứ tự; trong đề ghi [Hình 1], [Hình 2] để GV biết hình của câu nào.
 *
 * Chưa làm được (báo rõ cho GV):
 * - Công thức MathType (đối tượng OLE "Equation.DSMT"): chỗ đó ghi [MathType chưa đọc], đếm số chỗ.
 * - Hình dạng EMF / WMF (thường là ảnh xem trước của MathType): bỏ qua, có đếm.
 * - Bảng biểu chỉ lấy chữ theo từng ô, không giữ khung.
 *
 * Không chạy mã trong tệp, không tải gì từ mạng: chỉ giải nén và đọc XML.
 */
import { unzipSync, strFromU8 } from 'fflate'

export const MAX_DOCX_BYTES = 10 * 1024 * 1024

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const M = 'http://schemas.openxmlformats.org/officeDocument/2006/math'
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
const A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
const V = 'urn:schemas-microsoft-com:vml'

export interface DocxImage { no: number; name: string; mime: string; data: Uint8Array }

export interface DocxResult {
  /** Đề theo khuôn ex_test, GV xem và sửa được trước khi đặt lên bảng. */
  exTest: string
  images: DocxImage[]
  /** Câu báo cho GV, tiếng Việt. */
  warnings: string[]
  stats: { questions: number; formulas: number; mathType: number; images: number; skippedImages: number }
}

/* ---------- Công thức Word (OMML) sang LaTeX ---------- */

const SYMBOLS: Record<string, string> = {
  '≤': '\\le ', '≥': '\\ge ', '≠': '\\ne ', '±': '\\pm ', '∓': '\\mp ', '×': '\\times ', '÷': '\\div ', '·': '\\cdot ', '⋅': '\\cdot ',
  '∞': '\\infty ', '→': '\\to ', '⇒': '\\Rightarrow ', '⇔': '\\Leftrightarrow ', '⇐': '\\Leftarrow ', '↔': '\\leftrightarrow ',
  '∈': '\\in ', '∉': '\\notin ', '⊂': '\\subset ', '⊃': '\\supset ', '⊆': '\\subseteq ', '∪': '\\cup ', '∩': '\\cap ', '∅': '\\varnothing ',
  '∀': '\\forall ', '∃': '\\exists ', '∠': '\\angle ', '⊥': '\\perp ', '∥': '\\parallel ', '//': '\\parallel ', '≈': '\\approx ', '≡': '\\equiv ',
  '°': '^\\circ ', '…': '\\ldots ', '′': "'", '−': '-', '∆': '\\Delta ', 'Δ': '\\Delta ', 'π': '\\pi ', 'α': '\\alpha ', 'β': '\\beta ',
  'γ': '\\gamma ', 'δ': '\\delta ', 'ε': '\\varepsilon ', 'θ': '\\theta ', 'λ': '\\lambda ', 'μ': '\\mu ', 'σ': '\\sigma ', 'φ': '\\varphi ',
  'ω': '\\omega ', 'Ω': '\\Omega ', 'ℝ': '\\mathbb{R}', 'ℕ': '\\mathbb{N}', 'ℤ': '\\mathbb{Z}', 'ℚ': '\\mathbb{Q}', '∑': '\\sum ', '∫': '\\int ',
}

const ACCENTS: Record<string, string> = { '⃗': '\\overrightarrow', '→': '\\overrightarrow', '^': '\\hat', '̂': '\\hat', '¯': '\\overline', '̅': '\\overline', '~': '\\tilde', '̃': '\\tilde', '˙': '\\dot', '̇': '\\dot' }
const NARY: Record<string, string> = { '∑': '\\sum', '∏': '\\prod', '∫': '\\int', '∬': '\\iint', '∮': '\\oint', '⋃': '\\bigcup', '⋂': '\\bigcap' }
const FUNCS = new Set(['sin', 'cos', 'tan', 'cot', 'log', 'ln', 'lg', 'exp', 'lim', 'max', 'min'])

function texEscape(s: string): string {
  let out = ''
  for (const ch of s) {
    if (SYMBOLS[ch]) out += SYMBOLS[ch]
    else if (ch === '{' || ch === '}' || ch === '%' || ch === '#' || ch === '&') out += '\\' + ch
    else if (ch === '\\') out += '\\backslash '
    else out += ch
  }
  return out
}

function kids(el: Element, ns: string, local: string): Element[] {
  const out: Element[] = []
  for (const c of Array.from(el.children)) if (c.namespaceURI === ns && c.localName === local) out.push(c)
  return out
}
function kid(el: Element | null | undefined, ns: string, local: string): Element | null {
  if (!el) return null
  for (const c of Array.from(el.children)) if (c.namespaceURI === ns && c.localName === local) return c
  return null
}
function attr(el: Element | null, local: string): string | null {
  if (!el) return null
  return el.getAttributeNS(M, local) ?? el.getAttributeNS(W, local) ?? el.getAttribute(`m:${local}`) ?? el.getAttribute(`w:${local}`)
}
function prChr(el: Element, prName: string, chrName: string, fallback: string): string {
  const pr = kid(el, M, prName)
  const c = kid(pr, M, chrName)
  if (!c) return fallback
  const v = attr(c, 'val')
  return v === null ? fallback : v
}

/** Chuyển nội dung các con của một nút OMML. */
function children(el: Element | null): string {
  if (!el) return ''
  return Array.from(el.children).map(omml).join('')
}

const group = (s: string) => `{${s.trim()}}`

export function omml(el: Element): string {
  if (el.namespaceURI !== M) {
    /* w:r lạc trong công thức (hiếm): lấy chữ. */
    if (el.namespaceURI === W && el.localName === 't') return texEscape(el.textContent ?? '')
    return children(el)
  }
  switch (el.localName) {
    case 'oMathPara':
    case 'oMath':
    case 'e':
    case 'num':
    case 'den':
    case 'sup':
    case 'sub':
    case 'deg':
    case 'fName':
    case 'lim':
    case 'box':
    case 'borderBox':
    case 'phant':
      return children(el)
    case 'r': {
      const t = kids(el, M, 't').map((x) => x.textContent ?? '').join('')
      const word = t.trim()
      if (FUNCS.has(word)) return `\\${word} `
      return texEscape(t)
    }
    case 't':
      return texEscape(el.textContent ?? '')
    case 'f': {
      const type = attr(kid(kid(el, M, 'fPr'), M, 'type'), 'val')
      const n = children(kid(el, M, 'num'))
      const d = children(kid(el, M, 'den'))
      if (type === 'lin') return `${n}/${d}`
      if (type === 'noBar') return `\\genfrac{}{}{0pt}{}${group(n)}${group(d)}`
      return `\\dfrac${group(n)}${group(d)}`
    }
    case 'sSup':
      return `${group(children(kid(el, M, 'e')))}^${group(children(kid(el, M, 'sup')))}`
    case 'sSub':
      return `${group(children(kid(el, M, 'e')))}_${group(children(kid(el, M, 'sub')))}`
    case 'sSubSup':
      return `${group(children(kid(el, M, 'e')))}_${group(children(kid(el, M, 'sub')))}^${group(children(kid(el, M, 'sup')))}`
    case 'sPre':
      return `{}_${group(children(kid(el, M, 'sub')))}^${group(children(kid(el, M, 'sup')))}${children(kid(el, M, 'e'))}`
    case 'rad': {
      const deg = children(kid(el, M, 'deg')).trim()
      const hide = attr(kid(kid(el, M, 'radPr'), M, 'degHide'), 'val')
      const e = children(kid(el, M, 'e'))
      return deg && hide !== '1' && hide !== 'on' ? `\\sqrt[${deg}]${group(e)}` : `\\sqrt${group(e)}`
    }
    case 'd': {
      const beg = prChr(el, 'dPr', 'begChr', '(')
      const end = prChr(el, 'dPr', 'endChr', ')')
      const sep = prChr(el, 'dPr', 'sepChr', '|')
      const parts = kids(el, M, 'e').map(children)
      const fence = (c: string, left: boolean) => {
        if (c === '') return '.'
        if (c === '{') return '\\{'
        if (c === '}') return '\\}'
        if (c === '|') return '|'
        if (c === '‖') return '\\|'
        if (c === '⟨' || c === '〈') return left ? '\\langle' : '\\rangle'
        if (c === '⌊') return '\\lfloor'
        if (c === '⌋') return '\\rfloor'
        return c
      }
      /* Ngoặc nhọn một bên chứa hệ phương trình: viết thành cases cho gọn. */
      const inner = parts.join(sep === '|' ? '\\mid ' : texEscape(sep))
      if (beg === '{' && end === '' && /\\begin\{array\}/.test(inner)) return inner.replace('\\begin{array}{l}', '\\begin{cases}').replace(/\\end\{array\}$/, '\\end{cases}')
      return `\\left${fence(beg, true)} ${inner} \\right${fence(end, false)}`
    }
    case 'eqArr':
      return `\\begin{array}{l}${kids(el, M, 'e').map(children).join(' \\\\ ')}\\end{array}`
    case 'm': {
      const rows = kids(el, M, 'mr').map((r) => kids(r, M, 'e').map(children).join(' & '))
      return `\\begin{matrix}${rows.join(' \\\\ ')}\\end{matrix}`
    }
    case 'nary': {
      const chr = prChr(el, 'naryPr', 'chr', '∫')
      const cmd = NARY[chr] ?? texEscape(chr)
      const sub = children(kid(el, M, 'sub')).trim()
      const sup = children(kid(el, M, 'sup')).trim()
      return `${cmd}${sub ? `_${group(sub)}` : ''}${sup ? `^${group(sup)}` : ''} ${children(kid(el, M, 'e'))}`
    }
    case 'func': {
      const name = children(kid(el, M, 'fName')).trim()
      return `${name.startsWith('\\') ? name : `\\operatorname{${name}}`} ${children(kid(el, M, 'e'))}`
    }
    case 'limLow':
      return `${children(kid(el, M, 'e')).trim()}_${group(children(kid(el, M, 'lim')))}`
    case 'limUpp':
      return `${children(kid(el, M, 'e')).trim()}^${group(children(kid(el, M, 'lim')))}`
    case 'acc': {
      const chr = prChr(el, 'accPr', 'chr', '̂')
      return `${ACCENTS[chr] ?? '\\hat'}${group(children(kid(el, M, 'e')))}`
    }
    case 'bar': {
      const pos = attr(kid(kid(el, M, 'barPr'), M, 'pos'), 'val')
      return `${pos === 'bot' ? '\\underline' : '\\overline'}${group(children(kid(el, M, 'e')))}`
    }
    case 'groupChr':
      return children(kid(el, M, 'e'))
    default:
      /* Phần thuộc tính (…Pr) và thẻ lạ: bỏ, chỉ lấy nội dung. */
      if (el.localName.endsWith('Pr')) return ''
      return children(el)
  }
}

/* ---------- Đọc đoạn văn Word ---------- */

/** Một đoạn: chữ thường, kèm cờ "được đánh dấu" theo từng ký tự (gạch chân, chữ đỏ, tô nền). */
interface Para { text: string; marked: boolean[] }

interface Ctx {
  rels: Record<string, string>
  files: Record<string, Uint8Array>
  images: DocxImage[]
  formulas: number
  mathType: number
  skippedImages: number
}

const IMG_MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp', bmp: 'image/bmp' }

function isRedish(hex: string | null): boolean {
  if (!hex || hex === 'auto' || !/^[0-9A-Fa-f]{6}$/.test(hex)) return false
  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  return r >= 150 && g <= 90 && b <= 90
}

function runMarked(run: Element): boolean {
  const pr = kid(run, W, 'rPr')
  if (!pr) return false
  const u = kid(pr, W, 'u')
  if (u && attr(u, 'val') !== 'none') return true
  if (isRedish(attr(kid(pr, W, 'color'), 'val'))) return true
  const hl = kid(pr, W, 'highlight')
  if (hl && attr(hl, 'val') !== 'none') return true
  const shd = kid(pr, W, 'shd')
  const fill = shd ? attr(shd, 'fill') : null
  if (fill && fill !== 'auto' && fill.toUpperCase() !== 'FFFFFF') return true
  return false
}

function addImage(ctx: Ctx, rid: string | null): string {
  if (!rid) return ''
  const target = ctx.rels[rid]
  if (!target) return ''
  const path = target.startsWith('/') ? target.slice(1) : `word/${target.replace(/^\.\//, '')}`
  const data = ctx.files[path]
  const ext = (path.split('.').pop() ?? '').toLowerCase()
  const mime = IMG_MIME[ext]
  if (!data || !mime) { ctx.skippedImages++; return '' }
  const no = ctx.images.length + 1
  ctx.images.push({ no, name: path.split('/').pop() ?? `hinh${no}`, mime, data })
  return ` [Hình ${no}] `
}

function readRun(run: Element, ctx: Ctx, out: Para) {
  const marked = runMarked(run)
  const push = (s: string, m = marked) => { out.text += s; for (let i = 0; i < s.length; i++) out.marked.push(m) }
  for (const c of Array.from(run.children)) {
    if (c.namespaceURI === W) {
      if (c.localName === 't') push(c.textContent ?? '')
      else if (c.localName === 'tab') push(' ')
      else if (c.localName === 'br' || c.localName === 'cr') push('\n')
      else if (c.localName === 'drawing') {
        const blip = c.getElementsByTagNameNS(A, 'blip')[0]
        push(addImage(ctx, blip ? blip.getAttributeNS(R, 'embed') : null), false)
      } else if (c.localName === 'object' || c.localName === 'pict') {
        const ole = Array.from(c.getElementsByTagName('*')).find((x) => x.localName === 'OLEObject')
        const prog = ole?.getAttribute('ProgID') ?? ''
        if (/Equation/i.test(prog)) {
          ctx.mathType++
          push(' [MathType chưa đọc] ', false)
        } else {
          const img = c.getElementsByTagNameNS(V, 'imagedata')[0]
          push(addImage(ctx, img ? img.getAttributeNS(R, 'id') : null), false)
        }
      }
    }
  }
}

function readPara(p: Element, ctx: Ctx): Para {
  const out: Para = { text: '', marked: [] }
  const walk = (el: Element) => {
    for (const c of Array.from(el.children)) {
      if (c.namespaceURI === W && c.localName === 'r') readRun(c, ctx, out)
      else if (c.namespaceURI === M && (c.localName === 'oMath' || c.localName === 'oMathPara')) {
        ctx.formulas++
        /* Công thức nằm trong run được đánh dấu thì cũng tính là đánh dấu (hiếm); mặc định không. */
        const tex = omml(c).replace(/\s+/g, ' ').trim()
        const s = tex ? `$${tex}$` : ''
        out.text += s
        for (let i = 0; i < s.length; i++) out.marked.push(false)
      } else if (c.namespaceURI === W && (c.localName === 'hyperlink' || c.localName === 'smartTag' || c.localName === 'sdt' || c.localName === 'sdtContent' || c.localName === 'ins' || c.localName === 'fldSimple')) walk(c)
    }
  }
  walk(p)
  return out
}

function readBody(body: Element, ctx: Ctx): Para[] {
  const paras: Para[] = []
  for (const c of Array.from(body.children)) {
    if (c.namespaceURI !== W) continue
    if (c.localName === 'p') paras.push(readPara(c, ctx))
    else if (c.localName === 'tbl') {
      for (const tc of Array.from(c.getElementsByTagNameNS(W, 'tc'))) for (const p of kids(tc, W, 'p')) paras.push(readPara(p, ctx))
    } else if (c.localName === 'sdt') {
      const content = kid(c, W, 'sdtContent')
      if (content) paras.push(...readBody(content, ctx))
    }
  }
  return paras
}

/* ---------- Tách câu ---------- */

const Q_START = /^\s*Câu\s*(\d{1,3})\s*[.:)]?\s*(\([^)]{0,40}\)\s*[.:]?)?/i
const SOLUTION = /^\s*(Lời giải|Hướng dẫn giải|Hướng dẫn|Giải)\s*[.:]?/i
const SHORT = /^\s*(Đáp số|Đáp án|Trả lời)\s*[.:]\s*/i

interface Choice { text: string; correct: boolean }
interface DraftQ { no: number; stem: Para[]; choices: Choice[]; tf: boolean; answer: string | null; solution: string[] }

/** Tìm các lựa chọn "A." ... "D." (hoặc "a)" ... "d)") trong một đoạn, trả về vị trí bắt đầu. */
function findChoiceMarks(text: string, upper: boolean): { letter: string; at: number; body: number }[] {
  const re = upper ? /(^|[\s\t])([A-D])\s*[.)]\s/g : /(^|[\s\t])([a-d])\s*\)\s/g
  const out: { letter: string; at: number; body: number }[] = []
  let m: RegExpExecArray | null
  while ((m = re.exec(text + ' '))) out.push({ letter: m[2], at: m.index + m[1].length, body: m.index + m[0].length })
  /* Chỉ nhận khi các chữ cái đi đúng thứ tự từ đầu: A, B, C... */
  const first = upper ? 'A' : 'a'
  if (!out.length || out[0].letter !== first) return []
  const seq: typeof out = []
  for (const o of out) if (o.letter.charCodeAt(0) === first.charCodeAt(0) + seq.length) seq.push(o)
  return seq
}

function sliceChoice(p: Para, from: number, to: number, letterAt: number): Choice {
  const raw = p.text.slice(from, to)
  const marks = p.marked.slice(from, to)
  let on = 0
  let all = 0
  for (let i = 0; i < raw.length; i++) if (!/\s/.test(raw[i])) { all++; if (marks[i]) on++ }
  const correct = !!p.marked[letterAt] || (all > 0 && on / all > 0.5)
  return { text: raw.trim(), correct }
}

function toExTest(qs: DraftQ[]): string {
  const blocks = qs.map((q) => {
    const stem = q.stem.map((p) => p.text.trim()).filter(Boolean).join('\n')
    const lines = [`\\begin{ex}%[Word câu ${q.no}]`, stem]
    if (q.choices.length) {
      lines.push(q.tf ? '\\choiceTF' : '\\choice')
      for (const c of q.choices) lines.push(`{${c.correct ? '\\True ' : ''}${c.text}}`)
    } else if (q.answer) lines.push(`\\shortans{${q.answer}}`)
    if (q.solution.length) lines.push(`\\loigiai{${q.solution.join('\n')}}`)
    lines.push('\\end{ex}')
    return lines.join('\n')
  })
  return blocks.join('\n\n')
}

/** Từ các đoạn đã đọc, dựng các câu. Không thấy "Câu N" nào thì cả tệp là một câu tự luận. */
export function paragraphsToQuestions(paras: Para[]): DraftQ[] {
  const qs: DraftQ[] = []
  let cur: DraftQ | null = null
  let mode: 'stem' | 'choices' | 'solution' = 'stem'
  for (const p0 of paras) {
    let p = p0
    const head = Q_START.exec(p.text)
    if (head) {
      cur = { no: Number(head[1]), stem: [], choices: [], tf: false, answer: null, solution: [] }
      qs.push(cur)
      mode = 'stem'
      const cut = head[0].length
      p = { text: p.text.slice(cut), marked: p.marked.slice(cut) }
    }
    if (!cur) {
      if (!p.text.trim()) continue
      cur = { no: 1, stem: [], choices: [], tf: false, answer: null, solution: [] }
      qs.push(cur)
    }
    if (!p.text.trim()) continue
    if (SOLUTION.test(p.text)) {
      mode = 'solution'
      const rest = p.text.replace(SOLUTION, '').trim()
      if (rest) cur.solution.push(rest)
      continue
    }
    if (mode === 'solution') { cur.solution.push(p.text.trim()); continue }
    const short = SHORT.exec(p.text)
    if (short && !cur.choices.length) { cur.answer = p.text.slice(short[0].length).trim(); continue }
    const upper = findChoiceMarks(p.text, true)
    const lower = upper.length ? [] : findChoiceMarks(p.text, false)
    const marks = upper.length ? upper : lower
    /* Lựa chọn tiếp nối (B., C. nằm ở đoạn sau) cũng nhận khi đang ở phần lựa chọn. */
    const contMarks = !marks.length && mode === 'choices' ? findContinue(p.text, cur) : []
    const use = marks.length ? marks : contMarks
    if (use.length) {
      if (marks.length) cur.tf = !!lower.length
      mode = 'choices'
      const before = p.text.slice(0, use[0].at).trim()
      if (before && cur.choices.length === 0) cur.stem.push({ text: before, marked: [] })
      use.forEach((m, i) => cur!.choices.push(sliceChoice(p, m.body, i + 1 < use.length ? use[i + 1].at : p.text.length, m.at)))
      continue
    }
    if (mode === 'choices' && cur.choices.length) {
      /* Dòng nối tiếp của lựa chọn cuối. */
      const last = cur.choices[cur.choices.length - 1]
      last.text += `\n${p.text.trim()}`
      continue
    }
    cur.stem.push(p)
  }
  return qs
}

function findContinue(text: string, q: DraftQ): { letter: string; at: number; body: number }[] {
  const next = String.fromCharCode((q.tf ? 97 : 65) + q.choices.length)
  const re = q.tf ? new RegExp(`(^|\\s)(${next})\\s*\\)\\s`, 'g') : new RegExp(`(^|\\s)(${next})\\s*[.)]\\s`, 'g')
  const m = re.exec(text + ' ')
  if (!m || m.index > 2) return []
  const out = [{ letter: next, at: m.index + m[1].length, body: m.index + m[0].length }]
  let k = 1
  for (;;) {
    const l = String.fromCharCode(next.charCodeAt(0) + k)
    const r2 = q.tf ? new RegExp(`(\\s)(${l})\\s*\\)\\s`, 'g') : new RegExp(`(\\s)(${l})\\s*[.)]\\s`, 'g')
    r2.lastIndex = out[out.length - 1].body
    const m2 = r2.exec(text + ' ')
    if (!m2 || l > (q.tf ? 'd' : 'D')) break
    out.push({ letter: l, at: m2.index + m2[1].length, body: m2.index + m2[0].length })
    k++
  }
  return out
}

/* ---------- Điểm vào ---------- */

function parseXml(s: string): Document {
  const doc = new DOMParser().parseFromString(s, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length) throw new Error('Tệp Word bị hỏng: không đọc được nội dung.')
  return doc
}

export function readDocx(bytes: Uint8Array): DocxResult {
  if (bytes.length > MAX_DOCX_BYTES) throw new Error('Tệp lớn quá 10 MB. Cô tách đề thành nhiều tệp nhỏ hơn.')
  if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) throw new Error('Đây không phải tệp .docx. Tệp .doc đời cũ cô mở bằng Word rồi lưu lại thành .docx.')
  let files: Record<string, Uint8Array>
  try {
    files = unzipSync(bytes, { filter: (f) => f.name === 'word/document.xml' || f.name === 'word/_rels/document.xml.rels' || f.name.startsWith('word/media/') })
  } catch {
    throw new Error('Không giải nén được tệp. Tệp có thể đang khoá mật khẩu hoặc bị hỏng.')
  }
  const main = files['word/document.xml']
  if (!main) throw new Error('Tệp không có nội dung Word (thiếu word/document.xml).')
  const rels: Record<string, string> = {}
  const relsRaw = files['word/_rels/document.xml.rels']
  if (relsRaw) for (const r of Array.from(parseXml(strFromU8(relsRaw)).getElementsByTagName('Relationship'))) {
    const id = r.getAttribute('Id')
    const t = r.getAttribute('Target')
    if (id && t && r.getAttribute('TargetMode') !== 'External') rels[id] = t
  }
  const doc = parseXml(strFromU8(main))
  const body = doc.getElementsByTagNameNS(W, 'body')[0]
  if (!body) throw new Error('Tệp Word không có phần thân.')
  const ctx: Ctx = { rels, files, images: [], formulas: 0, mathType: 0, skippedImages: 0 }
  const paras = readBody(body, ctx)
  const qs = paragraphsToQuestions(paras)
  const warnings: string[] = []
  if (!qs.length) warnings.push('Tệp không có chữ nào để đọc.')
  if (ctx.mathType) warnings.push(`Có ${ctx.mathType} công thức MathType bản này chưa đọc được (chỗ đó ghi [MathType chưa đọc]). Cô gõ lại các công thức đó, hoặc trong Word đổi sang công thức Word rồi kéo lại.`)
  if (ctx.skippedImages) warnings.push(`Bỏ qua ${ctx.skippedImages} hình dạng EMF/WMF hoặc hình liên kết ngoài.`)
  const noMark = qs.filter((q) => q.choices.length && !q.choices.some((c) => c.correct)).map((q) => q.no)
  if (noMark.length) warnings.push(`Câu ${noMark.join(', ')} chưa thấy đáp án được đánh dấu (gạch chân, chữ đỏ hoặc tô nền). Cô thêm \\True vào lựa chọn đúng.`)
  if (qs.length === 1 && !Q_START.test(paras.find((p) => p.text.trim())?.text ?? '')) warnings.push('Không thấy "Câu 1.", "Câu 2."... nên cả tệp được để thành một câu tự luận.')
  return {
    exTest: toExTest(qs),
    images: ctx.images,
    warnings,
    stats: { questions: qs.length, formulas: ctx.formulas, mathType: ctx.mathType, images: ctx.images.length, skippedImages: ctx.skippedImages },
  }
}
