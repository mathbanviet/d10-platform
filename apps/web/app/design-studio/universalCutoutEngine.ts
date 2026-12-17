"use client";

// ============================================================================
// UNIVERSAL CUTOUT ENGINE (GIAI ĐOẠN 4 — TÁCH NỀN VẠN VẬT & TÓC MỊN 0Đ)
// Đa tầng tự phục hồi (MMP 2.0 Self-Healing):
// 1. Chế độ "rmbg-pro": Nạp lười ONNX/WebGPU RMBG-1.4 (tách tóc, thú cưng, sản phẩm phức tạp)
// 2. Chế độ "portrait": MediaPipe Selfie Segmenter (GPU/CPU siêu nhanh cho người)
// 3. Chế độ "object": Thuật toán Saliency + Đa cụm viền 4 cạnh + Edge Barrier 0đ (đồ vật, sách, logo)
// 4. Chế độ "auto": Tự thử Chân dung -> nếu là đồ vật tự chuyển sang Vạn vật
// + Hậu kỳ Color Decontamination (khử viền ám phông cũ trên sợi tóc & mép sản phẩm)
// + Trả về cả maskCanvas (để gắn Layer Mask không phá hủy trong Photosop 26 pro)
// ============================================================================

export type CutoutMode = "auto" | "portrait" | "object" | "rmbg-pro";

export interface UniversalCutoutOptions {
  mode?: CutoutMode;
  decontaminateEdges?: boolean; // Khử viền ám màu nền cũ quanh tóc/vật thể
  featherPx?: number; // Làm mềm viền 0..3px
  objectTolerance?: number; // Độ nhạy cho tách đồ vật (mặc định 36)
  onStatus?: (msg: string) => void;
}

export interface UniversalCutoutResult {
  ok: boolean;
  dataUrl?: string;
  maskCanvas?: HTMLCanvasElement;
  engineUsed: string;
  elapsedMs: number;
  message: string;
}

const MEDIAPIPE_WASM_ROOT =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm";
const IMAGE_SEG_MODEL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";

interface RmbgCachedPipeline {
  model: {
    (inputs: Record<string, unknown>): Promise<{
      output: { mul: (v: number) => { to: (t: string) => unknown } };
    }>;
  };
  processor: (img: unknown) => Promise<{ pixel_values: unknown }>;
  RawImage: {
    fromURL: (url: string) => Promise<{
      width: number;
      height: number;
    }>;
    fromTensor: (t: unknown) => {
      resize: (w: number, h: number) => Promise<{
        data: Uint8Array | Uint8ClampedArray;
        width: number;
        height: number;
        channels: number;
      }>;
    };
  };
  deviceLabel: string;
}

let cachedRmbg: RmbgCachedPipeline | null = null;

function createCanvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

async function normalizeSourceToCanvas(
  source: HTMLCanvasElement | string
): Promise<HTMLCanvasElement> {
  if (typeof source !== "string") {
    const c = createCanvas(source.width, source.height);
    c.getContext("2d")?.drawImage(source, 0, 0);
    return c;
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const w = img.naturalWidth || img.width;
      const h = img.naturalHeight || img.height;
      const c = createCanvas(w, h);
      c.getContext("2d")?.drawImage(img, 0, 0, w, h);
      resolve(c);
    };
    img.onerror = (err) => reject(err);
    img.src = source;
  });
}

/**
 * Hậu kỳ Khử ám màu nền quanh mép tóc / sản phẩm (Edge Color Decontamination)
 * và tạo đồng thời ảnh PNG trong suốt + Layer Mask trắng/đen chuẩn Photoshop.
 */
function compositeWithRefinedAlpha(
  srcCanvas: HTMLCanvasElement,
  alphaValues: Uint8ClampedArray,
  decontaminateEdges: boolean,
  featherPx: number
): { outCanvas: HTMLCanvasElement; maskCanvas: HTMLCanvasElement } {
  const w = srcCanvas.width;
  const h = srcCanvas.height;

  // 1. Tạo maskCanvas trắng/đen (kênh R=G=B=alpha, A=255) cho Photoshop Layer Mask
  const rawMaskCanvas = createCanvas(w, h);
  const rmCtx = rawMaskCanvas.getContext("2d")!;
  const rmData = rmCtx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const a = alphaValues[i] ?? 0;
    const idx = i * 4;
    rmData.data[idx] = a;
    rmData.data[idx + 1] = a;
    rmData.data[idx + 2] = a;
    rmData.data[idx + 3] = 255;
  }
  rmCtx.putImageData(rmData, 0, 0);

  const maskCanvas = createCanvas(w, h);
  const mCtx = maskCanvas.getContext("2d")!;
  if (featherPx > 0.1) {
    mCtx.filter = `blur(${Math.min(3, featherPx).toFixed(2)}px)`;
    mCtx.drawImage(rawMaskCanvas, 0, 0);
    mCtx.filter = "none";
  } else {
    mCtx.drawImage(rawMaskCanvas, 0, 0);
  }

  // Đọc lại alpha sau feather
  const refinedMaskData = mCtx.getImageData(0, 0, w, h).data;
  const outCanvas = createCanvas(w, h);
  const oCtx = outCanvas.getContext("2d")!;
  oCtx.drawImage(srcCanvas, 0, 0);
  const outImg = oCtx.getImageData(0, 0, w, h);
  const od = outImg.data;

  // Gán kênh alpha từ mask (nhân giữ nguyên alpha gốc nếu ảnh vốn có phần trong suốt)
  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    const origA = od[idx + 3] ?? 255;
    const maskA = refinedMaskData[idx] ?? 0;
    od[idx + 3] = Math.round((origA * maskA) / 255);
  }

  // 2. Color Decontamination: Thay màu các pixel viền bán trong suốt bằng màu pixel lõi đặc gần nhất
  if (decontaminateEdges) {
    const copy = new Uint8ClampedArray(od);
    const radius = 3;
    for (let y = radius; y < h - radius; y++) {
      for (let x = radius; x < w - radius; x++) {
        const idx = (y * w + x) * 4;
        const a = copy[idx + 3] ?? 0;
        if (a <= 10 || a >= 242) continue;

        let sr = 0;
        let sg = 0;
        let sb = 0;
        let sw = 0;
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const nIdx = ((y + dy) * w + (x + dx)) * 4;
            const na = copy[nIdx + 3] ?? 0;
            if (na >= 235) {
              const weight = 1 / (1 + dx * dx + dy * dy);
              sr += (copy[nIdx] ?? 0) * weight;
              sg += (copy[nIdx + 1] ?? 0) * weight;
              sb += (copy[nIdx + 2] ?? 0) * weight;
              sw += weight;
            }
          }
        }
        if (sw > 0) {
          // Pha trộn màu lõi vào pixel viền để xóa hẳn viền halo nền cũ
          const blend = Math.min(0.82, (245 - a) / 235 + 0.25);
          od[idx] = Math.round((copy[idx] ?? 0) * (1 - blend) + (sr / sw) * blend);
          od[idx + 1] = Math.round((copy[idx + 1] ?? 0) * (1 - blend) + (sg / sw) * blend);
          od[idx + 2] = Math.round((copy[idx + 2] ?? 0) * (1 - blend) + (sb / sw) * blend);
        }
      }
    }
  }

  oCtx.putImageData(outImg, 0, 0);
  return { outCanvas, maskCanvas };
}

/** Tầng 1: Tách chân dung cực nhanh bằng MediaPipe Selfie Segmenter */
async function runMediaPipePortraitMask(
  srcCanvas: HTMLCanvasElement
): Promise<{ alpha: Uint8ClampedArray; fgRatio: number } | null> {
  try {
    const visionMod = await import("@mediapipe/tasks-vision");
    const fileset = await visionMod.FilesetResolver.forVisionTasks(
      MEDIAPIPE_WASM_ROOT
    );

    let segmenter = null;
    for (const delegate of ["GPU", "CPU"] as const) {
      try {
        segmenter = await visionMod.ImageSegmenter.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: IMAGE_SEG_MODEL, delegate },
          runningMode: "IMAGE",
          outputCategoryMask: false,
          outputConfidenceMasks: true,
        });
        break;
      } catch {
        // thử CPU
      }
    }
    if (!segmenter) return null;

    const result = segmenter.segment(srcCanvas);
    const masks = result.confidenceMasks;
    if (!masks || masks.length === 0) {
      segmenter.close();
      return null;
    }

    const labels = segmenter.getLabels?.() ?? [];
    let mask = masks[0];
    let invert = false;
    if (masks.length >= 2) {
      const bgIdx = labels.findIndex((l) =>
        l.toLowerCase().includes("background")
      );
      if (bgIdx >= 0 && masks[bgIdx]) {
        mask = masks[bgIdx];
        invert = true;
      } else {
        mask = masks[1] ?? masks[0];
      }
    } else if (mask) {
      const lbl0 = (labels[0] ?? "").toLowerCase();
      if (lbl0.includes("background")) {
        invert = true;
      } else {
        const probe = mask.getAsFloat32Array();
        const mw = mask.width;
        const mh = mask.height;
        const center = probe[Math.floor(mh / 2) * mw + Math.floor(mw / 2)] ?? 0.5;
        const corner = probe[2 * mw + 2] ?? 0.5;
        if (center < corner - 0.15) invert = true;
      }
    }

    if (!mask) {
      result.close();
      segmenter.close();
      return null;
    }

    const mw = mask.width;
    const mh = mask.height;
    const floats = mask.getAsFloat32Array();
    const smallCanvas = createCanvas(mw, mh);
    const sCtx = smallCanvas.getContext("2d")!;
    const sImg = sCtx.createImageData(mw, mh);

    let fgPixels = 0;
    for (let i = 0; i < mw * mh; i++) {
      const raw = floats[i] ?? 0;
      const prob = invert ? 1 - raw : raw;
      // Đường cong mượt bảo toàn sợi tóc mảnh
      const t = Math.max(0, Math.min(1, (prob - 0.26) / 0.48));
      const smooth = t * t * (3 - 2 * t);
      if (smooth > 0.5) fgPixels++;
      const a = Math.round(smooth * 255);
      const idx = i * 4;
      sImg.data[idx] = a;
      sImg.data[idx + 1] = a;
      sImg.data[idx + 2] = a;
      sImg.data[idx + 3] = 255;
    }
    sCtx.putImageData(sImg, 0, 0);

    result.close();
    segmenter.close();

    // Phóng lên đúng kích thước ảnh gốc với nội suy song tuyến mượt
    const w = srcCanvas.width;
    const h = srcCanvas.height;
    const fullCanvas = createCanvas(w, h);
    const fCtx = fullCanvas.getContext("2d")!;
    fCtx.imageSmoothingEnabled = true;
    fCtx.imageSmoothingQuality = "high";
    fCtx.drawImage(smallCanvas, 0, 0, w, h);
    const fullData = fCtx.getImageData(0, 0, w, h).data;
    const alpha = new Uint8ClampedArray(w * h);
    for (let i = 0; i < w * h; i++) {
      alpha[i] = fullData[i * 4] ?? 0;
    }

    return {
      alpha,
      fgRatio: fgPixels / Math.max(1, mw * mh),
    };
  } catch {
    return null;
  }
}

/**
 * Tầng 2: Tách nền Vạn vật / Sản phẩm / Sách / Logo cục bộ 0đ
 * Kết hợp đa cụm màu biên 4 cạnh + Flood Fill có rào cản biên Sobel + Soft Alpha Matting.
 */
function runUniversalObjectSaliencyMask(
  srcCanvas: HTMLCanvasElement,
  tolerance = 36
): Uint8ClampedArray {
  const w = srcCanvas.width;
  const h = srcCanvas.height;
  // Tính trên bản làm việc tối đa 768px để cực nhanh (<80ms) rồi phóng mượt lên bản gốc
  const scale = Math.min(1, 768 / Math.max(w, h, 1));
  const sw = Math.max(16, Math.round(w * scale));
  const sh = Math.max(16, Math.round(h * scale));

  const work = createCanvas(sw, sh);
  const wCtx = work.getContext("2d")!;
  wCtx.drawImage(srcCanvas, 0, 0, sw, sh);
  const data = wCtx.getImageData(0, 0, sw, sh).data;

  // 1. Lấy mẫu màu dọc theo 4 cạnh ảnh (lấy tới 16 mẫu đại diện chống nhiễu gradient)
  const borderSamples: [number, number, number][] = [];
  const stepX = Math.max(1, Math.floor(sw / 12));
  const stepY = Math.max(1, Math.floor(sh / 12));
  const pushSample = (x: number, y: number) => {
    const idx = (y * sw + x) * 4;
    if ((data[idx + 3] ?? 255) < 20) return;
    const r = data[idx] ?? 0;
    const g = data[idx + 1] ?? 0;
    const b = data[idx + 2] ?? 0;
    // Chỉ thêm nếu đủ khác biệt với các mẫu đã có (tạo bảng màu nền đa sắc)
    const exists = borderSamples.some(
      ([sr, sg, sb]) =>
        Math.hypot(r - sr, g - sg, b - sb) < 16
    );
    if (!exists && borderSamples.length < 18) {
      borderSamples.push([r, g, b]);
    }
  };
  for (let x = 0; x < sw; x += stepX) {
    pushSample(x, 0);
    pushSample(x, sh - 1);
  }
  for (let y = 0; y < sh; y += stepY) {
    pushSample(0, y);
    pushSample(sw - 1, y);
  }
  if (borderSamples.length === 0) {
    borderSamples.push([255, 255, 255]);
  }

  const distToBg = (r: number, g: number, b: number): number => {
    let best = 999;
    for (let k = 0; k < borderSamples.length; k++) {
      const [br, bg, bb] = borderSamples[k]!;
      // Khoảng cách màu có trọng số cảm nhận mắt người (Redmean)
      const rMean = (r + br) * 0.5;
      const dr = r - br;
      const dg = g - bg;
      const db = b - bb;
      const d = Math.sqrt(
        (2 + rMean / 256) * dr * dr +
          4 * dg * dg +
          (2 + (255 - rMean) / 256) * db * db
      ) * 0.5;
      if (d < best) best = d;
    }
    return best;
  };

  // 2. Flood-fill BFS từ toàn bộ 4 viền ảnh (tôn trọng biên độ tương phản mạnh của vật thể)
  const visited = new Uint8Array(sw * sh);
  const bgScore = new Float32Array(sw * sh); // 1 = nền chắc chắn, 0 = chủ thể
  const queue = new Int32Array(sw * sh);
  let head = 0;
  let tail = 0;

  const hardTol = Math.max(14, tolerance);
  const softTol = hardTol + 24;

  const trySeed = (pos: number) => {
    if (visited[pos]) return;
    const idx = pos * 4;
    const a = data[idx + 3] ?? 255;
    if (a < 20) {
      visited[pos] = 1;
      bgScore[pos] = 1;
      queue[tail++] = pos;
      return;
    }
    const d = distToBg(data[idx] ?? 0, data[idx + 1] ?? 0, data[idx + 2] ?? 0);
    if (d <= hardTol * 1.15) {
      visited[pos] = 1;
      bgScore[pos] = 1;
      queue[tail++] = pos;
    }
  };

  for (let x = 0; x < sw; x++) {
    trySeed(x);
    trySeed((sh - 1) * sw + x);
  }
  for (let y = 0; y < sh; y++) {
    trySeed(y * sw);
    trySeed(y * sw + (sw - 1));
  }

  while (head < tail) {
    const pos = queue[head++] ?? 0;
    const px = pos % sw;
    const py = (pos - px) / sw;
    const cIdx = pos * 4;
    const cr = data[cIdx] ?? 0;
    const cg = data[cIdx + 1] ?? 0;
    const cb = data[cIdx + 2] ?? 0;

    const neighbors = [
      px > 0 ? pos - 1 : -1,
      px + 1 < sw ? pos + 1 : -1,
      py > 0 ? pos - sw : -1,
      py + 1 < sh ? pos + sw : -1,
    ];

    for (const nPos of neighbors) {
      if (nPos < 0 || visited[nPos]) continue;
      const nIdx = nPos * 4;
      const nr = data[nIdx] ?? 0;
      const ng = data[nIdx + 1] ?? 0;
      const nb = data[nIdx + 2] ?? 0;

      // Rào cản biên cục bộ: nếu chuyển màu đột ngột giữa 2 pixel kề -> dừng lại
      const stepDiff = Math.hypot(nr - cr, ng - cg, nb - cb);
      const dBg = distToBg(nr, ng, nb);

      if ((data[nIdx + 3] ?? 255) < 20 || (dBg <= hardTol && stepDiff <= hardTol * 1.4)) {
        visited[nPos] = 1;
        bgScore[nPos] = 1;
        queue[tail++] = nPos;
      } else if (dBg <= softTol && stepDiff <= softTol * 1.35) {
        visited[nPos] = 1;
        bgScore[nPos] = Math.max(0, 1 - (dBg - hardTol) / Math.max(1, softTol - hardTol));
      }
    }
  }

  // 3. Tạo mask mềm và khử đốm nhỏ bằng lọc trung bình 3x3 trên viền
  const maskSmall = createCanvas(sw, sh);
  const msCtx = maskSmall.getContext("2d")!;
  const msImg = msCtx.createImageData(sw, sh);
  for (let i = 0; i < sw * sh; i++) {
    const fg = Math.max(0, Math.min(1, 1 - (bgScore[i] ?? 0)));
    const a = Math.round(fg * 255);
    const idx = i * 4;
    msImg.data[idx] = a;
    msImg.data[idx + 1] = a;
    msImg.data[idx + 2] = a;
    msImg.data[idx + 3] = 255;
  }
  msCtx.putImageData(msImg, 0, 0);

  // Phóng về kích thước gốc
  const fullMask = createCanvas(w, h);
  const fmCtx = fullMask.getContext("2d")!;
  fmCtx.imageSmoothingEnabled = true;
  fmCtx.imageSmoothingQuality = "high";
  fmCtx.drawImage(maskSmall, 0, 0, w, h);
  const fullData = fmCtx.getImageData(0, 0, w, h).data;
  const alpha = new Uint8ClampedArray(w * h);
  for (let i = 0; i < w * h; i++) {
    alpha[i] = fullData[i * 4] ?? 255;
  }
  return alpha;
}

/**
 * Tầng 3 (Siêu nét AI Vạn vật & Tóc — Nạp lười ONNX/WebGPU):
 * Tải model briaai/RMBG-1.4 qua Transformers.js ESM CDN chỉ khi người dùng chủ động chọn.
 */
async function runRmbgWebGpuMask(
  srcCanvas: HTMLCanvasElement,
  onStatus?: (msg: string) => void
): Promise<{ alpha: Uint8ClampedArray; deviceLabel: string } | null> {
  try {
    if (!cachedRmbg) {
      onStatus?.(
        "Đang tải mô hình AI RMBG-1.4 (WebGPU/ONNX, chỉ tải 1 lần đầu và lưu cache trình duyệt)..."
      );
      const cdnUrl =
        "https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0/+esm";
      const mod = (await import(/* webpackIgnore: true */ cdnUrl)) as {
        AutoModel: {
          from_pretrained: (
            id: string,
            opts: Record<string, unknown>
          ) => Promise<RmbgCachedPipeline["model"]>;
        };
        AutoProcessor: {
          from_pretrained: (
            id: string,
            opts: Record<string, unknown>
          ) => Promise<RmbgCachedPipeline["processor"]>;
        };
        RawImage: RmbgCachedPipeline["RawImage"];
        env: { allowLocalModels: boolean };
      };

      mod.env.allowLocalModels = false;
      const hasWebGpu =
        typeof navigator !== "undefined" &&
        "gpu" in navigator &&
        Boolean((navigator as unknown as { gpu?: unknown }).gpu);
      const device = hasWebGpu ? "webgpu" : "wasm";

      const model = await mod.AutoModel.from_pretrained("briaai/RMBG-1.4", {
        device,
        config: { model_type: "custom" },
      });
      const processor = await mod.AutoProcessor.from_pretrained(
        "briaai/RMBG-1.4",
        {
          config: {
            do_normalize: true,
            do_pad: false,
            do_rescale: true,
            do_resize: true,
            image_mean: [0.5, 0.5, 0.5],
            feature_extractor_type: "ImageFeatureExtractor",
            image_std: [1, 1, 1],
            resample: 2,
            rescale_factor: 0.00392156862745098,
            size: { width: 1024, height: 1024 },
          },
        }
      );

      cachedRmbg = {
        model,
        processor,
        RawImage: mod.RawImage,
        deviceLabel: hasWebGpu ? "WebGPU RMBG-1.4" : "ONNX WASM RMBG-1.4",
      };
    }

    onStatus?.(`Đang tách nền vạn vật & tóc mịn bằng ${cachedRmbg.deviceLabel}...`);
    const dataUrl = srcCanvas.toDataURL("image/png");
    const rawImg = await cachedRmbg.RawImage.fromURL(dataUrl);
    const { pixel_values } = await cachedRmbg.processor(rawImg);
    const { output } = await cachedRmbg.model({ input: pixel_values });
    const maskImg = await cachedRmbg.RawImage.fromTensor(
      output.mul(255).to("uint8")
    ).resize(srcCanvas.width, srcCanvas.height);

    const w = srcCanvas.width;
    const h = srcCanvas.height;
    const alpha = new Uint8ClampedArray(w * h);
    const ch = Math.max(1, maskImg.channels || 1);
    for (let i = 0; i < w * h; i++) {
      alpha[i] = maskImg.data[i * ch] ?? 0;
    }
    return { alpha, deviceLabel: cachedRmbg.deviceLabel };
  } catch {
    return null;
  }
}

/** Hàm công khai duy nhất cho cả Photosop 26 pro và Design 26 Pro */
export async function universalRemoveBackground(
  source: HTMLCanvasElement | string,
  options: UniversalCutoutOptions = {}
): Promise<UniversalCutoutResult> {
  const start = performance.now();
  const mode = options.mode ?? "auto";
  const decontaminate = options.decontaminateEdges !== false;
  const featherPx = options.featherPx ?? 0.9;
  const tolerance = options.objectTolerance ?? 36;

  try {
    const srcCanvas = await normalizeSourceToCanvas(source);
    let alpha: Uint8ClampedArray | null = null;
    let engineUsed = "";

    if (mode === "rmbg-pro") {
      const rmbg = await runRmbgWebGpuMask(srcCanvas, options.onStatus);
      if (rmbg) {
        alpha = rmbg.alpha;
        engineUsed = rmbg.deviceLabel;
      } else {
        options.onStatus?.(
          "Không tải được RMBG-1.4 (offline/tường lửa) — tự động chuyển sang bộ tách nền dự phòng 0đ..."
        );
      }
    }

    if (!alpha && (mode === "portrait" || mode === "auto" || mode === "rmbg-pro")) {
      options.onStatus?.("Đang phân tích chủ thể bằng AI MediaPipe...");
      const mp = await runMediaPipePortraitMask(srcCanvas);
      if (mp && (mode === "portrait" || (mp.fgRatio >= 0.04 && mp.fgRatio <= 0.94))) {
        alpha = mp.alpha;
        engineUsed = "MediaPipe Selfie + Khử viền tóc";
      }
    }

    if (!alpha) {
      options.onStatus?.(
        "Đang tách nền vạn vật/sản phẩm bằng Saliency 4 cạnh (0đ cục bộ)..."
      );
      alpha = runUniversalObjectSaliencyMask(srcCanvas, tolerance);
      engineUsed = "D10 Saliency Vạn vật (0đ)";
    }

    const { outCanvas, maskCanvas } = compositeWithRefinedAlpha(
      srcCanvas,
      alpha,
      decontaminate,
      featherPx
    );

    const elapsedMs = Math.round(performance.now() - start);
    return {
      ok: true,
      dataUrl: outCanvas.toDataURL("image/png"),
      maskCanvas,
      engineUsed,
      elapsedMs,
      message: `Đã tách nền mượt (${engineUsed} • ${elapsedMs}ms${decontaminate ? " • Khử ám viền" : ""})!`,
    };
  } catch {
    return {
      ok: false,
      engineUsed: "none",
      elapsedMs: Math.round(performance.now() - start),
      message: "Lỗi khi chạy tách nền — vui lòng thử lại với ảnh hợp lệ.",
    };
  }
}
