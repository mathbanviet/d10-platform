"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";
import type { Editor } from "@tiptap/core";
import { CellSelection, TableMap } from "prosemirror-tables";
import { Move } from "lucide-react";

interface TableGeometry {
  tableEl: HTMLTableElement;
  tablePos: number;
  left: number;
  top: number;
  width: number;
  height: number;
  colRects: Array<{ colIndex: number; left: number; width: number }>;
  rowRects: Array<{ rowIndex: number; top: number; height: number }>;
}

const ARROW_DOWN_CURSOR =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24'%3E%3Cpath fill='%230f172a' stroke='%23ffffff' stroke-width='1.4' d='M12 20l-6-7h4V4h4v9h4z'/%3E%3C/svg%3E\") 9 16, s-resize";

const ARROW_NE_CURSOR =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='18' viewBox='0 0 24 24'%3E%3Cpath fill='%230f172a' stroke='%23ffffff' stroke-width='1.5' d='M19 4L6 10.5l5.5 2L14 18z'/%3E%3C/svg%3E\") 15 4, pointer";

/** Tìm nodepos của ô (td/th) trong ProseMirror từ phần tử DOM ô. */
export function resolveCellPosFromDom(
  editor: Editor,
  cellEl: HTMLTableCellElement
): number | null {
  try {
    const domPos = editor.view.posAtDOM(cellEl, 0);
    const $pos = editor.state.doc.resolve(domPos);
    for (let d = $pos.depth; d > 0; d--) {
      const name = $pos.node(d).type.name;
      if (name === "tableCell" || name === "tableHeader") {
        return $pos.before(d);
      }
    }
  } catch {
    return null;
  }
  return null;
}

/** Tìm vị trí bắt đầu node table trong ProseMirror từ phần tử <table>. */
function resolveTablePosFromDom(
  editor: Editor,
  tableEl: HTMLTableElement
): number | null {
  try {
    const firstCell = tableEl.querySelector("td, th") as HTMLTableCellElement | null;
    if (!firstCell) return null;
    const domPos = editor.view.posAtDOM(firstCell, 0);
    const $pos = editor.state.doc.resolve(domPos);
    for (let d = $pos.depth; d > 0; d--) {
      if ($pos.node(d).type.name === "table") {
        return $pos.before(d);
      }
    }
  } catch {
    return null;
  }
  return null;
}

/** Chọn toàn bộ 1 bảng bằng CellSelection. */
function selectEntireTable(editor: Editor, tablePos: number): void {
  const tableNode = editor.state.doc.nodeAt(tablePos);
  if (!tableNode || tableNode.type.name !== "table") return;
  const map = TableMap.get(tableNode);
  if (map.map.length === 0) return;
  const tableStart = tablePos + 1;
  const firstCell = tableStart + map.map[0]!;
  const lastCell = tableStart + map.map[map.map.length - 1]!;
  const sel = CellSelection.create(editor.state.doc, firstCell, lastCell);
  editor.view.dispatch(editor.state.tr.setSelection(sel));
  editor.commands.focus();
}

/** Chọn 1 hàng hoặc dải hàng liên tiếp của bảng bằng CellSelection. */
export function selectTableRows(
  editor: Editor,
  tablePos: number,
  fromRow: number,
  toRow: number
): void {
  const tableNode = editor.state.doc.nodeAt(tablePos);
  if (!tableNode || tableNode.type.name !== "table") return;
  const map = TableMap.get(tableNode);
  const r1 = Math.max(0, Math.min(fromRow, toRow, map.height - 1));
  const r2 = Math.max(0, Math.min(Math.max(fromRow, toRow), map.height - 1));
  const tableStart = tablePos + 1;
  const anchorPos = tableStart + map.positionAt(r1, 0, tableNode);
  const headPos = tableStart + map.positionAt(r2, map.width - 1, tableNode);
  const sel = CellSelection.create(editor.state.doc, anchorPos, headPos);
  editor.view.dispatch(editor.state.tr.setSelection(sel));
  editor.commands.focus();
}

/** Chọn 1 cột hoặc dải cột liên tiếp của bảng bằng CellSelection. */
function selectTableCols(
  editor: Editor,
  tablePos: number,
  fromCol: number,
  toCol: number
): void {
  const tableNode = editor.state.doc.nodeAt(tablePos);
  if (!tableNode || tableNode.type.name !== "table") return;
  const map = TableMap.get(tableNode);
  const c1 = Math.max(0, Math.min(fromCol, toCol, map.width - 1));
  const c2 = Math.max(0, Math.min(Math.max(fromCol, toCol), map.width - 1));
  const tableStart = tablePos + 1;
  const anchorPos = tableStart + map.positionAt(0, c1, tableNode);
  const headPos = tableStart + map.positionAt(map.height - 1, c2, tableNode);
  const sel = CellSelection.create(editor.state.doc, anchorPos, headPos);
  editor.view.dispatch(editor.state.tr.setSelection(sel));
  editor.commands.focus();
}

export interface TableSelectionOverlayProps {
  editor: Editor | null;
  pageRef: RefObject<HTMLDivElement | null>;
  editorWrapRef: RefObject<HTMLDivElement | null>;
}

/**
 * Lớp hỗ trợ chọn bảng chuẩn Microsoft Word 2024:
 * - Góc trái trên bảng: nút mũi tên 4 chiều chọn cả bảng
 * - Mép trên từng cột: mũi tên ↓ chọn cả cột / kéo ngang chọn nhiều cột
 * - Mép trái từng hàng: mũi tên ↗ chọn cả hàng / kéo dọc chọn nhiều hàng
 * - Góc trái dưới từng ô: mũi tên ↗ chọn ô / kéo sang phải hoặc xuống chọn nhiều ô
 */
export function TableSelectionOverlay({
  editor,
  pageRef,
  editorWrapRef,
}: TableSelectionOverlayProps) {
  const [geom, setGeom] = useState<TableGeometry | null>(null);

  const measureTable = useCallback(
    (tableEl: HTMLTableElement) => {
      if (!editor || !pageRef.current) return;
      const tablePos = resolveTablePosFromDom(editor, tableEl);
      if (tablePos === null) return;
      const pageRect = pageRef.current.getBoundingClientRect();
      const tRect = tableEl.getBoundingClientRect();
      // Bù zoom CSS nếu trang đang thu phóng
      const scale = pageRect.width / (pageRef.current.offsetWidth || pageRect.width || 1);

      const firstRow = tableEl.rows[0];
      const colRects: TableGeometry["colRects"] = [];
      if (firstRow) {
        Array.from(firstRow.cells).forEach((cell, idx) => {
          const r = cell.getBoundingClientRect();
          colRects.push({
            colIndex: idx,
            left: (r.left - tRect.left) / scale,
            width: r.width / scale,
          });
        });
      }

      const rowRects: TableGeometry["rowRects"] = Array.from(tableEl.rows).map(
        (row, idx) => {
          const r = row.getBoundingClientRect();
          return {
            rowIndex: idx,
            top: (r.top - tRect.top) / scale,
            height: r.height / scale,
          };
        }
      );

      setGeom({
        tableEl,
        tablePos,
        left: (tRect.left - pageRect.left) / scale,
        top: (tRect.top - pageRect.top) / scale,
        width: tRect.width / scale,
        height: tRect.height / scale,
        colRects,
        rowRects,
      });
    },
    [editor, pageRef]
  );

  // Phát hiện bảng khi rê chuột + xử lý góc trái dưới ô để chọn ô & kéo chọn nhiều ô
  useEffect(() => {
    const wrap = editorWrapRef.current;
    if (!wrap || !editor) return;

    const isInCellCorner = (
      cell: HTMLTableCellElement,
      clientX: number,
      clientY: number
    ): boolean => {
      const r = cell.getBoundingClientRect();
      const nearLeft = clientX >= r.left && clientX <= r.left + 12;
      const nearBottomHalf = clientY >= r.top + r.height * 0.35 && clientY <= r.bottom;
      return nearLeft && nearBottomHalf;
    };

    const onMouseMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const cell = target?.closest("td, th") as HTMLTableCellElement | null;
      const table = target?.closest("table") as HTMLTableElement | null;

      if (table) {
        measureTable(table);
      }

      if (cell && isInCellCorner(cell, e.clientX, e.clientY)) {
        cell.style.cursor = ARROW_NE_CURSOR;
      } else if (cell && cell.style.cursor) {
        cell.style.cursor = "";
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      const cell = target?.closest("td, th") as HTMLTableCellElement | null;
      if (!cell || !isInCellCorner(cell, e.clientX, e.clientY)) return;

      const anchorPos = resolveCellPosFromDom(editor, cell);
      if (anchorPos === null) return;
      e.preventDefault();
      e.stopPropagation();

      const sel = CellSelection.create(editor.state.doc, anchorPos, anchorPos);
      editor.view.dispatch(editor.state.tr.setSelection(sel));
      editor.commands.focus();

      const onDrag = (ev: MouseEvent) => {
        const el = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
        const overCell = el?.closest("td, th") as HTMLTableCellElement | null;
        if (!overCell) return;
        const headPos = resolveCellPosFromDom(editor, overCell);
        if (headPos === null) return;
        try {
          const nextSel = CellSelection.create(editor.state.doc, anchorPos, headPos);
          editor.view.dispatch(editor.state.tr.setSelection(nextSel));
        } catch {
          /* bỏ qua nếu kéo ra ngoài bảng khác */
        }
      };

      const onUp = () => {
        window.removeEventListener("mousemove", onDrag);
        window.removeEventListener("mouseup", onUp);
      };

      window.addEventListener("mousemove", onDrag);
      window.addEventListener("mouseup", onUp);
    };

    wrap.addEventListener("mousemove", onMouseMove);
    wrap.addEventListener("mousedown", onMouseDown, true);
    return () => {
      wrap.removeEventListener("mousemove", onMouseMove);
      wrap.removeEventListener("mousedown", onMouseDown, true);
    };
  }, [editor, editorWrapRef, measureTable]);

  // Ẩn overlay khi bảng bị xóa khỏi DOM
  useEffect(() => {
    if (!geom) return;
    if (!document.body.contains(geom.tableEl)) {
      setGeom(null);
    }
  }, [geom]);

  if (!editor || !geom) return null;

  const startColDrag = (colIdx: number) => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    selectTableCols(editor, geom.tablePos, colIdx, colIdx);

    const onMove = (ev: MouseEvent) => {
      const tRect = geom.tableEl.getBoundingClientRect();
      const relX = ev.clientX - tRect.left;
      let targetCol = colIdx;
      const firstRow = geom.tableEl.rows[0];
      if (firstRow) {
        Array.from(firstRow.cells).forEach((cell, idx) => {
          const r = cell.getBoundingClientRect();
          if (ev.clientX >= r.left && ev.clientX <= r.right) targetCol = idx;
        });
        if (relX < 0) targetCol = 0;
        if (relX > tRect.width) targetCol = firstRow.cells.length - 1;
      }
      selectTableCols(editor, geom.tablePos, colIdx, targetCol);
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const startRowDrag = (rowIdx: number) => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    selectTableRows(editor, geom.tablePos, rowIdx, rowIdx);

    const onMove = (ev: MouseEvent) => {
      let targetRow = rowIdx;
      Array.from(geom.tableEl.rows).forEach((row, idx) => {
        const r = row.getBoundingClientRect();
        if (ev.clientY >= r.top && ev.clientY <= r.bottom) targetRow = idx;
      });
      selectTableRows(editor, geom.tablePos, rowIdx, targetRow);
    };
    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  return (
    <div
      style={{
        left: geom.left,
        top: geom.top,
        width: geom.width,
        height: geom.height,
      }}
      className="pointer-events-none absolute z-20"
    >
      {/* 1. Nút mũi tên 4 chiều góc trái trên: chọn cả bảng */}
      <button
        type="button"
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          selectEntireTable(editor, geom.tablePos);
        }}
        title="Chọn toàn bộ bảng"
        style={{ left: -22, top: -22 }}
        className="pointer-events-auto absolute flex h-[20px] w-[20px] items-center justify-center rounded border border-[#185abd]/50 bg-white text-[#185abd] shadow-sm transition hover:bg-[#185abd] hover:text-white"
      >
        <Move className="h-3.5 w-3.5" />
      </button>

      {/* 2. Vùng mép trên từng cột: mũi tên ↓ chọn cả cột / kéo chọn nhiều cột */}
      {geom.colRects.map((col) => (
        <div
          key={`col-${col.colIndex}`}
          onMouseDown={startColDrag(col.colIndex)}
          title="Bấm chọn cả cột (kéo ngang chọn nhiều cột)"
          style={{
            left: col.left,
            top: -14,
            width: col.width,
            height: 14,
            cursor: ARROW_DOWN_CURSOR,
          }}
          className="pointer-events-auto absolute rounded-t transition hover:bg-[#185abd]/15"
        />
      ))}

      {/* 3. Vùng mép trái từng hàng: mũi tên ↗ chọn cả hàng / kéo chọn nhiều hàng */}
      {geom.rowRects.map((row) => (
        <div
          key={`row-${row.rowIndex}`}
          onMouseDown={startRowDrag(row.rowIndex)}
          title="Bấm chọn cả hàng (kéo dọc chọn nhiều hàng)"
          style={{
            left: -20,
            top: row.top,
            width: 20,
            height: row.height,
            cursor: ARROW_NE_CURSOR,
          }}
          className="pointer-events-auto absolute rounded-l transition hover:bg-[#185abd]/15"
        />
      ))}
    </div>
  );
}
