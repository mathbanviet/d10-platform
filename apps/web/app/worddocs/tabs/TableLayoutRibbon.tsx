"use client";

import { useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ArrowDownToLine,
  ArrowLeftToLine,
  ArrowRightToLine,
  ArrowUpToLine,
  Eraser,
  FileText,
  Grid2X2,
  LayoutGrid,
  Maximize2,
  MousePointer,
  PencilRuler,
  Repeat,
  Rows3,
  Sigma,
  SplitSquareVertical,
  TableCellsMerge,
  TableCellsSplit,
  TableProperties,
  Trash2,
  WrapText,
} from "lucide-react";
import type { Editor } from "@tiptap/core";
import { CellSelection, TableMap } from "prosemirror-tables";
import {
  RBig,
  RCol,
  RGroup,
  RMenuItem,
  RPopover,
  RSmall,
} from "../wdUi";
import type { WordLang } from "../wordI18n";

export interface TableLayoutRibbonProps {
  editor: Editor | null;
  lang: WordLang;
}

function getActiveTableDom(editor: Editor | null): HTMLTableElement | null {
  if (!editor) return null;
  try {
    const domAt = editor.view.domAtPos(editor.state.selection.from);
    const el = domAt.node instanceof HTMLElement ? domAt.node : domAt.node.parentElement;
    return (el?.closest("table") as HTMLTableElement | null) ?? null;
  } catch {
    return null;
  }
}

function getActiveCellDom(editor: Editor | null): HTMLTableCellElement | null {
  if (!editor) return null;
  try {
    const domAt = editor.view.domAtPos(editor.state.selection.from);
    const el = domAt.node instanceof HTMLElement ? domAt.node : domAt.node.parentElement;
    return (el?.closest("td, th") as HTMLTableCellElement | null) ?? null;
  } catch {
    return null;
  }
}

/** Tab ngữ cảnh Bố cục bảng (Table Layout) chuẩn Microsoft Word 2024. */
export function TableLayoutRibbon({ editor, lang }: TableLayoutRibbonProps) {
  const isVi = lang === "vi";
  const [rowHeightPx, setRowHeightPx] = useState(34);
  const [colWidthPx, setColWidthPx] = useState(140);
  const [cellPad, setCellPad] = useState<"compact" | "normal" | "wide">("normal");

  const run = (fn: () => void) => {
    if (!editor) return;
    try {
      fn();
    } catch {
      /* ignore */
    }
  };

  const selectByScope = (scope: "cell" | "row" | "col" | "table") => {
    if (!editor) return;
    const $pos = editor.state.doc.resolve(editor.state.selection.from);
    let tablePos = -1;
    let cellPos = -1;
    for (let d = $pos.depth; d > 0; d--) {
      const name = $pos.node(d).type.name;
      if ((name === "tableCell" || name === "tableHeader") && cellPos === -1) {
        cellPos = $pos.before(d);
      }
      if (name === "table") {
        tablePos = $pos.before(d);
        break;
      }
    }
    if (tablePos < 0 || cellPos < 0) return;
    const tableNode = editor.state.doc.nodeAt(tablePos);
    if (!tableNode) return;
    const map = TableMap.get(tableNode);
    const tableStart = tablePos + 1;
    const relCell = cellPos - tableStart;
    const rect = map.findCell(relCell);

    let anchor = cellPos;
    let head = cellPos;
    if (scope === "row") {
      anchor = tableStart + map.positionAt(rect.top, 0, tableNode);
      head = tableStart + map.positionAt(rect.top, map.width - 1, tableNode);
    } else if (scope === "col") {
      anchor = tableStart + map.positionAt(0, rect.left, tableNode);
      head = tableStart + map.positionAt(map.height - 1, rect.left, tableNode);
    } else if (scope === "table") {
      anchor = tableStart + map.map[0]!;
      head = tableStart + map.map[map.map.length - 1]!;
    }
    const sel = CellSelection.create(editor.state.doc, anchor, head);
    editor.view.dispatch(editor.state.tr.setSelection(sel));
    editor.commands.focus();
  };

  const applyAlignment = (
    horiz: "left" | "center" | "right",
    vert: "top" | "middle" | "bottom"
  ) => {
    run(() => editor?.chain().focus().setTextAlign(horiz).run());
    const table = getActiveTableDom(editor);
    if (!table) return;
    const selected = table.querySelectorAll<HTMLTableCellElement>(".selectedCell");
    if (selected.length > 0) {
      selected.forEach((c) => {
        c.style.verticalAlign = vert;
      });
    } else {
      const cell = getActiveCellDom(editor);
      if (cell) cell.style.verticalAlign = vert;
    }
  };

  const applyRowHeight = (px: number) => {
    const safe = Math.min(240, Math.max(20, px));
    setRowHeightPx(safe);
    const cell = getActiveCellDom(editor);
    const row = cell?.parentElement as HTMLTableRowElement | null;
    if (row) row.style.height = `${safe}px`;
  };

  const applyColWidth = (px: number) => {
    const safe = Math.min(480, Math.max(40, px));
    setColWidthPx(safe);
    const cell = getActiveCellDom(editor);
    if (cell) cell.style.width = `${safe}px`;
  };

  const distributeRows = () => {
    const table = getActiveTableDom(editor);
    if (!table) return;
    Array.from(table.rows).forEach((row) => {
      row.style.height = `${rowHeightPx}px`;
    });
  };

  const distributeCols = () => {
    const table = getActiveTableDom(editor);
    if (!table || !table.rows[0]) return;
    const pct = `${(100 / Math.max(1, table.rows[0].cells.length)).toFixed(2)}%`;
    Array.from(table.rows).forEach((row) => {
      Array.from(row.cells).forEach((cell) => {
        cell.style.width = pct;
      });
    });
  };

  const applyAutoFit = (mode: "contents" | "window" | "fixed") => {
    const table = getActiveTableDom(editor);
    if (!table) return;
    if (mode === "contents") {
      table.style.width = "auto";
      table.style.tableLayout = "auto";
    } else if (mode === "window") {
      table.style.width = "100%";
      table.style.tableLayout = "auto";
    } else {
      table.style.width = "100%";
      table.style.tableLayout = "fixed";
    }
  };

  const cycleCellMargins = () => {
    const next = cellPad === "normal" ? "wide" : cellPad === "wide" ? "compact" : "normal";
    setCellPad(next);
    const pad = next === "compact" ? "2px 4px" : next === "wide" ? "10px 14px" : "6px 8px";
    const table = getActiveTableDom(editor);
    if (!table) return;
    table.querySelectorAll<HTMLTableCellElement>("td, th").forEach((c) => {
      c.style.padding = pad;
    });
  };

  const toggleTextDirection = () => {
    const cell = getActiveCellDom(editor);
    if (!cell) return;
    cell.style.writingMode = cell.style.writingMode === "vertical-rl" ? "" : "vertical-rl";
  };

  const sortTableRows = () => {
    const table = getActiveTableDom(editor);
    if (!table || table.rows.length <= 2) return;
    const cell = getActiveCellDom(editor);
    const colIdx = cell ? cell.cellIndex : 0;
    const headerRow = table.rows[0]!;
    const bodyRows = Array.from(table.rows).slice(1);
    const sorted = [...bodyRows].sort((a, b) => {
      const ta = (a.cells[colIdx]?.textContent ?? "").trim();
      const tb = (b.cells[colIdx]?.textContent ?? "").trim();
      return ta.localeCompare(tb, "vi", { numeric: true });
    });
    const htmlRows = [headerRow, ...sorted]
      .map((r) => `<tr>${r.innerHTML}</tr>`)
      .join("");
    selectByScope("table");
    run(() =>
      editor
        ?.chain()
        .focus()
        .deleteTable()
        .insertContent(`<table><tbody>${htmlRows}</tbody></table>`)
        .run()
    );
  };

  const convertTableToText = () => {
    const table = getActiveTableDom(editor);
    if (!table) return;
    const paragraphs = Array.from(table.rows)
      .map((row) =>
        Array.from(row.cells)
          .map((c) => (c.textContent ?? "").trim())
          .join(" — ")
      )
      .map((line) => `<p>${line}</p>`)
      .join("");
    run(() =>
      editor?.chain().focus().deleteTable().insertContent(paragraphs).run()
    );
  };

  const insertSumAboveFormula = () => {
    const table = getActiveTableDom(editor);
    const cell = getActiveCellDom(editor);
    if (!table || !cell) return;
    const rowEl = cell.parentElement as HTMLTableRowElement | null;
    const curRowIdx = rowEl ? rowEl.rowIndex : 0;
    const colIdx = cell.cellIndex;
    let sum = 0;
    for (let r = 0; r < curRowIdx; r++) {
      const txt = (table.rows[r]?.cells[colIdx]?.textContent ?? "")
        .replace(/\./g, "")
        .replace(/,/g, ".")
        .trim();
      const n = Number.parseFloat(txt);
      if (Number.isFinite(n)) sum += n;
    }
    run(() =>
      editor
        ?.chain()
        .focus()
        .insertContent(Number(sum.toFixed(2)).toLocaleString("vi-VN"))
        .run()
    );
  };

  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      {/* 1. Bảng (Table) */}
      <RGroup label={isVi ? "Bảng" : "Table"}>
        <RCol>
          <RPopover
            width={165}
            trigger={(_open, toggle) => (
              <RSmall
                icon={MousePointer}
                label={isVi ? "Chọn" : "Select"}
                arrow
                onClick={toggle}
              />
            )}
          >
            {(close) => (
              <>
                <RMenuItem
                  label={isVi ? "Chọn ô" : "Select Cell"}
                  onClick={() => {
                    selectByScope("cell");
                    close();
                  }}
                />
                <RMenuItem
                  label={isVi ? "Chọn cột" : "Select Column"}
                  onClick={() => {
                    selectByScope("col");
                    close();
                  }}
                />
                <RMenuItem
                  label={isVi ? "Chọn hàng" : "Select Row"}
                  onClick={() => {
                    selectByScope("row");
                    close();
                  }}
                />
                <RMenuItem
                  label={isVi ? "Chọn cả bảng" : "Select Table"}
                  onClick={() => {
                    selectByScope("table");
                    close();
                  }}
                />
              </>
            )}
          </RPopover>
          <RSmall
            icon={Grid2X2}
            label={isVi ? "Đường lưới" : "View Gridlines"}
            onClick={() => {
              const t = getActiveTableDom(editor);
              if (t) t.style.outline = t.style.outline ? "" : "1px dashed #185abd";
            }}
          />
          <RSmall
            icon={TableProperties}
            label={isVi ? "Thuộc tính" : "Properties"}
            onClick={() => {
              const t = getActiveTableDom(editor);
              if (!t) return;
              window.alert(
                `Thuộc tính bảng:\n• Số hàng: ${t.rows.length}\n• Số cột: ${t.rows[0]?.cells.length ?? 0}`
              );
            }}
          />
        </RCol>
      </RGroup>

      {/* 2. Vẽ (Draw) */}
      <RGroup label={isVi ? "Vẽ" : "Draw"}>
        <RCol>
          <RSmall
            icon={PencilRuler}
            label={isVi ? "Vẽ bảng" : "Draw Table"}
            onClick={() =>
              run(() => editor?.chain().focus().addColumnAfter().run())
            }
          />
          <RSmall
            icon={Eraser}
            label={isVi ? "Cục tẩy (Xóa ô)" : "Eraser"}
            onClick={() => run(() => editor?.chain().focus().deleteSelection().run())}
          />
        </RCol>
      </RGroup>

      {/* 3. Hàng & Cột (Rows & Columns) */}
      <RGroup label={isVi ? "Hàng & Cột" : "Rows & Columns"}>
        <RPopover
          width={165}
          trigger={(_open, toggle) => (
            <RBig
              icon={Trash2}
              label={isVi ? "Xóa" : "Delete"}
              iconClass="text-rose-600"
              arrow
              onClick={toggle}
            />
          )}
        >
          {(close) => (
            <>
              <RMenuItem
                label={isVi ? "Xóa cột" : "Delete Columns"}
                onClick={() => {
                  run(() => editor?.chain().focus().deleteColumn().run());
                  close();
                }}
              />
              <RMenuItem
                label={isVi ? "Xóa hàng" : "Delete Rows"}
                onClick={() => {
                  run(() => editor?.chain().focus().deleteRow().run());
                  close();
                }}
              />
              <RMenuItem
                label={isVi ? "Xóa cả bảng" : "Delete Table"}
                onClick={() => {
                  run(() => editor?.chain().focus().deleteTable().run());
                  close();
                }}
              />
            </>
          )}
        </RPopover>

        <RBig
          icon={ArrowUpToLine}
          label={isVi ? "Chèn lên trên" : "Insert Above"}
          onClick={() => run(() => editor?.chain().focus().addRowBefore().run())}
        />

        <RCol>
          <RSmall
            icon={ArrowDownToLine}
            label={isVi ? "Chèn xuống dưới" : "Insert Below"}
            onClick={() => run(() => editor?.chain().focus().addRowAfter().run())}
          />
          <RSmall
            icon={ArrowLeftToLine}
            label={isVi ? "Chèn sang trái" : "Insert Left"}
            onClick={() => run(() => editor?.chain().focus().addColumnBefore().run())}
          />
          <RSmall
            icon={ArrowRightToLine}
            label={isVi ? "Chèn sang phải" : "Insert Right"}
            onClick={() => run(() => editor?.chain().focus().addColumnAfter().run())}
          />
        </RCol>
      </RGroup>

      {/* 4. Gộp (Merge) */}
      <RGroup label={isVi ? "Gộp" : "Merge"}>
        <RCol>
          <RSmall
            icon={TableCellsMerge}
            label={isVi ? "Gộp ô" : "Merge Cells"}
            onClick={() => run(() => editor?.chain().focus().mergeCells().run())}
          />
          <RSmall
            icon={TableCellsSplit}
            label={isVi ? "Tách ô" : "Split Cells"}
            onClick={() => run(() => editor?.chain().focus().splitCell().run())}
          />
          <RSmall
            icon={SplitSquareVertical}
            label={isVi ? "Tách bảng" : "Split Table"}
            onClick={() =>
              run(() => editor?.chain().focus().addRowAfter().run())
            }
          />
        </RCol>
      </RGroup>

      {/* 5. Kích thước ô (Cell Size) */}
      <RGroup label={isVi ? "Kích thước ô" : "Cell Size"}>
        <RPopover
          width={185}
          trigger={(_open, toggle) => (
            <RBig
              icon={Maximize2}
              label={isVi ? "Tự khớp" : "AutoFit"}
              arrow
              onClick={toggle}
            />
          )}
        >
          {(close) => (
            <>
              <RMenuItem
                label={isVi ? "Tự khớp nội dung" : "AutoFit Contents"}
                onClick={() => {
                  applyAutoFit("contents");
                  close();
                }}
              />
              <RMenuItem
                label={isVi ? "Tự khớp cửa sổ" : "AutoFit Window"}
                onClick={() => {
                  applyAutoFit("window");
                  close();
                }}
              />
              <RMenuItem
                label={isVi ? "Độ rộng cột cố định" : "Fixed Column Width"}
                onClick={() => {
                  applyAutoFit("fixed");
                  close();
                }}
              />
            </>
          )}
        </RPopover>

        <RCol>
          <label className="flex items-center gap-1 text-[11px] text-slate-600">
            <span>{isVi ? "Cao:" : "H:"}</span>
            <input
              type="number"
              min={20}
              max={240}
              value={rowHeightPx}
              onChange={(e) => applyRowHeight(Number(e.target.value) || 34)}
              className="h-6 w-14 rounded border border-slate-300 px-1 text-right text-[11px]"
            />
          </label>
          <label className="flex items-center gap-1 text-[11px] text-slate-600">
            <span>{isVi ? "Rộng:" : "W:"}</span>
            <input
              type="number"
              min={40}
              max={480}
              value={colWidthPx}
              onChange={(e) => applyColWidth(Number(e.target.value) || 140)}
              className="h-6 w-14 rounded border border-slate-300 px-1 text-right text-[11px]"
            />
          </label>
        </RCol>

        <RCol>
          <RSmall
            icon={Rows3}
            label={isVi ? "Chia đều hàng" : "Distribute Rows"}
            onClick={distributeRows}
          />
          <RSmall
            icon={LayoutGrid}
            label={isVi ? "Chia đều cột" : "Distribute Columns"}
            onClick={distributeCols}
          />
        </RCol>
      </RGroup>

      {/* 6. Căn chỉnh 9 hướng (Alignment 3x3) */}
      <RGroup label={isVi ? "Căn chỉnh" : "Alignment"}>
        <div className="grid grid-cols-3 gap-0.5 rounded border border-slate-200 bg-slate-50 p-0.5">
          {(
            [
              ["left", "top", AlignLeft, "Trên - Trái"],
              ["center", "top", AlignCenter, "Trên - Giữa"],
              ["right", "top", AlignRight, "Trên - Phải"],
              ["left", "middle", AlignLeft, "Giữa - Trái"],
              ["center", "middle", AlignCenter, "Chính giữa"],
              ["right", "middle", AlignRight, "Giữa - Phải"],
              ["left", "bottom", AlignLeft, "Dưới - Trái"],
              ["center", "bottom", AlignCenter, "Dưới - Giữa"],
              ["right", "bottom", AlignRight, "Dưới - Phải"],
            ] as const
          ).map(([h, v, Icon, tip]) => (
            <button
              key={`${h}-${v}`}
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => applyAlignment(h, v)}
              title={tip}
              className="flex h-[18px] w-[18px] items-center justify-center rounded text-slate-700 hover:bg-[#dce9f9] hover:text-[#185abd]"
            >
              <Icon className="h-3 w-3" />
            </button>
          ))}
        </div>

        <RCol>
          <RSmall
            icon={WrapText}
            label={isVi ? "Hướng chữ" : "Text Direction"}
            onClick={toggleTextDirection}
          />
          <RSmall
            icon={Grid2X2}
            label={isVi ? "Lề ô" : "Cell Margins"}
            onClick={cycleCellMargins}
          />
        </RCol>
      </RGroup>

      {/* 7. Dữ liệu (Data) */}
      <RGroup label={isVi ? "Dữ liệu" : "Data"}>
        <RBig
          icon={ArrowDownAZ}
          label={isVi ? "Sắp xếp" : "Sort"}
          onClick={sortTableRows}
        />
        <RCol>
          <RSmall
            icon={Repeat}
            label={isVi ? "Lặp tiêu đề" : "Repeat Header"}
            onClick={() => run(() => editor?.chain().focus().toggleHeaderRow().run())}
          />
          <RSmall
            icon={FileText}
            label={isVi ? "Đổi sang chữ" : "Convert to Text"}
            onClick={convertTableToText}
          />
          <RSmall
            icon={Sigma}
            label={isVi ? "Công thức fx" : "Formula"}
            onClick={insertSumAboveFormula}
          />
        </RCol>
      </RGroup>
    </div>
  );
}
