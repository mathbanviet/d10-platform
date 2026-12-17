"use client";

// ============================================================================
// KHO 52+ FONT CHỮ TIẾNG VIỆT (VIỆT HÓA) & THƯ PHÁP TIẾNG VIỆT
// 100% đã kiểm chứng hỗ trợ đầy đủ bảng mã dấu Tiếng Việt (subset: vietnamese)
// Hỗ trợ tải lười theo nhóm (MMP 2.0 Lazy Collapse) + nạp tệp .TTF/.OTF từ máy tính
// ============================================================================

export type VietFontCategory =
  | "thuphap"
  | "viettay"
  | "poster"
  | "sangtrong"
  | "hiendai"
  | "custom";

export interface VietFontEntry {
  id: string;
  name: string; // Tên hiển thị thân thiện tiếng Việt
  googleName?: string; // Tên chính xác trên Google Fonts CSS2
  cssFamily: string; // Giá trị font-family dùng cho CSS & Canvas 2D
  category: VietFontCategory;
  tag: string; // Gợi ý phong cách ngắn gọn
  defaultWeight?: number; // Trọng lượng mặc định đẹp nhất (thư pháp thường 400 để không bị nhòe nét)
  sampleText?: string;
}

export const VIET_FONT_CATEGORIES: {
  id: VietFontCategory;
  label: string;
}[] = [
  { id: "thuphap", label: "Thư pháp" },
  { id: "viettay", label: "Viết tay" },
  { id: "poster", label: "Poster / 3D" },
  { id: "sangtrong", label: "Sang trọng" },
  { id: "hiendai", label: "Hiện đại" },
  { id: "custom", label: "Font tải lên" },
];

export const VIET_FONTS: VietFontEntry[] = [
  // ==================== 1. THƯ PHÁP & BÚT LÔNG TIẾNG VIỆT (20 FONT) ====================
  {
    id: "water-brush",
    name: "Thư pháp Mực Tàu (Water Brush)",
    googleName: "Water Brush",
    cssFamily: "'Water Brush', cursive",
    category: "thuphap",
    tag: "Bút lông mực tàu",
    defaultWeight: 400,
    sampleText: "Thư Pháp Việt • Xuân An Khang",
  },
  {
    id: "comforter-brush",
    name: "Thư pháp Phóng Bút (Comforter Brush)",
    googleName: "Comforter Brush",
    cssFamily: "'Comforter Brush', cursive",
    category: "thuphap",
    tag: "Cọ lông phóng khoáng",
    defaultWeight: 400,
    sampleText: "Nét Bút Rồng Bay • Điểm 10⁺",
  },
  {
    id: "splash",
    name: "Thư pháp Vẩy Mực (Splash)",
    googleName: "Splash",
    cssFamily: "'Splash', cursive",
    category: "thuphap",
    tag: "Mực tàu đậm nét",
    defaultWeight: 400,
    sampleText: "Tiên Học Lễ • Hậu Học Văn",
  },
  {
    id: "dancing-script",
    name: "Thư pháp Mềm Mại (Dancing Script)",
    googleName: "Dancing Script",
    cssFamily: "'Dancing Script', cursive",
    category: "thuphap",
    tag: "Thanh lịch bay bổng",
    defaultWeight: 700,
    sampleText: "Chúc Mừng Năm Mới • Bình An",
  },
  {
    id: "charm",
    name: "Thư pháp Cổ Điển (Charm)",
    googleName: "Charm",
    cssFamily: "'Charm', cursive",
    category: "thuphap",
    tag: "Sắc sảo truyền thống",
    defaultWeight: 700,
    sampleText: "Tôn Sư Trọng Đạo • Tri Ân",
  },
  {
    id: "srisakdi",
    name: "Thư pháp Lụa Mềm (Srisakdi)",
    googleName: "Srisakdi",
    cssFamily: "'Srisakdi', cursive",
    category: "thuphap",
    tag: "Nét nghiêng Á Đông",
    defaultWeight: 700,
    sampleText: "Nét Chữ Nết Người • Rạng Ngời",
  },
  {
    id: "imperial-script",
    name: "Thư pháp Hoàng Gia (Imperial Script)",
    googleName: "Imperial Script",
    cssFamily: "'Imperial Script', cursive",
    category: "thuphap",
    tag: "Giấy khen & Thiệp mời",
    defaultWeight: 400,
    sampleText: "Vinh Danh Thủ Khoa Xuất Sắc",
  },
  {
    id: "great-vibes",
    name: "Thư pháp Quý Phái (Great Vibes)",
    googleName: "Great Vibes",
    cssFamily: "'Great Vibes', cursive",
    category: "thuphap",
    tag: "Sang trọng uốn lượn",
    defaultWeight: 400,
    sampleText: "Kính Chúc Hạnh Phúc & Thành Công",
  },
  {
    id: "corinthia",
    name: "Thư pháp Thiệp Hồng (Corinthia)",
    googleName: "Corinthia",
    cssFamily: "'Corinthia', cursive",
    category: "thuphap",
    tag: "Thanh thoát dịu dàng",
    defaultWeight: 700,
    sampleText: "Trân Trọng Kính Mời Tham Dự",
  },
  {
    id: "windsong",
    name: "Chữ Ký Gió Bay (WindSong)",
    googleName: "WindSong",
    cssFamily: "'WindSong', cursive",
    category: "thuphap",
    tag: "Chữ ký nghệ thuật",
    defaultWeight: 500,
    sampleText: "Ký Tên Nghệ Thuật • Việt Nam",
  },
  {
    id: "alex-brush",
    name: "Bút Lông Thanh Mảnh (Alex Brush)",
    googleName: "Alex Brush",
    cssFamily: "'Alex Brush', cursive",
    category: "thuphap",
    tag: "Bút lông mượt dễ đọc",
    defaultWeight: 400,
    sampleText: "Học Tập Suốt Đời • Khai Phóng",
  },
  {
    id: "allura",
    name: "Thư pháp Duyên Dáng (Allura)",
    googleName: "Allura",
    cssFamily: "'Allura', cursive",
    category: "thuphap",
    tag: "Mềm mại tinh tế",
    defaultWeight: 400,
    sampleText: "Chào Mừng Ngày Nhà Giáo 20/11",
  },
  {
    id: "pacifico",
    name: "Cọ Mềm Cổ Điển (Pacifico)",
    googleName: "Pacifico",
    cssFamily: "'Pacifico', cursive",
    category: "thuphap",
    tag: "Đậm tròn trẻ trung",
    defaultWeight: 400,
    sampleText: "Mùa Hè Rực Rỡ • Chinh Phục 10⁺",
  },
  {
    id: "playball",
    name: "Nét Cọ Thể Thao (Playball)",
    googleName: "Playball",
    cssFamily: "'Playball', cursive",
    category: "thuphap",
    tag: "Năng động khỏe khoắn",
    defaultWeight: 400,
    sampleText: "Đấu Trường Tri Thức Toàn Quốc",
  },
  {
    id: "mea-culpa",
    name: "Thư pháp Lễ Hội (Mea Culpa)",
    googleName: "Mea Culpa",
    cssFamily: "'Mea Culpa', cursive",
    category: "thuphap",
    tag: "Hoa văn cổ điển",
    defaultWeight: 400,
    sampleText: "Phúc Lộc Thọ • Vạn Sự Như Ý",
  },
  {
    id: "updock",
    name: "Thư pháp Đậm Nét (Updock)",
    googleName: "Updock",
    cssFamily: "'Updock', cursive",
    category: "thuphap",
    tag: "Nét nhấn sắc sảo",
    defaultWeight: 400,
    sampleText: "Khơi Nguồn Sáng Tạo Việt",
  },
  {
    id: "style-script",
    name: "Chữ Ký Retro (Style Script)",
    googleName: "Style Script",
    cssFamily: "'Style Script', cursive",
    category: "thuphap",
    tag: "Cổ điển thập niên 60",
    defaultWeight: 400,
    sampleText: "Kỷ Yếu Thanh Xuân • Lưu Bút",
  },
  {
    id: "send-flowers",
    name: "Nét Cọ Hoa Xuân (Send Flowers)",
    googleName: "Send Flowers",
    cssFamily: "'Send Flowers', cursive",
    category: "thuphap",
    tag: "Dịu dàng lãng mạn",
    defaultWeight: 400,
    sampleText: "Gửi Ngàn Lời Chúc Yêu Thương",
  },
  {
    id: "birthstone",
    name: "Chữ Ký Đá Quý (Birthstone)",
    googleName: "Birthstone",
    cssFamily: "'Birthstone', cursive",
    category: "thuphap",
    tag: "Bay bổng tinh khiết",
    defaultWeight: 400,
    sampleText: "Tỏa Sáng Ước Mơ Tương Lai",
  },
  {
    id: "pinyon-script",
    name: "Thư pháp Hoàng Cung (Pinyon Script)",
    googleName: "Pinyon Script",
    cssFamily: "'Pinyon Script', cursive",
    category: "thuphap",
    tag: "Nghi lễ trang trọng",
    defaultWeight: 400,
    sampleText: "Chứng Nhận Hoàn Thành Xuất Sắc",
  },

  // ==================== 2. VIẾT TAY & SỔ TAY HỌC SINH (6 FONT) ====================
  {
    id: "patrick-hand",
    name: "Viết Tay Bảng Phấn (Patrick Hand)",
    googleName: "Patrick Hand",
    cssFamily: "'Patrick Hand', cursive",
    category: "viettay",
    tag: "Giống chữ viết phấn",
    defaultWeight: 400,
    sampleText: "Ghi Chép Bài Giảng • Rõ Đẹp",
  },
  {
    id: "mali",
    name: "Viết Tay Dễ Thương (Mali)",
    googleName: "Mali",
    cssFamily: "'Mali', cursive",
    category: "viettay",
    tag: "Sổ tay học sinh",
    defaultWeight: 600,
    sampleText: "Học Vui Mỗi Ngày • Điểm 10⁺",
  },
  {
    id: "playpen-sans",
    name: "Viết Tay Sạch Đẹp (Playpen Sans)",
    googleName: "Playpen Sans",
    cssFamily: "'Playpen Sans', cursive",
    category: "viettay",
    tag: "Rõ dấu siêu chuẩn",
    defaultWeight: 600,
    sampleText: "Bí Kíp Ôn Thi Đạt Điểm Cao",
  },
  {
    id: "pangolin",
    name: "Viết Tay Vui Nhộn (Pangolin)",
    googleName: "Pangolin",
    cssFamily: "'Pangolin', cursive",
    category: "viettay",
    tag: "Comic / Hoạt hình",
    defaultWeight: 400,
    sampleText: "Học Mà Chơi • Chơi Mà Học!",
  },
  {
    id: "itim",
    name: "Bo Tròn Mềm Mại (Itim)",
    googleName: "Itim",
    cssFamily: "'Itim', cursive",
    category: "viettay",
    tag: "Thân thiện dễ thương",
    defaultWeight: 400,
    sampleText: "Xin Chào Các Bạn Học Sinh",
  },
  {
    id: "sriracha",
    name: "Bút Lông Năng Động (Sriracha)",
    googleName: "Sriracha",
    cssFamily: "'Sriracha', cursive",
    category: "viettay",
    tag: "Nổi bật bắt mắt",
    defaultWeight: 400,
    sampleText: "Bứt Phá Thần Tốc Về Đích!",
  },

  // ==================== 3. POSTER, THUMBNAIL & TIÊU ĐỀ 3D (12 FONT) ====================
  {
    id: "anton",
    name: "Poster Siêu Đậm (Anton)",
    googleName: "Anton",
    cssFamily: "'Anton', Impact, sans-serif",
    category: "poster",
    tag: "Thumbnail YouTube",
    defaultWeight: 400,
    sampleText: "LUYỆN THI TOÁN 12 • 9+ THPT",
  },
  {
    id: "oswald",
    name: "Tiêu Đề Sắc Bén (Oswald)",
    googleName: "Oswald",
    cssFamily: "'Oswald', sans-serif",
    category: "poster",
    tag: "Bìa sách & Báo chí",
    defaultWeight: 700,
    sampleText: "CHUYÊN ĐỀ TRỌNG TÂM KNTT",
  },
  {
    id: "bangers",
    name: "Truyện Tranh / Game (Bangers)",
    googleName: "Bangers",
    cssFamily: "'Bangers', cursive",
    category: "poster",
    tag: "Nổi bật cực chất",
    defaultWeight: 400,
    sampleText: "SIÊU SALE KHAI GIẢNG 2026!",
  },
  {
    id: "bungee",
    name: "Khối Vuông 3D (Bungee)",
    googleName: "Bungee",
    cssFamily: "'Bungee', sans-serif",
    category: "poster",
    tag: "Biển hiệu & Game",
    defaultWeight: 400,
    sampleText: "ĐIỂM 10⁺ ARENA PRO",
  },
  {
    id: "bungee-shade",
    name: "Chữ 3D Đổ Bóng (Bungee Shade)",
    googleName: "Bungee Shade",
    cssFamily: "'Bungee Shade', sans-serif",
    category: "poster",
    tag: "Tự có bóng 3D",
    defaultWeight: 400,
    sampleText: "ĐỈNH CAO SÁNG TẠO",
  },
  {
    id: "alfa-slab-one",
    name: "Chữ Chân Cực Dày (Alfa Slab One)",
    googleName: "Alfa Slab One",
    cssFamily: "'Alfa Slab One', serif",
    category: "poster",
    tag: "Cổ điển mạnh mẽ",
    defaultWeight: 400,
    sampleText: "TUYỂN TẬP ĐỀ THI HAY",
  },
  {
    id: "lobster",
    name: "Retro Cổ Điển (Lobster)",
    googleName: "Lobster",
    cssFamily: "'Lobster', cursive",
    category: "poster",
    tag: "Quán cà phê / Banner",
    defaultWeight: 400,
    sampleText: "Nghệ Thuật Thiết Kế Việt",
  },
  {
    id: "paytone-one",
    name: "Tiêu Đề Tròn Đậm (Paytone One)",
    googleName: "Paytone One",
    cssFamily: "'Paytone One', sans-serif",
    category: "poster",
    tag: "Mạnh mẽ hiện đại",
    defaultWeight: 400,
    sampleText: "CHINH PHỤC ĐỈNH CAO 10⁺",
  },
  {
    id: "rowdies",
    name: "Poster Cá Tính (Rowdies)",
    googleName: "Rowdies",
    cssFamily: "'Rowdies', sans-serif",
    category: "poster",
    tag: "Trẻ trung nổi bật",
    defaultWeight: 700,
    sampleText: "KHÓA HỌC LIVE TƯƠNG TÁC",
  },
  {
    id: "sigmar",
    name: "Đậm Bầu Vui Mắt (Sigmar)",
    googleName: "Sigmar",
    cssFamily: "'Sigmar', sans-serif",
    category: "poster",
    tag: "Tiểu học / Thiếu nhi",
    defaultWeight: 400,
    sampleText: "ĐẤU TRƯỜNG VUI HỌC",
  },
  {
    id: "chonburi",
    name: "Nghệ Thuật Sắc Cạnh (Chonburi)",
    googleName: "Chonburi",
    cssFamily: "'Chonburi', serif",
    category: "poster",
    tag: "Bìa tạp chí cao cấp",
    defaultWeight: 400,
    sampleText: "TINH HOA TRI THỨC VIỆT",
  },
  {
    id: "yeseva-one",
    name: "Thanh Lịch Sang Trọng (Yeseva One)",
    googleName: "Yeseva One",
    cssFamily: "'Yeseva One', serif",
    category: "poster",
    tag: "Bìa sách Văn học",
    defaultWeight: 400,
    sampleText: "Tuyển Tập Văn Học Việt Nam",
  },

  // ==================== 4. SANG TRỌNG, VĂN HỌC & GIẤY KHEN (7 FONT) ====================
  {
    id: "playfair-display",
    name: "Tạp Chí Cao Cấp (Playfair Display)",
    googleName: "Playfair Display",
    cssFamily: "'Playfair Display', Georgia, serif",
    category: "sangtrong",
    tag: "Bìa sách & Giấy khen",
    defaultWeight: 700,
    sampleText: "Bằng Khen Học Sinh Xuất Sắc",
  },
  {
    id: "cormorant-garamond",
    name: "Quý Tộc Cổ Điển (Cormorant)",
    googleName: "Cormorant Garamond",
    cssFamily: "'Cormorant Garamond', Georgia, serif",
    category: "sangtrong",
    tag: "Thanh mảnh nghệ thuật",
    defaultWeight: 700,
    sampleText: "Tri Thức Là Sức Mạnh Vô Tận",
  },
  {
    id: "merriweather",
    name: "Sách Giáo Khoa (Merriweather)",
    googleName: "Merriweather",
    cssFamily: "'Merriweather', Georgia, serif",
    category: "sangtrong",
    tag: "Chuẩn in ấn dễ đọc",
    defaultWeight: 700,
    sampleText: "Giáo Trình Toán Học Phổ Thông",
  },
  {
    id: "lora",
    name: "Văn Chương Mềm Mại (Lora)",
    googleName: "Lora",
    cssFamily: "'Lora', Georgia, serif",
    category: "sangtrong",
    tag: "Trích dẫn & Thơ văn",
    defaultWeight: 700,
    sampleText: "Học, Học Nữa, Học Mãi",
  },
  {
    id: "eb-garamond",
    name: "Cổ Điển Châu Âu (EB Garamond)",
    googleName: "EB Garamond",
    cssFamily: "'EB Garamond', Georgia, serif",
    category: "sangtrong",
    tag: "Học thuật trang trọng",
    defaultWeight: 700,
    sampleText: "Chứng Chỉ Thành Tựu Xuất Sắc",
  },
  {
    id: "prata",
    name: "Thanh Thoát Thời Trang (Prata)",
    googleName: "Prata",
    cssFamily: "'Prata', Georgia, serif",
    category: "sangtrong",
    tag: "Luxury / Editorial",
    defaultWeight: 400,
    sampleText: "Đẳng Cấp Thiết Kế 2026",
  },
  {
    id: "noto-serif-display",
    name: "Tiêu Đề Cổ Điển (Noto Serif Display)",
    googleName: "Noto Serif Display",
    cssFamily: "'Noto Serif Display', Georgia, serif",
    category: "sangtrong",
    tag: "Đậm nét uy nghi",
    defaultWeight: 700,
    sampleText: "Vinh Quang Tri Thức Việt",
  },

  // ==================== 5. HIỆN ĐẠI CHUẨN VIỆT (7 FONT) ====================
  {
    id: "be-vietnam-pro",
    name: "Be Vietnam Pro (Chuẩn Tiếng Việt)",
    googleName: "Be Vietnam Pro",
    cssFamily: "'Be Vietnam Pro', system-ui, sans-serif",
    category: "hiendai",
    tag: "Thiết kế riêng cho Việt Nam",
    defaultWeight: 800,
    sampleText: "Điểm 10⁺ Online • Chuẩn SGK KNTT",
  },
  {
    id: "montserrat",
    name: "Montserrat (Đa năng Chuyên nghiệp)",
    googleName: "Montserrat",
    cssFamily: "'Montserrat', system-ui, sans-serif",
    category: "hiendai",
    tag: "Thương hiệu & Slide",
    defaultWeight: 800,
    sampleText: "THIẾT KẾ ĐỒ HỌA CHUYÊN NGHIỆP",
  },
  {
    id: "lexend",
    name: "Lexend (Tối ưu Đọc Nhanh)",
    googleName: "Lexend",
    cssFamily: "'Lexend', system-ui, sans-serif",
    category: "hiendai",
    tag: "Giáo dục & E-Learning",
    defaultWeight: 700,
    sampleText: "Học Tập Thông Minh & Hiệu Quả",
  },
  {
    id: "plus-jakarta-sans",
    name: "Plus Jakarta Sans (UI 2026)",
    googleName: "Plus Jakarta Sans",
    cssFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
    category: "hiendai",
    tag: "Hiện đại tinh gọn",
    defaultWeight: 800,
    sampleText: "Nền Tảng Học Trực Tuyến Thế Hệ Mới",
  },
  {
    id: "quicksand",
    name: "Quicksand (Bo tròn Thân thiện)",
    googleName: "Quicksand",
    cssFamily: "'Quicksand', system-ui, sans-serif",
    category: "hiendai",
    tag: "Nhẹ nhàng dễ nhìn",
    defaultWeight: 700,
    sampleText: "Học Cùng Thầy Cô Điểm 10⁺",
  },
  {
    id: "space-grotesk",
    name: "Space Grotesk (Công nghệ AI)",
    googleName: "Space Grotesk",
    cssFamily: "'Space Grotesk', system-ui, sans-serif",
    category: "hiendai",
    tag: "Toán – Tin – Công nghệ",
    defaultWeight: 700,
    sampleText: "AI-NATIVE STUDIO 2026",
  },
  {
    id: "baloo-2",
    name: "Baloo 2 (Trẻ Trung Nổi Bật)",
    googleName: "Baloo 2",
    cssFamily: "'Baloo 2', system-ui, sans-serif",
    category: "hiendai",
    tag: "Vui tươi bắt mắt",
    defaultWeight: 800,
    sampleText: "Chinh Phục Mọi Kỳ Thi!",
  },
];

// Danh sách font cá nhân người dùng tải lên (.TTF / .OTF / .WOFF2) lưu trong phiên
const customUploadedFonts: VietFontEntry[] = [];
const loadedStylesheets = new Set<string>();
const loadedFamilies = new Set<string>();
const listeners = new Set<() => void>();

export function getAllVietFonts(): VietFontEntry[] {
  return [...customUploadedFonts, ...VIET_FONTS];
}

export function subscribeCustomFonts(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function findVietFontByCss(cssFamily: string): VietFontEntry | undefined {
  const norm = cssFamily.toLowerCase();
  return getAllVietFonts().find(
    (f) =>
      f.cssFamily.toLowerCase() === norm ||
      (f.googleName && norm.includes(f.googleName.toLowerCase())) ||
      norm.includes(f.name.toLowerCase())
  );
}

/** Xây dựng URL Google Fonts CSS2 cho 1 hoặc nhiều font */
function buildGoogleFontsUrl(googleNames: string[]): string {
  const params = googleNames
    .map((name) => {
      const entry = VIET_FONTS.find((f) => f.googleName === name);
      const q = encodeURIComponent(name).replace(/%20/g, "+");
      // Các font biến thiên weight (Dancing Script, Be Vietnam Pro, Montserrat...) nạp thêm đậm 700/800
      if (
        entry &&
        (entry.category === "hiendai" ||
          entry.category === "sangtrong" ||
          name === "Dancing Script" ||
          name === "Charm" ||
          name === "Srisakdi" ||
          name === "Corinthia" ||
          name === "Oswald" ||
          name === "Rowdies" ||
          name === "Mali" ||
          name === "Playpen Sans")
      ) {
        return `family=${q}:wght@400;700`;
      }
      return `family=${q}`;
    })
    .join("&");
  return `https://fonts.googleapis.com/css2?${params}&display=swap`;
}

/** Tiêm thẻ <link> Google Fonts vào <head> nếu chưa có */
function injectGoogleFontLink(key: string, googleNames: string[]): void {
  if (typeof document === "undefined" || googleNames.length === 0) return;
  if (loadedStylesheets.has(key)) return;
  loadedStylesheets.add(key);

  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = buildGoogleFontsUrl(googleNames);
  link.dataset.d10FontKey = key;
  document.head.appendChild(link);
}

/** Tải lười toàn bộ font của 1 nhóm khi người dùng mở xem trước nhóm đó */
export function preloadVietFontCategory(category: VietFontCategory): void {
  if (category === "custom") return;
  const names = VIET_FONTS.filter(
    (f) => f.category === category && f.googleName
  ).map((f) => f.googleName!);
  if (names.length === 0) return;
  injectGoogleFontLink(`cat:${category}`, names);
}

/** Đảm bảo 1 font cụ thể đã tải xong trước khi vẽ lên Canvas 2D (tránh nhảy font Arial) */
export async function ensureVietFontLoaded(
  cssFamily: string,
  weight: number | string = 400
): Promise<void> {
  if (typeof document === "undefined") return;
  const entry = findVietFontByCss(cssFamily);
  if (entry?.googleName) {
    injectGoogleFontLink(`single:${entry.googleName}`, [entry.googleName]);
  }

  const cacheKey = `${cssFamily}|${weight}`;
  if (loadedFamilies.has(cacheKey)) return;

  try {
    if (document.fonts && typeof document.fonts.load === "function") {
      // Nạp ký tự Tiếng Việt có dấu để ép trình duyệt tải đúng subset vietnamese
      const sample = "ÁÀẢÃẠĂẮẰẲẴẶÂẤẦẨẪẬĐÊẾỀỂỄỆÔỐỒỔỖỘƠỚỜỞỠỢƯỨỪỬỮỰ";
      await Promise.race([
        document.fonts.load(`${weight} 36px ${cssFamily}`, sample),
        new Promise<void>((resolve) => setTimeout(resolve, 2200)),
      ]);
      loadedFamilies.add(cacheKey);
    }
  } catch {
    // fallback an toàn
  }
}

/**
 * Nạp tệp font cá nhân từ máy tính người dùng (.TTF / .OTF / .WOFF / .WOFF2)
 * Hỗ trợ đầy đủ UTM, UVN, SVN, HL-Thư pháp, iCiel Việt hóa — 0đ qua FontFace API!
 */
export async function registerUploadedFontFile(
  file: File
): Promise<{ ok: boolean; entry?: VietFontEntry; message: string }> {
  try {
    const rawBase = file.name.replace(/\.[^.]+$/, "").trim() || "FontRieng";
    const safeFamily = rawBase.replace(/['"\\]/g, "").slice(0, 40);
    const buffer = await file.arrayBuffer();
    const face = new FontFace(safeFamily, buffer);
    const loaded = await face.load();
    document.fonts.add(loaded);

    const existing = customUploadedFonts.find(
      (f) => f.name.toLowerCase() === safeFamily.toLowerCase()
    );
    if (existing) {
      return {
        ok: true,
        entry: existing,
        message: `Đã nạp lại font "${safeFamily}" từ máy tính!`,
      };
    }

    const entry: VietFontEntry = {
      id: `custom_${Date.now().toString(36)}`,
      name: `${safeFamily} (Máy bạn)`,
      cssFamily: `'${safeFamily}', system-ui, sans-serif`,
      category: "custom",
      tag: "Font tải từ máy (.TTF/.OTF)",
      defaultWeight: 400,
      sampleText: "Thư Pháp Việt Hóa • Điểm 10⁺",
    };
    customUploadedFonts.unshift(entry);
    listeners.forEach((fn) => fn());
    return {
      ok: true,
      entry,
      message: `✨ Đã cài font "${safeFamily}" vào Studio — gõ chữ đẹp ngay lập tức!`,
    };
  } catch {
    return {
      ok: false,
      message:
        "Không đọc được tệp font này — hãy chọn file .ttf, .otf, .woff hoặc .woff2 hợp lệ.",
    };
  }
}
