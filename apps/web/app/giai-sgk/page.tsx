import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Calculator, CheckCircle2, MessageSquare } from "lucide-react";
import PageBanner from "../../components/PageBanner";
import { SITE_BASE_URL } from "../../lib/quantumMesh";
import { getAllSgkBooks, getSgkLessonsForBook } from "../../lib/sgkStore";

export const metadata: Metadata = {
  title: "Giải Bài Tập SGK Kết Nối Tri Thức (Lớp 6–12) | Điểm 10⁺ Online",
  description:
    "Tra cứu lời giải chi tiết từng hoạt động, luyện tập, vận dụng và bài tập SGK Kết nối tri thức (Lớp 6–12) chuẩn KaTeX, sạch quảng cáo, kèm máy tính huy-990 PRO và Gia sư AI iChat.",
  alternates: {
    canonical: `${SITE_BASE_URL}/giai-sgk`,
  },
};

export default function GiaiSgkHubPage() {
  const books = getAllSgkBooks();
  const GRADE_BAR = [6, 7, 8, 9, 10, 11, 12];

  return (
    <div className="min-h-screen bg-[#f5f7fa] pb-16">
      {/* Thanh chọn Lớp 6 -> 12 đồng bộ với trang chi tiết từng bộ sách */}
      <div className="border-b border-[#005a9e] bg-[#004d95] text-white">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3 px-4 py-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 whitespace-nowrap text-xs font-bold">
            <Link
              href="/giai-sgk"
              className="rounded-md bg-[#f59e0b] px-2.5 py-1 text-slate-950 font-extrabold transition"
            >
              Giải SGK KNTT
            </Link>
            {GRADE_BAR.map((g) => (
              <Link
                key={g}
                href={
                  g === 9
                    ? "/giai-sgk/toan-9-kntt"
                    : g === 11
                      ? "/giai-sgk/toan-11-kntt"
                      : g === 12
                        ? "/giai-sgk/toan-12-kntt"
                        : `/giai-sgk?grade=${g}`
                }
                className="rounded-md px-2.5 py-1 text-sky-100 hover:bg-white/15 transition"
              >
                Lớp {g}
              </Link>
            ))}
            <Link
              href="/tong-quan"
              className="rounded-md px-2.5 py-1 text-amber-200 hover:bg-white/15 transition"
            >
              Đề thi &amp; Lời giải
            </Link>
          </div>

          <Link
            href="/calculator"
            className="hidden sm:inline-flex items-center gap-1.5 rounded-md bg-white/15 hover:bg-white/25 px-2.5 py-1 text-xs font-bold text-white whitespace-nowrap"
          >
            <Calculator className="h-3.5 w-3.5 text-amber-300" />
            <span>huy-990 PRO</span>
          </Link>
        </div>
      </div>

      <PageBanner
        eyebrow="Hệ thống Giải SGK 3 Tầng • Sạch 100% Quảng Cáo"
        title="Giải Bài Tập SGK Kết Nối Tri Thức (Chi Tiết Từng Trang)"
        description="Tra cứu siêu tốc theo Chương → Bài học → Từng Hoạt động, Luyện tập, Vận dụng & Bài tập SGK. Hiển thị công thức KaTeX chuẩn sách in, tích hợp máy tính huy-990 PRO và thưởng CP – KC – Vàng – Bạc – Xu."
        breadcrumbs={[
          { label: "Trang chủ", href: "/" },
          { label: "Giải SGK KNTT" },
        ]}
        actions={
          <>
            <Link
              href="/tong-quan"
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs md:text-sm px-4 py-2.5 transition"
            >
              <BookOpen className="w-4 h-4" />
              <span>Kho Đề Thi &amp; Lời Giải</span>
            </Link>
            <Link
              href="/calculator"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-xs md:text-sm px-4 py-2.5 transition"
            >
              <Calculator className="w-4 h-4" />
              <span>Máy tính huy-990 PRO</span>
            </Link>
            <Link
              href="/ichat"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-xs md:text-sm px-4 py-2.5 transition"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Hỏi iChat AI</span>
            </Link>
          </>
        }
      />

      <div className="mx-auto max-w-[1350px] px-4 pt-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {books.map((book) => {
            const lessons = getSgkLessonsForBook(book.slug);
            const totalItems = lessons.reduce((acc, l) => acc + l.items.length, 0);
            const totalChapters = book.chapters.length;
            const totalLessonRefs = book.chapters.reduce(
              (acc, ch) => acc + ch.lessons.length,
              0
            );

            return (
              <Link
                key={book.slug}
                href={`/giai-sgk/${book.slug}`}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs hover:border-[#0072bc] hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 font-bold text-[#004d95]">
                      {book.subject} • Lớp {book.grade}
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {totalItems} bài đã giải
                    </span>
                  </div>

                  <h2 className="text-lg font-extrabold text-slate-900 group-hover:text-[#004d95] transition">
                    {book.title}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {book.description}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="text-slate-500 font-medium">
                    {totalChapters} Chương • {totalLessonRefs} Bài học
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[#0072bc] group-hover:translate-x-0.5 transition">
                    <span>Mở mục lục</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </div>
  );
}
