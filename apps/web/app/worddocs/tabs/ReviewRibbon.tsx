"use client";

import { useState } from "react";
import {
  Check,
  FileDiff,
  FileText,
  GitCompare,
  Languages,
  Lock,
  MessageSquareText,
  Sparkles,
  SpellCheck,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import type { Editor } from "@tiptap/core";
import { RBig, RCol, RGroup, RSmall } from "../wdUi";
import type { WordDict } from "../wordI18n";

export interface ReviewRibbonProps {
  editor: Editor | null;
  spellcheck: boolean;
  readOnly: boolean;
  trackChanges: boolean;
  onToggleTrackChanges: () => void;
  onToggleSpellcheck: () => void;
  onWordCount: () => void;
  onInsertComment: () => void;
  onSetReadOnly: (v: boolean) => void;
  onToggleLang: () => void;
  onToggleAi: () => void;
  onOpenCompare: () => void;
  t: WordDict;
}

/** Tab Xem lại chuẩn Microsoft Word 2024: Soát lỗi, Đọc to, Ngôn ngữ, Bình luận, Bảo vệ. */
export function ReviewRibbon({
  editor,
  spellcheck,
  readOnly,
  trackChanges,
  onToggleTrackChanges,
  onToggleSpellcheck,
  onWordCount,
  onInsertComment,
  onSetReadOnly,
  onToggleLang,
  onToggleAi,
  onOpenCompare,
  t,
}: ReviewRibbonProps) {
  const [speaking, setSpeaking] = useState(false);

  const handleReadAloud = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const text = editor?.getText().trim() ?? "";
    if (!text) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.slice(0, 2000));
    utter.lang = "vi-VN";
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      <RGroup label={t.gProofing}>
        <RBig
          icon={SpellCheck}
          label={t.spellCheck}
          active={spellcheck}
          onClick={onToggleSpellcheck}
        />
        <RBig icon={FileText} label={t.wordCount} onClick={onWordCount} />
      </RGroup>

      <RGroup label={t.gSpeech}>
        <RBig
          icon={speaking ? VolumeX : Volume2}
          label={speaking ? t.stopRead : t.readAloud}
          active={speaking}
          onClick={handleReadAloud}
        />
      </RGroup>

      <RGroup label={t.gLanguage}>
        <RBig icon={Languages} label={t.switchLang} onClick={onToggleLang} />
        <RCol>
          <RSmall
            icon={Sparkles}
            label={t.aiTranslate}
            iconClass="text-violet-600"
            onClick={onToggleAi}
          />
        </RCol>
      </RGroup>

      <RGroup label={t.gReviewComments}>
        <RBig
          icon={MessageSquareText}
          label={t.newComment}
          onClick={onInsertComment}
        />
      </RGroup>

      <RGroup label="Theo dõi sửa đổi">
        <RBig
          icon={FileDiff}
          label={trackChanges ? "Đang theo dõi" : "Theo dõi sửa"}
          active={trackChanges}
          onClick={() => {
            onToggleTrackChanges();
            if (!trackChanges) {
              editor?.chain().focus().setHighlight({ color: "#dcfce7" }).run();
            } else {
              editor?.chain().focus().unsetHighlight().run();
            }
          }}
        />
        <RCol>
          <RSmall
            icon={Check}
            label="Chấp nhận sửa"
            iconClass="text-emerald-600"
            onClick={() =>
              editor?.chain().focus().selectAll().unsetHighlight().unsetStrike().run()
            }
          />
          <RSmall
            icon={X}
            label="Đánh dấu xóa"
            iconClass="text-rose-600"
            onClick={() =>
              editor
                ?.chain()
                .focus()
                .setHighlight({ color: "#fee2e2" })
                .toggleStrike()
                .run()
            }
          />
        </RCol>
      </RGroup>

      <RGroup label="So sánh">
        <RBig icon={GitCompare} label="So sánh 2 bản" onClick={onOpenCompare} />
      </RGroup>

      <RGroup label={t.gProtect}>
        <RBig
          icon={readOnly ? Lock : Unlock}
          label={readOnly ? t.readOnly : t.editable}
          active={readOnly}
          onClick={() => onSetReadOnly(!readOnly)}
        />
      </RGroup>
    </div>
  );
}
