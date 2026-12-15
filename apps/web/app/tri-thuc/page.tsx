import type { Metadata } from "next";
import Link from "next/link";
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
    "Tra cứu nhanh công thức Toán, Lý, Hóa, Tin chuẩn SGK Kết Nối Tri Thức lớp 6–12 kèm ví dụ mẫu có lời giải, thử máy tính CAS huy-990 PRO và trắc nghiệm tự chấm.",
  alternates: {
    canonical: `${SITE_BASE_URL}/tri-thuc`,
  },
};

export default function KnowledgeHubPage() {
  const items: KnowledgeCardItem[] = QUANTUM_MESH_NODES.map((node) => {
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
        url: `${SITE_BASE_URL}/tri-thuc/${item.id}`,
        name: item.title,
      })),
    },
  });

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 md:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: collectionJsonLd }}
      />

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Hero SEO + AIO */}
        <section className="rounded-3xl bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-6 md:p-8 shadow-lg">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="max-w-3xl space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-xs font-bold text-amber-300">
                <span>📚 LƯỚI TRI THỨC MMP 2.0 • CHUẨN SGK KẾT NỐI TRI THỨC</span>
              </div>
              <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight">
                Kho Tri Thức, Bài Mẫu &amp; Thực Hành CAS (Lớp 6–12)
              </h1>
              <p className="text-sm md:text-base text-blue-100/90 leading-relaxed">
                Hệ thống hóa công thức trọng tâm, bài mẫu có lời giải chi tiết, lỗi hay sai khi đi thi
                — gắn trực tiếp máy tính đại số <strong>CAS huy-990 PRO</strong>, Quiz tự chấm và{" "}
                <strong>Gia sư AI iChat</strong>.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 shrink-0">
              <Link
                href="/ichat"
                className="rounded-xl bg-amber-400 hover:bg-amber-300 text-blue-950 font-extrabold text-xs md:text-sm px-4 py-2.5 shadow-sm transition"
              >
                ✨ Hỏi Gia sư AI iChat
              </Link>
              <Link
                href="/calculator"
                className="rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs md:text-sm px-4 py-2.5 transition"
              >
                🧮 Mở huy-990 PRO
              </Link>
            </div>
          </div>
        </section>

        <KnowledgeHubClient items={items} />
      </div>
    </div>
  );
}
