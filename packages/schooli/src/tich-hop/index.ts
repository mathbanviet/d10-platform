/** Điểm vào của gói. Trang chỉ cần import từ đây. */
export * from './cau-hoi'
export * from './chuyen-doi'
export * from './cham'
export * from './hien-thi'
export { parseExTest, hideAnswers, splitMath, SAMPLE_EXAM, type ExamQuestion } from '../schooli-core/exam'
export { readDocx, MAX_DOCX_BYTES, type DocxResult } from '../schooli-core/docx'
export { renderFormula, FORMULA_SNIPPETS } from '../schooli-core/formula'
export { docMa, veSvg, sangTikz, tinhKhung, MA_MAU_HINH, MA_MAU_DO_THI } from '../hinh/ve-hinh'
