"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Circle,
  Copy,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  FolderOpen,
  Grid,
  ImagePlus,
  Layers,
  LayoutTemplate,
  Lock,
  Minus,
  MousePointer2,
  Paintbrush,
  Redo2,
  RotateCw,
  Save,
  Sparkles,
  Square,
  Star,
  Trash2,
  Triangle,
  Type,
  Undo2,
  Unlock,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  ARTBOARD_PRESETS,
  BLEND_MODE_OPTIONS,
  COLOR_SWATCHES,
  createLayerId,
  createTemplateDoc,
  exportStudioFile,
  FONT_FAMILIES,
  GRADIENT_PRESETS,
  LUT_PRESETS,
  removeBackgroundOneClick,
  renderDocToCanvas,
  TEXT_GRAPHIC_STYLES,
  type BlendMode,
  type ImageLayer,
  type PathLayer,
  type ShapeKind,
  type ShapeLayer,
  type StudioDoc,
  type StudioLayer,
  type TextLayer,
} from "./studioEngine";

type StudioMode = "internal" | "photopea";
type ActiveTool = "select" | "brush";

const PHOTOPEA_EMBED_URL =
  "https://www.photopea.com#" +
  encodeURIComponent(
    JSON.stringify({
      environment: {
        lang: "vi",
        theme: 2,
      },
    })
  );

export default function HuyPhotosopApp() {
  const [studioMode, setStudioMode] = useState<StudioMode>("internal");
  const [doc, setDoc] = useState<StudioDoc>(() =>
    createTemplateDoc("course-cover")
  );
  const [historyPast, setHistoryPast] = useState<StudioDoc[]>([]);
  const [historyFuture, setHistoryFuture] = useState<StudioDoc[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeTool, setActiveTool] = useState<ActiveTool>("select");
  const [brushColor, setBrushColor] = useState("#facc15");
  const [brushSize, setBrushSize] = useState(8);
  const [zoom, setZoom] = useState(0.65);
  const [showGrid, setShowGrid] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [statusMsg, setStatusMsg] = useState(
    "huy-Photosop sẵn sàng • Chọn lớp để chỉnh hoặc kéo trực tiếp trên trang"
  );
  const [removingBg, setRemovingBg] = useState(false);
  const [photopeaReady, setPhotopeaReady] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const projectInputRef = useRef<HTMLInputElement | null>(null);
  const photopeaIframeRef = useRef<HTMLIFrameElement | null>(null);

  const dragRef = useRef<{
    mode: "move" | "resize-se" | "rotate" | "brush";
    layerId?: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    origRot: number;
    brushPoints?: { x: number; y: number }[];
  } | null>(null);

  const flashStatus = useCallback((msg: string) => {
    setStatusMsg(msg);
  }, []);

  const commitDoc = useCallback((updater: (prev: StudioDoc) => StudioDoc) => {
    setDoc((prev) => {
      const next = updater(prev);
      setHistoryPast((p) => [...p.slice(-24), prev]);
      setHistoryFuture([]);
      return next;
    });
  }, []);

  const updateSelectedLayer = useCallback(
    (patch: Partial<StudioLayer>, recordHistory = true) => {
      if (!selectedId) return;
      const apply = (prev: StudioDoc): StudioDoc => ({
        ...prev,
        layers: prev.layers.map((l) =>
          l.id === selectedId ? ({ ...l, ...patch } as StudioLayer) : l
        ),
      });
      if (recordHistory) {
        commitDoc(apply);
      } else {
        setDoc(apply);
      }
    },
    [selectedId, commitDoc]
  );

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      if (!previous) return past;
      setDoc((curr) => {
        setHistoryFuture((fut) => [curr, ...fut.slice(0, 24)]);
        return previous;
      });
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistoryFuture((fut) => {
      if (fut.length === 0) return fut;
      const next = fut[0];
      if (!next) return fut;
      setDoc((curr) => {
        setHistoryPast((past) => [...past.slice(-24), curr]);
        return next;
      });
      return fut.slice(1);
    });
  }, []);

  const selectedLayer =
    doc.layers.find((l) => l.id === selectedId) ?? null;

  // Tự vừa khung nhìn lần đầu mở hoặc khi đổi khổ Artboard
  const fitZoomToViewport = useCallback(
    (w = doc.width, h = doc.height) => {
      const vp = viewportRef.current;
      if (!vp) return;
      const availW = Math.max(320, vp.clientWidth - 72);
      const availH = Math.max(240, vp.clientHeight - 72);
      const fit = Math.min(availW / w, availH / h, 1);
      setZoom(Math.max(0.25, Math.round(fit * 100) / 100));
    },
    [doc.width, doc.height]
  );

  useEffect(() => {
    fitZoomToViewport(doc.width, doc.height);
  }, [doc.width, doc.height, fitZoomToViewport]);

  // Render Artboard lên Canvas mỗi khi doc thay đổi
  useEffect(() => {
    if (studioMode !== "internal") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let cancelled = false;
    void renderDocToCanvas(ctx, doc, { drawCheckerIfTransparent: true }).then(
      () => {
        if (cancelled) return;
      }
    );
    return () => {
      cancelled = true;
    };
  }, [doc, studioMode]);

  // Lắng nghe Photopea postMessage khi mở tab Pro .PSD/.AI
  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data === "done") {
        setPhotopeaReady(true);
      }
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  // Phím tắt chuẩn Photoshop (Ctrl+Z, Ctrl+Y, Ctrl+D, Delete, V, B, T)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (studioMode !== "internal") return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "d" &&
        selectedLayer
      ) {
        e.preventDefault();
        const cloned: StudioLayer = {
          ...selectedLayer,
          id: createLayerId("copy"),
          name: `${selectedLayer.name} (bản sao)`,
          x: selectedLayer.x + 24,
          y: selectedLayer.y + 24,
        };
        commitDoc((prev) => ({
          ...prev,
          layers: [...prev.layers, cloned],
        }));
        setSelectedId(cloned.id);
      } else if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedLayer &&
        !selectedLayer.locked
      ) {
        e.preventDefault();
        commitDoc((prev) => ({
          ...prev,
          layers: prev.layers.filter((l) => l.id !== selectedLayer.id),
        }));
        setSelectedId(null);
      } else if (e.key.toLowerCase() === "v") {
        setActiveTool("select");
      } else if (e.key.toLowerCase() === "b") {
        setActiveTool("brush");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [studioMode, selectedLayer, commitDoc, handleUndo, handleRedo]);

  // ==================== THÊM CÁC LOẠI LAYER ====================
  const addShapeLayer = (shape: ShapeKind) => {
    const isLine = shape === "line";
    const isBadge = shape === "badge";
    const w = isLine ? 320 : isBadge ? 260 : 200;
    const h = isLine ? 24 : isBadge ? 72 : 200;
    const layer: ShapeLayer = {
      id: createLayerId("shp"),
      kind: "shape",
      name:
        shape === "rect"
          ? "Hình chữ nhật"
          : shape === "circle"
            ? "Hình tròn"
            : shape === "triangle"
              ? "Tam giác"
              : shape === "star"
                ? "Ngôi sao"
                : shape === "arrow"
                  ? "Mũi tên"
                  : shape === "line"
                    ? "Đường kẻ"
                    : "Nhãn bo tròn",
      visible: true,
      locked: false,
      x: Math.round((doc.width - w) / 2),
      y: Math.round((doc.height - h) / 2),
      w,
      h,
      rotation: 0,
      opacity: 1,
      blendMode: "source-over",
      shape,
      fill: shape === "star" ? "#facc15" : "#0072bc",
      gradientTo: shape === "star" ? "#f97316" : "#38bdf8",
      gradientAngle: 135,
      strokeColor: isLine ? "#facc15" : "#ffffff",
      strokeWidth: isLine ? 6 : 2,
      dashed: false,
      borderRadius: shape === "rect" ? 16 : 0,
      shadowBlur: 10,
    };
    commitDoc((prev) => ({ ...prev, layers: [...prev.layers, layer] }));
    setSelectedId(layer.id);
    setActiveTool("select");
    flashStatus(`Đã thêm lớp Vector: ${layer.name}`);
  };

  const addTextLayer = () => {
    const w = 480;
    const h = 110;
    const layer: TextLayer = {
      id: createLayerId("txt"),
      kind: "text",
      name: "Văn bản nghệ thuật",
      visible: true,
      locked: false,
      x: Math.round((doc.width - w) / 2),
      y: Math.round((doc.height - h) / 2),
      w,
      h,
      rotation: 0,
      opacity: 1,
      blendMode: "source-over",
      text: "Tiêu đề Điểm 10⁺",
      fontSize: 52,
      fontFamily: FONT_FAMILIES[0],
      bold: true,
      italic: false,
      color: "#ffffff",
      align: "center",
      strokeColor: "#0f172a",
      strokeWidth: 2,
      shadowColor: "rgba(0,0,0,0.45)",
      shadowBlur: 12,
      bgColor: "transparent",
      padding: 10,
      borderRadius: 12,
    };
    commitDoc((prev) => ({ ...prev, layers: [...prev.layers, layer] }));
    setSelectedId(layer.id);
    setActiveTool("select");
    flashStatus("Đã thêm lớp Chữ — sửa nội dung ở cột bên phải");
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const dataUrl = reader.result;
      const tmp = new Image();
      tmp.onload = () => {
        const maxW = doc.width * 0.65;
        const maxH = doc.height * 0.65;
        const ratio = Math.min(
          maxW / Math.max(1, tmp.naturalWidth),
          maxH / Math.max(1, tmp.naturalHeight),
          1
        );
        const w = Math.round(tmp.naturalWidth * ratio);
        const h = Math.round(tmp.naturalHeight * ratio);
        const layer: ImageLayer = {
          id: createLayerId("img"),
          kind: "image",
          name: file.name.replace(/\.[^.]+$/, "").slice(0, 26) || "Ảnh tải lên",
          visible: true,
          locked: false,
          x: Math.round((doc.width - w) / 2),
          y: Math.round((doc.height - h) / 2),
          w,
          h,
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          src: dataUrl,
          brightness: 100,
          contrast: 100,
          saturation: 100,
          hue: 0,
          blur: 0,
          lut: "none",
          borderRadius: 0,
          flipX: false,
          flipY: false,
        };
        commitDoc((prev) => ({ ...prev, layers: [...prev.layers, layer] }));
        setSelectedId(layer.id);
        setActiveTool("select");
        flashStatus(`Đã nhập ảnh "${file.name}" — có thể bấm AI Tách nền 1 chạm!`);
      };
      tmp.src = dataUrl;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleOpenProjectJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as StudioDoc;
        if (!parsed?.width || !parsed?.height || !Array.isArray(parsed.layers)) {
          throw new Error("Invalid");
        }
        commitDoc(() => parsed);
        setSelectedId(null);
        flashStatus(`Đã mở dự án "${parsed.title}" (${parsed.layers.length} lớp)`);
      } catch {
        flashStatus("Tệp dự án .huyps.json không hợp lệ.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleAiRemoveBg = async () => {
    if (!selectedLayer || selectedLayer.kind !== "image" || removingBg) return;
    setRemovingBg(true);
    flashStatus("Đang chạy AI tách nền HD trực tiếp trên trình duyệt...");
    const res = await removeBackgroundOneClick(selectedLayer.src);
    setRemovingBg(false);
    if (res.ok && res.dataUrl) {
      updateSelectedLayer({ src: res.dataUrl } as Partial<ImageLayer>, true);
      flashStatus("✨ " + res.message);
    } else {
      flashStatus(res.message);
    }
  };

  const handleSendCurrentDesignToPhotopea = async () => {
    const iframe = photopeaIframeRef.current;
    if (!iframe?.contentWindow) return;
    const canvas = document.createElement("canvas");
    canvas.width = doc.width;
    canvas.height = doc.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    await renderDocToCanvas(ctx, doc);
    canvas.toBlob(async (blob) => {
      if (!blob || !iframe.contentWindow) return;
      const buf = await blob.arrayBuffer();
      iframe.contentWindow.postMessage(buf, "*");
      flashStatus("Đã gửi bản thiết kế hiện tại sang chế độ Pro .PSD (Photopea)!");
    }, "image/png");
  };

  // ==================== TƯƠNG TÁC CHUỘT TRÊN ARTBOARD ====================
  const clientToDocPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left) / zoom,
      y: (clientY - rect.top) / zoom,
    };
  };

  const handleArtboardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeTool === "brush") {
      e.preventDefault();
      const pt = clientToDocPoint(e.clientX, e.clientY);
      const newPath: PathLayer = {
        id: createLayerId("br"),
        kind: "path",
        name: "Nét cọ vẽ",
        visible: true,
        locked: false,
        x: pt.x,
        y: pt.y,
        w: 1,
        h: 1,
        rotation: 0,
        opacity: 1,
        blendMode: "source-over",
        points: [pt],
        strokeColor: brushColor,
        strokeWidth: brushSize,
      };
      commitDoc((prev) => ({ ...prev, layers: [...prev.layers, newPath] }));
      setSelectedId(newPath.id);
      dragRef.current = {
        mode: "brush",
        layerId: newPath.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        origX: pt.x,
        origY: pt.y,
        origW: 1,
        origH: 1,
        origRot: 0,
        brushPoints: [pt],
      };
      return;
    }

    // Bấm vào nền trống -> bỏ chọn
    if (e.target === e.currentTarget) {
      setSelectedId(null);
    }
  };

  const startLayerDrag = (
    e: React.PointerEvent,
    layer: StudioLayer,
    mode: "move" | "resize-se" | "rotate"
  ) => {
    if (activeTool !== "select") return;
    e.stopPropagation();
    e.preventDefault();
    setSelectedId(layer.id);
    if (layer.locked) return;

    setHistoryPast((p) => [...p.slice(-24), doc]);
    setHistoryFuture([]);

    dragRef.current = {
      mode,
      layerId: layer.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: layer.x,
      origY: layer.y,
      origW: layer.w,
      origH: layer.h,
      origRot: layer.rotation,
    };
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag) return;

      if (drag.mode === "brush" && drag.layerId && drag.brushPoints) {
        const pt = clientToDocPoint(e.clientX, e.clientY);
        drag.brushPoints.push(pt);
        const pts = [...drag.brushPoints];
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
        for (const p of pts) {
          if (p.x < minX) minX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x;
          if (p.y > maxY) maxY = p.y;
        }
        setDoc((prev) => ({
          ...prev,
          layers: prev.layers.map((l) =>
            l.id === drag.layerId && l.kind === "path"
              ? {
                  ...l,
                  x: minX,
                  y: minY,
                  w: Math.max(10, maxX - minX),
                  h: Math.max(10, maxY - minY),
                  points: pts,
                }
              : l
          ),
        }));
        return;
      }

      const dx = (e.clientX - drag.startClientX) / zoom;
      const dy = (e.clientY - drag.startClientY) / zoom;

      if (drag.mode === "move" && drag.layerId) {
        let nextX = Math.round(drag.origX + dx);
        let nextY = Math.round(drag.origY + dy);
        // Bắt dính nhẹ vào tâm ngang/dọc trang (Smart Snap)
        const centerX = (doc.width - drag.origW) / 2;
        const centerY = (doc.height - drag.origH) / 2;
        if (Math.abs(nextX - centerX) < 10) nextX = Math.round(centerX);
        if (Math.abs(nextY - centerY) < 10) nextY = Math.round(centerY);

        setDoc((prev) => ({
          ...prev,
          layers: prev.layers.map((l) =>
            l.id === drag.layerId ? { ...l, x: nextX, y: nextY } : l
          ),
        }));
      } else if (drag.mode === "resize-se" && drag.layerId) {
        const nextW = Math.max(24, Math.round(drag.origW + dx));
        const nextH = Math.max(24, Math.round(drag.origH + dy));
        setDoc((prev) => ({
          ...prev,
          layers: prev.layers.map((l) =>
            l.id === drag.layerId ? { ...l, w: nextW, h: nextH } : l
          ),
        }));
      } else if (drag.mode === "rotate" && drag.layerId) {
        const nextRot = Math.round(drag.origRot + dx * 0.7) % 360;
        setDoc((prev) => ({
          ...prev,
          layers: prev.layers.map((l) =>
            l.id === drag.layerId ? { ...l, rotation: nextRot } : l
          ),
        }));
      }
    };

    const onUp = () => {
      dragRef.current = null;
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  });

  const moveLayerOrder = (layerId: string, dir: "up" | "down") => {
    commitDoc((prev) => {
      const idx = prev.layers.findIndex((l) => l.id === layerId);
      if (idx < 0) return prev;
      const target = dir === "up" ? idx + 1 : idx - 1;
      if (target < 0 || target >= prev.layers.length) return prev;
      const copy = [...prev.layers];
      const item = copy[idx];
      const swap = copy[target];
      if (!item || !swap) return prev;
      copy[idx] = swap;
      copy[target] = item;
      return { ...prev, layers: copy };
    });
  };

  return (
    <div className="h-[100dvh] w-screen overflow-hidden bg-[#1e1e1e] text-[#e5e7eb] flex flex-col select-none font-sans">
      {/* ==================== THANH MENU TRÊN CHUẨN ADOBE PHOTOSHOP ==================== */}
      <header className="h-12 bg-[#252526] border-b border-[#3c3c3c] px-3 flex items-center justify-between gap-2 shrink-0 z-30">
        {/* Trái: Về trang chủ + Biểu tượng Ps + huy-Photosop + Chuyển 2 chế độ */}
        <div className="flex items-center gap-2 min-w-0">
          <Link
            href="/apps-new"
            className="w-8 h-8 rounded-lg hover:bg-white/10 text-gray-300 hover:text-white flex items-center justify-center transition shrink-0"
            title="Quay lại Kho Ứng Dụng Điểm 10⁺"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <span className="w-7 h-7 rounded-md bg-[#001e36] border border-[#31a8ff] text-[#31a8ff] font-black text-xs flex items-center justify-center shadow">
              Ps
            </span>
            <span className="font-extrabold text-sm tracking-tight text-white">
              huy-Photosop
            </span>
          </div>

          {/* Bộ chuyển 2 chế độ Lai (Studio nội bộ 0 quảng cáo <-> Pro .PSD/.AI) */}
          <div className="flex items-center bg-[#1a1a1c] p-0.5 rounded-lg border border-[#3c3c3c] ml-1">
            <button
              type="button"
              onClick={() => setStudioMode("internal")}
              className={
                "px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer " +
                (studioMode === "internal"
                  ? "bg-[#31a8ff] text-[#001e36]"
                  : "text-gray-300 hover:text-white")
              }
            >
              Studio Nội bộ
            </button>
            <button
              type="button"
              onClick={() => setStudioMode("photopea")}
              className={
                "px-2.5 py-1 rounded-md text-[11px] font-bold transition cursor-pointer " +
                (studioMode === "photopea"
                  ? "bg-amber-400 text-slate-950"
                  : "text-gray-300 hover:text-white")
              }
              title="Mở & chỉnh sửa chuyên sâu tệp .PSD, .AI, .PDF chuẩn Photoshop"
            >
              Pro .PSD / .AI
            </button>
          </div>
        </div>

        {/* Giữa: Tên tệp + Undo/Redo + Zoom + Lưới */}
        {studioMode === "internal" ? (
          <div className="hidden lg:flex items-center gap-1.5">
            <input
              type="text"
              value={doc.title}
              onChange={(e) =>
                setDoc((prev) => ({ ...prev, title: e.target.value }))
              }
              className="bg-[#1e1e1e] border border-[#3c3c3c] rounded-md px-2.5 py-1 text-xs font-semibold text-white w-52 focus:outline-none focus:border-[#31a8ff]"
              title="Đổi tên tệp thiết kế"
            />
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyPast.length === 0}
              className="p-1.5 rounded-md hover:bg-white/10 disabled:opacity-35 cursor-pointer"
              title="Hoàn tác (Ctrl+Z)"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyFuture.length === 0}
              className="p-1.5 rounded-md hover:bg-white/10 disabled:opacity-35 cursor-pointer"
              title="Làm lại (Ctrl+Y)"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <span className="h-4 w-px bg-[#3c3c3c] mx-0.5" />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.2, +(z - 0.1).toFixed(2)))}
              className="p-1.5 rounded-md hover:bg-white/10 cursor-pointer"
              title="Thu nhỏ"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => fitZoomToViewport()}
              className="px-2 py-1 rounded-md bg-[#1e1e1e] border border-[#3c3c3c] text-[11px] font-bold hover:border-[#31a8ff] cursor-pointer"
              title="Bấm để vừa khít khung nhìn"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, +(z + 0.1).toFixed(2)))}
              className="p-1.5 rounded-md hover:bg-white/10 cursor-pointer"
              title="Phóng to"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setShowGrid((v) => !v)}
              className={
                "p-1.5 rounded-md transition cursor-pointer " +
                (showGrid
                  ? "bg-[#31a8ff]/25 text-[#31a8ff]"
                  : "hover:bg-white/10 text-gray-300")
              }
              title="Bật/tắt lưới căn lề"
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="hidden md:flex items-center gap-2 text-xs text-amber-300 font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              Chế độ Pro đọc/ghi trực tiếp .PSD (Photoshop) · .AI (Illustrator) · .PDF
            </span>
          </div>
        )}

        {/* Phải: Mẫu có sẵn · Mở dự án · Xuất tệp */}
        <div className="flex items-center gap-1.5 shrink-0 relative">
          {studioMode === "internal" ? (
            <>
              <button
                type="button"
                onClick={() => setShowTemplatesModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2d2d30] hover:bg-[#3e3e42] border border-[#454545] px-2.5 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                <LayoutTemplate className="w-3.5 h-3.5 text-[#31a8ff]" />
                <span className="hidden sm:inline">Mẫu sẵn</span>
              </button>

              <button
                type="button"
                onClick={() => projectInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#2d2d30] hover:bg-[#3e3e42] border border-[#454545] px-2.5 py-1.5 text-xs font-bold text-gray-200 cursor-pointer"
                title="Mở tệp dự án .huyps.json"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Mở</span>
              </button>
              <input
                ref={projectInputRef}
                type="file"
                accept=".json,.huyps.json"
                onChange={handleOpenProjectJson}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => setShowExportMenu((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0072bc] hover:bg-[#0284c7] px-3 py-1.5 text-xs font-extrabold text-white shadow cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất tệp</span>
              </button>

              {showExportMenu && (
                <div className="absolute right-0 top-11 w-56 rounded-xl bg-[#252526] border border-[#454545] shadow-2xl py-1.5 text-xs z-50">
                  {[
                    {
                      fmt: "png" as const,
                      label: "Xuất ảnh PNG (Nền trong suốt)",
                    },
                    { fmt: "jpg" as const, label: "Xuất ảnh JPG (Nhẹ cho Web)" },
                    {
                      fmt: "svg" as const,
                      label: "Xuất Vector SVG (Chuẩn Illustrator)",
                    },
                    { fmt: "pdf" as const, label: "Xuất PDF In ấn (Độ nét cao)" },
                    {
                      fmt: "json" as const,
                      label: "Lưu dự án .huyps.json (Giữ Layers)",
                    },
                  ].map((item) => (
                    <button
                      key={item.fmt}
                      type="button"
                      onClick={() => {
                        setShowExportMenu(false);
                        void exportStudioFile(doc, item.fmt).then(() =>
                          flashStatus(`Đã xuất thành công định dạng .${item.fmt.toUpperCase()}!`)
                        );
                      }}
                      className="w-full text-left px-3.5 py-2 hover:bg-[#31a8ff]/20 hover:text-white flex items-center gap-2 cursor-pointer"
                    >
                      {item.fmt === "json" ? (
                        <Save className="w-3.5 h-3.5 text-amber-400" />
                      ) : (
                        <Download className="w-3.5 h-3.5 text-[#31a8ff]" />
                      )}
                      <span>{item.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              disabled={!photopeaReady}
              onClick={() => void handleSendCurrentDesignToPhotopea()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0072bc] hover:bg-[#0284c7] disabled:opacity-50 px-3 py-1.5 text-xs font-bold text-white cursor-pointer"
              title="Đưa ảnh thiết kế từ Studio Nội bộ sang chỉnh tiếp trong Pro .PSD"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Đẩy thiết kế hiện tại sang Pro</span>
            </button>
          )}
        </div>
      </header>

      {/* ==================== THÂN ỨNG DỤNG ==================== */}
      {studioMode === "photopea" ? (
        <div className="flex-1 min-h-0 relative bg-[#1e1e1e]">
          <iframe
            ref={photopeaIframeRef}
            src={PHOTOPEA_EMBED_URL}
            title="huy-Photosop Pro PSD/AI"
            className="w-full h-full border-0"
            allow="clipboard-read; clipboard-write"
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* ==================== 1. THANH CÔNG CỤ TRÁI (TOOLBOX) ==================== */}
          <aside className="w-14 bg-[#252526] border-r border-[#3c3c3c] py-2.5 flex flex-col items-center gap-1.5 shrink-0 overflow-y-auto">
            <button
              type="button"
              onClick={() => setActiveTool("select")}
              title="Chọn & Di chuyển (V)"
              className={
                "w-10 h-10 rounded-lg flex items-center justify-center transition cursor-pointer " +
                (activeTool === "select"
                  ? "bg-[#31a8ff] text-[#001e36] shadow"
                  : "text-gray-300 hover:bg-white/10")
              }
            >
              <MousePointer2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setActiveTool("brush")}
              title="Cọ vẽ tự do (B)"
              className={
                "w-10 h-10 rounded-lg flex items-center justify-center transition cursor-pointer " +
                (activeTool === "brush"
                  ? "bg-[#31a8ff] text-[#001e36] shadow"
                  : "text-gray-300 hover:bg-white/10")
              }
            >
              <Paintbrush className="w-4 h-4" />
            </button>

            <div className="w-7 h-px bg-[#3c3c3c] my-1" />

            <button
              type="button"
              onClick={() => imgInputRef.current?.click()}
              title="Chèn ảnh từ máy tính (hỗ trợ AI tách nền)"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-emerald-300 hover:bg-emerald-500/20 transition cursor-pointer"
            >
              <ImagePlus className="w-4 h-4" />
            </button>
            <input
              ref={imgInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadImage}
              className="hidden"
            />

            <button
              type="button"
              onClick={addTextLayer}
              title="Thêm Chữ nghệ thuật (T)"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-amber-300 hover:bg-amber-500/20 transition cursor-pointer"
            >
              <Type className="w-4 h-4" />
            </button>

            <div className="w-7 h-px bg-[#3c3c3c] my-1" />

            <button
              type="button"
              onClick={() => addShapeLayer("rect")}
              title="Hình chữ nhật Vector"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-300 hover:bg-white/10 cursor-pointer"
            >
              <Square className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => addShapeLayer("circle")}
              title="Hình tròn / Elip Vector"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-300 hover:bg-white/10 cursor-pointer"
            >
              <Circle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => addShapeLayer("triangle")}
              title="Hình tam giác Vector"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-300 hover:bg-white/10 cursor-pointer"
            >
              <Triangle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => addShapeLayer("star")}
              title="Ngôi sao Vector"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-300 hover:bg-white/10 cursor-pointer"
            >
              <Star className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => addShapeLayer("arrow")}
              title="Mũi tên chỉ dẫn Vector"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-300 hover:bg-white/10 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => addShapeLayer("line")}
              title="Đường kẻ Vector"
              className="w-10 h-10 rounded-lg flex items-center justify-center text-gray-300 hover:bg-white/10 cursor-pointer"
            >
              <Minus className="w-4 h-4" />
            </button>
          </aside>

          {/* ==================== 2. KHU VỰC ARTBOARD TRUNG TÂM ==================== */}
          <main className="flex-1 min-w-0 flex flex-col bg-[#1a1a1c] overflow-hidden">
            {/* Thanh tùy chọn nhanh công cụ Brush khi đang chọn cọ vẽ */}
            {activeTool === "brush" && (
              <div className="h-10 bg-[#2d2d30] border-b border-[#3c3c3c] px-4 flex items-center gap-4 text-xs shrink-0">
                <span className="font-bold text-[#31a8ff]">Cọ vẽ tự do:</span>
                <label className="inline-flex items-center gap-1.5">
                  <span>Màu:</span>
                  <input
                    type="color"
                    value={brushColor}
                    onChange={(e) => setBrushColor(e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                  />
                </label>
                <label className="inline-flex items-center gap-2">
                  <span>Cỡ nét ({brushSize}px):</span>
                  <input
                    type="range"
                    min={2}
                    max={48}
                    value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                    className="w-28 accent-[#31a8ff]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setActiveTool("select")}
                  className="ml-auto rounded bg-[#31a8ff] text-[#001e36] font-bold px-2.5 py-1 cursor-pointer"
                >
                  Xong (V)
                </button>
              </div>
            )}

            {/* Bàn làm việc có cuộn + Artboard giữa màn hình */}
            <div
              ref={viewportRef}
              onPointerDown={handleArtboardPointerDown}
              className="flex-1 overflow-auto flex items-center justify-center p-8"
            >
              <div
                style={{
                  width: Math.round(doc.width * zoom),
                  height: Math.round(doc.height * zoom),
                }}
                className={
                  "relative shrink-0 shadow-[0_20px_60px_rgba(0,0,0,0.65)] ring-1 ring-white/15 " +
                  (activeTool === "brush" ? "cursor-crosshair" : "cursor-default")
                }
              >
                <canvas
                  ref={canvasRef}
                  width={doc.width}
                  height={doc.height}
                  style={{
                    width: Math.round(doc.width * zoom),
                    height: Math.round(doc.height * zoom),
                  }}
                  className="block pointer-events-none"
                />

                {/* Lưới căn lề Photoshop */}
                {showGrid && (
                  <div
                    className="pointer-events-none absolute inset-0 opacity-35"
                    style={{
                      backgroundImage:
                        "linear-gradient(to right, rgba(56,189,248,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.45) 1px, transparent 1px)",
                      backgroundSize: `${Math.max(16, Math.round(64 * zoom))}px ${Math.max(16, Math.round(64 * zoom))}px`,
                    }}
                  />
                )}

                {/* Lớp tương tác kéo / chọn / resize / xoay cho từng Layer */}
                {activeTool === "select" &&
                  doc.layers.map((layer) => {
                    if (!layer.visible) return null;
                    const isSel = layer.id === selectedId;
                    return (
                      <div
                        key={layer.id}
                        onPointerDown={(e) => startLayerDrag(e, layer, "move")}
                        style={{
                          left: layer.x * zoom,
                          top: layer.y * zoom,
                          width: Math.max(14, layer.w * zoom),
                          height: Math.max(14, layer.h * zoom),
                          transform: layer.rotation
                            ? `rotate(${layer.rotation}deg)`
                            : undefined,
                        }}
                        className={
                          "absolute " +
                          (layer.locked ? "cursor-not-allowed " : "cursor-move ") +
                          (isSel
                            ? "ring-2 ring-[#31a8ff] bg-[#31a8ff]/5"
                            : "hover:ring-1 hover:ring-white/45")
                        }
                      >
                        {isSel && !layer.locked && (
                          <>
                            {/* Nút xoay góc ở đỉnh trên */}
                            <button
                              type="button"
                              onPointerDown={(e) =>
                                startLayerDrag(e, layer, "rotate")
                              }
                              className="absolute -top-7 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#31a8ff] text-[#001e36] flex items-center justify-center shadow cursor-grab"
                              title="Kéo ngang để xoay góc"
                            >
                              <RotateCw className="w-3 h-3" />
                            </button>

                            {/* Nút kéo đổi kích thước góc dưới phải */}
                            <div
                              onPointerDown={(e) =>
                                startLayerDrag(e, layer, "resize-se")
                              }
                              className="absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 rounded-xs bg-white border-2 border-[#31a8ff] cursor-nwse-resize shadow"
                              title="Kéo để đổi kích thước"
                            />
                          </>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* Thanh trạng thái đáy */}
            <div className="h-7 bg-[#252526] border-t border-[#3c3c3c] px-3 flex items-center justify-between text-[11px] text-gray-400 shrink-0">
              <span className="truncate">{statusMsg}</span>
              <span className="shrink-0 font-mono text-gray-300">
                {doc.width} × {doc.height} px • {doc.layers.length} lớp
              </span>
            </div>
          </main>

          {/* ==================== 3. CỘT PHẢI: THUỘC TÍNH + LAYERS CHUẨN PHOTOSHOP ==================== */}
          <aside className="w-72 md:w-80 bg-[#252526] border-l border-[#3c3c3c] flex flex-col shrink-0 overflow-hidden">
            {/* Nửa trên: Bảng Thuộc tính (Properties / Presets) */}
            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 border-b border-[#3c3c3c]">
              {!selectedLayer ? (
                /* Cài đặt Khổ trang Artboard & Nền khi không chọn lớp nào */
                <div className="space-y-3">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#31a8ff]">
                    Trang thiết kế (Artboard)
                  </p>

                  <div className="grid grid-cols-1 gap-1.5">
                    {ARTBOARD_PRESETS.map((ap) => (
                      <button
                        key={ap.id}
                        type="button"
                        onClick={() =>
                          commitDoc((prev) => ({
                            ...prev,
                            width: ap.width,
                            height: ap.height,
                          }))
                        }
                        className={
                          "flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs border transition cursor-pointer " +
                          (doc.width === ap.width && doc.height === ap.height
                            ? "bg-[#31a8ff]/20 border-[#31a8ff] text-white font-bold"
                            : "bg-[#1e1e1e] border-[#3c3c3c] text-gray-300 hover:border-gray-500")
                        }
                      >
                        <span>{ap.label}</span>
                        <span className="font-mono text-[10px] text-gray-400">
                          {ap.width}×{ap.height}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-bold text-gray-300">
                      Nền trang (Swatches)
                    </p>
                    <div className="grid grid-cols-6 gap-1.5">
                      {COLOR_SWATCHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() =>
                            commitDoc((prev) => ({
                              ...prev,
                              background: c,
                              backgroundGradientTo: undefined,
                            }))
                          }
                          title={c === "transparent" ? "Nền trong suốt PNG" : c}
                          className={
                            "h-7 rounded-md border cursor-pointer " +
                            (doc.background === c && !doc.backgroundGradientTo
                              ? "border-[#31a8ff] ring-2 ring-[#31a8ff]"
                              : "border-white/20")
                          }
                          style={{
                            background:
                              c === "transparent"
                                ? "repeating-conic-gradient(#cbd5e1 0% 25%, #f8fafc 0% 50%) 50% / 10px 10px"
                                : c,
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-bold text-gray-300">
                      Nền chuyển sắc (Gradients)
                    </p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {GRADIENT_PRESETS.map((g) => (
                        <button
                          key={g.id}
                          type="button"
                          onClick={() =>
                            commitDoc((prev) => ({
                              ...prev,
                              background: g.from,
                              backgroundGradientTo: g.to,
                            }))
                          }
                          title={g.label}
                          className="h-8 rounded-md border border-white/20 hover:border-[#31a8ff] cursor-pointer"
                          style={{
                            background: `linear-gradient(135deg, ${g.from}, ${g.to})`,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                /* Thuộc tính lớp đang chọn */
                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={selectedLayer.name}
                      onChange={(e) =>
                        updateSelectedLayer({ name: e.target.value }, false)
                      }
                      className="flex-1 bg-[#1e1e1e] border border-[#3c3c3c] rounded px-2 py-1 text-xs font-bold text-white focus:outline-none focus:border-[#31a8ff]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedLayer({
                          x: Math.round((doc.width - selectedLayer.w) / 2),
                          y: Math.round((doc.height - selectedLayer.h) / 2),
                        })
                      }
                      className="rounded bg-[#2d2d30] hover:bg-[#3e3e42] border border-[#454545] px-2 py-1 text-[10px] font-bold cursor-pointer"
                      title="Căn vào chính giữa trang"
                    >
                      Giữa
                    </button>
                  </div>

                  {/* Độ mờ & Chế độ hòa trộn (Opacity & Blend Mode) */}
                  <div className="space-y-2 rounded-lg bg-[#1e1e1e] p-2.5 border border-[#333]">
                    <label className="flex items-center justify-between gap-2">
                      <span className="text-gray-300">
                        Độ mờ ({Math.round(selectedLayer.opacity * 100)}%)
                      </span>
                      <input
                        type="range"
                        min={5}
                        max={100}
                        value={Math.round(selectedLayer.opacity * 100)}
                        onChange={(e) =>
                          updateSelectedLayer(
                            { opacity: Number(e.target.value) / 100 },
                            false
                          )
                        }
                        className="w-32 accent-[#31a8ff]"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span className="text-gray-300">Hòa trộn:</span>
                      <select
                        value={selectedLayer.blendMode}
                        onChange={(e) =>
                          updateSelectedLayer({
                            blendMode: e.target.value as BlendMode,
                          })
                        }
                        className="bg-[#252526] border border-[#3c3c3c] rounded px-2 py-1 text-[11px] text-white"
                      >
                        {BLEND_MODE_OPTIONS.map((bm) => (
                          <option key={bm.id} value={bm.id}>
                            {bm.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {/* ---- THUỘC TÍNH RIÊNG CHO LAYER ẢNH ---- */}
                  {selectedLayer.kind === "image" && (
                    <div className="space-y-3">
                      <button
                        type="button"
                        disabled={removingBg}
                        onClick={() => void handleAiRemoveBg()}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0072bc] to-violet-600 hover:brightness-110 disabled:opacity-60 text-white font-extrabold py-2.5 text-xs shadow-lg cursor-pointer"
                      >
                        <Wand2 className="w-4 h-4" />
                        <span>
                          {removingBg
                            ? "Đang tách nền AI..."
                            : "✨ AI Tách nền 1 chạm (PNG trong suốt)"}
                        </span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedLayer({
                              flipX: !selectedLayer.flipX,
                            } as Partial<ImageLayer>)
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#2d2d30] hover:bg-[#3e3e42] py-1.5 text-[11px] font-bold cursor-pointer"
                        >
                          <FlipHorizontal2 className="w-3.5 h-3.5" />
                          <span>Lật ngang</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedLayer({
                              flipY: !selectedLayer.flipY,
                            } as Partial<ImageLayer>)
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#2d2d30] hover:bg-[#3e3e42] py-1.5 text-[11px] font-bold cursor-pointer"
                        >
                          <FlipVertical2 className="w-3.5 h-3.5" />
                          <span>Lật dọc</span>
                        </button>
                      </div>

                      {/* 3DLUTs màu chuẩn Photoshop */}
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-bold text-gray-300">
                          Bộ lọc màu (3DLUTs)
                        </p>
                        <div className="grid grid-cols-4 gap-1.5">
                          {LUT_PRESETS.map((lut) => (
                            <button
                              key={lut.id}
                              type="button"
                              onClick={() =>
                                updateSelectedLayer({
                                  lut: lut.id,
                                } as Partial<ImageLayer>)
                              }
                              className={
                                "rounded-lg p-1 flex flex-col items-center gap-1 border text-[9px] font-semibold cursor-pointer " +
                                (selectedLayer.lut === lut.id
                                  ? "border-[#31a8ff] bg-[#31a8ff]/15 text-white"
                                  : "border-[#3c3c3c] bg-[#1e1e1e] text-gray-300")
                              }
                            >
                              <span
                                className="w-full h-5 rounded"
                                style={{ background: lut.swatch }}
                              />
                              <span className="truncate w-full text-center">
                                {lut.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Thanh chỉnh màu ảnh chi tiết */}
                      <div className="space-y-2 rounded-lg bg-[#1e1e1e] p-2.5 border border-[#333]">
                        {[
                          {
                            key: "brightness" as const,
                            label: "Độ sáng",
                            min: 40,
                            max: 180,
                            unit: "%",
                          },
                          {
                            key: "contrast" as const,
                            label: "Tương phản",
                            min: 40,
                            max: 180,
                            unit: "%",
                          },
                          {
                            key: "saturation" as const,
                            label: "Bão hòa",
                            min: 0,
                            max: 200,
                            unit: "%",
                          },
                          {
                            key: "blur" as const,
                            label: "Làm mờ",
                            min: 0,
                            max: 15,
                            unit: "px",
                          },
                          {
                            key: "borderRadius" as const,
                            label: "Bo góc",
                            min: 0,
                            max: 200,
                            unit: "px",
                          },
                        ].map((ctrl) => (
                          <label
                            key={ctrl.key}
                            className="flex items-center justify-between gap-2 text-[11px]"
                          >
                            <span className="text-gray-300">
                              {ctrl.label} ({selectedLayer[ctrl.key]}
                              {ctrl.unit})
                            </span>
                            <input
                              type="range"
                              min={ctrl.min}
                              max={ctrl.max}
                              value={selectedLayer[ctrl.key]}
                              onChange={(e) =>
                                updateSelectedLayer(
                                  {
                                    [ctrl.key]: Number(e.target.value),
                                  } as Partial<ImageLayer>,
                                  false
                                )
                              }
                              className="w-28 accent-[#31a8ff]"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* ---- THUỘC TÍNH RIÊNG CHO LAYER CHỮ ---- */}
                  {selectedLayer.kind === "text" && (
                    <div className="space-y-2.5">
                      <textarea
                        rows={3}
                        value={selectedLayer.text}
                        onChange={(e) =>
                          updateSelectedLayer(
                            { text: e.target.value } as Partial<TextLayer>,
                            false
                          )
                        }
                        className="w-full rounded-lg bg-[#1e1e1e] border border-[#3c3c3c] p-2 text-xs text-white focus:outline-none focus:border-[#31a8ff]"
                      />

                      {/* Graphic Styles 1 chạm */}
                      <div className="space-y-1">
                        <p className="text-[11px] font-bold text-gray-300">
                          Kiểu chữ nhanh (Graphic Styles)
                        </p>
                        <div className="grid grid-cols-3 gap-1.5">
                          {TEXT_GRAPHIC_STYLES.map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() =>
                                updateSelectedLayer(
                                  st.patch as Partial<TextLayer>
                                )
                              }
                              className="rounded-lg py-1.5 px-2 text-[10px] font-extrabold border border-white/15 hover:border-[#31a8ff] cursor-pointer"
                              style={{
                                background: st.previewBg,
                                color: st.previewText,
                              }}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-1">
                          <span className="text-[10px] text-gray-400">
                            Cỡ chữ ({selectedLayer.fontSize}px)
                          </span>
                          <input
                            type="range"
                            min={14}
                            max={140}
                            value={selectedLayer.fontSize}
                            onChange={(e) =>
                              updateSelectedLayer(
                                {
                                  fontSize: Number(e.target.value),
                                } as Partial<TextLayer>,
                                false
                              )
                            }
                            className="w-full accent-[#31a8ff]"
                          />
                        </label>
                        <div className="flex items-end gap-1">
                          {(["left", "center", "right"] as const).map((al) => (
                            <button
                              key={al}
                              type="button"
                              onClick={() =>
                                updateSelectedLayer({
                                  align: al,
                                } as Partial<TextLayer>)
                              }
                              className={
                                "flex-1 py-1.5 rounded border flex items-center justify-center cursor-pointer " +
                                (selectedLayer.align === al
                                  ? "bg-[#31a8ff] text-[#001e36] border-[#31a8ff]"
                                  : "bg-[#1e1e1e] border-[#3c3c3c]")
                              }
                            >
                              {al === "left" ? (
                                <AlignLeft className="w-3.5 h-3.5" />
                              ) : al === "center" ? (
                                <AlignCenter className="w-3.5 h-3.5" />
                              ) : (
                                <AlignRight className="w-3.5 h-3.5" />
                              )}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <label className="flex-1 inline-flex items-center justify-between rounded bg-[#1e1e1e] border border-[#3c3c3c] px-2 py-1">
                          <span className="text-[11px]">Màu chữ</span>
                          <input
                            type="color"
                            value={selectedLayer.color}
                            onChange={(e) =>
                              updateSelectedLayer(
                                { color: e.target.value } as Partial<TextLayer>,
                                false
                              )
                            }
                            className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedLayer({
                              bold: !selectedLayer.bold,
                            } as Partial<TextLayer>)
                          }
                          className={
                            "px-2.5 py-1 rounded border font-black cursor-pointer " +
                            (selectedLayer.bold
                              ? "bg-[#31a8ff] text-[#001e36] border-[#31a8ff]"
                              : "bg-[#1e1e1e] border-[#3c3c3c]")
                          }
                        >
                          B
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedLayer({
                              italic: !selectedLayer.italic,
                            } as Partial<TextLayer>)
                          }
                          className={
                            "px-2.5 py-1 rounded border italic font-serif font-bold cursor-pointer " +
                            (selectedLayer.italic
                              ? "bg-[#31a8ff] text-[#001e36] border-[#31a8ff]"
                              : "bg-[#1e1e1e] border-[#3c3c3c]")
                          }
                        >
                          I
                        </button>
                      </div>
                    </div>
                  )}

                  {/* ---- THUỘC TÍNH RIÊNG CHO LAYER HÌNH VECTOR ---- */}
                  {selectedLayer.kind === "shape" && (
                    <div className="space-y-2.5">
                      <div className="space-y-1">
                        <p className="text-[11px] font-bold text-gray-300">
                          Màu tô (Swatches)
                        </p>
                        <div className="grid grid-cols-6 gap-1">
                          {COLOR_SWATCHES.map((c) => (
                            <button
                              key={c}
                              type="button"
                              onClick={() =>
                                updateSelectedLayer({
                                  fill: c,
                                  gradientTo: undefined,
                                } as Partial<ShapeLayer>)
                              }
                              className="h-6 rounded border border-white/20 cursor-pointer"
                              style={{
                                background:
                                  c === "transparent"
                                    ? "repeating-conic-gradient(#cbd5e1 0% 25%, #f8fafc 0% 50%) 50% / 8px 8px"
                                    : c,
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <p className="text-[11px] font-bold text-gray-300">
                          Chuyển sắc (Gradients)
                        </p>
                        <div className="grid grid-cols-4 gap-1">
                          {GRADIENT_PRESETS.map((g) => (
                            <button
                              key={g.id}
                              type="button"
                              onClick={() =>
                                updateSelectedLayer({
                                  fill: g.from,
                                  gradientTo: g.to,
                                } as Partial<ShapeLayer>)
                              }
                              className="h-6 rounded border border-white/20 cursor-pointer"
                              style={{
                                background: `linear-gradient(135deg, ${g.from}, ${g.to})`,
                              }}
                            />
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5 rounded-lg bg-[#1e1e1e] p-2.5 border border-[#333]">
                        <label className="flex items-center justify-between gap-2 text-[11px]">
                          <span>Màu viền</span>
                          <input
                            type="color"
                            value={
                              selectedLayer.strokeColor === "transparent"
                                ? "#ffffff"
                                : selectedLayer.strokeColor
                            }
                            onChange={(e) =>
                              updateSelectedLayer(
                                {
                                  strokeColor: e.target.value,
                                } as Partial<ShapeLayer>,
                                false
                              )
                            }
                            className="w-6 h-5 bg-transparent border-0 cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-2 text-[11px]">
                          <span>Độ dày viền ({selectedLayer.strokeWidth}px)</span>
                          <input
                            type="range"
                            min={0}
                            max={20}
                            value={selectedLayer.strokeWidth}
                            onChange={(e) =>
                              updateSelectedLayer(
                                {
                                  strokeWidth: Number(e.target.value),
                                } as Partial<ShapeLayer>,
                                false
                              )
                            }
                            className="w-28 accent-[#31a8ff]"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-2 text-[11px]">
                          <span>Bo góc ({selectedLayer.borderRadius}px)</span>
                          <input
                            type="range"
                            min={0}
                            max={120}
                            value={selectedLayer.borderRadius}
                            onChange={(e) =>
                              updateSelectedLayer(
                                {
                                  borderRadius: Number(e.target.value),
                                } as Partial<ShapeLayer>,
                                false
                              )
                            }
                            className="w-28 accent-[#31a8ff]"
                          />
                        </label>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Nửa dưới: Bảng Lớp (Layers) chuẩn Photoshop */}
            <div className="h-60 flex flex-col bg-[#202022] shrink-0">
              <div className="px-3 py-2 border-b border-[#3c3c3c] flex items-center justify-between">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-gray-200">
                  <Layers className="w-3.5 h-3.5 text-[#31a8ff]" />
                  <span>Lớp ({doc.layers.length})</span>
                </div>
                {selectedLayer && (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveLayerOrder(selectedLayer.id, "up")}
                      className="p-1 rounded hover:bg-white/10 text-gray-300 cursor-pointer"
                      title="Đưa lớp lên trên"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveLayerOrder(selectedLayer.id, "down")}
                      className="p-1 rounded hover:bg-white/10 text-gray-300 cursor-pointer"
                      title="Đưa lớp xuống dưới"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const cloned: StudioLayer = {
                          ...selectedLayer,
                          id: createLayerId("copy"),
                          name: `${selectedLayer.name} (sao)`,
                          x: selectedLayer.x + 20,
                          y: selectedLayer.y + 20,
                        };
                        commitDoc((prev) => ({
                          ...prev,
                          layers: [...prev.layers, cloned],
                        }));
                        setSelectedId(cloned.id);
                      }}
                      className="p-1 rounded hover:bg-white/10 text-gray-300 cursor-pointer"
                      title="Nhân bản lớp (Ctrl+D)"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={selectedLayer.locked}
                      onClick={() => {
                        commitDoc((prev) => ({
                          ...prev,
                          layers: prev.layers.filter(
                            (l) => l.id !== selectedLayer.id
                          ),
                        }));
                        setSelectedId(null);
                      }}
                      className="p-1 rounded hover:bg-rose-500/20 text-rose-400 disabled:opacity-30 cursor-pointer"
                      title="Xóa lớp (Delete)"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
                {doc.layers.length === 0 ? (
                  <p className="text-[11px] text-gray-500 text-center py-6 px-3">
                    Chưa có lớp nào. Hãy thêm Ảnh, Chữ hoặc Hình Vector từ thanh
                    công cụ bên trái!
                  </p>
                ) : (
                  [...doc.layers].reverse().map((layer) => {
                    const active = layer.id === selectedId;
                    return (
                      <div
                        key={layer.id}
                        onClick={() => setSelectedId(layer.id)}
                        className={
                          "flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs border transition cursor-pointer " +
                          (active
                            ? "bg-[#31a8ff]/20 border-[#31a8ff] text-white font-bold"
                            : "bg-[#252526] border-transparent text-gray-300 hover:bg-[#2d2d30]")
                        }
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            commitDoc((prev) => ({
                              ...prev,
                              layers: prev.layers.map((l) =>
                                l.id === layer.id
                                  ? { ...l, visible: !l.visible }
                                  : l
                              ),
                            }));
                          }}
                          className="p-0.5 text-gray-400 hover:text-white cursor-pointer"
                          title={layer.visible ? "Ẩn lớp" : "Hiện lớp"}
                        >
                          {layer.visible ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5 text-gray-600" />
                          )}
                        </button>

                        <span className="text-[10px] font-mono uppercase px-1 rounded bg-white/10 text-[#31a8ff] shrink-0">
                          {layer.kind === "image"
                            ? "IMG"
                            : layer.kind === "text"
                              ? "TXT"
                              : layer.kind === "path"
                                ? "BR"
                                : "VEC"}
                        </span>

                        <span className="flex-1 truncate">{layer.name}</span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            commitDoc((prev) => ({
                              ...prev,
                              layers: prev.layers.map((l) =>
                                l.id === layer.id
                                  ? { ...l, locked: !l.locked }
                                  : l
                              ),
                            }));
                          }}
                          className="p-0.5 text-gray-400 hover:text-amber-300 cursor-pointer"
                          title={layer.locked ? "Mở khóa lớp" : "Khóa lớp"}
                        >
                          {layer.locked ? (
                            <Lock className="w-3 h-3 text-amber-400" />
                          ) : (
                            <Unlock className="w-3 h-3 opacity-45" />
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* ==================== HỘP THOẠI CHỌN MẪU 1 CHẠM ==================== */}
      {showTemplatesModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-[#252526] border border-[#454545] shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#3c3c3c] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <LayoutTemplate className="w-4 h-4 text-[#31a8ff]" />
                <h2 className="font-extrabold text-sm text-white">
                  Chọn mẫu thiết kế nhanh — huy-Photosop
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowTemplatesModal(false)}
                className="p-1 rounded-full hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                {
                  id: "book-a4" as const,
                  title: "Bìa Sách Toán 9 Ôn Thi Vào 10",
                  desc: "Khổ A4 đứng (794×1123) chuẩn in ấn PDF, sẵn khung tiêu đề & QR",
                  grad: "from-[#003d6b] to-[#0284c7]",
                },
                {
                  id: "course-cover" as const,
                  title: "Ảnh Bìa Khóa Học Điểm 10⁺",
                  desc: "Khổ HD 16:9 (1280×720) cho YouTube, LMS & Slide bài giảng",
                  grad: "from-[#003a66] to-[#0ea5e9]",
                },
                {
                  id: "poster-square" as const,
                  title: "Poster Tuyển Sinh / Khai Giảng",
                  desc: "Khổ vuông 1:1 (1080×1080) đăng Facebook, Zalo cực nét",
                  grad: "from-[#0f172a] to-[#1d4ed8]",
                },
                {
                  id: "blank" as const,
                  title: "Trang Trống Mới",
                  desc: "Tự do thiết kế từ đầu hoặc tải ảnh lên tách nền AI",
                  grad: "from-slate-700 to-slate-800",
                },
              ].map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => {
                    commitDoc(() => createTemplateDoc(tpl.id));
                    setSelectedId(null);
                    setShowTemplatesModal(false);
                    flashStatus(`Đã mở mẫu "${tpl.title}"!`);
                  }}
                  className="text-left rounded-xl overflow-hidden border border-[#3c3c3c] hover:border-[#31a8ff] bg-[#1e1e1e] transition cursor-pointer group"
                >
                  <div
                    className={`h-24 bg-gradient-to-br ${tpl.grad} p-3 flex items-end`}
                  >
                    <span className="font-extrabold text-sm text-white drop-shadow">
                      {tpl.title}
                    </span>
                  </div>
                  <p className="p-3 text-xs text-gray-400 group-hover:text-gray-200">
                    {tpl.desc}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
