"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Database,
  Eye,
  Image as ImageIcon,
  Plus,
  Replace,
  Shapes,
} from "lucide-react";
import MathContent from "../../components/MathContent";
import {
  cauHoiToExamQuestion,
  type ExamQuestion,
} from "../../lib/examEngine";
import {
  docMa,
  MA_MAU_DO_THI,
  MA_MAU_HINH,
  MUC_DO,
  sangTikz,
  TEN_LOAI,
  veSvg,
  type CauHoi,
  type LoaiCau,
} from "../../lib/schooli/tich-hop";

interface BankNode {
  node_id: string;
  ten_dang: string;
  trang_thai_kiem_dinh: string;
}

interface BankTs10 {
  ma: string;
  ten: string;
}

interface Math9BankResponse {
  approvedCount: number;
  sampleCount: number;
  nodes: BankNode[];
  ts10Types: BankTs10[];
  questions: CauHoi[];
}

interface Math9BankPanelProps {
  onAddQuestions: (
    questions: ExamQuestion[],
    label: string,
    mode: "append" | "replace"
  ) => void;
}

export default function Math9BankPanel({
  onAddQuestions,
}: Math9BankPanelProps) {
  const [data, setData] = useState<Math9BankResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [filterNode, setFilterNode] = useState("");
  const [filterTs10, setFilterTs10] = useState("");
  const [filterLevel, setFilterLevel] = useState("");
  const [filterType, setFilterType] = useState("");

  // Phần 4: công cụ xem trước ngôn ngữ vẽ .ve -> SVG / TikZ cho GV
  const [showVeTool, setShowVeTool] = useState(false);
  const [veCode, setVeCode] = useState(MA_MAU_HINH);
  const [showTikz, setShowTikz] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetch("/api/math9-bank?audience=teacher_preview")
      .then((res) => res.json())
      .then((json: Math9BankResponse) => {
        if (active) {
          setData(json);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setError("Không tải được dữ liệu kho Toán 9 tĩnh.");
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const filteredQuestions = useMemo(() => {
    if (!data) return [];
    return data.questions.filter((q) => {
      if (filterNode && q.nhan.ma_nut !== filterNode) return false;
      if (filterTs10 && q.nhan.dang_ts10 !== filterTs10) return false;
      if (filterLevel && q.nhan.muc_do !== filterLevel) return false;
      if (filterType && q.loai !== filterType) return false;
      return true;
    });
  }, [data, filterNode, filterTs10, filterLevel, filterType]);

  const vePreview = useMemo(() => {
    if (!showVeTool) return null;
    const model = docMa(veCode);
    if (model.loi.length > 0) {
      return {
        errors: model.loi,
        svgDataUri: null as string | null,
        tikz: "",
      };
    }
    const svg = veSvg(model);
    const svgDataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    return { errors: [] as string[], svgDataUri, tikz: sangTikz(model) };
  }, [showVeTool, veCode]);

  const hasFilters = Boolean(
    filterNode || filterTs10 || filterLevel || filterType
  );

  const handleAddSingle = (c: CauHoi) => {
    onAddQuestions(
      [cauHoiToExamQuestion(c)],
      `Đã thêm câu ${c.id} (${TEN_LOAI[c.loai]}) sang Xem trước.`,
      "append"
    );
  };

  const handleLoadFiltered = (mode: "append" | "replace") => {
    if (filteredQuestions.length === 0) return;
    const converted = filteredQuestions.map(cauHoiToExamQuestion);
    onAddQuestions(
      converted,
      mode === "replace"
        ? `Đã thay đề bằng ${converted.length} câu từ Kho Toán 9.`
        : `Đã thêm ${converted.length} câu từ Kho Toán 9 vào đề.`,
      mode
    );
  };

  return (
    <div className="space-y-3.5">
      {/* Lưu ý ngắn gọn về trạng thái kiểm định */}
      <div className="rounded-xl bg-amber-50/90 border border-amber-200 px-3 py-2.5 text-xs text-amber-950 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong>Kho Toán 9 tĩnh (chỉ đọc):</strong>{" "}
          <strong>{data?.approvedCount ?? 0} câu đã duyệt</strong> •{" "}
          <strong>{data?.sampleCount ?? 0} câu mẫu thử</strong> (
          <code>mau</code>/<code>chua_duyet</code> — dành cho GV xem thử &amp;
          kiểm định).
        </div>
      </div>

      {/* Bộ lọc 2x2 thoáng, dễ đọc tên dạng */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <select
          value={filterNode}
          onChange={(e) => setFilterNode(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#0072bc]"
        >
          <option value="">
            Tất cả nút KNTT ({data?.nodes.length ?? 57})
          </option>
          {(data?.nodes ?? []).map((n) => (
            <option key={n.node_id} value={n.node_id}>
              {n.node_id} — {n.ten_dang.slice(0, 46)}
            </option>
          ))}
        </select>

        <select
          value={filterTs10}
          onChange={(e) => setFilterTs10(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#0072bc]"
        >
          <option value="">
            Tất cả dạng TS10 ({data?.ts10Types.length ?? 54})
          </option>
          {(data?.ts10Types ?? []).map((t) => (
            <option key={t.ma} value={t.ma}>
              {t.ma} — {t.ten.slice(0, 46)}
            </option>
          ))}
        </select>

        <select
          value={filterLevel}
          onChange={(e) => setFilterLevel(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#0072bc]"
        >
          <option value="">Mọi mức độ (NB – VDC)</option>
          {MUC_DO.map((m) => (
            <option key={m} value={m}>
              Mức {m}
            </option>
          ))}
        </select>

        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800 focus:outline-none focus:border-[#0072bc]"
        >
          <option value="">Mọi dạng câu (4 dạng)</option>
          {(Object.entries(TEN_LOAI) as [LoaiCau, string][]).map(
            ([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            )
          )}
        </select>
      </div>

      {/* Thanh hành động */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span>
            Khớp <strong className="text-slate-900">{filteredQuestions.length}</strong> câu
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setFilterNode("");
                setFilterTs10("");
                setFilterLevel("");
                setFilterType("");
              }}
              className="text-[11px] font-semibold text-[#0072bc] hover:underline cursor-pointer"
            >
              Đặt lại lọc
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setShowVeTool((v) => !v)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs px-2.5 py-1.5 cursor-pointer"
          >
            <Shapes className="w-3.5 h-3.5 text-[#0072bc]" />
            <span>{showVeTool ? "Ẩn vẽ .ve" : "Vẽ .ve → SVG"}</span>
          </button>
          <button
            type="button"
            disabled={filteredQuestions.length === 0}
            onClick={() => handleLoadFiltered("replace")}
            className="inline-flex items-center gap-1 rounded-lg bg-[#0072bc] hover:bg-[#005896] disabled:opacity-40 text-white font-bold text-xs px-3 py-1.5 cursor-pointer"
          >
            <Replace className="w-3.5 h-3.5" />
            <span>Thay đề ({filteredQuestions.length})</span>
          </button>
          <button
            type="button"
            disabled={filteredQuestions.length === 0}
            onClick={() => handleLoadFiltered("append")}
            className="inline-flex items-center gap-1 rounded-lg border border-[#0072bc] bg-sky-50 hover:bg-sky-100 disabled:opacity-40 text-[#005896] font-bold text-xs px-3 py-1.5 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Thêm hết</span>
          </button>
        </div>
      </div>

      {/* Công cụ xem trước ngôn ngữ vẽ hình học & đồ thị (.ve -> SVG + TikZ) */}
      {showVeTool && (
        <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-[#0072bc]" />
              <span>Xem trước hình từ mã .ve (SVG nền trắng + TikZ)</span>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setVeCode(MA_MAU_HINH)}
                className="rounded bg-white border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Hình tròn
              </button>
              <button
                type="button"
                onClick={() => setVeCode(MA_MAU_DO_THI)}
                className="rounded bg-white border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Parabol Oxy
              </button>
              <button
                type="button"
                onClick={() => setShowTikz((v) => !v)}
                className="rounded bg-white border border-slate-300 px-2 py-1 text-[11px] font-semibold text-[#0072bc] hover:bg-sky-50 cursor-pointer"
              >
                {showTikz ? "Ẩn TikZ" : "Mã TikZ"}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <textarea
              rows={6}
              value={veCode}
              onChange={(e) => setVeCode(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs font-mono text-slate-800"
            />
            <div className="rounded-lg border border-slate-200 bg-white p-2.5 flex items-center justify-center min-h-[150px]">
              {vePreview?.errors.length ? (
                <div className="text-xs text-rose-700 space-y-1">
                  {vePreview.errors.map((err, i) => (
                    <div key={i}>• {err}</div>
                  ))}
                </div>
              ) : vePreview?.svgDataUri ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={vePreview.svgDataUri}
                  alt="Hình vẽ xem trước từ mã .ve"
                  className="max-h-48 w-auto object-contain"
                />
              ) : null}
            </div>
          </div>

          {showTikz && vePreview?.tikz && (
            <pre className="rounded-lg bg-slate-900 text-slate-100 p-3 text-[11px] overflow-x-auto">
              {vePreview.tikz}
            </pre>
          )}
        </div>
      )}

      {loading && (
        <div className="text-xs text-slate-500 py-6 text-center">
          Đang tải kho Toán 9 tĩnh...
        </div>
      )}
      {error && <div className="text-xs text-rose-600">{error}</div>}

      {!loading && filteredQuestions.length > 0 && (
        <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
          {filteredQuestions.map((c) => (
            <div
              key={c.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 hover:border-sky-300 transition p-3 text-xs space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded bg-sky-100 text-[#005896] font-bold px-2 py-0.5 text-[10px]">
                    {TEN_LOAI[c.loai]}
                  </span>
                  <span className="rounded bg-slate-200 text-slate-700 font-semibold px-1.5 py-0.5 text-[10px]">
                    {c.nhan.ma_nut}
                  </span>
                  {c.nhan.dang_ts10 && (
                    <span className="rounded bg-indigo-100 text-indigo-800 font-semibold px-1.5 py-0.5 text-[10px]">
                      {c.nhan.dang_ts10}
                    </span>
                  )}
                  <span className="rounded bg-emerald-100 text-emerald-800 font-semibold px-1.5 py-0.5 text-[10px]">
                    {c.nhan.muc_do} • {c.diem}đ
                  </span>
                  <span className="rounded bg-amber-100 text-amber-900 font-semibold px-1.5 py-0.5 text-[10px]">
                    {c.trang_thai === "da_duyet"
                      ? "Đã duyệt"
                      : c.trang_thai === "mau"
                        ? "Mẫu thử"
                        : "Chưa duyệt"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleAddSingle(c)}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#0072bc] hover:bg-[#005896] text-white font-bold px-2.5 py-1 text-[11px] cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>Thêm</span>
                </button>
              </div>

              <div className="text-slate-900 leading-relaxed">
                <MathContent text={c.noi_dung} />
              </div>

              {c.hinh && c.hinh.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-0.5">
                  {c.hinh.map((h, i) => (
                    <div
                      key={`${c.id}-h-${i}`}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 inline-flex flex-col items-center gap-1"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={h.tep}
                        alt={h.mo_ta ?? "Hình minh họa câu hỏi"}
                        className="max-h-24 w-auto object-contain"
                      />
                      <span className="text-[10px] text-slate-500 flex items-center gap-1">
                        <Eye className="w-3 h-3" />
                        {h.vi_tri === "de"
                          ? "Hình ở đề"
                          : "Hình lời giải (ẩn khi thi)"}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!loading && !error && filteredQuestions.length === 0 && (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
          Không có câu nào khớp bộ lọc hiện tại. Hãy bấm{" "}
          <strong>Đặt lại lọc</strong> ở trên.
        </div>
      )}
    </div>
  );
}
