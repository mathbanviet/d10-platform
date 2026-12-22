"use client";

import {
  AlertTriangle,
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ArrowUpZA,
  BarChart3,
  Bold,
  ClipboardPaste,
  Code2,
  Columns,
  Copy,
  DollarSign,
  Download,
  Eraser,
  Eye,
  FileSpreadsheet,
  FilterX,
  GitBranch,
  Grid3X3,
  HelpCircle,
  Highlighter,
  Italic,
  Keyboard,
  Languages,
  LineChart,
  Lock,
  MessageSquarePlus,
  Minus,
  PaintBucket,
  Palette,
  PanelTop,
  Percent,
  PieChart,
  Plus,
  Printer,
  Rows,
  Scissors,
  Search,
  Sigma,
  Sparkles,
  Table,
  TableProperties,
  Target,
  Trash2,
  Underline,
  Unlock,
  WrapText,
  XCircle,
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
  onOpenInsertFn: () => void;
  onSortCol: (asc: boolean) => void;
  onRemoveDuplicates: () => void;
  onAddRowAbove: () => void;
  onAddRowBelow: () => void;
  onAddColLeft: () => void;
  onAddColRight: () => void;
  onDeleteRow: () => void;
  onDeleteCol: () => void;
  onOpenInsertCells: () => void;
  onOpenDeleteCells: () => void;
  onInsertSheet: () => void;
  onDeleteSheet: () => void;
  onRenameSheet: () => void;
  onFormatAsTable: () => void;
  onConditionalHighlight: () => void;
  onOpenChart: (type: "bar" | "line" | "pie") => void;
  onOpenPivot: () => void;
  onOpenGoalSeek: () => void;
  onOpenAudit: (tab: "errors" | "evaluate") => void;
  onTracePrecedents: () => void;
  onTraceDependents: () => void;
  onClearArrows: () => void;
  showFormulas: boolean;
  onToggleShowFormulas: () => void;
  onAddWatch: () => void;
  showWatchWindow: boolean;
  onToggleWatchWindow: () => void;
  onAddNote: () => void;
  readOnly: boolean;
  onToggleReadOnly: () => void;
  onToggleLang: () => void;
  showGridlines: boolean;
  onToggleGridlines: () => void;
  showFormulaBar: boolean;
  onToggleFormulaBar: () => void;
  showHeaders: boolean;
  onToggleHeaders: () => void;
  freezeTopRow: boolean;
  onToggleFreezeTopRow: () => void;
  pageOrientation: "portrait" | "landscape";
  onToggleOrientation: () => void;
  paperSize: "A4" | "Letter";
  onTogglePaperSize: () => void;
  onZoom: (delta: number) => void;
  onResetZoom: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onPrint: () => void;
  onFocusSearch: () => void;
  onOpenShortcuts: () => void;
}

const FONT_SIZES = [9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36];

/** Thanh Ribbon chuẩn Microsoft Excel 2024 đầy đủ 9 tab song ngữ VI / EN. */
export function ExcelRibbon(props: ExcelRibbonProps) {
  const {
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
    onOpenInsertFn,
    onSortCol,
    onRemoveDuplicates,
    onAddRowAbove,
    onAddRowBelow,
    onAddColLeft,
    onAddColRight,
    onDeleteRow,
    onDeleteCol,
    onOpenInsertCells,
    onOpenDeleteCells,
    onInsertSheet,
    onDeleteSheet,
    onRenameSheet,
    onFormatAsTable,
    onConditionalHighlight,
    onOpenChart,
    onOpenPivot,
    onOpenGoalSeek,
    onOpenAudit,
    onTracePrecedents,
    onTraceDependents,
    onClearArrows,
    showFormulas,
    onToggleShowFormulas,
    onAddWatch,
    showWatchWindow,
    onToggleWatchWindow,
    onAddNote,
    readOnly,
    onToggleReadOnly,
    onToggleLang,
    showGridlines,
    onToggleGridlines,
    showFormulaBar,
    onToggleFormulaBar,
    showHeaders,
    onToggleHeaders,
    freezeTopRow,
    onToggleFreezeTopRow,
    pageOrientation,
    onToggleOrientation,
    paperSize,
    onTogglePaperSize,
    onZoom,
    onResetZoom,
    onExportCsv,
    onExportJson,
    onPrint,
    onFocusSearch,
    onOpenShortcuts,
  } = props;

  const isVi = lang === "vi";
  const fontSize = activeStyle.fontSize ?? 11;
  const fontLabel =
    WORD_FONTS.find((f) => f.css === activeStyle.fontFamily)?.label ?? "Calibri";

  /* ---------------- TAB 2: CHÈN (INSERT) ---------------- */
  if (tab === "insert") {
    return (
      <div className="flex h-full items-stretch whitespace-nowrap">
        <RGroup label={isVi ? "Bảng" : "Tables"}>
          <RBig
            icon={TableProperties}
            label="PivotTable"
            iconClass="text-[#107c41]"
            onClick={onOpenPivot}
          />
          <RBig
            icon={Table}
            label={isVi ? "Định dạng bảng" : "Table"}
            iconClass="text-[#107c41]"
            onClick={onFormatAsTable}
          />
        </RGroup>
        <RGroup label={isVi ? "Biểu đồ" : "Charts"}>
          <RBig
            icon={BarChart3}
            label={isVi ? "Biểu đồ Cột" : "Bar Chart"}
            iconClass="text-[#107c41]"
            onClick={() => onOpenChart("bar")}
          />
          <RCol>
            <RSmall
              icon={LineChart}
              label={isVi ? "Biểu đồ Đường" : "Line Chart"}
              iconClass="text-blue-600"
              onClick={() => onOpenChart("line")}
            />
            <RSmall
              icon={PieChart}
              label={isVi ? "Biểu đồ Tròn" : "Pie Chart"}
              iconClass="text-amber-600"
              onClick={() => onOpenChart("pie")}
            />
          </RCol>
        </RGroup>
        <RGroup label={isVi ? "Hàng & Cột" : "Rows & Columns"}>
          <RCol>
            <RSmall
              icon={Rows}
              label={isVi ? "Chèn 1 hàng lên trên" : "Insert Row Above"}
              iconClass="text-[#107c41]"
              onClick={onAddRowAbove}
            />
            <RSmall
              icon={Rows}
              label={isVi ? "Chèn 1 hàng phía dưới" : "Insert Row Below"}
              iconClass="text-[#107c41]"
              onClick={onAddRowBelow}
            />
          </RCol>
          <RCol>
            <RSmall
              icon={Columns}
              label={isVi ? "Chèn 1 cột bên trái" : "Insert Col Left"}
              iconClass="text-[#107c41]"
              onClick={onAddColLeft}
            />
            <RSmall
              icon={Columns}
              label={isVi ? "Chèn 1 cột bên phải" : "Insert Col Right"}
              iconClass="text-[#107c41]"
              onClick={onAddColRight}
            />
          </RCol>
        </RGroup>
        <RGroup label={isVi ? "Hàm & Ghi chú" : "Functions & Notes"}>
          <RBig
            icon={Sigma}
            label={isVi ? "Chèn hàm fx" : "Insert fx"}
            iconClass="text-[#107c41]"
            onClick={onOpenInsertFn}
          />
          <RBig
            icon={MessageSquarePlus}
            label={isVi ? "Ghi chú ô" : "Cell Note"}
            iconClass="text-amber-600"
            onClick={onAddNote}
          />
        </RGroup>
      </div>
    );
  }

  /* ---------------- TAB 3: VẼ (DRAW) ---------------- */
  if (tab === "draw") {
    return (
      <div className="flex h-full items-stretch whitespace-nowrap">
        <RGroup label={isVi ? "Bút tô nhấn mạnh" : "Highlight Pens"}>
          <RBig
            icon={Highlighter}
            label={isVi ? "Tô Vàng" : "Yellow"}
            iconClass="text-amber-500"
            onClick={() => onPatchStyle({ bgColor: "#fef08a" })}
          />
          <RBig
            icon={Highlighter}
            label={isVi ? "Tô Xanh lá" : "Green"}
            iconClass="text-[#107c41]"
            onClick={() => onPatchStyle({ bgColor: "#dcfce7" })}
          />
          <RBig
            icon={Highlighter}
            label={isVi ? "Tô Xanh dương" : "Blue"}
            iconClass="text-blue-600"
            onClick={() => onPatchStyle({ bgColor: "#dbeafe" })}
          />
          <RBig
            icon={Highlighter}
            label={isVi ? "Tô Hồng đỏ" : "Rose"}
            iconClass="text-rose-500"
            onClick={() => onPatchStyle({ bgColor: "#ffe4e6" })}
          />
        </RGroup>
        <RGroup label={isVi ? "Kẻ khung & Tẩy" : "Borders & Eraser"}>
          <RBig
            icon={Grid3X3}
            label={isVi ? "Kẻ viền ô" : "Draw Border"}
            active={activeStyle.border}
            iconClass="text-slate-700"
            onClick={() => onPatchStyle({ border: !activeStyle.border })}
          />
          <RCol>
            <RSmall
              icon={Eraser}
              label={isVi ? "Xóa màu nền" : "Clear Fill"}
              iconClass="text-amber-600"
              onClick={() => onPatchStyle({ bgColor: undefined })}
            />
            <RSmall
              icon={Trash2}
              label={isVi ? "Xóa sạch ô" : "Clear All"}
              iconClass="text-rose-600"
              onClick={onClearSelection}
            />
          </RCol>
        </RGroup>
      </div>
    );
  }

  /* ---------------- TAB 4: BỐ CỤC TRANG (PAGE LAYOUT) ---------------- */
  if (tab === "pageLayout") {
    return (
      <div className="flex h-full items-stretch whitespace-nowrap">
        <RGroup label={isVi ? "Thiết lập trang" : "Page Setup"}>
          <RBig
            icon={FileSpreadsheet}
            label={
              pageOrientation === "portrait"
                ? isVi
                  ? "Khổ Dọc"
                  : "Portrait"
                : isVi
                  ? "Khổ Ngang"
                  : "Landscape"
            }
            iconClass="text-[#107c41]"
            onClick={onToggleOrientation}
          />
          <RBig
            icon={Table}
            label={`${isVi ? "Giấy" : "Size"}: ${paperSize}`}
            iconClass="text-blue-600"
            onClick={onTogglePaperSize}
          />
        </RGroup>
        <RGroup label={isVi ? "Tùy chọn trang tính" : "Sheet Options"}>
          <RCol>
            <RSmall
              icon={Grid3X3}
              label={isVi ? "Hiện đường lưới" : "View Gridlines"}
              active={showGridlines}
              iconClass="text-[#107c41]"
              onClick={onToggleGridlines}
            />
            <RSmall
              icon={PanelTop}
              label={isVi ? "Hiện tiêu đề A,1" : "View Headings"}
              active={showHeaders}
              iconClass="text-[#107c41]"
              onClick={onToggleHeaders}
            />
          </RCol>
        </RGroup>
        <RGroup label={isVi ? "In ấn" : "Print"}>
          <RBig
            icon={Printer}
            label={isVi ? "In bảng tính" : "Print Sheet"}
            iconClass="text-[#107c41]"
            onClick={onPrint}
          />
        </RGroup>
      </div>
    );
  }

  /* ---------------- TAB 5: CÔNG THỨC (FORMULAS — CHƯƠNG 3 & 4) ---------------- */
  if (tab === "formulas") {
    return (
      <div className="flex h-full items-stretch whitespace-nowrap">
        <RGroup label={isVi ? "Thư viện hàm (60+)" : "Function Library"}>
          <RBig
            icon={Sparkles}
            label={isVi ? "Chèn hàm fx" : "Insert fx"}
            iconClass="text-[#107c41]"
            onClick={onOpenInsertFn}
          />
          <RBig
            icon={Sigma}
            label="AutoSum"
            iconClass="text-[#107c41]"
            onClick={onAutoSum}
          />
          <RCol>
            <RSmall
              icon={Sigma}
              label="=SUMIF(...)"
              iconClass="text-[#107c41]"
              onClick={() => onInsertFormula('=SUMIF(A4:A10, ">=5", B4:B10)')}
            />
            <RSmall
              icon={Sigma}
              label="=IF / IFS"
              iconClass="text-blue-600"
              onClick={() => onInsertFormula('=IF(E4>=8, "Giỏi", "Khá")')}
            />
            <RSmall
              icon={Sigma}
              label="=XLOOKUP"
              iconClass="text-violet-600"
              onClick={() =>
                onInsertFormula('=XLOOKUP(A4, $A$4:$A$10, $D$4:$D$10, "Không có")')
              }
            />
          </RCol>
          <RCol>
            <RSmall
              icon={Sigma}
              label="=VLOOKUP"
              iconClass="text-violet-600"
              onClick={() => onInsertFormula("=VLOOKUP(A4, $A$4:$D$10, 3)")}
            />
            <RSmall
              icon={Sigma}
              label="=PMT (Tài chính)"
              iconClass="text-amber-600"
              onClick={() => onInsertFormula("=PMT(0.01, 12, 10000000)")}
            />
            <RSmall
              icon={Sigma}
              label="=TODAY()"
              iconClass="text-teal-600"
              onClick={() => onInsertFormula("=TODAY()")}
            />
          </RCol>
        </RGroup>

        <RGroup label={isVi ? "Kiểm toán công thức" : "Formula Auditing"}>
          <RCol>
            <RSmall
              icon={GitBranch}
              label={isVi ? "Theo dõi tiền lệ" : "Trace Precedents"}
              iconClass="text-blue-600"
              onClick={onTracePrecedents}
            />
            <RSmall
              icon={GitBranch}
              label={isVi ? "Theo dõi phụ thuộc" : "Trace Dependents"}
              iconClass="text-violet-600"
              onClick={onTraceDependents}
            />
            <RSmall
              icon={XCircle}
              label={isVi ? "Xóa đánh dấu" : "Remove Arrows"}
              iconClass="text-slate-500"
              onClick={onClearArrows}
            />
          </RCol>
          <RCol>
            <RSmall
              icon={Code2}
              label={isVi ? "Hiện công thức" : "Show Formulas"}
              active={showFormulas}
              iconClass="text-[#107c41]"
              onClick={onToggleShowFormulas}
            />
            <RSmall
              icon={AlertTriangle}
              label={isVi ? "Kiểm tra lỗi" : "Error Checking"}
              iconClass="text-rose-600"
              onClick={() => onOpenAudit("errors")}
            />
            <RSmall
              icon={Search}
              label={isVi ? "Đánh giá công thức" : "Evaluate Formula"}
              iconClass="text-blue-600"
              onClick={() => onOpenAudit("evaluate")}
            />
          </RCol>
          <RBig
            icon={Eye}
            label={isVi ? "Cửa sổ theo dõi" : "Watch Window"}
            active={showWatchWindow}
            iconClass="text-[#107c41]"
            onClick={() => {
              onAddWatch();
              if (!showWatchWindow) onToggleWatchWindow();
            }}
          />
        </RGroup>
      </div>
    );
  }

  /* ---------------- TAB 6: DỮ LIỆU (DATA — CHƯƠNG 19 GOAL SEEK) ---------------- */
  if (tab === "data") {
    return (
      <div className="flex h-full items-stretch whitespace-nowrap">
        <RGroup label={isVi ? "Sắp xếp & Lọc" : "Sort & Filter"}>
          <RBig
            icon={ArrowDownAZ}
            label={isVi ? "Sắp xếp A→Z" : "Sort A-Z"}
            iconClass="text-[#107c41]"
            onClick={() => onSortCol(true)}
          />
          <RBig
            icon={ArrowUpZA}
            label={isVi ? "Sắp xếp Z→A" : "Sort Z-A"}
            iconClass="text-[#107c41]"
            onClick={() => onSortCol(false)}
          />
        </RGroup>
        <RGroup label={isVi ? "Công cụ dữ liệu" : "Data Tools"}>
          <RBig
            icon={FilterX}
            label={isVi ? "Xóa trùng lặp" : "Remove Dups"}
            iconClass="text-amber-600"
            onClick={onRemoveDuplicates}
          />
        </RGroup>
        <RGroup label={isVi ? "Dự báo (What-If)" : "Forecast"}>
          <RBig
            icon={Target}
            label="Goal Seek"
            iconClass="text-[#107c41]"
            onClick={onOpenGoalSeek}
          />
        </RGroup>
        <RGroup label={isVi ? "Xuất dữ liệu" : "Export Data"}>
          <RBig
            icon={Download}
            label={isVi ? "Xuất CSV" : "Export CSV"}
            iconClass="text-[#107c41]"
            onClick={onExportCsv}
          />
          <RBig
            icon={FileSpreadsheet}
            label={isVi ? "Lưu JSON" : "Export JSON"}
            iconClass="text-[#107c41]"
            onClick={onExportJson}
          />
        </RGroup>
      </div>
    );
  }

  /* ---------------- TAB 7: XEM LẠI (REVIEW) ---------------- */
  if (tab === "review") {
    return (
      <div className="flex h-full items-stretch whitespace-nowrap">
        <RGroup label={isVi ? "Chú thích" : "Notes"}>
          <RBig
            icon={MessageSquarePlus}
            label={isVi ? "Thêm ghi chú ô" : "New Note"}
            iconClass="text-amber-600"
            onClick={onAddNote}
          />
        </RGroup>
        <RGroup label={isVi ? "Bảo vệ" : "Protect"}>
          <RBig
            icon={readOnly ? Lock : Unlock}
            label={
              readOnly
                ? isVi
                  ? "Đang khóa sửa"
                  : "Protected"
                : isVi
                  ? "Khóa trang tính"
                  : "Protect Sheet"
            }
            active={readOnly}
            iconClass={readOnly ? "text-rose-600" : "text-[#107c41]"}
            onClick={onToggleReadOnly}
          />
        </RGroup>
        <RGroup label={isVi ? "Kiểm tra & Ngôn ngữ" : "Proofing & Language"}>
          <RBig
            icon={AlertTriangle}
            label={isVi ? "Soát lỗi hàm" : "Check Errors"}
            iconClass="text-rose-600"
            onClick={() => onOpenAudit("errors")}
          />
          <RBig
            icon={Languages}
            label={isVi ? "Ngôn ngữ: VI" : "Language: EN"}
            iconClass="text-[#107c41]"
            onClick={onToggleLang}
          />
        </RGroup>
      </div>
    );
  }

  /* ---------------- TAB 8: XEM (VIEW) ---------------- */
  if (tab === "view") {
    return (
      <div className="flex h-full items-stretch whitespace-nowrap">
        <RGroup label={isVi ? "Hiển thị" : "Show"}>
          <RCol>
            <RSmall
              icon={Grid3X3}
              label={isVi ? "Đường lưới" : "Gridlines"}
              active={showGridlines}
              iconClass="text-[#107c41]"
              onClick={onToggleGridlines}
            />
            <RSmall
              icon={Code2}
              label={isVi ? "Thanh công thức" : "Formula Bar"}
              active={showFormulaBar}
              iconClass="text-[#107c41]"
              onClick={onToggleFormulaBar}
            />
            <RSmall
              icon={PanelTop}
              label={isVi ? "Tiêu đề cột/hàng" : "Headings"}
              active={showHeaders}
              iconClass="text-[#107c41]"
              onClick={onToggleHeaders}
            />
          </RCol>
        </RGroup>
        <RGroup label={isVi ? "Cửa sổ" : "Window"}>
          <RBig
            icon={PanelTop}
            label={isVi ? "Đóng băng hàng 1" : "Freeze Top Row"}
            active={freezeTopRow}
            iconClass="text-[#107c41]"
            onClick={onToggleFreezeTopRow}
          />
          <RBig
            icon={Eye}
            label={isVi ? "Cửa sổ theo dõi" : "Watch Window"}
            active={showWatchWindow}
            iconClass="text-blue-600"
            onClick={onToggleWatchWindow}
          />
        </RGroup>
        <RGroup label={isVi ? "Thu phóng" : "Zoom"}>
          <RCol>
            <RSmall
              icon={ZoomIn}
              label={isVi ? "Phóng to (+10%)" : "Zoom In"}
              iconClass="text-[#107c41]"
              onClick={() => onZoom(10)}
            />
            <RSmall
              icon={ZoomOut}
              label={isVi ? "Thu nhỏ (-10%)" : "Zoom Out"}
              iconClass="text-[#107c41]"
              onClick={() => onZoom(-10)}
            />
            <RSmall
              icon={Grid3X3}
              label="100%"
              iconClass="text-[#107c41]"
              onClick={onResetZoom}
            />
          </RCol>
        </RGroup>
      </div>
    );
  }

  /* ---------------- TAB 9: TRỢ GIÚP (HELP) ---------------- */
  if (tab === "help") {
    return (
      <div className="flex h-full items-stretch whitespace-nowrap">
        <RGroup label={isVi ? "Tra cứu nhanh" : "Quick Reference"}>
          <RBig
            icon={HelpCircle}
            label={isVi ? "Danh mục 60+ hàm" : "60+ Functions"}
            iconClass="text-[#107c41]"
            onClick={onOpenInsertFn}
          />
          <RBig
            icon={Keyboard}
            label={isVi ? "Phím tắt Excel" : "Shortcuts"}
            iconClass="text-blue-600"
            onClick={onOpenShortcuts}
          />
        </RGroup>
        <RGroup label={isVi ? "In ấn & Xuất nhanh" : "Print & Export"}>
          <RBig
            icon={Printer}
            label={isVi ? "In bảng tính" : "Print"}
            iconClass="text-[#107c41]"
            onClick={onPrint}
          />
          <RBig
            icon={Download}
            label="Xuất CSV"
            iconClass="text-[#107c41]"
            onClick={onExportCsv}
          />
          <RBig
            icon={FileSpreadsheet}
            label="Lưu JSON"
            iconClass="text-[#107c41]"
            onClick={onExportJson}
          />
        </RGroup>
      </div>
    );
  }

  /* ---------------- TAB 1: TRANG CHỦ (HOME) — 7 NHÓM CHUẨN OFFICE 2024 ---------------- */
  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      {/* 1. Bảng tạm (Clipboard) */}
      <RGroup label={isVi ? "Bảng tạm" : "Clipboard"}>
        <RBig
          icon={ClipboardPaste}
          label={isVi ? "Dán" : "Paste"}
          iconClass="text-[#107c41]"
          onClick={onPaste}
        />
        <RCol>
          <RSmall
            icon={Scissors}
            label={isVi ? "Cắt" : "Cut"}
            iconClass="text-[#107c41]"
            onClick={onCut}
          />
          <RSmall
            icon={Copy}
            label={isVi ? "Sao chép" : "Copy"}
            iconClass="text-[#107c41]"
            onClick={onCopy}
          />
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
              options={FONT_SIZES.map((s) => ({
                value: String(s),
                label: String(s),
              }))}
              width={48}
              title={isVi ? "Cỡ chữ" : "Font Size"}
            />
            <RIcon
              icon={Plus}
              title={isVi ? "Tăng cỡ chữ" : "Increase Font"}
              onClick={() =>
                onPatchStyle({ fontSize: Math.min(36, fontSize + 1) })
              }
            />
            <RIcon
              icon={Minus}
              title={isVi ? "Giảm cỡ chữ" : "Decrease Font"}
              onClick={() =>
                onPatchStyle({ fontSize: Math.max(8, fontSize - 1) })
              }
            />
          </RRow>
          <RRow className="gap-0.5">
            <RIcon
              icon={Bold}
              title={isVi ? "In đậm" : "Bold"}
              active={activeStyle.bold}
              onClick={() => onPatchStyle({ bold: !activeStyle.bold })}
            />
            <RIcon
              icon={Italic}
              title={isVi ? "In nghiêng" : "Italic"}
              active={activeStyle.italic}
              onClick={() => onPatchStyle({ italic: !activeStyle.italic })}
            />
            <RIcon
              icon={Underline}
              title={isVi ? "Gạch chân" : "Underline"}
              active={activeStyle.underline}
              onClick={() => onPatchStyle({ underline: !activeStyle.underline })}
            />
            <RIcon
              icon={Grid3X3}
              title={isVi ? "Viền ô" : "Borders"}
              active={activeStyle.border}
              onClick={() => onPatchStyle({ border: !activeStyle.border })}
            />
            <RPopover
              width={215}
              trigger={(_o, toggle) => (
                <RIcon
                  icon={PaintBucket}
                  title={isVi ? "Màu nền ô" : "Fill Color"}
                  arrow
                  iconClass="text-amber-500"
                  onClick={toggle}
                />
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
                <RIcon
                  icon={Palette}
                  title={isVi ? "Màu chữ" : "Font Color"}
                  arrow
                  iconClass="text-rose-600"
                  onClick={toggle}
                />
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
            <RIcon
              icon={AlignLeft}
              title={isVi ? "Căn trái" : "Align Left"}
              active={activeStyle.align === "left"}
              onClick={() => onPatchStyle({ align: "left" })}
            />
            <RIcon
              icon={AlignCenter}
              title={isVi ? "Căn giữa" : "Center"}
              active={activeStyle.align === "center"}
              onClick={() => onPatchStyle({ align: "center" })}
            />
            <RIcon
              icon={AlignRight}
              title={isVi ? "Căn phải" : "Align Right"}
              active={activeStyle.align === "right"}
              onClick={() => onPatchStyle({ align: "right" })}
            />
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
            <RIcon
              icon={DollarSign}
              title={isVi ? "Tiền tệ VNĐ" : "Currency"}
              active={activeStyle.numFmt === "currency"}
              onClick={() => onPatchStyle({ numFmt: "currency", align: "right" })}
            />
            <RIcon
              icon={Percent}
              title={isVi ? "Phần trăm (%)" : "Percent"}
              active={activeStyle.numFmt === "percent"}
              onClick={() => onPatchStyle({ numFmt: "percent", align: "right" })}
            />
            <RIcon
              title={isVi ? "Tăng chữ số thập phân" : "Increase Decimal"}
              onClick={() =>
                onPatchStyle({
                  numFmt: "number",
                  decimals: Math.min(4, (activeStyle.decimals ?? 0) + 1),
                })
              }
            >
              <span className="text-[10px] font-bold">.0→</span>
            </RIcon>
            <RIcon
              title={isVi ? "Giảm chữ số thập phân" : "Decrease Decimal"}
              onClick={() =>
                onPatchStyle({
                  numFmt: "number",
                  decimals: Math.max(0, (activeStyle.decimals ?? 2) - 1),
                })
              }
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

      {/* 6. Ô (Cells) — Chuẩn Excel 2024: Chèn ▾ | Xóa ▾ | Định dạng ▾ */}
      <RGroup label={isVi ? "Ô" : "Cells"}>
        <RPopover
          width={225}
          trigger={(_o, toggle) => (
            <RBig
              icon={Rows}
              label={isVi ? "Chèn" : "Insert"}
              arrow
              iconClass="text-[#107c41]"
              onClick={toggle}
            />
          )}
        >
          {(close) => (
            <div className="flex flex-col py-0.5 text-[12.5px]">
              <button
                type="button"
                onClick={() => {
                  onOpenInsertCells();
                  close();
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-left hover:bg-emerald-50 cursor-pointer"
              >
                <Grid3X3 className="h-4 w-4 text-[#107c41]" />
                <span>{isVi ? "Chèn ô..." : "Insert Cells..."}</span>
              </button>
              <div className="my-1 border-t border-slate-200" />
              <button
                type="button"
                onClick={() => {
                  onAddRowAbove();
                  close();
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-left hover:bg-emerald-50 cursor-pointer"
              >
                <Rows className="h-4 w-4 text-[#107c41]" />
                <span>{isVi ? "Chèn 1 hàng lên trên" : "Insert Row Above"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddRowBelow();
                  close();
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-left hover:bg-emerald-50 cursor-pointer"
              >
                <Rows className="h-4 w-4 text-[#107c41]" />
                <span>{isVi ? "Chèn 1 hàng phía dưới" : "Insert Row Below"}</span>
              </button>
              <div className="my-1 border-t border-slate-200" />
              <button
                type="button"
                onClick={() => {
                  onAddColLeft();
                  close();
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-left hover:bg-emerald-50 cursor-pointer"
              >
                <Columns className="h-4 w-4 text-[#107c41]" />
                <span>{isVi ? "Chèn 1 cột bên trái" : "Insert Column Left"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAddColRight();
                  close();
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-left hover:bg-emerald-50 cursor-pointer"
              >
                <Columns className="h-4 w-4 text-[#107c41]" />
                <span>{isVi ? "Chèn 1 cột bên phải" : "Insert Column Right"}</span>
              </button>
              <div className="my-1 border-t border-slate-200" />
              <button
                type="button"
                onClick={() => {
                  onInsertSheet();
                  close();
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-left hover:bg-emerald-50 cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4 text-[#107c41]" />
                <span>{isVi ? "Chèn trang tính" : "Insert Sheet"}</span>
              </button>
            </div>
          )}
        </RPopover>

        <RPopover
          width={215}
          trigger={(_o, toggle) => (
            <RBig
              icon={Trash2}
              label={isVi ? "Xóa" : "Delete"}
              arrow
              iconClass="text-rose-600"
              onClick={toggle}
            />
          )}
        >
          {(close) => (
            <div className="flex flex-col py-0.5 text-[12.5px]">
              <button
                type="button"
                onClick={() => {
                  onOpenDeleteCells();
                  close();
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-left hover:bg-rose-50 cursor-pointer"
              >
                <Grid3X3 className="h-4 w-4 text-rose-600" />
                <span>{isVi ? "Xóa ô..." : "Delete Cells..."}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteRow();
                  close();
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-left hover:bg-rose-50 cursor-pointer"
              >
                <Rows className="h-4 w-4 text-rose-600" />
                <span>{isVi ? "Xóa hàng trang tính" : "Delete Sheet Rows"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteCol();
                  close();
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-left hover:bg-rose-50 cursor-pointer"
              >
                <Columns className="h-4 w-4 text-rose-600" />
                <span>{isVi ? "Xóa cột trang tính" : "Delete Sheet Columns"}</span>
              </button>
              <div className="my-1 border-t border-slate-200" />
              <button
                type="button"
                onClick={() => {
                  onDeleteSheet();
                  close();
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-left hover:bg-rose-50 cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4 text-rose-600" />
                <span>{isVi ? "Xóa trang tính" : "Delete Sheet"}</span>
              </button>
            </div>
          )}
        </RPopover>

        <RPopover
          width={215}
          trigger={(_o, toggle) => (
            <RBig
              icon={Table}
              label={isVi ? "Định dạng" : "Format"}
              arrow
              iconClass="text-[#107c41]"
              onClick={toggle}
            />
          )}
        >
          {(close) => (
            <div className="flex flex-col py-0.5 text-[12.5px]">
              <button
                type="button"
                onClick={() => {
                  onRenameSheet();
                  close();
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-left hover:bg-emerald-50 cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4 text-[#107c41]" />
                <span>{isVi ? "Đổi tên trang tính" : "Rename Sheet"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onToggleReadOnly();
                  close();
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-left hover:bg-emerald-50 cursor-pointer"
              >
                {readOnly ? (
                  <Unlock className="h-4 w-4 text-[#107c41]" />
                ) : (
                  <Lock className="h-4 w-4 text-rose-600" />
                )}
                <span>
                  {readOnly
                    ? isVi
                      ? "Mở khóa trang tính"
                      : "Unprotect Sheet"
                    : isVi
                      ? "Khóa trang tính"
                      : "Protect Sheet"}
                </span>
              </button>
              <div className="my-1 border-t border-slate-200" />
              <button
                type="button"
                onClick={() => {
                  onRemoveDuplicates();
                  close();
                }}
                className="flex items-center gap-2 px-3 py-1.5 text-left hover:bg-emerald-50 cursor-pointer"
              >
                <FilterX className="h-4 w-4 text-amber-600" />
                <span>{isVi ? "Xóa hàng trùng lặp" : "Remove Duplicates"}</span>
              </button>
            </div>
          )}
        </RPopover>
      </RGroup>

      {/* 7. Chỉnh sửa (Editing) */}
      <RGroup label={isVi ? "Chỉnh sửa" : "Editing"}>
        <RBig
          icon={Sigma}
          label="AutoSum"
          iconClass="text-[#107c41]"
          onClick={onAutoSum}
        />
        <RCol>
          <RSmall
            icon={ArrowDownAZ}
            label={isVi ? "Sắp xếp A→Z" : "Sort A-Z"}
            iconClass="text-[#107c41]"
            onClick={() => onSortCol(true)}
          />
          <RSmall
            icon={Search}
            label={isVi ? "Tìm kiếm" : "Find"}
            iconClass="text-[#107c41]"
            onClick={onFocusSearch}
          />
          <RSmall
            icon={Eraser}
            label={isVi ? "Xóa ô" : "Clear"}
            iconClass="text-rose-600"
            onClick={onClearSelection}
          />
        </RCol>
      </RGroup>
    </div>
  );
}
