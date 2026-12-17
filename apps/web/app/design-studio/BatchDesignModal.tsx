"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FolderArchive,
  Layers,
  Loader2,
  RefreshCw,
  Sparkles,
  Upload,
  Wand2,
  X,
} from "lucide-react";
import {
  applyRowToDoc,
  autoSuggestBindings,
  BATCH_SAMPLE_PRESETS,
  downloadTemplateCsvForDoc,
  exportBatchToZip,
  extractDocPlaceholders,
  parseTabularText,
  triggerBlobDownload,
  type BatchExportFormat,
} from "./batchEngine";
import { renderDocToCanvas, type StudioDoc } from "./studioEngine";

const BYOK_STORAGE_KEY = "d10_design_ai_byok_v1";

function readSavedByok(): {
  byokProvider: "auto" | "gemini" | "openai";
  byokKey: string;
} {
  if (typeof window === "undefined") {
    return { byokProvider: "auto", byokKey: "" };
  }
  try {
    const raw = window.localStorage.getItem(BYOK_STORAGE_KEY);
    if (!raw) return { byokProvider: "auto", byokKey: "" };
    const parsed = JSON.parse(raw) as {
      provider?: string;
      apiKey?: string;
    };
    const byokProvider =
      parsed.provider === "openai" || parsed.provider === "gemini"
        ? parsed.provider
        : "auto";
    return {
      byokProvider,
      byokKey: typeof parsed.apiKey === "string" ? parsed.apiKey.trim() : "",
    };
  } catch {
    return { byokProvider: "auto", byokKey: "" };
  }
}

interface BatchDesignModalProps {
  doc: StudioDoc;
  onClose: () => void;
  onApplyRowToCanvas: (nextDoc: StudioDoc, label: string) => void;
  onStatus?: (msg: string) => void;
}

export default function BatchDesignModal({
  doc,
  onClose,
  onApplyRowToCanvas,
  onStatus,
}: BatchDesignModalProps) {
  const defaultPreset = BATCH_SAMPLE_PRESETS[0]!;
  const [rawTableText, setRawTableText] = useState<string>(defaultPreset.csvText);
  const [fileNamePattern, setFileNamePattern] = useState<string>(
    defaultPreset.fileNamePattern
  );
  const [format, setFormat] = useState<BatchExportFormat>("png");
  const [quality, setQuality] = useState<number>(0.92);
  const [scale, setScale] = useState<number>(1);
  const [autoFitText, setAutoFitText] = useState<boolean>(true);
  const [previewIdx, setPreviewIdx] = useState<number>(0);

  // Ánh xạ Layer -> Cột CSV
  const parsed = useMemo(() => parseTabularText(rawTableText), [rawTableText]);
  const docPlaceholders = useMemo(() => extractDocPlaceholders(doc), [doc]);

  const initialBindings = useMemo(
    () => autoSuggestBindings(doc, parsed.headers),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [layerBindings, setLayerBindings] = useState<Record<string, string>>(
    initialBindings.layerBindings
  );
  const [bgColorColumn, setBgColorColumn] = useState<string>(
    initialBindings.bgColorColumn
  );
  const [bgGradientColumn, setBgGradientColumn] = useState<string>(
    initialBindings.bgGradientColumn
  );

  // AI sinh bảng dữ liệu CSV hàng loạt
  const [aiTopic, setAiTopic] = useState<string>("");
  const [aiRowCount, setAiRowCount] = useState<number>(6);
  const [aiGenerating, setAiGenerating] = useState<boolean>(false);
  const [aiNote, setAiNote] = useState<string>("");

  // Trạng thái xuất ZIP
  const [exporting, setExporting] = useState<boolean>(false);
  const [progress, setProgress] = useState<{
    current: number;
    total: number;
    fileName: string;
    percent: number;
  } | null>(null);
  const [lastSummary, setLastSummary] = useState<string>("");

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const csvFileInputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const mappableLayers = useMemo(
    () => doc.layers.filter((l) => l.kind === "text" || l.kind === "image"),
    [doc.layers]
  );

  const safePreviewIdx =
    parsed.rows.length > 0
      ? Math.max(0, Math.min(previewIdx, parsed.rows.length - 1))
      : 0;

  const previewDoc = useMemo(() => {
    const row = parsed.rows[safePreviewIdx];
    if (!row) return doc;
    return applyRowToDoc(doc, row, safePreviewIdx, layerBindings, {
      bgColorColumn: bgColorColumn || undefined,
      bgGradientColumn: bgGradientColumn || undefined,
      autoFitText,
    });
  }, [
    doc,
    parsed.rows,
    safePreviewIdx,
    layerBindings,
    bgColorColumn,
    bgGradientColumn,
    autoFitText,
  ]);

  // Vẽ xem trước trực tiếp lên Canvas thật
  useEffect(() => {
    let cancelled = false;
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    canvas.width = previewDoc.width;
    canvas.height = previewDoc.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    void renderDocToCanvas(ctx, previewDoc, {
      drawCheckerIfTransparent: true,
    }).then(() => {
      if (cancelled) return;
    });

    return () => {
      cancelled = true;
    };
  }, [previewDoc]);

  const handleAutoMatchColumns = (nextHeaders?: string[]) => {
    const hdrs = nextHeaders ?? parsed.headers;
    const suggested = autoSuggestBindings(doc, hdrs);
    setLayerBindings(suggested.layerBindings);
    setBgColorColumn(suggested.bgColorColumn);
    setBgGradientColumn(suggested.bgGradientColumn);
  };

  const handleApplyPreset = (presetId: string) => {
    const p = BATCH_SAMPLE_PRESETS.find((item) => item.id === presetId);
    if (!p) return;
    setRawTableText(p.csvText);
    setFileNamePattern(p.fileNamePattern);
    setPreviewIdx(0);
    const tbl = parseTabularText(p.csvText);
    const suggested = autoSuggestBindings(doc, tbl.headers);
    setLayerBindings(suggested.layerBindings);
    setBgColorColumn(p.recommendedBgCol ?? suggested.bgColorColumn);
    setBgGradientColumn(p.recommendedBgGradCol ?? suggested.bgGradientColumn);
    setLastSummary("");
  };

  const handleUploadCsvFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result : "";
      if (!content.trim()) return;
      setRawTableText(content);
      setPreviewIdx(0);
      const tbl = parseTabularText(content);
      handleAutoMatchColumns(tbl.headers);
      const firstCol = tbl.headers[0] ?? "design";
      setFileNamePattern(`{{STT}}_{{${firstCol}}}`);
      setLastSummary(
        `Đã nạp ${tbl.rows.length} dòng (${tbl.headers.length} cột) từ tệp ${file.name}.`
      );
    };
    reader.readAsText(file, "utf-8");
  };

  const handleAiGenerateTable = async () => {
    const topic = aiTopic.trim();
    if (!topic || aiGenerating) return;
    setAiGenerating(true);
    setAiNote("");
    try {
      const byok = readSavedByok();
      const desiredHeaders =
        parsed.headers.length >= 2
          ? parsed.headers
          : ["Nhan", "TieuDe", "MoTa", "MonHoc", "MauNen", "MauNen2"];

      const res = await fetch("/api/design-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "batch-csv",
          prompt: topic,
          headers: desiredHeaders,
          rowCount: aiRowCount,
          byokProvider: byok.byokProvider,
          byokKey: byok.byokKey,
        }),
      });
      const data = (await res.json()) as {
        csv?: string;
        explanation?: string;
        usedModel?: string;
        error?: string;
      };
      if (!res.ok || !data.csv) {
        setAiNote(data.error || "Không tạo được bảng CSV — vui lòng thử lại.");
        return;
      }
      setRawTableText(data.csv);
      setPreviewIdx(0);
      const tbl = parseTabularText(data.csv);
      handleAutoMatchColumns(tbl.headers);
      setAiNote(
        `${data.explanation || "Đã tạo bảng dữ liệu thành công."} (${data.usedModel || "AI"})`
      );
    } catch {
      setAiNote("Lỗi kết nối tới AI — vui lòng kiểm tra mạng và thử lại.");
    } finally {
      setAiGenerating(false);
    }
  };

  const handleExportZip = async () => {
    if (parsed.rows.length === 0 || exporting) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setExporting(true);
    setLastSummary("");
    setProgress({
      current: 0,
      total: parsed.rows.length,
      fileName: "",
      percent: 0,
    });

    try {
      const result = await exportBatchToZip({
        baseDoc: doc,
        rows: parsed.rows,
        layerBindings,
        bgColorColumn: bgColorColumn || undefined,
        bgGradientColumn: bgGradientColumn || undefined,
        fileNamePattern,
        format,
        quality,
        scale,
        autoFitText,
        signal: ctrl.signal,
        onProgress: (info) => setProgress(info),
      });

      if (result.count > 0) {
        triggerBlobDownload(result.blob, result.zipFileName);
      }

      const msg = result.cancelled
        ? `Đã dừng sớm — đã đóng gói ${result.count}/${parsed.rows.length} ảnh vào ${result.zipFileName}.`
        : `Hoàn tất! Đã xuất ${result.count} ảnh (${format.toUpperCase()}) đóng gói vào ${result.zipFileName} (0đ máy chủ).`;
      setLastSummary(msg);
      onStatus?.(msg);
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : "Lỗi xuất gói .ZIP hàng loạt.";
      setLastSummary(`Lỗi: ${errMsg}`);
    } finally {
      setExporting(false);
      abortRef.current = null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="w-full max-w-6xl max-h-[92dvh] rounded-2xl bg-[#222328] border border-[#3e404a] shadow-2xl flex flex-col overflow-hidden text-xs text-gray-200">
        {/* HEADER */}
        <div className="px-4 py-3 bg-[#2a2b32] border-b border-[#3c3e48] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 text-slate-950 flex items-center justify-center shadow shrink-0">
              <FolderArchive className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <h2 className="font-extrabold text-sm text-white truncate">
                Data-Driven Batch AI — Sinh hàng loạt thiết kế từ CSV / Excel → .ZIP
              </h2>
              <p className="text-[11px] text-gray-400 truncate">
                Render trực tiếp trên trình duyệt (0đ máy chủ) • Hỗ trợ biến{" "}
                <code className="text-teal-300">{"{{TenCot}}"}</code> hoặc gắn trực tiếp từng Layer
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              abortRef.current?.abort();
              onClose();
            }}
            className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
            title="Đóng hộp thoại Batch"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* BODY 2 CỘT */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* CỘT TRÁI (7/12): NHẬP DỮ LIỆU CSV/EXCEL + AI SINH BẢNG + BẢNG DÒNG */}
          <div className="lg:col-span-7 border-b lg:border-b-0 lg:border-r border-[#363842] p-4 overflow-y-auto space-y-3.5">
            {/* Bộ dữ liệu mẫu 1 chạm + Tải file CSV */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-teal-300 flex items-center gap-1.5">
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  1. Nguồn dữ liệu (CSV / dán trực tiếp từ Excel hoặc Google Sheets)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => downloadTemplateCsvForDoc(doc)}
                    className="inline-flex items-center gap-1 rounded-md bg-[#32343d] hover:bg-[#3f424e] border border-[#4a4d5c] px-2 py-1 text-[11px] font-semibold text-gray-200 cursor-pointer"
                    title="Tải file .csv mẫu theo đúng danh sách Layer chữ hiện có"
                  >
                    <Download className="w-3 h-3 text-sky-300" />
                    <span>Tải CSV mẫu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => csvFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 rounded-md bg-teal-600/25 hover:bg-teal-600/40 border border-teal-400/45 px-2.5 py-1 text-[11px] font-bold text-teal-200 cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    <span>Nạp tệp .CSV</span>
                  </button>
                  <input
                    ref={csvFileInputRef}
                    type="file"
                    accept=".csv,.tsv,.txt"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadCsvFile(f);
                      e.target.value = "";
                    }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {BATCH_SAMPLE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset.id)}
                    className="rounded-lg bg-[#2b2d36] hover:bg-[#343744] border border-[#3f4250] px-2.5 py-1 text-[11px] font-semibold text-gray-200 transition cursor-pointer"
                    title={preset.description}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* AI Copywriter sinh bảng hàng loạt */}
            <div className="rounded-xl bg-gradient-to-r from-violet-950/50 via-[#282a34] to-teal-950/40 border border-violet-400/30 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-violet-200 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-violet-300" />
                  AI tự viết bảng dữ liệu hàng loạt (dùng khóa BYOK / hệ thống)
                </span>
                <label className="inline-flex items-center gap-1 text-[11px] text-gray-300">
                  <span>Số thiết kế:</span>
                  <input
                    type="number"
                    min={2}
                    max={30}
                    value={aiRowCount}
                    onChange={(e) =>
                      setAiRowCount(Math.max(2, Math.min(30, Number(e.target.value) || 6)))
                    }
                    className="w-12 rounded bg-[#18191e] border border-[#444756] px-1.5 py-0.5 text-center text-white"
                  />
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void handleAiGenerateTable();
                  }}
                  placeholder='VD: "8 chuyên đề ôn thi Toán 10 KNTT từ Hàm số đến Xác suất" hoặc "10 câu trích dẫn truyền cảm hứng học tập"'
                  className="flex-1 rounded-lg bg-[#18191e] border border-[#434655] focus:border-violet-400 outline-none px-2.5 py-1.5 text-xs text-white placeholder:text-gray-500"
                />
                <button
                  type="button"
                  disabled={aiGenerating || !aiTopic.trim()}
                  onClick={() => void handleAiGenerateTable()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-500 to-teal-500 hover:brightness-110 disabled:opacity-50 px-3 py-1.5 font-extrabold text-slate-950 cursor-pointer shrink-0"
                >
                  {aiGenerating ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Wand2 className="w-3.5 h-3.5" />
                  )}
                  <span>{aiGenerating ? "Đang sinh..." : "Sinh bảng"}</span>
                </button>
              </div>
              {aiNote && (
                <p className="text-[11px] text-teal-300">{aiNote}</p>
              )}
            </div>

            {/* Ô dán bảng CSV / Excel */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-gray-400">
                <span>
                  Dán trực tiếp vùng ô từ Excel / Google Sheets hoặc chỉnh CSV bên dưới (dùng{" "}
                  <code className="text-amber-300">\n</code> để xuống dòng trong chữ):
                </span>
                <span className="font-mono text-teal-300">
                  {parsed.rows.length} dòng • {parsed.headers.length} cột
                </span>
              </div>
              <textarea
                value={rawTableText}
                onChange={(e) => {
                  setRawTableText(e.target.value);
                  setPreviewIdx(0);
                }}
                rows={6}
                spellCheck={false}
                className="w-full rounded-xl bg-[#16171c] border border-[#3a3d49] focus:border-teal-400 outline-none p-2.5 font-mono text-[11px] leading-relaxed text-emerald-100 resize-y"
              />
            </div>

            {/* Bảng xem nhanh các dòng dữ liệu (nhấn dòng nào xem trước dòng đó) */}
            {parsed.rows.length > 0 && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-300">
                    Danh sách bản ghi đã nhận diện (nhấn 1 dòng để xem trước bên phải)
                  </span>
                  {docPlaceholders.length > 0 && (
                    <span className="text-[10px] text-amber-300">
                      Biến tìm thấy trong Artboard:{" "}
                      {docPlaceholders.map((p) => `{{${p}}}`).join(", ")}
                    </span>
                  )}
                </div>
                <div className="max-h-44 overflow-auto rounded-xl border border-[#363945] bg-[#18191f]">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead className="sticky top-0 bg-[#272932] text-gray-300">
                      <tr>
                        <th className="px-2 py-1.5 border-b border-[#3a3d49] w-9">#</th>
                        {parsed.headers.map((h) => (
                          <th
                            key={h}
                            className="px-2 py-1.5 border-b border-[#3a3d49] font-bold whitespace-nowrap"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {parsed.rows.map((row, idx) => {
                        const isActive = idx === safePreviewIdx;
                        return (
                          <tr
                            key={idx}
                            onClick={() => setPreviewIdx(idx)}
                            className={
                              "cursor-pointer transition " +
                              (isActive
                                ? "bg-teal-500/20 text-white"
                                : "hover:bg-white/5 text-gray-300")
                            }
                          >
                            <td className="px-2 py-1 border-b border-[#2b2d37] font-mono text-gray-400">
                              {idx + 1}
                            </td>
                            {parsed.headers.map((h) => {
                              const val = row[h] ?? "";
                              const isColor = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(
                                val.trim()
                              );
                              return (
                                <td
                                  key={h}
                                  className="px-2 py-1 border-b border-[#2b2d37] max-w-[180px] truncate"
                                  title={val}
                                >
                                  {isColor ? (
                                    <span className="inline-flex items-center gap-1.5">
                                      <span
                                        className="w-3 h-3 rounded-xs border border-white/30 inline-block shrink-0"
                                        style={{ backgroundColor: val.trim() }}
                                      />
                                      <span className="font-mono">{val}</span>
                                    </span>
                                  ) : (
                                    val.replace(/\n/g, " ↵ ")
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
              </div>
            )}
          </div>

          {/* CỘT PHẢI (5/12): XEM TRƯỚC CANVAS THẬT + ÁNH XẠ LAYER + XUẤT ZIP */}
          <div className="lg:col-span-5 p-4 overflow-y-auto space-y-3.5 bg-[#1d1e24]">
            {/* 2. Xem trước Canvas từng dòng */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-sky-300">
                  2. Xem trước kết quả thật ({parsed.rows.length > 0 ? safePreviewIdx + 1 : 0}/
                  {parsed.rows.length})
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safePreviewIdx <= 0}
                    onClick={() => setPreviewIdx((i) => Math.max(0, i - 1))}
                    className="p-1 rounded bg-[#2d2f3a] hover:bg-[#3a3d4c] disabled:opacity-40 cursor-pointer"
                    title="Dòng trước"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={safePreviewIdx >= parsed.rows.length - 1}
                    onClick={() =>
                      setPreviewIdx((i) => Math.min(parsed.rows.length - 1, i + 1))
                    }
                    className="p-1 rounded bg-[#2d2f3a] hover:bg-[#3a3d4c] disabled:opacity-40 cursor-pointer"
                    title="Dòng kế tiếp"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={parsed.rows.length === 0}
                    onClick={() => {
                      onApplyRowToCanvas(
                        previewDoc,
                        `Nạp dòng #${safePreviewIdx + 1} từ Batch AI`
                      );
                      onClose();
                    }}
                    className="ml-1 rounded bg-[#2d2f3a] hover:bg-sky-600/40 border border-sky-400/35 px-2 py-1 text-[10px] font-bold text-sky-200 cursor-pointer"
                    title="Đưa đúng bản thiết kế của dòng đang xem lên Artboard chính để chỉnh tay"
                  >
                    Đẩy lên Artboard
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-[#131418] border border-[#343744] p-2 flex items-center justify-center overflow-hidden">
                <canvas
                  ref={previewCanvasRef}
                  className="max-w-full max-h-52 object-contain rounded shadow-lg"
                />
              </div>
            </div>

            {/* 3. Ánh xạ cột CSV vào các Layer của Artboard */}
            <div className="space-y-2 rounded-xl bg-[#24262f] border border-[#363947] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  3. Ghép cột dữ liệu vào Layer thiết kế
                </span>
                <button
                  type="button"
                  onClick={() => handleAutoMatchColumns()}
                  className="inline-flex items-center gap-1 rounded bg-[#323542] hover:bg-[#3f4354] px-2 py-0.5 text-[10px] font-bold text-gray-200 cursor-pointer"
                  title="Tự động khớp thông minh các cột CSV với từng lớp chữ trên Artboard"
                >
                  <RefreshCw className="w-3 h-3 text-teal-300" />
                  <span>Tự khớp</span>
                </button>
              </div>

              {mappableLayers.length === 0 ? (
                <p className="text-[11px] text-gray-400">
                  Thiết kế hiện tại chưa có lớp Chữ (Text) hoặc Ảnh nào để ghép biến.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                  {mappableLayers.map((layer) => (
                    <div
                      key={layer.id}
                      className="flex items-center justify-between gap-2 text-[11px]"
                    >
                      <span
                        className="truncate text-gray-200 font-medium flex-1"
                        title={
                          layer.kind === "text"
                            ? `${layer.name}: ${layer.text}`
                            : layer.name
                        }
                      >
                        <span className="text-[10px] uppercase font-mono text-teal-300 mr-1">
                          {layer.kind === "text" ? "[T]" : "[IMG]"}
                        </span>
                        {layer.name}
                      </span>
                      <select
                        value={layerBindings[layer.id] ?? ""}
                        onChange={(e) =>
                          setLayerBindings((prev) => ({
                            ...prev,
                            [layer.id]: e.target.value,
                          }))
                        }
                        className="w-40 rounded bg-[#16171d] border border-[#3f4252] px-2 py-1 text-[11px] text-white outline-none focus:border-teal-400"
                      >
                        <option value="">Giữ gốc / Thay {"{{biến}}"}</option>
                        {parsed.headers.map((h) => (
                          <option key={h} value={h}>
                            Cột: {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}

              {/* Tùy chọn cột màu nền động */}
              <div className="pt-2 border-t border-[#343745] grid grid-cols-2 gap-2">
                <label className="space-y-1">
                  <span className="text-[10px] text-gray-400 block">
                    Đổi màu nền chính (tùy chọn)
                  </span>
                  <select
                    value={bgColorColumn}
                    onChange={(e) => setBgColorColumn(e.target.value)}
                    className="w-full rounded bg-[#16171d] border border-[#3f4252] px-2 py-1 text-[11px] text-white"
                  >
                    <option value="">Giữ nguyên nền gốc</option>
                    {parsed.headers.map((h) => (
                      <option key={h} value={h}>
                        Cột: {h}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-[10px] text-gray-400 block">
                    Đổi màu chuyển sắc nền 2
                  </span>
                  <select
                    value={bgGradientColumn}
                    onChange={(e) => setBgGradientColumn(e.target.value)}
                    className="w-full rounded bg-[#16171d] border border-[#3f4252] px-2 py-1 text-[11px] text-white"
                  >
                    <option value="">Giữ nguyên Gradient</option>
                    {parsed.headers.map((h) => (
                      <option key={h} value={h}>
                        Cột: {h}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* 4. Cài đặt xuất gói .ZIP */}
            <div className="space-y-2.5 rounded-xl bg-[#24262f] border border-[#363947] p-3">
              <span className="font-bold text-emerald-300 block">
                4. Cài đặt xuất hàng loạt (.ZIP)
              </span>

              <div className="grid grid-cols-3 gap-2">
                <label className="space-y-1">
                  <span className="text-[10px] text-gray-400 block">Định dạng</span>
                  <select
                    value={format}
                    onChange={(e) =>
                      setFormat(e.target.value as BatchExportFormat)
                    }
                    className="w-full rounded bg-[#16171d] border border-[#3f4252] px-2 py-1 text-[11px] text-white"
                  >
                    <option value="png">PNG (Nét nhất)</option>
                    <option value="jpg">JPG (Nhẹ)</option>
                    <option value="webp">WebP (Web)</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[10px] text-gray-400 block">Tỷ lệ</span>
                  <select
                    value={scale}
                    onChange={(e) => setScale(Number(e.target.value))}
                    className="w-full rounded bg-[#16171d] border border-[#3f4252] px-2 py-1 text-[11px] text-white"
                  >
                    <option value={1}>
                      100% ({doc.width}×{doc.height})
                    </option>
                    <option value={0.5}>
                      50% ({Math.round(doc.width * 0.5)}×{Math.round(doc.height * 0.5)})
                    </option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[10px] text-gray-400 block">
                    Chất lượng {Math.round(quality * 100)}%
                  </span>
                  <input
                    type="range"
                    min={65}
                    max={100}
                    disabled={format === "png"}
                    value={Math.round(quality * 100)}
                    onChange={(e) => setQuality(Number(e.target.value) / 100)}
                    className="w-full accent-emerald-400 mt-1.5 disabled:opacity-40"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 items-center">
                <label className="space-y-1">
                  <span className="text-[10px] text-gray-400 block">
                    Mẫu đặt tên tệp (dùng {"{{STT}}"}, {"{{TenCot}}"})
                  </span>
                  <input
                    type="text"
                    value={fileNamePattern}
                    onChange={(e) => setFileNamePattern(e.target.value)}
                    className="w-full rounded bg-[#16171d] border border-[#3f4252] px-2 py-1 font-mono text-[11px] text-white outline-none focus:border-emerald-400"
                  />
                </label>

                <label className="inline-flex items-center gap-2 pt-4 cursor-pointer text-[11px] text-gray-200">
                  <input
                    type="checkbox"
                    checked={autoFitText}
                    onChange={(e) => setAutoFitText(e.target.checked)}
                    className="accent-emerald-400"
                  />
                  <span>Tự co cỡ chữ nếu dòng quá dài</span>
                </label>
              </div>

              {/* Thanh tiến độ khi đang xuất */}
              {progress && exporting && (
                <div className="space-y-1 pt-1">
                  <div className="flex justify-between text-[11px] text-emerald-300">
                    <span className="truncate">
                      Đang render {progress.current}/{progress.total}: {progress.fileName}
                    </span>
                    <span className="font-mono font-bold">{progress.percent}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#14151a] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-400 to-teal-400 transition-all duration-150"
                      style={{ width: `${progress.percent}%` }}
                    />
                  </div>
                </div>
              )}

              {lastSummary && (
                <div className="rounded-lg bg-emerald-500/15 border border-emerald-400/35 px-2.5 py-2 text-[11px] text-emerald-200 flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                  <span>{lastSummary}</span>
                </div>
              )}

              {/* Nút hành động chính */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={exporting || parsed.rows.length === 0}
                  onClick={() => void handleExportZip()}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:brightness-110 disabled:opacity-50 py-2.5 px-4 font-extrabold text-slate-950 shadow-lg cursor-pointer"
                >
                  {exporting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FolderArchive className="w-4 h-4" />
                  )}
                  <span>
                    {exporting
                      ? `Đang xuất ${progress?.current ?? 0}/${parsed.rows.length} ảnh...`
                      : `Xuất ${parsed.rows.length} thiết kế thành .ZIP (0đ)`}
                  </span>
                </button>
                {exporting && (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="rounded-xl bg-rose-600/80 hover:bg-rose-500 px-3 py-2.5 font-bold text-white cursor-pointer"
                  >
                    Dừng
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
