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
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { RBig, RCol, RGroup, RSmall } from "../wdUi";
import type { ViewMode } from "../wordTypes";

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
}: ViewRibbonProps) {
  return (
    <div className="flex h-full items-stretch overflow-x-auto whitespace-nowrap">
      <RGroup label="Chế độ xem">
        <RBig
          icon={BookOpen}
          label="Chế độ đọc"
          active={viewMode === "read"}
          onClick={() => onSetViewMode("read")}
          title="Chế độ đọc toàn màn hình (Read Mode)"
        />
        <RBig
          icon={FileText}
          label="Bố cục in"
          active={viewMode === "print"}
          onClick={() => onSetViewMode("print")}
          title="Bố cục in chuẩn trang A4/Letter (Print Layout)"
        />
        <RBig
          icon={Monitor}
          label="Bố cục Web"
          active={viewMode === "web"}
          onClick={() => onSetViewMode("web")}
          title="Hiển thị toàn chiều rộng màn hình (Web Layout)"
        />
      </RGroup>

      <RGroup label="Tập trung">
        <RBig
          icon={Maximize2}
          label="Tập trung"
          active={focusMode}
          onClick={onToggleFocus}
          title="Ẩn thanh công cụ để tập trung viết (Esc để thoát)"
        />
        <RBig
          icon={Sparkles}
          label="AI Copilot"
          active={aiOpen}
          iconClass="text-violet-600"
          onClick={onToggleAi}
          title="Bật/tắt bảng Trợ lý AI Copilot bên phải"
        />
      </RGroup>

      <RGroup label="Hiển thị">
        <RCol>
          <RSmall
            icon={Ruler}
            label={showRuler ? "✓ Thước kẻ (Ruler)" : "Thước kẻ (Ruler)"}
            active={showRuler}
            onClick={onToggleRuler}
          />
          <RSmall
            icon={Grid3X3}
            label={showGrid ? "✓ Đường lưới (Grid)" : "Đường lưới (Grid)"}
            active={showGrid}
            onClick={onToggleGrid}
          />
          <RSmall
            icon={ListTree}
            label={showNav ? "✓ Điều hướng (Nav)" : "Điều hướng (Nav)"}
            active={showNav}
            onClick={onToggleNav}
          />
        </RCol>
      </RGroup>

      <RGroup label={`Thu phóng (${zoom}%)`}>
        <RCol>
          <RSmall icon={ZoomIn} label="Phóng to (+10%)" onClick={() => onZoom(10)} />
          <RSmall icon={ZoomOut} label="Thu nhỏ (-10%)" onClick={() => onZoom(-10)} />
          <RSmall icon={Scan} label="Đặt lại 100%" onClick={onResetZoom} />
        </RCol>
      </RGroup>

      <RGroup label="Cửa sổ">
        <RBig
          icon={FilePlus2}
          label="Cửa sổ mới"
          onClick={() => window.open("/worddocs", "_blank", "noopener,noreferrer")}
          title="Mở thêm một cửa sổ WordDocs 365 mới"
        />
      </RGroup>
    </div>
  );
}
