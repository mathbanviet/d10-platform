"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/core";
import {
  Check,
  Copy,
  FilePlus2,
  Loader2,
  Replace,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { mdToHtml } from "./wordUtils";

interface WordAiCopilotProps {
  editor: Editor | null;
  docTitle: string;
  onClose: () => void;
}

const QUICK_ACTIONS: { id: string; label: string; prompt: string }[] = [
  {
    id: "fix",
    label: "Sửa chính tả & diễn đạt",
    prompt:
      "Hãy sửa lỗi chính tả, ngữ pháp và trau chuốt lại đoạn văn sau bằng tiếng Việt tự nhiên, giữ nguyên ý chính. Chỉ trả về văn bản đã sửa:",
  },
  {
    id: "formal",
    label: "Viết trang trọng (Hành chính)",
    prompt:
      "Hãy viết lại đoạn văn sau theo văn phong hành chính – học thuật trang trọng, chuẩn mực tiếng Việt. Chỉ trả về nội dung đã viết lại:",
  },
  {
    id: "continue",
    label: "Viết tiếp mạch văn",
    prompt:
      "Hãy viết tiếp 1–2 đoạn văn mạch lạc, hợp lý nối tiếp ngay sau nội dung hiện có (chỉ trả về phần viết tiếp):",
  },
  {
    id: "summary",
    label: "Tóm tắt gạch đầu dòng",
    prompt:
      "Hãy tóm tắt nội dung sau thành 3–5 ý trọng tâm dạng danh sách gạch đầu dòng ngắn gọn, rõ ràng:",
  },
  {
    id: "translate",
    label: "Dịch Việt ↔ Anh chuẩn",
    prompt:
      "Nếu văn bản sau là tiếng Việt hãy dịch sang tiếng Anh học thuật tự nhiên; nếu là tiếng Anh hãy dịch sang tiếng Việt tự nhiên. Chỉ trả về bản dịch:",
  },
  {
    id: "exam",
    label: "Soạn câu hỏi ôn tập",
    prompt:
      "Dựa vào nội dung văn bản sau, hãy soạn 4 câu hỏi trắc nghiệm khách quan (A, B, C, D) kèm đáp án đúng ở cuối:",
  },
];

/** Bảng Trợ lý AI Copilot tích hợp ngay trong WordDocs 365 (gọi /api/chat). */
export function WordAiCopilot({ editor, docTitle, onClose }: WordAiCopilotProps) {
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const getContextText = () => {
    if (!editor) return "";
    const { from, to } = editor.state.selection;
    const selected =
      to > from ? editor.state.doc.textBetween(from, to, "\n").trim() : "";
    if (selected) return selected.slice(0, 5000);
    return editor.getText().trim().slice(0, 5000);
  };

  const runAi = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || busy) return;
    setBusy(true);
    setError("");
    setResult("");
    try {
      const ctxText = getContextText();
      const message = ctxText
        ? `${clean}\n\n--- NỘI DUNG TÀI LIỆU "${docTitle}" ---\n${ctxText}`
        : `${clean}\n\n(Tên tài liệu hiện tại: "${docTitle}". Hãy soạn nội dung hoàn chỉnh bằng Markdown sạch để chèn thẳng vào Word.)`;
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          grade: "Giáo sư",
          subject: "auto",
          model: "gemini-4-hydrogen",
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (data.reply) {
        setResult(data.reply.trim());
      } else {
        setError(data.error || "Chưa nhận được phản hồi từ AI, bạn thử lại nhé.");
      }
    } catch {
      setError("Lỗi kết nối máy chủ AI.");
    } finally {
      setBusy(false);
    }
  };

  const insertAtCursor = () => {
    if (!editor || !result) return;
    editor.chain().focus().insertContent(mdToHtml(result)).run();
  };

  const replaceSelection = () => {
    if (!editor || !result) return;
    const { from, to } = editor.state.selection;
    if (to > from) {
      editor
        .chain()
        .focus()
        .deleteRange({ from, to })
        .insertContent(mdToHtml(result))
        .run();
    } else {
      editor.chain().focus().insertContent(mdToHtml(result)).run();
    }
  };

  const copyResult = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // bỏ qua
    }
  };

  return (
    <aside className="flex w-[330px] shrink-0 flex-col border-l border-[#e0e0e0] bg-white text-slate-800">
      <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-[#185abd] to-[#0284c7] px-3 py-2.5 text-white">
        <div className="flex items-center gap-2 text-xs font-bold">
          <Sparkles className="h-4 w-4 text-amber-200" />
          <span>WordDocs AI Copilot</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Đóng AI Copilot"
          className="rounded p-1 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        <p className="text-[11px] leading-relaxed text-slate-500">
          Bôi đen một đoạn văn để AI xử lý riêng đoạn đó, hoặc để trống để AI đọc toàn bộ tài liệu / soạn mới.
        </p>

        {/* Các lệnh nhanh 1 chạm */}
        <div className="grid grid-cols-2 gap-1.5">
          {QUICK_ACTIONS.map((a) => (
            <button
              key={a.id}
              type="button"
              disabled={busy}
              onClick={() => void runAi(a.prompt)}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-left text-[11px] font-semibold text-slate-700 hover:border-[#185abd] hover:bg-[#e8f0fa] hover:text-[#185abd] disabled:opacity-50 cursor-pointer"
            >
              {a.label}
            </button>
          ))}
        </div>

        {/* Ô yêu cầu tự do */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void runAi(instruction);
          }}
          className="space-y-2"
        >
          <textarea
            rows={3}
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="Nhập yêu cầu cho AI (VD: Soạn giáo án Toán 9 bài Hệ thức Viète, viết thư mời họp phụ huynh...)"
            className="w-full rounded-lg border border-slate-300 p-2 text-xs focus:border-[#185abd] focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !instruction.trim()}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#185abd] py-2 text-xs font-bold text-white hover:bg-[#0f4490] disabled:opacity-50 cursor-pointer"
          >
            {busy ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>AI đang soạn thảo...</span>
              </>
            ) : (
              <>
                <Send className="h-3.5 w-3.5" />
                <span>Thực hiện với AI</span>
              </>
            )}
          </button>
        </form>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        {result && (
          <div className="space-y-2 rounded-xl border border-sky-200 bg-sky-50/50 p-2.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-[#185abd]">
              <span>Kết quả gợi ý</span>
              <button
                type="button"
                onClick={() => void copyResult()}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-slate-600 hover:bg-white cursor-pointer"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? "Đã chép" : "Sao chép"}</span>
              </button>
            </div>
            <div className="max-h-64 overflow-y-auto whitespace-pre-wrap rounded-lg bg-white p-2.5 text-xs leading-relaxed text-slate-800 border border-slate-200">
              {result}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={insertAtCursor}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#185abd] px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#0f4490] cursor-pointer"
              >
                <FilePlus2 className="h-3.5 w-3.5" />
                <span>Chèn vào bài</span>
              </button>
              <button
                type="button"
                onClick={replaceSelection}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-[#185abd] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#185abd] hover:bg-[#e8f0fa] cursor-pointer"
              >
                <Replace className="h-3.5 w-3.5" />
                <span>Thay đoạn chọn</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
