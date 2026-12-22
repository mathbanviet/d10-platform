"use client";

import type { Editor } from "@tiptap/core";
import type { DocSettings, RibbonTabId, ViewMode } from "./wordTypes";
import type { ExportFormat } from "./docExport";
import type { WordDict, WordLang } from "./wordI18n";
import { HomeRibbon } from "./tabs/HomeRibbon";
import { InsertRibbon } from "./tabs/InsertRibbon";
import { DesignRibbon } from "./tabs/DesignRibbon";
import { LayoutRibbon } from "./tabs/LayoutRibbon";
import { ReferencesRibbon } from "./tabs/ReferencesRibbon";
import { MailingsRibbon } from "./tabs/MailingsRibbon";
import { ReviewRibbon } from "./tabs/ReviewRibbon";
import { ViewRibbon } from "./tabs/ViewRibbon";
import { HelpRibbon } from "./tabs/HelpRibbon";
import { TableDesignRibbon } from "./tabs/TableDesignRibbon";
import { TableLayoutRibbon } from "./tabs/TableLayoutRibbon";

export interface WordRibbonProps {
  tab: RibbonTabId;
  editor: Editor | null;
  settings: DocSettings;
  updateSettings: (patch: Partial<DocSettings>) => void;
  viewMode: ViewMode;
  onSetViewMode: (mode: ViewMode) => void;
  zoom: number;
  onZoom: (delta: number) => void;
  onResetZoom: () => void;
  showRuler: boolean;
  onToggleRuler: () => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  showNav: boolean;
  onToggleNav: () => void;
  focusMode: boolean;
  onToggleFocus: () => void;
  aiOpen: boolean;
  onToggleAi: () => void;
  spellcheck: boolean;
  readOnly: boolean;
  trackChanges: boolean;
  onToggleTrackChanges: () => void;
  onToggleSpellcheck: () => void;
  onToggleLang: () => void;
  onOpenCompare: () => void;
  onOpenMacro: () => void;
  onFind: () => void;
  onWordCount: () => void;
  onInsertFootnote: () => void;
  onInsertComment: () => void;
  onSetReadOnly: (v: boolean) => void;
  onMailMerge: () => void;
  onCitations: () => void;
  onShowShortcuts: () => void;
  onExport: (fmt: ExportFormat) => void;
  onBackstage: () => void;
  lang: WordLang;
  t: WordDict;
}

/** Bộ điều phối 9 tab Ribbon chuẩn Microsoft Word 2024 (hỗ trợ song ngữ VI / EN). */
export function WordRibbon({
  tab,
  editor,
  settings,
  updateSettings,
  viewMode,
  onSetViewMode,
  zoom,
  onZoom,
  onResetZoom,
  showRuler,
  onToggleRuler,
  showGrid,
  onToggleGrid,
  showNav,
  onToggleNav,
  focusMode,
  onToggleFocus,
  aiOpen,
  onToggleAi,
  spellcheck,
  readOnly,
  trackChanges,
  onToggleTrackChanges,
  onToggleSpellcheck,
  onToggleLang,
  onOpenCompare,
  onOpenMacro,
  onFind,
  onWordCount,
  onInsertFootnote,
  onInsertComment,
  onSetReadOnly,
  onMailMerge,
  onCitations,
  onShowShortcuts,
  onExport,
  onBackstage,
  lang,
  t,
}: WordRibbonProps) {
  switch (tab) {
    case "insert":
      return (
        <InsertRibbon
          editor={editor}
          settings={settings}
          updateSettings={updateSettings}
          onInsertComment={onInsertComment}
          t={t}
        />
      );
    case "design":
      return <DesignRibbon settings={settings} updateSettings={updateSettings} t={t} />;
    case "layout":
      return (
        <LayoutRibbon
          settings={settings}
          updateSettings={updateSettings}
          onZoom={onZoom}
          onToggleRuler={onToggleRuler}
          t={t}
        />
      );
    case "references":
      return (
        <ReferencesRibbon
          editor={editor}
          onInsertFootnote={onInsertFootnote}
          onCitations={onCitations}
          onToggleNav={onToggleNav}
          t={t}
        />
      );
    case "mailings":
      return <MailingsRibbon editor={editor} onMailMerge={onMailMerge} t={t} />;
    case "review":
      return (
        <ReviewRibbon
          editor={editor}
          spellcheck={spellcheck}
          readOnly={readOnly}
          trackChanges={trackChanges}
          onToggleTrackChanges={onToggleTrackChanges}
          onToggleSpellcheck={onToggleSpellcheck}
          onWordCount={onWordCount}
          onInsertComment={onInsertComment}
          onSetReadOnly={onSetReadOnly}
          onToggleLang={onToggleLang}
          onToggleAi={onToggleAi}
          onOpenCompare={onOpenCompare}
          t={t}
        />
      );
    case "view":
      return (
        <ViewRibbon
          viewMode={viewMode}
          onSetViewMode={onSetViewMode}
          zoom={zoom}
          onZoom={onZoom}
          onResetZoom={onResetZoom}
          showRuler={showRuler}
          onToggleRuler={onToggleRuler}
          showGrid={showGrid}
          onToggleGrid={onToggleGrid}
          showNav={showNav}
          onToggleNav={onToggleNav}
          focusMode={focusMode}
          onToggleFocus={onToggleFocus}
          aiOpen={aiOpen}
          onToggleAi={onToggleAi}
          onOpenMacro={onOpenMacro}
          t={t}
        />
      );
    case "tableDesign":
      return <TableDesignRibbon editor={editor} lang={lang} />;
    case "tableLayout":
      return <TableLayoutRibbon editor={editor} lang={lang} />;
    case "help":
      return (
        <HelpRibbon
          onShowShortcuts={onShowShortcuts}
          onToggleAi={onToggleAi}
          onExport={onExport}
          onBackstage={onBackstage}
          onToggleLang={onToggleLang}
          t={t}
        />
      );
    case "home":
    default:
      return (
        <HomeRibbon
          editor={editor}
          settings={settings}
          updateSettings={updateSettings}
          onFind={onFind}
          t={t}
        />
      );
  }
}
