"use client";

import { useState, useRef, useEffect } from "react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";

export type IChatModelId =
  | "auto"
  | "gemini-3.5-flash-lite"
  | "gemini-4-hydrogen"
  | "gemini-4-neon"
  | "gemini-4-carbon";

export type IChatThinkingLevel = "minimal" | "low" | "medium" | "high";

interface ModelOption {
  id: IChatModelId;
  shortName: string;
  title: string;
  subtitle: string;
  badge?: string;
}

export const MODEL_OPTIONS: ModelOption[] = [
  {
    id: "auto",
    shortName: "Tự động",
    title: "Tự động",
    subtitle: "Thích ứng với nhu cầu của bạn",
  },
  {
    id: "gemini-3.5-flash-lite",
    shortName: "Siêu tốc",
    title: "Trả lời siêu tốc",
    subtitle: "3.5 Flash-Lite • Phản hồi tức thì",
    badge: "Fast",
  },
  {
    id: "gemini-4-hydrogen",
    shortName: "Hydrogen",
    title: "Trợ giúp hằng ngày",
    subtitle: "4 Hydrogen • Chuẩn SGK KNTT",
  },
  {
    id: "gemini-4-neon",
    shortName: "Neon",
    title: "Phân tích sâu hơn",
    subtitle: "4 Neon • Chuyên gia đa môn",
    badge: "Expert",
  },
  {
    id: "gemini-4-carbon",
    shortName: "Carbon",
    title: "Lập trình & xử lý phức tạp",
    subtitle: "4 Carbon • Tư duy chuyên sâu",
    badge: "Heavy",
  },
];

export const THINKING_LEVEL_OPTIONS: {
  id: IChatThinkingLevel;
  label: string;
  shortLabel: string;
  desc: string;
}[] = [
  {
    id: "minimal",
    label: "Tối giản",
    shortLabel: "",
    desc: "Phản hồi nhanh nhất, trực diện",
  },
  {
    id: "low",
    label: "Thấp",
    shortLabel: "Thấp",
    desc: "Kiểm tra các bước cơ bản",
  },
  {
    id: "medium",
    label: "Trung bình",
    shortLabel: "Vừa",
    desc: "Cân bằng tốc độ và lập luận",
  },
  {
    id: "high",
    label: "Cao (Suy luận sâu)",
    shortLabel: "Cao",
    desc: "Tư duy đa bước cho bài khó & code",
  },
];

interface IChatModelPickerProps {
  model: IChatModelId;
  thinkingLevel: IChatThinkingLevel;
  onChangeModel: (m: IChatModelId) => void;
  onChangeThinkingLevel: (lvl: IChatThinkingLevel) => void;
  disabled?: boolean;
}

export default function IChatModelPicker({
  model,
  thinkingLevel,
  onChangeModel,
  onChangeThinkingLevel,
  disabled,
}: IChatModelPickerProps) {
  const [open, setOpen] = useState(false);
  const [showThinkingSub, setShowThinkingSub] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
        setShowThinkingSub(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setShowThinkingSub(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onEsc);
    };
  }, [open]);

  const activeOpt =
    MODEL_OPTIONS.find((m) => m.id === model) || MODEL_OPTIONS[0]!;
  const activeThink =
    THINKING_LEVEL_OPTIONS.find((t) => t.id === thinkingLevel) ||
    THINKING_LEVEL_OPTIONS[2]!;

  const pillLabel =
    thinkingLevel === "high"
      ? `${activeOpt.shortName} Cao`
      : activeOpt.shortName;

  return (
    <div ref={containerRef} className="relative shrink-0">
      {/* Nút thả kiểu pill giống Google Gemini & Grok */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setOpen((v) => !v);
          setShowThinkingSub(false);
        }}
        title={`Mô hình: ${activeOpt.title} • Cấp độ tư duy: ${activeThink.label}`}
        className={
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition border cursor-pointer disabled:opacity-50 " +
          (open
            ? "bg-slate-200/90 border-slate-300 text-slate-900"
            : thinkingLevel === "high"
              ? "bg-sky-50 border-sky-200 text-[#005896] hover:bg-sky-100"
              : "bg-slate-100/90 border-slate-200 text-slate-700 hover:bg-slate-200/80")
        }
      >
        <span className="max-w-[112px] truncate">{pillLabel}</span>
        <ChevronDown
          className={
            "w-3.5 h-3.5 text-slate-500 transition-transform duration-150 " +
            (open ? "rotate-180" : "")
          }
        />
      </button>

      {/* Menu thả nổi phía trên thanh nhập liệu */}
      {open && (
        <div className="absolute bottom-full right-0 mb-2.5 z-50 flex flex-col sm:flex-row-reverse items-end gap-2">
          {/* Danh sách mô hình */}
          <div className="w-[276px] rounded-2xl bg-white border border-slate-200/90 shadow-xl py-2 text-slate-800">
            <div className="px-3.5 pb-1.5 pt-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Chọn mô hình AI
            </div>

            {MODEL_OPTIONS.map((opt) => {
              const selected = opt.id === model;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onMouseEnter={() => setShowThinkingSub(false)}
                  onClick={() => {
                    onChangeModel(opt.id);
                    setOpen(false);
                    setShowThinkingSub(false);
                  }}
                  className={
                    "w-full px-3.5 py-2 flex items-start gap-2.5 text-left transition cursor-pointer " +
                    (selected ? "bg-sky-50/80" : "hover:bg-slate-100/80")
                  }
                >
                  <span className="w-4 h-4 mt-0.5 flex items-center justify-center shrink-0 text-[#0072bc]">
                    {selected && <Check className="w-4 h-4 stroke-[2.5]" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={
                          "text-[13px] leading-snug " +
                          (selected
                            ? "font-bold text-[#005896]"
                            : "font-semibold text-slate-800")
                        }
                      >
                        {opt.title}
                      </span>
                      {opt.badge && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 shrink-0">
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-tight">
                      {opt.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}

            <div className="my-1.5 border-t border-slate-100" />

            {/* Mục Cấp độ tư duy › (giống ảnh Google Gemini) */}
            <button
              type="button"
              onMouseEnter={() => setShowThinkingSub(true)}
              onClick={() => setShowThinkingSub((v) => !v)}
              className={
                "w-full px-3.5 py-2 flex items-center justify-between text-[13px] font-semibold transition cursor-pointer " +
                (showThinkingSub
                  ? "bg-sky-50 text-[#005896]"
                  : "text-slate-700 hover:bg-slate-100/80")
              }
            >
              <span className="pl-6">Cấp độ tư duy</span>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                <span>{activeThink.label.split(" ")[0]}</span>
                <ChevronRight className="w-4 h-4 text-slate-400" />
              </span>
            </button>
          </div>

          {/* Menu con: Cấp độ tư duy */}
          {showThinkingSub && (
            <div className="w-[244px] rounded-2xl bg-white border border-slate-200/90 shadow-xl py-2 text-slate-800">
              <div className="px-3.5 pb-1.5 pt-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Cấp độ tư duy
              </div>
              {THINKING_LEVEL_OPTIONS.map((lvl) => {
                const selected = lvl.id === thinkingLevel;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => {
                      onChangeThinkingLevel(lvl.id);
                      setOpen(false);
                      setShowThinkingSub(false);
                    }}
                    className={
                      "w-full px-3.5 py-2 flex items-start gap-2.5 text-left transition cursor-pointer " +
                      (selected ? "bg-sky-50/80" : "hover:bg-slate-100/80")
                    }
                  >
                    <span className="w-4 h-4 mt-0.5 flex items-center justify-center shrink-0 text-[#0072bc]">
                      {selected && <Check className="w-4 h-4 stroke-[2.5]" />}
                    </span>
                    <div className="min-w-0">
                      <p
                        className={
                          "text-[13px] leading-snug " +
                          (selected
                            ? "font-bold text-[#005896]"
                            : "font-semibold text-slate-800")
                        }
                      >
                        {lvl.label}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-tight">
                        {lvl.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
