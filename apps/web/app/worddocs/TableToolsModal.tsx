"use client";

import { useMemo, useState } from "react";
import { Minus, Plus, Trash2 } from "lucide-react";
import { WdButton, WdModal } from "./wdUi";

const COL_LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const MAX_ROWS = 50;
const MAX_COLS = COL_LETTERS.length;

function cellRefToCoords(ref: string): { r: number; c: number } | null {
  const m = ref.trim().toUpperCase().match(/^([A-Z])(\d+)$/);
  if (!m) return null;
  const c = COL_LETTERS.indexOf(m[1]!);
  const r = Number.parseInt(m[2]!, 10) - 1;
  if (c < 0 || r < 0) return null;
  return { r, c };
}

function evalExcelCell(
  raw: string,
  grid: string[][],
  depth = 0
): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("=") || depth > 6) return raw;
  const expr = trimmed.slice(1).trim();

  const getNum = (r: number, c: number): number => {
    const val = grid[r]?.[c] ?? "";
    const evaluated = evalExcelCell(val, grid, depth + 1);
    const n = Number.parseFloat(evaluated.replace(/,/g, ""));
    return Number.isFinite(n) ? n : 0;
  };

  // Hàm vùng: SUM(A1:A5), AVERAGE(B1:B4), MIN(...), MAX(...), COUNT(...)
  const fnMatch = expr.match(/^(SUM|AVERAGE|AVG|MIN|MAX|COUNT)\s*\(\s*([A-Za-z]\d+)\s*:\s*([A-Za-z]\d+)\s*\)$/i);
  if (fnMatch) {
    const fn = fnMatch[1]!.toUpperCase();
    const start = cellRefToCoords(fnMatch[2]!);
    const end = cellRefToCoords(fnMatch[3]!);
    if (!start || !end) return "#REF!";
    const nums: number[] = [];
    for (let r = Math.min(start.r, end.r); r <= Math.max(start.r, end.r); r++) {
      for (let c = Math.min(start.c, end.c); c <= Math.max(start.c, end.c); c++) {
        const cellVal = (grid[r]?.[c] ?? "").trim();
        if (cellVal !== "") nums.push(getNum(r, c));
      }
    }
    if (nums.length === 0) return "0";
    if (fn === "SUM") return String(Number(nums.reduce((a, b) => a + b, 0).toFixed(4)));
    if (fn === "AVERAGE" || fn === "AVG")
      return String(Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2)));
    if (fn === "MIN") return String(Math.min(...nums));
    if (fn === "MAX") return String(Math.max(...nums));
    if (fn === "COUNT") return String(nums.length);
  }

  // Phép tính số học cơ bản: =A1+B1, =A2*B2, =(A1+B1)/2
  const replaced = expr.replace(/\b([A-Za-z]\d+)\b/g, (m) => {
    const coords = cellRefToCoords(m);
    if (!coords) return "0";
    return String(getNum(coords.r, coords.c));
  });

  if (!/^[0-9+\-*/().\s]+$/.test(replaced)) return "#ERR!";
  try {
    const tokens = replaced.match(/\d+(?:\.\d+)?|[+\-*/()]/g);
    if (!tokens) return "#ERR!";
    let idx = 0;
    const parseExpr = (): number => {
      let left = parseTerm();
      while (tokens[idx] === "+" || tokens[idx] === "-") {
        const op = tokens[idx++];
        const right = parseTerm();
        left = op === "+" ? left + right : left - right;
      }
      return left;
    };
    const parseTerm = (): number => {
      let left = parseFactor();
      while (tokens[idx] === "*" || tokens[idx] === "/") {
        const op = tokens[idx++];
        const right = parseFactor();
        left = op === "*" ? left * right : right === 0 ? 0 : left / right;
      }
      return left;
    };
    const parseFactor = (): number => {
      if (tokens[idx] === "(") {
        idx++;
        const v = parseExpr();
        if (tokens[idx] === ")") idx++;
        return v;
      }
      if (tokens[idx] === "-") {
        idx++;
        return -parseFactor();
      }
      return Number.parseFloat(tokens[idx++] ?? "0") || 0;
    };
    const val = parseExpr();
    return Number.isFinite(val) ? String(Number(val.toFixed(4))) : "#ERR!";
  } catch {
    return "#ERR!";
  }
}

function escapeCell(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export interface ExcelSheetModalProps {
  onClose: () => void;
  onInsertHtml: (html: string) => void;
}

/** Hộp thoại Bảng tính Excel mini nhúng vào WordDocs 365 (hỗ trợ công thức =SUM, =AVERAGE, =MIN, =MAX, + - * /). */
export function ExcelSheetModal({ onClose, onInsertHtml }: ExcelSheetModalProps) {
  const [grid, setGrid] = useState<string[][]>(() => [
    ["Hạng mục", "Số lượng", "Đơn giá", "Thành tiền", ""],
    ["Sách giáo khoa", "2", "45000", "=B2*C2", ""],
    ["Vở ghi chép", "10", "12000", "=B3*C3", ""],
    ["Bút viết", "5", "8000", "=B4*C4", ""],
    ["Tổng cộng", "=SUM(B2:B4)", "", "=SUM(D2:D4)", ""],
    ["", "", "", "", ""],
  ]);
  const [selected, setSelected] = useState<{ r: number; c: number }>({ r: 1, c: 3 });

  const rowCount = grid.length;
  const colCount = grid[0]?.length ?? 5;
  const activeRaw = grid[selected.r]?.[selected.c] ?? "";
  const activeRef = `${COL_LETTERS[selected.c] ?? "A"}${selected.r + 1}`;

  const resizeGrid = (nextRows: number, nextCols: number) => {
    const rTarget = Math.min(MAX_ROWS, Math.max(1, Math.round(nextRows)));
    const cTarget = Math.min(MAX_COLS, Math.max(1, Math.round(nextCols)));
    setGrid((prev) =>
      Array.from({ length: rTarget }, (_, ri) =>
        Array.from({ length: cTarget }, (__, ci) => prev[ri]?.[ci] ?? "")
      )
    );
    setSelected((s) => ({
      r: Math.min(s.r, rTarget - 1),
      c: Math.min(s.c, cTarget - 1),
    }));
  };

  const updateCell = (r: number, c: number, val: string) => {
    setGrid((prev) =>
      prev.map((row, ri) =>
        ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row
      )
    );
  };

  const handleInsert = () => {
    const rowsHtml = grid
      .map((row, ri) => {
        const tag = ri === 0 ? "th" : "td";
        const cells = row
          .map((cell) => {
            const out = evalExcelCell(cell, grid);
            const isNum = ri > 0 && /^-?\d+(?:\.\d+)?$/.test(out);
            const formatted = isNum
              ? Number(out).toLocaleString("vi-VN")
              : escapeCell(out);
            return `<${tag}><p>${formatted}</p></${tag}>`;
          })
          .join("");
        return `<tr>${cells}</tr>`;
      })
      .join("");
    onInsertHtml(`<table><tbody>${rowsHtml}</tbody></table><p></p>`);
    onClose();
  };

  return (
    <WdModal
      title="Bảng tính Excel (Excel Spreadsheet)"
      width={720}
      onClose={onClose}
      footer={
        <>
          <WdButton onClick={onClose}>Hủy</WdButton>
          <WdButton primary onClick={handleInsert}>
            Chèn bảng tính vào tài liệu
          </WdButton>
        </>
      }
    >
      <div className="space-y-2.5">
        {/* Thanh điều chỉnh số hàng / số cột tùy ý */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <span className="font-medium text-slate-600">Số hàng:</span>
              <button
                type="button"
                onClick={() => resizeGrid(rowCount - 1, colCount)}
                disabled={rowCount <= 1}
                title="Giảm 1 hàng"
                className="flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 disabled:opacity-40"
              >
                <Minus className="h-3 w-3" />
              </button>
              <input
                type="number"
                min={1}
                max={MAX_ROWS}
                value={rowCount}
                onChange={(e) =>
                  resizeGrid(Number(e.target.value) || 1, colCount)
                }
                aria-label="Số hàng"
                className="h-6 w-12 rounded border border-slate-300 px-1 text-center font-semibold focus:border-[#185abd] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => resizeGrid(rowCount + 1, colCount)}
                disabled={rowCount >= MAX_ROWS}
                title="Tăng 1 hàng"
                className="flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 disabled:opacity-40"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <span className="font-medium text-slate-600">Số cột:</span>
              <button
                type="button"
                onClick={() => resizeGrid(rowCount, colCount - 1)}
                disabled={colCount <= 1}
                title="Giảm 1 cột"
                className="flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 disabled:opacity-40"
              >
                <Minus className="h-3 w-3" />
              </button>
              <input
                type="number"
                min={1}
                max={MAX_COLS}
                value={colCount}
                onChange={(e) =>
                  resizeGrid(rowCount, Number(e.target.value) || 1)
                }
                aria-label="Số cột"
                className="h-6 w-12 rounded border border-slate-300 px-1 text-center font-semibold focus:border-[#185abd] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => resizeGrid(rowCount, colCount + 1)}
                disabled={colCount >= MAX_COLS}
                title="Tăng 1 cột"
                className="flex h-6 w-6 items-center justify-center rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 disabled:opacity-40"
              >
                <Plus className="h-3 w-3" />
              </button>
            </div>
          </div>

          <span className="text-[11px] text-slate-400">
            Tối đa {MAX_ROWS} hàng × {MAX_COLS} cột (A–Z)
          </span>
        </div>

        {/* Thanh công thức fx giống Excel */}
        <div className="flex items-center gap-2 rounded border border-slate-300 bg-slate-50 px-2 py-1 text-xs">
          <span className="w-10 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-center font-mono font-semibold text-emerald-700">
            {activeRef}
          </span>
          <span className="font-serif font-bold italic text-slate-500">fx</span>
          <input
            value={activeRaw}
            onChange={(e) => updateCell(selected.r, selected.c, e.target.value)}
            placeholder="Nhập chữ, số hoặc công thức (=SUM(B2:B4), =B2*C2, =AVERAGE(...))"
            className="flex-1 bg-white px-2 py-0.5 font-mono text-xs outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>

        {/* Lưới bảng tính A-J */}
        <div className="max-h-72 overflow-auto rounded border border-slate-300">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="bg-emerald-50 text-slate-600">
                <th className="w-8 border border-slate-300 py-1 text-center font-medium">
                  #
                </th>
                {Array.from({ length: colCount }).map((_, ci) => (
                  <th
                    key={ci}
                    className="min-w-[100px] border border-slate-300 py-1 text-center font-semibold"
                  >
                    {COL_LETTERS[ci]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {grid.map((row, ri) => (
                <tr key={ri}>
                  <td className="border border-slate-300 bg-slate-50 text-center font-medium text-slate-500">
                    {ri + 1}
                  </td>
                  {row.map((cell, ci) => {
                    const isSel = selected.r === ri && selected.c === ci;
                    const displayVal = isSel ? cell : evalExcelCell(cell, grid);
                    return (
                      <td
                        key={ci}
                        onClick={() => setSelected({ r: ri, c: ci })}
                        className={
                          "border p-0 " +
                          (isSel
                            ? "border-2 border-emerald-600 bg-emerald-50/30"
                            : "border-slate-300 bg-white")
                        }
                      >
                        <input
                          value={displayVal}
                          onFocus={() => setSelected({ r: ri, c: ci })}
                          onChange={(e) => updateCell(ri, ci, e.target.value)}
                          className="h-7 w-full bg-transparent px-1.5 text-xs outline-none"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between text-[11px] text-slate-500">
          <span>
            Mẹo: Hỗ trợ công thức <code>=SUM(B2:B4)</code>, <code>=AVERAGE(...)</code>,{" "}
            <code>=MIN(...)</code>, <code>=MAX(...)</code>, <code>=B2*C2</code>.
          </span>
          <button
            type="button"
            onClick={() =>
              setGrid(
                Array.from({ length: rowCount }, () =>
                  Array.from({ length: colCount }, () => "")
                )
              )
            }
            className="flex items-center gap-1 text-rose-600 hover:underline"
          >
            <Trash2 className="h-3 w-3" /> Xóa trắng lưới
          </button>
        </div>
      </div>
    </WdModal>
  );
}

/* ============================ THƯ VIỆN BẢNG NHANH (QUICK TABLES) ============================ */
export interface QuickTableTemplate {
  id: string;
  title: string;
  desc: string;
  html: string;
}

function buildCurrentMonthCalendarHtml(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthName = `THÁNG ${month + 1} / ${year}`;
  const firstDay = (new Date(year, month, 1).getDay() + 6) % 7; // Thứ 2 = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const rows: string[] = [];
  let day = 1;
  for (let w = 0; w < 6 && day <= daysInMonth; w++) {
    const cells: string[] = [];
    for (let d = 0; d < 7; d++) {
      if ((w === 0 && d < firstDay) || day > daysInMonth) {
        cells.push("<td><p></p></td>");
      } else {
        cells.push(`<td><p style="text-align:center">${day}</p></td>`);
        day++;
      }
    }
    rows.push(`<tr>${cells.join("")}</tr>`);
  }

  return `<h3 style="text-align:center">${monthName}</h3><table><tbody><tr><th>T2</th><th>T3</th><th>T4</th><th>T5</th><th>T6</th><th>T7</th><th>CN</th></tr>${rows.join("")}</tbody></table><p></p>`;
}

export function useQuickTableTemplates(): QuickTableTemplate[] {
  return useMemo(
    () => [
      {
        id: "calendar-month",
        title: "Lịch tháng hiện tại (Calendar 1)",
        desc: "Tự động tạo lịch tháng theo ngày hôm nay (T2–CN)",
        html: buildCurrentMonthCalendarHtml(),
      },
      {
        id: "tabular-list",
        title: "Danh sách bảng (Tabular List)",
        desc: "Bảng 2 cột liệt kê vật dụng / hạng mục cần chuẩn bị",
        html: "<table><tbody><tr><th>Hạng mục</th><th>Số lượng cần</th></tr><tr><td><p>Sách giáo khoa</p></td><td><p>1 bộ</p></td></tr><tr><td><p>Vở ghi chép</p></td><td><p>5 quyển</p></td></tr><tr><td><p>Bút viết &amp; Thước kẻ</p></td><td><p>2 bộ</p></td></tr><tr><td><p>Máy tính cầm tay</p></td><td><p>1 chiếc</p></td></tr></tbody></table><p></p>",
      },
      {
        id: "with-subheads",
        title: "Bảng có tiêu đề phụ (With Subheads)",
        desc: "Báo cáo thống kê có hàng phân nhóm rõ ràng",
        html: "<h3>Thống kê kết quả học tập học kỳ</h3><table><tbody><tr><th>Đơn vị / Lớp</th><th>Học sinh mới</th><th>Hoàn thành tốt</th><th>Tăng trưởng</th></tr><tr><td colspan=\"4\"><p><strong><em>Khối Trung học cơ sở</em></strong></p></td></tr><tr><td><p>Lớp 8A1</p></td><td><p>38</p></td><td><p>35</p></td><td><p>+12%</p></td></tr><tr><td><p>Lớp 9A1</p></td><td><p>40</p></td><td><p>39</p></td><td><p>+15%</p></td></tr><tr><td colspan=\"4\"><p><strong><em>Khối Trung học phổ thông</em></strong></p></td></tr><tr><td><p>Lớp 12A1</p></td><td><p>42</p></td><td><p>41</p></td><td><p>+18%</p></td></tr></tbody></table><p></p>",
      },
      {
        id: "matrix",
        title: "Bảng Ma trận so sánh (Matrix)",
        desc: "So sánh đa tiêu chí 4×4 dùng cho kế hoạch & báo cáo",
        html: "<table><tbody><tr><th>Tiêu chí</th><th>Phương án A</th><th>Phương án B</th><th>Phương án C</th></tr><tr><td><p><strong>Chi phí</strong></p></td><td><p>Thấp</p></td><td><p>Trung bình</p></td><td><p>Cao</p></td></tr><tr><td><p><strong>Hiệu quả</strong></p></td><td><p>Khá</p></td><td><p>Tốt</p></td><td><p>Rất tốt</p></td></tr><tr><td><p><strong>Thời gian</strong></p></td><td><p>Nhanh</p></td><td><p>Vừa phải</p></td><td><p>Dài</p></td></tr></tbody></table><p></p>",
      },
      {
        id: "gradebook",
        title: "Bảng điểm học sinh (Điểm 10⁺)",
        desc: "Mẫu bảng điểm Toán – Lý – Hóa – Văn chuẩn lớp học",
        html: "<table><tbody><tr><th>STT</th><th>Họ và tên</th><th>Toán</th><th>Ngữ văn</th><th>Tiếng Anh</th><th>Xếp loại</th></tr><tr><td><p>1</p></td><td><p>Nguyễn Văn An</p></td><td><p>9.5</p></td><td><p>8.5</p></td><td><p>9.0</p></td><td><p>Giỏi</p></td></tr><tr><td><p>2</p></td><td><p>Trần Thị Bình</p></td><td><p>9.0</p></td><td><p>9.0</p></td><td><p>9.5</p></td><td><p>Xuất sắc</p></td></tr></tbody></table><p></p>",
      },
      {
        id: "weekly-schedule",
        title: "Thời khóa biểu tuần (Schedule)",
        desc: "Khung thời khóa biểu từ Thứ 2 đến Thứ 7",
        html: "<h3>THỜI KHÓA BIỂU</h3><table><tbody><tr><th>Tiết</th><th>Thứ 2</th><th>Thứ 3</th><th>Thứ 4</th><th>Thứ 5</th><th>Thứ 6</th><th>Thứ 7</th></tr><tr><td><p>Tiết 1</p></td><td><p>Chào cờ</p></td><td><p>Toán</p></td><td><p>Ngữ văn</p></td><td><p>Tiếng Anh</p></td><td><p>Vật lí</p></td><td><p>Hóa học</p></td></tr><tr><td><p>Tiết 2</p></td><td><p>Toán</p></td><td><p>Toán</p></td><td><p>Ngữ văn</p></td><td><p>Tiếng Anh</p></td><td><p>Sinh học</p></td><td><p>Tin học</p></td></tr></tbody></table><p></p>",
      },
    ],
    []
  );
}

export interface QuickTablesModalProps {
  onClose: () => void;
  onInsertHtml: (html: string) => void;
}

/** Hộp thoại Thư viện Bảng nhanh (Quick Tables Gallery) chuẩn Microsoft Word 2024. */
export function QuickTablesModal({ onClose, onInsertHtml }: QuickTablesModalProps) {
  const templates = useQuickTableTemplates();

  return (
    <WdModal
      title="Thư viện Bảng nhanh (Quick Tables)"
      width={620}
      onClose={onClose}
      footer={<WdButton onClick={onClose}>Đóng</WdButton>}
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {templates.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            onClick={() => {
              onInsertHtml(tpl.html);
              onClose();
            }}
            className="flex flex-col items-start rounded-lg border border-slate-200 bg-slate-50 p-3 text-left transition hover:border-[#185abd] hover:bg-[#eef4fc]"
          >
            <span className="text-[13px] font-semibold text-[#185abd]">
              {tpl.title}
            </span>
            <span className="mt-1 text-[11px] text-slate-600">{tpl.desc}</span>
          </button>
        ))}
      </div>
    </WdModal>
  );
}
