"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Award,
  BookOpen,
  Calculator,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ClipboardCheck,
  Cpu,
  Gamepad2,
  GraduationCap,
  HelpCircle,
  Menu,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { d10GameStore } from "./schooli-os/games/gameStore";

// DANH MỤC MENU BÊN TRÁI (Phong cách học thuật thanh lịch, dùng 1 hệ icon nét mảnh đồng nhất)
const SIDEBAR_MENU = [
  { id: 1, title: "Đánh giá năng lực (HSA / APT)", href: "/courses" },
  { id: 2, title: "Bồi dưỡng học sinh giỏi", href: "/courses" },
  { id: 3, title: "LUYỆN THI TỐT NGHIỆP THPT", href: "/courses", isUppercase: true },
  { id: 4, title: "Lớp 10 - Lớp 11 - Lớp 12", href: "/courses" },
  { id: 5, title: "Luyện thi vào lớp 10 chuyên", href: "/courses" },
  { id: 6, title: "Lớp 6 - Lớp 7 - Lớp 8 - Lớp 9", href: "/courses" },
  { id: 7, title: "Kho Tri Thức KNTT & Đề miễn phí", href: "/tri-thuc" },
];

// BANNER TRƯỢT Ở GIỮA
const BANNERS = [
  { id: 1, url: "https://i.postimg.cc/zGt47WDP/hoso3.png", alt: "Khóa học Toàn diện Điểm 10+" },
  { id: 2, url: "https://i.postimg.cc/K8qCfLcp/hocso4.png", alt: "Luyện thi vào 10 Điểm 10+" },
  { id: 3, url: "https://i.postimg.cc/c4ZHGq7J/hocso6.png", alt: "Lộ trình chinh phục điểm cao" },
  { id: 4, url: "https://i.postimg.cc/26pc97sw/hocso5.png", alt: "Đội ngũ giáo viên Điểm 10+" },
];

interface CourseShowcaseCard {
  id: string;
  badge: "NEW" | "HOT";
  series: string;
  coverTag: string;
  coverMain: string;
  coverSub: string;
  gradient: string;
  title: string;
  teacher: string;
  statPrimary: string;
  statSecondary: string;
  href: string;
}

const THPT_CARDS: CourseShowcaseCard[] = [
  {
    id: "thpt-toan-12",
    badge: "HOT",
    series: "D10+ TopUni",
    coverTag: "Nền tảng & Luyện đề",
    coverMain: "TOÁN 12 KNTT",
    coverSub: "Đạo hàm • Cực trị • Tích phân",
    gradient: "from-[#0068b7] via-[#0082d1] to-[#005294]",
    title: "Khảo sát hàm số & Cực trị Toán 12 (KNTT)",
    teacher: "Tổ Toán Điểm 10+",
    statPrimary: "Chuyên đề chuẩn SGK",
    statSecondary: "Kèm hướng dẫn huy-990 PRO",
    href: "/tri-thuc/math-12-calculus-extremum",
  },
  {
    id: "thpt-tich-phan",
    badge: "NEW",
    series: "D10+ TopUni",
    coverTag: "Chuyên đề trọng tâm",
    coverMain: "TÍCH PHÂN 12",
    coverSub: "Nguyên hàm • Diện tích • Thể tích",
    gradient: "from-[#0284c7] via-[#0369a1] to-[#1e3a8a]",
    title: "Nguyên hàm, Tích phân & Ứng dụng THPT",
    teacher: "Tổ Toán Điểm 10+",
    statPrimary: "Ví dụ giải từng bước",
    statSecondary: "Quiz tự chấm cộng Xu",
    href: "/tri-thuc/math-12-tich-phan",
  },
  {
    id: "thpt-oxyz",
    badge: "HOT",
    series: "D10+ TopUni",
    coverTag: "Hình học không gian",
    coverMain: "HỆ TỌA ĐỘ OXYZ",
    coverSub: "Vectơ • Mặt phẳng • Mặt cầu",
    gradient: "from-[#0f766e] via-[#0d9488] to-[#115e59]",
    title: "Hình học tọa độ Oxy / Oxyz chuyên sâu",
    teacher: "Tổ Toán Điểm 10+",
    statPrimary: "Công thức & Lỗi hay sai",
    statSecondary: "Tính nhanh trên huy-990",
    href: "/tri-thuc/math-10-12-geometry-oxyz",
  },
  {
    id: "thpt-luong-giac",
    badge: "NEW",
    series: "D10+ TopClass",
    coverTag: "Lớp 11 Kết nối tri thức",
    coverMain: "LƯỢNG GIÁC 11",
    coverSub: "Công thức & Phương trình",
    gradient: "from-[#2563eb] via-[#1d4ed8] to-[#1e3a8a]",
    title: "Công thức & Phương trình lượng giác 11",
    teacher: "Tổ Toán Điểm 10+",
    statPrimary: "Hệ thống công thức chuẩn",
    statSecondary: "Trắc nghiệm tự chấm ngay",
    href: "/tri-thuc/math-11-luong-giac",
  },
  {
    id: "thpt-tin-hoc",
    badge: "NEW",
    series: "D10+ STEM",
    coverTag: "Tin học THPT 10–12",
    coverMain: "PYTHON & SQL",
    coverSub: "Thuật toán • Cơ sở dữ liệu",
    gradient: "from-[#0369a1] via-[#0284c7] to-[#0c4a6e]",
    title: "Thuật toán Python & Truy vấn SQL (KNTT)",
    teacher: "Tổ Tin học Điểm 10+",
    statPrimary: "Lý thuyết & Code mẫu",
    statSecondary: "Hỏi đáp trực tiếp iChat AI",
    href: "/tri-thuc/cs-10-12-python-sql",
  },
];

const THCS_CARDS: CourseShowcaseCard[] = [
  {
    id: "thcs-viete-9",
    badge: "HOT",
    series: "D10+ Vào 10",
    coverTag: "Ôn thi vào lớp 10",
    coverMain: "TOÁN 9 — VIÈTE",
    coverSub: "Phương trình bậc hai & Tham số m",
    gradient: "from-[#0072bc] via-[#0090d4] to-[#005896]",
    title: "Phương trình bậc hai & Hệ thức Viète 9",
    teacher: "Tổ Toán THCS Điểm 10+",
    statPrimary: "Thử giải trực tiếp bằng CAS",
    statSecondary: "Trắc nghiệm cộng Xu",
    href: "/tri-thuc/math-09-quadratic-viete",
  },
  {
    id: "thcs-he-pt-9",
    badge: "HOT",
    series: "D10+ Vào 10",
    coverTag: "Chuyên đề chắc chắn thi",
    coverMain: "HỆ PHƯƠNG TRÌNH",
    coverSub: "Lập hệ giải toán thực tế",
    gradient: "from-[#0284c7] via-[#0ea5e9] to-[#0369a1]",
    title: "Hệ phương trình bậc nhất hai ẩn Toán 9",
    teacher: "Tổ Toán THCS Điểm 10+",
    statPrimary: "4 bước trình bày chuẩn",
    statSecondary: "Bấm nhanh trên huy-990 PRO",
    href: "/tri-thuc/math-09-he-phuong-trinh",
  },
  {
    id: "thcs-da-thuc-8",
    badge: "NEW",
    series: "D10+ TopClass",
    coverTag: "Toán 8 Kết nối tri thức",
    coverMain: "ĐA THỨC TOÁN 8",
    coverSub: "Hằng đẳng thức & Nhân tử",
    gradient: "from-[#0f766e] via-[#0284c7] to-[#1e40af]",
    title: "Phân tích đa thức thành nhân tử Toán 8",
    teacher: "Tổ Toán THCS Điểm 10+",
    statPrimary: "Thử phân tích CAS tức thì",
    statSecondary: "Ví dụ mẫu giải chi tiết",
    href: "/tri-thuc/math-08-poly-factor",
  },
  {
    id: "thcs-ti-le-7",
    badge: "NEW",
    series: "D10+ TopClass",
    coverTag: "Toán 7 Kết nối tri thức",
    coverMain: "TỈ LỆ THỨC 7",
    coverSub: "Dãy tỉ số bằng nhau",
    gradient: "from-[#0369a1] via-[#2563eb] to-[#1e3a8a]",
    title: "Tỉ lệ thức & Dãy tỉ số bằng nhau Toán 7",
    teacher: "Tổ Toán THCS Điểm 10+",
    statPrimary: "Công thức & Lỗi hay gặp",
    statSecondary: "Quiz tự chấm có giải thích",
    href: "/tri-thuc/math-07-ti-le-thuc",
  },
  {
    id: "thcs-ucln-6",
    badge: "NEW",
    series: "D10+ TopClass",
    coverTag: "Toán 6 Kết nối tri thức",
    coverMain: "ƯCLN & BCNN 6",
    coverSub: "Phân tích thừa số nguyên tố",
    gradient: "from-[#0072bc] via-[#0891b2] to-[#0e7490]",
    title: "Ước chung lớn nhất & Bội chung nhỏ nhất 6",
    teacher: "Tổ Toán THCS Điểm 10+",
    statPrimary: "Ví dụ mẫu dễ hiểu",
    statSecondary: "Bấm GCD / LCM huy-990",
    href: "/tri-thuc/math-06-ucln-bcnn",
  },
];

const TESTIMONIALS = [
  {
    name: "Nguyễn Minh Khang",
    meta: "Học sinh lớp 9A1 • Đỗ chuyên Toán 2026",
    achievement: "Đạt 9,75 môn Toán kỳ thi tuyển sinh vào lớp 10",
    quote:
      "Em dùng máy tính huy-990 PRO kèm Kho Tri Thức và hỏi bài trên iChat mỗi tối. Phần kiểm chứng đại số CAS giúp em không bao giờ bị sai dấu khi phân tích đa thức và làm Viète.",
  },
  {
    name: "Trần Thảo Nhi",
    meta: "Học sinh lớp 12A3 • Mục tiêu ĐGNL & THPT",
    achievement: "Tăng từ 7,2 lên 9,25 Toán trong 1 học kỳ",
    quote:
      "Luyện đề xong được cộng Xu vào Games D10hub để thư giãn 10 phút sau giờ học khiến em có động lực giữ chuỗi học đều đặn mỗi ngày mà không bị nản.",
  },
  {
    name: "Cô Phạm Thu Hương",
    meta: "Giáo viên Toán THCS • Nhóm giáo viên Điểm 10+",
    achievement: "Tổ chức hơn 40 bài kiểm tra 15 phút trên Phòng thi 6 số",
    quote:
      "Dán đề Word vào phòng thi 6 số chỉ mất chưa tới 1 phút là có link gửi nhóm Zalo lớp. Học sinh nộp xong biết ngay câu nào cả lớp hay sai nhất để tiết sau chữa đúng trọng tâm.",
  },
];

function ShowcaseCard({ item }: { item: CourseShowcaseCard }) {
  return (
    <Link
      href={item.href}
      className="group bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col"
    >
      {/* Ảnh bìa đồ họa đồng bộ chuẩn EdTech */}
      <div
        className={`relative h-36 bg-gradient-to-br ${item.gradient} p-4 flex flex-col justify-between text-white overflow-hidden`}
      >
        <div
          className="absolute inset-0 opacity-15 pointer-events-none"
          style={{
            backgroundImage:
              "radial-gradient(circle at 85% 20%, rgba(255,255,255,0.6) 0%, transparent 45%), linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)",
            backgroundSize: "100% 100%, 22px 22px, 22px 22px",
          }}
        />
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span
            className={
              "px-2 py-0.5 text-[10px] font-extrabold tracking-wider uppercase rounded-xs " +
              (item.badge === "HOT" ? "bg-[#e11d48] text-white" : "bg-[#0284c7] text-white")
            }
          >
            {item.badge}
          </span>
          <span className="bg-white/95 text-[#005896] text-[10px] font-extrabold px-2 py-0.5 rounded-xs shadow-2xs">
            {item.series}
          </span>
        </div>

        <div className="relative z-10">
          <div className="text-[11px] text-sky-100 font-medium">{item.coverTag}</div>
          <div className="text-base font-black tracking-tight leading-tight mt-0.5">
            {item.coverMain}
          </div>
          <div className="text-[11px] text-sky-100/90 mt-0.5 truncate">{item.coverSub}</div>
        </div>
      </div>

      {/* Thân thẻ thông tin sạch sẽ */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <h3 className="text-[14.5px] font-bold text-slate-900 group-hover:text-[#0072bc] transition-colors leading-snug line-clamp-2">
            {item.title}
          </h3>
          <p className="text-xs text-slate-500 mt-1.5">
            Phụ trách:{" "}
            <span className="text-[#0072bc] font-medium">{item.teacher}</span>
          </p>
        </div>

        <div className="pt-2.5 border-t border-slate-100 space-y-1 text-xs text-slate-600">
          <div className="flex items-center gap-1.5">
            <PlayCircle className="w-3.5 h-3.5 text-rose-500 shrink-0" />
            <span className="truncate">{item.statPrimary}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-[#0072bc] shrink-0" />
            <span className="truncate">{item.statSecondary}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function HomePage() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [walletCoins, setWalletCoins] = useState(280);
  const [passXp, setPassXp] = useState(90);

  useEffect(() => {
    const sync = () => {
      const p = d10GameStore.getProfile();
      setWalletCoins(p.coins);
      setPassXp(p.passXp);
    };
    sync();
    return d10GameStore.subscribe(sync);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev === BANNERS.length - 1 ? 0 : prev + 1));
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const nextSlide = () =>
    setCurrentSlide((prev) => (prev === BANNERS.length - 1 ? 0 : prev + 1));
  const prevSlide = () =>
    setCurrentSlide((prev) => (prev === 0 ? BANNERS.length - 1 : prev - 1));

  const activeTestimonial = TESTIMONIALS[testimonialIdx] ?? TESTIMONIALS[0]!;

  return (
    <div id="top" className="min-h-screen bg-[#f5f7fa] flex flex-col font-sans pb-16">
      {/* DẢI THÔNG BÁO MẢNH TRÊN HERO (Chuẩn phong cách thanh lịch) */}
      <div className="bg-[#7b9ba3] text-white text-xs md:text-[13px]">
        <div className="max-w-[1350px] mx-auto px-4 py-2 flex items-center justify-between gap-4">
          <div className="hidden lg:block w-64 shrink-0" />
          <div className="flex items-center gap-2 truncate">
            <span className="inline-block w-2 h-2 rounded-full bg-amber-300 shrink-0" />
            <span className="font-medium truncate">
              Ra mắt hệ sinh thái 2026: Kho Tri Thức KNTT + Thử CAS 0đ, Phòng thi mã 6 số &amp; Ví chung Games D10hub
            </span>
            <Link
              href="/tri-thuc"
              className="underline font-bold text-amber-200 hover:text-white shrink-0 ml-1"
            >
              Khám phá ngay &raquo;
            </Link>
          </div>
        </div>
      </div>

      {/* ================= HERO SECTION 3 CỘT ================= */}
      <div className="bg-gradient-to-b from-[#e4f5fa] via-[#eef8fb] to-[#f5f7fa] pt-4 pb-6">
        <div className="max-w-[1350px] mx-auto w-full px-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-auto lg:h-[420px]">
            {/* CỘT 1: DANH MỤC KHÓA HỌC (Nét mảnh đồng nhất, không emoji) */}
            <div className="hidden lg:flex lg:col-span-3 bg-white rounded-xl shadow-sm border border-slate-200/80 flex-col overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100 flex items-center gap-2.5 font-bold text-sm text-slate-800 bg-slate-50/70">
                <Menu className="w-4 h-4 text-[#0072bc]" />
                <span>Các khóa học &amp; Học liệu</span>
              </div>

              <div className="flex-1 flex flex-col py-1.5">
                {SIDEBAR_MENU.map((item) => (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="flex items-center gap-3 px-5 py-2.5 text-[13.5px] text-slate-700 hover:bg-sky-50 hover:text-[#0072bc] transition-colors border-l-3 border-transparent hover:border-[#0072bc]"
                  >
                    <GraduationCap className="w-4 h-4 text-slate-400 shrink-0" />
                    <span className={item.isUppercase ? "font-bold uppercase tracking-tight" : "font-medium"}>
                      {item.title}
                    </span>
                  </Link>
                ))}
              </div>

              <div className="p-3.5 border-t border-slate-100">
                <Link
                  href="/exam-room?tab=student"
                  className="block w-full py-2.5 bg-[#0072bc] hover:bg-[#005b96] text-white text-center font-semibold text-xs rounded-lg transition-colors"
                >
                  Vào phòng thi mã 6 số
                </Link>
              </div>
            </div>

            {/* CỘT 2: BANNER SLIDER CHÍNH */}
            <div className="col-span-1 lg:col-span-6 relative w-full h-[250px] lg:h-full rounded-xl overflow-hidden shadow-sm group border border-slate-200/80 bg-white">
              {BANNERS.map((banner, index) => (
                <div
                  key={banner.id}
                  className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out ${
                    index === currentSlide ? "opacity-100 z-10" : "opacity-0 z-0"
                  }`}
                >
                  <img
                    src={banner.url}
                    alt={banner.alt}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}

              <button
                type="button"
                onClick={prevSlide}
                aria-label="Banner trước"
                className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 flex items-center justify-center bg-white/85 hover:bg-white text-slate-700 rounded-full opacity-0 group-hover:opacity-100 transition-all shadow-md cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Banner tiếp theo"
                className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-9 h-9 flex items-center justify-center bg-white/85 hover:bg-white text-slate-700 rounded-full opacity-0 group-hover:opacity-100 transition-all shadow-md cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>

              <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 z-20 flex gap-1.5">
                {BANNERS.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Chọn banner ${idx + 1}`}
                    onClick={() => setCurrentSlide(idx)}
                    className={`transition-all duration-300 rounded-full cursor-pointer ${
                      idx === currentSlide
                        ? "w-5 h-2 bg-[#0072bc]"
                        : "w-2 h-2 bg-white/80 hover:bg-white"
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* CỘT 3: BANNER QUẢNG CÁO TRONG KHUNG TRẮNG */}
            <div className="hidden lg:block lg:col-span-3 rounded-xl overflow-hidden shadow-sm h-full border border-slate-200/80 bg-white p-2">
              <Link href="/courses" className="block w-full h-full rounded-lg overflow-hidden">
                <img
                  src="https://i.postimg.cc/NfrWDL9z/hocso7.png"
                  alt="Khai giảng khóa học Điểm 10+"
                  className="w-full h-full object-cover hover:scale-103 transition-transform duration-500"
                />
              </Link>
            </div>
          </div>

          {/* ================= DẢI BĂNG THỐNG KÊ XANH DƯƠNG ================= */}
          <div className="mt-5 bg-gradient-to-r from-[#0072bc] via-[#0082d1] to-[#0066ad] rounded-xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/20 text-white shadow-sm">
            <div className="flex items-center justify-center gap-4 px-6 py-5">
              <div className="w-12 h-12 rounded-full border border-white/40 bg-white/10 flex items-center justify-center shrink-0">
                <Award className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="font-extrabold text-xl leading-tight">10+ năm</div>
                <div className="text-sky-100 text-xs mt-0.5">Giáo dục trực tuyến</div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 px-6 py-5">
              <div className="w-12 h-12 rounded-full border border-white/40 bg-white/10 flex items-center justify-center shrink-0">
                <Users className="w-6 h-6 text-white" />
              </div>
              <div>
                <div className="font-extrabold text-xl leading-tight">50.000+</div>
                <div className="text-sky-100 text-xs mt-0.5">Học sinh &amp; Giáo viên</div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 px-6 py-5">
              <div className="w-12 h-12 rounded-full border border-white/40 bg-white/10 flex items-center justify-center shrink-0">
                <ShieldCheck className="w-6 h-6 text-amber-300" />
              </div>
              <div>
                <div className="font-extrabold text-xl leading-tight">Điểm 10⁺ AI-Native</div>
                <div className="text-sky-100 text-xs mt-0.5">SGK Kết Nối Tri Thức &amp; CAS xác thực</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ================= KHU VỰC 1: 3 MŨI NHỌN & CÔNG CỤ THÔNG MINH ================= */}
      <section id="mui-nhon" className="max-w-[1350px] mx-auto w-full px-4 mt-8">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-xl md:text-2xl font-bold text-slate-900 flex items-center gap-3">
            <span className="w-1 h-6 bg-[#0072bc] rounded-full" />
            <span>Hệ sinh thái Thông minh &amp; 3 Mũi nhọn nổi bật</span>
          </h2>
          <Link
            href="/apps-new"
            className="text-xs md:text-sm font-semibold text-[#0072bc] hover:underline whitespace-nowrap"
          >
            Xem tất cả ứng dụng &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* MŨI NHỌN 1: KHO TRI THỨC KNTT & THỬ CAS */}
          <div className="group bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col">
            <Link
              href="/tri-thuc"
              className="relative h-36 bg-gradient-to-br from-[#0068b7] via-[#0284c7] to-[#0369a1] p-4 flex flex-col justify-between text-white"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded-xs bg-sky-400/90 text-slate-950">
                  MŨI NHỌN 1
                </span>
                <span className="bg-white/95 text-[#005896] text-[10px] font-extrabold px-2 py-0.5 rounded-xs">
                  SEO + CAS
                </span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] text-sky-100">SGK Kết Nối Tri Thức</div>
                  <div className="text-lg font-black leading-tight">KHO TRI THỨC</div>
                  <div className="text-[11px] text-sky-100">Công thức • Bài mẫu • Thử CAS</div>
                </div>
                <BookOpen className="w-10 h-10 text-white/30 shrink-0" />
              </div>
            </Link>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <Link
                  href="/tri-thuc"
                  className="text-[15px] font-bold text-slate-900 group-hover:text-[#0072bc] transition-colors leading-snug block"
                >
                  Kho Tri Thức KNTT &amp; Kiểm chứng CAS 0đ
                </Link>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  Tra cứu công thức Lớp 6–12, ví dụ giải từng bước, lỗi hay sai và thử đại số CAS huy-990 PRO trực tiếp.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <Link href="/tri-thuc" className="font-bold text-[#0072bc] hover:underline">
                  Mở Kho Tri Thức &rarr;
                </Link>
                <Link
                  href="/calculator"
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-[#0072bc] font-medium"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>huy-990 PRO</span>
                </Link>
              </div>
            </div>
          </div>

          {/* MŨI NHỌN 2: HỌC ĐỂ CÀY GAME — GAMES D10HUB & SCHOOLI OS */}
          <div className="group bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col">
            <Link
              href="/schooli-os?app=d10-games"
              className="relative h-36 bg-gradient-to-br from-[#1e3a8a] via-[#1d4ed8] to-[#0f172a] p-4 flex flex-col justify-between text-white"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded-xs bg-[#e11d48] text-white">
                  MŨI NHỌN 2
                </span>
                <span className="bg-white/95 text-[#1e3a8a] text-[10px] font-extrabold px-2 py-0.5 rounded-xs">
                  1 Ví Chung
                </span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] text-sky-200">Học để cày Game</div>
                  <div className="text-lg font-black leading-tight">GAMES D10HUB</div>
                  <div className="text-[11px] text-amber-300 font-semibold">
                    {walletCoins} Xu D10 &bull; {passXp} Pass XP
                  </div>
                </div>
                <Gamepad2 className="w-10 h-10 text-white/30 shrink-0" />
              </div>
            </Link>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <Link
                  href="/schooli-os?app=d10-games"
                  className="text-[15px] font-bold text-slate-900 group-hover:text-[#0072bc] transition-colors leading-snug block"
                >
                  Games D10hub &amp; Schooli OS (6 Game)
                </Link>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  Luyện đề, Daily Streak hoặc làm đúng Quiz để nhận Xu &amp; Season Pass XP dùng chung cho 6 game.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <Link
                  href="/schooli-os?app=d10-games"
                  className="font-bold text-[#0072bc] hover:underline"
                >
                  Mở Games D10hub &rarr;
                </Link>
                <Link
                  href="/daily-streak"
                  className="text-slate-600 hover:text-[#0072bc] font-medium"
                >
                  Thử thách 5 phút
                </Link>
              </div>
            </div>
          </div>

          {/* MŨI NHỌN 3: PHÒNG THI MÃ 6 SỐ GIÁO VIÊN & LỚP HỌC */}
          <div className="group bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col">
            <Link
              href="/exam-room"
              className="relative h-36 bg-gradient-to-br from-[#0f766e] via-[#0d9488] to-[#115e59] p-4 flex flex-col justify-between text-white"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded-xs bg-amber-400 text-slate-950">
                  MŨI NHỌN 3
                </span>
                <span className="bg-white/95 text-[#0f766e] text-[10px] font-extrabold px-2 py-0.5 rounded-xs">
                  Giáo viên
                </span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] text-teal-100">Khảo thí &amp; Chấm tự động</div>
                  <div className="text-lg font-black leading-tight">PHÒNG THI 6 SỐ</div>
                  <div className="text-[11px] text-teal-100">Báo cáo câu sai • Xuất Excel</div>
                </div>
                <ClipboardCheck className="w-10 h-10 text-white/30 shrink-0" />
              </div>
            </Link>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <Link
                  href="/exam-room"
                  className="text-[15px] font-bold text-slate-900 group-hover:text-[#0072bc] transition-colors leading-snug block"
                >
                  Phòng Thi Mã 6 Số — Tạo đề 10 giây
                </Link>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  Dán đề từ Word/Zalo hoặc nạp ngân hàng KNTT, phát link gửi lớp, chấm tự động và thống kê câu sai.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <Link
                  href="/exam-room?tab=student"
                  className="font-bold text-[#0072bc] hover:underline"
                >
                  Vào thi mã 6 số &rarr;
                </Link>
                <Link
                  href="/exam-room?tab=teacher"
                  className="text-slate-600 hover:text-[#0072bc] font-medium"
                >
                  Giáo viên tạo đề
                </Link>
              </div>
            </div>
          </div>

          {/* MŨI NHỌN BỔ TRỢ: GIA SƯ AI ICHAT + CAS */}
          <div className="group bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col">
            <Link
              href="/ichat"
              className="relative h-36 bg-gradient-to-br from-[#0284c7] via-[#2563eb] to-[#1e40af] p-4 flex flex-col justify-between text-white"
            >
              <div className="flex items-center justify-between">
                <span className="px-2 py-0.5 text-[10px] font-extrabold uppercase rounded-xs bg-[#e11d48] text-white">
                  HOT
                </span>
                <span className="bg-white/95 text-[#1d4ed8] text-[10px] font-extrabold px-2 py-0.5 rounded-xs">
                  Gemini 4
                </span>
              </div>
              <div className="flex items-end justify-between gap-2">
                <div>
                  <div className="text-[11px] text-blue-100">Trợ lý học tập 24/7</div>
                  <div className="text-lg font-black leading-tight">ICHAT AI + CAS</div>
                  <div className="text-[11px] text-blue-100">Giải chi tiết • Đồ thị • Quiz</div>
                </div>
                <Cpu className="w-10 h-10 text-white/30 shrink-0" />
              </div>
            </Link>
            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
              <div>
                <Link
                  href="/ichat"
                  className="text-[15px] font-bold text-slate-900 group-hover:text-[#0072bc] transition-colors leading-snug block"
                >
                  iChat — Gia sư AI Lưới Lượng Tử
                </Link>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                  Hỏi đáp chuẩn SGK Kết Nối Tri Thức 6–12, tự xác thực bài Toán bằng CAS và trả thẻ Quiz tương tác.
                </p>
              </div>
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <Link href="/ichat" className="font-bold text-[#0072bc] hover:underline">
                  Hỏi đáp ngay &rarr;
                </Link>
                <Link
                  href="/schooli-os"
                  className="text-slate-600 hover:text-[#0072bc] font-medium"
                >
                  Schooli OS
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================= KHU VỰC 2: TRUNG HỌC PHỔ THÔNG (LỚP 10–12) ================= */}
      <section id="thpt" className="max-w-[1350px] mx-auto w-full px-4 mt-12">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-xl md:text-2xl font-bold text-slate-900 flex items-center gap-3">
            <span className="w-1 h-6 bg-[#0072bc] rounded-full" />
            <span>Trung học phổ thông (Lớp 10 – 12 &amp; Luyện thi THPT)</span>
          </h2>
          <Link
            href="/courses"
            className="text-xs md:text-sm font-semibold text-[#0072bc] hover:underline whitespace-nowrap"
          >
            Xem toàn bộ khóa THPT &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Banner nổi bên trái chiếm 5 cột giống bố cục HOCMAI */}
          <div className="lg:col-span-5 rounded-xl bg-gradient-to-br from-[#005896] via-[#0072bc] to-[#0284c7] p-6 text-white shadow-sm flex flex-col justify-between relative overflow-hidden">
            <div
              className="absolute inset-0 opacity-10 pointer-events-none"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 80% 15%, #ffffff 0%, transparent 45%)",
              }}
            />
            <div className="relative z-10 space-y-3">
              <span className="inline-block bg-amber-400 text-slate-950 text-[11px] font-extrabold px-3 py-1 rounded-xs uppercase tracking-wider">
                Lộ trình THPT 2026 – 2027
              </span>
              <h3 className="text-2xl font-black leading-snug">
                Giải pháp toàn diện chinh phục Tốt nghiệp THPT &amp; ĐGNL
              </h3>
              <p className="text-sm text-sky-100 leading-relaxed">
                Kết hợp kho bài giảng chuẩn SGK Kết Nối Tri Thức, phòng luyện đề tự chấm, máy tính huy-990 PRO và Gia sư AI iChat 24/7.
              </p>
              <div className="grid grid-cols-3 gap-2 pt-2 text-center">
                <div className="rounded-lg bg-white/15 border border-white/20 p-2.5">
                  <div className="text-sm font-extrabold">Chuẩn KNTT</div>
                  <div className="text-[11px] text-sky-100 mt-0.5">Đúng trọng tâm</div>
                </div>
                <div className="rounded-lg bg-white/15 border border-white/20 p-2.5">
                  <div className="text-sm font-extrabold">HSA / TSA</div>
                  <div className="text-[11px] text-sky-100 mt-0.5">Chuyên biệt kỳ thi</div>
                </div>
                <div className="rounded-lg bg-white/15 border border-white/20 p-2.5">
                  <div className="text-sm font-extrabold">AI + CAS</div>
                  <div className="text-[11px] text-sky-100 mt-0.5">Chấm chữa tức thì</div>
                </div>
              </div>
            </div>

            <div className="relative z-10 flex flex-wrap gap-3 mt-6">
              <Link
                href="/courses"
                className="rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm px-5 py-2.5 transition-colors"
              >
                Xem lộ trình THPT
              </Link>
              <Link
                href="/practice"
                className="rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-sm px-4 py-2.5 transition-colors"
              >
                Vào Phòng luyện
              </Link>
            </div>
          </div>

          {/* 3 thẻ hàng trên bên phải */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-5">
            {THPT_CARDS.slice(0, 3).map((item) => (
              <ShowcaseCard key={item.id} item={item} />
            ))}
          </div>

          {/* Hàng dưới bổ sung đầy đặn */}
          <div className="lg:col-span-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {THPT_CARDS.slice(3).map((item) => (
              <ShowcaseCard key={item.id} item={item} />
            ))}
            <ShowcaseCard
              item={{
                id: "thpt-hoa-iupac",
                badge: "NEW",
                series: "D10+ TopClass",
                coverTag: "Hóa học GDPT 2018",
                coverMain: "HÓA HỌC IUPAC",
                coverSub: "Danh pháp chuẩn & Bảo toàn mol",
                gradient: "from-[#0e7490] via-[#0891b2] to-[#155e75]",
                title: "Danh pháp IUPAC & Bảo toàn mol Hóa học",
                teacher: "Tổ Hóa học Điểm 10+",
                statPrimary: "Chuẩn 24,79 lít/mol (đkc)",
                statSecondary: "Tra nguyên tử khối huy-990",
                href: "/tri-thuc/chem-08-12-iupac-stoich",
              }}
            />
            <ShowcaseCard
              item={{
                id: "thpt-vat-li",
                badge: "HOT",
                series: "D10+ TopClass",
                coverTag: "Vật lí phổ thông",
                coverMain: "VẬT LÍ TRỌNG TÂM",
                coverSub: "Định luật Ôm • Dao động điều hòa",
                gradient: "from-[#1d4ed8] via-[#2563eb] to-[#1e40af]",
                title: "Định luật Ôm, Động học & Dao động điều hòa",
                teacher: "Tổ Vật lí Điểm 10+",
                statPrimary: "Ví dụ chuẩn hệ đơn vị SI",
                statSecondary: "Hằng số Vật lí trên huy-990",
                href: "/tri-thuc/phys-09-12-ohm-kinematics",
              }}
            />
          </div>
        </div>
      </section>

      {/* ================= KHU VỰC 3: TRUNG HỌC CƠ SỞ (LỚP 6–9) ================= */}
      <section id="thcs" className="max-w-[1350px] mx-auto w-full px-4 mt-12">
        <div className="flex items-center justify-between gap-4 mb-5">
          <h2 className="text-xl md:text-2xl font-bold text-slate-900 flex items-center gap-3">
            <span className="w-1 h-6 bg-[#10b981] rounded-full" />
            <span>Trung học cơ sở (Lớp 6 – 9 &amp; Ôn thi vào lớp 10)</span>
          </h2>
          <Link
            href="/tri-thuc"
            className="text-xs md:text-sm font-semibold text-[#0072bc] hover:underline whitespace-nowrap"
          >
            Xem toàn bộ chuyên đề THCS &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {THCS_CARDS.map((item) => (
            <ShowcaseCard key={item.id} item={item} />
          ))}
        </div>
      </section>

      {/* ================= KHU VỰC 4: LẮNG NGHE & CHIA SẺ + CẬP NHẬT ĐIỂM 10+ ================= */}
      <section className="max-w-[1350px] mx-auto w-full px-4 mt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Cột trái: Lắng nghe và chia sẻ */}
          <div className="lg:col-span-5 flex flex-col">
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              Lắng nghe và chia sẻ
            </h2>
            <div className="flex-1 bg-white rounded-xl border border-slate-200 p-6 shadow-2xs flex flex-col justify-between relative overflow-hidden">
              <div className="absolute top-0 left-0 w-24 h-24 bg-[#0072bc]/10 rounded-br-full pointer-events-none" />
              <div className="relative z-10 space-y-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-[#0072bc] text-white font-extrabold text-lg flex items-center justify-center shrink-0">
                    {activeTestimonial.name.split(" ").slice(-1)[0]?.charAt(0) ?? "D"}
                  </div>
                  <div>
                    <div className="font-bold text-[#0072bc] text-base">
                      {activeTestimonial.name}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {activeTestimonial.meta}
                    </div>
                    <div className="text-xs font-semibold text-slate-800 mt-0.5">
                      {activeTestimonial.achievement}
                    </div>
                  </div>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed italic border-l-3 border-[#0072bc]/40 pl-3.5">
                  &ldquo;{activeTestimonial.quote}&rdquo;
                </p>
              </div>

              <div className="flex items-center justify-center gap-2 pt-5">
                {TESTIMONIALS.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Xem cảm nhận ${idx + 1}`}
                    onClick={() => setTestimonialIdx(idx)}
                    className={
                      "h-2 rounded-full transition-all cursor-pointer " +
                      (idx === testimonialIdx
                        ? "w-6 bg-[#0072bc]"
                        : "w-2 bg-slate-300 hover:bg-slate-400")
                    }
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Cột phải: Cập nhật công nghệ & Học liệu Điểm 10+ */}
          <div className="lg:col-span-7 flex flex-col">
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              Công cụ &amp; Tài nguyên miễn phí nổi bật
            </h2>
            <div className="flex-1 bg-white rounded-xl border border-slate-200 p-6 shadow-2xs grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Link
                href="/calculator"
                className="rounded-xl border border-slate-200 hover:border-[#0072bc] p-4 transition-colors flex flex-col justify-between gap-2 bg-slate-50/50"
              >
                <div className="flex items-center gap-2.5 text-[#0072bc] font-bold text-sm">
                  <Calculator className="w-5 h-5 shrink-0" />
                  <span>Máy tính khoa học huy-990 PRO</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  24+ chế độ Toán–Lý–Hóa–Sinh, giải phương trình, CAS đại số, đồ thị 2D/3D và hình học Oxyz trực tiếp trên trình duyệt.
                </p>
                <span className="text-xs font-semibold text-[#0072bc]">Mở máy tính &rarr;</span>
              </Link>

              <Link
                href="/pdf-studio"
                className="rounded-xl border border-slate-200 hover:border-[#0072bc] p-4 transition-colors flex flex-col justify-between gap-2 bg-slate-50/50"
              >
                <div className="flex items-center gap-2.5 text-[#0072bc] font-bold text-sm">
                  <Sparkles className="w-5 h-5 shrink-0" />
                  <span>iLovePDF Điểm 10+ &amp; Media Studio</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Cắt, gộp đề cương PDF, chuyển ảnh chụp vở sang PDF và thiết kế flashcard bài giảng hoàn toàn miễn phí ngay trên trình duyệt.
                </p>
                <span className="text-xs font-semibold text-[#0072bc]">Mở công cụ PDF &rarr;</span>
              </Link>

              <Link
                href="/schooli-os"
                className="rounded-xl border border-slate-200 hover:border-[#0072bc] p-4 transition-colors flex flex-col justify-between gap-2 bg-slate-50/50"
              >
                <div className="flex items-center gap-2.5 text-[#0072bc] font-bold text-sm">
                  <GraduationCap className="w-5 h-5 shrink-0" />
                  <span>Schooli OS All-in-One (PWA / APK)</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Gom toàn bộ học tập, đồng hồ Pomodoro, hệ sinh thái Dược – Y tế Pharma và D10 Game Center vào một màn hình điện thoại thông minh.
                </p>
                <span className="text-xs font-semibold text-[#0072bc]">Trải nghiệm Schooli OS &rarr;</span>
              </Link>

              <Link
                href="/live-class"
                className="rounded-xl border border-slate-200 hover:border-[#0072bc] p-4 transition-colors flex flex-col justify-between gap-2 bg-slate-50/50"
              >
                <div className="flex items-center gap-2.5 text-[#0072bc] font-bold text-sm">
                  <Users className="w-5 h-5 shrink-0" />
                  <span>Lớp học Live tương tác trực tuyến</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Tham gia lớp học trực tiếp cùng đội ngũ giáo viên Điểm 10+, giải đáp thắc mắc và chữa đề ngay trong buổi học.
                </p>
                <span className="text-xs font-semibold text-[#0072bc]">Vào Lớp Live &rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* THANH ĐIỀU HƯỚNG NỔI BÊN MÉP PHẢI (Tinh gọn như HOCMAI) */}
      <aside className="hidden xl:flex fixed right-3 top-1/2 -translate-y-1/2 z-30 flex-col bg-white border border-slate-200 rounded-lg shadow-md overflow-hidden text-[11px] font-bold text-slate-600">
        <a
          href="#mui-nhon"
          className="px-2 py-3 hover:bg-sky-50 hover:text-[#0072bc] border-b border-slate-100 text-center"
        >
          3 Mũi
        </a>
        <a
          href="#thpt"
          className="px-2 py-3 hover:bg-sky-50 hover:text-[#0072bc] border-b border-slate-100 text-center"
        >
          THPT
        </a>
        <a
          href="#thcs"
          className="px-2 py-3 hover:bg-sky-50 hover:text-[#0072bc] border-b border-slate-100 text-center"
        >
          THCS
        </a>
        <a
          href="#top"
          aria-label="Lên đầu trang"
          className="px-2 py-2.5 hover:bg-sky-50 hover:text-[#0072bc] flex items-center justify-center"
        >
          <ChevronUp className="w-4 h-4" />
        </a>
      </aside>
    </div>
  );
}
