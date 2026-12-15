"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";

export interface KnowledgeCardItem {
  id: string;
  kind: "topic" | "course";
  subject: string;
  grades: string[];
  title: string;
  summary: string;
  formulaCount: number;
  hasQuiz: boolean;
  hasHuy990: boolean;
  hasCasSample: boolean;
}

interface KnowledgeHubClientProps {
  items: KnowledgeCardItem[];
}

const SUBJECT_TABS = ["Tất cả", "Toán học", "Vật lí", "Hóa học", "Tin học"];
const GRADE_FILTERS = ["Tất cả", "6", "7", "8", "9", "10", "11", "12"];

export default function KnowledgeHubClient({ items }: KnowledgeHubClientProps) {
  const [subject, setSubject] = useState("Tất cả");
  const [grade, setGrade] = useState("Tất cả");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (subject !== "Tất cả" && item.subject !== subject) return false;
      if (
        grade !== "Tất cả" &&
        !item.grades.includes("all") &&
        !item.grades.includes(grade)
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.summary} ${item.subject} lớp ${item.grades.join(" ")}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, subject, grade, query]);

  return (
    <div className="space-y-6">
      {/* Thanh tìm kiếm & lọc nhanh */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 md:p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="flex flex-wrap gap-1.5">
            {SUBJECT_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setSubject(tab)}
                className={
                  "px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer " +
                  (subject === tab
                    ? "bg-blue-600 text-white shadow-sm"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200")
                }
              >
                {tab}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm chuyên đề (VD: Viète, tích phân, ƯCLN, Python, IUPAC...)"
            className="w-full md:w-80 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs md:text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-500 mr-1">Khối lớp:</span>
          {GRADE_FILTERS.map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGrade(g)}
              className={
                "px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer " +
                (grade === g
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200")
              }
            >
              {g === "Tất cả" ? "Tất cả lớp" : `Lớp ${g}`}
            </button>
          ))}
          <span className="ml-auto text-xs text-slate-500">
            Hiển thị <strong>{filtered.length}</strong> nút tri thức
          </span>
        </div>
      </div>

      {/* Danh sách thẻ nút tri thức */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 p-10 text-center space-y-3">
          <p className="text-sm text-slate-600">
            Chưa tìm thấy nút tri thức khớp bộ lọc hiện tại.
          </p>
          <Link
            href={`/ichat?q=${encodeURIComponent(query || "Tóm tắt trọng tâm Toán KNTT")}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 transition"
          >
            ✨ Hỏi trực tiếp Gia sư AI iChat →
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <Link
              key={item.id}
              href={`/tri-thuc/${item.id}`}
              className="group rounded-2xl bg-white border border-slate-200 hover:border-blue-400 hover:shadow-md p-5 flex flex-col justify-between gap-4 transition"
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
                    {item.subject}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {item.grades.includes("all")
                      ? "THCS & THPT"
                      : `Lớp ${item.grades.join(", ")}`}
                  </span>
                </div>

                <h2 className="text-base font-extrabold text-slate-900 group-hover:text-blue-700 transition leading-snug">
                  {item.title}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                  {item.summary}
                </p>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <div className="flex flex-wrap gap-1.5">
                  {item.formulaCount > 0 && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      📐 {item.formulaCount} công thức
                    </span>
                  )}
                  {item.hasCasSample && (
                    <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      ✓ Thử CAS trực tiếp
                    </span>
                  )}
                  {item.hasHuy990 && (
                    <span className="rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
                      🧮 huy-990 PRO
                    </span>
                  )}
                  {item.hasQuiz && (
                    <span className="rounded-md bg-violet-50 border border-violet-200 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
                      ⚡ Quiz tự chấm
                    </span>
                  )}
                </div>

                <div className="text-xs font-bold text-blue-600 group-hover:translate-x-0.5 transition">
                  Xem bài mẫu &amp; thực hành ngay →
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
