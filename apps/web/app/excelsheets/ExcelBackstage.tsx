"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Clock,
  Download,
  FileSpreadsheet,
  FileUp,
  FolderOpen,
  Home,
  Info,
  Languages,
  Plus,
  Printer,
  Save,
  Search,
  Share2,
  Star,
  Users,
  X,
} from "lucide-react";
import {
  WORKBOOK_TEMPLATES,
  type ExcelLang,
  type WorkbookMeta,
} from "./excelTypes";

export interface ExcelBackstageProps {
  workbooks: WorkbookMeta[];
  hasCurrent: boolean;
  currentTitle?: string;
  lang: ExcelLang;
  onToggleLang: () => void;
  onNew: (title: string, templateId?: string) => void;
  onOpen: (id: string) => void;
  onImportFile: () => void;
  onSave: () => void;
  onExportCsv: () => void;
  onExportJson: () => void;
  onPrint: () => void;
  onClose: () => void;
}

function getGreeting(lang: ExcelLang): string {
  const h = new Date().getHours();
  if (lang === "en") {
    return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  }
  return h < 12 ? "Chào buổi sáng" : h < 18 ? "Chào buổi chiều" : "Chào buổi tối";
}

/** Màn hình Trang chủ / Backstage chuẩn Microsoft Excel 2024 (Ảnh 1). */
export function ExcelBackstage({
  workbooks,
  hasCurrent,
  currentTitle,
  lang,
  onToggleLang,
  onNew,
  onOpen,
  onImportFile,
  onSave,
  onExportCsv,
  onExportJson,
  onPrint,
  onClose,
}: ExcelBackstageProps) {
  const isVi = lang === "vi";
  const [listTab, setListTab] = useState<"recent" | "favorites" | "shared">("recent");
  const [query, setQuery] = useState("");

  const list =
    listTab === "recent"
      ? workbooks
      : listTab === "favorites"
        ? workbooks.filter((w) => w.favorite)
        : [];
  const filtered = list.filter((w) =>
    w.title.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#f3f2f1] font-sans text-[#242424]">
      {/* Cột trái thanh điều hướng Excel Backstage */}
      <aside className="flex w-52 shrink-0 flex-col border-r border-[#d4d4d4] bg-[#f3f2f1] text-[13px]">
        <div className="flex items-center gap-2 px-3 py-3">
          {hasCurrent ? (
            <button
              type="button"
              onClick={onClose}
              title={isVi ? "Quay lại bảng tính" : "Back to workbook"}
              className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-300 bg-white text-[#107c41] hover:bg-emerald-50"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex h-7 w-7 items-center justify-center rounded bg-[#107c41] text-xs font-black text-white">
              X
            </div>
          )}
          <span className="font-bold text-[#107c41]">ExcelSheets 365</span>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
          <SideBtn
            icon={Home}
            label={isVi ? "Trang chủ" : "Home"}
            active
            onClick={() => undefined}
          />
          <SideBtn
            icon={Plus}
            label={isVi ? "Mới" : "New"}
            onClick={() => onNew(isVi ? "Sổ tính mới" : "Book1", "blank")}
          />
          <SideBtn
            icon={FolderOpen}
            label={isVi ? "Mở từ máy (.csv/.json)" : "Open (.csv/.json)"}
            onClick={onImportFile}
          />
          <SideBtn
            icon={Share2}
            label={isVi ? "Chia sẻ" : "Share"}
            onClick={() => {
              navigator.clipboard?.writeText(window.location.href).catch(() => undefined);
              window.alert(
                isVi
                  ? "Đã sao chép liên kết ExcelSheets 365!"
                  : "Copied ExcelSheets 365 link!"
              );
            }}
          />

          <div className="my-2 border-t border-slate-300" />

          {hasCurrent && (
            <>
              <div className="truncate px-2 py-1 text-[11px] font-semibold text-slate-500">
                {currentTitle}
              </div>
              <SideBtn
                icon={Save}
                label={isVi ? "Lưu (Ctrl+S)" : "Save (Ctrl+S)"}
                onClick={onSave}
              />
              <SideBtn
                icon={Download}
                label={isVi ? "Xuất tệp CSV (Excel)" : "Export CSV"}
                onClick={onExportCsv}
              />
              <SideBtn
                icon={FileUp}
                label={isVi ? "Lưu bản sao JSON" : "Save As JSON"}
                onClick={onExportJson}
              />
              <SideBtn
                icon={Printer}
                label={isVi ? "In bảng tính" : "Print"}
                onClick={onPrint}
              />
              <SideBtn
                icon={X}
                label={isVi ? "Quay lại bảng tính" : "Close Backstage"}
                onClick={onClose}
              />
              <div className="my-2 border-t border-slate-300" />
            </>
          )}

          <SideBtn
            icon={Languages}
            label={isVi ? "Ngôn ngữ: Tiếng Việt" : "Language: English"}
            onClick={onToggleLang}
          />
          <SideBtn
            icon={Info}
            label={isVi ? "Thông tin" : "Info"}
            onClick={() =>
              window.alert(
                "ExcelSheets 365 — Điểm 10⁺ Online.\nBảng tính trực tuyến chuẩn Microsoft Excel 2024: hỗ trợ công thức fx, đa trang tính, định dạng ô, xuất CSV/JSON và 0% quảng cáo."
              )
            }
          />
        </nav>
      </aside>

      {/* Vùng nội dung chính bên phải */}
      <main className="flex-1 overflow-y-auto bg-white p-7">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold text-slate-900">
            {getGreeting(lang)}
          </h1>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onImportFile}
              className="flex items-center gap-1.5 rounded-md border border-[#107c41] bg-white px-3 py-1.5 text-xs font-semibold text-[#107c41] hover:bg-emerald-50"
            >
              <FileUp className="h-4 w-4" />
              {isVi ? "Mở tệp .CSV / .JSON" : "Open .CSV / .JSON"}
            </button>
            <button
              type="button"
              onClick={() => onNew(isVi ? "Sổ tính mới" : "Book1", "blank")}
              className="flex items-center gap-1.5 rounded-md bg-[#107c41] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#0b5e31]"
            >
              <Plus className="h-4 w-4" />
              {isVi ? "Sổ tính trống" : "Blank workbook"}
            </button>
          </div>
        </div>

        {/* Hàng mẫu bảng tính giống Ảnh 1 */}
        <section className="mb-7">
          <div className="mb-3 text-sm font-semibold text-slate-700">
            {isVi ? "Mới" : "New"}
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {WORKBOOK_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() =>
                  onNew(
                    tpl.id === "blank"
                      ? isVi
                        ? "Sổ tính mới"
                        : "Book1"
                      : isVi
                        ? tpl.titleVi
                        : tpl.titleEn,
                    tpl.id
                  )
                }
                className="group flex flex-col items-stretch text-left"
              >
                <div className="relative flex h-28 flex-col justify-between overflow-hidden rounded border border-slate-300 bg-white shadow-xs transition group-hover:border-[#107c41] group-hover:shadow-md">
                  {tpl.id === "blank" ? (
                    <div className="grid h-full grid-cols-4 grid-rows-5 bg-white">
                      {Array.from({ length: 20 }).map((_, idx) => (
                        <div
                          key={idx}
                          className={
                            "border-b border-r border-slate-200 " +
                            (idx === 5 ? "border-2 border-[#107c41] bg-emerald-50/40" : "")
                          }
                        />
                      ))}
                    </div>
                  ) : (
                    <>
                      <div className="p-2.5">
                        <div className="text-[11px] font-semibold text-slate-700">
                          {isVi ? tpl.titleVi : tpl.titleEn}
                        </div>
                        <div className="mt-1 line-clamp-2 text-[10px] text-slate-500">
                          {tpl.descVi}
                        </div>
                      </div>
                      <div
                        className="flex h-7 items-center justify-end px-2 text-[10px] font-bold text-white"
                        style={{ backgroundColor: tpl.accent }}
                      >
                        <span className="rounded-full bg-white/20 px-1.5 py-0.5">
                          {tpl.badge}
                        </span>
                      </div>
                    </>
                  )}
                </div>
                <span className="mt-1.5 text-center text-[12px] font-medium text-slate-800 group-hover:text-[#107c41]">
                  {isVi ? tpl.titleVi : tpl.titleEn}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Thanh tìm kiếm & Danh sách tệp gần đây */}
        <section>
          <div className="mb-4 flex max-w-md items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-1.5 focus-within:border-[#107c41]">
            <Search className="h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isVi ? "Tìm kiếm sổ tính..." : "Search for a file"}
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>

          <div className="mb-2 flex items-center gap-4 border-b border-slate-200 text-sm">
            {(
              [
                { id: "recent", label: isVi ? "Gần đây" : "Recent", icon: Clock },
                { id: "favorites", label: isVi ? "Yêu thích" : "Favorites", icon: Star },
                { id: "shared", label: isVi ? "Được chia sẻ" : "Shared with Me", icon: Users },
              ] as const
            ).map((tb) => (
              <button
                key={tb.id}
                type="button"
                onClick={() => setListTab(tb.id)}
                className={
                  "flex items-center gap-1.5 border-b-2 pb-2 text-[13px] transition " +
                  (listTab === tb.id
                    ? "border-[#107c41] font-semibold text-[#107c41]"
                    : "border-transparent text-slate-600 hover:text-slate-900")
                }
              >
                <tb.icon className="h-3.5 w-3.5" />
                {tb.label}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="text-xs text-slate-500">
                <tr className="border-b border-slate-200">
                  <th className="py-2 font-medium">{isVi ? "Tên tệp" : "Name"}</th>
                  <th className="py-2 font-medium">{isVi ? "Số trang tính" : "Sheets"}</th>
                  <th className="py-2 font-medium">
                    {isVi ? "Chỉnh sửa lần cuối" : "Date modified"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-xs text-slate-400">
                      {isVi
                        ? "Chưa có sổ tính nào. Hãy chọn Sổ tính trống hoặc 1 mẫu ở trên."
                        : "No workbooks yet. Choose Blank workbook or a template above."}
                    </td>
                  </tr>
                ) : (
                  filtered.map((wb) => (
                    <tr
                      key={wb.id}
                      onClick={() => onOpen(wb.id)}
                      className="cursor-pointer border-b border-slate-100 hover:bg-emerald-50/70"
                    >
                      <td className="py-2.5 font-medium text-slate-800">
                        <span className="flex items-center gap-2.5">
                          <FileSpreadsheet className="h-5 w-5 shrink-0 text-[#107c41]" />
                          <span>{wb.title}</span>
                        </span>
                      </td>
                      <td className="py-2.5 text-xs text-slate-500">
                        {wb.sheetCount} {isVi ? "trang" : "sheet(s)"}
                      </td>
                      <td className="py-2.5 text-xs text-slate-500">
                        {new Date(wb.updatedAt).toLocaleString("vi-VN")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

function SideBtn({
  icon: Icon,
  label,
  active,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        "flex w-full items-center gap-2.5 rounded px-3 py-2 text-left transition " +
        (active
          ? "border-l-4 border-[#107c41] bg-white font-semibold text-[#107c41] shadow-2xs"
          : "text-slate-700 hover:bg-slate-200/70")
      }
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );
}
