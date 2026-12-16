import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getAllTopicNodes } from "./quantumMesh";
import {
  banGuiHS,
  chamBai,
  TEN_LOAI,
  type CauHoi,
  type HinhCau,
  type LoaiCau,
  type MenhDe,
  type NhanCau,
  type TrangThai,
} from "./schooli/tich-hop";

// ============================================================================
// EXAM ROOM ENGINE (AZOTA + EX_TEST LATEX + SCHOOLI 4-TYPE ACID GRADING)
// ============================================================================

export interface ExamStatement {
  label: "a" | "b" | "c" | "d";
  content: string;
  isCorrect?: boolean;
  explanation?: string;
}

export interface ExamQuestion {
  id: string;
  /** Mặc định "tn" để tương thích ngược toàn bộ bộ đề cũ */
  type?: LoaiCau;
  prompt: string;
  options?: [string, string, string, string];
  correctIndex?: 0 | 1 | 2 | 3;
  /** Chỉ dùng cho câu Đúng/Sai 4 ý a–d */
  statements?: ExamStatement[];
  /** Chỉ dùng cho câu Trả lời ngắn (dạng số, chấp nhận phẩy/chấm) */
  shortAnswer?: string;
  fillRule?: { decimalPlaces?: number; unit?: string };
  /** Đáp số tham khảo cho câu Tự luận */
  essayAnswer?: string;
  explanation?: string;
  /** Điểm câu (mặc định 1) */
  points?: number;
  /** Hình vẽ SVG kèm câu (vi_tri: "de" | "loi_giai") */
  images?: HinhCau[];
  /** Nhãn chuyên đề / TS10 / mức độ / mã lỗi */
  tag?: NhanCau;
  source?: CauHoi["nguon"];
  status?: TrangThai;
}

export interface ExamRoom {
  code: string; // 6-digit code
  title: string;
  teacherName: string;
  subject: string;
  grade: string;
  durationMinutes: number;
  shuffleQuestions: boolean;
  antiCheatTabAlert: boolean;
  /** Cho học sinh xem đáp án & lời giải sau khi nộp bài (mặc định true) */
  revealAfterSubmit?: boolean;
  /** Token mã hóa AES-256-GCM của máy chủ — không giải mã được trên trình duyệt HS */
  serverToken?: string;
  questions: ExamQuestion[];
  createdAt: string;
}

export interface ExamSubmission {
  id: string;
  roomCode: string;
  studentName: string;
  studentClass: string;
  /** TN: "A".."D" (hoặc 0..3 cũ); Đúng/Sai: "ĐSĐS" (trống "-"); TLN/Tự luận: chuỗi */
  answers: Record<string, string | number>;
  correctCount: number;
  totalQuestions: number;
  earnedPoints?: number;
  maxObjectivePoints?: number;
  pendingTeacherIds?: string[];
  perQuestionScores?: Record<string, { earned: number; max: number }>;
  score10: number;
  elapsedSeconds: number;
  tabSwitches: number;
  wrongQuestionIds: string[];
  submittedAt: string;
}

const OPTION_LETTERS = ["A", "B", "C", "D"] as const;

export function getQuestionType(q: ExamQuestion): LoaiCau {
  return q.type ?? "tn";
}

export function getQuestionTypeLabel(q: ExamQuestion): string {
  return TEN_LOAI[getQuestionType(q)];
}

export function examQuestionToCauHoi(q: ExamQuestion): CauHoi {
  const loai = getQuestionType(q);
  const base: CauHoi = {
    id: q.id,
    loai,
    noi_dung: q.prompt,
    diem: q.points && q.points > 0 ? q.points : 1,
    nhan: q.tag ?? { ma_nut: "", muc_do: "TH" },
    nguon: q.source ?? { loai: "trang" },
    trang_thai: q.status ?? "da_duyet",
  };
  if (q.explanation) base.loi_giai = q.explanation;
  if (q.images && q.images.length > 0) base.hinh = q.images;

  if (loai === "tn") {
    const opts = q.options ?? ["", "", "", ""];
    base.phuong_an = {
      A: opts[0] ?? "",
      B: opts[1] ?? "",
      C: opts[2] ?? "",
      D: opts[3] ?? "",
    };
    if (q.correctIndex !== undefined && q.correctIndex >= 0 && q.correctIndex <= 3) {
      base.dap_an = OPTION_LETTERS[q.correctIndex];
    }
  } else if (loai === "dung_sai") {
    const st = q.statements ?? [];
    base.menh_de = st.map(
      (item): MenhDe => ({
        nhan: item.label,
        noi_dung: item.content,
        ...(item.isCorrect !== undefined
          ? { dap_an: item.isCorrect ? "Đ" : "S" }
          : {}),
        ...(item.explanation ? { loi_giai: item.explanation } : {}),
      })
    );
    if (st.length === 4 && st.every((item) => item.isCorrect !== undefined)) {
      base.dap_an = st.map((item) => (item.isCorrect ? "Đ" : "S")).join("");
    }
  } else if (loai === "tra_loi_ngan") {
    if (q.shortAnswer !== undefined) base.dap_an = q.shortAnswer;
    if (q.fillRule) {
      base.quy_tac_dien = {
        ...(q.fillRule.decimalPlaces !== undefined
          ? { so_chu_so_thap_phan: q.fillRule.decimalPlaces }
          : {}),
        ...(q.fillRule.unit ? { don_vi: q.fillRule.unit } : {}),
      };
    }
  } else if (loai === "tu_luan") {
    if (q.essayAnswer) base.dap_an = q.essayAnswer;
  }

  return base;
}

export function cauHoiToExamQuestion(c: CauHoi): ExamQuestion {
  const q: ExamQuestion = {
    id: c.id,
    type: c.loai,
    prompt: c.noi_dung,
    points: c.diem > 0 ? c.diem : 1,
    tag: c.nhan,
    source: c.nguon,
    status: c.trang_thai,
  };
  if (c.loi_giai) q.explanation = c.loi_giai;
  if (c.hinh && c.hinh.length > 0) {
    q.images = c.hinh.map((h) => ({
      ...h,
      tep: h.tep.startsWith("/")
        ? h.tep
        : h.tep.startsWith("schooli/")
          ? `/${h.tep}`
          : h.tep.startsWith("hinh/")
            ? `/schooli/${h.tep}`
            : `/schooli/hinh/${h.tep}`,
    }));
  }

  if (c.loai === "tn") {
    const pa = c.phuong_an ?? { A: "", B: "", C: "", D: "" };
    q.options = [pa.A, pa.B, pa.C, pa.D];
    const idx = c.dap_an
      ? OPTION_LETTERS.indexOf(c.dap_an.toUpperCase() as "A")
      : -1;
    if (idx >= 0 && idx <= 3) {
      q.correctIndex = idx as 0 | 1 | 2 | 3;
    }
  } else if (c.loai === "dung_sai") {
    q.statements = (c.menh_de ?? []).map((m) => ({
      label: m.nhan,
      content: m.noi_dung,
      ...(m.dap_an !== undefined ? { isCorrect: m.dap_an === "Đ" } : {}),
      ...(m.loi_giai ? { explanation: m.loi_giai } : {}),
    }));
  } else if (c.loai === "tra_loi_ngan") {
    if (c.dap_an !== undefined) q.shortAnswer = c.dap_an;
    if (c.quy_tac_dien) {
      q.fillRule = {
        decimalPlaces: c.quy_tac_dien.so_chu_so_thap_phan,
        unit: c.quy_tac_dien.don_vi,
      };
    }
  } else if (c.loai === "tu_luan") {
    if (c.dap_an) q.essayAnswer = c.dap_an;
  }

  return q;
}

/**
 * Bản câu hỏi an toàn gửi xuống trình duyệt HS (gọi trực tiếp banGuiHS của @repo/schooli):
 * xóa sạch đáp án, lời giải, đáp án từng mệnh đề Đúng/Sai và hình lời giải.
 */
export function redactRoomForStudent(room: ExamRoom): ExamRoom {
  return {
    ...room,
    questions: room.questions.map((q) => {
      const safe = banGuiHS(examQuestionToCauHoi(q));
      return cauHoiToExamQuestion(safe);
    }),
  };
}

export function normalizeStudentAnswer(
  q: ExamQuestion,
  raw: string | number | undefined
): string {
  if (raw === undefined || raw === null) return "";
  const loai = getQuestionType(q);
  if (loai === "tn") {
    if (typeof raw === "number" && raw >= 0 && raw <= 3) {
      return OPTION_LETTERS[raw] ?? "";
    }
    const s = String(raw).trim().toUpperCase();
    if (/^[0-3]$/.test(s)) return OPTION_LETTERS[Number(s)] ?? "";
    return s;
  }
  return String(raw).trim();
}

export interface QuestionMissStat {
  questionIndex: number;
  questionId: string;
  prompt: string;
  wrongCount: number;
  totalAttempts: number;
  wrongRate: number;
}

export interface ExamAnalytics {
  totalSubmissions: number;
  avgScore10: number;
  maxScore10: number;
  minScore10: number;
  distribution: {
    excellent: number; // >= 8
    good: number; // 6.5 - < 8
    average: number; // 5 - < 6.5
    needsHelp: number; // < 5
  };
  hardestQuestions: QuestionMissStat[];
}

const ROOMS_STORAGE_KEY = "d10_exam_rooms_v1";
const SUBMISSIONS_STORAGE_KEY = "d10_exam_submissions_v1";

let cachedSupabase: SupabaseClient | null | undefined;
function getOptionalSupabase(): SupabaseClient | null {
  if (cachedSupabase !== undefined) return cachedSupabase;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    cachedSupabase = null;
    return null;
  }
  cachedSupabase = createClient(url, key);
  return cachedSupabase;
}

export function generateExamCode6(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// ============================================================================
// PRESET KNTT QUESTION PACKS (REUSES quantumMesh — CONSTRUCTIVE INTERFERENCE)
// ============================================================================

export interface ExamPresetPack {
  id: string;
  title: string;
  subject: string;
  grade: string;
  durationMinutes: number;
  questions: ExamQuestion[];
}

export function getPresetExamPacks(): ExamPresetPack[] {
  const meshTopics = getAllTopicNodes().filter((n) => Boolean(n.quiz));
  const meshQuestions: ExamQuestion[] = meshTopics.map((node, idx) => ({
    id: `mesh-q-${idx + 1}`,
    prompt: `[${node.subject} • Lớp ${node.grades.join("/")}] ${node.quiz!.question}`,
    options: node.quiz!.options,
    correctIndex: node.quiz!.correctIndex,
    explanation: node.quiz!.explanation,
  }));

  return [
    {
      id: "pack-kntt-mesh-mix",
      title: "Kiểm tra nhanh 15 phút — Tổng hợp KNTT (Lưới Tri Thức Điểm 10+)",
      subject: "Toán học & Tin học",
      grade: "Lớp 6–12",
      durationMinutes: 15,
      questions: meshQuestions,
    },
    {
      id: "pack-toan-9-vao-10",
      title: "Đề kiểm tra 15 phút Toán 9 — Phương trình, Hệ PT & Viète (Ôn vào 10)",
      subject: "Toán học",
      grade: "Lớp 9",
      durationMinutes: 15,
      questions: [
        {
          id: "t9-1",
          prompt: "Phương trình 2x² - 5x + 2 = 0 có tổng hai nghiệm x₁ + x₂ bằng:",
          options: ["5/2", "-5/2", "1", "2"],
          correctIndex: 0,
          explanation: "Theo định lí Viète: x₁ + x₂ = -b/a = 5/2 (với Δ = 9 > 0).",
        },
        {
          id: "t9-2",
          prompt: "Hệ phương trình { x + y = 5 ; 2x - y = 1 } có nghiệm duy nhất (x; y) là:",
          options: ["(2; 3)", "(3; 2)", "(1; 4)", "(4; 1)"],
          correctIndex: 0,
          explanation: "Cộng vế theo vế: 3x = 6 ⇒ x = 2 ⇒ y = 3.",
        },
        {
          id: "t9-3",
          prompt: "Điều kiện để phương trình x² - 2x + m = 0 có hai nghiệm phân biệt là:",
          options: ["m < 1", "m ≤ 1", "m > 1", "m ≥ 1"],
          correctIndex: 0,
          explanation: "Δ' = (-1)² - 1·m = 1 - m > 0 ⇔ m < 1.",
        },
        {
          id: "t9-4",
          prompt: "Phân tích đa thức x² - 5x + 6 thành nhân tử ta được:",
          options: ["(x - 2)(x - 3)", "(x + 2)(x + 3)", "(x - 1)(x - 6)", "(x + 1)(x - 6)"],
          correctIndex: 0,
          explanation: "x² - 5x + 6 = x² - 2x - 3x + 6 = (x - 2)(x - 3).",
        },
        {
          id: "t9-5",
          prompt: "Đồ thị hàm số y = 2x² đi qua điểm nào dưới đây?",
          options: ["A(2; 8)", "B(2; 4)", "C(-1; -2)", "D(1; 4)"],
          correctIndex: 0,
          explanation: "Thay x = 2 vào y = 2x² ta được y = 2 · 4 = 8.",
        },
      ],
    },
    {
      id: "pack-toan-12-thpt",
      title: "Đề kiểm tra 15 phút Toán 12 KNTT — Đạo hàm, Cực trị & Tích phân",
      subject: "Toán học",
      grade: "Lớp 12",
      durationMinutes: 15,
      questions: [
        {
          id: "t12-1",
          prompt: "Hàm số y = x³ - 3x + 2 đạt cực đại tại điểm:",
          options: ["x = -1", "x = 1", "x = 0", "x = 2"],
          correctIndex: 0,
          explanation: "y' = 3x² - 3 = 0 ⇔ x = ±1; y' đổi dấu từ + sang - qua x = -1.",
        },
        {
          id: "t12-2",
          prompt: "Giá trị của tích phân ∫[0→1] (2x + 1) dx bằng:",
          options: ["2", "1", "3", "3/2"],
          correctIndex: 0,
          explanation: "Nguyên hàm là x² + x. Thay cận [0→1]: (1 + 1) - 0 = 2.",
        },
        {
          id: "t12-3",
          prompt: "Đường tiệm cận đứng của đồ thị hàm số y = (2x + 1)/(x - 1) là:",
          options: ["x = 1", "x = 2", "y = 2", "y = 1"],
          correctIndex: 0,
          explanation: "Nghiệm mẫu x - 1 = 0 ⇔ x = 1 không phải nghiệm tử nên x = 1 là TCĐ.",
        },
        {
          id: "t12-4",
          prompt: "Trong Oxyz, mặt cầu tâm I(1; -2; 3), bán kính R = 5 có phương trình:",
          options: [
            "(x - 1)² + (y + 2)² + (z - 3)² = 25",
            "(x + 1)² + (y - 2)² + (z + 3)² = 25",
            "(x - 1)² + (y + 2)² + (z - 3)² = 5",
            "(x - 1)² + (y - 2)² + (z - 3)² = 25",
          ],
          correctIndex: 0,
          explanation: "Phương trình mặt cầu: (x - a)² + (y - b)² + (z - c)² = R².",
        },
      ],
    },
    {
      id: "pack-khtn-6-9-drive",
      title: "Đề kiểm tra KHTN THCS (Lớp 6–9) — Đồng bộ PPCT 2026–2027",
      subject: "Khoa học tự nhiên",
      grade: "Lớp 6–9",
      durationMinutes: 15,
      questions: [
        {
          id: "khtn-1",
          prompt: "[KHTN 6] Một vật có khối lượng 500 g thì có trọng lượng bằng bao nhiêu Newton?",
          options: ["5 N", "50 N", "500 N", "0,5 N"],
          correctIndex: 0,
          explanation: "Đổi 500 g = 0,5 kg ⇒ Trọng lượng P = 10 · 0,5 = 5 N.",
        },
        {
          id: "khtn-2",
          prompt: "[KHTN 7] Một ô tô chạy với tốc độ 72 km/h. Tốc độ đó theo đơn vị m/s là:",
          options: ["20 m/s", "7,2 m/s", "15 m/s", "36 m/s"],
          correctIndex: 0,
          explanation: "Đổi từ km/h sang m/s: 72 / 3,6 = 20 m/s.",
        },
        {
          id: "khtn-3",
          prompt: "[KHTN 8] Ở điều kiện chuẩn (25°C, 1 bar), 0,5 mol khí Oxygen (O₂) chiếm thể tích là:",
          options: ["12,395 lít", "11,2 lít", "24,79 lít", "22,4 lít"],
          correctIndex: 0,
          explanation: "Theo GDPT 2018: V = n · 24,79 = 0,5 · 24,79 = 12,395 lít.",
        },
        {
          id: "khtn-4",
          prompt: "[KHTN 9] Hai điện trở R₁ = 6 Ω và R₂ = 12 Ω mắc song song có điện trở tương đương là:",
          options: ["4 Ω", "18 Ω", "9 Ω", "3 Ω"],
          correctIndex: 0,
          explanation: "R_tđ = (6 · 12) / (6 + 12) = 4 Ω.",
        },
        {
          id: "khtn-5",
          prompt: "[KHTN 9] Từ 1 tế bào lưỡng bội (2n) trải qua 1 lần giảm phân bình thường tạo ra:",
          options: [
            "4 tế bào con có bộ NST đơn bội (n)",
            "2 tế bào con có bộ NST lưỡng bội (2n)",
            "4 tế bào con có bộ NST lưỡng bội (2n)",
            "2 tế bào con có bộ NST đơn bội (n)",
          ],
          correctIndex: 0,
          explanation: "Giảm phân tạo ra 4 tế bào giao tử có số lượng NST giảm đi một nửa (n).",
        },
      ],
    },
    {
      id: "pack-toan-thcs-6-8-kntt",
      title: "Đề kiểm tra Toán THCS (Lớp 6–8 KNTT) — Đồng bộ SGK từ năm 2026",
      subject: "Toán học",
      grade: "Lớp 6–8",
      durationMinutes: 15,
      questions: [
        {
          id: "t68-1",
          prompt: "[Toán 6] Giá trị của ƯCLN(18, 24) và BCNN(18, 24) lần lượt là:",
          options: ["6 và 72", "3 và 72", "6 và 48", "12 và 36"],
          correctIndex: 0,
          explanation: "18 = 2·3², 24 = 2³·3 ⇒ ƯCLN = 6, BCNN = 72.",
        },
        {
          id: "t68-2",
          prompt: "[Toán 7] Biết x/2 = y/5 và y - x = 15. Giá trị của x và y lần lượt là:",
          options: ["x = 10; y = 25", "x = 5; y = 20", "x = 6; y = 21", "x = 12; y = 27"],
          correctIndex: 0,
          explanation: "x/2 = y/5 = (y - x)/(5 - 2) = 5 ⇒ x = 10, y = 25.",
        },
        {
          id: "t68-3",
          prompt: "[Toán 8] Phân tích đa thức x² - 5x + 6 thành nhân tử ta được:",
          options: ["(x - 2)(x - 3)", "(x + 2)(x + 3)", "(x - 1)(x - 6)", "(x + 1)(x - 6)"],
          correctIndex: 0,
          explanation: "x² - 5x + 6 = (x - 2)(x - 3).",
        },
        {
          id: "t68-4",
          prompt: "[Toán 8] Đường thẳng y = (m + 1)x + 2 song song với y = 3x - 5 khi:",
          options: ["m = 2", "m = 3", "m = -2", "m = 4"],
          correctIndex: 0,
          explanation: "m + 1 = 3 và 2 ≠ -5 ⇔ m = 2.",
        },
        {
          id: "t68-5",
          prompt: "[Toán 9] Thể tích hình nón có bán kính đáy R = 3 cm và chiều cao h = 4 cm là:",
          options: ["12π cm³", "36π cm³", "24π cm³", "16π cm³"],
          correctIndex: 0,
          explanation: "V = (1/3)·π·3²·4 = 12π cm³.",
        },
      ],
    },
    {
      id: "pack-toan-thpt-10-12-kntt",
      title: "Đề tổng ôn Toán THPT (Lớp 10–12 KNTT) — Đồng bộ SGK từ năm 2026",
      subject: "Toán học",
      grade: "Lớp 10–12",
      durationMinutes: 15,
      questions: [
        {
          id: "t1012-1",
          prompt: "[Toán 10] Tập nghiệm của bất phương trình bậc hai x² - 4x + 3 < 0 là:",
          options: ["(1; 3)", "[1; 3]", "(-∞; 1) ∪ (3; +∞)", "(1; 4)"],
          correctIndex: 0,
          explanation: "Tam thức có a = 1 > 0 và 2 nghiệm x = 1, x = 3 nên nhận giá trị âm trên (1; 3).",
        },
        {
          id: "t1012-2",
          prompt: "[Toán 11] Cho cấp số cộng (u_n) có u₁ = 3 và công sai d = 4. Giá trị của u₅ bằng:",
          options: ["19", "23", "15", "20"],
          correctIndex: 0,
          explanation: "u₅ = u₁ + 4d = 3 + 4·4 = 19.",
        },
        {
          id: "t1012-3",
          prompt: "[Toán 12] Hàm số y = x³ - 3x + 2 đạt cực đại tại điểm nào?",
          options: ["x = -1", "x = 1", "x = 0", "x = 2"],
          correctIndex: 0,
          explanation: "y' = 3x² - 3 đổi dấu từ (+) sang (-) khi đi qua x = -1.",
        },
        {
          id: "t1012-4",
          prompt: "[Toán 12] Giá trị của tích phân ∫[0→1] (2x + 1) dx bằng:",
          options: ["2", "1", "3", "3/2"],
          correctIndex: 0,
          explanation: "F(x) = x² + x ⇒ F(1) - F(0) = 2.",
        },
        {
          id: "t1012-5",
          prompt: "[Toán 12] Cho P(B) = 0,5 và P(A ∩ B) = 0,2. Xác suất có điều kiện P(A|B) bằng:",
          options: ["0,4", "0,1", "0,25", "0,7"],
          correctIndex: 0,
          explanation: "P(A|B) = P(A ∩ B) / P(B) = 0,2 / 0,5 = 0,4.",
        },
      ],
    },
    {
      id: "pack-vat-li-thpt-10-12-kntt",
      title: "Đề tổng ôn Vật lí THPT (Lớp 10–12 KNTT) — Đồng bộ SGK thống nhất từ năm 2026",
      subject: "Vật lí",
      grade: "Lớp 10–12",
      durationMinutes: 15,
      questions: [
        {
          id: "vl1012-1",
          prompt: "[Vật lí 10] Một vật khối lượng 2 kg chuyển động với tốc độ 4 m/s. Động năng của vật bằng:",
          options: ["16 J", "8 J", "32 J", "4 J"],
          correctIndex: 0,
          explanation: "W_đ = (1/2)·m·v² = 0,5 · 2 · 4² = 16 J.",
        },
        {
          id: "vl1012-2",
          prompt: "[Vật lí 11] Nguồn điện có suất điện động E = 12 V, r = 1 Ω nối với R = 5 Ω. Cường độ dòng điện I bằng:",
          options: ["2 A", "2,4 A", "12 A", "1,5 A"],
          correctIndex: 0,
          explanation: "I = E / (R + r) = 12 / (5 + 1) = 2 A.",
        },
        {
          id: "vl1012-3",
          prompt: "[Vật lí 12] Nhiệt lượng cần đun 2 kg nước (c = 4200 J/(kg·K)) tăng thêm 10°C là:",
          options: ["84 kJ", "42 kJ", "8,4 kJ", "420 kJ"],
          correctIndex: 0,
          explanation: "Q = m·c·ΔT = 2 · 4200 · 10 = 84 000 J = 84 kJ.",
        },
        {
          id: "vl1012-4",
          prompt: "[Vật lí 12] Nén đẳng nhiệt một khối khí lí tưởng từ thể tích 6 lít (áp suất 2 atm) xuống 3 lít. Áp suất mới là:",
          options: ["4 atm", "1 atm", "3 atm", "6 atm"],
          correctIndex: 0,
          explanation: "Định luật Boyle: p₁V₁ = p₂V₂ ⇒ p₂ = (2 · 6) / 3 = 4 atm.",
        },
        {
          id: "vl1012-5",
          prompt: "[Vật lí 12] Một chất phóng xạ có chu kì bán rã T = 2 ngày. Sau 4 ngày, tỉ lệ số hạt nhân còn lại so với ban đầu là:",
          options: ["25%", "50%", "12,5%", "75%"],
          correctIndex: 0,
          explanation: "N / N₀ = 2^(-t/T) = 2^(-4/2) = 1/4 = 25%.",
        },
      ],
    },
    {
      id: "pack-hoa-hoc-thpt-10-12-kntt",
      title: "Đề tổng ôn Hóa học THPT (Lớp 10–12 KNTT) — Đồng bộ SGK thống nhất từ năm 2026",
      subject: "Hóa học",
      grade: "Lớp 10–12",
      durationMinutes: 15,
      questions: [
        {
          id: "hh1012-1",
          prompt: "[Hóa 10] Một phản ứng hóa học có Δ_rH°_298 = -890 kJ. Kết luận nào đúng?",
          options: [
            "Phản ứng tỏa nhiệt",
            "Phản ứng thu nhiệt",
            "Phản ứng không trao đổi nhiệt",
            "Phản ứng không thể xảy ra ở 25°C",
          ],
          correctIndex: 0,
          explanation: "Δ_rH°_298 < 0 là phản ứng tỏa nhiệt.",
        },
        {
          id: "hh1012-2",
          prompt: "[Hóa 11] Giá trị pH của dung dịch HCl có nồng độ 0,001 M ở 25°C bằng:",
          options: ["3", "11", "2", "4"],
          correctIndex: 0,
          explanation: "[H⁺] = 10⁻³ M ⇒ pH = -log(10⁻³) = 3.",
        },
        {
          id: "hh1012-3",
          prompt: "[Hóa 12] Đun nóng ethyl acetate (CH₃COOC₂H₅) với dung dịch NaOH dư thu được sản phẩm là:",
          options: [
            "CH₃COONa và C₂H₅OH",
            "C₂H₅COONa và CH₃OH",
            "CH₃COOH và C₂H₅OH",
            "HCOONa và C₂H₅OH",
          ],
          correctIndex: 0,
          explanation: "CH₃COOC₂H₅ + NaOH → CH₃COONa + C₂H₅OH.",
        },
        {
          id: "hh1012-4",
          prompt: "[Hóa 12] Cho E°(Zn²⁺/Zn) = -0,762 V và E°(Cu²⁺/Cu) = +0,340 V. Sức điện động chuẩn E°_pin của pin Zn–Cu là:",
          options: ["1,102 V", "0,422 V", "-1,102 V", "0,762 V"],
          correctIndex: 0,
          explanation: "E°_pin = E°(Cu²⁺/Cu) - E°(Zn²⁺/Zn) = 0,340 - (-0,762) = 1,102 V.",
        },
        {
          id: "hh1012-5",
          prompt: "[Hóa 10–12] Theo chương trình GDPT 2018, 1 mol khí ở điều kiện chuẩn (25°C, 1 bar) có thể tích bằng:",
          options: ["24,79 lít", "22,40 lít", "24,00 lít", "25,00 lít"],
          correctIndex: 0,
          explanation: "Thể tích mol khí ở điều kiện chuẩn (25°C, 1 bar) là 24,79 lít/mol.",
        },
      ],
    },
    {
      id: "pack-sinh-hoc-thpt-10-12-kntt",
      title: "Đề tổng ôn Sinh học THPT (Lớp 10–12 KNTT) — Đồng bộ SGK thống nhất từ năm 2026",
      subject: "Sinh học",
      grade: "Lớp 10–12",
      durationMinutes: 15,
      questions: [
        {
          id: "sh1012-1",
          prompt: "[Sinh 10] Từ 3 tế bào sinh dưỡng nguyên phân liên tiếp 3 lần sẽ tạo ra bao nhiêu tế bào con?",
          options: ["24 tế bào", "9 tế bào", "18 tế bào", "27 tế bào"],
          correctIndex: 0,
          explanation: "Số tế bào con = 3 · 2³ = 24 tế bào.",
        },
        {
          id: "sh1012-2",
          prompt: "[Sinh 11] Trong quang hợp ở thực vật, khí O₂ được giải phóng có nguồn gốc trực tiếp từ phân tử nào?",
          options: ["H₂O", "CO₂", "C₆H₁₂O₆", "ATP"],
          correctIndex: 0,
          explanation: "Khí O₂ sinh ra từ quá trình quang phân li nước (H₂O) ở pha sáng.",
        },
        {
          id: "sh1012-3",
          prompt: "[Sinh 12] Một phân tử DNA có 600 nucleotide loại A và 900 nucleotide loại G. Số liên kết hydrogen của DNA là:",
          options: ["3900", "3000", "3600", "4200"],
          correctIndex: 0,
          explanation: "H = 2A + 3G = 2·600 + 3·900 = 1200 + 2700 = 3900 liên kết hydrogen.",
        },
        {
          id: "sh1012-4",
          prompt: "[Sinh 12] Một quần thể cân bằng Hardy–Weinberg có tần số allele lặn q(a) = 0,3. Tỉ lệ kiểu gene dị hợp Aa là:",
          options: ["42%", "49%", "9%", "21%"],
          correctIndex: 0,
          explanation: "p = 1 - 0,3 = 0,7 ⇒ Aa = 2pq = 2 · 0,7 · 0,3 = 0,42 (42%).",
        },
        {
          id: "sh1012-5",
          prompt: "[Sinh 12] Trong chuỗi thức ăn: Cỏ → Châu chấu → Ếch → Rắn, sinh vật tiêu thụ bậc 2 là:",
          options: ["Ếch", "Châu chấu", "Rắn", "Cỏ"],
          correctIndex: 0,
          explanation: "Cỏ (sinh vật sản xuất) → Châu chấu (tiêu thụ bậc 1) → Ếch (tiêu thụ bậc 2).",
        },
      ],
    },
    {
      id: "pack-ngu-van-thcs-6-9-kntt",
      title: "Đề luyện Đọc hiểu & Tiếng Việt Ngữ văn THCS (Lớp 6–9 KNTT) — Chuẩn thi vào 10",
      subject: "Ngữ văn",
      grade: "Lớp 6–9",
      durationMinutes: 15,
      questions: [
        {
          id: "nv69-1",
          prompt: "[Ngữ văn 6] Trong câu 'Áo chàm đưa buổi phân li', hình ảnh 'Áo chàm' sử dụng biện pháp tu từ nào?",
          options: ["Hoán dụ", "So sánh", "Nhân hóa", "Điệp ngữ"],
          correctIndex: 0,
          explanation: "'Áo chàm' lấy trang phục đặc trưng để chỉ đồng bào Việt Bắc (quan hệ gần gũi) ⇒ Hoán dụ.",
        },
        {
          id: "nv69-2",
          prompt: "[Ngữ văn 7] Trong câu 'Cả lớp đã hoàn thành bài tập nhóm rất sớm', các phó từ là:",
          options: ["đã, rất", "cả, lớp", "hoàn thành, sớm", "bài tập, nhóm"],
          correctIndex: 0,
          explanation: "'đã' là phó từ chỉ thời gian; 'rất' là phó từ chỉ mức độ.",
        },
        {
          id: "nv69-3",
          prompt: "[Ngữ văn 8] Bố cục chuẩn của một bài thơ Thất ngôn bát cú Đường luật gồm 4 phần theo thứ tự:",
          options: [
            "Đề – Thực – Luận – Kết",
            "Mở – Thân – Luận – Kết",
            "Khai – Thừa – Chuyển – Hợp",
            "Đề – Luận – Thực – Kết",
          ],
          correctIndex: 0,
          explanation: "Thơ thất ngôn bát cú (8 câu) gồm 4 cặp câu: Đề (1–2), Thực (3–4), Luận (5–6), Kết (7–8).",
        },
        {
          id: "nv69-4",
          prompt: "[Ngữ văn 9] Một khổ thơ chuẩn thể Song thất lục bát có số tiếng ở 4 dòng lần lượt là:",
          options: ["7 – 7 – 6 – 8", "6 – 8 – 6 – 8", "7 – 7 – 7 – 7", "5 – 5 – 6 – 8"],
          correctIndex: 0,
          explanation: "Song thất (2 câu 7 chữ) + Lục bát (câu 6 chữ, câu 8 chữ).",
        },
        {
          id: "nv69-5",
          prompt: "[Ngữ văn 9] Đặc điểm hình thức bắt buộc của cách dẫn trực tiếp lời nói/ý nghĩ của nhân vật là:",
          options: [
            "Đặt nguyên văn lời dẫn trong dấu ngoặc kép",
            "Không cần dùng dấu ngoặc kép",
            "Bắt buộc phải đổi ngôi xưng hô",
            "Chỉ được thuật lại ý chính ngắn gọn",
          ],
          correctIndex: 0,
          explanation: "Cách dẫn trực tiếp nhắc lại nguyên văn lời nói hay ý nghĩ và đặt trong dấu ngoặc kép.",
        },
      ],
    },
    {
      id: "pack-ngu-van-thpt-10-12-kntt",
      title: "Đề luyện Đọc hiểu & Lí luận Ngữ văn THPT (Lớp 10–12 KNTT) — Chuẩn TN THPT từ năm 2026",
      subject: "Ngữ văn",
      grade: "Lớp 10–12",
      durationMinutes: 15,
      questions: [
        {
          id: "nv1012-1",
          prompt: "[Ngữ văn 10] Nhân vật trung tâm của thể loại Sử thi mang đặc trưng nổi bật nào?",
          options: [
            "Người anh hùng phi thường đại diện cho lí tưởng, sức mạnh của cộng đồng",
            "Các loài vật được nhân hóa để răn dạy đạo lí ngắn gọn",
            "Nhân vật bi kịch luôn giằng xé trong không gian gia đình hiện đại",
            "Người kể chuyện xưng 'tôi' ghi chép nhật kí cá nhân",
          ],
          correctIndex: 0,
          explanation: "Nhân vật anh hùng sử thi đại diện cho ý chí và danh dự chung của cả cộng đồng.",
        },
        {
          id: "nv1012-2",
          prompt: "[Ngữ văn 11] Kiểu người kể chuyện ngôi thứ ba biết mọi sự việc và đi sâu vào nội tâm tất cả nhân vật gọi là:",
          options: [
            "Người kể chuyện toàn tri",
            "Người kể chuyện hạn tri",
            "Người kể chuyện nhân chứng",
            "Người kể chuyện ngôi thứ nhất",
          ],
          correctIndex: 0,
          explanation: "Người kể chuyện toàn tri bao quát toàn bộ không gian, thời gian và nội tâm các nhân vật.",
        },
        {
          id: "nv1012-3",
          prompt: "[Ngữ văn 12] Cụm từ 'Hạnh phúc của một tang gia' sử dụng biện pháp tu từ nào là nổi bật nhất?",
          options: ["Nghịch ngữ", "Nhân hóa", "Hoán dụ", "So sánh"],
          correctIndex: 0,
          explanation: "Kết hợp hai khái niệm đối lập ('hạnh phúc' – 'tang gia') tạo nên Nghịch ngữ châm biếm.",
        },
        {
          id: "nv1012-4",
          prompt: "[Ngữ văn 12] Theo cấu trúc đề thi Tốt nghiệp THPT từ năm 2025–2026, tỉ lệ điểm giữa Phần Đọc hiểu và Phần Viết là:",
          options: ["4,0 điểm – 6,0 điểm", "3,0 điểm – 7,0 điểm", "5,0 điểm – 5,0 điểm", "2,0 điểm – 8,0 điểm"],
          correctIndex: 0,
          explanation: "Cấu trúc mới gồm Phần I Đọc hiểu (4,0 điểm, ngữ liệu ngoài SGK) và Phần II Viết (6,0 điểm).",
        },
        {
          id: "nv1012-5",
          prompt: "[Ngữ văn 12] Thể loại phóng sự và hồi kí đều có điểm chung cốt lõi nào về tính chất thông tin?",
          options: [
            "Tính xác thực cao, gắn với người thật – việc thật và thời gian, địa điểm cụ thể",
            "Hoàn toàn hư cấu bằng trí tưởng tượng kì ảo, hoang đường",
            "Chỉ viết bằng văn vần theo luật bằng trắc chặt chẽ",
            "Bắt buộc có xung đột kịch và lời thoại sân khấu",
          ],
          correctIndex: 0,
          explanation: "Phóng sự và hồi kí thuộc nhóm thể loại Kí — đề cao tính xác thực của sự kiện, con người.",
        },
      ],
    },
  ];
}

// ============================================================================
// AZOTA-STYLE RAPID TEXT PARSER (WORD / ZALO / PLAIN TEXT -> QUESTIONS)
// ============================================================================

export function parseAzotaText(raw: string): ExamQuestion[] {
  const lines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const questions: ExamQuestion[] = [];
  let currentPrompt = "";
  let currentOptions: string[] = [];
  let currentCorrect: 0 | 1 | 2 | 3 = 0;
  let currentExplanation = "";

  const flush = () => {
    if (currentPrompt && currentOptions.length === 4) {
      questions.push({
        id: `q-${questions.length + 1}-${Date.now().toString(36).slice(-3)}`,
        prompt: currentPrompt,
        options: [
          currentOptions[0]!,
          currentOptions[1]!,
          currentOptions[2]!,
          currentOptions[3]!,
        ],
        correctIndex: currentCorrect,
        explanation: currentExplanation || undefined,
      });
    }
    currentPrompt = "";
    currentOptions = [];
    currentCorrect = 0;
    currentExplanation = "";
  };

  for (const line of lines) {
    // Question header: "Câu 1: ...", "Bài 1. ...", "1. ..."
    const qMatch = line.match(/^(?:câu|bài)\s*\d+\s*[:.)-]?\s*(.+)$/i);
    if (qMatch && qMatch[1]) {
      flush();
      currentPrompt = qMatch[1].trim();
      continue;
    }

    // Explanation line
    const expMatch = line.match(/^(?:giải thích|lời giải|hd)\s*[:.-]\s*(.+)$/i);
    if (expMatch && expMatch[1]) {
      currentExplanation = expMatch[1].trim();
      continue;
    }

    // Option line: "*A. ...", "A. ...", "B) ...", "*C) ..."
    const optMatch = line.match(/^(\*)?\s*([A-D])(\*)?\s*[.):-]\s*(.+)$/i);
    if (optMatch && optMatch[2] && optMatch[4]) {
      const isStarred = Boolean(optMatch[1] || optMatch[3]);
      const letter = optMatch[2].toUpperCase();
      const idx = (letter.charCodeAt(0) - 65) as 0 | 1 | 2 | 3;
      if (idx >= 0 && idx <= 3) {
        currentOptions[idx] = optMatch[4].trim();
        if (isStarred) currentCorrect = idx;
      }
      continue;
    }

    // Continuation of prompt if options haven't started
    if (currentPrompt && currentOptions.length === 0) {
      currentPrompt += " " + line;
    }
  }
  flush();

  return questions;
}

// ============================================================================
// DETERMINISTIC ACID GRADING & ANALYTICS
// ============================================================================

export function gradeExamSubmission(params: {
  room: ExamRoom;
  studentName: string;
  studentClass: string;
  answers: Record<string, string | number>;
  elapsedSeconds: number;
  tabSwitches: number;
}): ExamSubmission {
  const { room, studentName, studentClass, answers, elapsedSeconds, tabSwitches } = params;
  const total = room.questions.length;

  const cauHoiList: CauHoi[] = room.questions.map(examQuestionToCauHoi);
  const normalizedAnswers: Record<string, string> = {};
  for (const q of room.questions) {
    normalizedAnswers[q.id] = normalizeStudentAnswer(q, answers[q.id]);
  }

  // Dùng trực tiếp bộ chấm chuẩn ACID chamBai() từ @repo/schooli/tich-hop
  const graded = chamBai(cauHoiList, normalizedAnswers);
  const perQuestionScores: Record<string, { earned: number; max: number }> = {};
  let correctCount = 0;
  const wrongQuestionIds: string[] = [];

  for (const item of graded.tung_cau) {
    perQuestionScores[item.id] = { earned: item.dat, max: item.toi_da };
    if (item.toi_da > 0 && item.dat >= item.toi_da - 1e-6) {
      correctCount += 1;
    } else {
      wrongQuestionIds.push(item.id);
    }
  }

  const rawScore =
    graded.toi_da > 0 ? (graded.dat / graded.toi_da) * 10 : 0;
  const score10 = Math.round(rawScore * 100) / 100;

  return {
    id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    roomCode: room.code,
    studentName: studentName.trim() || "Học sinh ẩn danh",
    studentClass: studentClass.trim() || "Chưa ghi lớp",
    answers: normalizedAnswers,
    correctCount,
    totalQuestions: total,
    earnedPoints: graded.dat,
    maxObjectivePoints: graded.toi_da,
    pendingTeacherIds: graded.cho_gv_cham,
    perQuestionScores,
    score10,
    elapsedSeconds: Math.max(1, Math.round(elapsedSeconds)),
    tabSwitches: Math.max(0, Math.round(tabSwitches)),
    wrongQuestionIds,
    submittedAt: new Date().toISOString(),
  };
}

export function computeExamAnalytics(
  room: ExamRoom,
  submissions: ExamSubmission[]
): ExamAnalytics {
  if (submissions.length === 0) {
    return {
      totalSubmissions: 0,
      avgScore10: 0,
      maxScore10: 0,
      minScore10: 0,
      distribution: { excellent: 0, good: 0, average: 0, needsHelp: 0 },
      hardestQuestions: [],
    };
  }

  let sum = 0;
  let maxScore10 = -1;
  let minScore10 = 11;
  const distribution = { excellent: 0, good: 0, average: 0, needsHelp: 0 };

  for (const sub of submissions) {
    sum += sub.score10;
    if (sub.score10 > maxScore10) maxScore10 = sub.score10;
    if (sub.score10 < minScore10) minScore10 = sub.score10;
    if (sub.score10 >= 8) distribution.excellent += 1;
    else if (sub.score10 >= 6.5) distribution.good += 1;
    else if (sub.score10 >= 5) distribution.average += 1;
    else distribution.needsHelp += 1;
  }

  const hardestQuestions: QuestionMissStat[] = room.questions
    .map((q, idx) => {
      let wrongCount = 0;
      for (const sub of submissions) {
        if (sub.wrongQuestionIds.includes(q.id)) wrongCount += 1;
      }
      return {
        questionIndex: idx + 1,
        questionId: q.id,
        prompt: q.prompt,
        wrongCount,
        totalAttempts: submissions.length,
        wrongRate: Math.round((wrongCount / submissions.length) * 100),
      };
    })
    .sort((a, b) => b.wrongRate - a.wrongRate);

  return {
    totalSubmissions: submissions.length,
    avgScore10: Math.round((sum / submissions.length) * 100) / 100,
    maxScore10,
    minScore10,
    distribution,
    hardestQuestions,
  };
}

function escapeCsvCell(val: string | number): string {
  const s = String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildExamCsvReport(
  room: ExamRoom,
  submissions: ExamSubmission[]
): string {
  const typeSummary = (() => {
    const counts: Record<LoaiCau, number> = {
      tn: 0,
      dung_sai: 0,
      tra_loi_ngan: 0,
      tu_luan: 0,
    };
    for (const q of room.questions) counts[getQuestionType(q)] += 1;
    return (Object.entries(counts) as [LoaiCau, number][])
      .filter(([, n]) => n > 0)
      .map(([k, n]) => `${TEN_LOAI[k]}: ${n}`)
      .join("; ");
  })();

  const headers = [
    "STT",
    "Họ và tên",
    "Lớp",
    "Mã phòng",
    "Dạng câu trong đề",
    "Số câu đạt tối đa",
    "Tổng câu",
    "Câu tự luận chờ chấm",
    "Điểm khách quan (thang 10)",
    "Thời gian (giây)",
    "Số lần chuyển tab",
    "Thời điểm nộp",
  ];
  const rows = submissions.map((s, idx) => [
    idx + 1,
    s.studentName,
    s.studentClass,
    room.code,
    typeSummary,
    s.correctCount,
    s.totalQuestions,
    s.pendingTeacherIds?.length ?? 0,
    s.score10.toFixed(2),
    s.elapsedSeconds,
    s.tabSwitches,
    new Date(s.submittedAt).toLocaleString("vi-VN"),
  ]);
  const csvLines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((r) => r.map(escapeCsvCell).join(",")),
  ];
  // UTF-8 BOM so Microsoft Excel renders Vietnamese accents cleanly
  return "\uFEFF" + csvLines.join("\r\n");
}

// ============================================================================
// ZERO-BACKEND SHARE PAYLOAD (BASE64URL UTF-8 FOR INSTANT ZALO/CLASS SHARING)
// ============================================================================

export function encodeRoomSharePayload(room: ExamRoom): string {
  const json = JSON.stringify(room);
  const bytes = new TextEncoder().encode(json);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

export function decodeRoomSharePayload(encoded: string): ExamRoom | null {
  try {
    const pad = encoded.length % 4 === 0 ? "" : "=".repeat(4 - (encoded.length % 4));
    const base64 = encoded.replace(/-/g, "+").replace(/_/g, "/") + pad;
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as ExamRoom;
    if (
      parsed &&
      typeof parsed.code === "string" &&
      Array.isArray(parsed.questions) &&
      parsed.questions.length > 0
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

// ============================================================================
// HYBRID STORAGE (LOCALSTORAGE + NON-BLOCKING SUPABASE SYNC)
// ============================================================================

export function loadLocalExamRooms(): ExamRoom[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(ROOMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ExamRoom[]) : [];
  } catch {
    return [];
  }
}

export async function saveExamRoom(room: ExamRoom): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      const existing = loadLocalExamRooms().filter((r) => r.code !== room.code);
      const next = [room, ...existing].slice(0, 30);
      window.localStorage.setItem(ROOMS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore quota error
    }
  }

  try {
    const client = getOptionalSupabase();
    if (!client) return;
    await client.from("d10_exam_rooms").upsert({
      room_code: room.code,
      title: room.title,
      teacher_name: room.teacherName,
      subject: room.subject,
      grade: room.grade,
      duration_minutes: room.durationMinutes,
      shuffle_questions: room.shuffleQuestions,
      anti_cheat_tab_alert: room.antiCheatTabAlert,
      questions_json: room.questions,
    });
  } catch {
    // Non-blocking fallback when Supabase tables are not provisioned yet
  }
}

export async function findExamRoomByCode(code: string): Promise<ExamRoom | null> {
  const cleanCode = code.replace(/\D+/g, "").slice(0, 6);
  if (cleanCode.length !== 6) return null;

  const localHit = loadLocalExamRooms().find((r) => r.code === cleanCode);
  if (localHit) return localHit;

  try {
    const client = getOptionalSupabase();
    if (!client) return null;
    const { data, error } = await client
      .from("d10_exam_rooms")
      .select("*")
      .eq("room_code", cleanCode)
      .maybeSingle();
    if (error || !data) return null;
    const room: ExamRoom = {
      code: String(data.room_code),
      title: String(data.title),
      teacherName: String(data.teacher_name || "Giáo viên Điểm 10+"),
      subject: String(data.subject || "Toán học"),
      grade: String(data.grade || "Lớp 9"),
      durationMinutes: Number(data.duration_minutes || 15),
      shuffleQuestions: Boolean(data.shuffle_questions),
      antiCheatTabAlert: Boolean(data.anti_cheat_tab_alert ?? true),
      questions: Array.isArray(data.questions_json)
        ? (data.questions_json as ExamQuestion[])
        : [],
      createdAt: String(data.created_at || new Date().toISOString()),
    };
    if (room.questions.length > 0) {
      await saveExamRoom(room);
      return room;
    }
  } catch {
    // ignore
  }
  return null;
}

export function loadLocalSubmissions(roomCode: string): ExamSubmission[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as ExamSubmission[]).filter((s) => s.roomCode === roomCode);
  } catch {
    return [];
  }
}

export async function saveExamSubmission(sub: ExamSubmission): Promise<void> {
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(SUBMISSIONS_STORAGE_KEY);
      const all: ExamSubmission[] = raw ? (JSON.parse(raw) as ExamSubmission[]) : [];
      const next = [sub, ...all.filter((x) => x.id !== sub.id)].slice(0, 300);
      window.localStorage.setItem(SUBMISSIONS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  try {
    const client = getOptionalSupabase();
    if (!client) return;
    await client.from("d10_exam_submissions").insert({
      submission_id: sub.id,
      room_code: sub.roomCode,
      student_name: sub.studentName,
      student_class: sub.studentClass,
      answers_json: sub.answers,
      correct_count: sub.correctCount,
      total_questions: sub.totalQuestions,
      score_10: sub.score10,
      elapsed_seconds: sub.elapsedSeconds,
      tab_switches: sub.tabSwitches,
      wrong_question_ids: sub.wrongQuestionIds,
    });
  } catch {
    // Non-blocking fallback
  }
}

export async function loadAllRoomSubmissions(
  roomCode: string
): Promise<ExamSubmission[]> {
  const localSubs = loadLocalSubmissions(roomCode);
  try {
    const client = getOptionalSupabase();
    if (!client) return localSubs;
    const { data, error } = await client
      .from("d10_exam_submissions")
      .select("*")
      .eq("room_code", roomCode)
      .order("submitted_at", { ascending: false })
      .limit(200);
    if (error || !Array.isArray(data)) return localSubs;

    const remoteSubs: ExamSubmission[] = data.map((row) => ({
      id: String(row.submission_id || row.id),
      roomCode: String(row.room_code),
      studentName: String(row.student_name),
      studentClass: String(row.student_class || ""),
      answers: (row.answers_json as Record<string, string | number>) ?? {},
      correctCount: Number(row.correct_count || 0),
      totalQuestions: Number(row.total_questions || 0),
      score10: Number(row.score_10 || 0),
      elapsedSeconds: Number(row.elapsed_seconds || 0),
      tabSwitches: Number(row.tab_switches || 0),
      wrongQuestionIds: Array.isArray(row.wrong_question_ids)
        ? (row.wrong_question_ids as string[])
        : [],
      submittedAt: String(row.submitted_at || new Date().toISOString()),
    }));

    const mergedMap = new Map<string, ExamSubmission>();
    for (const s of [...remoteSubs, ...localSubs]) {
      mergedMap.set(s.id, s);
    }
    return Array.from(mergedMap.values()).sort(
      (a, b) =>
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  } catch {
    return localSubs;
  }
}
