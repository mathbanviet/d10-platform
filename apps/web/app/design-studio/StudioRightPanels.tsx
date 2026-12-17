"use client";

import React, { useState } from "react";
import {
  AlignCenter,
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignLeft,
  AlignRight,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowDown,
  ArrowUp,
  BarChart3,
  Copy,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  History,
  Layers,
  Lock,
  Palette,
  PieChart,
  Play,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Unlock,
  Wand2,
} from "lucide-react";
import {
  ARTBOARD_PRESETS,
  BLEND_MODE_OPTIONS,
  buildIllustratorChartSvg,
  COLOR_SWATCHES,
  FONT_FAMILIES,
  GRADIENT_PRESETS,
  ILLUSTRATOR_SYMBOLS,
  LUT_PRESETS,
  TEXT_GRAPHIC_STYLES,
  type BlendMode,
  type ImageLayer,
  type LayerStyleFx,
  type PathLayer,
  type ShapeLayer,
  type StudioDoc,
  type StudioHistoryEntry,
  type StudioLayer,
  type TextLayer,
} from "./studioEngine";

export type TopPanelTab = "properties" | "color" | "ai-vector";
export type BottomPanelTab = "layers" | "history";

interface StudioRightPanelsProps {
  doc: StudioDoc;
  selectedLayer: StudioLayer | null;
  selectedId: string | null;
  topTab: TopPanelTab;
  bottomTab: BottomPanelTab;
  onChangeTopTab: (t: TopPanelTab) => void;
  onChangeBottomTab: (t: BottomPanelTab) => void;
  foregroundColor: string;
  onChangeForegroundColor: (c: string) => void;
  removingBg: boolean;
  historyEntries: StudioHistoryEntry[];
  onRestoreHistoryIndex: (idx: number) => void;
  onSelectLayer: (id: string | null) => void;
  onUpdateSelectedLayer: (
    patch: Partial<StudioLayer>,
    recordHistory?: boolean,
    historyLabel?: string
  ) => void;
  onCommitDoc: (updater: (prev: StudioDoc) => StudioDoc, label: string) => void;
  onMoveLayerOrder: (id: string, dir: "up" | "down") => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onAiRemoveBg: () => void;
  onSharpenImage?: () => void;
  sharpening?: boolean;
  onFlattenDoc?: () => void;
  onRepeatGrid?: () => void;
  onInsertSvgAsset: (name: string, src: string, w: number, h: number) => void;
  onRunAction: (
    actionId:
      | "auto-studio"
      | "bw-art"
      | "watermark-d10"
      | "frame-border"
      | "reset-image"
  ) => void;
  onAlignSelected: (
    dir: "left" | "hcenter" | "right" | "top" | "vcenter" | "bottom"
  ) => void;
}

export default function StudioRightPanels({
  doc,
  selectedLayer,
  selectedId,
  topTab,
  bottomTab,
  onChangeTopTab,
  onChangeBottomTab,
  foregroundColor,
  onChangeForegroundColor,
  removingBg,
  historyEntries,
  onRestoreHistoryIndex,
  onSelectLayer,
  onUpdateSelectedLayer,
  onCommitDoc,
  onMoveLayerOrder,
  onDuplicateSelected,
  onDeleteSelected,
  onAiRemoveBg,
  onSharpenImage,
  sharpening = false,
  onFlattenDoc,
  onRepeatGrid,
  onInsertSvgAsset,
  onRunAction,
  onAlignSelected,
}: StudioRightPanelsProps) {
  const [chartSpec, setChartSpec] = useState(
    "Toán:9.5, Lý:8.8, Hóa:8.5, Anh:9.2"
  );
  const [chartTitle, setChartTitle] = useState("Điểm trung bình HK1");

  return (
    <aside className="w-72 xl:w-80 bg-[#252526] border-l border-[#3c3c3c] flex flex-col shrink-0 overflow-hidden text-xs">
      {/* ==================== NGĂN TRÊN: PROPERTIES · COLOR · AI VECTOR ==================== */}
      <div className="grid grid-cols-3 bg-[#1e1e1e] border-b border-[#3c3c3c] shrink-0">
        {[
          {
            id: "properties" as const,
            label: "Thuộc tính",
            icon: <SlidersHorizontal className="w-3.5 h-3.5" />,
          },
          {
            id: "color" as const,
            label: "Màu sắc",
            icon: <Palette className="w-3.5 h-3.5" />,
          },
          {
            id: "ai-vector" as const,
            label: "Ai Vector",
            icon: <Sparkles className="w-3.5 h-3.5 text-amber-400" />,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTopTab(tab.id)}
            className={
              "py-2 px-1.5 flex items-center justify-center gap-1 text-[11px] font-bold border-b-2 transition cursor-pointer " +
              (topTab === tab.id
                ? "border-[#31a8ff] bg-[#252526] text-white"
                : "border-transparent text-gray-400 hover:text-gray-200")
            }
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 border-b border-[#3c3c3c]">
        {/* -------------------- TAB 1: PROPERTIES (PS + AI) -------------------- */}
        {topTab === "properties" &&
          (!selectedLayer ? (
            <div className="space-y-3">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#31a8ff]">
                Khổ trang (Artboard — Ps / Ai)
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {ARTBOARD_PRESETS.map((ap) => (
                  <button
                    key={ap.id}
                    type="button"
                    onClick={() =>
                      onCommitDoc(
                        (prev) => ({
                          ...prev,
                          width: ap.width,
                          height: ap.height,
                        }),
                        `Đổi khổ trang ${ap.label}`
                      )
                    }
                    className={
                      "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs border transition cursor-pointer " +
                      (doc.width === ap.width && doc.height === ap.height
                        ? "bg-[#31a8ff]/20 border-[#31a8ff] text-white font-bold"
                        : "bg-[#1e1e1e] border-[#3c3c3c] text-gray-300 hover:border-gray-500")
                    }
                  >
                    <span>{ap.label}</span>
                    <span className="font-mono text-[10px] text-gray-400">
                      {ap.width}×{ap.height}
                    </span>
                  </button>
                ))}
              </div>

              <div className="space-y-1.5 pt-1">
                <p className="text-[11px] font-bold text-gray-300">
                  Nền trang (Swatches)
                </p>
                <div className="grid grid-cols-6 gap-1.5">
                  {COLOR_SWATCHES.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() =>
                        onCommitDoc(
                          (prev) => ({
                            ...prev,
                            background: c,
                            backgroundGradientTo: undefined,
                          }),
                          "Đổi nền trang"
                        )
                      }
                      title={c === "transparent" ? "Nền trong suốt PNG" : c}
                      className={
                        "h-6 rounded border cursor-pointer " +
                        (doc.background === c && !doc.backgroundGradientTo
                          ? "border-[#31a8ff] ring-2 ring-[#31a8ff]"
                          : "border-white/20")
                      }
                      style={{
                        background:
                          c === "transparent"
                            ? "repeating-conic-gradient(#cbd5e1 0% 25%, #f8fafc 0% 50%) 50% / 8px 8px"
                            : c,
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <p className="text-[11px] font-bold text-gray-300">
                  Nền chuyển sắc (Gradients)
                </p>
                <div className="grid grid-cols-4 gap-1.5">
                  {GRADIENT_PRESETS.map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() =>
                        onCommitDoc(
                          (prev) => ({
                            ...prev,
                            background: g.from,
                            backgroundGradientTo: g.to,
                          }),
                          `Đổi nền ${g.label}`
                        )
                      }
                      title={g.label}
                      className="h-7 rounded border border-white/20 hover:border-[#31a8ff] cursor-pointer"
                      style={{
                        background: `linear-gradient(135deg, ${g.from}, ${g.to})`,
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Tên lớp + Tọa độ X/Y/W/H/Rotate chuẩn Photoshop Transform */}
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={selectedLayer.name}
                  onChange={(e) =>
                    onUpdateSelectedLayer({ name: e.target.value }, false)
                  }
                  className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded px-2 py-1 text-xs font-bold text-white focus:outline-none focus:border-[#31a8ff]"
                />
                <div className="grid grid-cols-4 gap-1 text-[10px]">
                  {(
                    [
                      { k: "x", lbl: "X" },
                      { k: "y", lbl: "Y" },
                      { k: "w", lbl: "W" },
                      { k: "h", lbl: "H" },
                    ] as const
                  ).map((f) => (
                    <label
                      key={f.k}
                      className="flex items-center bg-[#1e1e1e] border border-[#3c3c3c] rounded px-1.5 py-0.5"
                    >
                      <span className="text-gray-400 mr-1 font-bold">
                        {f.lbl}
                      </span>
                      <input
                        type="number"
                        value={Math.round(selectedLayer[f.k])}
                        onChange={(e) =>
                          onUpdateSelectedLayer(
                            { [f.k]: Number(e.target.value) || 0 },
                            false
                          )
                        }
                        className="w-full bg-transparent text-white font-mono focus:outline-none"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Opacity + Blend Mode + Rotation */}
              <div className="space-y-1.5 rounded-lg bg-[#1e1e1e] p-2 border border-[#333]">
                <label className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-gray-300">
                    Độ mờ ({Math.round(selectedLayer.opacity * 100)}%)
                  </span>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={Math.round(selectedLayer.opacity * 100)}
                    onChange={(e) =>
                      onUpdateSelectedLayer(
                        { opacity: Number(e.target.value) / 100 },
                        false
                      )
                    }
                    className="w-28 accent-[#31a8ff]"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-gray-300">
                    Xoay ({selectedLayer.rotation}°)
                  </span>
                  <input
                    type="range"
                    min={-180}
                    max={180}
                    value={selectedLayer.rotation}
                    onChange={(e) =>
                      onUpdateSelectedLayer(
                        { rotation: Number(e.target.value) },
                        false
                      )
                    }
                    className="w-28 accent-[#31a8ff]"
                  />
                </label>
                <label className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-gray-300">Hòa trộn:</span>
                  <select
                    value={selectedLayer.blendMode}
                    onChange={(e) =>
                      onUpdateSelectedLayer(
                        { blendMode: e.target.value as BlendMode },
                        true,
                        "Đổi chế độ hòa trộn"
                      )
                    }
                    className="bg-[#252526] border border-[#3c3c3c] rounded px-1.5 py-0.5 text-[11px] text-white"
                  >
                    {BLEND_MODE_OPTIONS.map((bm) => (
                      <option key={bm.id} value={bm.id}>
                        {bm.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              {/* ---- THUỘC TÍNH ẢNH (PHOTOSHOP ADJUSTMENTS + 3DLUTS + AI) ---- */}
              {selectedLayer.kind === "image" && (
                <div className="space-y-2.5">
                  <div className="grid grid-cols-1 gap-1.5">
                    <button
                      type="button"
                      disabled={removingBg}
                      onClick={onAiRemoveBg}
                      className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-[#0072bc] to-violet-600 hover:brightness-110 disabled:opacity-60 text-white font-extrabold py-2 text-xs shadow cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>
                        {removingBg
                          ? "Đang tách nền AI..."
                          : "✨ AI Tách nền 1 chạm (PNG)"}
                      </span>
                    </button>
                    {onSharpenImage && (
                      <button
                        type="button"
                        disabled={sharpening}
                        onClick={onSharpenImage}
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2d2d30] hover:bg-[#3a3a40] border border-[#444] disabled:opacity-60 text-teal-300 font-bold py-1.5 text-[11px] cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>
                          {sharpening
                            ? "Đang làm sắc nét..."
                            : "Làm sắc nét ảnh HD (Unsharp Mask)"}
                        </span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSelectedLayer(
                          { flipX: !selectedLayer.flipX } as Partial<ImageLayer>,
                          true,
                          "Lật ngang ảnh"
                        )
                      }
                      className="inline-flex items-center justify-center gap-1 rounded bg-[#2d2d30] hover:bg-[#3e3e42] py-1.5 text-[10px] font-bold cursor-pointer"
                    >
                      <FlipHorizontal2 className="w-3 h-3" />
                      <span>Lật ngang</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSelectedLayer(
                          { flipY: !selectedLayer.flipY } as Partial<ImageLayer>,
                          true,
                          "Lật dọc ảnh"
                        )
                      }
                      className="inline-flex items-center justify-center gap-1 rounded bg-[#2d2d30] hover:bg-[#3e3e42] py-1.5 text-[10px] font-bold cursor-pointer"
                    >
                      <FlipVertical2 className="w-3 h-3" />
                      <span>Lật dọc</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSelectedLayer(
                          { invert: !selectedLayer.invert } as Partial<ImageLayer>,
                          true,
                          "Đảo màu ảnh"
                        )
                      }
                      className={
                        "rounded py-1.5 text-[10px] font-bold cursor-pointer " +
                        (selectedLayer.invert
                          ? "bg-[#31a8ff] text-[#001e36]"
                          : "bg-[#2d2d30] hover:bg-[#3e3e42]")
                      }
                    >
                      Đảo màu
                    </button>
                  </div>

                  {/* 3DLUTs */}
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold uppercase text-gray-400">
                      3DLUTs (Photoshop)
                    </p>
                    <div className="grid grid-cols-4 gap-1">
                      {LUT_PRESETS.map((lut) => (
                        <button
                          key={lut.id}
                          type="button"
                          onClick={() =>
                            onUpdateSelectedLayer(
                              { lut: lut.id } as Partial<ImageLayer>,
                              true,
                              `Áp LUT ${lut.label}`
                            )
                          }
                          className={
                            "rounded p-1 flex flex-col items-center gap-0.5 border text-[9px] font-semibold cursor-pointer " +
                            (selectedLayer.lut === lut.id
                              ? "border-[#31a8ff] bg-[#31a8ff]/15 text-white"
                              : "border-[#3c3c3c] bg-[#1e1e1e] text-gray-300")
                          }
                        >
                          <span
                            className="w-full h-4 rounded-xs"
                            style={{ background: lut.swatch }}
                          />
                          <span className="truncate w-full text-center">
                            {lut.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sliders Adjustments */}
                  <div className="space-y-1.5 rounded-lg bg-[#1e1e1e] p-2 border border-[#333]">
                    {(
                      [
                        { k: "brightness", lbl: "Exposure / Sáng", min: 30, max: 190, u: "%" },
                        { k: "contrast", lbl: "Levels / Tương phản", min: 30, max: 190, u: "%" },
                        { k: "saturation", lbl: "Bão hòa màu", min: 0, max: 200, u: "%" },
                        { k: "temperature", lbl: "Nhiệt độ (Lạnh/Ấm)", min: -50, max: 50, u: "" },
                        { k: "hue", lbl: "Hue (Tông màu)", min: -180, max: 180, u: "°" },
                        { k: "sepia", lbl: "Hoài cổ (Sepia)", min: 0, max: 100, u: "%" },
                        { k: "blur", lbl: "Gaussian Blur", min: 0, max: 16, u: "px" },
                        { k: "vignette", lbl: "Tối góc Vignette", min: 0, max: 90, u: "%" },
                        { k: "borderRadius", lbl: "Bo góc", min: 0, max: 200, u: "px" },
                      ] as const
                    ).map((ctrl) => (
                      <label
                        key={ctrl.k}
                        className="flex items-center justify-between gap-2 text-[10px]"
                      >
                        <span className="text-gray-300">
                          {ctrl.lbl} ({selectedLayer[ctrl.k] ?? 0}
                          {ctrl.u})
                        </span>
                        <input
                          type="range"
                          min={ctrl.min}
                          max={ctrl.max}
                          value={selectedLayer[ctrl.k] ?? 0}
                          onChange={(e) =>
                            onUpdateSelectedLayer(
                              {
                                [ctrl.k]: Number(e.target.value),
                              } as Partial<ImageLayer>,
                              false
                            )
                          }
                          className="w-24 accent-[#31a8ff]"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* ---- THUỘC TÍNH CHỮ (TYPE + GRAPHIC STYLES) ---- */}
              {selectedLayer.kind === "text" && (
                <div className="space-y-2">
                  <textarea
                    rows={3}
                    value={selectedLayer.text}
                    onChange={(e) =>
                      onUpdateSelectedLayer(
                        { text: e.target.value } as Partial<TextLayer>,
                        false
                      )
                    }
                    className="w-full rounded bg-[#1e1e1e] border border-[#3c3c3c] p-2 text-xs text-white focus:outline-none focus:border-[#31a8ff]"
                  />

                  <select
                    value={selectedLayer.fontFamily}
                    onChange={(e) =>
                      onUpdateSelectedLayer(
                        { fontFamily: e.target.value } as Partial<TextLayer>,
                        true,
                        "Đổi phông chữ"
                      )
                    }
                    className="w-full bg-[#1e1e1e] border border-[#3c3c3c] rounded px-2 py-1 text-[11px] text-white"
                  >
                    <option value={FONT_FAMILIES[0]}>Hiện đại (Sans-Serif)</option>
                    <option value={FONT_FAMILIES[1]}>Sách báo (Georgia Serif)</option>
                    <option value={FONT_FAMILIES[2]}>Mềm mại (Trebuchet)</option>
                    <option value={FONT_FAMILIES[3]}>Kỹ thuật (Monospace)</option>
                    <option value={FONT_FAMILIES[4]}>Poster Đậm (Impact)</option>
                  </select>

                  <div className="grid grid-cols-3 gap-1">
                    {TEXT_GRAPHIC_STYLES.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          onUpdateSelectedLayer(
                            st.patch as Partial<TextLayer>,
                            true,
                            `Áp kiểu chữ ${st.label}`
                          )
                        }
                        className="rounded py-1 px-1.5 text-[10px] font-extrabold border border-white/15 hover:border-[#31a8ff] cursor-pointer"
                        style={{
                          background: st.previewBg,
                          color: st.previewText,
                        }}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="text-[10px] text-gray-300">
                      Cỡ ({selectedLayer.fontSize}px)
                      <input
                        type="range"
                        min={14}
                        max={140}
                        value={selectedLayer.fontSize}
                        onChange={(e) =>
                          onUpdateSelectedLayer(
                            {
                              fontSize: Number(e.target.value),
                            } as Partial<TextLayer>,
                            false
                          )
                        }
                        className="w-full accent-[#31a8ff]"
                      />
                    </label>
                    <div className="flex items-end gap-1">
                      {(["left", "center", "right"] as const).map((al) => (
                        <button
                          key={al}
                          type="button"
                          onClick={() =>
                            onUpdateSelectedLayer(
                              { align: al } as Partial<TextLayer>,
                              true,
                              "Căn lề chữ"
                            )
                          }
                          className={
                            "flex-1 py-1 rounded border flex items-center justify-center cursor-pointer " +
                            (selectedLayer.align === al
                              ? "bg-[#31a8ff] text-[#001e36] border-[#31a8ff]"
                              : "bg-[#1e1e1e] border-[#3c3c3c]")
                          }
                        >
                          {al === "left" ? (
                            <AlignLeft className="w-3 h-3" />
                          ) : al === "center" ? (
                            <AlignCenter className="w-3 h-3" />
                          ) : (
                            <AlignRight className="w-3 h-3" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <label className="inline-flex items-center justify-between rounded bg-[#1e1e1e] border border-[#3c3c3c] px-2 py-1 text-[10px]">
                      <span>Màu chữ</span>
                      <input
                        type="color"
                        value={selectedLayer.color}
                        onChange={(e) =>
                          onUpdateSelectedLayer(
                            { color: e.target.value } as Partial<TextLayer>,
                            false
                          )
                        }
                        className="w-5 h-4 bg-transparent border-0 cursor-pointer"
                      />
                    </label>
                    <label className="inline-flex items-center justify-between rounded bg-[#1e1e1e] border border-[#3c3c3c] px-2 py-1 text-[10px]">
                      <span>Viền ({selectedLayer.strokeWidth})</span>
                      <input
                        type="range"
                        min={0}
                        max={8}
                        value={selectedLayer.strokeWidth}
                        onChange={(e) =>
                          onUpdateSelectedLayer(
                            {
                              strokeWidth: Number(e.target.value),
                            } as Partial<TextLayer>,
                            false
                          )
                        }
                        className="w-14 accent-[#31a8ff]"
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* ---- THUỘC TÍNH VECTOR SHAPE & BEZIER PATH (ILLUSTRATOR APPEARANCE) ---- */}
              {(selectedLayer.kind === "shape" ||
                selectedLayer.kind === "path") && (
                <div className="space-y-2 rounded-lg bg-[#1e1e1e] p-2 border border-[#333]">
                  <p className="text-[10px] font-bold uppercase text-amber-300">
                    Appearance &amp; Stroke (Illustrator)
                  </p>
                  <label className="flex items-center justify-between text-[10px]">
                    <span>Màu viền (Stroke)</span>
                    <input
                      type="color"
                      value={
                        selectedLayer.strokeColor === "transparent"
                          ? "#ffffff"
                          : selectedLayer.strokeColor
                      }
                      onChange={(e) =>
                        onUpdateSelectedLayer(
                          { strokeColor: e.target.value } as Partial<ShapeLayer>,
                          false
                        )
                      }
                      className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between text-[10px]">
                    <span>Độ dày ({selectedLayer.strokeWidth}px)</span>
                    <input
                      type="range"
                      min={0}
                      max={24}
                      value={selectedLayer.strokeWidth}
                      onChange={(e) =>
                        onUpdateSelectedLayer(
                          {
                            strokeWidth: Number(e.target.value),
                          } as Partial<ShapeLayer>,
                          false
                        )
                      }
                      className="w-28 accent-[#31a8ff]"
                    />
                  </label>
                  <label className="inline-flex items-center gap-2 text-[11px] text-gray-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(selectedLayer.dashed)}
                      onChange={(e) =>
                        onUpdateSelectedLayer(
                          { dashed: e.target.checked } as Partial<
                            ShapeLayer | PathLayer
                          >,
                          true,
                          "Đổi nét đứt"
                        )
                      }
                      className="accent-[#31a8ff]"
                    />
                    <span>Nét đứt Vector (Dashed Line)</span>
                  </label>
                  {selectedLayer.kind === "shape" && (
                    <>
                      <label className="flex items-center justify-between text-[10px]">
                        <span>Bo góc ({selectedLayer.borderRadius}px)</span>
                        <input
                          type="range"
                          min={0}
                          max={120}
                          value={selectedLayer.borderRadius}
                          onChange={(e) =>
                            onUpdateSelectedLayer(
                              {
                                borderRadius: Number(e.target.value),
                              } as Partial<ShapeLayer>,
                              false
                            )
                          }
                          className="w-28 accent-[#31a8ff]"
                        />
                      </label>
                      <label className="flex items-center justify-between text-[10px]">
                        <span>Đổ bóng ({selectedLayer.shadowBlur}px)</span>
                        <input
                          type="range"
                          min={0}
                          max={40}
                          value={selectedLayer.shadowBlur}
                          onChange={(e) =>
                            onUpdateSelectedLayer(
                              {
                                shadowBlur: Number(e.target.value),
                              } as Partial<ShapeLayer>,
                              false
                            )
                          }
                          className="w-28 accent-[#31a8ff]"
                        />
                      </label>
                    </>
                  )}
                </div>
              )}

              {/* ---- LAYER STYLES (fx — PHOTOSHOP CS6: DROP SHADOW · OUTER GLOW · STROKE FX) ---- */}
              <div className="space-y-2 rounded-lg bg-[#1e1e1e] p-2 border border-[#333]">
                <p className="text-[10px] font-extrabold uppercase text-teal-300 flex items-center justify-between">
                  <span>Hiệu ứng lớp (Layer Styles — fx)</span>
                  <span className="font-mono text-[9px] text-gray-500">Ps CS6</span>
                </p>

                {(() => {
                  const fx: LayerStyleFx = selectedLayer.fx ?? {};
                  const patchFx = (next: Partial<LayerStyleFx>, label: string) =>
                    onUpdateSelectedLayer(
                      { fx: { ...fx, ...next } },
                      true,
                      label
                    );
                  const patchFxSilent = (next: Partial<LayerStyleFx>) =>
                    onUpdateSelectedLayer({ fx: { ...fx, ...next } }, false);

                  return (
                    <div className="space-y-1.5 text-[10px]">
                      {/* Drop Shadow */}
                      <div className="flex items-center justify-between gap-1.5">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-gray-200">
                          <input
                            type="checkbox"
                            checked={Boolean(fx.dropShadowEnabled)}
                            onChange={(e) =>
                              patchFx(
                                {
                                  dropShadowEnabled: e.target.checked,
                                  dropShadowColor: fx.dropShadowColor || "#000000",
                                  dropShadowBlur: fx.dropShadowBlur ?? 18,
                                  dropShadowX: fx.dropShadowX ?? 6,
                                  dropShadowY: fx.dropShadowY ?? 8,
                                },
                                "Bật/Tắt Đổ bóng (Drop Shadow)"
                              )
                            }
                            className="accent-teal-400"
                          />
                          <span>Đổ bóng (Drop Shadow)</span>
                        </label>
                        {fx.dropShadowEnabled && (
                          <div className="flex items-center gap-1">
                            <input
                              type="color"
                              value={fx.dropShadowColor || "#000000"}
                              onChange={(e) =>
                                patchFxSilent({ dropShadowColor: e.target.value })
                              }
                              className="w-5 h-4 bg-transparent border-0 cursor-pointer"
                            />
                            <input
                              type="range"
                              min={2}
                              max={45}
                              value={fx.dropShadowBlur ?? 18}
                              onChange={(e) =>
                                patchFxSilent({
                                  dropShadowBlur: Number(e.target.value),
                                })
                              }
                              className="w-14 accent-teal-400"
                            />
                          </div>
                        )}
                      </div>

                      {/* Outer Glow */}
                      <div className="flex items-center justify-between gap-1.5">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-gray-200">
                          <input
                            type="checkbox"
                            checked={Boolean(fx.outerGlowEnabled)}
                            onChange={(e) =>
                              patchFx(
                                {
                                  outerGlowEnabled: e.target.checked,
                                  outerGlowColor: fx.outerGlowColor || "#38bdf8",
                                  outerGlowBlur: fx.outerGlowBlur ?? 22,
                                },
                                "Bật/Tắt Phát sáng (Outer Glow)"
                              )
                            }
                            className="accent-teal-400"
                          />
                          <span>Phát sáng (Outer Glow)</span>
                        </label>
                        {fx.outerGlowEnabled && (
                          <div className="flex items-center gap-1">
                            <input
                              type="color"
                              value={fx.outerGlowColor || "#38bdf8"}
                              onChange={(e) =>
                                patchFxSilent({ outerGlowColor: e.target.value })
                              }
                              className="w-5 h-4 bg-transparent border-0 cursor-pointer"
                            />
                            <input
                              type="range"
                              min={4}
                              max={50}
                              value={fx.outerGlowBlur ?? 22}
                              onChange={(e) =>
                                patchFxSilent({
                                  outerGlowBlur: Number(e.target.value),
                                })
                              }
                              className="w-14 accent-teal-400"
                            />
                          </div>
                        )}
                      </div>

                      {/* Stroke Fx */}
                      <div className="flex items-center justify-between gap-1.5">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer text-gray-200">
                          <input
                            type="checkbox"
                            checked={Boolean(fx.strokeFxEnabled)}
                            onChange={(e) =>
                              patchFx(
                                {
                                  strokeFxEnabled: e.target.checked,
                                  strokeFxColor: fx.strokeFxColor || "#ffffff",
                                  strokeFxWidth: fx.strokeFxWidth ?? 4,
                                },
                                "Bật/Tắt Viền ngoài (Stroke fx)"
                              )
                            }
                            className="accent-teal-400"
                          />
                          <span>Viền ngoài (Stroke fx)</span>
                        </label>
                        {fx.strokeFxEnabled && (
                          <div className="flex items-center gap-1">
                            <input
                              type="color"
                              value={fx.strokeFxColor || "#ffffff"}
                              onChange={(e) =>
                                patchFxSilent({ strokeFxColor: e.target.value })
                              }
                              className="w-5 h-4 bg-transparent border-0 cursor-pointer"
                            />
                            <input
                              type="range"
                              min={1}
                              max={20}
                              value={fx.strokeFxWidth ?? 4}
                              onChange={(e) =>
                                patchFxSilent({
                                  strokeFxWidth: Number(e.target.value),
                                })
                              }
                              className="w-14 accent-teal-400"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          ))}

        {/* -------------------- TAB 2: COLOR / SWATCHES / GRADIENTS -------------------- */}
        {topTab === "color" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg bg-[#1e1e1e] p-2.5 border border-[#333]">
              <div>
                <p className="font-bold text-white">Màu đang chọn (FG)</p>
                <p className="text-[10px] font-mono text-[#31a8ff] uppercase">
                  {foregroundColor}
                </p>
              </div>
              <input
                type="color"
                value={
                  foregroundColor.startsWith("#") ? foregroundColor : "#31a8ff"
                }
                onChange={(e) => {
                  const val = e.target.value;
                  onChangeForegroundColor(val);
                  if (selectedLayer?.kind === "shape") {
                    onUpdateSelectedLayer(
                      { fill: val, gradientTo: undefined } as Partial<ShapeLayer>,
                      false
                    );
                  } else if (selectedLayer?.kind === "text") {
                    onUpdateSelectedLayer({ color: val } as Partial<TextLayer>, false);
                  } else if (selectedLayer?.kind === "path") {
                    onUpdateSelectedLayer(
                      { strokeColor: val } as Partial<PathLayer>,
                      false
                    );
                  }
                }}
                className="w-10 h-8 rounded cursor-pointer bg-transparent border-0"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase text-gray-400">
                Bảng màu Swatches (Bấm để tô ngay)
              </p>
              <div className="grid grid-cols-6 gap-1.5">
                {COLOR_SWATCHES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      if (c !== "transparent") onChangeForegroundColor(c);
                      if (selectedLayer?.kind === "shape") {
                        onUpdateSelectedLayer(
                          { fill: c, gradientTo: undefined } as Partial<ShapeLayer>,
                          true,
                          `Tô màu ${c}`
                        );
                      } else if (selectedLayer?.kind === "text" && c !== "transparent") {
                        onUpdateSelectedLayer(
                          { color: c } as Partial<TextLayer>,
                          true,
                          `Đổi màu chữ ${c}`
                        );
                      } else if (selectedLayer?.kind === "path") {
                        onUpdateSelectedLayer(
                          (selectedLayer.closed
                            ? { fill: c }
                            : { strokeColor: c }) as Partial<PathLayer>,
                          true,
                          "Đổi màu đường Vector"
                        );
                      } else if (!selectedLayer) {
                        onCommitDoc(
                          (prev) => ({
                            ...prev,
                            background: c,
                            backgroundGradientTo: undefined,
                          }),
                          "Đổi nền trang"
                        );
                      }
                    }}
                    className="h-7 rounded border border-white/20 hover:border-[#31a8ff] cursor-pointer"
                    style={{
                      background:
                        c === "transparent"
                          ? "repeating-conic-gradient(#cbd5e1 0% 25%, #f8fafc 0% 50%) 50% / 8px 8px"
                          : c,
                    }}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-[10px] font-bold uppercase text-gray-400">
                Dải chuyển sắc (Gradients)
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {GRADIENT_PRESETS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      if (selectedLayer?.kind === "shape") {
                        onUpdateSelectedLayer(
                          { fill: g.from, gradientTo: g.to } as Partial<ShapeLayer>,
                          true,
                          `Áp Gradient ${g.label}`
                        );
                      } else {
                        onCommitDoc(
                          (prev) => ({
                            ...prev,
                            background: g.from,
                            backgroundGradientTo: g.to,
                          }),
                          `Đổi nền ${g.label}`
                        );
                      }
                    }}
                    className="h-9 rounded-lg border border-white/15 hover:border-[#31a8ff] px-2 flex items-end pb-1 text-[10px] font-bold text-white shadow cursor-pointer"
                    style={{
                      background: `linear-gradient(135deg, ${g.from}, ${g.to})`,
                    }}
                  >
                    <span className="drop-shadow">{g.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* -------------------- TAB 3: ILLUSTRATOR CC 2018 (ALIGN · SYMBOLS · CHARTS · ACTIONS) -------------------- */}
        {topTab === "ai-vector" && (
          <div className="space-y-3">
            {/* 1. Align 6 hướng chuẩn Illustrator */}
            <div className="rounded-lg bg-[#1e1e1e] p-2.5 border border-[#333] space-y-1.5">
              <p className="text-[10px] font-bold uppercase text-amber-300">
                Căn gióng đối tượng (Align — Ai)
              </p>
              <div className="grid grid-cols-6 gap-1">
                {(
                  [
                    { id: "left", title: "Căn trái", icon: <AlignHorizontalJustifyStart className="w-3.5 h-3.5" /> },
                    { id: "hcenter", title: "Căn giữa ngang", icon: <AlignHorizontalJustifyCenter className="w-3.5 h-3.5" /> },
                    { id: "right", title: "Căn phải", icon: <AlignHorizontalJustifyEnd className="w-3.5 h-3.5" /> },
                    { id: "top", title: "Căn trên", icon: <AlignVerticalJustifyStart className="w-3.5 h-3.5" /> },
                    { id: "vcenter", title: "Căn giữa dọc", icon: <AlignVerticalJustifyCenter className="w-3.5 h-3.5" /> },
                    { id: "bottom", title: "Căn dưới", icon: <AlignVerticalJustifyEnd className="w-3.5 h-3.5" /> },
                  ] as const
                ).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    disabled={!selectedLayer}
                    onClick={() => onAlignSelected(a.id)}
                    title={a.title}
                    className="h-8 rounded bg-[#2d2d30] hover:bg-[#31a8ff] hover:text-[#001e36] disabled:opacity-35 flex items-center justify-center transition cursor-pointer"
                  >
                    {a.icon}
                  </button>
                ))}
              </div>
              {(onRepeatGrid || onFlattenDoc) && (
                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  {onRepeatGrid && (
                    <button
                      type="button"
                      disabled={!selectedLayer}
                      onClick={onRepeatGrid}
                      className="rounded bg-[#2d2d30] hover:bg-amber-400 hover:text-slate-950 disabled:opacity-35 py-1 text-[10px] font-bold transition cursor-pointer"
                      title="Nhân bản đối tượng đang chọn thành lưới 2×2 (Illustrator Repeat Grid)"
                    >
                      Lưới 2×2 (Ai)
                    </button>
                  )}
                  {onFlattenDoc && (
                    <button
                      type="button"
                      disabled={doc.layers.length < 2}
                      onClick={onFlattenDoc}
                      className="rounded bg-[#2d2d30] hover:bg-[#31a8ff] hover:text-[#001e36] disabled:opacity-35 py-1 text-[10px] font-bold transition cursor-pointer"
                      title="Gộp phẳng tất cả các lớp đang bật thành 1 ảnh PNG (Flatten Image)"
                    >
                      Gộp phẳng (Flatten)
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* 2. Kho Biểu tượng Vector (Symbols) */}
            <div className="rounded-lg bg-[#1e1e1e] p-2.5 border border-[#333] space-y-1.5">
              <p className="text-[10px] font-bold uppercase text-[#31a8ff]">
                Kho Biểu tượng Vector (Symbols)
              </p>
              <div className="grid grid-cols-4 gap-1.5">
                {ILLUSTRATOR_SYMBOLS.map((sym) => (
                  <button
                    key={sym.id}
                    type="button"
                    onClick={() =>
                      onInsertSvgAsset(sym.label, sym.src, sym.w, sym.h)
                    }
                    title={`Chèn ${sym.label}`}
                    className="aspect-square rounded-lg bg-[#252526] hover:bg-[#33363b] border border-[#3c3c3c] hover:border-[#31a8ff] p-1 flex items-center justify-center cursor-pointer"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sym.src}
                      alt={sym.label}
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* 3. Biểu đồ Vector (Illustrator Charts) */}
            <div className="rounded-lg bg-[#1e1e1e] p-2.5 border border-[#333] space-y-2">
              <p className="text-[10px] font-bold uppercase text-emerald-300">
                Biểu đồ Vector (Illustrator Charts)
              </p>
              <input
                type="text"
                value={chartTitle}
                onChange={(e) => setChartTitle(e.target.value)}
                placeholder="Tiêu đề biểu đồ..."
                className="w-full rounded bg-[#252526] border border-[#3c3c3c] px-2 py-1 text-[11px] text-white focus:outline-none focus:border-[#31a8ff]"
              />
              <input
                type="text"
                value={chartSpec}
                onChange={(e) => setChartSpec(e.target.value)}
                placeholder="Toán:9, Lý:8.5, Hóa:8, Anh:9.5"
                className="w-full rounded bg-[#252526] border border-[#3c3c3c] px-2 py-1 text-[11px] font-mono text-sky-200 focus:outline-none focus:border-[#31a8ff]"
              />
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onInsertSvgAsset(
                      `Biểu đồ cột: ${chartTitle}`,
                      buildIllustratorChartSvg(chartSpec, "bar", chartTitle),
                      480,
                      320
                    )
                  }
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#0072bc] hover:bg-[#0284c7] py-1.5 text-[11px] font-bold text-white cursor-pointer"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>Chèn Cột</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onInsertSvgAsset(
                      `Biểu đồ tròn: ${chartTitle}`,
                      buildIllustratorChartSvg(chartSpec, "pie", chartTitle),
                      480,
                      320
                    )
                  }
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 py-1.5 text-[11px] font-bold text-white cursor-pointer"
                >
                  <PieChart className="w-3.5 h-3.5" />
                  <span>Chèn Tròn</span>
                </button>
              </div>
            </div>

            {/* 4. Actions Tự động hóa 1 chạm (Presets/Actions) */}
            <div className="rounded-lg bg-[#1e1e1e] p-2.5 border border-[#333] space-y-1.5">
              <p className="text-[10px] font-bold uppercase text-violet-300">
                Lệnh tự động (Actions — Ps / Ai)
              </p>
              <div className="space-y-1">
                {(
                  [
                    { id: "auto-studio", label: "▶ Cân sáng & Sắc nét Studio (Ảnh)" },
                    { id: "bw-art", label: "▶ Chuyển Đen Trắng Nghệ Thuật" },
                    { id: "frame-border", label: "▶ Tự động đóng khung viền bìa" },
                    { id: "watermark-d10", label: "▶ Đóng dấu góc ĐIỂM 10⁺ ONLINE" },
                    { id: "reset-image", label: "▶ Khôi phục màu ảnh về gốc" },
                  ] as const
                ).map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => onRunAction(act.id)}
                    className="w-full text-left rounded bg-[#252526] hover:bg-[#31a8ff]/20 hover:text-white px-2 py-1.5 text-[11px] text-gray-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Play className="w-3 h-3 text-emerald-400 shrink-0" />
                    <span className="truncate">{act.label.replace(/^▶\s*/, "")}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ==================== NGĂN DƯỚI: LAYERS & HISTORY (PHOTOSHOP CS6) ==================== */}
      <div className="h-60 flex flex-col bg-[#202022] shrink-0">
        <div className="px-2 py-1.5 bg-[#1e1e1e] border-b border-[#3c3c3c] flex items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onChangeBottomTab("layers")}
              className={
                "inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold cursor-pointer " +
                (bottomTab === "layers"
                  ? "bg-[#31a8ff]/20 text-[#31a8ff]"
                  : "text-gray-400 hover:text-white")
              }
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Lớp ({doc.layers.length})</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeBottomTab("history")}
              className={
                "inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold cursor-pointer " +
                (bottomTab === "history"
                  ? "bg-[#31a8ff]/20 text-[#31a8ff]"
                  : "text-gray-400 hover:text-white")
              }
            >
              <History className="w-3.5 h-3.5" />
              <span>Lịch sử ({historyEntries.length})</span>
            </button>
          </div>

          {bottomTab === "layers" && selectedLayer && (
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => onMoveLayerOrder(selectedLayer.id, "up")}
                className="p-1 rounded hover:bg-white/10 text-gray-300 cursor-pointer"
                title="Đưa lên trên"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onMoveLayerOrder(selectedLayer.id, "down")}
                className="p-1 rounded hover:bg-white/10 text-gray-300 cursor-pointer"
                title="Đưa xuống dưới"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onDuplicateSelected}
                className="p-1 rounded hover:bg-white/10 text-gray-300 cursor-pointer"
                title="Nhân bản (Ctrl+D)"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={selectedLayer.locked}
                onClick={onDeleteSelected}
                className="p-1 rounded hover:bg-rose-500/20 text-rose-400 disabled:opacity-30 cursor-pointer"
                title="Xóa lớp (Delete)"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
          {bottomTab === "layers" ? (
            doc.layers.length === 0 ? (
              <p className="text-[11px] text-gray-500 text-center py-6 px-3">
                Chưa có lớp nào. Hãy chọn công cụ bên trái để vẽ hoặc chèn Ảnh /
                Chữ / Vector!
              </p>
            ) : (
              [...doc.layers].reverse().map((layer) => {
                const active = layer.id === selectedId;
                return (
                  <div
                    key={layer.id}
                    onClick={() => onSelectLayer(layer.id)}
                    className={
                      "flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs border transition cursor-pointer " +
                      (active
                        ? "bg-[#31a8ff]/20 border-[#31a8ff] text-white font-bold"
                        : "bg-[#252526] border-transparent text-gray-300 hover:bg-[#2d2d30]")
                    }
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCommitDoc(
                          (prev) => ({
                            ...prev,
                            layers: prev.layers.map((l) =>
                              l.id === layer.id
                                ? { ...l, visible: !l.visible }
                                : l
                            ),
                          }),
                          layer.visible ? `Ẩn ${layer.name}` : `Hiện ${layer.name}`
                        );
                      }}
                      className="p-0.5 text-gray-400 hover:text-white cursor-pointer"
                    >
                      {layer.visible ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-gray-600" />
                      )}
                    </button>

                    <span className="text-[9px] font-mono uppercase px-1 rounded bg-white/10 text-[#31a8ff] shrink-0">
                      {layer.kind === "image"
                        ? "IMG"
                        : layer.kind === "text"
                          ? "TXT"
                          : layer.kind === "path"
                            ? layer.closed
                              ? "PEN"
                              : "BR"
                            : "VEC"}
                    </span>

                    <span className="flex-1 truncate text-[11px]">
                      {layer.name}
                    </span>

                    {(layer.fx?.dropShadowEnabled ||
                      layer.fx?.outerGlowEnabled ||
                      layer.fx?.strokeFxEnabled) && (
                      <span
                        className="text-[9px] font-mono font-black px-1 rounded bg-teal-500/20 text-teal-300 border border-teal-400/30 shrink-0"
                        title="Đang áp dụng Layer Styles (fx)"
                      >
                        fx
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onCommitDoc(
                          (prev) => ({
                            ...prev,
                            layers: prev.layers.map((l) =>
                              l.id === layer.id
                                ? { ...l, locked: !l.locked }
                                : l
                            ),
                          }),
                          layer.locked ? "Mở khóa lớp" : "Khóa lớp"
                        );
                      }}
                      className="p-0.5 text-gray-400 hover:text-amber-300 cursor-pointer"
                    >
                      {layer.locked ? (
                        <Lock className="w-3 h-3 text-amber-400" />
                      ) : (
                        <Unlock className="w-3 h-3 opacity-40" />
                      )}
                    </button>
                  </div>
                );
              })
            )
          ) : historyEntries.length === 0 ? (
            <p className="text-[11px] text-gray-500 text-center py-6">
              Mọi thao tác bạn thực hiện sẽ được ghi lại tại đây để bấm quay lại
              1 chạm.
            </p>
          ) : (
            historyEntries.map((entry, idx) => (
              <button
                key={`${entry.label}-${idx}`}
                type="button"
                onClick={() => onRestoreHistoryIndex(idx)}
                className="w-full text-left flex items-center justify-between gap-2 rounded-md bg-[#252526] hover:bg-[#31a8ff]/20 px-2.5 py-1.5 text-[11px] text-gray-200 cursor-pointer"
              >
                <span className="truncate">
                  #{idx + 1}. {entry.label}
                </span>
                <span className="text-[9px] text-gray-400 shrink-0">
                  Khôi phục
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}
