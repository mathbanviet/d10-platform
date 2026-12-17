"use client";

import { PDFDocument } from "pdf-lib";

// ============================================================================
// HUY-PHOTOSOP ENGINE (DATA-FIRST MMP 2.0 — 0Đ HẠ TẦNG)
// Học trọn tinh hoa cấu trúc Presets từ Photoshop & Illustrator:
// Layers · Blend Modes · 3DLUTs · Swatches · Gradients · Graphic Styles ·
// Vector Shapes · Brush Paths · AI Tách nền 1 chạm · Export PNG/JPG/SVG/PDF
// ============================================================================

export type BlendMode =
  | "source-over"
  | "multiply"
  | "screen"
  | "overlay"
  | "darken"
  | "lighten"
  | "soft-light"
  | "hard-light"
  | "color-dodge"
  | "color-burn"
  | "difference"
  | "luminosity";

export interface LayerStyleFx {
  dropShadowEnabled?: boolean;
  dropShadowColor?: string;
  dropShadowBlur?: number;
  dropShadowX?: number;
  dropShadowY?: number;
  outerGlowEnabled?: boolean;
  outerGlowColor?: string;
  outerGlowBlur?: number;
  strokeFxEnabled?: boolean;
  strokeFxColor?: string;
  strokeFxWidth?: number;
}

export type LutPresetId =
  | "none"
  | "studio-bright"
  | "cinema-teal"
  | "vintage-warm"
  | "bw-contrast"
  | "golden-hour"
  | "duotone-d10"
  | "hdr-pop";

export type ShapeKind =
  | "rect"
  | "circle"
  | "triangle"
  | "star"
  | "arrow"
  | "line"
  | "badge";

export interface BaseLayer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number; // độ
  opacity: number; // 0..1
  blendMode: BlendMode;
  fx?: LayerStyleFx;
}

export interface ImageLayer extends BaseLayer {
  kind: "image";
  src: string;
  brightness: number; // 100 = gốc
  contrast: number; // 100 = gốc
  saturation: number; // 100 = gốc
  hue: number; // 0 = gốc
  blur: number; // 0..20
  sepia?: number; // 0..100
  temperature?: number; // -50..50
  invert?: boolean;
  vignette?: number; // 0..100
  lut: LutPresetId;
  borderRadius: number;
  flipX: boolean;
  flipY: boolean;
}

export interface TextLayer extends BaseLayer {
  kind: "text";
  text: string;
  fontSize: number;
  fontFamily: string;
  bold: boolean;
  italic: boolean;
  color: string;
  align: "left" | "center" | "right";
  strokeColor: string;
  strokeWidth: number;
  shadowColor: string;
  shadowBlur: number;
  bgColor: string;
  padding: number;
  borderRadius: number;
}

export interface ShapeLayer extends BaseLayer {
  kind: "shape";
  shape: ShapeKind;
  fill: string;
  gradientTo?: string;
  gradientAngle?: number;
  strokeColor: string;
  strokeWidth: number;
  dashed: boolean;
  borderRadius: number;
  shadowBlur: number;
}

export interface PathLayer extends BaseLayer {
  kind: "path";
  points: { x: number; y: number }[];
  strokeColor: string;
  strokeWidth: number;
  closed?: boolean;
  fill?: string;
  dashed?: boolean;
  isEraser?: boolean;
  hardness?: number; // 0..100 (cọ mềm Airbrush khi < 100)
}

export interface StudioHistoryEntry {
  label: string;
  doc: StudioDoc;
}

export type StudioLayer = ImageLayer | TextLayer | ShapeLayer | PathLayer;

export interface StudioDoc {
  title: string;
  width: number;
  height: number;
  background: string; // "#ffffff" | "transparent" | "#0f172a" | ...
  backgroundGradientTo?: string;
  layers: StudioLayer[];
}

export function createLayerId(prefix = "lyr"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

// ============================================================================
// 1. KHO PRESETS CHUẨN PHOTOSHOP & ILLUSTRATOR (DATA-FIRST)
// ============================================================================

export const ARTBOARD_PRESETS = [
  { id: "slide-hd", label: "Ảnh bìa / Slide 16:9", width: 1280, height: 720 },
  { id: "book-a4", label: "Bìa sách A4 đứng", width: 794, height: 1123 },
  { id: "square", label: "Bài đăng vuông 1:1", width: 1080, height: 1080 },
  { id: "poster", label: "Poster dọc 9:16", width: 720, height: 1280 },
  { id: "fb-cover", label: "Banner Facebook", width: 1200, height: 630 },
] as const;

export const COLOR_SWATCHES = [
  "#0f172a",
  "#ffffff",
  "#0072bc",
  "#0284c7",
  "#38bdf8",
  "#1d4ed8",
  "#dc2626",
  "#f97316",
  "#f59e0b",
  "#facc15",
  "#16a34a",
  "#10b981",
  "#0d9488",
  "#7c3aed",
  "#db2777",
  "#e2e8f0",
  "#64748b",
  "transparent",
] as const;

export const GRADIENT_PRESETS = [
  { id: "d10-blue", label: "Xanh Điểm 10⁺", from: "#004f85", to: "#0ea5e9" },
  { id: "gold-royal", label: "Vàng Kim", from: "#f59e0b", to: "#fef08a" },
  { id: "sunset", label: "Hoàng hôn", from: "#dc2626", to: "#f97316" },
  { id: "emerald", label: "Ngọc lục bảo", from: "#047857", to: "#34d399" },
  { id: "violet", label: "Tím vũ trụ", from: "#4c1d95", to: "#a855f7" },
  { id: "dark-pro", label: "Đen Studio", from: "#0f172a", to: "#334155" },
  { id: "rose-pink", label: "Hồng rực rỡ", from: "#be185d", to: "#fb7185" },
  { id: "sky-light", label: "Trời sáng", from: "#e0f2fe", to: "#bae6fd" },
] as const;

export const LUT_PRESETS: {
  id: LutPresetId;
  label: string;
  cssFilter: string;
  swatch: string;
}[] = [
  {
    id: "none",
    label: "Gốc",
    cssFilter: "",
    swatch: "linear-gradient(135deg,#64748b,#334155)",
  },
  {
    id: "studio-bright",
    label: "Studio Sáng",
    cssFilter: "brightness(1.1) contrast(1.06) saturate(1.1)",
    swatch: "linear-gradient(135deg,#f0f9ff,#38bdf8)",
  },
  {
    id: "cinema-teal",
    label: "Điện ảnh",
    cssFilter: "contrast(1.18) saturate(0.92) hue-rotate(-8deg)",
    swatch: "linear-gradient(135deg,#0284c7,#0f172a)",
  },
  {
    id: "vintage-warm",
    label: "Phim Vintage",
    cssFilter: "sepia(0.35) contrast(1.08) brightness(1.03)",
    swatch: "linear-gradient(135deg,#d6b98c,#78350f)",
  },
  {
    id: "bw-contrast",
    label: "Đen trắng",
    cssFilter: "grayscale(1) contrast(1.22)",
    swatch: "linear-gradient(135deg,#f8fafc,#111827)",
  },
  {
    id: "golden-hour",
    label: "Nắng vàng",
    cssFilter: "sepia(0.22) saturate(1.32) brightness(1.07)",
    swatch: "linear-gradient(135deg,#fde047,#ea580c)",
  },
  {
    id: "duotone-d10",
    label: "Duotone 10⁺",
    cssFilter: "grayscale(0.6) sepia(0.5) hue-rotate(175deg) saturate(1.8)",
    swatch: "linear-gradient(135deg,#38bdf8,#1e3a8a)",
  },
  {
    id: "hdr-pop",
    label: "HDR Sắc nét",
    cssFilter: "contrast(1.24) saturate(1.28) brightness(1.04)",
    swatch: "linear-gradient(135deg,#f43f5e,#f59e0b)",
  },
];

export const TEXT_GRAPHIC_STYLES: {
  id: string;
  label: string;
  patch: Partial<TextLayer>;
  previewBg: string;
  previewText: string;
}[] = [
  {
    id: "gold-title",
    label: "Vàng Kim",
    patch: {
      color: "#fde047",
      strokeColor: "#78350f",
      strokeWidth: 3,
      shadowColor: "rgba(0,0,0,0.65)",
      shadowBlur: 12,
      bgColor: "transparent",
      bold: true,
    },
    previewBg: "#1e293b",
    previewText: "#fde047",
  },
  {
    id: "d10-badge",
    label: "Nhãn 10⁺",
    patch: {
      color: "#ffffff",
      strokeColor: "transparent",
      strokeWidth: 0,
      shadowColor: "rgba(0,0,0,0.25)",
      shadowBlur: 8,
      bgColor: "#0072bc",
      padding: 16,
      borderRadius: 14,
      bold: true,
    },
    previewBg: "#0072bc",
    previewText: "#ffffff",
  },
  {
    id: "red-alert",
    label: "Nổi Bật Đỏ",
    patch: {
      color: "#ffffff",
      strokeColor: "transparent",
      strokeWidth: 0,
      shadowColor: "rgba(185,28,28,0.45)",
      shadowBlur: 10,
      bgColor: "#dc2626",
      padding: 14,
      borderRadius: 12,
      bold: true,
    },
    previewBg: "#dc2626",
    previewText: "#ffffff",
  },
  {
    id: "neon-sky",
    label: "Neon Xanh",
    patch: {
      color: "#e0f2fe",
      strokeColor: "#0284c7",
      strokeWidth: 2,
      shadowColor: "#38bdf8",
      shadowBlur: 18,
      bgColor: "transparent",
      bold: true,
    },
    previewBg: "#0f172a",
    previewText: "#7dd3fc",
  },
  {
    id: "book-bold",
    label: "Bìa Sách",
    patch: {
      color: "#0f172a",
      strokeColor: "#ffffff",
      strokeWidth: 4,
      shadowColor: "rgba(15,23,42,0.3)",
      shadowBlur: 8,
      bgColor: "transparent",
      bold: true,
    },
    previewBg: "#e2e8f0",
    previewText: "#0f172a",
  },
  {
    id: "clean-white",
    label: "Tối Giản",
    patch: {
      color: "#ffffff",
      strokeColor: "transparent",
      strokeWidth: 0,
      shadowColor: "rgba(0,0,0,0.45)",
      shadowBlur: 6,
      bgColor: "transparent",
      bold: false,
    },
    previewBg: "#334155",
    previewText: "#ffffff",
  },
];

export const BLEND_MODE_OPTIONS: { id: BlendMode; label: string }[] = [
  { id: "source-over", label: "Bình thường (Normal)" },
  { id: "multiply", label: "Nhân tối (Multiply)" },
  { id: "screen", label: "Làm sáng (Screen)" },
  { id: "overlay", label: "Phủ tương phản (Overlay)" },
  { id: "soft-light", label: "Ánh sáng mềm (Soft Light)" },
  { id: "hard-light", label: "Ánh sáng gắt (Hard Light)" },
  { id: "darken", label: "Giữ tối (Darken)" },
  { id: "lighten", label: "Giữ sáng (Lighten)" },
  { id: "color-dodge", label: "Tăng sáng (Color Dodge)" },
  { id: "color-burn", label: "Đốt màu (Color Burn)" },
  { id: "difference", label: "Tương phản ngược (Difference)" },
  { id: "luminosity", label: "Độ chói (Luminosity)" },
];

export const FONT_FAMILIES = [
  "system-ui, -apple-system, 'Segoe UI', sans-serif",
  "Georgia, 'Times New Roman', serif",
  "'Trebuchet MS', sans-serif",
  "'Courier New', monospace",
  "Impact, 'Arial Black', sans-serif",
] as const;

function toSvgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Kho Biểu tượng Vector sắc nét (chuẩn Presets/Symbols của Illustrator CC 2018) */
export const ILLUSTRATOR_SYMBOLS: {
  id: string;
  label: string;
  w: number;
  h: number;
  src: string;
}[] = [
  {
    id: "sym-d10-badge",
    label: "Huy hiệu Điểm 10⁺",
    w: 220,
    h: 220,
    src: toSvgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
      <defs><linearGradient id="g1" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#005896"/><stop offset="100%" stop-color="#38bdf8"/></linearGradient></defs>
      <circle cx="110" cy="110" r="98" fill="url(#g1)" stroke="#fde047" stroke-width="8"/>
      <circle cx="110" cy="110" r="82" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="2" stroke-dasharray="6 4"/>
      <text x="110" y="116" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="64" fill="#ffffff">10⁺</text>
      <text x="110" y="152" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="16" fill="#fde047" letter-spacing="2">ĐIỂM 10 ONLINE</text>
    </svg>`),
  },
  {
    id: "sym-gold-medal",
    label: "Huy chương Vàng",
    w: 200,
    h: 220,
    src: toSvgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 220">
      <polygon points="55,130 35,212 78,190 98,215 100,130" fill="#dc2626"/>
      <polygon points="145,130 165,212 122,190 102,215 100,130" fill="#b91c1c"/>
      <circle cx="100" cy="86" r="68" fill="#f59e0b" stroke="#fef08a" stroke-width="7"/>
      <circle cx="100" cy="86" r="52" fill="#fbbf24" stroke="#b45309" stroke-width="2"/>
      <polygon points="100,44 112,72 142,74 119,93 126,122 100,106 74,122 81,93 58,74 88,72" fill="#fffbeb"/>
    </svg>`),
  },
  {
    id: "sym-starburst",
    label: "Tem Hot / Khuyến mãi",
    w: 220,
    h: 220,
    src: toSvgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220">
      <polygon points="110,8 134,42 174,26 176,68 214,82 194,118 212,154 172,166 168,206 130,190 110,214 90,190 52,206 48,166 8,154 26,118 6,82 44,68 46,26 86,42" fill="#e11d48" stroke="#fde047" stroke-width="5"/>
      <text x="110" y="106" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="34" fill="#ffffff">MỚI</text>
      <text x="110" y="138" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="22" fill="#fde047">2026</text>
    </svg>`),
  },
  {
    id: "sym-ribbon",
    label: "Ruy-băng Tiêu đề",
    w: 440,
    h: 110,
    src: toSvgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 110">
      <polygon points="10,36 74,36 74,98 10,98 34,67" fill="#b45309"/>
      <polygon points="430,36 366,36 366,98 430,98 406,67" fill="#b45309"/>
      <rect x="52" y="14" width="336" height="68" rx="12" fill="#f59e0b" stroke="#fef08a" stroke-width="4"/>
      <text x="220" y="57" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="26" fill="#0f172a">CHUYÊN ĐỀ TRỌNG TÂM</text>
    </svg>`),
  },
  {
    id: "sym-check-seal",
    label: "Dấu Xác nhận Chuẩn",
    w: 180,
    h: 180,
    src: toSvgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180">
      <circle cx="90" cy="90" r="80" fill="#10b981" stroke="#d1fae5" stroke-width="8"/>
      <polyline points="50,92 78,120 132,62" fill="none" stroke="#ffffff" stroke-width="16" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`),
  },
  {
    id: "sym-curved-arrow",
    label: "Mũi tên cong Vector",
    w: 240,
    h: 140,
    src: toSvgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 140">
      <path d="M 20 110 Q 95 16 205 58" fill="none" stroke="#facc15" stroke-width="12" stroke-linecap="round"/>
      <polyline points="172,30 212,60 166,78" fill="none" stroke="#facc15" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`),
  },
  {
    id: "sym-wave-accent",
    label: "Sóng trang trí nền",
    w: 600,
    h: 150,
    src: toSvgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 150">
      <path d="M 0 90 Q 150 10 300 80 T 600 60 L 600 150 L 0 150 Z" fill="rgba(56,189,248,0.45)"/>
      <path d="M 0 110 Q 180 40 340 105 T 600 85 L 600 150 L 0 150 Z" fill="rgba(250,204,21,0.55)"/>
    </svg>`),
  },
  {
    id: "sym-oxy-mini",
    label: "Đồ thị Toán học Oxy",
    w: 280,
    h: 220,
    src: toSvgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 220">
      <rect width="280" height="220" rx="14" fill="rgba(15,23,42,0.86)" stroke="#38bdf8" stroke-width="3"/>
      <line x1="26" y1="175" x2="256" y2="175" stroke="#94a3b8" stroke-width="2"/>
      <line x1="140" y1="200" x2="140" y2="20" stroke="#94a3b8" stroke-width="2"/>
      <path d="M 55 42 Q 140 245 225 42" fill="none" stroke="#facc15" stroke-width="4.5" stroke-linecap="round"/>
      <text x="242" y="166" fill="#e2e8f0" font-family="Georgia,serif" font-style="italic" font-size="16">x</text>
      <text x="148" y="34" fill="#e2e8f0" font-family="Georgia,serif" font-style="italic" font-size="16">y</text>
    </svg>`),
  },
];

/** Sinh biểu đồ Vector (Cột hoặc Tròn) chuẩn Illustrator Charts từ chuỗi dữ liệu "Toán:9, Lý:8.5, Hóa:8, Anh:9.5" */
export function buildIllustratorChartSvg(
  rawSpec: string,
  chartType: "bar" | "pie",
  title = "Biểu đồ thống kê"
): string {
  const entries = rawSpec
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((pair, idx) => {
      const [lbl, valStr] = pair.split(":");
      const val = Number((valStr ?? "").trim());
      return {
        label: (lbl ?? `Mục ${idx + 1}`).trim().slice(0, 12),
        value: Number.isFinite(val) && val > 0 ? val : 1,
      };
    });

  const safeEntries =
    entries.length > 0
      ? entries.slice(0, 8)
      : [
          { label: "Toán", value: 9.2 },
          { label: "Lý", value: 8.5 },
          { label: "Hóa", value: 8.0 },
          { label: "Anh", value: 9.5 },
        ];

  const palette = [
    "#38bdf8",
    "#facc15",
    "#34d399",
    "#fb7185",
    "#a78bfa",
    "#fb923c",
    "#2dd4bf",
    "#60a5fa",
  ];
  const W = 480;
  const H = 320;

  if (chartType === "bar") {
    const maxV = Math.max(...safeEntries.map((e) => e.value), 1);
    const padL = 46;
    const padR = 24;
    const padT = 56;
    const padB = 46;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const gap = 14;
    const barW = Math.max(
      18,
      (plotW - gap * (safeEntries.length + 1)) / safeEntries.length
    );

    const bars = safeEntries
      .map((item, i) => {
        const bh = (item.value / maxV) * plotH;
        const bx = padL + gap + i * (barW + gap);
        const by = padT + (plotH - bh);
        const color = palette[i % palette.length] ?? "#38bdf8";
        return `
          <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${bh.toFixed(1)}" rx="6" fill="${color}"/>
          <text x="${(bx + barW / 2).toFixed(1)}" y="${(by - 7).toFixed(1)}" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="13" fill="#ffffff">${item.value}</text>
          <text x="${(bx + barW / 2).toFixed(1)}" y="${(H - 18).toFixed(1)}" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="12" fill="#cbd5e1">${escapeXml(item.label)}</text>
        `;
      })
      .join("");

    return toSvgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
      <rect width="${W}" height="${H}" rx="18" fill="#0f172a" stroke="#334155" stroke-width="2"/>
      <text x="${W / 2}" y="32" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="17" fill="#f8fafc">${escapeXml(title)}</text>
      <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="#64748b" stroke-width="2"/>
      <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="#64748b" stroke-width="2"/>
      ${bars}
    </svg>`);
  }

  // Biểu đồ tròn (Pie Chart)
  const total = safeEntries.reduce((s, e) => s + e.value, 0) || 1;
  const cx = 160;
  const cy = 176;
  const r = 104;
  let accAngle = -Math.PI / 2;
  const slices: string[] = [];
  const legends: string[] = [];

  safeEntries.forEach((item, i) => {
    const angle = (item.value / total) * Math.PI * 2;
    const x1 = cx + Math.cos(accAngle) * r;
    const y1 = cy + Math.sin(accAngle) * r;
    const x2 = cx + Math.cos(accAngle + angle) * r;
    const y2 = cy + Math.sin(accAngle + angle) * r;
    const largeArc = angle > Math.PI ? 1 : 0;
    const color = palette[i % palette.length] ?? "#38bdf8";
    slices.push(
      `<path d="M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(1)} ${y2.toFixed(1)} Z" fill="${color}" stroke="#0f172a" stroke-width="2"/>`
    );
    const pct = Math.round((item.value / total) * 100);
    const ly = 86 + i * 28;
    legends.push(`
      <rect x="296" y="${ly - 11}" width="14" height="14" rx="3" fill="${color}"/>
      <text x="318" y="${ly}" font-family="system-ui,sans-serif" font-weight="700" font-size="13" fill="#e2e8f0">${escapeXml(item.label)}: ${pct}%</text>
    `);
    accAngle += angle;
  });

  return toSvgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
    <rect width="${W}" height="${H}" rx="18" fill="#0f172a" stroke="#334155" stroke-width="2"/>
    <text x="${W / 2}" y="34" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="17" fill="#f8fafc">${escapeXml(title)}</text>
    ${slices.join("")}
    ${legends.join("")}
  </svg>`);
}

// ============================================================================
// 2. KHO MẪU THIẾT KẾ 1 CHẠM (BÌA SÁCH TOÁN A4 · BANNER KHÓA HỌC · POSTER)
// ============================================================================

export function createTemplateDoc(
  templateId: "course-cover" | "book-a4" | "poster-square" | "blank"
): StudioDoc {
  if (templateId === "blank") {
    return {
      title: "Thiết kế mới — huy-Photosop",
      width: 1280,
      height: 720,
      background: "#ffffff",
      layers: [],
    };
  }

  if (templateId === "book-a4") {
    return {
      title: "Bìa Sách Toán 9 Ôn Thi Vào 10 (A4)",
      width: 794,
      height: 1123,
      background: "#003d6b",
      backgroundGradientTo: "#0284c7",
      layers: [
        {
          id: createLayerId("shp"),
          kind: "shape",
          name: "Khối trang trí sáng",
          visible: true,
          locked: false,
          x: -90,
          y: -120,
          w: 560,
          h: 560,
          rotation: 0,
          opacity: 0.16,
          blendMode: "screen",
          shape: "circle",
          fill: "#38bdf8",
          strokeColor: "transparent",
          strokeWidth: 0,
          dashed: false,
          borderRadius: 0,
          shadowBlur: 0,
        },
        {
          id: createLayerId("shp"),
          kind: "shape",
          name: "Dải chân bìa vàng",
          visible: true,
          locked: false,
          x: 0,
          y: 965,
          w: 794,
          h: 158,
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          shape: "rect",
          fill: "#0f172a",
          strokeColor: "#facc15",
          strokeWidth: 4,
          dashed: false,
          borderRadius: 0,
          shadowBlur: 0,
        },
        {
          id: createLayerId("txt"),
          kind: "text",
          name: "Nhãn thương hiệu",
          visible: true,
          locked: false,
          x: 64,
          y: 66,
          w: 360,
          h: 54,
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          text: "HỆ SINH THÁI ĐIỂM 10⁺ ONLINE",
          fontSize: 22,
          fontFamily: FONT_FAMILIES[0],
          bold: true,
          italic: false,
          color: "#0f172a",
          align: "center",
          strokeColor: "transparent",
          strokeWidth: 0,
          shadowColor: "rgba(0,0,0,0.25)",
          shadowBlur: 8,
          bgColor: "#facc15",
          padding: 12,
          borderRadius: 999,
        },
        {
          id: createLayerId("txt"),
          kind: "text",
          name: "Tiêu đề chính bìa sách",
          visible: true,
          locked: false,
          x: 64,
          y: 220,
          w: 666,
          h: 240,
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          text: "CHINH PHỤC\nTOÁN 9 VÀO 10",
          fontSize: 74,
          fontFamily: FONT_FAMILIES[0],
          bold: true,
          italic: false,
          color: "#ffffff",
          align: "left",
          strokeColor: "#003d6b",
          strokeWidth: 2,
          shadowColor: "rgba(0,0,0,0.45)",
          shadowBlur: 18,
          bgColor: "transparent",
          padding: 0,
          borderRadius: 0,
        },
        {
          id: createLayerId("txt"),
          kind: "text",
          name: "Phụ đề SGK",
          visible: true,
          locked: false,
          x: 64,
          y: 470,
          w: 640,
          h: 110,
          rotation: 0,
          opacity: 0.96,
          blendMode: "source-over",
          text: "Bám sát chương trình GDPT mới • Kết Nối Tri Thức\nHệ thống chuyên đề trọng tâm & 40 đề luyện chuẩn cấu trúc",
          fontSize: 24,
          fontFamily: FONT_FAMILIES[0],
          bold: false,
          italic: false,
          color: "#e0f2fe",
          align: "left",
          strokeColor: "transparent",
          strokeWidth: 0,
          shadowColor: "rgba(0,0,0,0.3)",
          shadowBlur: 6,
          bgColor: "transparent",
          padding: 0,
          borderRadius: 0,
        },
        {
          id: createLayerId("shp"),
          kind: "shape",
          name: "Khung nổi bật điểm số",
          visible: true,
          locked: false,
          x: 64,
          y: 640,
          w: 666,
          h: 220,
          rotation: 0,
          opacity: 0.94,
          blendMode: "source-over",
          shape: "rect",
          fill: "#ffffff",
          gradientTo: "#e0f2fe",
          gradientAngle: 135,
          strokeColor: "#38bdf8",
          strokeWidth: 3,
          dashed: false,
          borderRadius: 24,
          shadowBlur: 20,
        },
        {
          id: createLayerId("txt"),
          kind: "text",
          name: "Nội dung trong khung",
          visible: true,
          locked: false,
          x: 96,
          y: 682,
          w: 600,
          h: 140,
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          text: "✓ Phương pháp giải nhanh Đại số & Hình học 9\n✓ Phân tích lỗi sai hay mất điểm thi vào 10\n✓ Quét mã QR chấm điểm & luyện thêm trên lms.d10hub.io.vn",
          fontSize: 22,
          fontFamily: FONT_FAMILIES[0],
          bold: true,
          italic: false,
          color: "#0f172a",
          align: "left",
          strokeColor: "transparent",
          strokeWidth: 0,
          shadowColor: "transparent",
          shadowBlur: 0,
          bgColor: "transparent",
          padding: 0,
          borderRadius: 0,
        },
        {
          id: createLayerId("txt"),
          kind: "text",
          name: "Thông tin tác giả chân bìa",
          visible: true,
          locked: false,
          x: 64,
          y: 1012,
          w: 666,
          h: 72,
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          text: "BIÊN SOẠN: TỔ TOÁN ĐIỂM 10⁺  •  TÁI BẢN NĂM 2026",
          fontSize: 22,
          fontFamily: FONT_FAMILIES[0],
          bold: true,
          italic: false,
          color: "#fde047",
          align: "center",
          strokeColor: "transparent",
          strokeWidth: 0,
          shadowColor: "transparent",
          shadowBlur: 0,
          bgColor: "transparent",
          padding: 0,
          borderRadius: 0,
        },
      ],
    };
  }

  if (templateId === "poster-square") {
    return {
      title: "Poster Tuyển Sinh Điểm 10⁺ (1:1)",
      width: 1080,
      height: 1080,
      background: "#0f172a",
      backgroundGradientTo: "#1d4ed8",
      layers: [
        {
          id: createLayerId("shp"),
          kind: "shape",
          name: "Hào quang trung tâm",
          visible: true,
          locked: false,
          x: 240,
          y: 180,
          w: 600,
          h: 600,
          rotation: 0,
          opacity: 0.22,
          blendMode: "screen",
          shape: "circle",
          fill: "#38bdf8",
          strokeColor: "transparent",
          strokeWidth: 0,
          dashed: false,
          borderRadius: 0,
          shadowBlur: 0,
        },
        {
          id: createLayerId("txt"),
          kind: "text",
          name: "Nhãn khai giảng",
          visible: true,
          locked: false,
          x: 280,
          y: 110,
          w: 520,
          h: 64,
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          text: "KHAI GIẢNG LỚP LIVE 2026",
          fontSize: 28,
          fontFamily: FONT_FAMILIES[0],
          bold: true,
          italic: false,
          color: "#ffffff",
          align: "center",
          strokeColor: "transparent",
          strokeWidth: 0,
          shadowColor: "rgba(220,38,38,0.5)",
          shadowBlur: 12,
          bgColor: "#dc2626",
          padding: 14,
          borderRadius: 999,
        },
        {
          id: createLayerId("txt"),
          kind: "text",
          name: "Tiêu đề chính",
          visible: true,
          locked: false,
          x: 90,
          y: 260,
          w: 900,
          h: 260,
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          text: "BỨT PHÁ ĐIỂM 9–10\nTOÁN • LÝ • HÓA • ANH",
          fontSize: 72,
          fontFamily: FONT_FAMILIES[0],
          bold: true,
          italic: false,
          color: "#fde047",
          align: "center",
          strokeColor: "#78350f",
          strokeWidth: 3,
          shadowColor: "rgba(0,0,0,0.6)",
          shadowBlur: 16,
          bgColor: "transparent",
          padding: 0,
          borderRadius: 0,
        },
        {
          id: createLayerId("txt"),
          kind: "text",
          name: "Mô tả ngắn",
          visible: true,
          locked: false,
          x: 140,
          y: 590,
          w: 800,
          h: 160,
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          text: "Học trực tiếp cùng Giáo viên chuyên môn\nTặng kèm Máy tính huy-990 PRO & Gia sư AI 24/7",
          fontSize: 32,
          fontFamily: FONT_FAMILIES[0],
          bold: true,
          italic: false,
          color: "#ffffff",
          align: "center",
          strokeColor: "transparent",
          strokeWidth: 0,
          shadowColor: "rgba(0,0,0,0.4)",
          shadowBlur: 8,
          bgColor: "transparent",
          padding: 0,
          borderRadius: 0,
        },
        {
          id: createLayerId("txt"),
          kind: "text",
          name: "Liên hệ đăng ký",
          visible: true,
          locked: false,
          x: 240,
          y: 860,
          w: 600,
          h: 72,
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          text: "lms.d10hub.io.vn  •  Đăng ký học thử miễn phí",
          fontSize: 24,
          fontFamily: FONT_FAMILIES[0],
          bold: true,
          italic: false,
          color: "#0f172a",
          align: "center",
          strokeColor: "transparent",
          strokeWidth: 0,
          shadowColor: "transparent",
          shadowBlur: 0,
          bgColor: "#facc15",
          padding: 16,
          borderRadius: 16,
        },
      ],
    };
  }

  // Mặc định: Ảnh bìa khóa học Điểm 10+ 16:9
  return {
    title: "Ảnh Bìa Khóa Học — huy-Photosop",
    width: 1280,
    height: 720,
    background: "#003a66",
    backgroundGradientTo: "#0284c7",
    layers: [
      {
        id: createLayerId("shp"),
        kind: "shape",
        name: "Vòng tròn ánh sáng nền",
        visible: true,
        locked: false,
        x: 780,
        y: -110,
        w: 580,
        h: 580,
        rotation: 0,
        opacity: 0.22,
        blendMode: "screen",
        shape: "circle",
        fill: "#7dd3fc",
        strokeColor: "transparent",
        strokeWidth: 0,
        dashed: false,
        borderRadius: 0,
        shadowBlur: 0,
      },
      {
        id: createLayerId("shp"),
        kind: "shape",
        name: "Thẻ điểm nhấn bên phải",
        visible: true,
        locked: false,
        x: 820,
        y: 120,
        w: 380,
        h: 480,
        rotation: 0,
        opacity: 0.96,
        blendMode: "source-over",
        shape: "rect",
        fill: "#ffffff",
        gradientTo: "#e0f2fe",
        gradientAngle: 160,
        strokeColor: "#38bdf8",
        strokeWidth: 4,
        dashed: false,
        borderRadius: 28,
        shadowBlur: 28,
      },
      {
        id: createLayerId("shp"),
        kind: "shape",
        name: "Ngôi sao vàng",
        visible: true,
        locked: false,
        x: 945,
        y: 175,
        w: 130,
        h: 130,
        rotation: 0,
        opacity: 1,
        blendMode: "source-over",
        shape: "star",
        fill: "#f59e0b",
        gradientTo: "#fde047",
        gradientAngle: 135,
        strokeColor: "#b45309",
        strokeWidth: 3,
        dashed: false,
        borderRadius: 0,
        shadowBlur: 16,
      },
      {
        id: createLayerId("txt"),
        kind: "text",
        name: "Nhãn trên cùng",
        visible: true,
        locked: false,
        x: 76,
        y: 86,
        w: 360,
        h: 48,
        rotation: 0,
        opacity: 1,
        blendMode: "source-over",
        text: "ĐIỂM 10⁺ ONLINE • CHUẨN SGK KNTT",
        fontSize: 18,
        fontFamily: FONT_FAMILIES[0],
        bold: true,
        italic: false,
        color: "#0f172a",
        align: "center",
        strokeColor: "transparent",
        strokeWidth: 0,
        shadowColor: "rgba(0,0,0,0.2)",
        shadowBlur: 8,
        bgColor: "#facc15",
        padding: 10,
        borderRadius: 999,
      },
      {
        id: createLayerId("txt"),
        kind: "text",
        name: "Tiêu đề khóa học",
        visible: true,
        locked: false,
        x: 76,
        y: 185,
        w: 700,
        h: 220,
        rotation: 0,
        opacity: 1,
        blendMode: "source-over",
        text: "LUYỆN THI TOÁN 12\nCHINH PHỤC 9+ THPT",
        fontSize: 64,
        fontFamily: FONT_FAMILIES[0],
        bold: true,
        italic: false,
        color: "#ffffff",
        align: "left",
        strokeColor: "#002e52",
        strokeWidth: 2,
        shadowColor: "rgba(0,0,0,0.45)",
        shadowBlur: 16,
        bgColor: "transparent",
        padding: 0,
        borderRadius: 0,
      },
      {
        id: createLayerId("txt"),
        kind: "text",
        name: "Mô tả phụ",
        visible: true,
        locked: false,
        x: 76,
        y: 430,
        w: 680,
        h: 96,
        rotation: 0,
        opacity: 0.95,
        blendMode: "source-over",
        text: "Tích hợp Bảng 3D xoay 360° • Máy tính huy-990 PRO • Chữa đề chi tiết",
        fontSize: 24,
        fontFamily: FONT_FAMILIES[0],
        bold: false,
        italic: false,
        color: "#bae6fd",
        align: "left",
        strokeColor: "transparent",
        strokeWidth: 0,
        shadowColor: "transparent",
        shadowBlur: 0,
        bgColor: "transparent",
        padding: 0,
        borderRadius: 0,
      },
      {
        id: createLayerId("txt"),
        kind: "text",
        name: "Điểm số nổi bật trong thẻ",
        visible: true,
        locked: false,
        x: 855,
        y: 345,
        w: 310,
        h: 180,
        rotation: 0,
        opacity: 1,
        blendMode: "source-over",
        text: "ĐIỂM 10⁺\nHUY-PHOTOSOP",
        fontSize: 36,
        fontFamily: FONT_FAMILIES[0],
        bold: true,
        italic: false,
        color: "#004f85",
        align: "center",
        strokeColor: "transparent",
        strokeWidth: 0,
        shadowColor: "transparent",
        shadowBlur: 0,
        bgColor: "transparent",
        padding: 0,
        borderRadius: 0,
      },
    ],
  };
}

// ============================================================================
// 3. RENDER CANVAS CHẤT LƯỢNG CAO & BỘ XUẤT PNG / JPG / SVG / PDF
// ============================================================================

const imageCache = new Map<string, HTMLImageElement>();

export function loadStudioImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached && cached.complete && cached.naturalWidth > 0) {
    return Promise.resolve(cached);
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      imageCache.set(src, img);
      resolve(img);
    };
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function buildImageCssFilter(layer: ImageLayer): string {
  const parts: string[] = [];
  if (layer.brightness !== 100) parts.push(`brightness(${layer.brightness}%)`);
  if (layer.contrast !== 100) parts.push(`contrast(${layer.contrast}%)`);
  if (layer.saturation !== 100) parts.push(`saturate(${layer.saturation}%)`);
  if (layer.hue !== 0) parts.push(`hue-rotate(${layer.hue}deg)`);
  if (layer.sepia && layer.sepia > 0) parts.push(`sepia(${layer.sepia}%)`);
  if (layer.blur > 0) parts.push(`blur(${layer.blur}px)`);
  if (layer.invert) parts.push("invert(1)");
  const lut = LUT_PRESETS.find((l) => l.id === layer.lut);
  if (lut && lut.cssFilter) parts.push(lut.cssFilter);
  return parts.length > 0 ? parts.join(" ") : "none";
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.max(0, Math.min(r, Math.min(w, h) / 2));
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  spikes = 5
) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

export async function renderDocToCanvas(
  ctx: CanvasRenderingContext2D,
  doc: StudioDoc,
  options: { drawCheckerIfTransparent?: boolean } = {}
): Promise<void> {
  const { width, height } = doc;
  ctx.clearRect(0, 0, width, height);

  // 1. Nền Artboard
  if (doc.background === "transparent") {
    if (options.drawCheckerIfTransparent) {
      const cell = 18;
      for (let y = 0; y < height; y += cell) {
        for (let x = 0; x < width; x += cell) {
          ctx.fillStyle =
            ((x / cell + y / cell) & 1) === 0 ? "#cbd5e1" : "#f8fafc";
          ctx.fillRect(x, y, cell, cell);
        }
      }
    }
  } else if (doc.backgroundGradientTo) {
    const grd = ctx.createLinearGradient(0, 0, width, height);
    grd.addColorStop(0, doc.background);
    grd.addColorStop(1, doc.backgroundGradientTo);
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = doc.background;
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Vẽ từng Layer theo thứ tự dưới → trên
  for (const layer of doc.layers) {
    if (!layer.visible) continue;
    await renderLayerToContext(ctx, layer);
  }
}

/** Vẽ 1 Layer độc lập lên CanvasRenderingContext2D (tái sử dụng cho cả Artboard & Export .PSD từng lớp) */
export async function renderLayerToContext(
  ctx: CanvasRenderingContext2D,
  layer: StudioLayer,
  offset: { dx?: number; dy?: number; skipOpacityAndBlend?: boolean } = {}
): Promise<void> {
  const dx = offset.dx ?? 0;
  const dy = offset.dy ?? 0;

  ctx.save();
  if (!offset.skipOpacityAndBlend) {
    ctx.globalAlpha = Math.max(0, Math.min(1, layer.opacity));
    ctx.globalCompositeOperation = layer.blendMode;
  }

  // Hiệu ứng lớp Layer Styles (fx: Drop Shadow / Outer Glow chuẩn Photoshop CS6)
  const fx = layer.fx;
  if (fx?.outerGlowEnabled) {
    ctx.shadowColor = fx.outerGlowColor || "#38bdf8";
    ctx.shadowBlur = fx.outerGlowBlur ?? 20;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
  } else if (fx?.dropShadowEnabled) {
    ctx.shadowColor = fx.dropShadowColor || "rgba(0,0,0,0.55)";
    ctx.shadowBlur = fx.dropShadowBlur ?? 16;
    ctx.shadowOffsetX = fx.dropShadowX ?? 6;
    ctx.shadowOffsetY = fx.dropShadowY ?? 8;
  }

  const cx = layer.x + dx + layer.w / 2;
  const cy = layer.y + dy + layer.h / 2;
  ctx.translate(cx, cy);
  if (layer.rotation) {
    ctx.rotate((layer.rotation * Math.PI) / 180);
  }

  if (layer.kind === "image") {
    try {
      const img = await loadStudioImage(layer.src);
      ctx.save();
      if (layer.borderRadius > 0) {
        drawRoundedRectPath(
          ctx,
          -layer.w / 2,
          -layer.h / 2,
          layer.w,
          layer.h,
          layer.borderRadius
        );
        ctx.clip();
      }
      ctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
      ctx.filter = buildImageCssFilter(layer);
      ctx.drawImage(img, -layer.w / 2, -layer.h / 2, layer.w, layer.h);

      // Cân bằng nhiệt độ màu Ấm/Lạnh (Temperature)
      if (layer.temperature && layer.temperature !== 0) {
        ctx.filter = "none";
        const alpha = Math.min(0.45, Math.abs(layer.temperature) / 120);
        ctx.fillStyle =
          layer.temperature > 0
            ? `rgba(255, 148, 36, ${alpha.toFixed(2)})`
            : `rgba(56, 165, 255, ${alpha.toFixed(2)})`;
        ctx.globalCompositeOperation = "soft-light";
        ctx.fillRect(-layer.w / 2, -layer.h / 2, layer.w, layer.h);
        ctx.globalCompositeOperation = "source-over";
      }

      if (layer.vignette && layer.vignette > 0) {
        ctx.filter = "none";
        const vg = ctx.createRadialGradient(
          0,
          0,
          Math.min(layer.w, layer.h) * 0.25,
          0,
          0,
          Math.max(layer.w, layer.h) * 0.72
        );
        vg.addColorStop(0, "rgba(0,0,0,0)");
        vg.addColorStop(
          1,
          `rgba(0,0,0,${Math.min(0.85, layer.vignette / 100).toFixed(2)})`
        );
        ctx.fillStyle = vg;
        ctx.fillRect(-layer.w / 2, -layer.h / 2, layer.w, layer.h);
      }
      ctx.restore();

      // Stroke Fx viền ngoài lớp ảnh
      if (fx?.strokeFxEnabled && (fx.strokeFxWidth ?? 0) > 0) {
        ctx.save();
        ctx.shadowBlur = 0;
        drawRoundedRectPath(
          ctx,
          -layer.w / 2,
          -layer.h / 2,
          layer.w,
          layer.h,
          layer.borderRadius
        );
        ctx.strokeStyle = fx.strokeFxColor || "#ffffff";
        ctx.lineWidth = fx.strokeFxWidth ?? 4;
        ctx.stroke();
        ctx.restore();
      }
    } catch {
      ctx.fillStyle = "#334155";
      ctx.fillRect(-layer.w / 2, -layer.h / 2, layer.w, layer.h);
    }
  } else if (layer.kind === "shape") {
    ctx.save();
    if (!fx?.dropShadowEnabled && !fx?.outerGlowEnabled && layer.shadowBlur > 0) {
      ctx.shadowColor = "rgba(15, 23, 42, 0.32)";
      ctx.shadowBlur = layer.shadowBlur;
      ctx.shadowOffsetY = 6;
    }

    let fillStyle: string | CanvasGradient = layer.fill;
    if (layer.gradientTo && layer.fill !== "transparent") {
      const ang = ((layer.gradientAngle ?? 135) * Math.PI) / 180;
      const gx = Math.cos(ang) * (layer.w / 2);
      const gy = Math.sin(ang) * (layer.h / 2);
      const g = ctx.createLinearGradient(-gx, -gy, gx, gy);
      g.addColorStop(0, layer.fill);
      g.addColorStop(1, layer.gradientTo);
      fillStyle = g;
    }

    const hw = layer.w / 2;
    const hh = layer.h / 2;

    if (layer.shape === "rect" || layer.shape === "badge") {
      drawRoundedRectPath(
        ctx,
        -hw,
        -hh,
        layer.w,
        layer.h,
        layer.shape === "badge" ? 999 : layer.borderRadius
      );
    } else if (layer.shape === "circle") {
      ctx.beginPath();
      ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
    } else if (layer.shape === "triangle") {
      ctx.beginPath();
      ctx.moveTo(0, -hh);
      ctx.lineTo(hw, hh);
      ctx.lineTo(-hw, hh);
      ctx.closePath();
    } else if (layer.shape === "star") {
      const r = Math.min(hw, hh);
      drawStarPath(ctx, 0, 0, r, r * 0.45, 5);
    } else if (layer.shape === "arrow") {
      ctx.beginPath();
      ctx.moveTo(-hw, -hh * 0.35);
      ctx.lineTo(hw * 0.25, -hh * 0.35);
      ctx.lineTo(hw * 0.25, -hh);
      ctx.lineTo(hw, 0);
      ctx.lineTo(hw * 0.25, hh);
      ctx.lineTo(hw * 0.25, hh * 0.35);
      ctx.lineTo(-hw, hh * 0.35);
      ctx.closePath();
    } else if (layer.shape === "line") {
      ctx.beginPath();
      ctx.moveTo(-hw, 0);
      ctx.lineTo(hw, 0);
    }

    if (layer.shape !== "line" && layer.fill !== "transparent") {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    const effectiveStrokeWidth = fx?.strokeFxEnabled
      ? fx.strokeFxWidth ?? layer.strokeWidth
      : layer.strokeWidth;
    const effectiveStrokeColor = fx?.strokeFxEnabled
      ? fx.strokeFxColor || layer.strokeColor
      : layer.strokeColor;
    if (effectiveStrokeWidth > 0 && effectiveStrokeColor !== "transparent") {
      ctx.strokeStyle = effectiveStrokeColor;
      ctx.lineWidth = effectiveStrokeWidth;
      if (layer.dashed) ctx.setLineDash([12, 8]);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.stroke();
    }
    ctx.restore();
  } else if (layer.kind === "text") {
    ctx.save();
    const hw = layer.w / 2;
    const hh = layer.h / 2;

    if (layer.bgColor && layer.bgColor !== "transparent") {
      ctx.save();
      if (layer.shadowBlur > 0) {
        ctx.shadowColor = layer.shadowColor;
        ctx.shadowBlur = layer.shadowBlur;
      }
      drawRoundedRectPath(ctx, -hw, -hh, layer.w, layer.h, layer.borderRadius);
      ctx.fillStyle = layer.bgColor;
      ctx.fill();
      ctx.restore();
    }

    ctx.font = `${layer.italic ? "italic " : ""}${layer.bold ? "800 " : "500 "}${layer.fontSize}px ${layer.fontFamily}`;
    ctx.textAlign = layer.align;
    ctx.textBaseline = "top";

    const lines = layer.text.split("\n");
    const lineHeight = layer.fontSize * 1.28;
    const totalH = lines.length * lineHeight;
    const startY = -totalH / 2;
    const textX =
      layer.align === "left"
        ? -hw + layer.padding
        : layer.align === "right"
          ? hw - layer.padding
          : 0;

    if (!fx?.dropShadowEnabled && !fx?.outerGlowEnabled && layer.shadowBlur > 0 && layer.shadowColor !== "transparent") {
      ctx.shadowColor = layer.shadowColor;
      ctx.shadowBlur = layer.shadowBlur;
      ctx.shadowOffsetY = 3;
    }

    const strokeW = fx?.strokeFxEnabled
      ? fx.strokeFxWidth ?? layer.strokeWidth
      : layer.strokeWidth;
    const strokeC = fx?.strokeFxEnabled
      ? fx.strokeFxColor || layer.strokeColor
      : layer.strokeColor;

    lines.forEach((line, idx) => {
      const ly = startY + idx * lineHeight;
      if (strokeW > 0 && strokeC !== "transparent") {
        ctx.strokeStyle = strokeC;
        ctx.lineWidth = strokeW * 2;
        ctx.lineJoin = "round";
        ctx.strokeText(line, textX, ly);
      }
      ctx.fillStyle = layer.color;
      ctx.fillText(line, textX, ly);
    });
    ctx.restore();
  } else if (layer.kind === "path") {
    if (layer.points.length >= 2) {
      ctx.save();
      if (layer.isEraser) {
        ctx.globalCompositeOperation = "destination-out";
      }
      const hardness = layer.hardness ?? 100;
      if (!layer.isEraser && hardness < 100) {
        ctx.shadowColor = layer.strokeColor;
        ctx.shadowBlur = Math.round(((100 - hardness) / 100) * layer.strokeWidth * 1.1);
      }
      ctx.strokeStyle = layer.strokeColor;
      ctx.lineWidth = layer.strokeWidth;
      if (layer.dashed) ctx.setLineDash([12, 8]);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      const first = layer.points[0];
      if (first) {
        ctx.moveTo(first.x + dx - cx, first.y + dy - cy);
        if (layer.points.length > 2 && !layer.closed) {
          for (let i = 1; i < layer.points.length - 1; i++) {
            const cur = layer.points[i];
            const nxt = layer.points[i + 1];
            if (!cur || !nxt) continue;
            const midX = (cur.x + nxt.x) / 2 + dx - cx;
            const midY = (cur.y + nxt.y) / 2 + dy - cy;
            ctx.quadraticCurveTo(cur.x + dx - cx, cur.y + dy - cy, midX, midY);
          }
          const last = layer.points[layer.points.length - 1];
          if (last) ctx.lineTo(last.x + dx - cx, last.y + dy - cy);
        } else {
          for (let i = 1; i < layer.points.length; i++) {
            const p = layer.points[i];
            if (!p) continue;
            ctx.lineTo(p.x + dx - cx, p.y + dy - cy);
          }
        }
        if (layer.closed) {
          ctx.closePath();
          if (layer.fill && layer.fill !== "transparent") {
            ctx.fillStyle = layer.fill;
            ctx.fill();
          }
        }
        if (layer.strokeWidth > 0 && layer.strokeColor !== "transparent") {
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  ctx.restore();
}

/** Kết xuất 1 layer ra canvas riêng có kích thước bằng trang để đóng gói thành layer thật trong file .PSD */
export async function renderSingleLayerCanvas(
  layer: StudioLayer,
  docWidth: number,
  docHeight: number
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(docWidth));
  canvas.height = Math.max(1, Math.round(docHeight));
  const ctx = canvas.getContext("2d");
  if (ctx) {
    await renderLayerToContext(ctx, layer, { skipOpacityAndBlend: true });
  }
  return canvas;
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Xuất tệp SVG Vector chuẩn Illustrator (giữ nguyên vector sắc nét cho hình khối, nét vẽ, chữ & ảnh nhúng) */
export function buildStudioSvgString(doc: StudioDoc): string {
  const parts: string[] = [];
  const defs: string[] = [];

  if (doc.background !== "transparent") {
    if (doc.backgroundGradientTo) {
      defs.push(
        `<linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${doc.background}"/><stop offset="100%" stop-color="${doc.backgroundGradientTo}"/></linearGradient>`
      );
      parts.push(
        `<rect width="${doc.width}" height="${doc.height}" fill="url(#bgGrad)"/>`
      );
    } else {
      parts.push(
        `<rect width="${doc.width}" height="${doc.height}" fill="${doc.background}"/>`
      );
    }
  }

  doc.layers.forEach((layer, idx) => {
    if (!layer.visible) return;
    const cx = layer.x + layer.w / 2;
    const cy = layer.y + layer.h / 2;
    const transform = layer.rotation
      ? ` transform="rotate(${layer.rotation} ${cx.toFixed(1)} ${cy.toFixed(1)})"`
      : "";
    const opacityAttr = ` opacity="${layer.opacity.toFixed(2)}"`;

    if (layer.kind === "image") {
      parts.push(
        `<image href="${escapeXml(layer.src)}" x="${layer.x.toFixed(1)}" y="${layer.y.toFixed(1)}" width="${layer.w.toFixed(1)}" height="${layer.h.toFixed(1)}" preserveAspectRatio="none"${opacityAttr}${transform}/>`
      );
    } else if (layer.kind === "shape") {
      let fillAttr = layer.fill === "transparent" ? "none" : layer.fill;
      if (layer.gradientTo && layer.fill !== "transparent") {
        const gid = `g_${idx}`;
        defs.push(
          `<linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${layer.fill}"/><stop offset="100%" stop-color="${layer.gradientTo}"/></linearGradient>`
        );
        fillAttr = `url(#${gid})`;
      }
      const strokeAttr =
        layer.strokeWidth > 0 && layer.strokeColor !== "transparent"
          ? ` stroke="${layer.strokeColor}" stroke-width="${layer.strokeWidth}"${layer.dashed ? ' stroke-dasharray="12 8"' : ""}`
          : "";

      if (layer.shape === "rect" || layer.shape === "badge") {
        const rx = layer.shape === "badge" ? Math.min(layer.w, layer.h) / 2 : layer.borderRadius;
        parts.push(
          `<rect x="${layer.x.toFixed(1)}" y="${layer.y.toFixed(1)}" width="${layer.w.toFixed(1)}" height="${layer.h.toFixed(1)}" rx="${rx}" fill="${fillAttr}"${strokeAttr}${opacityAttr}${transform}/>`
        );
      } else if (layer.shape === "circle") {
        parts.push(
          `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(layer.w / 2).toFixed(1)}" ry="${(layer.h / 2).toFixed(1)}" fill="${fillAttr}"${strokeAttr}${opacityAttr}${transform}/>`
        );
      } else if (layer.shape === "triangle") {
        parts.push(
          `<polygon points="${cx.toFixed(1)},${layer.y.toFixed(1)} ${(layer.x + layer.w).toFixed(1)},${(layer.y + layer.h).toFixed(1)} ${layer.x.toFixed(1)},${(layer.y + layer.h).toFixed(1)}" fill="${fillAttr}"${strokeAttr}${opacityAttr}${transform}/>`
        );
      } else if (layer.shape === "line") {
        parts.push(
          `<line x1="${layer.x.toFixed(1)}" y1="${cy.toFixed(1)}" x2="${(layer.x + layer.w).toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${layer.strokeColor || layer.fill}" stroke-width="${Math.max(2, layer.strokeWidth)}"${opacityAttr}${transform}/>`
        );
      } else {
        // star / arrow fallback path
        const r = Math.min(layer.w, layer.h) / 2;
        const pts: string[] = [];
        for (let i = 0; i < 10; i++) {
          const rad = i % 2 === 0 ? r : r * 0.45;
          const a = -Math.PI / 2 + (i * Math.PI) / 5;
          pts.push(`${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`);
        }
        parts.push(
          `<polygon points="${pts.join(" ")}" fill="${fillAttr}"${strokeAttr}${opacityAttr}${transform}/>`
        );
      }
    } else if (layer.kind === "text") {
      const anchor =
        layer.align === "left"
          ? "start"
          : layer.align === "right"
            ? "end"
            : "middle";
      const tx =
        layer.align === "left"
          ? layer.x + layer.padding
          : layer.align === "right"
            ? layer.x + layer.w - layer.padding
            : cx;
      const lines = layer.text.split("\n");
      const lh = layer.fontSize * 1.28;
      const startY = cy - (lines.length * lh) / 2 + layer.fontSize * 0.85;
      if (layer.bgColor && layer.bgColor !== "transparent") {
        parts.push(
          `<rect x="${layer.x.toFixed(1)}" y="${layer.y.toFixed(1)}" width="${layer.w.toFixed(1)}" height="${layer.h.toFixed(1)}" rx="${layer.borderRadius}" fill="${layer.bgColor}"${opacityAttr}${transform}/>`
        );
      }
      const tspans = lines
        .map(
          (ln, i) =>
            `<tspan x="${tx.toFixed(1)}" y="${(startY + i * lh).toFixed(1)}">${escapeXml(ln)}</tspan>`
        )
        .join("");
      parts.push(
        `<text text-anchor="${anchor}" font-family="${escapeXml(layer.fontFamily)}" font-size="${layer.fontSize}" font-weight="${layer.bold ? 800 : 500}" font-style="${layer.italic ? "italic" : "normal"}" fill="${layer.color}"${opacityAttr}${transform}>${tspans}</text>`
      );
    } else if (layer.kind === "path" && layer.points.length >= 2) {
      const d = layer.points
        .map(
          (p, i) =>
            `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`
        )
        .join(" ");
      parts.push(
        `<path d="${d}" fill="none" stroke="${layer.strokeColor}" stroke-width="${layer.strokeWidth}" stroke-linecap="round" stroke-linejoin="round"${opacityAttr}/>`
      );
    }
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${doc.width} ${doc.height}" width="${doc.width}" height="${doc.height}">
  ${defs.length ? `<defs>${defs.join("")}</defs>` : ""}
  ${parts.join("\n  ")}
</svg>`;
}

export async function exportStudioFile(
  doc: StudioDoc,
  format: "png" | "jpg" | "svg" | "pdf" | "json" | "psd"
): Promise<void> {
  const safeSlug =
    doc.title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "photosop-26-pro";

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  if (format === "psd") {
    const { exportPsdBlob } = await import("./fileCodecs");
    const blob = await exportPsdBlob(doc);
    triggerDownload(blob, `${safeSlug}.psd`);
    return;
  }

  if (format === "json") {
    const blob = new Blob([JSON.stringify(doc, null, 2)], {
      type: "application/json",
    });
    triggerDownload(blob, `${safeSlug}.huyps.json`);
    return;
  }

  if (format === "svg") {
    const svgStr = buildStudioSvgString(doc);
    triggerDownload(
      new Blob([svgStr], { type: "image/svg+xml;charset=utf-8" }),
      `${safeSlug}.svg`
    );
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.width = doc.width;
  canvas.height = doc.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  if (format === "jpg" && doc.background === "transparent") {
    await renderDocToCanvas(ctx, { ...doc, background: "#ffffff" });
  } else {
    await renderDocToCanvas(ctx, doc);
  }

  if (format === "png") {
    canvas.toBlob((blob) => {
      if (blob) triggerDownload(blob, `${safeSlug}.png`);
    }, "image/png");
    return;
  }

  if (format === "jpg") {
    canvas.toBlob(
      (blob) => {
        if (blob) triggerDownload(blob, `${safeSlug}.jpg`);
      },
      "image/jpeg",
      0.92
    );
    return;
  }

  if (format === "pdf") {
    const pngDataUrl = canvas.toDataURL("image/png");
    const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());
    const pdf = await PDFDocument.create();
    const img = await pdf.embedPng(pngBytes);
    const page = pdf.addPage([doc.width * 0.75, doc.height * 0.75]);
    page.drawImage(img, {
      x: 0,
      y: 0,
      width: doc.width * 0.75,
      height: doc.height * 0.75,
    });
    const pdfBytes = await pdf.save();
    triggerDownload(
      new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" }),
      `${safeSlug}.pdf`
    );
  }
}

// ============================================================================
// 4. AI TÁCH NỀN 1 CHẠM CHO LAYER ẢNH (TÁI SỬ DỤNG MEDIAPIPE TASKS VISION)
// ============================================================================

const MEDIAPIPE_WASM_ROOT =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.4.0/wasm";

const IMAGE_SEG_MODEL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite";

export async function removeBackgroundOneClick(
  src: string
): Promise<{ ok: boolean; dataUrl?: string; message: string }> {
  try {
    const img = await loadStudioImage(src);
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
        // fallback CPU
      }
    }
    if (!segmenter) {
      return {
        ok: false,
        message: "Không khởi tạo được AI tách nền trên trình duyệt này.",
      };
    }

    const result = segmenter.segment(img);
    const masks = result.confidenceMasks;
    if (!masks || masks.length === 0) {
      segmenter.close();
      return { ok: false, message: "Không nhận diện được chủ thể trong ảnh." };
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
      segmenter.close();
      return { ok: false, message: "Không đọc được mặt nạ AI." };
    }

    const mw = mask.width;
    const mh = mask.height;
    const floats = mask.getAsFloat32Array();

    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = mw;
    maskCanvas.height = mh;
    const mCtx = maskCanvas.getContext("2d")!;
    const imgData = mCtx.createImageData(mw, mh);
    for (let i = 0; i < mw * mh; i++) {
      const raw = floats[i] ?? 0;
      const prob = invert ? 1 - raw : raw;
      const t = Math.max(0, Math.min(1, (prob - 0.3) / 0.42));
      const smooth = t * t * (3 - 2 * t);
      const idx = i * 4;
      imgData.data[idx] = 255;
      imgData.data[idx + 1] = 255;
      imgData.data[idx + 2] = 255;
      imgData.data[idx + 3] = Math.round(smooth * 255);
    }
    mCtx.putImageData(imgData, 0, 0);

    const outW = img.naturalWidth || img.width;
    const outH = img.naturalHeight || img.height;
    const outCanvas = document.createElement("canvas");
    outCanvas.width = outW;
    outCanvas.height = outH;
    const oCtx = outCanvas.getContext("2d")!;
    oCtx.save();
    oCtx.filter = "blur(1.2px)";
    oCtx.drawImage(maskCanvas, 0, 0, outW, outH);
    oCtx.filter = "none";
    oCtx.globalCompositeOperation = "source-in";
    oCtx.drawImage(img, 0, 0, outW, outH);
    oCtx.restore();

    result.close();
    segmenter.close();

    return {
      ok: true,
      dataUrl: outCanvas.toDataURL("image/png"),
      message: "Đã tách nền trong suốt thành công!",
    };
  } catch {
    return {
      ok: false,
      message: "Lỗi khi chạy AI tách nền — vui lòng thử lại với ảnh chân dung rõ nét.",
    };
  }
}

// ============================================================================
// 5. THUẬT TOÁN XỬ LÝ PIXEL THẬT (MAGIC WAND · PAINT BUCKET · SHARPEN · FLATTEN)
// ============================================================================

function parseHexColor(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Magic Wand (Đũa thần — Phím W): Chọn & xóa vùng pixel cùng màu thành trong suốt PNG
 * Hỗ trợ chế độ liền kề (BFS Flood Fill) hoặc toàn ảnh + làm mềm biên viền
 */
export async function magicWandErase(
  src: string,
  normX: number,
  normY: number,
  tolerance = 32,
  contiguous = true
): Promise<{ ok: boolean; dataUrl?: string; count: number; message: string }> {
  try {
    const img = await loadStudioImage(src);
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { ok: false, count: 0, message: "Không tạo được ngữ cảnh Canvas." };
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const sx = Math.max(0, Math.min(w - 1, Math.round(normX * w)));
    const sy = Math.max(0, Math.min(h - 1, Math.round(normY * h)));
    const startIdx = (sy * w + sx) * 4;
    const tr = data[startIdx] ?? 0;
    const tg = data[startIdx + 1] ?? 0;
    const tb = data[startIdx + 2] ?? 0;
    const ta = data[startIdx + 3] ?? 255;

    if (ta < 10) {
      return { ok: false, count: 0, message: "Điểm bạn bấm vốn đã trong suốt." };
    }

    const tolSq = tolerance * tolerance * 3;
    const softSq = (tolerance + 14) * (tolerance + 14) * 3;
    let erased = 0;

    if (!contiguous) {
      for (let i = 0; i < w * h; i++) {
        const idx = i * 4;
        if ((data[idx + 3] ?? 0) === 0) continue;
        const dr = (data[idx] ?? 0) - tr;
        const dg = (data[idx + 1] ?? 0) - tg;
        const db = (data[idx + 2] ?? 0) - tb;
        const distSq = dr * dr + dg * dg + db * db;
        if (distSq <= tolSq) {
          data[idx + 3] = 0;
          erased++;
        } else if (distSq <= softSq) {
          const factor = (distSq - tolSq) / Math.max(1, softSq - tolSq);
          data[idx + 3] = Math.round((data[idx + 3] ?? 255) * factor);
        }
      }
    } else {
      const visited = new Uint8Array(w * h);
      const queue = new Int32Array(w * h);
      let head = 0;
      let tail = 0;
      const startPos = sy * w + sx;
      visited[startPos] = 1;
      queue[tail++] = startPos;

      while (head < tail) {
        const pos = queue[head++] ?? 0;
        const idx = pos * 4;
        data[idx + 3] = 0;
        erased++;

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
          if ((data[nIdx + 3] ?? 0) === 0) continue;
          const dr = (data[nIdx] ?? 0) - tr;
          const dg = (data[nIdx + 1] ?? 0) - tg;
          const db = (data[nIdx + 2] ?? 0) - tb;
          const distSq = dr * dr + dg * dg + db * db;
          if (distSq <= tolSq) {
            queue[tail++] = nPos;
          } else if (distSq <= softSq) {
            const factor = (distSq - tolSq) / Math.max(1, softSq - tolSq);
            data[nIdx + 3] = Math.round((data[nIdx + 3] ?? 255) * factor);
          }
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return {
      ok: true,
      dataUrl: canvas.toDataURL("image/png"),
      count: erased,
      message: `Magic Wand đã tách trong suốt ${erased.toLocaleString("vi-VN")} điểm ảnh (dung sai ${tolerance})!`,
    };
  } catch {
    return { ok: false, count: 0, message: "Không chạy được Magic Wand trên ảnh này." };
  }
}

/**
 * Paint Bucket (Thùng sơn — Phím K): Đổ màu Foreground trực tiếp vào vùng cùng màu trên ảnh
 */
export async function paintBucketFill(
  src: string,
  normX: number,
  normY: number,
  fillHex: string,
  tolerance = 36
): Promise<{ ok: boolean; dataUrl?: string; message: string }> {
  try {
    const img = await loadStudioImage(src);
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { ok: false, message: "Không tạo được Canvas." };
    ctx.drawImage(img, 0, 0, w, h);

    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    const sx = Math.max(0, Math.min(w - 1, Math.round(normX * w)));
    const sy = Math.max(0, Math.min(h - 1, Math.round(normY * h)));
    const startIdx = (sy * w + sx) * 4;
    const tr = data[startIdx] ?? 0;
    const tg = data[startIdx + 1] ?? 0;
    const tb = data[startIdx + 2] ?? 0;
    const ta = data[startIdx + 3] ?? 255;

    const [fr, fg, fb] = parseHexColor(fillHex);
    const tolSq = tolerance * tolerance * 3;
    const visited = new Uint8Array(w * h);
    const queue = new Int32Array(w * h);
    let head = 0;
    let tail = 0;
    const startPos = sy * w + sx;
    visited[startPos] = 1;
    queue[tail++] = startPos;

    while (head < tail) {
      const pos = queue[head++] ?? 0;
      const idx = pos * 4;
      data[idx] = fr;
      data[idx + 1] = fg;
      data[idx + 2] = fb;
      data[idx + 3] = 255;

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
        const dr = (data[nIdx] ?? 0) - tr;
        const dg = (data[nIdx + 1] ?? 0) - tg;
        const db = (data[nIdx + 2] ?? 0) - tb;
        const da = (data[nIdx + 3] ?? 255) - ta;
        if (dr * dr + dg * dg + db * db + da * da <= tolSq) {
          queue[tail++] = nPos;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return {
      ok: true,
      dataUrl: canvas.toDataURL("image/png"),
      message: `Đã tô vùng màu bằng ${fillHex.toUpperCase()}!`,
    };
  } catch {
    return { ok: false, message: "Không tô được vùng này." };
  }
}

/** Bộ lọc Làm sắc nét Unsharp Mask tích chập 3x3 (Filter -> Sharpen chuẩn Photoshop) */
export async function applySharpenToImage(
  src: string,
  amount = 0.65
): Promise<{ ok: boolean; dataUrl?: string; message: string }> {
  try {
    const img = await loadStudioImage(src);
    const w = img.naturalWidth || img.width;
    const h = img.naturalHeight || img.height;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return { ok: false, message: "Không tạo được Canvas." };
    ctx.drawImage(img, 0, 0, w, h);

    const srcData = ctx.getImageData(0, 0, w, h);
    const outData = ctx.createImageData(w, h);
    const s = srcData.data;
    const o = outData.data;
    const k = Math.max(0.2, Math.min(1.8, amount));

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        if (x === 0 || y === 0 || x === w - 1 || y === h - 1) {
          o[idx] = s[idx] ?? 0;
          o[idx + 1] = s[idx + 1] ?? 0;
          o[idx + 2] = s[idx + 2] ?? 0;
          o[idx + 3] = s[idx + 3] ?? 255;
          continue;
        }
        for (let c = 0; c < 3; c++) {
          const center = s[idx + c] ?? 0;
          const up = s[((y - 1) * w + x) * 4 + c] ?? center;
          const dn = s[((y + 1) * w + x) * 4 + c] ?? center;
          const lf = s[(y * w + x - 1) * 4 + c] ?? center;
          const rt = s[(y * w + x + 1) * 4 + c] ?? center;
          const val = center * (1 + 4 * k) - k * (up + dn + lf + rt);
          o[idx + c] = Math.max(0, Math.min(255, Math.round(val)));
        }
        o[idx + 3] = s[idx + 3] ?? 255;
      }
    }

    ctx.putImageData(outData, 0, 0);
    return {
      ok: true,
      dataUrl: canvas.toDataURL("image/png"),
      message: "Đã áp dụng bộ lọc Unsharp Mask (Làm sắc nét HD)!",
    };
  } catch {
    return { ok: false, message: "Không thể làm sắc nét lớp ảnh này." };
  }
}

/** Gộp phẳng tất cả các lớp đang hiển thị thành 1 lớp Ảnh PNG duy nhất (Layer -> Flatten Image) */
export async function flattenDocToImageLayer(doc: StudioDoc): Promise<ImageLayer> {
  const canvas = document.createElement("canvas");
  canvas.width = doc.width;
  canvas.height = doc.height;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    await renderDocToCanvas(ctx, doc, { drawCheckerIfTransparent: false });
  }
  return {
    id: createLayerId("flat"),
    kind: "image",
    name: `${doc.title} (Đã gộp phẳng)`,
    visible: true,
    locked: false,
    x: 0,
    y: 0,
    w: doc.width,
    h: doc.height,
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
  };
}
