"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Award,
  Calculator,
  CheckCircle2,
  Coins,
  GraduationCap,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import type {
  CasVerifyBlock,
  CourseCardBlock,
  GenerativeBlock,
  Huy990GuideBlock,
  InteractiveQuizBlock,
} from "../../lib/quantumMesh";
import {
  d10GameStore,
  getTodayDateKey,
  type StudyRewardGrantResult,
} from "../schooli-os/games/gameStore";

interface GenerativeCardsProps {
  blocks?: GenerativeBlock[];
  onAskFollowUp: (prompt: string) => void;
}

function CasVerifyCard({ block }: { block: CasVerifyBlock }) {
  return (
    <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/70 p-3.5 text-slate-800 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-[11px] text-white">
            ✓
          </span>
          <span>{block.title}</span>
        </div>
        <Link
          href={block.calculatorHref}
          className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 underline underline-offset-2"
        >
          Mở huy-990 PRO →
        </Link>
      </div>

      <div className="grid gap-1.5 rounded-lg bg-white/90 border border-emerald-100 px-3 py-2 text-xs md:text-sm font-mono">
        <div className="text-slate-500">
          Đầu vào: <span className="text-slate-800 font-semibold">{block.inputExpression}</span>
        </div>
        <div className="text-emerald-800 font-bold text-sm md:text-base break-words">
          ⇒ {block.verifiedText}
        </div>
        {block.rootsSummary && (
          <div className="text-indigo-700 font-sans text-xs md:text-sm font-semibold pt-1 border-t border-emerald-100">
            {block.rootsSummary}
          </div>
        )}
      </div>

      <p className="mt-2 text-[11px] text-emerald-800/80">{block.note}</p>
    </div>
  );
}

function Huy990GuideCard({ block }: { block: Huy990GuideBlock }) {
  return (
    <div className="rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50/90 to-indigo-50/60 p-3.5 text-slate-800 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="text-xs font-bold text-[#005896] flex items-center gap-1.5">
          <Calculator className="w-4 h-4 text-[#0072bc]" />
          <span>{block.title}</span>
        </div>
        <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800">
          {block.modeName}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 my-2">
        {block.keys.map((keyLabel, idx) => (
          <React.Fragment key={`${block.nodeId}-k-${idx}`}>
            <span className="inline-flex items-center rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-800 shadow-2xs">
              {keyLabel}
            </span>
            {idx < block.keys.length - 1 && (
              <span className="text-blue-400 text-xs font-bold">→</span>
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-blue-100/80">
        <p className="text-[11px] text-slate-600 flex-1 min-w-[180px]">{block.tip}</p>
        <Link
          href={block.calculatorHref}
          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 px-2.5 py-1 text-[11px] font-semibold text-white transition"
        >
          Thực hành ngay
        </Link>
      </div>
    </div>
  );
}

function InteractiveQuizCard({
  block,
  onAskFollowUp,
}: {
  block: InteractiveQuizBlock;
  onAskFollowUp: (prompt: string) => void;
}) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [rewardInfo, setRewardInfo] = useState<StudyRewardGrantResult | null>(null);
  const answered = selectedIdx !== null;
  const isCorrect = selectedIdx === block.correctIndex;
  const labels = ["A", "B", "C", "D"] as const;

  const handlePickOption = (idx: number) => {
    if (answered) return;
    setSelectedIdx(idx);
    if (idx === block.correctIndex) {
      const todayKey = getTodayDateKey();
      const isKnowledgePage =
        typeof window !== "undefined" &&
        window.location.pathname.startsWith("/tri-thuc");
      const res = d10GameStore.grantStudyReward({
        rewardKey: `quiz:${block.nodeId}:${todayKey}`,
        source: isKnowledgePage ? "knowledge_quiz" : "ichat_quiz",
        label: `Trả lời đúng Quiz (${block.nodeId})`,
        coins: 35,
        passXp: 45,
        refillHeart: true,
      });
      setRewardInfo(res);
    }
  };

  return (
    <div className="rounded-xl border border-violet-200 bg-gradient-to-br from-violet-50/90 to-fuchsia-50/50 p-3.5 text-slate-800 shadow-2xs">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-900">
          <HelpCircle className="w-4 h-4 text-[#0072bc]" />
          <span>Kiểm tra hiểu bài nhanh (Generative Quiz)</span>
        </span>
        {answered && (
          <span
            className={
              "rounded-full px-2 py-0.5 text-[10px] font-bold " +
              (isCorrect
                ? "bg-emerald-100 text-emerald-800"
                : "bg-rose-100 text-rose-800")
            }
          >
            {isCorrect ? "Chính xác!" : "Thử xem lại nhé"}
          </span>
        )}
      </div>

      <p className="text-xs md:text-sm font-semibold text-slate-800 mb-2.5">
        {block.question}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {block.options.map((opt, idx) => {
          const isThisCorrect = idx === block.correctIndex;
          const isThisPicked = idx === selectedIdx;
          let btnClass =
            "border-violet-200 bg-white hover:border-violet-400 hover:bg-violet-50 text-slate-800";
          if (answered) {
            if (isThisCorrect) {
              btnClass = "border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold";
            } else if (isThisPicked) {
              btnClass = "border-rose-400 bg-rose-50 text-rose-900";
            } else {
              btnClass = "border-slate-200 bg-white/60 text-slate-400";
            }
          }

          return (
            <button
              key={`${block.nodeId}-opt-${idx}`}
              type="button"
              onClick={() => handlePickOption(idx)}
              disabled={answered}
              className={
                "flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-xs md:text-sm transition " +
                (answered ? "cursor-default " : "cursor-pointer ") +
                btnClass
              }
            >
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-700">
                {labels[idx]}
              </span>
              <span className="break-words">{opt}</span>
            </button>
          );
        })}
      </div>

      {answered && (
        <div className="mt-2.5 rounded-lg bg-white/90 border border-violet-100 p-2.5 text-xs text-slate-700 space-y-2">
          <p>
            <strong className="text-violet-900">Giải thích:</strong> {block.explanation}
          </p>
          {isCorrect && rewardInfo && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] text-amber-900">
              {rewardInfo.granted ? (
                <span className="inline-flex items-center gap-1.5 font-bold">
                  <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>
                    +{rewardInfo.coins} Xu &amp; +{rewardInfo.passXp} Season Pass XP
                    {rewardInfo.heartRefilled ? " • +1 Tim D10 Crush" : ""} đã vào Ví Games D10hub
                  </span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>
                    Bạn đã nhận thưởng Quiz này hôm nay (Ví hiện có <strong>{rewardInfo.totalCoins} Xu</strong>).
                  </span>
                </span>
              )}
              <Link
                href="/schooli-os?app=d10-games"
                className="font-bold text-[#0072bc] hover:underline"
              >
                Mở Games D10hub &rarr;
              </Link>
            </div>
          )}
          <button
            type="button"
            onClick={() => onAskFollowUp(block.followUpPrompt)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0072bc] hover:bg-[#005896] px-3 py-1.5 text-[11px] font-semibold text-white transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Hỏi AI thêm bài tương tự</span>
          </button>
        </div>
      )}
    </div>
  );
}

function CourseGroundTruthCard({ block }: { block: CourseCardBlock }) {
  return (
    <div className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50/90 to-orange-50/60 p-3.5 text-slate-800 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
        <div className="inline-flex items-center gap-1.5 text-xs md:text-sm font-bold text-amber-950">
          <GraduationCap className="w-4 h-4 text-amber-700 shrink-0" />
          <span>{block.title}</span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-200/80 px-2 py-0.5 text-[10px] font-bold text-amber-900">
          <Award className="w-3 h-3" />
          <span>{block.badge}</span>
        </span>
      </div>

      <div className="text-[11px] text-amber-900/90 mb-2">
        <strong>Đối tượng:</strong> {block.targetAudience} •{" "}
        <strong>Chi phí:</strong> {block.priceLabel}
      </div>

      <ul className="list-disc pl-4 space-y-1 text-xs text-slate-700 mb-3">
        {block.highlights.map((item, idx) => (
          <li key={`${block.nodeId}-h-${idx}`}>{item}</li>
        ))}
      </ul>

      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] text-slate-500">
          Dữ liệu chính thức từ Hệ thống Điểm 10+ (Zero-Hallucination)
        </span>
        <Link
          href={block.ctaHref}
          className="inline-flex items-center gap-1 rounded-lg bg-amber-600 hover:bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white transition"
        >
          {block.ctaLabel} →
        </Link>
      </div>
    </div>
  );
}

export default function GenerativeCards({
  blocks,
  onAskFollowUp,
}: GenerativeCardsProps) {
  if (!blocks || blocks.length === 0) return null;

  return (
    <div className="mt-3 pt-3 border-t border-slate-100 space-y-2.5">
      {blocks.map((block, idx) => {
        if (block.type === "cas_verify") {
          return <CasVerifyCard key={`cas-${idx}`} block={block} />;
        }
        if (block.type === "huy990_guide") {
          return <Huy990GuideCard key={`huy990-${block.nodeId}-${idx}`} block={block} />;
        }
        if (block.type === "interactive_quiz") {
          return (
            <InteractiveQuizCard
              key={`quiz-${block.nodeId}-${idx}`}
              block={block}
              onAskFollowUp={onAskFollowUp}
            />
          );
        }
        return <CourseGroundTruthCard key={`course-${block.nodeId}-${idx}`} block={block} />;
      })}
    </div>
  );
}
