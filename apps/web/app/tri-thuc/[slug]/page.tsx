import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileText,
  FolderOpen,
  GraduationCap,
  HelpCircle,
  Link2,
} from "lucide-react";
import { buildDriveViewUrl } from "../../../lib/khtnDriveCatalog";
import { getMath9EnrichmentForSlug } from "../../../lib/math9CatalogServer";
import MathContent from "../../../components/MathContent";
import Math9EnrichmentSection from "./Math9EnrichmentSection";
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
  const math9Enrichment = isTopic ? getMath9EnrichmentForSlug(node.id) : null;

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
            <section className="rounded-xl bg-white border border-slate-200 p-5 md:p-6 shadow-2xs space-y-3">
              <h2 className="text-base md:text-lg font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#0072bc] shrink-0" />
                <span>Công thức &amp; Quy tắc trọng tâm (SGK Kết Nối Tri Thức)</span>
              </h2>
              <ul className="space-y-2">
                {node.formulaHints.map((formula, idx) => (
                  <li
                    key={`f-${idx}`}
                    className="rounded-lg bg-sky-50/70 border border-sky-100 px-4 py-2.5 text-sm font-semibold text-slate-900"
                  >
                    <MathContent text={formula} />
                  </li>
                ))}
              </ul>
            </section>

            {/* Ví dụ mẫu có lời giải chi tiết */}
            {node.workedExample && (
              <section className="rounded-xl bg-white border border-slate-200 p-5 md:p-6 shadow-2xs space-y-3">
                <h2 className="text-base md:text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#0072bc] shrink-0" />
                  <span>Ví dụ mẫu &amp; Hướng dẫn giải từng bước</span>
                </h2>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 text-sm font-bold text-slate-900">
                  Đề bài: <MathContent text={node.workedExample.problem} />
                </div>
                <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-700 leading-relaxed">
                  {node.workedExample.steps.map((step, idx) => (
                    <li key={`s-${idx}`}>
                      <MathContent text={step} />
                    </li>
                  ))}
                </ol>
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-sm font-bold text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Kết luận: <MathContent text={node.workedExample.finalAnswer} />
                  </span>
                </div>
              </section>
            )}

            {/* Lỗi học sinh hay sai */}
            <section className="rounded-xl bg-amber-50/70 border border-amber-200 p-5 md:p-6 space-y-2.5">
              <h2 className="text-base font-bold text-amber-950 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                <span>Lỗi học sinh hay gặp khi làm bài kiểm tra</span>
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-amber-950/90">
                {node.pitfalls.map((pitfall, idx) => (
                  <li key={`p-${idx}`}>
                    <MathContent text={pitfall} />
                  </li>
                ))}
              </ul>
            </section>

            {/* Phần 5: Bản đồ nút kiến thức Toán 9, Dạng TS10 TP.HCM & Bài mẫu (đang kiểm định) */}
            {math9Enrichment && (
              <Math9EnrichmentSection enrichment={math9Enrichment} />
            )}
          </>
        )}

        {/* Phần nội dung chi tiết cho nút Course */}
        {isCourse && (
          <section className="rounded-xl bg-white border border-slate-200 p-5 md:p-6 shadow-2xs space-y-3">
            <h2 className="text-base md:text-lg font-bold text-slate-900 flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[#0072bc] shrink-0" />
              <span>Điểm nổi bật của lộ trình chính thức</span>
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

        {/* Kho tài liệu gốc đồng bộ từ Google Drive (SGK, SBT, PPCT NH 26–27) */}
        {isTopic && node.driveResources.length > 0 && (
          <section className="rounded-xl bg-white border border-slate-200 p-5 md:p-6 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base md:text-lg font-bold text-slate-900 flex items-center gap-2">
                <FolderOpen className="w-5 h-5 text-[#0072bc] shrink-0" />
                <span>Tài liệu SGK / SBT &amp; PPCT gốc (Google Drive)</span>
              </h2>
              <span className="rounded bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#005896]">
                Năm học 2026–2027
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Liên kết trực tiếp tới kho tài liệu gốc trên Google Drive (tối ưu tốc độ trang, không tải tệp nặng vào máy chủ web). Các tệp đánh dấu <strong>Nội bộ GV</strong> yêu cầu tài khoản giáo viên được phân quyền.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {node.driveResources.map((doc) => (
                <a
                  key={doc.fileId}
                  href={buildDriveViewUrl(doc.fileId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group rounded-lg border border-slate-200 hover:border-[#0072bc] bg-slate-50/70 hover:bg-sky-50/40 p-3.5 transition flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={
                          "px-1.5 py-0.5 rounded text-[10px] font-bold uppercase " +
                          (doc.audience === "teacher"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-sky-100 text-[#005896]")
                        }
                      >
                        {doc.kind === "cd"
                          ? "CHUYÊN ĐỀ"
                          : doc.kind.toUpperCase()}{" "}
                        •{" "}
                        {doc.audience === "teacher" ? "Nội bộ GV" : "Học sinh"}
                      </span>
                      <span className="text-[11px] text-slate-400">{doc.sizeLabel}</span>
                    </div>
                    <div className="text-xs md:text-sm font-bold text-slate-900 group-hover:text-[#0072bc] leading-snug">
                      {doc.title}
                    </div>
                  </div>
                  <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-[#0072bc] shrink-0 mt-1" />
                </a>
              ))}
            </div>
          </section>
        )}

        {/* FAQ chuẩn Schema.org */}
        {isTopic && node.faqs.length > 0 && (
          <section className="rounded-xl bg-white border border-slate-200 p-5 md:p-6 shadow-2xs space-y-3">
            <h2 className="text-base md:text-lg font-bold text-slate-900 flex items-center gap-2">
              <HelpCircle className="w-5 h-5 text-[#0072bc] shrink-0" />
              <span>Câu hỏi thường gặp (FAQ)</span>
            </h2>
            <div className="space-y-3">
              {node.faqs.map((faq, idx) => (
                <div
                  key={`faq-${idx}`}
                  className="rounded-lg bg-slate-50 border border-slate-200 p-4 space-y-1"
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
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#0072bc]" />
              <span>Chuyên đề liên quan cùng hệ thống</span>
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
