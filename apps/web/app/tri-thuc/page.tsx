import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, MessageSquare } from "lucide-react";
import PageBanner from "../../components/PageBanner";
import { getAllPosts } from "../../lib/posts";
import {
  QUANTUM_MESH_NODES,
  SITE_BASE_URL,
  SubjectTopicNode,
} from "../../lib/quantumMesh";
import KnowledgeHubClient, {
  type KnowledgeCardItem,
} from "./KnowledgeHubClient";

export const metadata: Metadata = {
  title: "Kho Tri Thức SGK Kết Nối Tri Thức (Lớp 6–12) | Điểm 10⁺ Online",
  description:
    "Tra cứu nhanh kiến thức chuẩn SGK Kết Nối Tri Thức (Toán, KHTN, Lý, Hóa, Sinh, Tin, Ngữ văn, Tiếng Anh Global Success) lớp 6–12 kèm sách PDF gốc, ví dụ mẫu có lời giải, máy tính CAS huy-990 PRO và trắc nghiệm tự chấm.",
  alternates: {
    canonical: `${SITE_BASE_URL}/tri-thuc`,
  },
};

export default function KnowledgeHubPage() {
  const syncedExamItems: KnowledgeCardItem[] = getAllPosts()
    .filter((post) => post.syncToKnowledgeHub)
    .map((post) => ({
      id: post.slug,
      kind: "exam",
      href: `/bai-viet/${post.slug}`,
      subject: post.subject,
      grades: post.grades.map(String),
      title: post.title,
      summary: post.sapo,
      formulaCount: post.questions.length,
      hasQuiz: false,
      hasHuy990: true,
      hasCasSample: false,
      badges: post.badges,
      ctaLabel: "Xem đề & lời giải chi tiết",
    }));

  const meshItems: KnowledgeCardItem[] = QUANTUM_MESH_NODES.map((node) => {
    const isTopic = node instanceof SubjectTopicNode;
    return {
      id: node.id,
      kind: node.kind,
      subject: node.subject,
      grades: node.grades,
      title: node.title,
      summary: node.summary,
      formulaCount: isTopic ? node.formulaHints.length : 0,
      hasQuiz: isTopic ? Boolean(node.quiz) : false,
      hasHuy990: isTopic ? Boolean(node.huy990Guide) : false,
      hasCasSample: isTopic ? Boolean(node.sampleCasPrompt) : false,
    };
  });

  const items: KnowledgeCardItem[] = [...syncedExamItems, ...meshItems];

  const collectionJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Kho Tri Thức SGK Kết Nối Tri Thức (Lớp 6–12) — Điểm 10+ Online",
    url: `${SITE_BASE_URL}/tri-thuc`,
    inLanguage: "vi-VN",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: `${SITE_BASE_URL}${item.href ?? `/tri-thuc/${item.id}`}`,
        name: item.title,
      })),
    },
  });

  return (
    <div className="min-h-screen bg-[#f5f7fa] pb-16">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: collectionJsonLd }}
      />

      <PageBanner
        eyebrow="Lưới Tri Thức MMP 2.0 • Chuẩn SGK Kết Nối Tri Thức"
        title="Kho Tri Thức, Bài Mẫu & Thực Hành CAS (Lớp 6–12)"
        description="Hệ thống hóa công thức trọng tâm, bài mẫu có lời giải từng bước, lỗi hay sai khi đi thi — gắn trực tiếp máy tính đại số CAS huy-990 PRO, Quiz tự chấm cộng Xu và Gia sư AI iChat."
        breadcrumbs={[
          { label: "Trang chủ", href: "/" },
          { label: "Kho Tri Thức KNTT" },
        ]}
        actions={
          <>
            <Link
              href="/ichat"
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs md:text-sm px-4 py-2.5 transition"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Hỏi Gia sư AI iChat</span>
            </Link>
            <Link
              href="/calculator"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-xs md:text-sm px-4 py-2.5 transition"
            >
              <Calculator className="w-4 h-4" />
              <span>Mở huy-990 PRO</span>
            </Link>
          </>
        }
      />

      <div className="max-w-[1350px] mx-auto px-4 pt-6 space-y-6">
        <KnowledgeHubClient items={items} />
      </div>
    </div>
  );
}
