export type ExcelLang = "vi" | "en";

export type ExcelTabId =
  | "home"
  | "insert"
  | "draw"
  | "pageLayout"
  | "formulas"
  | "data"
  | "review"
  | "view"
  | "help";

export type NumberFormatId = "general" | "number" | "currency" | "percent" | "date";

export interface CellStyle {
  fontFamily?: string;
  fontSize?: number;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color?: string;
  bgColor?: string;
  align?: "left" | "center" | "right";
  vAlign?: "top" | "middle" | "bottom";
  wrap?: boolean;
  border?: boolean;
  numFmt?: NumberFormatId;
  decimals?: number;
}

export interface SheetCell {
  raw: string;
  style?: CellStyle;
  note?: string;
}

export interface SheetData {
  id: string;
  name: string;
  rows: number;
  cols: number;
  cells: Record<string, SheetCell>; // key: "r,c" (0-indexed)
  colWidths?: Record<number, number>;
}

export interface WorkbookDoc {
  id: string;
  title: string;
  sheets: SheetData[];
  activeSheetId: string;
  createdAt: number;
  updatedAt: number;
  favorite: boolean;
}

export interface WorkbookMeta {
  id: string;
  title: string;
  updatedAt: number;
  favorite: boolean;
  sheetCount: number;
}

export const EXCEL_COLS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
export const DEFAULT_ROWS = 40;
export const DEFAULT_COLS = 26;

export function cellKey(r: number, c: number): string {
  return `${r},${c}`;
}

export function cellAddr(r: number, c: number): string {
  return `${EXCEL_COLS[c] ?? "A"}${r + 1}`;
}

export interface WorkbookTemplate {
  id: string;
  titleVi: string;
  titleEn: string;
  descVi: string;
  badge: string;
  accent: string;
  buildCells: () => Record<string, SheetCell>;
}

export const WORKBOOK_TEMPLATES: WorkbookTemplate[] = [
  {
    id: "blank",
    titleVi: "Sổ tính trống",
    titleEn: "Blank workbook",
    descVi: "Bắt đầu từ bảng tính trắng A1–Z40",
    badge: "Trống",
    accent: "#107c41",
    buildCells: () => ({}),
  },
  {
    id: "welcome",
    titleVi: "Chào mừng đến ExcelSheets",
    titleEn: "Welcome to ExcelSheets",
    descVi: "Hướng dẫn nhanh công thức & định dạng",
    badge: "Hướng dẫn",
    accent: "#15803d",
    buildCells: () => ({
      "0,0": { raw: "CHÀO MỪNG ĐẾN VỚI EXCELSHEETS 365", style: { bold: true, fontSize: 14, color: "#107c41" } },
      "2,0": { raw: "Hạng mục", style: { bold: true, bgColor: "#dcfce7" } },
      "2,1": { raw: "Số lượng", style: { bold: true, bgColor: "#dcfce7", align: "right" } },
      "2,2": { raw: "Đơn giá", style: { bold: true, bgColor: "#dcfce7", align: "right" } },
      "2,3": { raw: "Thành tiền", style: { bold: true, bgColor: "#dcfce7", align: "right" } },
      "3,0": { raw: "Sách giáo khoa" },
      "3,1": { raw: "3", style: { align: "right" } },
      "3,2": { raw: "45000", style: { align: "right", numFmt: "currency" } },
      "3,3": { raw: "=B4*C4", style: { align: "right", numFmt: "currency" } },
      "4,0": { raw: "Vở ô ly" },
      "4,1": { raw: "10", style: { align: "right" } },
      "4,2": { raw: "12000", style: { align: "right", numFmt: "currency" } },
      "4,3": { raw: "=B5*C5", style: { align: "right", numFmt: "currency" } },
      "5,0": { raw: "Tổng cộng", style: { bold: true, bgColor: "#f0fdf4" } },
      "5,1": { raw: "=SUM(B4:B5)", style: { bold: true, align: "right", bgColor: "#f0fdf4" } },
      "5,3": { raw: "=SUM(D4:D5)", style: { bold: true, align: "right", numFmt: "currency", bgColor: "#f0fdf4" } },
    }),
  },
  {
    id: "formula-tour",
    titleVi: "Hướng dẫn Công thức fx",
    titleEn: "Formula tutorial",
    descVi: "Thực hành SUM, AVERAGE, MIN, MAX, IF",
    badge: "fx",
    accent: "#0f766e",
    buildCells: () => ({
      "0,0": { raw: "THỰC HÀNH CÔNG THỨC CƠ BẢN", style: { bold: true, fontSize: 13, color: "#0f766e" } },
      "2,0": { raw: "Học sinh", style: { bold: true, bgColor: "#ccfbf1" } },
      "2,1": { raw: "Toán", style: { bold: true, bgColor: "#ccfbf1", align: "center" } },
      "2,2": { raw: "Văn", style: { bold: true, bgColor: "#ccfbf1", align: "center" } },
      "2,3": { raw: "Anh", style: { bold: true, bgColor: "#ccfbf1", align: "center" } },
      "2,4": { raw: "Trung bình", style: { bold: true, bgColor: "#ccfbf1", align: "center" } },
      "3,0": { raw: "Nguyễn Văn An" },
      "3,1": { raw: "9.5", style: { align: "center" } },
      "3,2": { raw: "8.0", style: { align: "center" } },
      "3,3": { raw: "9.0", style: { align: "center" } },
      "3,4": { raw: "=AVERAGE(B4:D4)", style: { align: "center", bold: true, numFmt: "number", decimals: 2 } },
      "4,0": { raw: "Trần Thị Bình" },
      "4,1": { raw: "8.5", style: { align: "center" } },
      "4,2": { raw: "9.0", style: { align: "center" } },
      "4,3": { raw: "8.5", style: { align: "center" } },
      "4,4": { raw: "=AVERAGE(B5:D5)", style: { align: "center", bold: true, numFmt: "number", decimals: 2 } },
      "6,0": { raw: "Điểm cao nhất Toán:", style: { bold: true } },
      "6,1": { raw: "=MAX(B4:B5)", style: { bold: true, color: "#15803d", align: "center" } },
    }),
  },
  {
    id: "schedule",
    titleVi: "Lịch làm việc tuần",
    titleEn: "Weekly schedule",
    descVi: "Kế hoạch học tập & công việc Thứ 2 – CN",
    badge: "Lịch",
    accent: "#1d4ed8",
    buildCells: () => ({
      "0,0": { raw: "LỊCH LÀM VIỆC & HỌC TẬP TUẦN", style: { bold: true, fontSize: 13, color: "#1d4ed8" } },
      "2,0": { raw: "Khung giờ", style: { bold: true, bgColor: "#dbeafe" } },
      "2,1": { raw: "Thứ 2", style: { bold: true, bgColor: "#dbeafe", align: "center" } },
      "2,2": { raw: "Thứ 3", style: { bold: true, bgColor: "#dbeafe", align: "center" } },
      "2,3": { raw: "Thứ 4", style: { bold: true, bgColor: "#dbeafe", align: "center" } },
      "2,4": { raw: "Thứ 5", style: { bold: true, bgColor: "#dbeafe", align: "center" } },
      "2,5": { raw: "Thứ 6", style: { bold: true, bgColor: "#dbeafe", align: "center" } },
      "3,0": { raw: "07:30 - 09:30" },
      "3,1": { raw: "Toán học" },
      "3,2": { raw: "Vật lí" },
      "3,3": { raw: "Hóa học" },
      "3,4": { raw: "Tiếng Anh" },
      "3,5": { raw: "Ngữ văn" },
    }),
  },
  {
    id: "budget",
    titleVi: "Quản lý thu chi tháng",
    titleEn: "Monthly budget",
    descVi: "Theo dõi thu nhập, chi tiêu & tiết kiệm",
    badge: "Tài chính",
    accent: "#047857",
    buildCells: () => ({
      "0,0": { raw: "BẢNG QUẢN LÝ THU CHI THÁNG", style: { bold: true, fontSize: 13, color: "#047857" } },
      "2,0": { raw: "Khoản mục", style: { bold: true, bgColor: "#d1fae5" } },
      "2,1": { raw: "Dự kiến", style: { bold: true, bgColor: "#d1fae5", align: "right" } },
      "2,2": { raw: "Thực tế", style: { bold: true, bgColor: "#d1fae5", align: "right" } },
      "2,3": { raw: "Chênh lệch", style: { bold: true, bgColor: "#d1fae5", align: "right" } },
      "3,0": { raw: "Ăn uống" },
      "3,1": { raw: "3000000", style: { numFmt: "currency", align: "right" } },
      "3,2": { raw: "2750000", style: { numFmt: "currency", align: "right" } },
      "3,3": { raw: "=B4-C4", style: { numFmt: "currency", align: "right" } },
      "4,0": { raw: "Học tập / Sách" },
      "4,1": { raw: "1000000", style: { numFmt: "currency", align: "right" } },
      "4,2": { raw: "850000", style: { numFmt: "currency", align: "right" } },
      "4,3": { raw: "=B5-C5", style: { numFmt: "currency", align: "right" } },
      "5,0": { raw: "Tổng chi", style: { bold: true, bgColor: "#ecfdf5" } },
      "5,1": { raw: "=SUM(B4:B5)", style: { bold: true, numFmt: "currency", align: "right", bgColor: "#ecfdf5" } },
      "5,2": { raw: "=SUM(C4:C5)", style: { bold: true, numFmt: "currency", align: "right", bgColor: "#ecfdf5" } },
      "5,3": { raw: "=SUM(D4:D5)", style: { bold: true, numFmt: "currency", align: "right", bgColor: "#ecfdf5" } },
    }),
  },
  {
    id: "kpi",
    titleVi: "Bảng kiểm tra tiến độ",
    titleEn: "Progress tracker",
    descVi: "Theo dõi hoàn thành công việc theo tỷ lệ %",
    badge: "Tiến độ",
    accent: "#7c3aed",
    buildCells: () => ({
      "0,0": { raw: "BẢNG THEO DÕI TIẾN ĐỘ DỰ ÁN", style: { bold: true, fontSize: 13, color: "#6d28d9" } },
      "2,0": { raw: "Công việc", style: { bold: true, bgColor: "#ede9fe" } },
      "2,1": { raw: "Phụ trách", style: { bold: true, bgColor: "#ede9fe" } },
      "2,2": { raw: "Hoàn thành", style: { bold: true, bgColor: "#ede9fe", align: "right" } },
      "3,0": { raw: "Thiết kế giao diện" },
      "3,1": { raw: "Nhóm UI" },
      "3,2": { raw: "1", style: { numFmt: "percent", align: "right" } },
      "4,0": { raw: "Tích hợp công thức" },
      "4,1": { raw: "Nhóm Core" },
      "4,2": { raw: "0.85", style: { numFmt: "percent", align: "right" } },
      "5,0": { raw: "Trung bình tiến độ", style: { bold: true } },
      "5,2": { raw: "=AVERAGE(C4:C5)", style: { bold: true, numFmt: "percent", align: "right" } },
    }),
  },
];
