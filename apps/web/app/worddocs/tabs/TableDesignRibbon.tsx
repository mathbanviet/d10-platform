"use client";

import { useState } from "react";
import {
  Grid3X3,
  PaintBucket,
  Paintbrush,
  PenTool,
} from "lucide-react";
import type { Editor } from "@tiptap/core";
import {
  ColorMenu,
  RBig,
  RCol,
  RGroup,
  RMenuItem,
  RPopover,
  RSelect,
  RSmall,
} from "../wdUi";
import type { WordLang } from "../wordI18n";

export interface TableDesignRibbonProps {
  editor: Editor | null;
  lang: WordLang;
}

interface TablePreset {
  id: string;
  labelVi: string;
  labelEn: string;
  headerBg: string;
  headerColor: string;
  bandBg: string;
  borderColor: string;
}

const TABLE_PRESETS: TablePreset[] = [
  {
    id: "grid",
    labelVi: "Lưới chuẩn",
    labelEn: "Plain Grid",
    headerBg: "#eef3fa",
    headerColor: "#1e293b",
    bandBg: "#ffffff",
    borderColor: "#94a3b8",
  },
  {
    id: "blue",
    labelVi: "Xanh Office",
    labelEn: "Office Blue",
    headerBg: "#185abd",
    headerColor: "#ffffff",
    bandBg: "#eef4fc",
    borderColor: "#8eaadb",
  },
  {
    id: "navy",
    labelVi: "Xanh đậm",
    labelEn: "Dark Navy",
    headerBg: "#1f3864",
    headerColor: "#ffffff",
    bandBg: "#d9e2f3",
    borderColor: "#4472c4",
  },
  {
    id: "green",
    labelVi: "Xanh lá",
    labelEn: "Emerald",
    headerBg: "#15803d",
    headerColor: "#ffffff",
    bandBg: "#dcfce7",
    borderColor: "#86efac",
  },
  {
    id: "amber",
    labelVi: "Cam nổi bật",
    labelEn: "Warm Orange",
    headerBg: "#c2410c",
    headerColor: "#ffffff",
    bandBg: "#ffedd5",
    borderColor: "#fdba74",
  },
  {
    id: "slate",
    labelVi: "Xám thanh lịch",
    labelEn: "Elegant Gray",
    headerBg: "#334155",
    headerColor: "#ffffff",
    bandBg: "#f1f5f9",
    borderColor: "#cbd5e1",
  },
];

function getActiveTableEl(editor: Editor | null): HTMLTableElement | null {
  if (!editor) return null;
  try {
    const domAt = editor.view.domAtPos(editor.state.selection.from);
    const node = domAt.node instanceof HTMLElement ? domAt.node : domAt.node.parentElement;
    return (node?.closest("table") as HTMLTableElement | null) ?? null;
  } catch {
    return null;
  }
}

/** Tab ngữ cảnh Thiết kế bảng (Table Design) chuẩn Microsoft Word 2024. */
export function TableDesignRibbon({ editor, lang }: TableDesignRibbonProps) {
  const isVi = lang === "vi";
  const [headerRow, setHeaderRow] = useState(true);
  const [totalRow, setTotalRow] = useState(false);
  const [bandedRows, setBandedRows] = useState(true);
  const [firstCol, setFirstCol] = useState(true);
  const [lastCol, setLastCol] = useState(false);
  const [bandedCols, setBandedCols] = useState(false);
  const [activePreset, setActivePreset] = useState("grid");
  const [borderStyle, setBorderStyle] = useState("solid");
  const [borderWidth, setBorderWidth] = useState("1px");
  const [penColor, setPenColor] = useState("#64748b");

  const applyPreset = (p: TablePreset) => {
    setActivePreset(p.id);
    const table = getActiveTableEl(editor);
    if (!table) return;
    Array.from(table.rows).forEach((row, ri) => {
      Array.from(row.cells).forEach((cell) => {
        cell.style.borderColor = p.borderColor;
        cell.style.borderStyle = borderStyle;
        cell.style.borderWidth = borderWidth;
        if (ri === 0 && headerRow) {
          cell.style.backgroundColor = p.headerBg;
          cell.style.color = p.headerColor;
          cell.style.fontWeight = "700";
        } else {
          cell.style.color = "";
          cell.style.fontWeight = "";
          cell.style.backgroundColor = bandedRows && ri % 2 === 1 ? p.bandBg : "#ffffff";
        }
      });
    });
  };

  const applyCellShading = (color: string) => {
    const table = getActiveTableEl(editor);
    if (!table || !editor) return;
    const selected = table.querySelectorAll<HTMLTableCellElement>(".selectedCell");
    if (selected.length > 0) {
      selected.forEach((c) => {
        c.style.backgroundColor = color;
      });
      return;
    }
    const domAt = editor.view.domAtPos(editor.state.selection.from);
    const el = domAt.node instanceof HTMLElement ? domAt.node : domAt.node.parentElement;
    const cell = el?.closest("td, th") as HTMLTableCellElement | null;
    if (cell) cell.style.backgroundColor = color;
  };

  const applyBorders = (mode: "all" | "none" | "outer" | "horizontal") => {
    const table = getActiveTableEl(editor);
    if (!table) return;
    const bVal = `${borderWidth} ${borderStyle} ${penColor}`;
    const totalRows = table.rows.length;
    Array.from(table.rows).forEach((row, ri) => {
      const totalCols = row.cells.length;
      Array.from(row.cells).forEach((cell, ci) => {
        if (mode === "none") {
          cell.style.border = "1px dashed transparent";
        } else if (mode === "all") {
          cell.style.border = bVal;
        } else if (mode === "horizontal") {
          cell.style.borderTop = bVal;
          cell.style.borderBottom = bVal;
          cell.style.borderLeft = "none";
          cell.style.borderRight = "none";
        } else {
          cell.style.borderTop = ri === 0 ? bVal : "none";
          cell.style.borderBottom = ri === totalRows - 1 ? bVal : "none";
          cell.style.borderLeft = ci === 0 ? bVal : "none";
          cell.style.borderRight = ci === totalCols - 1 ? bVal : "none";
        }
      });
    });
  };

  const toggleTotalStyle = (next: boolean) => {
    setTotalRow(next);
    const table = getActiveTableEl(editor);
    if (!table || table.rows.length === 0) return;
    const lastRow = table.rows[table.rows.length - 1];
    if (!lastRow) return;
    Array.from(lastRow.cells).forEach((cell) => {
      cell.style.fontWeight = next ? "700" : "";
      cell.style.borderTop = next ? "2px double #1e293b" : "";
    });
  };

  const toggleBandedRowsStyle = (next: boolean) => {
    setBandedRows(next);
    const table = getActiveTableEl(editor);
    const p = TABLE_PRESETS.find((x) => x.id === activePreset) ?? TABLE_PRESETS[0]!;
    if (!table) return;
    Array.from(table.rows).forEach((row, ri) => {
      if (ri === 0) return;
      Array.from(row.cells).forEach((cell) => {
        cell.style.backgroundColor = next && ri % 2 === 1 ? p.bandBg : "#ffffff";
      });
    });
  };

  const toggleBandedColsStyle = (next: boolean) => {
    setBandedCols(next);
    const table = getActiveTableEl(editor);
    if (!table) return;
    Array.from(table.rows).forEach((row, ri) => {
      if (ri === 0) return;
      Array.from(row.cells).forEach((cell, ci) => {
        cell.style.backgroundColor = next && ci % 2 === 1 ? "#f1f5f9" : "#ffffff";
      });
    });
  };

  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      {/* 1. Tùy chọn kiểu bảng (Table Style Options) */}
      <RGroup label={isVi ? "Tùy chọn kiểu bảng" : "Table Style Options"}>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 px-1 text-[11.5px] text-slate-700">
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={headerRow}
              onChange={(e) => {
                setHeaderRow(e.target.checked);
                editor?.chain().focus().toggleHeaderRow().run();
              }}
            />
            <span>{isVi ? "Hàng tiêu đề" : "Header Row"}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={firstCol}
              onChange={(e) => {
                setFirstCol(e.target.checked);
                editor?.chain().focus().toggleHeaderColumn().run();
              }}
            />
            <span>{isVi ? "Cột đầu tiên" : "First Column"}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={totalRow}
              onChange={(e) => toggleTotalStyle(e.target.checked)}
            />
            <span>{isVi ? "Hàng tổng" : "Total Row"}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={lastCol}
              onChange={(e) => {
                const next = e.target.checked;
                setLastCol(next);
                const table = getActiveTableEl(editor);
                if (!table) return;
                Array.from(table.rows).forEach((row) => {
                  const last = row.cells[row.cells.length - 1];
                  if (last) last.style.fontWeight = next ? "700" : "";
                });
              }}
            />
            <span>{isVi ? "Cột cuối" : "Last Column"}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={bandedRows}
              onChange={(e) => toggleBandedRowsStyle(e.target.checked)}
            />
            <span>{isVi ? "Hàng xen kẽ" : "Banded Rows"}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-1.5">
            <input
              type="checkbox"
              checked={bandedCols}
              onChange={(e) => toggleBandedColsStyle(e.target.checked)}
            />
            <span>{isVi ? "Cột xen kẽ" : "Banded Columns"}</span>
          </label>
        </div>
      </RGroup>

      {/* 2. Kiểu bảng (Table Styles) + Tô nền (Shading) */}
      <RGroup label={isVi ? "Kiểu bảng" : "Table Styles"}>
        <div className="flex items-center gap-1.5">
          {TABLE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p)}
              title={isVi ? p.labelVi : p.labelEn}
              className={
                "flex h-[58px] w-[62px] flex-col overflow-hidden rounded border bg-white p-1 transition " +
                (activePreset === p.id
                  ? "border-[#185abd] ring-1 ring-[#185abd]"
                  : "border-slate-300 hover:border-[#185abd]")
              }
            >
              <span
                className="h-2.5 w-full rounded-t-xs"
                style={{ backgroundColor: p.headerBg }}
              />
              <span
                className="mt-0.5 h-2 w-full border-b"
                style={{ backgroundColor: p.bandBg, borderColor: p.borderColor }}
              />
              <span className="h-2 w-full bg-white" />
              <span className="mt-auto truncate text-[9px] text-slate-600">
                {isVi ? p.labelVi : p.labelEn}
              </span>
            </button>
          ))}
        </div>

        <RPopover
          width={215}
          trigger={(_open, toggle) => (
            <RBig
              icon={PaintBucket}
              label={isVi ? "Tô nền" : "Shading"}
              arrow
              onClick={toggle}
            />
          )}
        >
          {(close) => (
            <ColorMenu
              title={isVi ? "Màu nền ô" : "Cell Shading"}
              clearLabel={isVi ? "Không màu" : "No Color"}
              onPick={(c) => {
                applyCellShading(c);
                close();
              }}
              onClear={() => {
                applyCellShading("transparent");
                close();
              }}
            />
          )}
        </RPopover>
      </RGroup>

      {/* 3. Đường viền (Borders) */}
      <RGroup label={isVi ? "Đường viền" : "Borders"}>
        <RCol>
          <RSelect
            value={borderStyle}
            onChange={setBorderStyle}
            width={110}
            title={isVi ? "Kiểu nét viền" : "Border Style"}
            options={[
              { value: "solid", label: isVi ? "─── Nét liền" : "─── Solid" },
              { value: "dashed", label: isVi ? "- - - Nét đứt" : "- - - Dashed" },
              { value: "dotted", label: isVi ? "··· Nét chấm" : "··· Dotted" },
              { value: "double", label: isVi ? "═══ Nét kép" : "═══ Double" },
            ]}
          />
          <RSelect
            value={borderWidth}
            onChange={setBorderWidth}
            width={110}
            title={isVi ? "Độ dày nét" : "Border Width"}
            options={[
              { value: "1px", label: "½ pt (Mảnh)" },
              { value: "1.5px", label: "1 pt (Chuẩn)" },
              { value: "2px", label: "1½ pt (Đậm)" },
              { value: "3px", label: "2¼ pt (Rất đậm)" },
            ]}
          />
          <RPopover
            width={215}
            trigger={(_open, toggle) => (
              <RSmall
                icon={PenTool}
                label={isVi ? "Màu bút vẽ" : "Pen Color"}
                arrow
                onClick={toggle}
              />
            )}
          >
            {(close) => (
              <ColorMenu
                title={isVi ? "Màu đường viền" : "Pen Color"}
                onPick={(c) => {
                  setPenColor(c);
                  close();
                }}
              />
            )}
          </RPopover>
        </RCol>

        <RPopover
          width={190}
          trigger={(_open, toggle) => (
            <RBig
              icon={Grid3X3}
              label={isVi ? "Viền bảng" : "Borders"}
              arrow
              onClick={toggle}
            />
          )}
        >
          {(close) => (
            <>
              <RMenuItem
                label={isVi ? "Tất cả đường viền" : "All Borders"}
                onClick={() => {
                  applyBorders("all");
                  close();
                }}
              />
              <RMenuItem
                label={isVi ? "Chỉ viền ngoài" : "Outside Borders"}
                onClick={() => {
                  applyBorders("outer");
                  close();
                }}
              />
              <RMenuItem
                label={isVi ? "Chỉ viền ngang" : "Horizontal Borders"}
                onClick={() => {
                  applyBorders("horizontal");
                  close();
                }}
              />
              <RMenuItem
                label={isVi ? "Không có viền" : "No Border"}
                onClick={() => {
                  applyBorders("none");
                  close();
                }}
              />
            </>
          )}
        </RPopover>

        <RBig
          icon={Paintbrush}
          label={isVi ? "Áp nét viền" : "Border Painter"}
          onClick={() => applyBorders("all")}
        />
      </RGroup>
    </div>
  );
}
