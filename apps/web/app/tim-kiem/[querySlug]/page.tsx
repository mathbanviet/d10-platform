import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Calculator, FileText, Search } from "lucide-react";
import { getAllCasGuides } from "../../../lib/casGuides";
import { getAllPosts } from "../../../lib/posts";
import { QUANTUM_MESH_NODES, SITE_BASE_URL } from "../../../lib/quantumMesh";
import { getAllSgkBooks, getSgkLessonsForBook } from "../../../lib/sgkStore";

interface PageProps {
  params: Promise<{ querySlug: string }>;
}

interface SearchHit {
  href: string;
  title: string;
  snippet: string;
  badge: string;
  kind: "sgk" | "cas" | "knowledge" | "post";
}

function normalizeVi(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeSlugToQuery(slug: string): string {
  try {
    return decodeURIComponent(slug).replace(/-/g, " ").replace(/\s+/g, " ").trim();
  } catch {
    return slug.replace(/-/g, " ").trim();
  }
}

function searchAllKnowledge(rawQuery: string): SearchHit[] {
  const normQuery = normalizeVi(rawQuery);
  if (!normQuery || normQuery.length < 2) return [];
  const tokens = normQuery.split(" ").filter((t) => t.length >= 2);
  if (!tokens.length) return [];

  const matches = (haystack: string): number => {
    const norm = normalizeVi(haystack);
    let score = 0;
    if (norm.includes(normQuery)) score += 6;
    for (const tok of tokens) {
      if (norm.includes(tok)) score += 2;
    }
    return score;
  };

  const hits: Array<{ hit: SearchHit; score: number }> = [];

  for (const guide of getAllCasGuides()) {
    const sc = matches(
      `${guide.title} ${guide.shortTitle} ${guide.summary} ${guide.topicTags.join(" ")}`
    );
    if (sc >= tokens.length * 2) {
      hits.push({
        score: sc + 2,
        hit: {
          href: `/huong-dan-cas/${guide.slug}`,
          title: guide.title,
          snippet: guide.summary,
          badge: `Bấm máy ${guide.modeCode}`,
          kind: "cas",
        },
      });
    }
  }

  for (const book of getAllSgkBooks()) {
    for (const lesson of getSgkLessonsForBook(book.slug)) {
      const lessonSc = matches(`${lesson.title} ${lesson.summary} ${book.shortTitle}`);
      if (lessonSc >= tokens.length * 2) {
        hits.push({
          score: lessonSc + 1,
          hit: {
            href: `/giai-sgk/${book.slug}/${lesson.lessonSlug}`,
            title: `${lesson.title} (${book.shortTitle})`,
            snippet: lesson.summary,
            badge: book.shortTitle,
            kind: "sgk",
          },
        });
      }
      for (const item of lesson.items) {
        const itSc = matches(`${item.label} ${item.excerpt} ${lesson.title} ${book.shortTitle}`);
        if (itSc >= tokens.length * 2) {
          hits.push({
            score: itSc,
            hit: {
              href: `/giai-sgk/${book.slug}/${item.slug}`,
              title: `Giải ${item.label} trang ${item.page} ${book.shortTitle}`,
              snippet: item.excerpt,
              badge: `${book.shortTitle} • tr.${item.page}`,
              kind: "sgk",
            },
          });
        }
      }
    }
  }

  for (const node of QUANTUM_MESH_NODES) {
    const sc = matches(`${node.title} ${node.summary} ${node.subject}`);
    if (sc >= tokens.length * 2) {
      hits.push({
        score: sc,
        hit: {
          href: `/tri-thuc/${node.id}`,
          title: node.title,
          snippet: node.summary,
          badge: `Tri thức • ${node.subject}`,
          kind: "knowledge",
        },
      });
    }
  }

  for (const post of getAllPosts()) {
    const sc = matches(`${post.title} ${post.sapo} ${post.category}`);
    if (sc >= tokens.length * 2) {
      hits.push({
        score: sc,
        hit: {
          href: `/bai-viet/${post.slug}`,
          title: post.title,
          snippet: post.sapo,
          badge: post.category,
          kind: "post",
        },
      });
    }
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, 24).map((h) => h.hit);
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { querySlug } = await params;
  const queryText = decodeSlugToQuery(querySlug);
  const results = searchAllKnowledge(queryText);

  // Bộ lọc chống Thin Content: chỉ cho Google Index khi có từ 3 kết quả chất lượng trở lên
  const isHighQuality = results.length >= 3 && queryText.length >= 3;
  const canonicalUrl = `${SITE_BASE_URL}/tim-kiem/${encodeURIComponent(querySlug)}`;

  return {
    title: `Tổng hợp tài liệu & lời giải "${queryText}" | Điểm 10⁺ Online`,
    description: `Tìm thấy ${results.length} bài giải SGK Kết nối tri thức, hướng dẫn bấm máy huy-990 PRO và tài liệu liên quan đến "${queryText}".`,
    robots: {
      index: isHighQuality,
      follow: true,
    },
    alternates: {
      canonical: canonicalUrl,
    },
  };
}

export default async function SearchLandingPage({ params }: PageProps) {
  const { querySlug } = await params;
  const queryText = decodeSlugToQuery(querySlug);
  const results = searchAllKnowledge(queryText);

  return (
    <div className="min-h-screen bg-[#f5f7fa] pb-16">
      <div className="border-b border-[#005a9e] bg-[#004d95] text-white">
        <div className="mx-auto max-w-[1160px] px-4 py-8 space-y-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
            <Search className="h-3.5 w-3.5" />
            <span>Tra cứu kho tri thức Điểm 10⁺ Online</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight">
            Kết quả cho &ldquo;{queryText}&rdquo;
          </h1>
          <p className="text-sm text-sky-100">
            Tìm thấy <strong>{results.length}</strong> bài giải SGK, hướng dẫn bấm máy huy-990 PRO và chuyên đề liên quan.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-[1160px] px-4 pt-6 space-y-6">
        {results.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-4">
            <p className="text-base font-bold text-slate-800">
              Chưa tìm thấy bài học khớp với từ khoá &ldquo;{queryText}&rdquo;.
            </p>
            <p className="text-sm text-slate-600">
              Bạn có thể khám phá trực tiếp kho Giải SGK Kết nối tri thức hoặc hỏi Gia sư AI iChat.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                href="/giai-sgk"
                className="rounded-xl bg-[#004d95] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#003b73]"
              >
                Vào kho Giải SGK
              </Link>
              <Link
                href="/huong-dan-cas"
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-extrabold text-slate-800 hover:bg-slate-50"
              >
                Hướng dẫn bấm máy huy-990 PRO
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {results.map((hit) => (
              <Link
                key={hit.href}
                href={hit.href}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-[#004d95] hover:shadow-md transition flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-extrabold text-[#004d95]">
                    {hit.kind === "cas" ? (
                      <Calculator className="h-3 w-3" />
                    ) : hit.kind === "sgk" ? (
                      <BookOpen className="h-3 w-3" />
                    ) : (
                      <FileText className="h-3 w-3" />
                    )}
                    {hit.badge}
                  </span>
                  <h2 className="text-base font-extrabold text-slate-900 group-hover:text-[#004d95] leading-snug">
                    {hit.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 line-clamp-2">
                    {hit.snippet}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-bold text-[#004d95]">
                  <span>Xem chi tiết</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
