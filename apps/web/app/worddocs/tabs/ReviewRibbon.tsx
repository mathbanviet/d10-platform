"use client";

import { SpellCheck, Mic, Accessibility, Languages, MessageSquareText, Filter, Eye, EyeOff, GitCompare, Shield, Pen, Search, SkipBack, SkipForward, Check, X, Trash2, FileText } from "lucide-react";
import type { Editor } from "@tiptap/core";
import { RCol, RGroup, RIcon, RSmall } from "../wdUi";

export interface ReviewRibbonProps {
  editor: Editor | null;
  onFind: () => void;
  onWordCount: () => void;
  onInsertComment: () => void;
  onSetReadOnly: (v: boolean) => void;
  onMailMerge: () => void;
  onCitations: () => void;
}

/** Tab Xem lại: Proofing, Speech, Accessibility, Language, Comments, Markup, Tracking, Compare, Protect, Ink. */
export function ReviewRibbon({ editor, onFind, onWordCount, onInsertComment, onSetReadOnly, onMailMerge, onCitations }: ReviewRibbonProps) {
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
      <RGroup label="Proofing" ariaLabel="Proofing">
        <RCol>
          <RSmall icon={SpellCheck} label="Spelling & Grammar" onClick={() => window.alert("Kiểm tra chính tả (mở rộng).")} />
          <RSmall icon={Languages} label="Thesaurus" onClick={() => window.alert("Từ đồng nghĩa (mở rộng).")} />
          <RSmall icon={FileText} label="Word Count" onClick={onWordCount} />
        </RCol>
      </RGroup>

      <RGroup label="Speech" ariaLabel="Speech">
        <RCol>
          <RSmall icon={Mic} label="Read Aloud" onClick={() => window.alert("Đọc thành tiếng (mở rộng).")} />
        </RCol>
      </RGroup>

      <RGroup label="Accessibility" ariaLabel="Accessibility">
        <RCol>
          <RSmall icon={Accessibility} label="Check Accessibility" onClick={() => window.alert("Kiểm tra khả năng tiếp cận (mở rộng).")} />
        </RCol>
      </RGroup>

      <RGroup label="Language" ariaLabel="Language">
        <RCol>
          <RSmall icon={Languages} label="Translate" onClick={() => window.alert("Dịch (mở rộng).")} />
          <RSmall icon={Languages} label="Language" onClick={() => window.alert("Ngôn ngữ: chọn ngôn ngữ (mở rộng).")} />
        </RCol>
      </RGroup>

      <RGroup label="Comments" ariaLabel="Comments">
        <RCol>
          <RSmall icon={MessageSquareText} label="New Comment" onClick={onInsertComment} />
          <RSmall icon={Trash2} label="Delete" onClick={() => window.alert("Xoá comment (mở rộng).")} />
          <RSmall icon={SkipBack} label="Previous" onClick={() => window.alert("Previous (mở rộng).")} />
          <RSmall icon={SkipForward} label="Next" onClick={() => window.alert("Next (mở rộng).")} />
          <RSmall icon={Eye} label="Show Comments" onClick={() => window.alert("Show Comments: hỗ trợ.")} />
        </RCol>
      </RGroup>

      <RGroup label="Markup" ariaLabel="Markup">
        <RCol>
          <RSmall icon={Filter} label="Filter All Markup" onClick={() => window.alert("Filter All Markup: hỗ trợ.")} />
          <RSmall icon={EyeOff} label="Show Markup (All)" onClick={() => window.alert("Show Markup: chọn chế độ (mở rộng).")} />
          <RSmall icon={Eye} label="Reviewing Pane" onClick={() => window.alert("Reviewing Pane: hỗ trợ.")} />
        </RCol>
      </RGroup>

      <RGroup label="Tracking" ariaLabel="Tracking">
        <RCol>
          <RSmall icon={GitCompare} label="Track Changes" onClick={() => window.alert("Track Changes: bật/tắt (mở rộng).")} />
          <RSmall icon={Check} label="Accept" onClick={() => window.alert("Accept (mở rộng).")} />
          <RSmall icon={X} label="Reject" onClick={() => window.alert("Reject (mở rộng).")} />
          <RSmall icon={SkipBack} label="Previous" onClick={() => window.alert("Previous (mở rộng).")} />
          <RSmall icon={SkipForward} label="Next" onClick={() => window.alert("Next (mở rộng).")} />
        </RCol>
      </RGroup>

      <RGroup label="Compare" ariaLabel="Compare">
        <RCol>
          <RSmall icon={GitCompare} label="Compare" onClick={() => window.alert("So sánh bản (mở rộng).")} />
        </RCol>
      </RGroup>

      <RGroup label="Protect" ariaLabel="Protect">
        <RCol>
          <RSmall icon={Shield} label="Protect" onClick={() => window.alert("Bảo vệ tài liệu (mở rộng).")} />
        </RCol>
      </RGroup>

      <RGroup label="Ink" ariaLabel="Ink">
        <RCol>
          <RSmall icon={Pen} label="Hide Ink" onClick={() => window.alert("Ẩn bút (mở rộng).")} />
        </RCol>
      </RGroup>
    </div>
  );
}