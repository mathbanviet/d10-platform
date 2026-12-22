"use client";

import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ArrowUpZA,
  Bold,
  ClipboardPaste,
  Columns,
  Copy,
  DollarSign,
  Download,
  Eraser,
  FileSpreadsheet,
  Grid3X3,
  Italic,
  Minus,
  PaintBucket,
  Palette,
  Percent,
  Plus,
  Printer,
  Rows,
  Scissors,
  Search,
  Sigma,
  Sparkles,
  Table,
  Trash2,
  Underline,
  WrapText,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  ColorMenu,
  RBig,
  RCol,
  RGroup,
  RIcon,
  RPopover,
  RRow,
  RSelect,
  RSmall,
} from "../worddocs/wdUi";
import { WORD_FONTS } from "../worddocs/wordTypes";
import type {
  CellStyle,
  ExcelLang,
  ExcelTabId,
  NumberFormatId,
} from "./excelTypes";

export interface ExcelRibbonProps {
  tab: ExcelTabId;
  lang: ExcelLang;
  activeStyle: CellStyle;
  onPatchStyle: (patch: Partial<CellStyle>) => void;
  onCopy: () => void;
  onCut: () => void;
  onPaste: () => void;
  onClearSelection: () => void;
  onAutoSum: () => void;
  onInsertFormula: (fn: string) => void;
  onSortCol: (asc: boolean) => void;
  onAddRow: () => void;
  onAddCol: () => void;
  onDeleteRow: () => void;
  onDeleteCol: () => void;
  onFormatAsTable: () => void;
  onConditionalHighlight: () => void;
  onToggleGridlines: () => void;
  showGridlines: boolean;
  onZoom: (delta: number) => void;
  onResetZoom: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onPrint: () => void;
  onFocusSearch: () => void;
}

const FONT_SIZES = [9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36];

/** Thanh Ribbon chuẩn Microsoft Excel 2024 (Ảnh 2) với 9 tab song ngữ VI / EN. */
export function ExcelRibbon({
  tab,
  lang,
  activeStyle,
  onPatchStyle,
  onCopy,
  onCut,
  onPaste,
  onClearSelection,
  onAutoSum,
  onInsertFormula,
  onSortCol,
  onAddRow,
  onAddCol,
  onDeleteRow,
  onDeleteCol,
  onFormatAsTable,
  onConditionalHighlight,
  onToggleGridlines,
  showGridlines,
  onZoom,
  onResetZoom,
  onExportCsv,
  onExportJson,
  onPrint,
  onFocusSearch,
}: ExcelRibbonProps) {
  const isVi = lang === "vi";
  const fontSize = activeStyle.fontSize ?? 11;
  const fontLabel =
    WORD_FONTS.find((f) => f.css === activeStyle.fontFamily)?.label ?? "Calibri";

  if (tab === "insert") {
    return (
      <div className="flex h-full items-stretch whitespace-nowrap">
        <RGroup label={isVi ? "Bảng" : "Tables"}>
          <RBig
            icon={Table}
            label={isVi ? "Định dạng bảng" : "Table"}
            iconClass="text-[#107c41]"
            onClick={onFormatAsTable}
          />
        </RGroup>
        <RGroup label={isVi ? "Hàng & Cột" : "Rows & Columns"}>
          <RBig icon={Rows} label={isVi ? "Thêm hàng" : "Insert Row"} iconClass="text-[#107c41]" onClick={onAddRow} />
          <RBig icon={Columns} label={isVi ? "Thêm cột" : "Insert Col"} iconClass="text-[#107c41]" onClick={onAddCol} />
        </RGroup>
        <RGroup label={isVi ? "Hàm nhanh" : "Quick Functions"}>
          <RBig icon={Sigma} label="SUM" iconClass="text-[#107c41]" onClick={onAutoSum} />
          <RCol>
            <RSmall icon={Sigma} label="AVERAGE" iconClass="text-[#107c41]" onClick={() => onInsertFormula("=AVERAGE(A1:A5)")} />
            <RSmall icon={Sigma} label="MAX / MIN" iconClass="text-[#107c41]" onClick={() => onInsertFormula("=MAX(A1:A5)")} />
          </RCol>
        </RGroup>
      </div>
    );
  }

  if (tab === "formulas") {
    return (
      <div className="flex h-full items-stretch whitespace-nowrap">
        <RGroup label={isVi ? "Thư viện hàm" : "Function Library"}>
          <RBig icon={Sigma} label="AutoSum" iconClass="text-[#107c41]" onClick={onAutoSum} />
          <RCol>
            <RSmall icon={Sigma} label="=SUM(A1:A5)" iconClass="text-[#107c41]" onClick={() => onInsertFormula("=SUM(A1:A5)")} />
            <RSmall icon={Sigma} label="=AVERAGE(A1:A5)" iconClass="text-[#107c41]" onClick={() => onInsertFormula("=AVERAGE(A1:A5)")} />
            <RSmall icon={Sigma} label='=IF(A1>=5,"Đạt","Chưa")' iconClass="text-[#107c41]" onClick={() => onInsertFormula('=IF(A1>=5,"Đạt","Chưa")')} />
          </RCol>
          <RCol>
            <RSmall icon={Sigma} label="=MIN(A1:A5)" iconClass="text-[#107c41]" onClick={() => onInsertFormula("=MIN(A1:A5)")} />
            <RSmall icon={Sigma} label="=MAX(A1:A5)" iconClass="text-[#107c41]" onClick={() => onInsertFormula("=MAX(A1:A5)")} />
            <RSmall icon={Sigma} label="=COUNT(A1:A5)" iconClass="text-[#107c41]" onClick={() => onInsertFormula("=COUNT(A1:A5)")} />
          </RCol>
        </RGroup>
      </div>
    );
  }

  if (tab === "data") {
    return (
      <div className="flex h-full items-stretch whitespace-nowrap">
        <RGroup label={isVi ? "Sắp xếp & Lọc" : "Sort & Filter"}>
          <RBig icon={ArrowDownAZ} label={isVi ? "Sắp xếp A→Z" : "Sort A-Z"} iconClass="text-[#107c41]" onClick={() => onSortCol(true)} />
          <RBig icon={ArrowUpZA} label={isVi ? "Sắp xếp Z→A" : "Sort Z-A"} iconClass="text-[#107c41]" onClick={() => onSortCol(false)} />
        </RGroup>
        <RGroup label={isVi ? "Xuất dữ liệu" : "Export Data"}>
          <RBig icon={Download} label="Xuất CSV" iconClass="text-[#107c41]" onClick={onExportCsv} />
          <RBig icon={FileSpreadsheet} label="Lưu JSON" iconClass="text-[#107c41]" onClick={onExportJson} />
        </RGroup>
      </div>
    );
  }

  if (tab === "view") {
    return (
      <div className="flex h-full items-stretch whitespace-nowrap">
        <RGroup label={isVi ? "Hiển thị" : "Show"}>
          <RBig
            icon={Grid3X3}
            label={isVi ? "Đường lưới" : "Gridlines"}
            active={showGridlines}
            iconClass="text-[#107c41]"
            onClick={onToggleGridlines}
          />
        </RGroup>
        <RGroup label={isVi ? "Thu phóng" : "Zoom"}>
          <RCol>
            <RSmall icon={ZoomIn} label={isVi ? "Phóng to (+10%)" : "Zoom In"} iconClass="text-[#107c41]" onClick={() => onZoom(10)} />
            <RSmall icon={ZoomOut} label={isVi ? "Thu nhỏ (-10%)" : "Zoom Out"} iconClass="text-[#107c41]" onClick={() => onZoom(-10)} />
            <RSmall icon={Grid3X3} label="100%" iconClass="text-[#107c41]" onClick={onResetZoom} />
          </RCol>
        </RGroup>
      </div>
    );
  }

  if (tab === "pageLayout" || tab === "draw" || tab === "review" || tab === "help") {
    return (
      <div className="flex h-full items-stretch whitespace-nowrap">
        <RGroup label={isVi ? "In ấn & Xuất" : "Print & Export"}>
          <RBig icon={Printer} label={isVi ? "In bảng tính" : "Print"} iconClass="text-[#107c41]" onClick={onPrint} />
          <RBig icon={Download} label={isVi ? "Xuất CSV" : "Export CSV"} iconClass="text-[#107c41]" onClick={onExportCsv} />
          <RBig icon={FileSpreadsheet} label={isVi ? "Lưu JSON" : "Export JSON"} iconClass="text-[#107c41]" onClick={onExportJson} />
        </RGroup>
        <RGroup label={isVi ? "Thông tin" : "Info"}>
          <div className="px-2 text-xs text-slate-600">
            ExcelSheets 365 • Chuẩn Office 2024 • Hỗ trợ công thức fx, đa trang tính &amp; 0% Quảng cáo
          </div>
        </RGroup>
      </div>
    );
  }

  // Tab Trang chủ (Home) — đầy đủ 7 nhóm y hệt Ảnh 2
  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      {/* 1. Bảng tạm (Clipboard) */}
      <RGroup label={isVi ? "Bảng tạm" : "Clipboard"}>
        <RBig icon={ClipboardPaste} label={isVi ? "Dán" : "Paste"} iconClass="text-[#107c41]" onClick={onPaste} />
        <RCol>
          <RSmall icon={Scissors} label={isVi ? "Cắt" : "Cut"} iconClass="text-[#107c41]" onClick={onCut} />
          <RSmall icon={Copy} label={isVi ? "Sao chép" : "Copy"} iconClass="text-[#107c41]" onClick={onCopy} />
        </RCol>
      </RGroup>

      {/* 2. Phông chữ (Font) */}
      <RGroup label={isVi ? "Phông chữ" : "Font"}>
        <div className="flex flex-col justify-center gap-1.5">
          <RRow className="gap-1">
            <RSelect
              value={fontLabel}
              onChange={(v) => {
                const found = WORD_FONTS.find((f) => f.label === v);
                if (found) onPatchStyle({ fontFamily: found.css });
              }}
              options={WORD_FONTS.map((f) => ({ value: f.label, label: f.label }))}
              width={120}
              title={isVi ? "Phông chữ" : "Font"}
            />
            <RSelect
              value={String(fontSize)}
              onChange={(v) => onPatchStyle({ fontSize: Number(v) || 11 })}
              options={FONT_SIZES.map((s) => ({ value: String(s), label: String(s) }))}
              width={48}
              title={isVi ? "Cỡ chữ" : "Font Size"}
            />
            <RIcon icon={Plus} title={isVi ? "Tăng cỡ chữ" : "Increase Font"} onClick={() => onPatchStyle({ fontSize: Math.min(36, fontSize + 1) })} />
            <RIcon icon={Minus} title={isVi ? "Giảm cỡ chữ" : "Decrease Font"} onClick={() => onPatchStyle({ fontSize: Math.max(8, fontSize - 1) })} />
          </RRow>
          <RRow className="gap-0.5">
            <RIcon icon={Bold} title={isVi ? "In đậm" : "Bold"} active={activeStyle.bold} onClick={() => onPatchStyle({ bold: !activeStyle.bold })} />
            <RIcon icon={Italic} title={isVi ? "In nghiêng" : "Italic"} active={activeStyle.italic} onClick={() => onPatchStyle({ italic: !activeStyle.italic })} />
            <RIcon icon={Underline} title={isVi ? "Gạch chân" : "Underline"} active={activeStyle.underline} onClick={() => onPatchStyle({ underline: !activeStyle.underline })} />
            <RIcon icon={Grid3X3} title={isVi ? "Viền ô" : "Borders"} active={activeStyle.border} onClick={() => onPatchStyle({ border: !activeStyle.border })} />
            <RPopover
              width={215}
              trigger={(_o, toggle) => (
                <RIcon icon={PaintBucket} title={isVi ? "Màu nền ô" : "Fill Color"} arrow iconClass="text-amber-500" onClick={toggle} />
              )}
            >
              {(close) => (
                <ColorMenu
                  title={isVi ? "Màu nền ô" : "Fill Color"}
                  onPick={(c) => {
                    onPatchStyle({ bgColor: c });
                    close();
                  }}
                  onClear={() => {
                    onPatchStyle({ bgColor: undefined });
                    close();
                  }}
                />
              )}
            </RPopover>
            <RPopover
              width={215}
              trigger={(_o, toggle) => (
                <RIcon icon={Palette} title={isVi ? "Màu chữ" : "Font Color"} arrow iconClass="text-rose-600" onClick={toggle} />
              )}
            >
              {(close) => (
                <ColorMenu
                  title={isVi ? "Màu chữ" : "Font Color"}
                  onPick={(c) => {
                    onPatchStyle({ color: c });
                    close();
                  }}
                  onClear={() => {
                    onPatchStyle({ color: undefined });
                    close();
                  }}
                />
              )}
            </RPopover>
          </RRow>
        </div>
      </RGroup>

      {/* 3. Căn chỉnh (Alignment) */}
      <RGroup label={isVi ? "Căn chỉnh" : "Alignment"}>
        <div className="flex flex-col justify-center gap-1.5">
          <RRow className="gap-0.5">
            <RIcon icon={AlignLeft} title={isVi ? "Căn trái" : "Align Left"} active={activeStyle.align === "left"} onClick={() => onPatchStyle({ align: "left" })} />
            <RIcon icon={AlignCenter} title={isVi ? "Căn giữa" : "Center"} active={activeStyle.align === "center"} onClick={() => onPatchStyle({ align: "center" })} />
            <RIcon icon={AlignRight} title={isVi ? "Căn phải" : "Align Right"} active={activeStyle.align === "right"} onClick={() => onPatchStyle({ align: "right" })} />
          </RRow>
          <RRow className="gap-1">
            <RSmall
              icon={WrapText}
              label={isVi ? "Xuống dòng" : "Wrap Text"}
              active={activeStyle.wrap}
              iconClass="text-[#107c41]"
              onClick={() => onPatchStyle({ wrap: !activeStyle.wrap })}
            />
          </RRow>
        </div>
      </RGroup>

      {/* 4. Số (Number) */}
      <RGroup label={isVi ? "Số" : "Number"}>
        <div className="flex flex-col justify-center gap-1.5">
          <RSelect
            value={activeStyle.numFmt ?? "general"}
            onChange={(v) => onPatchStyle({ numFmt: v as NumberFormatId })}
            width={118}
            title={isVi ? "Định dạng số" : "Number Format"}
            options={[
              { value: "general", label: isVi ? "Chung (General)" : "General" },
              { value: "number", label: isVi ? "Số (1.234,00)" : "Number" },
              { value: "currency", label: isVi ? "Tiền tệ (VNĐ)" : "Currency" },
              { value: "percent", label: isVi ? "Phần trăm (%)" : "Percentage" },
              { value: "date", label: isVi ? "Ngày tháng" : "Date" },
            ]}
          />
          <RRow className="gap-0.5">
            <RIcon icon={DollarSign} title={isVi ? "Tiền tệ VNĐ" : "Currency"} active={activeStyle.numFmt === "currency"} onClick={() => onPatchStyle({ numFmt: "currency", align: "right" })} />
            <RIcon icon={Percent} title={isVi ? "Phần trăm (%)" : "Percent"} active={activeStyle.numFmt === "percent"} onClick={() => onPatchStyle({ numFmt: "percent", align: "right" })} />
            <RIcon
              title={isVi ? "Tăng chữ số thập phân" : "Increase Decimal"}
              onClick={() => onPatchStyle({ numFmt: "number", decimals: Math.min(4, (activeStyle.decimals ?? 0) + 1) })}
            >
              <span className="text-[10px] font-bold">.0→</span>
            </RIcon>
            <RIcon
              title={isVi ? "Giảm chữ số thập phân" : "Decrease Decimal"}
              onClick={() => onPatchStyle({ numFmt: "number", decimals: Math.max(0, (activeStyle.decimals ?? 2) - 1) })}
            >
              <span className="text-[10px] font-bold">←.0</span>
            </RIcon>
          </RRow>
        </div>
      </RGroup>

      {/* 5. Kiểu (Styles) */}
      <RGroup label={isVi ? "Kiểu" : "Styles"}>
        <RBig
          icon={Sparkles}
          label={isVi ? "Định dạng có ĐK" : "Conditional"}
          iconClass="text-[#107c41]"
          onClick={onConditionalHighlight}
        />
        <RBig
          icon={Table}
          label={isVi ? "Kiểu bảng" : "Format Table"}
          iconClass="text-[#107c41]"
          onClick={onFormatAsTable}
        />
      </RGroup>

      {/* 6. Ô (Cells) */}
      <RGroup label={isVi ? "Ô" : "Cells"}>
        <RCol>
          <RSmall icon={Rows} label={isVi ? "Chèn hàng" : "Insert Row"} iconClass="text-[#107c41]" onClick={onAddRow} />
          <RSmall icon={Columns} label={isVi ? "Chèn cột" : "Insert Col"} iconClass="text-[#107c41]" onClick={onAddCol} />
          <RSmall icon={Trash2} label={isVi ? "Xóa hàng" : "Delete Row"} iconClass="text-rose-600" onClick={onDeleteRow} />
        </RCol>
        <RCol>
          <RSmall icon={Trash2} label={isVi ? "Xóa cột" : "Delete Col"} iconClass="text-rose-600" onClick={onDeleteCol} />
        </RCol>
      </RGroup>

      {/* 7. Chỉnh sửa (Editing) */}
      <RGroup label={isVi ? "Chỉnh sửa" : "Editing"}>
        <RBig icon={Sigma} label="AutoSum" iconClass="text-[#107c41]" onClick={onAutoSum} />
        <RCol>
          <RSmall icon={ArrowDownAZ} label={isVi ? "Sắp xếp A→Z" : "Sort A-Z"} iconClass="text-[#107c41]" onClick={() => onSortCol(true)} />
          <RSmall icon={Search} label={isVi ? "Tìm kiếm" : "Find"} iconClass="text-[#107c41]" onClick={onFocusSearch} />
          <RSmall icon={Eraser} label={isVi ? "Xóa ô" : "Clear"} iconClass="text-rose-600" onClick={onClearSelection} />
        </RCol>
      </RGroup>
    </div>
  );
}
