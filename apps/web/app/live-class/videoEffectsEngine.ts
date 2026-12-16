"use client";

// ============================================================================
// BỘ XỬ LÝ NỀN & HIỆU ỨNG CAMERA THỜI GIAN THỰC (0Đ HẠ TẦNG — MMP 2.0 LAZY)
// - Chỉ chạy vòng lặp Canvas khi có ít nhất 1 hiệu ứng đang bật (0% CPU khi tắt)
// - Nạp lười (Lazy) MediaPipe Selfie Segmentation từ CDN khi chọn Làm mờ / Nền ảo
// - Tự động dự phòng (Self-Healing) mượt mà nếu ngoại tuyến hoặc không hỗ trợ WebGL
// ============================================================================

export type BackgroundMode =
  | "none"
  | "blur-light"
  | "blur-strong"
  | "preset"
  | "custom";

export type ColorFilterId =
  | "none"
  | "warm"
  | "bright"
  | "cinema"
  | "vintage"
  | "bw";

export type AccessoryId =
  | "none"
  | "grad-cap"
  | "glasses"
  | "crown"
  | "coffee"
  | "vtv-frame";

export type MakeupPresetId =
  | "none"
  | "peach"
  | "rose"
  | "classic"
  | "natural"
  | "coral"
  | "berry"
  | "glam"
  | "soft-pink";

export interface VideoEffectsState {
  backgroundMode: BackgroundMode;
  backgroundPresetId: string | null;
  customBackgroundUrl: string | null;
  colorFilter: ColorFilterId;
  accessory: AccessoryId;
  portraitRetouch: boolean;
  retouchLevel: number; // 0..100
  makeupPreset: MakeupPresetId;
  proLighting: boolean;
  studioLook: boolean;
  autoFrame: boolean;
}

export const DEFAULT_VIDEO_EFFECTS: VideoEffectsState = {
  backgroundMode: "none",
  backgroundPresetId: null,
  customBackgroundUrl: null,
  colorFilter: "none",
  accessory: "none",
  portraitRetouch: false,
  retouchLevel: 55,
  makeupPreset: "none",
  proLighting: false,
  studioLook: false,
  autoFrame: false,
};

export interface BackgroundPreset {
  id: string;
  label: string;
  category: "new" | "pro" | "nature";
  imageUrl: string;
}

export interface MakeupPresetMeta {
  id: MakeupPresetId;
  label: string;
  lipColor: string;
  blushColor: string;
  eyeColor: string;
  glowTint: string;
  glowAlpha: number;
  warmthFilter: string;
}

/** 12 ảnh nền chụp thực tế HD 16:9 theo 3 chủ đề (Lớp học · Văn phòng · Thiên nhiên), lưu cục bộ không lỗi CORS */
export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  // ==================== NHÓM LỚP HỌC & THƯ VIỆN ====================
  {
    id: "edu-classroom",
    label: "Lớp học hiện đại",
    category: "new",
    imageUrl: "/live-backgrounds/edu-classroom.jpg",
  },
  {
    id: "edu-library",
    label: "Thư viện đại học",
    category: "new",
    imageUrl: "/live-backgrounds/edu-library.jpg",
  },
  {
    id: "edu-study-bookshelf",
    label: "Phòng đọc ấm áp",
    category: "new",
    imageUrl: "/live-backgrounds/edu-study-bookshelf.jpg",
  },
  {
    id: "edu-campus",
    label: "Khuôn viên trường học",
    category: "new",
    imageUrl: "/live-backgrounds/edu-campus.jpg",
  },

  // ==================== NHÓM VĂN PHÒNG CHUYÊN NGHIỆP ====================
  {
    id: "pro-modern-office",
    label: "Văn phòng hiện đại",
    category: "pro",
    imageUrl: "/live-backgrounds/pro-modern-office.jpg",
  },
  {
    id: "pro-minimal-room",
    label: "Studio tối giản",
    category: "pro",
    imageUrl: "/live-backgrounds/pro-minimal-room.jpg",
  },
  {
    id: "pro-bookshelf-studio",
    label: "Phòng làm việc kệ sách",
    category: "pro",
    imageUrl: "/live-backgrounds/pro-bookshelf-studio.jpg",
  },
  {
    id: "pro-sunlit-lounge",
    label: "Không gian nắng chiều",
    category: "pro",
    imageUrl: "/live-backgrounds/pro-sunlit-lounge.jpg",
  },

  // ==================== NHÓM THIÊN NHIÊN THỰC TẾ ====================
  {
    id: "nat-ocean-coast",
    label: "Bình minh biển xanh",
    category: "nature",
    imageUrl: "/live-backgrounds/nat-ocean-coast.jpg",
  },
  {
    id: "nat-pine-mountain",
    label: "Đồi thông Đà Lạt",
    category: "nature",
    imageUrl: "/live-backgrounds/nat-pine-mountain.jpg",
  },
  {
    id: "nat-autumn-lake",
    label: "Hồ thu sương sớm",
    category: "nature",
    imageUrl: "/live-backgrounds/nat-autumn-lake.jpg",
  },
  {
    id: "nat-zen-garden",
    label: "Vườn nhiệt đới xanh",
    category: "nature",
    imageUrl: "/live-backgrounds/nat-zen-garden.jpg",
  },
];

export const COLOR_FILTERS: {
  id: ColorFilterId;
  label: string;
  swatch: string;
  cssFilter: string;
}[] = [
  { id: "none", label: "Gốc", swatch: "linear-gradient(135deg,#94a3b8,#475569)", cssFilter: "" },
  {
    id: "bright",
    label: "Sáng trong",
    swatch: "linear-gradient(135deg,#e0f2fe,#7dd3fc)",
    cssFilter: "brightness(1.12) contrast(1.04) saturate(1.08)",
  },
  {
    id: "warm",
    label: "Ấm áp Studio",
    swatch: "linear-gradient(135deg,#fde68a,#f97316)",
    cssFilter: "sepia(0.16) saturate(1.18) brightness(1.06)",
  },
  {
    id: "cinema",
    label: "Điện ảnh",
    swatch: "linear-gradient(135deg,#0ea5e9,#1e3a8a)",
    cssFilter: "contrast(1.16) saturate(0.92) hue-rotate(-6deg)",
  },
  {
    id: "vintage",
    label: "Phim cổ điển",
    swatch: "linear-gradient(135deg,#d6b98c,#78350f)",
    cssFilter: "sepia(0.38) contrast(1.06) brightness(1.02)",
  },
  {
    id: "bw",
    label: "Đen trắng",
    swatch: "linear-gradient(135deg,#f8fafc,#111827)",
    cssFilter: "grayscale(1) contrast(1.15)",
  },
];

export const ACCESSORY_OPTIONS: {
  id: AccessoryId;
  label: string;
  emoji: string;
}[] = [
  { id: "none", label: "Không", emoji: "⊘" },
  { id: "grad-cap", label: "Mũ tốt nghiệp", emoji: "🎓" },
  { id: "glasses", label: "Kính tri thức", emoji: "👓" },
  { id: "crown", label: "Vương miện 10⁺", emoji: "👑" },
  { id: "coffee", label: "Cà phê sáng", emoji: "☕" },
  { id: "vtv-frame", label: "Khung Bản tin", emoji: "📺" },
];

/** 8 kiểu Trang điểm nhẹ chuẩn Google Meet (Tab Giao diện) */
export const MAKEUP_PRESETS: MakeupPresetMeta[] = [
  {
    id: "peach",
    label: "Hồng đào",
    lipColor: "#fb923c",
    blushColor: "#fda4af",
    eyeColor: "#fdba74",
    glowTint: "rgba(255, 214, 196, 1)",
    glowAlpha: 0.14,
    warmthFilter: "brightness(1.06) saturate(1.12)",
  },
  {
    id: "rose",
    label: "Đỏ rượu sang",
    lipColor: "#9f1239",
    blushColor: "#f43f5e",
    eyeColor: "#d6d3d1",
    glowTint: "rgba(255, 228, 230, 1)",
    glowAlpha: 0.12,
    warmthFilter: "contrast(1.06) saturate(1.15) brightness(1.04)",
  },
  {
    id: "natural",
    label: "Tự nhiên",
    lipColor: "#d6a28c",
    blushColor: "#fecdd3",
    eyeColor: "#e7e5e4",
    glowTint: "rgba(255, 241, 232, 1)",
    glowAlpha: 0.1,
    warmthFilter: "brightness(1.05) saturate(1.05)",
  },
  {
    id: "classic",
    label: "Tạo khối nhẹ",
    lipColor: "#e5c3b5",
    blushColor: "#a88378",
    eyeColor: "#785c54",
    glowTint: "rgba(254, 243, 199, 1)",
    glowAlpha: 0.08,
    warmthFilter: "contrast(1.1) brightness(1.04)",
  },
  {
    id: "soft-pink",
    label: "Phấn hồng dịu",
    lipColor: "#f472b6",
    blushColor: "#f9a8d4",
    eyeColor: "#fbcfe8",
    glowTint: "rgba(252, 231, 243, 1)",
    glowAlpha: 0.16,
    warmthFilter: "brightness(1.08) saturate(1.1)",
  },
  {
    id: "coral",
    label: "Cam san hô",
    lipColor: "#f97316",
    blushColor: "#fb7185",
    eyeColor: "#fed7aa",
    glowTint: "rgba(255, 237, 213, 1)",
    glowAlpha: 0.14,
    warmthFilter: "brightness(1.07) saturate(1.16) sepia(0.06)",
  },
  {
    id: "berry",
    label: "Mận chín",
    lipColor: "#7e22ce",
    blushColor: "#e879f9",
    eyeColor: "#c4b5fd",
    glowTint: "rgba(243, 232, 255, 1)",
    glowAlpha: 0.12,
    warmthFilter: "contrast(1.05) saturate(1.14) brightness(1.04)",
  },
  {
    id: "glam",
    label: "Studio rạng rỡ",
    lipColor: "#b91c1c",
    blushColor: "#fca5a5",
    eyeColor: "#d97706",
    glowTint: "rgba(254, 249, 195, 1)",
    glowAlpha: 0.15,
    warmthFilter: "brightness(1.09) contrast(1.07) saturate(1.18)",
  },
];

export function isVideoEffectsActive(state: VideoEffectsState): boolean {
  return (
    state.backgroundMode !== "none" ||
    state.colorFilter !== "none" ||
    state.accessory !== "none" ||
    state.portraitRetouch ||
    state.makeupPreset !== "none" ||
    state.proLighting ||
    state.studioLook ||
    state.autoFrame
  );
}

// ============================================================================
// GOOGLE MEDIAPIPE TASKS VISION (IMAGE SEGMENTER — LAZY + SHARED CACHE MMP 2.0)
// Dùng @mediapipe/tasks-vision@1.4.0 + model selfie_segmenter_landscape.tflite
// để tách người và nền theo xác suất từng pixel (0..1), tự giữ đúng tỉ lệ webcam.
// ============================================================================

import type {
  ImageSegmenter as MediaPipeImageSegmenter,
  ImageSegmenterResult,
} from "@mediapipe/tasks-vision";

const MEDIAPIPE_WASM_ROOT =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm";

const SELFIE_MODEL_URLS = [
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter_landscape/float16/latest/selfie_segmenter_landscape.tflite",
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite",
] as const;

let sharedSegmenterPromise: Promise<MediaPipeImageSegmenter | null> | null =
  null;

async function getSharedImageSegmenter(
  onStatus?: (msg: string) => void
): Promise<MediaPipeImageSegmenter | null> {
  if (typeof window === "undefined") return null;
  if (sharedSegmenterPromise) return sharedSegmenterPromise;

  sharedSegmenterPromise = (async () => {
    try {
      onStatus?.("Đang tải AI tách nền (~250KB)...");
      const visionMod = await import("@mediapipe/tasks-vision");
      const fileset = await visionMod.FilesetResolver.forVisionTasks(
        MEDIAPIPE_WASM_ROOT
      );

      for (const modelAssetPath of SELFIE_MODEL_URLS) {
        for (const delegate of ["GPU", "CPU"] as const) {
          try {
            const seg = await visionMod.ImageSegmenter.createFromOptions(
              fileset,
              {
                baseOptions: { modelAssetPath, delegate },
                runningMode: "VIDEO",
                outputCategoryMask: false,
                outputConfidenceMasks: true,
              }
            );
            return seg;
          } catch {
            // Tự động thử delegate/model dự phòng (Self-Healing)
          }
        }
      }
      return null;
    } catch {
      return null;
    }
  })();

  const result = await sharedSegmenterPromise;
  if (!result) {
    // Cho phép thử lại lần sau nếu lần này mất mạng tạm thời
    sharedSegmenterPromise = null;
  }
  return result;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Bộ xử lý luồng Video thời gian thực bằng Canvas + AI tách nền MediaPipe Tasks Vision.
 * Đầu ra là MediaStream sẵn sàng phát trực tiếp lên thẻ <video> lẫn đẩy qua WebRTC PeerJS!
 */
export class VideoEffectsProcessor {
  private sourceVideo: HTMLVideoElement;
  private outCanvas: HTMLCanvasElement;
  private outCtx: CanvasRenderingContext2D;
  private personCanvas: HTMLCanvasElement;
  private personCtx: CanvasRenderingContext2D;
  private maskCanvas: HTMLCanvasElement;
  private maskCtx: CanvasRenderingContext2D;
  private maskImageData: ImageData | null = null;
  private prevAlpha: Float32Array | null = null;
  private state: VideoEffectsState;
  private bgImage: HTMLImageElement | null = null;
  private bgSrcLoaded = "";
  private rafId: number | null = null;
  private lastTick = 0;
  private lastSegTimestamp = 0;
  private destroyed = false;
  private segmenter: MediaPipeImageSegmenter | null = null;
  private segInitializing = false;
  private hasValidMask = false;
  private invertSingleMask: boolean | null = null;
  private onStatus?: (msg: string) => void;

  public outputStream: MediaStream;

  constructor(
    rawStream: MediaStream,
    initialState: VideoEffectsState,
    onStatus?: (msg: string) => void
  ) {
    this.state = { ...initialState };
    this.onStatus = onStatus;

    this.sourceVideo = document.createElement("video");
    this.sourceVideo.srcObject = rawStream;
    this.sourceVideo.muted = true;
    this.sourceVideo.playsInline = true;
    void this.sourceVideo.play().catch(() => {});

    const W = 640;
    const H = 360;
    this.outCanvas = document.createElement("canvas");
    this.outCanvas.width = W;
    this.outCanvas.height = H;
    this.outCtx = this.outCanvas.getContext("2d")!;

    this.personCanvas = document.createElement("canvas");
    this.personCanvas.width = W;
    this.personCanvas.height = H;
    this.personCtx = this.personCanvas.getContext("2d")!;

    this.maskCanvas = document.createElement("canvas");
    this.maskCanvas.width = 256;
    this.maskCanvas.height = 144;
    this.maskCtx = this.maskCanvas.getContext("2d")!;

    const canvasStream = this.outCanvas.captureStream(24);
    rawStream.getAudioTracks().forEach((track) => {
      canvasStream.addTrack(track);
    });
    this.outputStream = canvasStream;

    this.syncBackgroundAsset();
    if (this.needsSegmentation()) {
      void this.ensureSegmenter();
    }
    this.startLoop();
  }

  public updateState(next: VideoEffectsState) {
    this.state = { ...next };
    this.syncBackgroundAsset();
    if (this.needsSegmentation()) {
      void this.ensureSegmenter();
    } else {
      this.onStatus?.("");
    }
  }

  private needsSegmentation(): boolean {
    return this.state.backgroundMode !== "none";
  }

  private syncBackgroundAsset() {
    let targetSrc = "";
    if (this.state.backgroundMode === "preset" && this.state.backgroundPresetId) {
      const found = BACKGROUND_PRESETS.find(
        (b) => b.id === this.state.backgroundPresetId
      );
      targetSrc = found?.imageUrl ?? "";
    } else if (
      this.state.backgroundMode === "custom" &&
      this.state.customBackgroundUrl
    ) {
      targetSrc = this.state.customBackgroundUrl;
    }

    if (targetSrc === this.bgSrcLoaded) return;
    this.bgSrcLoaded = targetSrc;
    if (!targetSrc) {
      this.bgImage = null;
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (!this.destroyed && this.bgSrcLoaded === targetSrc) {
        this.bgImage = img;
      }
    };
    img.src = targetSrc;
  }

  private async ensureSegmenter() {
    if (this.segmenter || this.segInitializing || this.destroyed) return;
    this.segInitializing = true;
    try {
      const seg = await getSharedImageSegmenter(this.onStatus);
      if (this.destroyed) return;
      if (!seg) {
        this.onStatus?.("Không tải được AI tách nền (kiểm tra kết nối mạng)");
        return;
      }
      this.segmenter = seg;
      this.onStatus?.("AI tách nền HD đang hoạt động");
    } finally {
      this.segInitializing = false;
    }
  }

  /** Cập nhật mặt nạ tách nền từng pixel (0..1) với làm mượt biên & khử rung thời gian */
  private updateMaskFromResult(result: ImageSegmenterResult) {
    const masks = result.confidenceMasks;
    if (!masks || masks.length === 0) return;

    const labels = this.segmenter?.getLabels?.() ?? [];
    let personMask = masks[0];
    let invert = false;

    if (masks.length >= 2) {
      // Với model 2+ lớp: lớp 0 là background, lớp 1 là person (hoặc lấy 1 - background)
      const bgIdx = labels.findIndex((l) =>
        l.toLowerCase().includes("background")
      );
      if (bgIdx >= 0 && masks[bgIdx]) {
        personMask = masks[bgIdx];
        invert = true;
      } else {
        personMask = masks[1] ?? masks[0];
        invert = false;
      }
    } else if (masks.length === 1 && personMask) {
      const firstLabel = (labels[0] ?? "").toLowerCase();
      if (firstLabel.includes("background")) {
        invert = true;
      } else if (this.invertSingleMask !== null) {
        invert = this.invertSingleMask;
      } else {
        // Tự kiểm chứng trên frame đầu: vùng giữa (người) phải có xác suất lớn hơn 2 góc trên (nền)
        const probe = personMask.getAsFloat32Array();
        const mw = personMask.width;
        const mh = personMask.height;
        let centerSum = 0;
        let centerCnt = 0;
        let cornerSum = 0;
        let cornerCnt = 0;
        for (let y = 0; y < mh; y += 4) {
          for (let x = 0; x < mw; x += 4) {
            const v = probe[y * mw + x] ?? 0;
            if (x > mw * 0.35 && x < mw * 0.65 && y > mh * 0.4 && y < mh * 0.85) {
              centerSum += v;
              centerCnt++;
            } else if (y < mh * 0.22 && (x < mw * 0.16 || x > mw * 0.84)) {
              cornerSum += v;
              cornerCnt++;
            }
          }
        }
        const cAvg = centerCnt ? centerSum / centerCnt : 0.5;
        const kAvg = cornerCnt ? cornerSum / cornerCnt : 0.5;
        this.invertSingleMask = cAvg < kAvg - 0.18;
        invert = this.invertSingleMask;
      }
    }

    if (!personMask) return;

    const mw = personMask.width;
    const mh = personMask.height;
    const rawFloats = personMask.getAsFloat32Array();
    const total = mw * mh;

    if (
      this.maskCanvas.width !== mw ||
      this.maskCanvas.height !== mh ||
      !this.maskImageData ||
      !this.prevAlpha ||
      this.prevAlpha.length !== total
    ) {
      this.maskCanvas.width = mw;
      this.maskCanvas.height = mh;
      this.maskImageData = this.maskCtx.createImageData(mw, mh);
      this.prevAlpha = new Float32Array(total);
    }

    const data = this.maskImageData.data;
    const prev = this.prevAlpha;

    for (let i = 0; i < total; i++) {
      const rawVal = rawFloats[i] ?? 0;
      const personProb = invert ? 1 - rawVal : rawVal;
      // Smoothstep mềm biên tóc & bờ vai, giữ gọn chủ thể không lẹm nền
      const targetAlpha = smoothstep(0.32, 0.72, personProb);
      const smoothed = this.hasValidMask
        ? (prev[i] ?? targetAlpha) * 0.28 + targetAlpha * 0.72
        : targetAlpha;
      prev[i] = smoothed;

      const idx = i * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(smoothed * 255);
    }

    this.maskCtx.putImageData(this.maskImageData, 0, 0);
    if (!this.hasValidMask) {
      this.hasValidMask = true;
      this.onStatus?.("AI tách nền HD đang hoạt động");
    }
  }

  private buildCssFilterString(): string {
    const parts: string[] = [];
    const cf = COLOR_FILTERS.find((f) => f.id === this.state.colorFilter);
    if (cf && cf.cssFilter) parts.push(cf.cssFilter);

    if (this.state.proLighting) {
      parts.push("brightness(1.14) contrast(1.06)");
    }
    if (this.state.studioLook) {
      parts.push("contrast(1.1) saturate(1.12) brightness(1.03)");
    }
    if (this.state.portraitRetouch) {
      const boost = 1 + (this.state.retouchLevel / 100) * 0.08;
      parts.push(`brightness(${boost.toFixed(2)}) saturate(1.05)`);
    }
    const mk = MAKEUP_PRESETS.find((m) => m.id === this.state.makeupPreset);
    if (mk && mk.warmthFilter) {
      parts.push(mk.warmthFilter);
    }

    return parts.length > 0 ? parts.join(" ") : "none";
  }

  /** Tính hình chữ nhật phủ (object-cover) dùng chung cho CẢ video gốc lẫn mặt nạ AI để khớp 100% từng pixel */
  private computeFitRect(w: number, h: number, zoom: number) {
    const vw = this.sourceVideo.videoWidth || w;
    const vh = this.sourceVideo.videoHeight || h;
    const baseScale = Math.max(w / vw, h / vh) * zoom;
    const dw = vw * baseScale;
    const dh = vh * baseScale;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;
    return { dx, dy, dw, dh };
  }

  private drawSourceFitted(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    zoom: number,
    extraFilter = ""
  ) {
    const { dx, dy, dw, dh } = this.computeFitRect(w, h, zoom);
    ctx.save();
    if (extraFilter) ctx.filter = extraFilter;
    ctx.drawImage(this.sourceVideo, dx, dy, dw, dh);
    ctx.restore();
  }

  private renderFrame() {
    const w = this.outCanvas.width;
    const h = this.outCanvas.height;
    const ctx = this.outCtx;

    if (this.sourceVideo.readyState < 2) {
      ctx.fillStyle = "#0f4c43";
      ctx.fillRect(0, 0, w, h);
      return;
    }

    const zoom = this.state.autoFrame ? 1.16 : 1.0;
    const toneFilter = this.buildCssFilterString();
    const fit = this.computeFitRect(w, h, zoom);

    // 1. Vẽ lớp NỀN + CHỦ THỂ (chỉ tách nền khi mặt nạ AI thật đã sẵn sàng — không cắt mờ mặt bằng hình bầu dục)
    if (this.state.backgroundMode === "none" || !this.hasValidMask) {
      this.drawSourceFitted(ctx, w, h, zoom, toneFilter);
    } else {
      // Vẽ lớp hậu cảnh phía sau trước
      if (this.state.backgroundMode === "blur-light") {
        this.drawSourceFitted(ctx, w, h, zoom, "blur(7px) brightness(0.96)");
      } else if (this.state.backgroundMode === "blur-strong") {
        this.drawSourceFitted(ctx, w, h, zoom, "blur(16px) brightness(0.92)");
      } else if (this.bgImage) {
        // Phủ ảnh nền chuẩn object-cover + xóa phông quang học cực nhẹ 1.2px để chủ thể nổi bật tự nhiên
        const bw = this.bgImage.naturalWidth || w;
        const bh = this.bgImage.naturalHeight || h;
        const bScale = Math.max(w / bw, h / bh);
        const bdw = bw * bScale;
        const bdh = bh * bScale;
        ctx.save();
        ctx.filter = "blur(1.2px)";
        ctx.drawImage(this.bgImage, (w - bdw) / 2, (h - bdh) / 2, bdw, bdh);
        ctx.restore();
      } else {
        const grd = ctx.createLinearGradient(0, 0, w, h);
        grd.addColorStop(0, "#0f2942");
        grd.addColorStop(1, "#1e3a5f");
        ctx.fillStyle = grd;
        ctx.fillRect(0, 0, w, h);
      }

      // Cắt chủ thể bằng đúng hình chữ nhật fit (khớp tỉ lệ 4:3 hoặc 16:9 chính xác tuyệt đối!)
      const pCtx = this.personCtx;
      pCtx.clearRect(0, 0, w, h);
      pCtx.save();
      pCtx.globalCompositeOperation = "source-over";
      pCtx.filter = "blur(1.2px)";
      pCtx.drawImage(this.maskCanvas, fit.dx, fit.dy, fit.dw, fit.dh);
      pCtx.filter = "none";
      pCtx.globalCompositeOperation = "source-in";
      this.drawSourceFitted(pCtx, w, h, zoom, toneFilter);
      pCtx.restore();

      ctx.drawImage(this.personCanvas, 0, 0, w, h);
    }

    // 2. Cải thiện chân dung / Làm mịn da (Dual-pass Soft Glow chuyên nghiệp)
    if (this.state.portraitRetouch) {
      const alpha = Math.max(
        0.08,
        Math.min(0.42, (this.state.retouchLevel / 100) * 0.36)
      );
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.globalCompositeOperation = "soft-light";
      this.drawSourceFitted(ctx, w, h, zoom, "blur(4.5px) brightness(1.12)");
      ctx.restore();
    }

    // 3. Ánh sáng chuyên nghiệp (Fill-light vùng gương mặt)
    if (this.state.proLighting) {
      ctx.save();
      const fillLight = ctx.createRadialGradient(
        w * 0.5,
        h * 0.42,
        15,
        w * 0.5,
        h * 0.45,
        w * 0.45
      );
      fillLight.addColorStop(0, "rgba(255, 250, 240, 0.22)");
      fillLight.addColorStop(0.6, "rgba(255, 245, 230, 0.08)");
      fillLight.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.globalCompositeOperation = "screen";
      ctx.fillStyle = fillLight;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // 4. Giao diện Studio (Vignette chiều sâu + độ trong)
    if (this.state.studioLook) {
      ctx.save();
      const vig = ctx.createRadialGradient(
        w * 0.5,
        h * 0.5,
        h * 0.32,
        w * 0.5,
        h * 0.5,
        w * 0.65
      );
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(2, 6, 23, 0.35)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // 5. Trang điểm nhẹ (Makeup Glow & Warm Rose Accent lên vùng trung tâm chân dung)
    const mk = MAKEUP_PRESETS.find((m) => m.id === this.state.makeupPreset);
    if (mk) {
      ctx.save();
      const glow = ctx.createRadialGradient(
        w * 0.5,
        h * 0.45,
        20,
        w * 0.5,
        h * 0.45,
        h * 0.46
      );
      glow.addColorStop(0, mk.glowTint);
      glow.addColorStop(1, "rgba(255,255,255,0)");
      ctx.globalAlpha = mk.glowAlpha;
      ctx.globalCompositeOperation = "soft-light";
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // 6. Phụ kiện vui nhộn & Khung bản tin (Tab Bộ lọc)
    this.drawAccessoryOverlay(ctx, w, h);
  }

  private drawAccessoryOverlay(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number
  ) {
    const acc = this.state.accessory;
    if (acc === "none") return;

    ctx.save();
    if (acc === "vtv-frame") {
      ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
      ctx.fillRect(16, h - 52, w - 32, 34);
      ctx.fillStyle = "#e11d48";
      ctx.fillRect(16, h - 52, 86, 34);
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 13px system-ui, sans-serif";
      ctx.fillText("TRỰC TIẾP", 26, h - 30);
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.fillStyle = "#fde047";
      ctx.fillText(
        "LỚP HỌC TƯƠNG TÁC ĐIỂM 10⁺ ONLINE • PHÁT SÓNG CHUẨN HD",
        114,
        h - 30
      );
    } else if (acc === "grad-cap") {
      ctx.font = "72px serif";
      ctx.textAlign = "center";
      ctx.fillText("🎓", w * 0.5, h * 0.23);
    } else if (acc === "crown") {
      ctx.font = "62px serif";
      ctx.textAlign = "center";
      ctx.fillText("👑", w * 0.5, h * 0.21);
    } else if (acc === "glasses") {
      ctx.font = "78px serif";
      ctx.textAlign = "center";
      ctx.fillText("👓", w * 0.5, h * 0.48);
    } else if (acc === "coffee") {
      ctx.font = "64px serif";
      ctx.textAlign = "right";
      ctx.fillText("☕", w - 26, h - 26);
    }
    ctx.restore();
  }

  private startLoop() {
    const tick = (now: number) => {
      if (this.destroyed) return;
      this.rafId = window.requestAnimationFrame(tick);

      if (document.hidden) return;
      if (now - this.lastTick < 40) return; // ~25fps mượt & nhẹ CPU
      this.lastTick = now;

      if (
        this.needsSegmentation() &&
        this.segmenter &&
        this.sourceVideo.readyState >= 2 &&
        this.sourceVideo.videoWidth > 0
      ) {
        const ts = Math.max(this.lastSegTimestamp + 1, Math.round(now));
        this.lastSegTimestamp = ts;
        try {
          this.segmenter.segmentForVideo(this.sourceVideo, ts, (res) => {
            this.updateMaskFromResult(res);
          });
        } catch {
          // Bỏ qua frame lỗi đơn lẻ, giữ nguyên mặt nạ gần nhất
        }
      }

      this.renderFrame();
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy() {
    this.destroyed = true;
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.outputStream.getVideoTracks().forEach((t) => t.stop());
    // Không close shared segmenter để tái sử dụng tức thì 0ms khi bật lại hiệu ứng!
    this.segmenter = null;
  }
}
