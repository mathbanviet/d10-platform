"use client";

import type { Editor } from "@tiptap/core";
import type { DocSettings, RibbonTabId, ViewMode } from "./wordTypes";
import type { ExportFormat } from "./docExport";
import { HomeRibbon } from "./tabs/HomeRibbon";
import { InsertRibbon } from "./tabs/InsertRibbon";
import { DesignRibbon } from "./tabs/DesignRibbon";
import { LayoutRibbon } from "./tabs/LayoutRibbon";
import { ReferencesRibbon } from "./tabs/ReferencesRibbon";
import { MailingsRibbon } from "./tabs/MailingsRibbon";
import { ReviewRibbon } from "./tabs/ReviewRibbon";
import { ViewRibbon } from "./tabs/ViewRibbon";
import { HelpRibbon } from "./tabs/HelpRibbon";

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
}

/** Bộ điều phối Ribbon theo 9 tab chuẩn Microsoft Word 2024. */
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
}: WordRibbonProps) {
  switch (tab) {
    case "insert":
      return <InsertRibbon editor={editor} />;
    case "design":
      return <DesignRibbon settings={settings} updateSettings={updateSettings} />;
    case "layout":
      return (
        <LayoutRibbon
          settings={settings}
          updateSettings={updateSettings}
          onZoom={onZoom}
          onToggleRuler={onToggleRuler}
        />
      );
    case "references":
      return (
        <ReferencesRibbon
          editor={editor}
          onInsertFootnote={onInsertFootnote}
          onInsertComment={onInsertComment}
          onCitations={onCitations}
        />
      );
    case "mailings":
      return <MailingsRibbon editor={editor} onMailMerge={onMailMerge} />;
    case "review":
      return (
        <ReviewRibbon
          editor={editor}
          onFind={onFind}
          onWordCount={onWordCount}
          onInsertComment={onInsertComment}
          onSetReadOnly={onSetReadOnly}
          onMailMerge={onMailMerge}
          onCitations={onCitations}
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
        />
      );
    case "help":
      return (
        <HelpRibbon
          onShowShortcuts={onShowShortcuts}
          onToggleAi={onToggleAi}
          onExport={onExport}
          onBackstage={onBackstage}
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
          onWordCount={onWordCount}
          onInsertComment={onInsertComment}
          onMailMerge={onMailMerge}
          onCitations={onCitations}
        />
      );
  }
}
