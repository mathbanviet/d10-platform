"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";
import { buildExtensions } from "./wordEditorSetup";
import { WordRibbon } from "./WordRibbon";
import { FindBar } from "./FindBar";
import { Backstage } from "./Backstage";
import { MailMerge } from "./MailMerge";
import { Citations } from "./Citations";
import { NavigationPane } from "./NavigationPane";
import { WordAiCopilot } from "./WordAiCopilot";
import { FileMenu } from "./FileMenu";
import { TableSelectionOverlay, selectTableRows } from "./TableSelectionOverlay";
import { CompareModal } from "./CompareModal";
import { MacroModal } from "./MacroModal";
import {
  openWdocFromDisk,
  saveWdocToDisk,
  type FsFileHandle,
} from "./fileSystem";
import { mdToHtml } from "./wordUtils";
import { RMenuDivider, RMenuItem, RMenuLabel, RPopover, WdButton, WdModal } from "./wdUi";
import {
  WORD_DICT,
  loadWordLang,
  saveWordLang,
  type WordLang,
} from "./wordI18n";
import {
  clearVersions,
  listVersions,
  pushVersionSnapshot,
  type DocVersionSnapshot,
} from "./versionHistory";
import styles from "./worddocs.module.css";
import { createDocFromHtml } from "./docFactory";
import {
  exportDocx,
  exportHtml,
  exportMd,
  exportTxt,
  printDocument,
  type ExportFormat,
} from "./docExport";
import { exportOdt } from "./odfExport";
import { deleteDoc, listDocs, loadDoc, saveDoc, toggleFavorite, uid } from "./docStorage";
import { saveDraft, loadDraft, clearDraft } from "./sessionRecovery";
import {
  DOC_TEMPLATES,
  DEFAULT_SETTINGS,
  DEFAULT_UI,
  DOC_THEMES,
  pageDimensionsMm,
  type CitationSource,
  type DocMeta,
  type DocSettings,
  type RibbonTabId,
  type StoredDoc,
  type UiState,
} from "./wordTypes";
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  FileCode2,
  FileText,
  FileUp,
  Focus,
  Globe,
  Languages,
  ListTree,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  Printer,
  Redo,
  Save,
  Search,
  Sparkles,
  Undo,
} from "lucide-react";

type View = "backstage" | "editor";

const TAB_IDS: RibbonTabId[] = [
  "home",
  "insert",
  "design",
  "layout",
  "references",
  "mailings",
  "review",
  "view",
  "help",
];

const TABLE_TAB_IDS: RibbonTabId[] = ["tableDesign", "tableLayout"];

const SHORTCUTS: Array<{ keys: string; desc: string }> = [
  { keys: "Ctrl + S", desc: "Lưu tài liệu hiện tại" },
  { keys: "Ctrl + P", desc: "In tài liệu / Xuất PDF" },
  { keys: "Ctrl + F / Ctrl + H", desc: "Tìm kiếm & Thay thế trong văn bản" },
  { keys: "Ctrl + Z / Ctrl + Y", desc: "Hoàn tác / Làm lại thao tác" },
  { keys: "Ctrl + B / I / U", desc: "Chữ Đậm / Nghiêng / Gạch chân" },
  { keys: "Ctrl + Enter", desc: "Chèn ngắt trang mới (Page Break)" },
  { keys: "Esc", desc: "Thoát chế độ Tập trung / Đọc / Đóng hộp thoại" },
];

const MM_TO_PX = 96 / 25.4;

function countTextStats(text: string): { words: number; chars: number } {
  const trimmed = text.trim();
  return {
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    chars: text.length,
  };
}

export function WordApp() {
  const [view, setView] = useState<View>("backstage");
  const [current, setCurrent] = useState<StoredDoc | null>(null);
  const [docs, setDocs] = useState<DocMeta[]>(() => listDocs());
  const [json, setJson] = useState<JSONContent>({
    type: "doc",
    content: [{ type: "paragraph" }],
  });

  const [settings, setSettings] = useState<DocSettings>(DEFAULT_SETTINGS);
  const [sources, setSources] = useState<CitationSource[]>([]);
  const [ui, setUi] = useState<UiState>(DEFAULT_UI);
  const [ribbonTab, setRibbonTab] = useState<RibbonTabId>("home");
  const [findOpen, setFindOpen] = useState(false);
  const [showMerge, setShowMerge] = useState(false);
  const [showCitations, setShowCitations] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [versions, setVersions] = useState<DocVersionSnapshot[]>([]);
  const [embedModalOpen, setEmbedModalOpen] = useState(false);
  const [showCompare, setShowCompare] = useState(false);
  const [showMacro, setShowMacro] = useState(false);
  const [trackChanges, setTrackChanges] = useState(false);
  const [showQat, setShowQat] = useState(true);
  const [inTable, setInTable] = useState(false);
  const [stats, setStats] = useState({ words: 0, chars: 0 });
  const titleInputRef = useRef<HTMLInputElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const editorWrapRef = useRef<HTMLDivElement>(null);
  const diskHandleRef = useRef<FsFileHandle | null>(null);
  const [docRevision, setDocRevision] = useState(0);
  const [autosave, setAutosave] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "dirty">("saved");
  const [lang, setLang] = useState<WordLang>(() => loadWordLang());

  const t = WORD_DICT[lang];

  const toggleLang = useCallback(() => {
    setLang((prev) => {
      const next: WordLang = prev === "vi" ? "en" : "vi";
      saveWordLang(next);
      return next;
    });
  }, []);

  const autosaveRef = useRef(autosave);
  const currentRef = useRef(current);
  const settingsRef = useRef(settings);
  const sourcesRef = useRef(sources);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    autosaveRef.current = autosave;
  }, [autosave]);
  useEffect(() => {
    currentRef.current = current;
  }, [current]);
  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);
  useEffect(() => {
    sourcesRef.current = sources;
  }, [sources]);

  const extensions = useMemo(() => buildExtensions(), []);

  const editor = useEditor({
    extensions,
    content: json,
    immediatelyRender: false,
    onUpdate: ({ editor: ed }) => {
      const nextJson = ed.getJSON();
      setJson(nextJson);
      setStats(countTextStats(ed.getText()));
      setDocRevision((r) => r + 1);
      setSaveStatus("dirty");

      const activeDoc = currentRef.current;
      if (autosaveRef.current && activeDoc) {
        if (draftTimer.current) clearTimeout(draftTimer.current);
        setSaveStatus("saving");
        draftTimer.current = setTimeout(() => {
          const updated: StoredDoc = {
            ...activeDoc,
            json: nextJson,
            settings: settingsRef.current,
            sources: sourcesRef.current,
            updatedAt: Date.now(),
          };
          saveDoc(updated);
          saveDraft({
            docId: activeDoc.id,
            title: activeDoc.title,
            json: nextJson,
            settings: settingsRef.current,
            sources: sourcesRef.current,
            updatedAt: Date.now(),
          });
          setSaveStatus("saved");
        }, 1200);
      }
    },
  });

  useEffect(() => {
    return () => {
      if (draftTimer.current) clearTimeout(draftTimer.current);
    };
  }, []);

  // Tự động phát hiện con trỏ trong bảng để hiện/ẩn 2 thẻ ngữ cảnh Thiết kế bảng & Bố cục bảng
  const prevInTableRef = useRef(false);
  useEffect(() => {
    if (!editor) return;
    const syncTableContext = () => {
      const active = editor.isActive("table");
      const justEntered = active && !prevInTableRef.current;
      prevInTableRef.current = active;
      setInTable(active);
      if (justEntered) {
        setRibbonTab((prev) => (prev === "insert" ? "tableDesign" : prev));
      } else if (!active) {
        setRibbonTab((prev) =>
          prev === "tableDesign" || prev === "tableLayout" ? "home" : prev
        );
      }
    };
    editor.on("selectionUpdate", syncTableContext);
    editor.on("transaction", syncTableContext);
    return () => {
      editor.off("selectionUpdate", syncTableContext);
      editor.off("transaction", syncTableContext);
    };
  }, [editor]);

  const syncEditorContent = useCallback(
    (nextJson: JSONContent) => {
      setJson(nextJson);
      if (editor) {
        editor.commands.setContent(nextJson, { emitUpdate: false });
        setStats(countTextStats(editor.getText()));
        setDocRevision((r) => r + 1);
      }
    },
    [editor]
  );

  // Khôi phục phiên từ bản nháp tự động lưu nếu bản nháp mới hơn bản đã lưu
  const checkedDraftIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!current || checkedDraftIdRef.current === current.id) return;
    checkedDraftIdRef.current = current.id;
    const draft = loadDraft(current.id);
    if (draft && draft.updatedAt > current.updatedAt + 2000) {
      if (window.confirm(`Khôi phục bản nháp chưa lưu gần nhất cho "${draft.title}"?`)) {
        syncEditorContent(draft.json);
        setSettings(draft.settings ?? DEFAULT_SETTINGS);
        setSources(draft.sources ?? []);
      }
      clearDraft(current.id);
    }
  }, [current, syncEditorContent]);

  const updateSettings = useCallback((patch: Partial<DocSettings>) => {
    setSettings((s) => ({
      ...s,
      ...patch,
      page: patch.page ? { ...s.page, ...patch.page } : s.page,
    }));
    setSaveStatus("dirty");
  }, []);

  const refresh = useCallback(() => setDocs(listDocs()), []);

  const handleNew = useCallback(
    (title: string, templateId?: string) => {
      const template = DOC_TEMPLATES.find((t) => t.id === templateId);
      const doc = createDocFromHtml(title, template?.html ?? "<p></p>", DEFAULT_SETTINGS);
      saveDoc(doc);
      refresh();
      setCurrent(doc);
      setSettings(doc.settings);
      setSources([]);
      syncEditorContent(doc.json);
      setSaveStatus("saved");
      setView("editor");
      setTimeout(() => editor?.commands.focus(), 50);
    },
    [editor, refresh, syncEditorContent]
  );

  const handleOpen = useCallback(
    (id: string) => {
      const doc = loadDoc(id);
      if (!doc) return;
      setCurrent(doc);
      setSettings(doc.settings ?? DEFAULT_SETTINGS);
      setSources(doc.sources ?? []);
      syncEditorContent(doc.json);
      setSaveStatus("saved");
      setView("editor");
      setTimeout(() => editor?.commands.focus(), 50);
    },
    [editor, syncEditorContent]
  );

  const handleSave = useCallback(() => {
    if (!current) return;
    const latestJson = editor ? editor.getJSON() : json;
    const doc: StoredDoc = {
      ...current,
      json: latestJson,
      settings,
      sources,
      updatedAt: Date.now(),
    };
    saveDoc(doc);
    clearDraft(current.id);
    pushVersionSnapshot(current.id, {
      title: doc.title,
      words: countTextStats(editor ? editor.getText() : "").words,
      note: lang === "vi" ? "Lưu thủ công" : "Manual save",
      json: latestJson,
      settings,
    });
    if (diskHandleRef.current) {
      void saveWdocToDisk(doc, diskHandleRef.current).catch(() => undefined);
    }
    setCurrent(doc);
    setSaveStatus("saved");
    refresh();
  }, [current, editor, json, lang, settings, sources, refresh]);

  const handleSaveDiskWdoc = useCallback(async () => {
    if (!current) return;
    const latestJson = editor ? editor.getJSON() : json;
    const doc: StoredDoc = {
      ...current,
      json: latestJson,
      settings,
      sources,
      updatedAt: Date.now(),
    };
    try {
      const res = await saveWdocToDisk(doc, diskHandleRef.current);
      if (res.handle) diskHandleRef.current = res.handle;
      setSaveStatus("saved");
      if (res.savedDirect) {
        window.alert(
          lang === "vi"
            ? "Đã lưu trực tiếp tệp .wdoc.json ra ổ cứng! Từ giờ nhấn Ctrl+S sẽ tự động ghi đè tệp này."
            : "Saved directly to .wdoc.json on disk! Ctrl+S will now overwrite this file."
        );
      }
    } catch {
      /* người dùng hủy hộp thoại */
    }
  }, [current, editor, json, lang, settings, sources]);

  const handleOpenDiskWdoc = useCallback(async () => {
    try {
      const opened = await openWdocFromDisk();
      if (!opened) {
        fileInputRef.current?.click();
        return;
      }
      diskHandleRef.current = opened.handle;
      const doc: StoredDoc = {
        id: opened.payload.id,
        title: opened.payload.title,
        json: opened.payload.content,
        settings: opened.payload.settings ?? DEFAULT_SETTINGS,
        sources: opened.payload.sources ?? [],
        comments: {},
        recipients: null,
        createdAt: opened.payload.updatedAt,
        updatedAt: opened.payload.updatedAt,
        favorite: false,
        author: "Bạn",
      };
      saveDoc(doc);
      refresh();
      setCurrent(doc);
      setSettings(doc.settings);
      setSources(doc.sources);
      syncEditorContent(doc.json);
      setSaveStatus("saved");
      setView("editor");
    } catch {
      window.alert(
        lang === "vi"
          ? "Không đọc được tệp .wdoc.json này."
          : "Could not read this .wdoc.json file."
      );
    }
  }, [lang, refresh, syncEditorContent]);

  const handleDuplicate = useCallback(() => {
    if (!current) return;
    const latestJson = editor ? editor.getJSON() : json;
    const copyDoc: StoredDoc = {
      ...current,
      id: uid("doc"),
      title: `${current.title} (${lang === "vi" ? "Bản sao" : "Copy"})`,
      json: latestJson,
      settings,
      sources,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      favorite: false,
    };
    saveDoc(copyDoc);
    refresh();
    setCurrent(copyDoc);
    syncEditorContent(copyDoc.json);
    setSaveStatus("saved");
  }, [current, editor, json, lang, refresh, settings, sources, syncEditorContent]);

  const handleDeleteCurrent = useCallback(() => {
    if (!current) return;
    const msg =
      lang === "vi"
        ? `Bạn có chắc chắn muốn xóa tài liệu "${current.title}"? Thao tác này không thể hoàn tác.`
        : `Delete document "${current.title}"? This action cannot be undone.`;
    if (!window.confirm(msg)) return;
    deleteDoc(current.id);
    clearDraft(current.id);
    clearVersions(current.id);
    setCurrent(null);
    refresh();
    setView("backstage");
  }, [current, lang, refresh]);

  const handleToggleFavorite = useCallback(() => {
    if (!current) return;
    toggleFavorite(current.id);
    setCurrent((c) => (c ? { ...c, favorite: !c.favorite } : c));
    refresh();
  }, [current, refresh]);

  const handleOpenHistory = useCallback(() => {
    if (!current) return;
    setVersions(listVersions(current.id));
    setShowHistory(true);
  }, [current]);

  const handleRestoreVersion = useCallback(
    (snap: DocVersionSnapshot) => {
      if (!current) return;
      const ok = window.confirm(
        lang === "vi"
          ? `Khôi phục nội dung về phiên bản lúc ${new Date(snap.createdAt).toLocaleString("vi-VN")}?`
          : `Restore document to version from ${new Date(snap.createdAt).toLocaleString()}?`
      );
      if (!ok) return;
      syncEditorContent(snap.json);
      setSettings(snap.settings);
      setSaveStatus("dirty");
      setShowHistory(false);
    },
    [current, lang, syncEditorContent]
  );

  const handleRenameFocus = useCallback(() => {
    titleInputRef.current?.focus();
    titleInputRef.current?.select();
  }, []);

  /** Vùng chọn lề trái chuẩn Microsoft Word: bấm 1 lần bôi đen dòng/đoạn, giữ chuột kéo lên/xuống bôi đen nhiều dòng liên tiếp, bấm 3 lần chọn tất cả. */
  const handleLeftMarginClick = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!editor || !editorWrapRef.current) return;
      e.preventDefault();
      if (e.detail >= 3) {
        editor.chain().focus().selectAll().run();
        return;
      }

      const resolveTableRow = (
        clientY: number
      ): { tablePos: number; rowIndex: number } | null => {
        if (!editorWrapRef.current) return null;
        const rect = editorWrapRef.current.getBoundingClientRect();
        const found = editor.view.posAtCoords({ left: rect.left + 12, top: clientY });
        if (!found) return null;
        const $pos = editor.state.doc.resolve(found.pos);
        let tablePos = -1;
        let rowIndex = -1;
        for (let d = $pos.depth; d > 0; d--) {
          const name = $pos.node(d).type.name;
          if (name === "tableRow" && rowIndex === -1) {
            rowIndex = $pos.index(d - 1);
          }
          if (name === "table") {
            tablePos = $pos.before(d);
            break;
          }
        }
        return tablePos >= 0 && rowIndex >= 0 ? { tablePos, rowIndex } : null;
      };

      const anchorTableRow = resolveTableRow(e.clientY);
      if (anchorTableRow) {
        selectTableRows(
          editor,
          anchorTableRow.tablePos,
          anchorTableRow.rowIndex,
          anchorTableRow.rowIndex
        );
        const onMoveRow = (ev: MouseEvent) => {
          const cur = resolveTableRow(ev.clientY);
          if (cur && cur.tablePos === anchorTableRow.tablePos) {
            selectTableRows(
              editor,
              anchorTableRow.tablePos,
              anchorTableRow.rowIndex,
              cur.rowIndex
            );
          }
        };
        const onUpRow = () => {
          window.removeEventListener("mousemove", onMoveRow);
          window.removeEventListener("mouseup", onUpRow);
        };
        window.addEventListener("mousemove", onMoveRow);
        window.addEventListener("mouseup", onUpRow);
        return;
      }

      const resolveLineRange = (clientY: number): { from: number; to: number } | null => {
        if (!editorWrapRef.current) return null;
        const rect = editorWrapRef.current.getBoundingClientRect();
        const probeX = rect.left + 12;
        const found = editor.view.posAtCoords({ left: probeX, top: clientY });
        if (!found) return null;
        const $pos = editor.state.doc.resolve(found.pos);
        const depth = $pos.depth > 0 ? $pos.depth : 1;
        return { from: $pos.start(depth), to: $pos.end(depth) };
      };

      const anchor = resolveLineRange(e.clientY);
      if (!anchor) {
        editor.commands.focus();
        return;
      }
      editor.chain().focus().setTextSelection(anchor).run();

      const onMove = (ev: MouseEvent) => {
        const cur = resolveLineRange(ev.clientY);
        if (!cur) return;
        const from = Math.min(anchor.from, cur.from);
        const to = Math.max(anchor.to, cur.to);
        editor.chain().setTextSelection({ from, to }).run();
      };

      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };

      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    },
    [editor]
  );

  const handleExport = useCallback(
    async (fmt: ExportFormat) => {
      if (!current) return;
      const latestJson = editor ? editor.getJSON() : json;
      try {
        switch (fmt) {
          case "docx":
            await exportDocx(latestJson, current.title);
            break;
          case "html":
            exportHtml(latestJson, current.title);
            break;
          case "txt":
            exportTxt(latestJson, current.title);
            break;
          case "md":
            exportMd(latestJson, current.title);
            break;
          case "odt":
            await exportOdt(latestJson, current.title);
            break;
          case "pdf":
            printDocument();
            break;
        }
      } catch {
        window.alert("Xuất tài liệu thất bại. Vui lòng thử lại hoặc chọn định dạng khác.");
      }
    },
    [current, editor, json]
  );

  const handleDocxFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file) return;
      try {
        const lower = file.name.toLowerCase();
        const title = file.name.replace(/\.(docx|html|htm|md|txt)$/i, "") || "Tài liệu nhập";
        let html = "<p></p>";
        if (lower.endsWith(".docx")) {
          const arrayBuffer = await file.arrayBuffer();
          const mammothMod = await import("mammoth");
          const result = await mammothMod.convertToHtml({ arrayBuffer });
          html = result.value || "<p></p>";
        } else if (lower.endsWith(".html") || lower.endsWith(".htm")) {
          const raw = await file.text();
          const bodyMatch = raw.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
          html = bodyMatch ? (bodyMatch[1] ?? raw) : raw;
        } else if (lower.endsWith(".md")) {
          const raw = await file.text();
          html = mdToHtml(raw);
        } else {
          const raw = await file.text();
          html = raw
            .split(/\r?\n/)
            .map((line) => `<p>${line.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;") || "<br>"}</p>`)
            .join("");
        }
        const doc = createDocFromHtml(title, html, DEFAULT_SETTINGS);
        saveDoc(doc);
        refresh();
        setCurrent(doc);
        setSettings(doc.settings);
        setSources([]);
        syncEditorContent(doc.json);
        setSaveStatus("saved");
        setView("editor");
      } catch {
        window.alert(
          lang === "vi"
            ? "Không thể đọc tệp này. Hỗ trợ các định dạng .docx, .html, .md và .txt."
            : "Could not read this file. Supported formats: .docx, .html, .md, .txt."
        );
      }
    },
    [lang, refresh, syncEditorContent]
  );

  const toggleFullScreen = useCallback(() => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => undefined);
      setUi((u) => ({ ...u, focusMode: true }));
    } else {
      document.exitFullscreen?.().catch(() => undefined);
      setUi((u) => ({ ...u, focusMode: false }));
    }
  }, []);

  // Phím tắt chuẩn Microsoft Word 2024
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (view !== "editor") return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        handleSave();
      } else if (mod && e.key.toLowerCase() === "p") {
        e.preventDefault();
        void handleExport("pdf");
      } else if (mod && (e.key.toLowerCase() === "f" || e.key.toLowerCase() === "h")) {
        e.preventDefault();
        setFindOpen(true);
      } else if (mod && e.key === "Enter") {
        e.preventDefault();
        editor?.chain().focus().insertContent('<div data-page-break="true"></div><p></p>').run();
      } else if (e.key === "Escape") {
        if (showShortcuts) {
          setShowShortcuts(false);
        } else if (findOpen) {
          setFindOpen(false);
        } else if (ui.focusMode) {
          setUi((u) => ({ ...u, focusMode: false }));
        } else if (ui.viewMode === "read") {
          setUi((u) => ({ ...u, viewMode: "print" }));
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editor, findOpen, handleExport, handleSave, showShortcuts, ui.focusMode, ui.viewMode, view]);

  const zoom = ui.zoom ?? 100;
  const viewMode = ui.viewMode ?? "print";
  const activeTheme = useMemo(
    () => DOC_THEMES.find((t) => t.id === settings.themeId) ?? DOC_THEMES[0]!,
    [settings.themeId]
  );
  const dimsMm = pageDimensionsMm(settings.page);
  const pageWidthPx = Math.round(dimsMm.w * MM_TO_PX);
  const pageMinHeightPx = Math.round(dimsMm.h * MM_TO_PX);
  const rulerCmCount = Math.floor(dimsMm.w / 10);

  const lineHeightValue =
    settings.paraSpacing === "compact"
      ? 1.15
      : settings.paraSpacing === "relaxed"
        ? 1.7
        : activeTheme.lineHeight;

  return (
    <div
      className={
        "flex h-screen flex-col overflow-hidden font-sans text-[#242424] " +
        (ui.focusMode ? "bg-[#1e293b]" : "bg-[#f3f2f1]")
      }
    >
      {/* Input ẩn để mở tệp từ Máy tính (.docx, .html, .md, .txt) */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".docx,.html,.htm,.md,.txt,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown,text/html"
        className="hidden"
        onChange={handleDocxFileChange}
      />

      {view === "backstage" ? (
        <Backstage
          docs={docs}
          hasCurrent={Boolean(current)}
          currentTitle={current?.title}
          lang={lang}
          t={t}
          onToggleLang={toggleLang}
          onNew={handleNew}
          onOpen={handleOpen}
          onImportDocx={() => fileInputRef.current?.click()}
          onSave={handleSave}
          onExport={(fmt) => void handleExport(fmt)}
          onClose={() => {
            if (current) setView("editor");
          }}
        />
      ) : (
        <>
          {/* Thanh tiêu đề (ẩn khi Focus Mode) */}
          {!ui.focusMode && (
            <header className="flex h-10 shrink-0 items-center gap-2 border-b border-[#e0e0e0] bg-[#f0f4f9] px-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setView("backstage")}
                  title="Về màn hình Tệp (Backstage)"
                  className="flex h-6 w-6 items-center justify-center rounded bg-[#185abd] text-sm font-black text-white hover:bg-[#0f4490]"
                >
                  W
                </button>
                <button
                  type="button"
                  onClick={() => setAutosave((v) => !v)}
                  title={autosave ? "Tự động lưu: Đang bật" : "Tự động lưu: Đang tắt"}
                  className={
                    "flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium " +
                    (autosave ? "bg-[#e8f0fa] text-[#185abd]" : "text-slate-500")
                  }
                >
                  <span
                    className={
                      "h-2 w-2 rounded-full " +
                      (autosave
                        ? saveStatus === "saving"
                          ? "bg-amber-500 animate-pulse"
                          : "bg-emerald-500"
                        : "bg-slate-400")
                    }
                  />
                  {saveStatus === "saving"
                    ? t.saving
                    : saveStatus === "saved"
                      ? t.saved
                      : t.unsaved}
                </button>
                {showQat && (
                  <div className="ml-0.5 flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={handleSave}
                      title={t.saveTip}
                      className="rounded p-1 text-slate-600 hover:bg-slate-200"
                    >
                      <Save className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().undo().run()}
                      title={t.undoTip}
                      className="rounded p-1 text-slate-600 hover:bg-slate-200"
                    >
                      <Undo className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => editor?.chain().focus().redo().run()}
                      title={t.redoTip}
                      className="rounded p-1 text-slate-600 hover:bg-slate-200"
                    >
                      <Redo className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleExport("pdf")}
                      title={t.printTip}
                      className="rounded p-1 text-slate-600 hover:bg-slate-200"
                    >
                      <Printer className="h-4 w-4" />
                    </button>
                  </div>
                )}
                <input
                  ref={titleInputRef}
                  value={current?.title ?? ""}
                  onChange={(e) => {
                    setCurrent((c) => (c ? { ...c, title: e.target.value } : c));
                    setSaveStatus("dirty");
                  }}
                  className="h-7 w-40 rounded border border-transparent bg-transparent px-2 text-sm font-semibold hover:border-[#b7b7b7] focus:border-[#185abd] focus:bg-white focus:outline-none sm:w-52"
                  aria-label="Tên tài liệu"
                />
              </div>

              <div className="mx-auto hidden min-w-0 max-w-md flex-1 items-center gap-2 rounded-md border border-[#e0e0e0] bg-white px-2.5 py-1 lg:flex">
                <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <input
                  className="min-w-0 flex-1 bg-transparent text-xs outline-none"
                  placeholder={t.searchPlaceholder}
                  aria-label={t.searchPlaceholder}
                  onFocus={() => setFindOpen(true)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setFindOpen(true);
                    if (e.key === "Escape") setFindOpen(false);
                  }}
                />
              </div>

              <div className="ml-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={toggleLang}
                  title={lang === "vi" ? "Chuyển sang English" : "Switch to Tiếng Việt"}
                  className="flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <Languages className="h-3.5 w-3.5 text-[#185abd]" />
                  {lang === "vi" ? "VI" : "EN"}
                </button>

                <button
                  type="button"
                  onClick={() => setUi((u) => ({ ...u, showNav: !u.showNav }))}
                  title={t.navPane}
                  className={
                    "hidden items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium sm:flex " +
                    (ui.showNav
                      ? "border-[#185abd] bg-[#e8f0fa] text-[#185abd]"
                      : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100")
                  }
                >
                  <ListTree className="h-3.5 w-3.5" />
                  {t.navBtn}
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title={t.bsSideOpenDocx}
                  className="hidden items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 md:flex"
                >
                  <FileUp className="h-3.5 w-3.5 text-[#185abd]" />
                  {t.openDocxBtn}
                </button>

                <button
                  type="button"
                  onClick={() => setUi((u) => ({ ...u, aiOpen: !u.aiOpen }))}
                  title={t.aiBtn}
                  className={
                    "flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold transition " +
                    (ui.aiOpen
                      ? "bg-violet-600 text-white shadow-sm"
                      : "bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100")
                  }
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {t.aiBtn}
                </button>

                <RPopover
                  width={220}
                  trigger={(_open, toggle) => (
                    <button
                      type="button"
                      onClick={toggle}
                      className="flex items-center gap-1 rounded-md bg-[#185abd] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#0f4490]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      {t.exportBtn}
                      <ChevronDown className="h-3 w-3" />
                    </button>
                  )}
                >
                  {(close) => (
                    <>
                      <RMenuItem
                        icon={FileText}
                        label="Microsoft Word (.docx)"
                        hint="Tương thích Word 2016–2024 / 365"
                        onClick={() => {
                          close();
                          void handleExport("docx");
                        }}
                      />
                      <RMenuItem
                        icon={FileText}
                        label="LibreOffice Writer (.odt)"
                        hint="Chuẩn OpenDocument"
                        onClick={() => {
                          close();
                          void handleExport("odt");
                        }}
                      />
                      <RMenuItem
                        icon={Printer}
                        label="In / Xuất PDF (Ctrl+P)"
                        hint="Giữ nguyên bố cục trang"
                        onClick={() => {
                          close();
                          void handleExport("pdf");
                        }}
                      />
                      <RMenuDivider />
                      <RMenuItem
                        icon={FileCode2}
                        label="Trang Web (.html)"
                        onClick={() => {
                          close();
                          void handleExport("html");
                        }}
                      />
                      <RMenuItem
                        icon={FileCode2}
                        label="Markdown (.md)"
                        onClick={() => {
                          close();
                          void handleExport("md");
                        }}
                      />
                      <RMenuItem
                        icon={FileText}
                        label="Văn bản thuần (.txt)"
                        onClick={() => {
                          close();
                          void handleExport("txt");
                        }}
                      />
                    </>
                  )}
                </RPopover>
              </div>
            </header>
          )}

          {/* Thanh tab & Ribbon (ẩn khi Focus Mode hoặc Read Mode) */}
          {!ui.focusMode && viewMode !== "read" && (
            <>
              <div className="flex h-9 shrink-0 items-center gap-4 overflow-x-auto border-b border-[#e0e0e0] bg-[#f0f4f9] px-4 text-sm">
                <FileMenu
                  lang={lang}
                  docId={current?.id ?? "unsaved"}
                  docTitle={current?.title ?? "Tài liệu"}
                  isFavorite={Boolean(current?.favorite)}
                  readOnly={ui.readOnly}
                  words={stats.words}
                  onNewBlank={() =>
                    handleNew(lang === "vi" ? "Tài liệu mới" : "New Document", "blank")
                  }
                  onOpenBackstage={() => setView("backstage")}
                  onImportDocx={() => fileInputRef.current?.click()}
                  onOpenDiskWdoc={() => void handleOpenDiskWdoc()}
                  onSaveDiskWdoc={() => void handleSaveDiskWdoc()}
                  onDuplicate={handleDuplicate}
                  onExport={(fmt) => void handleExport(fmt)}
                  onPrint={() => void handleExport("pdf")}
                  onRename={handleRenameFocus}
                  onToggleFavorite={handleToggleFavorite}
                  onOpenHistory={handleOpenHistory}
                  onDelete={handleDeleteCurrent}
                  onToggleReadOnly={() => {
                    const next = !ui.readOnly;
                    editor?.setEditable(!next);
                    setUi((u) => ({ ...u, readOnly: next }));
                  }}
                  onEmbedDoc={() => setEmbedModalOpen(true)}
                />
                {TAB_IDS.map((tabId) => (
                  <button
                    key={tabId}
                    type="button"
                    onClick={() => {
                      setRibbonTab(tabId);
                      if (ui.ribbonCollapsed) {
                        setUi((u) => ({ ...u, ribbonCollapsed: false }));
                      }
                    }}
                    onDoubleClick={() =>
                      setUi((u) => ({ ...u, ribbonCollapsed: !u.ribbonCollapsed }))
                    }
                    aria-current={ribbonTab === tabId ? "page" : undefined}
                    className={
                      "whitespace-nowrap px-1 py-1 " +
                      (ribbonTab === tabId && !ui.ribbonCollapsed
                        ? "border-b-2 border-[#185abd] font-semibold text-[#185abd]"
                        : "text-slate-700 hover:bg-slate-200")
                    }
                  >
                    {t.tabs[tabId]}
                  </button>
                ))}

                {/* 2 thẻ ngữ cảnh Thiết kế bảng & Bố cục bảng — tự xuất hiện khi con trỏ ở trong bảng */}
                {inTable &&
                  TABLE_TAB_IDS.map((tabId) => (
                    <button
                      key={tabId}
                      type="button"
                      onClick={() => {
                        setRibbonTab(tabId);
                        if (ui.ribbonCollapsed) {
                          setUi((u) => ({ ...u, ribbonCollapsed: false }));
                        }
                      }}
                      onDoubleClick={() =>
                        setUi((u) => ({ ...u, ribbonCollapsed: !u.ribbonCollapsed }))
                      }
                      aria-current={ribbonTab === tabId ? "page" : undefined}
                      className={
                        "whitespace-nowrap px-1.5 py-1 transition " +
                        (ribbonTab === tabId && !ui.ribbonCollapsed
                          ? "border-b-2 border-[#0f4490] bg-[#e1ecfa] font-bold text-[#0f4490]"
                          : "font-semibold text-[#185abd] hover:bg-[#e8f0fa]")
                      }
                    >
                      {t.tabs[tabId]}
                    </button>
                  ))}

                {/* Nút rút gọn / thả xuống Ribbon chuẩn Microsoft Word 2024 */}
                <div className="ml-auto flex shrink-0 items-center pl-2">
                  <RPopover
                    width={250}
                    trigger={(_open, toggle) => (
                      <button
                        type="button"
                        onClick={toggle}
                        title={
                          ui.ribbonCollapsed
                            ? lang === "vi"
                              ? "Mở rộng thanh Ribbon"
                              : "Expand Ribbon"
                            : lang === "vi"
                              ? "Tùy chọn hiển thị / Rút gọn Ribbon"
                              : "Ribbon Display Options"
                        }
                        className="flex h-6 w-6 items-center justify-center rounded text-slate-600 hover:bg-slate-200"
                      >
                        {ui.ribbonCollapsed ? (
                          <ChevronDown className="h-4 w-4" />
                        ) : (
                          <ChevronUp className="h-4 w-4" />
                        )}
                      </button>
                    )}
                  >
                    {(close) => (
                      <>
                        <RMenuLabel>
                          {lang === "vi" ? "Hiển thị thanh Ribbon" : "Show Ribbon"}
                        </RMenuLabel>
                        <RMenuItem
                          icon={Maximize2}
                          label={
                            lang === "vi" ? "Chế độ toàn màn hình" : "Full-screen mode"
                          }
                          active={ui.focusMode}
                          onClick={() => {
                            close();
                            toggleFullScreen();
                          }}
                        />
                        <RMenuItem
                          icon={ui.ribbonCollapsed ? Check : undefined}
                          label={
                            lang === "vi" ? "Chỉ hiển thị thẻ Tab" : "Show tabs only"
                          }
                          active={ui.ribbonCollapsed}
                          onClick={() => {
                            setUi((u) => ({ ...u, ribbonCollapsed: true }));
                            close();
                          }}
                        />
                        <RMenuItem
                          icon={!ui.ribbonCollapsed ? Check : undefined}
                          label={
                            lang === "vi" ? "Luôn hiển thị Ribbon" : "Always show Ribbon"
                          }
                          active={!ui.ribbonCollapsed}
                          onClick={() => {
                            setUi((u) => ({ ...u, ribbonCollapsed: false }));
                            close();
                          }}
                        />
                        <RMenuDivider />
                        <RMenuItem
                          icon={showQat ? Check : undefined}
                          label={
                            lang === "vi"
                              ? "Hiển thị Thanh công cụ truy cập nhanh"
                              : "Show Quick Access Toolbar"
                          }
                          active={showQat}
                          onClick={() => {
                            setShowQat((v) => !v);
                            close();
                          }}
                        />
                      </>
                    )}
                  </RPopover>
                </div>
              </div>

              {!ui.ribbonCollapsed && (
                <div
                  className={
                    "relative mx-2 mb-2 min-h-[106px] shrink-0 overflow-x-auto overflow-y-hidden rounded-lg border border-[#e5e5e5] bg-white px-2.5 py-1 shadow-sm " +
                    styles.ribbonScroll
                  }
                >
                  <WordRibbon
                    tab={ribbonTab}
                    editor={editor}
                    settings={settings}
                    updateSettings={updateSettings}
                    viewMode={viewMode}
                    onSetViewMode={(mode) => setUi((u) => ({ ...u, viewMode: mode }))}
                    zoom={zoom}
                    onZoom={(delta) =>
                      setUi((u) => ({
                        ...u,
                        zoom: Math.min(250, Math.max(50, (u.zoom ?? 100) + delta)),
                      }))
                    }
                    onResetZoom={() => setUi((u) => ({ ...u, zoom: 100 }))}
                    showRuler={ui.showRuler}
                    onToggleRuler={() => setUi((u) => ({ ...u, showRuler: !u.showRuler }))}
                    showGrid={ui.showGrid}
                    onToggleGrid={() => setUi((u) => ({ ...u, showGrid: !u.showGrid }))}
                    showNav={ui.showNav}
                    onToggleNav={() => setUi((u) => ({ ...u, showNav: !u.showNav }))}
                    focusMode={ui.focusMode}
                    onToggleFocus={() => setUi((u) => ({ ...u, focusMode: !u.focusMode }))}
                    aiOpen={ui.aiOpen}
                    onToggleAi={() => setUi((u) => ({ ...u, aiOpen: !u.aiOpen }))}
                    spellcheck={ui.spellcheck}
                    readOnly={ui.readOnly}
                    trackChanges={trackChanges}
                    onToggleTrackChanges={() => setTrackChanges((v) => !v)}
                    onToggleSpellcheck={() =>
                      setUi((u) => ({ ...u, spellcheck: !u.spellcheck }))
                    }
                    onToggleLang={toggleLang}
                    onOpenCompare={() => setShowCompare(true)}
                    onOpenMacro={() => setShowMacro(true)}
                    onFind={() => setFindOpen((v) => !v)}
                    onWordCount={() =>
                      window.alert(
                        `Thống kê văn bản:\n• Số từ: ${stats.words}\n• Số ký tự: ${stats.chars}\n• Khổ giấy: ${settings.page.size} (${settings.page.landscape ? t.landscape : t.portrait})`
                      )
                    }
                    onInsertFootnote={() =>
                      editor?.chain().focus().insertContent("<sup>[1]</sup>").run()
                    }
                    onInsertComment={() =>
                      editor
                        ?.chain()
                        .focus()
                        .insertContent("<mark>[Ghi chú: ...]</mark> ")
                        .run()
                    }
                    onSetReadOnly={(v) => {
                      editor?.setEditable(!v);
                      setUi((u) => ({ ...u, readOnly: v }));
                    }}
                    onMailMerge={() => setShowMerge(true)}
                    onCitations={() => setShowCitations(true)}
                    onShowShortcuts={() => setShowShortcuts(true)}
                    onExport={(fmt) => void handleExport(fmt)}
                    onBackstage={() => setView("backstage")}
                    lang={lang}
                    t={t}
                  />
                </div>
              )}
            </>
          )}

          {/* Thanh nổi thoát Focus Mode / Read Mode */}
          {(ui.focusMode || viewMode === "read") && (
            <div className="flex shrink-0 items-center justify-between bg-slate-800/90 px-4 py-1.5 text-xs text-white">
              <span>{ui.focusMode ? t.focusBanner : t.readBanner}</span>
              <button
                type="button"
                onClick={() =>
                  setUi((u) => ({ ...u, focusMode: false, viewMode: "print" }))
                }
                className="flex items-center gap-1 rounded bg-white/15 px-2.5 py-1 hover:bg-white/25"
              >
                <Minimize2 className="h-3.5 w-3.5" />
                {t.exitMode}
              </button>
            </div>
          )}

          {/* Vùng làm việc trung tâm: Navigation Pane + Trang soạn thảo + AI Copilot */}
          <div className="flex min-h-0 flex-1 overflow-hidden">
            {ui.showNav && !ui.focusMode && (
              <NavigationPane
                editor={editor}
                revision={docRevision}
                onClose={() => setUi((u) => ({ ...u, showNav: false }))}
              />
            )}

            <main
              className={
                "min-h-0 flex-1 overflow-y-auto px-4 py-5 " +
                (ui.focusMode ? "bg-[#1e293b]" : "bg-[#f3f2f1]")
              }
            >
              <div
                className="mx-auto flex flex-col items-center"
                style={{ zoom: zoom / 100 }}
              >
                {/* Thước kẻ ngang theo cm (Print Layout) */}
                {ui.showRuler && viewMode === "print" && !ui.focusMode && (
                  <div
                    style={{ width: pageWidthPx }}
                    className="mb-2 flex h-5 select-none items-end overflow-hidden rounded-sm border border-[#d0d0d0] bg-white text-[9px] text-slate-500"
                    aria-hidden="true"
                  >
                    {Array.from({ length: rulerCmCount }).map((_, idx) => (
                      <div
                        key={idx}
                        style={{ width: 10 * MM_TO_PX }}
                        className="relative h-full shrink-0 border-r border-slate-300"
                      >
                        <span className="absolute left-1 top-0.5">{idx + 1}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Tờ giấy soạn thảo */}
                <div
                  ref={pageRef}
                  style={{
                    width: viewMode === "web" ? "100%" : pageWidthPx,
                    maxWidth: viewMode === "web" ? 1160 : undefined,
                    minHeight: viewMode === "web" ? "75vh" : pageMinHeightPx,
                    backgroundColor: settings.pageColor || "#ffffff",
                    paddingTop: `${settings.page.margin.top}mm`,
                    paddingRight: `${settings.page.margin.right}mm`,
                    paddingBottom: `${settings.page.margin.bottom}mm`,
                    paddingLeft: `${settings.page.margin.left}mm`,
                    fontFamily: activeTheme.bodyFont,
                    fontSize: `${activeTheme.bodySizePt}pt`,
                    lineHeight: lineHeightValue,
                    backgroundImage: ui.showGrid
                      ? "linear-gradient(to right, rgba(24,90,189,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,90,189,0.08) 1px, transparent 1px)"
                      : undefined,
                    backgroundSize: ui.showGrid ? "20px 20px" : undefined,
                  }}
                  className={
                    "relative border bg-white shadow-[0_2px_10px_rgba(0,0,0,0.09)] outline-none " +
                    (settings.pageBorder
                      ? "border-4 border-double border-slate-700"
                      : "border-[#d8d8d8]")
                  }
                >
                  {/* Hình mờ (Watermark) */}
                  {settings.watermark && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 flex select-none items-center justify-center overflow-hidden"
                    >
                      <span className="-rotate-45 text-6xl font-black uppercase tracking-widest text-slate-300/45">
                        {settings.watermark}
                      </span>
                    </div>
                  )}

                  {/* Đầu trang (Header) & Số trang đầu trang */}
                  {(settings.header || settings.pageNumber === "top-right") && (
                    <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-1 text-[10pt] text-slate-500">
                      <span>{settings.header}</span>
                      {settings.pageNumber === "top-right" && <span>Trang 1</span>}
                    </div>
                  )}

                  {/* Vùng lề trái chọn cả dòng/đoạn chuẩn Microsoft Word (mũi tên nghiêng phải) */}
                  <div
                    aria-hidden="true"
                    onMouseDown={handleLeftMarginClick}
                    title={
                      lang === "vi"
                        ? "Bấm để bôi đen cả dòng/đoạn (bấm 3 lần chọn tất cả)"
                        : "Click to select line/paragraph (triple-click to select all)"
                    }
                    style={{
                      width: `${Math.max(18, settings.page.margin.left)}mm`,
                      cursor:
                        "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24'%3E%3Cpath fill='%231e293b' stroke='%23ffffff' stroke-width='1.5' d='M19 4L6 10.5l5.5 2L14 18z'/%3E%3C/svg%3E\") 16 4, pointer",
                    }}
                    className="absolute bottom-0 left-0 top-0 z-10 select-none"
                  />

                  {/* Nội dung trình soạn thảo TipTap */}
                  <div
                    ref={editorWrapRef}
                    style={{
                      columnCount: settings.page.columns,
                      columnGap: settings.page.columns > 1 ? "12mm" : undefined,
                    }}
                    spellCheck={ui.spellcheck}
                    className={styles.wordEditor}
                  >
                    <EditorContent editor={editor} />
                  </div>

                  {/* Overlay chọn bảng chuẩn Word 2024 (nút 4 chiều chọn bảng, chọn cột, chọn hàng, góc trái dưới chọn ô) */}
                  <TableSelectionOverlay
                    editor={editor}
                    pageRef={pageRef}
                    editorWrapRef={editorWrapRef}
                  />

                  {/* Chân trang (Footer) & Số trang cuối trang */}
                  {(settings.footer ||
                    settings.pageNumber === "bottom-center" ||
                    settings.pageNumber === "bottom-right") && (
                    <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-1 text-[10pt] text-slate-500">
                      <span>{settings.footer}</span>
                      {settings.pageNumber === "bottom-center" && (
                        <span className="mx-auto">Trang 1</span>
                      )}
                      {settings.pageNumber === "bottom-right" && <span>Trang 1</span>}
                    </div>
                  )}
                </div>
              </div>
            </main>

            {ui.aiOpen && !ui.focusMode && (
              <WordAiCopilot
                editor={editor}
                docTitle={current?.title ?? "Tài liệu"}
                onClose={() => setUi((u) => ({ ...u, aiOpen: false }))}
              />
            )}
          </div>

          {/* Thanh trạng thái (Status bar) */}
          <footer className="flex h-[26px] shrink-0 items-center justify-between border-t border-[#e0e0e0] bg-[#f3f2f1] px-4 text-xs text-[#555]">
            <div className="flex items-center gap-4">
              <span>
                {settings.page.size} · {settings.page.landscape ? t.landscape : t.portrait}
              </span>
              <span>
                {stats.words} {t.words}
              </span>
              <span className="hidden sm:inline">
                {stats.chars} {t.chars}
              </span>
              <button
                type="button"
                onClick={() => setUi((u) => ({ ...u, spellcheck: !u.spellcheck }))}
                className="flex items-center gap-1 hover:text-[#185abd]"
              >
                <span
                  className={
                    "h-2 w-2 rounded-full " +
                    (ui.spellcheck ? "bg-emerald-500" : "bg-slate-400")
                  }
                />
                {ui.spellcheck ? t.spellOn : t.spellOff}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setUi((u) => ({ ...u, focusMode: !u.focusMode }))}
                title="Chế độ tập trung (Focus)"
                className={
                  "rounded p-1 hover:bg-slate-200 " +
                  (ui.focusMode ? "bg-slate-200 text-[#185abd]" : "")
                }
              >
                <Focus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setUi((u) => ({ ...u, viewMode: "read" }))}
                title="Chế độ đọc (Read Mode)"
                className={
                  "rounded p-1 hover:bg-slate-200 " +
                  (viewMode === "read" ? "bg-slate-200 text-[#185abd]" : "")
                }
              >
                <BookOpen className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setUi((u) => ({ ...u, viewMode: "print" }))}
                title="Bố cục in (Print Layout)"
                className={
                  "rounded p-1 hover:bg-slate-200 " +
                  (viewMode === "print" ? "bg-slate-200 text-[#185abd]" : "")
                }
              >
                <Printer className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setUi((u) => ({ ...u, viewMode: "web" }))}
                title="Bố cục Web (Web Layout)"
                className={
                  "rounded p-1 hover:bg-slate-200 " +
                  (viewMode === "web" ? "bg-slate-200 text-[#185abd]" : "")
                }
              >
                <Globe className="h-3.5 w-3.5" />
              </button>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setUi((u) => ({ ...u, zoom: Math.max(50, (u.zoom ?? 100) - 10) }))
                  }
                  title="Thu nhỏ"
                  className="rounded p-1 hover:bg-slate-200"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <input
                  aria-label="Zoom"
                  type="range"
                  min={50}
                  max={250}
                  step={5}
                  value={zoom}
                  onChange={(e) => setUi((u) => ({ ...u, zoom: Number(e.target.value) }))}
                  className="w-20"
                />
                <button
                  type="button"
                  onClick={() =>
                    setUi((u) => ({ ...u, zoom: Math.min(250, (u.zoom ?? 100) + 10) }))
                  }
                  title="Phóng to"
                  className="rounded p-1 hover:bg-slate-200"
                >
                  <Plus className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setUi((u) => ({ ...u, zoom: 100 }))}
                  title="Đặt lại 100%"
                  className="w-10 text-right tabular-nums hover:text-[#185abd]"
                >
                  {zoom}%
                </button>
              </div>
            </div>
          </footer>
        </>
      )}

      {findOpen && <FindBar editor={editor} onClose={() => setFindOpen(false)} />}

      {current && showMerge && (
        <MailMerge
          doc={{ ...current, json, sources, recipients: current.recipients }}
          editor={editor}
          onClose={() => setShowMerge(false)}
          onDocChanged={(d) => {
            setCurrent(d);
          }}
        />
      )}

      {current && showCitations && (
        <Citations
          sources={sources}
          onSourcesChange={setSources}
          citationStyle={settings.citationStyle}
          editor={editor}
          onClose={() => setShowCitations(false)}
        />
      )}

      {showShortcuts && (
        <WdModal
          title="Phím tắt chuẩn Microsoft Word 2024"
          onClose={() => setShowShortcuts(false)}
          footer={
            <WdButton primary onClick={() => setShowShortcuts(false)}>
              Đóng
            </WdButton>
          }
        >
          <div className="space-y-2">
            {SHORTCUTS.map((s) => (
              <div
                key={s.keys}
                className="flex items-center justify-between border-b border-slate-100 pb-1.5 text-xs"
              >
                <span className="text-slate-700">{s.desc}</span>
                <kbd className="rounded border border-slate-300 bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-800">
                  {s.keys}
                </kbd>
              </div>
            ))}
          </div>
        </WdModal>
      )}

      {showHistory && (
        <WdModal
          title={lang === "vi" ? "Lịch sử phiên bản" : "Version History"}
          onClose={() => setShowHistory(false)}
          width={520}
          footer={
            <WdButton primary onClick={() => setShowHistory(false)}>
              {lang === "vi" ? "Đóng" : "Close"}
            </WdButton>
          }
        >
          {versions.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">
              {lang === "vi"
                ? "Chưa có mốc phiên bản nào. Hãy bấm Lưu (Ctrl+S) để tạo mốc lưu trữ."
                : "No saved versions yet. Press Save (Ctrl+S) to create a snapshot."}
            </p>
          ) : (
            <div className="space-y-2">
              {versions.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-slate-800">
                      {new Date(v.createdAt).toLocaleString("vi-VN")}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {v.note} · {v.words} {t.words}
                    </div>
                  </div>
                  <WdButton onClick={() => handleRestoreVersion(v)}>
                    {lang === "vi" ? "Khôi phục" : "Restore"}
                  </WdButton>
                </div>
              ))}
            </div>
          )}
        </WdModal>
      )}

      {embedModalOpen && (
        <WdModal
          title={lang === "vi" ? "Nhúng tài liệu WordDocs 365" : "Embed this document"}
          onClose={() => setEmbedModalOpen(false)}
          width={520}
          footer={
            <>
              <WdButton
                primary
                onClick={() => {
                  const code = `<iframe src="https://lms.d10hub.io.vn/worddocs?embed=1" width="100%" height="720" frameborder="0"></iframe>`;
                  navigator.clipboard?.writeText(code).catch(() => undefined);
                  setEmbedModalOpen(false);
                }}
              >
                {lang === "vi" ? "Sao chép mã nhúng" : "Copy embed code"}
              </WdButton>
              <WdButton onClick={() => setEmbedModalOpen(false)}>
                {lang === "vi" ? "Đóng" : "Close"}
              </WdButton>
            </>
          }
        >
          <p className="mb-2 text-xs text-slate-600">
            {lang === "vi"
              ? "Dán đoạn mã HTML sau vào trang web, blog hoặc hệ thống LMS để nhúng trình soạn thảo WordDocs 365:"
              : "Paste this HTML snippet into your website or LMS to embed WordDocs 365:"}
          </p>
          <pre className="overflow-x-auto rounded border border-slate-200 bg-slate-900 p-3 text-[11px] text-emerald-300">
            {`<iframe src="https://lms.d10hub.io.vn/worddocs?embed=1" width="100%" height="720" frameborder="0"></iframe>`}
          </pre>
        </WdModal>
      )}

      {showCompare && (
        <CompareModal
          currentDocId={current?.id ?? ""}
          currentText={editor?.getText() ?? ""}
          onInsertHtml={(html) =>
            editor?.chain().focus().insertContent(html).run()
          }
          onClose={() => setShowCompare(false)}
        />
      )}

      {showMacro && (
        <MacroModal
          editor={editor}
          settings={settings}
          updateSettings={updateSettings}
          onClose={() => setShowMacro(false)}
        />
      )}
    </div>
  );
}
