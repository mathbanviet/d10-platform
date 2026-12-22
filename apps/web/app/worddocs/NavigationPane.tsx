"use client";

import { useMemo, useState } from "react";
import type { Editor } from "@tiptap/core";
import { ListTree, Search, X } from "lucide-react";

interface HeadingEntry {
  level: number;
  text: string;
  pos: number;
}

interface NavigationPaneProps {
  editor: Editor | null;
  revision: number;
  onClose: () => void;
}

/** Khung Điều hướng (Navigation Pane) giống Microsoft Word 2024: liệt kê mục lục tiêu đề & nhảy nhanh. */
export function NavigationPane({ editor, revision, onClose }: NavigationPaneProps) {
  const [filter, setFilter] = useState("");

  const headings = useMemo<HeadingEntry[]>(() => {
    void revision;
    if (!editor) return [];
    const list: HeadingEntry[] = [];
    editor.state.doc.descendants((node, pos) => {
      if (node.type.name === "heading") {
        const text = node.textContent.trim();
        if (text) {
          list.push({
            level: Number(node.attrs.level) || 1,
            text,
            pos,
          });
        }
      }
      return true;
    });
    return list;
  }, [editor, revision]);

  const q = filter.trim().toLowerCase();
  const visible = q
    ? headings.filter((h) => h.text.toLowerCase().includes(q))
    : headings;

  const jumpTo = (pos: number) => {
    if (!editor) return;
    editor.chain().focus().setTextSelection(pos + 1).scrollIntoView().run();
  };

  return (
    <aside className="flex w-[240px] shrink-0 flex-col border-r border-[#e0e0e0] bg-white text-slate-800">
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#185abd]">
          <ListTree className="h-4 w-4" />
          <span>Điều hướng</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          title="Đóng khung điều hướng"
          className="rounded p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="border-b border-slate-100 p-2">
        <div className="flex items-center gap-1.5 rounded border border-slate-300 bg-slate-50 px-2 py-1 focus-within:border-[#185abd] focus-within:bg-white">
          <Search className="h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Lọc tiêu đề..."
            className="min-w-0 flex-1 bg-transparent text-xs outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        <div className="mb-1.5 px-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          Tiêu đề ({visible.length})
        </div>
        {visible.length === 0 ? (
          <p className="px-1 text-xs leading-relaxed text-slate-500">
            Chưa có tiêu đề nào. Hãy chọn kiểu <strong>Heading 1 / 2 / 3</strong> ở tab Trang chủ để tạo cấu trúc mục lục tự động.
          </p>
        ) : (
          <ul className="space-y-0.5">
            {visible.map((h, i) => (
              <li key={`${h.pos}-${i}`}>
                <button
                  type="button"
                  onClick={() => jumpTo(h.pos)}
                  style={{ paddingLeft: `${8 + Math.max(0, h.level - 1) * 12}px` }}
                  className="w-full truncate rounded py-1 pr-2 text-left text-xs text-slate-700 hover:bg-[#e8f0fa] hover:text-[#185abd] cursor-pointer"
                  title={h.text}
                >
                  {h.text}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
