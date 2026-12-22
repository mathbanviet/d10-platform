"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  FileSpreadsheet,
  FileText,
  Flame,
  Gamepad2,
  Headphones,
  LockOpen,
  Mic,
  Palette,
  Scissors,
  Search,
  Smartphone,
  Sparkles,
  Trophy,
} from "lucide-react";
import PageBanner from "../../components/PageBanner";
import { d10GameStore } from "../schooli-os/games/gameStore";

interface AppItem {
  id: string;
  title: string;
  subtitle: string;
  category: "studio" | "pdf" | "media" | "social" | "life";
  badge: string;
  badgeVariant: "hot" | "new" | "ready";
  series: string;
  coverLabel: string;
  href: string;
  icon: React.ReactNode;
  gradient: string;
  features: string[];
}

const D10_APPS: AppItem[] = [
  {
    id: "schooli-os",
    title: "Schooli OS — Siêu Ứng Dụng Điểm 10+",
    subtitle:
      "Màn hình điện thoại học tập thông minh trên trình duyệt: tích hợp trọn bộ LMS, hệ sinh thái Dược – Y tế Pharma HIS/POS, Pomodoro & cài PWA/APK/iOS.",
    category: "life",
    badge: "HOT",
    badgeVariant: "hot",
    series: "All-in-One",
    coverLabel: "SCHOOLI OS",
    href: "/schooli-os",
    icon: <Smartphone className="w-10 h-10 text-white/30" />,
    gradient: "from-[#0f766e] via-[#0d9488] to-[#0284c7]",
    features: ["iFun 19 Huy Pro", "Pharma HIS/POS", "Cài PWA / APK / iOS"],
  },
  {
    id: "d10-games-hub",
    title: "Games D10hub — D10 Game Center (6 Game)",
    subtitle:
      "6 game HTML5 toàn màn hình (D10 Arena MOBA, Royale, Squad Ops, Crush, Craft, Studio) dùng chung 1 Ví Xu học tập, Season Pass & Phòng mã 6 số.",
    category: "social",
    badge: "HOT",
    badgeVariant: "hot",
    series: "1 Ví Chung",
    coverLabel: "GAMES D10HUB",
    href: "/schooli-os?app=d10-games",
    icon: <Gamepad2 className="w-10 h-10 text-white/30" />,
    gradient: "from-[#1e3a8a] via-[#1d4ed8] to-[#0f172a]",
    features: ["D10 Arena & Royale", "6 Game toàn màn hình", "Không Pay-to-Win"],
  },
  {
    id: "tri-thuc-kntt",
    title: "Kho Tri Thức KNTT & Thử CAS (Lớp 6–12)",
    subtitle:
      "Tra cứu công thức chuẩn SGK Kết Nối Tri Thức, ví dụ mẫu giải từng bước, lỗi hay sai, thử CAS huy-990 PRO tức thì & làm Quiz tự chấm cộng Xu.",
    category: "life",
    badge: "NEW",
    badgeVariant: "new",
    series: "SEO + CAS",
    coverLabel: "KHO TRI THỨC",
    href: "/tri-thuc",
    icon: <BookOpen className="w-10 h-10 text-white/30" />,
    gradient: "from-[#005896] via-[#0072bc] to-[#0284c7]",
    features: ["14 chuyên đề KNTT", "Thử CAS 0đ tức thì", "Quiz tự chấm"],
  },
  {
    id: "exam-room-6",
    title: "Phòng Thi Mã 6 Số (Giáo Viên & Lớp Học)",
    subtitle:
      "Tạo đề trong 10 giây từ ngân hàng KNTT hoặc dán văn bản kiểu Azota, phát link gửi lớp, chấm tự động, thống kê câu sai & xuất Excel CSV.",
    category: "life",
    badge: "NEW",
    badgeVariant: "new",
    series: "Azota Mini",
    coverLabel: "PHÒNG THI 6 SỐ",
    href: "/exam-room",
    icon: <ClipboardCheck className="w-10 h-10 text-white/30" />,
    gradient: "from-[#0369a1] via-[#0891b2] to-[#0e7490]",
    features: ["Tạo đề kiểu Azota", "Thống kê câu sai", "Xuất Excel CSV"],
  },
  {
    id: "huy-990-pro",
    title: "Máy Tính Khoa Học huy-990 PRO",
    subtitle:
      "Nhập công thức 2D tự nhiên, 24+ chế độ Toán–Lý–Hóa–Sinh THPT, lõi đại số CAS chính xác, vẽ đồ thị 2D/3D, hình học Oxyz & nhiều mẫu vỏ Pro.",
    category: "life",
    badge: "HOT",
    badgeVariant: "hot",
    series: "24+ Chế độ",
    coverLabel: "HUY-990 PRO",
    href: "/calculator",
    icon: <Calculator className="w-10 h-10 text-white/30" />,
    gradient: "from-[#0068b7] via-[#0082d1] to-[#1e40af]",
    features: ["Nhập 2D tự nhiên", "CAS đại số chính xác", "Đồ thị & Oxyz 3D"],
  },
  {
    id: "ichat-ai",
    title: "iChat — Gia Sư AI Lưới Lượng Tử",
    subtitle:
      "Trợ lý AI giải bài tập chuẩn SGK Kết Nối Tri Thức Lớp 6–12, tự xác thực Toán bằng CAS huy-990 PRO, vẽ đồ thị và kèm thẻ Quiz tương tác.",
    category: "life",
    badge: "HOT",
    badgeVariant: "hot",
    series: "Gemini 4",
    coverLabel: "ICHAT AI",
    href: "/ichat",
    icon: <Sparkles className="w-10 h-10 text-white/30" />,
    gradient: "from-[#1d4ed8] via-[#2563eb] to-[#1e3a8a]",
    features: ["Chuẩn SGK 6–12", "Xác thực Toán CAS", "Đồ thị & Hình học"],
  },
  {
    id: "worddocs-365",
    title: "WordDocs 365 — Soạn Thảo Văn Bản Chuẩn Office 2024",
    subtitle:
      "Giao diện Ribbon 9 tab đầy đủ như Microsoft Word 2024 & Office 365: đọc/ghi .docx, xuất .odt/.pdf, Mục lục tự động, Trộn thư, Trích dẫn APA/IEEE & Trợ lý AI Copilot.",
    category: "pdf",
    badge: "NEW",
    badgeVariant: "new",
    series: "Office 2024",
    coverLabel: "WORDDOCS 365",
    href: "/worddocs",
    icon: <FileText className="w-10 h-10 text-white/30" />,
    gradient: "from-[#185abd] via-[#1d4ed8] to-[#0f4490]",
    features: ["Ribbon 9 tab Word 2024", "Mở/Xuất .DOCX · .ODT · PDF", "Tích hợp AI Copilot"],
  },
  {
    id: "excelsheets-365",
    title: "ExcelSheets 365 — Bảng Tính Chuẩn Excel 2024",
    subtitle:
      "Bảng tính trực tuyến chuẩn Microsoft Excel 2024: lưới A–Z, thanh công thức fx (=SUM, =AVERAGE, =IF, =MIN/MAX), đa trang tính Sheet, định dạng tiền tệ VNĐ & xuất CSV/JSON.",
    category: "pdf",
    badge: "NEW",
    badgeVariant: "new",
    series: "Office 2024",
    coverLabel: "EXCELSHEETS 365",
    href: "/excelsheets",
    icon: <FileSpreadsheet className="w-10 h-10 text-white/30" />,
    gradient: "from-[#107c41] via-[#15803d] to-[#065f46]",
    features: ["Giao diện Excel 2024", "Công thức fx & Đa Sheet", "Nhập/Xuất CSV · JSON"],
  },
  {
    id: "huy-photosop",
    title: "Photosop 26 pro & Design 26 Pro (0% Quảng cáo)",
    subtitle:
      "Photosop 26 pro tự viết theo Photoshop CS6 & Photopea (Raster Bitmap Layers, Layer Mask, Marching Ants, Clone Stamp, Spot Heal, Dodge/Burn, Histogram RGB, đọc/ghi .PSD) + Design 26 Pro (Bố cục Vector, Bìa sách, Biểu đồ).",
    category: "studio",
    badge: "HOT",
    badgeVariant: "hot",
    series: "26 Pro",
    coverLabel: "PHOTOSOP 26 PRO",
    href: "/design-studio",
    icon: <Palette className="w-10 h-10 text-white/30" />,
    gradient: "from-[#0f766e] via-[#0d9488] to-[#0284c7]",
    features: ["Photosop 26 pro (PS CS6)", "Design 26 Pro (Vector)", "Đọc/Ghi .PSD · 0 Quảng cáo"],
  },
  {
    id: "camera-studio",
    title: "Wuta & B612 Camera Studio",
    subtitle:
      "Chụp ảnh làm đẹp AI, quay video bài giảng 60FPS, chèn khung hình & bộ lọc trực tiếp trên trình duyệt không tốn dung lượng máy.",
    category: "studio",
    badge: "Sẵn sàng",
    badgeVariant: "ready",
    series: "Studio",
    coverLabel: "CAMERA STUDIO",
    href: "/camera-studio",
    icon: <Camera className="w-10 h-10 text-white/30" />,
    gradient: "from-[#be185d] via-[#db2777] to-[#9d174d]",
    features: ["Làm đẹp AI 60FPS", "10 Filter Wuta", "Quay Video WebM"],
  },
  {
    id: "pdf-studio",
    title: "iLovePDF Điểm 10+ (Cắt & Gộp PDF)",
    subtitle:
      "Cắt trang đề cương, gộp nhiều file PDF, chuyển ảnh chụp vở sang PDF siêu tốc hoàn toàn bảo mật ngay tại trình duyệt.",
    category: "pdf",
    badge: "Sẵn sàng",
    badgeVariant: "ready",
    series: "PDF Tools",
    coverLabel: "PDF STUDIO",
    href: "/pdf-studio",
    icon: <Scissors className="w-10 h-10 text-white/30" />,
    gradient: "from-[#b91c1c] via-[#dc2626] to-[#991b1b]",
    features: ["Cắt lẻ trang PDF", "Gộp file PDF", "Ảnh sang PDF 100% cục bộ"],
  },
  {
    id: "canva-capcut-edu",
    title: "Canva & CapCut Edu Studio",
    subtitle:
      "Thiết kế sơ đồ tư duy, flashcard công thức, tạo ảnh bìa bài giảng và quay màn hình thuyết trình học tập.",
    category: "media",
    badge: "NEW",
    badgeVariant: "new",
    series: "Media",
    coverLabel: "MEDIA STUDIO",
    href: "/media-studio",
    icon: <Palette className="w-10 h-10 text-white/30" />,
    gradient: "from-[#6d28d9] via-[#7c3aed] to-[#4c1d95]",
    features: ["Mẫu Flashcard Toán/Lý", "Quay màn hình", "Xuất PNG / MP4"],
  },
  {
    id: "edutok-lofi",
    title: "EduShorts & Phòng Học Lofi",
    subtitle:
      "Video ngắn 60s mẹo giải nhanh Toán – Anh và phòng nghe nhạc Lofi tập trung kèm đồng hồ Pomodoro không quảng cáo.",
    category: "social",
    badge: "Sẵn sàng",
    badgeVariant: "ready",
    series: "Focus",
    coverLabel: "EDUTOK & LOFI",
    href: "/edutok",
    icon: <Headphones className="w-10 h-10 text-white/30" />,
    gradient: "from-[#0e7490] via-[#0891b2] to-[#155e75]",
    features: ["Video ngắn học tập", "Nhạc Lofi không lời", "Đồng hồ Pomodoro"],
  },
  {
    id: "duolingo-streak",
    title: "Thử Thách 5 Phút & Chuỗi Lửa Streak",
    subtitle:
      "Luyện phản xạ trắc nghiệm 5 phút mỗi ngày để giữ Chuỗi Lửa Streak, nhận ngay +120 Xu & +180 Season Pass XP vào Ví Games D10hub.",
    category: "life",
    badge: "HOT",
    badgeVariant: "hot",
    series: "Study-to-Play",
    coverLabel: "DAILY STREAK",
    href: "/daily-streak",
    icon: <Flame className="w-10 h-10 text-white/30" />,
    gradient: "from-[#c2410c] via-[#ea580c] to-[#9a3412]",
    features: ["+120 Xu mỗi ngày", "Ghi chú giọng nói", "Hồi Tim D10 Crush"],
  },
];

export default function AppsHubPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [streakDays, setStreakDays] = useState<number>(3);
  const [expPoints, setExpPoints] = useState<number>(90);
  const [walletCoins, setWalletCoins] = useState<number>(280);
  const [isListening, setIsListening] = useState<boolean>(false);

  useEffect(() => {
    const syncWallet = () => {
      const p = d10GameStore.getProfile();
      setStreakDays(p.streakDays);
      setExpPoints(p.passXp);
      setWalletCoins(p.coins);
    };
    syncWallet();
    return d10GameStore.subscribe(syncWallet);
  }, []);

  const handleVoiceSearch = () => {
    const SpeechRecognition =
      (window as unknown as Record<string, new () => {
        lang: string;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      }>).SpeechRecognition ||
      (window as unknown as Record<string, new () => {
        lang: string;
        onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      }>).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Trình duyệt của bạn chưa hỗ trợ nhận diện giọng nói trực tiếp.");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = "vi-VN";
    setIsListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? "";
      setSearchQuery(transcript);
      setIsListening(false);
    };
    recognition.onerror = () => setIsListening(false);
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const filteredApps = D10_APPS.filter((app) => {
    const matchCategory = selectedCategory === "all" || app.category === selectedCategory;
    const matchSearch =
      app.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      app.subtitle.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  return (
    <div className="min-h-screen bg-[#f5f7fa] pb-16">
      <PageBanner
        eyebrow="Hệ sinh thái siêu ứng dụng Điểm 10+ (2026)"
        title="Apps & Ứng Dụng Thông Minh"
        description="Trải nghiệm ngay lập tức không cần đăng nhập phức tạp. Đồng bộ 1 Ví chung giữa học tập và giải trí, tối ưu đa thiết bị và hoàn toàn miễn phí."
        breadcrumbs={[
          { label: "Trang chủ", href: "/" },
          { label: "Apps & Ứng dụng" },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2.5 bg-white/15 backdrop-blur-xs border border-white/25 rounded-xl px-4 py-2.5 text-white">
            <div className="flex items-center gap-2 pr-3 border-r border-white/25">
              <Flame className="w-4 h-4 text-amber-300" />
              <div className="leading-tight">
                <div className="text-[10px] text-sky-100">Chuỗi lửa</div>
                <div className="text-sm font-extrabold">{streakDays} Ngày</div>
              </div>
            </div>
            <Link
              href="/schooli-os?app=d10-games"
              className="flex items-center gap-2 pr-3 border-r border-white/25 hover:opacity-90"
            >
              <Coins className="w-4 h-4 text-amber-300" />
              <div className="leading-tight">
                <div className="text-[10px] text-sky-100">Ví Xu D10</div>
                <div className="text-sm font-extrabold">{walletCoins} Xu</div>
              </div>
            </Link>
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-sky-200" />
              <div className="leading-tight">
                <div className="text-[10px] text-sky-100">Season Pass</div>
                <div className="text-sm font-extrabold">{expPoints} XP</div>
              </div>
            </div>
          </div>
        }
      />

      <div className="max-w-[1350px] mx-auto px-4 pt-6 flex flex-col gap-6">
        {/* Thanh lọc danh mục & tìm kiếm sạch sẽ */}
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-1 md:pb-0">
            {[
              { id: "all", label: `Tất cả (${D10_APPS.length})` },
              { id: "life", label: "Học tập & Khảo thí" },
              { id: "social", label: "Games D10hub & Lofi" },
              { id: "studio", label: "Camera Studio" },
              { id: "pdf", label: "Công cụ PDF" },
              { id: "media", label: "Sáng tạo Media" },
            ].map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  selectedCategory === cat.id
                    ? "bg-[#0072bc] text-white shadow-2xs"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm ứng dụng (VD: máy tính, game, PDF...)"
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-10 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:bg-white focus:border-[#0072bc]"
            />
            <button
              type="button"
              onClick={handleVoiceSearch}
              title="Tìm kiếm bằng giọng nói"
              className={`absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-md transition cursor-pointer ${
                isListening
                  ? "bg-rose-500 text-white animate-pulse"
                  : "text-slate-400 hover:text-[#0072bc] hover:bg-slate-100"
              }`}
            >
              <Mic className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Lưới thẻ ứng dụng đồng bộ phong cách ảnh bìa HOCMAI */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredApps.map((app) => (
            <div
              key={app.id}
              className="group bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col"
            >
              <Link
                href={app.href}
                className={`relative h-32 bg-gradient-to-br ${app.gradient} p-4 flex flex-col justify-between text-white overflow-hidden`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={
                      "px-2 py-0.5 text-[10px] font-extrabold uppercase rounded-xs " +
                      (app.badgeVariant === "hot"
                        ? "bg-[#e11d48] text-white"
                        : app.badgeVariant === "new"
                          ? "bg-amber-400 text-slate-950"
                          : "bg-white/20 text-white")
                    }
                  >
                    {app.badge}
                  </span>
                  <span className="bg-white/95 text-[#005896] text-[10px] font-extrabold px-2 py-0.5 rounded-xs">
                    {app.series}
                  </span>
                </div>

                <div className="flex items-end justify-between gap-2">
                  <div className="text-lg font-black tracking-tight leading-tight">
                    {app.coverLabel}
                  </div>
                  <div className="shrink-0">{app.icon}</div>
                </div>
              </Link>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <Link
                    href={app.href}
                    className="text-base font-bold text-slate-900 group-hover:text-[#0072bc] transition-colors block leading-snug"
                  >
                    {app.title}
                  </Link>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    {app.subtitle}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mt-3.5">
                    {app.features.map((feat) => (
                      <span
                        key={feat}
                        className="inline-flex items-center gap-1 text-[11px] bg-slate-50 border border-slate-200 px-2 py-0.5 rounded text-slate-700 font-medium"
                      >
                        <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                        <span>{feat}</span>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <LockOpen className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Miễn phí dùng ngay</span>
                  </span>

                  <Link
                    href={app.href}
                    className="inline-flex items-center gap-1.5 bg-[#0072bc] hover:bg-[#005896] text-white text-xs font-bold px-3.5 py-2 rounded-lg transition"
                  >
                    <span>Mở App</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
