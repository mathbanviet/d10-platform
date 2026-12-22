import {
  DEFAULT_COLS,
  DEFAULT_ROWS,
  WORKBOOK_TEMPLATES,
  type SheetData,
  type WorkbookDoc,
  type WorkbookMeta,
} from "./excelTypes";

const INDEX_KEY = "d10_excelsheets_index_v1";
const DOC_KEY = (id: string) => `d10_excelsheets_doc_v1_${id}`;

export function excelUid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function createBlankSheet(name = "Sheet1"): SheetData {
  return {
    id: excelUid("sh"),
    name,
    rows: DEFAULT_ROWS,
    cols: DEFAULT_COLS,
    cells: {},
    colWidths: {},
  };
}

export function createWorkbookFromTemplate(
  title: string,
  templateId = "blank"
): WorkbookDoc {
  const tpl = WORKBOOK_TEMPLATES.find((t) => t.id === templateId);
  const sheet: SheetData = {
    ...createBlankSheet("Sheet1"),
    cells: tpl ? tpl.buildCells() : {},
  };
  const now = Date.now();
  return {
    id: excelUid("wb"),
    title,
    sheets: [sheet],
    activeSheetId: sheet.id,
    createdAt: now,
    updatedAt: now,
    favorite: false,
  };
}

export function listWorkbooks(): WorkbookMeta[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(INDEX_KEY);
    const arr = raw ? (JSON.parse(raw) as WorkbookMeta[]) : [];
    return Array.isArray(arr) ? arr.sort((a, b) => b.updatedAt - a.updatedAt) : [];
  } catch {
    return [];
  }
}

export function loadWorkbook(id: string): WorkbookDoc | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(DOC_KEY(id));
    return raw ? (JSON.parse(raw) as WorkbookDoc) : null;
  } catch {
    return null;
  }
}

export function saveWorkbook(doc: WorkbookDoc): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(DOC_KEY(doc.id), JSON.stringify(doc));
    const idx = listWorkbooks().filter((w) => w.id !== doc.id);
    idx.push({
      id: doc.id,
      title: doc.title,
      updatedAt: doc.updatedAt,
      favorite: doc.favorite,
      sheetCount: doc.sheets.length,
    });
    window.localStorage.setItem(INDEX_KEY, JSON.stringify(idx));
    return true;
  } catch {
    return false;
  }
}

export function deleteWorkbook(id: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(DOC_KEY(id));
    const idx = listWorkbooks().filter((w) => w.id !== id);
    window.localStorage.setItem(INDEX_KEY, JSON.stringify(idx));
  } catch {
    /* ignore */
  }
}
