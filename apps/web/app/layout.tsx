import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Link from "next/link";
import { Phone } from "lucide-react";
import AuthModal from "./AuthModal";
import Footer from "./Footer";
import AppChromeGuard from "./AppChromeGuard";
import HeaderSearch from "./HeaderSearch";
import "katex/dist/katex.min.css";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
});

export const metadata: Metadata = {
  title: "Điểm 10⁺ Online | Schooli OS",
  description: "Nền tảng học trực tuyến & hệ sinh thái Schooli All-in-One",
  manifest: "/manifest.json",
  icons: {
    icon: "/api/pwa-icon?size=192",
    apple: "/api/pwa-icon?size=180",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Schooli OS",
  },
};

export const viewport: Viewport = {
  themeColor: "#070d1a",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body
        className={
          geistSans.variable +
          " " +
          geistMono.variable +
          " min-h-screen flex flex-col bg-gray-50 text-slate-900"
        }
      >
        {/* HEADER 2 TẦNG NỀN TRẮNG THANH LỊCH — TỰ ẨN TRONG IFRAME HOẶC KHI MỞ TỪ APP PWA */}
        <AppChromeGuard>
          <header className="bg-white text-slate-800 border-b border-slate-200 sticky top-0 z-50 shadow-2xs">
            {/* Tầng trên: Logo + Tìm kiếm + Hotline + Đăng nhập + Nút nổi bật */}
            <div className="max-w-[1350px] mx-auto px-4 py-2.5 flex items-center justify-between gap-4 border-b border-slate-100">
              <div className="flex items-center gap-5 flex-1 min-w-0">
                <Link
                  href="/"
                  className="flex items-center gap-2.5 shrink-0 group"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#0072bc] text-white flex flex-col items-center justify-center leading-none shadow-xs group-hover:bg-[#005f9e] transition-colors">
                    <span className="text-base font-black tracking-tight">10+</span>
                    <span className="text-[7px] font-bold tracking-widest uppercase text-sky-200 mt-0.5">
                      D10HUB
                    </span>
                  </div>
                  <div className="flex flex-col leading-tight">
                    <span className="text-base lg:text-lg font-extrabold tracking-tight text-[#0072bc]">
                      ĐIỂM 10⁺ ONLINE
                    </span>
                    <span className="text-[10px] font-medium text-slate-500 hidden sm:block">
                      Hệ sinh thái Học tập &amp; Khảo thí Số
                    </span>
                  </div>
                </Link>

                <HeaderSearch />
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <a
                  href="tel:0933398787"
                  className="hidden lg:flex items-center gap-1.5 text-sm font-bold text-[#f59e0b] hover:text-amber-600 pr-3 border-r border-slate-200"
                >
                  <Phone className="w-4 h-4" />
                  <span>0933 39 8787</span>
                </a>
                <AuthModal />
                <Link
                  href="/exam-room"
                  className="bg-[#f59e0b] hover:bg-amber-600 text-white px-4 py-2 rounded-md font-semibold text-sm shadow-2xs transition-colors whitespace-nowrap"
                >
                  Phòng thi 6 số
                </Link>
              </div>
            </div>

            {/* Tầng dưới: Thanh điều hướng chữ gọn gàng, không thanh cuộn ngang */}
            <div className="max-w-[1350px] mx-auto px-4">
              <nav className="flex items-center gap-5 lg:gap-7 py-2.5 text-[13.5px] font-medium text-slate-700 overflow-x-auto no-scrollbar whitespace-nowrap">
                <Link href="/about" className="hover:text-[#0072bc] transition-colors">
                  Giới thiệu
                </Link>
                <Link href="/courses" className="hover:text-[#0072bc] transition-colors">
                  Khóa học
                </Link>
                <Link href="/tri-thuc" className="hover:text-[#0072bc] transition-colors">
                  Kho Tri Thức
                </Link>
                <Link href="/giai-sgk/toan-9-kntt" className="hover:text-[#0072bc] transition-colors">
                  Giải SGK
                </Link>
                <Link href="/tong-quan" className="hover:text-[#0072bc] transition-colors">
                  Kho đề &amp; Tin tức
                </Link>
                <Link href="/practice" className="hover:text-[#0072bc] transition-colors">
                  Phòng luyện
                </Link>
                <Link href="/teachers" className="hover:text-[#0072bc] transition-colors">
                  Giáo viên
                </Link>
                <Link
                  href="/ichat"
                  className="hover:text-[#0072bc] transition-colors font-semibold text-[#0072bc]"
                >
                  iChat - Hỏi đáp với AI
                </Link>
                <Link href="/live-class" className="hover:text-[#0072bc] transition-colors">
                  Lớp Live
                </Link>
                <Link
                  href="/apps-new"
                  className="hover:text-[#0072bc] transition-colors font-semibold text-slate-900"
                >
                  Apps &amp; Schooli OS
                </Link>
                <Link href="/calculator" className="hover:text-[#0072bc] transition-colors">
                  Máy tính huy-990
                </Link>
                <Link href="/guide" className="hover:text-[#0072bc] transition-colors">
                  Hướng dẫn
                </Link>
              </nav>
            </div>
          </header>
        </AppChromeGuard>

        {/* NỘI DUNG TỪNG TRANG */}
        <main className="flex-1">{children}</main>

        {/* CHÂN TRANG (FOOTER) — TỰ ẨN TRONG IFRAME HOẶC KHI MỞ TỪ APP PWA */}
        <AppChromeGuard>
          <Footer />
        </AppChromeGuard>
      </body>
    </html>
  );
}