"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronRight,
  CloudCheck,
  Code2,
  Copy,
  Download,
  FileCode2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  FolderInput,
  FolderOpen,
  History,
  Info,
  Laptop,
  LayoutGrid,
  Link2,
  Lock,
  MessageSquareText,
  Pencil,
  PlusCircle,
  Printer,
  Share2,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import type { ExportFormat } from "./docExport";
import type { WordLang } from "./wordI18n";

type SubmenuId = "new" | "open" | "share" | "copy" | "export" | "info" | null;

export interface FileMenuProps {
  lang: WordLang;
  docId: string;
  docTitle: string;
  isFavorite: boolean;
  readOnly: boolean;
  words: number;
  onNewBlank: () => void;
  onOpenBackstage: () => void;
  onImportDocx: () => void;
  onOpenDiskWdoc: () => void;
  onSaveDiskWdoc: () => void;
  onDuplicate: () => void;
  onExport: (fmt: ExportFormat) => void;
  onPrint: () => void;
  onRename: () => void;
  onToggleFavorite: () => void;
  onOpenHistory: () => void;
  onDelete: () => void;
  onToggleReadOnly: () => void;
  onEmbedDoc: () => void;
}

const LABELS = {
  vi: {
    fileBtn: "Tệp",
    autosavedTo: "Đã tự động lưu vào",
    documents: "Tài liệu",
    newItem: "Mới",
    newBlank: "Tài liệu trống",
    browseTemplates: "Duyệt kho mẫu",
    openItem: "Mở",
    viewAllFiles: "Xem tất cả tệp đã lưu",
    openFromComputer: "Chọn tệp từ Máy tính (.docx, .md, .html, .txt)",
    openDocxOnly: "Mở nhanh tài liệu Word (.docx)",
    shareItem: "Chia sẻ",
    shareNow: "Chia sẻ tài liệu",
    copyLink: "Sao chép liên kết tài liệu",
    embedDoc: "Nhúng tài liệu này (iframe)",
    manageAccess: "Quản lý quyền truy cập",
    createCopy: "Tạo bản sao",
    downloadCopy: "Tải xuống một bản sao (.docx)",
    duplicateHere: "Nhân bản trong WordDocs 365",
    exportItem: "Xuất tệp",
    exportPdf: "Tải xuống dạng PDF",
    exportPdfComments: "Tải xuống PDF kèm bình luận",
    exportOdt: "Tải xuống dạng ODT (LibreOffice)",
    exportMd: "Tải xuống dạng Markdown (.md)",
    exportHtml: "Tải xuống trang Web (.html)",
    exportTxt: "Tải xuống văn bản thuần (.txt)",
    printItem: "In tài liệu (Ctrl+P)",
    renameItem: "Đổi tên",
    moveItem: "Đánh dấu Yêu thích / Lưu trữ",
    moveFavOn: "Đã gắn sao Yêu thích (bấm để bỏ)",
    versionHistory: "Lịch sử phiên bản",
    deleteItem: "Xóa tệp",
    infoItem: "Thông tin",
    fileProps: "Thuộc tính tệp",
    location: "Vị trí lưu",
    locationVal: "WordDocs 365 › Tài liệu",
    sessionId: "Mã tài liệu",
    build: "Phiên bản",
    wordCount: "Số từ",
    terms: "Điều khoản sử dụng",
    thirdParty: "Thông báo bên thứ ba",
    privacy: "Quyền riêng tư & Dữ liệu cục bộ",
    alwaysViewOnly: "Luôn mở ở chế độ chỉ đọc",
    openInDesktop: "Mở trên ứng dụng Word máy tính",
    copiedLink: "Đã sao chép liên kết WordDocs 365 vào khay nhớ tạm!",
  },
  en: {
    fileBtn: "File",
    autosavedTo: "Autosaved locally to",
    documents: "Documents",
    newItem: "New",
    newBlank: "Blank document",
    browseTemplates: "Browse templates",
    openItem: "Open",
    viewAllFiles: "View all saved files",
    openFromComputer: "Open from this PC (.docx, .md, .html, .txt)",
    openDocxOnly: "Quick open Word (.docx)",
    shareItem: "Share",
    shareNow: "Share",
    copyLink: "Copy link to this document",
    embedDoc: "Embed this document",
    manageAccess: "Manage Access",
    createCopy: "Create a Copy",
    downloadCopy: "Download a copy (.docx)",
    duplicateHere: "Duplicate in WordDocs 365",
    exportItem: "Export",
    exportPdf: "Download as PDF",
    exportPdfComments: "Download as PDF with comments",
    exportOdt: "Download as ODT",
    exportMd: "Download as Markdown",
    exportHtml: "Download as HTML",
    exportTxt: "Download as Plain Text",
    printItem: "Print",
    renameItem: "Rename",
    moveItem: "Move / Favorite File",
    moveFavOn: "Favorited (click to unstar)",
    versionHistory: "Version History",
    deleteItem: "Delete",
    infoItem: "Info",
    fileProps: "File properties",
    location: "Location",
    locationVal: "WordDocs 365 › Documents",
    sessionId: "Session ID",
    build: "Build",
    wordCount: "Words",
    terms: "Terms of use",
    thirdParty: "Third-party notices",
    privacy: "Privacy and local storage",
    alwaysViewOnly: "Always open view-only",
    openInDesktop: "Open in desktop",
    copiedLink: "Link copied to clipboard!",
  },
} as const;

/** Menu Tệp (File) 2 tầng chuẩn Microsoft Word 365 Web với đầy đủ 12 mục lệnh. */
export function FileMenu({
  lang,
  docId,
  docTitle,
  isFavorite,
  readOnly,
  words,
  onNewBlank,
  onOpenBackstage,
  onImportDocx,
  onOpenDiskWdoc,
  onSaveDiskWdoc,
  onDuplicate,
  onExport,
  onPrint,
  onRename,
  onToggleFavorite,
  onOpenHistory,
  onDelete,
  onToggleReadOnly,
  onEmbedDoc,
}: FileMenuProps) {
  const [open, setOpen] = useState(false);
  const [sub, setSub] = useState<SubmenuId>(null);
  const [pos, setPos] = useState({ left: 8, top: 76 });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const L = LABELS[lang];

  useLayoutEffect(() => {
    if (!open || !btnRef.current) return;
    const r = btnRef.current.getBoundingClientRect();
    setPos({ left: Math.max(8, r.left), top: r.bottom + 4 });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (menuRef.current?.contains(target) || btnRef.current?.contains(target)) return;
      setOpen(false);
      setSub(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setSub(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const closeAll = () => {
    setOpen(false);
    setSub(null);
  };

  const handleCopyLink = () => {
    const url = typeof window !== "undefined" ? window.location.href : "https://lms.d10hub.io.vn/worddocs";
    navigator.clipboard?.writeText(url).catch(() => undefined);
    window.alert(L.copiedLink);
    closeAll();
  };

  const handleShareNative = () => {
    const url = typeof window !== "undefined" ? window.location.href : "https://lms.d10hub.io.vn/worddocs";
    if (typeof navigator !== "undefined" && "share" in navigator) {
      navigator
        .share({ title: docTitle, text: `${docTitle} — WordDocs 365`, url })
        .catch(() => handleCopyLink());
      closeAll();
    } else {
      handleCopyLink();
    }
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          setOpen((v) => !v);
          setSub(null);
        }}
        className={
          "whitespace-nowrap rounded px-2.5 py-0.5 font-semibold transition " +
          (open
            ? "bg-[#185abd] text-white"
            : "text-[#185abd] hover:bg-[#e1e9f4]")
        }
      >
        {L.fileBtn}
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            style={{ position: "fixed", left: pos.left, top: pos.top, zIndex: 9200 }}
            className="flex items-start"
          >
            {/* Cột chính bên trái */}
            <div className="w-[272px] rounded-xl border border-slate-200 bg-white py-1.5 text-[13px] text-slate-800 shadow-2xl">
              {/* Banner Autosave đầu menu */}
              <div className="mx-1.5 mb-1.5 flex items-center gap-2 rounded-lg bg-emerald-50/90 px-3 py-2 text-[12px] text-slate-700">
                <CloudCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span className="truncate">
                  {L.autosavedTo}{" "}
                  <button
                    type="button"
                    onClick={() => {
                      closeAll();
                      onOpenBackstage();
                    }}
                    className="font-semibold text-[#185abd] underline hover:text-[#0f4490]"
                  >
                    {L.documents}
                  </button>
                </span>
              </div>

              {/* Nhóm 1: Mới / Mở */}
              <MenuRow
                icon={PlusCircle}
                iconClass="text-emerald-600"
                label={L.newItem}
                hasSub
                active={sub === "new"}
                onHover={() => setSub("new")}
                onClick={() => setSub("new")}
              />
              <MenuRow
                icon={FolderOpen}
                iconClass="text-amber-600"
                label={L.openItem}
                hasSub
                active={sub === "open"}
                onHover={() => setSub("open")}
                onClick={() => setSub("open")}
              />

              <Divider />

              {/* Nhóm 2: Chia sẻ / Tạo bản sao / Xuất / In */}
              <MenuRow
                icon={Share2}
                iconClass="text-[#185abd]"
                label={L.shareItem}
                hasSub
                active={sub === "share"}
                onHover={() => setSub("share")}
                onClick={() => setSub("share")}
              />
              <MenuRow
                icon={Copy}
                label={L.createCopy}
                hasSub
                active={sub === "copy"}
                onHover={() => setSub("copy")}
                onClick={() => setSub("copy")}
              />
              <MenuRow
                icon={Download}
                label={L.exportItem}
                hasSub
                active={sub === "export"}
                onHover={() => setSub("export")}
                onClick={() => setSub("export")}
              />
              <MenuRow
                icon={Printer}
                iconClass="text-sky-600"
                label={L.printItem}
                onHover={() => setSub(null)}
                onClick={() => {
                  closeAll();
                  onPrint();
                }}
              />

              <Divider />

              {/* Nhóm 3: Đổi tên / Di chuyển / Lịch sử phiên bản / Xóa / Thông tin */}
              <MenuRow
                icon={Pencil}
                iconClass="text-[#185abd]"
                label={L.renameItem}
                onHover={() => setSub(null)}
                onClick={() => {
                  closeAll();
                  onRename();
                }}
              />
              <MenuRow
                icon={FolderInput}
                iconClass="text-sky-600"
                label={isFavorite ? L.moveFavOn : L.moveItem}
                onHover={() => setSub(null)}
                onClick={() => {
                  closeAll();
                  onToggleFavorite();
                }}
              />
              <MenuRow
                icon={History}
                label={L.versionHistory}
                onHover={() => setSub(null)}
                onClick={() => {
                  closeAll();
                  onOpenHistory();
                }}
              />
              <MenuRow
                icon={Trash2}
                iconClass="text-rose-600"
                label={L.deleteItem}
                onHover={() => setSub(null)}
                onClick={() => {
                  closeAll();
                  onDelete();
                }}
              />
              <MenuRow
                icon={Info}
                label={L.infoItem}
                hasSub
                active={sub === "info"}
                onHover={() => setSub("info")}
                onClick={() => setSub("info")}
              />
            </div>

            {/* Cột submenu mở sang phải */}
            {sub && (
              <div className="ml-1.5 w-[285px] rounded-xl border border-slate-200 bg-white py-1.5 text-[13px] text-slate-800 shadow-2xl">
                {sub === "new" && (
                  <>
                    <MenuRow
                      icon={FilePlus2}
                      iconClass="text-emerald-600"
                      label={L.newBlank}
                      onClick={() => {
                        closeAll();
                        onNewBlank();
                      }}
                    />
                    <MenuRow
                      icon={LayoutGrid}
                      label={L.browseTemplates}
                      onClick={() => {
                        closeAll();
                        onOpenBackstage();
                      }}
                    />
                  </>
                )}

                {sub === "open" && (
                  <>
                    <MenuRow
                      icon={Laptop}
                      iconClass="text-[#185abd]"
                      label={L.openFromComputer}
                      onClick={() => {
                        closeAll();
                        onImportDocx();
                      }}
                    />
                    <MenuRow
                      icon={Upload}
                      iconClass="text-emerald-600"
                      label={L.openDocxOnly}
                      onClick={() => {
                        closeAll();
                        onImportDocx();
                      }}
                    />
                    <MenuRow
                      icon={FileCode2}
                      iconClass="text-violet-600"
                      label={
                        lang === "vi"
                          ? "Mở trực tiếp từ ổ cứng (.wdoc.json)"
                          : "Open directly from disk (.wdoc.json)"
                      }
                      onClick={() => {
                        closeAll();
                        onOpenDiskWdoc();
                      }}
                    />
                    <Divider />
                    <MenuRow
                      icon={FolderOpen}
                      label={L.viewAllFiles}
                      onClick={() => {
                        closeAll();
                        onOpenBackstage();
                      }}
                    />
                  </>
                )}

                {sub === "share" && (
                  <>
                    <MenuRow
                      icon={Share2}
                      iconClass="text-[#185abd]"
                      label={L.shareNow}
                      onClick={handleShareNative}
                    />
                    <MenuRow
                      icon={Link2}
                      label={L.copyLink}
                      onClick={handleCopyLink}
                    />
                    <MenuRow
                      icon={Code2}
                      label={L.embedDoc}
                      onClick={() => {
                        closeAll();
                        onEmbedDoc();
                      }}
                    />
                    <MenuRow
                      icon={Lock}
                      label={`${L.manageAccess} (${readOnly ? "Chỉ đọc" : "Chỉnh sửa"})`}
                      onClick={() => {
                        closeAll();
                        onToggleReadOnly();
                      }}
                    />
                  </>
                )}

                {sub === "copy" && (
                  <>
                    <MenuRow
                      icon={Download}
                      iconClass="text-[#185abd]"
                      label={L.downloadCopy}
                      onClick={() => {
                        closeAll();
                        onExport("docx");
                      }}
                    />
                    <MenuRow
                      icon={Copy}
                      label={L.duplicateHere}
                      onClick={() => {
                        closeAll();
                        onDuplicate();
                      }}
                    />
                    <MenuRow
                      icon={FileCode2}
                      iconClass="text-violet-600"
                      label={
                        lang === "vi"
                          ? "Lưu thẳng ra ổ cứng (.wdoc.json)"
                          : "Save directly to disk (.wdoc.json)"
                      }
                      onClick={() => {
                        closeAll();
                        onSaveDiskWdoc();
                      }}
                    />
                  </>
                )}

                {sub === "export" && (
                  <>
                    <MenuRow
                      icon={FileText}
                      iconClass="text-rose-600"
                      label={L.exportPdf}
                      onClick={() => {
                        closeAll();
                        onExport("pdf");
                      }}
                    />
                    <MenuRow
                      icon={MessageSquareText}
                      label={L.exportPdfComments}
                      onClick={() => {
                        closeAll();
                        onExport("pdf");
                      }}
                    />
                    <MenuRow
                      icon={FileSpreadsheet}
                      iconClass="text-emerald-700"
                      label={L.exportOdt}
                      onClick={() => {
                        closeAll();
                        onExport("odt");
                      }}
                    />
                    <MenuRow
                      icon={FileCode2}
                      iconClass="text-sky-600"
                      label={L.exportMd}
                      onClick={() => {
                        closeAll();
                        onExport("md");
                      }}
                    />
                    <Divider />
                    <MenuRow
                      icon={Code2}
                      label={L.exportHtml}
                      onClick={() => {
                        closeAll();
                        onExport("html");
                      }}
                    />
                    <MenuRow
                      icon={FileText}
                      label={L.exportTxt}
                      onClick={() => {
                        closeAll();
                        onExport("txt");
                      }}
                    />
                  </>
                )}

                {sub === "info" && (
                  <div className="px-3 py-1.5">
                    <div className="mb-2 text-xs font-bold text-slate-800">
                      {L.fileProps}
                    </div>
                    <div className="space-y-1.5 text-[12px] text-slate-600">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">{L.location}</span>
                        <span className="font-medium text-[#185abd]">{L.locationVal}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">{L.sessionId}</span>
                        <span className="truncate font-mono text-[11px]">{docId}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">{L.build}</span>
                        <span>2026.12.22</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">{L.wordCount}</span>
                        <span>{words}</span>
                      </div>
                    </div>

                    <Divider />

                    <MenuRow
                      icon={ShieldCheck}
                      iconClass="text-emerald-600"
                      label={L.terms}
                      onClick={() => {
                        window.alert(
                          "WordDocs 365 — Điểm 10⁺ Online.\nToàn bộ nội dung văn bản được lưu cục bộ trên trình duyệt của bạn, không thu thập dữ liệu cá nhân."
                        );
                        closeAll();
                      }}
                    />
                    <MenuRow
                      icon={Info}
                      label={L.privacy}
                      onClick={() => {
                        window.alert(
                          "Dữ liệu tài liệu lưu an toàn tại localStorage trên thiết bị này. Bạn có thể xuất tệp .docx/.odt/.pdf bất kỳ lúc nào."
                        );
                        closeAll();
                      }}
                    />

                    <Divider />

                    <MenuRow
                      icon={Lock}
                      iconClass={readOnly ? "text-[#185abd]" : "text-slate-600"}
                      label={
                        readOnly ? `✓ ${L.alwaysViewOnly}` : L.alwaysViewOnly
                      }
                      onClick={() => {
                        onToggleReadOnly();
                        closeAll();
                      }}
                    />
                    <MenuRow
                      icon={Laptop}
                      iconClass="text-[#185abd]"
                      label={L.openInDesktop}
                      onClick={() => {
                        closeAll();
                        onExport("docx");
                      }}
                    />
                  </div>
                )}
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}

function Divider() {
  return <div className="my-1.5 border-t border-slate-200" />;
}

function MenuRow({
  icon: Icon,
  iconClass = "text-slate-600",
  label,
  hasSub,
  active,
  onHover,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  iconClass?: string;
  label: string;
  hasSub?: boolean;
  active?: boolean;
  onHover?: () => void;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onMouseEnter={onHover}
      onClick={onClick}
      className={
        "flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition " +
        (active ? "bg-[#e8f0fa] font-medium text-[#185abd]" : "hover:bg-slate-100")
      }
    >
      <span className="flex min-w-0 items-center gap-2.5">
        <Icon className={"h-4 w-4 shrink-0 " + iconClass} />
        <span className="truncate">{label}</span>
      </span>
      {hasSub && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
    </button>
  );
}
