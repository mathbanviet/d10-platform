"use client";

import React, { useState } from "react";
import { Download, Info, Keyboard, SlidersHorizontal, X } from "lucide-react";
import { ARTBOARD_PRESETS } from "./studioEngine";
import type { Ps26Doc } from "./ps26Engine";
import VietFontPicker from "./VietFontPicker";

export type Ps26ModalKind =
  | null
  | "new"
  | "image-size"
  | "canvas-size"
  | "fill"
  | "stroke"
  | "save-web"
  | "warp-text"
  | "new-guide"
  | "file-info"
  | "shortcuts"
  | "about";

interface Ps26ModalsProps {
  modal: Ps26ModalKind;
  doc: Ps26Doc | null;
  fgColor: string;
  bgColor: string;
  onClose: () => void;
  onCreateDoc: (title: string, w: number, h: number, bg: string) => void;
  onResizeImage: (w: number, h: number) => void;
  onResizeCanvas: (w: number, h: number, ax: 0 | 1 | 2, ay: 0 | 1 | 2) => void;
  onApplyFill: (color: string) => void;
  onApplyStroke: (color: string, widthPx: number) => void;
  onSaveForWeb: (fmt: "png" | "jpg" | "webp", quality: number) => void;
  onApplyWarpText: (
    text: string,
    fontSize: number,
    color: string,
    warp: "none" | "arc" | "wave" | "flag",
    vertical: boolean,
    fontFamily: string,
    bold: boolean
  ) => void;
  onAddGuide: (orientation: "h" | "v", position: number) => void;
}

export default function Ps26Modals({
  modal,
  doc,
  fgColor,
  bgColor,
  onClose,
  onCreateDoc,
  onResizeImage,
  onResizeCanvas,
  onApplyFill,
  onApplyStroke,
  onSaveForWeb,
  onApplyWarpText,
  onAddGuide,
}: Ps26ModalsProps) {
  const [newTitle, setNewTitle] = useState("Dự án Photopro-1");
  const [newW, setNewW] = useState(1280);
  const [newH, setNewH] = useState(720);
  const [newBg, setNewBg] = useState("#ffffff");

  const [imgW, setImgW] = useState(() => doc?.width ?? 1280);
  const [imgH, setImgH] = useState(() => doc?.height ?? 720);
  const [keepRatio, setKeepRatio] = useState(true);

  const [canW, setCanW] = useState(() => doc?.width ?? 1280);
  const [canH, setCanH] = useState(() => doc?.height ?? 720);
  const [anchorX, setAnchorX] = useState<0 | 1 | 2>(1);
  const [anchorY, setAnchorY] = useState<0 | 1 | 2>(1);

  const [fillChoice, setFillChoice] = useState<"fg" | "bg" | "white" | "black" | "gray">("fg");
  const [strokeW, setStrokeW] = useState(5);
  const [strokeColor, setStrokeColor] = useState(fgColor);

  const [webFmt, setWebFmt] = useState<"png" | "jpg" | "webp">("jpg");
  const [webQuality, setWebQuality] = useState(88);

  const [warpText, setWarpText] = useState("Thư Pháp Việt • Điểm 10⁺");
  const [warpSize, setWarpSize] = useState(64);
  const [warpColor, setWarpColor] = useState("#38bdf8");
  const [warpStyle, setWarpStyle] = useState<"none" | "arc" | "wave" | "flag">("arc");
  const [warpVertical, setWarpVertical] = useState(false);
  const [warpFont, setWarpFont] = useState("'Water Brush', cursive");
  const [warpBold, setWarpBold] = useState(false);

  const [guideDir, setGuideDir] = useState<"h" | "v">("v");
  const [guidePos, setGuidePos] = useState(200);

  if (!modal) return null;

  const docW = doc?.width ?? 1280;
  const docH = doc?.height ?? 720;

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-xl bg-[#2a2a2e] border border-[#4a4a50] shadow-2xl overflow-visible text-xs text-gray-200"
      >
        {/* ==================== 1. NEW DOCUMENT ==================== */}
        {modal === "new" && (
          <>
            <ModalHead title="New — Tạo tài liệu mới (Ctrl+N)" onClose={onClose} />
            <div className="p-4 space-y-3.5">
              <label className="block">
                <span className="text-[11px] font-bold text-gray-300">Tên dự án</span>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="mt-1 w-full rounded bg-[#1d1d20] border border-[#424248] px-3 py-1.5 text-white"
                />
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {ARTBOARD_PRESETS.map((ap) => (
                  <button
                    key={ap.id}
                    type="button"
                    onClick={() => {
                      setNewW(ap.width);
                      setNewH(ap.height);
                    }}
                    className={
                      "rounded border px-2 py-1.5 text-left cursor-pointer " +
                      (newW === ap.width && newH === ap.height
                        ? "border-teal-400 bg-teal-500/20 text-white font-bold"
                        : "border-[#3f3f45] bg-[#1e1e21] text-gray-300")
                    }
                  >
                    <div className="truncate text-[10px]">{ap.label}</div>
                    <div className="text-[9px] font-mono text-gray-400">
                      {ap.width}×{ap.height}
                    </div>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[11px] text-gray-300">Width (px)</span>
                  <input
                    type="number"
                    min={16}
                    max={4096}
                    value={newW}
                    onChange={(e) => setNewW(Number(e.target.value) || 1280)}
                    className="mt-1 w-full rounded bg-[#1d1d20] border border-[#424248] px-2.5 py-1.5 font-mono text-white"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-gray-300">Height (px)</span>
                  <input
                    type="number"
                    min={16}
                    max={4096}
                    value={newH}
                    onChange={(e) => setNewH(Number(e.target.value) || 720)}
                    className="mt-1 w-full rounded bg-[#1d1d20] border border-[#424248] px-2.5 py-1.5 font-mono text-white"
                  />
                </label>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "#ffffff", lbl: "Nền Trắng" },
                  { id: "transparent", lbl: "Trong suốt" },
                  { id: "#0f172a", lbl: "Nền Đen" },
                ].map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setNewBg(bg.id)}
                    className={
                      "rounded border py-1.5 text-[11px] font-bold cursor-pointer " +
                      (newBg === bg.id
                        ? "border-teal-400 bg-teal-500/20 text-white"
                        : "border-[#3f3f45] bg-[#1e1e21]")
                    }
                  >
                    {bg.lbl}
                  </button>
                ))}
              </div>
              <ModalFooter
                onCancel={onClose}
                okLabel="OK — Tạo mới"
                onOk={() => onCreateDoc(newTitle, newW, newH, newBg)}
              />
            </div>
          </>
        )}

        {/* ==================== 2. IMAGE SIZE (Alt+Ctrl+I) ==================== */}
        {modal === "image-size" && (
          <>
            <ModalHead title="Image Size — Đổi kích thước ảnh (Alt+Ctrl+I)" onClose={onClose} />
            <div className="p-4 space-y-3">
              <p className="text-[11px] text-gray-400">
                Hiện tại: <strong className="text-white">{docW} × {docH} px</strong>
              </p>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span>Width (px)</span>
                  <input
                    type="number"
                    min={16}
                    max={4096}
                    value={imgW}
                    onChange={(e) => {
                      const v = Number(e.target.value) || 16;
                      setImgW(v);
                      if (keepRatio) setImgH(Math.max(16, Math.round((v * docH) / Math.max(1, docW))));
                    }}
                    className="mt-1 w-full rounded bg-[#1d1d20] border border-[#424248] px-2.5 py-1.5 font-mono text-white"
                  />
                </label>
                <label className="block">
                  <span>Height (px)</span>
                  <input
                    type="number"
                    min={16}
                    max={4096}
                    value={imgH}
                    onChange={(e) => {
                      const v = Number(e.target.value) || 16;
                      setImgH(v);
                      if (keepRatio) setImgW(Math.max(16, Math.round((v * docW) / Math.max(1, docH))));
                    }}
                    className="mt-1 w-full rounded bg-[#1d1d20] border border-[#424248] px-2.5 py-1.5 font-mono text-white"
                  />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={keepRatio}
                  onChange={(e) => setKeepRatio(e.target.checked)}
                  className="accent-teal-400"
                />
                <span>Giữ đúng tỷ lệ khung hình (Constrain Proportions)</span>
              </label>
              <ModalFooter
                onCancel={onClose}
                okLabel="Áp dụng Image Size"
                onOk={() => {
                  onResizeImage(imgW, imgH);
                  onClose();
                }}
              />
            </div>
          </>
        )}

        {/* ==================== 3. CANVAS SIZE (Alt+Ctrl+C) ==================== */}
        {modal === "canvas-size" && (
          <>
            <ModalHead title="Canvas Size — Đổi khổ giấy (Alt+Ctrl+C)" onClose={onClose} />
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span>Width mới (px)</span>
                  <input
                    type="number"
                    min={16}
                    max={4096}
                    value={canW}
                    onChange={(e) => setCanW(Number(e.target.value) || docW)}
                    className="mt-1 w-full rounded bg-[#1d1d20] border border-[#424248] px-2.5 py-1.5 font-mono text-white"
                  />
                </label>
                <label className="block">
                  <span>Height mới (px)</span>
                  <input
                    type="number"
                    min={16}
                    max={4096}
                    value={canH}
                    onChange={(e) => setCanH(Number(e.target.value) || docH)}
                    className="mt-1 w-full rounded bg-[#1d1d20] border border-[#424248] px-2.5 py-1.5 font-mono text-white"
                  />
                </label>
              </div>
              <div>
                <p className="text-[11px] text-gray-300 font-bold mb-1.5">
                  Điểm neo mở rộng khổ giấy (Anchor — 9 hướng CS6)
                </p>
                <div className="grid grid-cols-3 gap-1 w-28">
                  {([0, 1, 2] as const).map((ay) =>
                    ([0, 1, 2] as const).map((ax) => (
                      <button
                        key={`${ax}-${ay}`}
                        type="button"
                        onClick={() => {
                          setAnchorX(ax);
                          setAnchorY(ay);
                        }}
                        className={
                          "h-8 rounded border flex items-center justify-center cursor-pointer " +
                          (anchorX === ax && anchorY === ay
                            ? "bg-teal-400 text-slate-950 border-teal-200 font-black"
                            : "bg-[#1d1d20] border-[#424248] text-gray-400 hover:border-gray-300")
                        }
                      >
                        •
                      </button>
                    ))
                  )}
                </div>
              </div>
              <ModalFooter
                onCancel={onClose}
                okLabel="Áp dụng Canvas Size"
                onOk={() => {
                  onResizeCanvas(canW, canH, anchorX, anchorY);
                  onClose();
                }}
              />
            </div>
          </>
        )}

        {/* ==================== 4. FILL (Shift+F5) ==================== */}
        {modal === "fill" && (
          <>
            <ModalHead title="Fill — Tô màu vùng chọn / Lớp (Shift+F5)" onClose={onClose} />
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-1 gap-1.5">
                {(
                  [
                    { id: "fg", lbl: `Foreground Color (${fgColor.toUpperCase()})`, swatch: fgColor },
                    { id: "bg", lbl: `Background Color (${bgColor.toUpperCase()})`, swatch: bgColor },
                    { id: "white", lbl: "Trắng tinh (#FFFFFF)", swatch: "#ffffff" },
                    { id: "gray", lbl: "Xám trung tính 50% (#808080)", swatch: "#808080" },
                    { id: "black", lbl: "Đen tuyệt đối (#000000)", swatch: "#000000" },
                  ] as const
                ).map((o) => (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setFillChoice(o.id)}
                    className={
                      "flex items-center gap-2.5 rounded border px-3 py-2 text-left cursor-pointer " +
                      (fillChoice === o.id
                        ? "border-teal-400 bg-teal-500/20 text-white font-bold"
                        : "border-[#3f3f45] bg-[#1e1e21] text-gray-300")
                    }
                  >
                    <span
                      className="w-5 h-5 rounded border border-white/30 shrink-0"
                      style={{ background: o.swatch }}
                    />
                    <span>{o.lbl}</span>
                  </button>
                ))}
              </div>
              <ModalFooter
                onCancel={onClose}
                okLabel="Đổ màu (Fill)"
                onOk={() => {
                  const map = {
                    fg: fgColor,
                    bg: bgColor,
                    white: "#ffffff",
                    gray: "#808080",
                    black: "#000000",
                  };
                  onApplyFill(map[fillChoice]);
                  onClose();
                }}
              />
            </div>
          </>
        )}

        {/* ==================== 5. STROKE ==================== */}
        {modal === "stroke" && (
          <>
            <ModalHead title="Stroke — Vẽ đường viền quanh vùng chọn" onClose={onClose} />
            <div className="p-4 space-y-3">
              <label className="flex items-center justify-between">
                <span>Độ dày viền ({strokeW} px)</span>
                <input
                  type="range"
                  min={1}
                  max={36}
                  value={strokeW}
                  onChange={(e) => setStrokeW(Number(e.target.value))}
                  className="w-44 accent-teal-400"
                />
              </label>
              <label className="flex items-center justify-between">
                <span>Màu đường viền</span>
                <input
                  type="color"
                  value={strokeColor}
                  onChange={(e) => setStrokeColor(e.target.value)}
                  className="w-10 h-7 bg-transparent border-0 cursor-pointer"
                />
              </label>
              <ModalFooter
                onCancel={onClose}
                okLabel="Vẽ viền (Stroke)"
                onOk={() => {
                  onApplyStroke(strokeColor, strokeW);
                  onClose();
                }}
              />
            </div>
          </>
        )}

        {/* ==================== 6. SAVE FOR WEB (Alt+Shift+Ctrl+S) ==================== */}
        {modal === "save-web" && (
          <>
            <ModalHead title="Save for Web — Xuất ảnh tối ưu (Alt+Shift+Ctrl+S)" onClose={onClose} />
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {(["png", "jpg", "webp"] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setWebFmt(fmt)}
                    className={
                      "rounded border py-2 font-extrabold uppercase cursor-pointer " +
                      (webFmt === fmt
                        ? "border-teal-400 bg-teal-500/20 text-white"
                        : "border-[#3f3f45] bg-[#1e1e21] text-gray-300")
                    }
                  >
                    {fmt}
                  </button>
                ))}
              </div>
              {webFmt !== "png" && (
                <label className="block space-y-1">
                  <div className="flex justify-between">
                    <span>Chất lượng nén (Quality)</span>
                    <span className="font-mono text-teal-300">{webQuality}%</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={webQuality}
                    onChange={(e) => setWebQuality(Number(e.target.value))}
                    className="w-full accent-teal-400"
                  />
                </label>
              )}
              <p className="text-[11px] text-gray-400">
                Độ phân giải xuất: <strong className="text-white">{docW} × {docH} px</strong>
              </p>
              <ModalFooter
                onCancel={onClose}
                okLabel={`Tải xuống .${webFmt.toUpperCase()}`}
                icon={<Download className="w-3.5 h-3.5" />}
                onOk={() => {
                  onSaveForWeb(webFmt, webQuality / 100);
                  onClose();
                }}
              />
            </div>
          </>
        )}

        {/* ==================== 7. WARP TEXT (Type -> Warp Text) ==================== */}
        {modal === "warp-text" && (
          <>
            <ModalHead title="Warp Text — Tạo chữ uốn cong / Chữ dọc (Type)" onClose={onClose} />
            <div className="p-4 space-y-3">
              <input
                type="text"
                value={warpText}
                onChange={(e) => setWarpText(e.target.value)}
                style={{
                  fontFamily: warpFont,
                  fontWeight: warpBold ? 700 : 400,
                  color: warpColor,
                  fontSize: "24px",
                }}
                className="w-full rounded bg-[#1d1d20] border border-[#424248] px-3 py-2"
              />
              <div className="space-y-1">
                <span className="text-[10px] font-bold text-teal-300 block">
                  Phông chữ Tiếng Việt / Thư pháp Việt hóa:
                </span>
                <VietFontPicker
                  value={warpFont}
                  onChange={(css, entry) => {
                    setWarpFont(css);
                    setWarpBold((entry.defaultWeight ?? 400) >= 600);
                  }}
                />
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: "none", lbl: "Thẳng" },
                    { id: "arc", lbl: "Vòng cung (Arc)" },
                    { id: "wave", lbl: "Lượn sóng (Wave)" },
                    { id: "flag", lbl: "Cờ bay (Flag)" },
                  ] as const
                ).map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setWarpStyle(w.id)}
                    className={
                      "rounded border py-1.5 text-[10px] font-bold cursor-pointer " +
                      (warpStyle === w.id
                        ? "border-teal-400 bg-teal-500/20 text-white"
                        : "border-[#3f3f45] bg-[#1e1e21] text-gray-300")
                    }
                  >
                    {w.lbl}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center justify-between bg-[#1d1d20] rounded px-2.5 py-1.5 border border-[#3f3f45]">
                  <span>Cỡ ({warpSize}px)</span>
                  <input
                    type="range"
                    min={18}
                    max={140}
                    value={warpSize}
                    onChange={(e) => setWarpSize(Number(e.target.value))}
                    className="w-24 accent-teal-400"
                  />
                </label>
                <label className="flex items-center justify-between bg-[#1d1d20] rounded px-2.5 py-1.5 border border-[#3f3f45]">
                  <span>Màu chữ</span>
                  <input
                    type="color"
                    value={warpColor}
                    onChange={(e) => setWarpColor(e.target.value)}
                    className="w-7 h-5 bg-transparent border-0 cursor-pointer"
                  />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={warpVertical}
                  onChange={(e) => setWarpVertical(e.target.checked)}
                  className="accent-teal-400"
                />
                <span>Chữ chạy dọc (Vertical Orientation)</span>
              </label>
              <ModalFooter
                onCancel={onClose}
                okLabel="Tạo lớp Chữ uốn"
                onOk={() => {
                  onApplyWarpText(
                    warpText,
                    warpSize,
                    warpColor,
                    warpStyle,
                    warpVertical,
                    warpFont,
                    warpBold
                  );
                  onClose();
                }}
              />
            </div>
          </>
        )}

        {/* ==================== 8. NEW GUIDE (View -> New Guide) ==================== */}
        {modal === "new-guide" && (
          <>
            <ModalHead title="New Guide — Thêm đường gióng căn lề" onClose={onClose} />
            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setGuideDir("v")}
                  className={
                    "rounded border py-2 font-bold cursor-pointer " +
                    (guideDir === "v" ? "border-teal-400 bg-teal-500/20 text-white" : "border-[#3f3f45] bg-[#1e1e21]")
                  }
                >
                  Đường dọc (Vertical)
                </button>
                <button
                  type="button"
                  onClick={() => setGuideDir("h")}
                  className={
                    "rounded border py-2 font-bold cursor-pointer " +
                    (guideDir === "h" ? "border-teal-400 bg-teal-500/20 text-white" : "border-[#3f3f45] bg-[#1e1e21]")
                  }
                >
                  Đường ngang (Horizontal)
                </button>
              </div>
              <label className="block">
                <span>Vị trí (px — ví dụ giữa trang là {guideDir === "v" ? Math.round(docW / 2) : Math.round(docH / 2)} px)</span>
                <input
                  type="number"
                  value={guidePos}
                  onChange={(e) => setGuidePos(Number(e.target.value) || 0)}
                  className="mt-1 w-full rounded bg-[#1d1d20] border border-[#424248] px-3 py-1.5 font-mono text-white"
                />
              </label>
              <ModalFooter
                onCancel={onClose}
                okLabel="Thêm đường gióng"
                onOk={() => {
                  onAddGuide(guideDir, guidePos);
                  onClose();
                }}
              />
            </div>
          </>
        )}

        {/* ==================== 9. FILE INFO / SHORTCUTS / ABOUT ==================== */}
        {modal === "file-info" && (
          <>
            <ModalHead title="File Info — Thông tin tài liệu (Alt+Shift+Ctrl+I)" onClose={onClose} />
            <div className="p-4 space-y-2 text-xs">
              <InfoRow k="Tên tài liệu" v={doc?.title ?? "Chưa mở tệp"} />
              <InfoRow k="Kích thước" v={`${docW} × ${docH} px (${((docW * docH) / 1e6).toFixed(2)} MP)`} />
              <InfoRow k="Hệ màu" v="RGB Color • 8-bit / Channel" />
              <InfoRow k="Số lớp (Layers)" v={`${doc?.layers.length ?? 0} bitmap layers`} />
              <InfoRow k="Số đường Path" v={`${doc?.paths?.length ?? 0} paths`} />
              <InfoRow k="Động cơ xử lý" v="Photosop 26 pro Raster Engine (100% cục bộ)" />
              <div className="pt-2 flex justify-end">
                <button type="button" onClick={onClose} className="rounded bg-teal-500 text-slate-950 font-bold px-4 py-1.5 cursor-pointer">
                  Đóng
                </button>
              </div>
            </div>
          </>
        )}

        {modal === "shortcuts" && (
          <>
            <ModalHead
              title="Keyboard Shortcuts — Bảng phím tắt chuẩn Photoshop CS6"
              icon={<Keyboard className="w-4 h-4 text-teal-400" />}
              onClose={onClose}
            />
            <div className="p-4 grid grid-cols-2 gap-x-4 gap-y-1.5 max-h-[60vh] overflow-y-auto text-[11px]">
              {[
                ["V", "Move Tool (Di chuyển)"],
                ["M", "Marquee (Chữ nhật / Elip)"],
                ["L", "Lasso (Khoanh tự do)"],
                ["W", "Magic Wand (Đũa thần)"],
                ["C", "Crop (Cắt khung ảnh)"],
                ["I", "Eyedropper (Hút màu)"],
                ["J", "Spot Healing (Xóa mụn)"],
                ["B", "Brush (Cọ vẽ mềm/cứng)"],
                ["S", "Clone Stamp (Alt+Click mẫu)"],
                ["E", "Eraser (Tẩy pixel)"],
                ["G / K", "Gradient / Paint Bucket"],
                ["R / O", "Blur cục bộ / Dodge-Burn"],
                ["P / T / U", "Pen Path / Type / Shape"],
                ["Q", "Quick Mask Mode (Phủ đỏ)"],
                ["[ / ]", "Giảm / Tăng cỡ đầu cọ"],
                ["X / D", "Đảo FG-BG / Đen-Trắng"],
                ["Ctrl+Z / Y", "Undo / Redo"],
                ["Ctrl+C / V", "Copy / Paste thành Layer"],
                ["Ctrl+J / E", "Nhân bản / Gộp xuống"],
                ["Ctrl+A / D", "Chọn tất cả / Bỏ chọn"],
                ["Ctrl+Shift+I", "Đảo ngược vùng chọn"],
                ["Ctrl+F", "Lặp lại Bộ lọc vừa dùng"],
                ["Ctrl+0 / 1", "Vừa khung / 100% Pixel"],
                ["Ctrl+R", "Bật/Tắt thước đo Rulers"],
              ].map(([k, d]) => (
                <div key={k} className="flex items-center justify-between border-b border-white/5 py-1">
                  <span className="font-mono font-bold text-teal-300">{k}</span>
                  <span className="text-gray-300 text-right">{d}</span>
                </div>
              ))}
            </div>
          </>
        )}

        {modal === "about" && (
          <>
            <ModalHead
              title="About Photosop 26 pro"
              icon={<Info className="w-4 h-4 text-teal-400" />}
              onClose={onClose}
            />
            <div className="p-5 space-y-3 text-center">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#14b8a6] via-[#0d9488] to-[#0284c7] flex items-center justify-center shadow-xl border border-teal-200/35">
                <span className="font-black text-4xl text-white">S</span>
              </div>
              <h3 className="text-lg font-extrabold text-white">
                Photopro — Photosop 26 pro
              </h3>
              <p className="text-xs text-gray-300 leading-relaxed">
                Trình biên tập ảnh Raster 100% tự viết thuộc hệ sinh thái <strong>Điểm 10⁺ Online • Schooli OS</strong>.
                Xây dựng theo chuẩn giao diện <strong>Adobe Photoshop CS6 &amp; Photopea</strong> với đầy đủ 11 Menu,
                20+ công cụ pixel, Layer Mask, Channels RGB, Paths, 26 bộ lọc &amp; 3D, đọc/ghi tệp <code>.PSD</code> nhiều lớp thật và <strong>sạch 100% quảng cáo</strong>.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-extrabold px-5 py-1.5 cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ModalHead({
  title,
  icon,
  onClose,
}: {
  title: string;
  icon?: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="px-4 py-2.5 bg-[#202024] border-b border-[#3e3e44] flex items-center justify-between">
      <div className="flex items-center gap-2 font-extrabold text-white text-xs">
        {icon ?? <SlidersHorizontal className="w-3.5 h-3.5 text-teal-400" />}
        <span>{title}</span>
      </div>
      <button
        type="button"
        onClick={onClose}
        className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

function ModalFooter({
  onCancel,
  onOk,
  okLabel,
  icon,
}: {
  onCancel: () => void;
  onOk: () => void;
  okLabel: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex justify-end gap-2 pt-2 border-t border-[#3b3b40]">
      <button
        type="button"
        onClick={onCancel}
        className="rounded bg-[#3a3a40] hover:bg-[#494952] px-4 py-1.5 font-bold text-gray-200 cursor-pointer"
      >
        Hủy
      </button>
      <button
        type="button"
        onClick={onOk}
        className="inline-flex items-center gap-1.5 rounded bg-teal-500 hover:bg-teal-400 px-4 py-1.5 font-extrabold text-slate-950 cursor-pointer"
      >
        {icon}
        <span>{okLabel}</span>
      </button>
    </div>
  );
}

function InfoRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between border-b border-white/10 py-1.5">
      <span className="text-gray-400">{k}</span>
      <span className="font-semibold text-white">{v}</span>
    </div>
  );
}
