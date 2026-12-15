"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import GenerativeCards from "../../ichat/GenerativeCards";
import {
  verifyMathWithCas,
  type CasVerifyBlock,
  type GenerativeBlock,
} from "../../../lib/quantumMesh";

interface TopicInteractivePanelProps {
  blocks: GenerativeBlock[];
  defaultCasPrompt?: string;
  ichatSeedPrompt: string;
}

export default function TopicInteractivePanel({
  blocks,
  defaultCasPrompt,
  ichatSeedPrompt,
}: TopicInteractivePanelProps) {
  const router = useRouter();
  const [casInput, setCasInput] = useState(defaultCasPrompt ?? "");
  const [casResult, setCasResult] = useState<CasVerifyBlock | null>(() =>
    defaultCasPrompt ? verifyMathWithCas(defaultCasPrompt) : null
  );
  const [casError, setCasError] = useState<string | null>(null);

  const handleRunCas = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = casInput.trim();
    if (!cleaned) return;
    const verified = verifyMathWithCas(cleaned);
    if (verified) {
      setCasResult(verified);
      setCasError(null);
    } else {
      setCasResult(null);
      setCasError(
        "Chưa nhận diện được dạng đa thức/phương trình hỗ trợ. Hãy thử dạng: 'Phân tích đa thức x^2 - 5x + 6', 'Khai triển (x+2)^3', 'Chia đa thức (x^3-1) cho (x-1)' hoặc 'Giải phương trình 2x^2 - 5x + 2 = 0'."
      );
    }
  };

  const handleAskInIChat = (prompt: string) => {
    router.push(`/ichat?q=${encodeURIComponent(prompt)}`);
  };

  return (
    <div className="space-y-5">
      {/* Hộp thực hành CAS huy-990 PRO chạy tức thì 0đ trên trình duyệt */}
      {defaultCasPrompt && (
        <div className="rounded-2xl bg-white border border-emerald-200 p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-emerald-900">
              ⚡ Thử kiểm chứng trực tiếp bằng lõi CAS huy-990 PRO (0đ • Tức thì)
            </h2>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
              Không làm tròn
            </span>
          </div>

          <form onSubmit={handleRunCas} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={casInput}
              onChange={(e) => setCasInput(e.target.value)}
              placeholder="VD: Phân tích đa thức x^2 - 7x + 12 hoặc Giải phương trình x^2 - 4x + 3 = 0"
              className="flex-1 rounded-xl border border-emerald-200 bg-emerald-50/40 px-3.5 py-2 text-sm text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
            />
            <button
              type="submit"
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs md:text-sm px-4 py-2.5 transition cursor-pointer shrink-0"
            >
              Kiểm chứng CAS →
            </button>
          </form>

          {casResult && (
            <GenerativeCards
              blocks={[casResult]}
              onAskFollowUp={handleAskInIChat}
            />
          )}

          {casError && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {casError}
            </p>
          )}
        </div>
      )}

      {/* Thẻ tương tác GenerativeCards (Hướng dẫn bấm huy-990 PRO, Quiz 4 đáp án, Lộ trình) */}
      {blocks.length > 0 && (
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
          <h2 className="text-base font-extrabold text-slate-900 mb-1">
            🎯 Thực hành tương tác &amp; Kiểm tra hiểu bài
          </h2>
          <p className="text-xs text-slate-500">
            Làm nhanh câu hỏi trắc nghiệm và thực hành bấm máy tính ngay bên dưới:
          </p>
          <GenerativeCards blocks={blocks} onAskFollowUp={handleAskInIChat} />
        </div>
      )}

      {/* Nút hỏi tiếp trên iChat với câu hỏi đã nạp sẵn */}
      <div className="rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 p-5 text-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <h3 className="text-sm md:text-base font-extrabold">
            Cần giải thêm bài tập SGK hoặc bài nâng cao dạng này?
          </h3>
          <p className="text-xs text-blue-100 mt-0.5">
            Mở Gia sư AI iChat (Gemini 4 + CAS xác thực) đã khóa sẵn đúng tọa độ kiến thức.
          </p>
        </div>
        <button
          type="button"
          onClick={() => handleAskInIChat(ichatSeedPrompt)}
          className="rounded-xl bg-amber-400 hover:bg-amber-300 text-blue-950 font-extrabold text-xs md:text-sm px-4 py-2.5 transition cursor-pointer shrink-0"
        >
          ✨ Hỏi ngay trên iChat →
        </button>
      </div>
    </div>
  );
}
