"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  LineChart,
  PieChart,
  Search,
  Sparkles,
  TableProperties,
  Target,
} from "lucide-react";
import { WdButton, WdModal, inputCls } from "../worddocs/wdUi";
import {
  EXCEL_COLS,
  cellAddr,
  cellKey,
  type SheetCell,
  type SheetData,
} from "./excelTypes";
import {
  EXCEL_FUNCTION_CATALOG,
  evaluateCell,
  extractPrecedents,
  formatCellValue,
  runGoalSeek,
  scanFormulaErrors,
  type ExcelFuncDoc,
} from "./excelFormula";

/* ============================ 1. HỘP THOẠI CHÈN HÀM (INSERT FUNCTION fx) ============================ */

const CAT_LABELS: Array<{ id: "all" | ExcelFuncDoc["category"]; label: string }> = [
  { id: "all", label: "Tất cả" },
  { id: "math", label: "Toán học" },
  { id: "stat", label: "Thống kê" },
  { id: "logic", label: "Logic" },
  { id: "text", label: "Văn bản" },
  { id: "lookup", label: "Tra cứu" },
  { id: "date", label: "Ngày giờ" },
  { id: "finance", label: "Tài chính" },
];

export function InsertFunctionModal({
  onInsert,
  onClose,
}: {
  onInsert: (formula: string) => void;
  onClose: () => void;
}) {
  const [cat, setCat] = useState<"all" | ExcelFuncDoc["category"]>("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<ExcelFuncDoc>(
    EXCEL_FUNCTION_CATALOG[0]!
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXCEL_FUNCTION_CATALOG.filter((f) => {
      if (cat !== "all" && f.category !== cat) return false;
      if (!q) return true;
      return (
        f.name.toLowerCase().includes(q) ||
        f.desc.toLowerCase().includes(q) ||
        f.syntax.toLowerCase().includes(q)
      );
    });
  }, [cat, query]);

  return (
    <WdModal
      title="Chèn hàm (Insert Function — fx)"
      onClose={onClose}
      width={620}
      footer={
        <>
          <WdButton onClick={onClose}>Đóng</WdButton>
          <WdButton
            primary
            onClick={() => {
              onInsert(selected.sample);
              onClose();
            }}
          >
            Chèn vào ô
          </WdButton>
        </>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded border border-slate-300 bg-white px-2.5 py-1.5">
          <Search className="h-4 w-4 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm hàm (VD: SUM, XLOOKUP, IF, PMT, AVERAGEIF...)"
            className="w-full bg-transparent text-xs outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {CAT_LABELS.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCat(c.id)}
              className={
                "rounded-full px-2.5 py-1 text-[11px] font-medium transition cursor-pointer " +
                (cat === c.id
                  ? "bg-[#107c41] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200")
              }
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="max-h-56 overflow-y-auto rounded border border-slate-200 divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="p-4 text-center text-xs text-slate-500">
              Không tìm thấy hàm phù hợp.
            </div>
          ) : (
            filtered.map((f) => {
              const active = selected.name === f.name;
              return (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => setSelected(f)}
                  onDoubleClick={() => {
                    onInsert(f.sample);
                    onClose();
                  }}
                  className={
                    "flex w-full items-center justify-between px-3 py-2 text-left text-xs transition cursor-pointer " +
                    (active ? "bg-emerald-50 text-[#107c41]" : "hover:bg-slate-50")
                  }
                >
                  <div>
                    <span className="font-mono font-bold">{f.name}</span>
                    <span className="ml-2 text-slate-600">{f.desc}</span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    {f.category}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="rounded-md border border-emerald-200 bg-emerald-50/60 p-3 text-xs">
          <div className="font-mono font-bold text-[#107c41]">
            {selected.syntax}
          </div>
          <p className="mt-1 text-slate-700">{selected.desc}</p>
          <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-600">
            <span className="font-semibold">Mẫu chèn:</span>
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-[#107c41] border border-emerald-200">
              {selected.sample}
            </code>
          </div>
        </div>
      </div>
    </WdModal>
  );
}

/* ============================ 2. KIỂM TOÁN CÔNG THỨC & KIỂM TRA LỖI (CHƯƠNG 3) ============================ */

export function FormulaAuditModal({
  sheet,
  activeR,
  activeC,
  initialTab = "errors",
  onJumpToCell,
  onClose,
}: {
  sheet: SheetData;
  activeR: number;
  activeC: number;
  initialTab?: "errors" | "evaluate";
  onJumpToCell: (r: number, c: number) => void;
  onClose: () => void;
}) {
  const [subTab, setSubTab] = useState<"errors" | "evaluate">(initialTab);
  const errors = useMemo(() => scanFormulaErrors(sheet.cells), [sheet.cells]);

  const activeAddr = cellAddr(activeR, activeC);
  const activeCell = sheet.cells[cellKey(activeR, activeC)];
  const activeRaw = activeCell?.raw ?? "";
  const precedents = useMemo(() => extractPrecedents(activeRaw), [activeRaw]);
  const evaluated = useMemo(
    () =>
      activeRaw
        ? evaluateCell(activeRaw, sheet.cells, new Set([cellKey(activeR, activeC)]), {
            r: activeR,
            c: activeC,
          })
        : "",
    [activeC, activeR, activeRaw, sheet.cells]
  );

  return (
    <WdModal
      title="Kiểm toán công thức (Formula Auditing)"
      onClose={onClose}
      width={560}
      footer={<WdButton onClick={onClose}>Đóng</WdButton>}
    >
      <div className="space-y-3">
        <div className="flex gap-2 border-b border-slate-200 pb-2">
          <button
            type="button"
            onClick={() => setSubTab("errors")}
            className={
              "rounded px-3 py-1 text-xs font-semibold cursor-pointer " +
              (subTab === "errors"
                ? "bg-[#107c41] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200")
            }
          >
            Kiểm tra lỗi ({errors.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("evaluate")}
            className={
              "rounded px-3 py-1 text-xs font-semibold cursor-pointer " +
              (subTab === "evaluate"
                ? "bg-[#107c41] text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200")
            }
          >
            Đánh giá công thức ({activeAddr})
          </button>
        </div>

        {subTab === "errors" ? (
          errors.length === 0 ? (
            <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
              <CheckCircle2 className="h-5 w-5 text-[#107c41]" />
              <span>
                Không phát hiện lỗi công thức nào trên trang tính{" "}
                <strong>{sheet.name}</strong>!
              </span>
            </div>
          ) : (
            <div className="max-h-64 overflow-y-auto rounded border border-slate-200 divide-y divide-slate-100">
              {errors.map((err) => (
                <div
                  key={err.addr}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-rose-500" />
                    <span className="font-mono font-bold text-slate-800">
                      {err.addr}
                    </span>
                    <span className="rounded bg-rose-100 px-1.5 py-0.5 font-mono font-semibold text-rose-700">
                      {err.error}
                    </span>
                    <code className="truncate text-slate-500">{err.raw}</code>
                  </div>
                  <WdButton
                    onClick={() => {
                      onJumpToCell(err.r, err.c);
                      onClose();
                    }}
                  >
                    Đi tới ô
                  </WdButton>
                </div>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-3 text-xs">
            <div className="rounded border border-slate-200 bg-slate-50 p-3">
              <div className="text-[11px] font-semibold text-slate-500">
                Ô đang chọn: {activeAddr}
              </div>
              <div className="mt-1 font-mono text-sm font-semibold text-slate-800">
                {activeRaw || "(Ô trống)"}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-slate-500">Kết quả tính toán:</span>
                <span className="rounded bg-emerald-100 px-2 py-0.5 font-mono font-bold text-[#107c41]">
                  {formatCellValue(evaluated, activeCell?.style) || "(Trống)"}
                </span>
              </div>
            </div>

            <div>
              <div className="mb-1.5 font-semibold text-slate-700">
                Các ô tiền lệ (Precedents — {precedents.length} ô):
              </div>
              {precedents.length === 0 ? (
                <p className="text-slate-500">
                  Ô này không tham chiếu tới ô nào khác.
                </p>
              ) : (
                <div className="max-h-44 overflow-y-auto rounded border border-slate-200 divide-y divide-slate-100">
                  {precedents.map((p) => {
                    const pAddr = cellAddr(p.r, p.c);
                    const pCell = sheet.cells[cellKey(p.r, p.c)];
                    const pRaw = pCell?.raw ?? "";
                    const pVal = pRaw
                      ? evaluateCell(pRaw, sheet.cells, new Set([cellKey(p.r, p.c)]), p)
                      : "";
                    return (
                      <div
                        key={pAddr}
                        className="flex items-center justify-between px-3 py-1.5"
                      >
                        <div className="flex items-center gap-2 font-mono">
                          <span className="font-bold text-blue-700">{pAddr}</span>
                          <span className="text-slate-400">=</span>
                          <span className="text-slate-600">{pRaw || "(trống)"}</span>
                        </div>
                        <span className="font-mono font-semibold text-[#107c41]">
                          → {pVal || "0"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </WdModal>
  );
}

/* ============================ 3. GOAL SEEK — TÌM KIẾM MỤC TIÊU (CHƯƠNG 19) ============================ */

export function GoalSeekModal({
  sheet,
  defaultTargetAddr,
  onApply,
  onClose,
}: {
  sheet: SheetData;
  defaultTargetAddr: string;
  onApply: (changingAddr: string, solvedValue: number) => void;
  onClose: () => void;
}) {
  const [targetAddr, setTargetAddr] = useState(defaultTargetAddr);
  const [desiredVal, setDesiredVal] = useState("1000000");
  const [changingAddr, setChangingAddr] = useState("B4");
  const [result, setResult] = useState<{
    ok: boolean;
    value: number;
    achieved: number;
    message: string;
  } | null>(null);

  const handleSolve = () => {
    const desired = Number.parseFloat(desiredVal);
    if (!Number.isFinite(desired)) {
      setResult({
        ok: false,
        value: 0,
        achieved: 0,
        message: "Giá trị mong muốn phải là một số hợp lệ.",
      });
      return;
    }
    const res = runGoalSeek(targetAddr, desired, changingAddr, sheet.cells);
    setResult(res);
  };

  return (
    <WdModal
      title="Goal Seek — Tìm kiếm mục tiêu (What-If Analysis)"
      onClose={onClose}
      width={460}
      footer={
        <>
          <WdButton onClick={onClose}>Đóng</WdButton>
          <WdButton onClick={handleSolve}>Giải mục tiêu</WdButton>
          {result && result.ok && (
            <WdButton
              primary
              onClick={() => {
                onApply(changingAddr, result.value);
                onClose();
              }}
            >
              Áp dụng giá trị
            </WdButton>
          )}
        </>
      }
    >
      <div className="space-y-3 text-xs">
        <div className="flex items-start gap-2 rounded bg-emerald-50 p-2.5 text-emerald-900 border border-emerald-200">
          <Target className="mt-0.5 h-4 w-4 shrink-0 text-[#107c41]" />
          <p>
            Tìm giá trị đầu vào của một ô để ô chứa công thức đạt đúng con số
            mục tiêu mong muốn (thuật toán Secant/Newton-Raphson).
          </p>
        </div>

        <label className="block">
          <span className="mb-1 block font-semibold text-slate-700">
            Ô mục tiêu chứa công thức (Set cell):
          </span>
          <input
            value={targetAddr}
            onChange={(e) => setTargetAddr(e.target.value.toUpperCase())}
            placeholder="VD: D6"
            className={inputCls}
          />
        </label>

        <label className="block">
          <span className="mb-1 block font-semibold text-slate-700">
            Giá trị mong muốn (To value):
          </span>
          <input
            value={desiredVal}
            onChange={(e) => setDesiredVal(e.target.value)}
            placeholder="VD: 500000"
            className={inputCls}
          />
        </label>

        <label className="block">
          <span className="mb-1 block font-semibold text-slate-700">
            Bằng cách thay đổi ô (By changing cell):
          </span>
          <input
            value={changingAddr}
            onChange={(e) => setChangingAddr(e.target.value.toUpperCase())}
            placeholder="VD: B4"
            className={inputCls}
          />
        </label>

        {result && (
          <div
            className={
              "rounded border p-2.5 font-medium " +
              (result.ok
                ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                : "border-amber-300 bg-amber-50 text-amber-800")
            }
          >
            {result.message}
          </div>
        )}
      </div>
    </WdModal>
  );
}

/* ============================ 4. BIỂU ĐỒ TRỰC QUAN (SVG BAR / LINE / PIE) ============================ */

const CHART_COLORS = [
  "#107c41",
  "#2563eb",
  "#d97706",
  "#7c3aed",
  "#dc2626",
  "#0891b2",
  "#db2777",
  "#4f46e5",
];

export function ChartModal({
  sheet,
  minR,
  maxR,
  minC,
  maxC,
  initialType = "bar",
  onClose,
}: {
  sheet: SheetData;
  minR: number;
  maxR: number;
  minC: number;
  maxC: number;
  initialType?: "bar" | "line" | "pie";
  onClose: () => void;
}) {
  const [chartType, setChartType] = useState<"bar" | "line" | "pie">(initialType);

  const dataPoints = useMemo(() => {
    const pts: Array<{ label: string; value: number }> = [];
    // Nếu người dùng chọn vùng nhiều hàng -> đọc theo vùng chọn; nếu chỉ chọn 1 ô -> tự quét dữ liệu
    const useSelection = maxR > minR || maxC > minC;
    const rStart = useSelection ? minR : 0;
    const rEnd = useSelection ? maxR : Math.min(sheet.rows - 1, 30);
    const labelCol = useSelection ? minC : 0;
    const valCol = useSelection ? (maxC > minC ? maxC : minC) : 1;

    for (let r = rStart; r <= rEnd; r++) {
      const lblRaw = sheet.cells[cellKey(r, labelCol)]?.raw ?? "";
      const valRaw = sheet.cells[cellKey(r, valCol)]?.raw ?? "";
      if (!valRaw.trim()) continue;
      const evaluated = evaluateCell(valRaw, sheet.cells);
      const num = Number.parseFloat(evaluated);
      if (!Number.isFinite(num)) continue;
      const lblEval =
        labelCol === valCol
          ? cellAddr(r, labelCol)
          : evaluateCell(lblRaw, sheet.cells) || `Hàng ${r + 1}`;
      pts.push({ label: lblEval, value: num });
    }
    return pts.slice(0, 12);
  }, [maxC, maxR, minC, minR, sheet.cells, sheet.rows]);

  const maxVal = Math.max(1, ...dataPoints.map((d) => Math.abs(d.value)));
  const totalVal = dataPoints.reduce((s, d) => s + Math.max(0, d.value), 0) || 1;

  return (
    <WdModal
      title="Biểu đồ trực quan (ExcelSheets Chart)"
      onClose={onClose}
      width={660}
      footer={<WdButton onClick={onClose}>Đóng</WdButton>}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setChartType("bar")}
              className={
                "flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold cursor-pointer " +
                (chartType === "bar"
                  ? "bg-[#107c41] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200")
              }
            >
              <BarChart3 className="h-3.5 w-3.5" /> Biểu đồ Cột
            </button>
            <button
              type="button"
              onClick={() => setChartType("line")}
              className={
                "flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold cursor-pointer " +
                (chartType === "line"
                  ? "bg-[#107c41] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200")
              }
            >
              <LineChart className="h-3.5 w-3.5" /> Biểu đồ Đường
            </button>
            <button
              type="button"
              onClick={() => setChartType("pie")}
              className={
                "flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold cursor-pointer " +
                (chartType === "pie"
                  ? "bg-[#107c41] text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200")
              }
            >
              <PieChart className="h-3.5 w-3.5" /> Biểu đồ Tròn
            </button>
          </div>
          <span className="text-[11px] text-slate-500">
            {dataPoints.length} điểm dữ liệu
          </span>
        </div>

        {dataPoints.length === 0 ? (
          <div className="rounded border border-amber-200 bg-amber-50 p-6 text-center text-xs text-amber-800">
            Chưa tìm thấy cột dữ liệu số. Hãy bôi đen 2 cột (Nhãn &amp; Giá trị số)
            rồi bấm lại nút Biểu đồ.
          </div>
        ) : chartType === "bar" ? (
          <svg
            viewBox="0 0 580 260"
            className="w-full rounded border border-slate-200 bg-white"
          >
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const y = 215 - t * 180;
              return (
                <g key={t}>
                  <line
                    x1={48}
                    y1={y}
                    x2={560}
                    y2={y}
                    stroke="#e2e8f0"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={42}
                    y={y + 4}
                    textAnchor="end"
                    fontSize={9}
                    fill="#64748b"
                  >
                    {Math.round(maxVal * t).toLocaleString("vi-VN")}
                  </text>
                </g>
              );
            })}
            {dataPoints.map((d, i) => {
              const slotW = 500 / dataPoints.length;
              const barW = Math.min(44, slotW * 0.65);
              const x = 56 + i * slotW + (slotW - barW) / 2;
              const h = Math.max(2, (Math.abs(d.value) / maxVal) * 180);
              const y = 215 - h;
              const color = CHART_COLORS[i % CHART_COLORS.length]!;
              return (
                <g key={`${d.label}-${i}`}>
                  <rect x={x} y={y} width={barW} height={h} rx={3} fill={color} />
                  <text
                    x={x + barW / 2}
                    y={y - 4}
                    textAnchor="middle"
                    fontSize={9}
                    fontWeight={600}
                    fill="#334155"
                  >
                    {d.value.toLocaleString("vi-VN")}
                  </text>
                  <text
                    x={x + barW / 2}
                    y={234}
                    textAnchor="middle"
                    fontSize={9}
                    fill="#475569"
                  >
                    {d.label.length > 10 ? `${d.label.slice(0, 9)}…` : d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        ) : chartType === "line" ? (
          <svg
            viewBox="0 0 580 260"
            className="w-full rounded border border-slate-200 bg-white"
          >
            {[0, 0.5, 1].map((t) => {
              const y = 215 - t * 180;
              return (
                <line
                  key={t}
                  x1={48}
                  y1={y}
                  x2={560}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
              );
            })}
            <polyline
              fill="none"
              stroke="#107c41"
              strokeWidth={2.5}
              points={dataPoints
                .map((d, i) => {
                  const x =
                    dataPoints.length === 1
                      ? 300
                      : 65 + (i * 470) / (dataPoints.length - 1);
                  const y = 215 - (Math.abs(d.value) / maxVal) * 180;
                  return `${x},${y}`;
                })
                .join(" ")}
            />
            {dataPoints.map((d, i) => {
              const x =
                dataPoints.length === 1
                  ? 300
                  : 65 + (i * 470) / (dataPoints.length - 1);
              const y = 215 - (Math.abs(d.value) / maxVal) * 180;
              return (
                <g key={`${d.label}-${i}`}>
                  <circle cx={x} cy={y} r={4.5} fill="#107c41" stroke="#fff" strokeWidth={1.5} />
                  <text
                    x={x}
                    y={y - 8}
                    textAnchor="middle"
                    fontSize={9}
                    fontWeight={600}
                    fill="#107c41"
                  >
                    {d.value.toLocaleString("vi-VN")}
                  </text>
                  <text
                    x={x}
                    y={236}
                    textAnchor="middle"
                    fontSize={9}
                    fill="#475569"
                  >
                    {d.label.length > 10 ? `${d.label.slice(0, 9)}…` : d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        ) : (
          <div className="flex flex-col items-center gap-4 rounded border border-slate-200 bg-white p-4 sm:flex-row">
            <svg viewBox="0 0 220 220" className="h-52 w-52 shrink-0">
              {(() => {
                let accAngle = -Math.PI / 2;
                return dataPoints.map((d, i) => {
                  const ratio = Math.max(0, d.value) / totalVal;
                  const angle = ratio * Math.PI * 2;
                  const x1 = 110 + 95 * Math.cos(accAngle);
                  const y1 = 110 + 95 * Math.sin(accAngle);
                  const nextAngle = accAngle + angle;
                  const x2 = 110 + 95 * Math.cos(nextAngle);
                  const y2 = 110 + 95 * Math.sin(nextAngle);
                  const largeArc = angle > Math.PI ? 1 : 0;
                  const pathD =
                    ratio >= 0.999
                      ? `M 110 15 A 95 95 0 1 1 109.9 15 Z`
                      : `M 110 110 L ${x1} ${y1} A 95 95 0 ${largeArc} 1 ${x2} ${y2} Z`;
                  accAngle = nextAngle;
                  return (
                    <path
                      key={`${d.label}-${i}`}
                      d={pathD}
                      fill={CHART_COLORS[i % CHART_COLORS.length]}
                      stroke="#ffffff"
                      strokeWidth={1.5}
                    />
                  );
                });
              })()}
            </svg>
            <div className="grid flex-1 grid-cols-1 gap-1.5 text-xs">
              {dataPoints.map((d, i) => (
                <div key={`${d.label}-${i}`} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-3 w-3 shrink-0 rounded-xs"
                      style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                    />
                    <span className="truncate text-slate-700">{d.label}</span>
                  </div>
                  <span className="font-mono font-semibold text-slate-800">
                    {d.value.toLocaleString("vi-VN")} (
                    {((Math.max(0, d.value) / totalVal) * 100).toFixed(1)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </WdModal>
  );
}

/* ============================ 5. PIVOTTABLE MINI (CHƯƠNG 16) ============================ */

type PivotAgg = "SUM" | "AVERAGE" | "COUNT" | "MAX" | "MIN";

export function PivotTableModal({
  sheet,
  onCreatePivotSheet,
  onClose,
}: {
  sheet: SheetData;
  onCreatePivotSheet: (
    title: string,
    cells: Record<string, SheetCell>
  ) => void;
  onClose: () => void;
}) {
  // Tự động nhận diện hàng tiêu đề (hàng đầu tiên có >= 2 ô chứa chữ)
  const headerRow = useMemo(() => {
    for (let r = 0; r < Math.min(sheet.rows, 10); r++) {
      let filled = 0;
      for (let c = 0; c < sheet.cols; c++) {
        if ((sheet.cells[cellKey(r, c)]?.raw ?? "").trim()) filled++;
      }
      if (filled >= 2) return r;
    }
    return 0;
  }, [sheet.cells, sheet.cols, sheet.rows]);

  const columns = useMemo(() => {
    const list: Array<{ col: number; label: string }> = [];
    for (let c = 0; c < sheet.cols; c++) {
      const raw = sheet.cells[cellKey(headerRow, c)]?.raw ?? "";
      if (raw.trim()) {
        list.push({ col: c, label: `${EXCEL_COLS[c]} — ${raw.trim()}` });
      }
    }
    return list.length > 0 ? list : [{ col: 0, label: "Cột A" }];
  }, [headerRow, sheet.cells, sheet.cols]);

  const [groupCol, setGroupCol] = useState<number>(columns[0]?.col ?? 0);
  const [valueCol, setValueCol] = useState<number>(
    columns[1]?.col ?? columns[0]?.col ?? 0
  );
  const [agg, setAgg] = useState<PivotAgg>("SUM");

  const summaryRows = useMemo(() => {
    const groups = new Map<string, number[]>();
    for (let r = headerRow + 1; r < sheet.rows; r++) {
      const gRaw = sheet.cells[cellKey(r, groupCol)]?.raw ?? "";
      if (!gRaw.trim()) continue;
      const gLabel = evaluateCell(gRaw, sheet.cells).trim();
      if (!gLabel) continue;
      const vRaw = sheet.cells[cellKey(r, valueCol)]?.raw ?? "";
      const vNum = Number.parseFloat(evaluateCell(vRaw, sheet.cells));
      const arr = groups.get(gLabel) ?? [];
      if (Number.isFinite(vNum)) arr.push(vNum);
      else if (agg === "COUNT") arr.push(1);
      groups.set(gLabel, arr);
    }

    const out: Array<{ group: string; result: number; count: number }> = [];
    groups.forEach((nums, group) => {
      let res = 0;
      if (agg === "COUNT") res = nums.length;
      else if (agg === "SUM") res = nums.reduce((a, b) => a + b, 0);
      else if (agg === "AVERAGE")
        res = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
      else if (agg === "MAX") res = nums.length ? Math.max(...nums) : 0;
      else if (agg === "MIN") res = nums.length ? Math.min(...nums) : 0;
      out.push({ group, result: Number(res.toFixed(2)), count: nums.length });
    });
    return out;
  }, [agg, groupCol, headerRow, sheet.cells, sheet.rows, valueCol]);

  const handleGenerate = () => {
    const cells: Record<string, SheetCell> = {
      "0,0": {
        raw: `BẢNG TỔNG HỢP PIVOTTABLE (${agg})`,
        style: { bold: true, fontSize: 13, color: "#107c41" },
      },
      "2,0": {
        raw: columns.find((c) => c.col === groupCol)?.label ?? "Nhóm",
        style: { bold: true, bgColor: "#107c41", color: "#ffffff", border: true },
      },
      "2,1": {
        raw: `${agg} (${columns.find((c) => c.col === valueCol)?.label ?? "Giá trị"})`,
        style: {
          bold: true,
          bgColor: "#107c41",
          color: "#ffffff",
          align: "right",
          border: true,
        },
      },
      "2,2": {
        raw: "Số dòng",
        style: {
          bold: true,
          bgColor: "#107c41",
          color: "#ffffff",
          align: "right",
          border: true,
        },
      },
    };
    summaryRows.forEach((row, idx) => {
      const r = idx + 3;
      const bg = idx % 2 === 1 ? "#f0fdf4" : "#ffffff";
      cells[cellKey(r, 0)] = { raw: row.group, style: { bgColor: bg, border: true } };
      cells[cellKey(r, 1)] = {
        raw: String(row.result),
        style: { bgColor: bg, align: "right", border: true, numFmt: "number" },
      };
      cells[cellKey(r, 2)] = {
        raw: String(row.count),
        style: { bgColor: bg, align: "right", border: true },
      };
    });
    const totalR = summaryRows.length + 3;
    cells[cellKey(totalR, 0)] = {
      raw: "Tổng cộng",
      style: { bold: true, bgColor: "#dcfce7", border: true },
    };
    cells[cellKey(totalR, 1)] = {
      raw:
        summaryRows.length > 0
          ? `=SUM(B4:B${totalR})`
          : "0",
      style: {
        bold: true,
        bgColor: "#dcfce7",
        align: "right",
        border: true,
        numFmt: "number",
      },
    };
    cells[cellKey(totalR, 2)] = {
      raw:
        summaryRows.length > 0
          ? `=SUM(C4:C${totalR})`
          : "0",
      style: { bold: true, bgColor: "#dcfce7", align: "right", border: true },
    };

    onCreatePivotSheet(`Pivot_${sheet.name}`, cells);
    onClose();
  };

  return (
    <WdModal
      title="Tạo PivotTable tổng hợp dữ liệu"
      onClose={onClose}
      width={560}
      footer={
        <>
          <WdButton onClick={onClose}>Đóng</WdButton>
          <WdButton
            primary
            disabled={summaryRows.length === 0}
            onClick={handleGenerate}
          >
            Tạo Sheet PivotTable mới
          </WdButton>
        </>
      }
    >
      <div className="space-y-3 text-xs">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <label className="block">
            <span className="mb-1 block font-semibold text-slate-700">
              Cột phân nhóm (Rows):
            </span>
            <select
              value={groupCol}
              onChange={(e) => setGroupCol(Number(e.target.value))}
              className={inputCls}
            >
              {columns.map((c) => (
                <option key={c.col} value={c.col}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block font-semibold text-slate-700">
              Cột giá trị (Values):
            </span>
            <select
              value={valueCol}
              onChange={(e) => setValueCol(Number(e.target.value))}
              className={inputCls}
            >
              {columns.map((c) => (
                <option key={c.col} value={c.col}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block font-semibold text-slate-700">
              Phép tính:
            </span>
            <select
              value={agg}
              onChange={(e) => setAgg(e.target.value as PivotAgg)}
              className={inputCls}
            >
              <option value="SUM">SUM (Tổng)</option>
              <option value="AVERAGE">AVERAGE (Trung bình)</option>
              <option value="COUNT">COUNT (Đếm)</option>
              <option value="MAX">MAX (Lớn nhất)</option>
              <option value="MIN">MIN (Nhỏ nhất)</option>
            </select>
          </label>
        </div>

        <div className="max-h-52 overflow-y-auto rounded border border-slate-200">
          {summaryRows.length === 0 ? (
            <div className="flex items-center justify-center gap-2 p-6 text-slate-500">
              <TableProperties className="h-4 w-4" />
              <span>Chưa có đủ dữ liệu dưới hàng tiêu đề để tổng hợp.</span>
            </div>
          ) : (
            <table className="w-full border-collapse text-xs">
              <thead className="bg-emerald-50 text-[#107c41]">
                <tr>
                  <th className="border-b border-slate-200 px-3 py-1.5 text-left">
                    Nhóm
                  </th>
                  <th className="border-b border-slate-200 px-3 py-1.5 text-right">
                    {agg}
                  </th>
                  <th className="border-b border-slate-200 px-3 py-1.5 text-right">
                    Số dòng
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {summaryRows.map((row) => (
                  <tr key={row.group}>
                    <td className="px-3 py-1.5 font-medium">{row.group}</td>
                    <td className="px-3 py-1.5 text-right font-mono font-semibold text-[#107c41]">
                      {row.result.toLocaleString("vi-VN")}
                    </td>
                    <td className="px-3 py-1.5 text-right text-slate-500">
                      {row.count}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </WdModal>
  );
}

/* ============================ 7. HỘP THOẠI CHÈN Ô / XÓA Ô (INSERT / DELETE CELLS) ============================ */

export type CellShiftAction =
  | "shiftRight"
  | "shiftDown"
  | "shiftLeft"
  | "shiftUp"
  | "entireRow"
  | "entireCol";

export function InsertDeleteCellsModal({
  mode,
  onConfirm,
  onClose,
}: {
  mode: "insert" | "delete";
  onConfirm: (action: CellShiftAction) => void;
  onClose: () => void;
}) {
  const [choice, setChoice] = useState<CellShiftAction>(
    mode === "insert" ? "shiftDown" : "shiftUp"
  );

  const options: Array<{ value: CellShiftAction; label: string }> =
    mode === "insert"
      ? [
          { value: "shiftRight", label: "Dịch các ô sang phải (Shift cells right)" },
          { value: "shiftDown", label: "Dịch các ô xuống dưới (Shift cells down)" },
          { value: "entireRow", label: "Chèn cả hàng (Entire row)" },
          { value: "entireCol", label: "Chèn cả cột (Entire column)" },
        ]
      : [
          { value: "shiftLeft", label: "Dịch các ô sang trái (Shift cells left)" },
          { value: "shiftUp", label: "Dịch các ô lên trên (Shift cells up)" },
          { value: "entireRow", label: "Xóa cả hàng (Entire row)" },
          { value: "entireCol", label: "Xóa cả cột (Entire column)" },
        ];

  return (
    <WdModal
      title={mode === "insert" ? "Chèn ô (Insert Cells)" : "Xóa ô (Delete Cells)"}
      onClose={onClose}
      width={380}
      footer={
        <>
          <WdButton onClick={onClose}>Hủy</WdButton>
          <WdButton
            primary
            onClick={() => {
              onConfirm(choice);
              onClose();
            }}
          >
            OK
          </WdButton>
        </>
      }
    >
      <div className="space-y-2 text-xs">
        <div className="font-semibold text-slate-700">
          {mode === "insert" ? "Chọn kiểu chèn:" : "Chọn kiểu xóa:"}
        </div>
        {options.map((opt) => (
          <label
            key={opt.value}
            className="flex cursor-pointer items-center gap-2 rounded border border-slate-200 px-3 py-2 hover:bg-emerald-50/60"
          >
            <input
              type="radio"
              name="cellShift"
              checked={choice === opt.value}
              onChange={() => setChoice(opt.value)}
              className="accent-[#107c41]"
            />
            <span>{opt.label}</span>
          </label>
        ))}
      </div>
    </WdModal>
  );
}

/* ============================ 6. BẢNG PHÍM TẮT EXCEL 365 ============================ */

export function ShortcutsModal({ onClose }: { onClose: () => void }) {
  const items = [
    ["Ctrl + S", "Lưu sổ tính hiện tại"],
    ["Ctrl + C / Ctrl + V", "Sao chép / Dán vùng chọn (hỗ trợ TSV/Excel)"],
    ["Ctrl + ~ (hoặc `)", "Bật/tắt chế độ Hiện công thức (Show Formulas)"],
    ["F2 / Nhấp đúp ô", "Sửa trực tiếp nội dung hoặc công thức ô"],
    ["Enter / Tab / Mũi tên", "Di chuyển nhanh giữa các ô bảng tính"],
    ["Delete / Backspace", "Xóa nhanh dữ liệu vùng đang chọn"],
    ["Alt + =", "Chèn nhanh công thức AutoSum"],
  ];

  return (
    <WdModal
      title="Phím tắt & Mẹo ExcelSheets 365"
      onClose={onClose}
      width={480}
      footer={<WdButton onClick={onClose}>Đóng</WdButton>}
    >
      <div className="space-y-2 text-xs">
        <div className="flex items-center gap-2 rounded bg-emerald-50 p-2.5 text-emerald-900 border border-emerald-200">
          <Sparkles className="h-4 w-4 text-[#107c41]" />
          <span>
            Hỗ trợ hơn 60 hàm Excel 365 (SUMIF, XLOOKUP, VLOOKUP, IFS, PMT, NPV,
            TEXTJOIN...) và địa chỉ tuyệt đối <code>$A$1</code>.
          </span>
        </div>
        <div className="divide-y divide-slate-100 rounded border border-slate-200">
          {items.map(([key, desc]) => (
            <div key={key} className="flex items-center justify-between px-3 py-2">
              <kbd className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800 border border-slate-300">
                {key}
              </kbd>
              <span className="text-slate-600">{desc}</span>
            </div>
          ))}
        </div>
      </div>
    </WdModal>
  );
}
