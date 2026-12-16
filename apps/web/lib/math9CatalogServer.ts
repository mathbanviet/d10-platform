import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  duocHienChoHS,
  kiemCau,
  tuGoiMathBank,
  type CauHoi,
  type GoiMathBank,
  type HinhCau,
} from "./schooli/tich-hop";

// ============================================================================
// SERVER-ONLY STATIC CATALOG READER FOR PACKAGES/SCHOOLI/MAU (PHẦN 3, 4, 5)
// Đọc dữ liệu tĩnh từ gói bàn giao (chỉ đọc, không ghi ngược kho MathBank).
// ============================================================================

export interface Math9KnowledgeNode {
  node_id: string;
  lop: string;
  mach: string;
  ten_dang: string;
  nhan_chuan: string;
  pham_vi_ky: string;
  muc_thuong_gap: string;
  phuong_phap_de_xuat: string;
  ghi_chu: string;
  trang_thai_kiem_dinh: string;
}

export interface Math9Ts10Type {
  ma: string;
  nhom: string;
  ten: string;
  mo_ta: string;
  ma_nut: string;
}

export interface Math9ErrorCode {
  ma_loi: string;
  cap: string;
  nhom_cha: string;
  ten: string;
  nguon: string;
  trang_thai_kiem_dinh: string;
}

export interface Math9SubType {
  tieu_dang_id: string;
  node_id: string;
  ten: string;
  ma_ts10: string;
  ghi_chu: string;
  trang_thai_kiem_dinh: string;
}

export interface TopicBridgeRow {
  ma_chuyen_de_trang: string;
  ten_tren_trang: string;
  lop_tren_trang: string;
  ma_nut_kho: string[];
  muc_khop: string;
  ghi_chu: string;
}

export interface Math9TopicEnrichment {
  slug: string;
  matchLevel: string;
  note: string;
  nodes: Math9KnowledgeNode[];
  subTypes: Math9SubType[];
  ts10Types: Math9Ts10Type[];
  errorCodes: Math9ErrorCode[];
  /** Câu mẫu thử nghiệm (trang_thai = mau/chua_duyet) — chỉ dùng để GV đối chiếu hoặc hiển thị kèm nhãn thử nghiệm */
  sampleQuestions: CauHoi[];
  /** Câu đã duyệt (duocHienChoHS) — chỉ những câu này mới coi là bài luyện chính thức cho HS */
  approvedQuestions: CauHoi[];
}

function resolveMauDir(): string {
  // Next.js chạy từ apps/web hoặc từ root monorepo
  const candidates = [
    resolve(/*turbopackIgnore: true*/ process.cwd(), "../../packages/schooli/mau"),
    resolve(/*turbopackIgnore: true*/ process.cwd(), "packages/schooli/mau"),
  ];
  for (const dir of candidates) {
    try {
      readFileSync(join(/*turbopackIgnore: true*/ dir, "cau-mau.json"), "utf8");
      return dir;
    } catch {
      // thử đường dẫn tiếp theo
    }
  }
  return candidates[0]!;
}

/** Bộ đọc CSV chuẩn RFC-4180 hỗ trợ dấu phẩy trong ngoặc kép "...". */
function parseCsvRows(raw: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const text = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      if (row.some((cell) => cell.trim() !== "")) {
        rows.push(row);
      }
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== "")) {
      rows.push(row);
    }
  }

  const header = rows[0] ?? [];
  return rows.slice(1).map((cols) => {
    const obj: Record<string, string> = {};
    header.forEach((h, idx) => {
      obj[h.trim()] = (cols[idx] ?? "").trim();
    });
    return obj;
  });
}

export function normalizeSchooliSvgPath(tep: string): string {
  const clean = tep.replace(/^\/+/, "");
  if (clean.startsWith("schooli/")) return `/${clean}`;
  if (clean.startsWith("hinh/")) return `/schooli/${clean}`;
  return `/schooli/hinh/${clean}`;
}

function normalizeQuestionImages(c: CauHoi): CauHoi {
  if (!c.hinh || c.hinh.length === 0) return c;
  const hinh: HinhCau[] = c.hinh.map((h) => ({
    ...h,
    tep: normalizeSchooliSvgPath(h.tep),
  }));
  return { ...c, hinh };
}

interface CachedMath9Catalog {
  nodes: Math9KnowledgeNode[];
  ts10Types: Math9Ts10Type[];
  errorCodes: Math9ErrorCode[];
  subTypes: Math9SubType[];
  bridges: TopicBridgeRow[];
  sampleQuestions: CauHoi[];
  packageQuestions: CauHoi[];
}

let cachedCatalog: CachedMath9Catalog | null = null;

export function loadMath9Catalog(): CachedMath9Catalog {
  if (cachedCatalog) return cachedCatalog;
  const mauDir = resolveMauDir();

  const readText = (rel: string): string => {
    try {
      return readFileSync(
        /*turbopackIgnore: true*/ join(/*turbopackIgnore: true*/ mauDir, rel),
        "utf8"
      );
    } catch {
      return "";
    }
  };

  const nodes: Math9KnowledgeNode[] = parseCsvRows(
    readText("kho-toan9/KNOWLEDGE-MAP.csv")
  ).map((r) => ({
    node_id: r.node_id ?? "",
    lop: r.lop ?? "09",
    mach: r.mach ?? "",
    ten_dang: r.ten_dang ?? "",
    nhan_chuan: r.nhan_chuan ?? "",
    pham_vi_ky: r.pham_vi_ky ?? "",
    muc_thuong_gap: r.muc_thuong_gap ?? "",
    phuong_phap_de_xuat: r.phuong_phap_de_xuat ?? "",
    ghi_chu: r.ghi_chu ?? "",
    trang_thai_kiem_dinh: r.trang_thai_kiem_dinh || "AI_DE_XUAT",
  }));

  const ts10Raw = parseCsvRows(readText("kho-toan9/TS10-HCM-DANG.csv"));
  const ts10Types: Math9Ts10Type[] = ts10Raw.map((r) => ({
    ma: r.ma ?? "",
    nhom: r.nhom ?? r.mach ?? r.chuyen_de ?? "",
    ten: r.ten ?? r.ten_dang ?? "",
    mo_ta: r.mo_ta ?? r.ghi_chu ?? "",
    ma_nut: r.ma_nut ?? r.node_id ?? "",
  }));

  const errorCodes: Math9ErrorCode[] = parseCsvRows(
    readText("kho-toan9/ERROR-CODES.csv")
  ).map((r) => ({
    ma_loi: r.ma_loi ?? "",
    cap: r.cap ?? "",
    nhom_cha: r.nhom_cha ?? "",
    ten: r.ten ?? "",
    nguon: r.nguon ?? "",
    trang_thai_kiem_dinh: r.trang_thai_kiem_dinh || "AI_DE_XUAT",
  }));

  const subTypes: Math9SubType[] = parseCsvRows(
    readText("kho-toan9/TIEU-DANG.csv")
  ).map((r) => ({
    tieu_dang_id: r.tieu_dang_id ?? "",
    node_id: r.node_id ?? "",
    ten: r.ten ?? "",
    ma_ts10: r.ma_ts10 ?? "",
    ghi_chu: r.ghi_chu ?? "",
    trang_thai_kiem_dinh: r.trang_thai_kiem_dinh || "AI_DE_XUAT",
  }));

  const bridges: TopicBridgeRow[] = parseCsvRows(
    readText("bang-noi-chuyen-de.csv")
  ).map((r) => ({
    ma_chuyen_de_trang: r.ma_chuyen_de_trang ?? "",
    ten_tren_trang: r.ten_tren_trang ?? "",
    lop_tren_trang: r.lop_tren_trang ?? "",
    ma_nut_kho: (r.ma_nut_kho ?? "")
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean),
    muc_khop: r.muc_khop ?? "",
    ghi_chu: r.ghi_chu ?? "",
  }));

  let sampleQuestions: CauHoi[] = [];
  try {
    const parsed = JSON.parse(readText("cau-mau.json")) as { cau?: CauHoi[] };
    sampleQuestions = (parsed.cau ?? [])
      .map(normalizeQuestionImages)
      .filter((c) => kiemCau(c).filter((l) => l.muc === "loi").length === 0);
  } catch {
    sampleQuestions = [];
  }

  let packageQuestions: CauHoi[] = [];
  try {
    const goi = JSON.parse(readText("goi-mau.json")) as GoiMathBank;
    packageQuestions = tuGoiMathBank(goi)
      .map(normalizeQuestionImages)
      .filter((c) => kiemCau(c).filter((l) => l.muc === "loi").length === 0);
  } catch {
    packageQuestions = [];
  }

  cachedCatalog = {
    nodes,
    ts10Types,
    errorCodes,
    subTypes,
    bridges,
    sampleQuestions,
    packageQuestions,
  };
  return cachedCatalog;
}

export function getMath9EnrichmentForSlug(
  slug: string
): Math9TopicEnrichment | null {
  const cat = loadMath9Catalog();
  const row = cat.bridges.find((b) => b.ma_chuyen_de_trang === slug);
  if (!row || row.ma_nut_kho.length === 0) return null;

  const nodeIdSet = new Set(row.ma_nut_kho);
  const nodes = cat.nodes.filter((n) => nodeIdSet.has(n.node_id));
  const subTypes = cat.subTypes.filter((s) => nodeIdSet.has(s.node_id));

  const allBankQuestions = [...cat.sampleQuestions, ...cat.packageQuestions];
  const matchedQuestions = allBankQuestions.filter((q) =>
    nodeIdSet.has(q.nhan.ma_nut)
  );

  const ts10CodeSet = new Set<string>();
  const errorCodeSet = new Set<string>();
  for (const st of subTypes) {
    if (st.ma_ts10) ts10CodeSet.add(st.ma_ts10);
  }
  for (const q of matchedQuestions) {
    if (q.nhan.dang_ts10) ts10CodeSet.add(q.nhan.dang_ts10);
    for (const err of q.nhan.ma_loi ?? []) errorCodeSet.add(err);
  }
  // Nối thêm mã lỗi cấp 2 có tiền tố trùng mã nút (VD K9-HE-02 -> E9-HE02-...)
  const normalizedPrefixes = row.ma_nut_kho.map((id) =>
    id.replace(/^K9-/, "E9-").replace(/-/g, "")
  );
  for (const err of cat.errorCodes) {
    const compact = err.ma_loi.replace(/-/g, "");
    if (normalizedPrefixes.some((p) => compact.startsWith(p))) {
      errorCodeSet.add(err.ma_loi);
    }
  }

  const ts10Types = cat.ts10Types.filter(
    (t) => ts10CodeSet.has(t.ma) || (t.ma_nut && nodeIdSet.has(t.ma_nut))
  );
  const errorCodes = cat.errorCodes.filter((e) => errorCodeSet.has(e.ma_loi));

  return {
    slug,
    matchLevel: row.muc_khop,
    note: row.ghi_chu,
    nodes,
    subTypes,
    ts10Types,
    errorCodes,
    sampleQuestions: matchedQuestions.filter((q) => !duocHienChoHS(q)),
    approvedQuestions: matchedQuestions.filter(duocHienChoHS),
  };
}
