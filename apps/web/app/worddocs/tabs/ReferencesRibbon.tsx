"use client";

import { List, FileText, BookOpen, Quote, Type, ChevronDown, RefreshCw } from "lucide-react";
import type { Editor } from "@tiptap/core";
import { RCol, RGroup, RIcon, RSmall } from "../wdUi";

export interface ReferencesRibbonProps {
  editor: Editor | null;
  onInsertFootnote: () => void;
  onInsertComment: () => void;
  onCitations: () => void;
}

/** Tab Tham chiếu: TOC, Footnotes, Citations, Captions, Index, Table of Authorities. */
export function ReferencesRibbon({ editor, onInsertFootnote, onInsertComment, onCitations }: ReferencesRibbonProps) {
  const run = (fn: () => void) => {
    if (!editor) return;
    try {
      fn();
    } catch {
      /* ignore */
    }
  };
  return (
    <div className="flex h-full items-stretch overflow-x-auto whitespace-nowrap">
      <RGroup label="Table of Contents" ariaLabel="Table of Contents">
        <RCol>
          <RIcon icon={List} title="Table of Contents" onClick={() => run(() => editor?.chain().focus().insertContent("<p>[Table of Contents]</p>").run())} />
          <RSmall icon={FileText} label="Add Text" onClick={() => window.alert("Add Text: đánh dấu mục (mở rộng).")} />
          <RSmall icon={FileText} label="Update Table" onClick={() => window.alert("Update Table: cập nhật (mở rộng).")} />
        </RCol>
      </RGroup>

      <RGroup label="Footnotes" ariaLabel="Footnotes">
        <RCol>
          <RIcon icon={FileText} title="Insert Footnote" onClick={onInsertFootnote} />
          <RIcon icon={FileText} title="Insert Endnote" onClick={() => run(() => editor?.chain().focus().insertContent("<p>¹</p>").run())} />
          <RSmall icon={FileText} label="Next Footnote" onClick={() => window.alert("Next Footnote: hỗ trợ mở rộng.")} />
          <RSmall icon={FileText} label="Show Notes" onClick={() => window.alert("Show Notes: hỗ trợ mở rộng.")} />
        </RCol>
      </RGroup>

      <RGroup label="Citations & Bibliography" ariaLabel="Citations & Bibliography">
        <RCol>
          <RIcon icon={BookOpen} title="Insert Citation" onClick={onCitations} />
          <RSmall icon={BookOpen} label="Manage Sources" onClick={onCitations} />
          <RSmall icon={ChevronDown} label="Style (APA/MLA/IEEE)" onClick={onCitations} />
          <RSmall icon={BookOpen} label="Bibliography" onClick={onCitations} />
<RSmall icon={RefreshCw} label="Change Provider" onClick={() => window.alert("Change Provider: đổi nguồn trích dẫn (mở rộng).")} />
        </RCol>
      </RGroup>

      <RGroup label="Captions" ariaLabel="Captions">
        <RCol>
          <RIcon icon={Type} title="Insert Caption" onClick={() => run(() => editor?.chain().focus().insertContent("<p>[Caption]</p>").run())} />
          <RSmall icon={FileText} label="Insert Table of Figures" onClick={() => window.alert("Table of Figures: mở rộng.")} />
          <RSmall icon={FileText} label="Update Table" onClick={() => window.alert("Update Table: mở rộng.")} />
          <RIcon icon={Quote} title="Cross-reference" onClick={() => window.alert("Cross-reference: mở rộng.")} />
        </RCol>
      </RGroup>

      <RGroup label="Index" ariaLabel="Index">
        <RCol>
          <RIcon icon={Type} title="Mark Entry" onClick={() => window.alert("Mark Entry: đánh dấu mục lục (mở rộng).")} />
          <RIcon icon={List} title="Insert Index" onClick={() => run(() => editor?.chain().focus().insertContent("<p>[Index]</p>").run())} />
          <RSmall icon={FileText} label="Update Index" onClick={() => window.alert("Update Index: mở rộng.")} />
        </RCol>
      </RGroup>

      <RGroup label="Table of Authorities" ariaLabel="Table of Authorities">
        <RCol>
          <RIcon icon={Quote} title="Mark Citation" onClick={() => window.alert("Mark Citation: đánh dấu trích dẫn (mở rộng).")} />
          <RIcon icon={BookOpen} title="Insert Table of Authorities" onClick={() => window.alert("Table of Authorities: mở rộng.")} />
          <RSmall icon={FileText} label="Update Table" onClick={() => window.alert("Update Table: mở rộng.")} />
        </RCol>
      </RGroup>
    </div>
  );
}