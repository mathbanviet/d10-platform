import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Sparkles } from "lucide-react";
import { getAllPosts } from "../../../lib/posts";
import { SITE_BASE_URL } from "../../../lib/quantumMesh";
import {
  getAllSgkBooks,
  getSgkBookBySlug,
  getSgkLessonsForBook,
} from "../../../lib/sgkStore";
import SgkShellLayout, { type SgkSidebarExamRef } from "../SgkShellLayout";

interface PageProps {
  params: Promise<{ bookSlug: string }>;
}

export function generateStaticParams() {
  return getAllSgkBooks().map((b) => ({ bookSlug: b.slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { bookSlug } = await params;
  const book = getSgkBookBySlug(bookSlug);
  if (!book) return { title: "Không tìm thấy sách SGK | Điểm 10⁺ Online" };

  const url = `${SITE_BASE_URL}/giai-sgk/${book.slug}`;
  const title = `${book.title} (Hay, Chi Tiết) | Điểm 10⁺ Online`;
  return {
    title,
    description: book.description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description: book.description,
      url,
      type: "website",
    },
  };
}

export default async function SgkBookIndexPage({ params }: PageProps) {
  const { bookSlug } = await params;
  const book = getSgkBookBySlug(bookSlug);
  if (!book) notFound();

  const loadedLessons = getSgkLessonsForBook(book.slug);
  const readyLessonSlugs = loadedLessons.map((l) => l.lessonSlug);
  const readySet = new Set(readyLessonSlugs);
  const itemCountByLesson = new Map(
    loadedLessons.map((l) => [l.lessonSlug, l.items.length])
  );

  const recentExams: SgkSidebarExamRef[] = getAllPosts()
    .slice(0, 5)
    .map((p) => ({
      slug: p.slug,
      title: p.title,
      category: p.category,
      subject: p.subject,
      grades: p.grades,
      questionCount: p.questions.length,
    }));

  const vol1Chapters = book.chapters.filter((ch) => ch.volume === 1);
  const vol2Chapters = book.chapters.filter((ch) => ch.volume === 2);

  const breadcrumbJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Trang chủ", item: SITE_BASE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Giải SGK KNTT",
        item: `${SITE_BASE_URL}/giai-sgk`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: book.title,
        item: `${SITE_BASE_URL}/giai-sgk/${book.slug}`,
      },
    ],
  });

  const collectionJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: book.title,
    description: book.description,
    url: `${SITE_BASE_URL}/giai-sgk/${book.slug}`,
    publisher: { "@type": "Organization", name: "Điểm 10⁺ Online" },
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: collectionJsonLd }}
      />
      <SgkShellLayout
        book={book}
        readyLessonSlugs={readyLessonSlugs}
        recentExams={recentExams}
        breadcrumbs={[
          { label: "Trang chủ", href: "/" },
          { label: "Giải SGK KNTT", href: "/giai-sgk" },
          { label: book.title },
        ]}
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-2xs space-y-8">
          {/* Tiêu đề chính */}
          <div className="border-b border-slate-100 pb-4 space-y-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-0.5 text-[11px] font-bold text-emerald-800">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Chuẩn SGK {book.series} • Sạch 100% quảng cáo</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#004d95] leading-tight">
              {book.title}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {book.description}
            </p>
          </div>

          {/* TẬP 1: Bố cục 2 cột Chương giống VietJack nhưng thoáng và sạch hơn */}
          <section id="tap-1" className="scroll-mt-24 space-y-4">
            <h2 className="border-l-4 border-[#004d95] pl-3 text-lg sm:text-xl font-extrabold text-[#004d95]">
              Giải {book.subject} {book.grade} Kết nối tri thức Tập 1
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {vol1Chapters.map((ch) => (
                <div
                  key={ch.id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-2.5"
                >
                  <h3 className="text-base font-extrabold text-[#004d95] leading-snug">
                    {ch.title}
                  </h3>
                  <ul className="space-y-1.5">
                    {ch.lessons.map((lesson) => {
                      const isReady = readySet.has(lesson.slug);
                      const count = itemCountByLesson.get(lesson.slug) ?? 0;
                      return (
                        <li key={lesson.slug}>
                          <Link
                            href={`/giai-sgk/${book.slug}/${lesson.slug}`}
                            className="group flex items-start justify-between gap-2 text-[14px] font-semibold text-emerald-700 hover:text-[#004d95] hover:underline leading-snug"
                          >
                            <span>{lesson.title}</span>
                            {isReady && (
                              <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 shrink-0 no-underline">
                                <CheckCircle2 className="h-3 w-3" />
                                {count} bài
                              </span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          {/* TẬP 2 */}
          {vol2Chapters.length > 0 && (
            <section id="tap-2" className="scroll-mt-24 space-y-4 pt-2 border-t border-slate-100">
              <h2 className="border-l-4 border-[#0072bc] pl-3 text-lg sm:text-xl font-extrabold text-[#004d95]">
                Giải {book.subject} {book.grade} Kết nối tri thức Tập 2
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {vol2Chapters.map((ch) => (
                  <div
                    key={ch.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-4 space-y-2.5"
                  >
                    <h3 className="text-base font-extrabold text-[#004d95] leading-snug">
                      {ch.title}
                    </h3>
                    <ul className="space-y-1.5">
                      {ch.lessons.map((lesson) => {
                        const isReady = readySet.has(lesson.slug);
                        const count = itemCountByLesson.get(lesson.slug) ?? 0;
                        return (
                          <li key={lesson.slug}>
                            <Link
                              href={`/giai-sgk/${book.slug}/${lesson.slug}`}
                              className="group flex items-start justify-between gap-2 text-[14px] font-semibold text-emerald-700 hover:text-[#004d95] hover:underline leading-snug"
                            >
                              <span>{lesson.title}</span>
                              {isReady && (
                                <span className="mt-0.5 inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 shrink-0 no-underline">
                                  <CheckCircle2 className="h-3 w-3" />
                                  {count} bài
                                </span>
                              )}
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </SgkShellLayout>
    </>
  );
}
