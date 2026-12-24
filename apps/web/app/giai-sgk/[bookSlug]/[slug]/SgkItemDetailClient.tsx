"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import ReactMarkdown from "react-markdown";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calculator,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Lightbulb,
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
  SgkExerciseItem,
  SgkLessonFile,
} from "../../../../lib/sgkStore";

interface SgkItemDetailClientProps {
  book: SgkBookManifest;
  lesson: SgkLessonFile;
  item: SgkExerciseItem;
  prevHref: string | null;
  prevLabel: string | null;
  nextHref: string | null;
  nextLabel: string | null;
  siblingItems: SgkExerciseItem[];
  nextLessons: SgkBookLessonRef[];
}

interface RewardVault {
  totalLockedXu: number;
  unlockedXu: number;
  completedKeys: string[];
}

const VAULT_STORAGE_KEY = "d10_reward_vault_v2";
const SGK_ITEM_BONUS_XU = 5 * XU_PER_VANG; // +5 Vàng (= 50 Bạc = 500 Xu) mỗi bài tập SGK hoàn thành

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

export default function SgkItemDetailClient({
  book,
  lesson,
  item,
  prevHref,
  prevLabel,
  nextHref,
  nextLabel,
  siblingItems,
  nextLessons,
}: SgkItemDetailClientProps) {
  const [hideSolution, setHideSolution] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [vault, setVault] = useState<RewardVault>({
    totalLockedXu: XU_PER_CP,
    unlockedXu: 0,
    completedKeys: [],
  });
  const [toast, setToast] = useState<string | null>(null);

  // Trạng thái trắc nghiệm nhanh
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});

  useEffect(() => {
    setVault(readVault());
  }, []);

  const itemRewardKey = `sgk:${book.slug}:${item.slug}`;
  const isCompleted = vault.completedKeys.includes(itemRewardKey);

  const handleMarkUnderstood = () => {
    if (isCompleted) {
      setToast("Bạn đã nhận +5 Vàng cho bài này rồi!");
      setTimeout(() => setToast(null), 2400);
      return;
    }
    const nextVault: RewardVault = {
      totalLockedXu: Math.max(vault.totalLockedXu, vault.unlockedXu + SGK_ITEM_BONUS_XU),
      unlockedXu: vault.unlockedXu + SGK_ITEM_BONUS_XU,
      completedKeys: [...vault.completedKeys, itemRewardKey],
    };
    setVault(nextVault);
    writeVault(nextVault);
    setToast("Chúc mừng! Đã cộng +5 Vàng (500 Xu) vào Rương thưởng!");
    setTimeout(() => setToast(null), 2600);
  };

  return (
    <div className="space-y-6">
      {/* Stylesheet chuẩn KNTT (khớp đồng bộ với /bai-viet/[slug]) */}
      <style jsx global>{`
        .kntt-solution h4 {
          margin-top: 1rem;
          margin-bottom: 0.35rem;
          font-size: 16px;
          font-weight: 800;
          color: #004d95;
          line-height: 1.5;
        }
        .kntt-solution h4:first-child {
          margin-top: 0.25rem;
        }
        .kntt-solution h4 .katex,
        .kntt-solution strong .katex {
          font-weight: 700;
        }
        .kntt-solution p {
          margin-top: 0.35rem;
          margin-bottom: 0.35rem;
        }
        .kntt-solution ul {
          margin-top: 0.35rem;
          margin-bottom: 0.45rem;
          padding-left: 1.35rem;
          list-style-type: disc;
        }
        .kntt-solution li {
          margin-top: 0.25rem;
          margin-bottom: 0.25rem;
        }
        .kntt-solution .katex-display {
          text-align: left !important;
          margin: 0.55rem 0 0.65rem 0 !important;
          padding: 0.25rem 0 0.35rem 1rem;
          max-width: 100%;
          overflow-x: auto;
          overflow-y: hidden;
          -webkit-overflow-scrolling: touch;
        }
        .kntt-solution .katex-display > .katex,
        .kntt-solution .katex-display > .katex > .katex-html {
          display: inline-block !important;
          text-align: left !important;
          white-space: nowrap !important;
        }
        @media (max-width: 640px) {
          .kntt-solution .katex-display {
            padding-left: 0.25rem;
            font-size: 0.92em;
          }
        }
      `}</style>

      {toast && (
        <div className="fixed bottom-5 right-5 z-[9600] rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl">
          {toast}
        </div>
      )}

      {/* Khối chính: Thanh Trang trước / Trang sau + Đề bài + Lời giải chi tiết */}
      <article className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7 shadow-2xs space-y-5">
        {/* Thanh điều hướng Trang trước / Trang sau */}
        <div className="flex items-center justify-between gap-3">
          {prevHref ? (
            <Link
              href={prevHref}
              title={prevLabel ?? "Trang trước"}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white transition shadow-2xs"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Trang trước</span>
            </Link>
          ) : (
            <span />
          )}

          <Link
            href={`/giai-sgk/${book.slug}/${lesson.lessonSlug}`}
            className="hidden sm:inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-bold text-slate-600 hover:border-[#0072bc] hover:text-[#004d95]"
          >
            Xem toàn bộ {lesson.title.split(":")[0]}
          </Link>

          {nextHref ? (
            <Link
              href={nextHref}
              title={nextLabel ?? "Trang sau"}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white transition shadow-2xs"
            >
              <span>Trang sau</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span />
          )}
        </div>

        {/* Tiêu đề bài học & nhãn bài tập chuẩn SEO */}
        <div className="space-y-2 border-b border-slate-100 pb-4">
          <div className="text-xs font-bold text-[#0072bc]">
            {lesson.seoTitle}
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-emerald-700 leading-snug">
            {item.label}
          </h1>
          <div className="pt-1">
            <MathBlock
              text={item.prompt.replace(/\n/g, "  \n")}
              className="text-[16px] leading-[1.8] text-slate-900 font-medium"
            />
            {item.diagramId && (
              <SgkDiagramBox
                diagramId={item.diagramId}
                caption={item.diagramCaption}
                variant="prompt"
              />
            )}
          </div>
        </div>

        {/* Thanh chế độ Tự làm / Xem lời giải + Rương thưởng nhỏ */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setHideSolution((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#004d95] hover:text-[#004d95] cursor-pointer"
            >
              {hideSolution ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>Hiện lời giải chi tiết</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>Ẩn lời giải để tự làm</span>
                </>
              )}
            </button>

            {item.hint && (
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span>{showHint ? "Ẩn gợi ý" : "Xem gợi ý"}</span>
              </button>
            )}

            <Link
              href={`/ichat?q=${encodeURIComponent(
                `Giảng lại chi tiết dễ hiểu ${item.label}: ${item.prompt}`
              )}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-[#004d95] hover:bg-sky-100"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>Hỏi iChat bài này</span>
            </Link>
          </div>

          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
            <Award className="h-3.5 w-3.5 text-amber-600" />
            <span>Rương: {formatD10Wallet(vault.unlockedXu)}</span>
          </div>
        </div>

        {/* Hộp Gợi ý */}
        {item.hint && showHint && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <div className="mb-1 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-amber-800">
              <Lightbulb className="h-3.5 w-3.5" />
              <span>Gợi ý hướng giải</span>
            </div>
            <MathBlock
              text={item.hint}
              className="text-[15px] leading-relaxed text-amber-950"
            />
          </div>
        )}

        {/* Khối Lời giải chi tiết */}
        {!hideSolution && (
          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/35 p-4 sm:p-5 space-y-3">
            <div className="text-sm font-extrabold text-emerald-700">
              Lời giải chi tiết:
            </div>
            {item.solutionDiagramId && (
              <SgkDiagramBox
                diagramId={item.solutionDiagramId}
                caption={item.solutionDiagramCaption}
                variant="solution"
              />
            )}
            <div className="kntt-solution space-y-1.5">
              {item.solution.map((step, idx) => (
                <MathBlock
                  key={idx}
                  text={step}
                  className="text-[16px] leading-[1.8] text-slate-800"
                />
              ))}
            </div>

            {item.huy990Tip && (
              <div className="mt-3 rounded-lg border border-sky-200 bg-sky-50/80 p-3 text-xs text-slate-700">
                <div className="mb-1 flex items-center gap-1.5 font-extrabold text-[#004d95]">
                  <Calculator className="h-3.5 w-3.5" />
                  <span>Mẹo kiểm tra nhanh bằng máy tính huy-990 PRO</span>
                </div>
                <MathBlock text={item.huy990Tip} className="text-[13.5px]" />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-emerald-200/60 pt-3">
              <span className="text-[11px] text-slate-500">
                Chuẩn trình bày SGK {book.series}
              </span>
              <button
                type="button"
                onClick={handleMarkUnderstood}
                className={
                  "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition cursor-pointer " +
                  (isCompleted
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-[#f59e0b] text-slate-950 hover:bg-amber-400")
                }
              >
                <Shield className="h-3.5 w-3.5" />
                <span>
                  {isCompleted
                    ? "Đã nhận +5 Vàng (500 Xu)"
                    : "Đánh dấu đã hiểu (+5 Vàng)"}
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Thanh Trang trước / Trang sau ở cuối bài */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          {prevHref ? (
            <Link
              href={prevHref}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Trang trước</span>
            </Link>
          ) : (
            <span />
          )}
          {nextHref ? (
            <Link
              href={nextHref}
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 px-4 py-1.5 text-xs font-bold text-white transition"
            >
              <span>Trang sau</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span />
          )}
        </div>
      </article>

      {/* Khối Trắc nghiệm nhanh cùng bài học (vượt trội hơn banner tĩnh của VietJack) */}
      {lesson.quickQuizzes && lesson.quickQuizzes.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#004d95]">
              <HelpCircle className="h-5 w-5 text-amber-500" />
              <span>Trắc nghiệm nhanh củng cố {lesson.title.split(":")[0]}</span>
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

      {/* Khối Internal Link Mesh: Lời giải bài tập khác cùng bài học */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <h2 className="text-base font-extrabold text-slate-900">
          Lời giải bài tập {lesson.title} khác:
        </h2>
        <ul className="space-y-2.5">
          {siblingItems.map((sib) => {
            const isCurrent = sib.slug === item.slug;
            return (
              <li key={sib.slug} className="text-sm leading-relaxed">
                <Link
                  href={`/giai-sgk/${book.slug}/${sib.slug}`}
                  className={
                    "font-bold hover:underline " +
                    (isCurrent
                      ? "text-[#004d95] underline"
                      : "text-emerald-700 hover:text-[#004d95]")
                  }
                >
                  {sib.label}:
                </Link>{" "}
                <span className="text-slate-600">{sib.excerpt}</span>
              </li>
            );
          })}
        </ul>

        {nextLessons.length > 0 && (
          <div className="border-t border-slate-100 pt-4 space-y-2">
            <h3 className="text-sm font-extrabold text-slate-900">
              Xem thêm lời giải bài tập {book.subject} {book.grade} Kết nối tri thức khác:
            </h3>
            <ul className="space-y-1.5">
              {nextLessons.map((nl) => (
                <li key={nl.slug}>
                  <Link
                    href={`/giai-sgk/${book.slug}/${nl.slug}`}
                    className="text-sm font-bold text-emerald-700 hover:text-[#004d95] hover:underline"
                  >
                    {book.subject} {book.grade} — {nl.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
