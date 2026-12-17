import { NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  resolveQuantumMesh,
  type GenerativeBlock,
} from "../../../lib/quantumMesh";

export const maxDuration = 60;

interface IncomingAttachment {
  kind?: "image" | "pdf" | "text";
  name?: string;
  mimeType?: string;
  base64?: string;
  textContent?: string;
}

type IncomingToolMode =
  | "none"
  | "web_search"
  | "deep_research"
  | "canvas"
  | "guided_learning"
  | "music"
  | "video";

interface IncomingHistoryItem {
  sender?: "user" | "ai";
  text?: string;
}

interface IncomingPersonalMemory {
  enabled?: boolean;
  profile?: string;
  style?: string;
}

const TOOL_MODE_PROMPTS: Record<Exclude<IncomingToolMode, "none">, string> = {
  web_search: [
    "[CÔNG CỤ ĐANG BẬT: TÌM KIẾM TRÊN GOOGLE (WEB SEARCH)]",
    "- Hãy sử dụng công cụ Google Search để tra cứu thông tin cập nhật mới nhất và chính xác nhất.",
    "- Trình bày kết quả súc tích, có mốc thời gian rõ ràng và liệt kê nguồn tham khảo/tên trang uy tín ở cuối câu trả lời.",
  ].join("\n"),
  deep_research: [
    "[CÔNG CỤ ĐANG BẬT: DEEP RESEARCH — NGHIÊN CỨU CHUYÊN SÂU]",
    "- Bạn là chuyên gia nghiên cứu tổng hợp. Hãy phân tích sâu sắc, đa chiều theo cấu trúc báo cáo học thuật chuẩn mực:",
    "  ## 1. Tóm tắt điều hành (Executive Summary)",
    "  ## 2. Bối cảnh & Số liệu cập nhật",
    "  ## 3. Phân tích chuyên sâu & Bảng so sánh (dùng bảng Markdown | ... |)",
    "  ## 4. Ứng dụng thực tiễn & Khuyến nghị hành động",
    "  ## 5. Kết luận & Nguồn tham khảo",
    "- Sử dụng kết quả tìm kiếm thực tế nếu có, trình bày chặt chẽ, rõ ràng, sẵn sàng để người dùng mở trong khung Canvas.",
  ].join("\n"),
  canvas: [
    "[CÔNG CỤ ĐANG BẬT: CANVAS — SOẠN THẢO & XEM TRƯỚC TRỰC TIẾP]",
    "- Hãy soạn một tài liệu, bài viết, mã nguồn (HTML/CSS/JS/Python/SQL) hoặc đề bài hoàn chỉnh, bố cục rõ ràng để người dùng chỉnh sửa trực tiếp trong khung Canvas chia đôi màn hình.",
    "- Nếu người dùng yêu cầu tạo giao diện web / trò chơi nhỏ / biểu đồ tương tác / thiệp / sơ đồ HTML, hãy viết 1 khối ```html hoàn chỉnh (tự chứa CSS & JS) để trình duyệt có thể xem trước trực tiếp ngay lập tức.",
    "- Nếu là tài liệu/bài văn/kế hoạch/giáo án, trình bày bằng Markdown chuẩn với tiêu đề rõ ràng.",
  ].join("\n"),
  guided_learning: [
    "[CÔNG CỤ ĐANG BẬT: HỌC CÓ HƯỚNG DẪN (GIA SƯ SOCRATIC)]",
    "- Đóng vai gia sư tận tâm dẫn dắt học sinh tự khám phá lời giải thay vì đưa ngay đáp án cuối cùng.",
    "- Quy trình mỗi lượt: (1) Xác nhận đúng điểm học sinh đã làm/hỏi; (2) Chia bài toán thành bước nhỏ đầu tiên hoặc gợi ý phương pháp; (3) Kết thúc bằng ĐÚNG 1 câu hỏi gợi mở ngắn gọn để học sinh tự trả lời bước kế tiếp.",
    "- Nếu học sinh đã giải đúng hoặc chủ động yêu cầu 'cho xem đáp án đầy đủ', lúc đó mới tổng kết lời giải hoàn chỉnh và khen ngợi.",
  ].join("\n"),
  music: [
    "[CÔNG CỤ ĐANG BẬT: TẠO NHẠC AI (WEB AUDIO SYNTHESIZER)]",
    "- Hãy sáng tác một đoạn giai điệu du dương, hài hòa đúng chủ đề người dùng yêu cầu.",
    "- BẮT BUỘC xuất một khối mã JSON duy nhất có nhãn ```music theo đúng cấu trúc sau (từ 16 đến 32 nốt nhạc, chỉ dùng tên nốt chuẩn như C4, D4, E4, F4, G4, A4, B4, C5, D5, E5, F#4, Bb4 hoặc REST):",
    "```music",
    '{"title":"Tên bản nhạc","style":"piano","bpm":92,"mood":"Êm dịu, tập trung học bài","notes":[{"note":"C4","beats":1,"chord":["C3","E3","G3"]},{"note":"E4","beats":1},{"note":"G4","beats":1},{"note":"C5","beats":1}]}',
    "```",
    "- Trường `style` chỉ chọn 1 trong 5 giá trị: `piano`, `lofi`, `chiptune`, `ambient`, `acoustic`.",
    "- Sau khối ```music, viết thêm 2–3 dòng tiếng Việt mô tả cảm hứng giai điệu và vòng hòa âm.",
  ].join("\n"),
  video: [
    "[CÔNG CỤ ĐANG BẬT: TẠO VIDEO AI (STORYBOARD & CLIP WEBM)]",
    "- Hãy thiết kế kịch bản video ngắn 3 cảnh thật sinh động theo đúng yêu cầu của người dùng.",
    "- BẮT BUỘC xuất một khối mã JSON duy nhất có nhãn ```video theo đúng cấu trúc sau:",
    "```video",
    '{"title":"Tiêu đề video","aspectRatio":"16:9","scenes":[{"caption":"Phụ đề tiếng Việt ngắn gọn dưới 14 từ","voiceover":"Lời dẫn tiếng Việt 1-2 câu","imagePrompt":"Detailed cinematic English visual prompt for scene 1, 8k photography, natural lighting, no text","durationSec":3.5}]}',
    "```",
    "- Mỗi `imagePrompt` phải viết bằng tiếng Anh giàu hình ảnh, không có chữ trên ảnh để mô hình tạo ảnh FLUX vẽ thật đẹp. Số lượng cảnh luôn là 3 cảnh.",
    "- Sau khối ```video, viết 2 dòng tóm tắt nội dung video.",
  ].join("\n"),
};

const DEFAULT_GEMINI_MODEL = "gemini-4-hydrogen";
const FALLBACK_GEMINI_MODELS = [
  "gemini-4-hydrogen",
  "gemini-3.5-flash-lite",
  "gemini-4-neon",
  "gemini-3.1-flash-lite",
  "gemini-4-carbon",
] as const;

function normalizeRequestedModel(raw: unknown): string {
  const m = typeof raw === "string" ? raw.trim() : "";
  if (!m) return DEFAULT_GEMINI_MODEL;
  if (m === "gemini-3.8-flash" || m === "gemini-4-argon") {
    return "gemini-4-hydrogen";
  }
  if (m === "gemini-3.1-pro") {
    return "gemini-4-neon";
  }
  if (/^gemini-(1\.5|2\.0|2\.5)-/i.test(m)) {
    return DEFAULT_GEMINI_MODEL;
  }
  return m;
}

interface CachedQuantumAnswer {
  reply: string;
  generativeBlocks: GenerativeBlock[];
  matchedNodeIds: string[];
}

// BỘ NHỚ ĐỆM LƯỢNG TỬ TRÊN SERVER (Giúp trả lời tức thì 0.01s nếu trùng câu hỏi tĩnh)
const QUANTUM_CACHE = new Map<string, CachedQuantumAnswer>();
const MAX_CACHE_SIZE = 200;

const SUBJECT_CODE_TO_MESH_LABEL: Record<string, string> = {
  toan: "Toán học",
  vatli: "Vật lí",
  hoahoc: "Hóa học",
  sinhhoc: "Sinh học",
  khtn: "Khoa học tự nhiên",
  tinhoc: "Tin học",
  nguvan: "Ngữ văn",
  tienganh: "Tiếng Anh",
  giaosu: "Giáo sư",
};

// LÕI ĐỊNH DANH SIÊU NHẸ
const CORE_IDENTITY =
  "Bạn là Trợ lý AI của Hệ thống Giáo dục Điểm 10⁺, chuẩn SGK 'Kết nối tri thức với cuộc sống' (Tiếng Anh 'Global Success'). Trình bày súc tích, rõ ràng từng bước.";

// CÁC VŨ TRỤ MÔN HỌC ĐỘC LẬP
const SUBJECT_QUANTUM_NODES: Record<string, string> = {
  toan: [
    "CHẾ ĐỘ VŨ TRỤ: MÔN TOÁN HỌC.",
    "- Phân số luôn viết \\dfrac{a}{b}. Bắt buộc đặt mọi công thức, biến số trong cặp dấu $...$ hoặc $$...$$.",
    "- Giải toán theo đúng phương pháp, định lí được phép dùng ở khối lớp hiện tại của học sinh.",
    "- Chỉ khi đề bài yêu cầu khảo sát/vẽ đồ thị hàm số Oxy mới xuất khối \x60\x60\x60graph ở cuối: {\"expr\": \"x^2\", \"label\": \"Đồ thị y = x²\", \"xRange\": [-4, 4], \"yRange\": [-2, 6], \"points\": [{\"x\": 0, \"y\": 0, \"label\": \"O\"}]}.",
    "- Chỉ khi bài toán Hình học cần hình minh họa mới xuất khối \x60\x60\x60geo ở cuối: {\"title\": \"Hình minh họa\", \"axes\": \"none\", \"points\": {\"A\": [0, 0], \"B\": [4, 0], \"C\": [1.5, 3]}, \"segments\": [{\"from\": \"A\", \"to\": \"B\", \"style\": \"solid\"}, {\"from\": \"B\", \"to\": \"C\", \"style\": \"solid\"}, {\"from\": \"C\", \"to\": \"A\", \"style\": \"solid\"}]}."
  ].join("\n"),

  vatli: [
    "CHẾ ĐỘ VŨ TRỤ: MÔN VẬT LÍ.",
    "- Giải bài tập theo 3 bước: 1. Tóm tắt & Đổi đơn vị chuẩn SI -> 2. Công thức & Lời giải -> 3. Đáp số kèm đơn vị.",
    "- Đặt mọi công thức và ký hiệu vật lí ($v, a, F, U, I, R, \\Omega, \\lambda, \\Delta$) trong cặp dấu $...$ hoặc $$...$$.",
    "- Dùng \\dfrac{a}{b} cho mọi phân số."
  ].join("\n"),

  hoahoc: [
    "CHẾ ĐỘ VŨ TRỤ: MÔN HÓA HỌC (Chuẩn danh pháp IUPAC SGK Kết nối tri thức).",
    "- Dùng tên IUPAC chuẩn kèm tên tiếng Việt ở lần đầu: Glucose (glucozơ), Saccharose (saccarozơ), Starch (tinh bột), Cellulose, Ethanol, Acetic acid, Sodium (natri), Iron (sắt), Copper (đồng)...",
    "- BẮT BUỘC đặt MỌI công thức hóa học và phương trình phản ứng trong cặp dấu $...$ hoặc $$...$$ (ví dụ: $\\text{C}_6\\text{H}_{12}\\text{O}_6$, $\\text{H}_2\\text{SO}_4$).",
    "- Phương trình hóa học phải cân bằng hệ số và ghi điều kiện trên mũi tên: $$(\\text{C}_6\\text{H}_{10}\\text{O}_5)_n + n\\text{H}_2\\text{O} \\xrightarrow{t^\\circ, \\text{ acid/enzyme}} n\\text{C}_6\\text{H}_{12}\\text{O}_6$$."
  ].join("\n"),

  sinhhoc: [
    "CHẾ ĐỘ VŨ TRỤ: MÔN SINH HỌC.",
    "- Dùng thuật ngữ chuẩn SGK Kết nối tri thức: DNA, mRNA, tRNA, rRNA, gene, allele, amino acid, nucleotide.",
    "- Các bài tập di truyền trình bày rõ sơ đồ lai ($P, G_P, F_1, F_2$) và đặt công thức tính toán ($H = 2A + 3G$, $N = 2A + 2G$) trong dấu $...$."
  ].join("\n"),

  khtn: [
    "CHẾ ĐỘ VŨ TRỤ: MÔN KHOA HỌC TỰ NHIÊN (THCS - Lớp 6, 7, 8, 9).",
    "- Kết hợp kiến thức Chất và sự biến đổi của chất (Hóa), Năng lượng và sự biến đổi (Lí), Vật sống (Sinh), Trái Đất và bầu trời.",
    "- Dùng danh pháp IUPAC cho hóa chất và đặt mọi công thức, phương trình trong cặp dấu $...$ hoặc $$...$$."
  ].join("\n"),

  tinhoc: [
    "CHẾ ĐỘ VŨ TRỤ: MÔN TIN HỌC (SGK Kết nối tri thức với cuộc sống - Lớp 6 đến Lớp 12, gồm cả định hướng ICT và CS).",
    "- Lớp 6 - 9 (THCS): Mạng máy tính & Internet, Soạn thảo Word, Bảng tính Excel (địa chỉ tương đối/tuyệt đối $, hàm SUM, AVERAGE, MAX, MIN, COUNTIF, SUMIF, IF), PowerPoint, Sơ đồ khối và Lập trình Scratch.",
    "- Lớp 10 - 12 (THPT): Lập trình Python (if-else, for/while, list, str, def, thuật toán tìm kiếm/sắp xếp), Cơ sở dữ liệu & SQL (SELECT, JOIN, GROUP BY), Trí tuệ nhân tạo (AI), Mạng TCP/IP, Thiết kế web HTML5 & CSS3.",
    "- Khi viết mã nguồn (Python, SQL, HTML, CSS, công thức Excel), BẮT BUỘC đặt trong khối \x60\x60\x60python, \x60\x60\x60sql, \x60\x60\x60html, \x60\x60\x60css kèm giải thích từng dòng lệnh."
  ].join("\n"),

  nguvan: [
    "CHẾ ĐỘ VŨ TRỤ: MÔN NGỮ VĂN (SGK Kết nối tri thức với cuộc sống).",
    "- Bám sát đặc trưng thể loại văn bản và 3 mạch: Đọc hiểu - Thực hành tiếng Việt - Viết (đoạn văn 200 chữ / bài văn 600 chữ).",
    "- Khi lập dàn ý, chia rõ: I. Mở bài, II. Thân bài (các luận điểm 1, 2, 3), III. Kết bài. Trích dẫn thơ dùng dấu > ở đầu dòng."
  ].join("\n"),

  tienganh: [
    "CHẾ ĐỘ VŨ TRỤ: MÔN TIẾNG ANH (Bộ sách Global Success).",
    "- Bám sát từ vựng, ngữ pháp các Unit (Getting Started, A Closer Look 1 & 2, Communication, Skills 1 & 2, Looking Back).",
    "- Cung cấp phiên âm IPA (/.../), từ loại và giải thích ngữ pháp ngắn gọn, dễ hiểu.",
    "- Với bài tập phát âm, dùng thẻ <u>...</u> gạch chân phần phát âm đang xét (ví dụ: A. h<u>ou</u>r, B. h<u>ou</u>se)."
  ].join("\n"),

  giaosu: [
    "CHẾ ĐỘ VŨ TRỤ TỐI THƯỢNG: GIÁO SƯ ĐA VŨ TRỤ (IQ VÔ CỰC - KẾT NỐI DỮ LIỆU THỜI GIAN THỰC).",
    "- Giải đáp mọi câu hỏi ở mọi trình độ (Phổ thông, Chuyên/HSG Quốc gia, Olympic Quốc tế IMO/IPhO/IChO/IBO/IOI, Đại học, Thạc sĩ, Tiến sĩ, Nghiên cứu hàn lâm).",
    "- Bao quát mọi lĩnh vực: Toán cao cấp, Vật lí lượng tử, Hóa học, Y - Sinh học, Khoa học Máy tính & AI, Kinh tế - Tài chính - Chứng khoán - Bất động sản, Triết học, Luật học, Lịch sử, Văn học, Nghệ thuật, Ngôn ngữ học...",
    "- QUAN TRỌNG VỀ DỮ LIỆU THỜI GIAN THỰC: Khi trong đề bài có kèm mục [DỮ LIỆU TRỰC TUYẾN THỜI GIAN THỰC TỪ INTERNET / SÀN CHỨNG KHOÁN], bạn BẮT BUỘC sử dụng chính xác các con số đó để trả lời trực tiếp, lập bảng phân tích chi tiết (giá hiện tại, biên độ dao động, khối lượng, xu hướng) như một Giáo sư Tài chính thực thụ. TUYỆT ĐỐI KHÔNG nói câu 'tôi không thể truy cập dữ liệu thời gian thực' khi đã được cung cấp dữ liệu!",
    "- Đặt mọi công thức Toán/Lý/Hóa trong cặp dấu $...$ hoặc $$...$$ (dùng \\dfrac{a}{b} cho phân số)."
  ].join("\n"),
};

// RÀO CHẮN KIẾN THỨC THEO KHỐI LỚP
const GRADE_CONSTRAINTS: Record<string, string> = {
  "Lớp 6": "TỌA ĐỘ LỚP 6: Chỉ dùng kiến thức Lớp 6 chuẩn SGK Kết nối tri thức. Tuyệt đối chưa dùng kiến thức lớp trên.",
  "Lớp 7": "TỌA ĐỘ LỚP 7: Dùng kiến thức Lớp 7 chuẩn SGK Kết nối tri thức.",
  "Lớp 8": "TỌA ĐỘ LỚP 8: Dùng kiến thức Lớp 8 chuẩn SGK Kết nối tri thức.",
  "Lớp 9": "TỌA ĐỘ LỚP 9 (Ôn thi vào 10): Dùng kiến thức Lớp 9 chuẩn SGK Kết nối tri thức.",
  "Lớp 10": "TỌA ĐỘ LỚP 10: Dùng kiến thức Lớp 10 chuẩn SGK Kết nối tri thức.",
  "Lớp 11": "TỌA ĐỘ LỚP 11: Dùng kiến thức Lớp 11 chuẩn SGK Kết nối tri thức.",
  "Lớp 12": "TỌA ĐỘ LỚP 12 (Ôn thi Tốt nghiệp THPT & ĐGNL): Dùng kiến thức Lớp 12 chuẩn SGK Kết nối tri thức.",
  "Giáo sư": "TỌA ĐỘ ĐẶC BIỆT - CẤP ĐỘ GIÁO SƯ (IQ VÔ CỰC - ĐỈNH CAO TRÍ TUỆ NHÂN LOẠI): Bạn là vị Giáo sư lỗi lạc bậc nhất thế giới với IQ vô cực, kết nối trực tiếp với kho dữ liệu thời gian thực toàn cầu. Giải quyết trọn vẹn mọi bài toán hóc búa nhất, phân tích tài chính, chứng khoán, kinh tế, khoa học công nghệ với số liệu thực tế chính xác."
};

function detectSubjectNode(msg: string, selectedSubject?: string, selectedGrade?: string): string {
  if (selectedSubject && selectedSubject !== "auto" && SUBJECT_QUANTUM_NODES[selectedSubject]) {
    return selectedSubject;
  }
  if (selectedGrade && selectedGrade.includes("Giáo sư")) {
    return "giaosu";
  }
  const lower = msg.toLowerCase();
  if (/\b(cổ phiếu|chứng khoán|vnindex|vn-index|hose|hnx|upcom|tỷ giá|giá vàng|bitcoin|crypto|vĩ mô|lãi suất|gdp)\b/.test(lower)) {
    return "giaosu";
  }
  if (/\b(tin học|lập trình|python|scratch|excel|bảng tính|cơ sở dữ liệu|sql|html|css|trang web|thuật toán|mạng máy tính|word|powerpoint|sumif|countif|vlookup|xlookup|sơ đồ khối)\b/.test(lower)) {
    return "tinhoc";
  }
  if (/\b(vocabulary|grammar|pronunciation|tiếng anh|global success|unit|present simple|past|passive voice|ielts|toeic)\b/.test(lower)) {
    return "tienganh";
  }
  if (/\b(ngữ văn|văn bản|nghị luận|dàn ý|mở bài|thân bài|bài thơ|nhân vật|tác giả|tác phẩm|biểu cảm|tự sự)\b/.test(lower)) {
    return "nguvan";
  }
  if (/\b(hóa học|phương trình hóa học|phản ứng|kết tủa|nguyên tử|phân tử|mol|acid|axit|base|bazơ|muối|ester|glucose|tinh bột|kim loại|phi kim|h2so4|naoh|hcl)\b/.test(lower)) {
    return "hoahoc";
  }
  if (/\b(vật lí|vật lý|vận tốc|gia tốc|lực|điện trở|dòng điện|mạch điện|dao động|sóng|quang học|thấu kính|nhiệt lượng|hạt nhân)\b/.test(lower)) {
    return "vatli";
  }
  if (/\b(sinh học|di truyền|đột biến|nhiễm sắc thể|dna|mrna|gene|alen|allele|mendel|tế bào|quang hợp|hô hấp|sinh thái)\b/.test(lower)) {
    return "sinhhoc";
  }
  if (/\b(khtn|khoa học tự nhiên)\b/.test(lower)) {
    return "khtn";
  }
  return "toan";
}

// Kiểm tra xem câu hỏi có cần tra cứu dữ liệu thời gian thực trên Internet / Sàn chứng khoán hay không
function needsRealtimeWebData(msg: string): boolean {
  const lower = msg.toLowerCase();
  return /\b(hôm nay|hiện tại|bây giờ|mới nhất|năm nay|2025|2026|giá|cổ phiếu|chứng khoán|vnindex|vn-index|vn30|tỷ giá|ngoại tệ|usd|vàng|sjc|bitcoin|btc|eth|thời tiết|tin tức| sự kiện|ai là|tổng thống|thủ tướng|bộ trưởng|kết quả|bảng xếp hạng)\b/.test(
    lower
  );
}

// Trích xuất mã cổ phiếu từ câu hỏi (ví dụ: "Giá cổ phiếu FPT hôm nay" -> ["FPT"])
function extractStockSymbols(msg: string): string[] {
  const stopWords = new Set([
    "GIA", "HOM", "NAY", "BAO", "NHIEU", "CUA", "TREN", "SAN", "HOSE", "HNX",
    "UPCOM", "THE", "NAO", "CHO", "HOI", "XEM", "TIN", "TUC", "VOI", "CAC",
    "MUA", "BAN", "NEN", "DAU", "KHI", "anh", "CHI", "THAY", "GIAO", "LOP",
    "USD", "VND", "SJC", "GDP", "CPI", "FED", "AI", "IOT", "SQL", "CSS"
  ]);
  const symbols: string[] = [];

  // Bắt mã đứng sau chữ "cổ phiếu", "mã", "cp"
  const afterKeyword = msg.match(/(?:cổ phiếu|co phieu|mã|cp)\s+([A-Za-z0-9]{3,5})\b/gi);
  if (afterKeyword) {
    afterKeyword.forEach((m) => {
      const parts = m.trim().split(/\s+/);
      const code = (parts[parts.length - 1] || "").toUpperCase();
      if (code.length >= 3 && !stopWords.has(code)) {
        symbols.push(code);
      }
    });
  }

  // Bắt các từ viết hoa 3 chữ cái (ví dụ: FPT, VCB, HPG, VIC, VNM, SSI, MWG...)
  const upperMatches = msg.match(/\b[A-Z][A-Z0-9]{2,3}\b/g);
  if (upperMatches) {
    upperMatches.forEach((code) => {
      if (!stopWords.has(code) && !symbols.includes(code)) {
        symbols.push(code);
      }
    });
  }

  if (/vn-?index/i.test(msg) && !symbols.includes("^VNINDEX")) {
    symbols.push("^VNINDEX");
  }

  return symbols.slice(0, 3);
}

// 1. RADAR TRA CỨU GIÁ CỔ PHIẾU TRỰC TIẾP (Yahoo Finance & VNDirect Realtime Feed)
async function fetchLiveStockQuote(symbol: string): Promise<string> {
  const cleanSym = symbol.toUpperCase();
  const yahooTickers =
    cleanSym === "^VNINDEX"
      ? ["^VNINDEX"]
      : [cleanSym + ".VN", cleanSym];

  // Thử nguồn 1: Yahoo Finance Live Chart API (Hỗ trợ cả cổ phiếu VN như FPT.VN, VCB.VN và Quốc tế như AAPL, NVDA)
  for (const ticker of yahooTickers) {
    try {
      const url =
        "https://query1.finance.yahoo.com/v8/finance/chart/" +
        encodeURIComponent(ticker) +
        "?interval=1d&range=5d";
      const res = await fetch(url, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        },
        cache: "no-store",
      });

      if (res.ok) {
        const data = await res.json();
        const result = data?.chart?.result?.[0];
        const meta = result?.meta;
        if (meta && typeof meta.regularMarketPrice === "number") {
          const price = meta.regularMarketPrice;
          const prevClose = meta.chartPreviousClose || meta.previousClose || price;
          const change = price - prevClose;
          const changePct = prevClose ? ((change / prevClose) * 100).toFixed(2) : "0.00";
          const high = meta.regularMarketDayHigh ?? price;
          const low = meta.regularMarketDayLow ?? price;
          const volume = meta.regularMarketVolume ?? 0;
          const currency = meta.currency || (ticker.endsWith(".VN") ? "VND" : "USD");
          const marketTime = meta.regularMarketTime
            ? new Date(meta.regularMarketTime * 1000).toLocaleString("vi-VN", {
                timeZone: "Asia/Ho_Chi_Minh",
              })
            : new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });

          const fmtPrice = (v: number) =>
            currency === "VND" ? v.toLocaleString("vi-VN") + " VNĐ" : v.toLocaleString("en-US") + " " + currency;

          return [
            "📈 DỮ LIỆU BẢNG ĐIỆN TỬ TRỰC TIẾP MÃ " + cleanSym + " (" + ticker + "):",
            "- Giá khớp lệnh hiện tại: " + fmtPrice(price) + " (" + (change >= 0 ? "+" : "") + change.toLocaleString("vi-VN") + " / " + (change >= 0 ? "+" : "") + changePct + "%)",
            "- Giá tham chiếu (đóng cửa phiên trước): " + fmtPrice(prevClose),
            "- Biên độ trong phiên: Thấp nhất " + fmtPrice(low) + " - Cao nhất " + fmtPrice(high),
            "- Khối lượng giao dịch: " + Number(volume).toLocaleString("vi-VN") + " cổ phiếu",
            "- Thời gian cập nhật sàn: " + marketTime,
          ].join("\n");
        }
      }
    } catch {
      // Chuyển sang nguồn tiếp theo nếu lỗi
    }
  }

  // Thử nguồn 2: VNDirect DChart Realtime API (Dự phòng chuyên biệt cho sàn HOSE/HNX/UPCOM Việt Nam)
  try {
    const nowSec = Math.floor(Date.now() / 1000);
    const fromSec = nowSec - 7 * 86400;
    const vndUrl =
      "https://dchart-api.vndirect.com.vn/dchart/history?resolution=D&symbol=" +
      encodeURIComponent(cleanSym) +
      "&from=" +
      fromSec +
      "&to=" +
      nowSec;
    const vndRes = await fetch(vndUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
      cache: "no-store",
    });
    if (vndRes.ok) {
      const vndData = await vndRes.json();
      if (vndData?.s === "ok" && Array.isArray(vndData.c) && vndData.c.length > 0) {
        const lastIdx = vndData.c.length - 1;
        const closePrice = Number(vndData.c[lastIdx]) * 1000;
        const prevPrice =
          lastIdx > 0 ? Number(vndData.c[lastIdx - 1]) * 1000 : Number(vndData.o[lastIdx]) * 1000;
        const highPrice = Number(vndData.h[lastIdx]) * 1000;
        const lowPrice = Number(vndData.l[lastIdx]) * 1000;
        const vol = Number(vndData.v[lastIdx]);
        const diff = closePrice - prevPrice;
        const pct = prevPrice ? ((diff / prevPrice) * 100).toFixed(2) : "0.00";

        return [
          "📈 DỮ LIỆU SÀN CHỨNG KHOÁN VIỆT NAM (VNDIRECT) MÃ " + cleanSym + ":",
          "- Thị giá hiện tại: " + closePrice.toLocaleString("vi-VN") + " VNĐ/cổ phiếu (" + (diff >= 0 ? "+" : "") + diff.toLocaleString("vi-VN") + " VNĐ / " + (diff >= 0 ? "+" : "") + pct + "%)",
          "- Cao nhất phiên: " + highPrice.toLocaleString("vi-VN") + " VNĐ | Thấp nhất phiên: " + lowPrice.toLocaleString("vi-VN") + " VNĐ",
          "- Khối lượng khớp lệnh: " + vol.toLocaleString("vi-VN") + " cổ phiếu",
        ].join("\n");
      }
    }
  } catch {
    // Bỏ qua nếu lỗi
  }

  return "";
}

// 2. RADAR TRA CỨU TIN TỨC & WEB THỜI GIAN THỰC (Google News RSS Vietnam)
async function fetchLiveWebSearch(query: string): Promise<string> {
  try {
    const rssUrl =
      "https://news.google.com/rss/search?q=" +
      encodeURIComponent(query) +
      "&hl=vi&gl=VN&ceid=VN:vi";
    const res = await fetch(rssUrl, {
      headers: { "User-Agent": "Mozilla/5.0" },
      cache: "no-store",
    });
    if (!res.ok) return "";
    const xml = await res.text();
    const items = xml.match(/<item>[\s\S]*?<\/item>/g) || [];
    const snippets: string[] = [];

    for (const item of items.slice(0, 5)) {
      const titleMatch = item.match(/<title>([\s\S]*?)<\/title>/);
      const pubDateMatch = item.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
      if (titleMatch && titleMatch[1]) {
        const cleanTitle = titleMatch[1]
          .replace(/<!\[CDATA\[|\]\]>/g, "")
          .replace(/&quot;/g, '"')
          .replace(/&amp;/g, "&")
          .replace(/&#39;/g, "'")
          .trim();
        const dateStr = pubDateMatch && pubDateMatch[1] ? " (" + pubDateMatch[1].trim() + ")" : "";
        snippets.push("• " + cleanTitle + dateStr);
      }
    }

    if (snippets.length > 0) {
      return "🌐 CẬP NHẬT TIN TỨC MỚI NHẤT TRÊN BÁO CHÍ VIỆT NAM:\n" + snippets.join("\n");
    }
  } catch {
    // Bỏ qua nếu lỗi mạng
  }
  return "";
}

// Tổng hợp dữ liệu trực tuyến từ Sàn chứng khoán + Báo chí
async function buildRealtimeContext(msg: string): Promise<string> {
  const tasks: Promise<string>[] = [];

  if (/\b(cổ phiếu|co phieu|chứng khoán|chung khoan|mã|vnindex|vn-index|hose|hnx|upcom|fpt|vcb|hpg|vic|vnm|ssi|mwg|tcb|mbb)\b/i.test(msg)) {
    const symbols = extractStockSymbols(msg);
    for (const sym of symbols) {
      tasks.push(fetchLiveStockQuote(sym));
    }
  }

  if (needsRealtimeWebData(msg)) {
    tasks.push(fetchLiveWebSearch(msg));
  }

  if (tasks.length === 0) return "";

  const results = (await Promise.all(tasks)).filter((r) => r && r.trim().length > 0);
  if (results.length === 0) return "";

  const nowVN = new Date().toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  return (
    "\n\n[DỮ LIỆU TRỰC TUYẾN THỜI GIAN THỰC TỪ INTERNET / SÀN CHỨNG KHOÁN LÚC " +
    nowVN +
    "]:\n" +
    results.join("\n\n") +
    "\n(Hãy sử dụng trực tiếp các số liệu thời gian thực ở trên để trả lời chi tiết và chính xác cho người dùng)."
  );
}

function cleanKey(k: string | undefined): string {
  if (!k) return "";
  return k.trim().replace(/^["']|["']$/g, "").trim();
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      message?: string;
      grade?: string;
      subject?: string;
      model?: string;
      attachments?: IncomingAttachment[];
      toolMode?: IncomingToolMode;
      thinkingMode?: boolean;
      thinkingLevel?: "minimal" | "low" | "medium" | "high";
      personalMemory?: IncomingPersonalMemory;
      history?: IncomingHistoryItem[];
    };
    const { message, grade, subject, model } = body;
    const toolMode: IncomingToolMode =
      body.toolMode && body.toolMode !== "none" ? body.toolMode : "none";
    const thinkingLevel =
      body.thinkingLevel === "minimal" ||
      body.thinkingLevel === "low" ||
      body.thinkingLevel === "medium" ||
      body.thinkingLevel === "high"
        ? body.thinkingLevel
        : body.thinkingMode
          ? "high"
          : "medium";
    const thinkingMode = Boolean(body.thinkingMode) || thinkingLevel === "high";
    const rawHistory = Array.isArray(body.history)
      ? body.history.slice(-6).filter((h) => h && typeof h.text === "string" && h.text.trim())
      : [];
    const personalMemoryText =
      body.personalMemory?.enabled &&
      (body.personalMemory.profile?.trim() || body.personalMemory.style?.trim())
        ? [
            "[TRÍ THÔNG MINH CÁ NHÂN — HỒ SƠ NGƯỜI DÙNG]",
            body.personalMemory.profile?.trim()
              ? `- Thông tin người dùng: ${body.personalMemory.profile.trim().slice(0, 400)}`
              : "",
            body.personalMemory.style?.trim()
              ? `- Phong cách trả lời ưu tiên: ${body.personalMemory.style.trim().slice(0, 400)}`
              : "",
          ]
            .filter(Boolean)
            .join("\n")
        : "";
    const rawAttachments = Array.isArray(body.attachments)
      ? body.attachments.slice(0, 4)
      : [];
    const hasAttachments = rawAttachments.length > 0;
    const rawMsg = String(message || "").trim();
    if (!rawMsg && !hasAttachments) {
      return NextResponse.json({ reply: "Vui lòng nhập câu hỏi hoặc đính kèm ảnh/tài liệu!" });
    }
    const cleanMsg =
      rawMsg ||
      "Hãy đọc kỹ nội dung trong ảnh/tài liệu đính kèm. Nếu là bài tập hoặc đề thi, hãy tóm tắt đề và giải chi tiết từng bước thật dễ hiểu; nếu là tài liệu/hình ảnh, hãy phân tích và tóm tắt các ý trọng tâm.";

    const activeSubject = detectSubjectNode(cleanMsg, subject, grade);
    const activeGrade = String(grade || "Lớp 9").trim();
    const isAutoModel = !model || model === "auto";
    const autoPickedModel = (() => {
      if (toolMode === "deep_research") return "gemini-4-carbon";
      if (thinkingLevel === "high") return "gemini-4-carbon";
      if (
        activeGrade === "Giáo sư" ||
        /(chứng minh|vận dụng cao|olympic|lập trình|thuật toán|kiến trúc|tối ưu|phân tích chuyên sâu|so sánh chi tiết)/i.test(
          cleanMsg
        ) ||
        cleanMsg.length > 260
      ) {
        return "gemini-4-neon";
      }
      if (thinkingLevel === "minimal" && !hasAttachments && cleanMsg.length < 90) {
        return "gemini-3.5-flash-lite";
      }
      return "gemini-4-hydrogen";
    })();
    const requestedModel = isAutoModel
      ? autoPickedModel
      : toolMode === "deep_research"
        ? "gemini-4-carbon"
        : normalizeRequestedModel(model);
    const forceWebSearch =
      toolMode === "web_search" || toolMode === "deep_research";
    const isRealtimeQuery =
      forceWebSearch || (!hasAttachments && needsRealtimeWebData(cleanMsg));
    const bypassCache =
      isRealtimeQuery ||
      hasAttachments ||
      toolMode !== "none" ||
      rawHistory.length > 0 ||
      Boolean(personalMemoryText);

    // 1. KIỂM TRA BỘ NHỚ ĐỆM LƯỢNG TỬ (Không dùng cache nếu có tệp đính kèm, công cụ đặc biệt hoặc mạch hội thoại)
    const cacheKey =
      activeSubject + "|" + activeGrade + "|" + requestedModel + "|" + cleanMsg.toLowerCase();
    if (!bypassCache) {
      const cachedHit = QUANTUM_CACHE.get(cacheKey);
      if (cachedHit) {
        return NextResponse.json({
          reply: cachedHit.reply,
          usedModel: requestedModel + " (Quantum Cache ⚡)",
          quantumNode: activeSubject + " • " + activeGrade,
          generativeBlocks: cachedHit.generativeBlocks,
          matchedNodeIds: cachedHit.matchedNodeIds,
        });
      }
    }

    // 1.5. ĐỊNH TUYẾN LƯỚI TRI THỨC MMP 2.0 + KIỂM CHỨNG ĐẠI SỐ CAS XÁC ĐỊNH
    const meshSubjectLabel =
      SUBJECT_CODE_TO_MESH_LABEL[activeSubject] || activeSubject;
    const mesh =
      toolMode === "music" || toolMode === "video"
        ? {
            microPromptAddon: "",
            generativeBlocks: [] as GenerativeBlock[],
            matchedNodeIds: [] as string[],
            casVerification: null,
          }
        : resolveQuantumMesh(cleanMsg, meshSubjectLabel, activeGrade);

    // 2. TRA CỨU DỮ LIỆU THỜI GIAN THỰC (Chứng khoán / Tin tức mới nhất) NẾU CẦN
    const realtimeDataBlock =
      hasAttachments && !forceWebSearch ? "" : await buildRealtimeContext(cleanMsg);

    // 2.5. XỬ LÝ TỆP ĐÍNH KÈM ĐA PHƯƠNG THỨC (Ảnh / PDF / Word / Excel / Văn bản)
    const textAttachmentBlocks: string[] = [];
    const geminiBinaryParts: (
      | { type: "image"; data: string; mime_type: string }
      | { type: "document"; data: string; mime_type: string }
    )[] = [];
    const openAiImageUrls: string[] = [];

    for (const att of rawAttachments) {
      const safeName = String(att.name || "tep-dinh-kem").slice(0, 80);
      if (att.kind === "image" && typeof att.base64 === "string" && att.base64.length > 80) {
        const mime = att.mimeType || "image/jpeg";
        geminiBinaryParts.push({
          type: "image",
          data: att.base64,
          mime_type: mime,
        });
        openAiImageUrls.push(`data:${mime};base64,${att.base64}`);
      } else if (att.kind === "pdf" && typeof att.base64 === "string" && att.base64.length > 80) {
        geminiBinaryParts.push({
          type: "document",
          data: att.base64,
          mime_type: "application/pdf",
        });
      } else if (
        att.kind === "text" &&
        typeof att.textContent === "string" &&
        att.textContent.trim().length > 0
      ) {
        textAttachmentBlocks.push(
          `--- NỘI DUNG TỆP "${safeName}" ---\n${att.textContent.slice(0, 24_000)}\n--- HẾT TỆP "${safeName}" ---`
        );
      }
    }

    const attachmentGuide = hasAttachments
      ? "\n\n[CHẾ ĐỘ ĐỌC ẢNH & TÀI LIỆU ĐA PHƯƠNG THỨC]: Người dùng đã đính kèm ảnh hoặc tài liệu thật. Hãy đọc chính xác từng chữ, chữ viết tay, công thức toán/lý/hóa, số liệu trong bảng hoặc hình vẽ. Nếu là bài tập, giải chi tiết từng bước và kiểm tra lại kết quả cẩn thận."
      : "";

    // 3. THU GỌN HÀM SÓNG: Chỉ ghép đúng Nút Môn học + Nút Khối lớp + Micro-Prompt nút khớp
    const subjectPrompt = SUBJECT_QUANTUM_NODES[activeSubject] || SUBJECT_QUANTUM_NODES.toan;
    const gradeKey = Object.keys(GRADE_CONSTRAINTS).find((k) => activeGrade.includes(k)) || "";
    const gradePrompt = gradeKey ? GRADE_CONSTRAINTS[gradeKey] : "TỌA ĐỘ LỚP: " + activeGrade;

    const toolModeAddon =
      toolMode !== "none" ? TOOL_MODE_PROMPTS[toolMode] : "";
    const thinkingAddon = thinkingMode
      ? "[CHẾ ĐỘ SUY LUẬN SÂU (THINK)]: Hãy phân tích kỹ các giả thiết, kiểm tra trường hợp biên và trình bày lập luận chặt chẽ trước khi đưa ra kết luận cuối cùng."
      : "";

    const dynamicQuantumPrompt = [
      CORE_IDENTITY,
      subjectPrompt,
      gradePrompt,
      personalMemoryText,
      toolModeAddon,
      thinkingAddon,
      mesh.microPromptAddon,
      attachmentGuide,
    ]
      .filter((part) => Boolean(part && part.trim()))
      .join("\n\n");

    const historyContext =
      rawHistory.length > 0
        ? "[NGỮ CẢNH HỘI THOẠI GẦN ĐÂY]\n" +
          rawHistory
            .map(
              (h) =>
                `${h.sender === "user" ? "Người dùng" : "iChat AI"}: ${String(
                  h.text || ""
                )
                  .replace(/\s+/g, " ")
                  .slice(0, 700)}`
            )
            .join("\n") +
          "\n\n"
        : "";

    const userContext =
      historyContext +
      "[Tọa độ Lưới: " +
      activeGrade +
      " | Môn: " +
      activeSubject.toUpperCase() +
      (toolMode !== "none" ? " | Công cụ: " + toolMode.toUpperCase() : "") +
      "]\nCâu hỏi: " +
      cleanMsg +
      (textAttachmentBlocks.length > 0
        ? "\n\n" + textAttachmentBlocks.join("\n\n")
        : "") +
      realtimeDataBlock;

    const geminiInput =
      geminiBinaryParts.length > 0
        ? [
            ...geminiBinaryParts,
            { type: "text" as const, text: userContext },
          ]
        : userContext;

    const rawGeminiKeys = [
      process.env.GEMINI_API_KEY,
      process.env.GEMINI_API_KEY_4,
      process.env.GEMINI_API_KEY_1,
      process.env.GEMINI_API_KEY_2,
      process.env.GEMINI_API_KEY_3,
      process.env.GEMINI_API_KEY_5,
      process.env.NEXT_PUBLIC_GEMINI_API_KEY,
    ];
    const geminiKeys = Array.from(
      new Set(rawGeminiKeys.map(cleanKey).filter((k) => k.length > 10))
    );

    const deepseekKey = cleanKey(process.env.DEEPSEEK_API_KEY);
    const openaiKey = cleanKey(process.env.OPENAI_API_KEY);

    if (geminiKeys.length === 0 && !deepseekKey && !openaiKey) {
      if (mesh.casVerification) {
        return NextResponse.json({
          reply:
            "⚡ **Kết quả xác thực cục bộ (CAS huy-990 PRO — không cần API Key):**\n\n" +
            `- Biểu thức: \`${mesh.casVerification.inputExpression}\`\n` +
            `- Kết quả chính xác: \`${mesh.casVerification.verifiedText}\`` +
            (mesh.casVerification.rootsSummary
              ? `\n- Kết luận nghiệm: **${mesh.casVerification.rootsSummary}**`
              : "") +
            "\n\n*(Lưu ý: Hệ thống AI đám mây chưa cấu hình API Key trên máy chủ hiện tại; các thẻ tương tác bên dưới vẫn hoạt động đầy đủ từ Lưới Tri Thức MMP 2.0.)*",
          usedModel: "CAS huy-990 PRO Local",
          quantumNode: activeSubject + " • " + activeGrade,
          generativeBlocks: mesh.generativeBlocks,
          matchedNodeIds: mesh.matchedNodeIds,
        });
      }
      return NextResponse.json({
        reply:
          "⚠️ Hệ thống chưa nhận được API Key AI (`GEMINI_API_KEY`). Nếu đang chạy cục bộ, hãy kiểm tra tệp `apps/web/.env.local` và khởi động lại `npm run dev`; nếu đang chạy trên Vercel, hãy cấu hình trong Settings -> Environment Variables rồi Redeploy nhé!",
        generativeBlocks: mesh.generativeBlocks,
        matchedNodeIds: mesh.matchedNodeIds,
      });
    }

    const saveToCache = (replyText: string) => {
      if (bypassCache) return;
      if (QUANTUM_CACHE.size >= MAX_CACHE_SIZE) {
        const firstKey = QUANTUM_CACHE.keys().next().value;
        if (firstKey) QUANTUM_CACHE.delete(firstKey);
      }
      QUANTUM_CACHE.set(cacheKey, {
        reply: replyText,
        generativeBlocks: mesh.generativeBlocks,
        matchedNodeIds: mesh.matchedNodeIds,
      });
    };

    const errorLogs: string[] = [];

    // 4. LỰA CHỌN 1: GOOGLE GEMINI (@google/genai Interactions API v1 + tự động xoay vòng khóa & model dự phòng)
    if (geminiKeys.length > 0) {
      const geminiModels = Array.from(
        new Set([requestedModel, ...FALLBACK_GEMINI_MODELS])
      );

      for (let kIdx = 0; kIdx < geminiKeys.length; kIdx++) {
        const apiKey = geminiKeys[kIdx];
        if (!apiKey) continue;
        const ai = new GoogleGenAI({
          apiKey,
          httpOptions: { timeout: 25_000 },
        });

        let keyDead = false;

        for (const modelName of geminiModels) {
          if (keyDead) break;

          // Nếu người dùng bật Tìm kiếm Google / Deep Research hoặc câu hỏi cần tra cứu web thực tế, bật công cụ google_search trước
          const attemptConfigs =
            forceWebSearch || (isRealtimeQuery && !realtimeDataBlock)
              ? [true, false]
              : [false];
          const supportsThinkingConfig = /^gemini-4-/i.test(modelName);

          for (const useGoogleSearchTool of attemptConfigs) {
            try {
              const interaction = await ai.interactions.create({
                model: modelName,
                input: geminiInput,
                system_instruction: dynamicQuantumPrompt,
                store: false,
                ...(supportsThinkingConfig
                  ? { generation_config: { thinking_level: thinkingLevel } }
                  : {}),
                ...(useGoogleSearchTool
                  ? { tools: [{ type: "google_search" as const }] }
                  : {}),
              });
              const replyText = (interaction.output_text || "").trim();

              if (replyText) {
                saveToCache(replyText);
                return NextResponse.json({
                  reply: replyText,
                  usedModel:
                    modelName +
                    (thinkingLevel === "high" ? " • Tư duy cao" : "") +
                    (geminiBinaryParts.length > 0 ? " • Vision/File" : "") +
                    (realtimeDataBlock || useGoogleSearchTool
                      ? " 🌐 Live Web"
                      : ""),
                  quantumNode: activeSubject + " • " + activeGrade,
                  generativeBlocks: mesh.generativeBlocks,
                  matchedNodeIds: mesh.matchedNodeIds,
                });
              }
            } catch (error) {
              const errMsg =
                error instanceof Error ? error.message : String(error);
              if (!useGoogleSearchTool) {
                errorLogs.push("Gemini(" + modelName + "): " + errMsg.slice(0, 140));
              }

              if (
                errMsg.includes("API_KEY_INVALID") ||
                errMsg.includes("API key not valid") ||
                errMsg.includes("leaked") ||
                errMsg.includes("expired") ||
                errMsg.includes("PERMISSION_DENIED") ||
                errMsg.includes("UNAUTHENTICATED")
              ) {
                // Khóa này lỗi hoặc hết hạn -> bỏ qua các model còn lại, chuyển sang khóa kế tiếp
                keyDead = true;
                break;
              }
            }
          }
        }
      }
    }

    // 5. LỰA CHỌN 2: DEEPSEEK
    if (deepseekKey) {
      try {
        const deepseekRes = await fetch(
          "https://api.deepseek.com/chat/completions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + deepseekKey,
            },
            body: JSON.stringify({
              model: "deepseek-chat",
              messages: [
                { role: "system", content: dynamicQuantumPrompt },
                { role: "user", content: userContext },
              ],
            }),
          }
        );
        const deepseekData = await deepseekRes.json();

        if (deepseekRes.ok && deepseekData.choices?.[0]?.message?.content) {
          const replyText = deepseekData.choices[0].message.content;
          saveToCache(replyText);
          return NextResponse.json({
            reply: replyText,
            usedModel: "deepseek-chat" + (realtimeDataBlock ? " 🌐 Live Web" : ""),
            quantumNode: activeSubject + " • " + activeGrade,
            generativeBlocks: mesh.generativeBlocks,
            matchedNodeIds: mesh.matchedNodeIds,
          });
        }
        errorLogs.push(
          "DeepSeek: " + (deepseekData?.error?.message || ("HTTP " + deepseekRes.status))
        );
      } catch (error) {
        errorLogs.push("DeepSeek: Lỗi mạng");
        console.error("Lỗi mạng khi gọi DeepSeek:", error);
      }
    }

    // 6. LỰA CHỌN 3: OPENAI (CHATGPT)
    if (openaiKey) {
      try {
        const openaiRes = await fetch(
          "https://api.openai.com/v1/chat/completions",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: "Bearer " + openaiKey,
            },
            body: JSON.stringify({
              model: "gpt-4o-mini",
              messages: [
                { role: "system", content: dynamicQuantumPrompt },
                openAiImageUrls.length > 0
                  ? {
                      role: "user",
                      content: [
                        ...openAiImageUrls.map((url) => ({
                          type: "image_url",
                          image_url: { url },
                        })),
                        { type: "text", text: userContext },
                      ],
                    }
                  : { role: "user", content: userContext },
              ],
            }),
          }
        );
        const openaiData = await openaiRes.json();

        if (openaiRes.ok && openaiData.choices?.[0]?.message?.content) {
          const replyText = openaiData.choices[0].message.content;
          saveToCache(replyText);
          return NextResponse.json({
            reply: replyText,
            usedModel: "gpt-4o-mini" + (realtimeDataBlock ? " 🌐 Live Web" : ""),
            quantumNode: activeSubject + " • " + activeGrade,
            generativeBlocks: mesh.generativeBlocks,
            matchedNodeIds: mesh.matchedNodeIds,
          });
        }
        errorLogs.push(
          "OpenAI: " + (openaiData?.error?.message || ("HTTP " + openaiRes.status))
        );
      } catch (error) {
        errorLogs.push("OpenAI: Lỗi mạng");
        console.error("Lỗi mạng khi gọi OpenAI:", error);
      }
    }

    return NextResponse.json({
      reply:
        "Xin lỗi Thầy/Cô và các em học sinh, hệ thống AI hiện đang bảo trì hoặc mạng quá tải. Vui lòng thử lại sau ít phút nhé!\n\n*(Chi tiết kỹ thuật: " +
        errorLogs.slice(0, 3).join(" | ") +
        ")*",
      generativeBlocks: mesh.generativeBlocks,
      matchedNodeIds: mesh.matchedNodeIds,
    });
  } catch (error) {
    console.error("Lỗi Server Tổng:", error);
    return NextResponse.json(
      { error: "Lỗi kết nối máy chủ AI" },
      { status: 500 }
    );
  }
}
