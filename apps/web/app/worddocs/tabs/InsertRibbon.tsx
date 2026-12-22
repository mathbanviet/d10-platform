"use client";

import {
  Asterisk,
  BadgeCheck,
  Bookmark,
  CalendarDays,
  ChartNoAxesCombined,
  Columns,
  FilePlus2,
  Image as ImageIcon,
  LayoutTemplate,
  Link2,
  MessageSquareText,
  Minus,
  PanelBottom,
  PanelTop,
  Rows,
  Shapes,
  Sigma,
  Signature,
  Table,
  TextCursor,
  Trash2,
  Type,
} from "lucide-react";
import type { Editor } from "@tiptap/core";
import { RBig, RCol, RGroup, RSmall } from "../wdUi";
import type { DocSettings } from "../wordTypes";
import type { WordDict } from "../wordI18n";

export interface InsertRibbonProps {
  editor: Editor | null;
  settings: DocSettings;
  updateSettings: (patch: Partial<DocSettings>) => void;
  onInsertComment: () => void;
  t: WordDict;
}

/** Tab Chèn chuẩn Microsoft Word 2024: Trang, Bảng, Minh họa, Liên kết, Đầu & Chân trang, Văn bản, Ký hiệu. */
export function InsertRibbon({
  editor,
  settings,
  updateSettings,
  onInsertComment,
  t,
}: InsertRibbonProps) {
  const run = (fn: () => void) => {
    if (!editor) return;
    try {
      fn();
    } catch {
      /* ignore */
    }
  };

  const insertHtml = (html: string) =>
    run(() => editor?.chain().focus().insertContent(html).run());

  const pickImage = (fromDevice: boolean) => {
    if (fromDevice) {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.onchange = () => {
        const f = input.files?.[0];
        if (!f || !editor) return;
        const r = new FileReader();
        r.onload = () => {
          if (typeof r.result === "string") {
            editor.chain().focus().setImage({ src: r.result }).run();
          }
        };
        r.readAsDataURL(f);
      };
      input.click();
    } else {
      const u = window.prompt("Nhập đường dẫn (URL) hình ảnh:");
      if (u) run(() => editor?.chain().focus().setImage({ src: u }).run());
    }
  };

  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      {/* Trang */}
      <RGroup label={t.gPages}>
        <RCol>
          <RSmall
            icon={LayoutTemplate}
            label={t.coverPage}
            onClick={() =>
              insertHtml(
                '<h1 style="text-align:center">TIÊU ĐỀ BÁO CÁO</h1><p style="text-align:center"><em>Tác giả · Ngày tháng năm</em></p><div data-page-break="true"></div><p></p>'
              )
            }
          />
          <RSmall
            icon={FilePlus2}
            label={t.blankPage}
            onClick={() => insertHtml('<div data-page-break="true"></div><p></p>')}
          />
          <RSmall
            icon={Minus}
            label={t.pageBreak}
            onClick={() => insertHtml('<div data-page-break="true"></div><p></p>')}
          />
        </RCol>
      </RGroup>

      {/* Bảng */}
      <RGroup label={t.gTables}>
        <RBig
          icon={Table}
          label={t.insertTable}
          onClick={() =>
            run(() =>
              editor
                ?.chain()
                .focus()
                .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
                .run()
            )
          }
        />
        <RCol>
          <RSmall
            icon={Rows}
            label={t.addRow}
            onClick={() => run(() => editor?.chain().focus().addRowAfter().run())}
          />
          <RSmall
            icon={Columns}
            label={t.addCol}
            onClick={() => run(() => editor?.chain().focus().addColumnAfter().run())}
          />
          <RSmall
            icon={Trash2}
            label={t.deleteTable}
            onClick={() => run(() => editor?.chain().focus().deleteTable().run())}
          />
        </RCol>
      </RGroup>

      {/* Minh họa */}
      <RGroup label={t.gIllustrations}>
        <RBig
          icon={ImageIcon}
          label={t.pictureDevice}
          onClick={() => pickImage(true)}
        />
        <RCol>
          <RSmall
            icon={ImageIcon}
            label={t.pictureUrl}
            onClick={() => pickImage(false)}
          />
          <RSmall
            icon={Shapes}
            label={t.shapes}
            onClick={() =>
              insertHtml(
                '<blockquote><p><strong>Khung nhấn mạnh:</strong> Nhập nội dung nổi bật tại đây...</p></blockquote><p></p>'
              )
            }
          />
          <RSmall
            icon={ChartNoAxesCombined}
            label={t.chart}
            onClick={() =>
              insertHtml(
                "<table><tbody><tr><th>Hạng mục</th><th>Quý 1</th><th>Quý 2</th></tr><tr><td><p>Mục A</p></td><td><p>85%</p></td><td><p>92%</p></td></tr><tr><td><p>Mục B</p></td><td><p>78%</p></td><td><p>88%</p></td></tr></tbody></table><p></p>"
              )
            }
          />
        </RCol>
      </RGroup>

      {/* Liên kết & Bình luận */}
      <RGroup label={t.gLinksComments}>
        <RCol>
          <RSmall
            icon={Link2}
            label={t.link}
            onClick={() => {
              const u = window.prompt("Nhập địa chỉ liên kết (URL):", "https://");
              if (u) run(() => editor?.chain().focus().setLink({ href: u }).run());
            }}
          />
          <RSmall
            icon={Bookmark}
            label={t.bookmark}
            onClick={() => insertHtml("<p>🔖 <em>[Dấu trang]</em></p>")}
          />
          <RSmall
            icon={MessageSquareText}
            label={t.comment}
            onClick={onInsertComment}
          />
        </RCol>
      </RGroup>

      {/* Đầu & Chân trang */}
      <RGroup label={t.gHeaderFooter}>
        <RCol>
          <RSmall
            icon={PanelTop}
            label={t.header}
            onClick={() => {
              const val = window.prompt("Nội dung Đầu trang (Header):", settings.header);
              if (val !== null) updateSettings({ header: val });
            }}
          />
          <RSmall
            icon={PanelBottom}
            label={t.footer}
            onClick={() => {
              const val = window.prompt("Nội dung Chân trang (Footer):", settings.footer);
              if (val !== null) updateSettings({ footer: val });
            }}
          />
          <RSmall
            icon={Type}
            label={t.pageNumber}
            onClick={() =>
              updateSettings({
                pageNumber:
                  settings.pageNumber === "none"
                    ? "bottom-center"
                    : settings.pageNumber === "bottom-center"
                      ? "bottom-right"
                      : settings.pageNumber === "bottom-right"
                        ? "top-right"
                        : "none",
              })
            }
          />
        </RCol>
      </RGroup>

      {/* Văn bản */}
      <RGroup label={t.gText}>
        <RBig
          icon={TextCursor}
          label={t.textBox}
          onClick={() =>
            insertHtml(
              '<blockquote><p>Nhập nội dung hộp văn bản tại đây...</p></blockquote><p></p>'
            )
          }
        />
        <RCol>
          <RSmall
            icon={Type}
            label={t.wordArt}
            onClick={() =>
              insertHtml(
                '<h1 style="text-align:center"><strong>✨ CHỮ NGHỆ THUẬT ✨</strong></h1><p></p>'
              )
            }
          />
          <RSmall
            icon={Signature}
            label={t.signature}
            onClick={() =>
              insertHtml(
                '<p style="text-align:right">_______________________<br><strong>Người ký tên</strong></p>'
              )
            }
          />
          <RSmall
            icon={CalendarDays}
            label={t.dateTime}
            onClick={() => insertHtml(`<span>${new Date().toLocaleDateString("vi-VN")}</span> `)}
          />
        </RCol>
      </RGroup>

      {/* Ký hiệu */}
      <RGroup label={t.gSymbols}>
        <RCol>
          <RSmall
            icon={Sigma}
            label={t.equation}
            onClick={() => insertHtml("<span><em>x² + y² = r²</em></span> ")}
          />
          <RSmall
            icon={Asterisk}
            label={t.symbol}
            onClick={() => insertHtml("<span>± × ÷ ≤ ≥ ≠ ∞ π α β Δ → © ® ™</span> ")}
          />
          <RSmall
            icon={BadgeCheck}
            label={t.eSignature}
            onClick={() => insertHtml("<p><em>[Đã ký số xác thực • WordDocs 365]</em></p>")}
          />
        </RCol>
      </RGroup>
    </div>
  );
}
