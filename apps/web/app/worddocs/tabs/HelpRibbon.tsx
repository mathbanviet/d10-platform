"use client";

import {
  BookOpen,
  Download,
  FileText,
  HelpCircle,
  Keyboard,
  Languages,
  Printer,
  Sparkles,
} from "lucide-react";
import { RBig, RCol, RGroup, RSmall } from "../wdUi";
import type { ExportFormat } from "../docExport";
import type { WordDict } from "../wordI18n";

export interface HelpRibbonProps {
  onShowShortcuts: () => void;
  onToggleAi: () => void;
  onExport: (fmt: ExportFormat) => void;
  onBackstage: () => void;
  onToggleLang: () => void;
  t: WordDict;
}

/** Tab Trợ giúp chuẩn Microsoft Word 2024 + lối tắt AI Copilot, Đổi ngôn ngữ & Xuất nhanh. */
export function HelpRibbon({
  onShowShortcuts,
  onToggleAi,
  onExport,
  onBackstage,
  onToggleLang,
  t,
}: HelpRibbonProps) {
  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      <RGroup label={t.gHelp}>
        <RBig icon={Keyboard} label={t.shortcuts} onClick={onShowShortcuts} />
        <RBig
          icon={Sparkles}
          label={t.aiBtn}
          iconClass="text-violet-600"
          onClick={onToggleAi}
        />
        <RBig icon={BookOpen} label={t.templates} onClick={onBackstage} />
        <RBig icon={Languages} label={t.switchLang} onClick={onToggleLang} />
      </RGroup>

      <RGroup label={t.gQuickExport}>
        <RCol>
          <RSmall
            icon={Download}
            label={t.exportDocx}
            onClick={() => onExport("docx")}
          />
          <RSmall
            icon={FileText}
            label={t.exportOdt}
            onClick={() => onExport("odt")}
          />
          <RSmall
            icon={Printer}
            label={t.exportPdf}
            onClick={() => onExport("pdf")}
          />
        </RCol>
      </RGroup>

      <RGroup label={t.gInfo}>
        <RCol>
          <RSmall
            icon={HelpCircle}
            label={t.aboutWordDocs}
            onClick={onShowShortcuts}
          />
          <div className="px-1.5 text-[11px] text-slate-500">{t.infoDesc}</div>
        </RCol>
      </RGroup>
    </div>
  );
}
