"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  MessageSquare,
  Shield,
  Sparkles,
  XCircle,
} from "lucide-react";
import {
  XU_PER_CP,
  XU_PER_VANG,
  formatD10Wallet,
} from "../../../../lib/d10Currency";
import SgkDiagramBox from "../../../../components/sgk/SgkDiagrams";
import type {
  SgkBookLessonRef,
  SgkBookManifest,
  SgkLessonFile,
  SgkLessonTheory,
} from "../../../../lib/sgkStore";

interface SgkTheoryDetailClientProps {
  book: SgkBookManifest;
  lesson: SgkLessonFile;
  theory: SgkLessonTheory;
  nextLessons: SgkBookLessonRef[];
}

interface RewardVault {
  totalLockedXu: number;
  unlockedXu: number;
  completedKeys: string[];
}

const VAULT_STORAGE_KEY = "d10_reward_vault_v2";
const THEORY_BONUS_XU = 5 * XU_PER_VANG; // +5 Vàng (= 500 Xu) khi học thuộc lý thuyết

function readVault(): RewardVault {
  if (typeof window === "undefined") {
    return { totalLockedXu: XU_PER_CP, unlockedXu: 0, completedKeys: [] };
  }
  try {
    const raw = window.localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return { totalLockedXu: XU_PER_CP, unlockedXu: 0, completedKeys: [] };
    const parsed = JSON.parse(raw) as Partial<RewardVault>;
    return {
      totalLockedXu:
        typeof parsed.totalLockedXu === "number" ? parsed.totalLockedXu : XU_PER_CP,
      unlockedXu: typeof parsed.unlockedXu === "number" ? parsed.unlockedXu : 0,
      completedKeys: Array.isArray(parsed.completedKeys)
        ? parsed.completedKeys
        : [],
    };
  } catch {
    return { totalLockedXu: XU_PER_CP, unlockedXu: 0, completedKeys: [] };
  }
}

function writeVault(vault: RewardVault): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(vault));
  } catch {
    // ignore
  }
}

function MathBlock({ text, className = "" }: { text: string; className?: string }) {
  return (
    <div className={"prose prose-slate max-w-none " + className}>
      <ReactMarkdown remarkPlugins={[remarkMath]} rehypePlugins={[rehypeKatex]}>
        {text}
      </ReactMarkdown>
    </div>
  );
}

export default function SgkTheoryDetailClient({
  book,
  lesson,
  theory,
  nextLessons,
}: SgkTheoryDetailClientProps) {
  const [vault, setVault] = useState<RewardVault>({
    totalLockedXu: XU_PER_CP,
    unlockedXu: 0,
    completedKeys: [],
  });
  const [toast, setToast] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    setVault(readVault());
  }, []);

  const rewardKey = `sgk-theory:${book.slug}:${theory.slug}`;
  const isCompleted = vault.completedKeys.includes(rewardKey);
  const firstItem = lesson.items[0] ?? null;

  const handleMarkLearned = () => {
    if (isCompleted) {
      setToast("Bạn đã nhận +5 Vàng cho phần Lý thuyết này rồi!");
      setTimeout(() => setToast(null), 2400);
      return;
    }
    const nextVault: RewardVault = {
      totalLockedXu: Math.max(vault.totalLockedXu, vault.unlockedXu + THEORY_BONUS_XU),
      unlockedXu: vault.unlockedXu + THEORY_BONUS_XU,
      completedKeys: [...vault.completedKeys, rewardKey],
    };
    setVault(nextVault);
    writeVault(nextVault);
    setToast("Tuyệt vời! Đã cộng +5 Vàng (500 Xu) vào Rương thưởng!");
    setTimeout(() => setToast(null), 2600);
  };

  return (
    <div className="space-y-6">
      <style jsx global>{`
        .kntt-theory p {
          margin-top: 0.35rem;
          margin-bottom: 0.35rem;
        }
        .kntt-theory ul {
          margin-top: 0.35rem;
          margin-bottom: 0.45rem;
          padding-left: 1.35rem;
          list-style-type: disc;
        }
        .kntt-theory ol {
          margin-top: 0.35rem;
          margin-bottom: 0.45rem;
          padding-left: 1.35rem;
          list-style-type: decimal;
        }
        .kntt-theory li {
          margin-top: 0.25rem;
          margin-bottom: 0.25rem;
        }
        .kntt-theory .katex-display {
          text-align: left !important;
          margin: 0.5rem 0 0.6rem 0 !important;
          padding: 0.25rem 0 0.35rem 0.75rem;
          max-width: 100%;
          overflow-x: auto;
          overflow-y: hidden;
          -webkit-overflow-scrolling: touch;
        }
        .kntt-theory .katex-display > .katex,
        .kntt-theory .katex-display > .katex > .katex-html {
          display: inline-block !important;
          text-align: left !important;
          white-space: nowrap !important;
        }
        @media (max-width: 640px) {
          .kntt-theory .katex-display {
            padding-left: 0.2rem;
            font-size: 0.92em;
          }
        }
      `}</style>

      {toast && (
        <div className="fixed bottom-5 right-5 z-[9600] rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Khối nội dung Lý thuyết chuẩn khung xanh SGK Kết nối tri thức */}
      <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-2xs space-y-6">
        {/* Thanh điều hướng trên */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href={`/giai-sgk/${book.slug}/${lesson.lessonSlug}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-[#004d95] hover:text-[#004d95]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Về tổng hợp {lesson.title.split(":")[0]}</span>
          </Link>

          {firstItem && (
            <Link
              href={`/giai-sgk/${book.slug}/${firstItem.slug}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white transition"
            >
              <span>Làm bài tập ngay</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>

        {/* Tiêu đề H1 chuẩn SEO Lý thuyết */}
        <div className="border-b border-slate-100 pb-4 space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200 px-3 py-0.5 text-[11px] font-bold text-[#004d95]">
            <BookOpen className="h-3.5 w-3.5" />
            <span>Lý thuyết trọng tâm • {book.series}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#b45309] leading-snug">
            {theory.title}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {theory.summary}
          </p>
        </div>

        {/* Các khối Lý thuyết: Khung xanh chuẩn SGK + Ví dụ + Chú ý */}
        <div className="kntt-theory space-y-7">
          {theory.blocks.map((block, bIdx) => (
            <section key={bIdx} className="space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900">
                {block.heading}
              </h2>
              {block.subHeading && (
                <h3 className="text-[15px] font-bold italic text-[#004d95]">
                  {block.subHeading}
                </h3>
              )}

              {/* Khung hộp xanh nhạt chuẩn SGK + hình vẽ đặt bên phải khi có */}
              {block.diagramId ? (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  <div className="md:col-span-7 rounded-xl border-l-4 border-[#004d95] bg-[#eaf3fb] p-4 sm:p-5 space-y-2">
                    {block.boxTitle && (
                      <div className="text-xs font-extrabold uppercase tracking-wider text-[#004d95]">
                        {block.boxTitle}
                      </div>
                    )}
                    {block.boxContent.map((line, lIdx) => (
                      <MathBlock
                        key={lIdx}
                        text={line}
                        className="text-[15.5px] leading-[1.8] text-slate-900"
                      />
                    ))}
                  </div>
                  <div className="md:col-span-5">
                    <SgkDiagramBox
                      diagramId={block.diagramId}
                      caption={block.diagramCaption}
                      variant="theory"
                      compact
                    />
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border-l-4 border-[#004d95] bg-[#eaf3fb] p-4 sm:p-5 space-y-2">
                  {block.boxTitle && (
                    <div className="text-xs font-extrabold uppercase tracking-wider text-[#004d95]">
                      {block.boxTitle}
                    </div>
                  )}
                  {block.boxContent.map((line, lIdx) => (
                    <MathBlock
                      key={lIdx}
                      text={line}
                      className="text-[15.5px] leading-[1.8] text-slate-900"
                    />
                  ))}
                </div>
              )}

              {/* Ví dụ minh họa ngay bên dưới khung */}
              {block.example && block.example.length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-1.5">
                  <div className="text-xs font-extrabold uppercase tracking-wide text-emerald-700">
                    Ví dụ minh họa
                  </div>
                  {block.example.map((ex, eIdx) => (
                    <MathBlock
                      key={eIdx}
                      text={ex}
                      className="text-[15.5px] leading-[1.8] text-slate-800"
                    />
                  ))}
                </div>
              )}

              {/* Chú ý / Lỗi hay sai khi đi thi */}
              {block.note && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/75 px-4 py-3 flex items-start gap-2.5">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-1" />
                  <div className="text-[14.5px] leading-relaxed text-amber-950">
                    <span className="font-extrabold text-amber-800">Lưu ý: </span>
                    <MathBlock text={block.note} className="inline text-[14.5px]" />
                  </div>
                </div>
              )}
            </section>
          ))}
        </div>

        {/* Thanh hành động cuối phần Lý thuyết */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/ichat?q=${encodeURIComponent(
                `Giải thích dễ hiểu và cho thêm ví dụ về ${theory.title}`
              )}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-[#004d95] hover:bg-sky-100"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Hỏi Gia sư AI iChat thêm ví dụ</span>
            </Link>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800">
              <Award className="h-3.5 w-3.5 text-amber-600" />
              <span>Rương: {formatD10Wallet(vault.unlockedXu)}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={handleMarkLearned}
            className={
              "inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition cursor-pointer " +
              (isCompleted
                ? "bg-emerald-100 text-emerald-800"
                : "bg-[#f59e0b] text-slate-950 hover:bg-amber-400")
            }
          >
            <Shield className="h-3.5 w-3.5" />
            <span>
              {isCompleted
                ? "Đã thuộc lý thuyết (+5 Vàng)"
                : "Đánh dấu đã thuộc lý thuyết (+5 Vàng)"}
            </span>
          </button>
        </div>
      </article>

      {/* Khối Trắc nghiệm củng cố ngay sau Lý thuyết */}
      {lesson.quickQuizzes && lesson.quickQuizzes.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#004d95]">
              <HelpCircle className="h-5 w-5 text-amber-500" />
              <span>Kiểm tra nhanh kiến thức vừa học</span>
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
              <Sparkles className="h-3 w-3" />
              Chấm ngay tại chỗ
            </span>
          </div>

          <div className="space-y-4">
            {lesson.quickQuizzes.map((qz, qIdx) => {
              const picked = quizAnswers[qIdx];
              const answered = typeof picked === "number";
              const correct = answered && picked === qz.correctIndex;
              return (
                <div
                  key={qIdx}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
                >
                  <div className="flex items-start gap-2 text-sm font-bold text-slate-900">
                    <span className="rounded bg-[#004d95] px-2 py-0.5 text-xs font-extrabold text-white shrink-0">
                      Câu {qIdx + 1}
                    </span>
                    <MathBlock text={qz.question} className="text-[15px]" />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {qz.options.map((opt, oIdx) => {
                      const isThisPicked = picked === oIdx;
                      const isThisCorrect = oIdx === qz.correctIndex;
                      let btnClass =
                        "border-slate-200 bg-white text-slate-800 hover:border-[#0072bc]";
                      if (answered) {
                        if (isThisCorrect) {
                          btnClass =
                            "border-emerald-500 bg-emerald-50 text-emerald-900 font-bold";
                        } else if (isThisPicked) {
                          btnClass =
                            "border-rose-400 bg-rose-50 text-rose-900";
                        }
                      }
                      return (
                        <button
                          key={oIdx}
                          type="button"
                          onClick={() =>
                            setQuizAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                          }
                          className={
                            "flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs sm:text-sm transition cursor-pointer " +
                            btnClass
                          }
                        >
                          <span className="font-extrabold text-[#004d95]">
                            {String.fromCharCode(65 + oIdx)}.
                          </span>
                          <MathBlock text={opt} className="text-[14px]" />
                        </button>
                      );
                    })}
                  </div>
                  {answered && (
                    <div
                      className={
                        "rounded-lg px-3 py-2 text-xs flex items-start gap-2 " +
                        (correct
                          ? "bg-emerald-50 text-emerald-900 border border-emerald-200"
                          : "bg-rose-50 text-rose-900 border border-rose-200")
                      }
                    >
                      {correct ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="font-extrabold">
                          {correct ? "Chính xác! " : "Chưa đúng. "}
                        </span>
                        <MathBlock text={qz.explanation} className="inline text-[13px]" />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Khối Bài tiếp theo (dẫn thẳng sang các bài tập SGK của bài này giống Loigiaihay) */}
      <section className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
        <div className="bg-[#d97706] px-5 py-2.5 text-sm font-extrabold text-white flex items-center justify-between">
          <span>Bài tiếp theo — Giải bài tập {lesson.title}</span>
          <ArrowRight className="h-4 w-4" />
        </div>
        <div className="p-5 space-y-3 bg-emerald-50/25">
          <ul className="space-y-2.5">
            {lesson.items.map((it) => (
              <li key={it.slug} className="text-sm leading-relaxed">
                <Link
                  href={`/giai-sgk/${book.slug}/${it.slug}`}
                  className="font-bold text-emerald-700 hover:text-[#004d95] hover:underline"
                >
                  » Giải {it.label}
                </Link>
                <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                  {it.excerpt}
                </p>
              </li>
            ))}
          </ul>

          {nextLessons.length > 0 && (
            <div className="border-t border-slate-200/70 pt-3 space-y-1.5">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Các bài học kế tiếp
              </div>
              {nextLessons.map((nl) => (
                <Link
                  key={nl.slug}
                  href={`/giai-sgk/${book.slug}/${nl.slug}`}
                  className="block text-xs font-bold text-[#004d95] hover:underline"
                >
                  • {nl.title}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
