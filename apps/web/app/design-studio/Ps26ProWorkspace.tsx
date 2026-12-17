"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import {
  Bandage,
  Blend,
  BoxSelect,
  Check,
  Circle,
  CircleDot,
  Columns2,
  Cpu,
  Crop,
  Download,
  Droplet,
  Eraser,
  FolderOpen,
  GitBranch,
  Grid,
  Hand,
  Home,
  ImagePlus,
  Lasso,
  Maximize2,
  Monitor,
  MousePointer2,
  PaintBucket,
  Paintbrush,
  PenTool,
  Pipette,
  Plus,
  Redo2,
  Ruler,
  SlidersHorizontal,
  Sparkles,
  SplitSquareHorizontal,
  Square,
  Stamp,
  Sun,
  Type,
  Undo2,
  Wand2,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { DesignAiAction } from "../api/design-ai/route";
import type { DecomposedTextBlock } from "../api/design-ai/vision/route";
import DesignAiCopilotPanel from "./DesignAiCopilotPanel";
import FreeMediaHubModal from "../components/FreeMediaHubModal";
import Ps26Modals, { type Ps26ModalKind } from "./Ps26Modals";
import Ps26RightSidebar from "./Ps26RightSidebar";
import VietFontPicker from "./VietFontPicker";
import type { CutoutMode } from "./universalCutoutEngine";
import { ensureVietFontLoaded } from "./vietFonts";
import type { WebGl2GpuInfo } from "./webglFilterEngine";

const LiquifyGpuModal = dynamic(() => import("./LiquifyGpuModal"), {
  ssr: false,
});
import {
  applyColorAdjustmentsToCanvas,
  applyPixelFilterToLayer,
  applySelectionMaskGuard,
  buildCompositeCanvas,
  buildGenerativeFillPayload,
  buildOutpaintExpandedDoc,
  captureHistoryItem,
  cloneCanvas,
  cloneStampDab,
  combineSelectionMasks,
  compositePs26Doc,
  computeRgbHistogram,
  contentAwareEraseSelection,
  copySelectionToNewLayer,
  createBlankCanvas,
  createColorRangeSelection,
  createLassoSelection,
  createMagicWandSelection,
  createMaskedGenFillLayer,
  createNewPs26Doc,
  createPs26Id,
  createRectSelection,
  DEFAULT_ADJUST_PARAMS,
  dodgeBurnDab,
  drawGradientOnLayer,
  drawWarpedTextOnCanvas,
  eraseSelectedPixels,
  exportPs26Doc,
  floodFillOnLayer,
  getWebGl2GpuInfo,
  importFileToPs26Doc,
  inpaintRectOnCanvas,
  invertPs26Selection,
  localBlurDab,
  modifySelectionMask,
  paintBrushDab,
  paintLineStroke,
  PS26_STYLE_PRESETS,
  removeBackgroundOneClick,
  renderPathOnLayer,
  resizeDocCanvas,
  resizeDocImage,
  restoreHistoryItem,
  rotateOrFlipDoc,
  smartLayerHarmonize,
  spotHealDab,
  strokeSelectionOnLayer,
  transformLayerPixels,
  trimDocTransparent,
  type ColorAdjustParams,
  type Ps26Branch,
  type Ps26ChannelFlags,
  type Ps26Doc,
  type Ps26FilterId,
  type Ps26Layer,
  type Ps26PathItem,
  type RgbHistogramData,
  type SelectionCombineMode,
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
  | "pen"
  | "text"
  | "shape"
  | "hand"
  | "zoom";

type Ps26MenuKey =
  | "file"
  | "edit"
  | "image"
  | "layer"
  | "type"
  | "select"
  | "filter"
  | "3d"
  | "view"
  | "window"
  | "help"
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
  const [docs, setDocs] = useState<Ps26Doc[]>(() => [
    createNewPs26Doc("Ảnh mới-1", 1280, 720, "#ffffff"),
  ]);
  const [activeDocId, setActiveDocId] = useState<string | null>(
    () => docs[0]?.id ?? null
  );
  const [showWelcome, setShowWelcome] = useState(false);
  const [recentNames, setRecentNames] = useState<string[]>([]);

  const [tool, setTool] = useState<Ps26Tool>("brush");
  const [openMenu, setOpenMenu] = useState<Ps26MenuKey>(null);
  const [freeHubOpen, setFreeHubOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<Ps26ModalKind>(null);

  // Tùy chọn giao diện CS6 (Window & Workspace)
  const [workspacePreset, setWorkspacePreset] = useState<
    "Essentials" | "Photography" | "Painting"
  >("Essentials");
  const [showToolsBar, setShowToolsBar] = useState(true);
  const [twoColTools, setTwoColTools] = useState(true);
  const [showOptionsBar, setShowOptionsBar] = useState(true);
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [showRulers, setShowRulers] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [showGuides, setShowGuides] = useState(true);
  const [quickMaskMode, setQuickMaskMode] = useState(false);

  // Giai đoạn 1, 2 & 4 AI-Native: AI Copilot + Split View + Contextual Generative Fill + GPU Liquify
  const [showAiCopilot, setShowAiCopilot] = useState(false);
  const [showLiquifyModal, setShowLiquifyModal] = useState(false);
  const [gpuInfo, setGpuInfo] = useState<WebGl2GpuInfo | null>(null);
  const [splitCompare, setSplitCompare] = useState(false);
  const [splitPercent, setSplitPercent] = useState(50);
  const [beforeCompareUrl, setBeforeCompareUrl] = useState<string | null>(null);
  const [genFillPrompt, setGenFillPrompt] = useState("");
  const [genFillBusy, setGenFillBusy] = useState(false);

  // Tùy chọn công cụ Options Bar chuẩn CS6
  const [fgColor, setFgColor] = useState("#085dc6");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [brushSize, setBrushSize] = useState(28);
  const [brushHardness, setBrushHardness] = useState(75);
  const [brushOpacity, setBrushOpacity] = useState(100);
  const [tolerance, setTolerance] = useState(32);
  const [contiguous, setContiguous] = useState(true);
  const [selCombineMode, setSelCombineMode] = useState<SelectionCombineMode>("new");
  const [gradientRadial, setGradientRadial] = useState(false);
  const [shapeKind, setShapeKind] = useState<"rect" | "ellipse">("rect");
  const [textFontFamily, setTextFontFamily] = useState("'Water Brush', cursive");
  const [textFontSize, setTextFontSize] = useState(64);
  const [textBold, setTextBold] = useState(false);
  const [textItalic, setTextItalic] = useState(false);
  const [textStrokeEnabled, setTextStrokeEnabled] = useState(false);
  const [textShadowEnabled, setTextShadowEnabled] = useState(true);
  const [textVertical, setTextVertical] = useState(false);

  // Pen Tool Path đang vẽ + Clone Stamp nguồn + Last Filter + Clipboard nội bộ
  const [penDraftPts, setPenDraftPts] = useState<{ x: number; y: number }[]>([]);
  const [cloneSource, setCloneSource] = useState<{ x: number; y: number } | null>(null);
  const [lastFilter, setLastFilter] = useState<{ id: Ps26FilterId; label: string } | null>(null);
  const clipboardCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Kéo tạm Marquee / Crop / Lasso / Gradient / Shape
  const [dragBox, setDragBox] = useState<{ x: number; y: number; w: number; h: number } | null>(
    null
  );
  const [lassoPts, setLassoPts] = useState<{ x: number; y: number }[]>([]);
  const [gradLine, setGradLine] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  // Con trỏ + Info (X, Y, R, G, B)
  const [cursorDocPt, setCursorDocPt] = useState<{ x: number; y: number } | null>(null);
  const [cursorInfo, setCursorInfo] = useState<{
    x: number;
    y: number;
    r: number;
    g: number;
    b: number;
  } | null>(null);

  // Ô gõ chữ trực tiếp trên canvas
  const [textInputPos, setTextInputPos] = useState<{
    x: number;
    y: number;
    value: string;
  } | null>(null);

  // Modal Chỉnh màu Live Preview (Levels / Hue-Sat / Color Balance)
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [adjustParams, setAdjustParams] = useState<ColorAdjustParams>(DEFAULT_ADJUST_PARAMS);
  const adjustOrigCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [zoom, setZoom] = useState(0.75);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [busyMsg, setBusyMsg] = useState<string | null>(null);
  const [removingBg, setRemovingBg] = useState(false);
  const [statusMsg, setStatusMsg] = useState(
    "Photosop 26 pro — Đầy đủ 11 Menu chuẩn Photoshop CS6 & Photopea • 0% quảng cáo"
  );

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

  const pushHistory = useCallback((doc: Ps26Doc, label: string): Ps26Doc => {
    const snap = captureHistoryItem(doc, label);
    const trimmed = doc.history.slice(0, doc.historyIndex + 1).slice(-24);
    const nextHistory = [...trimmed, snap];
    return {
      ...doc,
      history: nextHistory,
      historyIndex: nextHistory.length - 1,
    };
  }, []);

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

  // Tạo ảnh Before (bước History #0 gốc) khi người dùng bật So sánh Trước/Sau
  useEffect(() => {
    if (!splitCompare || !activeDoc) {
      setBeforeCompareUrl(null);
      return;
    }
    const baseSnap = activeDoc.history[0];
    if (!baseSnap) return;
    let cancelled = false;
    void restoreHistoryItem(activeDoc, baseSnap, 0).then((baseDoc) => {
      if (cancelled) return;
      const baseComp = buildCompositeCanvas(baseDoc, true);
      setBeforeCompareUrl(baseComp.toDataURL("image/png"));
    });
    return () => {
      cancelled = true;
    };
  }, [splitCompare, activeDoc]);

  // Căn vừa khung nhìn ngay khi vào thẳng không gian làm việc Photosop 26 pro
  useEffect(() => {
    const id = window.setTimeout(() => {
      if (activeDoc) fitZoom(activeDoc.width, activeDoc.height);
    }, 60);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Animation kiến bò Marching Ants + lớp phủ đỏ 50% Quick Mask (Q)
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

    if (quickMaskMode) {
      // Quick Mask Mode chuẩn Photoshop CS6: phủ đỏ 45% phần NGOÀI vùng chọn
      const imgData = ctx.createImageData(activeDoc.width, activeDoc.height);
      const d = imgData.data;
      const m = activeDoc.selection.mask;
      for (let i = 0; i < activeDoc.width * activeDoc.height; i++) {
        if ((m[i] ?? 0) <= 127) {
          const idx = i * 4;
          d[idx] = 235;
          d[idx + 1] = 38;
          d[idx + 2] = 56;
          d[idx + 3] = 115;
        }
      }
      ctx.putImageData(imgData, 0, 0);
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
  }, [activeDoc, showWelcome, zoom, quickMaskMode]);

  useEffect(() => {
    if (!openMenu) return;
    const close = () => setOpenMenu(null);
    window.addEventListener("click", close);
    return () => window.removeEventListener("click", close);
  }, [openMenu]);

  // ==================== FILE OPS ====================
  const handleCreateDoc = (title: string, w: number, h: number, bg: string) => {
    const safeW = Math.max(16, Math.min(4096, Math.round(w || 1280)));
    const safeH = Math.max(16, Math.min(4096, Math.round(h || 720)));
    const created = createNewPs26Doc(title, safeW, safeH, bg);
    setDocs((prev) => [...prev, created]);
    setActiveDocId(created.id);
    setShowWelcome(false);
    setActiveModal(null);
    setTimeout(() => fitZoom(safeW, safeH), 30);
    setStatusMsg(`Đã tạo tài liệu "${created.title}" (${safeW}×${safeH} px)!`);
  };

  const handleOpenFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    const openedDocs: Ps26Doc[] = [];
    const openedNames: string[] = [];
    let lastSummary = "";

    for (let i = 0; i < list.length; i++) {
      const file = list[i]!;
      setBusyMsg(
        list.length > 1
          ? `Đang mở tệp ${i + 1}/${list.length}: "${file.name}"...`
          : `Đang giải mã "${file.name}" trực tiếp trên máy bạn...`
      );
      try {
        const { doc: opened, summary } = await importFileToPs26Doc(file);
        openedDocs.push(opened);
        openedNames.push(file.name);
        lastSummary = summary;
      } catch (err) {
        lastSummary =
          err instanceof Error
            ? err.message
            : `Không đọc được "${file.name}" — hãy thử tab "Photosop Pro" dự phòng.`;
      }
    }

    setBusyMsg(null);
    if (openedDocs.length > 0) {
      const lastDoc = openedDocs[openedDocs.length - 1]!;
      setDocs((prev) => [...prev, ...openedDocs]);
      setActiveDocId(lastDoc.id);
      setShowWelcome(false);
      setRecentNames((prev) => {
        const merged = [...openedNames.reverse(), ...prev];
        return Array.from(new Set(merged)).slice(0, 8);
      });
      setTimeout(() => fitZoom(lastDoc.width, lastDoc.height), 40);
      setStatusMsg(
        openedDocs.length > 1
          ? `✨ Đã mở cùng lúc ${openedDocs.length}/${list.length} tệp thành ${openedDocs.length} Tab độc lập!`
          : lastSummary
      );
    } else if (lastSummary) {
      setStatusMsg(lastSummary);
    }
  };

  // Ảnh tạo từ Kho tạo ảnh & video AI miễn phí -> chèn thành Layer mới (hoặc mở tài liệu mới nếu chưa có)
  const handleInsertAiImage = async (dataUrl: string, aiPrompt: string) => {
    try {
      const blob = await (await fetch(dataUrl)).blob();
      const ext = blob.type.includes("png") ? "png" : "webp";
      const name = (aiPrompt || "Anh AI").replace(/[\\/:*?"<>|]/g, "").slice(0, 24) || "Anh AI";
      await handlePlaceImagesAsLayers([new File([blob], `${name}.${ext}`, { type: blob.type })]);
    } catch {
      setStatusMsg("Không chèn được ảnh AI vào Layer — bạn thử lại nhé.");
    }
  };

  const handlePlaceImagesAsLayers = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    if (!activeDoc) {
      await handleOpenFiles(list);
      return;
    }

    setBusyMsg(
      list.length > 1
        ? `Đang chèn ${list.length} ảnh thành các Layer riêng biệt...`
        : `Đang chèn ảnh "${list[0]!.name}"...`
    );

    const createdLayers: Ps26Layer[] = [];
    for (let idx = 0; idx < list.length; idx++) {
      const file = list[idx]!;
      try {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () =>
            typeof reader.result === "string"
              ? resolve(reader.result)
              : reject(new Error("Invalid"));
          reader.onerror = () => reject(new Error("Read error"));
          reader.readAsDataURL(file);
        });
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error("Image error"));
          el.src = dataUrl;
        });

        const fitRatio = list.length > 1 ? 0.65 : 0.85;
        const scale = Math.min(
          1,
          (activeDoc.width * fitRatio) / Math.max(1, img.naturalWidth),
          (activeDoc.height * fitRatio) / Math.max(1, img.naturalHeight)
        );
        const w = Math.round(img.naturalWidth * scale);
        const h = Math.round(img.naturalHeight * scale);
        const offset = (idx % 6) * 28;
        const dx = Math.max(
          0,
          Math.min(activeDoc.width - w, Math.round((activeDoc.width - w) / 2) + offset - 28)
        );
        const dy = Math.max(
          0,
          Math.min(activeDoc.height - h, Math.round((activeDoc.height - h) / 2) + offset - 28)
        );

        const c = createBlankCanvas(activeDoc.width, activeDoc.height);
        c.getContext("2d")?.drawImage(img, dx, dy, w, h);
        createdLayers.push({
          id: createPs26Id("img"),
          name: file.name.replace(/\.[^.]+$/, "").slice(0, 28) || `Ảnh ${idx + 1}`,
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: "source-over",
          x: 0,
          y: 0,
          canvas: c,
        });
      } catch {
        // bỏ qua tệp lỗi và tiếp tục các ảnh khác
      }
    }

    setBusyMsg(null);
    if (createdLayers.length > 0) {
      const topLayer = createdLayers[createdLayers.length - 1]!;
      updateActiveDoc((d) =>
        pushHistory(
          {
            ...d,
            layers: [...d.layers, ...createdLayers],
            activeLayerId: topLayer.id,
            editingMask: false,
          },
          createdLayers.length > 1
            ? `Place ${createdLayers.length} ảnh`
            : `Place: ${topLayer.name}`
        )
      );
      setRenderTick((t) => t + 1);
      setStatusMsg(
        createdLayers.length > 1
          ? `✨ Đã chèn cùng lúc ${createdLayers.length} ảnh làm ${createdLayers.length} Layer riêng biệt!`
          : `Đã chèn ảnh "${topLayer.name}" vào Layer mới!`
      );
    }
  };

  const handleExport = async (
    fmt: "psd" | "png" | "jpg" | "webp" | "pdf",
    quality = 0.92
  ) => {
    if (!activeDoc) return;
    setBusyMsg(`Đang xuất .${fmt.toUpperCase()}...`);
    try {
      await exportPs26Doc(activeDoc, fmt, quality);
      setStatusMsg(`Đã lưu tệp .${fmt.toUpperCase()} thành công!`);
    } catch {
      setStatusMsg(`Không xuất được định dạng .${fmt.toUpperCase()}.`);
    } finally {
      setBusyMsg(null);
    }
  };

  const handlePrintDoc = () => {
    if (!activeDoc) return;
    const comp = buildCompositeCanvas(activeDoc, false);
    const dataUrl = comp.toDataURL("image/png");
    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(
      `<!doctype html><html><head><title>In ${activeDoc.title.replace(/[<>&"]/g, "")}</title><style>body{margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh}img{max-width:100%;max-height:100vh}</style></head><body><img src="${dataUrl}" onload="window.print()" /></body></html>`
    );
    win.document.close();
  };

  // ==================== HISTORY & CLIPBOARD ====================
  const handleRestoreHistory = useCallback(
    async (idx: number) => {
      if (!activeDoc) return;
      const item = activeDoc.history[idx];
      if (!item) return;
      const restored = await restoreHistoryItem(activeDoc, item, idx);
      setDocs((prev) => prev.map((d) => (d.id === activeDoc.id ? restored : d)));
      setRenderTick((t) => t + 1);
      setStatusMsg(`Khôi phục bước #${idx + 1}: ${item.label}`);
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

  const handleCopy = useCallback(
    (merged = false, cut = false) => {
      if (!activeDoc || !activeLayer) return;
      const srcCanvas = merged
        ? buildCompositeCanvas(activeDoc, false)
        : copySelectionToNewLayer(
            activeLayer,
            activeDoc.selection,
            activeDoc.width,
            activeDoc.height
          ).canvas;
      if (merged && activeDoc.selection) {
        const ctx = srcCanvas.getContext("2d");
        if (ctx) {
          const imgD = ctx.getImageData(0, 0, activeDoc.width, activeDoc.height);
          for (let i = 0; i < activeDoc.width * activeDoc.height; i++) {
            if ((activeDoc.selection.mask[i] ?? 0) <= 127) imgD.data[i * 4 + 3] = 0;
          }
          ctx.putImageData(imgD, 0, 0);
        }
      }
      clipboardCanvasRef.current = srcCanvas;
      if (cut && !activeLayer.locked) {
        if (activeDoc.selection) {
          eraseSelectedPixels(activeLayer, activeDoc.selection, activeDoc.width, activeDoc.height);
        } else {
          activeLayer.canvas.getContext("2d")?.clearRect(0, 0, activeLayer.canvas.width, activeLayer.canvas.height);
        }
        updateActiveDoc((d) => pushHistory({ ...d }, "Cut (Ctrl+X)"));
        setRenderTick((t) => t + 1);
      }
      setStatusMsg(cut ? "Đã cắt vào bộ nhớ tạm (Ctrl+X)!" : merged ? "Đã Copy Merged (Shift+Ctrl+C)!" : "Đã sao chép vào bộ nhớ tạm (Ctrl+C)!");
    },
    [activeDoc, activeLayer, updateActiveDoc, pushHistory]
  );

  const handlePaste = useCallback(() => {
    if (!activeDoc || !clipboardCanvasRef.current) {
      setStatusMsg("Bộ nhớ tạm đang trống — hãy nhấn Ctrl+C trước.");
      return;
    }
    const pasted: Ps26Layer = {
      id: createPs26Id("paste"),
      name: `Layer Dán (Paste)`,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: "source-over",
      x: 0,
      y: 0,
      canvas: cloneCanvas(clipboardCanvasRef.current),
    };
    updateActiveDoc((d) =>
      pushHistory(
        { ...d, layers: [...d.layers, pasted], activeLayerId: pasted.id, editingMask: false },
        "Dán Layer (Ctrl+V)"
      )
    );
    setRenderTick((t) => t + 1);
    setStatusMsg("Đã dán thành Layer mới (Ctrl+V)!");
  }, [activeDoc, updateActiveDoc, pushHistory]);

  // ==================== LAYER / FILTER / IMAGE / PATHS ====================
  const handleAddNewLayer = (fillColor?: string, name?: string) => {
    if (!activeDoc) return;
    const layer: Ps26Layer = {
      id: createPs26Id("lyr"),
      name: name ?? `Layer ${activeDoc.layers.length + 1}`,
      visible: true,
      locked: false,
      opacity: 1,
      blendMode: "source-over",
      x: 0,
      y: 0,
      canvas: createBlankCanvas(activeDoc.width, activeDoc.height, fillColor),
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
        activeDoc.selection ? "Tách vùng chọn (Ctrl+J)" : `Nhân bản ${activeLayer.name}`
      )
    );
    setRenderTick((t) => t + 1);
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

  const handleMergeDown = useCallback(() => {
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
      const next = d.layers
        .map((l) => (l.id === lower.id ? { ...l, canvas: merged } : l))
        .filter((l) => l.id !== activeLayer.id);
      return pushHistory(
        { ...d, layers: next, activeLayerId: lower.id, editingMask: false },
        `Merge Down (${activeLayer.name})`
      );
    });
    setRenderTick((t) => t + 1);
  }, [activeDoc, activeLayer, updateActiveDoc, pushHistory]);

  const handleFlattenAll = (visibleOnly = false) => {
    if (!activeDoc || activeDoc.layers.length < 2) return;
    const comp = buildCompositeCanvas(activeDoc, false);
    const flat: Ps26Layer = {
      id: createPs26Id("flat"),
      name: visibleOnly ? "Merged Visible" : "Background (Flatten)",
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
        {
          ...d,
          layers: visibleOnly ? [...d.layers.filter((l) => !l.visible), flat] : [flat],
          activeLayerId: flat.id,
          editingMask: false,
        },
        visibleOnly ? "Merge Visible (Shift+Ctrl+E)" : "Flatten Image"
      )
    );
    setRenderTick((t) => t + 1);
  };

  const handleToggleLayerMask = (forceMode?: "reveal" | "hide" | "delete") => {
    if (!activeDoc || !activeLayer) return;
    updateActiveDoc((d) => {
      const nextLayers = d.layers.map((l) => {
        if (l.id !== activeLayer.id) return l;
        if (forceMode === "delete") {
          return { ...l, maskCanvas: undefined, maskEnabled: false };
        }
        if (forceMode === "reveal" || forceMode === "hide") {
          return {
            ...l,
            maskCanvas: createBlankCanvas(
              l.canvas.width,
              l.canvas.height,
              forceMode === "reveal" ? "#ffffff" : "#000000"
            ),
            maskEnabled: true,
          };
        }
        if (l.maskCanvas) return { ...l, maskEnabled: !l.maskEnabled };
        return {
          ...l,
          maskCanvas: createBlankCanvas(l.canvas.width, l.canvas.height, "#ffffff"),
          maskEnabled: true,
        };
      });
      const editingNow =
        forceMode === "delete"
          ? false
          : forceMode === "reveal" || forceMode === "hide"
            ? true
            : !activeLayer.maskCanvas || !activeLayer.maskEnabled;
      return pushHistory(
        { ...d, layers: nextLayers, editingMask: editingNow },
        forceMode === "delete" ? "Xóa Layer Mask" : "Cập nhật Layer Mask"
      );
    });
    setRenderTick((t) => t + 1);
  };

  useEffect(() => {
    setGpuInfo(getWebGl2GpuInfo());
    // Tự động mở ảnh được chuyển sang từ iChat (?from=ichat)
    try {
      const raw = window.localStorage.getItem("d10_pending_studio_image");
      if (!raw) return;
      window.localStorage.removeItem("d10_pending_studio_image");
      const parsed = JSON.parse(raw) as { dataUrl?: string; title?: string };
      if (!parsed.dataUrl) return;
      const img = new Image();
      img.onload = () => {
        const w = Math.max(64, img.naturalWidth || 832);
        const h = Math.max(64, img.naturalHeight || 832);
        const c = createBlankCanvas(w, h);
        c.getContext("2d")?.drawImage(img, 0, 0, w, h);
        const layer: Ps26Layer = {
          id: createPs26Id("ichat_img"),
          name: (parsed.title || "Ảnh iChat AI").slice(0, 28),
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: "source-over",
          x: 0,
          y: 0,
          canvas: c,
        };
        const newDoc: Ps26Doc = {
          id: createPs26Id("doc"),
          title: (parsed.title || "Ảnh iChat AI").slice(0, 32),
          width: w,
          height: h,
          layers: [layer],
          activeLayerId: layer.id,
          editingMask: false,
          selection: null,
          history: [],
          historyIndex: -1,
        };
        newDoc.history = [captureHistoryItem(newDoc, "Nhận ảnh từ iChat AI")];
        newDoc.historyIndex = 0;
        setDocs((prev) => [...prev, newDoc]);
        setActiveDocId(newDoc.id);
        setShowWelcome(false);
        setStatusMsg(`✨ Đã mở ảnh từ iChat AI (${w}×${h} px) sẵn sàng tách nền / gắn chữ thư pháp!`);
      };
      img.src = parsed.dataUrl;
    } catch {
      // ignore
    }
  }, []);

  const handleRunFilter = useCallback(
    (filterId: Ps26FilterId, label: string) => {
      if (!activeDoc || !activeLayer || activeLayer.locked) return;
      const t0 = performance.now();
      const usedGpu = applyPixelFilterToLayer(
        activeLayer,
        filterId,
        activeDoc.selection,
        activeDoc.width,
        activeDoc.height
      );
      const ms = Math.max(1, Math.round(performance.now() - t0));
      setLastFilter({ id: filterId, label });
      updateActiveDoc((d) => pushHistory({ ...d }, `Filter: ${label}`));
      setRenderTick((t) => t + 1);
      setStatusMsg(
        `Đã áp dụng "${label}" lên "${activeLayer.name}" (${usedGpu ? "⚡ WebGL2 GPU" : "CPU 2D"} • ${ms}ms)!`
      );
    },
    [activeDoc, activeLayer, updateActiveDoc, pushHistory]
  );

  const handleAiRemoveBg = async (
    mode: CutoutMode = "auto",
    asLayerMask = false
  ) => {
    if (!activeDoc || !activeLayer || activeLayer.locked || removingBg) return;
    setRemovingBg(true);
    setStatusMsg(
      mode === "rmbg-pro"
        ? "Đang chuẩn bị mô hình AI WebGPU/ONNX RMBG-1.4 tách tóc & vạn vật..."
        : mode === "object"
          ? "Đang tách nền vạn vật/sản phẩm 0đ + khử ám viền..."
          : "Đang chạy AI tách nền đa tầng (Chân dung / Vạn vật + khử ám viền tóc)..."
    );
    const res = await removeBackgroundOneClick(
      activeLayer.canvas.toDataURL("image/png"),
      {
        mode,
        decontaminateEdges: true,
        onStatus: (m) => setStatusMsg(m),
      }
    );
    setRemovingBg(false);
    if (!res.ok) {
      setStatusMsg(res.message);
      return;
    }

    if (asLayerMask && res.maskCanvas) {
      const maskCopy = cloneCanvas(res.maskCanvas);
      updateActiveDoc((d) =>
        pushHistory(
          {
            ...d,
            layers: d.layers.map((l) =>
              l.id === activeLayer.id
                ? { ...l, maskCanvas: maskCopy, maskEnabled: true }
                : l
            ),
            editingMask: true,
          },
          "AI Tách nền (Layer Mask không phá hủy)"
        )
      );
      setRenderTick((t) => t + 1);
      setStatusMsg(
        `✨ ${res.message} — Đã gắn vào Layer Mask (giữ nguyên 100% ảnh gốc, dùng cọ Trắng/Đen để chỉnh thêm tóc/viền)!`
      );
      return;
    }

    if (res.dataUrl) {
      const img = new Image();
      img.onload = () => {
        const ctx = activeLayer.canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, activeLayer.canvas.width, activeLayer.canvas.height);
          ctx.drawImage(img, 0, 0, activeLayer.canvas.width, activeLayer.canvas.height);
        }
        updateActiveDoc((d) =>
          pushHistory(
            { ...d },
            `AI Tách nền (${res.engineUsed || mode})`
          )
        );
        setRenderTick((t) => t + 1);
        setStatusMsg("✨ " + res.message);
      };
      img.src = res.dataUrl;
    }
  };

  const readSavedByok = (): {
    byokProvider: "auto" | "gemini" | "openai" | "huggingface";
    byokKey: string;
  } => {
    try {
      const raw = window.localStorage.getItem("d10_design_ai_byok_v1");
      if (raw) {
        const p = JSON.parse(raw) as { provider?: string; apiKey?: string };
        const key = (p.apiKey || "").trim();
        if (
          key.length > 10 &&
          (p.provider === "gemini" ||
            p.provider === "openai" ||
            p.provider === "huggingface")
        ) {
          return { byokProvider: p.provider, byokKey: key };
        }
      }
    } catch {
      // ignore
    }
    return { byokProvider: "auto", byokKey: "" };
  };

  /** Content-Aware Erase 0đ cục bộ trên vùng chọn Marching Ants (tạo Layer mới không phá hủy ảnh gốc!) */
  const handleContentAwareErase = () => {
    if (!activeDoc || !activeDoc.selection || !activeLayer) return;
    const baseCopy = cloneCanvas(activeLayer.canvas);
    const tempLayer: Ps26Layer = {
      ...activeLayer,
      id: createPs26Id("inpaint"),
      name: `Xóa vật thể (0đ)`,
      canvas: baseCopy,
      maskCanvas: undefined,
      maskEnabled: false,
    };
    const ok = contentAwareEraseSelection(
      tempLayer,
      activeDoc.selection,
      activeDoc.width,
      activeDoc.height
    );
    if (!ok) {
      setStatusMsg("Không có điểm ảnh nào nằm trong vùng chọn.");
      return;
    }
    updateActiveDoc((d) =>
      pushHistory(
        {
          ...d,
          layers: [...d.layers, tempLayer],
          activeLayerId: tempLayer.id,
          selection: null,
        },
        "Xóa vật thể Content-Aware (0đ)"
      )
    );
    setRenderTick((t) => t + 1);
    setStatusMsg("✨ Content-Aware 0đ đã xóa vật thể và lấp nền liền mạch trên Layer mới!");
  };

  /** AI Generative Fill (Gemini Nano Banana + BYOK -> Layer mới có Layer Mask mềm, tự fallback 0đ khi xóa vật thể) */
  const handleGenerativeFill = async () => {
    if (!activeDoc || !activeDoc.selection || genFillBusy) return;
    const prompt = genFillPrompt.trim();
    setGenFillBusy(true);
    setBusyMsg(
      prompt
        ? `✨ AI Generative Fill đang tạo "${prompt}" trong vùng chọn...`
        : "✨ AI Generative Fill đang xóa vật thể & lấp đầy hậu cảnh..."
    );

    try {
      const payload = buildGenerativeFillPayload(activeDoc, activeDoc.selection);
      const byok = readSavedByok();
      const res = await fetch("/api/design-ai/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "generative-fill",
          imageBase64: payload.base64,
          mimeType: payload.mimeType,
          selectionDesc: payload.selectionDesc,
          prompt,
          ...byok,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        imageDataUrl?: string;
        usedModel?: string;
        fallbackLocal?: boolean;
        error?: string;
      };

      if (data.ok && data.imageDataUrl) {
        const genLayer = await createMaskedGenFillLayer(
          activeDoc,
          data.imageDataUrl,
          activeDoc.selection,
          prompt || "Xóa vật thể"
        );
        updateActiveDoc((d) =>
          pushHistory(
            {
              ...d,
              layers: [...d.layers, genLayer],
              activeLayerId: genLayer.id,
              selection: null,
            },
            `AI Generative Fill (${data.usedModel ?? "AI"})`
          )
        );
        setGenFillPrompt("");
        setRenderTick((t) => t + 1);
        setStatusMsg(
          `✨ AI Generative Fill (${data.usedModel}) hoàn tất — tạo Layer mới kèm Layer Mask mềm!`
        );
      } else if (data.fallbackLocal && (!prompt || /(xóa|xoa|remove|erase)/i.test(prompt))) {
        handleContentAwareErase();
        setStatusMsg(
          "⚡ AI đám mây tạm bận — đã tự động chuyển sang xóa vật thể Content-Aware 0đ cục bộ!"
        );
      } else {
        setStatusMsg(
          data.error || "Chưa tạo được ảnh AI — hãy thử lại hoặc dùng nút Xóa vật thể 0đ."
        );
      }
    } catch {
      setStatusMsg("Lỗi kết nối tới /api/design-ai/vision.");
    } finally {
      setGenFillBusy(false);
      setBusyMsg(null);
    }
  };

  /** AI Outpaint: Mở rộng khung ảnh 4 hướng (+16% mỗi cạnh) */
  const handleAiOutpaint = async () => {
    if (!activeDoc || genFillBusy) return;
    setGenFillBusy(true);
    setBusyMsg("✨ AI Outpaint đang mở rộng khung ảnh 4 hướng...");

    const { expandedDoc, previewBase64 } = buildOutpaintExpandedDoc(activeDoc, 0.16);
    try {
      const byok = readSavedByok();
      const res = await fetch("/api/design-ai/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "outpaint",
          imageBase64: previewBase64,
          mimeType: "image/jpeg",
          prompt: "Mở rộng bối cảnh xung quanh thật tự nhiên, khớp ánh sáng và phối cảnh ảnh gốc",
          ...byok,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        imageDataUrl?: string;
        usedModel?: string;
      };

      if (data.ok && data.imageDataUrl && expandedDoc.layers[0]) {
        const img = new Image();
        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error("img"));
          img.src = data.imageDataUrl!;
        });
        const bgCtx = expandedDoc.layers[0].canvas.getContext("2d");
        bgCtx?.drawImage(img, 0, 0, expandedDoc.width, expandedDoc.height);
        expandedDoc.layers[0].name = `AI Outpaint (${data.usedModel ?? "AI"})`;
        updateActiveDoc(() => pushHistory(expandedDoc, "AI Outpaint 4 hướng"));
        setRenderTick((t) => t + 1);
        setTimeout(() => fitZoom(expandedDoc.width, expandedDoc.height), 40);
        setStatusMsg(`✨ AI Outpaint (${data.usedModel}) đã mở rộng ảnh lên ${expandedDoc.width}×${expandedDoc.height} px!`);
      } else {
        // Fallback cục bộ 0đ giữ nguyên khung mở rộng mềm mượt
        updateActiveDoc(() => pushHistory(expandedDoc, "Outpaint mở rộng khung (0đ)"));
        setRenderTick((t) => t + 1);
        setTimeout(() => fitZoom(expandedDoc.width, expandedDoc.height), 40);
        setStatusMsg(`Đã mở rộng khung ảnh lên ${expandedDoc.width}×${expandedDoc.height} px (chế độ nền mềm 0đ)!`);
      }
    } catch {
      updateActiveDoc(() => pushHistory(expandedDoc, "Outpaint mở rộng khung (0đ)"));
      setRenderTick((t) => t + 1);
    } finally {
      setGenFillBusy(false);
      setBusyMsg(null);
    }
  };

  /** Bung ảnh phẳng thành đa lớp (Decompose-to-Layers): Nền xóa chữ + Chủ thể tách riêng + Các lớp Chữ */
  const handleDecomposeToLayers = async () => {
    if (!activeDoc || genFillBusy) return;
    setGenFillBusy(true);
    setBusyMsg("✨ Đang phân tích OCR & bung ảnh phẳng thành nhiều lớp (Nền + Chủ thể + Chữ)...");

    try {
      const comp = buildCompositeCanvas(activeDoc, false);
      const scale = Math.min(1, 1024 / Math.max(activeDoc.width, activeDoc.height, 1));
      const small = createBlankCanvas(
        Math.round(activeDoc.width * scale),
        Math.round(activeDoc.height * scale),
        "#ffffff"
      );
      small.getContext("2d")?.drawImage(comp, 0, 0, small.width, small.height);
      const base64 = small.toDataURL("image/jpeg", 0.88).split(",")[1] ?? "";
      const byok = readSavedByok();

      const res = await fetch("/api/design-ai/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "decompose-ocr",
          imageBase64: base64,
          mimeType: "image/jpeg",
          ...byok,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        textBlocks?: DecomposedTextBlock[];
        hasSubject?: boolean;
        usedModel?: string;
      };

      const blocks = data.textBlocks ?? [];
      const cleanBg = cloneCanvas(comp);
      for (const b of blocks) {
        inpaintRectOnCanvas(
          cleanBg,
          b.xPct * activeDoc.width,
          b.yPct * activeDoc.height,
          b.wPct * activeDoc.width,
          b.hPct * activeDoc.height
        );
      }

      const newLayers: Ps26Layer[] = [
        {
          id: createPs26Id("dec_bg"),
          name: "1. Hậu cảnh (Đã xóa chữ)",
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: "source-over",
          x: 0,
          y: 0,
          canvas: cleanBg,
        },
      ];

      // Bước 2: Tách Chủ thể cục bộ 0đ bằng MediaPipe nếu có chủ thể
      if (data.hasSubject !== false) {
        const seg = await removeBackgroundOneClick(comp.toDataURL("image/png"));
        if (seg.ok && seg.dataUrl) {
          const sImg = new Image();
          await new Promise<void>((resolve) => {
            sImg.onload = () => resolve();
            sImg.onerror = () => resolve();
            sImg.src = seg.dataUrl!;
          });
          if (sImg.naturalWidth > 0) {
            const subjC = createBlankCanvas(activeDoc.width, activeDoc.height);
            subjC.getContext("2d")?.drawImage(sImg, 0, 0, activeDoc.width, activeDoc.height);
            newLayers.push({
              id: createPs26Id("dec_subj"),
              name: "2. Chủ thể (Đã tách nền)",
              visible: true,
              locked: false,
              opacity: 1,
              blendMode: "source-over",
              x: 0,
              y: 0,
              canvas: subjC,
            });
          }
        }
      }

      // Bước 3: Dựng lại từng khối chữ OCR thành Layer riêng
      blocks.forEach((b, idx) => {
        const tc = createBlankCanvas(activeDoc.width, activeDoc.height);
        const fs = Math.max(16, Math.round(b.fontSizeRatio * activeDoc.height));
        drawWarpedTextOnCanvas(
          tc,
          b.text,
          Math.round(b.xPct * activeDoc.width),
          Math.round(b.yPct * activeDoc.height),
          fs,
          b.color,
          "none",
          false
        );
        newLayers.push({
          id: createPs26Id("dec_txt"),
          name: `T${idx + 1}: ${b.text.slice(0, 20)}`,
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: "source-over",
          x: 0,
          y: 0,
          canvas: tc,
        });
      });

      updateActiveDoc((d) =>
        pushHistory(
          {
            ...d,
            layers: newLayers,
            activeLayerId: newLayers[newLayers.length - 1]!.id,
            editingMask: false,
          },
          `Bung ảnh thành ${newLayers.length} lớp`
        )
      );
      setRenderTick((t) => t + 1);
      setStatusMsg(
        `✨ Decompose-to-Layers hoàn tất: đã bung thành ${newLayers.length} lớp (${blocks.length} lớp chữ OCR + Chủ thể + Hậu cảnh)!`
      );
    } catch {
      setStatusMsg("Không thể bung lớp ảnh này — vui lòng thử lại.");
    } finally {
      setGenFillBusy(false);
      setBusyMsg(null);
    }
  };

  const handleSmartHarmonize = (intensity = 0.72) => {
    if (!activeDoc || !activeLayer || activeLayer.locked) {
      setStatusMsg("Hãy chọn 1 lớp chủ thể (không bị khóa) để chạy Smart Harmonize.");
      return null;
    }
    const res = smartLayerHarmonize(activeDoc, activeLayer, intensity);
    if (!res) {
      setStatusMsg("Lớp đang chọn đang trống — hãy chèn ảnh chủ thể trước.");
      return null;
    }
    updateActiveDoc((d) => {
      const idx = d.layers.findIndex((l) => l.id === activeLayer.id);
      const nextLayers = [...d.layers];
      nextLayers.splice(Math.max(0, idx), 0, res.shadowLayer);
      return pushHistory({ ...d, layers: nextLayers }, "Smart Harmonize + Bóng 3D");
    });
    setRenderTick((t) => t + 1);
    setStatusMsg("✨ " + res.summary);
    return res.summary;
  };

  const handleSaveBranch = () => {
    if (!activeDoc) return;
    const count = (activeDoc.branches?.length ?? 0) + 1;
    const letter = String.fromCharCode(64 + Math.min(26, count));
    const branch: Ps26Branch = {
      id: createPs26Id("br"),
      name: `Nhánh ${letter}`,
      createdAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" }),
      snapshot: captureHistoryItem(activeDoc, `Nhánh ${letter}`),
    };
    updateActiveDoc((d) => ({
      ...d,
      branches: [...(d.branches ?? []).slice(-4), branch],
    }));
    setStatusMsg(`Đã lưu phiên bản "${branch.name}" (${branch.createdAt}) — bấm vào để chuyển đổi A/B tức thì!`);
  };

  const handleSwitchBranch = async (branch: Ps26Branch) => {
    if (!activeDoc) return;
    const restored = await restoreHistoryItem(activeDoc, branch.snapshot, activeDoc.historyIndex);
    setDocs((prev) =>
      prev.map((d) =>
        d.id === activeDoc.id
          ? pushHistory({ ...restored, branches: d.branches }, `Chuyển sang ${branch.name}`)
          : d
      )
    );
    setRenderTick((t) => t + 1);
    setStatusMsg(`Đã chuyển sang "${branch.name}" (so sánh A/B)!`);
  };

  const handleExecuteAiActions = async (actions: DesignAiAction[]): Promise<string[]> => {
    if (!activeDoc) return ["Chưa có tài liệu nào đang mở."];
    const logs: string[] = [];

    for (const act of actions) {
      if (act.type === "adjust_color" && activeLayer && !activeLayer.locked) {
        const srcCopy = cloneCanvas(activeLayer.canvas);
        const params: ColorAdjustParams = {
          brightness: act.brightness ?? 0,
          contrast: act.contrast ?? 0,
          saturation: act.saturation ?? 0,
          hue: act.hue ?? 0,
          gamma: act.gamma ?? 1,
          redShift: act.redShift ?? 0,
          greenShift: act.greenShift ?? 0,
          blueShift: act.blueShift ?? 0,
        };
        applyColorAdjustmentsToCanvas(srcCopy, activeLayer.canvas, params);
        logs.push("Chỉnh màu/sáng theo thông số AI");
      } else if (act.type === "apply_filter" && act.filterId && activeLayer && !activeLayer.locked) {
        applyPixelFilterToLayer(
          activeLayer,
          act.filterId as Ps26FilterId,
          activeDoc.selection,
          activeDoc.width,
          activeDoc.height
        );
        logs.push(`Áp dụng bộ lọc ${act.filterId}`);
      } else if (act.type === "lut_preset" && act.lut && activeLayer && !activeLayer.locked) {
        const lutMap: Record<string, Partial<ColorAdjustParams>> = {
          "cinema-teal": { brightness: -8, contrast: 18, saturation: -8, blueShift: 14, redShift: -4 },
          "golden-hour": { brightness: 6, contrast: 10, saturation: 18, redShift: 18, blueShift: -14 },
          "vintage-warm": { brightness: 4, contrast: 8, saturation: -14, redShift: 14, greenShift: 4, blueShift: -12 },
          "studio-bright": { brightness: 12, contrast: 10, saturation: 12 },
          "hdr-pop": { brightness: 4, contrast: 24, saturation: 26 },
          "bw-contrast": { saturation: -100, contrast: 22 },
          "duotone-d10": { saturation: -60, blueShift: 28, redShift: -12, contrast: 16 },
        };
        const p = lutMap[act.lut];
        if (p) {
          const srcCopy = cloneCanvas(activeLayer.canvas);
          applyColorAdjustmentsToCanvas(srcCopy, activeLayer.canvas, { ...DEFAULT_ADJUST_PARAMS, ...p });
          logs.push(`Áp LUT màu ${act.lut}`);
        }
      } else if (act.type === "add_text" && act.text) {
        const c = createBlankCanvas(activeDoc.width, activeDoc.height);
        const tx = Math.round((act.xRatio ?? 0.12) * activeDoc.width);
        const ty = Math.round((act.yRatio ?? 0.14) * activeDoc.height);
        drawWarpedTextOnCanvas(
          c,
          act.text,
          tx,
          ty,
          act.fontSize ?? 52,
          act.color || "#ffffff",
          act.warp ?? "none",
          false
        );
        const txtLayer: Ps26Layer = {
          id: createPs26Id("aitxt"),
          name: `AI Text: ${act.text.slice(0, 18)}`,
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: "source-over",
          x: 0,
          y: 0,
          canvas: c,
          fx: { dropShadowEnabled: true, dropShadowColor: "#000000", dropShadowBlur: 14, dropShadowX: 4, dropShadowY: 6 },
        };
        updateActiveDoc((d) => ({ ...d, layers: [...d.layers, txtLayer], activeLayerId: txtLayer.id }));
        logs.push(`Thêm lớp chữ "${act.text}"`);
      } else if (act.type === "set_background" && act.fromColor) {
        const bgC = createBlankCanvas(activeDoc.width, activeDoc.height);
        const ctx = bgC.getContext("2d");
        if (ctx) {
          if (act.toColor) {
            const g = ctx.createLinearGradient(0, 0, activeDoc.width, activeDoc.height);
            g.addColorStop(0, act.fromColor);
            g.addColorStop(1, act.toColor);
            ctx.fillStyle = g;
          } else {
            ctx.fillStyle = act.fromColor;
          }
          ctx.fillRect(0, 0, activeDoc.width, activeDoc.height);
        }
        const bgLayer: Ps26Layer = {
          id: createPs26Id("aibg"),
          name: "AI Background",
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: "source-over",
          x: 0,
          y: 0,
          canvas: bgC,
        };
        updateActiveDoc((d) => ({ ...d, layers: [bgLayer, ...d.layers] }));
        logs.push(`Đổi nền ${act.fromColor}${act.toColor ? ` → ${act.toColor}` : ""}`);
      } else if (act.type === "layer_style" && act.preset && activeLayer) {
        const found = PS26_STYLE_PRESETS.find((s) => s.id === act.preset);
        if (found) {
          updateActiveDoc((d) => ({
            ...d,
            layers: d.layers.map((l) => (l.id === activeLayer.id ? { ...l, fx: found.fx } : l)),
          }));
          logs.push(`Áp Layer Style: ${found.label}`);
        }
      } else if (act.type === "smart_harmonize") {
        const msg = handleSmartHarmonize(act.intensity ?? 0.72);
        if (msg) logs.push("Smart Harmonize (Khớp sáng + Bóng 3D)");
      } else if (act.type === "remove_bg") {
        await handleAiRemoveBg();
        logs.push("AI Tách nền PNG");
      } else if (act.type === "generate_image" && act.imagePrompt) {
        setBusyMsg("✨ AI Nano Banana đang vẽ hình ảnh theo mô tả của bạn...");
        try {
          const byok = readSavedByok();
          const res = await fetch("/api/design-ai/vision", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              task: "text-to-image",
              prompt: act.imagePrompt,
              aspectRatio: act.aspectRatio || "16:9",
              ...byok,
            }),
          });
          const rawText = await res.text();
          let data: {
            ok?: boolean;
            imageDataUrl?: string;
            usedModel?: string;
            error?: string;
          } = {};
          try {
            data = JSON.parse(rawText) as typeof data;
          } catch {
            data = {
              ok: false,
              error: `Máy chủ tạo ảnh phản hồi chậm (HTTP ${res.status}) — hãy dán token Hugging Face miễn phí (hf_...) vào nút BYOK!`,
            };
          }
          if (data.ok && data.imageDataUrl) {
            const img = new Image();
            await new Promise<void>((resolve) => {
              img.onload = () => resolve();
              img.onerror = () => resolve();
              img.src = data.imageDataUrl!;
            });
            if (img.naturalWidth > 0) {
              const c = createBlankCanvas(activeDoc.width, activeDoc.height);
              const ctx = c.getContext("2d");
              if (ctx) {
                const scale = Math.min(
                  activeDoc.width / img.naturalWidth,
                  activeDoc.height / img.naturalHeight
                );
                const dw = Math.round(img.naturalWidth * scale);
                const dh = Math.round(img.naturalHeight * scale);
                const dx = Math.round((activeDoc.width - dw) / 2);
                const dy = Math.round((activeDoc.height - dh) / 2);
                ctx.drawImage(img, dx, dy, dw, dh);
              }
              const genLayer: Ps26Layer = {
                id: createPs26Id("aigen"),
                name: `AI Ảnh: ${(act.layerName || "Ảnh AI").slice(0, 22)}`,
                visible: true,
                locked: false,
                opacity: 1,
                blendMode: "source-over",
                x: 0,
                y: 0,
                canvas: c,
              };
              updateActiveDoc((d) => ({
                ...d,
                layers: [...d.layers, genLayer],
                activeLayerId: genLayer.id,
                editingMask: false,
              }));
              logs.push(
                `Đã tạo ảnh AI (${data.usedModel || "Nano Banana"}) và đặt thành Layer mới!`
              );
            } else {
              logs.push("Không đọc được dữ liệu ảnh AI trả về.");
            }
          } else {
            logs.push(data.error || "Không tạo được ảnh AI — vui lòng kiểm tra API Key BYOK.");
          }
        } catch {
          logs.push("Lỗi kết nối khi gọi AI tạo ảnh.");
        } finally {
          setBusyMsg(null);
        }
      } else if (act.type === "add_shape") {
        const c = createBlankCanvas(activeDoc.width, activeDoc.height);
        const ctx = c.getContext("2d");
        if (ctx) {
          const sx = Math.round((act.xRatio ?? 0.35) * activeDoc.width);
          const sy = Math.round((act.yRatio ?? 0.35) * activeDoc.height);
          const sw = Math.round((act.wRatio ?? 0.25) * activeDoc.width);
          const sh = Math.round((act.hRatio ?? 0.25) * activeDoc.height);
          ctx.fillStyle = act.fill || "#facc15";
          ctx.beginPath();
          if (act.shape === "circle") ctx.ellipse(sx + sw / 2, sy + sh / 2, sw / 2, sh / 2, 0, 0, Math.PI * 2);
          else ctx.roundRect(sx, sy, sw, sh, 16);
          ctx.fill();
        }
        const shpLayer: Ps26Layer = {
          id: createPs26Id("aishp"),
          name: `AI Shape (${act.shape ?? "rect"})`,
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: "source-over",
          x: 0,
          y: 0,
          canvas: c,
        };
        updateActiveDoc((d) => ({ ...d, layers: [...d.layers, shpLayer], activeLayerId: shpLayer.id }));
        logs.push(`Thêm hình ${act.shape ?? "rect"}`);
      }
    }

    updateActiveDoc((d) => pushHistory({ ...d }, `AI Copilot (${actions.length} lệnh)`));
    setRenderTick((t) => t + 1);
    return logs;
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
    updateActiveDoc((d) => pushHistory({ ...d }, "Adjustments (Levels / Màu)"));
    setRenderTick((t) => t + 1);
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

  const handleSavePenPath = (closed: boolean) => {
    if (!activeDoc || penDraftPts.length < 2) {
      setPenDraftPts([]);
      return;
    }
    const newPath: Ps26PathItem = {
      id: createPs26Id("path"),
      name: `Work Path ${(activeDoc.paths?.length ?? 0) + 1}`,
      points: [...penDraftPts],
      closed,
    };
    updateActiveDoc((d) => ({ ...d, paths: [...(d.paths ?? []), newPath] }));
    setPenDraftPts([]);
    setStatusMsg(`Đã lưu "${newPath.name}" vào tab Paths! Bấm Fill / Stroke / Tạo Vùng chọn ở cột phải.`);
  };

  const handlePathAction = (
    path: Ps26PathItem,
    action: "fill" | "stroke" | "select" | "delete"
  ) => {
    if (!activeDoc) return;
    if (action === "delete") {
      updateActiveDoc((d) => ({
        ...d,
        paths: (d.paths ?? []).filter((p) => p.id !== path.id),
      }));
      return;
    }
    if (action === "select") {
      const sel = createLassoSelection(activeDoc.width, activeDoc.height, path.points);
      updateActiveDoc((d) => ({ ...d, selection: sel, lastSelection: sel ?? d.lastSelection }));
      setStatusMsg(`Đã chuyển "${path.name}" thành vùng chọn Marching Ants!`);
      return;
    }
    if (!activeLayer || activeLayer.locked) return;
    renderPathOnLayer(
      activeLayer,
      path,
      action,
      fgColor,
      Math.max(2, Math.round(brushSize / 4))
    );
    updateActiveDoc((d) =>
      pushHistory({ ...d }, action === "fill" ? `Fill Path (${path.name})` : `Stroke Path (${path.name})`)
    );
    setRenderTick((t) => t + 1);
  };

  const handleApplyCrop = () => {
    if (!activeDoc) return;
    const box = dragBox ?? activeDoc.selection?.bounds ?? null;
    if (!box || box.w < 16 || box.h < 16) return;
    const cx = Math.max(0, Math.round(box.x));
    const cy = Math.max(0, Math.round(box.y));
    const cw = Math.min(activeDoc.width - cx, Math.round(box.w));
    const ch = Math.min(activeDoc.height - cy, Math.round(box.h));
    if (cw < 16 || ch < 16) return;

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
        `Crop (${cw}×${ch})`
      )
    );
    setDragBox(null);
    setRenderTick((t) => t + 1);
  };

  const handleCommitInlineText = async () => {
    if (!activeDoc || !textInputPos) return;
    const text = textInputPos.value.trim();
    if (!text) {
      setTextInputPos(null);
      return;
    }
    await ensureVietFontLoaded(textFontFamily, textBold ? 700 : 400);
    const c = createBlankCanvas(activeDoc.width, activeDoc.height);
    drawWarpedTextOnCanvas(
      c,
      text,
      textInputPos.x,
      textInputPos.y,
      textFontSize,
      fgColor,
      "none",
      textVertical,
      textFontFamily,
      {
        bold: textBold,
        italic: textItalic,
        strokeColor: textStrokeEnabled ? bgColor : undefined,
        strokeWidth: textStrokeEnabled ? Math.max(2, Math.round(textFontSize * 0.045)) : 0,
        shadowBlur: textShadowEnabled ? 10 : 0,
        shadowColor: "rgba(0,0,0,0.45)",
      }
    );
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
        `Type: "${text.slice(0, 14)}"`
      )
    );
    setTextInputPos(null);
    setRenderTick((t) => t + 1);
  };

  const applyWorkspacePreset = (preset: "Essentials" | "Photography" | "Painting") => {
    setWorkspacePreset(preset);
    setShowToolsBar(true);
    setShowOptionsBar(true);
    setShowRightSidebar(true);
    if (preset === "Painting") {
      setTool("brush");
      setTwoColTools(true);
    } else if (preset === "Photography") {
      setTool("crop");
      setShowRulers(true);
    } else {
      setTool("move");
    }
    setStatusMsg(`Đã chuyển Workspace: ${preset}`);
  };

  // ==================== PHÍM TẮT CHUẨN PHOTOSHOP CS6 ====================
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showWelcome || !activeDoc) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      const k = e.key.toLowerCase();

      if (e.key === "F12") {
        e.preventDefault();
        void handleRestoreHistory(0);
        return;
      }
      if (e.shiftKey && e.key === "F5") {
        e.preventDefault();
        setActiveModal("fill");
        return;
      }

      if ((e.ctrlKey || e.metaKey) && k === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && k === "y") {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && k === "n") {
        e.preventDefault();
        setActiveModal("new");
      } else if ((e.ctrlKey || e.metaKey) && k === "o") {
        e.preventDefault();
        openFileInputRef.current?.click();
      } else if ((e.ctrlKey || e.metaKey) && e.altKey && k === "i") {
        e.preventDefault();
        setActiveModal("image-size");
      } else if ((e.ctrlKey || e.metaKey) && e.altKey && k === "c") {
        e.preventDefault();
        setActiveModal("canvas-size");
      } else if ((e.ctrlKey || e.metaKey) && k === "x") {
        e.preventDefault();
        handleCopy(false, true);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && k === "c") {
        e.preventDefault();
        handleCopy(true, false);
      } else if ((e.ctrlKey || e.metaKey) && k === "c") {
        e.preventDefault();
        handleCopy(false, false);
      } else if ((e.ctrlKey || e.metaKey) && k === "v") {
        e.preventDefault();
        handlePaste();
      } else if ((e.ctrlKey || e.metaKey) && k === "a") {
        e.preventDefault();
        const sel = createRectSelection(activeDoc.width, activeDoc.height, 0, 0, activeDoc.width, activeDoc.height, false);
        updateActiveDoc((d) => ({ ...d, selection: sel, lastSelection: sel ?? d.lastSelection }));
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && k === "d") {
        e.preventDefault();
        if (activeDoc.lastSelection) {
          updateActiveDoc((d) => ({ ...d, selection: d.lastSelection ?? null }));
        }
      } else if ((e.ctrlKey || e.metaKey) && k === "d") {
        e.preventDefault();
        updateActiveDoc((d) => ({ ...d, lastSelection: d.selection ?? d.lastSelection, selection: null }));
        setDragBox(null);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && k === "i") {
        e.preventDefault();
        const inv = invertPs26Selection(activeDoc.selection, activeDoc.width, activeDoc.height);
        updateActiveDoc((d) => ({ ...d, selection: inv, lastSelection: inv ?? d.lastSelection }));
      } else if ((e.ctrlKey || e.metaKey) && k === "i") {
        e.preventDefault();
        handleRunFilter("invert", "Đảo màu Invert");
      } else if ((e.ctrlKey || e.metaKey) && k === "f" && lastFilter) {
        e.preventDefault();
        handleRunFilter(lastFilter.id, lastFilter.label);
      } else if ((e.ctrlKey || e.metaKey) && k === "j") {
        e.preventDefault();
        handleDuplicateLayer();
      } else if ((e.ctrlKey || e.metaKey) && k === "e") {
        e.preventDefault();
        handleMergeDown();
      } else if ((e.ctrlKey || e.metaKey) && k === "r") {
        e.preventDefault();
        setShowRulers((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && k === "0") {
        e.preventDefault();
        fitZoom(activeDoc.width, activeDoc.height);
      } else if ((e.ctrlKey || e.metaKey) && k === "1") {
        e.preventDefault();
        setZoom(1);
      } else if ((e.key === "Delete" || e.key === "Backspace") && activeDoc.selection && activeLayer && !activeLayer.locked) {
        e.preventDefault();
        eraseSelectedPixels(activeLayer, activeDoc.selection, activeDoc.width, activeDoc.height);
        updateActiveDoc((d) => pushHistory({ ...d }, "Clear Selection"));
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
        else if (k === "p") setTool("pen");
        else if (k === "t") setTool("text");
        else if (k === "u") setTool("shape");
        else if (k === "h") setTool("hand");
        else if (k === "z") setTool("zoom");
        else if (k === "q") setQuickMaskMode((v) => !v);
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
    lastFilter,
    handleUndo,
    handleRedo,
    handleRestoreHistory,
    handleCopy,
    handlePaste,
    handleDuplicateLayer,
    handleMergeDown,
    handleRunFilter,
    updateActiveDoc,
    pushHistory,
    fitZoom,
  ]);

  // ==================== TƯƠNG TÁC CANVAS PIXEL ====================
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
        setStatusMsg(`Eyedropper: Lấy màu ${hex.toUpperCase()} tại (${px}, ${py})`);
      }
      return;
    }

    if (tool === "pen") {
      setPenDraftPts((prev) => [...prev, pt]);
      setStatusMsg(`Pen Tool (P): Đã đặt ${penDraftPts.length + 1} điểm neo — bấm Lưu Path trên Options Bar!`);
      return;
    }

    if (tool === "text") {
      setTextInputPos({ x: pt.x, y: pt.y, value: "" });
      return;
    }

    if (tool === "wand") {
      if (!activeLayer) return;
      const rawSel = createMagicWandSelection(
        activeDoc,
        activeLayer,
        pt.x,
        pt.y,
        tolerance,
        contiguous
      );
      const nextSel = combineSelectionMasks(
        activeDoc.selection,
        rawSel,
        selCombineMode,
        activeDoc.width,
        activeDoc.height
      );
      updateActiveDoc((d) => ({ ...d, selection: nextSel, lastSelection: nextSel ?? d.lastSelection }));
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
      updateActiveDoc((d) => pushHistory({ ...d }, `Paint Bucket (${fgColor.toUpperCase()})`));
      setRenderTick((t) => t + 1);
      return;
    }

    if (tool === "clone" && e.altKey) {
      e.preventDefault();
      setCloneSource({ x: pt.x, y: pt.y });
      setStatusMsg(`Clone Stamp: Đã đặt mẫu nguồn tại (${pt.x}, ${pt.y})`);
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

    const target = getPaintTargetCanvas();
    if (!target || !activeLayer) return;
    const before = cloneCanvas(target);
    const lx = pt.x - activeLayer.x;
    const ly = pt.y - activeLayer.y;
    let cloneBase: HTMLCanvasElement | null = null;
    let cloneOffX = 0;
    let cloneOffY = 0;

    if (tool === "clone") {
      if (!cloneSource) {
        setStatusMsg("Clone Stamp (S): Giữ Alt + Click trên ảnh để lấy điểm nguồn trước!");
        return;
      }
      cloneBase = cloneCanvas(target);
      cloneOffX = cloneSource.x - pt.x;
      cloneOffY = cloneSource.y - pt.y;
      cloneStampDab(cloneBase, target, lx + cloneOffX, ly + cloneOffY, lx, ly, brushSize, brushOpacity / 100);
    } else if (tool === "brush" || tool === "eraser") {
      paintBrushDab(target, lx, ly, brushSize, brushHardness, brushOpacity / 100, fgColor, tool === "eraser");
    } else if (tool === "heal") {
      spotHealDab(target, lx, ly, brushSize);
    } else if (tool === "blur") {
      localBlurDab(target, lx, ly, brushSize, brushOpacity / 100);
    } else if (tool === "dodge" || tool === "burn") {
      dodgeBurnDab(target, lx, ly, brushSize, tool, (brushOpacity / 100) * 0.25);
    }

    if (activeDoc.selection) {
      applySelectionMaskGuard(before, target, activeLayer.x, activeLayer.y, activeDoc.selection, activeDoc.width, activeDoc.height);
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

      // Cập nhật bảng Info (X, Y, R, G, B) trực tiếp
      if (pt.x >= 0 && pt.x < activeDoc.width && pt.y >= 0 && pt.y < activeDoc.height) {
        const ctx = displayCanvasRef.current?.getContext("2d");
        if (ctx) {
          const d = ctx.getImageData(pt.x, pt.y, 1, 1).data;
          setCursorInfo({ x: pt.x, y: pt.y, r: d[0] ?? 0, g: d[1] ?? 0, b: d[2] ?? 0 });
        }
      }

      const st = pointerStateRef.current;
      if (!st || !st.active) return;

      if (st.tool === "rect-select" || st.tool === "ellipse-select" || st.tool === "crop" || st.tool === "shape") {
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
        activeLayer.x = st.layerOrigX + (pt.x - st.startX);
        activeLayer.y = st.layerOrigY + (pt.y - st.startY);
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
        paintLineStroke(target, lx1, ly1, lx2, ly2, brushSize, brushHardness, brushOpacity / 100, fgColor, st.tool === "eraser");
      } else if (st.tool === "clone" && st.cloneBaseCanvas) {
        cloneStampDab(st.cloneBaseCanvas, target, lx2 + st.cloneOffsetX, ly2 + st.cloneOffsetY, lx2, ly2, brushSize, brushOpacity / 100);
      } else if (st.tool === "heal") {
        spotHealDab(target, lx2, ly2, brushSize);
      } else if (st.tool === "blur") {
        localBlurDab(target, lx2, ly2, brushSize, brushOpacity / 100);
      } else if (st.tool === "dodge" || st.tool === "burn") {
        dodgeBurnDab(target, lx2, ly2, brushSize, st.tool, (brushOpacity / 100) * 0.22);
      }

      if (activeDoc.selection && st.beforeCanvas) {
        applySelectionMaskGuard(st.beforeCanvas, target, activeLayer.x, activeLayer.y, activeDoc.selection, activeDoc.width, activeDoc.height);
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
        const rawSel = createRectSelection(activeDoc.width, activeDoc.height, dragBox.x, dragBox.y, dragBox.w, dragBox.h, st.tool === "ellipse-select");
        const nextSel = combineSelectionMasks(activeDoc.selection, rawSel, selCombineMode, activeDoc.width, activeDoc.height);
        updateActiveDoc((d) => ({ ...d, selection: nextSel, lastSelection: nextSel ?? d.lastSelection }));
        setDragBox(null);
        return;
      }

      if (st.tool === "lasso") {
        const rawSel = createLassoSelection(activeDoc.width, activeDoc.height, lassoPts);
        const nextSel = combineSelectionMasks(activeDoc.selection, rawSel, selCombineMode, activeDoc.width, activeDoc.height);
        updateActiveDoc((d) => ({ ...d, selection: nextSel, lastSelection: nextSel ?? d.lastSelection }));
        setLassoPts([]);
        return;
      }

      if (st.tool === "gradient" && gradLine && activeLayer && !activeLayer.locked) {
        drawGradientOnLayer(activeLayer, gradLine.x1, gradLine.y1, gradLine.x2, gradLine.y2, fgColor, bgColor, gradientRadial, activeDoc.selection, activeDoc.width, activeDoc.height);
        setGradLine(null);
        updateActiveDoc((d) => pushHistory({ ...d }, "Gradient Tool"));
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
          if (shapeKind === "rect") ctx.rect(dragBox.x, dragBox.y, dragBox.w, dragBox.h);
          else ctx.ellipse(dragBox.x + dragBox.w / 2, dragBox.y + dragBox.h / 2, dragBox.w / 2, dragBox.h / 2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        const shapeLayer: Ps26Layer = {
          id: createPs26Id("shp"),
          name: shapeKind === "rect" ? "Shape Hình chữ nhật" : "Shape Hình Elip",
          visible: true,
          locked: false,
          opacity: 1,
          blendMode: "source-over",
          x: 0,
          y: 0,
          canvas: c,
        };
        updateActiveDoc((d) => pushHistory({ ...d, layers: [...d.layers, shapeLayer], activeLayerId: shapeLayer.id, editingMask: false }, `Vẽ ${shapeLayer.name}`));
        setDragBox(null);
        setRenderTick((t) => t + 1);
        return;
      }

      if (st.tool === "move") {
        updateActiveDoc((d) => pushHistory({ ...d }, "Move Layer"));
        setRenderTick((t) => t + 1);
        return;
      }

      if (["brush", "eraser", "clone", "heal", "blur", "dodge", "burn"].includes(st.tool)) {
        updateActiveDoc((d) => pushHistory({ ...d }, `${st.tool.toUpperCase()} Tool`));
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

  const rulerX = activeDoc ? Array.from({ length: Math.ceil(activeDoc.width / 100) + 1 }, (_, i) => i * 100) : [];
  const rulerY = activeDoc ? Array.from({ length: Math.ceil(activeDoc.height / 100) + 1 }, (_, i) => i * 100) : [];

  return (
    <div className="flex-1 min-h-0 flex flex-col bg-[#1e1e20] text-[#e5e7eb] overflow-hidden relative">
      <input
        ref={openFileInputRef}
        type="file"
        multiple
        accept=".psd,.ai,.pdf,.svg,.png,.jpg,.jpeg,.webp,.gif,.bmp"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleOpenFiles(e.target.files);
          }
          e.target.value = "";
        }}
        className="hidden"
      />
      <input
        ref={placeImageInputRef}
        type="file"
        multiple
        accept="image/*,.svg"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handlePlaceImagesAsLayers(e.target.files);
          }
          e.target.value = "";
        }}
        className="hidden"
      />

      {/* ==================== 11 MENU BAR CHUẨN 12 ẢNH ADOBE PHOTOSHOP CS6 ==================== */}
      <div className="h-8 bg-[#2e2e32] border-b border-[#19191b] px-2 flex items-center justify-between gap-2 shrink-0 z-30 text-[11px]">
        <div className="flex items-center gap-0.5 min-w-0 overflow-x-visible">
          {(
            [
              { key: "file", label: "File" },
              { key: "edit", label: "Edit" },
              { key: "image", label: "Image" },
              { key: "layer", label: "Layer" },
              { key: "type", label: "Type" },
              { key: "select", label: "Select" },
              { key: "filter", label: "Filter" },
              { key: "3d", label: "3D" },
              { key: "view", label: "View" },
              { key: "window", label: "Window" },
              { key: "help", label: "Help" },
            ] as const
          ).map((m) => (
            <div key={m.key} className="relative" onClick={(e) => e.stopPropagation()}>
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
                <div className="absolute left-0 top-7 w-64 max-h-[75vh] overflow-y-auto rounded-lg bg-[#252529] border border-[#4a4a52] shadow-2xl py-1 text-[11px] text-gray-200 z-50">
                  {/* ---- 1. FILE ---- */}
                  {m.key === "file" && (
                    <>
                      <PsMenuBtn label="New... (Dự án mới)" shortcut="Ctrl+N" onClick={() => { setOpenMenu(null); setActiveModal("new"); }} />
                      <PsMenuBtn label="Open... (.PSD/.AI/.PDF/Ảnh)" shortcut="Ctrl+O" onClick={() => { setOpenMenu(null); openFileInputRef.current?.click(); }} />
                      <PsMenuBtn label="Place... (Chèn ảnh vào Layer)" onClick={() => { setOpenMenu(null); placeImageInputRef.current?.click(); }} />
                      {recentNames.length > 0 && (
                        <div className="px-3 py-1 text-[10px] text-gray-400 border-y border-white/10 my-1">
                          Gần đây: {recentNames.slice(0, 3).join(", ")}
                        </div>
                      )}
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Close (Đóng tab hiện tại)" shortcut="Ctrl+W" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc) return;
                        const rem = docs.filter((x) => x.id !== activeDoc.id);
                        setDocs(rem);
                        setActiveDocId(rem[0]?.id ?? null);
                        if (rem.length === 0) setShowWelcome(true);
                      }} />
                      <PsMenuBtn label="Close All (Đóng tất cả)" onClick={() => { setOpenMenu(null); setDocs([]); setActiveDocId(null); setShowWelcome(true); }} />
                      <PsMenuBtn label="Revert (Quay về ảnh gốc)" shortcut="F12" onClick={() => { setOpenMenu(null); void handleRestoreHistory(0); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Save as .PSD (Nhiều Layer)" shortcut="Ctrl+S" onClick={() => { setOpenMenu(null); void handleExport("psd"); }} />
                      <PsMenuBtn label="Save for Web... (PNG/JPG/WebP)" shortcut="Alt+Shift+Ctrl+S" onClick={() => { setOpenMenu(null); setActiveModal("save-web"); }} />
                      <PsMenuBtn label="Export PNG (Trong suốt)" onClick={() => { setOpenMenu(null); void handleExport("png"); }} />
                      <PsMenuBtn label="Export PDF In ấn" onClick={() => { setOpenMenu(null); void handleExport("pdf"); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="File Info..." shortcut="Alt+Shift+Ctrl+I" onClick={() => { setOpenMenu(null); setActiveModal("file-info"); }} />
                      <PsMenuBtn label="Print... (In trực tiếp)" shortcut="Ctrl+P" onClick={() => { setOpenMenu(null); handlePrintDoc(); }} />
                    </>
                  )}

                  {/* ---- 2. EDIT ---- */}
                  {m.key === "edit" && (
                    <>
                      <PsMenuBtn label="Undo / Step Backward" shortcut="Ctrl+Z" onClick={() => { setOpenMenu(null); handleUndo(); }} />
                      <PsMenuBtn label="Step Forward (Redo)" shortcut="Shift+Ctrl+Z" onClick={() => { setOpenMenu(null); handleRedo(); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Cut (Cắt vùng chọn)" shortcut="Ctrl+X" onClick={() => { setOpenMenu(null); handleCopy(false, true); }} />
                      <PsMenuBtn label="Copy (Sao chép lớp)" shortcut="Ctrl+C" onClick={() => { setOpenMenu(null); handleCopy(false, false); }} />
                      <PsMenuBtn label="Copy Merged (Sao chép tất cả lớp)" shortcut="Shift+Ctrl+C" onClick={() => { setOpenMenu(null); handleCopy(true, false); }} />
                      <PsMenuBtn label="Paste (Dán thành Layer mới)" shortcut="Ctrl+V" onClick={() => { setOpenMenu(null); handlePaste(); }} />
                      <PsMenuBtn label="Clear (Xóa trong vùng chọn)" shortcut="Delete" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc || !activeDoc.selection || !activeLayer || activeLayer.locked) return;
                        eraseSelectedPixels(activeLayer, activeDoc.selection, activeDoc.width, activeDoc.height);
                        updateActiveDoc((d) => pushHistory({ ...d }, "Clear Selection"));
                        setRenderTick((t) => t + 1);
                      }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Fill... (Đổ màu FG/BG/50% Gray)" shortcut="Shift+F5" onClick={() => { setOpenMenu(null); setActiveModal("fill"); }} />
                      <PsMenuBtn label="Stroke... (Vẽ viền vùng chọn)" onClick={() => { setOpenMenu(null); setActiveModal("stroke"); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Transform: Rotate 90° CW" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc || !activeLayer || activeLayer.locked) return;
                        transformLayerPixels(activeLayer, "90cw");
                        updateActiveDoc((d) => pushHistory({ ...d }, "Transform Layer 90° CW"));
                        setRenderTick((t) => t + 1);
                      }} />
                      <PsMenuBtn label="Transform: Rotate 90° CCW" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc || !activeLayer || activeLayer.locked) return;
                        transformLayerPixels(activeLayer, "90ccw");
                        updateActiveDoc((d) => pushHistory({ ...d }, "Transform Layer 90° CCW"));
                        setRenderTick((t) => t + 1);
                      }} />
                      <PsMenuBtn label="Transform: Flip Horizontal (Lật ngang)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc || !activeLayer || activeLayer.locked) return;
                        transformLayerPixels(activeLayer, "fliph");
                        updateActiveDoc((d) => pushHistory({ ...d }, "Flip Layer Horizontal"));
                        setRenderTick((t) => t + 1);
                      }} />
                      <PsMenuBtn label="Transform: Flip Vertical (Lật dọc)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc || !activeLayer || activeLayer.locked) return;
                        transformLayerPixels(activeLayer, "flipv");
                        updateActiveDoc((d) => pushHistory({ ...d }, "Flip Layer Vertical"));
                        setRenderTick((t) => t + 1);
                      }} />
                      <PsMenuBtn label="Transform: Phóng to Layer (+18%)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc || !activeLayer || activeLayer.locked) return;
                        transformLayerPixels(activeLayer, "scale-up");
                        updateActiveDoc((d) => pushHistory({ ...d }, "Scale Layer Up"));
                        setRenderTick((t) => t + 1);
                      }} />
                      <PsMenuBtn label="Transform: Thu nhỏ Layer (-16%)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc || !activeLayer || activeLayer.locked) return;
                        transformLayerPixels(activeLayer, "scale-down");
                        updateActiveDoc((d) => pushHistory({ ...d }, "Scale Layer Down"));
                        setRenderTick((t) => t + 1);
                      }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Purge History (Dọn bộ nhớ lịch sử)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc) return;
                        updateActiveDoc((d) => ({ ...d, history: [captureHistoryItem(d, "Purge History")], historyIndex: 0 }));
                      }} />
                      <PsMenuBtn label="Keyboard Shortcuts..." shortcut="Alt+Shift+Ctrl+K" onClick={() => { setOpenMenu(null); setActiveModal("shortcuts"); }} />
                    </>
                  )}

                  {/* ---- 3. IMAGE ---- */}
                  {m.key === "image" && (
                    <>
                      <PsMenuBtn label="Adjustments (Levels / Hue / Curves)..." onClick={() => { setOpenMenu(null); handleOpenAdjustModal(); }} />
                      <PsMenuBtn label="Auto Tone (Tự cân sáng RGB)" shortcut="Shift+Ctrl+L" onClick={() => { setOpenMenu(null); handleRunFilter("auto-tone", "Auto Tone"); }} />
                      <PsMenuBtn label="Auto Contrast" shortcut="Alt+Shift+Ctrl+L" onClick={() => { setOpenMenu(null); handleRunFilter("auto-contrast", "Auto Contrast"); }} />
                      <PsMenuBtn label="Auto Color" shortcut="Shift+Ctrl+B" onClick={() => { setOpenMenu(null); handleRunFilter("auto-color", "Auto Color"); }} />
                      <PsMenuBtn label="Mode: Grayscale (Đen trắng)" onClick={() => { setOpenMenu(null); handleRunFilter("desaturate", "Grayscale"); }} />
                      <PsMenuBtn label="Invert (Đảo màu âm bản)" shortcut="Ctrl+I" onClick={() => { setOpenMenu(null); handleRunFilter("invert", "Invert"); }} />
                      <PsMenuBtn label="Posterize / Threshold" onClick={() => { setOpenMenu(null); handleRunFilter("posterize", "Posterize"); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Image Size... (Đổi cỡ ảnh)" shortcut="Alt+Ctrl+I" onClick={() => { setOpenMenu(null); setActiveModal("image-size"); }} />
                      <PsMenuBtn label="Canvas Size... (Đổi khổ giấy)" shortcut="Alt+Ctrl+C" onClick={() => { setOpenMenu(null); setActiveModal("canvas-size"); }} />
                      <PsMenuBtn label="Image Rotation: 90° CW" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc) return;
                        updateActiveDoc((d) => pushHistory(rotateOrFlipDoc(d, "90cw"), "Xoay ảnh 90° CW"));
                        setRenderTick((t) => t + 1);
                      }} />
                      <PsMenuBtn label="Image Rotation: 90° CCW" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc) return;
                        updateActiveDoc((d) => pushHistory(rotateOrFlipDoc(d, "90ccw"), "Xoay ảnh 90° CCW"));
                        setRenderTick((t) => t + 1);
                      }} />
                      <PsMenuBtn label="Image Rotation: 180°" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc) return;
                        updateActiveDoc((d) => pushHistory(rotateOrFlipDoc(d, "180"), "Xoay ảnh 180°"));
                        setRenderTick((t) => t + 1);
                      }} />
                      <PsMenuBtn label="Flip Canvas Horizontal" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc) return;
                        updateActiveDoc((d) => pushHistory(rotateOrFlipDoc(d, "fliph"), "Lật ngang toàn ảnh"));
                        setRenderTick((t) => t + 1);
                      }} />
                      <PsMenuBtn label="Crop (Cắt theo vùng chọn)" onClick={() => { setOpenMenu(null); handleApplyCrop(); }} />
                      <PsMenuBtn label="Trim... (Cắt gọn viền trong suốt)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc) return;
                        const trimmed = trimDocTransparent(activeDoc);
                        if (trimmed) {
                          updateActiveDoc(() => pushHistory(trimmed, "Trim Transparent"));
                          setRenderTick((t) => t + 1);
                        }
                      }} />
                      <PsMenuBtn label="Duplicate... (Nhân bản sang Tab mới)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc) return;
                        const copyDoc: Ps26Doc = {
                          ...activeDoc,
                          id: createPs26Id("doc"),
                          title: `${activeDoc.title} copy`,
                          layers: activeDoc.layers.map((l) => ({ ...l, id: createPs26Id("l"), canvas: cloneCanvas(l.canvas), maskCanvas: l.maskCanvas ? cloneCanvas(l.maskCanvas) : undefined })),
                        };
                        setDocs((prev) => [...prev, copyDoc]);
                        setActiveDocId(copyDoc.id);
                      }} />
                    </>
                  )}

                  {/* ---- 4. LAYER ---- */}
                  {m.key === "layer" && (
                    <>
                      <PsMenuBtn label="✨ Kho tạo ảnh & video AI miễn phí" onClick={() => { setOpenMenu(null); setFreeHubOpen(true); }} />
                      <PsMenuBtn label="New Layer (Lớp trong suốt)" onClick={() => { setOpenMenu(null); handleAddNewLayer(); }} />
                      <PsMenuBtn label="New Fill Layer (Màu FG)" onClick={() => { setOpenMenu(null); handleAddNewLayer(fgColor, `Color Fill (${fgColor})`); }} />
                      <PsMenuBtn label="Duplicate Layer" shortcut="Ctrl+J" onClick={() => { setOpenMenu(null); handleDuplicateLayer(); }} />
                      <PsMenuBtn label="Delete Layer" onClick={() => { setOpenMenu(null); handleDeleteLayer(); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="✨ Smart Harmonize (Khớp sáng & Bóng 3D)" onClick={() => { setOpenMenu(null); handleSmartHarmonize(0.75); }} />
                      <PsMenuBtn label="✨ AI Outpaint (Mở rộng khung 4 hướng)" onClick={() => { setOpenMenu(null); void handleAiOutpaint(); }} />
                      <PsMenuBtn label="✨ Bung ảnh thành đa lớp (Decompose)" onClick={() => { setOpenMenu(null); void handleDecomposeToLayers(); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="✨ Tách nền AI (Người & Vạn vật • Khử viền tóc)" onClick={() => { setOpenMenu(null); void handleAiRemoveBg("auto", false); }} />
                      <PsMenuBtn label="✨ Tách nền Vạn vật / Sản phẩm / Logo (0đ)" onClick={() => { setOpenMenu(null); void handleAiRemoveBg("object", false); }} />
                      <PsMenuBtn label="✨ Tách nền Siêu nét WebGPU RMBG-1.4" onClick={() => { setOpenMenu(null); void handleAiRemoveBg("rmbg-pro", false); }} />
                      <PsMenuBtn label="✨ Tách nền → Layer Mask (Giữ ảnh gốc)" onClick={() => { setOpenMenu(null); void handleAiRemoveBg("auto", true); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Layer Mask → Reveal All (Trắng)" onClick={() => { setOpenMenu(null); handleToggleLayerMask("reveal"); }} />
                      <PsMenuBtn label="Layer Mask → Hide All (Đen)" onClick={() => { setOpenMenu(null); handleToggleLayerMask("hide"); }} />
                      <PsMenuBtn label="Layer Mask → Delete Mask" onClick={() => { setOpenMenu(null); handleToggleLayerMask("delete"); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Arrange → Bring to Front" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc || !activeLayer) return;
                        updateActiveDoc((d) => pushHistory({ ...d, layers: [...d.layers.filter((l) => l.id !== activeLayer.id), activeLayer] }, "Bring to Front"));
                        setRenderTick((t) => t + 1);
                      }} />
                      <PsMenuBtn label="Arrange → Send to Back" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc || !activeLayer) return;
                        updateActiveDoc((d) => pushHistory({ ...d, layers: [activeLayer, ...d.layers.filter((l) => l.id !== activeLayer.id)] }, "Send to Back"));
                        setRenderTick((t) => t + 1);
                      }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Merge Down (Gộp xuống)" shortcut="Ctrl+E" onClick={() => { setOpenMenu(null); handleMergeDown(); }} />
                      <PsMenuBtn label="Merge Visible (Gộp lớp đang hiện)" shortcut="Shift+Ctrl+E" onClick={() => { setOpenMenu(null); handleFlattenAll(true); }} />
                      <PsMenuBtn label="Flatten Image (Gộp phẳng toàn bộ)" onClick={() => { setOpenMenu(null); handleFlattenAll(false); }} />
                    </>
                  )}

                  {/* ---- 5. TYPE (MỚI — ẢNH 6 CS6) ---- */}
                  {m.key === "type" && (
                    <>
                      <PsMenuBtn label="Horizontal Type Tool (Chữ ngang)" shortcut="T" onClick={() => { setOpenMenu(null); setTextVertical(false); setTool("text"); }} />
                      <PsMenuBtn label="Vertical Type Tool (Chữ dọc)" onClick={() => { setOpenMenu(null); setTextVertical(true); setTool("text"); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Warp Text... (Chữ uốn cong Arc/Wave)" onClick={() => { setOpenMenu(null); setActiveModal("warp-text"); }} />
                      <PsMenuBtn label="Paste Lorem Ipsum (Chèn chữ mẫu)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc) return;
                        const c = createBlankCanvas(activeDoc.width, activeDoc.height);
                        drawWarpedTextOnCanvas(c, "Điểm 10⁺ Online — Photosop 26 pro\nThiết kế đồ họa chuẩn chuyên gia", 60, 80, 38, fgColor, "none", false);
                        const l: Ps26Layer = { id: createPs26Id("lorem"), name: "T: Lorem Ipsum", visible: true, locked: false, opacity: 1, blendMode: "source-over", x: 0, y: 0, canvas: c };
                        updateActiveDoc((d) => pushHistory({ ...d, layers: [...d.layers, l], activeLayerId: l.id, editingMask: false }, "Paste Lorem Ipsum"));
                        setRenderTick((t) => t + 1);
                      }} />
                    </>
                  )}

                  {/* ---- 6. SELECT (ẢNH 7 CS6) ---- */}
                  {m.key === "select" && (
                    <>
                      <PsMenuBtn label="All (Chọn tất cả)" shortcut="Ctrl+A" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc) return;
                        const sel = createRectSelection(activeDoc.width, activeDoc.height, 0, 0, activeDoc.width, activeDoc.height, false);
                        updateActiveDoc((d) => ({ ...d, selection: sel, lastSelection: sel ?? d.lastSelection }));
                      }} />
                      <PsMenuBtn label="Deselect (Bỏ chọn)" shortcut="Ctrl+D" onClick={() => {
                        setOpenMenu(null);
                        updateActiveDoc((d) => ({ ...d, lastSelection: d.selection ?? d.lastSelection, selection: null }));
                      }} />
                      <PsMenuBtn label="Reselect (Chọn lại vùng vừa bỏ)" shortcut="Shift+Ctrl+D" onClick={() => {
                        setOpenMenu(null);
                        if (activeDoc?.lastSelection) updateActiveDoc((d) => ({ ...d, selection: d.lastSelection ?? null }));
                      }} />
                      <PsMenuBtn label="Inverse (Đảo ngược vùng chọn)" shortcut="Shift+Ctrl+I" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc) return;
                        updateActiveDoc((d) => ({ ...d, selection: invertPs26Selection(d.selection, d.width, d.height) }));
                      }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Color Range (Chọn theo màu FG)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc || !activeLayer) return;
                        const sel = createColorRangeSelection(activeDoc, activeLayer, fgColor, 54);
                        updateActiveDoc((d) => ({ ...d, selection: sel, lastSelection: sel ?? d.lastSelection }));
                      }} />
                      <PsMenuBtn label="Modify → Expand (+6 px)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc?.selection) return;
                        updateActiveDoc((d) => ({ ...d, selection: modifySelectionMask(d.selection, "expand", 6, d.width, d.height) }));
                      }} />
                      <PsMenuBtn label="Modify → Contract (-6 px)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc?.selection) return;
                        updateActiveDoc((d) => ({ ...d, selection: modifySelectionMask(d.selection, "contract", 6, d.width, d.height) }));
                      }} />
                      <PsMenuBtn label="Modify → Border (Viền 6 px)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc?.selection) return;
                        updateActiveDoc((d) => ({ ...d, selection: modifySelectionMask(d.selection, "border", 6, d.width, d.height) }));
                      }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label={quickMaskMode ? "✓ Thoát Quick Mask Mode" : "Edit in Quick Mask Mode"} shortcut="Q" onClick={() => { setOpenMenu(null); setQuickMaskMode((v) => !v); }} />
                      <PsMenuBtn label="Save Selection (Lưu vùng chọn)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc?.selection) return;
                        updateActiveDoc((d) => ({ ...d, savedSelection: d.selection }));
                        setStatusMsg("Đã lưu vùng chọn vào kênh tạm!");
                      }} />
                      <PsMenuBtn label="Load Selection (Nạp lại vùng chọn)" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc?.savedSelection) return;
                        updateActiveDoc((d) => ({ ...d, selection: d.savedSelection ?? null }));
                      }} />
                    </>
                  )}

                  {/* ---- 7. FILTER (ẢNH 8 CS6) ---- */}
                  {m.key === "filter" && (
                    <>
                      <PsMenuBtn
                        label="⚡ Liquify Studio (WebGL2 GPU 60 FPS)..."
                        shortcut="Shift+Ctrl+X"
                        onClick={() => {
                          setOpenMenu(null);
                          if (!activeLayer || activeLayer.locked) return;
                          setShowLiquifyModal(true);
                        }}
                      />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      {lastFilter && (
                        <>
                          <PsMenuBtn label={`Last Filter: ${lastFilter.label}`} shortcut="Ctrl+F" onClick={() => { setOpenMenu(null); handleRunFilter(lastFilter.id, lastFilter.label); }} />
                          <div className="my-1 border-t border-[#3b3b42]" />
                        </>
                      )}
                      <PsMenuBtn label="Blur → Gaussian Blur" onClick={() => { setOpenMenu(null); handleRunFilter("gaussian-blur", "Gaussian Blur"); }} />
                      <PsMenuBtn label="Blur → Motion Blur (Chuyển động)" onClick={() => { setOpenMenu(null); handleRunFilter("motion-blur", "Motion Blur"); }} />
                      <PsMenuBtn label="Blur → Radial Blur (Xoáy tâm)" onClick={() => { setOpenMenu(null); handleRunFilter("radial-blur", "Radial Blur"); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Distort → Wave (Lượn sóng)" onClick={() => { setOpenMenu(null); handleRunFilter("wave", "Distort Wave"); }} />
                      <PsMenuBtn label="Distort → Twirl (Xoáy lốc)" onClick={() => { setOpenMenu(null); handleRunFilter("twirl", "Distort Twirl"); }} />
                      <PsMenuBtn label="Distort → Spherize (Cầu lồi)" onClick={() => { setOpenMenu(null); handleRunFilter("spherize", "Distort Spherize"); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Noise → Add Noise" onClick={() => { setOpenMenu(null); handleRunFilter("noise", "Add Noise"); }} />
                      <PsMenuBtn label="Pixelate → Mosaic" onClick={() => { setOpenMenu(null); handleRunFilter("pixelate", "Mosaic Pixelate"); }} />
                      <PsMenuBtn label="Render → Clouds (Tạo mây)" onClick={() => { setOpenMenu(null); handleRunFilter("clouds", "Render Clouds"); }} />
                      <PsMenuBtn label="Render → Lens Flare (Lóe sáng)" onClick={() => { setOpenMenu(null); handleRunFilter("lens-flare", "Lens Flare"); }} />
                      <PsMenuBtn label="Render → Vignette (Tối góc)" onClick={() => { setOpenMenu(null); handleRunFilter("vignette", "Vignette"); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Sharpen → Unsharp Mask" onClick={() => { setOpenMenu(null); handleRunFilter("sharpen", "Unsharp Mask"); }} />
                      <PsMenuBtn label="Stylize → Emboss 3D" onClick={() => { setOpenMenu(null); handleRunFilter("emboss", "Emboss 3D"); }} />
                      <PsMenuBtn label="Stylize → Find Edges (Tìm viền)" onClick={() => { setOpenMenu(null); handleRunFilter("find-edges", "Find Edges"); }} />
                      <PsMenuBtn label="Stylize → Solarize" onClick={() => { setOpenMenu(null); handleRunFilter("solarize", "Solarize"); }} />
                      <PsMenuBtn label="Oil Paint (Tranh sơn dầu)" onClick={() => { setOpenMenu(null); handleRunFilter("oil-paint", "Oil Paint"); }} />
                    </>
                  )}

                  {/* ---- 8. 3D (MỚI — ẢNH 9 CS6) ---- */}
                  {m.key === "3d" && (
                    <>
                      <PsMenuBtn label="New 3D Extrusion from Layer (Đùn khối 3D)" onClick={() => { setOpenMenu(null); handleRunFilter("3d-extrude", "3D Extrusion"); }} />
                      <PsMenuBtn label="3D Anaglyph (Hiệu ứng 3D Đỏ-Xanh)" onClick={() => { setOpenMenu(null); handleRunFilter("3d-anaglyph", "3D Anaglyph"); }} />
                      <PsMenuBtn label="3D Perspective Tilt (Nghiêng phối cảnh)" onClick={() => { setOpenMenu(null); handleRunFilter("3d-perspective", "3D Perspective"); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Tạo Khối cầu 3D ánh sáng lên Layer mới" onClick={() => {
                        setOpenMenu(null);
                        if (!activeDoc) return;
                        const c = createBlankCanvas(activeDoc.width, activeDoc.height);
                        const ctx = c.getContext("2d");
                        if (ctx) {
                          const r = Math.min(activeDoc.width, activeDoc.height) * 0.24;
                          const cx = activeDoc.width / 2;
                          const cy = activeDoc.height / 2;
                          const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.08, cx, cy, r);
                          g.addColorStop(0, "#ffffff");
                          g.addColorStop(0.35, fgColor);
                          g.addColorStop(1, "#020617");
                          ctx.fillStyle = g;
                          ctx.beginPath();
                          ctx.arc(cx, cy, r, 0, Math.PI * 2);
                          ctx.fill();
                        }
                        const l: Ps26Layer = { id: createPs26Id("3d"), name: "3D Sphere Mesh", visible: true, locked: false, opacity: 1, blendMode: "source-over", x: 0, y: 0, canvas: c };
                        updateActiveDoc((d) => pushHistory({ ...d, layers: [...d.layers, l], activeLayerId: l.id, editingMask: false }, "3D Sphere Mesh"));
                        setRenderTick((t) => t + 1);
                      }} />
                    </>
                  )}

                  {/* ---- 9. VIEW (ẢNH 10 CS6) ---- */}
                  {m.key === "view" && (
                    <>
                      <PsMenuBtn label="Zoom In (Phóng to)" shortcut="Ctrl++" onClick={() => { setOpenMenu(null); setZoom((z) => Math.min(4, +(z + 0.15).toFixed(2))); }} />
                      <PsMenuBtn label="Zoom Out (Thu nhỏ)" shortcut="Ctrl+-" onClick={() => { setOpenMenu(null); setZoom((z) => Math.max(0.15, +(z - 0.15).toFixed(2))); }} />
                      <PsMenuBtn label="Fit on Screen" shortcut="Ctrl+0" onClick={() => { setOpenMenu(null); if (activeDoc) fitZoom(activeDoc.width, activeDoc.height); }} />
                      <PsMenuBtn label="Actual Pixels (100%)" shortcut="Ctrl+1" onClick={() => { setOpenMenu(null); setZoom(1); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label={showRulers ? "✓ Rulers (Thước đo)" : "Rulers (Thước đo)"} shortcut="Ctrl+R" onClick={() => { setOpenMenu(null); setShowRulers((v) => !v); }} />
                      <PsMenuBtn label={showGrid ? "✓ Show Grid (Lưới)" : "Show Grid (Lưới)"} onClick={() => { setOpenMenu(null); setShowGrid((v) => !v); }} />
                      <PsMenuBtn label={showGuides ? "✓ Show Guides (Đường gióng)" : "Show Guides"} onClick={() => { setOpenMenu(null); setShowGuides((v) => !v); }} />
                      <PsMenuBtn label="New Guide... (Thêm đường gióng)" onClick={() => { setOpenMenu(null); setActiveModal("new-guide"); }} />
                      <PsMenuBtn label="Clear Guides (Xóa đường gióng)" onClick={() => {
                        setOpenMenu(null);
                        updateActiveDoc((d) => ({ ...d, guides: [] }));
                      }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label="Screen Mode: Toàn màn hình" onClick={() => {
                        setOpenMenu(null);
                        if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.();
                        else void document.exitFullscreen?.();
                      }} />
                    </>
                  )}

                  {/* ---- 10. WINDOW (MỚI — ẢNH 11 CS6) ---- */}
                  {m.key === "window" && (
                    <>
                      <PsMenuBtn label={`Workspace → Essentials ${workspacePreset === "Essentials" ? "✓" : ""}`} onClick={() => { setOpenMenu(null); applyWorkspacePreset("Essentials"); }} />
                      <PsMenuBtn label={`Workspace → Photography ${workspacePreset === "Photography" ? "✓" : ""}`} onClick={() => { setOpenMenu(null); applyWorkspacePreset("Photography"); }} />
                      <PsMenuBtn label={`Workspace → Painting ${workspacePreset === "Painting" ? "✓" : ""}`} onClick={() => { setOpenMenu(null); applyWorkspacePreset("Painting"); }} />
                      <div className="my-1 border-t border-[#3b3b42]" />
                      <PsMenuBtn label={showRightSidebar ? "✓ Panels (Color / Adjustments / Layers)" : "Panels (Cột phải)"} shortcut="F7" onClick={() => { setOpenMenu(null); setShowRightSidebar((v) => !v); }} />
                      <PsMenuBtn label={showOptionsBar ? "✓ Options Bar" : "Options Bar"} onClick={() => { setOpenMenu(null); setShowOptionsBar((v) => !v); }} />
                      <PsMenuBtn label={showToolsBar ? "✓ Tools (Thanh công cụ trái)" : "Tools (Thanh công cụ trái)"} onClick={() => { setOpenMenu(null); setShowToolsBar((v) => !v); }} />
                    </>
                  )}

                  {/* ---- 11. HELP (MỚI — ẢNH 12 CS6) ---- */}
                  {m.key === "help" && (
                    <>
                      <PsMenuBtn label="Keyboard Shortcuts (Bảng phím tắt)" shortcut="F1" onClick={() => { setOpenMenu(null); setActiveModal("shortcuts"); }} />
                      <PsMenuBtn label="System / File Info..." onClick={() => { setOpenMenu(null); setActiveModal("file-info"); }} />
                      <PsMenuBtn label="About Photosop 26 pro..." onClick={() => { setOpenMenu(null); setActiveModal("about"); }} />
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Góc phải Menu Bar: AI Copilot · Trang chủ · Lưu .PSD · Save for Web · Workspace */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowAiCopilot((v) => !v)}
            className={
              "inline-flex items-center gap-1 rounded px-2.5 py-0.5 text-[10px] font-extrabold transition cursor-pointer " +
              (showAiCopilot
                ? "bg-gradient-to-r from-violet-500 to-teal-400 text-slate-950 shadow"
                : "bg-gradient-to-r from-violet-600/80 to-teal-600/80 hover:brightness-110 text-white border border-teal-300/30")
            }
            title="Mở AI Copilot điều khiển ảnh bằng tiếng Việt (hỗ trợ BYOK)"
          >
            <Sparkles className="w-3 h-3" />
            <span>AI Copilot</span>
          </button>
          <button
            type="button"
            onClick={() => setShowWelcome((v) => !v)}
            className="inline-flex items-center gap-1 rounded bg-[#3b3b42] hover:bg-[#4a4a52] px-2 py-0.5 text-[10px] font-semibold text-gray-200 cursor-pointer"
          >
            <Home className="w-3 h-3 text-teal-300" />
            <span className="hidden sm:inline">{showWelcome && activeDoc ? "Ảnh đang sửa" : "Trang chủ"}</span>
          </button>
          {activeDoc && (
            <>
              <button
                type="button"
                onClick={() => void handleExport("psd")}
                className="inline-flex items-center gap-1 rounded bg-teal-600 hover:bg-teal-500 px-2 py-0.5 text-[10px] font-extrabold text-white cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>Lưu .PSD</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveModal("save-web")}
                className="hidden md:inline-flex items-center gap-1 rounded bg-[#0072bc] hover:bg-[#0284c7] px-2 py-0.5 text-[10px] font-extrabold text-white cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>Save for Web</span>
              </button>
            </>
          )}
          <select
            value={workspacePreset}
            onChange={(e) =>
              applyWorkspacePreset(
                e.target.value as "Essentials" | "Photography" | "Painting"
              )
            }
            className="hidden lg:block bg-[#222226] border border-[#44444c] rounded px-2 py-0.5 text-[10px] font-bold text-gray-200 cursor-pointer"
            title="Chọn không gian làm việc (Workspace)"
          >
            <option value="Essentials">Essentials</option>
            <option value="Photography">Photography</option>
            <option value="Painting">Painting</option>
          </select>
        </div>
      </div>

      {/* ==================== MÀN HÌNH CHÀO PHOTOPRO (LOGO S · 0% QUẢNG CÁO) ==================== */}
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
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
              void handleOpenFiles(e.dataTransfer.files);
            }
          }}
          className="flex-1 min-h-0 flex bg-[#2a2d37] overflow-hidden"
        >
          <aside className="w-44 bg-[#22252e] border-r border-white/10 p-2 hidden md:flex flex-col gap-1 text-xs shrink-0">
            <button type="button" onClick={() => setShowWelcome(true)} className="flex items-center gap-2 rounded px-2.5 py-2 bg-white/10 text-white font-bold cursor-pointer">
              <Home className="w-3.5 h-3.5 text-teal-300" />
              <span>Trang chủ</span>
            </button>
            <button type="button" onClick={() => openFileInputRef.current?.click()} className="flex items-center gap-2 rounded px-2.5 py-2 text-gray-300 hover:bg-white/5 hover:text-white cursor-pointer">
              <Monitor className="w-3.5 h-3.5 text-sky-300" />
              <span>Thiết bị này</span>
            </button>
            <button type="button" onClick={() => setActiveModal("new")} className="flex items-center gap-2 rounded px-2.5 py-2 text-gray-300 hover:bg-white/5 hover:text-white cursor-pointer">
              <Plus className="w-3.5 h-3.5 text-emerald-300" />
              <span>Dự án mới</span>
            </button>
            <div className="my-2 border-t border-white/10" />
            <p className="px-2 text-[10px] font-bold uppercase text-gray-500">Hệ sinh thái</p>
            <button type="button" onClick={() => { if (activeDoc) setShowWelcome(false); else handleCreateDoc("Ảnh mới-1", 1280, 720, "#ffffff"); }} className="flex items-center gap-2 rounded px-2.5 py-2 text-teal-200 hover:bg-white/5 cursor-pointer">
              <span className="w-4 h-4 rounded bg-teal-500 text-slate-950 font-black text-[10px] flex items-center justify-center">S</span>
              <span className="font-semibold">Photosop 26 pro</span>
            </button>
            <button type="button" onClick={onSwitchToDesign26} className="flex items-center gap-2 rounded px-2.5 py-2 text-sky-200 hover:bg-white/5 cursor-pointer">
              <span className="w-4 h-4 rounded bg-sky-500 text-slate-950 font-black text-[10px] flex items-center justify-center">D</span>
              <span>Design 26 Pro</span>
            </button>
            <button type="button" onClick={onSwitchToBackupPro} className="flex items-center gap-2 rounded px-2.5 py-2 text-amber-200 hover:bg-white/5 cursor-pointer">
              <span className="w-4 h-4 rounded bg-amber-400 text-slate-950 font-black text-[10px] flex items-center justify-center">P</span>
              <span>Photosop Pro (Dự phòng)</span>
            </button>
            <div className="mt-auto rounded-lg bg-teal-500/10 border border-teal-400/25 p-2.5 text-[10px] text-teal-200/90 leading-relaxed">
              <strong className="text-teal-300 block mb-0.5">Chuẩn Photoshop CS6</strong>
              Đủ 11 Menu • Color/Swatches/Histogram/Info • Adjustments/Styles/History • Layers/Channels/Paths • 0% quảng cáo.
            </div>
          </aside>

          <div className="flex-1 min-w-0 flex flex-col items-center justify-between py-10 px-6 overflow-y-auto">
            <div className="w-full max-w-2xl flex-1 flex flex-col items-center justify-center gap-7">
              <div className="flex items-center justify-center gap-5">
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-[#14b8a6] via-[#0d9488] to-[#0284c7] shadow-2xl border border-teal-200/35 flex items-center justify-center">
                  <span className="font-black text-5xl sm:text-6xl text-white drop-shadow">S</span>
                </div>
                <div className="text-left">
                  <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-none">
                    Photopro
                  </h1>
                  <p className="text-xs sm:text-sm text-teal-200/85 font-semibold mt-1.5">
                    Photosop 26 pro • Đủ 11 Menu &amp; 3 nhóm Panel chuẩn Photoshop CS6 (0% quảng cáo)
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <button type="button" onClick={() => setActiveModal("new")} className="inline-flex items-center gap-2 rounded-lg bg-[#383c4a] hover:bg-[#474c5e] border border-white/15 px-5 py-2.5 text-sm font-semibold text-white shadow cursor-pointer">
                  <Plus className="w-4 h-4 text-teal-300" />
                  <span>Dự án mới</span>
                </button>
                <button type="button" onClick={() => openFileInputRef.current?.click()} className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-teal-600 to-sky-600 hover:brightness-110 border border-teal-300/30 px-5 py-2.5 text-sm font-bold text-white shadow cursor-pointer">
                  <Monitor className="w-4 h-4" />
                  <span>Mở Tệp từ Máy tính</span>
                </button>
                <button type="button" onClick={onSwitchToDesign26} className="inline-flex items-center gap-2 rounded-lg bg-[#383c4a] hover:bg-[#474c5e] border border-white/15 px-5 py-2.5 text-sm font-semibold text-white shadow cursor-pointer">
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
                  Mở &amp; lưu .PSD nhiều lớp • Layers · Channels · Paths · 3D · 26 Bộ lọc · Quick Mask · 0% Quảng cáo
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
                  : "Tạo trang trắng 1280×720 và mở ngay không gian Photoshop CS6 →"}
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
                <button key={f.ext} type="button" onClick={() => openFileInputRef.current?.click()} className="flex flex-col items-center gap-1 group cursor-pointer">
                  <span className={`w-10 h-10 rounded-lg border font-black text-xs flex items-center justify-center shadow group-hover:scale-105 transition ${f.bg}`}>
                    {f.badge}
                  </span>
                  <span className="text-[11px] font-semibold text-gray-300">{f.ext}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* ==================== KHÔNG GIAN LÀM VIỆC CHUẨN 12 ẢNH PHOTOSHOP CS6 ==================== */
        <>
          {showOptionsBar && (
            <div className="h-9 bg-[#252529] border-b border-[#3a3a3f] px-3 flex items-center justify-between gap-3 text-[11px] shrink-0 overflow-visible relative z-20">
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="font-extrabold text-teal-300 uppercase tracking-wide">
                  {tool.toUpperCase()}
                </span>
                <span className="h-4 w-px bg-[#3e3e44]" />

                {/* 4 nút chế độ kết hợp vùng chọn chuẩn Ảnh 1 CS6 */}
                {(tool === "rect-select" || tool === "ellipse-select" || tool === "lasso" || tool === "wand") && (
                  <div className="flex items-center gap-1">
                    {(
                      [
                        { id: "new" as const, lbl: "Mới", title: "New selection" },
                        { id: "add" as const, lbl: "+Cộng", title: "Add to selection" },
                        { id: "subtract" as const, lbl: "-Trừ", title: "Subtract from selection" },
                        { id: "intersect" as const, lbl: "∩Giao", title: "Intersect with selection" },
                      ]
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelCombineMode(m.id)}
                        title={m.title}
                        className={
                          "px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer " +
                          (selCombineMode === m.id ? "bg-teal-400 text-slate-950" : "bg-[#323238] text-gray-300")
                        }
                      >
                        {m.lbl}
                      </button>
                    ))}
                  </div>
                )}

                {tool === "pen" && (
                  <div className="flex items-center gap-2">
                    <span className="text-amber-300">
                      Pen Path: <strong>{penDraftPts.length}</strong> điểm neo
                    </span>
                    <button
                      type="button"
                      disabled={penDraftPts.length < 3}
                      onClick={() => handleSavePenPath(true)}
                      className="rounded bg-teal-400 text-slate-950 font-bold px-2 py-0.5 disabled:opacity-40 cursor-pointer"
                    >
                      Lưu Path kín
                    </button>
                    <button
                      type="button"
                      disabled={penDraftPts.length < 2}
                      onClick={() => handleSavePenPath(false)}
                      className="rounded bg-[#38383f] text-white px-2 py-0.5 disabled:opacity-40 cursor-pointer"
                    >
                      Lưu Path hở
                    </button>
                    <button
                      type="button"
                      onClick={() => setPenDraftPts([])}
                      className="text-rose-300 hover:text-rose-200 cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                )}

                {(tool === "brush" || tool === "eraser" || tool === "clone" || tool === "heal" || tool === "blur" || tool === "dodge" || tool === "burn") && (
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5">
                      <span>Cỡ ({brushSize}px):</span>
                      <input type="range" min={2} max={180} value={brushSize} onChange={(e) => setBrushSize(Number(e.target.value))} className="w-20 accent-teal-400" />
                    </label>
                    {(tool === "brush" || tool === "eraser") && (
                      <label className="inline-flex items-center gap-1.5">
                        <span>Cứng ({brushHardness}%):</span>
                        <input type="range" min={0} max={100} value={brushHardness} onChange={(e) => setBrushHardness(Number(e.target.value))} className="w-16 accent-teal-400" />
                      </label>
                    )}
                    <label className="inline-flex items-center gap-1.5">
                      <span>Mờ ({brushOpacity}%):</span>
                      <input type="range" min={5} max={100} value={brushOpacity} onChange={(e) => setBrushOpacity(Number(e.target.value))} className="w-16 accent-teal-400" />
                    </label>
                    {tool === "clone" && (
                      <span className="text-amber-300">
                        {cloneSource ? `Nguồn (${cloneSource.x},${cloneSource.y})` : "Alt+Click lấy mẫu nguồn"}
                      </span>
                    )}
                  </div>
                )}

                {(tool === "wand" || tool === "bucket") && (
                  <div className="flex items-center gap-2.5">
                    <label className="inline-flex items-center gap-1">
                      <span>Dung sai ({tolerance}):</span>
                      <input type="range" min={4} max={110} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-20 accent-teal-400" />
                    </label>
                    {tool === "wand" && (
                      <label className="inline-flex items-center gap-1 cursor-pointer">
                        <input type="checkbox" checked={contiguous} onChange={(e) => setContiguous(e.target.checked)} className="accent-teal-400" />
                        <span>Contiguous</span>
                      </label>
                    )}
                  </div>
                )}

                {tool === "crop" && dragBox && dragBox.w >= 16 && (
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={handleApplyCrop} className="inline-flex items-center gap-1 rounded bg-emerald-600 text-white font-bold px-2.5 py-0.5 cursor-pointer">
                      <Check className="w-3 h-3" />
                      <span>Cắt ngay ({Math.round(dragBox.w)}×{Math.round(dragBox.h)})</span>
                    </button>
                    <button type="button" onClick={() => setDragBox(null)} className="text-gray-400 hover:text-white cursor-pointer">Hủy</button>
                  </div>
                )}

                {tool === "gradient" && (
                  <div className="flex items-center gap-2">
                    <span className="w-14 h-3.5 rounded border border-white/30" style={{ background: `linear-gradient(90deg, ${fgColor}, ${bgColor})` }} />
                    <button type="button" onClick={() => setGradientRadial(false)} className={"px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " + (!gradientRadial ? "bg-teal-400 text-slate-950" : "bg-[#323238]")}>Linear</button>
                    <button type="button" onClick={() => setGradientRadial(true)} className={"px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " + (gradientRadial ? "bg-teal-400 text-slate-950" : "bg-[#323238]")}>Radial</button>
                  </div>
                )}

                {tool === "text" && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <VietFontPicker
                      compact
                      value={textFontFamily}
                      onChange={(css, entry) => {
                        setTextFontFamily(css);
                        setTextBold((entry.defaultWeight ?? 400) >= 600);
                        setStatusMsg(`Đã chọn phông chữ: ${entry.name}`);
                      }}
                      onNotify={(m) => setStatusMsg(m)}
                    />
                    <label className="inline-flex items-center gap-1">
                      <span>Cỡ ({textFontSize}px):</span>
                      <input type="range" min={14} max={220} value={textFontSize} onChange={(e) => setTextFontSize(Number(e.target.value))} className="w-16 accent-teal-400" />
                    </label>
                    <button
                      type="button"
                      onClick={() => setTextBold((v) => !v)}
                      title="Chữ đậm (Bold)"
                      className={"w-6 h-5 rounded text-[10px] font-black cursor-pointer " + (textBold ? "bg-teal-400 text-slate-950" : "bg-[#323238] text-gray-300")}
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() => setTextItalic((v) => !v)}
                      title="Chữ nghiêng (Italic)"
                      className={"w-6 h-5 rounded text-[10px] italic font-serif font-bold cursor-pointer " + (textItalic ? "bg-teal-400 text-slate-950" : "bg-[#323238] text-gray-300")}
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() => setTextStrokeEnabled((v) => !v)}
                      title="Bật viền chữ theo màu BG (nổi chữ trên ảnh)"
                      className={"px-1.5 h-5 rounded text-[10px] font-bold cursor-pointer " + (textStrokeEnabled ? "bg-teal-400 text-slate-950" : "bg-[#323238] text-gray-300")}
                    >
                      Viền
                    </button>
                    <button
                      type="button"
                      onClick={() => setTextShadowEnabled((v) => !v)}
                      title="Bật bóng đổ chữ"
                      className={"px-1.5 h-5 rounded text-[10px] font-bold cursor-pointer " + (textShadowEnabled ? "bg-teal-400 text-slate-950" : "bg-[#323238] text-gray-300")}
                    >
                      Bóng
                    </button>
                    <button type="button" onClick={() => setTextVertical((v) => !v)} className={"px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " + (textVertical ? "bg-teal-400 text-slate-950" : "bg-[#323238]")}>
                      {textVertical ? "Chữ dọc" : "Chữ ngang"}
                    </button>
                    <button type="button" onClick={() => setActiveModal("warp-text")} className="px-2 py-0.5 rounded bg-amber-400/20 text-amber-200 border border-amber-400/35 font-bold text-[10px] cursor-pointer">
                      Warp Text...
                    </button>
                  </div>
                )}

                {tool === "shape" && (
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => setShapeKind("rect")} className={"px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " + (shapeKind === "rect" ? "bg-teal-400 text-slate-950" : "bg-[#323238]")}>Chữ nhật</button>
                    <button type="button" onClick={() => setShapeKind("ellipse")} className={"px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " + (shapeKind === "ellipse" ? "bg-teal-400 text-slate-950" : "bg-[#323238]")}>Elip</button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button type="button" onClick={handleUndo} disabled={activeDoc.historyIndex <= 0} className="p-1 rounded hover:bg-white/10 disabled:opacity-30 cursor-pointer" title="Undo (Ctrl+Z)"><Undo2 className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={handleRedo} disabled={activeDoc.historyIndex >= activeDoc.history.length - 1} className="p-1 rounded hover:bg-white/10 disabled:opacity-30 cursor-pointer" title="Redo (Ctrl+Y)"><Redo2 className="w-3.5 h-3.5" /></button>
                <span className="h-4 w-px bg-[#3c3c40] mx-0.5" />
                <button type="button" onClick={() => setZoom((z) => Math.max(0.15, +(z - 0.1).toFixed(2)))} className="p-1 rounded hover:bg-white/10 cursor-pointer"><ZoomOut className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => fitZoom(activeDoc.width, activeDoc.height)} className="px-1.5 py-0.5 rounded bg-[#1b1b1e] border border-[#3a3a3d] font-mono text-[10px] cursor-pointer">{Math.round(zoom * 100)}%</button>
                <button type="button" onClick={() => setZoom((z) => Math.min(4, +(z + 0.1).toFixed(2)))} className="p-1 rounded hover:bg-white/10 cursor-pointer"><ZoomIn className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => setShowRulers((v) => !v)} className={"p-1 rounded cursor-pointer " + (showRulers ? "bg-teal-500/20 text-teal-300" : "hover:bg-white/10 text-gray-400")} title="Rulers (Ctrl+R)"><Ruler className="w-3.5 h-3.5" /></button>
                <button type="button" onClick={() => setShowGrid((v) => !v)} className={"p-1 rounded cursor-pointer " + (showGrid ? "bg-teal-500/20 text-teal-300" : "hover:bg-white/10 text-gray-400")} title="Grid"><Grid className="w-3.5 h-3.5" /></button>
                <span className="h-4 w-px bg-[#3c3c40] mx-0.5" />
                <button
                  type="button"
                  onClick={() => setSplitCompare((v) => !v)}
                  className={
                    "inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " +
                    (splitCompare
                      ? "bg-amber-400 text-slate-950"
                      : "bg-[#323238] hover:bg-[#3f3f48] text-gray-200")
                  }
                  title="Bật thanh kéo So sánh Trước / Sau (Before/After Split View)"
                >
                  <SplitSquareHorizontal className="w-3 h-3" />
                  <span className="hidden xl:inline">Trước/Sau</span>
                </button>
              </div>
            </div>
          )}

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                void handleOpenFiles(e.dataTransfer.files);
              }
            }}
            className="flex-1 min-h-0 flex overflow-hidden"
          >
            {/* ==================== TOOLBOX TRÁI 1/2 CỘT + PEN + QUICK MASK + SCREEN MODE ==================== */}
            {showToolsBar && (
              <aside className={(twoColTools ? "w-[64px]" : "w-[38px]") + " bg-[#262629] border-r border-[#3a3a3f] p-1 flex flex-col justify-between shrink-0 overflow-y-auto transition-all"}>
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setTwoColTools((v) => !v)}
                    title="Chuyển thanh công cụ 1 cột / 2 cột (như Photoshop CS6)"
                    className="w-full h-4 rounded bg-[#1d1d20] hover:bg-white/10 text-[9px] text-gray-400 flex items-center justify-center cursor-pointer"
                  >
                    <Columns2 className="w-3 h-3" />
                  </button>
                  <div className={twoColTools ? "grid grid-cols-2 gap-1" : "flex flex-col items-center gap-1"}>
                    <PsToolBtn active={tool === "move"} title="Move Tool (V)" onClick={() => setTool("move")}><MousePointer2 className="w-3.5 h-3.5" /></PsToolBtn>
                    <PsToolBtn active={tool === "rect-select"} title="Rectangular Marquee (M)" onClick={() => setTool("rect-select")}><BoxSelect className="w-3.5 h-3.5" /></PsToolBtn>
                    <PsToolBtn active={tool === "ellipse-select"} title="Elliptical Marquee (M)" onClick={() => setTool("ellipse-select")}><Circle className="w-3.5 h-3.5" /></PsToolBtn>
                    <PsToolBtn active={tool === "lasso"} title="Lasso Tool (L)" onClick={() => setTool("lasso")}><Lasso className="w-3.5 h-3.5" /></PsToolBtn>
                    <PsToolBtn active={tool === "wand"} title="Magic Wand (W)" onClick={() => setTool("wand")}><Wand2 className="w-3.5 h-3.5 text-teal-300" /></PsToolBtn>
                    <PsToolBtn active={tool === "crop"} title="Crop Tool (C)" onClick={() => setTool("crop")}><Crop className="w-3.5 h-3.5" /></PsToolBtn>
                    <PsToolBtn active={tool === "eyedropper"} title="Eyedropper (I)" onClick={() => setTool("eyedropper")}><Pipette className="w-3.5 h-3.5" /></PsToolBtn>
                    <PsToolBtn active={tool === "heal"} title="Spot Healing Brush (J)" onClick={() => setTool("heal")}><Bandage className="w-3.5 h-3.5 text-rose-300" /></PsToolBtn>
                    <PsToolBtn active={tool === "brush"} title="Brush Tool (B)" onClick={() => setTool("brush")}><Paintbrush className="w-3.5 h-3.5" /></PsToolBtn>
                    <PsToolBtn active={tool === "clone"} title="Clone Stamp (Alt+Click nguồn) (S)" onClick={() => setTool("clone")}><Stamp className="w-3.5 h-3.5 text-amber-300" /></PsToolBtn>
                    <PsToolBtn active={tool === "eraser"} title="Eraser Tool (E)" onClick={() => setTool("eraser")}><Eraser className="w-3.5 h-3.5" /></PsToolBtn>
                    <PsToolBtn active={tool === "gradient"} title="Gradient Tool (G)" onClick={() => setTool("gradient")}><Blend className="w-3.5 h-3.5 text-sky-300" /></PsToolBtn>
                    <PsToolBtn active={tool === "bucket"} title="Paint Bucket (K)" onClick={() => setTool("bucket")}><PaintBucket className="w-3.5 h-3.5 text-emerald-300" /></PsToolBtn>
                    <PsToolBtn active={tool === "blur"} title="Blur cục bộ (R)" onClick={() => setTool("blur")}><Droplet className="w-3.5 h-3.5 text-sky-200" /></PsToolBtn>
                    <PsToolBtn active={tool === "dodge" || tool === "burn"} title="Dodge / Burn (O)" onClick={() => setTool(tool === "dodge" ? "burn" : "dodge")}><Sun className="w-3.5 h-3.5 text-amber-200" /></PsToolBtn>
                    <PsToolBtn active={tool === "pen"} title="Pen Tool — Vẽ Path (P)" onClick={() => setTool("pen")}><PenTool className="w-3.5 h-3.5 text-amber-300" /></PsToolBtn>
                    <PsToolBtn active={tool === "text"} title="Type Tool (T)" onClick={() => setTool("text")}><Type className="w-3.5 h-3.5" /></PsToolBtn>
                    <PsToolBtn active={tool === "shape"} title="Shape Tool (U)" onClick={() => setTool("shape")}><Square className="w-3.5 h-3.5" /></PsToolBtn>
                    <PsToolBtn active={tool === "hand"} title="Hand Tool (H)" onClick={() => setTool("hand")}><Hand className="w-3.5 h-3.5" /></PsToolBtn>
                    <PsToolBtn active={tool === "zoom"} title="Zoom Tool (Z)" onClick={() => setTool("zoom")}><ZoomIn className="w-3.5 h-3.5" /></PsToolBtn>
                    <PsToolBtn active={false} title="Mở tệp (Ctrl+O)" onClick={() => openFileInputRef.current?.click()}><FolderOpen className="w-3.5 h-3.5 text-teal-300" /></PsToolBtn>
                  </div>
                </div>

                {/* FG/BG + Quick Mask (Q) + Screen Mode y hệt đáy Toolbox Ảnh 1 CS6 */}
                <div className="pt-2 border-t border-[#3a3a3f] flex flex-col items-center gap-1.5">
                  <div className="relative w-9 h-9">
                    <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} title="Background Color (X đảo)" className="absolute bottom-0 right-0 w-5 h-5 border border-white/60 p-0 bg-transparent cursor-pointer" />
                    <input type="color" value={fgColor} onChange={(e) => setFgColor(e.target.value)} title="Foreground Color (D mặc định)" className="absolute top-0 left-0 w-5 h-5 border-2 border-white p-0 bg-transparent cursor-pointer z-10 shadow" />
                    <button type="button" onClick={() => { setFgColor(bgColor); setBgColor(fgColor); }} title="Đảo màu (X)" className="absolute top-0 right-0 text-[9px] text-gray-300 leading-none cursor-pointer">⇄</button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setQuickMaskMode((v) => !v)}
                      title="Edit in Quick Mask Mode (Q)"
                      className={"p-1 rounded cursor-pointer " + (quickMaskMode ? "bg-rose-500 text-white" : "hover:bg-white/10 text-gray-300")}
                    >
                      <CircleDot className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!document.fullscreenElement) void document.documentElement.requestFullscreen?.();
                        else void document.exitFullscreen?.();
                      }}
                      title="Change Screen Mode (Toàn màn hình)"
                      className="p-1 rounded hover:bg-white/10 text-gray-300 cursor-pointer"
                    >
                      <Maximize2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </aside>
            )}

            {/* ==================== DOCUMENT TABS + RULERS + CANVAS PIXEL + GUIDES ==================== */}
            <main className="flex-1 min-w-0 flex flex-col bg-[#19191c] overflow-hidden">
              <div className="h-7 bg-[#202024] border-b border-[#3a3a3f] flex items-center px-1 gap-1 shrink-0 overflow-x-auto">
                {docs.map((d) => (
                  <div
                    key={d.id}
                    onClick={() => { setActiveDocId(d.id); setDragBox(null); }}
                    className={
                      "h-6 px-2.5 rounded-t flex items-center gap-2 text-[11px] border-t border-x cursor-pointer shrink-0 max-w-[230px] " +
                      (d.id === activeDoc.id
                        ? "bg-[#2e2e32] border-teal-400/70 text-white font-bold"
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
                ))}
                <button type="button" onClick={() => setActiveModal("new")} className="w-6 h-6 rounded hover:bg-white/10 text-gray-400 hover:text-white flex items-center justify-center cursor-pointer" title="New Document (Ctrl+N)">
                  <Plus className="w-3.5 h-3.5" />
                </button>

                {/* Rẽ nhánh thiết kế Git-like Versioning (Nhánh A / B / C) */}
                <div className="ml-auto flex items-center gap-1 shrink-0 pl-2">
                  {(activeDoc.branches ?? []).map((br) => (
                    <button
                      key={br.id}
                      type="button"
                      onClick={() => void handleSwitchBranch(br)}
                      className="inline-flex items-center gap-1 rounded bg-violet-500/20 hover:bg-violet-500/35 border border-violet-400/40 px-1.5 py-0.5 text-[10px] font-bold text-violet-200 cursor-pointer"
                      title={`Chuyển sang ${br.name} (lưu lúc ${br.createdAt})`}
                    >
                      <GitBranch className="w-2.5 h-2.5" />
                      <span>{br.name}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleSaveBranch}
                    className="inline-flex items-center gap-1 rounded bg-[#2d2d34] hover:bg-teal-500/25 border border-white/10 hover:border-teal-400/40 px-2 py-0.5 text-[10px] font-bold text-teal-300 cursor-pointer"
                    title="Lưu trạng thái hiện tại thành Nhánh A/B mới để so sánh phương án"
                  >
                    <GitBranch className="w-2.5 h-2.5" />
                    <span>+ Lưu Nhánh</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                {showRulers && (
                  <div className="h-5 bg-[#232327] border-b border-[#3a3a3f] pl-5 flex items-end overflow-hidden text-[9px] font-mono text-gray-400 shrink-0">
                    <div className="flex items-end">
                      {rulerX.map((tk) => (
                        <div key={tk} style={{ width: Math.max(24, Math.round(100 * zoom)) }} className="border-l border-gray-500/70 pl-0.5 leading-none pb-0.5 shrink-0">{tk}</div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex-1 min-h-0 flex overflow-hidden">
                  {showRulers && (
                    <div className="w-5 bg-[#232327] border-r border-[#3a3a3f] overflow-hidden text-[8px] font-mono text-gray-400 shrink-0">
                      {rulerY.map((tk) => (
                        <div key={tk} style={{ height: Math.max(24, Math.round(100 * zoom)) }} className="border-t border-gray-500/70 pt-0.5 text-center leading-none">{tk}</div>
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
                      style={{ width: Math.round(activeDoc.width * zoom), height: Math.round(activeDoc.height * zoom) }}
                      className={
                        "relative shrink-0 shadow-[0_20px_60px_rgba(0,0,0,0.8)] ring-1 ring-white/20 " +
                        (tool === "move" ? "cursor-move" : tool === "zoom" ? "cursor-zoom-in" : tool === "hand" ? "cursor-grab" : tool === "text" ? "cursor-text" : "cursor-crosshair")
                      }
                    >
                      <canvas
                        ref={displayCanvasRef}
                        width={activeDoc.width}
                        height={activeDoc.height}
                        style={{ width: Math.round(activeDoc.width * zoom), height: Math.round(activeDoc.height * zoom) }}
                        className="block pointer-events-none"
                      />
                      <canvas
                        ref={antsCanvasRef}
                        width={activeDoc.width}
                        height={activeDoc.height}
                        style={{ width: Math.round(activeDoc.width * zoom), height: Math.round(activeDoc.height * zoom) }}
                        className="pointer-events-none absolute inset-0 z-20"
                      />

                      {/* Lớp so sánh Trước / Sau (Before/After Split View) */}
                      {splitCompare && beforeCompareUrl && (
                        <>
                          <div
                            className="pointer-events-none absolute inset-0 z-25 overflow-hidden"
                            style={{ clipPath: `inset(0 ${100 - splitPercent}% 0 0)` }}
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={beforeCompareUrl}
                              alt="Ảnh gốc Trước"
                              className="w-full h-full object-fill block"
                            />
                            <span className="absolute top-2 left-2 rounded bg-black/75 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                              TRƯỚC (Gốc)
                            </span>
                          </div>
                          <span className="pointer-events-none absolute top-2 right-2 z-25 rounded bg-teal-600/90 px-2 py-0.5 text-[10px] font-bold text-white">
                            SAU (Hiện tại)
                          </span>
                          <div
                            style={{ left: `${splitPercent}%` }}
                            className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-amber-300 shadow-[0_0_12px_rgba(251,191,36,0.9)] z-30"
                          />
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={splitPercent}
                            onPointerDown={(e) => e.stopPropagation()}
                            onChange={(e) => setSplitPercent(Number(e.target.value))}
                            className="absolute bottom-2 left-1/2 -translate-x-1/2 w-48 z-40 accent-amber-400 cursor-ew-resize"
                            title="Kéo để so sánh Trước / Sau"
                          />
                        </>
                      )}

                      {showGrid && (
                        <div
                          className="pointer-events-none absolute inset-0 opacity-30 z-10"
                          style={{
                            backgroundImage: "linear-gradient(to right, rgba(45,212,191,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(45,212,191,0.5) 1px, transparent 1px)",
                            backgroundSize: `${Math.max(16, Math.round(64 * zoom))}px ${Math.max(16, Math.round(64 * zoom))}px`,
                          }}
                        />
                      )}

                      {/* Đường gióng Guides xanh cyan chuẩn Photoshop CS6 */}
                      {showGuides &&
                        (activeDoc.guides ?? []).map((g) =>
                          g.orientation === "v" ? (
                            <div
                              key={g.id}
                              style={{ left: g.position * zoom }}
                              className="pointer-events-none absolute top-0 bottom-0 w-px bg-cyan-400/90 z-25"
                            />
                          ) : (
                            <div
                              key={g.id}
                              style={{ top: g.position * zoom }}
                              className="pointer-events-none absolute left-0 right-0 h-px bg-cyan-400/90 z-25"
                            />
                          )
                        )}

                      {/* Đường Pen Path đang vẽ */}
                      {penDraftPts.length > 0 && (
                        <svg viewBox={`0 0 ${activeDoc.width} ${activeDoc.height}`} className="pointer-events-none absolute inset-0 w-full h-full z-30">
                          <polyline points={penDraftPts.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#38bdf8" strokeWidth={2.5 / zoom} />
                          {penDraftPts.map((p, idx) => (
                            <rect key={idx} x={p.x - 4 / zoom} y={p.y - 4 / zoom} width={8 / zoom} height={8 / zoom} fill="#ffffff" stroke="#0284c7" strokeWidth={1.5 / zoom} />
                          ))}
                        </svg>
                      )}

                      {dragBox && dragBox.w > 2 && dragBox.h > 2 && (
                        <div
                          style={{
                            left: dragBox.x * zoom,
                            top: dragBox.y * zoom,
                            width: dragBox.w * zoom,
                            height: dragBox.h * zoom,
                            borderRadius: tool === "ellipse-select" || (tool === "shape" && shapeKind === "ellipse") ? "9999px" : undefined,
                          }}
                          className={"pointer-events-none absolute border-2 border-dashed border-white z-30 " + (tool === "crop" ? "shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]" : "bg-teal-400/15")}
                        />
                      )}

                      {lassoPts.length > 1 && (
                        <svg viewBox={`0 0 ${activeDoc.width} ${activeDoc.height}`} className="pointer-events-none absolute inset-0 w-full h-full z-30">
                          <polyline points={lassoPts.map((p) => `${p.x},${p.y}`).join(" ")} fill="rgba(45,212,191,0.15)" stroke="#ffffff" strokeWidth={2 / zoom} strokeDasharray={`${6 / zoom} ${4 / zoom}`} />
                        </svg>
                      )}

                      {gradLine && (
                        <svg viewBox={`0 0 ${activeDoc.width} ${activeDoc.height}`} className="pointer-events-none absolute inset-0 w-full h-full z-30">
                          <line x1={gradLine.x1} y1={gradLine.y1} x2={gradLine.x2} y2={gradLine.y2} stroke="#ffffff" strokeWidth={2.5 / zoom} />
                          <circle cx={gradLine.x1} cy={gradLine.y1} r={5 / zoom} fill={fgColor} stroke="#fff" strokeWidth={1.5 / zoom} />
                          <circle cx={gradLine.x2} cy={gradLine.y2} r={5 / zoom} fill={bgColor} stroke="#fff" strokeWidth={1.5 / zoom} />
                        </svg>
                      )}

                      {tool === "clone" && cloneSource && (
                        <div style={{ left: cloneSource.x * zoom - 8, top: cloneSource.y * zoom - 8 }} className="pointer-events-none absolute w-4 h-4 rounded-full border border-amber-300 flex items-center justify-center text-[10px] font-black text-amber-300 z-30">+</div>
                      )}

                      {cursorDocPt && ["brush", "eraser", "clone", "heal", "blur", "dodge", "burn"].includes(tool) && (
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

                      {textInputPos && (
                        <div
                          onPointerDown={(e) => e.stopPropagation()}
                          style={{ left: Math.max(8, textInputPos.x * zoom), top: Math.max(8, textInputPos.y * zoom) }}
                          className="absolute z-40 bg-[#1e1e22]/95 border border-teal-400 rounded-lg p-2.5 shadow-2xl flex flex-col gap-1.5 min-w-[260px]"
                        >
                          <textarea
                            autoFocus
                            rows={2}
                            value={textInputPos.value}
                            onChange={(e) => setTextInputPos({ ...textInputPos, value: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                void handleCommitInlineText();
                              }
                            }}
                            style={{
                              fontFamily: textFontFamily,
                              fontWeight: textBold ? 700 : 400,
                              fontStyle: textItalic ? "italic" : "normal",
                              color: fgColor,
                              fontSize: `${Math.max(18, Math.min(34, Math.round(textFontSize * 0.45)))}px`,
                              lineHeight: 1.25,
                            }}
                            placeholder="Nhập chữ Tiếng Việt / Thư pháp..."
                            className="bg-black/45 border border-white/15 rounded px-2.5 py-1.5 focus:outline-none focus:border-teal-400"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[9px] text-gray-400">
                              Enter để đặt • Shift+Enter xuống dòng
                            </span>
                            <div className="flex gap-1.5">
                              <button type="button" onClick={() => setTextInputPos(null)} className="px-2 py-0.5 rounded bg-[#35353a] text-[10px] text-gray-300 cursor-pointer">Hủy</button>
                              <button type="button" onClick={() => void handleCommitInlineText()} className="px-2.5 py-0.5 rounded bg-teal-500 text-slate-950 font-bold text-[10px] cursor-pointer">Đặt chữ</button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* ==================== CONTEXTUAL TASK BAR (CHUẨN PHOTOSHOP 2026 — HIỆN KHI CÓ VÙNG CHỌN) ==================== */}
              {activeDoc.selection && (
                <div className="px-3 py-1.5 bg-[#1e222b] border-t border-teal-400/40 flex flex-wrap items-center justify-center gap-2 shrink-0 z-30 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-extrabold text-teal-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Vùng chọn ({activeDoc.selection.bounds.w}×{activeDoc.selection.bounds.h}):</span>
                  </span>
                  <input
                    type="text"
                    value={genFillPrompt}
                    onChange={(e) => setGenFillPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") void handleGenerativeFill();
                    }}
                    placeholder="Gõ lệnh Generative Fill (VD: xóa người thừa, thêm mây hoàng hôn...)"
                    className="w-64 sm:w-80 rounded-lg bg-[#13161d] border border-white/15 px-2.5 py-1 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-teal-400"
                  />
                  <button
                    type="button"
                    disabled={genFillBusy}
                    onClick={() => void handleGenerativeFill()}
                    className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-violet-500 to-teal-400 hover:brightness-110 disabled:opacity-50 px-3 py-1 font-extrabold text-slate-950 shadow cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{genFillBusy ? "Đang tạo..." : "Generative Fill (AI)"}</span>
                  </button>
                  <button
                    type="button"
                    disabled={genFillBusy}
                    onClick={handleContentAwareErase}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-600/30 hover:bg-teal-600/50 border border-teal-400/40 px-2.5 py-1 font-bold text-teal-200 cursor-pointer"
                    title="Xóa vật thể thừa & lấp hậu cảnh tức thì không cần API (0đ)"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Xóa vật thể 0đ</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDuplicateLayer}
                    className="rounded-lg bg-[#2f333e] hover:bg-[#3e4352] px-2.5 py-1 font-semibold text-gray-200 cursor-pointer"
                  >
                    Tách lớp
                  </button>
                  <button
                    type="button"
                    onClick={() => updateActiveDoc((d) => ({ ...d, lastSelection: d.selection ?? d.lastSelection, selection: null }))}
                    className="text-gray-400 hover:text-white px-1.5 cursor-pointer"
                  >
                    Bỏ chọn
                  </button>
                </div>
              )}

              <div className="h-6 bg-[#252527] border-t border-[#3a3a3f] px-3 flex items-center justify-between gap-2 text-[10px] text-gray-400 shrink-0">
                <span className="truncate">{busyMsg ?? statusMsg}</span>
                <div className="flex items-center gap-2 shrink-0">
                  {gpuInfo && (
                    <span
                      title={
                        gpuInfo.supported
                          ? `Tăng tốc phần cứng GPU WebGL2 đang hoạt động: ${gpuInfo.renderer} (Max Texture ${gpuInfo.maxTextureSize}px)`
                          : "Trình duyệt đang chạy bộ lọc ở chế độ CPU 2D Fallback"
                      }
                      className={
                        "hidden sm:inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[9px] font-bold " +
                        (gpuInfo.supported
                          ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/30"
                          : "bg-amber-500/15 text-amber-300 border border-amber-400/30")
                      }
                    >
                      {gpuInfo.supported ? (
                        <Zap className="w-2.5 h-2.5" />
                      ) : (
                        <Cpu className="w-2.5 h-2.5" />
                      )}
                      <span>{gpuInfo.supported ? "WebGL2 GPU" : "CPU 2D"}</span>
                    </span>
                  )}
                  <span className="font-mono text-gray-300">
                    {Math.round(zoom * 100)}% • {activeDoc.width}×{activeDoc.height} px • RGB/8 • {activeDoc.layers.length} lớp
                    {quickMaskMode ? " • [QUICK MASK]" : ""}
                    {activeDoc.editingMask ? " • [LAYER MASK]" : ""}
                  </span>
                </div>
              </div>
            </main>

            {/* ==================== CỘT PHẢI 3 NHÓM TAB CHUẨN ẢNH 1 PHOTOSHOP CS6 ==================== */}
            {showRightSidebar && (
              <Ps26RightSidebar
                doc={activeDoc}
                activeLayer={activeLayer}
                histogram={histogram}
                cursorInfo={cursorInfo}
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
                onAddNewLayer={() => handleAddNewLayer()}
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
                    return pushHistory({ ...d, layers: arr }, dir === "up" ? "Đưa lớp lên" : "Đưa lớp xuống");
                  });
                  setRenderTick((t) => t + 1);
                }}
                onToggleLayerMask={() => handleToggleLayerMask()}
                onOpenAdjustModal={handleOpenAdjustModal}
                onQuickFilter={handleRunFilter}
                onAiRemoveBg={() => void handleAiRemoveBg()}
                onRestoreHistory={(idx) => void handleRestoreHistory(idx)}
                onToggleChannel={(ch) => {
                  updateActiveDoc((d) => {
                    const cur: Ps26ChannelFlags = d.channels ?? { r: true, g: true, b: true };
                    if (ch === "rgb") {
                      return { ...d, channels: { r: true, g: true, b: true } };
                    }
                    return { ...d, channels: { ...cur, [ch]: !cur[ch] } };
                  });
                  setRenderTick((t) => t + 1);
                }}
                onPathAction={handlePathAction}
              />
            )}
          </div>
        </>
      )}

      {/* ==================== MODAL CHỈNH MÀU LIVE PREVIEW ==================== */}
      {adjustModalOpen && (
        <div className="fixed right-80 top-20 z-50 w-80 rounded-xl bg-[#252529] border border-teal-400/50 shadow-2xl overflow-hidden text-xs">
          <div className="px-4 py-2.5 bg-[#1e1e21] border-b border-[#3a3a3f] flex items-center justify-between">
            <span className="font-extrabold text-white inline-flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-teal-400" />
              <span>Adjustments — Live Preview</span>
            </span>
            <button type="button" onClick={handleCancelAdjustments} className="text-gray-400 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 space-y-2.5 text-[11px]">
            {(
              [
                { k: "brightness", lbl: "Brightness (Sáng)", min: -80, max: 80, step: 1 },
                { k: "contrast", lbl: "Contrast (Tương phản)", min: -80, max: 80, step: 1 },
                { k: "gamma", lbl: "Levels Gamma", min: 0.4, max: 2.2, step: 0.05 },
                { k: "saturation", lbl: "Saturation (Bão hòa)", min: -100, max: 100, step: 1 },
                { k: "hue", lbl: "Hue (Tông màu)", min: -180, max: 180, step: 2 },
                { k: "redShift", lbl: "Color Balance: Red", min: -50, max: 50, step: 1 },
                { k: "greenShift", lbl: "Color Balance: Green", min: -50, max: 50, step: 1 },
                { k: "blueShift", lbl: "Color Balance: Blue", min: -50, max: 50, step: 1 },
              ] as const
            ).map((s) => (
              <label key={s.k} className="block space-y-0.5">
                <div className="flex justify-between text-gray-300">
                  <span>{s.lbl}</span>
                  <span className="font-mono text-teal-300">{adjustParams[s.k]}</span>
                </div>
                <input type="range" min={s.min} max={s.max} step={s.step} value={adjustParams[s.k]} onChange={(e) => handleAdjustParamChange({ [s.k]: Number(e.target.value) })} className="w-full accent-teal-400" />
              </label>
            ))}
            <div className="flex items-center justify-between pt-2 border-t border-[#3a3a3f]">
              <button type="button" onClick={() => handleAdjustParamChange(DEFAULT_ADJUST_PARAMS)} className="text-[10px] text-gray-400 hover:text-white underline cursor-pointer">Reset</button>
              <div className="flex gap-1.5">
                <button type="button" onClick={handleCancelAdjustments} className="rounded bg-[#38383d] px-3 py-1 font-bold text-gray-200 cursor-pointer">Hủy</button>
                <button type="button" onClick={handleCommitAdjustments} className="rounded bg-teal-500 px-3.5 py-1 font-extrabold text-slate-950 cursor-pointer">OK</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== LIQUIFY STUDIO (WEBGL2 GPU 60 FPS) ==================== */}
      {showLiquifyModal && activeDoc && activeLayer && (
        <LiquifyGpuModal
          layerName={activeLayer.name}
          sourceCanvas={activeLayer.canvas}
          onClose={() => setShowLiquifyModal(false)}
          onApply={(resultCanvas, usedGpu) => {
            const ctx = activeLayer.canvas.getContext("2d");
            if (ctx) {
              ctx.clearRect(0, 0, activeLayer.canvas.width, activeLayer.canvas.height);
              ctx.drawImage(resultCanvas, 0, 0, activeLayer.canvas.width, activeLayer.canvas.height);
            }
            updateActiveDoc((d) =>
              pushHistory({ ...d }, `Filter: Liquify (${usedGpu ? "WebGL2 GPU" : "CPU"})`)
            );
            setRenderTick((t) => t + 1);
            setShowLiquifyModal(false);
            setStatusMsg(
              `⚡ Đã áp dụng Liquify lên "${activeLayer.name}" (${usedGpu ? "WebGL2 GPU 60 FPS" : "CPU 2D"})!`
            );
          }}
        />
      )}

      <FreeMediaHubModal
        open={freeHubOpen}
        onClose={() => setFreeHubOpen(false)}
        imageActionLabel="Chèn thành Layer mới"
        onImageReady={(url, p) => void handleInsertAiImage(url, p)}
      />

      {/* ==================== AI COPILOT PANEL (CHUNG + BYOK) ==================== */}
      <DesignAiCopilotPanel
        open={showAiCopilot}
        mode="ps26"
        docSummary={
          activeDoc
            ? `Ảnh ${activeDoc.width}×${activeDoc.height} px, ${activeDoc.layers.length} lớp: ${activeDoc.layers.map((l) => l.name).join(", ")}. Lớp đang chọn: ${activeLayer?.name ?? "không"}.`
            : "Chưa mở ảnh"
        }
        onClose={() => setShowAiCopilot(false)}
        onExecuteActions={handleExecuteAiActions}
        onUndoLast={handleUndo}
      />

      {/* ==================== BỘ HỘP THOẠI CHUẨN CS6 (NEW / IMAGE SIZE / CANVAS SIZE / FILL / STROKE / SAVE WEB / WARP TEXT / GUIDE / INFO / HELP) ==================== */}
      <Ps26Modals
        modal={activeModal}
        doc={activeDoc}
        fgColor={fgColor}
        bgColor={bgColor}
        onClose={() => setActiveModal(null)}
        onCreateDoc={handleCreateDoc}
        onResizeImage={(w, h) => {
          if (!activeDoc) return;
          updateActiveDoc((d) => pushHistory(resizeDocImage(d, w, h), `Image Size (${w}×${h})`));
          setRenderTick((t) => t + 1);
          setTimeout(() => fitZoom(w, h), 30);
        }}
        onResizeCanvas={(w, h, ax, ay) => {
          if (!activeDoc) return;
          updateActiveDoc((d) => pushHistory(resizeDocCanvas(d, w, h, ax, ay), `Canvas Size (${w}×${h})`));
          setRenderTick((t) => t + 1);
          setTimeout(() => fitZoom(w, h), 30);
        }}
        onApplyFill={(color) => {
          if (!activeDoc || !activeLayer || activeLayer.locked) return;
          const before = cloneCanvas(activeLayer.canvas);
          const ctx = activeLayer.canvas.getContext("2d");
          if (ctx) {
            ctx.fillStyle = color;
            ctx.fillRect(0, 0, activeLayer.canvas.width, activeLayer.canvas.height);
            applySelectionMaskGuard(before, activeLayer.canvas, activeLayer.x, activeLayer.y, activeDoc.selection, activeDoc.width, activeDoc.height);
          }
          updateActiveDoc((d) => pushHistory({ ...d }, `Fill (${color})`));
          setRenderTick((t) => t + 1);
        }}
        onApplyStroke={(color, widthPx) => {
          if (!activeDoc || !activeLayer || activeLayer.locked) return;
          strokeSelectionOnLayer(activeLayer, activeDoc.selection, color, widthPx, activeDoc.width, activeDoc.height);
          updateActiveDoc((d) => pushHistory({ ...d }, `Stroke (${widthPx}px)`));
          setRenderTick((t) => t + 1);
        }}
        onSaveForWeb={(fmt, q) => void handleExport(fmt, q)}
        onApplyWarpText={(text, fontSize, color, warp, vertical, fontFamily, bold) => {
          if (!activeDoc || !text.trim()) return;
          void ensureVietFontLoaded(fontFamily, bold ? 700 : 400).then(() => {
            const c = createBlankCanvas(activeDoc.width, activeDoc.height);
            drawWarpedTextOnCanvas(
              c,
              text,
              Math.round(activeDoc.width * 0.14),
              Math.round(activeDoc.height * 0.5),
              fontSize,
              color,
              warp,
              vertical,
              fontFamily,
              { bold, shadowBlur: 10, shadowColor: "rgba(0,0,0,0.45)" }
            );
            const l: Ps26Layer = {
              id: createPs26Id("warp"),
              name: `Warp: ${text.slice(0, 18)}`,
              visible: true,
              locked: false,
              opacity: 1,
              blendMode: "source-over",
              x: 0,
              y: 0,
              canvas: c,
            };
            updateActiveDoc((d) => pushHistory({ ...d, layers: [...d.layers, l], activeLayerId: l.id, editingMask: false }, `Warp Text (${warp})`));
            setRenderTick((t) => t + 1);
          });
        }}
        onAddGuide={(orientation, position) => {
          if (!activeDoc) return;
          updateActiveDoc((d) => ({
            ...d,
            guides: [...(d.guides ?? []), { id: createPs26Id("g"), orientation, position }],
          }));
          setShowGuides(true);
        }}
      />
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
        (active ? "bg-teal-400 text-slate-950 shadow" : "text-gray-300 hover:bg-white/10 hover:text-white")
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
      <span className="truncate">{label}</span>
      {shortcut && <span className="text-[9px] font-mono text-gray-400 shrink-0">{shortcut}</span>}
    </button>
  );
}
