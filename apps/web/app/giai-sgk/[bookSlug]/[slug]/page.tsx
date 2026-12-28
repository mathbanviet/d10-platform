import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  MessageSquare,
  Sparkles,
} from "lucide-react";
import { getAllPosts } from "../../../../lib/posts";
import { SITE_BASE_URL } from "../../../../lib/quantumMesh";
import {
  getAllSgkSubPaths,
  getFlatLessonRefs,
  getSgkItemKindBadge,
  getSgkLessonsForBook,
  resolveSgkItem,
  resolveSgkLesson,
  resolveSgkTheory,
  type SgkExerciseItem,
} from "../../../../lib/sgkStore";
import RelatedSeoLinks from "../../../../components/seo/RelatedSeoLinks";
import SeoFaqSection from "../../../../components/seo/SeoFaqSection";
import SgkShellLayout, { type SgkSidebarExamRef } from "../../SgkShellLayout";
import SgkItemDetailClient from "./SgkItemDetailClient";
import SgkTheoryDetailClient from "./SgkTheoryDetailClient";

interface PageProps {
  params: Promise<{ bookSlug: string; slug: string }>;
}

export function generateStaticParams() {
  return getAllSgkSubPaths().map(({ bookSlug, slug }) => ({ bookSlug, slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { bookSlug, slug } = await params;

  const theoryCtx = resolveSgkTheory(bookSlug, slug);
  if (theoryCtx) {
    const url = `${SITE_BASE_URL}/giai-sgk/${bookSlug}/${slug}`;
    const title = `${theoryCtx.theory.title} (Tập ${theoryCtx.lesson.volume}) | Điểm 10⁺ Online`;
    const description = `${theoryCtx.theory.summary} — Tóm tắt đầy đủ khái niệm, định lí, quy tắc, ví dụ minh họa và trắc nghiệm củng cố chuẩn SGK Kết nối tri thức.`;
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: { title, description, url, type: "article" },
    };
  }

  const itemCtx = resolveSgkItem(bookSlug, slug);
  if (itemCtx) {
    const url = `${SITE_BASE_URL}/giai-sgk/${bookSlug}/${slug}`;
    const pageStr = itemCtx.item.pageLabel ?? `trang ${itemCtx.item.page}`;
    const title = `Giải ${itemCtx.item.label} ${pageStr} ${itemCtx.book.subject} ${itemCtx.book.grade} Tập ${itemCtx.lesson.volume} Kết nối tri thức | Điểm 10⁺ Online`;
    const description = `Lời giải chi tiết ${itemCtx.item.label} ${pageStr} ${itemCtx.book.subject} ${itemCtx.book.grade} Tập ${itemCtx.lesson.volume} Kết nối tri thức: ${itemCtx.item.excerpt} — Kèm máy tính huy-990 PRO và Gia sư AI iChat.`;
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: { title, description, url, type: "article" },
    };
  }

  const lessonCtx = resolveSgkLesson(bookSlug, slug);
  if (lessonCtx) {
    const url = `${SITE_BASE_URL}/giai-sgk/${bookSlug}/${slug}`;
    const baseTitle =
      lessonCtx.lesson?.seoTitle ??
      `Giải ${lessonCtx.lessonRef.title} (${lessonCtx.book.shortTitle})`;
    const title = `${baseTitle} | Điểm 10⁺ Online`;
    const description =
      lessonCtx.lesson?.summary ??
      `Lời giải chi tiết ${lessonCtx.lessonRef.title} thuộc ${lessonCtx.book.title} chuẩn SGK Kết nối tri thức.`;
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: { title, description, url, type: "article" },
    };
  }

  return { title: "Không tìm thấy bài học | Điểm 10⁺ Online" };
}

export default async function SgkSubPage({ params }: PageProps) {
  const { bookSlug, slug } = await params;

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

  // =========================================================================
  // TRƯỜNG HỢP 0 (TẦNG 3 — LÝ THUYẾT): TRANG LÝ THUYẾT TRỌNG TÂM CỦA BÀI HỌC
  // =========================================================================
  const theoryCtx = resolveSgkTheory(bookSlug, slug);
  if (theoryCtx) {
    const { book, lesson, theory } = theoryCtx;
    const readyLessonSlugs = getSgkLessonsForBook(book.slug).map(
      (l) => l.lessonSlug
    );
    const flatLessons = getFlatLessonRefs(book);
    const curLessonIdx = flatLessons.findIndex(
      (l) => l.slug === lesson.lessonSlug
    );
    const nextLessons =
      curLessonIdx >= 0
        ? flatLessons.slice(curLessonIdx + 1, curLessonIdx + 5)
        : [];

    const breadcrumbJsonLd = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Trang chủ", item: SITE_BASE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: book.shortTitle,
          item: `${SITE_BASE_URL}/giai-sgk/${book.slug}`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: lesson.title,
          item: `${SITE_BASE_URL}/giai-sgk/${book.slug}/${lesson.lessonSlug}`,
        },
        {
          "@type": "ListItem",
          position: 4,
          name: theory.title,
          item: `${SITE_BASE_URL}/giai-sgk/${book.slug}/${theory.slug}`,
        },
      ],
    });

    const theoryArticleJsonLd = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: theory.title,
      description: theory.summary,
      dateModified: lesson.updatedAt,
      author: { "@type": "Organization", name: "Điểm 10⁺ Online" },
      publisher: { "@type": "Organization", name: "Điểm 10⁺ Online" },
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": `${SITE_BASE_URL}/giai-sgk/${book.slug}/${theory.slug}`,
      },
    });

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: theoryArticleJsonLd }}
        />
        <SgkShellLayout
          book={book}
          activeLessonSlug={lesson.lessonSlug}
          readyLessonSlugs={readyLessonSlugs}
          recentExams={recentExams}
          breadcrumbs={[
            { label: "Trang chủ", href: "/" },
            { label: book.shortTitle, href: `/giai-sgk/${book.slug}` },
            {
              label: lesson.title,
              href: `/giai-sgk/${book.slug}/${lesson.lessonSlug}`,
            },
            { label: "Lý thuyết" },
          ]}
        >
          <div className="space-y-6">
            <SgkTheoryDetailClient
              book={book}
              lesson={lesson}
              theory={theory}
              nextLessons={nextLessons}
            />
            <RelatedSeoLinks
              grade={book.grade}
              topicTags={[book.slug, lesson.chapterId, lesson.lessonSlug]}
              bookSlug={book.slug}
              bookTitle={book.shortTitle}
              siblingLinks={nextLessons.map((l) => ({
                href: `/giai-sgk/${book.slug}/${l.slug}`,
                label: l.title,
              }))}
            />
          </div>
        </SgkShellLayout>
      </>
    );
  }

  // =========================================================================
  // TRƯỜNG HỢP 1 (TẦNG 3): TRANG CHI TIẾT TỪNG BÀI TẬP / HOẠT ĐỘNG SGK
  // =========================================================================
  const itemCtx = resolveSgkItem(bookSlug, slug);
  if (itemCtx) {
    const { book, lesson, item, prevItem, nextItem, prevLesson, nextLesson } =
      itemCtx;
    const readyLessonSlugs = getSgkLessonsForBook(book.slug).map(
      (l) => l.lessonSlug
    );
    const flatLessons = getFlatLessonRefs(book);
    const curLessonIdx = flatLessons.findIndex(
      (l) => l.slug === lesson.lessonSlug
    );
    const nextLessons =
      curLessonIdx >= 0
        ? flatLessons.slice(curLessonIdx + 1, curLessonIdx + 6)
        : [];

    const prevHref = prevItem
      ? `/giai-sgk/${book.slug}/${prevItem.slug}`
      : prevLesson
        ? `/giai-sgk/${book.slug}/${prevLesson.slug}`
        : `/giai-sgk/${book.slug}/${lesson.lessonSlug}`;
    const prevLabel = prevItem?.label ?? prevLesson?.title ?? lesson.title;

    const nextHref = nextItem
      ? `/giai-sgk/${book.slug}/${nextItem.slug}`
      : nextLesson
        ? `/giai-sgk/${book.slug}/${nextLesson.slug}`
        : null;
    const nextLabel = nextItem?.label ?? nextLesson?.title ?? null;

    const breadcrumbJsonLd = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Trang chủ", item: SITE_BASE_URL },
        {
          "@type": "ListItem",
          position: 2,
          name: book.shortTitle,
          item: `${SITE_BASE_URL}/giai-sgk/${book.slug}`,
        },
        {
          "@type": "ListItem",
          position: 3,
          name: lesson.title,
          item: `${SITE_BASE_URL}/giai-sgk/${book.slug}/${lesson.lessonSlug}`,
        },
        {
          "@type": "ListItem",
          position: 4,
          name: item.label,
          item: `${SITE_BASE_URL}/giai-sgk/${book.slug}/${item.slug}`,
        },
      ],
    });

    const itemPageStr = item.pageLabel ?? `trang ${item.page}`;
    const itemArticleJsonLd = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: `Giải ${item.label} ${itemPageStr} ${book.subject} ${book.grade} Tập ${lesson.volume} Kết nối tri thức`,
      description: item.excerpt,
      dateModified: lesson.updatedAt,
      author: { "@type": "Organization", name: "Điểm 10⁺ Online" },
      publisher: { "@type": "Organization", name: "Điểm 10⁺ Online" },
      mainEntityOfPage: {
        "@type": "WebPage",
        "@id": `${SITE_BASE_URL}/giai-sgk/${book.slug}/${item.slug}`,
      },
    });

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: itemArticleJsonLd }}
        />
        <SgkShellLayout
          book={book}
          activeLessonSlug={lesson.lessonSlug}
          readyLessonSlugs={readyLessonSlugs}
          recentExams={recentExams}
          breadcrumbs={[
            { label: "Trang chủ", href: "/" },
            { label: book.shortTitle, href: `/giai-sgk/${book.slug}` },
            {
              label: lesson.title,
              href: `/giai-sgk/${book.slug}/${lesson.lessonSlug}`,
            },
            { label: item.label },
          ]}
        >
          <div className="space-y-6">
            <SgkItemDetailClient
              book={book}
              lesson={lesson}
              item={item}
              prevHref={prevHref}
              prevLabel={prevLabel}
              nextHref={nextHref}
              nextLabel={nextLabel}
              siblingItems={lesson.items}
              nextLessons={nextLessons}
            />
            <SeoFaqSection
              title={`Câu hỏi thường gặp về ${item.label} (${book.shortTitle})`}
              faqs={[
                {
                  question: `${item.label} (${item.pageLabel ?? `trang ${item.page}`}) thuộc bài học nào của ${book.shortTitle}?`,
                  answer: `${item.label} nằm trong ${lesson.title} (Tập ${lesson.volume}, SGK ${book.subject} ${book.grade} Kết nối tri thức). Bạn có thể xem lại toàn bộ lý thuyết trọng tâm và các bài tập cùng bài học ngay trong mục lục bên trái.`,
                },
                {
                  question: `Có thể dùng máy tính huy-990 PRO để kiểm tra lại kết quả ${item.label} không?`,
                  answer: `Có. Bạn bấm nút huy-990 PRO ngay trên thanh công cụ để kiểm tra nhanh phép tính, phương trình, đạo hàm, tích phân hoặc thống kê mà không cần rời khỏi trang bài giải.`,
                },
                {
                  question: `Nếu chưa hiểu một bước trong lời giải ${item.label} thì hỏi ở đâu?`,
                  answer: `Bạn có thể bấm nút Hỏi iChat AI ngay cuối bài để Gia sư AI giải thích chi tiết từng bước biến đổi theo đúng kiến thức SGK Kết nối tri thức.`,
                },
              ]}
            />
            <RelatedSeoLinks
              grade={book.grade}
              topicTags={[book.slug, lesson.chapterId, lesson.lessonSlug, item.slug]}
              bookSlug={book.slug}
              bookTitle={book.shortTitle}
              siblingLinks={lesson.items
                .filter((sib) => sib.slug !== item.slug)
                .slice(0, 6)
                .map((sib) => ({
                  href: `/giai-sgk/${book.slug}/${sib.slug}`,
                  label: `${sib.label} (tr.${sib.page})`,
                }))}
            />
          </div>
        </SgkShellLayout>
      </>
    );
  }

  // =========================================================================
  // TRƯỜNG HỢP 2 (TẦNG 2): TRANG TỔNG HỢP BÀI HỌC GOM THEO MỤC & TRANG SGK
  // =========================================================================
  const lessonCtx = resolveSgkLesson(bookSlug, slug);
  if (!lessonCtx) notFound();

  const { book, lessonRef, chapter, lesson, prevLesson, nextLesson } = lessonCtx;
  const readyLessonSlugs = getSgkLessonsForBook(book.slug).map(
    (l) => l.lessonSlug
  );

  // Gom nhóm các câu hỏi theo (sectionTitle -> page) đúng cấu trúc SGK & VietJack
  const groupedSections: Array<{
    sectionTitle: string;
    pages: Array<{ pageKey: string; items: SgkExerciseItem[] }>;
  }> = [];

  if (lesson) {
    for (const it of lesson.items) {
      let sec = groupedSections.find((s) => s.sectionTitle === it.sectionTitle);
      if (!sec) {
        sec = { sectionTitle: it.sectionTitle, pages: [] };
        groupedSections.push(sec);
      }
      const pKey = it.pageLabel ?? `trang ${it.page}`;
      let pg = sec.pages.find((p) => p.pageKey === pKey);
      if (!pg) {
        pg = { pageKey: pKey, items: [] };
        sec.pages.push(pg);
      }
      pg.items.push(it);
    }
  }

  const breadcrumbJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Trang chủ", item: SITE_BASE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: book.shortTitle,
        item: `${SITE_BASE_URL}/giai-sgk/${book.slug}`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: lessonRef.title,
        item: `${SITE_BASE_URL}/giai-sgk/${book.slug}/${lessonRef.slug}`,
      },
    ],
  });

  const lessonArticleJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Article",
    headline: lesson?.seoTitle ?? `${lessonRef.title} (${book.shortTitle})`,
    description:
      lesson?.summary ??
      `Lời giải chi tiết ${lessonRef.title} thuộc ${book.title}.`,
    dateModified: lesson?.updatedAt ?? book.updatedAt,
    author: { "@type": "Organization", name: "Điểm 10⁺ Online" },
    publisher: { "@type": "Organization", name: "Điểm 10⁺ Online" },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${SITE_BASE_URL}/giai-sgk/${book.slug}/${lessonRef.slug}`,
    },
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: lessonArticleJsonLd }}
      />
      <SgkShellLayout
        book={book}
        activeLessonSlug={lessonRef.slug}
        readyLessonSlugs={readyLessonSlugs}
        recentExams={recentExams}
        breadcrumbs={[
          { label: "Trang chủ", href: "/" },
          { label: book.shortTitle, href: `/giai-sgk/${book.slug}` },
          { label: lessonRef.title },
        ]}
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-2xs space-y-6">
          {/* Nút Bài trước / Bài sau */}
          <div className="flex items-center justify-between gap-3">
            {prevLesson ? (
              <Link
                href={`/giai-sgk/${book.slug}/${prevLesson.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Bài trước</span>
              </Link>
            ) : (
              <Link
                href={`/giai-sgk/${book.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-xs font-bold text-slate-700 hover:border-[#0072bc] hover:text-[#004d95]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Mục lục sách</span>
              </Link>
            )}

            {nextLesson ? (
              <Link
                href={`/giai-sgk/${book.slug}/${nextLesson.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white transition"
              >
                <span>Bài sau</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span />
            )}
          </div>

          {/* Tiêu đề Bài học */}
          <div className="border-b border-slate-100 pb-4 space-y-2">
            {chapter && (
              <div className="text-xs font-bold text-[#0072bc]">
                {chapter.title} • Tập {chapter.volume}
              </div>
            )}
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#004d95] leading-snug">
              {lesson?.seoTitle ?? `${book.shortTitle} — ${lessonRef.title}`}
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lesson?.summary ??
                `Hệ thống hướng dẫn giải chi tiết ${lessonRef.title} chuẩn sách giáo khoa ${book.series}.`}
            </p>
          </div>

          {/* Nội dung danh sách bài tập theo từng trang SGK */}
          {!lesson ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                <Sparkles className="h-3.5 w-3.5" />
                <span>Đang biên soạn lời giải chi tiết cho bài này</span>
              </div>
              <p className="text-sm text-slate-600 max-w-lg mx-auto">
                Trong lúc đội ngũ giáo viên hoàn thiện lời giải từng trang, bạn có thể hỏi ngay <strong>Gia sư AI iChat</strong> để giải tức thì bất kỳ bài tập nào trong <strong>{lessonRef.title}</strong>!
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <Link
                  href={`/ichat?q=${encodeURIComponent(
                    `Hướng dẫn giải chi tiết ${lessonRef.title} (${book.title})`
                  )}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#004d95] hover:bg-[#003b73] px-4 py-2 text-xs font-bold text-white transition"
                >
                  <MessageSquare className="h-4 w-4" />
                  <span>Hỏi Gia sư AI iChat ngay</span>
                </Link>
                <Link
                  href={`/giai-sgk/${book.slug}/bai-1-khai-niem-phuong-trinh-va-he-hai-phuong-trinh-bac-nhat-hai-an`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 transition"
                >
                  <BookOpen className="h-4 w-4" />
                  <span>Xem mẫu Bài 1 đã hoàn thiện (12 bài)</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-7">
              {/* Thẻ Lý thuyết trọng tâm nổi bật ngay đầu trang Bài học (giống Loigiaihay) */}
              {lesson.theory && (
                <div className="rounded-xl border-2 border-[#0072bc]/35 bg-[#eaf3fb]/70 p-4 sm:p-5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link
                      href={`/giai-sgk/${book.slug}/${lesson.theory.slug}`}
                      className="inline-flex items-center gap-2 text-base font-extrabold text-[#004d95] hover:underline"
                    >
                      <BookOpen className="h-4 w-4 shrink-0" />
                      <span>{lesson.theory.title}</span>
                    </Link>
                    <span className="rounded-full bg-[#004d95] px-2.5 py-0.5 text-[10px] font-bold text-white">
                      Lý thuyết trọng tâm
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">
                    {lesson.theory.summary}
                  </p>
                  <div className="flex justify-end">
                    <Link
                      href={`/giai-sgk/${book.slug}/${lesson.theory.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-bold italic text-[#004d95] hover:underline"
                    >
                      <span>Xem chi tiết lý thuyết</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              )}

              {groupedSections.map((sec) => (
                <section key={sec.sectionTitle} className="space-y-4">
                  <h2 className="text-lg font-extrabold text-slate-900 border-b border-slate-100 pb-1.5">
                    {sec.sectionTitle}
                  </h2>

                  {sec.pages.map((pg) => (
                    <div key={pg.pageKey} className="space-y-3">
                      <h3 className="text-sm font-extrabold text-[#004d95]">
                        Giải {book.subject} {book.grade} {pg.pageKey}
                      </h3>
                      <div className="space-y-3">
                        {pg.items.map((it) => {
                          const badge = getSgkItemKindBadge(it.kind);
                          return (
                            <div
                              key={it.slug}
                              className="rounded-xl border border-slate-200/80 bg-slate-50/40 hover:border-[#0072bc] hover:bg-white p-4 transition space-y-2"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <Link
                                  href={`/giai-sgk/${book.slug}/${it.slug}`}
                                  className="text-[15px] font-extrabold text-emerald-700 hover:text-[#004d95] hover:underline"
                                >
                                  {it.label}
                                </Link>
                                <div className="flex items-center gap-1.5">
                                  {(it.diagramId || it.solutionDiagramId) && (
                                    <span className="rounded-full border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-[#004d95]">
                                      Có hình vẽ
                                    </span>
                                  )}
                                  <span
                                    className={
                                      "rounded-full border px-2 py-0.5 text-[10px] font-bold " +
                                      badge.className
                                    }
                                  >
                                    {badge.label}
                                  </span>
                                </div>
                              </div>
                              <p className="text-sm text-slate-600 leading-relaxed">
                                {it.excerpt}
                              </p>
                              <div className="flex justify-end">
                                <Link
                                  href={`/giai-sgk/${book.slug}/${it.slug}`}
                                  className="inline-flex items-center gap-1 text-xs font-bold italic text-[#004d95] hover:underline"
                                >
                                  <span>Xem lời giải</span>
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </section>
              ))}
            </div>
          )}
        </div>

        <div className="mt-6">
          <RelatedSeoLinks
            grade={book.grade}
            topicTags={[book.slug, chapter?.id ?? "", lessonRef.slug]}
            bookSlug={book.slug}
            bookTitle={book.shortTitle}
            siblingLinks={(chapter?.lessons ?? [])
              .filter((l) => l.slug !== lessonRef.slug)
              .slice(0, 6)
              .map((l) => ({
                href: `/giai-sgk/${book.slug}/${l.slug}`,
                label: l.title,
              }))}
          />
        </div>
      </SgkShellLayout>
    </>
  );
}
