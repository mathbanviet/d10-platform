"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CircleDot,
  Contrast,
  Copy,
  Eye,
  EyeOff,
  History,
  Info,
  Layers,
  Lock,
  Merge,
  Palette,
  PenTool,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Unlock,
  Wand2,
} from "lucide-react";
import { COLOR_SWATCHES } from "./studioEngine";
import {
  BLEND_MODE_OPTIONS,
  parseHex,
  PS26_STYLE_PRESETS,
  type BlendMode,
  type LayerStyleFx,
  type Ps26ChannelFlags,
  type Ps26Doc,
  type Ps26FilterId,
  type Ps26Layer,
  type Ps26PathItem,
  type RgbHistogramData,
} from "./ps26Engine";

interface Ps26RightSidebarProps {
  doc: Ps26Doc;
  activeLayer: Ps26Layer | null;
  histogram: RgbHistogramData | null;
  cursorInfo: { x: number; y: number; r: number; g: number; b: number } | null;
  renderTick: number;
  fgColor: string;
  bgColor: string;
  removingBg: boolean;
  onChangeFgColor: (c: string) => void;
  onChangeBgColor: (c: string) => void;
  onSelectLayer: (id: string, editMask?: boolean) => void;
  onUpdateLayerMeta: (
    id: string,
    patch: Partial<Ps26Layer>,
    historyLabel?: string
  ) => void;
  onAddNewLayer: () => void;
  onDuplicateLayer: () => void;
  onDeleteLayer: () => void;
  onMergeDown: () => void;
  onMoveLayer: (id: string, dir: "up" | "down") => void;
  onToggleLayerMask: () => void;
  onOpenAdjustModal: () => void;
  onQuickFilter: (id: Ps26FilterId, label: string) => void;
  onAiRemoveBg: () => void;
  onRestoreHistory: (idx: number) => void;
  onToggleChannel: (ch: keyof Ps26ChannelFlags | "rgb") => void;
  onPathAction: (path: Ps26PathItem, action: "fill" | "stroke" | "select" | "delete") => void;
}

function toHex2(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n)))
    .toString(16)
    .padStart(2, "0");
}

export default function Ps26RightSidebar({
  doc,
  activeLayer,
  histogram,
  cursorInfo,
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
  onQuickFilter,
  onAiRemoveBg,
  onRestoreHistory,
  onToggleChannel,
  onPathAction,
}: Ps26RightSidebarProps) {
  // 3 nhóm tab xếp dọc chuẩn Ảnh 1 Adobe Photoshop CS6:
  // Nhóm 1: Color (R/G/B sliders + Spectrum) | Swatches | Histogram | Info
  // Nhóm 2: Adjustments (12 icon 1 chạm) | Styles (12 preset fx) | History
  // Nhóm 3: Layers | Channels (RGB/R/G/B) | Paths
  const [group1Tab, setGroup1Tab] = useState<"color" | "swatches" | "histogram" | "info">("color");
  const [group2Tab, setGroup2Tab] = useState<"adjustments" | "styles" | "history">("adjustments");
  const [group3Tab, setGroup3Tab] = useState<"layers" | "channels" | "paths">("layers");
  const [showFxPanel, setShowFxPanel] = useState(false);

  const [fgR, fgG, fgB] = parseHex(fgColor);
  const channels: Ps26ChannelFlags = doc.channels ?? { r: true, g: true, b: true };
  const paths = doc.paths ?? [];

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

  const setRgbChannel = (channel: "r" | "g" | "b", val: number) => {
    const r = channel === "r" ? val : fgR;
    const g = channel === "g" ? val : fgG;
    const b = channel === "b" ? val : fgB;
    onChangeFgColor(`#${toHex2(r)}${toHex2(g)}${toHex2(b)}`);
  };

  return (
    <aside className="w-[278px] xl:w-[302px] bg-[#262629] border-l border-[#3a3a3f] flex flex-col shrink-0 overflow-hidden text-xs">
      {/* ==================== NHÓM 1: COLOR (RGB SLIDERS) · SWATCHES · HISTOGRAM · INFO ==================== */}
      <div className="shrink-0 border-b border-[#3a3a3f]">
        <div className="grid grid-cols-4 bg-[#1e1e21] border-b border-[#343439]">
          {[
            { id: "color" as const, lbl: "Color" },
            { id: "swatches" as const, lbl: "Swatches" },
            { id: "histogram" as const, lbl: "Histogram" },
            { id: "info" as const, lbl: "Info" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setGroup1Tab(t.id)}
              className={
                "py-1.5 text-[10px] font-bold border-b-2 transition cursor-pointer " +
                (group1Tab === t.id
                  ? "border-teal-400 bg-[#262629] text-white"
                  : "border-transparent text-gray-400 hover:text-gray-200")
              }
            >
              {t.lbl}
            </button>
          ))}
        </div>

        <div className="h-[132px] overflow-y-auto p-2.5">
          {group1Tab === "color" && (
            <div className="space-y-1.5">
              <div className="flex items-start gap-2">
                {/* Ô FG / BG nhỏ góc trái y hệt bảng Color CS6 */}
                <div className="relative w-9 h-9 shrink-0 mt-0.5">
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => onChangeBgColor(e.target.value)}
                    className="absolute bottom-0 right-0 w-5 h-5 border border-white/60 p-0 bg-transparent cursor-pointer"
                    title="Background Color"
                  />
                  <input
                    type="color"
                    value={fgColor}
                    onChange={(e) => onChangeFgColor(e.target.value)}
                    className="absolute top-0 left-0 w-5 h-5 border-2 border-white p-0 bg-transparent cursor-pointer z-10 shadow"
                    title="Foreground Color"
                  />
                </div>

                {/* 3 thanh trượt R / G / B chuẩn Ảnh 1 CS6 */}
                <div className="flex-1 space-y-1 text-[10px]">
                  {(
                    [
                      { k: "r" as const, lbl: "R", val: fgR, grad: `linear-gradient(90deg, rgb(0,${fgG},${fgB}), rgb(255,${fgG},${fgB}))` },
                      { k: "g" as const, lbl: "G", val: fgG, grad: `linear-gradient(90deg, rgb(${fgR},0,${fgB}), rgb(${fgR},255,${fgB}))` },
                      { k: "b" as const, lbl: "B", val: fgB, grad: `linear-gradient(90deg, rgb(${fgR},${fgG},0), rgb(${fgR},${fgG},255))` },
                    ]
                  ).map((row) => (
                    <div key={row.k} className="flex items-center gap-1.5">
                      <span className="w-3 font-bold text-gray-300">{row.lbl}</span>
                      <div className="flex-1 h-2.5 rounded-xs overflow-hidden relative border border-white/15" style={{ background: row.grad }}>
                        <input
                          type="range"
                          min={0}
                          max={255}
                          value={row.val}
                          onChange={(e) => setRgbChannel(row.k, Number(e.target.value))}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        />
                        <div
                          className="pointer-events-none absolute top-0 bottom-0 w-1 bg-white shadow"
                          style={{ left: `${(row.val / 255) * 100}%` }}
                        />
                      </div>
                      <span className="w-7 text-right font-mono text-[9px] bg-[#1a1a1d] border border-[#3a3a40] rounded px-1 text-gray-200">
                        {row.val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Thanh phổ màu cầu vồng ngang phía dưới y hệt Ảnh 1 CS6 */}
              <div
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const t = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                  // Chuyển Hue 0..360 thành RGB nhanh
                  const h = t * 6;
                  const x = 1 - Math.abs((h % 2) - 1);
                  let r = 0;
                  let g = 0;
                  let b = 0;
                  if (h < 1) [r, g, b] = [1, x, 0];
                  else if (h < 2) [r, g, b] = [x, 1, 0];
                  else if (h < 3) [r, g, b] = [0, 1, x];
                  else if (h < 4) [r, g, b] = [0, x, 1];
                  else if (h < 5) [r, g, b] = [x, 0, 1];
                  else [r, g, b] = [1, 0, x];
                  onChangeFgColor(`#${toHex2(r * 255)}${toHex2(g * 255)}${toHex2(b * 255)}`);
                }}
                title="Bấm chọn nhanh tông màu trên phổ màu"
                className="h-3.5 w-full rounded-xs border border-white/25 cursor-crosshair"
                style={{
                  background:
                    "linear-gradient(90deg,#ff0000 0%,#ffff00 17%,#00ff00 33%,#00ffff 50%,#0000ff 67%,#ff00ff 83%,#ff0000 100%)",
                }}
              />
            </div>
          )}

          {group1Tab === "swatches" && (
            <div className="grid grid-cols-6 gap-1">
              {COLOR_SWATCHES.filter((c) => c !== "transparent").map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => onChangeFgColor(c)}
                  title={c}
                  className={
                    "h-6 rounded-xs border cursor-pointer " +
                    (fgColor.toLowerCase() === c.toLowerCase()
                      ? "border-white ring-2 ring-teal-400"
                      : "border-white/15 hover:border-white/70")
                  }
                  style={{ background: c }}
                />
              ))}
            </div>
          )}

          {group1Tab === "histogram" && (
            <div className="h-full flex flex-col justify-between">
              <div className="h-20 w-full flex items-end gap-px bg-[#141417] rounded p-1 border border-[#323237]">
                {histogram ? (
                  histogram.lum.map((v, idx) => {
                    const max = Math.max(1, histogram.maxVal);
                    return (
                      <div key={idx} className="flex-1 h-full relative flex items-end">
                        <div className="absolute bottom-0 inset-x-0 bg-rose-500/45" style={{ height: `${Math.round(((histogram.r[idx] ?? 0) / max) * 100)}%` }} />
                        <div className="absolute bottom-0 inset-x-0 bg-emerald-500/45" style={{ height: `${Math.round(((histogram.g[idx] ?? 0) / max) * 100)}%` }} />
                        <div className="absolute bottom-0 inset-x-0 bg-sky-500/45" style={{ height: `${Math.round(((histogram.b[idx] ?? 0) / max) * 100)}%` }} />
                        <div className="relative w-full bg-white/75" style={{ height: `${Math.max(2, Math.round((v / max) * 100))}%` }} />
                      </div>
                    );
                  })
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] text-gray-500">
                    Đang đọc Histogram RGB...
                  </div>
                )}
              </div>
              <div className="flex justify-between text-[9px] font-mono text-gray-400">
                <span>0 (Shadows)</span>
                <span>128 (Midtones)</span>
                <span>255 (Highlights)</span>
              </div>
            </div>
          )}

          {group1Tab === "info" && (
            <div className="grid grid-cols-2 gap-2 text-[10px] font-mono">
              <div className="rounded bg-[#1a1a1d] p-2 border border-[#34343a] space-y-0.5">
                <div className="text-gray-400 flex items-center gap-1 font-sans font-bold">
                  <Info className="w-3 h-3 text-teal-400" />
                  <span>Màu tại chuột</span>
                </div>
                <div>R: <strong className="text-rose-300">{cursorInfo?.r ?? fgR}</strong></div>
                <div>G: <strong className="text-emerald-300">{cursorInfo?.g ?? fgG}</strong></div>
                <div>B: <strong className="text-sky-300">{cursorInfo?.b ?? fgB}</strong></div>
              </div>
              <div className="rounded bg-[#1a1a1d] p-2 border border-[#34343a] space-y-0.5">
                <div className="text-gray-400 font-sans font-bold">Tọa độ &amp; Tài liệu</div>
                <div>X: <strong className="text-white">{cursorInfo?.x ?? 0}</strong> px</div>
                <div>Y: <strong className="text-white">{cursorInfo?.y ?? 0}</strong> px</div>
                <div>Doc: <strong className="text-teal-300">{doc.width}×{doc.height}</strong></div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ==================== NHÓM 2: ADJUSTMENTS (12 ICON CS6) · STYLES · HISTORY ==================== */}
      <div className="shrink-0 border-b border-[#3a3a3f]">
        <div className="grid grid-cols-3 bg-[#1e1e21] border-b border-[#343439]">
          {[
            { id: "adjustments" as const, lbl: "Adjustments", icon: <SlidersHorizontal className="w-3 h-3" /> },
            { id: "styles" as const, lbl: "Styles", icon: <Palette className="w-3 h-3" /> },
            { id: "history" as const, lbl: `History (${doc.history.length})`, icon: <History className="w-3 h-3" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setGroup2Tab(t.id)}
              className={
                "py-1.5 px-1 flex items-center justify-center gap-1 text-[10px] font-bold border-b-2 transition cursor-pointer " +
                (group2Tab === t.id
                  ? "border-teal-400 bg-[#262629] text-white"
                  : "border-transparent text-gray-400 hover:text-gray-200")
              }
            >
              {t.icon}
              <span className="truncate">{t.lbl}</span>
            </button>
          ))}
        </div>

        <div className="h-[138px] overflow-y-auto p-2">
          {group2Tab === "adjustments" && (
            <div className="space-y-2">
              {/* Lưới 12 nút chỉnh màu nhanh giống hệt bảng Adjustments Ảnh 1 CS6 */}
              <div className="grid grid-cols-4 gap-1">
                {[
                  { lbl: "Sáng/Tương phản", icon: <Sun className="w-3.5 h-3.5 text-amber-300" />, act: onOpenAdjustModal },
                  { lbl: "Levels", icon: <SlidersHorizontal className="w-3.5 h-3.5 text-teal-300" />, act: onOpenAdjustModal },
                  { lbl: "Hue/Sat", icon: <Palette className="w-3.5 h-3.5 text-pink-300" />, act: onOpenAdjustModal },
                  { lbl: "Auto Tone", icon: <Sparkles className="w-3.5 h-3.5 text-sky-300" />, act: () => onQuickFilter("auto-tone", "Auto Tone") },
                  { lbl: "Auto Contrast", icon: <Contrast className="w-3.5 h-3.5 text-gray-200" />, act: () => onQuickFilter("auto-contrast", "Auto Contrast") },
                  { lbl: "Đen Trắng", icon: <span className="text-[10px] font-black">B&amp;W</span>, act: () => onQuickFilter("desaturate", "Đen trắng B&W") },
                  { lbl: "Đảo màu", icon: <span className="text-[10px] font-black">INV</span>, act: () => onQuickFilter("invert", "Đảo màu Invert") },
                  { lbl: "Posterize", icon: <span className="text-[10px] font-black">PST</span>, act: () => onQuickFilter("posterize", "Posterize") },
                  { lbl: "Threshold", icon: <span className="text-[10px] font-black">THR</span>, act: () => onQuickFilter("threshold", "Threshold") },
                  { lbl: "3D Đùn khối", icon: <span className="text-[10px] font-black text-teal-300">3D</span>, act: () => onQuickFilter("3d-extrude", "3D Extrude") },
                  { lbl: "3D Kính Đỏ-Xanh", icon: <span className="text-[10px] font-black text-rose-300">ANA</span>, act: () => onQuickFilter("3d-anaglyph", "3D Anaglyph") },
                  { lbl: removingBg ? "Đang tách..." : "AI Tách nền", icon: <Wand2 className="w-3.5 h-3.5 text-violet-300" />, act: onAiRemoveBg },
                ].map((item) => (
                  <button
                    key={item.lbl}
                    type="button"
                    onClick={item.act}
                    title={item.lbl}
                    className="h-9 rounded bg-[#1d1d21] hover:bg-[#32323a] border border-[#35353c] hover:border-teal-400/60 flex flex-col items-center justify-center gap-0.5 px-0.5 text-[8px] text-gray-300 cursor-pointer"
                  >
                    {item.icon}
                    <span className="truncate w-full text-center leading-none">
                      {item.lbl}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {group2Tab === "styles" && (
            <div className="grid grid-cols-4 gap-1.5">
              {PS26_STYLE_PRESETS.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  disabled={!activeLayer}
                  onClick={() =>
                    activeLayer &&
                    onUpdateLayerMeta(activeLayer.id, { fx: st.fx }, `Áp Style: ${st.label}`)
                  }
                  title={st.label}
                  className="h-9 rounded border border-white/15 hover:border-teal-400 disabled:opacity-40 flex items-end p-1 text-[8px] font-bold text-white shadow cursor-pointer"
                  style={{ background: st.swatch }}
                >
                  <span className="truncate drop-shadow">{st.label}</span>
                </button>
              ))}
            </div>
          )}

          {group2Tab === "history" && (
            <div className="space-y-1">
              {doc.history.map((h, idx) => {
                const isCur = idx === doc.historyIndex;
                return (
                  <button
                    key={`${h.label}-${idx}`}
                    type="button"
                    onClick={() => onRestoreHistory(idx)}
                    className={
                      "w-full text-left flex items-center justify-between gap-2 rounded px-2 py-1 text-[10px] cursor-pointer " +
                      (isCur
                        ? "bg-teal-500/25 border border-teal-400/60 text-white font-bold"
                        : idx > doc.historyIndex
                          ? "bg-[#1d1d20] text-gray-500"
                          : "bg-[#1f1f23] text-gray-300 hover:bg-[#2d2d34]")
                    }
                  >
                    <span className="truncate">
                      {idx + 1}. {h.label}
                    </span>
                    {isCur && <span className="text-[8px] font-mono text-teal-300">NOW</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ==================== NHÓM 3: LAYERS · CHANNELS · PATHS (CHUẨN ẢNH 1 CS6) ==================== */}
      <div className="flex-1 min-h-0 flex flex-col bg-[#222225]">
        <div className="grid grid-cols-3 bg-[#1e1e21] border-b border-[#3a3a3f] shrink-0">
          {[
            { id: "layers" as const, lbl: `Layers (${doc.layers.length})` },
            { id: "channels" as const, lbl: "Channels" },
            { id: "paths" as const, lbl: `Paths (${paths.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setGroup3Tab(t.id)}
              className={
                "py-1.5 text-[10px] font-bold border-b-2 transition cursor-pointer " +
                (group3Tab === t.id
                  ? "border-teal-400 bg-[#222225] text-white"
                  : "border-transparent text-gray-400 hover:text-gray-200")
              }
            >
              {t.lbl}
            </button>
          ))}
        </div>

        {/* -------------------- TAB LAYERS -------------------- */}
        {group3Tab === "layers" && (
          <>
            {activeLayer && (
              <div className="px-2 py-1.5 border-b border-[#35353a] bg-[#27272b] space-y-1 shrink-0">
                <div className="flex items-center gap-1.5">
                  <select
                    value={activeLayer.blendMode}
                    onChange={(e) =>
                      onUpdateLayerMeta(
                        activeLayer.id,
                        { blendMode: e.target.value as BlendMode },
                        "Đổi Blend Mode"
                      )
                    }
                    className="flex-1 bg-[#1b1b1e] border border-[#3d3d44] rounded px-1.5 py-0.5 text-[10px] text-white"
                  >
                    {BLEND_MODE_OPTIONS.map((bm) => (
                      <option key={bm.id} value={bm.id}>
                        {bm.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => onMoveLayer(activeLayer.id, "up")}
                    className="p-0.5 rounded hover:bg-white/10 text-gray-300 cursor-pointer"
                    title="Đưa lên trên"
                  >
                    <ArrowUp className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onMoveLayer(activeLayer.id, "down")}
                    className="p-0.5 rounded hover:bg-white/10 text-gray-300 cursor-pointer"
                    title="Đưa xuống dưới"
                  >
                    <ArrowDown className="w-3 h-3" />
                  </button>
                </div>

                {/* Opacity + Fill (y hệt Ảnh 1 CS6) */}
                <div className="grid grid-cols-2 gap-2 text-[9px]">
                  <label className="flex items-center gap-1">
                    <span className="text-gray-400 shrink-0">Op: {Math.round(activeLayer.opacity * 100)}%</span>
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
                      className="w-full accent-teal-400"
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    <span className="text-gray-400 shrink-0">Fill: {Math.round((activeLayer.fillOpacity ?? 1) * 100)}%</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round((activeLayer.fillOpacity ?? 1) * 100)}
                      onChange={(e) =>
                        onUpdateLayerMeta(activeLayer.id, {
                          fillOpacity: Number(e.target.value) / 100,
                        })
                      }
                      className="w-full accent-sky-400"
                    />
                  </label>
                </div>

                {showFxPanel && (
                  <div className="pt-1 border-t border-[#3a3a40] space-y-1 text-[10px]">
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
                        <span>Drop Shadow</span>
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
                                  outerGlowBlur: fx.outerGlowBlur ?? 22,
                                },
                              },
                              "Hiệu ứng Outer Glow"
                            )
                          }
                          className="accent-teal-400"
                        />
                        <span>Outer Glow</span>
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

            <div className="flex-1 min-h-0 overflow-y-auto p-1.5 space-y-1">
              {[...doc.layers].reverse().map((layer) => {
                const isSel = layer.id === doc.activeLayerId;
                const thumbs = layerThumbs.get(layer.id);
                const hasFx = layer.fx?.dropShadowEnabled || layer.fx?.outerGlowEnabled;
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
                    >
                      {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-gray-600" />}
                    </button>

                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectLayer(layer.id, false);
                      }}
                      className={
                        "w-8 h-6 rounded-xs overflow-hidden border shrink-0 flex items-center justify-center " +
                        (isSel && !doc.editingMask ? "border-teal-300 ring-1 ring-teal-300" : "border-white/25")
                      }
                      style={{
                        background:
                          "repeating-conic-gradient(#cbd5e1 0% 25%, #f8fafc 0% 50%) 50% / 6px 6px",
                      }}
                    >
                      {thumbs?.main && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={thumbs.main} alt={layer.name} className="max-w-full max-h-full object-contain" />
                      )}
                    </div>

                    {layer.maskCanvas && layer.maskEnabled && (
                      <div
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectLayer(layer.id, true);
                        }}
                        title="Vẽ trực tiếp lên Layer Mask (Đen = ẩn, Trắng = hiện)"
                        className={
                          "w-6 h-6 rounded-xs overflow-hidden border shrink-0 bg-white " +
                          (isSel && doc.editingMask ? "border-amber-300 ring-2 ring-amber-400" : "border-white/40")
                        }
                      >
                        {thumbs?.mask && (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={thumbs.mask} alt="Mask" className="w-full h-full object-cover" />
                        )}
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="truncate text-[11px] font-semibold">{layer.name}</div>
                      {isSel && doc.editingMask && (
                        <div className="text-[8px] text-amber-300 font-bold">LAYER MASK</div>
                      )}
                    </div>

                    {hasFx && (
                      <span className="text-[8px] font-mono font-black px-1 rounded bg-teal-500/20 text-teal-300 border border-teal-400/30">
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
                    >
                      {layer.locked ? <Lock className="w-3 h-3 text-amber-400" /> : <Unlock className="w-3 h-3 opacity-35" />}
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Chân bảng Layers chuẩn Ảnh 1 CS6 */}
            <div className="h-8 bg-[#1e1e21] border-t border-[#3a3a3f] px-2 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setShowFxPanel((v) => !v)}
                  className={
                    "px-1.5 py-0.5 rounded text-[10px] font-mono font-black cursor-pointer " +
                    (showFxPanel ? "bg-teal-500 text-slate-950" : "hover:bg-white/10 text-gray-300")
                  }
                  title="Add a layer style (fx)"
                >
                  fx
                </button>
                <button
                  type="button"
                  onClick={onToggleLayerMask}
                  disabled={!activeLayer}
                  className={
                    "p-1 rounded disabled:opacity-30 cursor-pointer " +
                    (activeLayer?.maskEnabled ? "bg-amber-400/20 text-amber-300" : "hover:bg-white/10 text-gray-300")
                  }
                  title="Add Layer Mask"
                >
                  <CircleDot className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onMergeDown}
                  disabled={doc.layers.length < 2}
                  className="p-1 rounded hover:bg-white/10 text-gray-300 disabled:opacity-30 cursor-pointer"
                  title="Merge Down (Ctrl+E)"
                >
                  <Merge className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onDuplicateLayer}
                  disabled={!activeLayer}
                  className="p-1 rounded hover:bg-white/10 text-gray-300 disabled:opacity-30 cursor-pointer"
                  title="Duplicate Layer (Ctrl+J)"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onAddNewLayer}
                  className="p-1 rounded hover:bg-white/10 text-teal-300 cursor-pointer"
                  title="Create a new layer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onDeleteLayer}
                  disabled={!activeLayer || doc.layers.length <= 1 || activeLayer.locked}
                  className="p-1 rounded hover:bg-rose-500/20 text-rose-400 disabled:opacity-30 cursor-pointer"
                  title="Delete layer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}

        {/* -------------------- TAB CHANNELS (RGB / RED / GREEN / BLUE) -------------------- */}
        {group3Tab === "channels" && (
          <div className="flex-1 p-2 space-y-1.5 overflow-y-auto">
            {(
              [
                { id: "rgb" as const, lbl: "RGB (Tổng hợp)", on: channels.r && channels.g && channels.b, color: "linear-gradient(90deg,#ef4444,#22c55e,#3b82f6)" },
                { id: "r" as const, lbl: "Red (Kênh Đỏ)", on: channels.r, color: "#ef4444" },
                { id: "g" as const, lbl: "Green (Kênh Lục)", on: channels.g, color: "#22c55e" },
                { id: "b" as const, lbl: "Blue (Kênh Lam)", on: channels.b, color: "#3b82f6" },
              ]
            ).map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => onToggleChannel(ch.id)}
                className={
                  "w-full flex items-center gap-2 rounded px-2 py-2 border text-left transition cursor-pointer " +
                  (ch.on
                    ? "bg-[#2c2c32] border-teal-400/50 text-white font-bold"
                    : "bg-[#1d1d20] border-transparent text-gray-500")
                }
              >
                {ch.on ? <Eye className="w-3.5 h-3.5 text-teal-300" /> : <EyeOff className="w-3.5 h-3.5" />}
                <span className="w-7 h-5 rounded-xs border border-white/25 shrink-0" style={{ background: ch.color }} />
                <span className="text-[11px]">{ch.lbl}</span>
              </button>
            ))}
            <p className="text-[10px] text-gray-400 pt-1 px-1">
              Bấm mắt từng kênh Red / Green / Blue để xem và kiểm tra tách kênh màu trực tiếp như Photoshop CS6.
            </p>
          </div>
        )}

        {/* -------------------- TAB PATHS (ĐƯỜNG PEN TOOL VECTOR) -------------------- */}
        {group3Tab === "paths" && (
          <div className="flex-1 p-2 space-y-1.5 overflow-y-auto">
            {paths.length === 0 ? (
              <div className="text-center py-6 px-3 text-[11px] text-gray-400 space-y-1.5">
                <PenTool className="w-5 h-5 mx-auto text-teal-400 opacity-70" />
                <p>Chưa có đường Path nào.</p>
                <p className="text-[10px] text-gray-500">
                  Chọn công cụ <strong>Pen Tool (P)</strong> trên thanh trái, click đặt các điểm neo rồi bấm Lưu Path!
                </p>
              </div>
            ) : (
              paths.map((p) => (
                <div
                  key={p.id}
                  className="rounded bg-[#29292f] border border-[#3d3d45] p-2 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px] font-bold text-white">
                    <span className="inline-flex items-center gap-1.5 truncate">
                      <Layers className="w-3 h-3 text-teal-400" />
                      <span>{p.name} ({p.points.length} điểm)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => onPathAction(p, "delete")}
                      className="text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1 text-[9px]">
                    <button
                      type="button"
                      onClick={() => onPathAction(p, "fill")}
                      className="rounded bg-[#1d1d21] hover:bg-teal-500 hover:text-slate-950 py-1 font-bold cursor-pointer"
                    >
                      Fill Path
                    </button>
                    <button
                      type="button"
                      onClick={() => onPathAction(p, "stroke")}
                      className="rounded bg-[#1d1d21] hover:bg-sky-400 hover:text-slate-950 py-1 font-bold cursor-pointer"
                    >
                      Stroke Path
                    </button>
                    <button
                      type="button"
                      onClick={() => onPathAction(p, "select")}
                      className="rounded bg-[#1d1d21] hover:bg-amber-400 hover:text-slate-950 py-1 font-bold cursor-pointer"
                    >
                      Tạo Vùng chọn
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
