"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  Grid3X3,
  Languages,
  Lock,
  Minus,
  Plus,
  Redo,
  Save,
  Search,
  Share2,
  Trash2,
  Undo,
  X,
} from "lucide-react";
import {
  EXCEL_COLS,
  cellAddr,
  cellKey,
  type CellStyle,
  type ExcelLang,
  type ExcelTabId,
  type SheetCell,
  type SheetData,
  type WorkbookDoc,
  type WorkbookMeta,
} from "./excelTypes";
import {
  EXCEL_FUNCTION_CATALOG,
  evaluateCell,
  extractPrecedents,
  findDependents,
  formatCellValue,
  isExcelError,
  parseCellRef,
  type ExcelFuncDoc,
} from "./excelFormula";
import {
  createBlankSheet,
  createWorkbookFromTemplate,
  listWorkbooks,
  loadWorkbook,
  saveWorkbook,
} from "./excelStorage";
import { ExcelBackstage } from "./ExcelBackstage";
import { ExcelRibbon } from "./ExcelRibbon";
import { ensureVietFontLoaded } from "../design-studio/vietFonts";
import {
  ChartModal,
  FormulaAuditModal,
  GoalSeekModal,
  InsertDeleteCellsModal,
  InsertFunctionModal,
  PivotTableModal,
  ShortcutsModal,
  type CellShiftAction,
} from "./ExcelToolsModals";

const EXCEL_TABS: Array<{ id: ExcelTabId; vi: string; en: string }> = [
  { id: "home", vi: "Trang chủ", en: "Home" },
  { id: "insert", vi: "Chèn", en: "Insert" },
  { id: "draw", vi: "Vẽ", en: "Draw" },
  { id: "pageLayout", vi: "Bố cục trang", en: "Page Layout" },
  { id: "formulas", vi: "Công thức", en: "Formulas" },
  { id: "data", vi: "Dữ liệu", en: "Data" },
  { id: "review", vi: "Xem lại", en: "Review" },
  { id: "view", vi: "Xem", en: "View" },
  { id: "help", vi: "Trợ giúp", en: "Help" },
];

interface SelRange {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
}

interface WatchItem {
  sheetId: string;
  r: number;
  c: number;
}

const FORMULA_REF_PALETTE = [
  { text: "#2563eb", border: "#2563eb", bg: "rgba(37, 99, 235, 0.11)" },
  { text: "#dc2626", border: "#dc2626", bg: "rgba(220, 38, 38, 0.11)" },
  { text: "#7c3aed", border: "#7c3aed", bg: "rgba(124, 58, 237, 0.11)" },
  { text: "#059669", border: "#059669", bg: "rgba(5, 150, 105, 0.11)" },
  { text: "#d97706", border: "#d97706", bg: "rgba(217, 119, 6, 0.11)" },
  { text: "#0891b2", border: "#0891b2", bg: "rgba(8, 145, 178, 0.11)" },
] as const;

interface ColoredFormulaSegment {
  text: string;
  color?: string;
}

interface ColoredFormulaRange {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  border: string;
  bg: string;
}

/** Phân tách công thức thành các đoạn có màu & danh sách vùng ô cần tô khung đồng bộ. */
function parseColoredFormula(draft: string): {
  segments: ColoredFormulaSegment[];
  ranges: ColoredFormulaRange[];
} {
  if (!draft.trim().startsWith("=")) {
    return { segments: [{ text: draft }], ranges: [] };
  }
  const segments: ColoredFormulaSegment[] = [];
  const ranges: ColoredFormulaRange[] = [];
  const colorByRef = new Map<string, (typeof FORMULA_REF_PALETTE)[number]>();
  let colorIdx = 0;

  const parts = draft.split(/("[^"]*")/g);
  parts.forEach((part, idx) => {
    if (!part) return;
    if (idx % 2 === 1) {
      segments.push({ text: part, color: "#0f766e" });
      return;
    }
    const regex = /\$?[A-Za-z]\$?\d+(?::\$?[A-Za-z]\$?\d+)?/g;
    let lastIdx = 0;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(part)) !== null) {
      if (m.index > lastIdx) {
        segments.push({ text: part.slice(lastIdx, m.index) });
      }
      const token = m[0];
      const normKey = token.toUpperCase();
      let palette = colorByRef.get(normKey);
      if (!palette) {
        palette = FORMULA_REF_PALETTE[colorIdx % FORMULA_REF_PALETTE.length]!;
        colorByRef.set(normKey, palette);
        colorIdx++;

        const [a, b] = token.split(":");
        const p1 = parseCellRef(a ?? "");
        const p2 = b ? parseCellRef(b) : p1;
        if (p1 && p2) {
          ranges.push({
            r1: Math.min(p1.r, p2.r),
            c1: Math.min(p1.c, p2.c),
            r2: Math.max(p1.r, p2.r),
            c2: Math.max(p1.c, p2.c),
            border: palette.border,
            bg: palette.bg,
          });
        }
      }
      segments.push({ text: token, color: palette.text });
      lastIdx = m.index + token.length;
    }
    if (lastIdx < part.length) {
      segments.push({ text: part.slice(lastIdx) });
    }
  });

  return { segments, ranges };
}

function cycleSingleRef(refStr: string): string {
  const m = refStr.match(/^(\$?)([A-Za-z]+)(\$?)(\d+)$/);
  if (!m) return refStr;
  const [, cDol, col, rDol, row] = m;
  const colUp = col!.toUpperCase();
  if (!cDol && !rDol) return `$${colUp}$${row}`;
  if (cDol && rDol) return `${colUp}$${row}`;
  if (!cDol && rDol) return `$${colUp}${row}`;
  return `${colUp}${row}`;
}

function toggleF4AtCursor(
  draft: string,
  cursorPos: number
): { nextDraft: string; nextCursor: number } | null {
  if (!draft.trim().startsWith("=")) return null;
  const tokenRegex = /\$?[A-Za-z]+\$?\d+(?::\$?[A-Za-z]+\$?\d+)?/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(draft)) !== null) {
    const start = match.index;
    const end = start + match[0].length;
    if (cursorPos >= start && cursorPos <= end) {
      const toggled = match[0]
        .split(":")
        .map((part) => cycleSingleRef(part))
        .join(":");
      const nextDraft = draft.slice(0, start) + toggled + draft.slice(end);
      return { nextDraft, nextCursor: start + toggled.length };
    }
  }
  return null;
}

/** Dịch chuyển tham chiếu ô trong công thức khi kéo Fill Handle (tôn trọng dấu $ cố định, bỏ qua chuỗi trong "..."). */
function shiftFormulaReferences(
  raw: string,
  dr: number,
  dc: number,
  maxRows: number,
  maxCols: number
): string {
  if (!raw.trim().startsWith("=")) return raw;
  const parts = raw.split(/("[^"]*")/g);
  return parts
    .map((seg, idx) => {
      if (idx % 2 === 1) return seg; // Giữ nguyên chuỗi nằm trong dấu ngoặc kép
      return seg.replace(
        /(\$?)([A-Za-z])(\$?)(\d+)\b/g,
        (_full, colDol: string, colChar: string, rowDol: string, rowStr: string) => {
          const origC = EXCEL_COLS.indexOf(colChar.toUpperCase());
          const origR = Number.parseInt(rowStr, 10) - 1;
          if (origC < 0 || origR < 0) return _full;
          const nextC = colDol
            ? origC
            : Math.max(0, Math.min(maxCols - 1, origC + dc));
          const nextR = rowDol
            ? origR
            : Math.max(0, Math.min(maxRows - 1, origR + dr));
          return `${colDol}${EXCEL_COLS[nextC] ?? colChar.toUpperCase()}${rowDol}${nextR + 1}`;
        }
      );
    })
    .join("");
}

export function ExcelApp() {
  const [view, setView] = useState<"backstage" | "editor">("backstage");
  const [lang, setLang] = useState<ExcelLang>("vi");
  const [workbooks, setWorkbooks] = useState<WorkbookMeta[]>(() => listWorkbooks());
  const [workbook, setWorkbook] = useState<WorkbookDoc | null>(null);
  const [tab, setTab] = useState<ExcelTabId>("home");
  const [ribbonCollapsed, setRibbonCollapsed] = useState(false);

  // Tùy chọn hiển thị & bảo vệ
  const [showGridlines, setShowGridlines] = useState(true);
  const [showFormulaBar, setShowFormulaBar] = useState(true);
  const [showHeaders, setShowHeaders] = useState(true);
  const [showFormulas, setShowFormulas] = useState(false);
  const [freezeTopRow, setFreezeTopRow] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [pageOrientation, setPageOrientation] = useState<"portrait" | "landscape">(
    "portrait"
  );
  const [paperSize, setPaperSize] = useState<"A4" | "Letter">("A4");
  const [zoom, setZoom] = useState(100);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving">("saved");
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Kiểm toán công thức (Formula Auditing) & Cửa sổ theo dõi (Watch Window)
  const [tracePrecedents, setTracePrecedents] = useState<Set<string>>(new Set());
  const [traceDependents, setTraceDependents] = useState<Set<string>>(new Set());
  const [watchList, setWatchList] = useState<WatchItem[]>([]);
  const [showWatchWindow, setShowWatchWindow] = useState(false);

  // Các hộp thoại công cụ chuyên sâu (lazy render khi mở)
  const [showInsertFn, setShowInsertFn] = useState(false);
  const [auditTab, setAuditTab] = useState<"errors" | "evaluate" | null>(null);
  const [showGoalSeek, setShowGoalSeek] = useState(false);
  const [chartType, setChartType] = useState<"bar" | "line" | "pie" | null>(null);
  const [showPivot, setShowPivot] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [cellShiftModal, setCellShiftModal] = useState<"insert" | "delete" | null>(
    null
  );

  // Vùng chọn ô & trạng thái đang sửa ô
  const [sel, setSel] = useState<SelRange>({ r1: 0, c1: 0, r2: 0, c2: 0 });
  const [editing, setEditing] = useState(false);
  const [draftValue, setDraftValue] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Undo / Redo nhẹ theo từng thao tác trên active sheet
  const undoStackRef = useRef<Record<string, SheetCell>[]>([]);
  const redoStackRef = useRef<Record<string, SheetCell>[]>([]);
  const draggingRef = useRef(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const inlineInputRef = useRef<HTMLInputElement>(null);
  const formulaBarInputRef = useRef<HTMLInputElement>(null);
  const editModeRef = useRef<"type" | "edit">("type");
  const skipNextBlurRef = useRef(false);
  const [acIndex, setAcIndex] = useState(0);
  const [acDismissed, setAcDismissed] = useState(false);
  const [acPos, setAcPos] = useState<{ left: number; top: number } | null>(null);
  const [paramHintDismissed, setParamHintDismissed] = useState(false);
  const [paramHintExpanded, setParamHintExpanded] = useState(true);
  const formulaPickRef = useRef<{
    dragging: boolean;
    startR: number;
    startC: number;
    baseDraft: string;
    lastRef: string;
  } | null>(null);
  const [formulaPickRange, setFormulaPickRange] = useState<SelRange | null>(null);
  const fillDragRef = useRef<{
    srcMinR: number;
    srcMaxR: number;
    srcMinC: number;
    srcMaxC: number;
  } | null>(null);
  const [fillTargetRange, setFillTargetRange] = useState<SelRange | null>(null);
  const fillTargetRef = useRef<SelRange | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isVi = lang === "vi";

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  }, []);

  const activeSheet: SheetData | null = useMemo(() => {
    if (!workbook) return null;
    return (
      workbook.sheets.find((s) => s.id === workbook.activeSheetId) ??
      workbook.sheets[0] ??
      null
    );
  }, [workbook]);

  const minR = Math.min(sel.r1, sel.r2);
  const maxR = Math.max(sel.r1, sel.r2);
  const minC = Math.min(sel.c1, sel.c2);
  const maxC = Math.max(sel.c1, sel.c2);

  const activeCell = activeSheet?.cells[cellKey(sel.r1, sel.c1)];
  const activeStyle: CellStyle = activeCell?.style ?? {};

  const rangeLabel =
    minR === maxR && minC === maxC
      ? cellAddr(minR, minC)
      : `${cellAddr(minR, minC)}:${cellAddr(maxR, maxC)}`;

  const refreshList = useCallback(() => setWorkbooks(listWorkbooks()), []);

  const persistWorkbook = useCallback(
    (next: WorkbookDoc) => {
      setWorkbook(next);
      setSaveStatus("saving");
      saveWorkbook({ ...next, updatedAt: Date.now() });
      refreshList();
      setTimeout(() => setSaveStatus("saved"), 300);
    },
    [refreshList]
  );

  const updateActiveSheet = useCallback(
    (updater: (sheet: SheetData) => SheetData, recordUndo = true) => {
      if (!workbook || !activeSheet) return;
      if (readOnly) {
        showToast(
          isVi
            ? "Trang tính đang khóa chỉ đọc (Xem lại → Mở khóa)."
            : "Sheet is read-only (Review → Unprotect)."
        );
        return;
      }
      if (recordUndo) {
        undoStackRef.current.push(activeSheet.cells);
        if (undoStackRef.current.length > 30) undoStackRef.current.shift();
        redoStackRef.current = [];
      }
      const nextSheet = updater(activeSheet);
      const nextWb: WorkbookDoc = {
        ...workbook,
        sheets: workbook.sheets.map((s) =>
          s.id === activeSheet.id ? nextSheet : s
        ),
        updatedAt: Date.now(),
      };
      persistWorkbook(nextWb);
    },
    [activeSheet, isVi, persistWorkbook, readOnly, showToast, workbook]
  );

  const handleNew = useCallback(
    (title: string, templateId = "blank") => {
      const wb = createWorkbookFromTemplate(title, templateId);
      saveWorkbook(wb);
      refreshList();
      setWorkbook(wb);
      setSel({ r1: 0, c1: 0, r2: 0, c2: 0 });
      setEditing(false);
      setDraftValue(wb.sheets[0]?.cells["0,0"]?.raw ?? "");
      setTracePrecedents(new Set());
      setTraceDependents(new Set());
      setView("editor");
    },
    [refreshList]
  );

  const handleOpen = useCallback((id: string) => {
    const wb = loadWorkbook(id);
    if (!wb) return;
    setWorkbook(wb);
    setSel({ r1: 0, c1: 0, r2: 0, c2: 0 });
    setEditing(false);
    setDraftValue(wb.sheets[0]?.cells["0,0"]?.raw ?? "");
    setTracePrecedents(new Set());
    setTraceDependents(new Set());
    setView("editor");
  }, []);

  // Đồng bộ thanh công thức khi đổi ô chọn
  useEffect(() => {
    if (!editing) {
      setDraftValue(activeCell?.raw ?? "");
    }
  }, [activeCell?.raw, editing, sel.r1, sel.c1]);

  const commitDraft = useCallback(
    (val: string, r = sel.r1, c = sel.c1) => {
      // Tự động cân bằng dấu ngoặc đơn nếu công thức còn thiếu dấu ')' ở cuối
      let finalVal = val;
      if (finalVal.trim().startsWith("=")) {
        const opens = (finalVal.match(/\(/g) ?? []).length;
        const closes = (finalVal.match(/\)/g) ?? []).length;
        if (opens > closes) {
          finalVal += ")".repeat(opens - closes);
        }
      }
      formulaPickRef.current = null;
      setFormulaPickRange(null);
      updateActiveSheet((sh) => {
        const k = cellKey(r, c);
        const prev = sh.cells[k];
        const nextCells = { ...sh.cells };
        if (!finalVal && !prev?.style && !prev?.note) {
          delete nextCells[k];
        } else {
          nextCells[k] = { raw: finalVal, style: prev?.style, note: prev?.note };
        }
        return { ...sh, cells: nextCells };
      });
      setEditing(false);
    },
    [sel.c1, sel.r1, updateActiveSheet]
  );

  const handlePatchStyle = useCallback(
    (patch: Partial<CellStyle>) => {
      updateActiveSheet((sh) => {
        const nextCells = { ...sh.cells };
        for (let r = minR; r <= maxR; r++) {
          for (let c = minC; c <= maxC; c++) {
            const k = cellKey(r, c);
            const prev = nextCells[k] ?? { raw: "" };
            nextCells[k] = {
              ...prev,
              style: { ...(prev.style ?? {}), ...patch },
            };
          }
        }
        return { ...sh, cells: nextCells };
      });
    },
    [maxC, maxR, minC, minR, updateActiveSheet]
  );

  const handleClearSelection = useCallback(() => {
    updateActiveSheet((sh) => {
      const nextCells = { ...sh.cells };
      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          delete nextCells[cellKey(r, c)];
        }
      }
      return { ...sh, cells: nextCells };
    });
    setDraftValue("");
    setEditing(false);
  }, [maxC, maxR, minC, minR, updateActiveSheet]);

  const handleCopy = useCallback(() => {
    if (!activeSheet) return;
    const lines: string[] = [];
    for (let r = minR; r <= maxR; r++) {
      const rowVals: string[] = [];
      for (let c = minC; c <= maxC; c++) {
        const raw = activeSheet.cells[cellKey(r, c)]?.raw ?? "";
        rowVals.push(evaluateCell(raw, activeSheet.cells));
      }
      lines.push(rowVals.join("\t"));
    }
    navigator.clipboard?.writeText(lines.join("\n")).catch(() => undefined);
    showToast(isVi ? "Đã sao chép vùng chọn." : "Copied selection.");
  }, [activeSheet, isVi, maxC, maxR, minC, minR, showToast]);

  const handlePaste = useCallback(() => {
    navigator.clipboard
      ?.readText()
      .then((txt) => {
        if (!txt) return;
        const rows = txt.split(/\r?\n/);
        updateActiveSheet((sh) => {
          const nextCells = { ...sh.cells };
          rows.forEach((line, ri) => {
            line.split("\t").forEach((val, ci) => {
              const r = minR + ri;
              const c = minC + ci;
              if (r < sh.rows && c < sh.cols) {
                const k = cellKey(r, c);
                nextCells[k] = {
                  raw: val,
                  style: nextCells[k]?.style,
                  note: nextCells[k]?.note,
                };
              }
            });
          });
          return { ...sh, cells: nextCells };
        });
      })
      .catch(() => undefined);
  }, [minC, minR, updateActiveSheet]);

  const handleAutoSum = useCallback(() => {
    if (!activeSheet) return;
    let startR = sel.r1 - 1;
    while (
      startR >= 0 &&
      (activeSheet.cells[cellKey(startR, sel.c1)]?.raw ?? "").trim() !== ""
    ) {
      startR--;
    }
    const fromR = Math.max(0, startR + 1);
    const formula =
      fromR < sel.r1
        ? `=SUM(${cellAddr(fromR, sel.c1)}:${cellAddr(sel.r1 - 1, sel.c1)})`
        : `=SUM(${cellAddr(minR, minC)}:${cellAddr(maxR, maxC)})`;
    commitDraft(formula);
    setDraftValue(formula);
  }, [activeSheet, commitDraft, maxC, maxR, minC, minR, sel.c1, sel.r1]);

  const handleSortCol = useCallback(
    (asc: boolean) => {
      updateActiveSheet((sh) => {
        const populatedRows: number[] = [];
        for (let r = 1; r < sh.rows; r++) {
          let hasData = false;
          for (let c = 0; c < sh.cols; c++) {
            if ((sh.cells[cellKey(r, c)]?.raw ?? "").trim()) {
              hasData = true;
              break;
            }
          }
          if (hasData) populatedRows.push(r);
        }
        const rowObjects = populatedRows.map((r) => {
          const rowData: Record<number, SheetCell> = {};
          for (let c = 0; c < sh.cols; c++) {
            const cell = sh.cells[cellKey(r, c)];
            if (cell) rowData[c] = cell;
          }
          const sortVal = evaluateCell(rowData[sel.c1]?.raw ?? "", sh.cells);
          return { rowData, sortVal };
        });
        rowObjects.sort((a, b) => {
          const cmp = a.sortVal.localeCompare(b.sortVal, "vi", { numeric: true });
          return asc ? cmp : -cmp;
        });

        const nextCells: Record<string, SheetCell> = {};
        for (let c = 0; c < sh.cols; c++) {
          const hCell = sh.cells[cellKey(0, c)];
          if (hCell) nextCells[cellKey(0, c)] = hCell;
        }
        rowObjects.forEach((item, idx) => {
          const targetR = idx + 1;
          Object.entries(item.rowData).forEach(([cStr, cell]) => {
            nextCells[cellKey(targetR, Number(cStr))] = cell;
          });
        });
        return { ...sh, cells: nextCells };
      });
      showToast(
        isVi
          ? `Đã sắp xếp cột ${EXCEL_COLS[sel.c1]} (${asc ? "A→Z" : "Z→A"}).`
          : `Sorted column ${EXCEL_COLS[sel.c1]}.`
      );
    },
    [isVi, sel.c1, showToast, updateActiveSheet]
  );

  /** Xóa các hàng trùng lặp theo cột đang chọn (giữ hàng tiêu đề 0). */
  const handleRemoveDuplicates = useCallback(() => {
    let removedCount = 0;
    updateActiveSheet((sh) => {
      const seen = new Set<string>();
      const keptRows: Array<Record<number, SheetCell>> = [];
      for (let r = 1; r < sh.rows; r++) {
        let hasData = false;
        const rowData: Record<number, SheetCell> = {};
        for (let c = 0; c < sh.cols; c++) {
          const cell = sh.cells[cellKey(r, c)];
          if (cell && cell.raw.trim()) {
            hasData = true;
            rowData[c] = cell;
          } else if (cell) {
            rowData[c] = cell;
          }
        }
        if (!hasData) continue;
        const keyVal = evaluateCell(rowData[sel.c1]?.raw ?? "", sh.cells)
          .trim()
          .toLowerCase();
        if (keyVal && seen.has(keyVal)) {
          removedCount++;
          continue;
        }
        if (keyVal) seen.add(keyVal);
        keptRows.push(rowData);
      }

      const nextCells: Record<string, SheetCell> = {};
      for (let c = 0; c < sh.cols; c++) {
        const hCell = sh.cells[cellKey(0, c)];
        if (hCell) nextCells[cellKey(0, c)] = hCell;
      }
      keptRows.forEach((rowData, idx) => {
        const targetR = idx + 1;
        Object.entries(rowData).forEach(([cStr, cell]) => {
          nextCells[cellKey(targetR, Number(cStr))] = cell;
        });
      });
      return { ...sh, cells: nextCells };
    });
    showToast(
      removedCount > 0
        ? isVi
          ? `Đã xóa ${removedCount} hàng trùng lặp theo cột ${EXCEL_COLS[sel.c1]}.`
          : `Removed ${removedCount} duplicate rows.`
        : isVi
          ? `Không có giá trị trùng lặp ở cột ${EXCEL_COLS[sel.c1]}.`
          : "No duplicates found."
    );
  }, [isVi, sel.c1, showToast, updateActiveSheet]);

  const handleTracePrecedents = useCallback(() => {
    if (!activeSheet) return;
    const raw = activeSheet.cells[cellKey(sel.r1, sel.c1)]?.raw ?? "";
    const precs = extractPrecedents(raw);
    if (precs.length === 0) {
      showToast(
        isVi
          ? `Ô ${cellAddr(sel.r1, sel.c1)} không có ô tiền lệ nào.`
          : "No precedent cells found."
      );
      return;
    }
    setTracePrecedents(new Set(precs.map((p) => cellKey(p.r, p.c))));
    showToast(
      isVi
        ? `Đang đánh dấu ${precs.length} ô tiền lệ (viền xanh dương).`
        : `Highlighted ${precs.length} precedent cells.`
    );
  }, [activeSheet, isVi, sel.c1, sel.r1, showToast]);

  const handleTraceDependents = useCallback(() => {
    if (!activeSheet) return;
    const deps = findDependents(sel.r1, sel.c1, activeSheet.cells);
    if (deps.length === 0) {
      showToast(
        isVi
          ? `Chưa có công thức nào phụ thuộc vào ô ${cellAddr(sel.r1, sel.c1)}.`
          : "No dependent cells found."
      );
      return;
    }
    setTraceDependents(new Set(deps.map((d) => cellKey(d.r, d.c))));
    showToast(
      isVi
        ? `Đang đánh dấu ${deps.length} ô phụ thuộc (viền tím).`
        : `Highlighted ${deps.length} dependent cells.`
    );
  }, [activeSheet, isVi, sel.c1, sel.r1, showToast]);

  const handleAddWatch = useCallback(() => {
    if (!activeSheet) return;
    setWatchList((prev) => {
      if (
        prev.some(
          (w) =>
            w.sheetId === activeSheet.id && w.r === sel.r1 && w.c === sel.c1
        )
      ) {
        return prev;
      }
      return [...prev, { sheetId: activeSheet.id, r: sel.r1, c: sel.c1 }];
    });
  }, [activeSheet, sel.c1, sel.r1]);

  const handleAddNote = useCallback(() => {
    if (!activeSheet) return;
    const prevNote = activeSheet.cells[cellKey(sel.r1, sel.c1)]?.note ?? "";
    const nextNote = window.prompt(
      isVi
        ? `Nhập ghi chú cho ô ${cellAddr(sel.r1, sel.c1)} (để trống để xóa):`
        : `Note for ${cellAddr(sel.r1, sel.c1)}:`,
      prevNote
    );
    if (nextNote === null) return;
    updateActiveSheet((sh) => {
      const k = cellKey(sel.r1, sel.c1);
      const prev = sh.cells[k] ?? { raw: "" };
      return {
        ...sh,
        cells: {
          ...sh.cells,
          [k]: { ...prev, note: nextNote.trim() || undefined },
        },
      };
    });
  }, [activeSheet, isVi, sel.c1, sel.r1, updateActiveSheet]);

  const handleApplyGoalSeek = useCallback(
    (changingAddr: string, solvedValue: number) => {
      const pos = parseCellRef(changingAddr);
      if (!pos) return;
      updateActiveSheet((sh) => {
        const k = cellKey(pos.r, pos.c);
        const prev = sh.cells[k] ?? { raw: "" };
        return {
          ...sh,
          cells: {
            ...sh.cells,
            [k]: { ...prev, raw: String(solvedValue) },
          },
        };
      });
      showToast(
        isVi
          ? `Goal Seek: Đã cập nhật ${changingAddr.toUpperCase()} = ${solvedValue}.`
          : `Goal Seek applied: ${changingAddr.toUpperCase()} = ${solvedValue}.`
      );
    },
    [isVi, showToast, updateActiveSheet]
  );

  /** Chèn thật sự hàng trống (lên trên hoặc phía dưới vùng đang chọn, đẩy dữ liệu & tự cập nhật công thức). */
  const handleInsertRows = useCallback(
    (position: "above" | "below" = "above") => {
      const insertAt = position === "above" ? minR : maxR + 1;
      const count = 1;
      updateActiveSheet((sh) => {
        const nextRows = Math.min(200, sh.rows + count);
        const nextCells: Record<string, SheetCell> = {};
        Object.entries(sh.cells).forEach(([k, cell]) => {
          const [rs, cs] = k.split(",");
          const r = Number(rs) || 0;
          const c = Number(cs) || 0;
          const nr = r >= insertAt ? r + count : r;
          if (nr >= nextRows) return;
          const nextRaw = cell.raw.trim().startsWith("=")
            ? cell.raw.replace(
                /(\$?)([A-Za-z])(\$?)(\d+)\b/g,
                (full, cd: string, col: string, rd: string, rowStr: string) => {
                  const refR = Number.parseInt(rowStr, 10) - 1;
                  if (refR >= insertAt) return `${cd}${col}${rd}${refR + 1 + count}`;
                  return full;
                }
              )
            : cell.raw;
          nextCells[cellKey(nr, c)] = { ...cell, raw: nextRaw };
        });
        return { ...sh, rows: nextRows, cells: nextCells };
      });
      showToast(
        isVi
          ? position === "above"
            ? `Đã chèn 1 hàng lên trên hàng ${minR + 1}.`
            : `Đã chèn 1 hàng phía dưới hàng ${maxR + 1}.`
          : position === "above"
            ? `Inserted 1 row above row ${minR + 1}.`
            : `Inserted 1 row below row ${maxR + 1}.`
      );
    },
    [isVi, maxR, minR, showToast, updateActiveSheet]
  );

  /** Chèn thật sự cột trống (bên trái hoặc bên phải vùng đang chọn, đẩy dữ liệu & tự cập nhật công thức). */
  const handleInsertCols = useCallback(
    (position: "left" | "right" = "left") => {
      const insertAt = position === "left" ? minC : maxC + 1;
      const count = 1;
      updateActiveSheet((sh) => {
        const nextCols = Math.min(26, sh.cols + count);
        const nextCells: Record<string, SheetCell> = {};
        Object.entries(sh.cells).forEach(([k, cell]) => {
          const [rs, cs] = k.split(",");
          const r = Number(rs) || 0;
          const c = Number(cs) || 0;
          const nc = c >= insertAt ? c + count : c;
          if (nc >= nextCols) return;
          const nextRaw = cell.raw.trim().startsWith("=")
            ? cell.raw.replace(
                /(\$?)([A-Za-z])(\$?)(\d+)\b/g,
                (full, cd: string, col: string, rd: string, rowStr: string) => {
                  const refC = EXCEL_COLS.indexOf(col.toUpperCase());
                  if (refC >= insertAt && refC + count < nextCols) {
                    return `${cd}${EXCEL_COLS[refC + count]}${rd}${rowStr}`;
                  }
                  return full;
                }
              )
            : cell.raw;
          nextCells[cellKey(r, nc)] = { ...cell, raw: nextRaw };
        });
        return { ...sh, cols: nextCols, cells: nextCells };
      });
      showToast(
        isVi
          ? position === "left"
            ? `Đã chèn 1 cột bên trái cột ${EXCEL_COLS[minC]}.`
            : `Đã chèn 1 cột bên phải cột ${EXCEL_COLS[maxC]}.`
          : position === "left"
            ? `Inserted 1 column left of ${EXCEL_COLS[minC]}.`
            : `Inserted 1 column right of ${EXCEL_COLS[maxC]}.`
      );
    },
    [isVi, maxC, minC, showToast, updateActiveSheet]
  );

  /** Xóa thật sự hàng đang chọn (kéo các hàng bên dưới lên). */
  const handleDeleteRows = useCallback(() => {
    const count = maxR - minR + 1;
    updateActiveSheet((sh) => {
      const nextCells: Record<string, SheetCell> = {};
      Object.entries(sh.cells).forEach(([k, cell]) => {
        const [rs, cs] = k.split(",");
        const r = Number(rs) || 0;
        const c = Number(cs) || 0;
        if (r >= minR && r <= maxR) return;
        const nr = r > maxR ? r - count : r;
        const nextRaw = cell.raw.trim().startsWith("=")
          ? cell.raw.replace(/(\$?)([A-Za-z])(\$?)(\d+)\b/g, (full, cd: string, col: string, rd: string, rowStr: string) => {
              const refR = Number.parseInt(rowStr, 10) - 1;
              if (refR > maxR) return `${cd}${col}${rd}${refR + 1 - count}`;
              return full;
            })
          : cell.raw;
        nextCells[cellKey(nr, c)] = { ...cell, raw: nextRaw };
      });
      return { ...sh, cells: nextCells };
    });
    showToast(isVi ? `Đã xóa ${count} hàng.` : `Deleted ${count} row(s).`);
  }, [isVi, maxR, minR, showToast, updateActiveSheet]);

  /** Xóa thật sự cột đang chọn (kéo các cột bên phải sang trái). */
  const handleDeleteCols = useCallback(() => {
    const count = maxC - minC + 1;
    updateActiveSheet((sh) => {
      const nextCells: Record<string, SheetCell> = {};
      Object.entries(sh.cells).forEach(([k, cell]) => {
        const [rs, cs] = k.split(",");
        const r = Number(rs) || 0;
        const c = Number(cs) || 0;
        if (c >= minC && c <= maxC) return;
        const nc = c > maxC ? c - count : c;
        const nextRaw = cell.raw.trim().startsWith("=")
          ? cell.raw.replace(/(\$?)([A-Za-z])(\$?)(\d+)\b/g, (full, cd: string, col: string, rd: string, rowStr: string) => {
              const refC = EXCEL_COLS.indexOf(col.toUpperCase());
              if (refC > maxC) return `${cd}${EXCEL_COLS[refC - count]}${rd}${rowStr}`;
              return full;
            })
          : cell.raw;
        nextCells[cellKey(r, nc)] = { ...cell, raw: nextRaw };
      });
      return { ...sh, cells: nextCells };
    });
    showToast(isVi ? `Đã xóa ${count} cột.` : `Deleted ${count} column(s).`);
  }, [isVi, maxC, minC, showToast, updateActiveSheet]);

  /** Chèn/Xóa ô theo 4 hướng từ hộp thoại Insert Cells / Delete Cells. */
  const handleCellShiftAction = useCallback(
    (mode: "insert" | "delete", action: CellShiftAction) => {
      if (action === "entireRow") {
        if (mode === "insert") handleInsertRows();
        else handleDeleteRows();
        return;
      }
      if (action === "entireCol") {
        if (mode === "insert") handleInsertCols();
        else handleDeleteCols();
        return;
      }
      const rowSpan = maxR - minR + 1;
      const colSpan = maxC - minC + 1;
      updateActiveSheet((sh) => {
        const nextCells: Record<string, SheetCell> = {};
        Object.entries(sh.cells).forEach(([k, cell]) => {
          const [rs, cs] = k.split(",");
          const r = Number(rs) || 0;
          const c = Number(cs) || 0;

          if (action === "shiftDown") {
            if (c >= minC && c <= maxC && r >= minR) {
              if (r + rowSpan < sh.rows) nextCells[cellKey(r + rowSpan, c)] = cell;
            } else {
              nextCells[k] = cell;
            }
          } else if (action === "shiftRight") {
            if (r >= minR && r <= maxR && c >= minC) {
              if (c + colSpan < sh.cols) nextCells[cellKey(r, c + colSpan)] = cell;
            } else {
              nextCells[k] = cell;
            }
          } else if (action === "shiftUp") {
            if (c >= minC && c <= maxC && r >= minR && r <= maxR) return;
            if (c >= minC && c <= maxC && r > maxR) {
              nextCells[cellKey(r - rowSpan, c)] = cell;
            } else {
              nextCells[k] = cell;
            }
          } else if (action === "shiftLeft") {
            if (r >= minR && r <= maxR && c >= minC && c <= maxC) return;
            if (r >= minR && r <= maxR && c > maxC) {
              nextCells[cellKey(r, c - colSpan)] = cell;
            } else {
              nextCells[k] = cell;
            }
          }
        });
        return { ...sh, cells: nextCells };
      });
    },
    [
      handleDeleteCols,
      handleDeleteRows,
      handleInsertCols,
      handleInsertRows,
      maxC,
      maxR,
      minC,
      minR,
      updateActiveSheet,
    ]
  );

  const handleInsertSheet = useCallback(() => {
    if (!workbook) return;
    const nextSh = createBlankSheet(`Sheet${workbook.sheets.length + 1}`);
    persistWorkbook({
      ...workbook,
      sheets: [...workbook.sheets, nextSh],
      activeSheetId: nextSh.id,
    });
    setSel({ r1: 0, c1: 0, r2: 0, c2: 0 });
  }, [persistWorkbook, workbook]);

  const handleDeleteSheet = useCallback(() => {
    if (!workbook || !activeSheet) return;
    if (workbook.sheets.length <= 1) {
      showToast(
        isVi
          ? "Sổ tính phải có ít nhất 1 trang tính."
          : "Workbook must keep at least 1 sheet."
      );
      return;
    }
    if (
      !window.confirm(
        isVi
          ? `Xóa vĩnh viễn trang tính "${activeSheet.name}"?`
          : `Delete sheet "${activeSheet.name}"?`
      )
    ) {
      return;
    }
    const remaining = workbook.sheets.filter((s) => s.id !== activeSheet.id);
    persistWorkbook({
      ...workbook,
      sheets: remaining,
      activeSheetId: remaining[0]!.id,
    });
  }, [activeSheet, isVi, persistWorkbook, showToast, workbook]);

  const handleRenameActiveSheet = useCallback(() => {
    if (!workbook || !activeSheet) return;
    const nextName = window.prompt(
      isVi ? "Đổi tên trang tính:" : "Rename sheet:",
      activeSheet.name
    );
    if (nextName && nextName.trim()) {
      persistWorkbook({
        ...workbook,
        sheets: workbook.sheets.map((s) =>
          s.id === activeSheet.id ? { ...s, name: nextName.trim() } : s
        ),
      });
    }
  }, [activeSheet, isVi, persistWorkbook, workbook]);

  const handleCreatePivotSheet = useCallback(
    (title: string, cells: Record<string, SheetCell>) => {
      if (!workbook) return;
      const newSh = createBlankSheet(title);
      newSh.cells = cells;
      persistWorkbook({
        ...workbook,
        sheets: [...workbook.sheets, newSh],
        activeSheetId: newSh.id,
      });
      setSel({ r1: 0, c1: 0, r2: 0, c2: 0 });
      showToast(
        isVi
          ? `Đã tạo trang tính tổng hợp "${title}".`
          : `Created PivotTable sheet "${title}".`
      );
    },
    [isVi, persistWorkbook, showToast, workbook]
  );

  const handleFormatAsTable = useCallback(() => {
    updateActiveSheet((sh) => {
      const nextCells = { ...sh.cells };
      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          const k = cellKey(r, c);
          const prev = nextCells[k] ?? { raw: "" };
          const isHeader = r === minR;
          nextCells[k] = {
            ...prev,
            style: {
              ...(prev.style ?? {}),
              bold: isHeader ? true : prev.style?.bold,
              color: isHeader ? "#ffffff" : prev.style?.color,
              bgColor: isHeader
                ? "#107c41"
                : (r - minR) % 2 === 1
                  ? "#f0fdf4"
                  : "#ffffff",
              border: true,
            },
          };
        }
      }
      return { ...sh, cells: nextCells };
    });
  }, [maxC, maxR, minC, minR, updateActiveSheet]);

  const handleConditionalHighlight = useCallback(() => {
    updateActiveSheet((sh) => {
      const nextCells = { ...sh.cells };
      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          const k = cellKey(r, c);
          const cell = nextCells[k];
          if (!cell) continue;
          const n = Number.parseFloat(evaluateCell(cell.raw, sh.cells));
          if (!Number.isFinite(n)) continue;
          nextCells[k] = {
            ...cell,
            style: {
              ...(cell.style ?? {}),
              bgColor: n >= 8 ? "#dcfce7" : n < 5 ? "#fee2e2" : "#fef9c3",
              color: n >= 8 ? "#166534" : n < 5 ? "#991b1b" : "#854d0e",
            },
          };
        }
      }
      return { ...sh, cells: nextCells };
    });
  }, [maxC, maxR, minC, minR, updateActiveSheet]);

  const handleExportCsv = useCallback(() => {
    if (!activeSheet || !workbook) return;
    let maxUsedR = 0;
    let maxUsedC = 0;
    Object.keys(activeSheet.cells).forEach((k) => {
      const [rs, cs] = k.split(",");
      maxUsedR = Math.max(maxUsedR, Number(rs) || 0);
      maxUsedC = Math.max(maxUsedC, Number(cs) || 0);
    });
    const lines: string[] = [];
    for (let r = 0; r <= maxUsedR; r++) {
      const cols: string[] = [];
      for (let c = 0; c <= maxUsedC; c++) {
        const val = evaluateCell(
          activeSheet.cells[cellKey(r, c)]?.raw ?? "",
          activeSheet.cells
        );
        cols.push(`"${val.replace(/"/g, '""')}"`);
      }
      lines.push(cols.join(","));
    }
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${workbook.title}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [activeSheet, workbook]);

  const handleExportJson = useCallback(() => {
    if (!workbook) return;
    const blob = new Blob([JSON.stringify(workbook, null, 2)], {
      type: "application/json;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${workbook.title}.esheet.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [workbook]);

  const handleImportFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const f = e.target.files?.[0];
      e.target.value = "";
      if (!f) return;
      try {
        const raw = await f.text();
        if (f.name.toLowerCase().endsWith(".json")) {
          const parsed = JSON.parse(raw) as WorkbookDoc;
          if (parsed && Array.isArray(parsed.sheets) && parsed.sheets.length > 0) {
            saveWorkbook(parsed);
            refreshList();
            setWorkbook(parsed);
            setView("editor");
            return;
          }
        }
        const wb = createWorkbookFromTemplate(
          f.name.replace(/\.(csv|txt|json)$/i, "") || "Imported",
          "blank"
        );
        const cells: Record<string, SheetCell> = {};
        raw.split(/\r?\n/).forEach((line, ri) => {
          if (ri >= 40 || !line.trim()) return;
          line.split(/,|;|\t/).forEach((val, ci) => {
            if (ci >= 26) return;
            const cleaned = val.replace(/^"|"$/g, "").trim();
            if (cleaned) cells[cellKey(ri, ci)] = { raw: cleaned };
          });
        });
        wb.sheets[0]!.cells = cells;
        saveWorkbook(wb);
        refreshList();
        setWorkbook(wb);
        setView("editor");
      } catch {
        window.alert("Không thể đọc tệp này. Hỗ trợ .csv và .esheet.json.");
      }
    },
    [refreshList]
  );

  // Thống kê nhanh vùng chọn ở Status Bar (Trung bình, Số lượng, Tổng)
  const selectionStats = useMemo(() => {
    if (!activeSheet) return { count: 0, sum: 0, avg: 0, numericCount: 0 };
    let count = 0;
    let numericCount = 0;
    let sum = 0;
    for (let r = minR; r <= maxR; r++) {
      for (let c = minC; c <= maxC; c++) {
        const raw = activeSheet.cells[cellKey(r, c)]?.raw ?? "";
        if (!raw.trim()) continue;
        count++;
        const n = Number.parseFloat(evaluateCell(raw, activeSheet.cells));
        if (Number.isFinite(n)) {
          numericCount++;
          sum += n;
        }
      }
    }
    return {
      count,
      numericCount,
      sum: Number(sum.toFixed(4)),
      avg: numericCount > 0 ? Number((sum / numericCount).toFixed(2)) : 0,
    };
  }, [activeSheet, maxC, maxR, minC, minR]);

  // Phím tắt điều hướng & chỉnh sửa lưới bảng tính
  const moveSelection = useCallback(
    (dr: number, dc: number) => {
      if (!activeSheet) return;
      const nr = Math.max(0, Math.min(activeSheet.rows - 1, sel.r1 + dr));
      const nc = Math.max(0, Math.min(activeSheet.cols - 1, sel.c1 + dc));
      setSel({ r1: nr, c1: nc, r2: nr, c2: nc });
      requestAnimationFrame(() => gridRef.current?.focus());
    },
    [activeSheet, sel.c1, sel.r1]
  );

  // Gợi ý hàm tự động (Formula AutoComplete chuẩn Excel 2024 khi gõ =SU...)
  const acToken = useMemo(() => {
    if (!editing || acDismissed || !draftValue.trim().startsWith("=")) return null;
    const m = draftValue.match(/(?:^|[=+\-*/^(,;&<>]\s*)([A-Za-z][A-Za-z0-9.]*)$/);
    if (!m || !m[1]) return null;
    return m[1].toUpperCase();
  }, [acDismissed, draftValue, editing]);

  const acSuggestions: ExcelFuncDoc[] = useMemo(() => {
    if (!acToken) return [];
    return EXCEL_FUNCTION_CATALOG.filter((f) => f.name.startsWith(acToken)).slice(
      0,
      12
    );
  }, [acToken]);

  const safeAcIndex =
    acSuggestions.length > 0 ? Math.min(acIndex, acSuggestions.length - 1) : 0;

  // Phân tích màu sắc công thức & khung vùng ô tham chiếu đồng bộ chuẩn Excel 2024
  const coloredFormula = useMemo(() => {
    if (!editing || !draftValue.trim().startsWith("=")) {
      return { segments: [] as ColoredFormulaSegment[], ranges: [] as ColoredFormulaRange[] };
    }
    return parseColoredFormula(draftValue);
  }, [draftValue, editing]);

  // Phân tích hàm đang mở ngoặc (hỗ trợ cả hàm lồng nhau) để hiện ScreenTip & bôi đậm đúng tham số hiện tại
  const activeFuncHint = useMemo(() => {
    if (
      !editing ||
      paramHintDismissed ||
      acSuggestions.length > 0 ||
      !draftValue.trim().startsWith("=")
    ) {
      return null;
    }
    const expr = draftValue.slice(1);
    const stack: Array<{ fnName: string | null; argIndex: number }> = [];
    let inQuotes = false;

    for (let i = 0; i < expr.length; i++) {
      const ch = expr[i]!;
      if (ch === '"') {
        inQuotes = !inQuotes;
        continue;
      }
      if (inQuotes) continue;
      if (ch === "(") {
        const before = expr.slice(0, i);
        const fnMatch = before.match(/([A-Za-z][A-Za-z0-9.]*)\s*$/);
        stack.push({
          fnName: fnMatch?.[1] ? fnMatch[1].toUpperCase() : null,
          argIndex: 0,
        });
      } else if (ch === ")" && stack.length > 0) {
        stack.pop();
      } else if ((ch === "," || ch === ";") && stack.length > 0) {
        stack[stack.length - 1]!.argIndex++;
      }
    }

    for (let i = stack.length - 1; i >= 0; i--) {
      const top = stack[i]!;
      if (!top.fnName) continue;
      const doc = EXCEL_FUNCTION_CATALOG.find((f) => f.name === top.fnName);
      if (!doc) continue;
      const innerMatch = doc.syntax.match(/\((.*)\)/);
      const inner = innerMatch?.[1]?.trim() ?? "";
      const params = inner
        ? inner.split(",").map((p) => p.trim())
        : [];
      return { doc, params, argIndex: top.argIndex };
    }
    return null;
  }, [acSuggestions.length, draftValue, editing, paramHintDismissed]);

  useEffect(() => {
    setAcIndex(0);
    setAcDismissed(false);
  }, [acToken]);

  useEffect(() => {
    if (!editing) setParamHintDismissed(false);
  }, [editing, sel.c1, sel.r1]);

  useEffect(() => {
    if (acSuggestions.length === 0 && !activeFuncHint) {
      setAcPos(null);
      return;
    }
    const anchor =
      document.activeElement === formulaBarInputRef.current
        ? formulaBarInputRef.current
        : inlineInputRef.current ?? formulaBarInputRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    setAcPos({
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 440)),
      top: Math.min(rect.bottom + 3, window.innerHeight - 260),
    });
  }, [acSuggestions.length, activeFuncHint, sel.c1, sel.r1, draftValue]);

  const applyAutocomplete = useCallback(
    (fnName: string) => {
      if (!acToken) return;
      const nextDraft =
        draftValue.slice(0, draftValue.length - acToken.length) + `${fnName}(`;
      setDraftValue(nextDraft);
      setAcDismissed(true);
      requestAnimationFrame(() => {
        const targetInput =
          document.activeElement === formulaBarInputRef.current
            ? formulaBarInputRef.current
            : inlineInputRef.current ?? formulaBarInputRef.current;
        if (targetInput) {
          targetInput.focus();
          const len = targetInput.value.length;
          targetInput.setSelectionRange(len, len);
        }
      });
    },
    [acToken, draftValue]
  );

  const handleF4Toggle = useCallback(
    (inputEl: HTMLInputElement | null) => {
      const cursor = inputEl?.selectionStart ?? draftValue.length;
      const res = toggleF4AtCursor(draftValue, cursor);
      if (!res) return;
      setDraftValue(res.nextDraft);
      if (formulaPickRef.current) {
        formulaPickRef.current.lastRef = res.nextDraft.slice(
          formulaPickRef.current.baseDraft.length
        );
      }
      requestAnimationFrame(() => {
        if (inputEl) {
          inputEl.focus();
          inputEl.setSelectionRange(res.nextCursor, res.nextCursor);
        }
      });
    },
    [draftValue]
  );

  const handleGridKeyDown = (e: React.KeyboardEvent) => {
    if (!activeSheet) return;
    if (editing) {
      if (e.key === "F4" && draftValue.trim().startsWith("=")) {
        e.preventDefault();
        handleF4Toggle(inlineInputRef.current);
        return;
      }

      // Điều hướng danh sách gợi ý hàm (Formula AutoComplete)
      if (acSuggestions.length > 0) {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setAcIndex((i) => (i + 1) % acSuggestions.length);
          return;
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          setAcIndex((i) => (i - 1 + acSuggestions.length) % acSuggestions.length);
          return;
        }
        if (e.key === "Tab") {
          e.preventDefault();
          const picked = acSuggestions[safeAcIndex];
          if (picked) applyAutocomplete(picked.name);
          return;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          setAcDismissed(true);
          return;
        }
      }

      if (e.key === "Enter") {
        e.preventDefault();
        skipNextBlurRef.current = true;
        commitDraft(draftValue);
        moveSelection(e.shiftKey ? -1 : 1, 0);
      } else if (e.key === "Tab") {
        e.preventDefault();
        skipNextBlurRef.current = true;
        commitDraft(draftValue);
        moveSelection(0, e.shiftKey ? -1 : 1);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        skipNextBlurRef.current = true;
        commitDraft(draftValue);
        moveSelection(1, 0);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        skipNextBlurRef.current = true;
        commitDraft(draftValue);
        moveSelection(-1, 0);
      } else if (
        (e.key === "ArrowRight" || e.key === "ArrowLeft") &&
        editModeRef.current === "type"
      ) {
        e.preventDefault();
        skipNextBlurRef.current = true;
        commitDraft(draftValue);
        moveSelection(0, e.key === "ArrowRight" ? 1 : -1);
      } else if (e.key === "Escape") {
        e.preventDefault();
        skipNextBlurRef.current = true;
        formulaPickRef.current = null;
        setFormulaPickRange(null);
        setEditing(false);
        setDraftValue(activeCell?.raw ?? "");
        requestAnimationFrame(() => gridRef.current?.focus());
      }
      return;
    }

    const mod = e.ctrlKey || e.metaKey;
    if (mod && (e.key === "`" || e.key === "~")) {
      e.preventDefault();
      setShowFormulas((v) => !v);
      return;
    }
    if (e.altKey && e.key === "=") {
      e.preventDefault();
      handleAutoSum();
      return;
    }
    if (mod && e.key.toLowerCase() === "c") {
      e.preventDefault();
      handleCopy();
      return;
    }
    if (mod && e.key.toLowerCase() === "v") {
      e.preventDefault();
      handlePaste();
      return;
    }
    if (mod && e.key.toLowerCase() === "s") {
      e.preventDefault();
      if (workbook) persistWorkbook(workbook);
      return;
    }

    if (e.key === "ArrowDown" || e.key === "Enter") {
      e.preventDefault();
      moveSelection(e.key === "Enter" && e.shiftKey ? -1 : 1, 0);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveSelection(-1, 0);
    } else if (e.key === "ArrowRight" || e.key === "Tab") {
      e.preventDefault();
      moveSelection(0, e.key === "Tab" && e.shiftKey ? -1 : 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      moveSelection(0, -1);
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      handleClearSelection();
    } else if (e.key === "F2") {
      e.preventDefault();
      if (!readOnly) {
        editModeRef.current = "edit";
        setEditing(true);
      }
    } else if (e.key.length === 1 && !mod && !e.altKey) {
      e.preventDefault();
      if (readOnly) {
        showToast(isVi ? "Trang tính đang khóa chỉ đọc." : "Sheet is read-only.");
        return;
      }
      editModeRef.current = "type";
      setEditing(true);
      setDraftValue(e.key);
    }
  };

  /** Thực thi điền dữ liệu/công thức từ vùng nguồn sang vùng đích (Fill Handle kéo hoặc nháy đúp). */
  const applyAutoFill = useCallback(
    (
      src: { minR: number; maxR: number; minC: number; maxC: number },
      dst: { r1: number; c1: number; r2: number; c2: number }
    ) => {
      const dstMinR = Math.min(dst.r1, dst.r2);
      const dstMaxR = Math.max(dst.r1, dst.r2);
      const dstMinC = Math.min(dst.c1, dst.c2);
      const dstMaxC = Math.max(dst.c1, dst.c2);
      const srcRows = src.maxR - src.minR + 1;
      const srcCols = src.maxC - src.minC + 1;

      updateActiveSheet((sh) => {
        const nextCells = { ...sh.cells };

        for (let r = dstMinR; r <= dstMaxR; r++) {
          for (let c = dstMinC; c <= dstMaxC; c++) {
            // Bỏ qua vùng nguồn đã có sẵn
            if (
              r >= src.minR &&
              r <= src.maxR &&
              c >= src.minC &&
              c <= src.maxC
            ) {
              continue;
            }

            // Kiểm tra điền dãy số theo chiều dọc (khi chọn >= 2 ô số liên tiếp cùng cột)
            if (srcRows >= 2 && c >= src.minC && c <= src.maxC) {
              const v0 = Number(sh.cells[cellKey(src.minR, c)]?.raw ?? "");
              const v1 = Number(sh.cells[cellKey(src.minR + 1, c)]?.raw ?? "");
              const allNumeric =
                Number.isFinite(v0) &&
                Number.isFinite(v1) &&
                (sh.cells[cellKey(src.minR, c)]?.raw ?? "").trim() !== "" &&
                !(sh.cells[cellKey(src.minR, c)]?.raw ?? "").trim().startsWith("=");
              if (allNumeric) {
                const step = v1 - v0;
                const val = Number((v0 + (r - src.minR) * step).toFixed(6));
                const baseStyle = sh.cells[cellKey(src.minR, c)]?.style;
                nextCells[cellKey(r, c)] = { raw: String(val), style: baseStyle };
                continue;
              }
            }

            // Ánh xạ ô nguồn tương ứng (xoay vòng nếu vùng nguồn nhiều ô)
            const offsetR = ((r - src.minR) % srcRows + srcRows) % srcRows;
            const offsetC = ((c - src.minC) % srcCols + srcCols) % srcCols;
            const srcR = src.minR + offsetR;
            const srcC = src.minC + offsetC;
            const srcCell = sh.cells[cellKey(srcR, srcC)];
            if (!srcCell) continue;

            const dr = r - srcR;
            const dc = c - srcC;
            const nextRaw = srcCell.raw.trim().startsWith("=")
              ? shiftFormulaReferences(srcCell.raw, dr, dc, sh.rows, sh.cols)
              : srcCell.raw;

            nextCells[cellKey(r, c)] = {
              raw: nextRaw,
              style: srcCell.style ? { ...srcCell.style } : undefined,
            };
          }
        }
        return { ...sh, cells: nextCells };
      });

      setSel({ r1: dstMinR, c1: dstMinC, r2: dstMaxR, c2: dstMaxC });
    },
    [updateActiveSheet]
  );

  /** Nháy đúp chấm vuông Fill Handle: tự động copy công thức xuống hết các dòng có dữ liệu ở cột liền kề. */
  const handleFillHandleDoubleClick = useCallback(() => {
    if (!activeSheet || readOnly) return;
    const neighborCols = [minC - 1, maxC + 1].filter(
      (col) => col >= 0 && col < activeSheet.cols
    );
    let lastRow = maxR;
    for (const col of neighborCols) {
      let r = maxR + 1;
      while (
        r < activeSheet.rows &&
        (activeSheet.cells[cellKey(r, col)]?.raw ?? "").trim() !== ""
      ) {
        r++;
      }
      if (r - 1 > lastRow) {
        lastRow = r - 1;
        break;
      }
    }
    if (lastRow <= maxR) {
      showToast(
        isVi
          ? "Không tìm thấy thêm dòng dữ liệu ở cột liền kề để điền tự động."
          : "No adjacent data rows below to auto-fill."
      );
      return;
    }
    applyAutoFill(
      { minR, maxR, minC, maxC },
      { r1: minR, c1: minC, r2: lastRow, c2: maxC }
    );
    showToast(
      isVi
        ? `Đã tự động điền công thức xuống đến hàng ${lastRow + 1}.`
        : `Auto-filled down to row ${lastRow + 1}.`
    );
  }, [activeSheet, applyAutoFill, isVi, maxC, maxR, minC, minR, readOnly, showToast]);

  useEffect(() => {
    const onUp = () => {
      draggingRef.current = false;
      if (formulaPickRef.current) {
        formulaPickRef.current.dragging = false;
      }
      if (fillDragRef.current) {
        const src = fillDragRef.current;
        const dst = fillTargetRef.current;
        fillDragRef.current = null;
        fillTargetRef.current = null;
        setFillTargetRange(null);
        if (dst) {
          applyAutoFill(
            {
              minR: src.srcMinR,
              maxR: src.srcMaxR,
              minC: src.srcMinC,
              maxC: src.srcMaxC,
            },
            dst
          );
        }
      }
    };
    window.addEventListener("mouseup", onUp);
    return () => window.removeEventListener("mouseup", onUp);
  }, [applyAutoFill]);

  // Tự động nạp các phông chữ Việt hóa đang dùng trong trang tính hiện tại
  useEffect(() => {
    if (!activeSheet) return;
    const seen = new Set<string>();
    Object.values(activeSheet.cells).forEach((cell) => {
      const ff = cell.style?.fontFamily;
      if (ff && !seen.has(ff)) {
        seen.add(ff);
        void ensureVietFontLoaded(ff);
      }
    });
  }, [activeSheet]);

  // Tự động focus vào lưới bảng tính ngay khi mở sổ tính mới hoặc chuyển Sheet
  useEffect(() => {
    if (view !== "editor" || !activeSheet) return;
    const raf = requestAnimationFrame(() => {
      gridRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [activeSheet, view]);

  // Nếu focus đang ở body hoặc nút Ribbon (không phải input/modal), tự động nhận phím gõ trực tiếp vào ô đang chọn
  useEffect(() => {
    if (view !== "editor" || !activeSheet || editing) return;
    const anyModalOpen =
      showInsertFn ||
      Boolean(auditTab) ||
      showGoalSeek ||
      Boolean(chartType) ||
      showPivot ||
      showShortcuts;
    if (anyModalOpen) return;

    const onWinKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target === gridRef.current ||
          gridRef.current?.contains(target) ||
          target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (
        e.key === "ArrowDown" ||
        e.key === "ArrowUp" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight" ||
        e.key === "Enter" ||
        e.key === "Tab"
      ) {
        e.preventDefault();
        gridRef.current?.focus();
        if (e.key === "ArrowDown" || e.key === "Enter") moveSelection(1, 0);
        else if (e.key === "ArrowUp") moveSelection(-1, 0);
        else if (e.key === "ArrowRight" || e.key === "Tab") moveSelection(0, 1);
        else if (e.key === "ArrowLeft") moveSelection(0, -1);
      } else if (e.key.length === 1 && !mod && !e.altKey) {
        e.preventDefault();
        if (readOnly) {
          showToast(
            isVi ? "Trang tính đang khóa chỉ đọc." : "Sheet is read-only."
          );
          return;
        }
        editModeRef.current = "type";
        setAcDismissed(false);
        setEditing(true);
        setDraftValue(e.key);
      }
    };

    window.addEventListener("keydown", onWinKeyDown);
    return () => window.removeEventListener("keydown", onWinKeyDown);
  }, [
    activeSheet,
    auditTab,
    chartType,
    editing,
    isVi,
    moveSelection,
    readOnly,
    showGoalSeek,
    showInsertFn,
    showPivot,
    showShortcuts,
    showToast,
    view,
  ]);

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#f3f2f1] font-sans text-[#242424]">
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.json,.txt"
        className="hidden"
        onChange={handleImportFileChange}
      />

      {view === "backstage" || !workbook || !activeSheet ? (
        <ExcelBackstage
          workbooks={workbooks}
          hasCurrent={Boolean(workbook)}
          currentTitle={workbook?.title}
          lang={lang}
          onToggleLang={() => setLang((l) => (l === "vi" ? "en" : "vi"))}
          onNew={handleNew}
          onOpen={handleOpen}
          onImportFile={() => fileInputRef.current?.click()}
          onSave={() => workbook && persistWorkbook(workbook)}
          onExportCsv={handleExportCsv}
          onExportJson={handleExportJson}
          onPrint={() => window.print()}
          onClose={() => workbook && setView("editor")}
        />
      ) : (
        <>
          {/* 1. Thanh tiêu đề chuẩn Excel 2024 */}
          <header className="flex h-10 shrink-0 items-center gap-2 border-b border-[#e0e0e0] bg-[#f3f2f1] px-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setView("backstage")}
                className="flex h-6 w-6 items-center justify-center rounded bg-[#107c41] text-xs font-black text-white hover:bg-[#0b5e31]"
                title="Trang chủ ExcelSheets 365"
              >
                X
              </button>
              <span className="flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-[#107c41]">
                <span
                  className={
                    "h-2 w-2 rounded-full " +
                    (saveStatus === "saving"
                      ? "animate-pulse bg-amber-500"
                      : "bg-[#107c41]")
                  }
                />
                {saveStatus === "saving"
                  ? isVi
                    ? "Đang lưu..."
                    : "Saving..."
                  : isVi
                    ? "Đã lưu"
                    : "Saved"}
              </span>

              {readOnly && (
                <span className="flex items-center gap-1 rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-700">
                  <Lock className="h-3 w-3" />
                  {isVi ? "Chỉ đọc" : "Read-only"}
                </span>
              )}

              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => persistWorkbook(workbook)}
                  title={isVi ? "Lưu (Ctrl+S)" : "Save"}
                  className="rounded p-1 text-slate-600 hover:bg-slate-200"
                >
                  <Save className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const prev = undoStackRef.current.pop();
                    if (!prev) return;
                    redoStackRef.current.push(activeSheet.cells);
                    updateActiveSheet((sh) => ({ ...sh, cells: prev }), false);
                  }}
                  title={isVi ? "Hoàn tác" : "Undo"}
                  className="rounded p-1 text-slate-600 hover:bg-slate-200"
                >
                  <Undo className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = redoStackRef.current.pop();
                    if (!next) return;
                    undoStackRef.current.push(activeSheet.cells);
                    updateActiveSheet((sh) => ({ ...sh, cells: next }), false);
                  }}
                  title={isVi ? "Làm lại" : "Redo"}
                  className="rounded p-1 text-slate-600 hover:bg-slate-200"
                >
                  <Redo className="h-4 w-4" />
                </button>
              </div>

              <input
                value={workbook.title}
                onChange={(e) =>
                  persistWorkbook({ ...workbook, title: e.target.value })
                }
                aria-label="Tên sổ tính"
                className="h-7 w-40 rounded border border-transparent bg-transparent px-2 text-sm font-semibold hover:border-slate-300 focus:border-[#107c41] focus:bg-white focus:outline-none sm:w-52"
              />
            </div>

            <div className="mx-auto hidden max-w-md flex-1 items-center gap-2 rounded-md border border-slate-300 bg-white px-2.5 py-1 md:flex">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isVi ? "Tìm kiếm giá trị trong bảng tính..." : "Search in sheet..."
                }
                className="w-full bg-transparent text-xs outline-none"
              />
            </div>

            <div className="ml-auto flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLang((l) => (l === "vi" ? "en" : "vi"))}
                className="flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Languages className="h-3.5 w-3.5 text-[#107c41]" />
                {lang.toUpperCase()}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="hidden items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 sm:flex"
              >
                <Download className="h-3.5 w-3.5 text-[#107c41]" />
                CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard
                    ?.writeText(window.location.href)
                    .catch(() => undefined);
                  showToast(
                    isVi ? "Đã sao chép liên kết ExcelSheets 365!" : "Link copied!"
                  );
                }}
                className="flex items-center gap-1 rounded-md bg-[#107c41] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0b5e31]"
              >
                <Share2 className="h-3.5 w-3.5" />
                {isVi ? "Chia sẻ" : "Share"}
              </button>
            </div>
          </header>

          {/* 2. Thanh Tab & Ribbon */}
          <div className="flex h-9 shrink-0 items-center gap-4 overflow-x-auto border-b border-[#e0e0e0] bg-[#f3f2f1] px-4 text-sm">
            <button
              type="button"
              onClick={() => setView("backstage")}
              className="whitespace-nowrap rounded px-2 py-0.5 font-semibold text-[#107c41] hover:bg-emerald-50"
            >
              {isVi ? "Tệp" : "File"}
            </button>
            {EXCEL_TABS.map((tItem) => (
              <button
                key={tItem.id}
                type="button"
                onClick={() => {
                  setTab(tItem.id);
                  if (ribbonCollapsed) setRibbonCollapsed(false);
                }}
                onDoubleClick={() => setRibbonCollapsed((v) => !v)}
                className={
                  "whitespace-nowrap px-1 py-1 " +
                  (tab === tItem.id && !ribbonCollapsed
                    ? "border-b-2 border-[#107c41] font-semibold text-[#107c41]"
                    : "text-slate-700 hover:bg-slate-200")
                }
              >
                {isVi ? tItem.vi : tItem.en}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setRibbonCollapsed((v) => !v)}
              title={ribbonCollapsed ? "Mở Ribbon" : "Rút gọn Ribbon"}
              className="ml-auto flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-600 hover:bg-slate-200"
            >
              {ribbonCollapsed ? (
                <ChevronDown className="h-4 w-4" />
              ) : (
                <ChevronUp className="h-4 w-4" />
              )}
            </button>
          </div>

          {!ribbonCollapsed && (
            <div className="mx-2 mb-1.5 min-h-[104px] shrink-0 overflow-x-auto overflow-y-hidden rounded-lg border border-[#e5e5e5] bg-white px-2.5 py-1 shadow-2xs">
              <ExcelRibbon
                tab={tab}
                lang={lang}
                activeStyle={activeStyle}
                onPatchStyle={handlePatchStyle}
                onCopy={handleCopy}
                onCut={() => {
                  handleCopy();
                  handleClearSelection();
                }}
                onPaste={handlePaste}
                onClearSelection={handleClearSelection}
                onAutoSum={handleAutoSum}
                onInsertFormula={(fn) => {
                  setEditing(true);
                  setDraftValue(fn);
                }}
                onOpenInsertFn={() => setShowInsertFn(true)}
                onSortCol={handleSortCol}
                onRemoveDuplicates={handleRemoveDuplicates}
                onAddRowAbove={() => handleInsertRows("above")}
                onAddRowBelow={() => handleInsertRows("below")}
                onAddColLeft={() => handleInsertCols("left")}
                onAddColRight={() => handleInsertCols("right")}
                onDeleteRow={handleDeleteRows}
                onDeleteCol={handleDeleteCols}
                onOpenInsertCells={() => setCellShiftModal("insert")}
                onOpenDeleteCells={() => setCellShiftModal("delete")}
                onInsertSheet={handleInsertSheet}
                onDeleteSheet={handleDeleteSheet}
                onRenameSheet={handleRenameActiveSheet}
                onFormatAsTable={handleFormatAsTable}
                onConditionalHighlight={handleConditionalHighlight}
                onOpenChart={(t) => setChartType(t)}
                onOpenPivot={() => setShowPivot(true)}
                onOpenGoalSeek={() => setShowGoalSeek(true)}
                onOpenAudit={(t) => setAuditTab(t)}
                onTracePrecedents={handleTracePrecedents}
                onTraceDependents={handleTraceDependents}
                onClearArrows={() => {
                  setTracePrecedents(new Set());
                  setTraceDependents(new Set());
                }}
                showFormulas={showFormulas}
                onToggleShowFormulas={() => setShowFormulas((v) => !v)}
                onAddWatch={handleAddWatch}
                showWatchWindow={showWatchWindow}
                onToggleWatchWindow={() => setShowWatchWindow((v) => !v)}
                onAddNote={handleAddNote}
                readOnly={readOnly}
                onToggleReadOnly={() => setReadOnly((v) => !v)}
                onToggleLang={() => setLang((l) => (l === "vi" ? "en" : "vi"))}
                showGridlines={showGridlines}
                onToggleGridlines={() => setShowGridlines((v) => !v)}
                showFormulaBar={showFormulaBar}
                onToggleFormulaBar={() => setShowFormulaBar((v) => !v)}
                showHeaders={showHeaders}
                onToggleHeaders={() => setShowHeaders((v) => !v)}
                freezeTopRow={freezeTopRow}
                onToggleFreezeTopRow={() => setFreezeTopRow((v) => !v)}
                pageOrientation={pageOrientation}
                onToggleOrientation={() =>
                  setPageOrientation((o) =>
                    o === "portrait" ? "landscape" : "portrait"
                  )
                }
                paperSize={paperSize}
                onTogglePaperSize={() =>
                  setPaperSize((p) => (p === "A4" ? "Letter" : "A4"))
                }
                onZoom={(d) => setZoom((z) => Math.min(200, Math.max(60, z + d)))}
                onResetZoom={() => setZoom(100)}
                onExportCsv={handleExportCsv}
                onExportJson={handleExportJson}
                onPrint={() => window.print()}
                onFocusSearch={() => searchInputRef.current?.focus()}
                onOpenShortcuts={() => setShowShortcuts(true)}
              />
            </div>
          )}

          {/* 3. Thanh Công thức (Formula Bar: A1 | × ✓ fx | input) */}
          {showFormulaBar && (
            <div className="flex h-8 shrink-0 items-center gap-1.5 border-y border-[#d4d4d4] bg-white px-2 text-xs">
              <div className="flex h-6 w-20 items-center justify-center rounded border border-slate-300 bg-slate-50 font-mono font-semibold text-slate-700">
                {rangeLabel}
              </div>
              <div className="flex items-center border-r border-slate-200 pr-1.5 text-slate-500">
                <button
                  type="button"
                  onClick={() => {
                    setEditing(false);
                    setDraftValue(activeCell?.raw ?? "");
                  }}
                  title={isVi ? "Hủy" : "Cancel"}
                  className="rounded p-0.5 hover:bg-slate-100 hover:text-rose-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => commitDraft(draftValue)}
                  title={isVi ? "Xác nhận" : "Enter"}
                  className="rounded p-0.5 hover:bg-slate-100 hover:text-[#107c41]"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setShowInsertFn(true)}
                  title={isVi ? "Mở Thư viện 60+ hàm (fx)" : "Insert Function (fx)"}
                  className="rounded px-1 font-serif text-sm font-bold italic text-[#107c41] hover:bg-emerald-50"
                >
                  fx
                </button>
              </div>
              <div className="relative h-6 flex-1 overflow-hidden">
                {editing && draftValue.trim().startsWith("=") && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre px-1 font-mono text-xs"
                  >
                    {coloredFormula.segments.map((seg, idx) => (
                      <span
                        key={idx}
                        style={seg.color ? { color: seg.color, fontWeight: 600 } : undefined}
                      >
                        {seg.text}
                      </span>
                    ))}
                  </div>
                )}
                <input
                  ref={formulaBarInputRef}
                  value={draftValue}
                  readOnly={readOnly}
                  onFocus={() => {
                    if (!readOnly) setEditing(true);
                  }}
                  onChange={(e) => {
                    setAcDismissed(false);
                    setDraftValue(e.target.value);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "F4" && draftValue.trim().startsWith("=")) {
                      e.preventDefault();
                      handleF4Toggle(formulaBarInputRef.current);
                      return;
                    }
                    if (acSuggestions.length > 0) {
                      if (e.key === "ArrowDown") {
                        e.preventDefault();
                        setAcIndex((i) => (i + 1) % acSuggestions.length);
                        return;
                      }
                      if (e.key === "ArrowUp") {
                        e.preventDefault();
                        setAcIndex(
                          (i) => (i - 1 + acSuggestions.length) % acSuggestions.length
                        );
                        return;
                      }
                      if (e.key === "Tab") {
                        e.preventDefault();
                        const picked = acSuggestions[safeAcIndex];
                        if (picked) applyAutocomplete(picked.name);
                        return;
                      }
                      if (e.key === "Escape") {
                        e.preventDefault();
                        setAcDismissed(true);
                        return;
                      }
                    }
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitDraft(draftValue);
                    } else if (e.key === "Escape") {
                      setEditing(false);
                      setDraftValue(activeCell?.raw ?? "");
                    }
                  }}
                  placeholder={
                    isVi
                      ? "Nhập giá trị hoặc công thức (=SUM(B4:B10), =XLOOKUP(...), =IF(...), =PMT(...)...)"
                      : "Enter value or formula (=SUM(A1:A5)...)"
                  }
                  style={
                    editing && draftValue.trim().startsWith("=")
                      ? { color: "transparent", caretColor: "#111827" }
                      : undefined
                  }
                  className="relative z-10 h-6 w-full bg-transparent px-1 font-mono text-xs outline-none"
                />
              </div>
              {showFormulas && (
                <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                  {isVi ? "Đang hiện công thức (Ctrl+~)" : "Showing Formulas"}
                </span>
              )}
            </div>
          )}

          {/* 4. Lưới bảng tính (Spreadsheet Grid) */}
          <div
            ref={gridRef}
            tabIndex={0}
            onKeyDown={handleGridKeyDown}
            className="relative min-h-0 flex-1 overflow-auto bg-white outline-none"
          >
            {toastMsg && (
              <div className="fixed bottom-12 right-4 z-50 rounded-md bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
                {toastMsg}
              </div>
            )}

            <table
              style={{ zoom: zoom / 100 }}
              className="border-collapse select-none text-[12px]"
            >
              {showHeaders && (
                <thead className="sticky top-0 z-20">
                  <tr>
                    <th
                      onClick={() =>
                        setSel({
                          r1: 0,
                          c1: 0,
                          r2: activeSheet.rows - 1,
                          c2: activeSheet.cols - 1,
                        })
                      }
                      className="sticky left-0 z-30 h-6 w-10 cursor-pointer border border-[#d4d4d4] bg-[#f3f2f1] text-center text-[10px] text-slate-400 hover:bg-emerald-50"
                      title={isVi ? "Chọn toàn bộ trang tính" : "Select All"}
                    >
                      ◢
                    </th>
                    {Array.from({ length: activeSheet.cols }).map((_, ci) => {
                      const colSelected = ci >= minC && ci <= maxC;
                      return (
                        <th
                          key={ci}
                          onClick={() =>
                            setSel({
                              r1: 0,
                              c1: ci,
                              r2: activeSheet.rows - 1,
                              c2: ci,
                            })
                          }
                          className={
                            "h-6 min-w-[92px] cursor-pointer border border-[#d4d4d4] text-center text-[11px] font-medium " +
                            (colSelected
                              ? "border-b-2 border-b-[#107c41] bg-[#d9ece2] font-semibold text-[#107c41]"
                              : "bg-[#f3f2f1] text-slate-600 hover:bg-slate-200")
                          }
                        >
                          {EXCEL_COLS[ci]}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
              )}
              <tbody>
                {Array.from({ length: activeSheet.rows }).map((_, ri) => {
                  const rowSelected = ri >= minR && ri <= maxR;
                  const isFrozenRow = freezeTopRow && ri === 0;
                  return (
                    <tr
                      key={ri}
                      className={
                        isFrozenRow
                          ? "sticky top-6 z-15 shadow-[0_2px_0_#107c41]"
                          : undefined
                      }
                    >
                      {showHeaders && (
                        <td
                          onClick={() =>
                            setSel({
                              r1: ri,
                              c1: 0,
                              r2: ri,
                              c2: activeSheet.cols - 1,
                            })
                          }
                          className={
                            "sticky left-0 z-10 h-6 w-10 cursor-pointer border border-[#d4d4d4] text-center text-[11px] " +
                            (rowSelected
                              ? "border-r-2 border-r-[#107c41] bg-[#d9ece2] font-semibold text-[#107c41]"
                              : "bg-[#f3f2f1] text-slate-600 hover:bg-slate-200")
                          }
                        >
                          {ri + 1}
                        </td>
                      )}
                      {Array.from({ length: activeSheet.cols }).map((__, ci) => {
                        const k = cellKey(ri, ci);
                        const cell = activeSheet.cells[k];
                        const isPrimary = ri === sel.r1 && ci === sel.c1;
                        const isInRange =
                          ri >= minR && ri <= maxR && ci >= minC && ci <= maxC;
                        const evaluated = cell
                          ? evaluateCell(
                              cell.raw,
                              activeSheet.cells,
                              new Set([k]),
                              { r: ri, c: ci }
                            )
                          : "";
                        const hasError = isExcelError(evaluated);
                        const displayVal = showFormulas
                          ? (cell?.raw ?? "")
                          : formatCellValue(evaluated, cell?.style);
                        const isMatch =
                          Boolean(searchQuery.trim()) &&
                          displayVal
                            .toLowerCase()
                            .includes(searchQuery.trim().toLowerCase());
                        const isPrecedent = tracePrecedents.has(k);
                        const isDependent = traceDependents.has(k);
                        const matchedFormulaRef = coloredFormula.ranges.find(
                          (rg) =>
                            ri >= rg.r1 && ri <= rg.r2 && ci >= rg.c1 && ci <= rg.c2
                        );
                        const isFormulaPicked =
                          !matchedFormulaRef &&
                          Boolean(formulaPickRange) &&
                          ri >= Math.min(formulaPickRange!.r1, formulaPickRange!.r2) &&
                          ri <= Math.max(formulaPickRange!.r1, formulaPickRange!.r2) &&
                          ci >= Math.min(formulaPickRange!.c1, formulaPickRange!.c2) &&
                          ci <= Math.max(formulaPickRange!.c1, formulaPickRange!.c2);
                        const isFillPreview =
                          Boolean(fillTargetRange) &&
                          ri >= Math.min(fillTargetRange!.r1, fillTargetRange!.r2) &&
                          ri <= Math.max(fillTargetRange!.r1, fillTargetRange!.r2) &&
                          ci >= Math.min(fillTargetRange!.c1, fillTargetRange!.c2) &&
                          ci <= Math.max(fillTargetRange!.c1, fillTargetRange!.c2);
                        const isFillCorner = ri === maxR && ci === maxC && !editing;

                        return (
                          <td
                            key={ci}
                            title={
                              cell?.note
                                ? `Ghi chú: ${cell.note}`
                                : hasError
                                  ? `Lỗi công thức: ${evaluated}`
                                  : undefined
                            }
                            onMouseDown={(e) => {
                              if (e.button !== 0) return;

                              // Chế độ Point-and-Click công thức chuẩn Excel: đang gõ "=" rồi bấm chọn ô/kéo vùng
                              if (
                                editing &&
                                draftValue.trim().startsWith("=") &&
                                (sel.r1 !== ri || sel.c1 !== ci)
                              ) {
                                const prevPick = formulaPickRef.current;
                                const canReplacePrev =
                                  Boolean(prevPick) &&
                                  draftValue === `${prevPick!.baseDraft}${prevPick!.lastRef}`;
                                const readyForRef = /[=+\-*/^(,;&<>]\s*$/.test(draftValue);

                                if (canReplacePrev || readyForRef) {
                                  e.preventDefault();
                                  const refStr = cellAddr(ri, ci);
                                  const baseDraft = canReplacePrev
                                    ? prevPick!.baseDraft
                                    : draftValue;
                                  formulaPickRef.current = {
                                    dragging: true,
                                    startR: ri,
                                    startC: ci,
                                    baseDraft,
                                    lastRef: refStr,
                                  };
                                  setFormulaPickRange({ r1: ri, c1: ci, r2: ri, c2: ci });
                                  setDraftValue(`${baseDraft}${refStr}`);
                                  requestAnimationFrame(() => {
                                    const inp = inlineInputRef.current;
                                    if (inp) {
                                      inp.focus();
                                      const len = inp.value.length;
                                      inp.setSelectionRange(len, len);
                                    }
                                  });
                                  return;
                                }
                              }

                              if (editing && (sel.r1 !== ri || sel.c1 !== ci)) {
                                skipNextBlurRef.current = true;
                                commitDraft(draftValue);
                              }
                              draggingRef.current = true;
                              setSel({ r1: ri, c1: ci, r2: ri, c2: ci });
                              if (!editing || sel.r1 !== ri || sel.c1 !== ci) {
                                gridRef.current?.focus();
                              }
                            }}
                            onMouseEnter={() => {
                              if (fillDragRef.current) {
                                const { srcMinR, srcMaxR, srcMinC, srcMaxC } =
                                  fillDragRef.current;
                                const dRow = Math.max(
                                  0,
                                  ri - srcMaxR,
                                  srcMinR - ri
                                );
                                const dCol = Math.max(
                                  0,
                                  ci - srcMaxC,
                                  srcMinC - ci
                                );
                                const nextTarget: SelRange =
                                  dRow >= dCol
                                    ? {
                                        r1: Math.min(srcMinR, ri),
                                        c1: srcMinC,
                                        r2: Math.max(srcMaxR, ri),
                                        c2: srcMaxC,
                                      }
                                    : {
                                        r1: srcMinR,
                                        c1: Math.min(srcMinC, ci),
                                        r2: srcMaxR,
                                        c2: Math.max(srcMaxC, ci),
                                      };
                                fillTargetRef.current = nextTarget;
                                setFillTargetRange(nextTarget);
                                return;
                              }
                              if (formulaPickRef.current?.dragging) {
                                const { startR, startC, baseDraft } = formulaPickRef.current;
                                const rA = Math.min(startR, ri);
                                const rB = Math.max(startR, ri);
                                const cA = Math.min(startC, ci);
                                const cB = Math.max(startC, ci);
                                const refStr =
                                  rA === rB && cA === cB
                                    ? cellAddr(rA, cA)
                                    : `${cellAddr(rA, cA)}:${cellAddr(rB, cB)}`;
                                formulaPickRef.current.lastRef = refStr;
                                setFormulaPickRange({ r1: rA, c1: cA, r2: rB, c2: cB });
                                setDraftValue(`${baseDraft}${refStr}`);
                                return;
                              }
                              if (!draggingRef.current) return;
                              setSel((s) => ({ ...s, r2: ri, c2: ci }));
                            }}
                            onDoubleClick={() => {
                              setSel({ r1: ri, c1: ci, r2: ri, c2: ci });
                              setDraftValue(cell?.raw ?? "");
                              if (!readOnly) {
                                editModeRef.current = "edit";
                                setEditing(true);
                              }
                            }}
                            style={{
                              fontFamily: showFormulas
                                ? "monospace"
                                : cell?.style?.fontFamily,
                              fontSize: cell?.style?.fontSize
                                ? `${cell.style.fontSize}pt`
                                : undefined,
                              fontWeight: cell?.style?.bold ? 700 : undefined,
                              fontStyle: cell?.style?.italic ? "italic" : undefined,
                              textDecoration: cell?.style?.underline
                                ? "underline"
                                : undefined,
                              color: hasError
                                ? "#b91c1c"
                                : cell?.style?.color,
                              backgroundColor: matchedFormulaRef
                                ? matchedFormulaRef.bg
                                : isMatch
                                  ? "#fef08a"
                                  : isInRange && !isPrimary
                                    ? "#e6f4ec"
                                    : cell?.style?.bgColor ??
                                      (isFrozenRow ? "#f8fafc" : undefined),
                              borderTop:
                                matchedFormulaRef && ri === matchedFormulaRef.r1
                                  ? `2px solid ${matchedFormulaRef.border}`
                                  : undefined,
                              borderBottom:
                                matchedFormulaRef && ri === matchedFormulaRef.r2
                                  ? `2px solid ${matchedFormulaRef.border}`
                                  : undefined,
                              borderLeft:
                                matchedFormulaRef && ci === matchedFormulaRef.c1
                                  ? `2px solid ${matchedFormulaRef.border}`
                                  : undefined,
                              borderRight:
                                matchedFormulaRef && ci === matchedFormulaRef.c2
                                  ? `2px solid ${matchedFormulaRef.border}`
                                  : undefined,
                              textAlign: cell?.style?.align,
                              whiteSpace: cell?.style?.wrap ? "normal" : "nowrap",
                            }}
                            className={
                              "relative h-6 max-w-[240px] px-1.5 py-0.5 align-middle " +
                              (isFillCorner ? "overflow-visible " : "overflow-hidden ") +
                              (cell?.style?.border
                                ? "border border-slate-600 "
                                : showGridlines
                                  ? "border border-[#e2e8f0] "
                                  : "border border-transparent ") +
                              (isFillPreview
                                ? "outline-2 outline-dashed outline-[#107c41] -outline-offset-2 bg-emerald-50/50 "
                                : isFormulaPicked
                                  ? "ring-2 ring-inset ring-blue-500 bg-blue-50/70 "
                                  : isPrecedent
                                    ? "ring-2 ring-inset ring-blue-500 "
                                    : isDependent
                                      ? "ring-2 ring-inset ring-violet-500 "
                                      : "") +
                              (isPrimary
                                ? "outline-2 outline-[#107c41] -outline-offset-2 z-10"
                                : "")
                            }
                          >
                            {isPrimary && editing ? (
                              <div className="relative h-full w-full bg-white">
                                {draftValue.trim().startsWith("=") && (
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 flex items-center overflow-hidden whitespace-pre font-mono text-[12px]"
                                  >
                                    {coloredFormula.segments.map((seg, idx) => (
                                      <span
                                        key={idx}
                                        style={
                                          seg.color
                                            ? { color: seg.color, fontWeight: 600 }
                                            : undefined
                                        }
                                      >
                                        {seg.text}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                <input
                                  ref={inlineInputRef}
                                  autoFocus
                                  value={draftValue}
                                  onFocus={(e) => {
                                    const len = e.currentTarget.value.length;
                                    e.currentTarget.setSelectionRange(len, len);
                                  }}
                                  onChange={(e) => {
                                    setAcDismissed(false);
                                    setDraftValue(e.target.value);
                                  }}
                                  onBlur={() => {
                                    if (skipNextBlurRef.current) {
                                      skipNextBlurRef.current = false;
                                      return;
                                    }
                                    commitDraft(draftValue, ri, ci);
                                  }}
                                  style={
                                    draftValue.trim().startsWith("=")
                                      ? { color: "transparent", caretColor: "#111827" }
                                      : undefined
                                  }
                                  className={
                                    "relative z-10 h-full w-full bg-transparent text-[12px] outline-none " +
                                    (draftValue.trim().startsWith("=") ? "font-mono" : "")
                                  }
                                />
                              </div>
                            ) : (
                              <span className="block truncate">{displayVal}</span>
                            )}
                            {/* Tam giác xanh lá báo lỗi công thức (Chương 3) */}
                            {hasError && (
                              <span className="pointer-events-none absolute top-0 left-0 h-0 w-0 border-t-[6px] border-r-[6px] border-t-rose-600 border-r-transparent" />
                            )}
                            {/* Tam giác đỏ góc phải trên báo có ghi chú (Note) */}
                            {cell?.note && (
                              <span className="pointer-events-none absolute top-0 right-0 h-0 w-0 border-t-[6px] border-l-[6px] border-t-amber-500 border-l-transparent" />
                            )}
                            {/* Tay nắm điền tự động Fill Handle (kéo dấu + hoặc nháy đúp copy công thức) */}
                            {isFillCorner && (
                              <span
                                title={
                                  isVi
                                    ? "Kéo hoặc nháy đúp để sao chép công thức / điền dãy tự động"
                                    : "Drag or double-click to auto-fill"
                                }
                                onMouseDown={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  if (readOnly) {
                                    showToast(
                                      isVi
                                        ? "Trang tính đang khóa chỉ đọc."
                                        : "Sheet is read-only."
                                    );
                                    return;
                                  }
                                  fillDragRef.current = {
                                    srcMinR: minR,
                                    srcMaxR: maxR,
                                    srcMinC: minC,
                                    srcMaxC: maxC,
                                  };
                                  const initialTarget = {
                                    r1: minR,
                                    c1: minC,
                                    r2: maxR,
                                    c2: maxC,
                                  };
                                  fillTargetRef.current = initialTarget;
                                  setFillTargetRange(initialTarget);
                                }}
                                onDoubleClick={(e) => {
                                  e.stopPropagation();
                                  e.preventDefault();
                                  fillDragRef.current = null;
                                  fillTargetRef.current = null;
                                  setFillTargetRange(null);
                                  handleFillHandleDoubleClick();
                                }}
                                className="absolute -bottom-[3px] -right-[3px] z-20 h-[9px] w-[9px] cursor-crosshair border border-white bg-[#107c41] hover:scale-125"
                              />
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* 4.5. Cửa sổ Theo dõi (Watch Window — Chương 3) */}
          {showWatchWindow && (
            <div className="shrink-0 border-t border-emerald-200 bg-emerald-50/70 px-3 py-1.5 text-xs">
              <div className="mb-1 flex items-center justify-between">
                <div className="flex items-center gap-1.5 font-semibold text-[#107c41]">
                  <Eye className="h-3.5 w-3.5" />
                  <span>
                    {isVi
                      ? `Cửa sổ theo dõi (Watch Window — ${watchList.length} ô)`
                      : `Watch Window (${watchList.length})`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddWatch}
                    className="rounded bg-[#107c41] px-2 py-0.5 text-[11px] font-medium text-white hover:bg-[#0b5e31]"
                  >
                    + {isVi ? `Theo dõi ${cellAddr(sel.r1, sel.c1)}` : `Watch ${cellAddr(sel.r1, sel.c1)}`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowWatchWindow(false)}
                    className="rounded p-0.5 text-slate-500 hover:bg-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              {watchList.length === 0 ? (
                <div className="text-[11px] text-slate-500">
                  {isVi
                    ? "Bấm nút + để ghim ô công thức quan trọng cần theo dõi liên tục."
                    : "Click + to pin cells to monitor."}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {watchList.map((w, idx) => {
                    const sh = workbook.sheets.find((s) => s.id === w.sheetId);
                    const cell = sh?.cells[cellKey(w.r, w.c)];
                    const val =
                      sh && cell
                        ? evaluateCell(cell.raw, sh.cells, new Set([cellKey(w.r, w.c)]), {
                            r: w.r,
                            c: w.c,
                          })
                        : "";
                    return (
                      <div
                        key={`${w.sheetId}-${w.r}-${w.c}-${idx}`}
                        className="flex items-center gap-2 rounded border border-emerald-200 bg-white px-2 py-1 text-[11px]"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (sh) {
                              persistWorkbook({
                                ...workbook,
                                activeSheetId: sh.id,
                              });
                              setSel({ r1: w.r, c1: w.c, r2: w.r, c2: w.c });
                            }
                          }}
                          className="font-mono font-bold text-[#107c41] hover:underline"
                        >
                          {sh?.name}!{cellAddr(w.r, w.c)}
                        </button>
                        <span className="font-mono text-slate-800">
                          {formatCellValue(val, cell?.style) || "(trống)"}
                        </span>
                        {cell?.raw.startsWith("=") && (
                          <code className="text-[10px] text-slate-400">
                            {cell.raw}
                          </code>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setWatchList((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-slate-400 hover:text-rose-600"
                          title="Xóa khỏi Watch Window"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 5. Thanh Sheet dưới đáy (Sheet1 | +) */}
          <div className="flex h-8 shrink-0 items-center gap-1 border-t border-[#d4d4d4] bg-[#f3f2f1] px-3 text-xs">
            {workbook.sheets.map((sh) => {
              const active = sh.id === activeSheet.id;
              return (
                <button
                  key={sh.id}
                  type="button"
                  onClick={() => {
                    persistWorkbook({ ...workbook, activeSheetId: sh.id });
                    setSel({ r1: 0, c1: 0, r2: 0, c2: 0 });
                    setEditing(false);
                    setTracePrecedents(new Set());
                    setTraceDependents(new Set());
                  }}
                  onDoubleClick={() => {
                    const nextName = window.prompt(
                      isVi ? "Đổi tên trang tính:" : "Rename sheet:",
                      sh.name
                    );
                    if (nextName && nextName.trim()) {
                      persistWorkbook({
                        ...workbook,
                        sheets: workbook.sheets.map((s) =>
                          s.id === sh.id ? { ...s, name: nextName.trim() } : s
                        ),
                      });
                    }
                  }}
                  className={
                    "flex h-full items-center border-b-2 px-3 transition " +
                    (active
                      ? "border-[#107c41] bg-white font-semibold text-[#107c41]"
                      : "border-transparent text-slate-600 hover:bg-slate-200")
                  }
                >
                  {sh.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                const nextSh = createBlankSheet(`Sheet${workbook.sheets.length + 1}`);
                persistWorkbook({
                  ...workbook,
                  sheets: [...workbook.sheets, nextSh],
                  activeSheetId: nextSh.id,
                });
              }}
              title={isVi ? "Thêm trang tính mới" : "New sheet"}
              className="ml-1 flex h-6 w-6 items-center justify-center rounded-full text-slate-600 hover:bg-slate-200 hover:text-[#107c41]"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          {/* 6. Thanh trạng thái (Status Bar) */}
          <footer className="flex h-[24px] shrink-0 items-center justify-between border-t border-[#d4d4d4] bg-[#f3f2f1] px-4 text-[11px] text-slate-600">
            <div className="flex items-center gap-4">
              <span className="font-medium text-[#107c41]">
                {editing
                  ? isVi
                    ? "Đang nhập..."
                    : "Enter"
                  : isVi
                    ? "Sẵn sàng"
                    : "Ready"}
              </span>
              <span className="hidden text-slate-500 sm:inline">
                {paperSize} •{" "}
                {pageOrientation === "portrait"
                  ? isVi
                    ? "Khổ dọc"
                    : "Portrait"
                  : isVi
                    ? "Khổ ngang"
                    : "Landscape"}
              </span>
              {selectionStats.count > 1 && (
                <>
                  <span>
                    {isVi ? "Số ô:" : "Count:"}{" "}
                    <strong>{selectionStats.count}</strong>
                  </span>
                  {selectionStats.numericCount > 0 && (
                    <>
                      <span>
                        {isVi ? "Trung bình:" : "Average:"}{" "}
                        <strong>
                          {selectionStats.avg.toLocaleString("vi-VN")}
                        </strong>
                      </span>
                      <span>
                        {isVi ? "Tổng:" : "Sum:"}{" "}
                        <strong>
                          {selectionStats.sum.toLocaleString("vi-VN")}
                        </strong>
                      </span>
                    </>
                  )}
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGridlines((v) => !v)}
                title={isVi ? "Bật/tắt đường lưới" : "Toggle Gridlines"}
                className="rounded p-0.5 hover:bg-slate-200"
              >
                <Grid3X3 className="h-3.5 w-3.5 text-[#107c41]" />
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(60, z - 10))}
                className="rounded p-0.5 hover:bg-slate-200"
              >
                <Minus className="h-3 w-3" />
              </button>
              <input
                type="range"
                min={60}
                max={200}
                step={5}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                aria-label="Zoom"
                className="w-20 accent-[#107c41]"
              />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(200, z + 10))}
                className="rounded p-0.5 hover:bg-slate-200"
              >
                <Plus className="h-3 w-3" />
              </button>
              <span className="w-9 text-right tabular-nums">{zoom}%</span>
            </div>
          </footer>

          {/* 7. Các hộp thoại công cụ chuyên sâu (Lazy render) */}
          {showInsertFn && (
            <InsertFunctionModal
              onInsert={(formula) => {
                setEditing(true);
                setDraftValue(formula);
              }}
              onClose={() => setShowInsertFn(false)}
            />
          )}

          {auditTab && (
            <FormulaAuditModal
              sheet={activeSheet}
              activeR={sel.r1}
              activeC={sel.c1}
              initialTab={auditTab}
              onJumpToCell={(r, c) => setSel({ r1: r, c1: c, r2: r, c2: c })}
              onClose={() => setAuditTab(null)}
            />
          )}

          {showGoalSeek && (
            <GoalSeekModal
              sheet={activeSheet}
              defaultTargetAddr={cellAddr(sel.r1, sel.c1)}
              onApply={handleApplyGoalSeek}
              onClose={() => setShowGoalSeek(false)}
            />
          )}

          {chartType && (
            <ChartModal
              sheet={activeSheet}
              minR={minR}
              maxR={maxR}
              minC={minC}
              maxC={maxC}
              initialType={chartType}
              onClose={() => setChartType(null)}
            />
          )}

          {showPivot && (
            <PivotTableModal
              sheet={activeSheet}
              onCreatePivotSheet={handleCreatePivotSheet}
              onClose={() => setShowPivot(false)}
            />
          )}

          {showShortcuts && (
            <ShortcutsModal onClose={() => setShowShortcuts(false)} />
          )}

          {cellShiftModal && (
            <InsertDeleteCellsModal
              mode={cellShiftModal}
              onConfirm={(action) => handleCellShiftAction(cellShiftModal, action)}
              onClose={() => setCellShiftModal(null)}
            />
          )}

          {/* 8. Menu gợi ý hàm tự động chuẩn Excel 2024 (Formula AutoComplete) */}
          {acSuggestions.length > 0 &&
            acPos &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                style={{
                  position: "fixed",
                  left: acPos.left,
                  top: acPos.top,
                  zIndex: 9200,
                }}
                onMouseDown={(e) => e.preventDefault()}
                className="flex items-start gap-1.5 font-sans"
              >
                <div className="max-h-60 w-48 overflow-y-auto rounded border border-slate-400 bg-white py-0.5 shadow-lg">
                  {acSuggestions.map((fn, idx) => {
                    const active = idx === safeAcIndex;
                    return (
                      <button
                        key={fn.name}
                        type="button"
                        onMouseEnter={() => setAcIndex(idx)}
                        onClick={() => applyAutocomplete(fn.name)}
                        className={
                          "flex w-full items-center gap-2 px-2 py-1 text-left text-[12px] cursor-pointer " +
                          (active
                            ? "bg-[#2563eb] font-semibold text-white"
                            : "text-slate-800 hover:bg-slate-100")
                        }
                      >
                        <span
                          className={
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border font-serif text-[10px] italic " +
                            (active
                              ? "border-white/80 text-white"
                              : "border-slate-400 text-slate-600")
                          }
                        >
                          fx
                        </span>
                        <span className="truncate font-mono">{fn.name}</span>
                      </button>
                    );
                  })}
                </div>
                {acSuggestions[safeAcIndex] && (
                  <div className="max-w-[260px] rounded border border-slate-300 bg-[#f8fafc] px-2.5 py-1.5 text-[11.5px] text-slate-700 shadow-md">
                    <div className="font-mono text-[11px] font-bold text-[#107c41]">
                      {acSuggestions[safeAcIndex]!.syntax}
                    </div>
                    <div className="mt-0.5 leading-snug">
                      {acSuggestions[safeAcIndex]!.desc}
                    </div>
                    <div className="mt-1 text-[10px] text-slate-400">
                      Nhấn Tab hoặc bấm chuột để chèn
                    </div>
                  </div>
                )}
              </div>,
              document.body
            )}
          {/* 9. Hộp hướng dẫn tham số hàm trực tiếp (Function ScreenTip chuẩn Excel / Google Sheets) */}
          {activeFuncHint &&
            acPos &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                style={{
                  position: "fixed",
                  left: acPos.left,
                  top: acPos.top,
                  zIndex: 9200,
                }}
                onMouseDown={(e) => e.preventDefault()}
                className="max-w-[430px] rounded-md border border-emerald-300 bg-white shadow-lg font-sans"
              >
                <div className="flex items-center justify-between gap-2 rounded-t-md bg-emerald-50/90 px-2.5 py-1.5 font-mono text-[12px] text-slate-800">
                  <div className="flex flex-wrap items-center gap-0.5 leading-snug">
                    <span className="font-bold text-[#107c41]">
                      {activeFuncHint.doc.name}
                    </span>
                    <span className="text-slate-500">(</span>
                    {activeFuncHint.params.map((param, idx) => {
                      const isCurrent =
                        idx ===
                        Math.min(
                          activeFuncHint.argIndex,
                          Math.max(0, activeFuncHint.params.length - 1)
                        );
                      return (
                        <span key={`${param}-${idx}`} className="inline-flex items-center">
                          <span
                            className={
                              isCurrent
                                ? "rounded bg-[#107c41] px-1 py-0.5 font-bold text-white"
                                : "px-0.5 text-slate-700"
                            }
                          >
                            {param}
                          </span>
                          {idx < activeFuncHint.params.length - 1 && (
                            <span className="mr-0.5 text-slate-400">,</span>
                          )}
                        </span>
                      );
                    })}
                    <span className="text-slate-500">)</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => setParamHintExpanded((v) => !v)}
                      title={paramHintExpanded ? "Thu gọn mô tả" : "Xem mô tả"}
                      className="rounded p-0.5 text-slate-500 hover:bg-emerald-100 cursor-pointer"
                    >
                      {paramHintExpanded ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setParamHintDismissed(true)}
                      title="Đóng gợi ý"
                      className="rounded p-0.5 text-slate-500 hover:bg-emerald-100 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {paramHintExpanded && (
                  <div className="border-t border-emerald-100 px-2.5 py-1.5 text-[11.5px] text-slate-600">
                    <div>{activeFuncHint.doc.desc}</div>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-500">
                      <span>Ví dụ:</span>
                      <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[#107c41]">
                        {activeFuncHint.doc.sample}
                      </code>
                    </div>
                  </div>
                )}
              </div>,
              document.body
            )}
        </>
      )}
    </div>
  );
}
