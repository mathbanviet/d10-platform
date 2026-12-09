import type React from "react";

export type IfunModelId =
  | "13hp"
  | "14hp"
  | "15hp"
  | "16hp"
  | "17hp"
  | "18hp"
  | "19hp";

export type IfunCutoutType = "notch" | "island" | "compact-island" | "pill-glass";

export interface IfunColorway {
  id: string;
  name: string;
  swatch: string;
  isDark: boolean;
  statusLight: boolean;
  /** Viền kim loại ngoài (thép không gỉ bóng hoặc titan phay xước) */
  frameGradient: string;
  /** Vạch phản chiếu ánh sáng dọc cạnh viền kim loại */
  frameHighlight: string;
  /** Màu nút cứng bên hông (âm lượng, nguồn, tác vụ) */
  buttonGradient: string;
  /** Màu vạch ăng-ten trên viền kim loại */
  antennaColor: string;
  /** Nền kính Liquid Glass bên trong màn hình */
  wallpaper: string;
  /** Độ dày viền đen OLED quanh màn hình */
  bezelPx: number;
  /** Màu nhấn tùy biến cho nút OK và dấu = */
  accentOk?: string;
  accentExe?: string;
}

export interface IfunModelSpec {
  id: IfunModelId;
  shortName: string;
  fullName: string;
  frameMaterial: string;
  cutout: IfunCutoutType;
  hasActionButton: boolean;
  hasCameraControl: boolean;
  cornerRadiusPx: number;
  colors: IfunColorway[];
}

export const IFUN_MODELS: IfunModelSpec[] = [
  // 1. iFun 13 Huy Pro — Viền thép không gỉ bóng + Tai thỏ (Notch)
  {
    id: "13hp",
    shortName: "13 HP",
    fullName: "iFun 13 Huy Pro",
    frameMaterial: "Thép không gỉ bóng",
    cutout: "notch",
    hasActionButton: false,
    hasCameraControl: false,
    cornerRadiusPx: 34,
    colors: [
      {
        id: "13hp-sierra",
        name: "Sierra Blue (Xanh Sierra)",
        swatch: "linear-gradient(135deg, #9bb5ce, #5b7f9f)",
        isDark: false,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #dbe9f6 0%, #8eaac4 24%, #eef5fb 50%, #5b7893 78%, #b9cfe3 100%)",
        frameHighlight: "rgba(255,255,255,0.92)",
        buttonGradient: "linear-gradient(180deg, #dce8f4, #6e8da8, #c7dbec)",
        antennaColor: "rgba(45,68,90,0.45)",
        wallpaper:
          "radial-gradient(circle at 20% 25%, rgba(191,219,254,0.9) 0%, transparent 50%), radial-gradient(circle at 82% 80%, rgba(147,197,253,0.75) 0%, transparent 50%), linear-gradient(180deg, #4f779c 0%, #9ab7d1 22%, #dce8f2 62%, #b5cde2 100%)",
        bezelPx: 5,
      },
      {
        id: "13hp-alpine",
        name: "Alpine Green (Xanh Rừng)",
        swatch: "linear-gradient(135deg, #576856, #2d3c2e)",
        isDark: true,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #8ca18a 0%, #445744 26%, #9cb39a 52%, #29382a 78%, #6e856d 100%)",
        frameHighlight: "rgba(220,252,231,0.55)",
        buttonGradient: "linear-gradient(180deg, #869e85, #344535, #738c72)",
        antennaColor: "rgba(20,30,22,0.55)",
        wallpaper:
          "radial-gradient(circle at 18% 28%, rgba(74,222,128,0.22) 0%, transparent 48%), radial-gradient(circle at 85% 75%, rgba(16,185,129,0.2) 0%, transparent 50%), linear-gradient(180deg, #1b2d22 0%, #2b4232 45%, #16241b 100%)",
        bezelPx: 5,
        accentOk: "linear-gradient(180deg, #16a34a 0%, #14532d 100%)",
        accentExe: "linear-gradient(180deg, #15803d 0%, #052e16 100%)",
      },
      {
        id: "13hp-gold",
        name: "Gold Steel (Vàng Gold)",
        swatch: "linear-gradient(135deg, #fae7cf, #c9a66b)",
        isDark: false,
        statusLight: false,
        frameGradient: "linear-gradient(135deg, #fff5e1 0%, #d4b27a 24%, #fff8eb 50%, #a58046 76%, #ebd2a4 100%)",
        frameHighlight: "rgba(255,251,235,0.95)",
        buttonGradient: "linear-gradient(180deg, #fae8c8, #b68e50, #f0d7a7)",
        antennaColor: "rgba(120,86,38,0.45)",
        wallpaper:
          "radial-gradient(circle at 15% 30%, rgba(254,240,138,0.65) 0%, transparent 50%), radial-gradient(circle at 88% 82%, rgba(253,186,116,0.58) 0%, transparent 48%), linear-gradient(180deg, #e7cfa3 0%, #f7ebd6 32%, #fdf6ea 70%, #ead5b0 100%)",
        bezelPx: 5,
      },
      {
        id: "13hp-graphite",
        name: "Graphite (Xám Than Chì)",
        swatch: "linear-gradient(135deg, #5c5b57, #262624)",
        isDark: true,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #8b8b87 0%, #3d3d3a 25%, #9d9d98 50%, #242422 78%, #6d6d69 100%)",
        frameHighlight: "rgba(255,255,255,0.5)",
        buttonGradient: "linear-gradient(180deg, #7f7f7b, #2c2c2a, #6b6b67)",
        antennaColor: "rgba(15,15,15,0.6)",
        wallpaper:
          "radial-gradient(circle at 80% 20%, rgba(148,163,184,0.28) 0%, transparent 48%), linear-gradient(180deg, #1f2228 0%, #2c313a 48%, #16191e 100%)",
        bezelPx: 5,
      },
    ],
  },

  // 2. iFun 14 Huy Pro — Viền thép bóng + Dynamic Island đời đầu
  {
    id: "14hp",
    shortName: "14 HP",
    fullName: "iFun 14 Huy Pro",
    frameMaterial: "Thép không gỉ bóng",
    cutout: "island",
    hasActionButton: false,
    hasCameraControl: false,
    cornerRadiusPx: 35,
    colors: [
      {
        id: "14hp-purple",
        name: "Deep Purple (Tím Đậm)",
        swatch: "linear-gradient(135deg, #7e698f, #41324d)",
        isDark: true,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #b39bc7 0%, #584569 25%, #c5b0d6 50%, #362842 78%, #88709c 100%)",
        frameHighlight: "rgba(243,232,255,0.65)",
        buttonGradient: "linear-gradient(180deg, #a48bb8, #453354, #8d74a1)",
        antennaColor: "rgba(32,20,46,0.6)",
        wallpaper:
          "radial-gradient(circle at 22% 28%, rgba(192,132,252,0.34) 0%, transparent 50%), radial-gradient(circle at 80% 78%, rgba(232,121,249,0.22) 0%, transparent 48%), linear-gradient(180deg, #271a38 0%, #3d2856 42%, #1d142b 100%)",
        bezelPx: 4.5,
        accentOk: "linear-gradient(180deg, #9333ea 0%, #581c87 100%)",
        accentExe: "linear-gradient(180deg, #7e22ce 0%, #3b0764 100%)",
      },
      {
        id: "14hp-gold",
        name: "Gold (Vàng Ánh Kim)",
        swatch: "linear-gradient(135deg, #f4e8ce, #c29b58)",
        isDark: false,
        statusLight: false,
        frameGradient: "linear-gradient(135deg, #fff6e5 0%, #cfa866 26%, #fff9ed 52%, #9a7439 78%, #e5c68c 100%)",
        frameHighlight: "rgba(255,255,255,0.92)",
        buttonGradient: "linear-gradient(180deg, #f7e4be, #ad8442, #e5c68c)",
        antennaColor: "rgba(115,82,34,0.45)",
        wallpaper:
          "radial-gradient(circle at 82% 24%, rgba(253,224,71,0.42) 0%, transparent 48%), radial-gradient(circle at 18% 78%, rgba(251,191,36,0.34) 0%, transparent 50%), linear-gradient(180deg, #e2c794 0%, #f6ecd7 30%, #fcf7ee 68%, #e7d1a7 100%)",
        bezelPx: 4.5,
      },
      {
        id: "14hp-black",
        name: "Space Black (Đen Không Gian)",
        swatch: "linear-gradient(135deg, #3c3d40, #111214)",
        isDark: true,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #64666b 0%, #222428 24%, #7a7d84 50%, #111215 78%, #4d4f54 100%)",
        frameHighlight: "rgba(255,255,255,0.42)",
        buttonGradient: "linear-gradient(180deg, #5c5e63, #181a1d, #484a4f)",
        antennaColor: "rgba(0,0,0,0.65)",
        wallpaper:
          "radial-gradient(circle at 50% 15%, rgba(56,189,248,0.18) 0%, transparent 45%), linear-gradient(180deg, #10131a 0%, #1c222e 50%, #0d1016 100%)",
        bezelPx: 4.5,
      },
      {
        id: "14hp-silver",
        name: "Silver (Bạc Ánh Tuyết)",
        swatch: "linear-gradient(135deg, #ffffff, #cbd5e1)",
        isDark: false,
        statusLight: false,
        frameGradient: "linear-gradient(135deg, #ffffff 0%, #b8c2ce 25%, #ffffff 50%, #7d8998 78%, #e2e8f0 100%)",
        frameHighlight: "rgba(255,255,255,0.98)",
        buttonGradient: "linear-gradient(180deg, #ffffff, #94a3b8, #e2e8f0)",
        antennaColor: "rgba(71,85,105,0.4)",
        wallpaper:
          "radial-gradient(circle at 18% 30%, rgba(224,242,254,0.85) 0%, transparent 50%), radial-gradient(circle at 82% 76%, rgba(226,232,240,0.9) 0%, transparent 50%), linear-gradient(180deg, #cbd5e1 0%, #f1f5f9 28%, #f8fafc 68%, #dbe4f0 100%)",
        bezelPx: 4.5,
      },
    ],
  },

  // 3. iFun 15 Huy Pro — Viền Titan phay xước + Nút Tác vụ
  {
    id: "15hp",
    shortName: "15 HP",
    fullName: "iFun 15 Huy Pro",
    frameMaterial: "Titan Grade 5 phay xước",
    cutout: "island",
    hasActionButton: true,
    hasCameraControl: false,
    cornerRadiusPx: 36,
    colors: [
      {
        id: "15hp-natural",
        name: "Natural Titanium (Titan Tự Nhiên)",
        swatch: "linear-gradient(135deg, #c7c2b8, #8c877e)",
        isDark: false,
        statusLight: false,
        frameGradient: "linear-gradient(135deg, #dfdcd4 0%, #9b968c 26%, #eae6de 52%, #747067 78%, #c6c1b7 100%)",
        frameHighlight: "rgba(255,255,255,0.85)",
        buttonGradient: "linear-gradient(180deg, #dad6cd, #847f76, #c6c1b7)",
        antennaColor: "rgba(68,64,58,0.45)",
        wallpaper:
          "radial-gradient(circle at 22% 24%, rgba(254,215,170,0.48) 0%, transparent 48%), radial-gradient(circle at 80% 78%, rgba(203,213,225,0.68) 0%, transparent 52%), linear-gradient(180deg, #b8b2a6 0%, #e4e1da 26%, #f0eee9 64%, #cfc9be 100%)",
        bezelPx: 4,
      },
      {
        id: "15hp-blue",
        name: "Blue Titanium (Titan Xanh)",
        swatch: "linear-gradient(135deg, #4b5c74, #212b3a)",
        isDark: true,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #7488a3 0%, #344359 26%, #889cb8 52%, #1d2736 78%, #586c87 100%)",
        frameHighlight: "rgba(219,234,254,0.55)",
        buttonGradient: "linear-gradient(180deg, #6e829e, #273547, #5c708c)",
        antennaColor: "rgba(15,23,42,0.6)",
        wallpaper:
          "radial-gradient(circle at 20% 22%, rgba(59,130,246,0.34) 0%, transparent 50%), radial-gradient(circle at 84% 78%, rgba(14,165,233,0.24) 0%, transparent 48%), linear-gradient(180deg, #162338 0%, #243957 46%, #111b2b 100%)",
        bezelPx: 4,
      },
      {
        id: "15hp-white",
        name: "White Titanium (Titan Trắng)",
        swatch: "linear-gradient(135deg, #f8f7f3, #d6d3cb)",
        isDark: false,
        statusLight: false,
        frameGradient: "linear-gradient(135deg, #ffffff 0%, #ccc9c0 28%, #faf9f6 54%, #9e9b93 80%, #e6e4dd 100%)",
        frameHighlight: "rgba(255,255,255,0.95)",
        buttonGradient: "linear-gradient(180deg, #faf9f6, #b3afa6, #e5e3dc)",
        antennaColor: "rgba(90,88,82,0.38)",
        wallpaper:
          "radial-gradient(circle at 18% 28%, rgba(224,231,255,0.7) 0%, transparent 48%), linear-gradient(180deg, #d7d5ce 0%, #f4f3ef 24%, #fafaf8 68%, #e4e2db 100%)",
        bezelPx: 4,
      },
      {
        id: "15hp-black",
        name: "Black Titanium (Titan Đen)",
        swatch: "linear-gradient(135deg, #4b4c4f, #1c1d20)",
        isDark: true,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #707276 0%, #2c2d30 26%, #7d7f84 52%, #18191b 78%, #54565a 100%)",
        frameHighlight: "rgba(255,255,255,0.42)",
        buttonGradient: "linear-gradient(180deg, #626468, #202124, #4c4e52)",
        antennaColor: "rgba(8,8,10,0.65)",
        wallpaper:
          "radial-gradient(circle at 80% 25%, rgba(99,102,241,0.22) 0%, transparent 48%), linear-gradient(180deg, #17181c 0%, #25272e 48%, #111216 100%)",
        bezelPx: 4,
      },
    ],
  },

  // 4. iFun 16 Huy Pro — Titan siêu mỏng + Nút Điều khiển Camera
  {
    id: "16hp",
    shortName: "16 HP",
    fullName: "iFun 16 Huy Pro",
    frameMaterial: "Titan siêu mỏng + Phím Camera",
    cutout: "island",
    hasActionButton: true,
    hasCameraControl: true,
    cornerRadiusPx: 37,
    colors: [
      {
        id: "16hp-desert",
        name: "Desert Titanium (Titan Sa Mạc)",
        swatch: "linear-gradient(135deg, #e5ccb0, #b8926a)",
        isDark: false,
        statusLight: false,
        frameGradient: "linear-gradient(135deg, #f5e2cb 0%, #bf9870 25%, #faecdc 50%, #946f4a 78%, #dcbe9c 100%)",
        frameHighlight: "rgba(255,247,237,0.92)",
        buttonGradient: "linear-gradient(180deg, #f0d7ba, #a67f58, #dfbe9b)",
        antennaColor: "rgba(110,76,44,0.45)",
        wallpaper:
          "radial-gradient(circle at 18% 32%, rgba(254,215,170,0.82) 0%, transparent 50%), radial-gradient(circle at 84% 76%, rgba(253,186,116,0.58) 0%, transparent 48%), linear-gradient(180deg, #c9a17a 0%, #ebd6be 24%, #f7ede0 62%, #dec2a2 100%)",
        bezelPx: 3.5,
      },
      {
        id: "16hp-natural",
        name: "Natural Titanium (Titan Tự Nhiên)",
        swatch: "linear-gradient(135deg, #ccc7be, #8f8a81)",
        isDark: false,
        statusLight: false,
        frameGradient: "linear-gradient(135deg, #e3e0d8 0%, #9d988f 26%, #edeae3 52%, #76726a 78%, #cac5bc 100%)",
        frameHighlight: "rgba(255,255,255,0.86)",
        buttonGradient: "linear-gradient(180deg, #dcd9d0, #858077, #c8c3ba)",
        antennaColor: "rgba(68,64,58,0.42)",
        wallpaper:
          "radial-gradient(circle at 20% 24%, rgba(186,230,253,0.45) 0%, transparent 48%), linear-gradient(180deg, #bbb5aa 0%, #e5e2db 24%, #f2f0ec 64%, #d2cdc3 100%)",
        bezelPx: 3.5,
      },
      {
        id: "16hp-white",
        name: "White Titanium (Titan Trắng)",
        swatch: "linear-gradient(135deg, #ffffff, #d9d6cf)",
        isDark: false,
        statusLight: false,
        frameGradient: "linear-gradient(135deg, #ffffff 0%, #cfccc4 26%, #ffffff 52%, #a29f97 78%, #eae8e2 100%)",
        frameHighlight: "rgba(255,255,255,0.96)",
        buttonGradient: "linear-gradient(180deg, #ffffff, #b8b5ad, #eae8e2)",
        antennaColor: "rgba(95,92,86,0.36)",
        wallpaper:
          "radial-gradient(circle at 80% 28%, rgba(199,210,254,0.52) 0%, transparent 50%), linear-gradient(180deg, #dcdad4 0%, #f5f4f1 24%, #fcfcfa 66%, #e7e5df 100%)",
        bezelPx: 3.5,
      },
      {
        id: "16hp-black",
        name: "Black Titanium (Titan Đen)",
        swatch: "linear-gradient(135deg, #3e3f42, #141517)",
        isDark: true,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #686a6e 0%, #242528 24%, #7a7c82 50%, #121315 78%, #4d4f54 100%)",
        frameHighlight: "rgba(255,255,255,0.44)",
        buttonGradient: "linear-gradient(180deg, #5d5f64, #1c1d20, #494b50)",
        antennaColor: "rgba(5,5,7,0.65)",
        wallpaper:
          "radial-gradient(circle at 22% 24%, rgba(251,146,60,0.2) 0%, transparent 45%), radial-gradient(circle at 80% 78%, rgba(56,189,248,0.18) 0%, transparent 48%), linear-gradient(180deg, #121317 0%, #202229 48%, #0e0f13 100%)",
        bezelPx: 3.5,
      },
    ],
  },

  // 5. iFun 17 Huy Pro — Khung hợp kim nguyên khối + Kính Liquid Glass
  {
    id: "17hp",
    shortName: "17 HP",
    fullName: "iFun 17 Huy Pro",
    frameMaterial: "Hợp kim Unibody + Liquid Glass",
    cutout: "compact-island",
    hasActionButton: true,
    hasCameraControl: true,
    cornerRadiusPx: 38,
    colors: [
      {
        id: "17hp-cosmic-orange",
        name: "Cosmic Orange (Cam Vũ Trụ)",
        swatch: "linear-gradient(135deg, #fb923c, #c2410c)",
        isDark: false,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #fed7aa 0%, #ea580c 25%, #ffedd5 50%, #9a3412 78%, #fb923c 100%)",
        frameHighlight: "rgba(255,237,213,0.92)",
        buttonGradient: "linear-gradient(180deg, #fdba74, #c2410c, #fb923c)",
        antennaColor: "rgba(124,45,18,0.5)",
        wallpaper:
          "radial-gradient(circle at 18% 28%, rgba(251,146,60,0.58) 0%, transparent 50%), radial-gradient(circle at 84% 82%, rgba(253,186,116,0.72) 0%, transparent 50%), linear-gradient(180deg, #ea580c 0%, #fdba74 22%, #ffedd5 60%, #fed7aa 100%)",
        bezelPx: 3.2,
      },
      {
        id: "17hp-deep-blue",
        name: "Deep Blue (Xanh Đại Dương)",
        swatch: "linear-gradient(135deg, #1d4ed8, #0f172a)",
        isDark: true,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #60a5fa 0%, #1e3a8a 26%, #93c5fd 52%, #0f172a 78%, #3b82f6 100%)",
        frameHighlight: "rgba(191,219,254,0.68)",
        buttonGradient: "linear-gradient(180deg, #60a5fa, #1e3a8a, #3b82f6)",
        antennaColor: "rgba(15,23,42,0.65)",
        wallpaper:
          "radial-gradient(circle at 22% 20%, rgba(56,189,248,0.34) 0%, transparent 48%), radial-gradient(circle at 82% 82%, rgba(99,102,241,0.3) 0%, transparent 48%), linear-gradient(180deg, #0b1b3a 0%, #163161 46%, #0a162e 100%)",
        bezelPx: 3.2,
      },
      {
        id: "17hp-silver-frost",
        name: "Silver Frost (Bạc Băng Giá)",
        swatch: "linear-gradient(135deg, #f8fafc, #94a3b8)",
        isDark: false,
        statusLight: false,
        frameGradient: "linear-gradient(135deg, #ffffff 0%, #94a3b8 24%, #f8fafc 50%, #64748b 78%, #e2e8f0 100%)",
        frameHighlight: "rgba(255,255,255,0.96)",
        buttonGradient: "linear-gradient(180deg, #ffffff, #94a3b8, #e2e8f0)",
        antennaColor: "rgba(71,85,105,0.42)",
        wallpaper:
          "radial-gradient(circle at 14% 34%, rgba(186,230,253,0.7) 0%, transparent 48%), radial-gradient(circle at 86% 78%, rgba(226,232,240,0.85) 0%, transparent 50%), linear-gradient(180deg, #94a3b8 0%, #e2e8f0 20%, #f1f5f9 62%, #cbd5e1 100%)",
        bezelPx: 3.2,
      },
      {
        id: "17hp-aurora",
        name: "Aurora Glass (Kính Cực Quang)",
        swatch: "linear-gradient(135deg, #38bdf8, #a78bfa, #f9a8d4)",
        isDark: false,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #e0f2fe 0%, #818cf8 26%, #f5d0fe 52%, #475569 80%, #bae6fd 100%)",
        frameHighlight: "rgba(255,255,255,0.95)",
        buttonGradient: "linear-gradient(180deg, #e0f2fe, #818cf8, #ddd6fe)",
        antennaColor: "rgba(51,65,85,0.45)",
        wallpaper:
          "radial-gradient(circle at 16% 36%, rgba(244,114,182,0.48) 0%, transparent 48%), radial-gradient(circle at 86% 74%, rgba(129,140,248,0.48) 0%, transparent 50%), linear-gradient(180deg, #2563eb 0%, #93c5fd 22%, #ede9fe 60%, #c7d2fe 100%)",
        bezelPx: 3.2,
      },
    ],
  },

  // 6. iFun 18 Huy Pro — Titan Phản Quang + Island Siêu Gọn
  {
    id: "18hp",
    shortName: "18 HP",
    fullName: "iFun 18 Huy Pro",
    frameMaterial: "Titan Phản Quang (Reflective Ti)",
    cutout: "compact-island",
    hasActionButton: true,
    hasCameraControl: true,
    cornerRadiusPx: 39,
    colors: [
      {
        id: "18hp-emerald",
        name: "Emerald Titanium (Ngọc Lục Bảo)",
        swatch: "linear-gradient(135deg, #34d399, #065f46)",
        isDark: true,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #a7f3d0 0%, #059669 26%, #d1fae5 52%, #064e3b 78%, #34d399 100%)",
        frameHighlight: "rgba(209,250,229,0.75)",
        buttonGradient: "linear-gradient(180deg, #6ee7b7, #047857, #34d399)",
        antennaColor: "rgba(6,78,59,0.58)",
        wallpaper:
          "radial-gradient(circle at 18% 26%, rgba(52,211,153,0.34) 0%, transparent 48%), radial-gradient(circle at 84% 78%, rgba(45,212,191,0.28) 0%, transparent 48%), linear-gradient(180deg, #062c24 0%, #0d4a3d 48%, #04211b 100%)",
        bezelPx: 2.8,
        accentOk: "linear-gradient(180deg, #10b981 0%, #047857 100%)",
        accentExe: "linear-gradient(180deg, #059669 0%, #064e3b 100%)",
      },
      {
        id: "18hp-rose-quartz",
        name: "Rose Quartz (Thạch Anh Hồng)",
        swatch: "linear-gradient(135deg, #fbcfe8, #ec4899)",
        isDark: false,
        statusLight: false,
        frameGradient: "linear-gradient(135deg, #fdf2f8 0%, #d896b3 25%, #fce7f3 52%, #9d5c7a 78%, #f3c4da 100%)",
        frameHighlight: "rgba(255,255,255,0.95)",
        buttonGradient: "linear-gradient(180deg, #fce7f3, #be7697, #f5c6dc)",
        antennaColor: "rgba(131,24,67,0.38)",
        wallpaper:
          "radial-gradient(circle at 20% 30%, rgba(251,207,232,0.88) 0%, transparent 50%), radial-gradient(circle at 84% 80%, rgba(254,215,170,0.75) 0%, transparent 50%), linear-gradient(180deg, #e89dc0 0%, #fae2ee 24%, #fdf2f8 62%, #f5cce0 100%)",
        bezelPx: 2.8,
      },
      {
        id: "18hp-glacier",
        name: "Glacier Blue (Xanh Băng Cực)",
        swatch: "linear-gradient(135deg, #bae6fd, #0284c7)",
        isDark: false,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #f0f9ff 0%, #7dd3fc 26%, #ffffff 52%, #0369a1 78%, #bae6fd 100%)",
        frameHighlight: "rgba(255,255,255,0.95)",
        buttonGradient: "linear-gradient(180deg, #e0f2fe, #38bdf8, #bae6fd)",
        antennaColor: "rgba(7,89,133,0.42)",
        wallpaper:
          "radial-gradient(circle at 18% 32%, rgba(186,230,253,0.9) 0%, transparent 50%), radial-gradient(circle at 82% 78%, rgba(165,243,252,0.78) 0%, transparent 48%), linear-gradient(180deg, #0284c7 0%, #7dd3fc 22%, #e0f2fe 60%, #bae6fd 100%)",
        bezelPx: 2.8,
      },
      {
        id: "18hp-obsidian",
        name: "Midnight Obsidian (Hắc Diện Thạch)",
        swatch: "linear-gradient(135deg, #334155, #020617)",
        isDark: true,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #64748b 0%, #1e293b 25%, #94a3b8 50%, #020617 78%, #475569 100%)",
        frameHighlight: "rgba(226,232,240,0.48)",
        buttonGradient: "linear-gradient(180deg, #475569, #0f172a, #334155)",
        antennaColor: "rgba(2,6,23,0.7)",
        wallpaper:
          "radial-gradient(circle at 22% 24%, rgba(56,189,248,0.22) 0%, transparent 46%), radial-gradient(circle at 82% 80%, rgba(168,85,247,0.22) 0%, transparent 48%), linear-gradient(180deg, #060b16 0%, #111c33 48%, #040812 100%)",
        bezelPx: 2.8,
      },
    ],
  },

  // 7. iFun 19 Huy Pro — Viền Liquid Titanium siêu mảnh + Kính Liquid Glass
  {
    id: "19hp",
    shortName: "19 HP",
    fullName: "iFun 19 Huy Pro",
    frameMaterial: "Liquid Titanium Siêu Mảnh",
    cutout: "pill-glass",
    hasActionButton: true,
    hasCameraControl: true,
    cornerRadiusPx: 42,
    colors: [
      {
        id: "19hp-liquid-sky",
        name: "Liquid Sky & Peach (Kính Xanh Đào)",
        swatch: "linear-gradient(135deg, #2563eb 0%, #93c5fd 45%, #fbcfe8 75%, #fed7aa 100%)",
        isDark: false,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #ffffff 0%, #94a3b8 22%, #f1f5f9 48%, #475569 74%, #e2e8f0 100%)",
        frameHighlight: "rgba(255,255,255,0.98)",
        buttonGradient: "linear-gradient(180deg, #f8fafc, #64748b, #e2e8f0)",
        antennaColor: "rgba(51,65,85,0.48)",
        wallpaper:
          "radial-gradient(circle at 10% 40%, rgba(255,212,188,0.9) 0%, rgba(255,212,188,0) 48%), radial-gradient(circle at 86% 88%, rgba(253,216,192,0.86) 0%, rgba(253,216,192,0) 46%), radial-gradient(circle at 14% 78%, rgba(233,196,238,0.75) 0%, rgba(233,196,238,0) 48%), radial-gradient(circle at 86% 32%, rgba(136,184,250,0.82) 0%, rgba(136,184,250,0) 52%), linear-gradient(180deg, #1d5bd6 0%, #5b93ee 14%, #c6daf8 34%, #dce6f7 56%, #b2caf4 84%, #a1bce9 100%)",
        bezelPx: 2.5,
      },
      {
        id: "19hp-titanium-silver",
        name: "Liquid Titanium Silver (Titan Bạc)",
        swatch: "linear-gradient(135deg, #ffffff, #cbd5e1, #64748b)",
        isDark: false,
        statusLight: false,
        frameGradient: "linear-gradient(135deg, #ffffff 0%, #a8b3c2 20%, #ffffff 48%, #525f70 74%, #edf2f7 100%)",
        frameHighlight: "rgba(255,255,255,0.98)",
        buttonGradient: "linear-gradient(180deg, #ffffff, #7c8999, #edf2f7)",
        antennaColor: "rgba(51,65,85,0.42)",
        wallpaper:
          "radial-gradient(circle at 16% 26%, rgba(255,255,255,0.92) 0%, transparent 50%), radial-gradient(circle at 84% 78%, rgba(191,219,254,0.68) 0%, transparent 50%), linear-gradient(180deg, #94a3b8 0%, #dce4ee 22%, #f1f5f9 58%, #cbd5e1 100%)",
        bezelPx: 2.5,
      },
      {
        id: "19hp-prism-violet",
        name: "Prism Violet (Tím Lăng Kính)",
        swatch: "linear-gradient(135deg, #c084fc, #6366f1, #38bdf8)",
        isDark: false,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #f3e8ff 0%, #8b5cf6 24%, #ffffff 50%, #4338ca 76%, #ddd6fe 100%)",
        frameHighlight: "rgba(255,255,255,0.94)",
        buttonGradient: "linear-gradient(180deg, #e9d5ff, #6d28d9, #c4b5fd)",
        antennaColor: "rgba(55,48,163,0.48)",
        wallpaper:
          "radial-gradient(circle at 14% 38%, rgba(244,114,182,0.52) 0%, transparent 48%), radial-gradient(circle at 86% 78%, rgba(56,189,248,0.52) 0%, transparent 50%), linear-gradient(180deg, #5b21b6 0%, #a78bfa 20%, #ede9fe 56%, #c4b5fd 100%)",
        bezelPx: 2.5,
      },
      {
        id: "19hp-cyber-gold",
        name: "Cyber Gold (Vàng Hoàng Kim)",
        swatch: "linear-gradient(135deg, #fef08a, #eab308, #b45309)",
        isDark: false,
        statusLight: false,
        frameGradient: "linear-gradient(135deg, #fef9c3 0%, #ca8a04 24%, #fffbeb 50%, #854d0e 76%, #fde047 100%)",
        frameHighlight: "rgba(255,251,235,0.96)",
        buttonGradient: "linear-gradient(180deg, #fef08a, #a16207, #fde047)",
        antennaColor: "rgba(113,63,18,0.48)",
        wallpaper:
          "radial-gradient(circle at 16% 34%, rgba(254,240,138,0.85) 0%, transparent 50%), radial-gradient(circle at 84% 80%, rgba(251,146,60,0.48) 0%, transparent 50%), linear-gradient(180deg, #d9a441 0%, #f8e7b9 24%, #fef9eb 62%, #edd294 100%)",
        bezelPx: 2.5,
      },
      {
        id: "19hp-obsidian-dark",
        name: "Obsidian Glass Dark (Kính Đen)",
        swatch: "linear-gradient(135deg, #38bdf8 0%, #1e293b 50%, #020617 100%)",
        isDark: true,
        statusLight: true,
        frameGradient: "linear-gradient(135deg, #94a3b8 0%, #1e293b 22%, #cbd5e1 48%, #020617 76%, #64748b 100%)",
        frameHighlight: "rgba(226,232,240,0.58)",
        buttonGradient: "linear-gradient(180deg, #64748b, #0f172a, #475569)",
        antennaColor: "rgba(2,6,23,0.72)",
        wallpaper:
          "radial-gradient(circle at 14% 32%, rgba(56,189,248,0.28) 0%, transparent 48%), radial-gradient(circle at 86% 80%, rgba(244,114,182,0.24) 0%, transparent 48%), radial-gradient(circle at 50% 50%, rgba(99,102,241,0.18) 0%, transparent 55%), linear-gradient(180deg, #050a18 0%, #0f1c36 45%, #070d1f 100%)",
        bezelPx: 2.5,
      },
    ],
  },
];

export function getIfunModel(id: string): IfunModelSpec {
  return IFUN_MODELS.find((m) => m.id === id) ?? IFUN_MODELS[IFUN_MODELS.length - 1]!;
}

export function getIfunColorway(model: IfunModelSpec, colorId: string): IfunColorway {
  return model.colors.find((c) => c.id === colorId) ?? model.colors[0]!;
}

export function ifunToCssStyle(
  model: IfunModelSpec,
  color: IfunColorway
): React.CSSProperties {
  return {
    "--ifun-frame": color.frameGradient,
    "--ifun-frame-hi": color.frameHighlight,
    "--ifun-btn": color.buttonGradient,
    "--ifun-antenna": color.antennaColor,
    "--ifun-wall": color.wallpaper,
    "--ifun-radius": `${model.cornerRadiusPx}px`,
    "--ifun-inner-radius": `${Math.max(24, model.cornerRadiusPx - 6)}px`,
    "--ifun-bezel": `${color.bezelPx}px`,
    "--ifun-ok": color.accentOk || "linear-gradient(180deg, #0b66c3 0%, #003e8a 100%)",
    "--ifun-exe": color.accentExe || "linear-gradient(180deg, #004e9e 0%, #002b66 100%)",
  } as React.CSSProperties;
}