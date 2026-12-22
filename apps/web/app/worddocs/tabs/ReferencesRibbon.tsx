"use client";

import {
  BookMarked,
  BookOpen,
  FileText,
  List,
  ListTree,
  Quote,
  Type,
} from "lucide-react";
import type { Editor } from "@tiptap/core";
import { RBig, RCol, RGroup, RSmall } from "../wdUi";
import type { WordDict } from "../wordI18n";

export interface ReferencesRibbonProps {
  editor: Editor | null;
  onInsertFootnote: () => void;
  onCitations: () => void;
  onToggleNav: () => void;
  t: WordDict;
}

/** Tab Tham chiếu chuẩn Microsoft Word 2024: Mục lục, Chú thích, Trích dẫn, Chú thích hình. */
export function ReferencesRibbon({
  editor,
  onInsertFootnote,
  onCitations,
  onToggleNav,
  t,
}: ReferencesRibbonProps) {
  const run = (fn: () => void) => {
    if (!editor) return;
    try {
      fn();
    } catch {
      /* ignore */
    }
  };

  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      <RGroup label={t.gToc}>
        <RBig
          icon={List}
          label={t.insertToc}
          onClick={() =>
            run(() =>
              editor
                ?.chain()
                .focus()
                .insertContent('<h2>MỤC LỤC</h2><div data-toc-block="true"></div><p></p>')
                .run()
            )
          }
        />
        <RBig icon={ListTree} label={t.openNav} onClick={onToggleNav} />
      </RGroup>

      <RGroup label={t.gFootnotes}>
        <RBig
          icon={FileText}
          label={t.insertFootnote}
          onClick={onInsertFootnote}
        />
        <RCol>
          <RSmall
            icon={BookMarked}
            label={t.insertEndnote}
            onClick={() =>
              run(() => editor?.chain().focus().insertContent("<sup>[i]</sup>").run())
            }
          />
        </RCol>
      </RGroup>

      <RGroup label={t.gCitations}>
        <RBig icon={BookOpen} label={t.manageSources} onClick={onCitations} />
        <RCol>
          <RSmall icon={Quote} label={t.citationStyle} onClick={onCitations} />
        </RCol>
      </RGroup>

      <RGroup label={t.gCaptions}>
        <RBig
          icon={Type}
          label={t.insertCaption}
          onClick={() =>
            run(() =>
              editor
                ?.chain()
                .focus()
                .insertContent('<p style="text-align:center"><em>Hình 1. Nhập mô tả hình minh họa</em></p>')
                .run()
            )
          }
        />
      </RGroup>
    </div>
  );
}
