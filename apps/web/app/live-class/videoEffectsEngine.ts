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
  svgDataUri: string;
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

function encodeSvg(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** 15 phông nền nghệ thuật SVG sắc nét theo 3 chủ đề Google Meet (tải tức thì 0ms, 0 lỗi mạng) */
export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  // ==================== NHÓM MỚI / GIÁO DỤC ====================
  {
    id: "edu-d10-studio",
    label: "Lớp học Điểm 10⁺",
    category: "new",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#0f2942"/><stop offset="55%" stop-color="#0a4a7a"/><stop offset="100%" stop-color="#0d1b2a"/></linearGradient>
        <radialGradient id="glow" cx="72%" cy="28%" r="48%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.45"/><stop offset="100%" stop-color="#38bdf8" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="960" height="540" fill="url(#bg)"/>
      <rect width="960" height="540" fill="url(#glow)"/>
      <rect x="64" y="54" width="540" height="310" rx="18" fill="#0b3b2e" stroke="#d97706" stroke-width="10"/>
      <text x="102" y="130" fill="rgba(255,255,255,0.42)" font-family="Georgia,serif" font-style="italic" font-size="30">y = ax² + bx + c   |   ∫ f(x)dx</text>
      <text x="102" y="190" fill="rgba(250,204,21,0.45)" font-family="system-ui,sans-serif" font-weight="800" font-size="24">ĐIỂM 10⁺ ONLINE STUDIO</text>
      <circle cx="485" cy="240" r="68" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2.5"/>
      <ellipse cx="485" cy="240" rx="68" ry="22" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="2" stroke-dasharray="6 5"/>
      <rect x="650" y="70" width="250" height="360" rx="14" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.16)"/>
      <rect x="676" y="128" width="198" height="10" rx="5" fill="#92400e"/>
      <rect x="676" y="218" width="198" height="10" rx="5" fill="#92400e"/>
      <rect x="676" y="308" width="198" height="10" rx="5" fill="#92400e"/>
      <rect x="690" y="88" width="24" height="40" rx="3" fill="#38bdf8"/><rect x="720" y="96" width="20" height="32" rx="3" fill="#f59e0b"/><rect x="746" y="84" width="26" height="44" rx="3" fill="#ef4444"/><rect x="782" y="92" width="22" height="36" rx="3" fill="#10b981"/>
      <rect x="0" y="438" width="960" height="102" fill="#1e293b"/>
    </svg>`),
  },
  {
    id: "edu-cozy-xmas",
    label: "Phòng đọc ấm áp",
    category: "new",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#3b1d16"/><stop offset="100%" stop-color="#1c0d0a"/></linearGradient>
        <radialGradient id="lamp" cx="25%" cy="35%" r="55%"><stop offset="0%" stop-color="#fbbf24" stop-opacity="0.5"/><stop offset="100%" stop-color="#fbbf24" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="960" height="540" fill="url(#wall)"/>
      <rect width="960" height="540" fill="url(#lamp)"/>
      <rect x="70" y="60" width="280" height="360" rx="14" fill="#2b140f" stroke="#78350f" stroke-width="5"/>
      <circle cx="145" cy="145" r="9" fill="#fde047" opacity="0.85"/><circle cx="205" cy="180" r="7" fill="#fb923c" opacity="0.8"/><circle cx="260" cy="135" r="8" fill="#fef08a" opacity="0.9"/>
      <rect x="640" y="90" width="250" height="320" rx="16" fill="#1f2937" stroke="#b45309" stroke-width="6"/>
      <circle cx="715" cy="180" r="36" fill="#fcd34d" opacity="0.22"/>
      <circle cx="810" cy="240" r="24" fill="#f97316" opacity="0.25"/>
      <rect x="0" y="440" width="960" height="100" fill="#29120c"/>
    </svg>`),
  },
  {
    id: "edu-space-orbit",
    label: "Trạm vũ trụ",
    category: "new",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="sp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#020617"/><stop offset="65%" stop-color="#0f172a"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>
        <radialGradient id="earth" cx="50%" cy="115%" r="75%"><stop offset="0%" stop-color="#38bdf8"/><stop offset="45%" stop-color="#1d4ed8"/><stop offset="72%" stop-color="#0284c7" stop-opacity="0.4"/><stop offset="100%" stop-color="#020617" stop-opacity="0"/></radialGradient>
      </defs>
      <rect width="960" height="540" fill="url(#sp)"/>
      <circle cx="130" cy="80" r="2" fill="#fff"/><circle cx="280" cy="54" r="1.5" fill="#bae6fd"/><circle cx="670" cy="70" r="2.2" fill="#fff"/><circle cx="840" cy="110" r="1.8" fill="#fde68a"/><circle cx="480" cy="40" r="1.5" fill="#fff"/>
      <ellipse cx="480" cy="545" rx="560" ry="230" fill="url(#earth)"/>
      <path d="M 0 0 L 960 0 L 960 540 L 0 540 Z M 85 52 Q 480 18 875 52 L 875 435 Q 480 468 85 435 Z" fill="#1e293b" fill-rule="evenodd" opacity="0.9"/>
    </svg>`),
  },
  {
    id: "edu-golden-street",
    label: "Phố cổ nắng chiều",
    category: "new",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="sun" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fef3c7"/><stop offset="50%" stop-color="#fdba74"/><stop offset="100%" stop-color="#9a3412"/></linearGradient>
      </defs>
      <rect width="960" height="540" fill="url(#sun)"/>
      <polygon points="0,40 310,130 310,540 0,540" fill="#b45309"/>
      <polygon points="960,40 650,130 650,540 960,540" fill="#92400e"/>
      <rect x="60" y="180" width="90" height="140" rx="45" fill="#fef3c7" opacity="0.72"/>
      <rect x="810" y="180" width="90" height="140" rx="45" fill="#fef3c7" opacity="0.65"/>
      <polygon points="310,410 650,410 960,540 0,540" fill="#78350f"/>
      <circle cx="480" cy="180" r="85" fill="#fef9c3" opacity="0.55"/>
    </svg>`),
  },
  {
    id: "edu-piano-lounge",
    label: "Phòng nhạc ấm cúng",
    category: "new",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="pl" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1e293b"/><stop offset="60%" stop-color="#334155"/><stop offset="100%" stop-color="#0f172a"/></linearGradient>
      </defs>
      <rect width="960" height="540" fill="url(#pl)"/>
      <rect x="90" y="70" width="220" height="280" rx="12" fill="#0f172a" stroke="#f59e0b" stroke-width="4" opacity="0.8"/>
      <circle cx="200" cy="180" r="65" fill="#fbbf24" opacity="0.22"/>
      <rect x="610" y="250" width="280" height="180" rx="12" fill="#090d16"/>
      <rect x="632" y="330" width="236" height="28" rx="4" fill="#f8fafc"/>
      <rect x="0" y="430" width="960" height="110" fill="#1c1917"/>
    </svg>`),
  },

  // ==================== NHÓM CHUYÊN NGHIỆP ====================
  {
    id: "pro-minimal-white",
    label: "Studio tối giản",
    category: "pro",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="mw" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f8fafc"/><stop offset="55%" stop-color="#e2e8f0"/><stop offset="100%" stop-color="#cbd5e1"/></linearGradient>
      </defs>
      <rect width="960" height="540" fill="url(#mw)"/>
      <polygon points="0,0 320,0 240,540 0,540" fill="#ffffff" opacity="0.55"/>
      <rect x="670" y="74" width="210" height="270" rx="14" fill="#ffffff" stroke="#cbd5e1" stroke-width="3"/>
      <circle cx="775" cy="185" r="56" fill="#0ea5e9" opacity="0.18"/>
      <circle cx="745" cy="225" r="34" fill="#6366f1" opacity="0.16"/>
      <rect x="0" y="430" width="960" height="110" fill="#d6d3d1"/>
    </svg>`),
  },
  {
    id: "pro-library",
    label: "Thư viện tri thức",
    category: "pro",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <rect width="960" height="540" fill="#292524"/>
      <rect x="40" y="30" width="880" height="450" rx="12" fill="#44403c" stroke="#78350f" stroke-width="10"/>
      <rect x="40" y="135" width="880" height="14" fill="#78350f"/><rect x="40" y="250" width="880" height="14" fill="#78350f"/><rect x="40" y="365" width="880" height="14" fill="#78350f"/>
      <g opacity="0.9">
        <rect x="75" y="65" width="28" height="70" rx="3" fill="#0284c7"/><rect x="108" y="75" width="24" height="60" rx="3" fill="#d97706"/><rect x="138" y="60" width="32" height="75" rx="3" fill="#dc2626"/><rect x="176" y="72" width="26" height="63" rx="3" fill="#059669"/><rect x="208" y="66" width="28" height="69" rx="3" fill="#4f46e5"/>
        <rect x="710" y="68" width="28" height="67" rx="3" fill="#f59e0b"/><rect x="744" y="60" width="32" height="75" rx="3" fill="#0ea5e9"/><rect x="782" y="74" width="24" height="61" rx="3" fill="#10b981"/><rect x="812" y="64" width="34" height="71" rx="3" fill="#e11d48"/>
        <rect x="85" y="175" width="30" height="75" rx="3" fill="#7c3aed"/><rect x="122" y="185" width="26" height="65" rx="3" fill="#0891b2"/><rect x="730" y="180" width="30" height="70" rx="3" fill="#2563eb"/><rect x="768" y="172" width="28" height="78" rx="3" fill="#ea580c"/>
      </g>
    </svg>`),
  },
  {
    id: "pro-wood-office",
    label: "Văn phòng gỗ sáng",
    category: "pro",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="wd" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#f5e6d3"/><stop offset="50%" stop-color="#e7d2b8"/><stop offset="100%" stop-color="#d6ba96"/></linearGradient>
      </defs>
      <rect width="960" height="540" fill="url(#wd)"/>
      <g stroke="#c4a47c" stroke-width="2" opacity="0.45">
        <line x1="80" y1="0" x2="80" y2="540"/><line x1="160" y1="0" x2="160" y2="540"/><line x1="240" y1="0" x2="240" y2="540"/><line x1="720" y1="0" x2="720" y2="540"/><line x1="800" y1="0" x2="800" y2="540"/><line x1="880" y1="0" x2="880" y2="540"/>
      </g>
      <circle cx="810" cy="290" r="68" fill="#fef3c7" opacity="0.65"/>
      <ellipse cx="145" cy="370" rx="70" ry="110" fill="#15803d" opacity="0.72"/>
      <rect x="0" y="440" width="960" height="100" fill="#bfa17a"/>
    </svg>`),
  },
  {
    id: "pro-skyline-glass",
    label: "Phòng họp tầng cao",
    category: "pro",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0284c7"/><stop offset="60%" stop-color="#7dd3fc"/><stop offset="100%" stop-color="#e0f2fe"/></linearGradient>
      </defs>
      <rect width="960" height="540" fill="url(#sky)"/>
      <rect x="70" y="210" width="95" height="230" fill="#64748b" opacity="0.65"/>
      <rect x="180" y="150" width="110" height="290" fill="#475569" opacity="0.68"/>
      <rect x="690" y="170" width="105" height="270" fill="#475569" opacity="0.68"/>
      <rect x="810" y="220" width="95" height="220" fill="#64748b" opacity="0.65"/>
      <line x1="320" y1="0" x2="320" y2="440" stroke="#e2e8f0" stroke-width="10"/>
      <line x1="640" y1="0" x2="640" y2="440" stroke="#e2e8f0" stroke-width="10"/>
      <rect x="0" y="438" width="960" height="102" fill="#334155"/>
    </svg>`),
  },
  {
    id: "pro-emerald-mint",
    label: "Phòng học xanh dịu",
    category: "pro",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="em" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d1fae5"/><stop offset="60%" stop-color="#a7f3d0"/><stop offset="100%" stop-color="#6ee7b7"/></linearGradient>
      </defs>
      <rect width="960" height="540" fill="url(#em)"/>
      <rect x="65" y="65" width="230" height="165" rx="16" fill="#ffffff" opacity="0.72"/>
      <rect x="675" y="80" width="215" height="260" rx="18" fill="#ffffff" opacity="0.62"/>
      <circle cx="180" cy="360" r="85" fill="#059669" opacity="0.22"/>
      <rect x="0" y="445" width="960" height="95" fill="#ecfdf5"/>
    </svg>`),
  },

  // ==================== NHÓM THIÊN NHIÊN ====================
  {
    id: "nat-ocean-sunrise",
    label: "Bình minh biển xanh",
    category: "nature",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="os" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0369a1"/><stop offset="48%" stop-color="#38bdf8"/><stop offset="62%" stop-color="#fde68a"/><stop offset="64%" stop-color="#0284c7"/><stop offset="100%" stop-color="#0c4a6e"/></linearGradient>
      </defs>
      <rect width="960" height="540" fill="url(#os)"/>
      <circle cx="720" cy="290" r="64" fill="#fef08a" opacity="0.88"/>
      <ellipse cx="720" cy="380" rx="140" ry="14" fill="#fef08a" opacity="0.35"/>
      <path d="M 0 360 Q 240 335 480 360 T 960 355 L 960 540 L 0 540 Z" fill="#075985" opacity="0.42"/>
    </svg>`),
  },
  {
    id: "nat-dalat-pine",
    label: "Rừng thông Đà Lạt",
    category: "nature",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="dp" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0f766e"/><stop offset="52%" stop-color="#5eead4"/><stop offset="100%" stop-color="#134e4a"/></linearGradient>
      </defs>
      <rect width="960" height="540" fill="url(#dp)"/>
      <path d="M 0 330 Q 260 220 520 310 T 960 270 L 960 540 L 0 540 Z" fill="#115e59" opacity="0.72"/>
      <path d="M 0 390 Q 320 310 660 390 T 960 360 L 960 540 L 0 540 Z" fill="#042f2e" opacity="0.88"/>
      <circle cx="240" cy="140" r="52" fill="#f0fdfa" opacity="0.55"/>
    </svg>`),
  },
  {
    id: "nat-autumn-lake",
    label: "Hồ thu sương sớm",
    category: "nature",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="al" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef3c7"/><stop offset="52%" stop-color="#fed7aa"/><stop offset="100%" stop-color="#94a3b8"/></linearGradient>
      </defs>
      <rect width="960" height="540" fill="url(#al)"/>
      <path d="M 0 300 Q 240 240 480 295 T 960 280 L 960 360 L 0 360 Z" fill="#c2410c" opacity="0.55"/>
      <rect x="0" y="340" width="960" height="200" fill="#64748b" opacity="0.45"/>
      <ellipse cx="480" cy="340" rx="460" ry="28" fill="#ffffff" opacity="0.38"/>
    </svg>`),
  },
  {
    id: "nat-sunset-hills",
    label: "Hoàng hôn núi đồi",
    category: "nature",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="sh" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#312e81"/><stop offset="45%" stop-color="#db2777"/><stop offset="75%" stop-color="#fb923c"/><stop offset="100%" stop-color="#451a03"/></linearGradient>
      </defs>
      <rect width="960" height="540" fill="url(#sh)"/>
      <circle cx="480" cy="285" r="78" fill="#fde047" opacity="0.82"/>
      <path d="M 0 370 Q 220 270 460 360 T 960 320 L 960 540 L 0 540 Z" fill="#4c1d95" opacity="0.65"/>
      <path d="M 0 430 Q 340 340 680 430 T 960 400 L 960 540 L 0 540 Z" fill="#1e1b4b" opacity="0.88"/>
    </svg>`),
  },
  {
    id: "nat-sakura-garden",
    label: "Vườn hoa anh đào",
    category: "nature",
    svgDataUri: encodeSvg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 540">
      <defs>
        <linearGradient id="sk" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fdf2f8"/><stop offset="55%" stop-color="#fbcfe8"/><stop offset="100%" stop-color="#f9a8d4"/></linearGradient>
      </defs>
      <rect width="960" height="540" fill="url(#sk)"/>
      <circle cx="140" cy="110" r="110" fill="#f472b6" opacity="0.35"/>
      <circle cx="820" cy="120" r="130" fill="#ec4899" opacity="0.28"/>
      <circle cx="240" cy="210" r="14" fill="#ffffff" opacity="0.7"/><circle cx="710" cy="190" r="12" fill="#ffffff" opacity="0.7"/><circle cx="640" cy="280" r="10" fill="#f472b6" opacity="0.5"/>
      <rect x="0" y="430" width="960" height="110" fill="#86efac" opacity="0.45"/>
    </svg>`),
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
      targetSrc = found?.svgDataUri ?? "";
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
        ctx.drawImage(this.bgImage, 0, 0, w, h);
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
