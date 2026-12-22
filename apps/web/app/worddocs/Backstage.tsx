"use client";

import { useState } from "react";
import {
  ArrowLeft,
  Clock,
  Download,
  FileText,
  FileUp,
  FolderOpen,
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
import { DOC_TEMPLATES, type DocMeta } from "./wordTypes";
import type { ExportFormat } from "./docExport";
import type { WordDict, WordLang } from "./wordI18n";

export interface BackstageProps {
  docs: DocMeta[];
  hasCurrent: boolean;
  currentTitle?: string;
  lang: WordLang;
  t: WordDict;
  onToggleLang: () => void;
  onNew: (title: string, templateId?: string) => void;
  onOpen: (id: string) => void;
  onImportDocx: () => void;
  onSave: () => void;
  onExport: (fmt: ExportFormat) => void;
  onClose: () => void;
}

type ListTab = "recent" | "favorites" | "shared";

/** Màn hình File/Backstage phủ toàn màn hình theo phong cách Microsoft Word 2024 / 365. */
export function Backstage({
  docs,
  hasCurrent,
  currentTitle,
  lang,
  t,
  onToggleLang,
  onNew,
  onOpen,
  onImportDocx,
  onSave,
  onExport,
  onClose,
}: BackstageProps) {
  const [listTab, setListTab] = useState<ListTab>("recent");
  const [query, setQuery] = useState("");

  const recent = docs.slice(0, 16);
  const favorites = docs.filter((d) => d.favorite);
  const shared: DocMeta[] = [];

  const list =
    listTab === "recent" ? recent : listTab === "favorites" ? favorites : shared;

  const filtered = list.filter((d) =>
    d.title.toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#f3f2f1] font-sans text-[#242424]">
      {/* Cột trái màu xanh Office chuẩn Word */}
      <aside className="w-56 shrink-0 overflow-y-auto border-r border-[#124594] bg-[#185abd] text-white">
        <div className="flex items-center gap-2 border-b border-white/15 px-4 py-3">
          {hasCurrent && (
            <button
              type="button"
              onClick={onClose}
              title="Quay lại tài liệu đang soạn"
              className="rounded-full p-1 hover:bg-white/15"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <span className="text-sm font-bold tracking-wide">WordDocs 365</span>
        </div>

        <nav className="p-2 text-[13px]">
          <SideSection title={t.bsSideFile}>
            <SideItem
              icon={Plus}
              label={t.bsSideNew}
              onClick={() => onNew(lang === "vi" ? "Tài liệu mới" : "New Document", "blank")}
            />
            <SideItem
              icon={FileUp}
              label={t.bsSideOpenDocx}
              onClick={onImportDocx}
            />
            {recent[0] && (
              <SideItem
                icon={FolderOpen}
                label={t.bsSideOpenRecent}
                onClick={() => onOpen(recent[0]!.id)}
              />
            )}
            <SideItem
              icon={Languages}
              label={lang === "vi" ? "Ngôn ngữ: Tiếng Việt (→ EN)" : "Language: English (→ VI)"}
              onClick={onToggleLang}
            />
          </SideSection>

          {hasCurrent && (
            <SideSection title={`${t.bsSideCurrent}: ${currentTitle ?? ""}`}>
              <SideItem icon={Save} label={t.saveTip} onClick={onSave} />
              <SideItem
                icon={Download}
                label={t.exportDocx}
                onClick={() => onExport("docx")}
              />
              <SideItem
                icon={FileText}
                label={t.exportOdt}
                onClick={() => onExport("odt")}
              />
              <SideItem
                icon={Printer}
                label={t.exportPdf}
                onClick={() => onExport("pdf")}
              />
              <SideItem
                icon={Share2}
                label="HTML"
                onClick={() => onExport("html")}
              />
              <SideItem
                icon={X}
                label={t.bsSideBack}
                onClick={onClose}
              />
            </SideSection>
          )}

          <SideSection title={t.gInfo}>
            <SideItem
              icon={Info}
              label={t.aboutWordDocs}
              onClick={() =>
                window.alert(
                  "WordDocs 365 thuộc hệ sinh thái Điểm 10⁺ Online.\nHỗ trợ đọc/ghi .docx, xuất .odt/.pdf/.html/.md/.txt, 52+ font Việt hóa & Thư pháp, tự động lưu cục bộ và Trợ lý AI Copilot."
                )
              }
            />
          </SideSection>
        </nav>
      </aside>

      {/* Vùng chính */}
      <main className="flex-1 overflow-y-auto p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{t.bsTitle}</h1>
            <p className="text-xs text-slate-500">{t.bsSubtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleLang}
              className="flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Languages className="h-4 w-4 text-[#185abd]" />
              {lang === "vi" ? "Tiếng Việt" : "English"}
            </button>
            <button
              type="button"
              onClick={onImportDocx}
              className="flex items-center gap-1.5 rounded-md border border-[#185abd] bg-white px-3 py-1.5 text-sm font-medium text-[#185abd] hover:bg-[#e8f0fa]"
            >
              <FileUp className="h-4 w-4" /> {t.openDocxBtn}
            </button>
            <button
              type="button"
              onClick={() =>
                onNew(lang === "vi" ? "Tài liệu mới" : "New Document", "blank")
              }
              className="flex items-center gap-1.5 rounded-md bg-[#185abd] px-3.5 py-1.5 text-sm font-medium text-white hover:bg-[#0f4490]"
            >
              <Plus className="h-4 w-4" /> {t.bsNewBlank}
            </button>
          </div>
        </div>

        {/* Thư viện mẫu */}
        <section className="mb-6">
          <h2 className="mb-2.5 text-sm font-semibold text-slate-700">
            {t.bsTemplatesTitle}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-4 xl:grid-cols-8">
            {DOC_TEMPLATES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  onNew(t.id === "blank" ? "Tài liệu mới" : t.label, t.id)
                }
                className="group flex flex-col items-stretch overflow-hidden rounded-lg border border-[#d0d0d0] bg-white text-left transition hover:border-[#185abd] hover:shadow-md"
              >
                <span
                  className="flex h-24 flex-col items-center justify-center border-b border-[#e5e5e5] px-2 text-center"
                  style={{
                    background:
                      t.id === "blank"
                        ? "#ffffff"
                        : `linear-gradient(135deg, ${t.color}18, ${t.color}35)`,
                  }}
                >
                  <FileText
                    className="mb-1 h-6 w-6 transition group-hover:scale-110"
                    style={{ color: t.id === "blank" ? "#185abd" : t.color }}
                  />
                  <span className="line-clamp-2 text-[11px] font-semibold text-slate-700">
                    {t.label}
                  </span>
                </span>
                <span className="px-2 py-1.5 text-[11px] leading-snug text-slate-500">
                  {t.desc}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Danh sách tệp gần đây */}
        <section>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <div className="flex flex-1 items-center gap-2 rounded-md border border-[#b7b7b7] bg-white px-2.5 py-1.5">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.bsSearchFiles}
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                aria-label={t.bsSearchFiles}
              />
            </div>
          </div>

          <div className="mb-2 flex items-center gap-1 border-b border-[#d0d0d0]">
            {(
              [
                { id: "recent", label: t.bsRecent, icon: Clock },
                { id: "favorites", label: t.bsFavorites, icon: Star },
                { id: "shared", label: t.bsShared, icon: Users },
              ] as const
            ).map((tabItem) => (
              <button
                key={tabItem.id}
                type="button"
                onClick={() => setListTab(tabItem.id)}
                className={
                  "flex items-center gap-1.5 border-b-2 px-3 py-2 text-[13px] " +
                  (listTab === tabItem.id
                    ? "border-[#185abd] font-semibold text-[#185abd]"
                    : "border-transparent text-slate-600 hover:bg-slate-100")
                }
              >
                <tabItem.icon className="h-4 w-4" />
                {tabItem.label}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto rounded-md border border-[#d0d0d0] bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#f3f2f1] text-slate-600">
                <tr>
                  <th className="px-3 py-2 font-medium">{t.bsColName}</th>
                  <th className="px-3 py-2 font-medium">{t.bsColDate}</th>
                  <th className="px-3 py-2 font-medium">{t.bsColPreview}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-3 py-8 text-center text-slate-500">
                      {t.bsEmpty}
                    </td>
                  </tr>
                )}
                {filtered.map((d) => (
                  <tr
                    key={d.id}
                    className="cursor-pointer border-t border-slate-100 hover:bg-[#e8f0fa]"
                    onClick={() => onOpen(d.id)}
                  >
                    <td className="px-3 py-2 font-medium text-slate-800">
                      <span className="flex items-center gap-2">
                        <FileText className="h-4 w-4 shrink-0 text-[#185abd]" />
                        <span className="truncate">{d.title}</span>
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-600">
                      {new Date(d.updatedAt).toLocaleString("vi-VN")}
                    </td>
                    <td className="max-w-xs truncate px-3 py-2 text-xs text-slate-500">
                      {d.preview || "Tài liệu WordDocs 365"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

function SideSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-3">
      <div className="truncate px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-blue-100/80">
        {title}
      </div>
      <div className="flex flex-col gap-0.5">{children}</div>
    </div>
  );
}

function SideItem({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2 rounded px-2.5 py-1.5 text-left text-[13px] text-white/95 hover:bg-white/15"
    >
      <Icon className="h-4 w-4 shrink-0" />
      <span className="truncate">{label}</span>
    </button>
  );
}
