import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Calculator, MessageSquare } from "lucide-react";
import PageBanner from "../../components/PageBanner";
import { formatViDate, getAllPosts } from "../../lib/posts";
import { SITE_BASE_URL } from "../../lib/quantumMesh";
import TongQuanClient, { type OverviewPostItem } from "./TongQuanClient";

export const metadata: Metadata = {
  title: "Kho Đề Thi, Lời Giải Chi Tiết & Tin Tức | Điểm 10⁺ Online",
  description:
    "Tổng hợp đề thi kiểm tra học kỳ, đề thi vào 10, đề tốt nghiệp THPT kèm lời giải KaTeX từng bước, bản in PDF 14pt, máy tính CAS huy-990 PRO và tin tức giáo dục mới nhất.",
  alternates: {
    canonical: `${SITE_BASE_URL}/tong-quan`,
  },
};

export default function TongQuanPage() {
  const rawPosts = getAllPosts();
  const posts: OverviewPostItem[] = rawPosts.map((post) => ({
    slug: post.slug,
    type: post.type,
    subject: post.subject,
    grades: post.grades,
    category: post.category,
    semester: post.semester,
    schoolYear: post.schoolYear,
    author: post.author,
    publishedLabel: formatViDate(post.publishedAt),
    durationMinutes: post.durationMinutes,
    title: post.title,
    sapo: post.sapo,
    tags: post.tags,
    badges: post.badges,
    questionCount: post.questions.length,
  }));

  const collectionJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Kho Đề Thi & Tin Tức Giáo Dục — Điểm 10+ Online",
    url: `${SITE_BASE_URL}/tong-quan`,
    inLanguage: "vi-VN",
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: posts.length,
      itemListElement: posts.map((post, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        url: `${SITE_BASE_URL}/bai-viet/${post.slug}`,
        name: post.title,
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
        eyebrow="1 File JSON – 3 Đầu Ra • Kho Đề Chuẩn KaTeX & Tin Tức"
        title="Kho Đề Thi, Lời Giải Chi Tiết & Tin Tức Giáo Dục"
        description="Tuyển tập đề kiểm tra, đề thi các cấp kèm lời giải từng bước sắc nét, chế độ Thi thử bấm giờ tích lũy CP – KC – Vàng – Bạc – Xu, máy tính CAS huy-990 PRO và xuất PDF 14pt in ngay."
        breadcrumbs={[
          { label: "Trang chủ", href: "/" },
          { label: "Kho đề & Tin tức" },
        ]}
        actions={
          <>
            <Link
              href="/tri-thuc"
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs md:text-sm px-4 py-2.5 transition"
            >
              <BookOpen className="w-4 h-4" />
              <span>Kho Tri Thức KNTT</span>
            </Link>
            <Link
              href="/calculator"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-xs md:text-sm px-4 py-2.5 transition"
            >
              <Calculator className="w-4 h-4" />
              <span>Máy tính huy-990 PRO</span>
            </Link>
            <Link
              href="/ichat"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-xs md:text-sm px-4 py-2.5 transition"
            >
              <MessageSquare className="w-4 h-4" />
              <span>Hỏi iChat AI</span>
            </Link>
          </>
        }
      />

      <div className="max-w-[1350px] mx-auto px-4 pt-6">
        <TongQuanClient posts={posts} />
      </div>
    </div>
  );
}
