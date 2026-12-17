"use client";

import { useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FileCode2,
  Save,
  X,
} from "lucide-react";
import type { CanvasDocument } from "./ichatWorkspaceTypes";

interface IChatCanvasPaneProps {
  doc: CanvasDocument | null;
  onChange: (next: CanvasDocument) => void;
  onClose: () => void;
  onSaveToLibrary: (doc: CanvasDocument) => void;
}

function escapeHtmlSafe(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderSimpleMarkdownPreview(md: string): string {
  const escaped = escapeHtmlSafe(md);
  return escaped
    .replace(
      /^###\s+(.+)$/gm,
      '<h3 class="text-base font-bold text-slate-900 mt-4 mb-1.5">$1</h3>'
    )
    .replace(
      /^##\s+(.+)$/gm,
      '<h2 class="text-lg font-extrabold text-[#005896] mt-5 mb-2 border-b border-slate-200 pb-1">$1</h2>'
    )
    .replace(
      /^#\s+(.+)$/gm,
      '<h1 class="text-xl font-black text-slate-900 mb-3">$1</h1>'
    )
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-bold text-slate-900">$1</strong>')
    .replace(/\*([^*\n]+)\*/g, '<em class="italic">$1</em>')
    .replace(
      /\x60([^\x60\n]+)\x60/g,
      '<code class="bg-slate-100 text-pink-700 px-1.5 py-0.5 rounded text-xs font-mono">$1</code>'
    )
    .replace(/^[-*]\s+(.+)$/gm, '<div class="pl-3">• $1</div>')
    .replace(/\n/g, "<br/>");
}

export default function IChatCanvasPane({
  doc,
  onChange,
  onClose,
  onSaveToLibrary,
}: IChatCanvasPaneProps) {
  const [mode, setMode] = useState<"preview" | "edit">(
    doc?.kind === "html" ? "preview" : "edit"
  );
  const [copied, setCopied] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  if (!doc) return null;

  const isHtml =
    doc.kind === "html" ||
    /<!doctype html|<html[\s>]|<svg[\s>]/i.test(doc.content.trim());

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(doc.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Bỏ qua nếu trình duyệt không cho phép clipboard
    }
  };

  const handleDownload = () => {
    const ext = isHtml
      ? "html"
      : doc.kind === "latex"
        ? "tex"
        : doc.kind === "code"
          ? doc.language || "txt"
          : "md";
    const mime = isHtml ? "text/html;charset=utf-8" : "text/plain;charset=utf-8";
    const blob = new Blob([doc.content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.title.replace(/[^a-zA-Z0-9\u00C0-\u024F\u1E00-\u1EFF_-]+/g, "-").slice(0, 40) || "ichat-canvas"}.${ext}`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <section className="w-full lg:w-[46%] xl:w-[48%] shrink-0 border-t lg:border-t-0 lg:border-l border-slate-200 bg-white flex flex-col h-full">
      {/* Thanh tiêu đề Canvas */}
      <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <FileCode2 className="w-4 h-4 text-[#0072bc] shrink-0" />
          <input
            type="text"
            value={doc.title}
            onChange={(e) =>
              onChange({ ...doc, title: e.target.value, updatedAt: Date.now() })
            }
            className="min-w-0 flex-1 bg-transparent font-bold text-xs sm:text-sm text-slate-900 focus:outline-none focus:bg-white focus:px-2 py-0.5 rounded border border-transparent focus:border-slate-300"
          />
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => setMode("edit")}
              className={
                "inline-flex items-center gap-1 px-2 py-1 rounded-md transition cursor-pointer " +
                (mode === "edit"
                  ? "bg-white text-slate-900 shadow-2xs"
                  : "text-slate-600 hover:text-slate-900")
              }
            >
              <Code2 className="w-3 h-3" />
              <span>Soạn</span>
            </button>
            <button
              type="button"
              onClick={() => setMode("preview")}
              className={
                "inline-flex items-center gap-1 px-2 py-1 rounded-md transition cursor-pointer " +
                (mode === "preview"
                  ? "bg-white text-[#0072bc] shadow-2xs"
                  : "text-slate-600 hover:text-slate-900")
              }
            >
              <Eye className="w-3 h-3" />
              <span>Xem</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              onSaveToLibrary(doc);
              setSavedNotice(true);
              setTimeout(() => setSavedNotice(false), 1800);
            }}
            title="Lưu vào Thư viện iChat"
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200 transition cursor-pointer"
          >
            {savedNotice ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <Save className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title="Sao chép toàn bộ nội dung"
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200 transition cursor-pointer"
          >
            {copied ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <Copy className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            title="Tải tệp về máy"
            className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-200 transition cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Đóng bảng Canvas"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-rose-100 hover:text-rose-600 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Nội dung Canvas */}
      <div className="flex-1 overflow-hidden flex flex-col">
        {mode === "edit" ? (
          <textarea
            value={doc.content}
            onChange={(e) =>
              onChange({
                ...doc,
                content: e.target.value,
                updatedAt: Date.now(),
              })
            }
            spellCheck={false}
            className="flex-1 w-full p-4 font-mono text-xs sm:text-[13px] leading-relaxed text-slate-800 bg-white focus:outline-none resize-none"
          />
        ) : isHtml ? (
          <iframe
            title={doc.title}
            sandbox="allow-scripts"
            srcDoc={doc.content}
            className="flex-1 w-full bg-white border-0"
          />
        ) : (
          <div
            className="flex-1 overflow-y-auto p-5 text-sm leading-relaxed text-slate-800 prose prose-sm max-w-none"
            dangerouslySetInnerHTML={{
              __html: renderSimpleMarkdownPreview(doc.content),
            }}
          />
        )}
      </div>

      {/* Thanh trạng thái dưới cùng */}
      <div className="px-3.5 py-1.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between">
        <span>
          Canvas • {isHtml ? "HTML Trực tiếp (Sandboxed)" : doc.kind.toUpperCase()} •{" "}
          {doc.content.length.toLocaleString("vi-VN")} ký tự
        </span>
        <span>Chỉnh sửa trực tiếp không mất dữ liệu</span>
      </div>
    </section>
  );
}
