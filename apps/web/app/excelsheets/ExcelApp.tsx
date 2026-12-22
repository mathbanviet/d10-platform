"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Grid3X3,
  Languages,
  Minus,
  Plus,
  Redo,
  Save,
  Search,
  Share2,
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
import { evaluateCell, formatCellValue } from "./excelFormula";
import {
  createBlankSheet,
  createWorkbookFromTemplate,
  listWorkbooks,
  loadWorkbook,
  saveWorkbook,
} from "./excelStorage";
import { ExcelBackstage } from "./ExcelBackstage";
import { ExcelRibbon } from "./ExcelRibbon";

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

export function ExcelApp() {
  const [view, setView] = useState<"backstage" | "editor">("backstage");
  const [lang, setLang] = useState<ExcelLang>("vi");
  const [workbooks, setWorkbooks] = useState<WorkbookMeta[]>(() => listWorkbooks());
  const [workbook, setWorkbook] = useState<WorkbookDoc | null>(null);
  const [tab, setTab] = useState<ExcelTabId>("home");
  const [ribbonCollapsed, setRibbonCollapsed] = useState(false);
  const [showGridlines, setShowGridlines] = useState(true);
  const [zoom, setZoom] = useState(100);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving">("saved");

  // Vùng chọn ô & trạng thái đang sửa ô
  const [sel, setSel] = useState<SelRange>({ r1: 0, c1: 0, r2: 0, c2: 0 });
  const [editing, setEditing] = useState(false);
  const [draftValue, setDraftValue] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Undo / Redo nhẹ theo từng thao tác trên active sheet
  const undoStackRef = useRef<Record<string, SheetCell>[]>([]);
  const redoStackRef = useRef<Record<string, SheetCell>[]>([]);
  const draggingRef = useRef(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isVi = lang === "vi";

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
    [activeSheet, persistWorkbook, workbook]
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
      updateActiveSheet((sh) => {
        const k = cellKey(r, c);
        const prev = sh.cells[k];
        const nextCells = { ...sh.cells };
        if (!val && !prev?.style) {
          delete nextCells[k];
        } else {
          nextCells[k] = { raw: val, style: prev?.style };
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
  }, [activeSheet, maxC, maxR, minC, minR]);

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
                nextCells[k] = { raw: val, style: nextCells[k]?.style };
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
    // Tính tổng các ô số phía trên ô hiện tại
    let startR = sel.r1 - 1;
    while (startR >= 0 && (activeSheet.cells[cellKey(startR, sel.c1)]?.raw ?? "").trim() !== "") {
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
        // Sắp xếp các hàng có dữ liệu từ hàng 1 trở đi theo cột đang chọn (giữ hàng 0 làm tiêu đề)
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
        // Giữ nguyên hàng tiêu đề 0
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
    },
    [sel.c1, updateActiveSheet]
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
              bgColor: isHeader ? "#107c41" : (r - minR) % 2 === 1 ? "#f0fdf4" : "#ffffff",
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
        const val = evaluateCell(activeSheet.cells[cellKey(r, c)]?.raw ?? "", activeSheet.cells);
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
        // Nhập CSV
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
  const handleGridKeyDown = (e: React.KeyboardEvent) => {
    if (!activeSheet) return;
    if (editing) {
      if (e.key === "Enter") {
        e.preventDefault();
        commitDraft(draftValue);
        setSel((s) => ({
          r1: Math.min(activeSheet.rows - 1, s.r1 + 1),
          c1: s.c1,
          r2: Math.min(activeSheet.rows - 1, s.r1 + 1),
          c2: s.c1,
        }));
      } else if (e.key === "Escape") {
        setEditing(false);
        setDraftValue(activeCell?.raw ?? "");
      }
      return;
    }

    const mod = e.ctrlKey || e.metaKey;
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
      const nr = Math.min(activeSheet.rows - 1, sel.r1 + 1);
      setSel({ r1: nr, c1: sel.c1, r2: nr, c2: sel.c1 });
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const nr = Math.max(0, sel.r1 - 1);
      setSel({ r1: nr, c1: sel.c1, r2: nr, c2: sel.c1 });
    } else if (e.key === "ArrowRight" || e.key === "Tab") {
      e.preventDefault();
      const nc = Math.min(activeSheet.cols - 1, sel.c1 + 1);
      setSel({ r1: sel.r1, c1: nc, r2: sel.r1, c2: nc });
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const nc = Math.max(0, sel.c1 - 1);
      setSel({ r1: sel.r1, c1: nc, r2: sel.r1, c2: nc });
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      handleClearSelection();
    } else if (e.key === "F2") {
      e.preventDefault();
      setEditing(true);
    } else if (e.key.length === 1 && !mod && !e.altKey) {
      setEditing(true);
      setDraftValue(e.key);
    }
  };

  useEffect(() => {
    const onUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener("mouseup", onUp);
    return () => window.removeEventListener("mouseup", onUp);
  }, []);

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
                    (saveStatus === "saving" ? "animate-pulse bg-amber-500" : "bg-[#107c41]")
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
                placeholder={isVi ? "Tìm kiếm giá trị trong bảng tính..." : "Search in sheet..."}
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
                  navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
                  window.alert(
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
                onSortCol={handleSortCol}
                onAddRow={() =>
                  updateActiveSheet((sh) => ({ ...sh, rows: Math.min(100, sh.rows + 5) }))
                }
                onAddCol={() =>
                  updateActiveSheet((sh) => ({ ...sh, cols: Math.min(26, sh.cols + 1) }))
                }
                onDeleteRow={handleClearSelection}
                onDeleteCol={handleClearSelection}
                onFormatAsTable={handleFormatAsTable}
                onConditionalHighlight={handleConditionalHighlight}
                onToggleGridlines={() => setShowGridlines((v) => !v)}
                showGridlines={showGridlines}
                onZoom={(d) => setZoom((z) => Math.min(200, Math.max(60, z + d)))}
                onResetZoom={() => setZoom(100)}
                onExportCsv={handleExportCsv}
                onExportJson={handleExportJson}
                onPrint={() => window.print()}
                onFocusSearch={() => searchInputRef.current?.focus()}
              />
            </div>
          )}

          {/* 3. Thanh Công thức (Formula Bar: A1 | × ✓ fx | input) */}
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
                onClick={handleAutoSum}
                title={isVi ? "Chèn hàm AutoSum" : "Insert AutoSum"}
                className="rounded px-1 font-serif text-sm font-bold italic text-[#107c41] hover:bg-emerald-50"
              >
                fx
              </button>
            </div>
            <input
              value={draftValue}
              onFocus={() => setEditing(true)}
              onChange={(e) => setDraftValue(e.target.value)}
              onKeyDown={(e) => {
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
                  ? "Nhập giá trị hoặc công thức (=SUM(B4:B10), =AVERAGE(...), =B4*C4...)"
                  : "Enter value or formula (=SUM(A1:A5)...)"
              }
              className="h-6 flex-1 bg-transparent px-1 font-mono text-xs outline-none"
            />
          </div>

          {/* 4. Lưới bảng tính (Spreadsheet Grid) */}
          <div
            tabIndex={0}
            onKeyDown={handleGridKeyDown}
            className="min-h-0 flex-1 overflow-auto bg-white outline-none"
          >
            <table
              style={{ zoom: zoom / 100 }}
              className="border-collapse select-none text-[12px]"
            >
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
              <tbody>
                {Array.from({ length: activeSheet.rows }).map((_, ri) => {
                  const rowSelected = ri >= minR && ri <= maxR;
                  return (
                    <tr key={ri}>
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
                      {Array.from({ length: activeSheet.cols }).map((__, ci) => {
                        const cell = activeSheet.cells[cellKey(ri, ci)];
                        const isPrimary = ri === sel.r1 && ci === sel.c1;
                        const isInRange =
                          ri >= minR && ri <= maxR && ci >= minC && ci <= maxC;
                        const evaluated = cell
                          ? evaluateCell(cell.raw, activeSheet.cells)
                          : "";
                        const formatted = formatCellValue(evaluated, cell?.style);
                        const isMatch =
                          Boolean(searchQuery.trim()) &&
                          formatted
                            .toLowerCase()
                            .includes(searchQuery.trim().toLowerCase());

                        return (
                          <td
                            key={ci}
                            onMouseDown={(e) => {
                              if (e.button !== 0) return;
                              if (editing && (sel.r1 !== ri || sel.c1 !== ci)) {
                                commitDraft(draftValue);
                              }
                              draggingRef.current = true;
                              setSel({ r1: ri, c1: ci, r2: ri, c2: ci });
                            }}
                            onMouseEnter={() => {
                              if (!draggingRef.current) return;
                              setSel((s) => ({ ...s, r2: ri, c2: ci }));
                            }}
                            onDoubleClick={() => {
                              setSel({ r1: ri, c1: ci, r2: ri, c2: ci });
                              setDraftValue(cell?.raw ?? "");
                              setEditing(true);
                            }}
                            style={{
                              fontFamily: cell?.style?.fontFamily,
                              fontSize: cell?.style?.fontSize
                                ? `${cell.style.fontSize}pt`
                                : undefined,
                              fontWeight: cell?.style?.bold ? 700 : undefined,
                              fontStyle: cell?.style?.italic ? "italic" : undefined,
                              textDecoration: cell?.style?.underline
                                ? "underline"
                                : undefined,
                              color: cell?.style?.color,
                              backgroundColor: isMatch
                                ? "#fef08a"
                                : isInRange && !isPrimary
                                  ? "#e6f4ec"
                                  : cell?.style?.bgColor,
                              textAlign: cell?.style?.align,
                              whiteSpace: cell?.style?.wrap ? "normal" : "nowrap",
                            }}
                            className={
                              "relative h-6 max-w-[220px] overflow-hidden px-1.5 py-0.5 align-middle " +
                              (cell?.style?.border
                                ? "border border-slate-600 "
                                : showGridlines
                                  ? "border border-[#e2e8f0] "
                                  : "border border-transparent ") +
                              (isPrimary ? "outline-2 outline-[#107c41] -outline-offset-2 z-10" : "")
                            }
                          >
                            {isPrimary && editing ? (
                              <input
                                autoFocus
                                value={draftValue}
                                onChange={(e) => setDraftValue(e.target.value)}
                                onBlur={() => commitDraft(draftValue, ri, ci)}
                                className="h-full w-full bg-white text-[12px] outline-none"
                              />
                            ) : (
                              <span className="block truncate">{formatted}</span>
                            )}
                            {isPrimary && !editing && (
                              <span className="pointer-events-none absolute -bottom-[2px] -right-[2px] h-[6px] w-[6px] border border-white bg-[#107c41]" />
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
              {selectionStats.count > 1 && (
                <>
                  <span>
                    {isVi ? "Số ô:" : "Count:"} <strong>{selectionStats.count}</strong>
                  </span>
                  {selectionStats.numericCount > 0 && (
                    <>
                      <span>
                        {isVi ? "Trung bình:" : "Average:"}{" "}
                        <strong>{selectionStats.avg.toLocaleString("vi-VN")}</strong>
                      </span>
                      <span>
                        {isVi ? "Tổng:" : "Sum:"}{" "}
                        <strong>{selectionStats.sum.toLocaleString("vi-VN")}</strong>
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
        </>
      )}
    </div>
  );
}
