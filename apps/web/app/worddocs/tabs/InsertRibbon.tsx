"use client";

import { useMemo, useState } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import {
  Asterisk,
  BadgeCheck,
  Bookmark,
  CalendarDays,
  ChartNoAxesCombined,
  Columns,
  FilePlus2,
  FileSpreadsheet,
  Image as ImageIcon,
  LayoutTemplate,
  Link2,
  MessageSquareText,
  Minus,
  PanelBottom,
  PanelTop,
  PencilRuler,
  Rows,
  Shapes,
  Sigma,
  Signature,
  Table,
  TableCellsMerge,
  TableCellsSplit,
  TableProperties,
  TextCursor,
  Trash2,
  Type,
} from "lucide-react";
import type { Editor } from "@tiptap/core";
import {
  RBig,
  RCol,
  RGroup,
  RMenuDivider,
  RMenuItem,
  RPopover,
  RSmall,
  WdButton,
  WdModal,
} from "../wdUi";
import type { DocSettings } from "../wordTypes";
import type { WordDict } from "../wordI18n";
import { ExcelSheetModal, QuickTablesModal } from "../TableToolsModal";
import { compressImageToWebp } from "../fileSystem";

const MATH_PRESETS: Array<{ label: string; latex: string }> = [
  { label: "Phân số", latex: "\\frac{a}{b}" },
  { label: "Căn bậc hai", latex: "\\sqrt{x^2 + y^2}" },
  { label: "PT bậc hai", latex: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}" },
  { label: "Tích phân", latex: "\\int_{a}^{b} f(x)\\,dx" },
  { label: "Tổng Sigma", latex: "\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}" },
  { label: "Ma trận 2×2", latex: "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}" },
];

export interface InsertRibbonProps {
  editor: Editor | null;
  settings: DocSettings;
  updateSettings: (patch: Partial<DocSettings>) => void;
  onInsertComment: () => void;
  t: WordDict;
}

const TABLE_PREF_KEY = "worddocs_table_dim_v1";

function loadSavedTableDim(): { cols: number; rows: number } {
  if (typeof window === "undefined") return { cols: 5, rows: 2 };
  try {
    const raw = window.localStorage.getItem(TABLE_PREF_KEY);
    if (!raw) return { cols: 5, rows: 2 };
    const parsed = JSON.parse(raw) as { cols?: number; rows?: number };
    return {
      cols: Math.min(20, Math.max(1, Number(parsed.cols) || 5)),
      rows: Math.min(50, Math.max(1, Number(parsed.rows) || 2)),
    };
  } catch {
    return { cols: 5, rows: 2 };
  }
}

/** Tab Chèn chuẩn Microsoft Word 2024: Trang, Bảng (lưới 10x8 + hộp thoại), Minh họa, Liên kết, Đầu & Chân trang, Văn bản, Ký hiệu. */
export function InsertRibbon({
  editor,
  settings,
  updateSettings,
  onInsertComment,
  t,
}: InsertRibbonProps) {
  const [hoverCell, setHoverCell] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [excelModalOpen, setExcelModalOpen] = useState(false);
  const [quickTablesOpen, setQuickTablesOpen] = useState(false);
  const [mathModalOpen, setMathModalOpen] = useState(false);
  const [latexInput, setLatexInput] = useState("x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}");
  const [modalCols, setModalCols] = useState<number>(() => loadSavedTableDim().cols);

  const mathPreviewHtml = useMemo(() => {
    try {
      return katex.renderToString(latexInput || "x^2", {
        throwOnError: false,
        displayMode: false,
      });
    } catch {
      return latexInput;
    }
  }, [latexInput]);
  const [modalRows, setModalRows] = useState<number>(() => loadSavedTableDim().rows);
  const [autoFit, setAutoFit] = useState<"fixed" | "contents" | "window">("fixed");
  const [withHeader, setWithHeader] = useState(true);
  const [rememberDim, setRememberDim] = useState(false);

  const run = (fn: () => void) => {
    if (!editor) return;
    try {
      fn();
    } catch {
      /* ignore */
    }
  };

  const insertTableBySize = (rows: number, cols: number, headerRow = true) => {
    const safeRows = Math.min(50, Math.max(1, Math.round(rows)));
    const safeCols = Math.min(20, Math.max(1, Math.round(cols)));
    run(() =>
      editor
        ?.chain()
        .focus()
        .insertTable({ rows: safeRows, cols: safeCols, withHeaderRow: headerRow })
        .run()
    );
  };

  const handleConfirmTableModal = () => {
    if (rememberDim && typeof window !== "undefined") {
      try {
        window.localStorage.setItem(
          TABLE_PREF_KEY,
          JSON.stringify({ cols: modalCols, rows: modalRows })
        );
      } catch {
        /* ignore */
      }
    }
    insertTableBySize(modalRows, modalCols, withHeader);
    setTableModalOpen(false);
  };

  const handleConvertTextToTable = () => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const text = editor.state.doc.textBetween(from, to, "\n").trim();
    if (!text) {
      window.alert("Hãy bôi đen các dòng văn bản trước khi chuyển thành bảng.");
      return;
    }
    const rows = text
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => line.split(/\t|,|;/).map((s) => s.trim()));
    const colCount = Math.max(1, ...rows.map((r) => r.length));
    const htmlRows = rows
      .map((cells, idx) => {
        const tag = idx === 0 ? "th" : "td";
        const tds = Array.from({ length: colCount })
          .map((_, ci) => `<${tag}><p>${cells[ci] ?? ""}</p></${tag}>`)
          .join("");
        return `<tr>${tds}</tr>`;
      })
      .join("");
    run(() =>
      editor
        ?.chain()
        .focus()
        .deleteSelection()
        .insertContent(`<table><tbody>${htmlRows}</tbody></table><p></p>`)
        .run()
    );
  };

  const insertHtml = (html: string) =>
    run(() => editor?.chain().focus().insertContent(html).run());

  const pickImage = (fromDevice: boolean) => {
    if (fromDevice) {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.onchange = async () => {
        const f = input.files?.[0];
        if (!f || !editor) return;
        const compressed = await compressImageToWebp(f);
        editor.chain().focus().setImage({ src: compressed }).run();
      };
      input.click();
    } else {
      const u = window.prompt("Nhập đường dẫn (URL) hình ảnh:");
      if (u) run(() => editor?.chain().focus().setImage({ src: u }).run());
    }
  };

  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      {/* Trang */}
      <RGroup label={t.gPages}>
        <RCol>
          <RSmall
            icon={LayoutTemplate}
            label={t.coverPage}
            onClick={() =>
              insertHtml(
                '<h1 style="text-align:center">TIÊU ĐỀ BÁO CÁO</h1><p style="text-align:center"><em>Tác giả · Ngày tháng năm</em></p><div data-page-break="true"></div><p></p>'
              )
            }
          />
          <RSmall
            icon={FilePlus2}
            label={t.blankPage}
            onClick={() => insertHtml('<div data-page-break="true"></div><p></p>')}
          />
          <RSmall
            icon={Minus}
            label={t.pageBreak}
            onClick={() => insertHtml('<div data-page-break="true"></div><p></p>')}
          />
        </RCol>
      </RGroup>

      {/* Bảng (Lưới 10x8 + Hộp thoại Chèn bảng... chuẩn Word 2024) */}
      <RGroup label={t.gTables}>
        <RPopover
          width={248}
          trigger={(_open, toggle) => (
            <RBig icon={Table} label={t.insertTable} arrow onClick={toggle} />
          )}
        >
          {(close) => (
            <div className="p-2" onMouseLeave={() => setHoverCell({ r: 0, c: 0 })}>
              <div className="mb-1.5 text-[12px] font-semibold text-slate-700">
                {hoverCell.r > 0 && hoverCell.c > 0
                  ? `${t.insertTable} ${hoverCell.c} × ${hoverCell.r}`
                  : t.insertTable}
              </div>

              {/* Lưới chọn kích thước 10 cột × 8 hàng giống Microsoft Word 2024 */}
              <div className="grid grid-cols-10 gap-1 pb-2">
                {Array.from({ length: 8 }).map((_, ri) =>
                  Array.from({ length: 10 }).map((__, ci) => {
                    const r = ri + 1;
                    const c = ci + 1;
                    const active = r <= hoverCell.r && c <= hoverCell.c;
                    return (
                      <button
                        key={`${r}-${c}`}
                        type="button"
                        onMouseEnter={() => setHoverCell({ r, c })}
                        onClick={() => {
                          insertTableBySize(r, c, true);
                          setHoverCell({ r: 0, c: 0 });
                          close();
                        }}
                        aria-label={`${c} x ${r}`}
                        className={
                          "h-[18px] w-[18px] border transition " +
                          (active
                            ? "border-[#c2410c] bg-[#fed7aa]"
                            : "border-slate-400 bg-slate-100 hover:border-[#185abd]")
                        }
                      />
                    );
                  })
                )}
              </div>

              <RMenuDivider />

              <RMenuItem
                icon={TableProperties}
                label={`${t.insertTable}...`}
                onClick={() => {
                  const saved = loadSavedTableDim();
                  setModalCols(saved.cols);
                  setModalRows(saved.rows);
                  setTableModalOpen(true);
                  close();
                }}
              />
              <RMenuItem
                icon={PencilRuler}
                label="Vẽ bảng (Khung 1×1 để tự chia)"
                onClick={() => {
                  insertTableBySize(1, 1, false);
                  close();
                }}
              />
              <RMenuItem
                icon={Table}
                label="Chuyển văn bản thành bảng..."
                onClick={() => {
                  handleConvertTextToTable();
                  close();
                }}
              />
              <RMenuItem
                icon={FileSpreadsheet}
                label="Bảng tính Excel (Có công thức fx)"
                onClick={() => {
                  setExcelModalOpen(true);
                  close();
                }}
              />
              <RMenuItem
                icon={LayoutTemplate}
                label="Bảng nhanh (Quick Tables) ▸"
                onClick={() => {
                  setQuickTablesOpen(true);
                  close();
                }}
              />
            </div>
          )}
        </RPopover>

        <RCol>
          <RSmall
            icon={Rows}
            label={t.addRow}
            onClick={() => run(() => editor?.chain().focus().addRowAfter().run())}
          />
          <RSmall
            icon={Columns}
            label={t.addCol}
            onClick={() => run(() => editor?.chain().focus().addColumnAfter().run())}
          />
          <RSmall
            icon={Trash2}
            label={t.deleteTable}
            onClick={() => run(() => editor?.chain().focus().deleteTable().run())}
          />
        </RCol>

        <RCol>
          <RSmall
            icon={TableCellsMerge}
            label="Gộp ô"
            onClick={() => run(() => editor?.chain().focus().mergeCells().run())}
          />
          <RSmall
            icon={TableCellsSplit}
            label="Tách ô"
            onClick={() => run(() => editor?.chain().focus().splitCell().run())}
          />
        </RCol>
      </RGroup>

      {/* Minh họa */}
      <RGroup label={t.gIllustrations}>
        <RBig
          icon={ImageIcon}
          label={t.pictureDevice}
          onClick={() => pickImage(true)}
        />
        <RCol>
          <RSmall
            icon={ImageIcon}
            label={t.pictureUrl}
            onClick={() => pickImage(false)}
          />
          <RSmall
            icon={Shapes}
            label={t.shapes}
            onClick={() =>
              insertHtml(
                '<blockquote><p><strong>Khung nhấn mạnh:</strong> Nhập nội dung nổi bật tại đây...</p></blockquote><p></p>'
              )
            }
          />
          <RSmall
            icon={ChartNoAxesCombined}
            label={t.chart}
            onClick={() =>
              insertHtml(
                "<table><tbody><tr><th>Hạng mục</th><th>Quý 1</th><th>Quý 2</th></tr><tr><td><p>Mục A</p></td><td><p>85%</p></td><td><p>92%</p></td></tr><tr><td><p>Mục B</p></td><td><p>78%</p></td><td><p>88%</p></td></tr></tbody></table><p></p>"
              )
            }
          />
        </RCol>
      </RGroup>

      {/* Liên kết & Bình luận */}
      <RGroup label={t.gLinksComments}>
        <RCol>
          <RSmall
            icon={Link2}
            label={t.link}
            onClick={() => {
              const u = window.prompt("Nhập địa chỉ liên kết (URL):", "https://");
              if (u) run(() => editor?.chain().focus().setLink({ href: u }).run());
            }}
          />
          <RSmall
            icon={Bookmark}
            label={t.bookmark}
            onClick={() => insertHtml("<p>🔖 <em>[Dấu trang]</em></p>")}
          />
          <RSmall
            icon={MessageSquareText}
            label={t.comment}
            onClick={onInsertComment}
          />
        </RCol>
      </RGroup>

      {/* Đầu & Chân trang */}
      <RGroup label={t.gHeaderFooter}>
        <RCol>
          <RSmall
            icon={PanelTop}
            label={t.header}
            onClick={() => {
              const val = window.prompt("Nội dung Đầu trang (Header):", settings.header);
              if (val !== null) updateSettings({ header: val });
            }}
          />
          <RSmall
            icon={PanelBottom}
            label={t.footer}
            onClick={() => {
              const val = window.prompt("Nội dung Chân trang (Footer):", settings.footer);
              if (val !== null) updateSettings({ footer: val });
            }}
          />
          <RSmall
            icon={Type}
            label={t.pageNumber}
            onClick={() =>
              updateSettings({
                pageNumber:
                  settings.pageNumber === "none"
                    ? "bottom-center"
                    : settings.pageNumber === "bottom-center"
                      ? "bottom-right"
                      : settings.pageNumber === "bottom-right"
                        ? "top-right"
                        : "none",
              })
            }
          />
        </RCol>
      </RGroup>

      {/* Văn bản */}
      <RGroup label={t.gText}>
        <RBig
          icon={TextCursor}
          label={t.textBox}
          onClick={() =>
            insertHtml(
              '<blockquote><p>Nhập nội dung hộp văn bản tại đây...</p></blockquote><p></p>'
            )
          }
        />
        <RCol>
          <RSmall
            icon={Type}
            label={t.wordArt}
            onClick={() =>
              insertHtml(
                '<h1 style="text-align:center"><strong>✨ CHỮ NGHỆ THUẬT ✨</strong></h1><p></p>'
              )
            }
          />
          <RSmall
            icon={Signature}
            label={t.signature}
            onClick={() =>
              insertHtml(
                '<p style="text-align:right">_______________________<br><strong>Người ký tên</strong></p>'
              )
            }
          />
          <RSmall
            icon={CalendarDays}
            label={t.dateTime}
            onClick={() => insertHtml(`<span>${new Date().toLocaleDateString("vi-VN")}</span> `)}
          />
        </RCol>
      </RGroup>

      {/* Ký hiệu */}
      <RGroup label={t.gSymbols}>
        <RCol>
          <RSmall
            icon={Sigma}
            label={t.equation}
            onClick={() => setMathModalOpen(true)}
          />
          <RSmall
            icon={Asterisk}
            label={t.symbol}
            onClick={() => insertHtml("<span>± × ÷ ≤ ≥ ≠ ∞ π α β Δ → © ® ™</span> ")}
          />
          <RSmall
            icon={BadgeCheck}
            label={t.eSignature}
            onClick={() => insertHtml("<p><em>[Đã ký số xác thực • WordDocs 365]</em></p>")}
          />
        </RCol>
      </RGroup>

      {/* Hộp thoại Chèn bảng... chuẩn Microsoft Word 2024 */}
      {tableModalOpen && (
        <WdModal
          title={`${t.insertTable}`}
          width={360}
          onClose={() => setTableModalOpen(false)}
          footer={
            <>
              <WdButton primary onClick={handleConfirmTableModal}>
                OK
              </WdButton>
              <WdButton onClick={() => setTableModalOpen(false)}>Hủy</WdButton>
            </>
          }
        >
          <div className="space-y-4 text-[13px]">
            <div>
              <div className="mb-2 border-b border-slate-200 pb-1 text-xs font-semibold text-slate-600">
                Kích thước bảng (Table size)
              </div>
              <div className="space-y-2">
                <label className="flex items-center justify-between gap-3">
                  <span>Số cột (Number of columns):</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={modalCols}
                    onChange={(e) => setModalCols(Math.min(20, Math.max(1, Number(e.target.value) || 1)))}
                    className="h-7 w-20 rounded border border-slate-300 px-2 text-right focus:border-[#185abd] focus:outline-none"
                  />
                </label>
                <label className="flex items-center justify-between gap-3">
                  <span>Số hàng (Number of rows):</span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={modalRows}
                    onChange={(e) => setModalRows(Math.min(50, Math.max(1, Number(e.target.value) || 1)))}
                    className="h-7 w-20 rounded border border-slate-300 px-2 text-right focus:border-[#185abd] focus:outline-none"
                  />
                </label>
              </div>
            </div>

            <div>
              <div className="mb-2 border-b border-slate-200 pb-1 text-xs font-semibold text-slate-600">
                Hành vi tự khớp (AutoFit behavior)
              </div>
              <div className="space-y-1.5 text-xs">
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="wd-autofit"
                    checked={autoFit === "fixed"}
                    onChange={() => setAutoFit("fixed")}
                  />
                  <span>Độ rộng cột cố định (Tự động)</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="wd-autofit"
                    checked={autoFit === "contents"}
                    onChange={() => setAutoFit("contents")}
                  />
                  <span>Tự khớp theo nội dung</span>
                </label>
                <label className="flex cursor-pointer items-center gap-2">
                  <input
                    type="radio"
                    name="wd-autofit"
                    checked={autoFit === "window"}
                    onChange={() => setAutoFit("window")}
                  />
                  <span>Tự khớp theo cửa sổ</span>
                </label>
              </div>
            </div>

            <div className="space-y-1.5 border-t border-slate-200 pt-2 text-xs">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={withHeader}
                  onChange={(e) => setWithHeader(e.target.checked)}
                />
                <span>Hàng đầu tiên là hàng tiêu đề</span>
              </label>
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={rememberDim}
                  onChange={(e) => setRememberDim(e.target.checked)}
                />
                <span>Ghi nhớ kích thước cho các bảng mới</span>
              </label>
            </div>
          </div>
        </WdModal>
      )}

      {excelModalOpen && (
        <ExcelSheetModal
          onClose={() => setExcelModalOpen(false)}
          onInsertHtml={insertHtml}
        />
      )}

      {quickTablesOpen && (
        <QuickTablesModal
          onClose={() => setQuickTablesOpen(false)}
          onInsertHtml={insertHtml}
        />
      )}

      {mathModalOpen && (
        <WdModal
          title="Chèn Công thức Toán LaTeX (KaTeX)"
          width={520}
          onClose={() => setMathModalOpen(false)}
          footer={
            <>
              <WdButton onClick={() => setMathModalOpen(false)}>Hủy</WdButton>
              <WdButton
                primary
                onClick={() => {
                  const trimmed = latexInput.trim();
                  if (trimmed) {
                    run(() =>
                      editor
                        ?.chain()
                        .focus()
                        .insertContent({
                          type: "mathInline",
                          attrs: { latex: trimmed },
                        })
                        .run()
                    );
                  }
                  setMathModalOpen(false);
                }}
              >
                Chèn công thức
              </WdButton>
            </>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="flex flex-wrap gap-1.5">
              {MATH_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setLatexInput(p.latex)}
                  className="rounded border border-slate-300 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 hover:border-[#185abd] hover:bg-[#e8f0fa] hover:text-[#185abd]"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-600">
                Nhập mã LaTeX:
              </label>
              <textarea
                rows={3}
                value={latexInput}
                onChange={(e) => setLatexInput(e.target.value)}
                className="w-full rounded border border-slate-300 p-2 font-mono text-xs focus:border-[#185abd] focus:outline-none"
              />
            </div>

            <div className="rounded border border-slate-200 bg-slate-50 p-3 text-center">
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Xem trước công thức
              </div>
              <div
                className="text-base text-slate-900"
                dangerouslySetInnerHTML={{ __html: mathPreviewHtml }}
              />
            </div>
          </div>
        </WdModal>
      )}
    </div>
  );
}
