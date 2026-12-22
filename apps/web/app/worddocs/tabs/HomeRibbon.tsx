"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  CheckSquare,
  ClipboardPaste,
  Copy,
  Eraser,
  Highlighter,
  IndentDecrease,
  IndentIncrease,
  Italic,
  List,
  ListOrdered,
  Minus,
  PaintBucket,
  Paintbrush,
  Palette,
  Plus,
  Replace,
  Scissors,
  Search,
  Strikethrough,
  Subscript,
  Superscript,
  Text,
  Underline,
} from "lucide-react";
import type { Editor } from "@tiptap/core";
import {
  ColorMenu,
  RBig,
  RCol,
  RGroup,
  RIcon,
  RPopover,
  RRow,
  RSelect,
  RSmall,
} from "../wdUi";
import { FontPicker } from "../FontPicker";
import { FONT_SIZES_PT, type DocSettings } from "../wordTypes";
import type { WordDict } from "../wordI18n";

export interface HomeRibbonProps {
  editor: Editor | null;
  settings: DocSettings;
  updateSettings: (patch: Partial<DocSettings>) => void;
  onFind: () => void;
  t: WordDict;
}

/** Tab Trang chủ chuẩn Microsoft Word 2024: Bảng tạm, Phông chữ (kèm Việt hóa & Thư pháp), Đoạn văn, Kiểu chữ, Chỉnh sửa. */
export function HomeRibbon({
  editor,
  settings,
  updateSettings,
  onFind,
  t,
}: HomeRibbonProps) {
  const [, setEditorTick] = useState(0);
  const [selectedFontCss, setSelectedFontCss] = useState<string>("");

  // Lắng nghe mọi transaction / selectionUpdate của TipTap để ô Phông chữ, Cỡ chữ, B/I/U luôn cập nhật tức thì
  useEffect(() => {
    if (!editor) return;
    const onSync = () => setEditorTick((v) => (v + 1) % 100000);
    editor.on("selectionUpdate", onSync);
    editor.on("transaction", onSync);
    return () => {
      editor.off("selectionUpdate", onSync);
      editor.off("transaction", onSync);
    };
  }, [editor]);

  const storedTextStyle = editor?.state.storedMarks?.find(
    (m) => m.type.name === "textStyle"
  )?.attrs;
  const textAttrs = {
    ...(editor?.getAttributes("textStyle") ?? {}),
    ...(storedTextStyle ?? {}),
  };
  const paraAttrs = editor?.getAttributes("paragraph") ?? {};
  const currentFontCss = String(textAttrs.fontFamily ?? selectedFontCss ?? "");
  const currentSize =
    Number.parseInt(String(textAttrs.fontSize ?? "12"), 10) || 12;
  const currentIndent = Number(paraAttrs.indentLeft ?? 0);

  const paintRef = useRef<Record<string, unknown> | null>(null);

  const run = (fn: () => void) => {
    if (!editor) return;
    try {
      fn();
    } catch {
      /* lệnh không khả dụng */
    }
  };

  const handleFormatPainter = () => {
    if (!editor) return;
    if (!paintRef.current) {
      paintRef.current = {
        fontFamily: textAttrs.fontFamily ?? null,
        fontSize: textAttrs.fontSize ?? null,
        color: textAttrs.color ?? null,
        bold: editor.isActive("bold"),
        italic: editor.isActive("italic"),
        underline: editor.isActive("underline"),
      };
    } else {
      const f = paintRef.current;
      const chain = editor.chain().focus();
      if (f.fontFamily) chain.setFontFamily(String(f.fontFamily));
      if (f.fontSize) chain.setFontSize(String(f.fontSize));
      if (f.color) chain.setColor(String(f.color));
      if (f.bold && !editor.isActive("bold")) chain.toggleBold();
      if (f.italic && !editor.isActive("italic")) chain.toggleItalic();
      if (f.underline && !editor.isActive("underline")) chain.toggleUnderline();
      chain.run();
      paintRef.current = null;
    }
  };

  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      {/* 1. Bảng tạm (Clipboard) */}
      <RGroup label={t.gClipboard}>
        <RBig
          icon={ClipboardPaste}
          label={t.paste}
          onClick={() =>
            run(() => {
              navigator.clipboard
                .readText()
                .then((txt) => txt && editor?.chain().focus().insertContent(txt).run())
                .catch(() => undefined);
            })
          }
        />
        <RCol>
          <RSmall
            icon={Scissors}
            label={t.cut}
            onClick={() =>
              run(() => {
                const txt = editor?.state.doc.textBetween(
                  editor.state.selection.from,
                  editor.state.selection.to,
                  " "
                );
                if (txt) {
                  navigator.clipboard.writeText(txt).catch(() => undefined);
                  editor?.chain().focus().deleteSelection().run();
                }
              })
            }
          />
          <RSmall
            icon={Copy}
            label={t.copy}
            onClick={() =>
              run(() => {
                const txt = editor?.state.doc.textBetween(
                  editor.state.selection.from,
                  editor.state.selection.to,
                  " "
                );
                if (txt) navigator.clipboard.writeText(txt).catch(() => undefined);
              })
            }
          />
          <RSmall
            icon={Paintbrush}
            label={t.formatPainter}
            onClick={handleFormatPainter}
          />
        </RCol>
      </RGroup>

      {/* 2. Phông chữ (Font) */}
      <RGroup label={t.gFont}>
        <div className="flex flex-col justify-center gap-1.5">
          <RRow className="gap-1">
            <FontPicker
              currentCss={currentFontCss}
              onSelect={(css) => {
                setSelectedFontCss(css);
                run(() => editor?.chain().focus().setFontFamily(css).run());
              }}
              t={t}
            />
            <RSelect
              value={String(currentSize)}
              onChange={(v) =>
                run(() => editor?.chain().focus().setFontSize(`${Number(v)}pt`).run())
              }
              options={FONT_SIZES_PT.map((s) => ({ value: String(s), label: String(s) }))}
              width={52}
              title={t.fontSizeTitle}
            />
            <RIcon
              icon={Plus}
              title={t.growFont}
              onClick={() =>
                run(() =>
                  editor
                    ?.chain()
                    .focus()
                    .setFontSize(`${Math.min(72, currentSize + 1)}pt`)
                    .run()
                )
              }
            />
            <RIcon
              icon={Minus}
              title={t.shrinkFont}
              onClick={() =>
                run(() =>
                  editor
                    ?.chain()
                    .focus()
                    .setFontSize(`${Math.max(8, currentSize - 1)}pt`)
                    .run()
                )
              }
            />
            <RIcon
              icon={Eraser}
              title={t.clearFormat}
              onClick={() =>
                run(() =>
                  editor
                    ?.chain()
                    .focus()
                    .unsetAllMarks()
                    .clearNodes()
                    .run()
                )
              }
            />
          </RRow>

          <RRow className="gap-0.5">
            <RIcon
              icon={Bold}
              title={t.bold}
              active={editor?.isActive("bold")}
              onClick={() => run(() => editor?.chain().focus().toggleBold().run())}
            />
            <RIcon
              icon={Italic}
              title={t.italic}
              active={editor?.isActive("italic")}
              onClick={() => run(() => editor?.chain().focus().toggleItalic().run())}
            />
            <RIcon
              icon={Underline}
              title={t.underline}
              active={editor?.isActive("underline")}
              onClick={() => run(() => editor?.chain().focus().toggleUnderline().run())}
            />
            <RIcon
              icon={Strikethrough}
              title={t.strike}
              active={editor?.isActive("strike")}
              onClick={() => run(() => editor?.chain().focus().toggleStrike().run())}
            />
            <RIcon
              icon={Subscript}
              title={t.subscript}
              active={editor?.isActive("subscript")}
              onClick={() => run(() => editor?.chain().focus().toggleSubscript().run())}
            />
            <RIcon
              icon={Superscript}
              title={t.superscript}
              active={editor?.isActive("superscript")}
              onClick={() => run(() => editor?.chain().focus().toggleSuperscript().run())}
            />

            <RPopover
              width={215}
              trigger={(_open, toggle) => (
                <RIcon
                  icon={Highlighter}
                  title={t.highlight}
                  arrow
                  iconClass="text-amber-500"
                  onClick={toggle}
                />
              )}
            >
              {(close) => (
                <ColorMenu
                  title={t.highlight}
                  clearLabel={t.noColor}
                  onPick={(c) => {
                    run(() => editor?.chain().focus().setHighlight({ color: c }).run());
                    close();
                  }}
                  onClear={() => {
                    run(() => editor?.chain().focus().unsetHighlight().run());
                    close();
                  }}
                />
              )}
            </RPopover>

            <RPopover
              width={215}
              trigger={(_open, toggle) => (
                <RIcon
                  icon={Palette}
                  title={t.textColor}
                  arrow
                  iconClass="text-rose-600"
                  onClick={toggle}
                />
              )}
            >
              {(close) => (
                <ColorMenu
                  title={t.textColor}
                  clearLabel={t.noColor}
                  onPick={(c) => {
                    run(() => editor?.chain().focus().setColor(c).run());
                    close();
                  }}
                  onClear={() => {
                    run(() => editor?.chain().focus().unsetColor().run());
                    close();
                  }}
                />
              )}
            </RPopover>
          </RRow>
        </div>
      </RGroup>

      {/* 3. Đoạn văn (Paragraph) */}
      <RGroup label={t.gParagraph}>
        <div className="flex flex-col justify-center gap-1.5">
          <RRow className="gap-0.5">
            <RIcon
              icon={List}
              title={t.bullets}
              active={editor?.isActive("bulletList")}
              onClick={() => run(() => editor?.chain().focus().toggleBulletList().run())}
            />
            <RIcon
              icon={ListOrdered}
              title={t.numbering}
              active={editor?.isActive("orderedList")}
              onClick={() => run(() => editor?.chain().focus().toggleOrderedList().run())}
            />
            <RIcon
              icon={CheckSquare}
              title={t.checklist}
              active={editor?.isActive("taskList")}
              onClick={() => run(() => editor?.chain().focus().toggleTaskList().run())}
            />
            <RIcon
              icon={IndentDecrease}
              title={t.indentDec}
              onClick={() =>
                run(() =>
                  editor
                    ?.chain()
                    .focus()
                    .updateAttributes("paragraph", {
                      indentLeft: Math.max(0, currentIndent - 0.635),
                    })
                    .run()
                )
              }
            />
            <RIcon
              icon={IndentIncrease}
              title={t.indentInc}
              onClick={() =>
                run(() =>
                  editor
                    ?.chain()
                    .focus()
                    .updateAttributes("paragraph", {
                      indentLeft: Math.min(8, currentIndent + 0.635),
                    })
                    .run()
                )
              }
            />
          </RRow>

          <RRow className="gap-0.5">
            <RIcon
              icon={AlignLeft}
              title={t.alignLeft}
              active={editor?.isActive({ textAlign: "left" })}
              onClick={() => run(() => editor?.chain().focus().setTextAlign("left").run())}
            />
            <RIcon
              icon={AlignCenter}
              title={t.alignCenter}
              active={editor?.isActive({ textAlign: "center" })}
              onClick={() => run(() => editor?.chain().focus().setTextAlign("center").run())}
            />
            <RIcon
              icon={AlignRight}
              title={t.alignRight}
              active={editor?.isActive({ textAlign: "right" })}
              onClick={() => run(() => editor?.chain().focus().setTextAlign("right").run())}
            />
            <RIcon
              icon={AlignJustify}
              title={t.alignJustify}
              active={editor?.isActive({ textAlign: "justify" })}
              onClick={() => run(() => editor?.chain().focus().setTextAlign("justify").run())}
            />
            <RIcon
              icon={Text}
              title={t.lineSpacing}
              onClick={() =>
                updateSettings({
                  paraSpacing:
                    settings.paraSpacing === "default"
                      ? "relaxed"
                      : settings.paraSpacing === "relaxed"
                        ? "compact"
                        : "default",
                })
              }
            />
            <RPopover
              width={215}
              trigger={(_open, toggle) => (
                <RIcon icon={PaintBucket} title={t.shading} onClick={toggle} />
              )}
            >
              {(close) => (
                <ColorMenu
                  title={t.shading}
                  clearLabel={t.noColor}
                  onPick={(c) => {
                    run(() => editor?.chain().focus().setBackgroundColor(c).run());
                    close();
                  }}
                  onClear={() => {
                    run(() => editor?.chain().focus().unsetBackgroundColor().run());
                    close();
                  }}
                />
              )}
            </RPopover>
          </RRow>
        </div>
      </RGroup>

      {/* 4. Kiểu chữ (Styles) */}
      <RGroup label={t.gStyles}>
        <div className="flex items-center gap-1.5">
          {[
            { id: "normal", label: t.styleNormal, cls: "text-[12px] text-slate-800" },
            { id: "h1", label: t.styleH1, cls: "text-[15px] font-bold text-[#1f3864]" },
            { id: "h2", label: t.styleH2, cls: "text-[13px] font-semibold text-[#2f5496]" },
            { id: "h3", label: t.styleH3, cls: "text-[12px] font-semibold text-[#1f4e79]" },
          ].map((s) => {
            const active =
              (s.id === "h1" && editor?.isActive("heading", { level: 1 })) ||
              (s.id === "h2" && editor?.isActive("heading", { level: 2 })) ||
              (s.id === "h3" && editor?.isActive("heading", { level: 3 })) ||
              (s.id === "normal" && !editor?.isActive("heading"));
            return (
              <button
                key={s.id}
                type="button"
                onClick={() =>
                  run(() => {
                    const c = editor!.chain().focus();
                    if (s.id === "h1") c.setHeading({ level: 1 }).run();
                    else if (s.id === "h2") c.setHeading({ level: 2 }).run();
                    else if (s.id === "h3") c.setHeading({ level: 3 }).run();
                    else c.setParagraph().run();
                  })
                }
                className={
                  "flex h-[58px] min-w-[76px] flex-col items-center justify-center rounded border px-2 transition " +
                  (active
                    ? "border-[#185abd] bg-[#e8f0fa] shadow-xs"
                    : "border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50")
                }
              >
                <span className={s.cls}>AaBb</span>
                <span className="mt-0.5 text-[10px] text-slate-600">{s.label}</span>
              </button>
            );
          })}
        </div>
      </RGroup>

      {/* 5. Chỉnh sửa (Editing) */}
      <RGroup label={t.gEditing}>
        <RCol>
          <RSmall icon={Search} label={t.find} onClick={onFind} />
          <RSmall icon={Replace} label={t.replace} onClick={onFind} />
          <RSmall
            icon={Text}
            label={t.selectAll}
            onClick={() => run(() => editor?.chain().focus().selectAll().run())}
          />
        </RCol>
      </RGroup>
    </div>
  );
}
