"use client";

import {
  FileSpreadsheet,
  Mail,
  Send,
  Tag,
  TextCursorInput,
  Users,
} from "lucide-react";
import type { Editor } from "@tiptap/core";
import { RBig, RCol, RGroup, RSmall } from "../wdUi";
import type { WordDict } from "../wordI18n";

export interface MailingsRibbonProps {
  editor: Editor | null;
  onMailMerge: () => void;
  t: WordDict;
}

/** Tab Thư tín chuẩn Microsoft Word 2024: Tạo thư, Bắt đầu Trộn thư, Chèn trường, Hoàn tất. */
export function MailingsRibbon({ editor, onMailMerge, t }: MailingsRibbonProps) {
  const insertText = (html: string) => {
    if (!editor) return;
    editor.chain().focus().insertContent(html).run();
  };

  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      <RGroup label={t.gMailCreate}>
        <RBig
          icon={Mail}
          label={t.envelopes}
          onClick={() =>
            insertText(
              "<p><strong>Người gửi:</strong> …………………………</p><p><strong>Người nhận:</strong> {{ten}} — {{dia_chi}}</p>"
            )
          }
        />
        <RBig
          icon={Tag}
          label={t.labels}
          onClick={() =>
            insertText("<table><tbody><tr><td><p><strong>{{ten}}</strong><br>{{lop}}</p></td><td><p><strong>{{ten}}</strong><br>{{lop}}</p></td></tr></tbody></table>")
          }
        />
      </RGroup>

      <RGroup label={t.gMailStart}>
        <RBig icon={FileSpreadsheet} label={t.startMailMerge} onClick={onMailMerge} />
        <RBig icon={Users} label={t.selectRecipients} onClick={onMailMerge} />
      </RGroup>

      <RGroup label={t.gMailFields}>
        <RCol>
          <RSmall
            icon={TextCursorInput}
            label={t.insertMergeField}
            onClick={() => insertText("<strong>{{ten}}</strong> ")}
          />
          <RSmall
            icon={Mail}
            label={t.greetingLine}
            onClick={() => insertText("<p>Kính gửi Quý phụ huynh / Học sinh <strong>{{ten}}</strong>,</p>")}
          />
        </RCol>
      </RGroup>

      <RGroup label={t.gMailFinish}>
        <RBig icon={Send} label={t.finishMerge} onClick={onMailMerge} />
      </RGroup>
    </div>
  );
}
