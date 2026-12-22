"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/core";
import type { Node as PMNode } from "@tiptap/pm/model";
import { ChevronFirst, ChevronLast, X } from "lucide-react";
import { searchKey, type SearchState } from "./wordExtensions";
import { RSmall, inputCls } from "./wdUi";

export interface FindBarProps {
  editor: Editor | null;
  onClose: () => void;
}

/** Hộp tìm kiếm / điều chuyển kết quả. */
export function FindBar({ editor, onClose }: FindBarProps) {
  const [term, setTerm] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [index, setIndex] = useState(0);
  const [total, setTotal] = useState(0);

  const collectAll = (
    doc: PMNode,
    t: string,
    cs: boolean
  ): { from: number; to: number }[] => {
    const out: { from: number; to: number }[] = [];
    const needle = cs ? t : t.toLowerCase();
    doc.descendants((node, pos) => {
      if (!node.isTextblock) return;
      let text = "";
      const map: number[] = [];
      node.forEach((child, offset) => {
        const base = pos + 1 + offset;
        if (child.isText && child.text) {
          for (let i = 0; i < child.text.length; i++) {
            text += child.text.charAt(i);
            map.push(base + i);
          }
        } else {
          text += "\uFFFC";
          map.push(base);
        }
      });
      const hay = cs ? text : text.toLowerCase();
      let idx = hay.indexOf(needle);
      while (idx >= 0) {
        const start = map[idx];
        const last = map[idx + needle.length - 1];
        if (start !== undefined && last !== undefined) out.push({ from: start, to: last + 1 });
        idx = hay.indexOf(needle, idx + needle.length);
      }
    });
    return out;
  };

  const runSearch = (t: string, cs: boolean, dir: 1 | -1 = 1) => {
    if (!editor) return;
    if (!t) {
      setTotal(0);
      setIndex(0);
      editor.view.dispatch(editor.state.tr.setMeta(searchKey, { term: "", caseSensitive: cs, current: -1 }));
      return;
    }
    const matches = collectAll(editor.state.doc, t, cs);
    setTotal(matches.length);
    if (matches.length === 0) {
      editor.view.dispatch(editor.state.tr.setMeta(searchKey, { term: t, caseSensitive: cs, current: -1 }));
      return;
    }
    let start = index % matches.length;
    start = (start + dir + matches.length) % matches.length;
    setIndex(start);
    editor.view.dispatch(
      editor.state.tr.setMeta(searchKey, { term: t, caseSensitive: cs, current: start })
    );
    const m = matches[start];
    if (m) editor.chain().focus().setTextSelection({ from: m.from, to: m.to }).run();
  };

  const changeTerm = (v: string) => {
    setTerm(v);
    setIndex(0);
    runSearch(v, caseSensitive);
  };

  return (
    <div className="flex items-center gap-1 border-b border-slate-200 bg-white px-2 py-1 text-[12px]">
      <input
        value={term}
        onChange={(e) => changeTerm(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") runSearch(term, caseSensitive, e.shiftKey ? -1 : 1);
          if (e.key === "Escape") onClose();
        }}
        placeholder="Tìm kiếm…"
        className={inputCls + " w-48"}
      />
      <label className="flex items-center gap-1">
        <input
          type="checkbox"
          checked={caseSensitive}
          onChange={(e) => {
            setCaseSensitive(e.target.checked);
            runSearch(term, e.target.checked);
          }}
        />
        <span className="hidden sm:inline">Chữ hoa/thường</span>
      </label>
      <span className="text-[11px] text-slate-500 tabular-nums">
        {total > 0 ? `${Math.min(index + 1, total)}/${total}` : "0/0"}
      </span>
      <RSmall
        icon={ChevronFirst}
        label="Trước"
        onClick={() => runSearch(term, caseSensitive, -1)}
      />
      <RSmall
        icon={ChevronLast}
        label="Sau"
        onClick={() => runSearch(term, caseSensitive, 1)}
      />
      <button
        type="button"
        onClick={onClose}
        className="ml-auto rounded p-1 hover:bg-slate-200"
        title="Đóng"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}