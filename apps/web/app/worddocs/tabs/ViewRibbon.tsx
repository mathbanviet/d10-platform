"use client";

import {
  BookOpen,
  FilePlus2,
  FileText,
  Grid3X3,
  ListTree,
  Maximize2,
  Monitor,
  Ruler,
  Scan,
  Sparkles,
  Zap,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { RBig, RCol, RGroup, RSmall } from "../wdUi";
import type { ViewMode } from "../wordTypes";
import type { WordDict } from "../wordI18n";

export interface ViewRibbonProps {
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
  onOpenMacro: () => void;
  t: WordDict;
}

/** Tab Xem chuẩn Microsoft Word 2024: Chế độ xem, Tập trung, Hiển thị, Thu phóng, Cửa sổ. */
export function ViewRibbon({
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
  onOpenMacro,
  t,
}: ViewRibbonProps) {
  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      <RGroup label={t.gViews}>
        <RBig
          icon={BookOpen}
          label={t.readMode}
          active={viewMode === "read"}
          onClick={() => onSetViewMode("read")}
        />
        <RBig
          icon={FileText}
          label={t.printLayout}
          active={viewMode === "print"}
          onClick={() => onSetViewMode("print")}
        />
        <RBig
          icon={Monitor}
          label={t.webLayout}
          active={viewMode === "web"}
          onClick={() => onSetViewMode("web")}
        />
      </RGroup>

      <RGroup label={t.gImmersive}>
        <RBig
          icon={Maximize2}
          label={t.focusMode}
          active={focusMode}
          onClick={onToggleFocus}
        />
        <RBig
          icon={Sparkles}
          label={t.aiBtn}
          active={aiOpen}
          iconClass="text-violet-600"
          onClick={onToggleAi}
        />
      </RGroup>

      <RGroup label={t.gShow}>
        <RCol>
          <RSmall
            icon={Ruler}
            label={showRuler ? `✓ ${t.ruler}` : t.ruler}
            active={showRuler}
            onClick={onToggleRuler}
          />
          <RSmall
            icon={Grid3X3}
            label={showGrid ? `✓ ${t.gridlines}` : t.gridlines}
            active={showGrid}
            onClick={onToggleGrid}
          />
          <RSmall
            icon={ListTree}
            label={showNav ? `✓ ${t.navPane}` : t.navPane}
            active={showNav}
            onClick={onToggleNav}
          />
        </RCol>
      </RGroup>

      <RGroup label={`${t.gZoom} (${zoom}%)`}>
        <RCol>
          <RSmall icon={ZoomIn} label={`${t.zoomIn} (+10%)`} onClick={() => onZoom(10)} />
          <RSmall icon={ZoomOut} label={`${t.zoomOut} (-10%)`} onClick={() => onZoom(-10)} />
          <RSmall icon={Scan} label={t.zoom100} onClick={onResetZoom} />
        </RCol>
      </RGroup>

      <RGroup label={t.gWindow}>
        <RBig
          icon={FilePlus2}
          label={t.newWindow}
          onClick={() => window.open("/worddocs", "_blank", "noopener,noreferrer")}
        />
      </RGroup>

      <RGroup label="Macro">
        <RBig
          icon={Zap}
          label="Tự động hóa"
          iconClass="text-amber-600"
          onClick={onOpenMacro}
        />
      </RGroup>
    </div>
  );
}
