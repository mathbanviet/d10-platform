import type { JSONContent } from "@tiptap/core";

/* ============================ TRANG GIẤY ============================ */
export type PageSizeId = "A4" | "A3" | "A5" | "Letter" | "Legal";

export const PAGE_SIZES: Record<PageSizeId, { label: string; wMm: number; hMm: number }> = {
  A4: { label: "A4 (21 × 29,7 cm)", wMm: 210, hMm: 297 },
  A3: { label: "A3 (29,7 × 42 cm)", wMm: 297, hMm: 420 },
  A5: { label: "A5 (14,8 × 21 cm)", wMm: 148, hMm: 210 },
  Letter: { label: "Letter (21,6 × 27,9 cm)", wMm: 215.9, hMm: 279.4 },
  Legal: { label: "Legal (21,6 × 35,6 cm)", wMm: 215.9, hMm: 355.6 },
};

export interface PageMargins {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface PageSetup {
  size: PageSizeId;
  landscape: boolean;
  margin: PageMargins; // đơn vị mm
  columns: 1 | 2 | 3;
}

export const MARGIN_PRESETS: { id: string; label: string; hint: string; margin: PageMargins }[] = [
  { id: "normal", label: "Bình thường", hint: "Trên/Dưới/Trái/Phải: 2,54 cm", margin: { top: 25.4, bottom: 25.4, left: 25.4, right: 25.4 } },
  { id: "vn", label: "Chuẩn văn bản Việt Nam", hint: "Trên/Dưới 2 cm, Trái 3 cm, Phải 1,5 cm", margin: { top: 20, bottom: 20, left: 30, right: 15 } },
  { id: "narrow", label: "Hẹp", hint: "Tất cả 1,27 cm", margin: { top: 12.7, bottom: 12.7, left: 12.7, right: 12.7 } },
  { id: "moderate", label: "Vừa phải", hint: "Trên/Dưới 2,54 cm, Trái/Phải 1,91 cm", margin: { top: 25.4, bottom: 25.4, left: 19.1, right: 19.1 } },
  { id: "wide", label: "Rộng", hint: "Trên/Dưới 2,54 cm, Trái/Phải 5,08 cm", margin: { top: 25.4, bottom: 25.4, left: 50.8, right: 50.8 } },
];

/* ============================ CHỦ ĐỀ (THEME) ============================ */
export interface DocTheme {
  id: string;
  label: string;
  bodyFont: string;
  headingFont: string;
  headingColor: string;
  accent: string;
  bodySizePt: number;
  lineHeight: number;
  paraAfterPt: number;
}

export const DOC_THEMES: DocTheme[] = [
  { id: "office", label: "Office", bodyFont: "Calibri, Carlito, 'Segoe UI', Arial, sans-serif", headingFont: "'Calibri Light', Calibri, Carlito, 'Segoe UI', sans-serif", headingColor: "#2F5496", accent: "#4472C4", bodySizePt: 12, lineHeight: 1.15, paraAfterPt: 8 },
  { id: "vn-formal", label: "Hành chính VN", bodyFont: "'Times New Roman', Times, serif", headingFont: "'Times New Roman', Times, serif", headingColor: "#000000", accent: "#000000", bodySizePt: 13, lineHeight: 1.3, paraAfterPt: 6 },
  { id: "classic", label: "Cổ điển", bodyFont: "Cambria, Georgia, serif", headingFont: "Cambria, Georgia, serif", headingColor: "#1F3864", accent: "#1F3864", bodySizePt: 12, lineHeight: 1.2, paraAfterPt: 8 },
  { id: "modern", label: "Hiện đại", bodyFont: "'Segoe UI', Roboto, Arial, sans-serif", headingFont: "'Segoe UI', Roboto, Arial, sans-serif", headingColor: "#0F766E", accent: "#14B8A6", bodySizePt: 11, lineHeight: 1.4, paraAfterPt: 10 },
  { id: "diem10", label: "Điểm 10⁺", bodyFont: "Arial, Helvetica, sans-serif", headingFont: "Arial, Helvetica, sans-serif", headingColor: "#0072bc", accent: "#005896", bodySizePt: 12, lineHeight: 1.3, paraAfterPt: 8 },
  { id: "elegant", label: "Thanh lịch", bodyFont: "Georgia, 'Times New Roman', serif", headingFont: "Georgia, 'Times New Roman', serif", headingColor: "#7B2D26", accent: "#B5524A", bodySizePt: 12, lineHeight: 1.5, paraAfterPt: 10 },
  { id: "compact", label: "Gọn nhẹ", bodyFont: "Arial, Helvetica, sans-serif", headingFont: "Arial, Helvetica, sans-serif", headingColor: "#333333", accent: "#555555", bodySizePt: 10, lineHeight: 1.1, paraAfterPt: 4 },
  { id: "tech", label: "Công nghệ", bodyFont: "Verdana, Tahoma, sans-serif", headingFont: "'Courier New', Consolas, monospace", headingColor: "#5B21B6", accent: "#7C3AED", bodySizePt: 11, lineHeight: 1.35, paraAfterPt: 8 },
];

export const THEME_COLOR_SETS: { id: string; label: string; colors: string[] }[] = [
  { id: "office", label: "Office", colors: ["#4472C4", "#ED7D31", "#A5A5A5", "#FFC000", "#5B9BD5", "#70AD47"] },
  { id: "blue", label: "Xanh dương", colors: ["#0072bc", "#005896", "#38BDF8", "#1E3A8A", "#0EA5E9", "#0284C7"] },
  { id: "warm", label: "Ấm áp", colors: ["#C2410C", "#EA580C", "#F59E0B", "#B45309", "#DC2626", "#9A3412"] },
  { id: "green", label: "Xanh lá", colors: ["#15803D", "#16A34A", "#65A30D", "#0F766E", "#047857", "#4D7C0F"] },
  { id: "violet", label: "Tím", colors: ["#6D28D9", "#7C3AED", "#A855F7", "#4C1D95", "#C026D3", "#86198F"] },
];

/* ============================ FONT ============================ */
export const WORD_FONTS: { label: string; css: string }[] = [
  { label: "Calibri", css: "Calibri, Carlito, 'Segoe UI', Arial, sans-serif" },
  { label: "Arial", css: "Arial, Helvetica, sans-serif" },
  { label: "Times New Roman", css: "'Times New Roman', Times, serif" },
  { label: "Cambria", css: "Cambria, Georgia, serif" },
  { label: "Georgia", css: "Georgia, serif" },
  { label: "Verdana", css: "Verdana, Geneva, sans-serif" },
  { label: "Tahoma", css: "Tahoma, Geneva, sans-serif" },
  { label: "Trebuchet MS", css: "'Trebuchet MS', sans-serif" },
  { label: "Segoe UI", css: "'Segoe UI', Roboto, sans-serif" },
  { label: "Palatino Linotype", css: "'Palatino Linotype', Palatino, serif" },
  { label: "Garamond", css: "Garamond, 'Times New Roman', serif" },
  { label: "Courier New", css: "'Courier New', Courier, monospace" },
  { label: "Consolas", css: "Consolas, 'Courier New', monospace" },
  { label: "Comic Sans MS", css: "'Comic Sans MS', cursive" },
];

export const FONT_SIZES_PT = [8, 9, 10, 10.5, 11, 12, 13, 14, 16, 18, 20, 22, 24, 26, 28, 36, 48, 72];

/* ============================ CÀI ĐẶT TÀI LIỆU ============================ */
export type PageNumberMode = "none" | "bottom-center" | "bottom-right" | "top-right";
export type CitationStyleId = "APA" | "MLA" | "Chicago" | "IEEE";

export interface DocSettings {
  page: PageSetup;
  themeId: string;
  accentColors: string[];
  paraSpacing: "default" | "compact" | "relaxed";
  pageColor: string;
  watermark: string;
  pageBorder: boolean;
  header: string;
  footer: string;
  pageNumber: PageNumberMode;
  citationStyle: CitationStyleId;
}

export const DEFAULT_SETTINGS: DocSettings = {
  page: {
    size: "A4",
    landscape: false,
    margin: { top: 25.4, bottom: 25.4, left: 25.4, right: 25.4 },
    columns: 1,
  },
  themeId: "office",
  accentColors: THEME_COLOR_SETS[0]!.colors,
  paraSpacing: "default",
  pageColor: "#ffffff",
  watermark: "",
  pageBorder: false,
  header: "",
  footer: "",
  pageNumber: "none",
  citationStyle: "APA",
};

/* ============================ DỮ LIỆU TÀI LIỆU ============================ */
export interface CitationSource {
  id: string;
  author: string;
  year: string;
  title: string;
  publisher: string;
}

export interface CommentRecord {
  id: string;
  author: string;
  text: string;
  quote: string;
  createdAt: number;
  resolved: boolean;
}

export interface RecipientData {
  fields: string[];
  rows: Record<string, string>[];
}

export interface StoredDoc {
  id: string;
  title: string;
  json: JSONContent;
  settings: DocSettings;
  sources: CitationSource[];
  comments: Record<string, CommentRecord>;
  recipients: RecipientData | null;
  createdAt: number;
  updatedAt: number;
  favorite: boolean;
  author: string;
}

export interface DocMeta {
  id: string;
  title: string;
  updatedAt: number;
  favorite: boolean;
  preview: string;
}

/* ============================ GIAO DIỆN ============================ */
export type ViewMode = "read" | "print" | "web" | "draft";

export type BackstageTab =
  | "home"
  | "new"
  | "open"
  | "share"
  | "info"
  | "save"
  | "saveas"
  | "print"
  | "export"
  | "account"
  | "options";

export type RibbonTabId =
  | "home"
  | "insert"
  | "design"
  | "layout"
  | "references"
  | "mailings"
  | "review"
  | "view"
  | "help"
  | "tableDesign"
  | "tableLayout";

export interface UiState {
  viewMode: ViewMode;
  zoom: number; // phần trăm
  showRuler: boolean;
  showGrid: boolean;
  showNav: boolean;
  focusMode: boolean;
  readOnly: boolean;
  spellcheck: boolean;
  showComments: boolean;
  aiOpen: boolean;
  findOpen: boolean;
  highlightFields: boolean;
  ribbonCollapsed: boolean;
  autosave: boolean;
}

export const DEFAULT_UI: UiState = {
  viewMode: "print",
  zoom: 100,
  showRuler: true,
  showGrid: false,
  showNav: false,
  focusMode: false,
  readOnly: false,
  spellcheck: true,
  showComments: false,
  aiOpen: false,
  findOpen: false,
  highlightFields: false,
  ribbonCollapsed: false,
  autosave: true,
};

export type DialogName =
  | "table"
  | "symbol"
  | "equation"
  | "link"
  | "pageSetup"
  | "wordCount"
  | "mailMerge"
  | "recipients"
  | "citation"
  | "sources"
  | "chart"
  | "headerFooter"
  | "watermark"
  | "shortcuts"
  | "accessibility"
  | "footnote"
  | "caption"
  | "zoom"
  | "properties"
  | "coverPage"
  | "shapes"
  | "emoji";

export type ExportFormat = "docx" | "html" | "txt" | "md" | "pdf" | "json" | "odt";

/* ============================ MẪU TÀI LIỆU ============================ */
export interface DocTemplate {
  id: string;
  label: string;
  desc: string;
  color: string;
  html: string;
}

const lines = (n: number) => "<p>" + "…………………………………………………………………………………………</p>".repeat(n);

export const DOC_TEMPLATES: DocTemplate[] = [
  { id: "blank", label: "Tài liệu trống", desc: "Bắt đầu từ trang trắng", color: "#e5e7eb", html: "<p></p>" },
  {
    id: "lesson",
    label: "Giáo án (KNTT)",
    desc: "Mục tiêu, thiết bị, tiến trình dạy học",
    color: "#0072bc",
    html: `<h1 style="text-align:center">KẾ HOẠCH BÀI DẠY</h1><p style="text-align:center"><strong>Môn:</strong> …… &nbsp;&nbsp; <strong>Lớp:</strong> …… &nbsp;&nbsp; <strong>Thời lượng:</strong> …… tiết</p><h2>I. MỤC TIÊU</h2><p><strong>1. Kiến thức:</strong> …</p><p><strong>2. Năng lực:</strong> …</p><p><strong>3. Phẩm chất:</strong> …</p><h2>II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU</h2><ul><li>Giáo viên: …</li><li>Học sinh: …</li></ul><h2>III. TIẾN TRÌNH DẠY HỌC</h2><table><tbody><tr><th>Hoạt động</th><th>Hoạt động của GV</th><th>Hoạt động của HS</th></tr><tr><td><p>1. Khởi động</p></td><td><p></p></td><td><p></p></td></tr><tr><td><p>2. Hình thành kiến thức</p></td><td><p></p></td><td><p></p></td></tr><tr><td><p>3. Luyện tập</p></td><td><p></p></td><td><p></p></td></tr><tr><td><p>4. Vận dụng</p></td><td><p></p></td><td><p></p></td></tr></tbody></table><h2>IV. HƯỚNG DẪN VỀ NHÀ</h2><p>…</p>`,
  },
  {
    id: "exam",
    label: "Đề kiểm tra 15 phút",
    desc: "Khung đề có điểm, họ tên, đáp án",
    color: "#7c3aed",
    html: `<p style="text-align:center"><strong>TRƯỜNG ……………………</strong></p><h1 style="text-align:center">ĐỀ KIỂM TRA 15 PHÚT</h1><p style="text-align:center">Môn: …… — Lớp: …… — Thời gian: 15 phút</p><p>Họ và tên: ……………………………… &nbsp;&nbsp; Lớp: ………… &nbsp;&nbsp; Điểm: …………</p><h2>PHẦN I. TRẮC NGHIỆM (6,0 điểm)</h2><p><strong>Câu 1.</strong> …</p><p>A. …&nbsp;&nbsp;&nbsp; B. …&nbsp;&nbsp;&nbsp; C. …&nbsp;&nbsp;&nbsp; D. …</p><p><strong>Câu 2.</strong> …</p><p>A. …&nbsp;&nbsp;&nbsp; B. …&nbsp;&nbsp;&nbsp; C. …&nbsp;&nbsp;&nbsp; D. …</p><h2>PHẦN II. TỰ LUẬN (4,0 điểm)</h2><p><strong>Câu 3.</strong> (2,0 điểm) …</p><p><strong>Câu 4.</strong> (2,0 điểm) …</p><p style="text-align:center"><em>—— HẾT ——</em></p>`,
  },
  {
    id: "leave",
    label: "Đơn xin nghỉ học",
    desc: "Mẫu đơn hành chính Việt Nam",
    color: "#059669",
    html: `<p style="text-align:center"><strong>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</strong><br><strong>Độc lập – Tự do – Hạnh phúc</strong></p><p style="text-align:center">———————</p><h1 style="text-align:center">ĐƠN XIN NGHỈ HỌC</h1><p><strong>Kính gửi:</strong> Ban giám hiệu và thầy/cô giáo chủ nhiệm lớp ……</p><p>Em tên là: ……………………………… Học sinh lớp: ………</p><p>Em xin phép được nghỉ học từ ngày …… đến ngày …… Lý do: ……………………………</p><p>Em xin hứa sẽ học bài và làm bài tập đầy đủ khi đi học lại.</p><p>Em xin chân thành cảm ơn!</p><p style="text-align:right"><em>……, ngày …… tháng …… năm ……</em><br><strong>Người làm đơn</strong></p>`,
  },
  {
    id: "minutes",
    label: "Biên bản họp",
    desc: "Thời gian, thành phần, nội dung, kết luận",
    color: "#d97706",
    html: `<h1 style="text-align:center">BIÊN BẢN HỌP</h1><p><strong>Thời gian:</strong> …… giờ …… ngày ……/……/……</p><p><strong>Địa điểm:</strong> ……</p><p><strong>Thành phần tham dự:</strong> ……</p><h2>1. Nội dung cuộc họp</h2>${lines(3)}<h2>2. Ý kiến thảo luận</h2>${lines(2)}<h2>3. Kết luận</h2>${lines(2)}<p style="text-align:right"><strong>Thư ký</strong> &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; <strong>Chủ trì</strong></p>`,
  },
  {
    id: "report",
    label: "Báo cáo",
    desc: "Tóm tắt, nội dung, kết luận",
    color: "#2563eb",
    html: `<h1>Tiêu đề báo cáo</h1><p><em>Tác giả · Ngày tháng</em></p><h2>1. Tóm tắt</h2><p>…</p><h2>2. Giới thiệu</h2><p>…</p><h2>3. Nội dung chính</h2><h3>3.1. …</h3><p>…</p><h3>3.2. …</h3><p>…</p><h2>4. Kết luận và kiến nghị</h2><p>…</p><h2>Tài liệu tham khảo</h2><ol><li>…</li></ol>`,
  },
  {
    id: "resume",
    label: "Sơ yếu lý lịch",
    desc: "Thông tin cá nhân, học vấn, kinh nghiệm",
    color: "#be123c",
    html: `<h1>HỌ VÀ TÊN</h1><p>Vị trí ứng tuyển · Số điện thoại · Email</p><h2>Mục tiêu nghề nghiệp</h2><p>…</p><h2>Học vấn</h2><ul><li><strong>Trường …</strong> (20xx – 20xx): …</li></ul><h2>Kinh nghiệm</h2><ul><li><strong>Công ty/Đơn vị …</strong> (20xx – 20xx): …</li></ul><h2>Kỹ năng</h2><ul><li>…</li></ul>`,
  },
  {
    id: "invite",
    label: "Thư mời",
    desc: "Thư mời họp / sự kiện",
    color: "#0891b2",
    html: `<h1 style="text-align:center">THƯ MỜI</h1><p>Kính gửi: <strong>{{ten}}</strong></p><p>Trân trọng kính mời Quý vị tham dự …… vào lúc …… giờ, ngày ……/……/…… tại ……</p><p>Sự có mặt của Quý vị là niềm vinh dự cho chúng tôi.</p><p style="text-align:right"><strong>Ban tổ chức</strong></p>`,
  },
];

export function pageDimensionsMm(page: PageSetup): { w: number; h: number } {
  const base = PAGE_SIZES[page.size];
  return page.landscape ? { w: base.hMm, h: base.wMm } : { w: base.wMm, h: base.hMm };
}
