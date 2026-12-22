"use client";

import {
  BookOpen,
  Download,
  FileText,
  HelpCircle,
  Keyboard,
  Printer,
  Sparkles,
} from "lucide-react";
import { RBig, RCol, RGroup, RSmall } from "../wdUi";
import type { ExportFormat } from "../docExport";

export interface HelpRibbonProps {
  onShowShortcuts: () => void;
  onToggleAi: () => void;
  onExport: (fmt: ExportFormat) => void;
  onBackstage: () => void;
}

/** Tab Trợ giúp chuẩn Microsoft Word 2024 + lối tắt AI Copilot & Xuất nhanh. */
export function HelpRibbon({
  onShowShortcuts,
  onToggleAi,
  onExport,
  onBackstage,
}: HelpRibbonProps) {
  return (
    <div className="flex h-full items-stretch overflow-x-auto whitespace-nowrap">
      <RGroup label="Trợ giúp">
        <RBig
          icon={Keyboard}
          label="Phím tắt"
          title="Xem bảng phím tắt chuẩn Microsoft Word 2024"
          onClick={onShowShortcuts}
        />
        <RBig
          icon={Sparkles}
          label="AI Copilot"
          title="Mở bảng Trợ lý AI viết, sửa lỗi, dịch và tóm tắt văn bản"
          iconClass="text-violet-600"
          onClick={onToggleAi}
        />
        <RBig
          icon={BookOpen}
          label="Mẫu văn bản"
          title="Mở kho mẫu Giáo án, Đề kiểm tra, Đơn từ, Báo cáo"
          onClick={onBackstage}
        />
      </RGroup>

      <RGroup label="Xuất nhanh (Office & LibreOffice)">
        <RCol>
          <RSmall
            icon={Download}
            label="Tải Word (.docx)"
            onClick={() => onExport("docx")}
          />
          <RSmall
            icon={FileText}
            label="Tải LibreOffice (.odt)"
            onClick={() => onExport("odt")}
          />
          <RSmall
            icon={Printer}
            label="In / Xuất PDF (Ctrl+P)"
            onClick={() => onExport("pdf")}
          />
        </RCol>
      </RGroup>

      <RGroup label="Thông tin">
        <RCol>
          <RSmall
            icon={HelpCircle}
            label="WordDocs 365 • Điểm 10⁺"
            onClick={onShowShortcuts}
          />
          <div className="px-1.5 text-[11px] text-slate-500">
            Chuẩn Office 2024 • Tự động lưu • 0% Quảng cáo
          </div>
        </RCol>
      </RGroup>
    </div>
  );
}
