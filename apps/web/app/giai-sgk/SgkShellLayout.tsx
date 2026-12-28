"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronRight,
  FileText,
  ListTree,
  MessageSquare,
  Sparkles,
  X,
} from "lucide-react";
import type { SgkBookManifest } from "../../lib/sgkStore";

export interface SgkSidebarExamRef {
  slug: string;
  title: string;
  category: string;
  subject: string;
  grades: number[];
  questionCount: number;
}

interface SgkShellLayoutProps {
  book: SgkBookManifest;
  activeLessonSlug?: string;
  readyLessonSlugs: string[];
  recentExams: SgkSidebarExamRef[];
  breadcrumbs: Array<{ label: string; href?: string }>;
  children: React.ReactNode;
}

const GRADE_BAR = [6, 7, 8, 9, 10, 11, 12];

export default function SgkShellLayout({
  book,
  activeLessonSlug,
  readyLessonSlugs,
  recentExams,
  breadcrumbs,
  children,
}: SgkShellLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);

  const readySet = new Set(readyLessonSlugs);

  const sidebarContent = (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#004d95] px-3.5 py-2.5 text-white">
        <Link
          href={`/giai-sgk/${book.slug}`}
          className="block text-sm font-extrabold leading-snug hover:text-amber-200 transition"
        >
          {book.shortTitle}
        </Link>
        <div className="mt-1 flex items-center gap-2 text-[11px] text-sky-100">
          <a href="#tap-1" className="hover:underline">
            Tập 1
          </a>
          <span>•</span>
          <a href="#tap-2" className="hover:underline">
            Tập 2
          </a>
        </div>
      </div>

      <div className="space-y-3.5 pr-1">
        {book.chapters.map((ch) => (
          <div key={ch.id} className="space-y-1">
            <div className="px-2 text-[12px] font-extrabold text-slate-900 leading-snug">
              {ch.title}
            </div>
            <ul className="space-y-0.5">
              {ch.lessons.map((lesson) => {
                const isActive = activeLessonSlug === lesson.slug;
                const isReady = readySet.has(lesson.slug);
                return (
                  <li key={lesson.slug}>
                    <Link
                      href={`/giai-sgk/${book.slug}/${lesson.slug}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className={
                        "flex items-start justify-between gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] leading-snug transition " +
                        (isActive
                          ? "bg-[#f59e0b] font-bold text-slate-950 shadow-2xs"
                          : "text-slate-700 hover:bg-blue-50 hover:text-[#004d95]")
                      }
                    >
                      <span>{lesson.title}</span>
                      {isReady && (
                        <CheckCircle2
                          className={
                            "mt-0.5 h-3.5 w-3.5 shrink-0 " +
                            (isActive ? "text-slate-950" : "text-emerald-600")
                          }
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f5f7fa] pb-16">
      {/* Thanh chọn Lớp 6 -> 12 gọn gàng chuẩn tra cứu nhanh */}
      <div className="border-b border-[#005a9e] bg-[#004d95] text-white">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-3 px-4 py-2 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 whitespace-nowrap text-xs font-bold">
            <Link
              href="/giai-sgk"
              className="rounded-md bg-white/15 px-2.5 py-1 hover:bg-white/25 transition"
            >
              Giải SGK KNTT
            </Link>
            {GRADE_BAR.map((g) => {
              const active = g === book.grade;
              return (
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
                  className={
                    "rounded-md px-2.5 py-1 transition " +
                    (active
                      ? "bg-[#f59e0b] text-slate-950 font-extrabold"
                      : "text-sky-100 hover:bg-white/15")
                  }
                >
                  Lớp {g}
                </Link>
              );
            })}
            <Link
              href="/tong-quan"
              className="rounded-md px-2.5 py-1 text-amber-200 hover:bg-white/15 transition"
            >
              Đề thi &amp; Lời giải
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setCalcOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-md bg-white/15 hover:bg-white/25 px-2.5 py-1 text-xs font-bold text-white whitespace-nowrap cursor-pointer"
          >
            <Calculator className="h-3.5 w-3.5 text-amber-300" />
            <span>huy-990 PRO</span>
          </button>
        </div>
      </div>

      {/* Thanh Breadcrumb + nút mở mục lục trên di động */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-2 px-4 py-2 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-1.5">
            {breadcrumbs.map((bc, idx) => (
              <React.Fragment key={idx}>
                {idx > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0" />}
                {bc.href ? (
                  <Link href={bc.href} className="hover:text-[#0072bc]">
                    {bc.label}
                  </Link>
                ) : (
                  <span className="font-semibold text-[#004d95] line-clamp-1">
                    {bc.label}
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="lg:hidden inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-[#004d95] shrink-0 cursor-pointer"
          >
            <ListTree className="h-3.5 w-3.5" />
            <span>Mục lục</span>
          </button>
        </div>
      </div>

      {/* BỐ CỤC 3 CỘT CHUẨN TRA CỨU SGK (Sạch 100% quảng cáo) */}
      <div className="mx-auto mt-5 grid max-w-[1380px] grid-cols-1 gap-5 px-4 lg:grid-cols-[260px_minmax(0,1fr)_290px]">
        {/* Cột trái: Cây Mục lục Chương -> Bài bám dính */}
        <aside className="hidden lg:block lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          {sidebarContent}
        </aside>

        {/* Cột giữa: Nội dung chính */}
        <main className="min-w-0">{children}</main>

        {/* Cột phải: Phòng luyện đề & Hệ sinh thái Điểm 10+ (thay thế quảng cáo rác) */}
        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          {/* Công cụ học nhanh */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#004d95]">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span>Công cụ học Toán 9</span>
            </div>
            <button
              type="button"
              onClick={() => setCalcOpen(true)}
              className="flex w-full items-center justify-between rounded-xl bg-sky-50 border border-sky-200 px-3 py-2.5 text-xs font-bold text-[#004d95] hover:bg-sky-100 transition cursor-pointer"
            >
              <span className="inline-flex items-center gap-2">
                <Calculator className="h-4 w-4" />
                <span>Mở máy tính huy-990 PRO</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <Link
              href={`/ichat?q=${encodeURIComponent(`Hỏi bài ${book.title}`)}`}
              className="flex w-full items-center justify-between rounded-xl bg-amber-50 border border-amber-200 px-3 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100 transition"
            >
              <span className="inline-flex items-center gap-2">
                <MessageSquare className="h-4 w-4" />
                <span>Hỏi Gia sư AI iChat 24/7</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/tri-thuc"
              className="flex w-full items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              <span className="inline-flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#0072bc]" />
                <span>Kho Tri Thức &amp; Sách PDF</span>
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Phòng luyện đề (tự động kéo từ /tong-quan) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                <FileText className="h-4 w-4 text-rose-600" />
                Phòng luyện đề Lớp {book.grade}
              </span>
              <Link
                href="/tong-quan"
                className="text-[11px] font-bold text-[#0072bc] hover:underline"
              >
                Xem tất cả →
              </Link>
            </div>

            {recentExams.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                Đang cập nhật thêm bộ đề kiểm tra học kỳ...
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100">
                {recentExams.map((exam) => (
                  <li key={exam.slug} className="py-2.5 first:pt-0 last:pb-0">
                    <Link
                      href={`/bai-viet/${exam.slug}`}
                      className="group block space-y-1"
                    >
                      <div className="text-xs font-bold text-slate-800 group-hover:text-[#004d95] leading-snug">
                        {exam.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                        <span className="rounded bg-blue-50 px-1.5 py-0.5 font-bold text-[#004d95]">
                          {exam.subject}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-600">
                          {exam.questionCount} câu tự luận
                        </span>
                        <span className="font-bold text-emerald-700">
                          Luyện ngay →
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Drawer Mục lục trên điện thoại */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-[9400] flex bg-black/50 lg:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="flex h-full w-[85%] max-w-[320px] flex-col bg-white p-4 shadow-2xl overflow-y-auto"
          >
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="text-sm font-extrabold text-[#004d95]">
                Mục lục SGK
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Ngăn kéo trượt Máy tính huy-990 PRO */}
      {calcOpen && (
        <div className="fixed inset-0 z-[9400] flex justify-end bg-black/40">
          <div className="flex h-full w-full max-w-[440px] flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 bg-[#004d95] px-4 py-2.5 text-white">
              <div className="flex items-center gap-2 text-sm font-bold">
                <Calculator className="h-4 w-4 text-amber-300" />
                <span>Máy tính huy-990 PRO</span>
              </div>
              <button
                type="button"
                onClick={() => setCalcOpen(false)}
                className="rounded p-1 hover:bg-white/15 cursor-pointer"
                title="Đóng máy tính"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <iframe
              src="/calculator?embed=1"
              title="Máy tính huy-990 PRO"
              className="flex-1 w-full border-0"
            />
          </div>
        </div>
      )}
    </div>
  );
}
