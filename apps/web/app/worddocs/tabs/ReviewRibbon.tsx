"use client";

import { useState } from "react";
import {
  FileText,
  Languages,
  Lock,
  MessageSquareText,
  Sparkles,
  SpellCheck,
  Unlock,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { Editor } from "@tiptap/core";
import { RBig, RCol, RGroup, RSmall } from "../wdUi";
import type { WordDict } from "../wordI18n";

export interface ReviewRibbonProps {
  editor: Editor | null;
  spellcheck: boolean;
  readOnly: boolean;
  onToggleSpellcheck: () => void;
  onWordCount: () => void;
  onInsertComment: () => void;
  onSetReadOnly: (v: boolean) => void;
  onToggleLang: () => void;
  onToggleAi: () => void;
  t: WordDict;
}

/** Tab Xem lại chuẩn Microsoft Word 2024: Soát lỗi, Đọc to, Ngôn ngữ, Bình luận, Bảo vệ. */
export function ReviewRibbon({
  editor,
  spellcheck,
  readOnly,
  onToggleSpellcheck,
  onWordCount,
  onInsertComment,
  onSetReadOnly,
  onToggleLang,
  onToggleAi,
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
