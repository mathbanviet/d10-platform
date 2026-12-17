"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Bandage,
  Blend,
  BoxSelect,
  Check,
  Circle,
  Crop,
  Download,
  Droplet,
  Eraser,
  FolderOpen,
  Grid,
  Hand,
  Home,
  ImagePlus,
  Lasso,
  Monitor,
  MousePointer2,
  PaintBucket,
  Paintbrush,
  Pipette,
  Plus,
  Redo2,
  Ruler,
  SlidersHorizontal,
  Square,
  Stamp,
  Sun,
  Type,
  Undo2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import Ps26RightSidebar from "./Ps26RightSidebar";
import { ARTBOARD_PRESETS } from "./studioEngine";
import {
  applyColorAdjustmentsToCanvas,
  applyPixelFilterToLayer,
  applySelectionMaskGuard,
  buildCompositeCanvas,
  captureHistoryItem,
  cloneCanvas,
  cloneStampDab,
  compositePs26Doc,
  computeRgbHistogram,
  copySelectionToNewLayer,
  createBlankCanvas,
  createLassoSelection,
  createMagicWandSelection,
  createNewPs26Doc,
  createPs26Id,
  createRectSelection,
  DEFAULT_ADJUST_PARAMS,
  dodgeBurnDab,
  drawGradientOnLayer,
  eraseSelectedPixels,
  exportPs26Doc,
  floodFillOnLayer,
  importFileToPs26Doc,
  invertPs26Selection,
  localBlurDab,
  paintBrushDab,
  paintLineStroke,
  removeBackgroundOneClick,
  restoreHistoryItem,
  spotHealDab,
  type ColorAdjustParams,
  type Ps26Doc,
  type Ps26FilterId,
  type Ps26Layer,
  type RgbHistogramData,
} from "./ps26Engine";

type Ps26Tool =
  | "move"
  | "rect-select"
  | "ellipse-select"
  | "lasso"
  | "wand"
  | "crop"
  | "eyedropper"
  | "heal"
  | "brush"
  | "clone"
  | "eraser"
  | "gradient"
  | "bucket"
  | "blur"
  | "dodge"
  | "burn"
  | "text"
  | "shape"
  | "hand"
  | "zoom";

type Ps26MenuKey =
  | "file"
  | "edit"
  | "image"
  | "layer"
  | "select"
  | "filter"
  | "view"
  | null;

interface Ps26ProWorkspaceProps {
  onSwitchToDesign26: () => void;
  onSwitchToBackupPro: () => void;
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0"))
      .join("")
  );
}

export default function Ps26ProWorkspace({
  onSwitchToDesign26,
  onSwitchToBackupPro,
}: Ps26ProWorkspaceProps) {
  const [docs, setDocs] = useState<Ps26Doc[]>([]);
  const [activeDocId, setActiveDocId] = useState<string | null>(null);
  const [showWelcome, setShowWelcome] = useState(true);

  const [tool, setTool] = useState<Ps26Tool>("brush");
  const [openMenu, setOpenMenu] = useState<Ps26MenuKey>(null);

  // Tùy chọn chuẩn Photoshop CS6 Options Bar
  const [fgColor, setFgColor] = useState("#000000");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [brushSize, setBrushSize] = useState(28);
  const [brushHardness, setBrushHardness] = useState(75);
  const [brushOpacity, setBrushOpacity] = useState(100);
  const [tolerance, setTolerance] = useState(32);
  const [contiguous, setContiguous] = useState(true);
  const [gradientRadial, setGradientRadial] = useState(false);
  const [shapeKind, setShapeKind] = useState<"rect" | "ellipse">("rect");
  const [textFontSize, setTextFontSize] = useState(48);

  // Clone Stamp nguồn (Alt+Click)
  const [cloneSource, setCloneSource] = useState<{ x: number; y: number } | null>(
    null
  );

  // Vùng kéo tạm cho Marquee / Crop / Lasso / Gradient / Shape
  const [dragBox, setDragBox] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);
  const [lassoPts, setLassoPts] = useState<{ x: number; y: number }[]>([]);
  const [gradLine, setGradLine] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  // Con trỏ đầu cọ thực tế trên canvas
  const [cursorDocPt, setCursorDocPt] = useState<{ x: number; y: number } | null>(
    null
  );

  // Hộp thoại Gõ chữ trực tiếp trên ảnh
  const [textInputPos, setTextInputPos] = useState<{
    x: number;
    y: number;
    value: string;
  } | null>(null);

  // Hộp thoại Tạo tài liệu mới
  const [showNewModal, setShowNewModal] = useState(false);
  const [newTitle, setNewTitle] = useState("Dự án Photopro-1");
  const [newW, setNewW] = useState(1280);
  const [newH, setNewH] = useState(720);
  const [newBg, setNewBg] = useState("#ffffff");

  // Hộp thoại Chỉnh màu Live Preview (Levels / Brightness-Contrast / Hue-Saturation / Color Balance)
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [adjustParams, setAdjustParams] = useState<ColorAdjustParams>(
    DEFAULT_ADJUST_PARAMS
  );
  const adjustOrigCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [zoom, setZoom] = useState(0.75);
  const [showRulers, setShowRulers] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [removingBg, setRemovingBg] = useState(false);
  const [statusMsg, setStatusMsg] = useState(
    "Photosop 26 pro — 100% tự viết theo Photoshop CS6 & Photopea • 0% quảng cáo"
  );

  // Trigger render lại canvas + histogram + thumbnails
  const [renderTick, setRenderTick] = useState(0);
  const [histogram, setHistogram] = useState<RgbHistogramData | null>(null);

  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const antsCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const openFileInputRef = useRef<HTMLInputElement | null>(null);
  const placeImageInputRef = useRef<HTMLInputElement | null>(null);

  const pointerStateRef = useRef<{
    active: boolean;
    tool: Ps26Tool;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    layerOrigX: number;
    layerOrigY: number;
    beforeCanvas: HTMLCanvasElement | null;
    cloneBaseCanvas: HTMLCanvasElement | null;
    cloneOffsetX: number;
    cloneOffsetY: number;
  } | null>(null);

  const activeDoc = docs.find((d) => d.id === activeDocId) ?? docs[0] ?? null;
  const activeLayer =
    activeDoc?.layers.find((l) => l.id === activeDoc.activeLayerId) ??
    activeDoc?.layers[activeDoc.layers.length - 1] ??
    null;

  const updateActiveDoc = useCallback(
    (updater: (doc: Ps26Doc) => Ps26Doc) => {
      setDocs((prev) =>
        prev.map((d) => (activeDoc && d.id === activeDoc.id ? updater(d) : d))
      );
    },
    [activeDoc]
  );

  const pushHistory = useCallback(
    (doc: Ps26Doc, label: string): Ps26Doc => {
      const snap = captureHistoryItem(doc, label);
      const trimmed = doc.history.slice(0, doc.historyIndex + 1).slice(-24);
      const nextHistory = [...trimmed, snap];
      return {
        ...doc,
        history: nextHistory,
        historyIndex: nextHistory.length - 1,
      };
    },
    []
  );

  const fitZoom = useCallback((w: number, h: number) => {
    const vp = viewportRef.current;
    if (!vp) {
      setZoom(Math.min(1, Math.round(Math.min(900 / w, 580 / h) * 100) / 100));
      return;
    }
    const aw = Math.max(300, vp.clientWidth - 96);
    const ah = Math.max(240, vp.clientHeight - 96);
    const f = Math.min(aw / w, ah / h, 1);
    setZoom(Math.max(0.15, Math.round(f * 100) / 100));
  }, []);

  // Vẽ lại Canvas tổng hợp & cập nhật Histogram RGB
  const redrawMainCanvas = useCallback(() => {
    if (!activeDoc || showWelcome) return;
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    if (canvas.width !== activeDoc.width || canvas.height !== activeDoc.height) {
      canvas.width = activeDoc.width;
      canvas.height = activeDoc.height;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    compositePs26Doc(ctx, activeDoc, true);
  }, [activeDoc, showWelcome]);

  useEffect(() => {
    redrawMainCanvas();
    if (!activeDoc || showWelcome) return;
    const comp = buildCompositeCanvas(activeDoc, false);
    setHistogram(computeRgbHistogram(comp));
  }, [activeDoc, showWelcome, renderTick, redrawMainCanvas]);

  // Animation kiến bò (Marching Ants) cho vùng chọn Selection Mask
  useEffect(() => {
    if (!activeDoc || showWelcome) return;
    const ants = antsCanvasRef.current;
    if (!ants) return;
    ants.width = activeDoc.width;
    ants.height = activeDoc.height;
    const ctx = ants.getContext("2d");
    if (!ctx) return;

    if (!activeDoc.selection) {
      ctx.clearRect(0, 0, ants.width, ants.height);
      return;
    }

    let rafId = 0;
    let phase = 0;
    const outline = activeDoc.selection.outline;
    const drawAnts = () => {
      phase = (phase + 1) % 16;
      ctx.clearRect(0, 0, ants.width, ants.height);
      const pxSize = Math.max(1, Math.round(1.4 / zoom));
      for (let i = 0; i < outline.length; i++) {
        const pt = outline[i];
        if (!pt) continue;
        const stripe = ((pt.x + pt.y + phase) >> 2) & 1;
        ctx.fillStyle = stripe === 0 ? "#000000" : "#ffffff";
        ctx.fillRect(pt.x, pt.y, pxSize, pxSize);
      }
      rafId = window.requestAnimationFrame(drawAnts);
    };
    rafId = window.requestAnimationFrame(drawAnts);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeDoc, showWelcome, zoom]);

  // Đóng menu khi click ra ngoài
  useEffect(() => {
    if (!openMenu) return;
    const close = () => setOpenMenu(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [openMenu]);

  // ==================== HÀM MỞ / TẠO / LƯU TÀI LIỆU ====================
  const handleCreateDoc = (title = newTitle, w = newW, h = newH, bg = newBg) => {
    const safeW = Math.max(64, Math.min(4096, Math.round(w || 1280)));
    const safeH = Math.max(64, Math.min(4096, Math.round(h || 720)));
    const created = createNewPs26Doc(title, safeW, safeH, bg);
    setDocs((prev) => [...prev, created]);
    setActiveDocId(created.id);
    setShowWelcome(false);
    setShowNewModal(false);
    setTimeout(() => fitZoom(safeW, safeH), 30);
    setStatusMsg(`Đã tạo dự án "${created.title}" (${safeW}×${safeH} px) trong Photosop 26 pro!`);
  };

  const handleOpenFile = async (file: File) => {
    setBusyMsg(`Đang giải mã "${file.name}" trực tiếp trên máy bạn...`);
    try {
      const { doc: opened, summary } = await importFileToPs26Doc(file);
      setDocs((prev) => [...prev, opened]);
      setActiveDocId(opened.id);
      setShowWelcome(false);
      setTimeout(() => fitZoom(opened.width, opened.height), 40);
      setStatusMsg(summary);
    } catch (err) {
      setStatusMsg(
        err instanceof Error
          ? err.message
          : 'Không đọc được tệp này — bạn có thể thử tab "Photosop Pro" dự phòng.'
      );
    } finally {
      setBusyMsg(null);
    }
  };

  const handlePlaceImageAsLayer = async (file: File) => {
    if (!activeDoc) {
      await handleOpenFile(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(
          1,
          (activeDoc.width * 0.85) / Math.max(1, img.naturalWidth),
          (activeDoc.height * 0.85) / Math.max(1, img.naturalHeight)
        );
        const w = Math.round(img.naturalWidth * scale);
        const h = Math.round(img.naturalHeight * scale);
        const c = createBlankCanvas(activeDoc.width, activeDoc.height);
        c.getContext("2d")?.drawImage(
          img,
          Math.round((activeDoc.width - w) / 2),
          Math.round((activeDoc.height - h) / 2),
          w,
          h
        );
        const newLayer: Ps26Layer = {
          id: createPs26Id("img"),
          name: file.name.replace(/\.[^.]+$/, "").slice(0, 28) || "Ảnh chèn",
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: "source-over",
          x: 0,
          y: 0,
          canvas: c,
        };
        updateActiveDoc((d) =>
          pushHistory(
            { ...d, layers: [...d.layers, newLayer], activeLayerId: newLayer.id, editingMask: false },
            `Chèn ảnh ${newLayer.name}`
          )
        );
        setRenderTick((t) => t + 1);
        setStatusMsg(`Đã chèn "${file.name}" thành Layer mới!`);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const handleExport = async (fmt: "psd" | "png" | "jpg" | "webp" | "pdf") => {
    if (!activeDoc) return;
    setBusyMsg(`Đang xuất định dạng .${fmt.toUpperCase()}...`);
    try {
      await exportPs26Doc(activeDoc, fmt);
      setStatusMsg(
        fmt === "psd"
          ? `Đã lưu tệp .PSD (${activeDoc.layers.length} lớp độc lập — mở được ngay trong Photoshop)!`
          : `Đã xuất tệp .${fmt.toUpperCase()} thành công!`
      );
    } catch {
      setStatusMsg(`Lỗi khi xuất .${fmt.toUpperCase()}.`);
    } finally {
      setBusyMsg(null);
    }
  };

  // ==================== UNDO / REDO / HISTORY ====================
  const handleRestoreHistory = useCallback(
    async (idx: number) => {
      if (!activeDoc) return;
      const item = activeDoc.history[idx];
      if (!item) return;
      const restored = await restoreHistoryItem(activeDoc, item, idx);
      setDocs((prev) => prev.map((d) => (d.id === activeDoc.id ? restored : d)));
      setRenderTick((t) => t + 1);
      setStatusMsg(`Đã khôi phục bước lịch sử #${idx + 1}: ${item.label}`);
    },
    [activeDoc]
  );

  const handleUndo = useCallback(() => {
    if (!activeDoc || activeDoc.historyIndex <= 0) return;
    void handleRestoreHistory(activeDoc.historyIndex - 1);
  }, [activeDoc, handleRestoreHistory]);

  const handleRedo = useCallback(() => {
    if (!activeDoc || activeDoc.historyIndex >= activeDoc.history.length - 1) return;
    void handleRestoreHistory(activeDoc.historyIndex + 1);
  }, [activeDoc, handleRestoreHistory]);

  // ==================== THAO TÁC LAYER & FILTER & ADJUSTMENTS ====================
  const handleAddNewLayer = () => {
    if (!activeDoc) return;
    const layer: Ps26Layer = {
      id: createPs26Id("lyr"),
      name: `Layer ${activeDoc.layers.length + 1}`,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: "source-over",
      x: 0,
      y: 0,
      canvas: createBlankCanvas(activeDoc.width, activeDoc.height),
    };
    updateActiveDoc((d) =>
      pushHistory(
        { ...d, layers: [...d.layers, layer], activeLayerId: layer.id, editingMask: false },
        `Thêm ${layer.name}`
      )
    );
    setRenderTick((t) => t + 1);
  };

  const handleDuplicateLayer = useCallback(() => {
    if (!activeDoc || !activeLayer) return;
    const dup = copySelectionToNewLayer(
      activeLayer,
      activeDoc.selection,
      activeDoc.width,
      activeDoc.height
    );
    updateActiveDoc((d) =>
      pushHistory(
        { ...d, layers: [...d.layers, dup], activeLayerId: dup.id, editingMask: false },
        activeDoc.selection ? "Nhân bản vùng chọn (Ctrl+J)" : `Nhân bản ${activeLayer.name}`
      )
    );
    setRenderTick((t) => t + 1);
    setStatusMsg(
      activeDoc.selection
        ? "Đã trích xuất vùng chọn thành Layer mới (Ctrl+J)!"
        : `Đã nhân bản "${activeLayer.name}"!`
    );
  }, [activeDoc, activeLayer, updateActiveDoc, pushHistory]);

  const handleDeleteLayer = () => {
    if (!activeDoc || !activeLayer || activeDoc.layers.length <= 1 || activeLayer.locked) return;
    updateActiveDoc((d) => {
      const rem = d.layers.filter((l) => l.id !== activeLayer.id);
      return pushHistory(
        { ...d, layers: rem, activeLayerId: rem[rem.length - 1]?.id ?? "", editingMask: false },
        `Xóa ${activeLayer.name}`
      );
    });
    setRenderTick((t) => t + 1);
  };

  const handleMergeDown = () => {
    if (!activeDoc || !activeLayer || activeDoc.layers.length < 2) return;
    const idx = activeDoc.layers.findIndex((l) => l.id === activeLayer.id);
    if (idx <= 0) return;
    const lower = activeDoc.layers[idx - 1];
    if (!lower) return;

    const merged = cloneCanvas(lower.canvas);
    const ctx = merged.getContext("2d");
    if (ctx) {
      ctx.save();
      ctx.globalAlpha = activeLayer.opacity;
      ctx.globalCompositeOperation = activeLayer.blendMode;
      ctx.drawImage(activeLayer.canvas, activeLayer.x - lower.x, activeLayer.y - lower.y);
      ctx.restore();
    }

    updateActiveDoc((d) => {
      const nextLayers = d.layers
        .map((l) => (l.id === lower.id ? { ...l, canvas: merged } : l))
        .filter((l) => l.id !== activeLayer.id);
      return pushHistory(
        { ...d, layers: nextLayers, activeLayerId: lower.id, editingMask: false },
        `Gộp ${activeLayer.name} xuống ${lower.name}`
      );
    });
    setRenderTick((t) => t + 1);
    setStatusMsg(`Đã gộp "${activeLayer.name}" xuống "${lower.name}"!`);
  };

  const handleFlattenAll = () => {
    if (!activeDoc || activeDoc.layers.length < 2) return;
    const comp = buildCompositeCanvas(activeDoc, false);
    const flatLayer: Ps26Layer = {
      id: createPs26Id("flat"),
      name: "Background (Gộp phẳng)",
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: "source-over",
      x: 0,
      y: 0,
      canvas: comp,
    };
    updateActiveDoc((d) =>
      pushHistory(
        { ...d, layers: [flatLayer], activeLayerId: flatLayer.id, editingMask: false },
        "Gộp phẳng toàn bộ (Flatten Image)"
      )
    );
    setRenderTick((t) => t + 1);
  };

  const handleToggleLayerMask = () => {
    if (!activeDoc || !activeLayer) return;
    updateActiveDoc((d) => {
      const nextLayers = d.layers.map((l) => {
        if (l.id !== activeLayer.id) return l;
        if (l.maskCanvas) {
          return { ...l, maskEnabled: !l.maskEnabled };
        }
        return {
          ...l,
          maskCanvas: createBlankCanvas(l.canvas.width, l.canvas.height, "#ffffff"),
          maskEnabled: true,
        };
      });
      const enabledNow = !activeLayer.maskCanvas || !activeLayer.maskEnabled;
      return pushHistory(
        { ...d, layers: nextLayers, editingMask: enabledNow },
        enabledNow ? `Thêm Mặt nạ lớp (${activeLayer.name})` : "Tắt Mặt nạ lớp"
      );
    });
    setRenderTick((t) => t + 1);
    setStatusMsg("Layer Mask: Dùng Cọ (B) màu ĐEN để che khuất, màu TRẮNG để hiện lại ảnh gốc!");
  };

  const handleRunFilter = (filterId: Ps26FilterId, label: string) => {
    if (!activeDoc || !activeLayer || activeLayer.locked) return;
    applyPixelFilterToLayer(
      activeLayer,
      filterId,
      activeDoc.selection,
      activeDoc.width,
      activeDoc.height
    );
    updateActiveDoc((d) => pushHistory({ ...d }, `Bộ lọc: ${label}`));
    setRenderTick((t) => t + 1);
    setStatusMsg(`Đã áp dụng bộ lọc ${label} lên "${activeLayer.name}"!`);
  };

  const handleAiRemoveBg = async () => {
    if (!activeDoc || !activeLayer || activeLayer.locked || removingBg) return;
    setRemovingBg(true);
    setStatusMsg("Đang chạy AI tách nền HD trực tiếp trên lớp hiện tại...");
    const srcUrl = activeLayer.canvas.toDataURL("image/png");
    const res = await removeBackgroundOneClick(srcUrl);
    setRemovingBg(false);
    if (res.ok && res.dataUrl) {
      const img = new Image();
      img.onload = () => {
        const ctx = activeLayer.canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, activeLayer.canvas.width, activeLayer.canvas.height);
          ctx.drawImage(img, 0, 0, activeLayer.canvas.width, activeLayer.canvas.height);
        }
        updateActiveDoc((d) => pushHistory({ ...d }, "AI Tách nền PNG"));
        setRenderTick((t) => t + 1);
        setStatusMsg("✨ " + res.message);
      };
      img.src = res.dataUrl;
    } else {
      setStatusMsg(res.message);
    }
  };

  const handleOpenAdjustModal = () => {
    if (!activeLayer || activeLayer.locked) return;
    adjustOrigCanvasRef.current = cloneCanvas(activeLayer.canvas);
    setAdjustParams(DEFAULT_ADJUST_PARAMS);
    setAdjustModalOpen(true);
  };

  const handleAdjustParamChange = (patch: Partial<ColorAdjustParams>) => {
    if (!activeDoc || !activeLayer || !adjustOrigCanvasRef.current) return;
    const next = { ...adjustParams, ...patch };
    setAdjustParams(next);
    applyColorAdjustmentsToCanvas(adjustOrigCanvasRef.current, activeLayer.canvas, next);
    if (activeDoc.selection) {
      applySelectionMaskGuard(
        adjustOrigCanvasRef.current,
        activeLayer.canvas,
        activeLayer.x,
        activeLayer.y,
        activeDoc.selection,
        activeDoc.width,
        activeDoc.height
      );
    }
    redrawMainCanvas();
  };

  const handleCommitAdjustments = () => {
    if (!activeDoc) return;
    adjustOrigCanvasRef.current = null;
    setAdjustModalOpen(false);
    updateActiveDoc((d) => pushHistory({ ...d }, "Chỉnh màu Adjustments"));
    setRenderTick((t) => t + 1);
    setStatusMsg("Đã áp dụng chỉnh màu lên lớp!");
  };

  const handleCancelAdjustments = () => {
    if (activeLayer && adjustOrigCanvasRef.current) {
      const ctx = activeLayer.canvas.getContext("2d");
      if (ctx) {
        ctx.clearRect(0, 0, activeLayer.canvas.width, activeLayer.canvas.height);
        ctx.drawImage(adjustOrigCanvasRef.current, 0, 0);
      }
      redrawMainCanvas();
    }
    adjustOrigCanvasRef.current = null;
    setAdjustModalOpen(false);
  };

  const handleApplyCrop = () => {
    if (!activeDoc || !dragBox || dragBox.w < 20 || dragBox.h < 20) return;
    const cx = Math.max(0, Math.round(dragBox.x));
    const cy = Math.max(0, Math.round(dragBox.y));
    const cw = Math.min(activeDoc.width - cx, Math.round(dragBox.w));
    const ch = Math.min(activeDoc.height - cy, Math.round(dragBox.h));
    if (cw < 20 || ch < 20) return;

    const croppedLayers = activeDoc.layers.map((l) => {
      const c = createBlankCanvas(cw, ch);
      c.getContext("2d")?.drawImage(l.canvas, l.x - cx, l.y - cy);
      let m: HTMLCanvasElement | undefined;
      if (l.maskCanvas) {
        m = createBlankCanvas(cw, ch, "#ffffff");
        m.getContext("2d")?.drawImage(l.maskCanvas, l.x - cx, l.y - cy);
      }
      return { ...l, x: 0, y: 0, canvas: c, maskCanvas: m };
    });

    updateActiveDoc((d) =>
      pushHistory(
        { ...d, width: cw, height: ch, layers: croppedLayers, selection: null },
        `Cắt khung Crop (${cw}×${ch})`
      )
    );
    setDragBox(null);
    setRenderTick((t) => t + 1);
    setStatusMsg(`Đã cắt ảnh về kích thước ${cw} × ${ch} px!`);
  };

  const handleCommitInlineText = () => {
    if (!activeDoc || !textInputPos) return;
    const text = textInputPos.value.trim();
    if (!text) {
      setTextInputPos(null);
      return;
    }
    const c = createBlankCanvas(activeDoc.width, activeDoc.height);
    const ctx = c.getContext("2d");
    if (ctx) {
      ctx.font = `700 ${textFontSize}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
      ctx.fillStyle = fgColor;
      ctx.textBaseline = "top";
      text.split("\n").forEach((line, idx) => {
        ctx.fillText(line, textInputPos.x, textInputPos.y + idx * textFontSize * 1.25);
      });
    }
    const layer: Ps26Layer = {
      id: createPs26Id("txt"),
      name: `T: ${text.slice(0, 22)}`,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: "source-over",
      x: 0,
      y: 0,
      canvas: c,
    };
    updateActiveDoc((d) =>
      pushHistory(
        { ...d, layers: [...d.layers, layer], activeLayerId: layer.id, editingMask: false },
        `Thêm chữ "${text.slice(0, 16)}"`
      )
    );
    setTextInputPos(null);
    setRenderTick((t) => t + 1);
  };

  // ==================== PHÍM TẮT CHUẨN PHOTOSHOP CS6 & PHOTOPEA ====================
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showWelcome || !activeDoc) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && k === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && k === "y") {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && k === "o") {
        e.preventDefault();
        openFileInputRef.current?.click();
      } else if ((e.ctrlKey || e.metaKey) && k === "a") {
        e.preventDefault();
        const sel = createRectSelection(activeDoc.width, activeDoc.height, 0, 0, activeDoc.width, activeDoc.height, false);
        updateActiveDoc((d) => ({ ...d, selection: sel }));
      } else if ((e.ctrlKey || e.metaKey) && k === "d") {
        e.preventDefault();
        updateActiveDoc((d) => ({ ...d, selection: null }));
        setDragBox(null);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && k === "i") {
        e.preventDefault();
        const inv = invertPs26Selection(activeDoc.selection, activeDoc.width, activeDoc.height);
        updateActiveDoc((d) => ({ ...d, selection: inv }));
      } else if ((e.ctrlKey || e.metaKey) && k === "j") {
        e.preventDefault();
        handleDuplicateLayer();
      } else if ((e.ctrlKey || e.metaKey) && k === "0") {
        e.preventDefault();
        fitZoom(activeDoc.width, activeDoc.height);
      } else if ((e.key === "Delete" || e.key === "Backspace") && activeDoc.selection && activeLayer && !activeLayer.locked) {
        e.preventDefault();
        eraseSelectedPixels(activeLayer, activeDoc.selection, activeDoc.width, activeDoc.height);
        updateActiveDoc((d) => pushHistory({ ...d }, "Xóa pixel trong vùng chọn"));
        setRenderTick((t) => t + 1);
      } else if (k === "[") {
        setBrushSize((s) => Math.max(2, s - 6));
      } else if (k === "]") {
        setBrushSize((s) => Math.min(200, s + 6));
      } else if (!e.ctrlKey && !e.metaKey) {
        if (k === "v") setTool("move");
        else if (k === "m") setTool((t) => (t === "rect-select" ? "ellipse-select" : "rect-select"));
        else if (k === "l") setTool("lasso");
        else if (k === "w") setTool("wand");
        else if (k === "c") setTool("crop");
        else if (k === "i") setTool("eyedropper");
        else if (k === "j") setTool("heal");
        else if (k === "b") setTool("brush");
        else if (k === "s") setTool("clone");
        else if (k === "e") setTool("eraser");
        else if (k === "g") setTool("gradient");
        else if (k === "k") setTool("bucket");
        else if (k === "r") setTool("blur");
        else if (k === "o") setTool((t) => (t === "dodge" ? "burn" : "dodge"));
        else if (k === "t") setTool("text");
        else if (k === "u") setTool("shape");
        else if (k === "h") setTool("hand");
        else if (k === "z") setTool("zoom");
        else if (k === "x") {
          setFgColor(bgColor);
          setBgColor(fgColor);
        } else if (k === "d") {
          setFgColor("#000000");
          setBgColor("#ffffff");
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    showWelcome,
    activeDoc,
    activeLayer,
    fgColor,
    bgColor,
    handleUndo,
    handleRedo,
    handleDuplicateLayer,
    updateActiveDoc,
    pushHistory,
    fitZoom,
  ]);

  // ==================== TƯƠNG TÁC CON TRỎ TRÊN CANVAS PIXEL ====================
  const clientToDoc = (clientX: number, clientY: number) => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.round((clientX - rect.left) / zoom),
      y: Math.round((clientY - rect.top) / zoom),
    };
  };

  const getPaintTargetCanvas = (): HTMLCanvasElement | null => {
    if (!activeDoc || !activeLayer || activeLayer.locked) return null;
    if (activeDoc.editingMask && activeLayer.maskCanvas && activeLayer.maskEnabled) {
      return activeLayer.maskCanvas;
    }
    return activeLayer.canvas;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeDoc) return;
    const pt = clientToDoc(e.clientX, e.clientY);

    if (tool === "zoom") {
      e.preventDefault();
      setZoom((z) =>
        e.altKey ? Math.max(0.15, +(z - 0.15).toFixed(2)) : Math.min(4, +(z + 0.15).toFixed(2))
      );
      return;
    }

    if (tool === "eyedropper") {
      const ctx = displayCanvasRef.current?.getContext("2d");
      if (ctx) {
        const px = Math.max(0, Math.min(activeDoc.width - 1, pt.x));
        const py = Math.max(0, Math.min(activeDoc.height - 1, pt.y));
        const d = ctx.getImageData(px, py, 1, 1).data;
        const hex = rgbToHex(d[0] ?? 0, d[1] ?? 0, d[2] ?? 0);
        setFgColor(hex);
        setStatusMsg(`Hút màu ${hex.toUpperCase()} tại (${px}, ${py}) vào ô Foreground!`);
      }
      return;
    }

    if (tool === "text") {
      setTextInputPos({ x: pt.x, y: pt.y, value: "" });
      return;
    }

    if (tool === "wand") {
      if (!activeLayer) return;
      const sel = createMagicWandSelection(
        activeDoc,
        activeLayer,
        pt.x,
        pt.y,
        tolerance,
        contiguous
      );
      updateActiveDoc((d) => ({ ...d, selection: sel }));
      setStatusMsg(
        sel
          ? `Magic Wand: Đã chọn vùng ${sel.bounds.w}×${sel.bounds.h} px — nhấn Delete để xóa hoặc Ctrl+J để tách lớp!`
          : "Không tìm thấy vùng chọn phù hợp."
      );
      return;
    }

    if (tool === "bucket") {
      if (!activeLayer || activeLayer.locked) return;
      floodFillOnLayer(
        activeLayer,
        pt.x,
        pt.y,
        fgColor,
        tolerance,
        activeDoc.selection,
        activeDoc.width,
        activeDoc.height
      );
      updateActiveDoc((d) => pushHistory({ ...d }, `Đổ màu ${fgColor.toUpperCase()}`));
      setRenderTick((t) => t + 1);
      return;
    }

    if (tool === "clone" && e.altKey) {
      e.preventDefault();
      setCloneSource({ x: pt.x, y: pt.y });
      setStatusMsg(`Clone Stamp: Đã đặt điểm lấy mẫu nguồn tại (${pt.x}, ${pt.y})!`);
      return;
    }

    if (tool === "rect-select" || tool === "ellipse-select" || tool === "crop" || tool === "shape") {
      setDragBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
      pointerStateRef.current = {
        active: true,
        tool,
        startX: pt.x,
        startY: pt.y,
        lastX: pt.x,
        lastY: pt.y,
        layerOrigX: 0,
        layerOrigY: 0,
        beforeCanvas: null,
        cloneBaseCanvas: null,
        cloneOffsetX: 0,
        cloneOffsetY: 0,
      };
      return;
    }

    if (tool === "lasso") {
      setLassoPts([pt]);
      pointerStateRef.current = {
        active: true,
        tool,
        startX: pt.x,
        startY: pt.y,
        lastX: pt.x,
        lastY: pt.y,
        layerOrigX: 0,
        layerOrigY: 0,
        beforeCanvas: null,
        cloneBaseCanvas: null,
        cloneOffsetX: 0,
        cloneOffsetY: 0,
      };
      return;
    }

    if (tool === "gradient") {
      setGradLine({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
      pointerStateRef.current = {
        active: true,
        tool,
        startX: pt.x,
        startY: pt.y,
        lastX: pt.x,
        lastY: pt.y,
        layerOrigX: 0,
        layerOrigY: 0,
        beforeCanvas: null,
        cloneBaseCanvas: null,
        cloneOffsetX: 0,
        cloneOffsetY: 0,
      };
      return;
    }

    if (tool === "move") {
      if (!activeLayer || activeLayer.locked) return;
      pointerStateRef.current = {
        active: true,
        tool,
        startX: pt.x,
        startY: pt.y,
        lastX: pt.x,
        lastY: pt.y,
        layerOrigX: activeLayer.x,
        layerOrigY: activeLayer.y,
        beforeCanvas: null,
        cloneBaseCanvas: null,
        cloneOffsetX: 0,
        cloneOffsetY: 0,
      };
      return;
    }

    // Các công cụ vẽ pixel trực tiếp (Brush, Eraser, Clone Stamp, Spot Heal, Blur, Dodge, Burn)
    const target = getPaintTargetCanvas();
    if (!target || !activeLayer) {
      setStatusMsg("Lớp đang chọn bị khóa hoặc chưa hợp lệ.");
      return;
    }

    const before = cloneCanvas(target);
    const lx = pt.x - activeLayer.x;
    const ly = pt.y - activeLayer.y;

    let cloneBase: HTMLCanvasElement | null = null;
    let cloneOffX = 0;
    let cloneOffY = 0;

    if (tool === "clone") {
      if (!cloneSource) {
        setStatusMsg("Clone Stamp (S): Giữ phím Alt + Click vào vùng cần sao chép trước!");
        return;
      }
      cloneBase = cloneCanvas(target);
      cloneOffX = cloneSource.x - pt.x;
      cloneOffY = cloneSource.y - pt.y;
      cloneStampDab(
        cloneBase,
        target,
        lx + cloneOffX,
        ly + cloneOffY,
        lx,
        ly,
        brushSize,
        brushOpacity / 100
      );
    } else if (tool === "brush" || tool === "eraser") {
      paintBrushDab(
        target,
        lx,
        ly,
        brushSize,
        brushHardness,
        brushOpacity / 100,
        fgColor,
        tool === "eraser"
      );
    } else if (tool === "heal") {
      spotHealDab(target, lx, ly, brushSize);
    } else if (tool === "blur") {
      localBlurDab(target, lx, ly, brushSize, brushOpacity / 100);
    } else if (tool === "dodge" || tool === "burn") {
      dodgeBurnDab(target, lx, ly, brushSize, tool, (brushOpacity / 100) * 0.25);
    }

    if (activeDoc.selection) {
      applySelectionMaskGuard(
        before,
        target,
        activeLayer.x,
        activeLayer.y,
        activeDoc.selection,
        activeDoc.width,
        activeDoc.height
      );
    }
    redrawMainCanvas();

    pointerStateRef.current = {
      active: true,
      tool,
      startX: pt.x,
      startY: pt.y,
      lastX: pt.x,
      lastY: pt.y,
      layerOrigX: activeLayer.x,
      layerOrigY: activeLayer.y,
      beforeCanvas: before,
      cloneBaseCanvas: cloneBase,
      cloneOffsetX: cloneOffX,
      cloneOffsetY: cloneOffY,
    };
  };

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (!activeDoc) return;
      const pt = clientToDoc(e.clientX, e.clientY);
      setCursorDocPt(pt);

      const st = pointerStateRef.current;
      if (!st || !st.active) return;

      if (
        st.tool === "rect-select" ||
        st.tool === "ellipse-select" ||
        st.tool === "crop" ||
        st.tool === "shape"
      ) {
        setDragBox({
          x: Math.min(st.startX, pt.x),
          y: Math.min(st.startY, pt.y),
          w: Math.abs(pt.x - st.startX),
          h: Math.abs(pt.y - st.startY),
        });
        return;
      }

      if (st.tool === "lasso") {
        setLassoPts((prev) => [...prev, pt]);
        return;
      }

      if (st.tool === "gradient") {
        setGradLine({ x1: st.startX, y1: st.startY, x2: pt.x, y2: pt.y });
        return;
      }

      if (st.tool === "move" && activeLayer) {
        const dx = pt.x - st.startX;
        const dy = pt.y - st.startY;
        activeLayer.x = st.layerOrigX + dx;
        activeLayer.y = st.layerOrigY + dy;
        redrawMainCanvas();
        return;
      }

      const target = getPaintTargetCanvas();
      if (!target || !activeLayer) return;
      const lx1 = st.lastX - activeLayer.x;
      const ly1 = st.lastY - activeLayer.y;
      const lx2 = pt.x - activeLayer.x;
      const ly2 = pt.y - activeLayer.y;

      if (st.tool === "brush" || st.tool === "eraser") {
        paintLineStroke(
          target,
          lx1,
          ly1,
          lx2,
          ly2,
          brushSize,
          brushHardness,
          brushOpacity / 100,
          fgColor,
          st.tool === "eraser"
        );
      } else if (st.tool === "clone" && st.cloneBaseCanvas) {
        cloneStampDab(
          st.cloneBaseCanvas,
          target,
          lx2 + st.cloneOffsetX,
          ly2 + st.cloneOffsetY,
          lx2,
          ly2,
          brushSize,
          brushOpacity / 100
        );
      } else if (st.tool === "heal") {
        spotHealDab(target, lx2, ly2, brushSize);
      } else if (st.tool === "blur") {
        localBlurDab(target, lx2, ly2, brushSize, brushOpacity / 100);
      } else if (st.tool === "dodge" || st.tool === "burn") {
        dodgeBurnDab(target, lx2, ly2, brushSize, st.tool, (brushOpacity / 100) * 0.22);
      }

      if (activeDoc.selection && st.beforeCanvas) {
        applySelectionMaskGuard(
          st.beforeCanvas,
          target,
          activeLayer.x,
          activeLayer.y,
          activeDoc.selection,
          activeDoc.width,
          activeDoc.height
        );
      }
      st.lastX = pt.x;
      st.lastY = pt.y;
      redrawMainCanvas();
    };

    const onUp = () => {
      const st = pointerStateRef.current;
      if (!st || !st.active || !activeDoc) return;
      pointerStateRef.current = null;

      if ((st.tool === "rect-select" || st.tool === "ellipse-select") && dragBox) {
        const sel = createRectSelection(
          activeDoc.width,
          activeDoc.height,
          dragBox.x,
          dragBox.y,
          dragBox.w,
          dragBox.h,
          st.tool === "ellipse-select"
        );
        updateActiveDoc((d) => ({ ...d, selection: sel }));
        setDragBox(null);
        return;
      }

      if (st.tool === "lasso") {
        const sel = createLassoSelection(activeDoc.width, activeDoc.height, lassoPts);
        updateActiveDoc((d) => ({ ...d, selection: sel }));
        setLassoPts([]);
        return;
      }

      if (st.tool === "gradient" && gradLine && activeLayer && !activeLayer.locked) {
        drawGradientOnLayer(
          activeLayer,
          gradLine.x1,
          gradLine.y1,
          gradLine.x2,
          gradLine.y2,
          fgColor,
          bgColor,
          gradientRadial,
          activeDoc.selection,
          activeDoc.width,
          activeDoc.height
        );
        setGradLine(null);
        updateActiveDoc((d) => pushHistory({ ...d }, "Đổ chuyển sắc Gradient"));
        setRenderTick((t) => t + 1);
        return;
      }

      if (st.tool === "shape" && dragBox && dragBox.w > 4 && dragBox.h > 4) {
        const c = createBlankCanvas(activeDoc.width, activeDoc.height);
        const ctx = c.getContext("2d");
        if (ctx) {
          ctx.fillStyle = fgColor;
          ctx.strokeStyle = bgColor;
          ctx.lineWidth = 3;
          ctx.beginPath();
          if (shapeKind === "rect") {
            ctx.rect(dragBox.x, dragBox.y, dragBox.w, dragBox.h);
          } else {
            ctx.ellipse(
              dragBox.x + dragBox.w / 2,
              dragBox.y + dragBox.h / 2,
              dragBox.w / 2,
              dragBox.h / 2,
              0,
              0,
              Math.PI * 2
            );
          }
          ctx.fill();
          ctx.stroke();
        }
        const shapeLayer: Ps26Layer = {
          id: createPs26Id("shp"),
          name: shapeKind === "rect" ? "Hình chữ nhật" : "Hình Elip",
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: "source-over",
          x: 0,
          y: 0,
          canvas: c,
        };
        updateActiveDoc((d) =>
          pushHistory(
            { ...d, layers: [...d.layers, shapeLayer], activeLayerId: shapeLayer.id, editingMask: false },
            `Vẽ ${shapeLayer.name}`
          )
        );
        setDragBox(null);
        setRenderTick((t) => t + 1);
        return;
      }

      if (st.tool === "move") {
        updateActiveDoc((d) => pushHistory({ ...d }, "Di chuyển Layer"));
        setRenderTick((t) => t + 1);
        return;
      }

      if (
        st.tool === "brush" ||
        st.tool === "eraser" ||
        st.tool === "clone" ||
        st.tool === "heal" ||
        st.tool === "blur" ||
        st.tool === "dodge" ||
        st.tool === "burn"
      ) {
        const lblMap: Record<string, string> = {
          brush: activeDoc.editingMask ? "Vẽ Layer Mask" : "Cọ vẽ Brush",
          eraser: "Tẩy Eraser",
          clone: "Nhân bản Clone Stamp",
          heal: "Xóa khuyết điểm Spot Heal",
          blur: "Làm mờ cục bộ Blur",
          dodge: "Làm sáng Dodge",
          burn: "Làm tối Burn",
        };
        updateActiveDoc((d) => pushHistory({ ...d }, lblMap[st.tool] || "Vẽ pixel"));
        setRenderTick((t) => t + 1);
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  });

  const rulerX = activeDoc
    ? Array.from({ length: Math.ceil(activeDoc.width / 100) + 1 }, (_, i) => i * 100)
    : [];
  const rulerY = activeDoc
    ? Array.from({ length: Math.ceil(activeDoc.height / 100) + 1 }, (_, i) => i * 100)
    : [];

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#1e1e20] text-[#e5e7eb] overflow-hidden relative">
      {/* Input ẩn đọc tệp .PSD/.AI/.PDF/.SVG/Ảnh */}
      <input
        ref={openFileInputRef}
        type="file"
        accept=".psd,.ai,.pdf,.svg,.png,.jpg,.jpeg,.webp,.gif,.bmp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleOpenFile(f);
          e.target.value = "";
        }}
        className="hidden"
      />
      <input
        ref={placeImageInputRef}
        type="file"
        accept="image/*,.svg"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handlePlaceImageAsLayer(f);
          e.target.value = "";
        }}
        className="hidden"
      />

      {/* ==================== THANH MENU CHUẨN PHOTOPEA + PHOTOSHOP CS6 ==================== */}
      <div className="h-8 bg-[#2c2c30] border-b border-[#19191b] px-2.5 flex items-center justify-between gap-2 shrink-0 z-30 text-[11px]">
        <div className="flex items-center gap-0.5 min-w-0">
          {(
            [
              { key: "file", label: "Tệp" },
              { key: "edit", label: "Chỉnh sửa" },
              { key: "image", label: "Hình ảnh" },
              { key: "layer", label: "Layer" },
              { key: "select", label: "Lựa chọn" },
              { key: "filter", label: "Bộ lọc" },
              { key: "view", label: "Xem" },
            ] as const
          ).map((m) => (
            <div
              key={m.key}
              className="relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === m.key ? null : m.key)}
                className={
                  "px-2 py-0.5 rounded transition cursor-pointer " +
                  (openMenu === m.key
                    ? "bg-teal-500 text-slate-950 font-bold"
                    : "text-gray-200 hover:bg-white/10")
                }
              >
                {m.label}
              </button>

              {openMenu === m.key && (
                <div className="absolute left-0 top-7 w-60 rounded-lg bg-[#252528] border border-[#45454a] shadow-2xl py-1 text-[11px] text-gray-200 z-50">
                  {m.key === "file" && (
                    <>
                      <PsMenuBtn
                        label="Mới (Dự án mới)..."
                        shortcut="Ctrl+N"
                        onClick={() => {
                          setOpenMenu(null);
                          setShowNewModal(true);
                        }}
                      />
                      <PsMenuBtn
                        label="Mở tệp (.PSD, .AI, .PDF, Ảnh)..."
                        shortcut="Ctrl+O"
                        onClick={() => {
                          setOpenMenu(null);
                          openFileInputRef.current?.click();
                        }}
                      />
                      <PsMenuBtn
                        label="Chèn ảnh vào Layer mới..."
                        onClick={() => {
                          setOpenMenu(null);
                          placeImageInputRef.current?.click();
                        }}
                      />
                      <div className="my-1 border-t border-[#3b3b40]" />
                      <PsMenuBtn
                        label="Lưu dưới dạng .PSD (Nhiều Layer)"
                        onClick={() => {
                          setOpenMenu(null);
                          void handleExport("psd");
                        }}
                      />
                      <PsMenuBtn
                        label="Xuất nhanh PNG (Trong suốt)"
                        onClick={() => {
                          setOpenMenu(null);
                          void handleExport("png");
                        }}
                      />
                      <PsMenuBtn
                        label="Xuất JPG (Chất lượng 92%)"
                        onClick={() => {
                          setOpenMenu(null);
                          void handleExport("jpg");
                        }}
                      />
                      <PsMenuBtn
                        label="Xuất WebP tối ưu Web"
                        onClick={() => {
                          setOpenMenu(null);
                          void handleExport("webp");
                        }}
                      />
                      <PsMenuBtn
                        label="Xuất PDF In ấn"
                        onClick={() => {
                          setOpenMenu(null);
                          void handleExport("pdf");
                        }}
                      />
                    </>
                  )}
                  {m.key === "edit" && (
                    <>
                      <PsMenuBtn
                        label="Hoàn tác (Undo)"
                        shortcut="Ctrl+Z"
                        onClick={() => {
                          setOpenMenu(null);
                          handleUndo();
                        }}
                      />
                      <PsMenuBtn
                        label="Làm lại (Redo)"
                        shortcut="Ctrl+Y"
                        onClick={() => {
                          setOpenMenu(null);
                          handleRedo();
                        }}
                      />
                      <div className="my-1 border-t border-[#3b3b40]" />
                      <PsMenuBtn
                        label="Tô màu Foreground vào vùng chọn"
                        onClick={() => {
                          setOpenMenu(null);
                          if (!activeDoc || !activeLayer || activeLayer.locked) return;
                          const before = cloneCanvas(activeLayer.canvas);
                          const ctx = activeLayer.canvas.getContext("2d");
                          if (ctx) {
                            ctx.fillStyle = fgColor;
                            ctx.fillRect(0, 0, activeLayer.canvas.width, activeLayer.canvas.height);
                            applySelectionMaskGuard(
                              before,
                              activeLayer.canvas,
                              activeLayer.x,
                              activeLayer.y,
                              activeDoc.selection,
                              activeDoc.width,
                              activeDoc.height
                            );
                          }
                          updateActiveDoc((d) => pushHistory({ ...d }, "Tô màu Foreground"));
                          setRenderTick((t) => t + 1);
                        }}
                      />
                      <PsMenuBtn
                        label="Xóa pixel trong vùng chọn"
                        shortcut="Delete"
                        onClick={() => {
                          setOpenMenu(null);
                          if (!activeDoc || !activeDoc.selection || !activeLayer || activeLayer.locked) return;
                          eraseSelectedPixels(activeLayer, activeDoc.selection, activeDoc.width, activeDoc.height);
                          updateActiveDoc((d) => pushHistory({ ...d }, "Xóa vùng chọn"));
                          setRenderTick((t) => t + 1);
                        }}
                      />
                    </>
                  )}
                  {m.key === "image" && (
                    <>
                      <PsMenuBtn
                        label="Điều chỉnh Levels / Hue / Màu..."
                        onClick={() => {
                          setOpenMenu(null);
                          handleOpenAdjustModal();
                        }}
                      />
                      <PsMenuBtn
                        label="Tự động cân tương phản (Auto Contrast)"
                        onClick={() => {
                          setOpenMenu(null);
                          handleRunFilter("auto-contrast", "Auto Contrast");
                        }}
                      />
                      <PsMenuBtn
                        label="Đảo màu âm bản (Invert)"
                        onClick={() => {
                          setOpenMenu(null);
                          handleRunFilter("invert", "Đảo màu Invert");
                        }}
                      />
                      <PsMenuBtn
                        label="Khử màu Đen trắng (Desaturate)"
                        onClick={() => {
                          setOpenMenu(null);
                          handleRunFilter("desaturate", "Đen trắng");
                        }}
                      />
                      <div className="my-1 border-t border-[#3b3b40]" />
                      <PsMenuBtn
                        label="✨ AI Tách nền 1 chạm (PNG)"
                        onClick={() => {
                          setOpenMenu(null);
                          void handleAiRemoveBg();
                        }}
                      />
                    </>
                  )}
                  {m.key === "layer" && (
                    <>
                      <PsMenuBtn
                        label="Tạo Layer mới (Trong suốt)"
                        onClick={() => {
                          setOpenMenu(null);
                          handleAddNewLayer();
                        }}
                      />
                      <PsMenuBtn
                        label="Nhân bản Layer / Vùng chọn"
                        shortcut="Ctrl+J"
                        onClick={() => {
                          setOpenMenu(null);
                          handleDuplicateLayer();
                        }}
                      />
                      <PsMenuBtn
                        label="Thêm / Tắt Mặt nạ lớp (Layer Mask)"
                        onClick={() => {
                          setOpenMenu(null);
                          handleToggleLayerMask();
                        }}
                      />
                      <PsMenuBtn
                        label="Gộp xuống lớp dưới (Merge Down)"
                        onClick={() => {
                          setOpenMenu(null);
                          handleMergeDown();
                        }}
                      />
                      <PsMenuBtn
                        label="Gộp phẳng toàn bộ (Flatten Image)"
                        onClick={() => {
                          setOpenMenu(null);
                          handleFlattenAll();
                        }}
                      />
                    </>
                  )}
                  {m.key === "select" && (
                    <>
                      <PsMenuBtn
                        label="Chọn tất cả (Select All)"
                        shortcut="Ctrl+A"
                        onClick={() => {
                          setOpenMenu(null);
                          if (!activeDoc) return;
                          updateActiveDoc((d) => ({
                            ...d,
                            selection: createRectSelection(d.width, d.height, 0, 0, d.width, d.height, false),
                          }));
                        }}
                      />
                      <PsMenuBtn
                        label="Bỏ vùng chọn (Deselect)"
                        shortcut="Ctrl+D"
                        onClick={() => {
                          setOpenMenu(null);
                          updateActiveDoc((d) => ({ ...d, selection: null }));
                        }}
                      />
                      <PsMenuBtn
                        label="Đảo ngược vùng chọn (Inverse)"
                        shortcut="Ctrl+Shift+I"
                        onClick={() => {
                          setOpenMenu(null);
                          if (!activeDoc) return;
                          updateActiveDoc((d) => ({
                            ...d,
                            selection: invertPs26Selection(d.selection, d.width, d.height),
                          }));
                        }}
                      />
                    </>
                  )}
                  {m.key === "filter" && (
                    <>
                      <PsMenuBtn
                        label="Làm mờ Gaussian Blur (4px)"
                        onClick={() => {
                          setOpenMenu(null);
                          handleRunFilter("gaussian-blur", "Gaussian Blur");
                        }}
                      />
                      <PsMenuBtn
                        label="Làm sắc nét Unsharp Mask"
                        onClick={() => {
                          setOpenMenu(null);
                          handleRunFilter("sharpen", "Unsharp Mask");
                        }}
                      />
                      <PsMenuBtn
                        label="Thêm nhiễu phim (Add Noise)"
                        onClick={() => {
                          setOpenMenu(null);
                          handleRunFilter("noise", "Add Noise");
                        }}
                      />
                      <PsMenuBtn
                        label="Khảm điểm ảnh (Mosaic Pixelate)"
                        onClick={() => {
                          setOpenMenu(null);
                          handleRunFilter("pixelate", "Mosaic Pixelate");
                        }}
                      />
                      <PsMenuBtn
                        label="Chạm nổi 3D (Emboss)"
                        onClick={() => {
                          setOpenMenu(null);
                          handleRunFilter("emboss", "Emboss 3D");
                        }}
                      />
                      <PsMenuBtn
                        label="Tối góc điện ảnh (Vignette)"
                        onClick={() => {
                          setOpenMenu(null);
                          handleRunFilter("vignette", "Vignette");
                        }}
                      />
                    </>
                  )}
                  {m.key === "view" && (
                    <>
                      <PsMenuBtn
                        label="Vừa khít màn hình"
                        shortcut="Ctrl+0"
                        onClick={() => {
                          setOpenMenu(null);
                          if (activeDoc) fitZoom(activeDoc.width, activeDoc.height);
                        }}
                      />
                      <PsMenuBtn
                        label={showRulers ? "✓ Ẩn thước đo (Rulers)" : "Hiện thước đo (Rulers)"}
                        onClick={() => {
                          setOpenMenu(null);
                          setShowRulers((v) => !v);
                        }}
                      />
                      <PsMenuBtn
                        label={showGrid ? "✓ Ẩn lưới pixel (Grid)" : "Hiện lưới pixel (Grid)"}
                        onClick={() => {
                          setOpenMenu(null);
                          setShowGrid((v) => !v);
                        }}
                      />
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Bên phải thanh Menu: Trang chủ · Xuất .PSD · Xuất PNG */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowWelcome((v) => !v)}
            className="inline-flex items-center gap-1 rounded bg-[#39393f] hover:bg-[#494950] px-2 py-0.5 text-[11px] font-semibold text-gray-200 cursor-pointer"
          >
            <Home className="w-3 h-3 text-teal-300" />
            <span>{showWelcome && activeDoc ? "Quay lại ảnh" : "Trang chủ"}</span>
          </button>
          {activeDoc && (
            <>
              <button
                type="button"
                onClick={() => void handleExport("psd")}
                className="inline-flex items-center gap-1 rounded bg-teal-600 hover:bg-teal-500 px-2.5 py-0.5 text-[11px] font-extrabold text-white cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>Lưu .PSD</span>
              </button>
              <button
                type="button"
                onClick={() => void handleExport("png")}
                className="inline-flex items-center gap-1 rounded bg-[#0072bc] hover:bg-[#0284c7] px-2.5 py-0.5 text-[11px] font-extrabold text-white cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span className="hidden sm:inline">Xuất PNG</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* ==================== MÀN HÌNH CHÀO PHOTOPRO (GIỐNG PHOTOPEA · LOGO S · 0% QUẢNG CÁO) ==================== */}
      {showWelcome || !activeDoc ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingFile(true);
          }}
          onDragLeave={() => setIsDraggingFile(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDraggingFile(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void handleOpenFile(f);
          }}
          className="flex-1 min-h-0 flex bg-[#2a2d37] overflow-hidden"
        >
          {/* Sidebar trái giống hệt bố cục Photopea */}
          <aside className="w-44 bg-[#22252e] border-r border-white/10 p-2 hidden md:flex flex-col gap-1 text-xs shrink-0">
            <button
              type="button"
              onClick={() => setShowWelcome(true)}
              className="flex items-center gap-2 rounded px-2.5 py-2 bg-white/10 text-white font-bold cursor-pointer"
            >
              <Home className="w-3.5 h-3.5 text-teal-300" />
              <span>Trang chủ</span>
            </button>
            <button
              type="button"
              onClick={() => openFileInputRef.current?.click()}
              className="flex items-center gap-2 rounded px-2.5 py-2 text-gray-300 hover:bg-white/5 hover:text-white cursor-pointer"
            >
              <Monitor className="w-3.5 h-3.5 text-sky-300" />
              <span>Thiết bị này</span>
            </button>
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="flex items-center gap-2 rounded px-2.5 py-2 text-gray-300 hover:bg-white/5 hover:text-white cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-emerald-300" />
              <span>Dự án mới</span>
            </button>

            <div className="my-2 border-t border-white/10" />
            <p className="px-2 text-[10px] font-bold uppercase text-gray-500">
              Hệ sinh thái huy-Photosop
            </p>
            <button
              type="button"
              onClick={() => {
                if (activeDoc) setShowWelcome(false);
                else handleCreateDoc("Ảnh mới-1", 1280, 720, "#ffffff");
              }}
              className="flex items-center gap-2 rounded px-2.5 py-2 text-teal-200 hover:bg-white/5 cursor-pointer"
            >
              <span className="w-4 h-4 rounded bg-teal-500 text-slate-950 font-black text-[10px] flex items-center justify-center">
                S
              </span>
              <span className="font-semibold">Photosop 26 pro</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToDesign26}
              className="flex items-center gap-2 rounded px-2.5 py-2 text-sky-200 hover:bg-white/5 cursor-pointer"
            >
              <span className="w-4 h-4 rounded bg-sky-500 text-slate-950 font-black text-[10px] flex items-center justify-center">
                D
              </span>
              <span>Design 26 Pro</span>
            </button>
            <button
              type="button"
              onClick={onSwitchToBackupPro}
              className="flex items-center gap-2 rounded px-2.5 py-2 text-amber-200 hover:bg-white/5 cursor-pointer"
            >
              <span className="w-4 h-4 rounded bg-amber-400 text-slate-950 font-black text-[10px] flex items-center justify-center">
                P
              </span>
              <span>Photosop Pro (Dự phòng)</span>
            </button>

            <div className="mt-auto rounded-lg bg-teal-500/10 border border-teal-400/25 p-2.5 text-[10px] text-teal-200/90 leading-relaxed">
              <strong className="text-teal-300 block mb-0.5">
                100% Tự viết • 0% Quảng cáo
              </strong>
              Chạy thuần Raster Bitmap + Layer Mask + Marching Ants trực tiếp trên trình duyệt.
            </div>
          </aside>

          {/* Trung tâm màn hình chào: Logo chữ S + Photopro + 3 nút + Kéo thả + 8 format */}
          <div className="flex-1 min-w-0 flex flex-col items-center justify-between py-10 px-6 overflow-y-auto">
            <div className="w-full max-w-2xl flex-1 flex flex-col items-center justify-center gap-7">
              <div className="flex items-center justify-center gap-5">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-[#14b8a6] via-[#0d9488] to-[#0284c7] shadow-2xl border border-teal-200/35 flex items-center justify-center">
                  <span className="font-black text-5xl sm:text-6xl text-white drop-shadow">
                    S
                  </span>
                </div>
                <div className="text-left">
                  <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-none">
                    Photopro
                  </h1>
                  <p className="text-xs sm:text-sm text-teal-200/85 font-semibold mt-1.5">
                    Photosop 26 pro • Biên tập ảnh Raster chuẩn Photoshop CS6 (0% quảng cáo)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowNewModal(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#383c4a] hover:bg-[#474c5e] border border-white/15 px-5 py-2.5 text-sm font-semibold text-white shadow cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-teal-300" />
                  <span>Dự án mới</span>
                </button>
                <button
                  type="button"
                  onClick={() => openFileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-teal-600 to-sky-600 hover:brightness-110 border border-teal-300/30 px-5 py-2.5 text-sm font-bold text-white shadow cursor-pointer"
                >
                  <Monitor className="w-4 h-4" />
                  <span>Mở Tệp từ Máy tính</span>
                </button>
                <button
                  type="button"
                  onClick={onSwitchToDesign26}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#383c4a] hover:bg-[#474c5e] border border-white/15 px-5 py-2.5 text-sm font-semibold text-white shadow cursor-pointer"
                >
                  <ImagePlus className="w-4 h-4 text-sky-300" />
                  <span>Mẫu (Design 26 Pro)</span>
                </button>
              </div>

              <div
                onClick={() => openFileInputRef.current?.click()}
                className={
                  "w-full max-w-xl h-44 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 px-4 text-center transition cursor-pointer " +
                  (isDraggingFile
                    ? "border-teal-400 bg-teal-500/15 text-teal-100"
                    : "border-white/15 bg-black/15 hover:border-teal-400/60 hover:bg-black/25 text-gray-300")
                }
              >
                <span className="text-sm font-bold">
                  {busyMsg ??
                    (isDraggingFile
                      ? "Thả tệp ra để mở ngay trong Photosop 26 pro..."
                      : "Thả bất kỳ file nào ở đây (.PSD, .AI, .PDF, .SVG, .PNG, .JPG...)")}
                </span>
                <span className="text-[11px] text-gray-400">
                  Mở nhiều Layer bitmap thật • Cọ vẽ · Tẩy · Clone Stamp · Magic Wand · Layer Mask · Histogram RGB
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  if (activeDoc) setShowWelcome(false);
                  else handleCreateDoc("Ảnh mới-1", 1280, 720, "#ffffff");
                }}
                className="text-xs font-bold text-teal-300 hover:text-teal-200 underline underline-offset-4 cursor-pointer"
              >
                {activeDoc
                  ? `Quay lại không gian làm việc "${activeDoc.title}" →`
                  : "Tạo trang trắng 1280×720 và vào thẳng Photosop 26 pro →"}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
              {[
                { ext: ".PSD", badge: "PSD", bg: "bg-[#001e36] text-[#31a8ff] border-[#31a8ff]/50" },
                { ext: ".AI", badge: "Ai", bg: "bg-[#330000] text-[#ff9a00] border-[#ff9a00]/50" },
                { ext: ".PDF", badge: "PDF", bg: "bg-rose-950 text-rose-300 border-rose-500/50" },
                { ext: ".SVG", badge: "SVG", bg: "bg-amber-950 text-amber-300 border-amber-400/50" },
                { ext: ".PNG", badge: "PNG", bg: "bg-teal-950 text-teal-300 border-teal-400/50" },
                { ext: ".JPG", badge: "JPG", bg: "bg-sky-950 text-sky-300 border-sky-400/50" },
                { ext: ".WebP", badge: "WebP", bg: "bg-indigo-950 text-indigo-300 border-indigo-400/50" },
              ].map((f) => (
                <button
                  key={f.ext}
                  type="button"
                  onClick={() => openFileInputRef.current?.click()}
                  className="flex flex-col items-center gap-1 group cursor-pointer"
                >
                  <span
                    className={`w-10 h-10 rounded-lg border font-black text-xs flex items-center justify-center shadow group-hover:scale-105 transition ${f.bg}`}
                  >
                    {f.badge}
                  </span>
                  <span className="text-[11px] font-semibold text-gray-300">
                    {f.ext}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* ==================== KHÔNG GIAN BIÊN TẬP RASTER PHOTOSHOP CS6 + PHOTOPEA ==================== */
        <>
          {/* Hàng Options Bar ngữ cảnh */}
          <div className="h-9 bg-[#242428] border-b border-[#3a3a3d] px-3 flex items-center justify-between gap-3 text-[11px] shrink-0 overflow-x-auto">
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="font-extrabold text-teal-300 uppercase tracking-wide">
                {tool === "move"
                  ? "Move (V)"
                  : tool === "rect-select"
                    ? "Vùng chọn chữ nhật (M)"
                    : tool === "ellipse-select"
                      ? "Vùng chọn Elip (M)"
                      : tool === "lasso"
                        ? "Khoanh vùng Lasso (L)"
                        : tool === "wand"
                          ? "Magic Wand (W)"
                          : tool === "crop"
                            ? "Cắt ảnh Crop (C)"
                            : tool === "eyedropper"
                              ? "Hút màu (I)"
                              : tool === "heal"
                                ? "Xóa mụn Spot Heal (J)"
                                : tool === "brush"
                                  ? "Cọ vẽ Brush (B)"
                                  : tool === "clone"
                                    ? "Nhân bản Clone Stamp (S)"
                                    : tool === "eraser"
                                      ? "Tẩy Eraser (E)"
                                      : tool === "gradient"
                                        ? "Chuyển sắc Gradient (G)"
                                        : tool === "bucket"
                                          ? "Thùng sơn Bucket (K)"
                                          : tool === "blur"
                                            ? "Làm mờ cục bộ Blur (R)"
                                            : tool === "dodge"
                                              ? "Làm sáng Dodge (O)"
                                              : tool === "burn"
                                                ? "Làm tối Burn (O)"
                                                : tool === "text"
                                                  ? "Gõ chữ Type (T)"
                                                  : tool === "shape"
                                                    ? "Vẽ hình Shape (U)"
                                                    : tool === "hand"
                                                      ? "Bàn tay (H)"
                                                      : "Thu phóng (Z)"}
              </span>
              <span className="h-4 w-px bg-[#3e3e42]" />

              {/* Tùy chọn cho nhóm cọ pixel */}
              {(tool === "brush" ||
                tool === "eraser" ||
                tool === "clone" ||
                tool === "heal" ||
                tool === "blur" ||
                tool === "dodge" ||
                tool === "burn") && (
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5">
                    <span className="text-gray-300">Cỡ ({brushSize}px):</span>
                    <input
                      type="range"
                      min={2}
                      max={180}
                      value={brushSize}
                      onChange={(e) => setBrushSize(Number(e.target.value))}
                      className="w-24 accent-teal-400"
                    />
                  </label>
                  {(tool === "brush" || tool === "eraser") && (
                    <label className="inline-flex items-center gap-1.5">
                      <span className="text-gray-300">Cứng ({brushHardness}%):</span>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={brushHardness}
                        onChange={(e) => setBrushHardness(Number(e.target.value))}
                        className="w-20 accent-teal-400"
                      />
                    </label>
                  )}
                  <label className="inline-flex items-center gap-1.5">
                    <span className="text-gray-300">Mờ ({brushOpacity}%):</span>
                    <input
                      type="range"
                      min={5}
                      max={100}
                      value={brushOpacity}
                      onChange={(e) => setBrushOpacity(Number(e.target.value))}
                      className="w-20 accent-teal-400"
                    />
                  </label>
                  {tool === "clone" && (
                    <span className="text-amber-300">
                      {cloneSource
                        ? `Nguồn: (${cloneSource.x}, ${cloneSource.y}) — Alt+Click đổi`
                        : "Giữ Alt + Click trên ảnh để lấy mẫu nguồn!"}
                    </span>
                  )}
                  {(tool === "dodge" || tool === "burn") && (
                    <div className="flex items-center bg-[#1b1b1e] rounded p-0.5 border border-[#3c3c40]">
                      <button
                        type="button"
                        onClick={() => setTool("dodge")}
                        className={
                          "px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " +
                          (tool === "dodge" ? "bg-amber-400 text-slate-950" : "text-gray-300")
                        }
                      >
                        Làm sáng (Dodge)
                      </button>
                      <button
                        type="button"
                        onClick={() => setTool("burn")}
                        className={
                          "px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " +
                          (tool === "burn" ? "bg-amber-400 text-slate-950" : "text-gray-300")
                        }
                      >
                        Làm tối (Burn)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {(tool === "wand" || tool === "bucket") && (
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5">
                    <span className="text-gray-300">Dung sai ({tolerance}):</span>
                    <input
                      type="range"
                      min={4}
                      max={110}
                      value={tolerance}
                      onChange={(e) => setTolerance(Number(e.target.value))}
                      className="w-24 accent-teal-400"
                    />
                  </label>
                  {tool === "wand" && (
                    <label className="inline-flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={contiguous}
                        onChange={(e) => setContiguous(e.target.checked)}
                        className="accent-teal-400"
                      />
                      <span>Liền kề (Contiguous)</span>
                    </label>
                  )}
                </div>
              )}

              {(tool === "rect-select" || tool === "ellipse-select") && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTool("rect-select")}
                    className={
                      "px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " +
                      (tool === "rect-select" ? "bg-teal-400 text-slate-950" : "bg-[#323238] text-gray-300")
                    }
                  >
                    Chữ nhật
                  </button>
                  <button
                    type="button"
                    onClick={() => setTool("ellipse-select")}
                    className={
                      "px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " +
                      (tool === "ellipse-select" ? "bg-teal-400 text-slate-950" : "bg-[#323238] text-gray-300")
                    }
                  >
                    Elip / Tròn
                  </button>
                  {activeDoc.selection && (
                    <button
                      type="button"
                      onClick={() => updateActiveDoc((d) => ({ ...d, selection: null }))}
                      className="px-2 py-0.5 rounded bg-rose-600/30 text-rose-200 text-[10px] font-bold cursor-pointer"
                    >
                      Bỏ chọn (Ctrl+D)
                    </button>
                  )}
                </div>
              )}

              {tool === "crop" && (
                <div className="flex items-center gap-2">
                  <span className="text-gray-300">
                    {dragBox && dragBox.w > 20
                      ? `Khung cắt: ${Math.round(dragBox.w)} × ${Math.round(dragBox.h)} px`
                      : "Kéo chuột trên ảnh để chọn khung cắt Crop"}
                  </span>
                  {dragBox && dragBox.w >= 20 && (
                    <>
                      <button
                        type="button"
                        onClick={handleApplyCrop}
                        className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-0.5 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Cắt ngay</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDragBox(null)}
                        className="text-gray-400 hover:text-white cursor-pointer"
                      >
                        Hủy
                      </button>
                    </>
                  )}
                </div>
              )}

              {tool === "gradient" && (
                <div className="flex items-center gap-2">
                  <span
                    className="w-16 h-4 rounded border border-white/30"
                    style={{ background: `linear-gradient(90deg, ${fgColor}, ${bgColor})` }}
                  />
                  <button
                    type="button"
                    onClick={() => setGradientRadial(false)}
                    className={
                      "px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " +
                      (!gradientRadial ? "bg-teal-400 text-slate-950" : "bg-[#323238] text-gray-300")
                    }
                  >
                    Tuyến tính (Linear)
                  </button>
                  <button
                    type="button"
                    onClick={() => setGradientRadial(true)}
                    className={
                      "px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " +
                      (gradientRadial ? "bg-teal-400 text-slate-950" : "bg-[#323238] text-gray-300")
                    }
                  >
                    Tỏa tròn (Radial)
                  </button>
                </div>
              )}

              {tool === "text" && (
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5">
                    <span>Cỡ chữ ({textFontSize}px):</span>
                    <input
                      type="range"
                      min={14}
                      max={160}
                      value={textFontSize}
                      onChange={(e) => setTextFontSize(Number(e.target.value))}
                      className="w-24 accent-teal-400"
                    />
                  </label>
                  <span className="text-gray-400">— Click vào vị trí bất kỳ trên ảnh để gõ chữ</span>
                </div>
              )}

              {tool === "shape" && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShapeKind("rect")}
                    className={
                      "px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " +
                      (shapeKind === "rect" ? "bg-teal-400 text-slate-950" : "bg-[#323238] text-gray-300")
                    }
                  >
                    Chữ nhật
                  </button>
                  <button
                    type="button"
                    onClick={() => setShapeKind("ellipse")}
                    className={
                      "px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " +
                      (shapeKind === "ellipse" ? "bg-teal-400 text-slate-950" : "bg-[#323238] text-gray-300")
                    }
                  >
                    Hình Elip
                  </button>
                </div>
              )}
            </div>

            {/* Phải Options Bar */}
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleUndo}
                disabled={activeDoc.historyIndex <= 0}
                className="p-1 rounded hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                title="Hoàn tác (Ctrl+Z)"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={activeDoc.historyIndex >= activeDoc.history.length - 1}
                className="p-1 rounded hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                title="Làm lại (Ctrl+Y)"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <span className="h-4 w-px bg-[#3c3c40] mx-0.5" />
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.15, +(z - 0.1).toFixed(2)))}
                className="p-1 rounded hover:bg-white/10 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => fitZoom(activeDoc.width, activeDoc.height)}
                className="px-1.5 py-0.5 rounded bg-[#1b1b1e] border border-[#3a3a3d] font-mono text-[10px] cursor-pointer"
              >
                {Math.round(zoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(4, +(z + 0.1).toFixed(2)))}
                className="p-1 rounded hover:bg-white/10 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowRulers((v) => !v)}
                className={
                  "p-1 rounded cursor-pointer " +
                  (showRulers ? "bg-teal-500/20 text-teal-300" : "hover:bg-white/10 text-gray-400")
                }
                title="Thước đo px"
              >
                <Ruler className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setShowGrid((v) => !v)}
                className={
                  "p-1 rounded cursor-pointer " +
                  (showGrid ? "bg-teal-500/20 text-teal-300" : "hover:bg-white/10 text-gray-400")
                }
                title="Lưới pixel"
              >
                <Grid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) void handleOpenFile(f);
            }}
            className="flex-1 min-h-0 flex overflow-hidden"
          >
            {/* ==================== TOOLBOX TRÁI 18 CÔNG CỤ CHUẨN PHOTOSHOP CS6 ==================== */}
            <aside className="w-[64px] bg-[#252527] border-r border-[#3a3a3d] p-1.5 flex flex-col justify-between shrink-0 overflow-y-auto">
              <div className="grid grid-cols-2 gap-1">
                <PsToolBtn active={tool === "move"} title="Move Tool — Di chuyển Layer (V)" onClick={() => setTool("move")}>
                  <MousePointer2 className="w-3.5 h-3.5" />
                </PsToolBtn>
                <PsToolBtn active={tool === "rect-select"} title="Rectangular Marquee — Chọn vùng chữ nhật (M)" onClick={() => setTool("rect-select")}>
                  <BoxSelect className="w-3.5 h-3.5" />
                </PsToolBtn>
                <PsToolBtn active={tool === "ellipse-select"} title="Elliptical Marquee — Chọn vùng Elip (M)" onClick={() => setTool("ellipse-select")}>
                  <Circle className="w-3.5 h-3.5" />
                </PsToolBtn>
                <PsToolBtn active={tool === "lasso"} title="Lasso Tool — Khoanh vùng chọn tự do (L)" onClick={() => setTool("lasso")}>
                  <Lasso className="w-3.5 h-3.5" />
                </PsToolBtn>
                <PsToolBtn active={tool === "wand"} title="Magic Wand — Chọn vùng cùng màu kiến bò (W)" onClick={() => setTool("wand")}>
                  <Wand2 className="w-3.5 h-3.5 text-teal-300" />
                </PsToolBtn>
                <PsToolBtn active={tool === "crop"} title="Crop Tool — Cắt khung ảnh (C)" onClick={() => setTool("crop")}>
                  <Crop className="w-3.5 h-3.5" />
                </PsToolBtn>
                <PsToolBtn active={tool === "eyedropper"} title="Eyedropper — Hút màu thật (I)" onClick={() => setTool("eyedropper")}>
                  <Pipette className="w-3.5 h-3.5" />
                </PsToolBtn>
                <PsToolBtn active={tool === "heal"} title="Spot Healing Brush — Xóa mụn / khuyết điểm (J)" onClick={() => setTool("heal")}>
                  <Bandage className="w-3.5 h-3.5 text-rose-300" />
                </PsToolBtn>
                <PsToolBtn active={tool === "brush"} title="Brush Tool — Cọ vẽ trực tiếp lên pixel (B)" onClick={() => setTool("brush")}>
                  <Paintbrush className="w-3.5 h-3.5" />
                </PsToolBtn>
                <PsToolBtn active={tool === "clone"} title="Clone Stamp — Nhân bản vùng ảnh (Alt+Click lấy mẫu) (S)" onClick={() => setTool("clone")}>
                  <Stamp className="w-3.5 h-3.5 text-amber-300" />
                </PsToolBtn>
                <PsToolBtn active={tool === "eraser"} title="Eraser Tool — Tẩy pixel trực tiếp (E)" onClick={() => setTool("eraser")}>
                  <Eraser className="w-3.5 h-3.5" />
                </PsToolBtn>
                <PsToolBtn active={tool === "gradient"} title="Gradient Tool — Kéo dải chuyển sắc (G)" onClick={() => setTool("gradient")}>
                  <Blend className="w-3.5 h-3.5 text-sky-300" />
                </PsToolBtn>
                <PsToolBtn active={tool === "bucket"} title="Paint Bucket — Đổ màu vùng chọn / cùng màu (K)" onClick={() => setTool("bucket")}>
                  <PaintBucket className="w-3.5 h-3.5 text-emerald-300" />
                </PsToolBtn>
                <PsToolBtn active={tool === "blur"} title="Blur Tool — Làm mờ cục bộ theo đầu cọ (R)" onClick={() => setTool("blur")}>
                  <Droplet className="w-3.5 h-3.5 text-sky-200" />
                </PsToolBtn>
                <PsToolBtn active={tool === "dodge" || tool === "burn"} title="Dodge / Burn — Làm sáng hoặc làm tối cục bộ (O)" onClick={() => setTool(tool === "dodge" ? "burn" : "dodge")}>
                  <Sun className="w-3.5 h-3.5 text-amber-200" />
                </PsToolBtn>
                <PsToolBtn active={tool === "text"} title="Type Tool — Gõ chữ lên ảnh (T)" onClick={() => setTool("text")}>
                  <Type className="w-3.5 h-3.5" />
                </PsToolBtn>
                <PsToolBtn active={tool === "shape"} title="Shape Tool — Vẽ hình chữ nhật / Elip (U)" onClick={() => setTool("shape")}>
                  <Square className="w-3.5 h-3.5" />
                </PsToolBtn>
                <PsToolBtn active={false} title="Mở tệp .PSD / .AI / .PDF / Ảnh (Ctrl+O)" onClick={() => openFileInputRef.current?.click()}>
                  <FolderOpen className="w-3.5 h-3.5 text-teal-300" />
                </PsToolBtn>
                <PsToolBtn active={tool === "hand"} title="Hand Tool (H)" onClick={() => setTool("hand")}>
                  <Hand className="w-3.5 h-3.5" />
                </PsToolBtn>
                <PsToolBtn active={tool === "zoom"} title="Zoom Tool (Z)" onClick={() => setTool("zoom")}>
                  <ZoomIn className="w-3.5 h-3.5" />
                </PsToolBtn>
              </div>

              {/* Ô màu FG / BG chồng chéo kinh điển Photoshop CS6 */}
              <div className="pt-2 border-t border-[#3a3a3d] flex flex-col items-center gap-1">
                <div className="relative w-10 h-10">
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    title="Màu Background (nhấn X để đảo)"
                    className="absolute bottom-0 right-0 w-6 h-6 rounded-xs border border-white/60 cursor-pointer p-0 bg-transparent"
                  />
                  <input
                    type="color"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value)}
                    title="Màu Foreground (nhấn D để đặt Đen/Trắng)"
                    className="absolute top-0 left-0 w-6 h-6 rounded-xs border-2 border-white cursor-pointer p-0 bg-transparent shadow-md z-10"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setFgColor(bgColor);
                      setBgColor(fgColor);
                    }}
                    title="Đảo màu FG/BG (X)"
                    className="absolute top-0 right-0 text-[10px] text-gray-300 hover:text-white leading-none cursor-pointer"
                  >
                    ⇄
                  </button>
                </div>
                <span className="text-[9px] font-mono text-gray-400">FG/BG</span>
              </div>
            </aside>

            {/* ==================== DOCUMENT TABS + RULERS + CANVAS PIXEL ==================== */}
            <main className="flex-1 min-w-0 flex flex-col bg-[#19191c] overflow-hidden">
              {/* Document Tabs */}
              <div className="h-7 bg-[#202024] border-b border-[#3a3a3d] flex items-center px-1 gap-1 shrink-0 overflow-x-auto">
                {docs.map((d) => {
                  const isAct = d.id === activeDoc.id;
                  return (
                    <div
                      key={d.id}
                      onClick={() => {
                        setActiveDocId(d.id);
                        setDragBox(null);
                      }}
                      className={
                        "h-6 px-2.5 rounded-t flex items-center gap-2 text-[11px] border-t border-x cursor-pointer shrink-0 max-w-[230px] " +
                        (isAct
                          ? "bg-[#2c2c30] border-teal-400/70 text-white font-bold"
                          : "bg-[#1a1a1d] border-transparent text-gray-400 hover:text-gray-200")
                      }
                    >
                      <span className="truncate">
                        {d.title}.psd @ {Math.round(zoom * 100)}% (RGB/8)
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const rem = docs.filter((x) => x.id !== d.id);
                          setDocs(rem);
                          if (activeDoc.id === d.id) {
                            setActiveDocId(rem[0]?.id ?? null);
                            if (rem.length === 0) setShowWelcome(true);
                          }
                        }}
                        className="hover:text-rose-400 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setShowNewModal(true)}
                  className="w-6 h-6 rounded hover:bg-white/10 text-gray-400 hover:text-white flex items-center justify-center cursor-pointer"
                  title="Tạo tab dự án mới"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Rulers + Viewport Canvas */}
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                {showRulers && (
                  <div className="h-5 bg-[#232327] border-b border-[#3a3a3d] pl-5 flex items-end overflow-hidden text-[9px] font-mono text-gray-400 shrink-0">
                    <div className="flex items-end">
                      {rulerX.map((tk) => (
                        <div
                          key={tk}
                          style={{ width: Math.max(24, Math.round(100 * zoom)) }}
                          className="border-l border-gray-500/70 pl-0.5 leading-none pb-0.5 shrink-0"
                        >
                          {tk}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex-1 min-h-0 flex overflow-hidden">
                  {showRulers && (
                    <div className="w-5 bg-[#232327] border-r border-[#3a3a3d] overflow-hidden text-[8px] font-mono text-gray-400 shrink-0">
                      {rulerY.map((tk) => (
                        <div
                          key={tk}
                          style={{ height: Math.max(24, Math.round(100 * zoom)) }}
                          className="border-t border-gray-500/70 pt-0.5 text-center leading-none"
                        >
                          {tk}
                        </div>
                      ))}
                    </div>
                  )}

                  <div
                    ref={viewportRef}
                    onPointerDown={handleCanvasPointerDown}
                    onPointerLeave={() => setCursorDocPt(null)}
                    className="flex-1 overflow-auto flex items-center justify-center p-8"
                  >
                    <div
                      style={{
                        width: Math.round(activeDoc.width * zoom),
                        height: Math.round(activeDoc.height * zoom),
                      }}
                      className={
                        "relative shrink-0 shadow-[0_20px_60px_rgba(0,0,0,0.8)] ring-1 ring-white/20 " +
                        (tool === "move"
                          ? "cursor-move"
                          : tool === "zoom"
                            ? "cursor-zoom-in"
                            : tool === "hand"
                              ? "cursor-grab"
                              : tool === "text"
                                ? "cursor-text"
                                : "cursor-crosshair")
                      }
                    >
                      <canvas
                        ref={displayCanvasRef}
                        width={activeDoc.width}
                        height={activeDoc.height}
                        style={{
                          width: Math.round(activeDoc.width * zoom),
                          height: Math.round(activeDoc.height * zoom),
                        }}
                        className="block pointer-events-none"
                      />

                      {/* Lớp phủ Kiến bò Marching Ants cho vùng chọn */}
                      <canvas
                        ref={antsCanvasRef}
                        width={activeDoc.width}
                        height={activeDoc.height}
                        style={{
                          width: Math.round(activeDoc.width * zoom),
                          height: Math.round(activeDoc.height * zoom),
                        }}
                        className="pointer-events-none absolute inset-0 z-20"
                      />

                      {/* Lưới pixel */}
                      {showGrid && (
                        <div
                          className="pointer-events-none absolute inset-0 opacity-30 z-10"
                          style={{
                            backgroundImage:
                              "linear-gradient(to right, rgba(45,212,191,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(45,212,191,0.5) 1px, transparent 1px)",
                            backgroundSize: `${Math.max(16, Math.round(64 * zoom))}px ${Math.max(16, Math.round(64 * zoom))}px`,
                          }}
                        />
                      )}

                      {/* Khung kéo tạm cho Marquee / Crop / Shape */}
                      {dragBox && dragBox.w > 2 && dragBox.h > 2 && (
                        <div
                          style={{
                            left: dragBox.x * zoom,
                            top: dragBox.y * zoom,
                            width: dragBox.w * zoom,
                            height: dragBox.h * zoom,
                            borderRadius:
                              tool === "ellipse-select" ||
                              (tool === "shape" && shapeKind === "ellipse")
                                ? "9999px"
                                : undefined,
                          }}
                          className={
                            "pointer-events-none absolute border-2 border-dashed border-white z-30 " +
                            (tool === "crop"
                              ? "shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
                              : "bg-teal-400/15")
                          }
                        />
                      )}

                      {/* Đường khoanh Lasso đang vẽ */}
                      {lassoPts.length > 1 && (
                        <svg
                          viewBox={`0 0 ${activeDoc.width} ${activeDoc.height}`}
                          className="pointer-events-none absolute inset-0 w-full h-full z-30"
                        >
                          <polyline
                            points={lassoPts.map((p) => `${p.x},${p.y}`).join(" ")}
                            fill="rgba(45,212,191,0.15)"
                            stroke="#ffffff"
                            strokeWidth={2 / zoom}
                            strokeDasharray={`${6 / zoom} ${4 / zoom}`}
                          />
                        </svg>
                      )}

                      {/* Đường kéo Gradient */}
                      {gradLine && (
                        <svg
                          viewBox={`0 0 ${activeDoc.width} ${activeDoc.height}`}
                          className="pointer-events-none absolute inset-0 w-full h-full z-30"
                        >
                          <line
                            x1={gradLine.x1}
                            y1={gradLine.y1}
                            x2={gradLine.x2}
                            y2={gradLine.y2}
                            stroke="#ffffff"
                            strokeWidth={2.5 / zoom}
                          />
                          <circle cx={gradLine.x1} cy={gradLine.y1} r={5 / zoom} fill={fgColor} stroke="#fff" strokeWidth={1.5 / zoom} />
                          <circle cx={gradLine.x2} cy={gradLine.y2} r={5 / zoom} fill={bgColor} stroke="#fff" strokeWidth={1.5 / zoom} />
                        </svg>
                      )}

                      {/* Dấu + điểm lấy mẫu nguồn Clone Stamp */}
                      {tool === "clone" && cloneSource && (
                        <div
                          style={{
                            left: cloneSource.x * zoom - 8,
                            top: cloneSource.y * zoom - 8,
                          }}
                          className="pointer-events-none absolute w-4 h-4 rounded-full border border-amber-300 flex items-center justify-center text-[10px] font-black text-amber-300 z-30"
                        >
                          +
                        </div>
                      )}

                      {/* Vòng tròn hiển thị kích thước đầu cọ thực tế */}
                      {cursorDocPt &&
                        (tool === "brush" ||
                          tool === "eraser" ||
                          tool === "clone" ||
                          tool === "heal" ||
                          tool === "blur" ||
                          tool === "dodge" ||
                          tool === "burn") && (
                          <div
                            style={{
                              left: (cursorDocPt.x - brushSize / 2) * zoom,
                              top: (cursorDocPt.y - brushSize / 2) * zoom,
                              width: Math.max(4, brushSize * zoom),
                              height: Math.max(4, brushSize * zoom),
                            }}
                            className="pointer-events-none absolute rounded-full border border-white/90 shadow-[0_0_0_1px_rgba(0,0,0,0.65)] z-30"
                          />
                        )}

                      {/* Ô gõ chữ trực tiếp trên ảnh khi dùng Type Tool (T) */}
                      {textInputPos && (
                        <div
                          onPointerDown={(e) => e.stopPropagation()}
                          style={{
                            left: Math.max(8, textInputPos.x * zoom),
                            top: Math.max(8, textInputPos.y * zoom),
                          }}
                          className="absolute z-40 bg-[#1e1e22]/95 border border-teal-400 rounded-lg p-2 shadow-2xl flex flex-col gap-1.5 min-w-[200px]"
                        >
                          <textarea
                            autoFocus
                            rows={2}
                            value={textInputPos.value}
                            onChange={(e) =>
                              setTextInputPos({ ...textInputPos, value: e.target.value })
                            }
                            placeholder="Nhập chữ muốn đặt lên ảnh..."
                            className="bg-black/40 border border-white/15 rounded px-2 py-1 text-xs text-white focus:outline-none"
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setTextInputPos(null)}
                              className="px-2 py-0.5 rounded bg-[#35353a] text-[10px] text-gray-300 cursor-pointer"
                            >
                              Hủy
                            </button>
                            <button
                              type="button"
                              onClick={handleCommitInlineText}
                              className="px-2.5 py-0.5 rounded bg-teal-500 text-slate-950 font-bold text-[10px] cursor-pointer"
                            >
                              Đặt chữ
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Thanh trạng thái đáy chuẩn Photoshop CS6 */}
              <div className="h-6 bg-[#252527] border-t border-[#3a3a3d] px-3 flex items-center justify-between text-[10px] text-gray-400 shrink-0">
                <span className="truncate">{busyMsg ?? statusMsg}</span>
                <span className="shrink-0 font-mono text-gray-300">
                  {Math.round(zoom * 100)}% • {activeDoc.width} × {activeDoc.height} px • RGB/8 •{" "}
                  {activeDoc.layers.length} lớp
                  {activeDoc.editingMask ? " • [LAYER MASK]" : ""}
                </span>
              </div>
            </main>

            {/* ==================== CỘT PHẢI: HISTOGRAM · COLOR · HISTORY · LAYERS ==================== */}
            <Ps26RightSidebar
              doc={activeDoc}
              activeLayer={activeLayer}
              histogram={histogram}
              renderTick={renderTick}
              fgColor={fgColor}
              bgColor={bgColor}
              removingBg={removingBg}
              onChangeFgColor={setFgColor}
              onChangeBgColor={setBgColor}
              onSelectLayer={(id, editMask = false) =>
                updateActiveDoc((d) => ({ ...d, activeLayerId: id, editingMask: editMask }))
              }
              onUpdateLayerMeta={(id, patch, histLabel) => {
                updateActiveDoc((d) => {
                  const nextDoc = {
                    ...d,
                    layers: d.layers.map((l) => (l.id === id ? { ...l, ...patch } : l)),
                  };
                  return histLabel ? pushHistory(nextDoc, histLabel) : nextDoc;
                });
                setRenderTick((t) => t + 1);
              }}
              onAddNewLayer={handleAddNewLayer}
              onDuplicateLayer={handleDuplicateLayer}
              onDeleteLayer={handleDeleteLayer}
              onMergeDown={handleMergeDown}
              onMoveLayer={(id, dir) => {
                updateActiveDoc((d) => {
                  const idx = d.layers.findIndex((l) => l.id === id);
                  if (idx < 0) return d;
                  const tgt = dir === "up" ? idx + 1 : idx - 1;
                  if (tgt < 0 || tgt >= d.layers.length) return d;
                  const arr = [...d.layers];
                  const a = arr[idx]!;
                  const b = arr[tgt]!;
                  arr[idx] = b;
                  arr[tgt] = a;
                  return pushHistory(
                    { ...d, layers: arr },
                    dir === "up" ? "Đưa lớp lên trên" : "Đưa lớp xuống dưới"
                  );
                });
                setRenderTick((t) => t + 1);
              }}
              onToggleLayerMask={handleToggleLayerMask}
              onOpenAdjustModal={handleOpenAdjustModal}
              onAiRemoveBg={() => void handleAiRemoveBg()}
              onRestoreHistory={(idx) => void handleRestoreHistory(idx)}
            />
          </div>
        </>
      )}

      {/* ==================== MODAL CHỈNH MÀU LIVE PREVIEW (LEVELS / HUE / COLOR BALANCE) ==================== */}
      {adjustModalOpen && (
        <div className="fixed right-80 top-20 z-50 w-80 rounded-xl bg-[#252529] border border-teal-400/50 shadow-2xl overflow-hidden text-xs">
          <div className="px-4 py-2.5 bg-[#1e1e21] border-b border-[#3a3a3d] flex items-center justify-between">
            <span className="font-extrabold text-white inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-teal-400" />
              <span>Chỉnh màu &amp; Levels (Xem trước trực tiếp)</span>
            </span>
            <button
              type="button"
              onClick={handleCancelAdjustments}
              className="text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 space-y-2.5 text-[11px]">
            {(
              [
                { k: "brightness", lbl: "Độ sáng (Brightness)", min: -80, max: 80, step: 1 },
                { k: "contrast", lbl: "Tương phản (Contrast)", min: -80, max: 80, step: 1 },
                { k: "gamma", lbl: "Levels Gamma (Midtones)", min: 0.4, max: 2.2, step: 0.05 },
                { k: "saturation", lbl: "Bão hòa (Saturation)", min: -100, max: 100, step: 1 },
                { k: "hue", lbl: "Tông màu (Hue)", min: -180, max: 180, step: 2 },
                { k: "redShift", lbl: "Cân bằng Đỏ (Red)", min: -50, max: 50, step: 1 },
                { k: "greenShift", lbl: "Cân bằng Lục (Green)", min: -50, max: 50, step: 1 },
                { k: "blueShift", lbl: "Cân bằng Lam (Blue)", min: -50, max: 50, step: 1 },
              ] as const
            ).map((s) => (
              <label key={s.k} className="block space-y-0.5">
                <div className="flex justify-between text-gray-300">
                  <span>{s.lbl}</span>
                  <span className="font-mono text-teal-300">{adjustParams[s.k]}</span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={adjustParams[s.k]}
                  onChange={(e) =>
                    handleAdjustParamChange({ [s.k]: Number(e.target.value) })
                  }
                  className="w-full accent-teal-400"
                />
              </label>
            ))}

            <div className="flex items-center justify-between pt-2 border-t border-[#3a3a3d]">
              <button
                type="button"
                onClick={() => handleAdjustParamChange(DEFAULT_ADJUST_PARAMS)}
                className="text-[10px] text-gray-400 hover:text-white underline cursor-pointer"
              >
                Đặt lại 0
              </button>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={handleCancelAdjustments}
                  className="rounded bg-[#38383d] hover:bg-[#48484f] px-3 py-1 font-bold text-gray-200 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleCommitAdjustments}
                  className="rounded bg-teal-500 hover:bg-teal-400 px-3.5 py-1 font-extrabold text-slate-950 cursor-pointer"
                >
                  Áp dụng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL TẠO DỰ ÁN MỚI ==================== */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#252528] border border-[#45454a] shadow-2xl overflow-hidden text-xs">
            <div className="px-5 py-3 border-b border-[#3a3a3d] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-gradient-to-br from-teal-500 to-sky-500 text-white font-black text-[10px] flex items-center justify-center">
                  S
                </span>
                <h2 className="font-extrabold text-sm text-white">
                  Dự án mới — Photosop 26 pro
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1 rounded-full hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-gray-300 mb-1">
                  Tên tệp ảnh
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full rounded-lg bg-[#1c1c1f] border border-[#3a3a3d] px-3 py-2 text-white focus:outline-none focus:border-teal-400"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {ARTBOARD_PRESETS.map((ap) => (
                  <button
                    key={ap.id}
                    type="button"
                    onClick={() => {
                      setNewW(ap.width);
                      setNewH(ap.height);
                    }}
                    className={
                      "rounded-lg border px-2.5 py-1.5 text-left transition cursor-pointer " +
                      (newW === ap.width && newH === ap.height
                        ? "border-teal-400 bg-teal-500/15 text-white font-bold"
                        : "border-[#3a3a3d] bg-[#1c1c1f] text-gray-300 hover:border-gray-500")
                    }
                  >
                    <div className="truncate text-[11px]">{ap.label}</div>
                    <div className="text-[10px] font-mono text-gray-400">
                      {ap.width}×{ap.height}
                    </div>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[11px] font-bold text-gray-300">Rộng (px)</span>
                  <input
                    type="number"
                    min={64}
                    max={4096}
                    value={newW}
                    onChange={(e) => setNewW(Number(e.target.value) || 1280)}
                    className="mt-1 w-full rounded-lg bg-[#1c1c1f] border border-[#3a3a3d] px-3 py-1.5 text-white font-mono"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold text-gray-300">Cao (px)</span>
                  <input
                    type="number"
                    min={64}
                    max={4096}
                    value={newH}
                    onChange={(e) => setNewH(Number(e.target.value) || 720)}
                    className="mt-1 w-full rounded-lg bg-[#1c1c1f] border border-[#3a3a3d] px-3 py-1.5 text-white font-mono"
                  />
                </label>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: "#ffffff", lbl: "Nền Trắng" },
                  { id: "transparent", lbl: "Trong suốt PNG" },
                  { id: "#0f172a", lbl: "Nền Đen" },
                ].map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setNewBg(bg.id)}
                    className={
                      "rounded-lg border py-1.5 text-[11px] font-bold cursor-pointer " +
                      (newBg === bg.id
                        ? "border-teal-400 bg-teal-500/20 text-white"
                        : "border-[#3a3a3d] bg-[#1c1c1f] text-gray-300")
                    }
                  >
                    {bg.lbl}
                  </button>
                ))}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="rounded-lg bg-[#38383d] hover:bg-[#46464c] px-4 py-2 font-bold text-gray-200 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={() => handleCreateDoc()}
                  className="rounded-lg bg-gradient-to-r from-teal-500 to-sky-500 hover:brightness-110 px-5 py-2 font-extrabold text-slate-950 shadow cursor-pointer"
                >
                  Tạo dự án
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PsToolBtn({
  active,
  title,
  onClick,
  children,
}: {
  active: boolean;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={
        "w-6 h-6 rounded flex items-center justify-center transition cursor-pointer " +
        (active
          ? "bg-teal-400 text-slate-950 shadow"
          : "text-gray-300 hover:bg-white/10 hover:text-white")
      }
    >
      {children}
    </button>
  );
}

function PsMenuBtn({
  label,
  shortcut,
  onClick,
}: {
  label: string;
  shortcut?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full px-3 py-1.5 hover:bg-teal-500/25 hover:text-white flex items-center justify-between gap-2 text-left cursor-pointer"
    >
      <span>{label}</span>
      {shortcut && <span className="text-[10px] font-mono text-gray-400">{shortcut}</span>}
    </button>
  );
}
