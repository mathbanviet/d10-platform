import React from "react";
import Link from "next/link";
import { ArrowRight, BookOpen, Calculator, ClipboardCheck, MessageSquare } from "lucide-react";
import { getRelatedCasGuides, type CasGuideItem } from "../../lib/casGuides";

interface RelatedSeoLinksProps {
  currentSlug?: string;
  grade?: number;
  topicTags: string[];
  bookSlug?: string;
  bookTitle?: string;
  siblingLinks?: Array<{ href: string; label: string }>;
}

export default function RelatedSeoLinks({
  currentSlug,
  grade,
  topicTags,
  bookSlug,
  bookTitle,
  siblingLinks = [],
}: RelatedSeoLinksProps) {
  const casGuides: CasGuideItem[] = getRelatedCasGuides(
    topicTags,
    grade,
    currentSlug,
    4
  );

  return (
    <section
      aria-label="Liên kết học tập liên quan"
      className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
          Liên kết học tập &amp; Công cụ liên quan
        </h2>
        <Link
          href="/huong-dan-cas"
          className="inline-flex items-center gap-1 text-xs font-bold text-[#004d95] hover:underline"
        >
          <span>Xem tất cả hướng dẫn huy-990 PRO</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Khối 1: Hướng dẫn bấm máy tính huy-990 PRO liên quan */}
        <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-[#004d95]">
            <Calculator className="h-4 w-4" />
            <span>Bấm máy nhanh trên huy-990 PRO</span>
          </div>
          <ul className="space-y-1.5">
            {casGuides.map((g) => (
              <li key={g.slug}>
                <Link
                  href={`/huong-dan-cas/${g.slug}`}
                  className="flex items-start justify-between gap-2 rounded-lg px-2 py-1 text-sm font-semibold text-slate-800 hover:bg-white hover:text-[#004d95] transition"
                >
                  <span>{g.shortTitle}</span>
                  <span className="shrink-0 rounded bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-[#004d95]">
                    {g.modeCode}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Khối 2: Hệ sinh thái Luyện đề, Giải SGK & Gia sư AI */}
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-emerald-800">
            <BookOpen className="h-4 w-4" />
            <span>Học sâu hơn trên Điểm 10⁺ Online</span>
          </div>
          <ul className="space-y-1.5 text-sm font-semibold text-slate-800">
            {bookSlug && bookTitle && (
              <li>
                <Link
                  href={`/giai-sgk/${bookSlug}`}
                  className="flex items-center justify-between rounded-lg px-2 py-1 hover:bg-white hover:text-emerald-700 transition"
                >
                  <span>Mục lục {bookTitle}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                </Link>
              </li>
            )}
            <li>
              <Link
                href="/calculator"
                className="flex items-center justify-between rounded-lg px-2 py-1 hover:bg-white hover:text-emerald-700 transition"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Calculator className="h-3.5 w-3.5 text-[#004d95]" />
                  Mở máy tính khoa học huy-990 PRO
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            </li>
            <li>
              <Link
                href="/practice"
                className="flex items-center justify-between rounded-lg px-2 py-1 hover:bg-white hover:text-emerald-700 transition"
              >
                <span className="inline-flex items-center gap-1.5">
                  <ClipboardCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Luyện đề kiểm tra tự chấm điểm
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            </li>
            <li>
              <Link
                href="/ichat"
                className="flex items-center justify-between rounded-lg px-2 py-1 hover:bg-white hover:text-emerald-700 transition"
              >
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-amber-600" />
                  Hỏi Gia sư AI iChat giải thích thêm
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0" />
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {siblingLinks.length > 0 && (
        <div className="pt-1 space-y-2">
          <div className="text-xs font-extrabold uppercase tracking-wide text-slate-500">
            Bài học &amp; chuyên đề cùng chương
          </div>
          <div className="flex flex-wrap gap-2">
            {siblingLinks.slice(0, 6).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#004d95] hover:bg-blue-50 hover:text-[#004d95] transition"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
