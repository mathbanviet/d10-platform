"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CircleDot,
  Copy,
  Eye,
  EyeOff,
  History,
  Layers,
  Lock,
  Merge,
  Palette,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Unlock,
  Wand2,
} from "lucide-react";
import { COLOR_SWATCHES } from "./studioEngine";
import {
  BLEND_MODE_OPTIONS,
  type BlendMode,
  type LayerStyleFx,
  type Ps26Doc,
  type Ps26Layer,
  type RgbHistogramData,
} from "./ps26Engine";

interface Ps26RightSidebarProps {
  doc: Ps26Doc;
  activeLayer: Ps26Layer | null;
  histogram: RgbHistogramData | null;
  renderTick: number;
  fgColor: string;
  bgColor: string;
  removingBg: boolean;
  onChangeFgColor: (c: string) => void;
  onChangeBgColor: (c: string) => void;
  onSelectLayer: (id: string, editMask?: boolean) => void;
  onUpdateLayerMeta: (id: string, patch: Partial<Ps26Layer>, historyLabel?: string) => void;
  onAddNewLayer: () => void;
  onDuplicateLayer: () => void;
  onDeleteLayer: () => void;
  onMergeDown: () => void;
  onMoveLayer: (id: string, dir: "up" | "down") => void;
  onToggleLayerMask: () => void;
  onOpenAdjustModal: () => void;
  onAiRemoveBg: () => void;
  onRestoreHistory: (idx: number) => void;
}

export default function Ps26RightSidebar({
  doc,
  activeLayer,
  histogram,
  renderTick,
  fgColor,
  bgColor,
  removingBg,
  onChangeFgColor,
  onChangeBgColor,
  onSelectLayer,
  onUpdateLayerMeta,
  onAddNewLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onMergeDown,
  onMoveLayer,
  onToggleLayerMask,
  onOpenAdjustModal,
  onAiRemoveBg,
  onRestoreHistory,
}: Ps26RightSidebarProps) {
  const [topTab, setTopTab] = useState<"histogram" | "color" | "history">("histogram");
  const [showFxPanel, setShowFxPanel] = useState(false);

  // Tạo thumbnail xem trước thực tế của từng bitmap layer (cập nhật mỗi khi renderTick đổi)
  const layerThumbs = useMemo(() => {
    void renderTick;
    const map = new Map<string, { main: string; mask?: string }>();
    for (const l of doc.layers) {
      try {
        map.set(l.id, {
          main: l.canvas.toDataURL("image/png"),
          mask: l.maskCanvas ? l.maskCanvas.toDataURL("image/png") : undefined,
        });
      } catch {
        // ignore
      }
    }
    return map;
  }, [doc.layers, renderTick]);

  const fx: LayerStyleFx = activeLayer?.fx ?? {};

  return (
    <aside className="w-[276px] xl:w-[300px] bg-[#252527] border-l border-[#3a3a3d] flex flex-col shrink-0 overflow-hidden text-xs">
      {/* ==================== NGĂN TRÊN: HISTOGRAM · MÀU SẮC · LỊCH SỬ ==================== */}
      <div className="grid grid-cols-3 bg-[#1e1e20] border-b border-[#3a3a3d] shrink-0">
        {[
          { id: "histogram" as const, lbl: "Histogram", icon: <SlidersHorizontal className="w-3 h-3" /> },
          { id: "color" as const, lbl: "Màu sắc", icon: <Palette className="w-3 h-3" /> },
          { id: "history" as const, lbl: `Lịch sử (${doc.history.length})`, icon: <History className="w-3 h-3" /> },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTopTab(t.id)}
            className={
              "py-1.5 px-1 flex items-center justify-center gap-1 text-[10px] font-bold border-b-2 transition cursor-pointer " +
              (topTab === t.id
                ? "border-teal-400 bg-[#252527] text-white"
                : "border-transparent text-gray-400 hover:text-gray-200")
            }
          >
            {t.icon}
            <span className="truncate">{t.lbl}</span>
          </button>
        ))}
      </div>

      <div className="h-[225px] overflow-y-auto p-2.5 border-b border-[#3a3a3d] shrink-0 space-y-2.5">
        {topTab === "histogram" && (
          <>
            {/* Biểu đồ Histogram RGB thời gian thực giống Photoshop CS6 */}
            <div className="rounded bg-[#18181a] border border-[#333] p-2">
              <div className="flex items-center justify-between text-[10px] text-gray-400 mb-1">
                <span className="font-bold text-gray-200">Biểu đồ sáng RGB</span>
                <span className="font-mono text-[9px] text-teal-300">
                  {doc.width}×{doc.height}
                </span>
              </div>
              <div className="h-20 w-full flex items-end gap-px bg-[#111113] rounded p-1 overflow-hidden">
                {histogram ? (
                  histogram.lum.map((v, idx) => {
                    const max = Math.max(1, histogram.maxVal);
                    const hLum = Math.max(2, Math.round((v / max) * 100));
                    const hR = Math.round(((histogram.r[idx] ?? 0) / max) * 100);
                    const hG = Math.round(((histogram.g[idx] ?? 0) / max) * 100);
                    const hB = Math.round(((histogram.b[idx] ?? 0) / max) * 100);
                    return (
                      <div key={idx} className="flex-1 h-full relative flex items-end">
                        <div
                          className="absolute bottom-0 inset-x-0 bg-rose-500/45"
                          style={{ height: `${hR}%` }}
                        />
                        <div
                          className="absolute bottom-0 inset-x-0 bg-emerald-500/45"
                          style={{ height: `${hG}%` }}
                        />
                        <div
                          className="absolute bottom-0 inset-x-0 bg-sky-500/45"
                          style={{ height: `${hB}%` }}
                        />
                        <div
                          className="relative w-full bg-white/70"
                          style={{ height: `${hLum}%` }}
                        />
                      </div>
                    );
                  })
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-500">
                    Đang đọc dữ liệu ảnh...
                  </div>
                )}
              </div>
            </div>

            {/* 2 nút thao tác nhanh kiểu Photoshop Adjustments & AI */}
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onOpenAdjustModal}
                className="inline-flex items-center justify-center gap-1 rounded bg-[#323236] hover:bg-[#3f3f45] border border-[#45454a] py-1.5 text-[10px] font-bold text-white cursor-pointer"
              >
                <SlidersHorizontal className="w-3 h-3 text-teal-300" />
                <span>Levels / Màu...</span>
              </button>
              <button
                type="button"
                disabled={removingBg || !activeLayer}
                onClick={onAiRemoveBg}
                className="inline-flex items-center justify-center gap-1 rounded bg-gradient-to-r from-teal-600 to-sky-600 hover:brightness-110 disabled:opacity-50 py-1.5 text-[10px] font-extrabold text-white cursor-pointer"
              >
                <Wand2 className="w-3 h-3" />
                <span>{removingBg ? "Đang tách..." : "AI Tách nền"}</span>
              </button>
            </div>

            <div className="text-[10px] text-gray-400 leading-relaxed bg-[#1d1d20] rounded p-2 border border-[#303034]">
              {doc.selection ? (
                <span className="text-teal-300 font-semibold">
                  Vùng chọn: {doc.selection.bounds.w} × {doc.selection.bounds.h} px — Nhấn Delete xóa trong vùng, Ctrl+J nhân bản, Ctrl+D bỏ chọn.
                </span>
              ) : (
                <span>
                  Mẹo Photoshop CS6: <strong className="text-gray-200">Alt+Click</strong> khi dùng Clone Stamp (S) để lấy mẫu nguồn; bấm <strong className="text-gray-200">M / L / W</strong> tạo vùng chọn kiến bò.
                </span>
              )}
            </div>
          </>
        )}

        {topTab === "color" && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <label className="flex items-center justify-between rounded bg-[#1b1b1e] border border-[#38383c] px-2 py-1.5 text-[10px]">
                <span className="text-gray-300 font-bold">FG {fgColor.toUpperCase()}</span>
                <input
                  type="color"
                  value={fgColor}
                  onChange={(e) => onChangeFgColor(e.target.value)}
                  className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between rounded bg-[#1b1b1e] border border-[#38383c] px-2 py-1.5 text-[10px]">
                <span className="text-gray-300 font-bold">BG {bgColor.toUpperCase()}</span>
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => onChangeBgColor(e.target.value)}
                  className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                />
              </label>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-gray-400 mb-1.5">
                Bảng mẫu màu Swatches (Click chọn FG)
              </p>
              <div className="grid grid-cols-6 gap-1">
                {COLOR_SWATCHES.filter((c) => c !== "transparent").map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => onChangeFgColor(c)}
                    title={c}
                    className={
                      "h-6 rounded border cursor-pointer " +
                      (fgColor.toLowerCase() === c.toLowerCase()
                        ? "border-white ring-2 ring-teal-400"
                        : "border-white/15 hover:border-white/60")
                    }
                    style={{ background: c }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {topTab === "history" && (
          <div className="space-y-1">
            {doc.history.map((h, idx) => {
              const isCurrent = idx === doc.historyIndex;
              const isFuture = idx > doc.historyIndex;
              return (
                <button
                  key={`${h.label}-${idx}`}
                  type="button"
                  onClick={() => onRestoreHistory(idx)}
                  className={
                    "w-full text-left flex items-center justify-between gap-2 rounded px-2 py-1 text-[11px] transition cursor-pointer " +
                    (isCurrent
                      ? "bg-teal-500/25 border border-teal-400/60 text-white font-bold"
                      : isFuture
                        ? "bg-[#1d1d20] text-gray-500 hover:text-gray-300"
                        : "bg-[#1e1e21] text-gray-300 hover:bg-[#2d2d32]")
                  }
                >
                  <span className="truncate">
                    {idx + 1}. {h.label}
                  </span>
                  {isCurrent && (
                    <span className="text-[9px] font-mono text-teal-300 shrink-0">
                      HIỆN TẠI
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ==================== NGĂN DƯỚI: LAYERS CHUẨN PHOTOSHOP CS6 / PHOTOPEA ==================== */}
      <div className="flex-1 min-h-0 flex flex-col bg-[#222225]">
        <div className="px-2.5 py-1.5 bg-[#1e1e20] border-b border-[#3a3a3d] flex items-center justify-between shrink-0">
          <span className="inline-flex items-center gap-1.5 font-extrabold text-[11px] text-white">
            <Layers className="w-3.5 h-3.5 text-teal-400" />
            <span>Layers ({doc.layers.length})</span>
          </span>
          {activeLayer && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onMoveLayer(activeLayer.id, "up")}
                title="Đưa lớp lên trên"
                className="p-1 rounded hover:bg-white/10 text-gray-300 cursor-pointer"
              >
                <ArrowUp className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onMoveLayer(activeLayer.id, "down")}
                title="Đưa lớp xuống dưới"
                className="p-1 rounded hover:bg-white/10 text-gray-300 cursor-pointer"
              >
                <ArrowDown className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Hàng Blend Mode + Opacity chuẩn Photoshop CS6 */}
        {activeLayer && (
          <div className="px-2.5 py-2 border-b border-[#353538] bg-[#26262a] space-y-1.5 shrink-0">
            <div className="flex items-center gap-1.5">
              <select
                value={activeLayer.blendMode}
                onChange={(e) =>
                  onUpdateLayerMeta(
                    activeLayer.id,
                    { blendMode: e.target.value as BlendMode },
                    "Đổi hòa trộn Blend Mode"
                  )
                }
                className="flex-1 bg-[#1b1b1e] border border-[#3d3d42] rounded px-1.5 py-1 text-[10px] text-white focus:outline-none focus:border-teal-400"
              >
                {BLEND_MODE_OPTIONS.map((bm) => (
                  <option key={bm.id} value={bm.id}>
                    {bm.label}
                  </option>
                ))}
              </select>
              <span className="text-[10px] font-mono text-gray-300 w-9 text-right">
                {Math.round(activeLayer.opacity * 100)}%
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] text-gray-400">Độ mờ:</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(activeLayer.opacity * 100)}
                onChange={(e) =>
                  onUpdateLayerMeta(activeLayer.id, {
                    opacity: Number(e.target.value) / 100,
                  })
                }
                className="flex-1 accent-teal-400"
              />
            </div>

            {showFxPanel && (
              <div className="pt-1.5 border-t border-[#38383d] space-y-1.5 text-[10px]">
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(fx.dropShadowEnabled)}
                      onChange={(e) =>
                        onUpdateLayerMeta(
                          activeLayer.id,
                          {
                            fx: {
                              ...fx,
                              dropShadowEnabled: e.target.checked,
                              dropShadowColor: fx.dropShadowColor || "#000000",
                              dropShadowBlur: fx.dropShadowBlur ?? 16,
                            },
                          },
                          "Hiệu ứng Drop Shadow"
                        )
                      }
                      className="accent-teal-400"
                    />
                    <span>Đổ bóng (Drop Shadow)</span>
                  </label>
                  {fx.dropShadowEnabled && (
                    <input
                      type="color"
                      value={fx.dropShadowColor || "#000000"}
                      onChange={(e) =>
                        onUpdateLayerMeta(activeLayer.id, {
                          fx: { ...fx, dropShadowColor: e.target.value },
                        })
                      }
                      className="w-5 h-4 bg-transparent border-0 cursor-pointer"
                    />
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(fx.outerGlowEnabled)}
                      onChange={(e) =>
                        onUpdateLayerMeta(
                          activeLayer.id,
                          {
                            fx: {
                              ...fx,
                              outerGlowEnabled: e.target.checked,
                              outerGlowColor: fx.outerGlowColor || "#38bdf8",
                              outerGlowBlur: fx.outerGlowBlur ?? 20,
                            },
                          },
                          "Hiệu ứng Outer Glow"
                        )
                      }
                      className="accent-teal-400"
                    />
                    <span>Phát sáng (Outer Glow)</span>
                  </label>
                  {fx.outerGlowEnabled && (
                    <input
                      type="color"
                      value={fx.outerGlowColor || "#38bdf8"}
                      onChange={(e) =>
                        onUpdateLayerMeta(activeLayer.id, {
                          fx: { ...fx, outerGlowColor: e.target.value },
                        })
                      }
                      className="w-5 h-4 bg-transparent border-0 cursor-pointer"
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Danh sách các Bitmap Layer có Thumbnail xem trước trực tiếp */}
        <div className="flex-1 min-h-0 overflow-y-auto p-1.5 space-y-1">
          {[...doc.layers].reverse().map((layer) => {
            const isSel = layer.id === doc.activeLayerId;
            const thumbs = layerThumbs.get(layer.id);
            const hasFx =
              layer.fx?.dropShadowEnabled || layer.fx?.outerGlowEnabled;

            return (
              <div
                key={layer.id}
                onClick={() => onSelectLayer(layer.id, false)}
                className={
                  "flex items-center gap-1.5 rounded px-1.5 py-1 border transition cursor-pointer " +
                  (isSel
                    ? "bg-[#34495e]/60 border-teal-400/80 text-white"
                    : "bg-[#29292d] border-transparent text-gray-300 hover:bg-[#313136]")
                }
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateLayerMeta(
                      layer.id,
                      { visible: !layer.visible },
                      layer.visible ? `Ẩn ${layer.name}` : `Hiện ${layer.name}`
                    );
                  }}
                  className="p-0.5 text-gray-400 hover:text-white cursor-pointer"
                  title="Bật/Tắt hiển thị lớp"
                >
                  {layer.visible ? (
                    <Eye className="w-3.5 h-3.5" />
                  ) : (
                    <EyeOff className="w-3.5 h-3.5 text-gray-600" />
                  )}
                </button>

                {/* Thumbnail bitmap thật trên nền caro trong suốt */}
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectLayer(layer.id, false);
                  }}
                  className={
                    "w-9 h-7 rounded-xs overflow-hidden border shrink-0 flex items-center justify-center " +
                    (isSel && !doc.editingMask
                      ? "border-teal-300 ring-1 ring-teal-300"
                      : "border-white/25")
                  }
                  style={{
                    background:
                      "repeating-conic-gradient(#cbd5e1 0% 25%, #f8fafc 0% 50%) 50% / 6px 6px",
                  }}
                >
                  {thumbs?.main && (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={thumbs.main}
                      alt={layer.name}
                      className="max-w-full max-h-full object-contain"
                    />
                  )}
                </div>

                {/* Thumbnail Layer Mask nếu lớp đang bật Mặt nạ */}
                {layer.maskCanvas && layer.maskEnabled && (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectLayer(layer.id, true);
                    }}
                    title="Bấm để vẽ trực tiếp lên Mặt nạ Layer Mask (Đen = ẩn, Trắng = hiện)"
                    className={
                      "w-7 h-7 rounded-xs overflow-hidden border shrink-0 bg-white flex items-center justify-center " +
                      (isSel && doc.editingMask
                        ? "border-amber-300 ring-2 ring-amber-400"
                        : "border-white/40")
                    }
                  >
                    {thumbs?.mask && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={thumbs.mask}
                        alt="Mask"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="truncate text-[11px] font-semibold">
                    {layer.name}
                  </div>
                  {isSel && doc.editingMask && (
                    <div className="text-[9px] text-amber-300 font-bold">
                      Đang sửa Layer Mask
                    </div>
                  )}
                </div>

                {hasFx && (
                  <span className="text-[9px] font-mono font-black px-1 rounded bg-teal-500/20 text-teal-300 border border-teal-400/30">
                    fx
                  </span>
                )}

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdateLayerMeta(layer.id, { locked: !layer.locked });
                  }}
                  className="p-0.5 text-gray-400 hover:text-amber-300 cursor-pointer"
                  title="Khóa lớp"
                >
                  {layer.locked ? (
                    <Lock className="w-3 h-3 text-amber-400" />
                  ) : (
                    <Unlock className="w-3 h-3 opacity-35" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Thanh chân bảng Layers chuẩn Photoshop CS6: fx · Mask · Merge · Duplicate · New · Delete */}
        <div className="h-8 bg-[#1e1e20] border-t border-[#3a3a3d] px-2 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setShowFxPanel((v) => !v)}
              className={
                "px-1.5 py-0.5 rounded text-[10px] font-mono font-black cursor-pointer " +
                (showFxPanel
                  ? "bg-teal-500 text-slate-950"
                  : "hover:bg-white/10 text-gray-300")
              }
              title="Hiệu ứng lớp Layer Styles (fx)"
            >
              fx
            </button>
            <button
              type="button"
              onClick={onToggleLayerMask}
              disabled={!activeLayer}
              className={
                "p-1 rounded disabled:opacity-30 cursor-pointer " +
                (activeLayer?.maskEnabled
                  ? "bg-amber-400/20 text-amber-300"
                  : "hover:bg-white/10 text-gray-300")
              }
              title="Thêm / Tắt Mặt nạ lớp (Add Layer Mask — Đen ẩn, Trắng hiện)"
            >
              <CircleDot className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onMergeDown}
              disabled={doc.layers.length < 2}
              className="p-1 rounded hover:bg-white/10 text-gray-300 disabled:opacity-30 cursor-pointer"
              title="Gộp lớp xuống dưới (Merge Down — Ctrl+E)"
            >
              <Merge className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenAdjustModal}
              className="p-1 rounded hover:bg-white/10 text-gray-300 cursor-pointer"
              title="Chỉnh màu Adjustments (Levels / Hue-Saturation / Color Balance)"
            >
              <Sparkles className="w-3.5 h-3.5 text-teal-300" />
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onDuplicateLayer}
              disabled={!activeLayer}
              className="p-1 rounded hover:bg-white/10 text-gray-300 disabled:opacity-30 cursor-pointer"
              title="Nhân bản lớp (Ctrl+J)"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onAddNewLayer}
              className="p-1 rounded hover:bg-white/10 text-teal-300 cursor-pointer"
              title="Tạo Layer trong suốt mới"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onDeleteLayer}
              disabled={!activeLayer || doc.layers.length <= 1 || activeLayer.locked}
              className="p-1 rounded hover:bg-rose-500/20 text-rose-400 disabled:opacity-30 cursor-pointer"
              title="Xóa Layer đang chọn"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
