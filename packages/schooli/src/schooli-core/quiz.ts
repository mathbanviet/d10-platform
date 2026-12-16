/**
 * Hỏi nhanh trắc nghiệm giữa buổi: chọn câu, kiểm tra, bắt đầu. HS chạm là chọn, GV thấy ngay cả lớp.
 *
 * Câu lấy từ ba chỗ: kho câu hỏi (bản này là kho mẫu tự soạn, dữ liệu giả), đề đang có trên bảng,
 * hoặc dán một câu ex_test mới. Kho thật sẽ là kho câu hỏi chung của trung tâm, có lớp, chủ đề,
 * mức độ và lịch sử dùng, để GV có nguồn tham khảo đa dạng và cập nhật liên tục.
 */
import type { ExamQuestion } from './exam'

export const MAX_QUIZ_CHOICES = 6

export interface BankQuestion {
  id: string
  grade: number
  topic: string
  /** Nhận biết, thông hiểu, vận dụng: theo cách xếp mức độ quen dùng ở trường. */
  level: 'nb' | 'th' | 'vd'
  stem: string
  choices: string[]
  correct: number
  /** Nguồn để GV biết câu từ đâu ra. Kho mẫu ghi rõ là câu tự soạn để thử. */
  source: string
}

export const LEVEL_LABEL: Record<BankQuestion['level'], string> = { nb: 'Nhận biết', th: 'Thông hiểu', vd: 'Vận dụng' }

/** Kho mẫu của bản đầu: câu tự soạn để bấm thử, không phải đề thật của trung tâm. */
export const SAMPLE_BANK: BankQuestion[] = [
  { id: 'kho_1', grade: 9, topic: 'Hàm số y = ax²', level: 'nb', stem: 'Đồ thị hàm số $y = 2x^2$ đi qua điểm nào?', choices: ['$(1; 2)$', '$(2; 2)$', '$(1; -2)$', '$(-1; 1)$'], correct: 0, source: 'Kho mẫu, câu tự soạn' },
  { id: 'kho_2', grade: 9, topic: 'Hàm số y = ax²', level: 'th', stem: 'Hàm số $y = -3x^2$ đồng biến khi nào?', choices: ['$x > 0$', '$x < 0$', '$x \\ne 0$', 'Với mọi $x$'], correct: 1, source: 'Kho mẫu, câu tự soạn' },
  { id: 'kho_3', grade: 9, topic: 'Phương trình bậc hai', level: 'nb', stem: 'Biệt thức $\\Delta$ của phương trình $x^2 - 5x + 6 = 0$ bằng', choices: ['$1$', '$49$', '$-1$', '$25$'], correct: 0, source: 'Kho mẫu, câu tự soạn' },
  { id: 'kho_4', grade: 9, topic: 'Phương trình bậc hai', level: 'th', stem: 'Phương trình $x^2 + 2x + m = 0$ có nghiệm kép khi', choices: ['$m = 1$', '$m = -1$', '$m = 2$', '$m = 0$'], correct: 0, source: 'Kho mẫu, câu tự soạn' },
  { id: 'kho_5', grade: 9, topic: 'Hệ thức Vi-ét', level: 'th', stem: 'Hai nghiệm của $x^2 - 7x + 10 = 0$ có tổng và tích lần lượt là', choices: ['$7$ và $10$', '$-7$ và $10$', '$7$ và $-10$', '$10$ và $7$'], correct: 0, source: 'Kho mẫu, câu tự soạn' },
  { id: 'kho_6', grade: 9, topic: 'Hệ thức Vi-ét', level: 'vd', stem: 'Gọi $x_1, x_2$ là nghiệm của $x^2 - 4x + 1 = 0$. Giá trị $x_1^2 + x_2^2$ là', choices: ['$14$', '$16$', '$18$', '$12$'], correct: 0, source: 'Kho mẫu, câu tự soạn' },
  { id: 'kho_7', grade: 9, topic: 'Góc với đường tròn', level: 'nb', stem: 'Góc nội tiếp chắn nửa đường tròn có số đo', choices: ['$90^\\circ$', '$180^\\circ$', '$60^\\circ$', '$45^\\circ$'], correct: 0, source: 'Kho mẫu, câu tự soạn' },
  { id: 'kho_8', grade: 9, topic: 'Căn bậc hai', level: 'nb', stem: 'Căn bậc hai số học của $16$ là', choices: ['$4$', '$-4$', '$\\pm 4$', '$256$'], correct: 0, source: 'Kho mẫu, câu tự soạn' },
]

/** Câu hỏi nhanh dạng trắc nghiệm, chuẩn hoá từ mọi nguồn. */
export interface QuizSpec { prompt: string; choices: string[]; correct: number; shuffle: boolean; sourceLabel: string }

export function fromBank(q: BankQuestion, shuffle = true): QuizSpec {
  return { prompt: q.stem, choices: [...q.choices], correct: q.correct, shuffle, sourceLabel: `${q.source} · ${q.topic}` }
}

/** Câu trắc nghiệm trong đề trên bảng dùng lại được; câu loại khác thì không. */
export function fromExam(q: ExamQuestion, title: string, shuffle = true): QuizSpec | null {
  if (q.type !== 'mc') return null
  const correct = q.choices.findIndex((c) => c.correct)
  if (correct < 0) return null
  return { prompt: q.stem, choices: q.choices.map((c) => c.text), correct, shuffle, sourceLabel: `Đề trên bảng: ${title}, câu ${q.no}` }
}

export function validateQuiz(spec: { prompt: string; choices: string[]; correct: number }): string | null {
  if (!spec.prompt.trim()) return 'Chưa có đề câu hỏi.'
  if (spec.prompt.length > 1000) return 'Đề câu hỏi dài quá 1000 ký tự.'
  if (spec.choices.length < 2) return 'Cần ít nhất 2 lựa chọn.'
  if (spec.choices.length > MAX_QUIZ_CHOICES) return `Nhiều nhất ${MAX_QUIZ_CHOICES} lựa chọn.`
  if (spec.choices.some((c) => !c.trim() || c.length > 300)) return 'Có lựa chọn trống hoặc dài quá 300 ký tự.'
  if (!Number.isInteger(spec.correct) || spec.correct < 0 || spec.correct >= spec.choices.length) return 'Chưa chọn đáp án đúng.'
  return null
}

/** Số giả ngẫu nhiên ổn định theo chuỗi: cùng câu, cùng em thì cùng thứ tự, máy nào tính cũng ra như nhau. */
function seeded(key: string): () => number {
  let h = 2166136261
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619) }
  return () => {
    h += 0x6d2b79f5
    let t = h
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Thứ tự hiện lựa chọn cho một em: mảng chỉ số gốc. Không đảo thì giữ nguyên. */
export function choiceOrder(taskId: string, studentId: string, n: number, shuffle: boolean): number[] {
  const order = Array.from({ length: n }, (_, i) => i)
  if (!shuffle) return order
  const rnd = seeded(`${taskId}:${studentId}`)
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[order[i], order[j]] = [order[j], order[i]]
  }
  return order
}

export interface QuizTally {
  /** Số em chọn từng lựa chọn, theo thứ tự gốc. */
  counts: number[]
  answered: number
  total: number
  right: number
  /** Em chưa chọn, để GV nhắc tên. */
  missing: string[]
}

export function tallyQuiz(choicesCount: number, correct: number, answers: Record<string, { choice?: number | null }>, studentIds: string[]): QuizTally {
  const counts = Array.from({ length: choicesCount }, () => 0)
  let answered = 0
  let right = 0
  const missing: string[] = []
  for (const sid of studentIds) {
    const c = answers[sid]?.choice
    if (typeof c === 'number' && c >= 0 && c < choicesCount) {
      counts[c]++
      answered++
      if (c === correct) right++
    } else missing.push(sid)
  }
  return { counts, answered, total: studentIds.length, right, missing }
}
