import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Calculator, CheckCircle2, Sparkles } from "lucide-react";
import PageBanner from "../../components/PageBanner";
import { getAllCasGuides } from "../../lib/casGuides";
import { SITE_BASE_URL } from "../../lib/quantumMesh";

export const metadata: Metadata = {
  title: "Hướng Dẫn Bấm Máy Tính Khoa Học huy-990 PRO / 880BTG (Lớp 6–12) | Điểm 10⁺ Online",
  description:
    "Tổng hợp hướng dẫn bấm máy tính khoa học huy-990 PRO & Casio 880BTG chi tiết từng phím cho Toán 9, 10, 11, 12 và Vật lí: giải hệ phương trình, đạo hàm, tích phân, Oxyz, thống kê, lượng giác.",
  alternates: {
    canonical: `${SITE_BASE_URL}/huong-dan-cas`,
  },
  openGraph: {
    title: "Hướng Dẫn Bấm Máy Tính huy-990 PRO (Lớp 6–12) | Điểm 10⁺ Online",
    description:
      "Học cách bấm máy tính giải nhanh mọi dạng Toán – Lý – Hóa chuẩn SGK Kết nối tri thức kèm khung máy tính thực hành trực tiếp.",
    url: `${SITE_BASE_URL}/huong-dan-cas`,
    type: "website",
  },
};

export default function HuongDanCasHubPage() {
  const guides = getAllCasGuides();

  const collectionJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Hướng dẫn bấm máy tính khoa học huy-990 PRO (Lớp 6–12)",
    description:
      "Tổng hợp các bài hướng dẫn bấm phím chi tiết theo từng dạng toán chuẩn SGK Kết nối tri thức.",
    url: `${SITE_BASE_URL}/huong-dan-cas`,
    publisher: { "@type": "Organization", name: "Điểm 10⁺ Online" },
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: collectionJsonLd }}
      />
      <div className="min-h-screen bg-[#f5f7fa] pb-16">
        <PageBanner
          eyebrow="Programmatic CAS Hub • Máy tính khoa học huy-990 PRO"
          title="Hướng Dẫn Bấm Máy Tính Khoa Học Chuẩn SGK (Lớp 6–12)"
          description="Mỗi chuyên đề gồm đề bài ví dụ, thứ tự bấm phím từng bước, mẹo tránh lỗi sai chế độ DEG/RAD và khung máy tính huy-990 PRO thực hành ngay trên trang."
          breadcrumbs={[
            { label: "Trang chủ", href: "/" },
            { label: "Hướng dẫn bấm máy CAS" },
          ]}
          actions={
            <>
              <Link
                href="/calculator"
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs md:text-sm px-4 py-2.5 transition"
              >
                <Calculator className="w-4 h-4" />
                <span>Mở huy-990 PRO Toàn Màn Hình</span>
              </Link>
              <Link
                href="/giai-sgk"
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/30 text-white font-semibold text-xs md:text-sm px-4 py-2.5 transition"
              >
                <BookOpen className="w-4 h-4" />
                <span>Giải SGK Kết Nối Tri Thức</span>
              </Link>
            </>
          }
        />

        <div className="mx-auto max-w-[1320px] px-4 pt-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {guides.map((guide) => (
              <Link
                key={guide.slug}
                href={`/huong-dan-cas/${guide.slug}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs hover:border-[#004d95] hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 font-extrabold text-[#004d95]">
                      {guide.modeCode} • {guide.subject}
                    </span>
                    <span className="font-bold text-slate-500">
                      Lớp {guide.grades.join(", ")}
                    </span>
                  </div>
                  <h2 className="text-base font-extrabold text-slate-900 group-hover:text-[#004d95] leading-snug">
                    {guide.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-3">
                    {guide.summary}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-bold text-[#004d95]">
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{guide.keySequence.length} bước bấm phím</span>
                  </span>
                  <span className="inline-flex items-center gap-1 group-hover:translate-x-0.5 transition">
                    <span>Xem &amp; bấm thử</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-800">
                <Sparkles className="h-4 w-4" />
                <span>Kết hợp Giải SGK + Máy tính huy-990 PRO</span>
              </div>
              <p className="text-sm text-slate-700">
                Toàn bộ trang Giải SGK Toán 9, Toán 11 và Toán 12 Kết nối tri thức đều tích hợp sẵn nút mở máy tính để bạn vừa xem lời giải vừa kiểm chứng kết quả.
              </p>
            </div>
            <Link
              href="/giai-sgk"
              className="shrink-0 rounded-xl bg-[#004d95] hover:bg-[#003b73] px-4 py-2.5 text-xs font-extrabold text-white transition"
            >
              Vào kho Giải SGK →
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
