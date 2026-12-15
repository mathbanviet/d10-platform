import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CourseCatalogNode,
  QUANTUM_MESH_NODES,
  SITE_BASE_URL,
  SubjectTopicNode,
  getMeshNodeById,
  getRelatedNodes,
} from "../../../lib/quantumMesh";
import TopicInteractivePanel from "./TopicInteractivePanel";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return QUANTUM_MESH_NODES.map((node) => ({ slug: node.id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const node = getMeshNodeById(slug);
  if (!node) {
    return { title: "Không tìm thấy nội dung | Điểm 10⁺ Online" };
  }
  const gradeLabel = node.grades.includes("all")
    ? "THCS & THPT"
    : `Lớp ${node.grades.join(", ")}`;
  return {
    title: `${node.title} (${node.subject} ${gradeLabel}) | Điểm 10⁺ Online`,
    description: `${node.summary} Kèm ví dụ mẫu, lỗi hay sai, hướng dẫn bấm máy huy-990 PRO và bài trắc nghiệm tự chấm chuẩn SGK Kết Nối Tri Thức.`,
    keywords: node.keywords,
    alternates: {
      canonical: `${SITE_BASE_URL}/tri-thuc/${node.id}`,
    },
  };
}

export default async function KnowledgeDetailPage({ params }: PageProps) {
  const { slug } = await params;
  const node = getMeshNodeById(slug);
  if (!node) notFound();

  const isTopic = node instanceof SubjectTopicNode;
  const isCourse = node instanceof CourseCatalogNode;
  const related = getRelatedNodes(node, 4);

  const mainJsonLd = JSON.stringify(node.toJsonLd());
  const faqJsonLdObj = isTopic ? node.toFaqJsonLd() : null;
  const faqJsonLd = faqJsonLdObj ? JSON.stringify(faqJsonLdObj) : null;
  const breadcrumbJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Trang chủ", item: SITE_BASE_URL },
      {
        "@type": "ListItem",
        position: 2,
        name: "Kho Tri Thức KNTT",
        item: `${SITE_BASE_URL}/tri-thuc`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: node.title,
        item: `${SITE_BASE_URL}/tri-thuc/${node.id}`,
      },
    ],
  });

  const blocks = node.toGenerativeBlocks();
  const ichatSeedPrompt = isTopic
    ? `Giải thích ngắn gọn chuyên đề "${node.title}" (${node.subject}) và cho mình 2 bài tập tự luyện chuẩn SGK Kết Nối Tri Thức có hướng dẫn từng bước.`
    : `Tư vấn chi tiết về "${node.title}" của Điểm 10+ Online.`;

  return (
    <div className="min-h-screen bg-slate-50 py-7 px-4 md:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: mainJsonLd }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: breadcrumbJsonLd }}
      />
      {faqJsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: faqJsonLd }}
        />
      )}

      <article className="max-w-4xl mx-auto space-y-6">
        {/* Breadcrumb */}
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <Link href="/" className="hover:text-blue-600">
            Trang chủ
          </Link>
          <span>/</span>
          <Link href="/tri-thuc" className="hover:text-blue-600 font-semibold">
            Kho Tri Thức KNTT
          </Link>
          <span>/</span>
          <span className="text-slate-800 font-bold truncate">{node.title}</span>
        </nav>

        {/* Header bài học */}
        <header className="rounded-3xl bg-white border border-slate-200 p-6 md:p-7 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-blue-600 px-3 py-1 text-[11px] font-bold text-white">
              {node.subject}
            </span>
            <span className="rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-[11px] font-bold text-indigo-800">
              {node.grades.includes("all")
                ? "THCS & THPT"
                : `Lớp ${node.grades.join(", ")}`}
            </span>
            <span className="text-[11px] text-slate-400 ml-auto">
              Cập nhật: {node.updatedAt}
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 leading-tight">
            {node.title}
          </h1>
          <p className="text-sm md:text-base text-slate-600 leading-relaxed">
            {node.summary}
          </p>
        </header>

        {/* Phần nội dung chi tiết cho nút Topic */}
        {isTopic && (
          <>
            {/* Công thức trọng tâm */}
            <section className="rounded-2xl bg-white border border-slate-200 p-5 md:p-6 shadow-xs space-y-3">
              <h2 className="text-base md:text-lg font-extrabold text-slate-900">
                📐 Công thức &amp; Quy tắc trọng tâm (SGK Kết Nối Tri Thức)
              </h2>
              <ul className="space-y-2">
                {node.formulaHints.map((formula, idx) => (
                  <li
                    key={`f-${idx}`}
                    className="rounded-xl bg-blue-50/70 border border-blue-100 px-4 py-2.5 text-sm font-semibold text-blue-950"
                  >
                    {formula}
                  </li>
                ))}
              </ul>
            </section>

            {/* Ví dụ mẫu có lời giải chi tiết */}
            {node.workedExample && (
              <section className="rounded-2xl bg-white border border-slate-200 p-5 md:p-6 shadow-xs space-y-3">
                <h2 className="text-base md:text-lg font-extrabold text-slate-900">
                  📝 Ví dụ mẫu &amp; Hướng dẫn giải từng bước
                </h2>
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm font-bold text-slate-900">
                  Đề bài: {node.workedExample.problem}
                </div>
                <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-700 leading-relaxed">
                  {node.workedExample.steps.map((step, idx) => (
                    <li key={`s-${idx}`}>{step}</li>
                  ))}
                </ol>
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-900">
                  ✓ Kết luận: {node.workedExample.finalAnswer}
                </div>
              </section>
            )}

            {/* Lỗi học sinh hay sai */}
            <section className="rounded-2xl bg-amber-50/70 border border-amber-200 p-5 md:p-6 space-y-2.5">
              <h2 className="text-base font-extrabold text-amber-950">
                ⚠️ Lỗi học sinh hay gặp khi làm bài kiểm tra
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-amber-950/90">
                {node.pitfalls.map((pitfall, idx) => (
                  <li key={`p-${idx}`}>{pitfall}</li>
                ))}
              </ul>
            </section>
          </>
        )}

        {/* Phần nội dung chi tiết cho nút Course */}
        {isCourse && (
          <section className="rounded-2xl bg-white border border-slate-200 p-5 md:p-6 shadow-xs space-y-3">
            <h2 className="text-base md:text-lg font-extrabold text-slate-900">
              🎓 Điểm nổi bật của lộ trình chính thức
            </h2>
            <p className="text-sm text-slate-600">
              <strong>Đối tượng:</strong> {node.targetAudience} •{" "}
              <strong>Chi phí:</strong> {node.priceLabel}
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
              {node.highlights.map((h, idx) => (
                <li key={`ch-${idx}`}>{h}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Khối tương tác: CAS trực tiếp + Hướng dẫn huy-990 PRO + Quiz + iChat */}
        <TopicInteractivePanel
          blocks={blocks}
          defaultCasPrompt={isTopic ? node.sampleCasPrompt : undefined}
          ichatSeedPrompt={ichatSeedPrompt}
        />

        {/* FAQ chuẩn Schema.org */}
        {isTopic && node.faqs.length > 0 && (
          <section className="rounded-2xl bg-white border border-slate-200 p-5 md:p-6 shadow-xs space-y-3">
            <h2 className="text-base md:text-lg font-extrabold text-slate-900">
              ❓ Câu hỏi thường gặp (FAQ)
            </h2>
            <div className="space-y-3">
              {node.faqs.map((faq, idx) => (
                <div
                  key={`faq-${idx}`}
                  className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1"
                >
                  <h3 className="text-sm font-bold text-slate-900">{faq.q}</h3>
                  <p className="text-xs md:text-sm text-slate-600 leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Internal linking — Nút tri thức liên quan */}
        <section className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-900">
              🔗 Chuyên đề liên quan cùng hệ thống
            </h2>
            <Link
              href="/tri-thuc"
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              Xem tất cả →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {related.map((rel) => (
              <Link
                key={rel.id}
                href={`/tri-thuc/${rel.id}`}
                className="rounded-2xl bg-white border border-slate-200 hover:border-blue-400 p-4 transition space-y-1"
              >
                <div className="text-[11px] font-bold text-blue-600">
                  {rel.subject} •{" "}
                  {rel.grades.includes("all")
                    ? "THCS & THPT"
                    : `Lớp ${rel.grades.join(", ")}`}
                </div>
                <div className="text-sm font-extrabold text-slate-900">
                  {rel.title}
                </div>
                <p className="text-xs text-slate-500 line-clamp-2">{rel.summary}</p>
              </Link>
            ))}
          </div>
        </section>
      </article>
    </div>
  );
}
