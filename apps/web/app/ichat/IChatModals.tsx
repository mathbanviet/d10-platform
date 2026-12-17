"use client";

import { useState, useRef, useEffect } from "react";
import {
  BookOpen,
  Check,
  Code2,
  Download,
  Eraser,
  ExternalLink,
  FileText,
  FolderOpen,
  HardDrive,
  Link2,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import type { IChatAttachment } from "./ichatAttachment";
import type {
  CanvasDocument,
  LibraryItem,
  NotebookItem,
  PersonalMemory,
} from "./ichatWorkspaceTypes";

/* -------------------------------------------------------------------------- */
/* 1. SKETCH MODAL — VẼ PHÁC THẢO HÌNH HỌC / ĐỒ THỊ / SƠ ĐỒ RỒI ĐÍNH KÈM      */
/* -------------------------------------------------------------------------- */
export function SketchModal({
  open,
  onClose,
  onAttachSketch,
}: {
  open: boolean;
  onClose: () => void;
  onAttachSketch: (att: IChatAttachment) => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const [color, setColor] = useState("#0f172a");
  const [brushSize, setBrushSize] = useState(3);
  const [isEraser, setIsEraser] = useState(false);
  const [showGrid, setShowGrid] = useState(true);

  const resetCanvas = (withGrid: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (withGrid) {
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1;
      for (let x = 24; x < canvas.width; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
      }
      for (let y = 24; y < canvas.height; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }
    }
  };

  useEffect(() => {
    if (open) {
      resetCanvas(showGrid);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getPoint(e);
    lastPosRef.current = pt;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = isEraser ? "#ffffff" : color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, (isEraser ? brushSize * 3 : brushSize) / 2, 0, Math.PI * 2);
    ctx.fill();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    const prev = lastPosRef.current;
    if (!ctx || !prev) return;
    const pt = getPoint(e);
    ctx.strokeStyle = isEraser ? "#ffffff" : color;
    ctx.lineWidth = isEraser ? brushSize * 4 : brushSize;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPosRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPosRef.current = null;
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    const base64 = dataUrl.split(",")[1] || "";
    onAttachSketch({
      id: `sketch-${Date.now()}`,
      kind: "image",
      name: `phac-thao-${new Date().toLocaleTimeString("vi-VN").replace(/:/g, "")}.jpg`,
      mimeType: "image/jpeg",
      sizeBytes: Math.round((base64.length * 3) / 4),
      base64,
      previewUrl: dataUrl,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Pencil className="w-4 h-4 text-emerald-600" />
            <h3 className="font-bold text-sm text-slate-900">
              Vẽ phác thảo (Sketch) — Vẽ hình học, đồ thị, sơ đồ gửi AI
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2.5 bg-white border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {["#0f172a", "#0072bc", "#dc2626", "#16a34a", "#7c3aed", "#ea580c"].map(
              (c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    setColor(c);
                    setIsEraser(false);
                  }}
                  style={{ backgroundColor: c }}
                  className={
                    "w-6 h-6 rounded-full border-2 transition cursor-pointer " +
                    (!isEraser && color === c
                      ? "border-slate-900 scale-110"
                      : "border-white shadow-xs")
                  }
                />
              )
            )}
            <button
              type="button"
              onClick={() => setIsEraser((v) => !v)}
              className={
                "ml-2 inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold border cursor-pointer " +
                (isEraser
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50 text-slate-700 border-slate-200")
              }
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Tẩy</span>
            </button>
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-600">
            <label className="flex items-center gap-1.5">
              <span>Nét:</span>
              <input
                type="range"
                min={1}
                max={10}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-20 accent-[#0072bc]"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                const next = !showGrid;
                setShowGrid(next);
                resetCanvas(next);
              }}
              className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-100 cursor-pointer"
            >
              {showGrid ? "Tắt ô ly" : "Bật ô ly"}
            </button>
            <button
              type="button"
              onClick={() => resetCanvas(showGrid)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Xóa bảng</span>
            </button>
          </div>
        </div>

        <div className="p-3 bg-slate-100">
          <canvas
            ref={canvasRef}
            width={760}
            height={420}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="w-full h-[320px] sm:h-[360px] bg-white rounded-xl border border-slate-200 shadow-inner touch-none cursor-crosshair"
          />
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#0072bc] hover:bg-[#005896] text-white shadow-xs cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Đính kèm hình vẽ vào iChat</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. CODE IMPORT MODAL — NHẬP MÃ NGUỒN / LATEX / SQL NHANH                   */
/* -------------------------------------------------------------------------- */
export function CodeImportModal({
  open,
  onClose,
  onAttachCode,
}: {
  open: boolean;
  onClose: () => void;
  onAttachCode: (att: IChatAttachment) => void;
}) {
  const [fileName, setFileName] = useState("bai-tap.py");
  const [lang, setLang] = useState("python");
  const [code, setCode] = useState("");

  if (!open) return null;

  const handleAttach = () => {
    const trimmed = code.trim();
    if (!trimmed) return;
    const safeFile = fileName.trim() || `code.${lang}`;
    const wrapped = `[Ngôn ngữ: ${lang}]\n${trimmed}`;
    onAttachCode({
      id: `code-${Date.now()}`,
      kind: "text",
      name: safeFile,
      mimeType: "text/plain",
      sizeBytes: new Blob([wrapped]).size,
      textContent: wrapped,
    });
    setCode("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code2 className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-sm text-slate-900">
              Nhập mã nguồn (Python, JS/TS, HTML, SQL, C++, LaTeX)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Tên tệp
              </label>
              <input
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono focus:outline-none focus:border-[#0072bc]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Ngôn ngữ
              </label>
              <select
                value={lang}
                onChange={(e) => {
                  const next = e.target.value;
                  setLang(next);
                  const extMap: Record<string, string> = {
                    python: "py",
                    javascript: "js",
                    typescript: "ts",
                    html: "html",
                    sql: "sql",
                    cpp: "cpp",
                    latex: "tex",
                  };
                  setFileName(`doan-ma.${extMap[next] || "txt"}`);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#0072bc]"
              >
                <option value="python">Python (.py)</option>
                <option value="javascript">JavaScript (.js)</option>
                <option value="typescript">TypeScript (.ts)</option>
                <option value="html">HTML / CSS (.html)</option>
                <option value="sql">SQL (.sql)</option>
                <option value="cpp">C / C++ (.cpp)</option>
                <option value="latex">LaTeX (.tex)</option>
              </select>
            </div>
          </div>

          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            rows={11}
            placeholder="Dán đoạn mã cần AI giải thích, tìm lỗi bug, tối ưu hoặc chuyển đổi..."
            className="w-full rounded-xl border border-slate-300 bg-slate-950 text-emerald-300 font-mono text-xs p-3 focus:outline-none focus:border-[#0072bc]"
          />
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="button"
            disabled={!code.trim()}
            onClick={handleAttach}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white cursor-pointer"
          >
            Đính kèm mã nguồn
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. KHO TRI THỨC & GOOGLE DRIVE PICKER MODAL                                */
/* -------------------------------------------------------------------------- */
interface KnowledgeNodeSearchItem {
  id?: string;
  slug?: string;
  title?: string;
  subject?: string;
  grade?: string;
  summary?: string;
  keyFormulas?: string[];
}

export function DriveKnowledgeModal({
  open,
  onClose,
  onAttachItem,
}: {
  open: boolean;
  onClose: () => void;
  onAttachItem: (att: IChatAttachment) => void;
}) {
  const [tab, setTab] = useState<"knowledge" | "drive">("knowledge");
  const [search, setSearch] = useState("");
  const [nodes, setNodes] = useState<KnowledgeNodeSearchItem[]>([]);
  const [loadingNodes, setLoadingNodes] = useState(false);
  const [driveUrl, setDriveUrl] = useState("");
  const [driveNote, setDriveNote] = useState("");

  useEffect(() => {
    if (!open || tab !== "knowledge") return;
    let cancelled = false;
    const run = async () => {
      setLoadingNodes(true);
      try {
        const res = await fetch(
          `/api/knowledge?q=${encodeURIComponent(search.trim())}`
        );
        const data = (await res.json()) as {
          nodes?: KnowledgeNodeSearchItem[];
          items?: KnowledgeNodeSearchItem[];
        };
        if (!cancelled) {
          setNodes(data.nodes || data.items || []);
        }
      } catch {
        if (!cancelled) setNodes([]);
      } finally {
        if (!cancelled) setLoadingNodes(false);
      }
    };
    const timer = setTimeout(() => {
      void run();
    }, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, tab, search]);

  if (!open) return null;

  const handlePickNode = (node: KnowledgeNodeSearchItem) => {
    const title = node.title || "Bài học SGK KNTT";
    const body = [
      `Bài học Kho Tri Thức SGK Kết nối tri thức: ${title}`,
      node.subject || node.grade ? `Môn/Khối: ${node.subject || ""} ${node.grade || ""}` : "",
      node.summary ? `Tóm tắt trọng tâm: ${node.summary}` : "",
      Array.isArray(node.keyFormulas) && node.keyFormulas.length > 0
        ? `Công thức chính:\n- ${node.keyFormulas.join("\n- ")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");

    onAttachItem({
      id: `knode-${Date.now()}`,
      kind: "text",
      name: `SGK: ${title.slice(0, 40)}.txt`,
      mimeType: "text/plain",
      sizeBytes: new Blob([body]).size,
      textContent: body,
    });
    onClose();
  };

  const handleAttachDriveLink = () => {
    const url = driveUrl.trim();
    if (!url && !driveNote.trim()) return;
    const content = [
      url ? `Liên kết tài liệu Google Drive / Web: ${url}` : "",
      driveNote.trim() ? `Nội dung / Ghi chú trích dẫn:\n${driveNote.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");
    onAttachItem({
      id: `drive-${Date.now()}`,
      kind: "text",
      name: url ? "Lien-ket-Drive.txt" : "Tai-lieu-dan.txt",
      mimeType: "text/plain",
      sizeBytes: new Blob([content]).size,
      textContent: content,
    });
    setDriveUrl("");
    setDriveNote("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-[#0072bc]" />
            <h3 className="font-bold text-sm text-slate-900">
              Thêm tài liệu từ Kho Tri Thức SGK & Google Drive
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 pt-3 flex gap-2 border-b border-slate-100 pb-2.5">
          <button
            type="button"
            onClick={() => setTab("knowledge")}
            className={
              "px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer " +
              (tab === "knowledge"
                ? "bg-[#0072bc] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200")
            }
          >
            Kho Tri Thức SGK KNTT (Lớp 6–12)
          </button>
          <button
            type="button"
            onClick={() => setTab("drive")}
            className={
              "px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer " +
              (tab === "drive"
                ? "bg-[#0072bc] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200")
            }
          >
            Dán link Google Drive / Văn bản
          </button>
        </div>

        {tab === "knowledge" ? (
          <div className="p-4 space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm bài học (VD: Viète, đạo hàm, oxi hóa khử, điện trường, Ngữ văn)..."
                className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#0072bc]"
              />
            </div>

            <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
              {loadingNodes ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  Đang nạp danh mục Kho Tri Thức...
                </p>
              ) : nodes.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">
                  Không tìm thấy bài học phù hợp — thử từ khóa khác nhé.
                </p>
              ) : (
                nodes.slice(0, 20).map((node, i) => (
                  <button
                    key={node.id || node.slug || i}
                    type="button"
                    onClick={() => handlePickNode(node)}
                    className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-[#0072bc] hover:bg-sky-50/60 transition cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-slate-900">
                        {node.title}
                      </span>
                      <span className="text-[10px] font-bold bg-sky-100 text-[#005896] px-2 py-0.5 rounded-full shrink-0">
                        {node.subject} {node.grade}
                      </span>
                    </div>
                    {node.summary && (
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">
                        {node.summary}
                      </p>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                <Link2 className="w-3.5 h-3.5 text-[#0072bc]" />
                <span>Liên kết Google Drive / Tài liệu công khai</span>
              </label>
              <input
                type="url"
                value={driveUrl}
                onChange={(e) => setDriveUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:border-[#0072bc]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Hoặc dán nhanh nội dung từ Google Docs / Drive để AI đọc chính xác 100%
              </label>
              <textarea
                rows={6}
                value={driveNote}
                onChange={(e) => setDriveNote(e.target.value)}
                placeholder="Dán đoạn văn bản, đề bài hoặc ghi chú từ Google Drive vào đây..."
                className="w-full rounded-xl border border-slate-300 p-3 text-xs focus:outline-none focus:border-[#0072bc]"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                disabled={!driveUrl.trim() && !driveNote.trim()}
                onClick={handleAttachDriveLink}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0072bc] hover:bg-[#005896] disabled:opacity-50 text-white cursor-pointer"
              >
                Đính kèm vào cuộc trò chuyện
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. NOTEBOOKS MODAL — SỔ GHI CHÚ (GEMINI NOTEBOOKS / CHATGPT PROJECTS)     */
/* -------------------------------------------------------------------------- */
export function NotebooksModal({
  open,
  onClose,
  notebooks,
  onSaveNotebooks,
  onAttachNotebook,
}: {
  open: boolean;
  onClose: () => void;
  notebooks: NotebookItem[];
  onSaveNotebooks: (next: NotebookItem[]) => void;
  onAttachNotebook: (nb: NotebookItem) => void;
}) {
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("Toán học");
  const [content, setContent] = useState("");

  if (!open) return null;

  const handleCreate = () => {
    if (!title.trim() || !content.trim()) return;
    const item: NotebookItem = {
      id: `nb-${Date.now()}`,
      title: title.trim(),
      subject,
      content: content.trim(),
      updatedAt: Date.now(),
    };
    onSaveNotebooks([item, ...notebooks]);
    setTitle("");
    setContent("");
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-600" />
            <h3 className="font-bold text-sm text-slate-900">
              Sổ ghi chú cá nhân (Notebooks)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[75vh] overflow-y-auto">
          {/* Tạo mới */}
          <div className="space-y-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-[#0072bc]" />
              <span>Tạo sổ ghi chú mới</span>
            </p>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Tên sổ ghi chú (VD: Công thức Hóa 12)..."
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#0072bc]"
            />
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Môn học / Chủ đề"
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#0072bc]"
            />
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Ghi chú kiến thức, dàn ý hoặc yêu cầu dự án cần AI bám sát..."
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs focus:outline-none focus:border-[#0072bc]"
            />
            <button
              type="button"
              disabled={!title.trim() || !content.trim()}
              onClick={handleCreate}
              className="w-full py-2 rounded-lg text-xs font-bold bg-[#0072bc] hover:bg-[#005896] disabled:opacity-50 text-white cursor-pointer"
            >
              Lưu sổ ghi chú
            </button>
          </div>

          {/* Danh sách đã lưu */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-700">
              Danh sách sổ ghi chú ({notebooks.length})
            </p>
            {notebooks.map((nb) => (
              <div
                key={nb.id}
                className="p-3 rounded-xl border border-slate-200 bg-white space-y-1.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-slate-900">{nb.title}</p>
                    <p className="text-[10px] text-amber-700 font-semibold">
                      {nb.subject}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSaveNotebooks(notebooks.filter((x) => x.id !== nb.id))
                    }
                    className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                    title="Xóa sổ ghi chú"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-3 whitespace-pre-wrap">
                  {nb.content}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onAttachNotebook(nb);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0072bc] hover:underline cursor-pointer"
                >
                  <FileText className="w-3 h-3" />
                  <span>Đính kèm vào cuộc trò chuyện</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. MEMORY MODAL — TRÍ THÔNG MINH CÁ NHÂN (LABS)                            */
/* -------------------------------------------------------------------------- */
export function PersonalMemoryModal({
  open,
  onClose,
  memory,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  memory: PersonalMemory;
  onSave: (next: PersonalMemory) => void;
}) {
  const [enabled, setEnabled] = useState(memory.enabled);
  const [profile, setProfile] = useState(memory.profile);
  const [style, setStyle] = useState(memory.style);

  useEffect(() => {
    if (open) {
      setEnabled(memory.enabled);
      setProfile(memory.profile);
      setStyle(memory.style);
    }
  }, [open, memory]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-teal-600" />
            <h3 className="font-bold text-sm text-slate-900">
              Trí thông minh cá nhân (Labs)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          <label className="flex items-center justify-between p-3 rounded-xl bg-sky-50 border border-sky-200 cursor-pointer">
            <div>
              <p className="font-bold text-slate-900">
                Kích hoạt Trí thông minh cá nhân
              </p>
              <p className="text-[11px] text-slate-600">
                iChat tự ghi nhớ mục tiêu & phong cách học của bạn qua mọi hội thoại
              </p>
            </div>
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-4 h-4 accent-[#0072bc]"
            />
          </label>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Giới thiệu bản thân & mục tiêu học tập
            </label>
            <textarea
              rows={3}
              value={profile}
              onChange={(e) => setProfile(e.target.value)}
              placeholder="VD: Em học lớp 9, đang ôn thi vào lớp 10 chuyên Toán, cần luyện hình học đường tròn..."
              className="w-full rounded-xl border border-slate-300 p-2.5 focus:outline-none focus:border-[#0072bc]"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Phong cách phản hồi bạn thích
            </label>
            <textarea
              rows={3}
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              placeholder="VD: Giải ngắn gọn từng bước, bôi đậm công thức, luôn kèm 1 bài tập tương tự để tự luyện..."
              className="w-full rounded-xl border border-slate-300 p-2.5 focus:outline-none focus:border-[#0072bc]"
            />
          </div>
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200 cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={() => {
              onSave({ enabled, profile, style });
              onClose();
            }}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-[#0072bc] hover:bg-[#005896] text-white cursor-pointer"
          >
            Lưu hồ sơ cá nhân
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. LIBRARY MODAL — THƯ VIỆN ẢNH AI, PHÁC THẢO & TÀI LIỆU CANVAS            */
/* -------------------------------------------------------------------------- */
export function LibraryModal({
  open,
  onClose,
  items,
  onDeleteItem,
  onOpenCanvasDoc,
}: {
  open: boolean;
  onClose: () => void;
  items: LibraryItem[];
  onDeleteItem: (id: string) => void;
  onOpenCanvasDoc: (doc: CanvasDocument) => void;
}) {
  const [filter, setFilter] = useState<"all" | "image" | "canvas">("all");
  if (!open) return null;

  const shown = items.filter((it) => {
    if (filter === "all") return true;
    if (filter === "image") return it.kind === "image" || it.kind === "sketch";
    return it.kind === "canvas" || it.kind === "document";
  });

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FolderOpen className="w-4 h-4 text-[#0072bc]" />
            <h3 className="font-bold text-sm text-slate-900">
              Thư viện iChat ({items.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2.5 border-b border-slate-100 flex items-center gap-2">
          {(
            [
              ["all", "Tất cả"],
              ["image", "Hình ảnh & Phác thảo"],
              ["canvas", "Tài liệu Canvas"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={
                "px-3 py-1 rounded-full text-xs font-semibold cursor-pointer " +
                (filter === id
                  ? "bg-[#0072bc] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200")
              }
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-4 max-h-[68vh] overflow-y-auto">
          {shown.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-10">
              Thư viện chưa có mục nào. Khi bạn tạo ảnh AI, vẽ phác thảo hoặc tạo tài liệu Canvas, sản phẩm sẽ tự lưu tại đây!
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
              {shown.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 flex flex-col"
                >
                  {item.previewUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={item.previewUrl}
                      alt={item.title}
                      className="h-36 w-full object-cover bg-slate-200"
                    />
                  ) : (
                    <div className="h-24 p-3 bg-white text-[11px] text-slate-500 overflow-hidden whitespace-pre-wrap">
                      {item.content?.slice(0, 180) || "Tài liệu đã lưu"}
                    </div>
                  )}
                  <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                    <p className="text-xs font-bold text-slate-800 line-clamp-2">
                      {item.title}
                    </p>
                    <div className="flex items-center justify-between gap-1">
                      {item.previewUrl ? (
                        <a
                          href={item.previewUrl}
                          download={`${item.title.slice(0, 24)}.webp`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0072bc] hover:underline"
                        >
                          <Download className="w-3 h-3" />
                          <span>Tải về</span>
                        </a>
                      ) : item.content ? (
                        <button
                          type="button"
                          onClick={() => {
                            onOpenCanvasDoc({
                              id: item.id,
                              title: item.title,
                              kind: item.docKind || "markdown",
                              content: item.content || "",
                              updatedAt: item.createdAt,
                            });
                            onClose();
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0072bc] hover:underline cursor-pointer"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Mở Canvas</span>
                        </button>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        title="Xóa khỏi thư viện"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
