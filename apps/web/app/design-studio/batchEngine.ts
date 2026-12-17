"use client";

import { strToU8, zipSync } from "fflate";
import {
  renderDocToCanvas,
  type ImageLayer,
  type StudioDoc,
  type StudioLayer,
  type TextLayer,
} from "./studioEngine";

// ============================================================================
// DATA-DRIVEN BATCH AI ENGINE (GIAI ĐOẠN 3 — 0Đ MÁY CHỦ, 100% CLIENT-SIDE)
// Đọc CSV / dán bảng Excel (TSV) → Ánh xạ biến {{TenCot}} hoặc gắn trực tiếp Layer
// → Render hàng loạt PNG/JPG/WebP bằng lõi renderDocToCanvas → Đóng gói .ZIP (fflate)
// ============================================================================

export type BatchExportFormat = "png" | "jpg" | "webp";

export interface ParsedBatchTable {
  headers: string[];
  rows: Record<string, string>[];
  delimiter: "," | ";" | "\t";
}

export interface BatchLayerBinding {
  layerId: string;
  columnName: string; // "" = dùng thay thế {{TenCot}} trong text gốc
}

export interface BatchDesignOptions {
  baseDoc: StudioDoc;
  rows: Record<string, string>[];
  layerBindings: Record<string, string>; // layerId -> columnName
  bgColorColumn?: string;
  bgGradientColumn?: string;
  fileNamePattern: string; // VD: "{{STT}}_{{TieuDe}}"
  format: BatchExportFormat;
  quality: number; // 0.6..1.0 (cho jpg/webp)
  scale: number; // 0.5 | 1
  autoFitText: boolean;
  signal?: AbortSignal;
  onProgress?: (info: {
    current: number;
    total: number;
    fileName: string;
    percent: number;
  }) => void;
}

export interface BatchExportResult {
  blob: Blob;
  zipFileName: string;
  count: number;
  cancelled: boolean;
}

export interface BatchSamplePreset {
  id: string;
  label: string;
  description: string;
  fileNamePattern: string;
  csvText: string;
  recommendedBgCol?: string;
  recommendedBgGradCol?: string;
}

export const BATCH_SAMPLE_PRESETS: BatchSamplePreset[] = [
  {
    id: "kntt-thumbnails",
    label: "8 Thumbnail Bài Giảng SGK KNTT (Đổi màu từng môn)",
    description:
      "Tự sinh 8 ảnh bìa khóa học Toán, Lý, Hóa, Sinh, Văn, Anh, KHTN kèm màu nền riêng từng môn",
    fileNamePattern: "{{STT}}_{{MonHoc}}",
    recommendedBgCol: "MauNen",
    recommendedBgGradCol: "MauNen2",
    csvText: [
      "Nhan,TieuDe,MoTa,MonHoc,MauNen,MauNen2",
      '"ĐIỂM 10⁺ ONLINE • CHUẨN SGK KNTT","LUYỆN THI TOÁN 12\\nCHINH PHỤC 9+ THPT","Hàm số • Tích phân • Hình Oxyz • Máy tính huy-990 PRO","TOÁN 12\\nĐIỂM 10⁺","#003a66","#0284c7"',
      '"ĐIỂM 10⁺ ONLINE • VẬT LÍ KNTT","VẬT LÍ 12 CHUYÊN SÂU\\nSÓNG & ĐIỆN XOAY CHIỀU","Mô phỏng thí nghiệm trực quan • Chữa đề chuẩn Bộ GD","VẬT LÍ 12\\nĐIỂM 10⁺","#1e1b4b","#4f46e5"',
      '"ĐIỂM 10⁺ ONLINE • HÓA HỌC KNTT","HÓA HỌC 12 TỔNG ÔN\\nESTE – POLYME – KIM LOẠI","Tư duy bảo toàn e • Giải nhanh 50 câu trong 40 phút","HÓA 12\\nĐIỂM 10⁺","#064e3b","#059669"',
      '"ĐIỂM 10⁺ ONLINE • SINH HỌC KNTT","SINH HỌC 12 CỐT LÕI\\nDI TRUYỀN & TIẾN HÓA","Sơ đồ phả hệ 3D • Bẫy lý thuyết trắc nghiệm đúng/sai","SINH 12\\nĐIỂM 10⁺","#14532d","#16a34a"',
      '"ĐIỂM 10⁺ ONLINE • NGỮ VĂN KNTT","NGỮ VĂN 12 ĐẠT 9+\\nNGHỊ LUẬN XÃ HỘI & VĂN HỌC","Dàn ý tư duy phản biện • Dẫn chứng thời sự đắt giá","NGỮ VĂN 12\\nĐIỂM 10⁺","#7c2d12","#ea580c"',
      '"ĐIỂM 10⁺ ONLINE • TIẾNG ANH KNTT","TIẾNG ANH 12 BỨT PHÁ\\nĐỌC HIỂU & TỪ VỰNG B2","Chiến thuật skimming • Phá bẫy ngữ pháp đề minh họa","ANH 12\\nĐIỂM 10⁺","#4c1d95","#9333ea"',
      '"ÔN THI VÀO 10 • ĐIỂM 10⁺ ONLINE","TOÁN 9 VÀO 10 CHUYÊN\\nRÚT GỌN – VI-ÉT – HÌNH TRÒN","Lộ trình 60 ngày tăng tốc • Đề thi thử 63 tỉnh thành","TOÁN 9\\nVÀO 10","#0f172a","#0ea5e9"',
      '"ĐIỂM 10⁺ ONLINE • THCS KNTT","KHOA HỌC TỰ NHIÊN 9\\nLÝ – HÓA – SINH TÍCH HỢP","Thí nghiệm ảo sinh động • Luyện tập bám sát SBT","KHTN 9\\nĐIỂM 10⁺","#134e4a","#14b8a6"',
    ].join("\n"),
  },
  {
    id: "student-awards",
    label: "6 Thẻ Vinh Danh / Giấy Khen Học Sinh Xuất Sắc",
    description:
      "Xuất nhanh hàng loạt thẻ vinh danh học sinh bảng vàng theo danh sách lớp Excel",
    fileNamePattern: "VinhDanh_{{STT}}_{{HoTen}}",
    recommendedBgCol: "MauNen",
    recommendedBgGradCol: "MauNen2",
    csvText: [
      "Nhan,TieuDe,MoTa,MonHoc,HoTen,MauNen,MauNen2",
      '"BẢNG VÀNG ĐIỂM 10⁺ • THÁNG 12","VINH DANH HỌC SINH\\nNGUYỄN MINH ANH","Lớp 12A1 • Thủ khoa Đề thi thử Toán THPT số 08","9.8 ĐIỂM\\nHẠNG 1","Nguyen Minh Anh","#1e3a8a","#0284c7"',
      '"BẢNG VÀNG ĐIỂM 10⁺ • THÁNG 12","VINH DANH HỌC SINH\\nTRẦN QUỐC BẢO","Lớp 12A2 • Á khoa Đề thi thử Toán THPT số 08","9.6 ĐIỂM\\nHẠNG 2","Tran Quoc Bao","#065f46","#10b981"',
      '"BẢNG VÀNG ĐIỂM 10⁺ • THÁNG 12","VINH DANH HỌC SINH\\nLÊ THẢO VY","Lớp 11A1 • Xuất sắc Chuỗi 30 ngày học liên tiếp","TOP 1\\nCHUYÊN CẦN","Le Thao Vy","#581c87","#a855f7"',
      '"BẢNG VÀNG ĐIỂM 10⁺ • THÁNG 12","VINH DANH HỌC SINH\\nPHẠM GIA HUY","Lớp 9A3 • Điểm tuyệt đối Hình học Đường tròn","10.0 ĐIỂM\\nTOÁN 9","Pham Gia Huy","#7c2d12","#f59e0b"',
      '"BẢNG VÀNG ĐIỂM 10⁺ • THÁNG 12","VINH DANH HỌC SINH\\nVŨ NGỌC HÂN","Lớp 10A4 • Tiến bộ vượt bậc +2.5 điểm trong 2 tuần","BỨT PHÁ\\n+2.5 ĐIỂM","Vu Ngoc Han","#831843","#ec4899"',
      '"BẢNG VÀNG ĐIỂM 10⁺ • THÁNG 12","VINH DANH HỌC SINH\\nĐẶNG HOÀNG NAM","Lớp 12A5 • Top 1 Phòng luyện đề Vật lí 12","9.75 ĐIỂM\\nVẬT LÍ 12","Dang Hoang Nam","#0f172a","#2563eb"',
    ].join("\n"),
  },
  {
    id: "live-schedule",
    label: "5 Poster Lịch Live Hàng Tuần (Đăng Facebook / Zalo)",
    description:
      "Tạo bộ 5 ảnh thông báo lịch học trực tuyến từ Thứ 2 đến Thứ 6 chỉ trong 1 lần bấm",
    fileNamePattern: "LichLive_{{STT}}_{{Thu}}",
    recommendedBgCol: "MauNen",
    recommendedBgGradCol: "MauNen2",
    csvText: [
      "Nhan,TieuDe,MoTa,MonHoc,Thu,MauNen,MauNen2",
      '"LIVE TRỰC TUYẾN • 20:00 THỨ 2","CHỮA ĐỀ TOÁN 12\\nCỰC TRỊ & TƯƠNG GIAO","GV: Thầy Huy • Tặng file PDF 50 câu vận dụng cao","THỨ 2\\n20:00","Thu2","#003a66","#0284c7"',
      '"LIVE TRỰC TUYẾN • 20:00 THỨ 3","TỔNG ÔN TOÁN 9\\nBÀI TOÁN THỰC TẾ VÀO 10","Trực quan bảng 3D & giải trực tiếp trên lớp Live","THỨ 3\\n20:00","Thu3","#1e3a8a","#3b82f6"',
      '"LIVE TRỰC TUYẾN • 20:00 THỨ 4","VẬT LÍ 12 TRỌNG TÂM\\nDAO ĐỘNG CƠ & SÓNG ÂM","Phân tích đồ thị siêu tốc • Tương tác hỏi đáp ngay","THỨ 4\\n20:00","Thu4","#312e81","#6366f1"',
      '"LIVE TRỰC TUYẾN • 20:00 THỨ 5","HÓA HỌC 12 ĐẠT 9+\\nPHƯƠNG PHÁP QUY ĐỔI NHANH","5 công thức giải nhanh bài tập hữu cơ mới nhất","THỨ 5\\n20:00","Thu5","#064e3b","#10b981"',
      '"LIVE TRỰC TUYẾN • 19:30 THỨ 6","ĐẤU TRƯỜNG ĐỀ THỬ\\nTOÀN QUỐC CUỐI TUẦN","Chấm điểm tự động • Bảng xếp hạng trực tiếp","THỨ 6\\n19:30","Thu6","#7f1d1d","#ef4444"',
    ].join("\n"),
  },
];

/** Bỏ dấu tiếng Việt để so khớp tên cột / tạo tên tệp sạch */
export function normalizeAsciiKey(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

/** Tạo tên tệp an toàn trên Windows / macOS / Linux */
export function sanitizeFileName(raw: string, fallback = "design"): string {
  const cleaned = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/[\\/:*?"<>|\r\n\t]+/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 72);
  return cleaned || fallback;
}

/** Phát hiện dấu phân tách cột (Tab từ Excel/Sheets, chấm phẩy, hoặc dấu phẩy CSV) */
function detectDelimiter(firstLine: string): "," | ";" | "\t" {
  let tabs = 0;
  let semis = 0;
  let commas = 0;
  let inQuotes = false;
  for (let i = 0; i < firstLine.length; i++) {
    const ch = firstLine[i];
    if (ch === '"') inQuotes = !inQuotes;
    else if (!inQuotes) {
      if (ch === "\t") tabs++;
      else if (ch === ";") semis++;
      else if (ch === ",") commas++;
    }
  }
  if (tabs >= 1 && tabs >= commas && tabs >= semis) return "\t";
  if (semis > commas) return ";";
  return ",";
}

/** Parser CSV / TSV chuẩn RFC-4180 hỗ trợ chuỗi có dấu phẩy và xuống dòng trong dấu ngoặc kép */
export function parseTabularText(rawInput: string): ParsedBatchTable {
  const cleaned = rawInput.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").trim();
  if (!cleaned) {
    return { headers: [], rows: [], delimiter: "," };
  }

  const firstNewline = cleaned.indexOf("\n");
  const headerProbe = firstNewline >= 0 ? cleaned.slice(0, firstNewline) : cleaned;
  const delimiter = detectDelimiter(headerProbe);

  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i]!;
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n") {
      row.push(cell.trim());
      if (row.some((v) => v.length > 0)) {
        matrix.push(row);
      }
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  row.push(cell.trim());
  if (row.some((v) => v.length > 0)) {
    matrix.push(row);
  }

  if (matrix.length === 0) {
    return { headers: [], rows: [], delimiter };
  }

  const rawHeaders = matrix[0] ?? [];
  const used = new Set<string>();
  const headers = rawHeaders.map((h, idx) => {
    const base = h.trim() || `Cot_${idx + 1}`;
    let name = base;
    let suffix = 2;
    while (used.has(name)) {
      name = `${base}_${suffix++}`;
    }
    used.add(name);
    return name;
  });

  const rows: Record<string, string>[] = [];
  for (let r = 1; r < matrix.length; r++) {
    const cols = matrix[r] ?? [];
    const record: Record<string, string> = {};
    let hasValue = false;
    headers.forEach((h, cIdx) => {
      const val = (cols[cIdx] ?? "").replace(/\\n/g, "\n");
      record[h] = val;
      if (val.trim().length > 0) hasValue = true;
    });
    if (hasValue) rows.push(record);
  }

  return { headers, rows, delimiter };
}

/** Quét tất cả biến {{TenCot}} xuất hiện trong TextLayer và tiêu đề tài liệu */
export function extractDocPlaceholders(doc: StudioDoc): string[] {
  const found = new Set<string>();
  const regex = /\{\{\s*([^{}]+?)\s*\}\}/g;

  const scan = (text: string) => {
    let m: RegExpExecArray | null = regex.exec(text);
    while (m) {
      const key = (m[1] ?? "").trim();
      if (key) found.add(key);
      m = regex.exec(text);
    }
    regex.lastIndex = 0;
  };

  scan(doc.title);
  for (const l of doc.layers) {
    if (l.kind === "text") {
      scan(l.text);
    }
  }
  return Array.from(found);
}

/** Gợi ý ánh xạ tự động giữa các Layer trong thiết kế và các cột CSV vừa nạp */
export function autoSuggestBindings(
  doc: StudioDoc,
  headers: string[]
): {
  layerBindings: Record<string, string>;
  bgColorColumn: string;
  bgGradientColumn: string;
} {
  const layerBindings: Record<string, string> = {};
  const normHeaders = headers.map((h) => ({ raw: h, norm: normalizeAsciiKey(h) }));

  const findHeader = (keywords: string[]): string => {
    for (const kw of keywords) {
      const exact = normHeaders.find((h) => h.norm === kw);
      if (exact) return exact.raw;
    }
    for (const kw of keywords) {
      const partial = normHeaders.find((h) => h.norm.includes(kw));
      if (partial) return partial.raw;
    }
    return "";
  };

  const bgColorColumn = findHeader(["maunen", "bgcolor", "background", "mau1"]);
  const bgGradientColumn = findHeader([
    "maunen2",
    "bggradient",
    "gradient",
    "mau2",
  ]);

  const textLayers = doc.layers.filter(
    (l): l is TextLayer => l.kind === "text"
  );
  const usedCols = new Set<string>(
    [bgColorColumn, bgGradientColumn].filter(Boolean)
  );

  // Ưu tiên 1: Khớp theo tên layer hoặc từ khóa ngữ nghĩa phổ biến
  for (const layer of textLayers) {
    // Nếu layer đã tự chứa {{...}} thì ưu tiên chế độ thay thế placeholder
    if (/\{\{\s*[^{}]+\s*\}\}/.test(layer.text)) {
      layerBindings[layer.id] = "";
      continue;
    }

    const lname = normalizeAsciiKey(layer.name);
    let matched = "";

    // Khớp trực tiếp tên layer với tên cột
    const direct = normHeaders.find(
      (h) => !usedCols.has(h.raw) && (h.norm === lname || lname.includes(h.norm))
    );
    if (direct) {
      matched = direct.raw;
    } else if (lname.includes("nhan") || lname.includes("badge") || lname.includes("tag")) {
      matched = findHeader(["nhan", "tag", "badge", "chude", "loai"]);
    } else if (lname.includes("tieude") || lname.includes("title") || lname.includes("chinh")) {
      matched = findHeader(["tieude", "title", "tenkhoahoc", "hoten", "ten"]);
    } else if (lname.includes("mota") || lname.includes("phu") || lname.includes("desc") || lname.includes("noidung")) {
      matched = findHeader(["mota", "noidung", "desc", "ghichu", "phu"]);
    } else if (lname.includes("diem") || lname.includes("mon") || lname.includes("the") || lname.includes("gia")) {
      matched = findHeader(["monhoc", "diem", "gia", "thu", "lop", "nhanphu"]);
    }

    if (matched && !usedCols.has(matched)) {
      layerBindings[layer.id] = matched;
      usedCols.add(matched);
    }
  }

  // Ưu tiên 2: Nếu vẫn còn text layer chưa gắn và còn cột văn bản chưa dùng, gán lần lượt
  const remainingTextCols = headers.filter(
    (h) =>
      !usedCols.has(h) &&
      !normalizeAsciiKey(h).includes("mau") &&
      !normalizeAsciiKey(h).includes("color") &&
      !normalizeAsciiKey(h).includes("anh") &&
      !normalizeAsciiKey(h).includes("img") &&
      !normalizeAsciiKey(h).includes("url")
  );
  let colCursor = 0;
  for (const layer of textLayers) {
    if (layerBindings[layer.id] !== undefined) continue;
    const nextCol = remainingTextCols[colCursor];
    if (nextCol) {
      layerBindings[layer.id] = nextCol;
      colCursor++;
    } else {
      layerBindings[layer.id] = "";
    }
  }

  // Hỗ trợ cột ảnh (AnhURL / Image) nếu có ImageLayer
  const imageCol = findHeader(["anhurl", "imageurl", "hinhanh", "avatar", "anh"]);
  if (imageCol) {
    const firstImg = doc.layers.find((l): l is ImageLayer => l.kind === "image");
    if (firstImg) {
      layerBindings[firstImg.id] = imageCol;
    }
  }

  return { layerBindings, bgColorColumn, bgGradientColumn };
}

/** Thay thế toàn bộ {{TenCot}} và {{STT}} trong một chuỗi theo dữ liệu của 1 dòng */
export function interpolateRowTemplate(
  template: string,
  row: Record<string, string>,
  rowIndex: number
): string {
  const normMap = new Map<string, string>();
  Object.entries(row).forEach(([k, v]) => {
    normMap.set(k.toLowerCase(), v);
    normMap.set(normalizeAsciiKey(k), v);
  });

  const stt = String(rowIndex + 1).padStart(2, "0");
  normMap.set("stt", stt);
  normMap.set("index", stt);

  return template.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (full, rawKey: string) => {
    const key = rawKey.trim();
    if (row[key] !== undefined) return row[key]!;
    const lower = normMap.get(key.toLowerCase());
    if (lower !== undefined) return lower;
    const ascii = normMap.get(normalizeAsciiKey(key));
    if (ascii !== undefined) return ascii;
    return full;
  });
}

function isHexColor(val: string | undefined): val is string {
  return Boolean(val && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(val.trim()));
}

/** Tính lại cỡ chữ tự động co vừa khung nếu dòng dữ liệu dài hơn chữ mẫu */
function computeAutoFitFontSize(
  layer: TextLayer,
  newText: string
): number {
  const lines = newText.split("\n");
  const maxLineChars = Math.max(1, ...lines.map((ln) => ln.length));
  const availW = Math.max(40, layer.w - layer.padding * 2);
  const availH = Math.max(24, layer.h - layer.padding * 2);

  // Ước lượng độ rộng trung bình 1 ký tự ≈ 0.56 * fontSize (với chữ in đậm ≈ 0.6)
  const charFactor = layer.bold ? 0.6 : 0.54;
  const maxByWidth = availW / (maxLineChars * charFactor);
  const maxByHeight = availH / (lines.length * 1.28);

  // Chỉ thu nhỏ nếu vượt khung rõ rệt; không phóng to vượt cỡ thiết kế gốc
  const fitted = Math.min(layer.fontSize, Math.max(12, Math.floor(Math.min(maxByWidth * 1.12, maxByHeight * 1.15))));
  return Number.isFinite(fitted) ? fitted : layer.fontSize;
}

/**
 * Copy-on-Write (MMP 2.0): Sinh bản sao StudioDoc bất biến cho 1 dòng dữ liệu.
 * Không làm thay đổi tài liệu gốc đang chỉnh sửa.
 */
export function applyRowToDoc(
  baseDoc: StudioDoc,
  row: Record<string, string>,
  rowIndex: number,
  layerBindings: Record<string, string>,
  options: {
    bgColorColumn?: string;
    bgGradientColumn?: string;
    autoFitText?: boolean;
  } = {}
): StudioDoc {
  const nextBg =
    options.bgColorColumn && isHexColor(row[options.bgColorColumn])
      ? row[options.bgColorColumn]!.trim()
      : baseDoc.background;

  const nextBgGrad =
    options.bgGradientColumn && isHexColor(row[options.bgGradientColumn])
      ? row[options.bgGradientColumn]!.trim()
      : baseDoc.backgroundGradientTo;

  const nextLayers: StudioLayer[] = baseDoc.layers.map((layer) => {
    const boundCol = layerBindings[layer.id];

    if (layer.kind === "text") {
      let nextText = layer.text;
      if (boundCol && row[boundCol] !== undefined) {
        nextText = row[boundCol]!;
      } else {
        nextText = interpolateRowTemplate(layer.text, row, rowIndex);
      }

      const nextFontSize = options.autoFitText
        ? computeAutoFitFontSize(layer, nextText)
        : layer.fontSize;

      return {
        ...layer,
        text: nextText,
        fontSize: nextFontSize,
      };
    }

    if (layer.kind === "image" && boundCol) {
      const candidateUrl = (row[boundCol] ?? "").trim();
      if (
        candidateUrl.startsWith("http://") ||
        candidateUrl.startsWith("https://") ||
        candidateUrl.startsWith("data:image/") ||
        candidateUrl.startsWith("/")
      ) {
        return {
          ...layer,
          src: candidateUrl,
        };
      }
    }

    return layer;
  });

  return {
    ...baseDoc,
    title: interpolateRowTemplate(baseDoc.title, row, rowIndex),
    background: nextBg,
    backgroundGradientTo: nextBgGrad,
    layers: nextLayers,
  };
}

/** Chuyển Canvas sang Uint8Array theo định dạng PNG / JPG / WebP */
function canvasToBytes(
  canvas: HTMLCanvasElement,
  format: BatchExportFormat,
  quality: number
): Promise<Uint8Array> {
  const mime =
    format === "jpg"
      ? "image/jpeg"
      : format === "webp"
        ? "image/webp"
        : "image/png";
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Không thể xuất dữ liệu ảnh từ Canvas."));
          return;
        }
        blob
          .arrayBuffer()
          .then((buf) => resolve(new Uint8Array(buf)))
          .catch(reject);
      },
      mime,
      format === "png" ? undefined : Math.max(0.5, Math.min(1, quality))
    );
  });
}

/** Render toàn bộ các dòng dữ liệu thành ảnh và đóng gói 1 tệp .ZIP bằng fflate (0đ server) */
export async function exportBatchToZip(
  options: BatchDesignOptions
): Promise<BatchExportResult> {
  const {
    baseDoc,
    rows,
    layerBindings,
    bgColorColumn,
    bgGradientColumn,
    fileNamePattern,
    format,
    quality,
    scale,
    autoFitText,
    signal,
    onProgress,
  } = options;

  const total = rows.length;
  const files: Record<string, Uint8Array> = {};
  const manifestLines: string[] = ["STT,TenTep,TrangThai"];
  const usedNames = new Set<string>();

  const outW = Math.max(16, Math.round(baseDoc.width * scale));
  const outH = Math.max(16, Math.round(baseDoc.height * scale));

  const renderCanvas = document.createElement("canvas");
  renderCanvas.width = baseDoc.width;
  renderCanvas.height = baseDoc.height;
  const renderCtx = renderCanvas.getContext("2d");
  if (!renderCtx) {
    throw new Error("Trình duyệt không hỗ trợ Canvas 2D.");
  }

  let scaledCanvas: HTMLCanvasElement | null = null;
  let scaledCtx: CanvasRenderingContext2D | null = null;
  if (scale !== 1) {
    scaledCanvas = document.createElement("canvas");
    scaledCanvas.width = outW;
    scaledCanvas.height = outH;
    scaledCtx = scaledCanvas.getContext("2d");
  }

  let count = 0;
  let cancelled = false;

  for (let i = 0; i < total; i++) {
    if (signal?.aborted) {
      cancelled = true;
      break;
    }

    const row = rows[i]!;
    const rowDoc = applyRowToDoc(baseDoc, row, i, layerBindings, {
      bgColorColumn,
      bgGradientColumn,
      autoFitText,
    });

    await renderDocToCanvas(renderCtx, rowDoc, {
      drawCheckerIfTransparent: false,
    });

    let targetCanvas = renderCanvas;
    if (scaledCanvas && scaledCtx) {
      scaledCtx.clearRect(0, 0, outW, outH);
      scaledCtx.drawImage(renderCanvas, 0, 0, outW, outH);
      targetCanvas = scaledCanvas;
    }

    const rawName = interpolateRowTemplate(
      fileNamePattern || "{{STT}}_design",
      row,
      i
    );
    let baseName = sanitizeFileName(rawName, `design_${String(i + 1).padStart(2, "0")}`);
    let dup = 2;
    while (usedNames.has(baseName.toLowerCase())) {
      baseName = `${baseName}_${dup++}`;
    }
    usedNames.add(baseName.toLowerCase());

    const ext = format === "jpg" ? "jpg" : format === "webp" ? "webp" : "png";
    const fileName = `${baseName}.${ext}`;

    const bytes = await canvasToBytes(targetCanvas, format, quality);
    files[fileName] = bytes;
    manifestLines.push(`${i + 1},"${fileName}",OK`);
    count++;

    onProgress?.({
      current: i + 1,
      total,
      fileName,
      percent: Math.round(((i + 1) / Math.max(1, total)) * 100),
    });

    // Nhường luồng chính để thanh tiến độ mượt và nút Hủy phản hồi tức thì
    await new Promise((r) => setTimeout(r, 0));
  }

  // Đính kèm bảng đối chiếu UTF-8 BOM để mở chuẩn tiếng Việt trong Excel
  files["danh-sach-xuat.csv"] = strToU8("\uFEFF" + manifestLines.join("\r\n"));

  // level: 0 vì ảnh PNG/JPG/WebP đã được nén sẵn -> đóng gói tức thì, không tốn CPU/RAM
  const zipped = zipSync(files, { level: 0 });
  const safeZipCopy = new Uint8Array(zipped.byteLength);
  safeZipCopy.set(zipped);
  const blob = new Blob([safeZipCopy.buffer], { type: "application/zip" });

  const zipFileName = `${sanitizeFileName(baseDoc.title, "design26-batch")}_${count}anh.zip`;
  return { blob, zipFileName, count, cancelled };
}

/** Tải xuống một Blob về máy người dùng */
export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/** Tải file CSV mẫu chuẩn UTF-8 BOM từ danh sách TextLayer hiện tại của thiết kế */
export function downloadTemplateCsvForDoc(doc: StudioDoc): void {
  const textLayers = doc.layers.filter(
    (l): l is TextLayer => l.kind === "text"
  );
  const headers =
    textLayers.length > 0
      ? textLayers.map((l, idx) => sanitizeFileName(l.name, `Chu_${idx + 1}`))
      : ["TieuDe", "MoTa", "Nhan"];

  headers.push("MauNen", "MauNen2");

  const escapeCsvCell = (s: string) => {
    const oneLine = s.replace(/\r?\n/g, "\\n");
    if (oneLine.includes(",") || oneLine.includes('"')) {
      return `"${oneLine.replace(/"/g, '""')}"`;
    }
    return oneLine;
  };

  const row1 =
    textLayers.length > 0
      ? textLayers.map((l) => escapeCsvCell(l.text))
      : ["LUYỆN THI TOÁN 12", "Chinh phục 9+ THPT", "ĐIỂM 10⁺ ONLINE"];
  row1.push(doc.background.startsWith("#") ? doc.background : "#003a66");
  row1.push(doc.backgroundGradientTo?.startsWith("#") ? doc.backgroundGradientTo : "#0284c7");

  const row2 =
    textLayers.length > 0
      ? textLayers.map((l, idx) =>
          escapeCsvCell(`${l.text.split("\n")[0] ?? l.name} (Bản 2 - ${idx + 1})`)
        )
      : ["VẬT LÍ 12 CHUYÊN SÂU", "Tổng ôn Sóng & Điện xoay chiều", "VẬT LÍ KNTT"];
  row2.push("#1e1b4b", "#4f46e5");

  const csvContent =
    "\uFEFF" +
    [headers.join(","), row1.join(","), row2.join(",")].join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8" });
  triggerBlobDownload(
    blob,
    `${sanitizeFileName(doc.title, "mau-du-lieu")}-template.csv`
  );
}
