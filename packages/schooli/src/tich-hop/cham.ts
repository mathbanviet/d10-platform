/**
 * Chấm câu khách quan bằng bộ chấm của Schooli (scoreObjective). Chạy ở MÁY CHỦ, vì cần đáp án.
 *  - tn: đúng được trọn điểm câu.
 *  - dung_sai: theo cách tính đề thi mới, đúng 1/2/3/4 ý được 0,1 / 0,25 / 0,5 / 1 phần điểm câu.
 *  - tra_loi_ngan: so số, coi 12,5 và 12.5 là một.
 *  - tu_luan: không tự chấm, trả null để GV chấm.
 */
import { scoreObjective } from '../schooli-core/assignments'
import type { CauHoi } from './cau-hoi'
import { sangExamQuestion, traLoiSangSchooli } from './chuyen-doi'

export interface KetQuaCau { id: string; dat: number; toi_da: number }

export function chamCau(c: CauHoi, traLoi: string): KetQuaCau | null {
  if (c.loai === 'tu_luan') return null
  const q = sangExamQuestion(c)
  const r = scoreObjective([q], { [q.id]: traLoiSangSchooli(c, traLoi) })
  if (!r) return null
  return { id: c.id, dat: Math.round(r.earned * c.diem * 100) / 100, toi_da: c.diem }
}

export interface KetQuaBai { dat: number; toi_da: number; tung_cau: KetQuaCau[]; cho_gv_cham: string[] }

/** Chấm cả bài. traLoi: { id câu: câu trả lời HS }. Câu tự luận vào danh sách cho_gv_cham. */
export function chamBai(ds: CauHoi[], traLoi: Record<string, string>): KetQuaBai {
  const tung_cau: KetQuaCau[] = []
  const cho_gv_cham: string[] = []
  for (const c of ds) {
    const k = chamCau(c, traLoi[c.id] ?? '')
    if (k) tung_cau.push(k)
    else cho_gv_cham.push(c.id)
  }
  const tong = (f: (k: KetQuaCau) => number) => Math.round(tung_cau.reduce((s, k) => s + f(k), 0) * 100) / 100
  return { dat: tong((k) => k.dat), toi_da: tong((k) => k.toi_da), tung_cau, cho_gv_cham }
}
