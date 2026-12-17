"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  Send,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import type { DesignAiAction } from "../api/design-ai/route";

export interface DesignAiMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  model?: string;
  actionsCount?: number;
}

interface ByokConfig {
  provider: "auto" | "gemini" | "openai" | "huggingface";
  apiKey: string;
}

const BYOK_STORAGE_KEY = "d10_design_ai_byok_v1";

interface DesignAiCopilotPanelProps {
  open: boolean;
  mode: "ps26" | "design26";
  docSummary: string;
  onClose: () => void;
  onExecuteActions: (actions: DesignAiAction[]) => Promise<string[]>;
  onUndoLast?: () => void;
}

const QUICK_PROMPTS_PS26 = [
  "Tạo ảnh chân dung 1 cô gái Hàn Quốc ánh sáng studio dịu nhẹ",
  "Tone điện ảnh tối hơn 15% + Vignette + sắc nét HD",
  "Khớp ánh sáng nền & tạo bóng đổ 3D thực (Harmonize)",
  "Tách nền chủ thể trong suốt PNG",
  'Thêm chữ uốn vòng cung màu vàng "ĐIỂM 10⁺ PRO" ở trên',
  "Chuyển ảnh thành tranh sơn dầu nghệ thuật",
];

const QUICK_PROMPTS_DESIGN26 = [
  "Tạo ảnh 1 cô gái Hàn Quốc phong cách hiện đại làm ảnh minh họa",
  "Đổi nền sang xanh Điểm 10⁺ và chữ tiêu đề màu vàng kim",
  "Tone điện ảnh tối hơn 15%, đẩy chữ lên góc trên trái và thêm bóng đổ mềm",
  "Tách nền ảnh đang chọn và thêm phát sáng Neon Xanh",
  'Thêm tiêu đề mới "ÔN THI VÀO 10 ĐẠT 9+" nổi bật ở trên cùng',
];

export default function DesignAiCopilotPanel({
  open,
  mode,
  docSummary,
  onClose,
  onExecuteActions,
  onUndoLast,
}: DesignAiCopilotPanelProps) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [showByok, setShowByok] = useState(false);
  const [byok, setByok] = useState<ByokConfig>({ provider: "auto", apiKey: "" });
  const [messages, setMessages] = useState<DesignAiMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text:
        mode === "ps26"
          ? "Chào bạn! Tôi là AI Copilot điều khiển trực tiếp Photosop 26 pro. Hãy ra lệnh bằng tiếng Việt — mọi bước đều không phá hủy và có thể Undo 1 chạm."
          : "Chào bạn! Tôi là AI Agent thao tác trực tiếp trên cây JSON của Design 26 Pro. Gõ yêu cầu để AI tự chỉnh chữ, nền, màu, bóng đổ mà bạn vẫn kéo lại từng thanh trượt thoải mái.",
    },
  ]);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(BYOK_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ByokConfig>;
        setByok({
          provider:
            parsed.provider === "gemini" ||
            parsed.provider === "openai" ||
            parsed.provider === "huggingface"
              ? parsed.provider
              : "auto",
          apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey : "",
        });
      }
    } catch {
      // ignore
    }
  }, []);

  const saveByok = (next: ByokConfig) => {
    setByok(next);
    try {
      window.localStorage.setItem(BYOK_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  if (!open) return null;

  const handleSend = async (customPrompt?: string) => {
    const prompt = (customPrompt ?? input).trim();
    if (!prompt || loading) return;

    setInput("");
    setMessages((prev) => [
      ...prev,
      { id: `u_${Date.now()}`, role: "user", text: prompt },
    ]);
    setLoading(true);

    try {
      const res = await fetch("/api/design-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          mode,
          docSummary,
          byokProvider:
            byok.provider === "gemini" || byok.provider === "openai"
              ? byok.provider
              : "auto",
          byokKey:
            byok.provider === "gemini" || byok.provider === "openai"
              ? byok.apiKey
              : "",
        }),
      });
      const data = (await res.json()) as {
        explanation?: string;
        actions?: DesignAiAction[];
        usedModel?: string;
        error?: string;
      };

      if (!res.ok || !Array.isArray(data.actions)) {
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: "assistant",
            text: data.error || "AI chưa hiểu lệnh này — hãy diễn đạt cụ thể hơn nhé!",
          },
        ]);
      } else {
        const logs = await onExecuteActions(data.actions);
        const detail =
          logs.length > 0 ? `\n• ${logs.join("\n• ")}` : "";
        setMessages((prev) => [
          ...prev,
          {
            id: `a_${Date.now()}`,
            role: "assistant",
            text: `${data.explanation ?? "Đã áp dụng chỉnh sửa!"}${detail}`,
            model: data.usedModel,
            actionsCount: data.actions?.length ?? 0,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `net_${Date.now()}`,
          role: "assistant",
          text: "Lỗi kết nối tới /api/design-ai — vui lòng thử lại.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = mode === "ps26" ? QUICK_PROMPTS_PS26 : QUICK_PROMPTS_DESIGN26;

  return (
    <div className="fixed bottom-9 right-4 sm:right-[316px] z-50 w-[340px] max-w-[94vw] rounded-2xl bg-[#1f2128] border border-teal-400/45 shadow-[0_24px_70px_rgba(0,0,0,0.85)] flex flex-col overflow-hidden text-xs text-gray-100">
      {/* Header */}
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-[#0f766e]/40 via-[#1f2128] to-[#0284c7]/35 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-lg bg-gradient-to-br from-teal-400 to-sky-400 text-slate-950 flex items-center justify-center shadow">
            <Sparkles className="w-3.5 h-3.5" />
          </span>
          <div>
            <div className="font-extrabold text-white text-xs leading-tight">
              AI Copilot ({mode === "ps26" ? "Photosop 26" : "Design 26 JSON"})
            </div>
            <div className="text-[9px] text-teal-300/90">
              {byok.provider !== "auto" && byok.apiKey.trim().length > 10
                ? `BYOK: ${byok.provider.toUpperCase()} cá nhân`
                : "Multi-Model Router • Hệ thống D10"}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setShowByok((v) => !v)}
            title="Cài đặt BYOK — Dán API Key cá nhân (Gemini / OpenAI)"
            className={
              "p-1.5 rounded-lg border text-[10px] inline-flex items-center gap-1 cursor-pointer " +
              (showByok || byok.provider !== "auto"
                ? "bg-amber-400/20 border-amber-400/50 text-amber-300 font-bold"
                : "bg-white/5 border-white/10 text-gray-300 hover:text-white")
            }
          >
            <KeyRound className="w-3 h-3" />
            <span>BYOK</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Ngăn cấu hình BYOK (Bring Your Own Key) */}
      {showByok && (
        <div className="p-3 bg-[#17191f] border-b border-white/10 space-y-2 text-[11px]">
          <div className="flex items-center justify-between">
            <span className="font-bold text-amber-300">
              BYOK — Tự gắn API Key cá nhân (Không lưu server)
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1">
            {(
              [
                { id: "auto", lbl: "Mặc định D10" },
                { id: "huggingface", lbl: "HF Free (Ảnh 0đ)" },
                { id: "gemini", lbl: "Gemini Paid Key" },
                { id: "openai", lbl: "OpenAI Key" },
              ] as const
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => saveByok({ ...byok, provider: p.id })}
                className={
                  "rounded py-1 text-[10px] font-bold border cursor-pointer " +
                  (byok.provider === p.id
                    ? "bg-teal-500/20 border-teal-400 text-white"
                    : "bg-[#232630] border-white/10 text-gray-400")
                }
              >
                {p.lbl}
              </button>
            ))}
          </div>
          {byok.provider !== "auto" && (
            <input
              type="password"
              value={byok.apiKey}
              onChange={(e) => saveByok({ ...byok, apiKey: e.target.value })}
              placeholder={
                byok.provider === "huggingface"
                  ? "Dán Hugging Face Token miễn phí (hf_...)"
                  : byok.provider === "gemini"
                    ? "Dán Gemini Paid API Key (AIza...)"
                    : "Dán OpenAI API Key (sk-...)"
              }
              className="w-full rounded bg-[#232630] border border-white/15 px-2.5 py-1.5 text-[11px] font-mono text-white focus:outline-none focus:border-teal-400"
            />
          )}
          <p className="text-[9px] text-gray-400 leading-relaxed">
            {byok.provider === "huggingface"
              ? "Tạo token miễn phí (Read) tại huggingface.co/settings/tokens rồi dán vào đây để tạo ảnh FLUX siêu nét 0đ!"
              : "Key chỉ lưu trong localStorage trình duyệt của bạn, không lưu trên server."}
          </p>
        </div>
      )}

      {/* Nhật ký tin nhắn & hành động AI */}
      <div className="h-56 overflow-y-auto p-3 space-y-2.5">
        {messages.map((m) => (
          <div
            key={m.id}
            className={
              "rounded-xl px-3 py-2 text-[11px] leading-relaxed whitespace-pre-line " +
              (m.role === "user"
                ? "bg-teal-600/30 border border-teal-400/35 text-white ml-6"
                : "bg-[#282b34] border border-white/10 text-gray-200 mr-4")
            }
          >
            <div>{m.text}</div>
            {m.role === "assistant" && m.model && (
              <div className="mt-1.5 pt-1 border-t border-white/10 flex items-center justify-between text-[9px] text-teal-300">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>
                    {m.model} • {m.actionsCount ?? 0} lệnh
                  </span>
                </span>
                {onUndoLast && (
                  <button
                    type="button"
                    onClick={onUndoLast}
                    className="inline-flex items-center gap-0.5 text-amber-300 hover:text-amber-200 font-bold cursor-pointer"
                  >
                    <Undo2 className="w-2.5 h-2.5" />
                    <span>Undo</span>
                  </button>
                )}
              </div>
            )}
          </div>
        ))}
        {loading && (
          <div className="inline-flex items-center gap-2 text-[11px] text-teal-300 px-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>AI đang phân tích &amp; điều khiển lớp...</span>
          </div>
        )}
      </div>

      {/* Gợi ý lệnh nhanh 1 chạm */}
      <div className="px-3 pb-2 flex flex-wrap gap-1">
        {quickPrompts.slice(0, 4).map((qp) => (
          <button
            key={qp}
            type="button"
            disabled={loading}
            onClick={() => void handleSend(qp)}
            className="rounded-full bg-[#2a2d37] hover:bg-teal-500/25 border border-white/10 hover:border-teal-400/50 px-2.5 py-1 text-[10px] text-gray-200 truncate max-w-full cursor-pointer"
            title={qp}
          >
            ✨ {qp}
          </button>
        ))}
      </div>

      {/* Thanh nhập lệnh */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        className="p-2.5 bg-[#17191f] border-t border-white/10 flex items-center gap-1.5"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Gõ yêu cầu chỉnh ảnh / thiết kế bằng tiếng Việt..."
          className="flex-1 rounded-lg bg-[#252832] border border-white/15 px-3 py-1.5 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-teal-400"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="w-8 h-8 rounded-lg bg-gradient-to-r from-teal-500 to-sky-500 hover:brightness-110 disabled:opacity-40 text-slate-950 flex items-center justify-center cursor-pointer shrink-0"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}
