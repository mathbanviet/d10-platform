"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Clock,
  FileText,
  Newspaper,
  Search,
  Sparkles,
  Trophy,
  User,
} from "lucide-react";

export interface OverviewPostItem {
  slug: string;
  type: "exam" | "news" | "guide";
  subject: string;
  grades: number[];
  category: string;
  semester?: string;
  schoolYear?: string;
  author: string;
  publishedLabel: string;
  durationMinutes?: number;
  title: string;
  sapo: string;
  tags: string[];
  badges: string[];
  questionCount: number;
}

interface TongQuanClientProps {
  posts: OverviewPostItem[];
}

const TYPE_TABS: Array<{ id: "all" | "exam" | "news_guide"; label: string }> = [
  { id: "all", label: "Tất cả" },
  { id: "exam", label: "Đề thi & Lời giải" },
  { id: "news_guide", label: "Tin tức & Hướng dẫn" },
];

const GRADE_OPTIONS = ["Tất cả", "6", "7", "8", "9", "10", "11", "12"];

export default function TongQuanClient({ posts }: TongQuanClientProps) {
  const [typeFilter, setTypeFilter] = useState<"all" | "exam" | "news_guide">("all");
  const [subjectFilter, setSubjectFilter] = useState("Tất cả");
  const [gradeFilter, setGradeFilter] = useState("Tất cả");
  const [query, setQuery] = useState("");

  const subjectOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of posts) {
      if (p.subject) set.add(p.subject);
    }
    return ["Tất cả", ...Array.from(set)];
  }, [posts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      if (typeFilter === "exam" && post.type !== "exam") return false;
      if (typeFilter === "news_guide" && post.type === "exam") return false;
      if (subjectFilter !== "Tất cả" && post.subject !== subjectFilter) return false;
      if (gradeFilter !== "Tất cả" && !post.grades.includes(Number(gradeFilter))) {
        return false;
      }
      if (q) {
        const hay = `${post.title} ${post.sapo} ${post.subject} ${post.category} ${post.tags.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, typeFilter, subjectFilter, gradeFilter, query]);

  const featured = filtered[0];
  const restPosts = filtered.slice(1);

  return (
    <div className="space-y-6">
      {/* Bộ lọc & Tìm kiếm */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 md:p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
          <div className="flex flex-wrap gap-1.5">
            {TYPE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={
                  "px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer " +
                  (typeFilter === tab.id
                    ? "bg-[#004d95] text-white shadow-2xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200")
                }
              >
                {tab.label}
              </button>
            ))}

            {subjectOptions.length > 2 &&
              subjectOptions.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSubjectFilter(subj)}
                  className={
                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer " +
                    (subjectFilter === subj
                      ? "bg-[#0072bc] text-white"
                      : "bg-sky-50 text-sky-900 hover:bg-sky-100")
                  }
                >
                  {subj === "Tất cả" ? "Mọi môn" : subj}
                </button>
              ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm đề thi, học kỳ, lớp, từ khóa..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3.5 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:border-[#0072bc] focus:bg-white"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-500 mr-1">Khối lớp:</span>
          {GRADE_OPTIONS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGradeFilter(g)}
              className={
                "px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer " +
                (gradeFilter === g
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200")
              }
            >
              {g === "Tất cả" ? "Tất cả lớp" : `Lớp ${g}`}
            </button>
          ))}
          <span className="ml-auto text-xs text-slate-500">
            Tìm thấy <strong>{filtered.length}</strong> bài viết / đề thi
          </span>
        </div>
      </div>

      {/* Trạng thái rỗng */}
      {!featured ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">
            Chưa có bài viết hoặc đề thi khớp với bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={() => {
              setTypeFilter("all");
              setSubjectFilter("Tất cả");
              setGradeFilter("Tất cả");
              setQuery("");
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0072bc] hover:bg-[#005896] text-white text-xs font-bold px-4 py-2.5 transition cursor-pointer"
          >
            Xem toàn bộ Kho đề &amp; Tin tức
          </button>
        </div>
      ) : (
        <>
          {/* Thẻ nổi bật (Editorial Featured Card) */}
          <article className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-8 p-6 md:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 font-extrabold text-amber-900">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Mới nhất</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 font-bold text-[#004d95]">
                    {featured.type === "exam" ? (
                      <FileText className="w-3.5 h-3.5" />
                    ) : (
                      <Newspaper className="w-3.5 h-3.5" />
                    )}
                    <span>{featured.category}</span>
                  </span>
                  <span className="text-slate-500 font-semibold">
                    {featured.subject} • Lớp {featured.grades.join(", ")}
                  </span>
                </div>

                <Link
                  href={`/bai-viet/${featured.slug}`}
                  className="block group"
                >
                  <h2 className="text-xl md:text-2xl font-extrabold text-slate-900 group-hover:text-[#004d95] transition leading-snug">
                    {featured.title}
                  </h2>
                </Link>

                <p className="text-sm text-slate-600 leading-relaxed">
                  {featured.sapo}
                </p>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {featured.badges.map((badge) => (
                    <span
                      key={badge}
                      className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                    >
                      {badge}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-100">
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[#0072bc]" />
                    <span>{featured.author}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#0072bc]" />
                    <span>{featured.publishedLabel}</span>
                  </span>
                  {featured.durationMinutes ? (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#0072bc]" />
                      <span>{featured.durationMinutes} phút</span>
                    </span>
                  ) : null}
                </div>

                <Link
                  href={`/bai-viet/${featured.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#004d95] hover:bg-[#003b73] text-white font-bold text-xs md:text-sm px-4 py-2.5 transition shadow-xs"
                >
                  <span>Xem đề &amp; lời giải chi tiết</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Cột tóm tắt trải nghiệm tương tác */}
            <div className="lg:col-span-4 bg-gradient-to-br from-[#004d95] via-[#0062b0] to-[#0284c7] text-white p-6 md:p-7 flex flex-col justify-between gap-5">
              <div className="space-y-3">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-200">
                  <Trophy className="w-3.5 h-3.5" />
                  <span>Hệ sinh thái luyện đề D10</span>
                </div>
                <h3 className="text-lg font-extrabold leading-snug">
                  Đọc như báo điện tử • Luyện như phòng thi thật
                </h3>
                <ul className="space-y-2 text-xs text-sky-100 leading-relaxed">
                  <li>
                    • Đủ <strong>{featured.questionCount} câu tự luận</strong> hiển thị công thức KaTeX sắc nét.
                  </li>
                  <li>
                    • Bật <strong>Chế độ Thi thử</strong> để bấm giờ {featured.durationMinutes ?? 90} phút &amp; mở khóa rương <strong>CP – KC – Vàng – Bạc – Xu</strong>.
                  </li>
                  <li>
                    • Kéo <strong>huy-990 PRO</strong> ngay cạnh đề, hỏi <strong>iChat AI</strong> từng câu, và tải <strong>PDF 14pt</strong> in ngay.
                  </li>
                </ul>
              </div>

              <Link
                href={`/bai-viet/${featured.slug}`}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs md:text-sm px-4 py-3 transition shadow-sm"
              >
                <span>Bắt đầu xem / Luyện đề ngay</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </article>

          {/* Lưới các bài viết tiếp theo (khi kho có từ 2 bài trở lên) */}
          {restPosts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {restPosts.map((post) => (
                <Link
                  key={post.slug}
                  href={`/bai-viet/${post.slug}`}
                  className="group rounded-2xl bg-white border border-slate-200 hover:border-[#0072bc] hover:shadow-md p-5 flex flex-col justify-between gap-4 transition"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 font-bold text-[#004d95]">
                        {post.category}
                      </span>
                      <span className="font-semibold text-slate-500">
                        {post.subject} • Lớp {post.grades.join(", ")}
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold text-slate-900 group-hover:text-[#004d95] transition leading-snug">
                      {post.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                      {post.sapo}
                    </p>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="flex flex-wrap gap-1.5">
                      {post.badges.slice(0, 3).map((b) => (
                        <span
                          key={b}
                          className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700"
                        >
                          {b}
                        </span>
                      ))}
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">{post.publishedLabel}</span>
                      <span className="inline-flex items-center gap-1 font-bold text-[#0072bc] group-hover:translate-x-0.5 transition">
                        <span>Mở bài</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
