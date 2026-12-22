export type SchooliRole =
  | "student"
  | "teacher"
  | "parent"
  | "manager"
  | "general"
  | "pharma";

export type DeviceModelId =
  | "13-hp"
  | "14-hp"
  | "15-hp"
  | "16-hp"
  | "17-hp"
  | "18-hp"
  | "19-hp";

export type BuiltinAppId =
  | "board"
  | "lab"
  | "core"
  | "settings"
  | "notes"
  | "pharma-his"
  | "pharma-pos"
  | "pharma-calc"
  | "med-card"
  | "d10-games"
  | "phone"
  | "social"
  | "youtube"
  | "maps"
  | "google"
  | "vietqr";

export interface DeviceModel {
  id: DeviceModelId;
  shortName: string;
  fullName: string;
  borderRadius: number;
  bezelWidth: number;
  islandStyle: "notch" | "pill" | "nano-pill";
}

export interface ShellFinish {
  id: string;
  name: string;
  frameGradient: string;
  frameShadow: string;
  wallpaper: string;
  accent: string;
  swatch: string;
}

export type AppActionType = "route" | "builtin";

export interface OSAppItem {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  icon: string;
  gradient: string;
  type: AppActionType;
  route?: string;
  builtinId?: BuiltinAppId;
  badge?: string;
  roles: SchooliRole[];
  category: "schooli" | "tools" | "core" | "pro" | "life";
  page: 1 | 2;
}

export interface FolderShortcut {
  id: string;
  name: string;
  icon: string;
  gradient: string;
  url: string;
}

export interface OSFolderItem {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  securityNote?: string;
  items: FolderShortcut[];
}

export const DEVICE_MODELS: DeviceModel[] = [
  { id: "13-hp", shortName: "13 HP", fullName: "iFun 13 Huy Pro", borderRadius: 42, bezelWidth: 11, islandStyle: "notch" },
  { id: "14-hp", shortName: "14 HP", fullName: "iFun 14 Huy Pro", borderRadius: 44, bezelWidth: 10, islandStyle: "pill" },
  { id: "15-hp", shortName: "15 HP", fullName: "iFun 15 Huy Pro", borderRadius: 46, bezelWidth: 9, islandStyle: "pill" },
  { id: "16-hp", shortName: "16 HP", fullName: "iFun 16 Huy Pro", borderRadius: 48, bezelWidth: 8, islandStyle: "pill" },
  { id: "17-hp", shortName: "17 HP", fullName: "iFun 17 Huy Pro", borderRadius: 50, bezelWidth: 7, islandStyle: "nano-pill" },
  { id: "18-hp", shortName: "18 HP", fullName: "iFun 18 Huy Pro", borderRadius: 52, bezelWidth: 6, islandStyle: "nano-pill" },
  { id: "19-hp", shortName: "19 HP", fullName: "iFun 19 Huy Pro", borderRadius: 54, bezelWidth: 5, islandStyle: "nano-pill" },
];

export const SHELL_FINISHES: ShellFinish[] = [
  {
    id: "liquid-sky",
    name: "Liquid Sky Titanium",
    frameGradient: "linear-gradient(145deg, #d8ecff 0%, #7fb4e8 42%, #365f8c 78%, #b9dcff 100%)",
    frameShadow: "0 28px 70px rgba(14, 52, 95, 0.55)",
    wallpaper:
      "radial-gradient(circle at 20% 18%, rgba(125, 211, 252, 0.85) 0%, transparent 45%), radial-gradient(circle at 82% 76%, rgba(59, 130, 246, 0.72) 0%, transparent 48%), linear-gradient(160deg, #0b1930 0%, #102a4e 48%, #071224 100%)",
    accent: "#38bdf8",
    swatch: "linear-gradient(135deg, #bae6fd, #3b82f6)",
  },
  {
    id: "peach-liquid",
    name: "Peach Liquid Siêu Mảnh",
    frameGradient: "linear-gradient(145deg, #ffe2cf 0%, #f5a97f 45%, #8c4a32 82%, #ffd7be 100%)",
    frameShadow: "0 28px 70px rgba(120, 53, 28, 0.5)",
    wallpaper:
      "radial-gradient(circle at 75% 18%, rgba(253, 186, 116, 0.85) 0%, transparent 46%), radial-gradient(circle at 22% 78%, rgba(244, 114, 182, 0.55) 0%, transparent 48%), linear-gradient(160deg, #1f1116 0%, #3a1d24 50%, #12090d 100%)",
    accent: "#fb923c",
    swatch: "linear-gradient(135deg, #fed7aa, #fb7185)",
  },
  {
    id: "desert-gold",
    name: "Desert Gold Titanium",
    frameGradient: "linear-gradient(145deg, #f3e2c3 0%, #c6a472 48%, #6d5333 84%, #ebd5b0 100%)",
    frameShadow: "0 28px 70px rgba(92, 69, 34, 0.5)",
    wallpaper:
      "radial-gradient(circle at 50% 24%, rgba(251, 191, 36, 0.72) 0%, transparent 45%), radial-gradient(circle at 50% 82%, rgba(30, 58, 138, 0.65) 0%, transparent 50%), linear-gradient(165deg, #1a130a 0%, #2b1d0d 48%, #0b0d14 100%)",
    accent: "#f59e0b",
    swatch: "linear-gradient(135deg, #fde68a, #b45309)",
  },
  {
    id: "midnight-obsidian",
    name: "Midnight Obsidian",
    frameGradient: "linear-gradient(145deg, #64748b 0%, #1e293b 45%, #020617 82%, #475569 100%)",
    frameShadow: "0 28px 70px rgba(2, 6, 23, 0.75)",
    wallpaper:
      "radial-gradient(circle at 18% 22%, rgba(99, 102, 241, 0.65) 0%, transparent 44%), radial-gradient(circle at 80% 78%, rgba(16, 185, 129, 0.45) 0%, transparent 45%), linear-gradient(160deg, #020617 0%, #0f172a 55%, #020617 100%)",
    accent: "#818cf8",
    swatch: "linear-gradient(135deg, #475569, #020617)",
  },
  {
    id: "emerald-pro",
    name: "Emerald Schooli",
    frameGradient: "linear-gradient(145deg, #bbf7d0 0%, #34d399 45%, #065f46 84%, #a7f3d0 100%)",
    frameShadow: "0 28px 70px rgba(6, 78, 59, 0.52)",
    wallpaper:
      "radial-gradient(circle at 24% 20%, rgba(52, 211, 153, 0.65) 0%, transparent 46%), radial-gradient(circle at 82% 76%, rgba(14, 165, 233, 0.55) 0%, transparent 46%), linear-gradient(160deg, #041d17 0%, #09342c 50%, #041117 100%)",
    accent: "#34d399",
    swatch: "linear-gradient(135deg, #6ee7b7, #047857)",
  },
];

export const ROLE_META: Record<
  SchooliRole,
  {
    label: string;
    shortLabel: string;
    icon: string;
    tagline: string;
    isCore: boolean;
    dockIds: string[];
  }
> = {
  student: {
    label: "Học sinh",
    shortLabel: "Học sinh",
    icon: "🎓",
    tagline: "Học chủ động · Luyện đề · Giữ chuỗi mỗi ngày",
    isCore: true,
    dockIds: ["schooli-meet", "huy-990-pro", "schooli-lms", "schooli-ai"],
  },
  teacher: {
    label: "Giáo viên",
    shortLabel: "Giáo viên",
    icon: "👩‍🏫",
    tagline: "Giảng dạy trực quan · Bảng trắng · Quản lý lớp",
    isCore: true,
    dockIds: ["schooli-meet", "schooli-board", "huy-990-pro", "d10-core"],
  },
  parent: {
    label: "Phụ huynh",
    shortLabel: "Phụ huynh",
    icon: "💙",
    tagline: "Theo dõi chuyên cần · Tiến bộ chất lượng theo buổi",
    isCore: true,
    dockIds: ["d10-core", "schooli-lms", "schooli-ai", "phone"],
  },
  manager: {
    label: "Quản lý",
    shortLabel: "Quản lý",
    icon: "📊",
    tagline: "D10 Academic Core + CRM · Điều hành đa cơ sở",
    isCore: true,
    dockIds: ["d10-core", "teachers", "schooli-meet", "settings"],
  },
  general: {
    label: "Phổ thông",
    shortLabel: "Phổ thông",
    icon: "✨",
    tagline: "Trải nghiệm điện thoại đầy đủ · Mạng xã hội · Giải trí",
    isCore: false,
    dockIds: ["phone", "google", "social", "youtube"],
  },
  pharma: {
    label: "Dược sĩ Pro",
    shortLabel: "Dược sĩ",
    icon: "💊",
    tagline: "HIS khám & kê đơn · POS bán lẻ FEFO · Trợ lý lâm sàng",
    isCore: false,
    dockIds: ["pharma-his", "pharma-pos", "pharma-calc", "med-card"],
  },
};

export const OS_APPS: OSAppItem[] = [
  // ================= TRANG 1: SCHOOLI ALL-IN-ONE =================
  {
    id: "huy-990-pro",
    name: "Schooli Math · huy-990 PRO",
    shortName: "huy-990 PRO",
    subtitle: "31 chức năng Toán 6–12, đồ thị 3D & PDF",
    icon: "🧮",
    gradient: "linear-gradient(135deg, #2563eb, #0ea5e9)",
    type: "route",
    route: "/calculator",
    badge: "PRO",
    roles: ["student", "teacher", "parent", "manager", "general"],
    category: "schooli",
    page: 1,
  },
  {
    id: "schooli-meet",
    name: "Schooli Meet",
    shortName: "Schooli Meet",
    subtitle: "Phòng học & họp online (PeerJS / Jitsi)",
    icon: "🎥",
    gradient: "linear-gradient(135deg, #ef4444, #f97316)",
    type: "route",
    route: "/live-class",
    badge: "LIVE",
    roles: ["student", "teacher", "manager", "general"],
    category: "schooli",
    page: 1,
  },
  {
    id: "huy-photosop",
    name: "Photosop 26 pro",
    shortName: "Photosop 26",
    subtitle: "Photosop 26 pro (PS CS6 Raster) & Design 26 Pro (Vector)",
    icon: "S",
    gradient: "linear-gradient(135deg, #14b8a6 0%, #0d9488 55%, #0284c7 100%)",
    type: "route",
    route: "/design-studio",
    badge: "26",
    roles: ["student", "teacher", "parent", "manager", "general"],
    category: "schooli",
    page: 1,
  },
  {
    id: "schooli-board",
    name: "Schooli Board",
    shortName: "Schooli Board",
    subtitle: "Bảng trắng tương tác vẽ nháp & giảng bài",
    icon: "🎨",
    gradient: "linear-gradient(135deg, #06b6d4, #3b82f6)",
    type: "builtin",
    builtinId: "board",
    roles: ["student", "teacher", "manager", "general"],
    category: "schooli",
    page: 1,
  },
  {
    id: "schooli-lab",
    name: "Schooli Lab",
    shortName: "Schooli Lab",
    subtitle: "Mô phỏng thí nghiệm ảo Toán – Lý – Hóa",
    icon: "🧪",
    gradient: "linear-gradient(135deg, #10b981, #059669)",
    type: "builtin",
    builtinId: "lab",
    badge: "NEW",
    roles: ["student", "teacher", "manager"],
    category: "schooli",
    page: 1,
  },
  {
    id: "schooli-lms",
    name: "Schooli LMS",
    shortName: "Schooli LMS",
    subtitle: "Khóa học, học liệu, bài tập & kiểm tra",
    icon: "📚",
    gradient: "linear-gradient(135deg, #6366f1, #4f46e5)",
    type: "route",
    route: "/courses",
    roles: ["student", "teacher", "parent", "manager"],
    category: "schooli",
    page: 1,
  },
  {
    id: "schooli-ai",
    name: "Schooli AI",
    shortName: "Schooli AI",
    subtitle: "iChat trợ giảng & phân tích học tập",
    icon: "🧠",
    gradient: "linear-gradient(135deg, #a855f7, #ec4899)",
    type: "route",
    route: "/ichat",
    badge: "AI",
    roles: ["student", "teacher", "parent", "manager", "general", "pharma"],
    category: "schooli",
    page: 1,
  },
  {
    id: "d10-games",
    name: "D10 Game Center · 7 Tựa Game",
    shortName: "D10 Games",
    subtitle: "Crush · Royale · Studio · Craft · Squad 4v4 · Arena + Pass",
    icon: "🎮",
    gradient: "linear-gradient(135deg, #ec4899, #6366f1)",
    type: "builtin",
    builtinId: "d10-games",
    badge: "HOT",
    roles: ["student", "teacher", "parent", "manager", "general"],
    category: "schooli",
    page: 1,
  },
  {
    id: "d10-core",
    name: "D10 Core + CRM",
    shortName: "D10 Core",
    subtitle: "Lịch học · Điểm danh · Giáo viên · Chất lượng",
    icon: "🏛️",
    gradient: "linear-gradient(135deg, #0f172a, #1e40af)",
    type: "builtin",
    builtinId: "core",
    roles: ["student", "teacher", "parent", "manager"],
    category: "core",
    page: 1,
  },
  {
    id: "practice",
    name: "Phòng Luyện Đề",
    shortName: "Phòng luyện",
    subtitle: "Luyện tập trắc nghiệm & thi thử theo chuyên đề",
    icon: "📝",
    gradient: "linear-gradient(135deg, #f59e0b, #ea580c)",
    type: "route",
    route: "/practice",
    roles: ["student", "teacher", "parent"],
    category: "tools",
    page: 1,
  },
  {
    id: "daily-streak",
    name: "Daily Streak 5'",
    shortName: "Chuỗi 5 Phút",
    subtitle: "Thử thách duy trì thói quen học tập mỗi ngày",
    icon: "🔥",
    gradient: "linear-gradient(135deg, #f97316, #dc2626)",
    type: "route",
    route: "/daily-streak",
    badge: "5",
    roles: ["student", "parent", "general"],
    category: "tools",
    page: 1,
  },
  {
    id: "worddocs-365",
    name: "WordDocs 365 · Soạn Thảo Office 2024",
    shortName: "WordDocs 365",
    subtitle: "Ribbon 9 tab Word 2024 · Mở/Xuất .docx, .odt, PDF · AI Copilot",
    icon: "📘",
    gradient: "linear-gradient(135deg, #185abd, #0f4490)",
    type: "route",
    route: "/worddocs",
    badge: "NEW",
    roles: ["student", "teacher", "parent", "manager", "general", "pharma"],
    category: "tools",
    page: 1,
  },
  {
    id: "excelsheets-365",
    name: "ExcelSheets 365 · Bảng Tính Excel 2024",
    shortName: "ExcelSheets",
    subtitle: "Bảng tính A–Z · Công thức fx · Đa Sheet · Xuất CSV/JSON",
    icon: "📗",
    gradient: "linear-gradient(135deg, #107c41, #065f46)",
    type: "route",
    route: "/excelsheets",
    badge: "NEW",
    roles: ["student", "teacher", "parent", "manager", "general", "pharma"],
    category: "tools",
    page: 1,
  },
  {
    id: "pdf-studio",
    name: "iLovePDF Studio",
    shortName: "PDF Studio",
    subtitle: "Cắt, gộp, chuyển ảnh sang PDF ngay trên máy",
    icon: "📄",
    gradient: "linear-gradient(135deg, #e11d48, #be123c)",
    type: "route",
    route: "/pdf-studio",
    roles: ["student", "teacher", "manager", "general", "pharma"],
    category: "tools",
    page: 1,
  },
  {
    id: "camera-studio",
    name: "Camera Studio",
    shortName: "Camera",
    subtitle: "Chụp ảnh filter, quay video bài giảng 60FPS",
    icon: "📸",
    gradient: "linear-gradient(135deg, #ec4899, #8b5cf6)",
    type: "route",
    route: "/camera-studio",
    roles: ["student", "teacher", "general", "pharma"],
    category: "tools",
    page: 1,
  },
  {
    id: "media-studio",
    name: "Media Studio",
    shortName: "Canva/Video",
    subtitle: "Thiết kế ảnh & dựng video học tập nhanh",
    icon: "🎬",
    gradient: "linear-gradient(135deg, #8b5cf6, #3b82f6)",
    type: "route",
    route: "/media-studio",
    roles: ["student", "teacher", "general"],
    category: "tools",
    page: 1,
  },
  {
    id: "edutok",
    name: "EduTok Shorts",
    shortName: "EduTok",
    subtitle: "Video kiến thức ngắn tương tự TikTok",
    icon: "🎵",
    gradient: "linear-gradient(135deg, #111827, #ec4899)",
    type: "route",
    route: "/edutok",
    roles: ["student", "general"],
    category: "tools",
    page: 1,
  },
  {
    id: "teachers",
    name: "Đội Ngũ Giáo Viên",
    shortName: "Giáo viên",
    subtitle: "Danh sách chuyên môn & phân công giảng dạy",
    icon: "👥",
    gradient: "linear-gradient(135deg, #0284c7, #0369a1)",
    type: "route",
    route: "/teachers",
    roles: ["parent", "manager", "teacher"],
    category: "core",
    page: 1,
  },
  {
    id: "notes",
    name: "Ghi Chú Nhanh",
    shortName: "Ghi chú",
    subtitle: "Lưu cục bộ ngay trên thiết bị, dùng được offline",
    icon: "📒",
    gradient: "linear-gradient(135deg, #eab308, #ca8a04)",
    type: "builtin",
    builtinId: "notes",
    roles: ["student", "teacher", "parent", "manager", "general", "pharma"],
    category: "tools",
    page: 1,
  },
  {
    id: "guide",
    name: "Mẹo & Hướng Dẫn",
    shortName: "Hướng dẫn",
    subtitle: "Cẩm nang sử dụng Schooli OS & huy-990 PRO",
    icon: "💡",
    gradient: "linear-gradient(135deg, #facc15, #f59e0b)",
    type: "route",
    route: "/guide",
    roles: ["student", "teacher", "parent", "manager", "general"],
    category: "tools",
    page: 1,
  },
  {
    id: "pharma-his",
    name: "Schooli HIS · Khám & Kê đơn",
    shortName: "Schooli HIS",
    subtitle: "Tiếp nhận BHYT · CLS · Kê đơn ICD-10 liên thông POS",
    icon: "🏥",
    gradient: "linear-gradient(135deg, #7c3aed, #4f46e5)",
    type: "builtin",
    builtinId: "pharma-his",
    badge: "HIS",
    roles: ["pharma"],
    category: "pro",
    page: 1,
  },
  {
    id: "pharma-pos",
    name: "Pharma POS · FEFO",
    shortName: "Pharma POS",
    subtitle: "Bán lẻ Hộp–Vỉ–Viên · Xuất lô FEFO · Chốt ca",
    icon: "🏪",
    gradient: "linear-gradient(135deg, #6d5dfc, #5741d9)",
    type: "builtin",
    builtinId: "pharma-pos",
    badge: "POS",
    roles: ["pharma"],
    category: "pro",
    page: 1,
  },
  {
    id: "pharma-calc",
    name: "Pharma Calc (Ẩn danh)",
    shortName: "Pharma Calc",
    subtitle: "CrCl · Liều/Siro · BMI/BSA · Pha loãng",
    icon: "⚗️",
    gradient: "linear-gradient(135deg, #14b8a6, #0d9488)",
    type: "builtin",
    builtinId: "pharma-calc",
    badge: "PRO",
    roles: ["pharma"],
    category: "pro",
    page: 1,
  },
  {
    id: "med-card",
    name: "Thẻ Uống Thuốc",
    shortName: "Phiếu thuốc",
    subtitle: "Tạo nhanh lịch Sáng–Trưa–Chiều–Tối gửi khách",
    icon: "💊",
    gradient: "linear-gradient(135deg, #0ea5e9, #2563eb)",
    type: "builtin",
    builtinId: "med-card",
    roles: ["pharma"],
    category: "pro",
    page: 1,
  },
  {
    id: "settings",
    name: "Cài Đặt · iFun 19 HP",
    shortName: "Cài đặt",
    subtitle: "Đổi vỏ 13–19 HP, màu Liquid Glass & hồ sơ",
    icon: "⚙️",
    gradient: "linear-gradient(135deg, #64748b, #334155)",
    type: "builtin",
    builtinId: "settings",
    roles: ["student", "teacher", "parent", "manager", "general", "pharma"],
    category: "tools",
    page: 1,
  },

  // ================= TRANG 2: ĐỜI SỐNG & SIÊU ỨNG DỤNG =================
  {
    id: "phone",
    name: "Điện Thoại & Gọi Video",
    shortName: "Điện thoại",
    subtitle: "Bàn phím gọi SIM (tel:) & gọi miễn phí qua Meet",
    icon: "📞",
    gradient: "linear-gradient(135deg, #22c55e, #16a34a)",
    type: "builtin",
    builtinId: "phone",
    roles: ["student", "teacher", "parent", "manager", "general", "pharma"],
    category: "life",
    page: 2,
  },
  {
    id: "social",
    name: "Schooli Social (Chat & Feed)",
    shortName: "Tin nhắn",
    subtitle: "Nhắn tin & bảng tin nội bộ kiểu Zalo / Facebook",
    icon: "💬",
    gradient: "linear-gradient(135deg, #0ea5e9, #2563eb)",
    type: "builtin",
    builtinId: "social",
    badge: "3",
    roles: ["student", "teacher", "parent", "manager", "general", "pharma"],
    category: "life",
    page: 2,
  },
  {
    id: "youtube",
    name: "YouTube Player",
    shortName: "YouTube",
    subtitle: "Xem bài giảng, nhạc Lofi & dán link video trực tiếp",
    icon: "▶️",
    gradient: "linear-gradient(135deg, #ef4444, #b91c1c)",
    type: "builtin",
    builtinId: "youtube",
    roles: ["student", "teacher", "parent", "manager", "general", "pharma"],
    category: "life",
    page: 2,
  },
  {
    id: "maps",
    name: "Google Maps",
    shortName: "Bản đồ",
    subtitle: "Tìm địa điểm trực tiếp & mở dẫn đường nhanh",
    icon: "🗺️",
    gradient: "linear-gradient(135deg, #10b981, #0284c7)",
    type: "builtin",
    builtinId: "maps",
    roles: ["student", "teacher", "parent", "manager", "general", "pharma"],
    category: "life",
    page: 2,
  },
  {
    id: "google",
    name: "Google Tìm Kiếm",
    shortName: "Google",
    subtitle: "Tra cứu web nhanh, Google Dịch, Drive & Gmail",
    icon: "🌐",
    gradient: "linear-gradient(135deg, #3b82f6, #1d4ed8)",
    type: "builtin",
    builtinId: "google",
    roles: ["student", "teacher", "parent", "manager", "general", "pharma"],
    category: "life",
    page: 2,
  },
  {
    id: "vietqr",
    name: "Ví VietQR 1 Chạm",
    shortName: "Ví VietQR",
    subtitle: "Tạo & lưu mã QR nhận tiền cục bộ không cần đăng nhập",
    icon: "💳",
    gradient: "linear-gradient(135deg, #f59e0b, #d97706)",
    type: "builtin",
    builtinId: "vietqr",
    roles: ["student", "teacher", "parent", "manager", "general", "pharma"],
    category: "life",
    page: 2,
  },
  {
    id: "apps-classic",
    name: "Kho Apps (Cũ)",
    shortName: "Apps Hub",
    subtitle: "Mở lại giao diện danh sách /apps-new",
    icon: "🗂️",
    gradient: "linear-gradient(135deg, #475569, #334155)",
    type: "route",
    route: "/apps-new",
    roles: ["student", "teacher", "parent", "manager", "general", "pharma"],
    category: "life",
    page: 2,
  },
];

export const OS_FOLDERS: OSFolderItem[] = [
  {
    id: "folder-social",
    name: "Mạng Xã Hội",
    shortName: "Mạng Xã Hội",
    subtitle: "Mở nhanh ứng dụng hoặc trang web chính thức",
    items: [
      { id: "ext-zalo", name: "Zalo", icon: "💙", gradient: "linear-gradient(135deg, #0068ff, #0091ff)", url: "https://chat.zalo.me/" },
      { id: "ext-fb", name: "Facebook", icon: "📘", gradient: "linear-gradient(135deg, #1877f2, #1d4ed8)", url: "https://www.facebook.com/" },
      { id: "ext-mess", name: "Messenger", icon: "⚡", gradient: "linear-gradient(135deg, #8b5cf6, #ec4899)", url: "https://www.messenger.com/" },
      { id: "ext-tiktok", name: "TikTok", icon: "🎶", gradient: "linear-gradient(135deg, #0f172a, #e11d48)", url: "https://www.tiktok.com/" },
    ],
  },
  {
    id: "folder-shopping",
    name: "Mua Sắm & Đi Lại",
    shortName: "Mua sắm",
    subtitle: "Sàn thương mại điện tử & đặt xe nhanh",
    items: [
      { id: "ext-shopee", name: "Shopee", icon: "🛍️", gradient: "linear-gradient(135deg, #ee4d2d, #f97316)", url: "https://shopee.vn/" },
      { id: "ext-lazada", name: "Lazada", icon: "📦", gradient: "linear-gradient(135deg, #0f146d, #ec4899)", url: "https://www.lazada.vn/" },
      { id: "ext-grab", name: "Grab", icon: "🚗", gradient: "linear-gradient(135deg, #00b14f, #059669)", url: "https://www.grab.com/vn/" },
      { id: "ext-be", name: "Be", icon: "🛵", gradient: "linear-gradient(135deg, #facc15, #1e293b)", url: "https://be.com.vn/" },
    ],
  },
  {
    id: "folder-banking",
    name: "Ngân Hàng & Ví",
    shortName: "Ngân hàng",
    subtitle: "Chuyển trực tiếp tới cổng chính chủ",
    securityNote:
      "Vì an toàn tài khoản, các biểu tượng dưới đây mở thẳng cổng hoặc ứng dụng chính thức của ngân hàng/ví ở cửa sổ riêng. Schooli OS không yêu cầu và không lưu mật khẩu hay OTP.",
    items: [
      { id: "ext-momo", name: "MoMo", icon: "🟣", gradient: "linear-gradient(135deg, #ae2070, #d82d8b)", url: "https://momo.vn/" },
      { id: "ext-vcb", name: "Vietcombank", icon: "🏦", gradient: "linear-gradient(135deg, #16a34a, #14532d)", url: "https://vcbdigibank.vietcombank.com.vn/" },
      { id: "ext-mb", name: "MB Bank", icon: "⭐", gradient: "linear-gradient(135deg, #1d4ed8, #1e3a8a)", url: "https://online.mbbank.com.vn/" },
      { id: "ext-tcb", name: "Techcombank", icon: "🔴", gradient: "linear-gradient(135deg, #dc2626, #991b1b)", url: "https://onlinebanking.techcombank.com.vn/" },
      { id: "ext-acb", name: "ACB ONE", icon: "🔷", gradient: "linear-gradient(135deg, #0284c7, #1d4ed8)", url: "https://online.acb.com.vn/" },
      { id: "ext-bidv", name: "BIDV", icon: "🌿", gradient: "linear-gradient(135deg, #0f766e, #ca8a04)", url: "https://smartbanking.bidv.com.vn/" },
    ],
  },
];