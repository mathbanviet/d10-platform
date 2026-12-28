import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Calculator, CheckCircle2, Lightbulb } from "lucide-react";
import RelatedSeoLinks from "../../../components/seo/RelatedSeoLinks";
import SeoFaqSection from "../../../components/seo/SeoFaqSection";
import { getAllCasGuides, getCasGuideBySlug } from "../../../lib/casGuides";
import { SITE_BASE_URL } from "../../../lib/quantumMesh";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return getAllCasGuides().map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const guide = getCasGuideBySlug(slug);
  if (!guide) {
    return { title: "Không tìm thấy hướng dẫn bấm máy | Điểm 10⁺ Online" };
  }

  const url = `${SITE_BASE_URL}/huong-dan-cas/${guide.slug}`;
  const title = `${guide.title} trên huy-990 PRO | Điểm 10⁺ Online`;
  return {
    title,
    description: guide.summary,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: guide.summary,
      url,
      type: "article",
    },
  };
}

export default async function CasGuideDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const guide = getCasGuideBySlug(slug);
  if (!guide) notFound();

  const url = `${SITE_BASE_URL}/huong-dan-cas/${guide.slug}`;

  const breadcrumbJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Trang chủ", item: SITE_BASE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Hướng dẫn bấm máy CAS",
        item: `${SITE_BASE_URL}/huong-dan-cas`,
      },
      { "@type": "ListItem", position: 3, name: guide.shortTitle, item: url },
    ],
  });

  const howToJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: guide.title,
    description: guide.summary,
    step: guide.keySequence.map((text, idx) => ({
      "@type": "HowToStep",
      position: idx + 1,
      text,
    })),
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: howToJsonLd }}
      />
      <div className="min-h-screen bg-[#f5f7fa] pb-16">
        <div className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-[1160px] flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs font-bold text-slate-600">
            <div className="flex items-center gap-2">
              <Link href="/" className="hover:text-[#004d95]">
                Trang chủ
              </Link>
              <span>/</span>
              <Link href="/huong-dan-cas" className="hover:text-[#004d95]">
                Hướng dẫn bấm máy CAS
              </Link>
              <span>/</span>
              <span className="text-slate-900">{guide.shortTitle}</span>
            </div>
            <Link
              href="/huong-dan-cas"
              className="inline-flex items-center gap-1 text-[#004d95] hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Tất cả hướng dẫn</span>
            </Link>
          </div>
        </div>

        <div className="mx-auto max-w-[1160px] px-4 pt-6 space-y-6">
          <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-2xs space-y-6">
            <div className="space-y-2.5 border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
                <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[#004d95]">
                  Chế độ {guide.modeCode}: {guide.modeLabel}
                </span>
                <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-amber-800">
                  {guide.subject} • Lớp {guide.grades.join(", ")}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                {guide.title}
              </h1>
              <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                {guide.summary}
              </p>
            </div>

            {/* Ví dụ minh họa */}
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wide text-[#004d95]">
                Ví dụ minh họa chuẩn SGK
              </div>
              <p className="text-sm sm:text-[15px] font-bold text-slate-900">
                {guide.exampleProblem}
              </p>
            </div>

            {/* Các bước bấm phím */}
            <div className="space-y-3">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                Thứ tự bấm phím chi tiết trên huy-990 PRO / 880BTG
              </h2>
              <ol className="space-y-2.5">
                {guide.keySequence.map((step, idx) => (
                  <li
                    key={step}
                    className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-sm sm:text-[15px] text-slate-800"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#004d95] text-xs font-extrabold text-white">
                      {idx + 1}
                    </span>
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Kết quả */}
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 flex items-start gap-2.5">
              <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="text-xs font-extrabold uppercase text-emerald-800">
                  Kết quả đối chiếu
                </div>
                <p className="text-sm sm:text-[15px] font-bold text-slate-900">
                  {guide.exampleResult}
                </p>
              </div>
            </div>

            {/* Lưu ý tránh sai sót */}
            {guide.tips.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase text-amber-800">
                  <Lightbulb className="h-4 w-4" />
                  <span>Mẹo tránh mất điểm khi bấm máy</span>
                </div>
                <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                  {guide.tips.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Khung thực hành trực tiếp huy-990 PRO (lazy iframe) */}
            <div className="rounded-2xl border border-slate-200 bg-slate-900 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-white">
                <div className="flex items-center gap-2 text-sm font-extrabold">
                  <Calculator className="h-4 w-4 text-amber-300" />
                  <span>Thực hành trực tiếp trên máy tính huy-990 PRO</span>
                </div>
                <div className="flex items-center gap-2">
                  {guide.relatedSgkBookSlug && guide.relatedSgkLessonSlug && (
                    <Link
                      href={`/giai-sgk/${guide.relatedSgkBookSlug}/${guide.relatedSgkLessonSlug}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-bold text-white transition"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Xem bài giải SGK liên quan</span>
                    </Link>
                  )}
                  <Link
                    href="/calculator"
                    className="rounded-lg bg-amber-400 hover:bg-amber-300 px-3 py-1.5 text-xs font-extrabold text-slate-950 transition"
                  >
                    Mở toàn màn hình
                  </Link>
                </div>
              </div>
              <iframe
                src="/calculator?embed=1"
                title={`Máy tính huy-990 PRO - ${guide.shortTitle}`}
                loading="lazy"
                className="w-full h-[640px] rounded-xl border border-slate-700 bg-white"
              />
            </div>
          </article>

          <SeoFaqSection
            title={`Câu hỏi thường gặp về ${guide.shortTitle}`}
            faqs={guide.faqs}
          />

          <RelatedSeoLinks
            currentSlug={guide.slug}
            grade={guide.grades[0]}
            topicTags={guide.topicTags}
            bookSlug={guide.relatedSgkBookSlug}
            bookTitle={
              guide.relatedSgkBookSlug === "toan-9-kntt"
                ? "Toán 9 KNTT"
                : guide.relatedSgkBookSlug === "toan-11-kntt"
                  ? "Toán 11 KNTT"
                  : guide.relatedSgkBookSlug === "toan-12-kntt"
                    ? "Toán 12 KNTT"
                    : undefined
            }
          />
        </div>
      </div>
    </>
  );
}
