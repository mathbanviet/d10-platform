"use client";

import type { BlendMode as PsdBlendMode, Layer as PsdLayer, Psd } from "ag-psd";
import {
  createLayerId,
  FONT_FAMILIES,
  renderDocToCanvas,
  renderSingleLayerCanvas,
  type BlendMode,
  type ImageLayer,
  type StudioDoc,
  type StudioLayer,
  type TextLayer,
} from "./studioEngine";

// ============================================================================
// PHOTOSOP 26 PRO — BỘ CODEC ĐỌC / GHI ĐỊNH DẠNG CHUYÊN NGHIỆP (100% TỰ CHỦ)
// Hỗ trợ đọc & ghi .PSD nhiều Layer (ag-psd), đọc .AI & .PDF (pdfjs-dist),
// đọc .SVG vector nguyên bản, .huyps.json và các định dạng ảnh PNG/JPG/WebP.
// ============================================================================

const PSD_TO_CANVAS_BLEND: Partial<Record<PsdBlendMode, BlendMode>> = {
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

const CANVAS_TO_PSD_BLEND: Record<BlendMode, PsdBlendMode> = {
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

function psdColorToHex(color: unknown): string {
  if (!color || typeof color !== "object") return "#ffffff";
  const c = color as { r?: number; g?: number; b?: number };
  if (typeof c.r === "number" && typeof c.g === "number" && typeof c.b === "number") {
    const r = Math.max(0, Math.min(255, Math.round(c.r)));
    const g = Math.max(0, Math.min(255, Math.round(c.g)));
    const b = Math.max(0, Math.min(255, Math.round(c.b)));
    return (
      "#" +
      [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")
    );
  }
  return "#ffffff";
}

function stripExt(filename: string): string {
  return filename.replace(/\.[^.]+$/, "").trim() || "Tài liệu Photopro";
}

/** Giải nén cây Layer trong file .PSD thành danh sách StudioLayer theo thứ tự dưới -> trên */
function collectPsdLayers(
  children: PsdLayer[] | undefined,
  out: StudioLayer[],
  parentVisible = true,
  parentOpacity = 1,
  groupPrefix = ""
) {
  if (!children || children.length === 0) return;

  for (const child of children) {
    const visible = parentVisible && !child.hidden;
    const rawOpacity =
      typeof child.opacity === "number"
        ? child.opacity > 1
          ? child.opacity / 255
          : child.opacity
        : 1;
    const opacity = Math.max(0.01, Math.min(1, rawOpacity * parentOpacity));
    const blendMode =
      (child.blendMode ? PSD_TO_CANVAS_BLEND[child.blendMode] : undefined) ??
      "source-over";
    const layerName =
      (groupPrefix ? `${groupPrefix} / ` : "") + (child.name || "Layer PSD");

    // Nếu là thư mục Group Layer -> duyệt tiếp các lớp con
    if (child.children && child.children.length > 0) {
      collectPsdLayers(child.children, out, visible, opacity, child.name || "");
      continue;
    }

    const left = Math.round(child.left ?? 0);
    const top = Math.round(child.top ?? 0);
    const right = Math.round(child.right ?? left);
    const bottom = Math.round(child.bottom ?? top);
    const w = Math.max(1, right - left);
    const h = Math.max(1, bottom - top);

    // Ưu tiên nếu là lớp Text đơn giản (có text nhưng không có canvas hiệu ứng quá đặc biệt)
    if (child.text && child.text.text && !child.canvas) {
      const style = child.text.style;
      const fontSize = Math.max(12, Math.round(style?.fontSize ?? 36));
      const textLayer: TextLayer = {
        id: createLayerId("psdtxt"),
        kind: "text",
        name: layerName.slice(0, 32),
        visible,
        locked: false,
        x: left,
        y: top,
        w: Math.max(w, 120),
        h: Math.max(h, Math.round(fontSize * 1.6)),
        rotation: 0,
        opacity,
        blendMode,
        text: child.text.text.replace(/\r/g, "\n"),
        fontSize,
        fontFamily: FONT_FAMILIES[0],
        bold: Boolean(style?.fauxBold),
        italic: Boolean(style?.fauxItalic),
        color: psdColorToHex(style?.fillColor),
        align: "left",
        strokeColor: "transparent",
        strokeWidth: 0,
        shadowColor: "transparent",
        shadowBlur: 0,
        bgColor: "transparent",
        padding: 4,
        borderRadius: 0,
      };
      out.push(textLayer);
      continue;
    }

    if (child.canvas) {
      const src = child.canvas.toDataURL("image/png");
      const imgLayer: ImageLayer = {
        id: createLayerId("psd"),
        kind: "image",
        name: layerName.slice(0, 32),
        visible,
        locked: false,
        x: left,
        y: top,
        w: Math.max(1, child.canvas.width || w),
        h: Math.max(1, child.canvas.height || h),
        rotation: 0,
        opacity,
        blendMode,
        src,
        brightness: 100,
        contrast: 100,
        saturation: 100,
        hue: 0,
        blur: 0,
        lut: "none",
        borderRadius: 0,
        flipX: false,
        flipY: false,
      };
      out.push(imgLayer);
    }
  }
}

/** Đọc trực tiếp tệp .PSD thành StudioDoc giữ nguyên toàn bộ Layer & vị trí */
export async function importPsdFile(
  file: File
): Promise<{ doc: StudioDoc; summary: string }> {
  const { readPsd } = await import("ag-psd");
  const buffer = await file.arrayBuffer();
  const psd = readPsd(buffer, {
    skipThumbnail: true,
  });

  const width = Math.max(64, Math.round(psd.width || 1280));
  const height = Math.max(64, Math.round(psd.height || 720));
  const layers: StudioLayer[] = [];

  collectPsdLayers(psd.children, layers);

  // Fallback nếu tệp PSD chỉ có ảnh gộp tổng hợp (composite) mà không lưu dữ liệu từng lớp
  if (layers.length === 0 && psd.canvas) {
    layers.push({
      id: createLayerId("psd_flat"),
      kind: "image",
      name: `${stripExt(file.name)} (Composite)`,
      visible: true,
      locked: false,
      x: 0,
      y: 0,
      w: width,
      h: height,
      rotation: 0,
      opacity: 1,
      blendMode: "source-over",
      src: psd.canvas.toDataURL("image/png"),
      brightness: 100,
      contrast: 100,
      saturation: 100,
      hue: 0,
      blur: 0,
      lut: "none",
      borderRadius: 0,
      flipX: false,
      flipY: false,
    });
  }

  const doc: StudioDoc = {
    title: stripExt(file.name),
    width,
    height,
    background: "transparent",
    layers,
  };

  return {
    doc,
    summary: `Đã mở tệp .PSD "${file.name}" (${width}×${height} px • tách thành ${layers.length} lớp độc lập)!`,
  };
}

/** Xuất StudioDoc thành tệp .PSD chuẩn Adobe Photoshop giữ nguyên đầy đủ từng Layer */
export async function exportPsdBlob(doc: StudioDoc): Promise<Blob> {
  const { writePsd } = await import("ag-psd");

  // 1. Render ảnh tổng hợp composite cho các trình xem nhanh (Windows/macOS/Photoshop preview)
  const compositeCanvas = document.createElement("canvas");
  compositeCanvas.width = doc.width;
  compositeCanvas.height = doc.height;
  const compCtx = compositeCanvas.getContext("2d");
  if (compCtx) {
    await renderDocToCanvas(compCtx, doc, { drawCheckerIfTransparent: false });
  }

  const psdChildren: PsdLayer[] = [];

  // 2. Đóng gói lớp nền Artboard nếu không trong suốt
  if (doc.background !== "transparent") {
    const bgCanvas = document.createElement("canvas");
    bgCanvas.width = doc.width;
    bgCanvas.height = doc.height;
    const bgCtx = bgCanvas.getContext("2d");
    if (bgCtx) {
      if (doc.backgroundGradientTo) {
        const g = bgCtx.createLinearGradient(0, 0, doc.width, doc.height);
        g.addColorStop(0, doc.background);
        g.addColorStop(1, doc.backgroundGradientTo);
        bgCtx.fillStyle = g;
      } else {
        bgCtx.fillStyle = doc.background;
      }
      bgCtx.fillRect(0, 0, doc.width, doc.height);
    }
    psdChildren.push({
      name: "Background",
      left: 0,
      top: 0,
      opacity: 1,
      hidden: false,
      blendMode: "normal",
      canvas: bgCanvas,
    });
  }

  // 3. Đóng gói từng Layer độc lập
  for (const layer of doc.layers) {
    const layerCanvas = await renderSingleLayerCanvas(
      layer,
      doc.width,
      doc.height
    );
    psdChildren.push({
      name: layer.name || "Layer",
      left: 0,
      top: 0,
      opacity: Math.max(0, Math.min(1, layer.opacity)),
      hidden: !layer.visible,
      blendMode: CANVAS_TO_PSD_BLEND[layer.blendMode] ?? "normal",
      canvas: layerCanvas,
    });
  }

  const psd: Psd = {
    width: doc.width,
    height: doc.height,
    channels: 4,
    bitsPerChannel: 8,
    canvas: compositeCanvas,
    children: psdChildren,
  };

  const arrayBuffer = writePsd(psd, {
    generateThumbnail: true,
    invalidateTextLayers: true,
  });

  return new Blob([arrayBuffer], { type: "image/vnd.adobe.photoshop" });
}

/**
 * Đọc tệp .PDF và .AI (Adobe Illustrator lưu kèm PDF Compatible Stream)
 * Chạy hoàn toàn cục bộ bằng pdfjs-dist + worker tại /workers/pdf.worker.min.mjs
 */
export async function importPdfOrAiFile(
  file: File
): Promise<{ doc: StudioDoc; summary: string }> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = "/workers/pdf.worker.min.mjs";

  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data });
  const pdfDoc = await loadingTask.promise;

  const totalPages = pdfDoc.numPages;
  const pagesToImport = Math.min(totalPages, 5);
  const layers: StudioLayer[] = [];
  let docW = 1280;
  let docH = 720;

  for (let p = 1; p <= pagesToImport; p++) {
    const page = await pdfDoc.getPage(p);
    const baseVp = page.getViewport({ scale: 1 });
    const targetScale = Math.min(
      2.2,
      Math.max(1.2, 1600 / Math.max(baseVp.width, baseVp.height, 1))
    );
    const viewport = page.getViewport({ scale: targetScale });
    const w = Math.round(viewport.width);
    const h = Math.round(viewport.height);

    if (p === 1) {
      docW = w;
      docH = h;
    }

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      await page.render({ canvas, canvasContext: ctx, viewport }).promise;
      layers.push({
        id: createLayerId("pdf"),
        kind: "image",
        name:
          pagesToImport === 1
            ? `${stripExt(file.name)}`
            : `Trang ${p} / ${totalPages}`,
        visible: p === 1,
        locked: false,
        x: 0,
        y: 0,
        w,
        h,
        rotation: 0,
        opacity: 1,
        blendMode: "source-over",
        src: canvas.toDataURL("image/png"),
        brightness: 100,
        contrast: 100,
        saturation: 100,
        hue: 0,
        blur: 0,
        lut: "none",
        borderRadius: 0,
        flipX: false,
        flipY: false,
      });
    }
  }

  await loadingTask.destroy();

  const ext = file.name.toLowerCase().endsWith(".ai") ? ".AI" : ".PDF";
  return {
    doc: {
      title: stripExt(file.name),
      width: docW,
      height: docH,
      background: "#ffffff",
      layers,
    },
    summary: `Đã mở tệp ${ext} "${file.name}" (${docW}×${docH} px • nhập ${layers.length}/${totalPages} trang thành Layer HD)!`,
  };
}

/** Đọc tệp Vector .SVG nguyên bản sắc nét (giữ đúng khung nhìn viewBox) */
export async function importSvgFile(
  file: File
): Promise<{ doc: StudioDoc; summary: string }> {
  const rawSvg = await file.text();
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(rawSvg, "image/svg+xml");
  const svgEl = xmlDoc.querySelector("svg");

  let w = 1080;
  let h = 1080;
  if (svgEl) {
    const vb = svgEl.getAttribute("viewBox");
    if (vb) {
      const nums = vb
        .trim()
        .split(/[\s,]+/)
        .map(Number);
      if (nums.length === 4 && (nums[2] ?? 0) > 0 && (nums[3] ?? 0) > 0) {
        w = Math.round(nums[2] ?? 1080);
        h = Math.round(nums[3] ?? 1080);
      }
    } else {
      const aw = parseFloat(svgEl.getAttribute("width") || "");
      const ah = parseFloat(svgEl.getAttribute("height") || "");
      if (aw > 0 && ah > 0) {
        w = Math.round(aw);
        h = Math.round(ah);
      }
    }
  }

  // Phóng chuẩn nếu SVG quá nhỏ (icon 24x24 -> 720x720) để dễ thiết kế
  const scaleUp = Math.max(w, h) < 400 ? Math.round(800 / Math.max(w, h, 1)) : 1;
  const docW = Math.min(2400, Math.max(300, w * scaleUp));
  const docH = Math.min(2400, Math.max(300, h * scaleUp));

  const dataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(rawSvg)}`;
  const layer: ImageLayer = {
    id: createLayerId("svg"),
    kind: "image",
    name: `${stripExt(file.name)} (Vector SVG)`,
    visible: true,
    locked: false,
    x: 0,
    y: 0,
    w: docW,
    h: docH,
    rotation: 0,
    opacity: 1,
    blendMode: "source-over",
    src: dataUri,
    brightness: 100,
    contrast: 100,
    saturation: 100,
    hue: 0,
    blur: 0,
    lut: "none",
    borderRadius: 0,
    flipX: false,
    flipY: false,
  };

  return {
    doc: {
      title: stripExt(file.name),
      width: docW,
      height: docH,
      background: "transparent",
      layers: [layer],
    },
    summary: `Đã mở Vector .SVG "${file.name}" (${docW}×${docH} px — giữ nguyên độ sắc nét vô cực)!`,
  };
}

/** Đọc ảnh thường (PNG/JPG/WebP/GIF) thành tài liệu thiết kế mới khớp đúng độ phân giải ảnh */
function importRasterImageFile(
  file: File
): Promise<{ doc: StudioDoc; summary: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không đọc được tệp ảnh."));
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        reject(new Error("Dữ liệu ảnh không hợp lệ."));
        return;
      }
      const dataUrl = reader.result;
      const img = new Image();
      img.onerror = () => reject(new Error("Định dạng ảnh không hỗ trợ."));
      img.onload = () => {
        const maxDim = 2200;
        const scale = Math.min(
          1,
          maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
        );
        const w = Math.max(64, Math.round((img.naturalWidth || 1280) * scale));
        const h = Math.max(64, Math.round((img.naturalHeight || 720) * scale));
        const layer: ImageLayer = {
          id: createLayerId("img"),
          kind: "image",
          name: stripExt(file.name).slice(0, 32),
          visible: true,
          locked: false,
          x: 0,
          y: 0,
          w,
          h,
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          src: dataUrl,
          brightness: 100,
          contrast: 100,
          saturation: 100,
          hue: 0,
          blur: 0,
          lut: "none",
          borderRadius: 0,
          flipX: false,
          flipY: false,
        };
        resolve({
          doc: {
            title: stripExt(file.name),
            width: w,
            height: h,
            background: "transparent",
            layers: [layer],
          },
          summary: `Đã mở ảnh "${file.name}" (${w}×${h} px) trong Photosop 26 pro!`,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/** Bộ điều phối mở mọi định dạng tệp thiết kế: .PSD, .AI, .PDF, .SVG, .huyps.json, PNG/JPG/WebP */
export async function importAnyDesignFile(
  file: File
): Promise<{ doc: StudioDoc; summary: string }> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith(".psd")) {
    return importPsdFile(file);
  }
  if (lower.endsWith(".pdf") || lower.endsWith(".ai")) {
    try {
      return await importPdfOrAiFile(file);
    } catch {
      throw new Error(
        lower.endsWith(".ai")
          ? 'Tệp .AI này được lưu không kèm luồng PDF tương thích. Bạn có thể bấm nút "Photosop Pro" dự phòng kế bên để mở tệp .AI đời cũ!'
          : "Không đọc được tệp .PDF này (có thể bị mã hóa mật khẩu)."
      );
    }
  }
  if (lower.endsWith(".svg")) {
    return importSvgFile(file);
  }
  if (lower.endsWith(".json")) {
    const raw = await file.text();
    const parsed = JSON.parse(raw) as StudioDoc;
    if (!parsed?.width || !parsed?.height || !Array.isArray(parsed.layers)) {
      throw new Error("Tệp dự án .huyps.json không đúng cấu trúc.");
    }
    return {
      doc: parsed,
      summary: `Đã mở dự án "${parsed.title}" (${parsed.layers.length} lớp)!`,
    };
  }
  return importRasterImageFile(file);
}
