"use client";

import { useState } from "react";
import type { Editor } from "@tiptap/core";
import { BookOpen, Plus, Trash2 } from "lucide-react";
import type { CitationSource, DocSettings } from "./wordTypes";
import { uid } from "./docStorage";
import { WdButton, WdModal, inputCls } from "./wdUi";

export interface CitationsProps {
  sources: CitationSource[];
  onSourcesChange: (s: CitationSource[]) => void;
  citationStyle: DocSettings["citationStyle"];
  editor: Editor | null;
  onClose: () => void;
}

/** Quản lý danh mục nguồn và chèn trích dẫn theo style. */
export function Citations({ sources, onSourcesChange, citationStyle, editor, onClose }: CitationsProps) {
  const [author, setAuthor] = useState("");
  const [year, setYear] = useState("");
  const [title, setTitle] = useState("");
  const [publisher, setPublisher] = useState("");
  const [draft, setDraft] = useState<CitationSource | null>(null);

  const add = () => {
    if (!author.trim() && !title.trim()) return;
    const src: CitationSource = {
      id: uid("cite"),
      author: author.trim(),
      year: year.trim(),
      title: title.trim(),
      publisher: publisher.trim(),
    };
    onSourcesChange([...sources, src]);
    setDraft(src);
    setAuthor("");
    setYear("");
    setTitle("");
    setPublisher("");
  };

  const remove = (id: string) => onSourcesChange(sources.filter((s) => s.id !== id));

  const format = (s: CitationSource): string => {
    const a = s.author || "Không rõ tác giả";
    const y = s.year || "n.d.";
    const t = s.title ? `"${s.title}"` : "";
    const p = s.publisher ? `, ${s.publisher}` : "";
    switch (citationStyle) {
      case "MLA":
        return `${a}. ${t}. ${p.replace(/,$/, "")}. ${y}.`;
      case "Chicago":
        return `${a}. ${t}. ${p}. ${y}.`;
      case "IEEE":
        return `[${sources.indexOf(s) + 1}] ${a}, "${t}," ${p}, ${y}.`;
      case "APA":
      default:
        return `${a} (${y}). ${t.replace(/"/g, "")}. ${p}.`;
    }
  };

  const insert = (s: CitationSource) => {
    if (!editor) return;
    const text = format(s);
    editor.chain().focus().insertContent(`<p>(${text})</p>`).run();
  };

  return (
    <WdModal
      title="Trích dẫn & Tài liệu tham khảo"
      onClose={onClose}
      width={640}
      footer={
        <>
          <WdButton onClick={onClose}>Đóng</WdButton>
          <WdButton
            primary
            onClick={() => insert(draft ?? sources[0]!)}
            disabled={!draft && sources.length === 0}
          >
            Chèn vào văn bản
          </WdButton>
        </>
      }
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Tác giả" className={inputCls} />
          <input value={year} onChange={(e) => setYear(e.target.value)} placeholder="Năm" className={inputCls} />
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tên tài liệu" className={inputCls} />
          <input value={publisher} onChange={(e) => setPublisher(e.target.value)} placeholder="NXB/Nhà xuất bản" className={inputCls} />
        </div>
        <div className="flex gap-2">
          <WdButton primary onClick={add}>
            <Plus className="mr-1 inline w-3.5 h-3.5" /> Thêm nguồn
          </WdButton>
          <WdButton onClick={() => setDraft(sources[0] ?? null)} disabled={sources.length === 0}>
            Chèn nguồn đầu tiên
          </WdButton>
        </div>

        <div className="max-h-64 overflow-auto rounded border border-slate-200">
          <table className="w-full text-[12px]">
            <thead className="bg-slate-100">
              <tr>
                <th className="px-2 py-1 text-left">Tác giả</th>
                <th className="px-2 py-1 text-left">Năm</th>
                <th className="px-2 py-1 text-left">Tên</th>
                <th className="px-2 py-1">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {sources.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-2 py-3 text-center text-slate-500">
                    Chưa có nguồn. Thêm nguồn ở trên.
                  </td>
                </tr>
              )}
              {sources.map((s) => (
                <tr
                  key={s.id}
                  className={
                    "cursor-pointer " +
                    (draft?.id === s.id ? "bg-[#c9dbf2]" : "hover:bg-slate-50")
                  }
                  onClick={() => setDraft(s)}
                >
                  <td className="px-2 py-1">{s.author || "…"}</td>
                  <td className="px-2 py-1">{s.year}</td>
                  <td className="px-2 py-1">{s.title}</td>
                  <td className="px-2 py-1 text-right">
                    <button
                      type="button"
                      title="Xoá"
                      onClick={(e) => {
                        e.stopPropagation();
                        remove(s.id);
                      }}
                      className="rounded p-1 hover:bg-red-100"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {draft && (
          <div className="rounded border border-slate-200 bg-slate-50 p-2">
            <div className="text-[11px] font-semibold text-slate-500">Định dạng {citationStyle}</div>
            <p className="text-[12px]">{format(draft)}</p>
            <button
              type="button"
              onClick={() => insert(draft)}
              className="mt-1 rounded bg-[#2b579a] px-2 py-1 text-[12px] text-white hover:bg-[#214478]"
            >
              <BookOpen className="mr-1 inline w-3.5 h-3.5" /> Chèn trích dẫn
            </button>
          </div>
        )}
      </div>
    </WdModal>
  );
}