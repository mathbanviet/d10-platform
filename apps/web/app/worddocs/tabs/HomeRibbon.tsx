"use client";

import {
  ClipboardPaste,
  Scissors,
  Copy,
  Paintbrush,
  Type,
  Minus,
  Plus,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Subscript,
  Superscript,
  Palette,
  Highlighter,
  List,
  ListOrdered,
  IndentIncrease,
  IndentDecrease,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Text,
  Square,
  Search,
  Heading1,
  Heading2,
  Eraser,
  Lightbulb,
  FileText,
  BookOpen,
  Mail,
} from "lucide-react";
import type { Editor } from "@tiptap/core";
import { RCol, RGroup, RIcon, RSelect, RSmall } from "../wdUi";
import { FONT_SIZES_PT, WORD_FONTS, type DocSettings } from "../wordTypes";

export interface HomeRibbonProps {
  editor: Editor | null;
  settings: DocSettings;
  updateSettings: (patch: Partial<DocSettings>) => void;
  onFind: () => void;
  onWordCount: () => void;
  onInsertComment: () => void;
  onMailMerge: () => void;
  onCitations: () => void;
}

/** Tab Trang chủ: Clipboard, Font, Paragraph, Styles, Editing, Add-ins. */
export function HomeRibbon({
  editor,
  settings,
  updateSettings,
  onFind,
  onWordCount,
  onInsertComment,
  onMailMerge,
  onCitations,
}: HomeRibbonProps) {
  const attrs = editor?.getAttributes("text") ?? {};
  const currentFont =
    WORD_FONTS.find((f) => f.css === attrs.fontFamily)?.label ?? WORD_FONTS[0]!.label;
  const currentSize = Number.parseInt(String(attrs.size ?? "12"), 10) || 12;
  const currentIndent = (attrs.indentLeft as number) ?? 0;
  const currentSpace = (attrs.spaceAfter as number) ?? 0;

  const run = (fn: () => void) => {
    if (!editor) return;
    try {
      fn();
    } catch {
      /* lệnh không khả dụng */
    }
  };

  const paintRef = { current: null as null | Record<string, unknown> };

  const copyFormat = () => {
    if (!editor) return;
    paintRef.current = {
      fontFamily: attrs.fontFamily ?? null,
      fontSize: attrs.size ?? null,
      bold: editor.isActive("bold") ? true : false,
      italic: editor.isActive("italic") ? true : false,
      color: attrs.color ?? null,
      backgroundColor: attrs.backgroundColor ?? null,
    };
  };

  const applyFormat = () => {
    const f = paintRef.current;
    if (!f || !editor) return;
    const c = editor.chain().focus();
    if (f.fontFamily) c.setFontFamily(f.fontFamily as string);
    if (f.fontSize) c.setFontSize(f.fontSize as string);
    if (f.color) c.setColor(f.color as string);
    if (f.backgroundColor) c.setBackgroundColor(f.backgroundColor as string);
    if (f.bold) c.toggleBold().run();
    if (f.italic) c.toggleItalic().run();
    c.run();
    paintRef.current = null;
  };

  return (
    <div className="flex h-full items-stretch overflow-x-auto whitespace-nowrap">
      {/* Clipboard */}
      <RGroup label="Clipboard" ariaLabel="Clipboard">
        <div className="flex items-stretch gap-2">
          <button
            type="button"
            onClick={() =>
              run(() => {
                navigator.clipboard
                  .readText()
                  .then((t) => t && editor?.chain().focus().insertContent(t).run())
                  .catch(() => undefined);
              })
            }
            className="flex h-[44px] w-[44px] flex-col items-center justify-center rounded text-[#2b579a] hover:bg-[#e1e9f4]"
            aria-label="Paste"
            title="Paste"
          >
            <ClipboardPaste className="h-5 w-5" />
            <span className="text-[10px] leading-none">Paste</span>
          </button>
          <RCol>
            <RSmall
              icon={Scissors}
              label="Cut"
              onClick={() =>
                run(() => {
                  const t = editor?.state.doc.textBetween(
                    editor.state.selection.from,
                    editor.state.selection.to,
                    " "
                  );
                  if (t) {
                    navigator.clipboard.writeText(t).catch(() => undefined);
                    editor?.chain().focus().deleteSelection().run();
                  }
                })
              }
            />
            <RSmall
              icon={Copy}
              label="Copy"
              onClick={() =>
                run(() => {
                  const t = editor?.state.doc.textBetween(
                    editor.state.selection.from,
                    editor.state.selection.to,
                    " "
                  );
                  if (t) navigator.clipboard.writeText(t).catch(() => undefined);
                })
              }
            />
            <RSmall
              icon={Paintbrush}
              label="Format Painter"
              onClick={() => (paintRef.current ? applyFormat() : copyFormat())}
            />
          </RCol>
        </div>
      </RGroup>

      {/* Font */}
      <RGroup label="Font" ariaLabel="Font">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1">
            <RSelect
              value={currentFont}
              onChange={(v) =>
                run(() =>
                  editor?.chain().focus().setFontFamily(WORD_FONTS.find((f) => f.label === v)?.css ?? v).run()
                )
              }
              options={WORD_FONTS.map((f) => ({ value: f.label, label: f.label }))}
              width={110}
              title="Phông chữ"
            />
            <RSelect
              value={String(currentSize)}
              onChange={(v) => run(() => editor?.chain().focus().setFontSize(`${Number(v)}px`).run())}
              options={FONT_SIZES_PT.map((s) => ({ value: String(s), label: `${s}` }))}
              width={48}
              title="Cỡ chữ"
            />
            <RSmall
              icon={Minus}
              label="A-"
              onClick={() => run(() => editor?.chain().focus().setFontSize(`${Math.max(6, currentSize - 1)}px`).run())}
            />
            <RSmall
              icon={Plus}
              label="A+"
              onClick={() => run(() => editor?.chain().focus().setFontSize(`${Math.min(72, currentSize + 1)}px`).run())}
            />
            <RSmall
              label="Aa"
              onClick={() =>
                run(() =>
                  editor?.chain()
                    .focus()
                    .unsetBold()
                    .unsetItalic()
                    .unsetUnderline()
                    .unsetStrike()
                    .unsetSubscript()
                    .unsetSuperscript()
                    .unsetColor()
                    .unsetFontFamily()
                    .unsetFontSize()
                    .unsetHighlight()
                    .run()
                )
              }
            />
          </div>
          <div className="flex items-center gap-0.5">
            <RSmall icon={Bold} label="B" active={editor?.isActive("bold")} onClick={() => run(() => editor?.chain().focus().toggleBold().run())} />
            <RSmall icon={Italic} label="I" active={editor?.isActive("italic")} onClick={() => run(() => editor?.chain().focus().toggleItalic().run())} />
            <RSmall icon={Underline} label="U" active={editor?.isActive("underline")} onClick={() => run(() => editor?.chain().focus().toggleUnderline().run())} />
            <RSmall icon={Strikethrough} label="ab" active={editor?.isActive("strike")} onClick={() => run(() => editor?.chain().focus().toggleStrike().run())} />
            <RSmall icon={Subscript} label="x₂" active={editor?.isActive("subscript")} onClick={() => run(() => editor?.chain().focus().toggleSubscript().run())} />
            <RSmall icon={Superscript} label="x²" active={editor?.isActive("superscript")} onClick={() => run(() => editor?.chain().focus().toggleSuperscript().run())} />
            <RSmall icon={Text} label="Hiệu ứng" onClick={() => window.alert("Hiệu ứng chữ (đổ bóng/nền): dùng Highlight bên trái để tô nền.")} />
            <RSmall icon={Highlighter} label="Highlight" onClick={() => { const c = window.prompt("Màu tô (hex):"); if (c) run(() => editor?.chain().focus().setHighlight({ color: c }).run()); }} />
            <RSmall icon={Palette} label="Màu chữ" onClick={() => { const c = window.prompt("Màu chữ (hex #rrggbb):"); if (c) run(() => editor?.chain().focus().setColor(c).run()); }} />
          </div>
        </div>
      </RGroup>

      {/* Paragraph */}
      <RGroup label="Paragraph" ariaLabel="Paragraph">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-0.5">
            <RSmall icon={List} label="Bullet" active={editor?.isActive("bulletList")} onClick={() => run(() => editor?.chain().focus().toggleBulletList().run())} />
            <RSmall icon={ListOrdered} label="Numbering" active={editor?.isActive("orderedList")} onClick={() => run(() => editor?.chain().focus().toggleOrderedList().run())} />
            <RSmall icon={ListOrdered} label="Multilevel" onClick={() => window.alert("Danh sách nhiều cấp: dùng Numbering rồi chỉnh cấp trong bảng nhanh.")} />
            <RSmall icon={IndentDecrease} label="Giảm thụt lề" onClick={() => run(() => editor?.chain().focus().updateAttributes("paragraph", { indentLeft: Math.max(0, currentIndent - 0.635) }).run())} />
            <RSmall icon={IndentIncrease} label="Tăng thụt lề" onClick={() => run(() => editor?.chain().focus().updateAttributes("paragraph", { indentLeft: Math.min(8, currentIndent + 0.635) }).run())} />
            <RSmall icon={AlignLeft} label="A-Z" onClick={() => window.alert("Sắp xếp A-Z: chọn vùng rồi dùng Siêu dữ liệu/Dò tìm để xử lý.")} />
            <RSmall icon={Text} label="¶" onClick={() => window.alert("Hiện/ẩn ký tự ẩn (¶) là tính năng trình bày; bản web này ẩn theo mặc định.")} />
          </div>
          <div className="flex items-center gap-0.5">
            <RSmall icon={AlignLeft} label="Trái" active={editor?.isActive("textAlign", { textAlign: "left" })} onClick={() => run(() => editor?.chain().focus().setTextAlign("left").run())} />
            <RSmall icon={AlignCenter} label="Giữa" active={editor?.isActive("textAlign", { textAlign: "center" })} onClick={() => run(() => editor?.chain().focus().setTextAlign("center").run())} />
            <RSmall icon={AlignRight} label="Phải" active={editor?.isActive("textAlign", { textAlign: "right" })} onClick={() => run(() => editor?.chain().focus().setTextAlign("right").run())} />
            <RSmall icon={AlignJustify} label="Đều" active={editor?.isActive("textAlign", { textAlign: "justify" })} onClick={() => run(() => editor?.chain().focus().setTextAlign("justify").run())} />
            <RSmall icon={Text} label="Giãn dòng" onClick={() => run(() => editor?.chain().focus().updateAttributes("paragraph", { spaceAfter: currentSpace === 0 ? 12 : currentSpace === 12 ? 24 : 0 }).run())} />
            <RSmall icon={Square} label="Tô nền" onClick={() => { const c = window.prompt("Màu tô nền (hex):"); if (c) run(() => editor?.chain().focus().setBackgroundColor(c).run()); }} />
            <RIcon icon={Square} title="Kẻ viền" onClick={() => window.alert("Kẻ viền bảng/đoạn: dùng Insert > Table hoặc định dạng khung trong bản mở rộng.")} />
          </div>
        </div>
      </RGroup>

      {/* Styles */}
      <RGroup label="Styles" ariaLabel="Styles">
        <div className="flex items-center gap-1">
          {[
            { id: "normal", label: "Normal" },
            { id: "spacing", label: "No Spacing" },
            { id: "h1", label: "Heading 1" },
            { id: "h2", label: "Heading 2" },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() =>
                run(() => {
                  const c = editor!.chain().focus();
                  if (s.id === "h1") c.setHeading({ level: 1 }).run();
                  else if (s.id === "h2") c.setHeading({ level: 2 }).run();
                  else c.setFontSize("12px").setTextAlign("left").run();
                })
              }
              className={
                "rounded border px-2 py-1 text-[11px] hover:bg-slate-100 " +
                (s.id === "h1" && editor?.isActive("heading", { level: 1 })
                  ? "border-[#185abd] bg-[#e8f0fa] font-semibold"
                  : s.id === "h2" && editor?.isActive("heading", { level: 2 })
                    ? "border-[#185abd] bg-[#e8f0fa] font-semibold"
                    : "border-slate-300")
              }
            >
              {s.label}
            </button>
          ))}
        </div>
      </RGroup>

      {/* Editing */}
      <RGroup label="Editing" ariaLabel="Editing">
        <RCol>
          <RSmall icon={Search} label="Find" onClick={onFind} />
          <RSmall icon={Search} label="Replace" onClick={onFind} />
          <RSmall icon={Text} label="Select" onClick={() => run(() => editor?.chain().focus().selectAll().run())} />
          <RSmall icon={Lightbulb} label="Add-ins" onClick={() => window.alert("Add-ins: tải bổ sung từ Store khi có kết nối.")} />
        </RCol>
      </RGroup>

      {/* Mail/References shortcut nuts in Home per spec extras */}
      <RGroup label="Insert" ariaLabel="Insert nhanh">
        <RCol>
          <RSmall icon={FileText} label="Comment" onClick={onInsertComment} />
          <RSmall icon={BookOpen} label="Trích dẫn" onClick={onCitations} />
          <RSmall icon={Mail} label="Mail merge" onClick={onMailMerge} />
          <RSmall icon={Type} label="Đếm từ" onClick={onWordCount} />
        </RCol>
      </RGroup>
    </div>
  );
}