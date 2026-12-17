"use client";

import type { BlendMode as PsdBlendMode, Layer as PsdLayer, Psd } from "ag-psd";
import { PDFDocument } from "pdf-lib";
import {
  BLEND_MODE_OPTIONS,
  removeBackgroundOneClick,
  type BlendMode,
  type LayerStyleFx,
} from "./studioEngine";

// ============================================================================
// PHOTOSOP 26 PRO — RASTER BITMAP ENGINE (CHUẨN PHOTOSHOP CS6 & PHOTOPEA)
// 100% TỰ VIẾT · 0% QUẢNG CÁO · MỖI LAYER LÀ 1 BITMAP CANVAS ĐỘC LẬP
// Hỗ trợ: Pixel Layers · Layer Mask · Marching Ants Selection (Rect/Ellipse/
// Lasso/Magic Wand) · Brush/Eraser/Clone Stamp/Spot Heal/Blur/Dodge/Burn ·
// Gradient/Paint Bucket · Histogram RGB · Adjustments · Pixel Filters ·
// Đọc/Ghi .PSD nhiều lớp · Mở .AI / .PDF / .SVG / Ảnh
// ============================================================================

export { BLEND_MODE_OPTIONS, removeBackgroundOneClick };
export type { BlendMode, LayerStyleFx };

export interface Ps26Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number; // 0..1
  blendMode: BlendMode;
  x: number; // offset dịch chuyển layer so với (0,0) của tài liệu
  y: number;
  canvas: HTMLCanvasElement; // Bitmap pixel kích thước (docW x docH) hoặc tự do
  maskCanvas?: HTMLCanvasElement; // Mặt nạ lớp trắng/đen (Alpha Mask)
  maskEnabled?: boolean;
  fx?: LayerStyleFx;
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
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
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
  | "sharpen"
  | "invert"
  | "desaturate"
  | "auto-contrast"
  | "noise"
  | "pixelate"
  | "emboss"
  | "vignette";

export function applyPixelFilterToLayer(
  layer: Ps26Layer,
  filterId: Ps26FilterId,
  selection: Ps26Selection | null,
  docW: number,
  docH: number
): void {
  const before = cloneCanvas(layer.canvas);
  const ctx = layer.canvas.getContext("2d");
  if (!ctx) return;
  const w = layer.canvas.width;
  const h = layer.canvas.height;

  if (filterId === "gaussian-blur") {
    const tmp = cloneCanvas(layer.canvas);
    ctx.clearRect(0, 0, w, h);
    ctx.filter = "blur(4px)";
    ctx.drawImage(tmp, 0, 0);
    ctx.filter = "none";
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
    } else if (filterId === "sharpen" || filterId === "emboss") {
      const out = ctx.createImageData(w, h);
      const o = out.data;
      const kernel =
        filterId === "sharpen"
          ? [0, -0.7, 0, -0.7, 3.8, -0.7, 0, -0.7, 0]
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
  format: "psd" | "png" | "jpg" | "webp" | "pdf"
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
      0.92
    );
    return;
  }

  if (format === "webp") {
    composite.toBlob(
      (b) => {
        if (b) download(b, `${slug}.webp`);
      },
      "image/webp",
      0.92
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
