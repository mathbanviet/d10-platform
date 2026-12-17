"use client";

import type { BlendMode as PsdBlendMode, Layer as PsdLayer, Psd } from "ag-psd";
import { PDFDocument } from "pdf-lib";
import {
  BLEND_MODE_OPTIONS,
  removeBackgroundOneClick,
  type BlendMode,
  type LayerStyleFx,
} from "./studioEngine";
import {
  getWebGl2GpuInfo,
  runGpuColorAdjust,
  runGpuPixelFilter,
  type GpuFilterName,
} from "./webglFilterEngine";

// ============================================================================
// PHOTOSOP 26 PRO — RASTER BITMAP ENGINE (CHUẨN PHOTOSHOP CS6 & PHOTOPEA)
// 100% TỰ VIẾT · 0% QUẢNG CÁO · MỖI LAYER LÀ 1 BITMAP CANVAS ĐỘC LẬP
// Hỗ trợ: Pixel Layers · Layer Mask · Marching Ants Selection (Rect/Ellipse/
// Lasso/Magic Wand) · Brush/Eraser/Clone Stamp/Spot Heal/Blur/Dodge/Burn ·
// Gradient/Paint Bucket · Histogram RGB · Adjustments · Pixel Filters ·
// Đọc/Ghi .PSD nhiều lớp · Mở .AI / .PDF / .SVG / Ảnh
// ============================================================================

export { BLEND_MODE_OPTIONS, getWebGl2GpuInfo, removeBackgroundOneClick };
export type { BlendMode, LayerStyleFx };

export interface Ps26Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  lockTransparent?: boolean;
  opacity: number; // 0..1
  fillOpacity?: number; // 0..1 (thanh Fill chuẩn Photoshop CS6)
  blendMode: BlendMode;
  x: number; // offset dịch chuyển layer so với (0,0) của tài liệu
  y: number;
  canvas: HTMLCanvasElement; // Bitmap pixel kích thước (docW x docH) hoặc tự do
  maskCanvas?: HTMLCanvasElement; // Mặt nạ lớp trắng/đen (Alpha Mask)
  maskEnabled?: boolean;
  fx?: LayerStyleFx;
}

export interface Ps26PathItem {
  id: string;
  name: string;
  points: { x: number; y: number }[];
  closed: boolean;
}

export interface Ps26ChannelFlags {
  r: boolean;
  g: boolean;
  b: boolean;
}

export interface Ps26Guide {
  id: string;
  orientation: "h" | "v";
  position: number;
}

export interface Ps26Branch {
  id: string;
  name: string;
  createdAt: string;
  snapshot: Ps26HistoryItem;
}

export interface Ps26Selection {
  mask: Uint8Array; // Kích thước width * height, 0 = ngoài vùng chọn, 255 = trong vùng chọn
  bounds: { x: number; y: number; w: number; h: number };
  outline: { x: number; y: number }[]; // Các điểm biên để vẽ kiến bò Marching Ants nhanh
}

export interface Ps26SnapshotLayer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  blendMode: BlendMode;
  x: number;
  y: number;
  dataUrl: string;
  maskDataUrl?: string;
  maskEnabled?: boolean;
  fx?: LayerStyleFx;
}

export interface Ps26HistoryItem {
  label: string;
  width: number;
  height: number;
  layers: Ps26SnapshotLayer[];
}

export interface Ps26Doc {
  id: string;
  title: string;
  width: number;
  height: number;
  layers: Ps26Layer[];
  activeLayerId: string;
  editingMask: boolean;
  selection: Ps26Selection | null;
  lastSelection?: Ps26Selection | null;
  savedSelection?: Ps26Selection | null;
  paths?: Ps26PathItem[];
  channels?: Ps26ChannelFlags;
  guides?: Ps26Guide[];
  branches?: Ps26Branch[];
  history: Ps26HistoryItem[];
  historyIndex: number;
}

export function createPs26Id(prefix = "ps"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createBlankCanvas(
  w: number,
  h: number,
  fill?: string
): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  if (fill && fill !== "transparent") {
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.fillStyle = fill;
      ctx.fillRect(0, 0, c.width, c.height);
    }
  }
  return c;
}

export function cloneCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = src.width;
  c.height = src.height;
  const ctx = c.getContext("2d");
  if (ctx) ctx.drawImage(src, 0, 0);
  return c;
}

export function createNewPs26Doc(
  title: string,
  width: number,
  height: number,
  background: string
): Ps26Doc {
  const bgLayer: Ps26Layer = {
    id: createPs26Id("bg"),
    name: background === "transparent" ? "Layer 1" : "Background",
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: "source-over",
    x: 0,
    y: 0,
    canvas: createBlankCanvas(width, height, background),
  };
  const doc: Ps26Doc = {
    id: createPs26Id("doc"),
    title: title || "Chưa đặt tên-1",
    width,
    height,
    layers: [bgLayer],
    activeLayerId: bgLayer.id,
    editingMask: false,
    selection: null,
    history: [],
    historyIndex: -1,
  };
  const snap = captureHistoryItem(doc, "Tạo tài liệu mới");
  doc.history = [snap];
  doc.historyIndex = 0;
  return doc;
}

export function captureHistoryItem(
  doc: Ps26Doc,
  label: string
): Ps26HistoryItem {
  return {
    label,
    width: doc.width,
    height: doc.height,
    layers: doc.layers.map((l) => ({
      id: l.id,
      name: l.name,
      visible: l.visible,
      locked: l.locked,
      opacity: l.opacity,
      blendMode: l.blendMode,
      x: l.x,
      y: l.y,
      dataUrl: l.canvas.toDataURL("image/png"),
      maskDataUrl: l.maskCanvas ? l.maskCanvas.toDataURL("image/png") : undefined,
      maskEnabled: l.maskEnabled,
      fx: l.fx ? { ...l.fx } : undefined,
    })),
  };
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function restoreHistoryItem(
  doc: Ps26Doc,
  item: Ps26HistoryItem,
  newIndex: number
): Promise<Ps26Doc> {
  const restoredLayers: Ps26Layer[] = [];
  for (const sl of item.layers) {
    const img = await loadImg(sl.dataUrl);
    const canvas = createBlankCanvas(img.naturalWidth || item.width, img.naturalHeight || item.height);
    canvas.getContext("2d")?.drawImage(img, 0, 0);

    let maskCanvas: HTMLCanvasElement | undefined;
    if (sl.maskDataUrl) {
      const mImg = await loadImg(sl.maskDataUrl);
      maskCanvas = createBlankCanvas(mImg.naturalWidth || item.width, mImg.naturalHeight || item.height);
      maskCanvas.getContext("2d")?.drawImage(mImg, 0, 0);
    }

    restoredLayers.push({
      id: sl.id,
      name: sl.name,
      visible: sl.visible,
      locked: sl.locked,
      opacity: sl.opacity,
      blendMode: sl.blendMode,
      x: sl.x,
      y: sl.y,
      canvas,
      maskCanvas,
      maskEnabled: sl.maskEnabled,
      fx: sl.fx ? { ...sl.fx } : undefined,
    });
  }

  const keepActive = restoredLayers.some((l) => l.id === doc.activeLayerId)
    ? doc.activeLayerId
    : restoredLayers[restoredLayers.length - 1]?.id ?? "";

  return {
    ...doc,
    width: item.width,
    height: item.height,
    layers: restoredLayers,
    activeLayerId: keepActive,
    historyIndex: newIndex,
  };
}

// ============================================================================
// 1. COMPOSITOR — GHÉP TẤT CẢ LAYER + MASK + BLEND MODE + LAYER STYLES FX
// ============================================================================

export function renderLayerWithMask(layer: Ps26Layer): HTMLCanvasElement {
  if (!layer.maskCanvas || !layer.maskEnabled) return layer.canvas;

  const out = cloneCanvas(layer.canvas);
  const oCtx = out.getContext("2d");
  const mCtx = layer.maskCanvas.getContext("2d");
  if (!oCtx || !mCtx) return out;

  const w = out.width;
  const h = out.height;
  const imgData = oCtx.getImageData(0, 0, w, h);
  const maskData = mCtx.getImageData(0, 0, Math.min(w, layer.maskCanvas.width), Math.min(h, layer.maskCanvas.height));
  const d = imgData.data;
  const m = maskData.data;
  const mw = maskData.width;
  const mh = maskData.height;

  for (let y = 0; y < mh; y++) {
    for (let x = 0; x < mw; x++) {
      const idx = (y * w + x) * 4;
      const mIdx = (y * mw + x) * 4;
      // Độ sáng của mask trắng(255)=hiện, đen(0)=ẩn
      const lum = ((m[mIdx] ?? 255) + (m[mIdx + 1] ?? 255) + (m[mIdx + 2] ?? 255)) / 765;
      d[idx + 3] = Math.round((d[idx + 3] ?? 255) * lum);
    }
  }
  oCtx.putImageData(imgData, 0, 0);
  return out;
}

export function compositePs26Doc(
  ctx: CanvasRenderingContext2D,
  doc: Ps26Doc,
  drawChecker = true
): void {
  const { width, height } = doc;
  ctx.clearRect(0, 0, width, height);

  if (drawChecker) {
    const cell = 14;
    for (let y = 0; y < height; y += cell) {
      for (let x = 0; x < width; x += cell) {
        ctx.fillStyle = ((x / cell + y / cell) & 1) === 0 ? "#cbd5e1" : "#f8fafc";
        ctx.fillRect(x, y, cell, cell);
      }
    }
  }

  for (const layer of doc.layers) {
    if (!layer.visible) continue;
    const src = renderLayerWithMask(layer);
    ctx.save();
    const effectiveOpacity =
      Math.max(0, Math.min(1, layer.opacity)) *
      Math.max(0, Math.min(1, layer.fillOpacity ?? 1));
    ctx.globalAlpha = effectiveOpacity;
    ctx.globalCompositeOperation = layer.blendMode;

    const fx = layer.fx;
    if (fx?.outerGlowEnabled) {
      ctx.shadowColor = fx.outerGlowColor || "#38bdf8";
      ctx.shadowBlur = fx.outerGlowBlur ?? 18;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    } else if (fx?.dropShadowEnabled) {
      ctx.shadowColor = fx.dropShadowColor || "rgba(0,0,0,0.65)";
      ctx.shadowBlur = fx.dropShadowBlur ?? 14;
      ctx.shadowOffsetX = fx.dropShadowX ?? 5;
      ctx.shadowOffsetY = fx.dropShadowY ?? 7;
    }

    ctx.drawImage(src, layer.x, layer.y);
    ctx.restore();
  }

  // Áp dụng lọc kênh màu Channels (RGB / R / G / B) chuẩn Photoshop CS6
  const ch = doc.channels;
  if (ch && (!ch.r || !ch.g || !ch.b)) {
    const imgData = ctx.getImageData(0, 0, width, height);
    const d = imgData.data;
    for (let i = 0; i < width * height; i++) {
      const idx = i * 4;
      if (!ch.r) d[idx] = 0;
      if (!ch.g) d[idx + 1] = 0;
      if (!ch.b) d[idx + 2] = 0;
    }
    ctx.putImageData(imgData, 0, 0);
  }
}

export function buildCompositeCanvas(
  doc: Ps26Doc,
  drawChecker = false
): HTMLCanvasElement {
  const c = createBlankCanvas(doc.width, doc.height);
  const ctx = c.getContext("2d");
  if (ctx) compositePs26Doc(ctx, doc, drawChecker);
  return c;
}

// ============================================================================
// 2. HỆ THỐNG VÙNG CHỌN MARCHING ANTS (RECT · ELLIPSE · LASSO · MAGIC WAND)
// ============================================================================

function extractSelectionMetadata(
  mask: Uint8Array,
  w: number,
  h: number
): Ps26Selection | null {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  const outline: { x: number; y: number }[] = [];
  const step = Math.max(1, Math.floor(Math.max(w, h) / 420));

  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      if ((mask[row + x] ?? 0) > 127) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;

        if (x % step === 0 && y % step === 0) {
          const left = x > 0 ? (mask[row + x - 1] ?? 0) : 0;
          const right = x + 1 < w ? (mask[row + x + 1] ?? 0) : 0;
          const up = y > 0 ? (mask[row - w + x] ?? 0) : 0;
          const dn = y + 1 < h ? (mask[row + w + x] ?? 0) : 0;
          if (left <= 127 || right <= 127 || up <= 127 || dn <= 127) {
            outline.push({ x, y });
          }
        }
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;
  return {
    mask,
    bounds: { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 },
    outline,
  };
}

export function createRectSelection(
  docW: number,
  docH: number,
  x: number,
  y: number,
  w: number,
  h: number,
  ellipse = false
): Ps26Selection | null {
  const x0 = Math.max(0, Math.round(x));
  const y0 = Math.max(0, Math.round(y));
  const x1 = Math.min(docW - 1, Math.round(x + w));
  const y1 = Math.min(docH - 1, Math.round(y + h));
  if (x1 <= x0 || y1 <= y0) return null;

  const mask = new Uint8Array(docW * docH);
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const rx = Math.max(1, (x1 - x0) / 2);
  const ry = Math.max(1, (y1 - y0) / 2);

  for (let py = y0; py <= y1; py++) {
    const row = py * docW;
    for (let px = x0; px <= x1; px++) {
      if (!ellipse) {
        mask[row + px] = 255;
      } else {
        const dx = (px - cx) / rx;
        const dy = (py - cy) / ry;
        if (dx * dx + dy * dy <= 1) mask[row + px] = 255;
      }
    }
  }
  return extractSelectionMetadata(mask, docW, docH);
}

export function createLassoSelection(
  docW: number,
  docH: number,
  points: { x: number; y: number }[]
): Ps26Selection | null {
  if (points.length < 3) return null;
  const tmp = createBlankCanvas(docW, docH);
  const ctx = tmp.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  const p0 = points[0]!;
  ctx.moveTo(p0.x, p0.y);
  for (let i = 1; i < points.length; i++) {
    const p = points[i];
    if (p) ctx.lineTo(p.x, p.y);
  }
  ctx.closePath();
  ctx.fill();

  const data = ctx.getImageData(0, 0, docW, docH).data;
  const mask = new Uint8Array(docW * docH);
  for (let i = 0; i < docW * docH; i++) {
    if ((data[i * 4 + 3] ?? 0) > 127) mask[i] = 255;
  }
  return extractSelectionMetadata(mask, docW, docH);
}

export function createMagicWandSelection(
  doc: Ps26Doc,
  layer: Ps26Layer,
  docX: number,
  docY: number,
  tolerance = 32,
  contiguous = true
): Ps26Selection | null {
  const { width: docW, height: docH } = doc;
  // Render lớp đang chọn vào khung docW x docH
  const tmp = createBlankCanvas(docW, docH);
  const ctx = tmp.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(layer.canvas, layer.x, layer.y);
  const data = ctx.getImageData(0, 0, docW, docH).data;

  const sx = Math.max(0, Math.min(docW - 1, Math.round(docX)));
  const sy = Math.max(0, Math.min(docH - 1, Math.round(docY)));
  const sIdx = (sy * docW + sx) * 4;
  const tr = data[sIdx] ?? 0;
  const tg = data[sIdx + 1] ?? 0;
  const tb = data[sIdx + 2] ?? 0;
  const ta = data[sIdx + 3] ?? 0;

  const tolSq = tolerance * tolerance * 4;
  const mask = new Uint8Array(docW * docH);

  if (!contiguous) {
    for (let i = 0; i < docW * docH; i++) {
      const idx = i * 4;
      const dr = (data[idx] ?? 0) - tr;
      const dg = (data[idx + 1] ?? 0) - tg;
      const db = (data[idx + 2] ?? 0) - tb;
      const da = (data[idx + 3] ?? 0) - ta;
      if (dr * dr + dg * dg + db * db + da * da <= tolSq) {
        mask[i] = 255;
      }
    }
  } else {
    const visited = new Uint8Array(docW * docH);
    const queue = new Int32Array(docW * docH);
    let head = 0;
    let tail = 0;
    const startPos = sy * docW + sx;
    visited[startPos] = 1;
    queue[tail++] = startPos;

    while (head < tail) {
      const pos = queue[head++] ?? 0;
      mask[pos] = 255;
      const px = pos % docW;
      const py = (pos - px) / docW;
      const neighbors = [
        px > 0 ? pos - 1 : -1,
        px + 1 < docW ? pos + 1 : -1,
        py > 0 ? pos - docW : -1,
        py + 1 < docH ? pos + docW : -1,
      ];
      for (const nPos of neighbors) {
        if (nPos < 0 || visited[nPos]) continue;
        visited[nPos] = 1;
        const nIdx = nPos * 4;
        const dr = (data[nIdx] ?? 0) - tr;
        const dg = (data[nIdx + 1] ?? 0) - tg;
        const db = (data[nIdx + 2] ?? 0) - tb;
        const da = (data[nIdx + 3] ?? 0) - ta;
        if (dr * dr + dg * dg + db * db + da * da <= tolSq) {
          queue[tail++] = nPos;
        }
      }
    }
  }

  return extractSelectionMetadata(mask, docW, docH);
}

export function invertPs26Selection(
  sel: Ps26Selection | null,
  docW: number,
  docH: number
): Ps26Selection | null {
  const mask = new Uint8Array(docW * docH);
  if (!sel) {
    mask.fill(255);
  } else {
    for (let i = 0; i < docW * docH; i++) {
      mask[i] = (sel.mask[i] ?? 0) > 127 ? 0 : 255;
    }
  }
  return extractSelectionMetadata(mask, docW, docH);
}

/** Áp dụng giới hạn vùng chọn lên thay đổi giữa bản sao cũ và canvas mới */
export function applySelectionMaskGuard(
  beforeCanvas: HTMLCanvasElement,
  afterCanvas: HTMLCanvasElement,
  layerX: number,
  layerY: number,
  selection: Ps26Selection | null,
  docW: number,
  docH: number
): void {
  if (!selection) return;
  const bCtx = beforeCanvas.getContext("2d");
  const aCtx = afterCanvas.getContext("2d");
  if (!bCtx || !aCtx) return;

  const w = afterCanvas.width;
  const h = afterCanvas.height;
  const bData = bCtx.getImageData(0, 0, w, h).data;
  const aImg = aCtx.getImageData(0, 0, w, h);
  const aData = aImg.data;
  const mask = selection.mask;

  for (let ly = 0; ly < h; ly++) {
    const dy = ly + layerY;
    for (let lx = 0; lx < w; lx++) {
      const dx = lx + layerX;
      const inDoc = dx >= 0 && dx < docW && dy >= 0 && dy < docH;
      const selected = inDoc && (mask[dy * docW + dx] ?? 0) > 127;
      if (!selected) {
        const idx = (ly * w + lx) * 4;
        aData[idx] = bData[idx] ?? 0;
        aData[idx + 1] = bData[idx + 1] ?? 0;
        aData[idx + 2] = bData[idx + 2] ?? 0;
        aData[idx + 3] = bData[idx + 3] ?? 0;
      }
    }
  }
  aCtx.putImageData(aImg, 0, 0);
}

// ============================================================================
// 3. CÁC CÔNG CỤ VẼ PIXEL TRỰC TIẾP (BRUSH · ERASER · CLONE · HEAL · BLUR · DODGE/BURN)
// ============================================================================

export function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function paintBrushDab(
  targetCanvas: HTMLCanvasElement,
  x: number,
  y: number,
  size: number,
  hardness: number, // 0..100
  opacity: number, // 0..1
  color: string,
  isEraser: boolean
): void {
  const ctx = targetCanvas.getContext("2d");
  if (!ctx) return;

  const r = Math.max(1, size / 2);
  ctx.save();
  ctx.globalCompositeOperation = isEraser ? "destination-out" : "source-over";
  ctx.globalAlpha = Math.max(0.02, Math.min(1, opacity));

  const [cr, cg, cb] = parseHex(color);
  const innerR = r * Math.max(0, Math.min(0.95, hardness / 100));
  const grad = ctx.createRadialGradient(x, y, innerR, x, y, r);
  if (isEraser) {
    grad.addColorStop(0, "rgba(0,0,0,1)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
  } else {
    grad.addColorStop(0, `rgba(${cr},${cg},${cb},1)`);
    grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
  }

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function paintLineStroke(
  targetCanvas: HTMLCanvasElement,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  size: number,
  hardness: number,
  opacity: number,
  color: string,
  isEraser: boolean
): void {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const step = Math.max(1, size * 0.2);
  const steps = Math.max(1, Math.ceil(dist / step));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    paintBrushDab(
      targetCanvas,
      x1 + (x2 - x1) * t,
      y1 + (y2 - y1) * t,
      size,
      hardness,
      opacity,
      color,
      isEraser
    );
  }
}

/** Clone Stamp (S): Sao chép pixel từ điểm nguồn sang điểm đích theo bán kính mềm */
export function cloneStampDab(
  sourceCanvas: HTMLCanvasElement,
  targetCanvas: HTMLCanvasElement,
  srcX: number,
  srcY: number,
  dstX: number,
  dstY: number,
  size: number,
  opacity: number
): void {
  const ctx = targetCanvas.getContext("2d");
  if (!ctx) return;
  const r = Math.max(2, size / 2);
  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, opacity));
  ctx.beginPath();
  ctx.arc(dstX, dstY, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(
    sourceCanvas,
    srcX - r,
    srcY - r,
    r * 2,
    r * 2,
    dstX - r,
    dstY - r,
    r * 2,
    r * 2
  );
  ctx.restore();
}

/** Spot Healing Brush (J): Xóa mụn/khuyết điểm bằng cách pha trộn mềm vùng viền lân cận */
export function spotHealDab(
  targetCanvas: HTMLCanvasElement,
  cx: number,
  cy: number,
  size: number
): void {
  const ctx = targetCanvas.getContext("2d");
  if (!ctx) return;
  const r = Math.max(3, Math.round(size / 2));
  const x0 = Math.max(0, Math.round(cx - r - 4));
  const y0 = Math.max(0, Math.round(cy - r - 4));
  const bw = Math.min(targetCanvas.width - x0, (r + 4) * 2);
  const bh = Math.min(targetCanvas.height - y0, (r + 4) * 2);
  if (bw <= 4 || bh <= 4) return;

  const imgData = ctx.getImageData(x0, y0, bw, bh);
  const d = imgData.data;

  // Lấy màu trung bình vòng viền ngoài bán kính r..r+3
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let cnt = 0;
  const lcx = cx - x0;
  const lcy = cy - y0;
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const dist = Math.hypot(x - lcx, y - lcy);
      if (dist >= r && dist <= r + 3.5) {
        const idx = (y * bw + x) * 4;
        if ((d[idx + 3] ?? 0) > 20) {
          sumR += d[idx] ?? 0;
          sumG += d[idx + 1] ?? 0;
          sumB += d[idx + 2] ?? 0;
          cnt++;
        }
      }
    }
  }
  if (cnt === 0) return;
  const avgR = sumR / cnt;
  const avgG = sumG / cnt;
  const avgB = sumB / cnt;

  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const dist = Math.hypot(x - lcx, y - lcy);
      if (dist < r) {
        const idx = (y * bw + x) * 4;
        const t = Math.pow(1 - dist / r, 1.4) * 0.85;
        d[idx] = Math.round((d[idx] ?? 0) * (1 - t) + avgR * t);
        d[idx + 1] = Math.round((d[idx + 1] ?? 0) * (1 - t) + avgG * t);
        d[idx + 2] = Math.round((d[idx + 2] ?? 0) * (1 - t) + avgB * t);
      }
    }
  }
  ctx.putImageData(imgData, x0, y0);
}

/** Blur Tool (R): Làm mờ cục bộ vùng đi qua đầu cọ */
export function localBlurDab(
  targetCanvas: HTMLCanvasElement,
  cx: number,
  cy: number,
  size: number,
  strength = 0.65
): void {
  const ctx = targetCanvas.getContext("2d");
  if (!ctx) return;
  const r = Math.max(4, Math.round(size / 2));
  const x0 = Math.max(0, Math.round(cx - r));
  const y0 = Math.max(0, Math.round(cy - r));
  const bw = Math.min(targetCanvas.width - x0, r * 2);
  const bh = Math.min(targetCanvas.height - y0, r * 2);
  if (bw <= 2 || bh <= 2) return;

  const patch = createBlankCanvas(bw, bh);
  const pCtx = patch.getContext("2d");
  if (!pCtx) return;
  pCtx.filter = `blur(${Math.max(1.5, size * 0.08 * strength)}px)`;
  pCtx.drawImage(targetCanvas, x0, y0, bw, bh, 0, 0, bw, bh);

  ctx.save();
  ctx.globalAlpha = Math.max(0.2, Math.min(0.9, strength));
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(patch, x0, y0);
  ctx.restore();
}

/** Dodge / Burn Tool (O): Làm sáng (dodge) hoặc làm tối (burn) cục bộ */
export function dodgeBurnDab(
  targetCanvas: HTMLCanvasElement,
  cx: number,
  cy: number,
  size: number,
  mode: "dodge" | "burn",
  exposure = 0.22
): void {
  const ctx = targetCanvas.getContext("2d");
  if (!ctx) return;
  const r = Math.max(3, Math.round(size / 2));
  const x0 = Math.max(0, Math.round(cx - r));
  const y0 = Math.max(0, Math.round(cy - r));
  const bw = Math.min(targetCanvas.width - x0, r * 2);
  const bh = Math.min(targetCanvas.height - y0, r * 2);
  if (bw <= 1 || bh <= 1) return;

  const imgData = ctx.getImageData(x0, y0, bw, bh);
  const d = imgData.data;
  const lcx = cx - x0;
  const lcy = cy - y0;

  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const dist = Math.hypot(x - lcx, y - lcy);
      if (dist > r) continue;
      const falloff = (1 - dist / r) * exposure;
      const idx = (y * bw + x) * 4;
      if ((d[idx + 3] ?? 0) === 0) continue;
      const factor = mode === "dodge" ? 1 + falloff : 1 - falloff;
      d[idx] = Math.max(0, Math.min(255, Math.round((d[idx] ?? 0) * factor)));
      d[idx + 1] = Math.max(0, Math.min(255, Math.round((d[idx + 1] ?? 0) * factor)));
      d[idx + 2] = Math.max(0, Math.min(255, Math.round((d[idx + 2] ?? 0) * factor)));
    }
  }
  ctx.putImageData(imgData, x0, y0);
}

/** Paint Bucket Flood Fill trực tiếp trên Layer (có tôn trọng vùng chọn Selection) */
export function floodFillOnLayer(
  layer: Ps26Layer,
  docX: number,
  docY: number,
  fillHex: string,
  tolerance: number,
  selection: Ps26Selection | null,
  docW: number,
  docH: number
): void {
  const ctx = layer.canvas.getContext("2d");
  if (!ctx) return;
  const w = layer.canvas.width;
  const h = layer.canvas.height;
  const lx = Math.round(docX - layer.x);
  const ly = Math.round(docY - layer.y);
  if (lx < 0 || lx >= w || ly < 0 || ly >= h) return;

  const [fr, fg, fb] = parseHex(fillHex);

  // Nếu có vùng chọn và điểm bấm nằm trong vùng chọn -> tô nhanh toàn bộ vùng chọn
  if (selection && docX >= 0 && docX < docW && docY >= 0 && docY < docH && (selection.mask[Math.round(docY) * docW + Math.round(docX)] ?? 0) > 127) {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    for (let y = 0; y < h; y++) {
      const dy = y + layer.y;
      if (dy < 0 || dy >= docH) continue;
      for (let x = 0; x < w; x++) {
        const dx = x + layer.x;
        if (dx < 0 || dx >= docW) continue;
        if ((selection.mask[dy * docW + dx] ?? 0) > 127) {
          const idx = (y * w + x) * 4;
          d[idx] = fr;
          d[idx + 1] = fg;
          d[idx + 2] = fb;
          d[idx + 3] = 255;
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
    return;
  }

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const sIdx = (ly * w + lx) * 4;
  const tr = d[sIdx] ?? 0;
  const tg = d[sIdx + 1] ?? 0;
  const tb = d[sIdx + 2] ?? 0;
  const ta = d[sIdx + 3] ?? 0;

  const tolSq = tolerance * tolerance * 4;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  const startPos = ly * w + lx;
  visited[startPos] = 1;
  queue[tail++] = startPos;

  while (head < tail) {
    const pos = queue[head++] ?? 0;
    const idx = pos * 4;
    d[idx] = fr;
    d[idx + 1] = fg;
    d[idx + 2] = fb;
    d[idx + 3] = 255;

    const px = pos % w;
    const py = (pos - px) / w;
    const neighbors = [
      px > 0 ? pos - 1 : -1,
      px + 1 < w ? pos + 1 : -1,
      py > 0 ? pos - w : -1,
      py + 1 < h ? pos + w : -1,
    ];
    for (const nPos of neighbors) {
      if (nPos < 0 || visited[nPos]) continue;
      visited[nPos] = 1;
      const nIdx = nPos * 4;
      const dr = (d[nIdx] ?? 0) - tr;
      const dg = (d[nIdx + 1] ?? 0) - tg;
      const db = (d[nIdx + 2] ?? 0) - tb;
      const da = (d[nIdx + 3] ?? 0) - ta;
      if (dr * dr + dg * dg + db * db + da * da <= tolSq) {
        queue[tail++] = nPos;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

/** Đổ dải Gradient tuyến tính hoặc tỏa tròn trực tiếp lên Layer */
export function drawGradientOnLayer(
  layer: Ps26Layer,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  fromColor: string,
  toColor: string,
  radial: boolean,
  selection: Ps26Selection | null,
  docW: number,
  docH: number
): void {
  const before = cloneCanvas(layer.canvas);
  const ctx = layer.canvas.getContext("2d");
  if (!ctx) return;

  const lx1 = x1 - layer.x;
  const ly1 = y1 - layer.y;
  const lx2 = x2 - layer.x;
  const ly2 = y2 - layer.y;
  const radius = Math.max(10, Math.hypot(lx2 - lx1, ly2 - ly1));

  const grad = radial
    ? ctx.createRadialGradient(lx1, ly1, 0, lx1, ly1, radius)
    : ctx.createLinearGradient(lx1, ly1, lx2, ly2);
  grad.addColorStop(0, fromColor);
  grad.addColorStop(1, toColor);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, layer.canvas.width, layer.canvas.height);
  applySelectionMaskGuard(before, layer.canvas, layer.x, layer.y, selection, docW, docH);
}

/** Xóa pixel trong vùng chọn thành trong suốt (Delete trong Photoshop) */
export function eraseSelectedPixels(
  layer: Ps26Layer,
  selection: Ps26Selection,
  docW: number,
  docH: number
): void {
  const ctx = layer.canvas.getContext("2d");
  if (!ctx) return;
  const w = layer.canvas.width;
  const h = layer.canvas.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  for (let y = 0; y < h; y++) {
    const dy = y + layer.y;
    if (dy < 0 || dy >= docH) continue;
    for (let x = 0; x < w; x++) {
      const dx = x + layer.x;
      if (dx < 0 || dx >= docW) continue;
      if ((selection.mask[dy * docW + dx] ?? 0) > 127) {
        d[(y * w + x) * 4 + 3] = 0;
      }
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

/** Nhân bản vùng pixel đang chọn thành 1 Layer mới (Ctrl+J / Layer Via Copy) */
export function copySelectionToNewLayer(
  layer: Ps26Layer,
  selection: Ps26Selection | null,
  docW: number,
  docH: number
): Ps26Layer {
  const c = createBlankCanvas(docW, docH);
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.drawImage(layer.canvas, layer.x, layer.y);
    if (selection) {
      const imgData = ctx.getImageData(0, 0, docW, docH);
      const d = imgData.data;
      for (let i = 0; i < docW * docH; i++) {
        if ((selection.mask[i] ?? 0) <= 127) {
          d[i * 4 + 3] = 0;
        }
      }
      ctx.putImageData(imgData, 0, 0);
    }
  }
  return {
    id: createPs26Id("copy"),
    name: `${layer.name} (Copy)`,
    visible: true,
    locked: false,
    opacity: layer.opacity,
    blendMode: layer.blendMode,
    x: 0,
    y: 0,
    canvas: c,
  };
}

// ============================================================================
// 4. HISTOGRAM RGB + CHỈNH MÀU (ADJUSTMENTS) + BỘ LỌC PIXEL (FILTERS)
// ============================================================================

export interface RgbHistogramData {
  r: number[];
  g: number[];
  b: number[];
  lum: number[];
  maxVal: number;
}

export function computeRgbHistogram(canvas: HTMLCanvasElement): RgbHistogramData {
  const bins = 48;
  const r = new Array<number>(bins).fill(0);
  const g = new Array<number>(bins).fill(0);
  const b = new Array<number>(bins).fill(0);
  const lum = new Array<number>(bins).fill(0);

  // Downsample nhanh về tối đa 220px để tính mượt 60fps
  const scale = Math.min(1, 220 / Math.max(canvas.width, canvas.height, 1));
  const sw = Math.max(1, Math.round(canvas.width * scale));
  const sh = Math.max(1, Math.round(canvas.height * scale));
  const tmp = createBlankCanvas(sw, sh);
  const ctx = tmp.getContext("2d");
  if (!ctx) return { r, g, b, lum, maxVal: 1 };
  ctx.drawImage(canvas, 0, 0, sw, sh);
  const data = ctx.getImageData(0, 0, sw, sh).data;

  for (let i = 0; i < sw * sh; i++) {
    const idx = i * 4;
    if ((data[idx + 3] ?? 0) < 15) continue;
    const rv = data[idx] ?? 0;
    const gv = data[idx + 1] ?? 0;
    const bv = data[idx + 2] ?? 0;
    const lv = Math.round(0.299 * rv + 0.587 * gv + 0.114 * bv);
    const rb = Math.min(bins - 1, Math.floor((rv / 256) * bins));
    const gb = Math.min(bins - 1, Math.floor((gv / 256) * bins));
    const bb = Math.min(bins - 1, Math.floor((bv / 256) * bins));
    const lb = Math.min(bins - 1, Math.floor((lv / 256) * bins));
    r[rb] = (r[rb] ?? 0) + 1;
    g[gb] = (g[gb] ?? 0) + 1;
    b[bb] = (b[bb] ?? 0) + 1;
    lum[lb] = (lum[lb] ?? 0) + 1;
  }

  let maxVal = 1;
  for (let i = 0; i < bins; i++) {
    maxVal = Math.max(maxVal, r[i] ?? 0, g[i] ?? 0, b[i] ?? 0, lum[i] ?? 0);
  }
  return { r, g, b, lum, maxVal };
}

export interface ColorAdjustParams {
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  hue: number; // -180..180
  redShift: number; // -60..60
  greenShift: number; // -60..60
  blueShift: number; // -60..60
  gamma: number; // 0.4..2.4 (Levels midtones)
}

export const DEFAULT_ADJUST_PARAMS: ColorAdjustParams = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  hue: 0,
  redShift: 0,
  greenShift: 0,
  blueShift: 0,
  gamma: 1,
};

export function applyColorAdjustmentsToCanvas(
  sourceCanvas: HTMLCanvasElement,
  targetCanvas: HTMLCanvasElement,
  params: ColorAdjustParams
): void {
  // Ưu tiên tăng tốc GPU WebGL2 1-pass (siêu mượt 60 FPS kể cả ảnh >2000px)
  if (runGpuColorAdjust(sourceCanvas, targetCanvas, params)) {
    return;
  }

  const ctx = targetCanvas.getContext("2d");
  if (!ctx) return;

  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  ctx.clearRect(0, 0, w, h);

  // Bước 1: Áp dụng Hue / Saturation bằng GPU Canvas filter siêu nhanh
  const filters: string[] = [];
  if (params.saturation !== 0) filters.push(`saturate(${100 + params.saturation}%)`);
  if (params.hue !== 0) filters.push(`hue-rotate(${params.hue}deg)`);
  ctx.filter = filters.length > 0 ? filters.join(" ") : "none";
  ctx.drawImage(sourceCanvas, 0, 0);
  ctx.filter = "none";

  // Bước 2: Brightness / Contrast / Levels Gamma / Color Balance trên pixel thật
  const needsPixelPass =
    params.brightness !== 0 ||
    params.contrast !== 0 ||
    params.gamma !== 1 ||
    params.redShift !== 0 ||
    params.greenShift !== 0 ||
    params.blueShift !== 0;

  if (!needsPixelPass) return;

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const cFactor = (259 * (params.contrast * 2.55 + 255)) / (255 * (259 - params.contrast * 2.55));
  const bAdd = params.brightness * 2.1;
  const invGamma = 1 / Math.max(0.25, params.gamma);

  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    if ((d[idx + 3] ?? 0) === 0) continue;

    let rv = (d[idx] ?? 0) + bAdd + params.redShift;
    let gv = (d[idx + 1] ?? 0) + bAdd + params.greenShift;
    let bv = (d[idx + 2] ?? 0) + bAdd + params.blueShift;

    rv = cFactor * (rv - 128) + 128;
    gv = cFactor * (gv - 128) + 128;
    bv = cFactor * (bv - 128) + 128;

    if (params.gamma !== 1) {
      rv = 255 * Math.pow(Math.max(0, Math.min(255, rv)) / 255, invGamma);
      gv = 255 * Math.pow(Math.max(0, Math.min(255, gv)) / 255, invGamma);
      bv = 255 * Math.pow(Math.max(0, Math.min(255, bv)) / 255, invGamma);
    }

    d[idx] = Math.max(0, Math.min(255, Math.round(rv)));
    d[idx + 1] = Math.max(0, Math.min(255, Math.round(gv)));
    d[idx + 2] = Math.max(0, Math.min(255, Math.round(bv)));
  }
  ctx.putImageData(imgData, 0, 0);
}

export type Ps26FilterId =
  | "gaussian-blur"
  | "motion-blur"
  | "radial-blur"
  | "sharpen"
  | "invert"
  | "desaturate"
  | "auto-contrast"
  | "auto-tone"
  | "auto-color"
  | "posterize"
  | "threshold"
  | "noise"
  | "pixelate"
  | "wave"
  | "twirl"
  | "spherize"
  | "clouds"
  | "lens-flare"
  | "emboss"
  | "find-edges"
  | "solarize"
  | "oil-paint"
  | "vignette"
  | "3d-extrude"
  | "3d-anaglyph"
  | "3d-perspective";

const GPU_ACCELERATED_FILTERS = new Set<GpuFilterName>([
  "gaussian-blur",
  "sharpen",
  "emboss",
  "find-edges",
  "invert",
  "desaturate",
  "posterize",
  "threshold",
  "solarize",
  "vignette",
  "pixelate",
  "wave",
  "twirl",
  "spherize",
  "3d-anaglyph",
]);

export function applyPixelFilterToLayer(
  layer: Ps26Layer,
  filterId: Ps26FilterId,
  selection: Ps26Selection | null,
  docW: number,
  docH: number
): boolean {
  const before = cloneCanvas(layer.canvas);
  const ctx = layer.canvas.getContext("2d");
  if (!ctx) return false;
  const w = layer.canvas.width;
  const h = layer.canvas.height;

  // Ưu tiên tăng tốc GPU WebGL2 cho các bộ lọc nặng (Blur 2-pass, Convolution, Distort, Tone)
  if (
    GPU_ACCELERATED_FILTERS.has(filterId as GpuFilterName) &&
    runGpuPixelFilter(before, layer.canvas, filterId as GpuFilterName)
  ) {
    applySelectionMaskGuard(before, layer.canvas, layer.x, layer.y, selection, docW, docH);
    return true;
  }

  if (filterId === "gaussian-blur") {
    const tmp = cloneCanvas(layer.canvas);
    ctx.clearRect(0, 0, w, h);
    ctx.filter = "blur(4px)";
    ctx.drawImage(tmp, 0, 0);
    ctx.filter = "none";
  } else if (filterId === "motion-blur") {
    const tmp = cloneCanvas(layer.canvas);
    ctx.clearRect(0, 0, w, h);
    const steps = 11;
    ctx.globalAlpha = 1 / steps;
    for (let i = -5; i <= 5; i++) {
      ctx.drawImage(tmp, i * 2.4, 0);
    }
    ctx.globalAlpha = 1;
  } else if (filterId === "radial-blur") {
    const tmp = cloneCanvas(layer.canvas);
    ctx.clearRect(0, 0, w, h);
    const steps = 9;
    ctx.globalAlpha = 1 / steps;
    for (let i = -4; i <= 4; i++) {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate((i * 1.1 * Math.PI) / 180);
      ctx.drawImage(tmp, -w / 2, -h / 2);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } else if (filterId === "clouds") {
    const imgData = ctx.createImageData(w, h);
    const d = imgData.data;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const v =
          Math.sin(x * 0.025) * Math.cos(y * 0.025) +
          0.5 * Math.sin(x * 0.06 + y * 0.04) +
          0.25 * Math.cos(x * 0.13 - y * 0.11);
        const lum = Math.max(0, Math.min(255, Math.round((v + 1.75) * 73)));
        const idx = (y * w + x) * 4;
        d[idx] = lum;
        d[idx + 1] = lum;
        d[idx + 2] = Math.min(255, lum + 18);
        d[idx + 3] = 255;
      }
    }
    ctx.putImageData(imgData, 0, 0);
  } else if (filterId === "lens-flare") {
    const cx = w * 0.34;
    const cy = h * 0.32;
    const rad = Math.min(w, h) * 0.42;
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, rad);
    g.addColorStop(0, "rgba(255,255,255,0.95)");
    g.addColorStop(0.2, "rgba(255,236,170,0.6)");
    g.addColorStop(0.55, "rgba(56,189,248,0.22)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    // Vòng phản xạ phụ
    const g2 = ctx.createRadialGradient(w * 0.65, h * 0.62, 2, w * 0.65, h * 0.62, rad * 0.35);
    g2.addColorStop(0, "rgba(167,139,250,0.45)");
    g2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  } else if (filterId === "3d-extrude") {
    // Hiệu ứng đùn khối 3D nổi thực thụ từ hình dáng pixel lớp hiện tại
    const tmp = cloneCanvas(layer.canvas);
    ctx.clearRect(0, 0, w, h);
    const depth = 16;
    for (let i = depth; i >= 1; i--) {
      ctx.save();
      ctx.filter = `brightness(${Math.max(28, 72 - i * 2.5)}%)`;
      ctx.drawImage(tmp, i, i);
      ctx.restore();
    }
    ctx.filter = "none";
    ctx.drawImage(tmp, 0, 0);
  } else if (filterId === "3d-perspective") {
    // Hiệu ứng nghiêng phối cảnh 3D (trapezoid slice rendering)
    const tmp = cloneCanvas(layer.canvas);
    ctx.clearRect(0, 0, w, h);
    const strips = Math.min(w, 320);
    const stripW = w / strips;
    for (let i = 0; i < strips; i++) {
      const t = i / strips;
      const scaleY = 1 - t * 0.28;
      const dh = h * scaleY;
      const dy = (h - dh) / 2;
      ctx.drawImage(tmp, i * stripW, 0, stripW + 1, h, i * stripW * 0.92 + w * 0.04, dy, stripW + 1, dh);
    }
  } else if (filterId === "vignette") {
    const g = ctx.createRadialGradient(
      w / 2,
      h / 2,
      Math.min(w, h) * 0.25,
      w / 2,
      h / 2,
      Math.max(w, h) * 0.72
    );
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.68)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  } else if (filterId === "pixelate") {
    const block = Math.max(6, Math.round(Math.min(w, h) / 48));
    const sw = Math.max(1, Math.round(w / block));
    const sh = Math.max(1, Math.round(h / block));
    const tiny = createBlankCanvas(sw, sh);
    tiny.getContext("2d")?.drawImage(layer.canvas, 0, 0, sw, sh);
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(tiny, 0, 0, w, h);
    ctx.imageSmoothingEnabled = true;
  } else {
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;

    if (filterId === "invert") {
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        if ((d[idx + 3] ?? 0) === 0) continue;
        d[idx] = 255 - (d[idx] ?? 0);
        d[idx + 1] = 255 - (d[idx + 1] ?? 0);
        d[idx + 2] = 255 - (d[idx + 2] ?? 0);
      }
      ctx.putImageData(imgData, 0, 0);
    } else if (filterId === "desaturate") {
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        const lum = Math.round(
          0.299 * (d[idx] ?? 0) + 0.587 * (d[idx + 1] ?? 0) + 0.114 * (d[idx + 2] ?? 0)
        );
        d[idx] = lum;
        d[idx + 1] = lum;
        d[idx + 2] = lum;
      }
      ctx.putImageData(imgData, 0, 0);
    } else if (filterId === "noise") {
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        if ((d[idx + 3] ?? 0) === 0) continue;
        const delta = (Math.random() - 0.5) * 44;
        d[idx] = Math.max(0, Math.min(255, Math.round((d[idx] ?? 0) + delta)));
        d[idx + 1] = Math.max(0, Math.min(255, Math.round((d[idx + 1] ?? 0) + delta)));
        d[idx + 2] = Math.max(0, Math.min(255, Math.round((d[idx + 2] ?? 0) + delta)));
      }
      ctx.putImageData(imgData, 0, 0);
    } else if (filterId === "posterize") {
      const levels = 5;
      const step = 255 / (levels - 1);
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        if ((d[idx + 3] ?? 0) === 0) continue;
        d[idx] = Math.round(Math.round((d[idx] ?? 0) / step) * step);
        d[idx + 1] = Math.round(Math.round((d[idx + 1] ?? 0) / step) * step);
        d[idx + 2] = Math.round(Math.round((d[idx + 2] ?? 0) / step) * step);
      }
      ctx.putImageData(imgData, 0, 0);
    } else if (filterId === "threshold") {
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        if ((d[idx + 3] ?? 0) === 0) continue;
        const lv = 0.299 * (d[idx] ?? 0) + 0.587 * (d[idx + 1] ?? 0) + 0.114 * (d[idx + 2] ?? 0);
        const v = lv >= 128 ? 255 : 0;
        d[idx] = v;
        d[idx + 1] = v;
        d[idx + 2] = v;
      }
      ctx.putImageData(imgData, 0, 0);
    } else if (filterId === "solarize") {
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        if ((d[idx + 3] ?? 0) === 0) continue;
        for (let c = 0; c < 3; c++) {
          const val = d[idx + c] ?? 0;
          d[idx + c] = val > 128 ? 255 - val : val;
        }
      }
      ctx.putImageData(imgData, 0, 0);
    } else if (filterId === "3d-anaglyph") {
      // Hiệu ứng 3D kính Đỏ-Xanh (Anaglyph) tách kênh Đỏ dịch trái, Xanh dịch phải
      const srcCopy = new Uint8ClampedArray(d);
      const shift = Math.max(4, Math.round(w * 0.008));
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const idx = (y * w + x) * 4;
          const rx = Math.max(0, x - shift);
          const bx = Math.min(w - 1, x + shift);
          d[idx] = srcCopy[(y * w + rx) * 4] ?? 0;
          d[idx + 1] = srcCopy[idx + 1] ?? 0;
          d[idx + 2] = srcCopy[(y * w + bx) * 4 + 2] ?? 0;
        }
      }
      ctx.putImageData(imgData, 0, 0);
    } else if (filterId === "wave" || filterId === "twirl" || filterId === "spherize") {
      const srcCopy = new Uint8ClampedArray(d);
      const cx = w / 2;
      const cy = h / 2;
      const maxR = Math.min(w, h) * 0.48;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          let sx = x;
          let sy = y;
          if (filterId === "wave") {
            sx = Math.round(x + Math.sin(y * 0.045) * 10);
            sy = Math.round(y + Math.cos(x * 0.045) * 6);
          } else {
            const dx = x - cx;
            const dy = y - cy;
            const dist = Math.hypot(dx, dy);
            if (dist < maxR && dist > 0) {
              const frac = 1 - dist / maxR;
              if (filterId === "twirl") {
                const ang = Math.atan2(dy, dx) + frac * frac * 1.9;
                sx = Math.round(cx + Math.cos(ang) * dist);
                sy = Math.round(cy + Math.sin(ang) * dist);
              } else {
                const nr = Math.pow(dist / maxR, 0.72) * maxR;
                sx = Math.round(cx + (dx / dist) * nr);
                sy = Math.round(cy + (dy / dist) * nr);
              }
            }
          }
          sx = Math.max(0, Math.min(w - 1, sx));
          sy = Math.max(0, Math.min(h - 1, sy));
          const dstIdx = (y * w + x) * 4;
          const sIdx = (sy * w + sx) * 4;
          d[dstIdx] = srcCopy[sIdx] ?? 0;
          d[dstIdx + 1] = srcCopy[sIdx + 1] ?? 0;
          d[dstIdx + 2] = srcCopy[sIdx + 2] ?? 0;
          d[dstIdx + 3] = srcCopy[sIdx + 3] ?? 255;
        }
      }
      ctx.putImageData(imgData, 0, 0);
    } else if (filterId === "auto-tone" || filterId === "auto-color") {
      // Cân bằng riêng từng kênh R, G, B (Auto Tone / Auto Color chuẩn Photoshop)
      const mins = [255, 255, 255];
      const maxs = [0, 0, 0];
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        if ((d[idx + 3] ?? 0) < 20) continue;
        for (let c = 0; c < 3; c++) {
          const val = d[idx + c] ?? 0;
          if (val < (mins[c] ?? 255)) mins[c] = val;
          if (val > (maxs[c] ?? 0)) maxs[c] = val;
        }
      }
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        if ((d[idx + 3] ?? 0) === 0) continue;
        for (let c = 0; c < 3; c++) {
          const mn = mins[c] ?? 0;
          const sp = Math.max(1, (maxs[c] ?? 255) - mn);
          d[idx + c] = Math.max(0, Math.min(255, Math.round((((d[idx + c] ?? 0) - mn) * 255) / sp)));
        }
      }
      ctx.putImageData(imgData, 0, 0);
    } else if (filterId === "oil-paint") {
      // Hiệu ứng tranh sơn dầu (quantize + mịn cục bộ)
      const tmp = cloneCanvas(layer.canvas);
      ctx.clearRect(0, 0, w, h);
      ctx.filter = "blur(1.4px) saturate(135%) contrast(115%)";
      ctx.drawImage(tmp, 0, 0);
      ctx.filter = "none";
      const oilData = ctx.getImageData(0, 0, w, h);
      const od = oilData.data;
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        if ((od[idx + 3] ?? 0) === 0) continue;
        od[idx] = Math.round((od[idx] ?? 0) / 24) * 24;
        od[idx + 1] = Math.round((od[idx + 1] ?? 0) / 24) * 24;
        od[idx + 2] = Math.round((od[idx + 2] ?? 0) / 24) * 24;
      }
      ctx.putImageData(oilData, 0, 0);
    } else if (filterId === "auto-contrast") {
      let minV = 255;
      let maxV = 0;
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        if ((d[idx + 3] ?? 0) < 20) continue;
        const lv = Math.round(
          0.299 * (d[idx] ?? 0) + 0.587 * (d[idx + 1] ?? 0) + 0.114 * (d[idx + 2] ?? 0)
        );
        if (lv < minV) minV = lv;
        if (lv > maxV) maxV = lv;
      }
      const span = Math.max(1, maxV - minV);
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        if ((d[idx + 3] ?? 0) === 0) continue;
        for (let c = 0; c < 3; c++) {
          d[idx + c] = Math.max(
            0,
            Math.min(255, Math.round((((d[idx + c] ?? 0) - minV) * 255) / span))
          );
        }
      }
      ctx.putImageData(imgData, 0, 0);
    } else if (filterId === "sharpen" || filterId === "emboss" || filterId === "find-edges") {
      const out = ctx.createImageData(w, h);
      const o = out.data;
      const kernel =
        filterId === "sharpen"
          ? [0, -0.7, 0, -0.7, 3.8, -0.7, 0, -0.7, 0]
          : filterId === "find-edges"
            ? [-1, -1, -1, -1, 8, -1, -1, -1, -1]
            : [-2, -1, 0, -1, 1, 1, 0, 1, 2];
      const bias = filterId === "emboss" ? 128 : 0;

      for (let y = 1; y < h - 1; y++) {
        for (let x = 1; x < w - 1; x++) {
          const idx = (y * w + x) * 4;
          for (let c = 0; c < 3; c++) {
            let acc = 0;
            let ki = 0;
            for (let ky = -1; ky <= 1; ky++) {
              for (let kx = -1; kx <= 1; kx++) {
                acc += (d[((y + ky) * w + (x + kx)) * 4 + c] ?? 0) * (kernel[ki++] ?? 0);
              }
            }
            o[idx + c] = Math.max(0, Math.min(255, Math.round(acc + bias)));
          }
          o[idx + 3] = d[idx + 3] ?? 255;
        }
      }
      ctx.putImageData(out, 0, 0);
    }
  }

  applySelectionMaskGuard(before, layer.canvas, layer.x, layer.y, selection, docW, docH);
  return false;
}

// ============================================================================
// 5. ĐỌC & GHI .PSD NHIỀU LAYER THẬT + MỞ .AI / .PDF / .SVG / ẢNH
// ============================================================================

const PSD_TO_BLEND: Partial<Record<PsdBlendMode, BlendMode>> = {
  normal: "source-over",
  "pass through": "source-over",
  multiply: "multiply",
  screen: "screen",
  overlay: "overlay",
  darken: "darken",
  lighten: "lighten",
  "soft light": "soft-light",
  "hard light": "hard-light",
  "color dodge": "color-dodge",
  "color burn": "color-burn",
  difference: "difference",
  luminosity: "luminosity",
};

const BLEND_TO_PSD: Record<BlendMode, PsdBlendMode> = {
  "source-over": "normal",
  multiply: "multiply",
  screen: "screen",
  overlay: "overlay",
  darken: "darken",
  lighten: "lighten",
  "soft-light": "soft light",
  "hard-light": "hard light",
  "color-dodge": "color dodge",
  "color-burn": "color burn",
  difference: "difference",
  luminosity: "luminosity",
};

function collectPsdBitmaps(
  children: PsdLayer[] | undefined,
  docW: number,
  docH: number,
  out: Ps26Layer[],
  parentVisible = true,
  parentOpacity = 1,
  prefix = ""
) {
  if (!children) return;
  for (const ch of children) {
    const visible = parentVisible && !ch.hidden;
    const rawOp =
      typeof ch.opacity === "number"
        ? ch.opacity > 1
          ? ch.opacity / 255
          : ch.opacity
        : 1;
    const opacity = Math.max(0.01, Math.min(1, rawOp * parentOpacity));
    const blendMode =
      (ch.blendMode ? PSD_TO_BLEND[ch.blendMode] : undefined) ?? "source-over";
    const name = (prefix ? `${prefix}/` : "") + (ch.name || "Layer PSD");

    if (ch.children && ch.children.length > 0) {
      collectPsdBitmaps(ch.children, docW, docH, out, visible, opacity, ch.name || "");
      continue;
    }

    if (ch.canvas) {
      // Đặt canvas từng lớp vào đúng kích thước tài liệu để vẽ cọ/mask toàn trang tự nhiên như Photoshop
      const fullCanvas = createBlankCanvas(docW, docH);
      fullCanvas.getContext("2d")?.drawImage(ch.canvas, ch.left ?? 0, ch.top ?? 0);
      out.push({
        id: createPs26Id("psd"),
        name: name.slice(0, 34),
        visible,
        locked: false,
        opacity,
        blendMode,
        x: 0,
        y: 0,
        canvas: fullCanvas,
      });
    }
  }
}

export async function importFileToPs26Doc(
  file: File
): Promise<{ doc: Ps26Doc; summary: string }> {
  const lower = file.name.toLowerCase();
  const baseTitle = file.name.replace(/\.[^.]+$/, "").trim() || "Tài liệu mới";

  if (lower.endsWith(".psd")) {
    const { readPsd } = await import("ag-psd");
    const psd = readPsd(await file.arrayBuffer(), { skipThumbnail: true });
    const w = Math.max(64, Math.round(psd.width || 1280));
    const h = Math.max(64, Math.round(psd.height || 720));
    const layers: Ps26Layer[] = [];
    collectPsdBitmaps(psd.children, w, h, layers);

    if (layers.length === 0 && psd.canvas) {
      const c = createBlankCanvas(w, h);
      c.getContext("2d")?.drawImage(psd.canvas, 0, 0);
      layers.push({
        id: createPs26Id("psd_bg"),
        name: baseTitle,
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: "source-over",
        x: 0,
        y: 0,
        canvas: c,
      });
    }
    if (layers.length === 0) {
      layers.push({
        id: createPs26Id("empty"),
        name: "Layer 1",
        visible: true,
        locked: false,
        opacity: 1,
        blendMode: "source-over",
        x: 0,
        y: 0,
        canvas: createBlankCanvas(w, h),
      });
    }
    const doc: Ps26Doc = {
      id: createPs26Id("doc"),
      title: baseTitle,
      width: w,
      height: h,
      layers,
      activeLayerId: layers[layers.length - 1]!.id,
      editingMask: false,
      selection: null,
      history: [],
      historyIndex: -1,
    };
    doc.history = [captureHistoryItem(doc, `Mở ${file.name}`)];
    doc.historyIndex = 0;
    return {
      doc,
      summary: `Đã mở .PSD "${file.name}" (${w}×${h} px • ${layers.length} lớp bitmap thật)!`,
    };
  }

  if (lower.endsWith(".pdf") || lower.endsWith(".ai")) {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/workers/pdf.worker.min.mjs";
    const loadingTask = pdfjs.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
    });
    const pdfDoc = await loadingTask.promise;
    const maxPages = Math.min(pdfDoc.numPages, 4);
    const layers: Ps26Layer[] = [];
    let docW = 1280;
    let docH = 720;

    for (let p = 1; p <= maxPages; p++) {
      const page = await pdfDoc.getPage(p);
      const vp1 = page.getViewport({ scale: 1 });
      const scale = Math.min(2.2, Math.max(1.2, 1600 / Math.max(vp1.width, vp1.height, 1)));
      const vp = page.getViewport({ scale });
      const w = Math.round(vp.width);
      const h = Math.round(vp.height);
      if (p === 1) {
        docW = w;
        docH = h;
      }
      const c = createBlankCanvas(w, h, "#ffffff");
      const ctx = c.getContext("2d");
      if (ctx) {
        await page.render({ canvas: c, canvasContext: ctx, viewport: vp }).promise;
        layers.push({
          id: createPs26Id("page"),
          name: maxPages === 1 ? baseTitle : `Trang ${p}`,
          visible: p === 1,
          locked: false,
          opacity: 1,
          blendMode: "source-over",
          x: 0,
          y: 0,
          canvas: c,
        });
      }
    }
    await loadingTask.destroy();
    const doc: Ps26Doc = {
      id: createPs26Id("doc"),
      title: baseTitle,
      width: docW,
      height: docH,
      layers,
      activeLayerId: layers[0]!.id,
      editingMask: false,
      selection: null,
      history: [],
      historyIndex: -1,
    };
    doc.history = [captureHistoryItem(doc, `Mở ${file.name}`)];
    doc.historyIndex = 0;
    return {
      doc,
      summary: `Đã mở ${lower.endsWith(".ai") ? ".AI" : ".PDF"} "${file.name}" (${docW}×${docH} px • ${layers.length} lớp)!`,
    };
  }

  // SVG hoặc ảnh raster PNG/JPG/WebP/GIF
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = () => reject(new Error("Không đọc được tệp."));
    fr.onload = () => resolve(String(fr.result));
    fr.readAsDataURL(file);
  });
  const img = await loadImg(dataUrl);
  const maxDim = 2200;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(64, Math.round((img.naturalWidth || 1280) * scale));
  const h = Math.max(64, Math.round((img.naturalHeight || 720) * scale));
  const canvas = createBlankCanvas(w, h);
  canvas.getContext("2d")?.drawImage(img, 0, 0, w, h);

  const layer: Ps26Layer = {
    id: createPs26Id("img"),
    name: baseTitle.slice(0, 32),
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: "source-over",
    x: 0,
    y: 0,
    canvas,
  };
  const doc: Ps26Doc = {
    id: createPs26Id("doc"),
    title: baseTitle,
    width: w,
    height: h,
    layers: [layer],
    activeLayerId: layer.id,
    editingMask: false,
    selection: null,
    history: [],
    historyIndex: -1,
  };
  doc.history = [captureHistoryItem(doc, `Mở ảnh ${file.name}`)];
  doc.historyIndex = 0;
  return {
    doc,
    summary: `Đã mở ảnh "${file.name}" (${w}×${h} px) trong Photosop 26 pro!`,
  };
}

export async function exportPs26Doc(
  doc: Ps26Doc,
  format: "psd" | "png" | "jpg" | "webp" | "pdf",
  quality = 0.92
): Promise<void> {
  const slug =
    doc.title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "photosop-26-pro";

  const download = (blob: Blob, name: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const composite = buildCompositeCanvas(doc, false);

  if (format === "psd") {
    const { writePsd } = await import("ag-psd");
    const children: PsdLayer[] = doc.layers.map((l) => {
      const rendered = createBlankCanvas(doc.width, doc.height);
      rendered.getContext("2d")?.drawImage(renderLayerWithMask(l), l.x, l.y);
      return {
        name: l.name,
        left: 0,
        top: 0,
        opacity: l.opacity,
        hidden: !l.visible,
        blendMode: BLEND_TO_PSD[l.blendMode] ?? "normal",
        canvas: rendered,
      };
    });
    const psd: Psd = {
      width: doc.width,
      height: doc.height,
      channels: 4,
      bitsPerChannel: 8,
      canvas: composite,
      children,
    };
    const buf = writePsd(psd, { generateThumbnail: true });
    download(new Blob([buf], { type: "image/vnd.adobe.photoshop" }), `${slug}.psd`);
    return;
  }

  if (format === "png") {
    composite.toBlob((b) => {
      if (b) download(b, `${slug}.png`);
    }, "image/png");
    return;
  }

  if (format === "jpg") {
    const jpgCanvas = createBlankCanvas(doc.width, doc.height, "#ffffff");
    jpgCanvas.getContext("2d")?.drawImage(composite, 0, 0);
    jpgCanvas.toBlob(
      (b) => {
        if (b) download(b, `${slug}.jpg`);
      },
      "image/jpeg",
      Math.max(0.1, Math.min(1, quality))
    );
    return;
  }

  if (format === "webp") {
    composite.toBlob(
      (b) => {
        if (b) download(b, `${slug}.webp`);
      },
      "image/webp",
      Math.max(0.1, Math.min(1, quality))
    );
    return;
  }

  if (format === "pdf") {
    const bytes = await fetch(composite.toDataURL("image/png")).then((r) =>
      r.arrayBuffer()
    );
    const pdf = await PDFDocument.create();
    const img = await pdf.embedPng(bytes);
    const page = pdf.addPage([doc.width * 0.75, doc.height * 0.75]);
    page.drawImage(img, {
      x: 0,
      y: 0,
      width: doc.width * 0.75,
      height: doc.height * 0.75,
    });
    const out = await pdf.save();
    download(new Blob([new Uint8Array(out)], { type: "application/pdf" }), `${slug}.pdf`);
  }
}

// ============================================================================
// 6. CÁC TÍNH NĂNG BỔ SUNG CHUẨN PHOTOSHOP CS6 (SELECTION OPS · IMAGE/CANVAS
//    SIZE · TRIM · TRANSFORM · STROKE · WARP TEXT · PATHS · STYLE PRESETS)
// ============================================================================

export type SelectionCombineMode = "new" | "add" | "subtract" | "intersect";

export function combineSelectionMasks(
  base: Ps26Selection | null,
  incoming: Ps26Selection | null,
  mode: SelectionCombineMode,
  docW: number,
  docH: number
): Ps26Selection | null {
  if (mode === "new" || !base) return incoming;
  if (!incoming) return base;

  const mask = new Uint8Array(docW * docH);
  for (let i = 0; i < docW * docH; i++) {
    const a = (base.mask[i] ?? 0) > 127;
    const b = (incoming.mask[i] ?? 0) > 127;
    const keep =
      mode === "add" ? a || b : mode === "subtract" ? a && !b : a && b;
    mask[i] = keep ? 255 : 0;
  }
  return extractSelectionMetadata(mask, docW, docH);
}

/** Modify Selection: Expand / Contract / Border chuẩn Select -> Modify của CS6 */
export function modifySelectionMask(
  sel: Ps26Selection | null,
  mode: "expand" | "contract" | "border",
  radius: number,
  docW: number,
  docH: number
): Ps26Selection | null {
  if (!sel) return null;
  const r = Math.max(1, Math.min(20, Math.round(radius)));
  const src = sel.mask;
  const out = new Uint8Array(docW * docH);

  for (let y = 0; y < docH; y++) {
    for (let x = 0; x < docW; x++) {
      const center = (src[y * docW + x] ?? 0) > 127;
      let anyOn = false;
      let anyOff = false;
      for (let dy = -r; dy <= r; dy += Math.max(1, Math.floor(r / 2))) {
        const ny = y + dy;
        if (ny < 0 || ny >= docH) {
          anyOff = true;
          continue;
        }
        for (let dx = -r; dx <= r; dx += Math.max(1, Math.floor(r / 2))) {
          const nx = x + dx;
          if (nx < 0 || nx >= docW) {
            anyOff = true;
            continue;
          }
          if ((src[ny * docW + nx] ?? 0) > 127) anyOn = true;
          else anyOff = true;
        }
      }
      if (mode === "expand") out[y * docW + x] = anyOn ? 255 : 0;
      else if (mode === "contract") out[y * docW + x] = center && !anyOff ? 255 : 0;
      else out[y * docW + x] = anyOn && anyOff ? 255 : 0;
    }
  }
  return extractSelectionMetadata(out, docW, docH);
}

/** Select -> Color Range: chọn mọi pixel cùng tông màu với màu mẫu trên toàn lớp */
export function createColorRangeSelection(
  doc: Ps26Doc,
  layer: Ps26Layer,
  hexColor: string,
  fuzziness = 48
): Ps26Selection | null {
  const { width: docW, height: docH } = doc;
  const tmp = createBlankCanvas(docW, docH);
  tmp.getContext("2d")?.drawImage(layer.canvas, layer.x, layer.y);
  const data = tmp.getContext("2d")?.getImageData(0, 0, docW, docH).data;
  if (!data) return null;

  const [tr, tg, tb] = parseHex(hexColor);
  const tolSq = fuzziness * fuzziness * 3;
  const mask = new Uint8Array(docW * docH);
  for (let i = 0; i < docW * docH; i++) {
    const idx = i * 4;
    if ((data[idx + 3] ?? 0) < 15) continue;
    const dr = (data[idx] ?? 0) - tr;
    const dg = (data[idx + 1] ?? 0) - tg;
    const db = (data[idx + 2] ?? 0) - tb;
    if (dr * dr + dg * dg + db * db <= tolSq) mask[i] = 255;
  }
  return extractSelectionMetadata(mask, docW, docH);
}

/** Edit -> Stroke: vẽ đường viền quanh vùng chọn hiện tại (hoặc viền khung ảnh) */
export function strokeSelectionOnLayer(
  layer: Ps26Layer,
  selection: Ps26Selection | null,
  color: string,
  widthPx: number,
  docW: number,
  docH: number
): void {
  const ctx = layer.canvas.getContext("2d");
  if (!ctx) return;
  const w = Math.max(1, Math.min(40, Math.round(widthPx)));
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  if (selection) {
    const r = Math.max(1, Math.ceil(w / 2));
    for (const pt of selection.outline) {
      ctx.fillRect(pt.x - layer.x - r, pt.y - layer.y - r, w, w);
    }
  } else {
    ctx.strokeRect(w / 2, w / 2, Math.max(1, docW - w), Math.max(1, docH - w));
  }
  ctx.restore();
}

/** Image -> Image Size (Alt+Ctrl+I): thay đổi kích thước ảnh & scale toàn bộ lớp */
export function resizeDocImage(
  doc: Ps26Doc,
  newW: number,
  newH: number
): Ps26Doc {
  const tw = Math.max(16, Math.min(4096, Math.round(newW)));
  const th = Math.max(16, Math.min(4096, Math.round(newH)));
  const sx = tw / Math.max(1, doc.width);
  const sy = th / Math.max(1, doc.height);

  const layers = doc.layers.map((l) => {
    const c = createBlankCanvas(tw, th);
    c.getContext("2d")?.drawImage(l.canvas, l.x * sx, l.y * sy, l.canvas.width * sx, l.canvas.height * sy);
    let m: HTMLCanvasElement | undefined;
    if (l.maskCanvas) {
      m = createBlankCanvas(tw, th, "#ffffff");
      m.getContext("2d")?.drawImage(l.maskCanvas, l.x * sx, l.y * sy, l.maskCanvas.width * sx, l.maskCanvas.height * sy);
    }
    return { ...l, x: 0, y: 0, canvas: c, maskCanvas: m };
  });

  return { ...doc, width: tw, height: th, layers, selection: null };
}

/** Image -> Canvas Size (Alt+Ctrl+C): đổi khổ giấy không co giãn ảnh theo neo 9 điểm */
export function resizeDocCanvas(
  doc: Ps26Doc,
  newW: number,
  newH: number,
  anchorX: 0 | 1 | 2,
  anchorY: 0 | 1 | 2
): Ps26Doc {
  const tw = Math.max(16, Math.min(4096, Math.round(newW)));
  const th = Math.max(16, Math.min(4096, Math.round(newH)));
  const offX =
    anchorX === 0 ? 0 : anchorX === 1 ? Math.round((tw - doc.width) / 2) : tw - doc.width;
  const offY =
    anchorY === 0 ? 0 : anchorY === 1 ? Math.round((th - doc.height) / 2) : th - doc.height;

  const layers = doc.layers.map((l) => {
    const c = createBlankCanvas(tw, th);
    c.getContext("2d")?.drawImage(l.canvas, l.x + offX, l.y + offY);
    let m: HTMLCanvasElement | undefined;
    if (l.maskCanvas) {
      m = createBlankCanvas(tw, th, "#ffffff");
      m.getContext("2d")?.drawImage(l.maskCanvas, l.x + offX, l.y + offY);
    }
    return { ...l, x: 0, y: 0, canvas: c, maskCanvas: m };
  });

  return { ...doc, width: tw, height: th, layers, selection: null };
}

/** Image -> Image Rotation / Flip Canvas */
export function rotateOrFlipDoc(
  doc: Ps26Doc,
  op: "180" | "90cw" | "90ccw" | "fliph" | "flipv"
): Ps26Doc {
  const swap = op === "90cw" || op === "90ccw";
  const nw = swap ? doc.height : doc.width;
  const nh = swap ? doc.width : doc.height;

  const transformCanvas = (src: HTMLCanvasElement, ox: number, oy: number) => {
    const flat = createBlankCanvas(doc.width, doc.height);
    flat.getContext("2d")?.drawImage(src, ox, oy);
    const dst = createBlankCanvas(nw, nh);
    const ctx = dst.getContext("2d");
    if (!ctx) return dst;
    ctx.save();
    ctx.translate(nw / 2, nh / 2);
    if (op === "180") ctx.rotate(Math.PI);
    else if (op === "90cw") ctx.rotate(Math.PI / 2);
    else if (op === "90ccw") ctx.rotate(-Math.PI / 2);
    else if (op === "fliph") ctx.scale(-1, 1);
    else if (op === "flipv") ctx.scale(1, -1);
    ctx.drawImage(flat, -doc.width / 2, -doc.height / 2);
    ctx.restore();
    return dst;
  };

  const layers = doc.layers.map((l) => ({
    ...l,
    x: 0,
    y: 0,
    canvas: transformCanvas(l.canvas, l.x, l.y),
    maskCanvas: l.maskCanvas ? transformCanvas(l.maskCanvas, l.x, l.y) : undefined,
  }));

  return { ...doc, width: nw, height: nh, layers, selection: null };
}

/** Image -> Trim: cắt bỏ phần viền trong suốt thừa quanh ảnh */
export function trimDocTransparent(doc: Ps26Doc): Ps26Doc | null {
  const comp = buildCompositeCanvas(doc, false);
  const ctx = comp.getContext("2d");
  if (!ctx) return null;
  const data = ctx.getImageData(0, 0, doc.width, doc.height).data;
  let minX = doc.width;
  let minY = doc.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < doc.height; y++) {
    for (let x = 0; x < doc.width; x++) {
      if ((data[(y * doc.width + x) * 4 + 3] ?? 0) > 8) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < minX || maxY < minY) return null;
  const cw = maxX - minX + 1;
  const ch = maxY - minY + 1;
  const layers = doc.layers.map((l) => {
    const c = createBlankCanvas(cw, ch);
    c.getContext("2d")?.drawImage(l.canvas, l.x - minX, l.y - minY);
    return { ...l, x: 0, y: 0, canvas: c };
  });
  return { ...doc, width: cw, height: ch, layers, selection: null };
}

/** Edit -> Transform Layer (Rotate / Flip / Scale trên Layer hiện tại) */
export function transformLayerPixels(
  layer: Ps26Layer,
  op: "90cw" | "90ccw" | "180" | "fliph" | "flipv" | "scale-up" | "scale-down"
): void {
  const tmp = cloneCanvas(layer.canvas);
  const ctx = layer.canvas.getContext("2d");
  if (!ctx) return;
  const w = layer.canvas.width;
  const h = layer.canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  if (op === "90cw") ctx.rotate(Math.PI / 2);
  else if (op === "90ccw") ctx.rotate(-Math.PI / 2);
  else if (op === "180") ctx.rotate(Math.PI);
  else if (op === "fliph") ctx.scale(-1, 1);
  else if (op === "flipv") ctx.scale(1, -1);
  else if (op === "scale-up") ctx.scale(1.18, 1.18);
  else if (op === "scale-down") ctx.scale(0.84, 0.84);
  ctx.drawImage(tmp, -w / 2, -h / 2);
  ctx.restore();
}

export interface DrawTextStyleOptions {
  bold?: boolean;
  italic?: boolean;
  strokeColor?: string;
  strokeWidth?: number;
  shadowBlur?: number;
  shadowColor?: string;
}

/** Type -> Warp Text: vẽ chữ uốn cong Arc / Wave / Flag hoặc chữ dọc Vertical (hỗ trợ đầy đủ font Việt hóa & Thư pháp) */
export function drawWarpedTextOnCanvas(
  canvas: HTMLCanvasElement,
  text: string,
  x: number,
  y: number,
  fontSize: number,
  color: string,
  warp: "none" | "arc" | "wave" | "flag" = "none",
  vertical = false,
  fontFamily = "'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', sans-serif",
  options: DrawTextStyleOptions = {}
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.save();
  const weight = options.bold === false ? "400" : "700";
  const italic = options.italic ? "italic " : "";
  ctx.font = `${italic}${weight} ${fontSize}px ${fontFamily}`;
  ctx.fillStyle = color;
  ctx.textBaseline = "middle";

  if ((options.shadowBlur ?? 0) > 0) {
    ctx.shadowColor = options.shadowColor || "rgba(0,0,0,0.45)";
    ctx.shadowBlur = options.shadowBlur ?? 10;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 4;
  }

  const drawGlyph = (str: string, gx: number, gy: number) => {
    if ((options.strokeWidth ?? 0) > 0 && options.strokeColor) {
      ctx.save();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = options.strokeColor;
      ctx.lineWidth = (options.strokeWidth ?? 2) * 2;
      ctx.lineJoin = "round";
      ctx.strokeText(str, gx, gy);
      ctx.restore();
    }
    ctx.fillText(str, gx, gy);
  };

  if (vertical) {
    const chars = Array.from(text.replace(/\n/g, " "));
    chars.forEach((ch, idx) => {
      drawGlyph(ch, x, y + idx * fontSize * 1.12);
    });
    ctx.restore();
    return;
  }

  if (warp === "none") {
    ctx.textBaseline = "top";
    text.split("\n").forEach((ln, idx) => {
      drawGlyph(ln, x, y + idx * fontSize * 1.28);
    });
    ctx.restore();
    return;
  }

  const chars = Array.from(text.replace(/\n/g, " "));
  const totalW = ctx.measureText(chars.join("")).width;
  let curX = x;
  chars.forEach((ch, idx) => {
    const cw = ctx.measureText(ch).width;
    const t = chars.length > 1 ? idx / (chars.length - 1) : 0.5; // 0..1
    let dy = 0;
    let rot = 0;
    if (warp === "arc") {
      const arch = Math.sin(t * Math.PI);
      dy = -arch * Math.min(110, totalW * 0.22);
      rot = (t - 0.5) * 0.7;
    } else if (warp === "wave") {
      dy = Math.sin(t * Math.PI * 2) * (fontSize * 0.45);
      rot = Math.cos(t * Math.PI * 2) * 0.25;
    } else if (warp === "flag") {
      dy = Math.sin(t * Math.PI * 1.5) * (fontSize * 0.55);
      rot = Math.cos(t * Math.PI * 1.5) * 0.22;
    }
    ctx.save();
    ctx.translate(curX + cw / 2, y + dy);
    ctx.rotate(rot);
    drawGlyph(ch, -cw / 2, 0);
    ctx.restore();
    curX += cw;
  });
  ctx.restore();
}

/** Vẽ Path (Pen Tool) thành nét hoặc tô màu lên Layer */
export function renderPathOnLayer(
  layer: Ps26Layer,
  path: Ps26PathItem,
  mode: "fill" | "stroke",
  color: string,
  strokeWidth = 4
): void {
  if (path.points.length < 2) return;
  const ctx = layer.canvas.getContext("2d");
  if (!ctx) return;
  ctx.save();
  ctx.beginPath();
  const p0 = path.points[0]!;
  ctx.moveTo(p0.x - layer.x, p0.y - layer.y);
  for (let i = 1; i < path.points.length; i++) {
    const p = path.points[i];
    if (p) ctx.lineTo(p.x - layer.x, p.y - layer.y);
  }
  if (path.closed || mode === "fill") ctx.closePath();
  if (mode === "fill") {
    ctx.fillStyle = color;
    ctx.fill();
  } else {
    ctx.strokeStyle = color;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke();
  }
  ctx.restore();
}

/** 12 Bộ Layer Styles Preset chuẩn bảng Styles của Photoshop CS6 */
export const PS26_STYLE_PRESETS: {
  id: string;
  label: string;
  swatch: string;
  fx: LayerStyleFx;
}[] = [
  {
    id: "none",
    label: "Gốc (Không fx)",
    swatch: "linear-gradient(135deg,#475569,#1e293b)",
    fx: { dropShadowEnabled: false, outerGlowEnabled: false, strokeFxEnabled: false },
  },
  {
    id: "soft-shadow",
    label: "Bóng mềm CS6",
    swatch: "linear-gradient(135deg,#cbd5e1,#475569)",
    fx: { dropShadowEnabled: true, dropShadowColor: "#000000", dropShadowBlur: 18, dropShadowX: 6, dropShadowY: 8 },
  },
  {
    id: "deep-shadow",
    label: "Bóng sâu 3D",
    swatch: "linear-gradient(135deg,#94a3b8,#020617)",
    fx: { dropShadowEnabled: true, dropShadowColor: "#000000", dropShadowBlur: 32, dropShadowX: 12, dropShadowY: 14 },
  },
  {
    id: "neon-cyan",
    label: "Neon Xanh Cyan",
    swatch: "linear-gradient(135deg,#22d3ee,#0284c7)",
    fx: { outerGlowEnabled: true, outerGlowColor: "#22d3ee", outerGlowBlur: 26 },
  },
  {
    id: "neon-gold",
    label: "Ánh Vàng Kim",
    swatch: "linear-gradient(135deg,#fde047,#d97706)",
    fx: { outerGlowEnabled: true, outerGlowColor: "#facc15", outerGlowBlur: 24 },
  },
  {
    id: "neon-pink",
    label: "Neon Hồng Tím",
    swatch: "linear-gradient(135deg,#f472b6,#9333ea)",
    fx: { outerGlowEnabled: true, outerGlowColor: "#ec4899", outerGlowBlur: 28 },
  },
  {
    id: "neon-emerald",
    label: "Hào quang Lục",
    swatch: "linear-gradient(135deg,#34d399,#059669)",
    fx: { outerGlowEnabled: true, outerGlowColor: "#10b981", outerGlowBlur: 24 },
  },
  {
    id: "white-glow",
    label: "Phát sáng Trắng",
    swatch: "linear-gradient(135deg,#ffffff,#94a3b8)",
    fx: { outerGlowEnabled: true, outerGlowColor: "#ffffff", outerGlowBlur: 20 },
  },
  {
    id: "red-fire",
    label: "Lửa Đỏ Rực",
    swatch: "linear-gradient(135deg,#fb7185,#b91c1c)",
    fx: { outerGlowEnabled: true, outerGlowColor: "#ef4444", outerGlowBlur: 26 },
  },
  {
    id: "blue-shadow",
    label: "Bóng Xanh 10⁺",
    swatch: "linear-gradient(135deg,#38bdf8,#004f85)",
    fx: { dropShadowEnabled: true, dropShadowColor: "#0284c7", dropShadowBlur: 22, dropShadowX: 4, dropShadowY: 8 },
  },
  {
    id: "warm-glow",
    label: "Nắng Hoàng Hôn",
    swatch: "linear-gradient(135deg,#fb923c,#ea580c)",
    fx: { outerGlowEnabled: true, outerGlowColor: "#f97316", outerGlowBlur: 24 },
  },
  {
    id: "violet-aura",
    label: "Vũ trụ Tím",
    swatch: "linear-gradient(135deg,#a78bfa,#4c1d95)",
    fx: { outerGlowEnabled: true, outerGlowColor: "#8b5cf6", outerGlowBlur: 26 },
  },
];

// ============================================================================
// 7. SMART LAYER HARMONIZE — KHỚP ÁNH SÁNG NỀN + TẠO BÓNG ĐỔ 3D THỰC (0Đ)
// Phân tích hướng sáng & tông màu môi trường từ các lớp nền phía dưới,
// tự động áp Color/Light Match lên chủ thể & sinh lớp Cast Shadow độc lập!
// ============================================================================

export function smartLayerHarmonize(
  doc: Ps26Doc,
  targetLayer: Ps26Layer,
  intensity = 0.72
): { shadowLayer: Ps26Layer; summary: string } | null {
  const idx = doc.layers.findIndex((l) => l.id === targetLayer.id);
  if (idx < 0) return null;

  const { width: w, height: h } = doc;
  // 1. Render các lớp nền phía dưới chủ thể để đo ánh sáng môi trường & hướng sáng
  const bgCanvas = createBlankCanvas(w, h, "#e2e8f0");
  const bgCtx = bgCanvas.getContext("2d");
  if (!bgCtx) return null;

  if (idx > 0) {
    bgCtx.clearRect(0, 0, w, h);
    for (let i = 0; i < idx; i++) {
      const l = doc.layers[i];
      if (!l || !l.visible) continue;
      bgCtx.save();
      bgCtx.globalAlpha = l.opacity;
      bgCtx.globalCompositeOperation = l.blendMode;
      bgCtx.drawImage(renderLayerWithMask(l), l.x, l.y);
      bgCtx.restore();
    }
  }

  const bgData = bgCtx.getImageData(0, 0, w, h).data;
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let bgCnt = 0;
  let leftLum = 0;
  let rightLum = 0;
  const step = Math.max(2, Math.floor(Math.max(w, h) / 140));

  for (let y = 0; y < h; y += step) {
    for (let x = 0; x < w; x += step) {
      const pIdx = (y * w + x) * 4;
      if ((bgData[pIdx + 3] ?? 0) < 20) continue;
      const r = bgData[pIdx] ?? 128;
      const g = bgData[pIdx + 1] ?? 128;
      const b = bgData[pIdx + 2] ?? 128;
      sumR += r;
      sumG += g;
      sumB += b;
      bgCnt++;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (x < w / 2) leftLum += lum;
      else rightLum += lum;
    }
  }

  const avgBgR = bgCnt > 0 ? sumR / bgCnt : 160;
  const avgBgG = bgCnt > 0 ? sumG / bgCnt : 175;
  const avgBgB = bgCnt > 0 ? sumB / bgCnt : 195;
  const avgBgLum = 0.299 * avgBgR + 0.587 * avgBgG + 0.114 * avgBgB;

  // Hướng bóng đổ ngược phía nguồn sáng mạnh hơn
  const shadowDirX = leftLum >= rightLum ? 1 : -1;

  // 2. Đo bounding box & ánh sáng trung bình hiện tại của lớp chủ thể
  const subjCtx = targetLayer.canvas.getContext("2d");
  if (!subjCtx) return null;
  const sw = targetLayer.canvas.width;
  const sh = targetLayer.canvas.height;
  const subjImg = subjCtx.getImageData(0, 0, sw, sh);
  const sd = subjImg.data;

  let minX = sw;
  let minY = sh;
  let maxX = -1;
  let maxY = -1;
  let sLumSum = 0;
  let sCnt = 0;

  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const pIdx = (y * sw + x) * 4;
      if ((sd[pIdx + 3] ?? 0) > 25) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
        if ((x & 3) === 0 && (y & 3) === 0) {
          sLumSum +=
            0.299 * (sd[pIdx] ?? 0) +
            0.587 * (sd[pIdx + 1] ?? 0) +
            0.114 * (sd[pIdx + 2] ?? 0);
          sCnt++;
        }
      }
    }
  }
  if (maxX <= minX || maxY <= minY) return null;

  const avgSubjLum = sCnt > 0 ? sLumSum / sCnt : 128;
  const k = Math.max(0.15, Math.min(1, intensity));
  const lumDelta = (avgBgLum - avgSubjLum) * 0.28 * k;
  const tintBlend = 0.18 * k;

  // Áp Color/Light Match mềm lên lớp chủ thể (giữ nguyên độ chi tiết & lỗ chân lông)
  for (let i = 0; i < sw * sh; i++) {
    const pIdx = i * 4;
    if ((sd[pIdx + 3] ?? 0) < 12) continue;
    const r = (sd[pIdx] ?? 0) + lumDelta;
    const g = (sd[pIdx + 1] ?? 0) + lumDelta;
    const b = (sd[pIdx + 2] ?? 0) + lumDelta;
    sd[pIdx] = Math.max(0, Math.min(255, Math.round(r * (1 - tintBlend) + avgBgR * tintBlend)));
    sd[pIdx + 1] = Math.max(0, Math.min(255, Math.round(g * (1 - tintBlend) + avgBgG * tintBlend)));
    sd[pIdx + 2] = Math.max(0, Math.min(255, Math.round(b * (1 - tintBlend) + avgBgB * tintBlend)));
  }
  subjCtx.putImageData(subjImg, 0, 0);

  // 3. Tạo Layer Bóng đổ 3D Cast Shadow độc lập dưới chân chủ thể (chỉnh mờ/di chuyển thoải mái)
  const shadowCanvas = createBlankCanvas(w, h);
  const shCtx = shadowCanvas.getContext("2d");
  if (shCtx) {
    const bw = maxX - minX;
    const bh = maxY - minY;
    const footCx = targetLayer.x + minX + bw / 2 + shadowDirX * Math.min(34, bw * 0.12);
    const footCy = targetLayer.y + maxY - Math.min(10, bh * 0.03);
    const rx = Math.max(24, bw * 0.44);
    const ry = Math.max(10, bh * 0.085);

    shCtx.save();
    shCtx.filter = `blur(${Math.max(8, Math.round(rx * 0.14))}px)`;
    const g = shCtx.createRadialGradient(footCx, footCy, 2, footCx, footCy, rx);
    g.addColorStop(0, "rgba(2, 6, 23, 0.72)");
    g.addColorStop(0.65, "rgba(2, 6, 23, 0.34)");
    g.addColorStop(1, "rgba(2, 6, 23, 0)");
    shCtx.translate(footCx, footCy);
    shCtx.scale(1, ry / rx);
    shCtx.fillStyle = g;
    shCtx.beginPath();
    shCtx.arc(0, 0, rx, 0, Math.PI * 2);
    shCtx.fill();
    shCtx.restore();
  }

  const shadowLayer: Ps26Layer = {
    id: createPs26Id("shadow3d"),
    name: `Bóng 3D (${targetLayer.name})`,
    visible: true,
    locked: false,
    opacity: 0.65,
    blendMode: "multiply",
    x: 0,
    y: 0,
    canvas: shadowCanvas,
  };

  return {
    shadowLayer,
    summary: `Smart Harmonize: Đã khớp tông sáng môi trường (${Math.round(avgBgLum)}/255) & tạo lớp Bóng 3D hướng ${shadowDirX > 0 ? "phải" : "trái"}!`,
  };
}

// ============================================================================
// 8. GIAI ĐOẠN 2: CONTENT-AWARE ERASE (0Đ) · INPAINT HỘP CHỮ · OUTPAINT ·
//    GHÉP GENERATIVE FILL THÀNH LAYER MỚI CÓ LAYER MASK (NON-DESTRUCTIVE)
// ============================================================================

/**
 * Xóa vật thể thông minh 0đ (Content-Aware Fill) trực tiếp trong vùng chọn Marching Ants
 * Dùng kỹ thuật Multi-pass Boundary Diffusion từ viền ngoài vùng chọn hội tụ vào tâm
 */
export function contentAwareEraseSelection(
  layer: Ps26Layer,
  selection: Ps26Selection,
  docW: number,
  docH: number
): boolean {
  const ctx = layer.canvas.getContext("2d");
  if (!ctx) return false;
  const w = layer.canvas.width;
  const h = layer.canvas.height;
  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Bản đồ đánh dấu các pixel cần lấp đầy (1 = chưa lấp, 0 = đã có dữ liệu thật)
  const hole = new Uint8Array(w * h);
  let holeCount = 0;

  for (let y = 0; y < h; y++) {
    const dy = y + layer.y;
    if (dy < 0 || dy >= docH) continue;
    for (let x = 0; x < w; x++) {
      const dx = x + layer.x;
      if (dx < 0 || dx >= docW) continue;
      if ((selection.mask[dy * docW + dx] ?? 0) > 127) {
        hole[y * w + x] = 1;
        holeCount++;
      }
    }
  }
  if (holeCount === 0) return false;

  // Bước 1: Quét lặp từ ngoài biên vào trong (Onion-peel Inpainting)
  const maxPasses = Math.min(180, Math.ceil(Math.max(selection.bounds.w, selection.bounds.h) * 0.75) + 4);
  for (let pass = 0; pass < maxPasses && holeCount > 0; pass++) {
    const filledNow: number[] = [];
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const pos = y * w + x;
        if (hole[pos] !== 1) continue;

        let sr = 0;
        let sg = 0;
        let sb = 0;
        let sa = 0;
        let wSum = 0;

        for (let oy = -2; oy <= 2; oy++) {
          const ny = y + oy;
          if (ny < 0 || ny >= h) continue;
          for (let ox = -2; ox <= 2; ox++) {
            const nx = x + ox;
            if (nx < 0 || nx >= w) continue;
            const nPos = ny * w + nx;
            if (hole[nPos] === 1) continue;
            const wt = 1 / (Math.abs(ox) + Math.abs(oy));
            const nIdx = nPos * 4;
            sr += (d[nIdx] ?? 0) * wt;
            sg += (d[nIdx + 1] ?? 0) * wt;
            sb += (d[nIdx + 2] ?? 0) * wt;
            sa += (d[nIdx + 3] ?? 255) * wt;
            wSum += wt;
          }
        }

        if (wSum > 0) {
          const idx = pos * 4;
          // Thêm nhiễu hạt cực nhẹ (±3) giúp kết cấu da/tường/trời tự nhiên không bị bệt nhựa
          const grain = (Math.random() - 0.5) * 5;
          d[idx] = Math.max(0, Math.min(255, Math.round(sr / wSum + grain)));
          d[idx + 1] = Math.max(0, Math.min(255, Math.round(sg / wSum + grain)));
          d[idx + 2] = Math.max(0, Math.min(255, Math.round(sb / wSum + grain)));
          d[idx + 3] = Math.max(0, Math.min(255, Math.round(sa / wSum)));
          filledNow.push(pos);
        }
      }
    }
    if (filledNow.length === 0) break;
    for (const p of filledNow) {
      hole[p] = 0;
      holeCount--;
    }
  }

  // Bước 2: Làm mịn nhẹ bên trong vùng vừa lấp để khử vết nối
  const b = selection.bounds;
  const x0 = Math.max(1, b.x - layer.x);
  const y0 = Math.max(1, b.y - layer.y);
  const x1 = Math.min(w - 2, b.x - layer.x + b.w);
  const y1 = Math.min(h - 2, b.y - layer.y + b.h);
  const copy = new Uint8ClampedArray(d);

  for (let y = y0; y <= y1; y++) {
    const dy = y + layer.y;
    if (dy < 0 || dy >= docH) continue;
    for (let x = x0; x <= x1; x++) {
      const dx = x + layer.x;
      if (dx < 0 || dx >= docW || (selection.mask[dy * docW + dx] ?? 0) <= 127) continue;
      const idx = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const avg =
          ((copy[idx + c] ?? 0) * 2 +
            (copy[((y - 1) * w + x) * 4 + c] ?? 0) +
            (copy[((y + 1) * w + x) * 4 + c] ?? 0) +
            (copy[(y * w + x - 1) * 4 + c] ?? 0) +
            (copy[(y * w + x + 1) * 4 + c] ?? 0)) /
          6;
        d[idx + c] = Math.round(avg);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return true;
}

/** Xóa sạch một vùng chữ hình chữ nhật trên nền ảnh bằng nội suy màu viền xung quanh (dùng cho Decompose-to-Layers) */
export function inpaintRectOnCanvas(
  canvas: HTMLCanvasElement,
  rx: number,
  ry: number,
  rw: number,
  rh: number
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const x0 = Math.max(1, Math.floor(rx - 4));
  const y0 = Math.max(1, Math.floor(ry - 4));
  const x1 = Math.min(w - 2, Math.ceil(rx + rw + 4));
  const y1 = Math.min(h - 2, Math.ceil(ry + rh + 4));
  if (x1 <= x0 || y1 <= y0) return;

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // Nội suy 2 chiều từ viền trên/dưới/trái/phải của hộp chữ
  for (let y = y0; y <= y1; y++) {
    const ty = (y - y0) / Math.max(1, y1 - y0);
    for (let x = x0; x <= x1; x++) {
      const tx = (x - x0) / Math.max(1, x1 - x0);
      const topIdx = ((y0 - 1) * w + x) * 4;
      const botIdx = ((y1 + 1) * w + x) * 4;
      const lftIdx = (y * w + (x0 - 1)) * 4;
      const rgtIdx = (y * w + (x1 + 1)) * 4;
      const dstIdx = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const vVert = (d[topIdx + c] ?? 0) * (1 - ty) + (d[botIdx + c] ?? 0) * ty;
        const vHorz = (d[lftIdx + c] ?? 0) * (1 - tx) + (d[rgtIdx + c] ?? 0) * tx;
        d[dstIdx + c] = Math.round(vVert * 0.62 + vHorz * 0.38);
      }
      d[dstIdx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);
}

/** Chuẩn bị ảnh gọn nhẹ (<= 1024px) kèm vùng chọn đỏ bán trong suốt để gửi lên AI Generative Fill */
export function buildGenerativeFillPayload(
  doc: Ps26Doc,
  selection: Ps26Selection | null
): { base64: string; mimeType: string; selectionDesc: string } {
  const comp = buildCompositeCanvas(doc, false);
  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(doc.width, doc.height, 1));
  const sw = Math.max(64, Math.round(doc.width * scale));
  const sh = Math.max(64, Math.round(doc.height * scale));
  const out = createBlankCanvas(sw, sh, "#ffffff");
  const ctx = out.getContext("2d");

  let desc = "toàn ảnh";
  if (ctx) {
    ctx.drawImage(comp, 0, 0, sw, sh);
    if (selection) {
      // Vẽ lớp phủ đỏ bán trong suốt đúng vùng chọn để AI nhận diện chính xác tuyệt đối
      const maskC = createBlankCanvas(doc.width, doc.height);
      const mCtx = maskC.getContext("2d");
      if (mCtx) {
        const mImg = mCtx.createImageData(doc.width, doc.height);
        for (let i = 0; i < doc.width * doc.height; i++) {
          if ((selection.mask[i] ?? 0) > 127) {
            const idx = i * 4;
            mImg.data[idx] = 255;
            mImg.data[idx + 1] = 30;
            mImg.data[idx + 2] = 60;
            mImg.data[idx + 3] = 145;
          }
        }
        mCtx.putImageData(mImg, 0, 0);
        ctx.drawImage(maskC, 0, 0, sw, sh);
      }
      const b = selection.bounds;
      desc = `từ (${Math.round((b.x / doc.width) * 100)}%, ${Math.round((b.y / doc.height) * 100)}%) rộng ${Math.round((b.w / doc.width) * 100)}% cao ${Math.round((b.h / doc.height) * 100)}%`;
    }
  }

  const dataUrl = out.toDataURL("image/jpeg", 0.88);
  return {
    base64: dataUrl.split(",")[1] ?? "",
    mimeType: "image/jpeg",
    selectionDesc: desc,
  };
}

/** Tạo Layer mới kèm Layer Mask mềm từ ảnh Generative Fill trả về (Non-Destructive) */
export async function createMaskedGenFillLayer(
  doc: Ps26Doc,
  generatedDataUrl: string,
  selection: Ps26Selection | null,
  label: string
): Promise<Ps26Layer> {
  const img = await loadImg(generatedDataUrl);
  const c = createBlankCanvas(doc.width, doc.height);
  c.getContext("2d")?.drawImage(img, 0, 0, doc.width, doc.height);

  let maskCanvas: HTMLCanvasElement | undefined;
  if (selection) {
    maskCanvas = createBlankCanvas(doc.width, doc.height, "#000000");
    const mCtx = maskCanvas.getContext("2d");
    if (mCtx) {
      const mImg = mCtx.createImageData(doc.width, doc.height);
      for (let i = 0; i < doc.width * doc.height; i++) {
        const v = (selection.mask[i] ?? 0) > 127 ? 255 : 0;
        const idx = i * 4;
        mImg.data[idx] = v;
        mImg.data[idx + 1] = v;
        mImg.data[idx + 2] = v;
        mImg.data[idx + 3] = 255;
      }
      mCtx.putImageData(mImg, 0, 0);
      // Làm mềm biên mặt nạ (Feather 2px) giúp ảnh ghép khớp hoàn hảo
      const soft = cloneCanvas(maskCanvas);
      mCtx.clearRect(0, 0, doc.width, doc.height);
      mCtx.filter = "blur(2.5px)";
      mCtx.drawImage(soft, 0, 0);
      mCtx.filter = "none";
    }
  }

  return {
    id: createPs26Id("genfill"),
    name: `AI Fill: ${label.slice(0, 20)}`,
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: "source-over",
    x: 0,
    y: 0,
    canvas: c,
    maskCanvas,
    maskEnabled: Boolean(maskCanvas),
  };
}

/** Mở rộng khung ảnh 4 hướng (Outpaint) — bản mở rộng cục bộ 0đ dự phòng mượt mà */
export function buildOutpaintExpandedDoc(
  doc: Ps26Doc,
  padRatio = 0.16
): { expandedDoc: Ps26Doc; previewBase64: string } {
  const padX = Math.max(40, Math.round(doc.width * padRatio));
  const padY = Math.max(40, Math.round(doc.height * padRatio));
  const nw = doc.width + padX * 2;
  const nh = doc.height + padY * 2;

  const comp = buildCompositeCanvas(doc, false);

  // Lớp nền mở rộng cục bộ (kéo dãn mượt cạnh viền + blur làm nền dự phòng tức thì)
  const bgExt = createBlankCanvas(nw, nh, "#ffffff");
  const bCtx = bgExt.getContext("2d");
  if (bCtx) {
    bCtx.filter = "blur(18px)";
    bCtx.drawImage(comp, 0, 0, nw, nh);
    bCtx.filter = "none";
    bCtx.drawImage(comp, padX, padY);
  }

  // Ảnh có viền trắng sạch để gửi AI Outpaint vẽ tiếp bối cảnh thực
  const forAi = createBlankCanvas(nw, nh, "#ffffff");
  forAi.getContext("2d")?.drawImage(comp, padX, padY);
  const scale = Math.min(1, 1024 / Math.max(nw, nh, 1));
  const aiSmall = createBlankCanvas(Math.round(nw * scale), Math.round(nh * scale), "#ffffff");
  aiSmall.getContext("2d")?.drawImage(forAi, 0, 0, aiSmall.width, aiSmall.height);

  const shiftedLayers: Ps26Layer[] = doc.layers.map((l) => {
    const c = createBlankCanvas(nw, nh);
    c.getContext("2d")?.drawImage(l.canvas, l.x + padX, l.y + padY);
    let m: HTMLCanvasElement | undefined;
    if (l.maskCanvas) {
      m = createBlankCanvas(nw, nh, "#ffffff");
      m.getContext("2d")?.drawImage(l.maskCanvas, l.x + padX, l.y + padY);
    }
    return { ...l, x: 0, y: 0, canvas: c, maskCanvas: m };
  });

  const extBgLayer: Ps26Layer = {
    id: createPs26Id("outpaint_bg"),
    name: "Outpaint Background",
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: "source-over",
    x: 0,
    y: 0,
    canvas: bgExt,
  };

  return {
    expandedDoc: {
      ...doc,
      width: nw,
      height: nh,
      layers: [extBgLayer, ...shiftedLayers],
      activeLayerId: extBgLayer.id,
      selection: null,
    },
    previewBase64: aiSmall.toDataURL("image/jpeg", 0.88).split(",")[1] ?? "",
  };
}
