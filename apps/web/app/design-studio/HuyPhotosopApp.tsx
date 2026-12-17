"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  AlignHorizontalJustifyCenter,
  AlignHorizontalJustifyEnd,
  AlignHorizontalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  AlignVerticalJustifyStart,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BoxSelect,
  Check,
  Circle,
  Crop,
  Download,
  Eraser,
  FolderArchive,
  FolderOpen,
  GitBranch,
  Grid,
  Hand,
  ImagePlus,
  LayoutTemplate,
  Minus,
  MousePointer2,
  PaintBucket,
  Paintbrush,
  PenTool,
  Pipette,
  Plus,
  Redo2,
  RotateCw,
  Ruler,
  Shapes,
  Sparkles,
  Square,
  Star,
  Triangle,
  Type,
  Undo2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
  Blend,
} from "lucide-react";
import type { DesignAiAction } from "../api/design-ai/route";
import type { DecomposedTextBlock } from "../api/design-ai/vision/route";
import type { CutoutMode } from "./universalCutoutEngine";
import DesignAiCopilotPanel from "./DesignAiCopilotPanel";
import StudioRightPanels, {
  type BottomPanelTab,
  type TopPanelTab,
} from "./StudioRightPanels";
import { inpaintRectOnCanvas, PS26_STYLE_PRESETS } from "./ps26Engine";

const Ps26ProWorkspace = dynamic(() => import("./Ps26ProWorkspace"), {
  ssr: false,
  loading: () => (
    <div className="flex-1 flex items-center justify-center bg-[#23262f] text-teal-200 text-xs font-semibold">
      Đang khởi động động cơ Raster Photosop 26 pro...
    </div>
  ),
});

const BatchDesignModal = dynamic(() => import("./BatchDesignModal"), {
  ssr: false,
});
import { importAnyDesignFile } from "./fileCodecs";
import {
  applySharpenToImage,
  ARTBOARD_PRESETS,
  createLayerId,
  createTemplateDoc,
  exportStudioFile,
  flattenDocToImageLayer,
  FONT_FAMILIES,
  magicWandErase,
  paintBucketFill,
  removeBackgroundOneClick,
  renderDocToCanvas,
  type ImageLayer,
  type LutPresetId,
  type PathLayer,
  type ShapeKind,
  type ShapeLayer,
  type StudioDoc,
  type StudioHistoryEntry,
  type StudioLayer,
  type TextLayer,
} from "./studioEngine";

type StudioMode = "ps26" | "photopea" | "design";
type ActiveTool =
  | "select"
  | "marquee"
  | "wand"
  | "crop"
  | "eyedropper"
  | "brush"
  | "eraser"
  | "gradient"
  | "bucket"
  | "pen"
  | "hand"
  | "zoom";

type OpenMenuKey =
  | "file"
  | "edit"
  | "image"
  | "layer"
  | "select"
  | "filter"
  | "vector"
  | "view"
  | "window"
  | null;

interface OpenDocumentTab {
  id: string;
  doc: StudioDoc;
  history: StudioHistoryEntry[];
  future: StudioDoc[];
  selectedId: string | null;
  branches?: { id: string; name: string; doc: StudioDoc }[];
}

const PHOTOPEA_EMBED_URL =
  "https://www.photopea.com#" +
  encodeURIComponent(
    JSON.stringify({
      environment: {
        lang: "vi",
        theme: 2,
        intro: false,
      },
    })
  );

function rgbToHex(r: number, g: number, b: number): string {
  return (
    "#" +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0"))
      .join("")
  );
}

export default function HuyPhotosopApp() {
  const [studioMode, setStudioMode] = useState<StudioMode>("ps26");
  const [showNewDocModal, setShowNewDocModal] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState("Dự án Design 26 Pro");
  const [newDocW, setNewDocW] = useState(1280);
  const [newDocH, setNewDocH] = useState(720);
  const [newDocBg, setNewDocBg] = useState<string>("#ffffff");
  const [importingFile, setImportingFile] = useState(false);
  const [exportingPsd, setExportingPsd] = useState(false);
  const [sharpening, setSharpening] = useState(false);
  const [tabs, setTabs] = useState<OpenDocumentTab[]>(() => [
    {
      id: "tab_1",
      doc: createTemplateDoc("course-cover"),
      history: [{ label: "Mở mẫu Ảnh Bìa Khóa Học", doc: createTemplateDoc("course-cover") }],
      future: [],
      selectedId: null,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState("tab_1");

  const [activeTool, setActiveTool] = useState<ActiveTool>("select");
  const [openMenu, setOpenMenu] = useState<OpenMenuKey>(null);
  const [topPanelTab, setTopPanelTab] = useState<TopPanelTab>("properties");
  const [bottomPanelTab, setBottomPanelTab] =
    useState<BottomPanelTab>("layers");

  // Màu Foreground & Background kinh điển của Photoshop CS6 (phím X đảo màu, D mặc định)
  const [fgColor, setFgColor] = useState("#14b8a6");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [brushSize, setBrushSize] = useState(12);
  const [brushHardness, setBrushHardness] = useState(85);
  const [wandTolerance, setWandTolerance] = useState(32);
  const [wandContiguous, setWandContiguous] = useState(true);
  const [gradientTarget, setGradientTarget] = useState<"layer" | "background">("background");
  const [penFillEnabled, setPenFillEnabled] = useState(true);
  const [penPoints, setPenPoints] = useState<{ x: number; y: number }[]>([]);

  // Đường kéo Gradient Tool (G)
  const [gradientLine, setGradientLine] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
  } | null>(null);

  // Vùng chọn Marquee / Crop trên Artboard
  const [selectionRect, setSelectionRect] = useState<{
    x: number;
    y: number;
    w: number;
    h: number;
  } | null>(null);

  const [zoom, setZoom] = useState(0.62);
  const [showRulers, setShowRulers] = useState(true);
  const [showGrid, setShowGrid] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showBatchModal, setShowBatchModal] = useState(false);
  const [showDesignCopilot, setShowDesignCopilot] = useState(false);
  const [decomposing, setDecomposing] = useState(false);
  const [removingBg, setRemovingBg] = useState(false);
  const [photopeaReady, setPhotopeaReady] = useState(false);
  const [statusMsg, setStatusMsg] = useState(
    "Design 26 Pro (100% tự viết • 0% quảng cáo) — Bố cục Vector, Bìa sách, Đọc/Ghi .PSD sẵn sàng"
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const designFileInputRef = useRef<HTMLInputElement | null>(null);
  const proFileInputRef = useRef<HTMLInputElement | null>(null);
  const projectInputRef = useRef<HTMLInputElement | null>(null);
  const photopeaIframeRef = useRef<HTMLIFrameElement | null>(null);

  const dragRef = useRef<{
    mode: "move" | "resize-se" | "rotate" | "brush" | "marquee" | "gradient";
    layerId?: string;
    startClientX: number;
    startClientY: number;
    startDocX: number;
    startDocY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
    origRot: number;
    brushPoints?: { x: number; y: number }[];
  } | null>(null);

  const isDesign26 = studioMode === "design";

  const activeTab = tabs.find((t) => t.id === activeTabId) ?? tabs[0]!;
  const doc = activeTab.doc;
  const selectedId = activeTab.selectedId;
  const selectedLayer = doc.layers.find((l) => l.id === selectedId) ?? null;

  const setSelectedId = useCallback(
    (id: string | null) => {
      setTabs((prev) =>
        prev.map((t) => (t.id === activeTab.id ? { ...t, selectedId: id } : t))
      );
    },
    [activeTab.id]
  );

  const updateCurrentDocSilent = useCallback(
    (updater: (prev: StudioDoc) => StudioDoc) => {
      setTabs((prev) =>
        prev.map((t) =>
          t.id === activeTab.id ? { ...t, doc: updater(t.doc) } : t
        )
      );
    },
    [activeTab.id]
  );

  const commitDoc = useCallback(
    (updater: (prev: StudioDoc) => StudioDoc, label = "Chỉnh sửa") => {
      setTabs((prev) =>
        prev.map((t) => {
          if (t.id !== activeTab.id) return t;
          const nextDoc = updater(t.doc);
          return {
            ...t,
            doc: nextDoc,
            history: [...t.history.slice(-29), { label, doc: nextDoc }],
            future: [],
          };
        })
      );
    },
    [activeTab.id]
  );

  const updateSelectedLayer = useCallback(
    (
      patch: Partial<StudioLayer>,
      recordHistory = true,
      historyLabel = "Sửa thuộc tính lớp"
    ) => {
      if (!selectedId) return;
      const apply = (prev: StudioDoc): StudioDoc => ({
        ...prev,
        layers: prev.layers.map((l) =>
          l.id === selectedId ? ({ ...l, ...patch } as StudioLayer) : l
        ),
      });
      if (recordHistory) commitDoc(apply, historyLabel);
      else updateCurrentDocSilent(apply);
    },
    [selectedId, commitDoc, updateCurrentDocSilent]
  );

  const handleUndo = useCallback(() => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id || t.history.length <= 1) return t;
        const nextHistory = t.history.slice(0, -1);
        const restored = nextHistory[nextHistory.length - 1];
        if (!restored) return t;
        return {
          ...t,
          doc: restored.doc,
          history: nextHistory,
          future: [t.doc, ...t.future.slice(0, 24)],
        };
      })
    );
  }, [activeTab.id]);

  const handleRedo = useCallback(() => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id || t.future.length === 0) return t;
        const nextDoc = t.future[0];
        if (!nextDoc) return t;
        return {
          ...t,
          doc: nextDoc,
          history: [
            ...t.history.slice(-29),
            { label: "Làm lại (Redo)", doc: nextDoc },
          ],
          future: t.future.slice(1),
        };
      })
    );
  }, [activeTab.id]);

  const handleRestoreHistoryIndex = (idx: number) => {
    setTabs((prev) =>
      prev.map((t) => {
        if (t.id !== activeTab.id) return t;
        const entry = t.history[idx];
        if (!entry) return t;
        return {
          ...t,
          doc: entry.doc,
          history: t.history.slice(0, idx + 1),
          future: [],
        };
      })
    );
    setStatusMsg(`Đã quay lại bước lịch sử #${idx + 1}`);
  };

  const openNewTabFromTemplate = (
    tpl: "course-cover" | "book-a4" | "poster-square" | "blank"
  ) => {
    const newDoc = createTemplateDoc(tpl);
    const id = `tab_${Date.now().toString(36)}`;
    setTabs((prev) => [
      ...prev,
      {
        id,
        doc: newDoc,
        history: [{ label: `Mở ${newDoc.title}`, doc: newDoc }],
        future: [],
        selectedId: null,
      },
    ]);
    setActiveTabId(id);
    setSelectionRect(null);
    setPenPoints([]);
    setShowTemplatesModal(false);
    setStatusMsg(`Đã mở tab mới: ${newDoc.title}`);
  };

  const closeTab = (id: string) => {
    if (tabs.length <= 1) return;
    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id && remaining[0]) {
      setActiveTabId(remaining[0].id);
    }
  };

  const fitZoomToViewport = useCallback(
    (w = doc.width, h = doc.height) => {
      const vp = viewportRef.current;
      if (!vp) return;
      const availW = Math.max(300, vp.clientWidth - 96);
      const availH = Math.max(220, vp.clientHeight - 96);
      const fit = Math.min(availW / w, availH / h, 1);
      setZoom(Math.max(0.2, Math.round(fit * 100) / 100));
    },
    [doc.width, doc.height]
  );

  useEffect(() => {
    fitZoomToViewport(doc.width, doc.height);
  }, [activeTabId, doc.width, doc.height, fitZoomToViewport]);

  // Render Canvas 60fps cho Design 26 Pro
  useEffect(() => {
    if (!isDesign26) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    void renderDocToCanvas(ctx, doc, { drawCheckerIfTransparent: true });
  }, [doc, isDesign26]);

  useEffect(() => {
    const onMsg = (e: MessageEvent) => {
      if (e.data === "done") setPhotopeaReady(true);
    };
    window.addEventListener("message", onMsg);
    return () => window.removeEventListener("message", onMsg);
  }, []);

  // Đóng menu thả xuống khi bấm ra ngoài
  useEffect(() => {
    if (!openMenu) return;
    const onClick = () => setOpenMenu(null);
    window.addEventListener("click", onClick);
    return () => window.removeEventListener("click", onClick);
  }, [openMenu]);

  // Hoàn tất đường Pen Tool Bezier (Illustrator)
  const finalizePenPath = useCallback(
    (closed: boolean) => {
      if (penPoints.length < 2) {
        setPenPoints([]);
        return;
      }
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const p of penPoints) {
        if (p.x < minX) minX = p.x;
        if (p.y < minY) minY = p.y;
        if (p.x > maxX) maxX = p.x;
        if (p.y > maxY) maxY = p.y;
      }
      const layer: PathLayer = {
        id: createLayerId("pen"),
        kind: "path",
        name: closed ? "Hình Vector Pen (Ai)" : "Đường Vector Pen (Ai)",
        visible: true,
        locked: false,
        x: Math.round(minX),
        y: Math.round(minY),
        w: Math.max(16, Math.round(maxX - minX)),
        h: Math.max(16, Math.round(maxY - minY)),
        rotation: 0,
        opacity: 1,
        blendMode: "source-over",
        points: [...penPoints],
        strokeColor: fgColor,
        strokeWidth: Math.max(2, Math.round(brushSize / 2)),
        closed,
        fill: closed && penFillEnabled ? bgColor : "transparent",
        dashed: false,
      };
      commitDoc(
        (prev) => ({ ...prev, layers: [...prev.layers, layer] }),
        `Vẽ Vector Pen (${penPoints.length} điểm)`
      );
      setSelectedId(layer.id);
      setPenPoints([]);
      setActiveTool("select");
      setStatusMsg(`Đã tạo đối tượng Vector Pen (${penPoints.length} điểm neo)!`);
    },
    [penPoints, fgColor, bgColor, brushSize, penFillEnabled, commitDoc, setSelectedId]
  );

  // Phím tắt chuẩn Photoshop + Illustrator cho Design 26 Pro
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isDesign26) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === "o") {
        e.preventDefault();
        designFileInputRef.current?.click();
      } else if ((e.ctrlKey || e.metaKey) && k === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && k === "y") {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && k === "d" && selectedLayer) {
        e.preventDefault();
        const cloned: StudioLayer = {
          ...selectedLayer,
          id: createLayerId("copy"),
          name: `${selectedLayer.name} (sao)`,
          x: selectedLayer.x + 24,
          y: selectedLayer.y + 24,
        };
        commitDoc(
          (prev) => ({ ...prev, layers: [...prev.layers, cloned] }),
          `Nhân bản ${selectedLayer.name}`
        );
        setSelectedId(cloned.id);
      } else if ((e.ctrlKey || e.metaKey) && k === "0") {
        e.preventDefault();
        fitZoomToViewport();
      } else if (e.key === "Enter" && activeTool === "pen" && penPoints.length >= 2) {
        e.preventDefault();
        finalizePenPath(false);
      } else if (e.key === "Escape") {
        setPenPoints([]);
        setSelectionRect(null);
        setGradientLine(null);
        setOpenMenu(null);
      } else if (
        (e.key === "Delete" || e.key === "Backspace") &&
        selectedLayer &&
        !selectedLayer.locked
      ) {
        e.preventDefault();
        commitDoc(
          (prev) => ({
            ...prev,
            layers: prev.layers.filter((l) => l.id !== selectedLayer.id),
          }),
          `Xóa ${selectedLayer.name}`
        );
        setSelectedId(null);
      } else if (!e.ctrlKey && !e.metaKey) {
        if (k === "v") setActiveTool("select");
        else if (k === "m") setActiveTool("marquee");
        else if (k === "w") setActiveTool("wand");
        else if (k === "c") setActiveTool("crop");
        else if (k === "i") setActiveTool("eyedropper");
        else if (k === "b") setActiveTool("brush");
        else if (k === "e") setActiveTool("eraser");
        else if (k === "g") setActiveTool("gradient");
        else if (k === "k") setActiveTool("bucket");
        else if (k === "p") setActiveTool("pen");
        else if (k === "h") setActiveTool("hand");
        else if (k === "z") setActiveTool("zoom");
        else if (k === "x") {
          setFgColor(bgColor);
          setBgColor(fgColor);
        } else if (k === "d") {
          setFgColor("#000000");
          setBgColor("#ffffff");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    isDesign26,
    selectedLayer,
    activeTool,
    penPoints,
    fgColor,
    bgColor,
    commitDoc,
    handleUndo,
    handleRedo,
    fitZoomToViewport,
    finalizePenPath,
    setSelectedId,
  ]);

  // ==================== CÁC HÀM THÊM LAYER & HÀNH ĐỘNG ====================
  const addShapeLayer = (shape: ShapeKind) => {
    const isLine = shape === "line";
    const isBadge = shape === "badge";
    const w = isLine ? 320 : isBadge ? 260 : 200;
    const h = isLine ? 24 : isBadge ? 72 : 200;
    const labelMap: Record<ShapeKind, string> = {
      rect: "Hình chữ nhật",
      circle: "Hình tròn / Elip",
      triangle: "Tam giác",
      star: "Ngôi sao Vector",
      arrow: "Mũi tên Vector",
      line: "Đường thẳng",
      badge: "Nhãn bo tròn",
    };
    const layer: ShapeLayer = {
      id: createLayerId("shp"),
      kind: "shape",
      name: labelMap[shape],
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
      fill: shape === "star" ? "#facc15" : fgColor,
      strokeColor: isLine ? fgColor : bgColor,
      strokeWidth: isLine ? 6 : 2,
      dashed: false,
      borderRadius: shape === "rect" ? 14 : 0,
      shadowBlur: 10,
    };
    commitDoc(
      (prev) => ({ ...prev, layers: [...prev.layers, layer] }),
      `Thêm ${layer.name}`
    );
    setSelectedId(layer.id);
    setActiveTool("select");
    setTopPanelTab("properties");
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
      fontSize: 54,
      fontFamily: FONT_FAMILIES[0],
      bold: true,
      italic: false,
      color: bgColor === "#000000" ? "#ffffff" : bgColor,
      align: "center",
      strokeColor: "#0f172a",
      strokeWidth: 2,
      shadowColor: "rgba(0,0,0,0.45)",
      shadowBlur: 12,
      bgColor: "transparent",
      padding: 10,
      borderRadius: 12,
    };
    commitDoc(
      (prev) => ({ ...prev, layers: [...prev.layers, layer] }),
      "Thêm lớp Chữ"
    );
    setSelectedId(layer.id);
    setActiveTool("select");
    setTopPanelTab("properties");
  };

  const insertSvgAsset = (name: string, src: string, w: number, h: number) => {
    const layer: ImageLayer = {
      id: createLayerId("sym"),
      kind: "image",
      name,
      visible: true,
      locked: false,
      x: Math.round((doc.width - w) / 2),
      y: Math.round((doc.height - h) / 2),
      w,
      h,
      rotation: 0,
      opacity: 1,
      blendMode: "source-over",
      src,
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
    commitDoc(
      (prev) => ({ ...prev, layers: [...prev.layers, layer] }),
      `Chèn ${name}`
    );
    setSelectedId(layer.id);
    setActiveTool("select");
    setStatusMsg(`Đã chèn Vector "${name}" vào bản thiết kế!`);
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    if (files.length === 0) return;

    const newLayers: ImageLayer[] = [];
    for (let idx = 0; idx < files.length; idx++) {
      const file = files[idx]!;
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
        const tmp = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error("Image error"));
          el.src = dataUrl;
        });

        const ratio = Math.min(
          (doc.width * (files.length > 1 ? 0.5 : 0.65)) / Math.max(1, tmp.naturalWidth),
          (doc.height * (files.length > 1 ? 0.5 : 0.65)) / Math.max(1, tmp.naturalHeight),
          1
        );
        const w = Math.round(tmp.naturalWidth * ratio);
        const h = Math.round(tmp.naturalHeight * ratio);
        const offset = (idx % 6) * 28;
        newLayers.push({
          id: createLayerId("img"),
          kind: "image",
          name: file.name.replace(/\.[^.]+$/, "").slice(0, 26) || `Ảnh ${idx + 1}`,
          visible: true,
          locked: false,
          x: Math.max(0, Math.round((doc.width - w) / 2) + offset - 28),
          y: Math.max(0, Math.round((doc.height - h) / 2) + offset - 28),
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
        });
      } catch {
        // bỏ qua ảnh lỗi
      }
    }

    if (newLayers.length > 0) {
      const top = newLayers[newLayers.length - 1]!;
      commitDoc(
        (prev) => ({ ...prev, layers: [...prev.layers, ...newLayers] }),
        newLayers.length > 1 ? `Nhập ${newLayers.length} ảnh` : `Nhập ảnh ${top.name}`
      );
      setSelectedId(top.id);
      setActiveTool("select");
      setTopPanelTab("properties");
      setStatusMsg(
        newLayers.length > 1
          ? `✨ Đã chèn cùng lúc ${newLayers.length} ảnh làm ${newLayers.length} Layer riêng biệt!`
          : `Đã nhập ảnh "${top.name}" — có thể bấm ✨ AI Tách nền 1 chạm!`
      );
    }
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
        const id = `tab_${Date.now().toString(36)}`;
        setTabs((prev) => [
          ...prev,
          {
            id,
            doc: parsed,
            history: [{ label: `Mở ${parsed.title}`, doc: parsed }],
            future: [],
            selectedId: null,
          },
        ]);
        setActiveTabId(id);
        setStatusMsg(`Đã mở dự án "${parsed.title}" (${parsed.layers.length} lớp)`);
      } catch {
        setStatusMsg("Tệp dự án .huyps.json không hợp lệ.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleAiRemoveBg = async (mode: CutoutMode = "auto") => {
    if (!selectedLayer || selectedLayer.kind !== "image" || removingBg) return;
    setRemovingBg(true);
    setStatusMsg(
      mode === "rmbg-pro"
        ? "Đang tải & chạy AI WebGPU/ONNX RMBG-1.4 tách nền siêu nét..."
        : mode === "object"
          ? "Đang tách nền vạn vật/sản phẩm 0đ + khử ám viền..."
          : "Đang chạy AI tách nền đa tầng (Người & Vạn vật + khử ám viền tóc)..."
    );
    const res = await removeBackgroundOneClick(selectedLayer.src, {
      mode,
      decontaminateEdges: true,
      onStatus: (m) => setStatusMsg(m),
    });
    setRemovingBg(false);
    if (res.ok && res.dataUrl) {
      updateSelectedLayer(
        { src: res.dataUrl } as Partial<ImageLayer>,
        true,
        `AI Tách nền (${res.engineUsed || mode})`
      );
      setStatusMsg("✨ " + res.message);
    } else {
      setStatusMsg(res.message);
    }
  };

  const handleSharpenImage = async () => {
    if (!selectedLayer || selectedLayer.kind !== "image" || sharpening) return;
    setSharpening(true);
    setStatusMsg("Đang áp dụng bộ lọc Unsharp Mask làm sắc nét HD...");
    const res = await applySharpenToImage(selectedLayer.src, 0.7);
    setSharpening(false);
    if (res.ok && res.dataUrl) {
      updateSelectedLayer(
        { src: res.dataUrl } as Partial<ImageLayer>,
        true,
        "Filter: Unsharp Mask HD"
      );
    }
    setStatusMsg(res.message);
  };

  const handleFlattenDoc = async () => {
    if (doc.layers.length < 2) return;
    setStatusMsg("Đang gộp phẳng tất cả các lớp thành 1 lớp ảnh PNG...");
    const flat = await flattenDocToImageLayer(doc);
    commitDoc(
      (prev) => ({
        ...prev,
        background: "transparent",
        backgroundGradientTo: undefined,
        layers: [flat],
      }),
      "Gộp phẳng tất cả lớp (Flatten Image)"
    );
    setSelectedId(flat.id);
    setStatusMsg("Đã gộp phẳng toàn bộ lớp thành 1 ảnh PNG sắc nét!");
  };

  const handleRepeatGrid = () => {
    if (!selectedLayer) return;
    const gap = 20;
    const copies: StudioLayer[] = [
      {
        ...selectedLayer,
        id: createLayerId("grd1"),
        name: `${selectedLayer.name} (Lưới 1,2)`,
        x: selectedLayer.x + selectedLayer.w + gap,
      },
      {
        ...selectedLayer,
        id: createLayerId("grd2"),
        name: `${selectedLayer.name} (Lưới 2,1)`,
        y: selectedLayer.y + selectedLayer.h + gap,
      },
      {
        ...selectedLayer,
        id: createLayerId("grd3"),
        name: `${selectedLayer.name} (Lưới 2,2)`,
        x: selectedLayer.x + selectedLayer.w + gap,
        y: selectedLayer.y + selectedLayer.h + gap,
      },
    ];
    commitDoc(
      (prev) => ({ ...prev, layers: [...prev.layers, ...copies] }),
      `Nhân bản lưới 2×2 (${selectedLayer.name})`
    );
    setStatusMsg("Đã nhân bản đối tượng theo lưới 2×2 chuẩn Illustrator!");
  };

  const handleImportDesignFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0 || importingFile) return;
    setImportingFile(true);
    const createdTabs: OpenDocumentTab[] = [];
    let lastMsg = "";

    try {
      for (let i = 0; i < list.length; i++) {
        const file = list[i]!;
        setStatusMsg(
          list.length > 1
            ? `Đang mở tệp ${i + 1}/${list.length}: "${file.name}"...`
            : `Đang giải mã tệp "${file.name}" trực tiếp trên trình duyệt...`
        );
        try {
          const { doc: importedDoc, summary } = await importAnyDesignFile(file);
          const id = `tab_${Date.now().toString(36)}_${i}`;
          createdTabs.push({
            id,
            doc: importedDoc,
            history: [{ label: `Mở ${file.name}`, doc: importedDoc }],
            future: [],
            selectedId: importedDoc.layers[importedDoc.layers.length - 1]?.id ?? null,
          });
          lastMsg = summary;
        } catch (err) {
          lastMsg =
            err instanceof Error
              ? err.message
              : `Không mở được "${file.name}" — thử tab Photosop Pro dự phòng.`;
        }
      }

      if (createdTabs.length > 0) {
        const lastTab = createdTabs[createdTabs.length - 1]!;
        setTabs((prev) => [...prev, ...createdTabs]);
        setActiveTabId(lastTab.id);
        setSelectionRect(null);
        setPenPoints([]);
        setStudioMode("design");
        setStatusMsg(
          createdTabs.length > 1
            ? `✨ Đã mở cùng lúc ${createdTabs.length}/${list.length} tệp thành ${createdTabs.length} Tab!`
            : lastMsg
        );
      } else if (lastMsg) {
        setStatusMsg(lastMsg);
      }
    } finally {
      setImportingFile(false);
    }
  };

  const handleExportPsd = async () => {
    if (exportingPsd) return;
    setExportingPsd(true);
    setStatusMsg("Đang đóng gói tất cả Layer thành tệp .PSD chuẩn Adobe Photoshop...");
    try {
      await exportStudioFile(doc, "psd");
      setStatusMsg(
        `Đã xuất tệp .PSD thành công (${doc.layers.length} lớp độc lập — mở được ngay trong Photoshop)!`
      );
    } catch {
      setStatusMsg("Không xuất được tệp .PSD — vui lòng thử lại.");
    } finally {
      setExportingPsd(false);
    }
  };

  const handleCreateCustomDoc = () => {
    const w = Math.max(128, Math.min(4096, Math.round(newDocW || 1280)));
    const h = Math.max(128, Math.min(4096, Math.round(newDocH || 720)));
    const created: StudioDoc = {
      title: newDocTitle.trim() || "Dự án Photopro 26",
      width: w,
      height: h,
      background: newDocBg,
      layers: [],
    };
    const id = `tab_${Date.now().toString(36)}`;
    setTabs((prev) => [
      ...prev,
      {
        id,
        doc: created,
        history: [{ label: `Tạo mới ${created.title} (${w}×${h})`, doc: created }],
        future: [],
        selectedId: null,
      },
    ]);
    setActiveTabId(id);
    setSelectionRect(null);
    setPenPoints([]);
    setShowNewDocModal(false);
    setStatusMsg(`Đã tạo dự án Design 26 Pro "${created.title}" (${w}×${h} px)!`);
  };

  /** Bung ảnh phẳng thành đa lớp JSON thật (Decompose-to-Layers: Nền xóa chữ + Chủ thể + Text Layer gõ sửa trực tiếp!) */
  const handleDecomposeDesignImage = async () => {
    if (decomposing) return;
    setDecomposing(true);
    setStatusMsg("✨ AI Vision đang quét chữ & bung thiết kế thành nhiều lớp JSON sửa được chữ...");
    try {
      const targetImg =
        (selectedLayer?.kind === "image" ? selectedLayer : null) ??
        doc.layers.find((l): l is ImageLayer => l.kind === "image") ??
        null;

      const workCanvas = document.createElement("canvas");
      workCanvas.width = doc.width;
      workCanvas.height = doc.height;
      const wCtx = workCanvas.getContext("2d");
      if (!wCtx) return;

      if (targetImg) {
        const imgEl = new Image();
        imgEl.crossOrigin = "anonymous";
        await new Promise<void>((resolve) => {
          imgEl.onload = () => resolve();
          imgEl.onerror = () => resolve();
          imgEl.src = targetImg.src;
        });
        wCtx.drawImage(imgEl, 0, 0, doc.width, doc.height);
      } else {
        await renderDocToCanvas(wCtx, doc, { drawCheckerIfTransparent: false });
      }

      const scale = Math.min(1, 1024 / Math.max(doc.width, doc.height, 1));
      const small = document.createElement("canvas");
      small.width = Math.max(64, Math.round(doc.width * scale));
      small.height = Math.max(64, Math.round(doc.height * scale));
      small.getContext("2d")?.drawImage(workCanvas, 0, 0, small.width, small.height);
      const base64 = small.toDataURL("image/jpeg", 0.88).split(",")[1] ?? "";

      let byokProvider: "auto" | "gemini" | "openai" = "auto";
      let byokKey = "";
      try {
        const raw = window.localStorage.getItem("d10_design_ai_byok_v1");
        if (raw) {
          const p = JSON.parse(raw) as { provider?: string; apiKey?: string };
          if (p.provider === "gemini" || p.provider === "openai") {
            byokProvider = p.provider;
            byokKey = p.apiKey || "";
          }
        }
      } catch {
        // ignore
      }

      const res = await fetch("/api/design-ai/vision", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          task: "decompose-ocr",
          imageBase64: base64,
          mimeType: "image/jpeg",
          byokProvider,
          byokKey,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        dominantBgColor?: string;
        hasSubject?: boolean;
        textBlocks?: DecomposedTextBlock[];
      };

      const blocks = data.textBlocks ?? [];
      const bgCanvas = document.createElement("canvas");
      bgCanvas.width = doc.width;
      bgCanvas.height = doc.height;
      bgCanvas.getContext("2d")?.drawImage(workCanvas, 0, 0);
      for (const b of blocks) {
        inpaintRectOnCanvas(
          bgCanvas,
          b.xPct * doc.width,
          b.yPct * doc.height,
          b.wPct * doc.width,
          b.hPct * doc.height
        );
      }

      const newLayers: StudioLayer[] = [
        {
          id: createLayerId("decbg"),
          kind: "image",
          name: "1. Hậu cảnh (Đã xóa chữ)",
          visible: true,
          locked: false,
          x: 0,
          y: 0,
          w: doc.width,
          h: doc.height,
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          src: bgCanvas.toDataURL("image/png"),
          brightness: 100,
          contrast: 100,
          saturation: 100,
          hue: 0,
          blur: 0,
          lut: "none",
          borderRadius: 0,
          flipX: false,
          flipY: false,
        },
      ];

      if (data.hasSubject !== false) {
        const seg = await removeBackgroundOneClick(workCanvas.toDataURL("image/png"));
        if (seg.ok && seg.dataUrl) {
          newLayers.push({
            id: createLayerId("decsub"),
            kind: "image",
            name: "2. Chủ thể tách riêng",
            visible: true,
            locked: false,
            x: 0,
            y: 0,
            w: doc.width,
            h: doc.height,
            rotation: 0,
            opacity: 1,
            blendMode: "source-over",
            src: seg.dataUrl,
            brightness: 100,
            contrast: 100,
            saturation: 100,
            hue: 0,
            blur: 0,
            lut: "none",
            borderRadius: 0,
            flipX: false,
            flipY: false,
          });
        }
      }

      blocks.forEach((b, idx) => {
        const fs = Math.max(16, Math.round(b.fontSizeRatio * doc.height));
        const txtLayer: TextLayer = {
          id: createLayerId("dectxt"),
          kind: "text",
          name: `Chữ ${idx + 1}: ${b.text.slice(0, 18)}`,
          visible: true,
          locked: false,
          x: Math.round(b.xPct * doc.width),
          y: Math.round(b.yPct * doc.height),
          w: Math.max(140, Math.round(b.wPct * doc.width)),
          h: Math.max(48, Math.round(b.hPct * doc.height)),
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          text: b.text,
          fontSize: fs,
          fontFamily: FONT_FAMILIES[0],
          bold: b.bold !== false,
          italic: false,
          color: b.color || "#ffffff",
          align: b.align ?? "left",
          strokeColor: "transparent",
          strokeWidth: 0,
          shadowColor: "rgba(0,0,0,0.4)",
          shadowBlur: 6,
          bgColor: b.bgColor || "transparent",
          padding: 8,
          borderRadius: 10,
        };
        newLayers.push(txtLayer);
      });

      commitDoc(
        (prev) => ({
          ...prev,
          background: data.dominantBgColor || prev.background,
          layers: newLayers,
        }),
        `Bung ảnh thành ${newLayers.length} lớp JSON`
      );
      setSelectedId(newLayers[newLayers.length - 1]?.id ?? null);
      setStatusMsg(
        `✨ Đã bung ảnh thành ${newLayers.length} lớp (${blocks.length} Text Layer sửa chữ trực tiếp + Chủ thể + Nền sạch)!`
      );
    } catch {
      setStatusMsg("Không thể bung lớp ảnh này — vui lòng thử lại.");
    } finally {
      setDecomposing(false);
    }
  };

  const handleSaveDesignBranch = () => {
    const count = (activeTab.branches?.length ?? 0) + 1;
    const letter = String.fromCharCode(64 + Math.min(26, count));
    const snapshot = JSON.parse(JSON.stringify(doc)) as StudioDoc;
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id
          ? {
              ...t,
              branches: [
                ...(t.branches ?? []).slice(-4),
                { id: `dbr_${Date.now().toString(36)}`, name: `Bản ${letter}`, doc: snapshot },
              ],
            }
          : t
      )
    );
    setStatusMsg(`Đã lưu Bản ${letter} (JSON nhẹ) — bấm chuyển qua lại A/B tức thì!`);
  };

  const handleExecuteDesign26AiActions = async (
    actions: DesignAiAction[]
  ): Promise<string[]> => {
    const logs: string[] = [];
    let workingDoc: StudioDoc = JSON.parse(JSON.stringify(doc)) as StudioDoc;

    for (const act of actions) {
      if (act.type === "set_background" && act.fromColor) {
        workingDoc = {
          ...workingDoc,
          background: act.fromColor,
          backgroundGradientTo: act.toColor,
        };
        logs.push(`Đổi nền ${act.fromColor}${act.toColor ? ` → ${act.toColor}` : ""}`);
      } else if (act.type === "adjust_color" || act.type === "lut_preset") {
        let touched = 0;
        workingDoc = {
          ...workingDoc,
          layers: workingDoc.layers.map((l) => {
            if (l.kind !== "image") return l;
            touched++;
            return {
              ...l,
              brightness: Math.max(30, Math.min(190, l.brightness + (act.brightness ?? 0))),
              contrast: Math.max(30, Math.min(190, l.contrast + (act.contrast ?? 0))),
              saturation: Math.max(0, Math.min(200, l.saturation + (act.saturation ?? 0))),
              hue: l.hue + (act.hue ?? 0),
              lut: act.lut ? (act.lut as LutPresetId) : l.lut,
            };
          }),
        };
        if (touched > 0) logs.push(act.lut ? `Áp LUT ${act.lut} lên ảnh` : "Chỉnh thông số màu JSON");
      } else if (act.type === "update_text") {
        const firstTextIdx = workingDoc.layers.findIndex((l) => l.kind === "text");
        if (firstTextIdx >= 0) {
          workingDoc = {
            ...workingDoc,
            layers: workingDoc.layers.map((l, idx) => {
              if (idx !== firstTextIdx || l.kind !== "text") return l;
              return {
                ...l,
                text: act.text ?? l.text,
                color: act.color ?? l.color,
                fontSize: act.fontSize ?? l.fontSize,
                x: typeof act.xRatio === "number" ? Math.round(act.xRatio * workingDoc.width) : l.x,
                y: typeof act.yRatio === "number" ? Math.round(act.yRatio * workingDoc.height) : l.y,
                align: act.align ?? l.align,
                bold: act.bold ?? l.bold,
              };
            }),
          };
          logs.push("Cập nhật Text Layer trong JSON (không phá hủy)");
        }
      } else if (act.type === "add_text" && act.text) {
        const newTxt: TextLayer = {
          id: createLayerId("aitxt"),
          kind: "text",
          name: `AI: ${act.text.slice(0, 20)}`,
          visible: true,
          locked: false,
          x: Math.round((act.xRatio ?? 0.08) * workingDoc.width),
          y: Math.round((act.yRatio ?? 0.08) * workingDoc.height),
          w: Math.round(workingDoc.width * 0.65),
          h: 110,
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          text: act.text,
          fontSize: act.fontSize ?? 52,
          fontFamily: FONT_FAMILIES[0],
          bold: act.bold ?? true,
          italic: false,
          color: act.color || "#fde047",
          align: act.align ?? "left",
          strokeColor: "#0f172a",
          strokeWidth: 2,
          shadowColor: "rgba(0,0,0,0.65)",
          shadowBlur: 14,
          bgColor: act.bgColor || "transparent",
          padding: 10,
          borderRadius: 12,
        };
        workingDoc = { ...workingDoc, layers: [...workingDoc.layers, newTxt] };
        logs.push(`Thêm Text Layer "${act.text}"`);
      } else if (act.type === "layer_style" && act.preset) {
        const found = PS26_STYLE_PRESETS.find((p) => p.id === act.preset);
        if (found) {
          const targetId = selectedId ?? workingDoc.layers[workingDoc.layers.length - 1]?.id;
          if (targetId) {
            workingDoc = {
              ...workingDoc,
              layers: workingDoc.layers.map((l) =>
                l.id === targetId ? { ...l, fx: found.fx } : l
              ),
            };
            logs.push(`Áp hiệu ứng ${found.label}`);
          }
        }
      } else if (act.type === "generate_image" && act.imagePrompt) {
        setStatusMsg("✨ AI Nano Banana đang vẽ hình ảnh theo mô tả của bạn...");
        try {
          let byokProvider: "auto" | "gemini" | "openai" | "huggingface" = "auto";
          let byokKey = "";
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
                byokProvider = p.provider;
                byokKey = key;
              }
            }
          } catch {
            // ignore
          }
          const res = await fetch("/api/design-ai/vision", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              task: "text-to-image",
              prompt: act.imagePrompt,
              aspectRatio: act.aspectRatio || "16:9",
              byokProvider,
              byokKey,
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
            const tmp = new Image();
            await new Promise<void>((resolve) => {
              tmp.onload = () => resolve();
              tmp.onerror = () => resolve();
              tmp.src = data.imageDataUrl!;
            });
            const iw = tmp.naturalWidth || 1024;
            const ih = tmp.naturalHeight || 1024;
            const scale = Math.min(
              (workingDoc.width * 0.78) / iw,
              (workingDoc.height * 0.78) / ih,
              1
            );
            const w = Math.round(iw * scale);
            const h = Math.round(ih * scale);
            const imgLayer: ImageLayer = {
              id: createLayerId("aigen"),
              kind: "image",
              name: `AI Ảnh: ${(act.layerName || "Ảnh AI").slice(0, 22)}`,
              visible: true,
              locked: false,
              x: Math.round((workingDoc.width - w) / 2),
              y: Math.round((workingDoc.height - h) / 2),
              w,
              h,
              rotation: 0,
              opacity: 1,
              blendMode: "source-over",
              src: data.imageDataUrl,
              brightness: 100,
              contrast: 100,
              saturation: 100,
              hue: 0,
              blur: 0,
              lut: "none",
              borderRadius: 16,
              flipX: false,
              flipY: false,
            };
            workingDoc = { ...workingDoc, layers: [...workingDoc.layers, imgLayer] };
            logs.push(
              `Đã tạo ảnh AI (${data.usedModel || "Nano Banana"}) và thêm làm Image Layer!`
            );
          } else {
            logs.push(data.error || "Không tạo được ảnh AI — vui lòng kiểm tra API Key BYOK.");
          }
        } catch {
          logs.push("Lỗi kết nối khi gọi AI tạo ảnh.");
        }
      } else if (act.type === "add_shape") {
        const shp: ShapeLayer = {
          id: createLayerId("aishp"),
          kind: "shape",
          name: `AI Shape (${act.shape ?? "star"})`,
          visible: true,
          locked: false,
          x: Math.round((act.xRatio ?? 0.72) * workingDoc.width),
          y: Math.round((act.yRatio ?? 0.1) * workingDoc.height),
          w: Math.round((act.wRatio ?? 0.16) * workingDoc.width),
          h: Math.round((act.hRatio ?? 0.22) * workingDoc.height),
          rotation: 0,
          opacity: 1,
          blendMode: "source-over",
          shape: act.shape ?? "star",
          fill: act.fill || "#facc15",
          strokeColor: "#ffffff",
          strokeWidth: 2,
          dashed: false,
          borderRadius: 14,
          shadowBlur: 12,
        };
        workingDoc = { ...workingDoc, layers: [...workingDoc.layers, shp] };
        logs.push(`Thêm khối Vector ${shp.shape}`);
      } else if (act.type === "remove_bg") {
        const targetImg =
          (selectedLayer?.kind === "image" ? selectedLayer : null) ??
          workingDoc.layers.find((l): l is ImageLayer => l.kind === "image") ??
          null;
        if (targetImg) {
          const res = await removeBackgroundOneClick(targetImg.src);
          if (res.ok && res.dataUrl) {
            workingDoc = {
              ...workingDoc,
              layers: workingDoc.layers.map((l) =>
                l.id === targetImg.id && l.kind === "image"
                  ? { ...l, src: res.dataUrl! }
                  : l
              ),
            };
            logs.push("AI Tách nền PNG 1 chạm");
          }
        }
      }
    }

    commitDoc(() => workingDoc, `AI Copilot JSON (${actions.length} lệnh)`);
    return logs;
  };

  const handleApplyCropSelection = () => {
    if (!selectionRect || selectionRect.w < 30 || selectionRect.h < 30) return;
    const { x, y, w, h } = selectionRect;
    commitDoc(
      (prev) => ({
        ...prev,
        width: Math.round(w),
        height: Math.round(h),
        layers: prev.layers.map((l) => {
          if (l.kind === "path") {
            return {
              ...l,
              x: l.x - x,
              y: l.y - y,
              points: l.points.map((p) => ({ x: p.x - x, y: p.y - y })),
            };
          }
          return { ...l, x: l.x - x, y: l.y - y };
        }),
      }),
      `Cắt trang Crop (${Math.round(w)}×${Math.round(h)})`
    );
    setSelectionRect(null);
    setActiveTool("select");
    setStatusMsg(`Đã cắt khung thiết kế về ${Math.round(w)} × ${Math.round(h)} px!`);
  };

  const handleAlignSelected = (
    dir: "left" | "hcenter" | "right" | "top" | "vcenter" | "bottom"
  ) => {
    if (!selectedLayer) return;
    const patch: Partial<StudioLayer> = {};
    if (dir === "left") patch.x = 24;
    if (dir === "hcenter") patch.x = Math.round((doc.width - selectedLayer.w) / 2);
    if (dir === "right") patch.x = Math.round(doc.width - selectedLayer.w - 24);
    if (dir === "top") patch.y = 24;
    if (dir === "vcenter") patch.y = Math.round((doc.height - selectedLayer.h) / 2);
    if (dir === "bottom") patch.y = Math.round(doc.height - selectedLayer.h - 24);
    updateSelectedLayer(patch, true, "Căn gióng đối tượng (Ai)");
  };

  const handleRunAction = (
    actionId:
      | "auto-studio"
      | "bw-art"
      | "watermark-d10"
      | "frame-border"
      | "reset-image"
  ) => {
    if (actionId === "auto-studio") {
      if (selectedLayer?.kind === "image") {
        updateSelectedLayer(
          {
            brightness: 110,
            contrast: 112,
            saturation: 114,
            lut: "studio-bright",
          } as Partial<ImageLayer>,
          true,
          "Action: Cân sáng Studio"
        );
        setStatusMsg("Đã chạy Action: Cân sáng & Sắc nét Studio!");
      } else {
        setStatusMsg("Hãy chọn 1 lớp Ảnh để chạy Action Cân sáng Studio.");
      }
    } else if (actionId === "bw-art") {
      if (selectedLayer?.kind === "image") {
        updateSelectedLayer(
          { lut: "bw-contrast", vignette: 35 } as Partial<ImageLayer>,
          true,
          "Action: Đen trắng nghệ thuật"
        );
      } else {
        setStatusMsg("Hãy chọn 1 lớp Ảnh để chuyển Đen Trắng Nghệ Thuật.");
      }
    } else if (actionId === "reset-image") {
      if (selectedLayer?.kind === "image") {
        updateSelectedLayer(
          {
            brightness: 100,
            contrast: 100,
            saturation: 100,
            hue: 0,
            blur: 0,
            vignette: 0,
            invert: false,
            lut: "none",
          } as Partial<ImageLayer>,
          true,
          "Action: Khôi phục ảnh gốc"
        );
      }
    } else if (actionId === "frame-border") {
      const borderLayer: ShapeLayer = {
        id: createLayerId("frm"),
        kind: "shape",
        name: "Khung viền bìa (Action)",
        visible: true,
        locked: false,
        x: 28,
        y: 28,
        w: doc.width - 56,
        h: doc.height - 56,
        rotation: 0,
        opacity: 0.9,
        blendMode: "source-over",
        shape: "rect",
        fill: "transparent",
        strokeColor: "#facc15",
        strokeWidth: 5,
        dashed: false,
        borderRadius: 18,
        shadowBlur: 0,
      };
      commitDoc(
        (prev) => ({ ...prev, layers: [...prev.layers, borderLayer] }),
        "Action: Đóng khung viền bìa"
      );
      setSelectedId(borderLayer.id);
    } else if (actionId === "watermark-d10") {
      const wm: TextLayer = {
        id: createLayerId("wm"),
        kind: "text",
        name: "Dấu bản quyền Điểm 10⁺",
        visible: true,
        locked: false,
        x: doc.width - 290,
        y: 26,
        w: 260,
        h: 48,
        rotation: 0,
        opacity: 0.95,
        blendMode: "source-over",
        text: "ĐIỂM 10⁺ ONLINE",
        fontSize: 20,
        fontFamily: FONT_FAMILIES[0],
        bold: true,
        italic: false,
        color: "#ffffff",
        align: "center",
        strokeColor: "transparent",
        strokeWidth: 0,
        shadowColor: "rgba(0,0,0,0.45)",
        shadowBlur: 8,
        bgColor: "#dc2626",
        padding: 10,
        borderRadius: 10,
      };
      commitDoc(
        (prev) => ({ ...prev, layers: [...prev.layers, wm] }),
        "Action: Đóng dấu Điểm 10⁺"
      );
      setSelectedId(wm.id);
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
      setStatusMsg("Đã gửi thiết kế sang chế độ Photosop Pro dự phòng!");
    }, "image/png");
  };

  const handleOpenFileInBackupPro = async (file: File) => {
    const iframe = photopeaIframeRef.current;
    if (!iframe?.contentWindow) return;
    try {
      const buf = await file.arrayBuffer();
      iframe.contentWindow.postMessage(buf, "*");
      setStatusMsg(`Đã mở "${file.name}" trong Photosop Pro (dự phòng)!`);
    } catch {
      setStatusMsg("Không đọc được tệp này — vui lòng thử lại.");
    }
  };

  // ==================== TƯƠNG TÁC TRÊN ARTBOARD ====================
  const clientToDocPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: Math.round((clientX - rect.left) / zoom),
      y: Math.round((clientY - rect.top) / zoom),
    };
  };

  const handleArtboardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = clientToDocPoint(e.clientX, e.clientY);

    if (activeTool === "zoom") {
      e.preventDefault();
      setZoom((z) =>
        e.altKey
          ? Math.max(0.2, +(z - 0.15).toFixed(2))
          : Math.min(2.5, +(z + 0.15).toFixed(2))
      );
      return;
    }

    if (activeTool === "wand") {
      e.preventDefault();
      // Tìm lớp ảnh đang chọn hoặc lớp ảnh trên cùng chứa điểm bấm
      const targetImg =
        selectedLayer?.kind === "image"
          ? selectedLayer
          : ([...doc.layers]
              .reverse()
              .find(
                (l): l is ImageLayer =>
                  l.kind === "image" &&
                  l.visible &&
                  pt.x >= l.x &&
                  pt.x <= l.x + l.w &&
                  pt.y >= l.y &&
                  pt.y <= l.y + l.h
              ) ?? null);
      if (!targetImg) {
        setStatusMsg(
          "Magic Wand (W): Hãy chọn hoặc bấm trực tiếp lên 1 lớp Ảnh để xóa vùng cùng màu!"
        );
        return;
      }
      const normX = (pt.x - targetImg.x) / Math.max(1, targetImg.w);
      const normY = (pt.y - targetImg.y) / Math.max(1, targetImg.h);
      if (normX < 0 || normX > 1 || normY < 0 || normY > 1) {
        setStatusMsg("Hãy bấm vào bên trong khung lớp ảnh đang chọn.");
        return;
      }
      setSelectedId(targetImg.id);
      void magicWandErase(
        targetImg.src,
        normX,
        normY,
        wandTolerance,
        wandContiguous
      ).then((res) => {
        if (res.ok && res.dataUrl) {
          commitDoc(
            (prev) => ({
              ...prev,
              layers: prev.layers.map((l) =>
                l.id === targetImg.id && l.kind === "image"
                  ? { ...l, src: res.dataUrl! }
                  : l
              ),
            }),
            `Magic Wand xóa vùng màu (dung sai ${wandTolerance})`
          );
        }
        setStatusMsg(res.message);
      });
      return;
    }

    if (activeTool === "bucket") {
      e.preventDefault();
      const targetImg =
        selectedLayer?.kind === "image" &&
        pt.x >= selectedLayer.x &&
        pt.x <= selectedLayer.x + selectedLayer.w &&
        pt.y >= selectedLayer.y &&
        pt.y <= selectedLayer.y + selectedLayer.h
          ? selectedLayer
          : null;
      if (targetImg) {
        const normX = (pt.x - targetImg.x) / Math.max(1, targetImg.w);
        const normY = (pt.y - targetImg.y) / Math.max(1, targetImg.h);
        void paintBucketFill(
          targetImg.src,
          normX,
          normY,
          fgColor,
          wandTolerance
        ).then((res) => {
          if (res.ok && res.dataUrl) {
            commitDoc(
              (prev) => ({
                ...prev,
                layers: prev.layers.map((l) =>
                  l.id === targetImg.id && l.kind === "image"
                    ? { ...l, src: res.dataUrl! }
                    : l
                ),
              }),
              `Paint Bucket tô màu ${fgColor.toUpperCase()}`
            );
          }
          setStatusMsg(res.message);
        });
      } else if (selectedLayer?.kind === "shape") {
        updateSelectedLayer(
          { fill: fgColor, gradientTo: undefined } as Partial<ShapeLayer>,
          true,
          `Tô màu hình ${fgColor.toUpperCase()}`
        );
        setStatusMsg(`Paint Bucket: Đã tô lớp "${selectedLayer.name}" bằng màu ${fgColor.toUpperCase()}!`);
      } else {
        commitDoc(
          (prev) => ({
            ...prev,
            background: fgColor,
            backgroundGradientTo: undefined,
          }),
          `Đổ màu nền ${fgColor.toUpperCase()}`
        );
        setStatusMsg(`Paint Bucket: Đã đổ màu nền trang bằng ${fgColor.toUpperCase()}!`);
      }
      return;
    }

    if (activeTool === "gradient") {
      e.preventDefault();
      setGradientLine({ x1: pt.x, y1: pt.y, x2: pt.x, y2: pt.y });
      dragRef.current = {
        mode: "gradient",
        startClientX: e.clientX,
        startClientY: e.clientY,
        startDocX: pt.x,
        startDocY: pt.y,
        origX: pt.x,
        origY: pt.y,
        origW: 0,
        origH: 0,
        origRot: 0,
      };
      return;
    }

    if (activeTool === "eyedropper") {
      e.preventDefault();
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext("2d");
      if (ctx) {
        const px = Math.max(0, Math.min(doc.width - 1, pt.x));
        const py = Math.max(0, Math.min(doc.height - 1, pt.y));
        const d = ctx.getImageData(px, py, 1, 1).data;
        const hex = rgbToHex(d[0] ?? 0, d[1] ?? 0, d[2] ?? 0);
        setFgColor(hex);
        setStatusMsg(`Đã hút màu ${hex.toUpperCase()} tại (${px}, ${py}) vào ô Foreground!`);
      }
      return;
    }

    if (activeTool === "pen") {
      e.preventDefault();
      setPenPoints((prev) => [...prev, pt]);
      setStatusMsg(
        `Pen Tool (Ai): Đã đặt ${penPoints.length + 1} điểm neo — bấm Đóng hình hoặc Enter để hoàn tất`
      );
      return;
    }

    if (activeTool === "marquee" || activeTool === "crop") {
      e.preventDefault();
      setSelectionRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
      dragRef.current = {
        mode: "marquee",
        startClientX: e.clientX,
        startClientY: e.clientY,
        startDocX: pt.x,
        startDocY: pt.y,
        origX: pt.x,
        origY: pt.y,
        origW: 0,
        origH: 0,
        origRot: 0,
      };
      return;
    }

    if (activeTool === "brush" || activeTool === "eraser") {
      e.preventDefault();
      const isEraser = activeTool === "eraser";
      const newPath: PathLayer = {
        id: createLayerId(isEraser ? "ers" : "br"),
        kind: "path",
        name: isEraser ? "Nét tẩy" : "Nét cọ vẽ",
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
        strokeColor: isEraser ? "#000000" : fgColor,
        strokeWidth: brushSize,
        isEraser,
        hardness: isEraser ? 100 : brushHardness,
      };
      commitDoc(
        (prev) => ({ ...prev, layers: [...prev.layers, newPath] }),
        isEraser ? "Tẩy nét" : "Vẽ cọ tự do"
      );
      setSelectedId(newPath.id);
      dragRef.current = {
        mode: "brush",
        layerId: newPath.id,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startDocX: pt.x,
        startDocY: pt.y,
        origX: pt.x,
        origY: pt.y,
        origW: 1,
        origH: 1,
        origRot: 0,
        brushPoints: [pt],
      };
      return;
    }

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

    dragRef.current = {
      mode,
      layerId: layer.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startDocX: 0,
      startDocY: 0,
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

      if (drag.mode === "gradient") {
        const pt = clientToDocPoint(e.clientX, e.clientY);
        setGradientLine({
          x1: drag.startDocX,
          y1: drag.startDocY,
          x2: pt.x,
          y2: pt.y,
        });
        return;
      }

      if (drag.mode === "marquee") {
        const pt = clientToDocPoint(e.clientX, e.clientY);
        const x = Math.max(0, Math.min(drag.startDocX, pt.x));
        const y = Math.max(0, Math.min(drag.startDocY, pt.y));
        const w = Math.min(doc.width - x, Math.abs(pt.x - drag.startDocX));
        const h = Math.min(doc.height - y, Math.abs(pt.y - drag.startDocY));
        setSelectionRect({ x, y, w, h });
        return;
      }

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
        updateCurrentDocSilent((prev) => ({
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
        const cx = (doc.width - drag.origW) / 2;
        const cy = (doc.height - drag.origH) / 2;
        if (Math.abs(nextX - cx) < 10) nextX = Math.round(cx);
        if (Math.abs(nextY - cy) < 10) nextY = Math.round(cy);

        updateCurrentDocSilent((prev) => ({
          ...prev,
          layers: prev.layers.map((l) =>
            l.id === drag.layerId ? { ...l, x: nextX, y: nextY } : l
          ),
        }));
      } else if (drag.mode === "resize-se" && drag.layerId) {
        updateCurrentDocSilent((prev) => ({
          ...prev,
          layers: prev.layers.map((l) =>
            l.id === drag.layerId
              ? {
                  ...l,
                  w: Math.max(20, Math.round(drag.origW + dx)),
                  h: Math.max(20, Math.round(drag.origH + dy)),
                }
              : l
          ),
        }));
      } else if (drag.mode === "rotate" && drag.layerId) {
        updateCurrentDocSilent((prev) => ({
          ...prev,
          layers: prev.layers.map((l) =>
            l.id === drag.layerId
              ? { ...l, rotation: Math.round(drag.origRot + dx * 0.7) % 360 }
              : l
          ),
        }));
      }
    };

    const onUp = () => {
      if (dragRef.current?.mode === "gradient" && gradientLine) {
        const dxG = gradientLine.x2 - gradientLine.x1;
        const dyG = gradientLine.y2 - gradientLine.y1;
        const angle = Math.round((Math.atan2(dyG, dxG) * 180) / Math.PI);
        if (gradientTarget === "background") {
          commitDoc(
            (prev) => ({
              ...prev,
              background: fgColor,
              backgroundGradientTo: bgColor,
            }),
            `Đổ Gradient nền (${fgColor} → ${bgColor})`
          );
          setStatusMsg(`Gradient Tool (G): Đã đổ dải màu nền ${fgColor} → ${bgColor}!`);
        } else {
          const gradLayer: ShapeLayer = {
            id: createLayerId("grd"),
            kind: "shape",
            name: `Lớp Gradient (${angle}°)`,
            visible: true,
            locked: false,
            x: 0,
            y: 0,
            w: doc.width,
            h: doc.height,
            rotation: 0,
            opacity: 0.9,
            blendMode: "source-over",
            shape: "rect",
            fill: fgColor,
            gradientTo: bgColor,
            gradientAngle: angle,
            strokeColor: "transparent",
            strokeWidth: 0,
            dashed: false,
            borderRadius: 0,
            shadowBlur: 0,
          };
          commitDoc(
            (prev) => ({ ...prev, layers: [...prev.layers, gradLayer] }),
            `Tạo lớp Gradient (${angle}°)`
          );
          setSelectedId(gradLayer.id);
          setStatusMsg(`Gradient Tool (G): Đã tạo lớp Gradient góc ${angle}°!`);
        }
        setGradientLine(null);
      } else if (
        dragRef.current &&
        (dragRef.current.mode === "move" ||
          dragRef.current.mode === "resize-se" ||
          dragRef.current.mode === "rotate")
      ) {
        const lbl =
          dragRef.current.mode === "move"
            ? "Di chuyển lớp"
            : dragRef.current.mode === "resize-se"
              ? "Đổi kích thước lớp"
              : "Xoay lớp";
        setTabs((prev) =>
          prev.map((t) =>
            t.id === activeTab.id
              ? {
                  ...t,
                  history: [...t.history.slice(-29), { label: lbl, doc: t.doc }],
                  future: [],
                }
              : t
          )
        );
      }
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
    }, dir === "up" ? "Đưa lớp lên trên" : "Đưa lớp xuống dưới");
  };

  // Vạch thước đo Rulers (Photoshop / Photopea)
  const rulerTicksX = Array.from(
    { length: Math.ceil(doc.width / 100) + 1 },
    (_, i) => i * 100
  );
  const rulerTicksY = Array.from(
    { length: Math.ceil(doc.height / 100) + 1 },
    (_, i) => i * 100
  );

  return (
    <div className="h-[100dvh] w-screen overflow-hidden bg-[#1e1e1e] text-[#e5e7eb] flex flex-col select-none font-sans">
      {/* ==================== HÀNG 1: MENU BAR CHUẨN ADOBE PHOTOSHOP CS6 + PHOTOPEA + AI ==================== */}
      <header className="h-9 bg-[#2b2b2e] border-b border-[#18181a] px-2.5 flex items-center justify-between gap-2 shrink-0 z-40 text-xs">
        <div className="flex items-center gap-1 min-w-0">
          <Link
            href="/apps-new"
            className="w-7 h-7 rounded hover:bg-white/10 text-gray-300 hover:text-white flex items-center justify-center shrink-0"
            title="Quay lại Kho Ứng Dụng Điểm 10⁺"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>

          <div className="flex items-center gap-1.5 mr-2 shrink-0">
            <span className="w-6 h-6 rounded bg-gradient-to-br from-[#0f766e] via-[#0d9488] to-[#0284c7] border border-teal-300/60 text-white font-black text-xs flex items-center justify-center shadow">
              S
            </span>
            <span className="font-extrabold text-xs tracking-tight text-white">
              huy-Photosop
            </span>
          </div>

          {/* 9 MENU THẢ XUỐNG CHO DESIGN 26 PRO (VECTOR / BỐ CỤC / BÌA SÁCH) */}
          {isDesign26 && (
            <nav className="hidden md:flex items-center gap-0.5 relative">
              {(
                [
                  { key: "file", label: "File" },
                  { key: "edit", label: "Edit" },
                  { key: "image", label: "Image" },
                  { key: "layer", label: "Layer" },
                  { key: "select", label: "Select" },
                  { key: "filter", label: "Filter" },
                  { key: "vector", label: "Vector (Ai)" },
                  { key: "view", label: "View" },
                  { key: "window", label: "Window" },
                ] as const
              ).map((m) => (
                <div
                  key={m.key}
                  className="relative"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setOpenMenu(openMenu === m.key ? null : m.key)
                    }
                    className={
                      "px-2 py-1 rounded text-[11px] font-medium transition cursor-pointer " +
                      (openMenu === m.key
                        ? "bg-[#31a8ff] text-[#001e36] font-bold"
                        : m.key === "vector"
                          ? "text-amber-300 hover:bg-white/10"
                          : "text-gray-200 hover:bg-white/10")
                    }
                  >
                    {m.label}
                  </button>

                  {openMenu === m.key && (
                    <div className="absolute left-0 top-8 w-56 rounded-lg bg-[#252526] border border-[#454545] shadow-2xl py-1 text-[11px] text-gray-200 z-50">
                      {m.key === "file" && (
                        <>
                          <MenuBtn
                            label="Dự án mới (Tùy chỉnh W×H)..."
                            shortcut="Ctrl+N"
                            onClick={() => {
                              setOpenMenu(null);
                              setShowNewDocModal(true);
                            }}
                          />
                          <MenuBtn
                            label="Kho mẫu Bìa sách / Poster..."
                            onClick={() => {
                              setOpenMenu(null);
                              setShowTemplatesModal(true);
                            }}
                          />
                          <MenuBtn
                            label="Mở tệp .PSD / .AI / .PDF / .SVG..."
                            shortcut="Ctrl+O"
                            onClick={() => {
                              setOpenMenu(null);
                              designFileInputRef.current?.click();
                            }}
                          />
                          <MenuBtn
                            label="Chèn ảnh làm Layer mới..."
                            onClick={() => {
                              setOpenMenu(null);
                              imgInputRef.current?.click();
                            }}
                          />
                          <MenuBtn
                            label="Mở dự án .huyps.json..."
                            onClick={() => {
                              setOpenMenu(null);
                              projectInputRef.current?.click();
                            }}
                          />
                          <div className="my-1 border-t border-[#3c3c3c]" />
                          <MenuBtn
                            label="✨ Xuất hàng loạt từ CSV/Excel → .ZIP (Batch AI)..."
                            onClick={() => {
                              setOpenMenu(null);
                              setShowBatchModal(true);
                            }}
                          />
                          <MenuBtn
                            label="Lưu tệp .PSD (Nhiều Layer thật)"
                            onClick={() => {
                              setOpenMenu(null);
                              void handleExportPsd();
                            }}
                          />
                          <MenuBtn
                            label="Save for Web — PNG trong suốt"
                            onClick={() => {
                              setOpenMenu(null);
                              void exportStudioFile(doc, "png");
                            }}
                          />
                          <MenuBtn
                            label="Save for Web — JPG tối ưu"
                            onClick={() => {
                              setOpenMenu(null);
                              void exportStudioFile(doc, "jpg");
                            }}
                          />
                          <MenuBtn
                            label="Xuất Vector SVG (Illustrator)"
                            onClick={() => {
                              setOpenMenu(null);
                              void exportStudioFile(doc, "svg");
                            }}
                          />
                          <MenuBtn
                            label="Xuất PDF In ấn (A4/HD)"
                            onClick={() => {
                              setOpenMenu(null);
                              void exportStudioFile(doc, "pdf");
                            }}
                          />
                          <MenuBtn
                            label="Lưu dự án .huyps.json"
                            shortcut="Ctrl+S"
                            onClick={() => {
                              setOpenMenu(null);
                              void exportStudioFile(doc, "json");
                            }}
                          />
                        </>
                      )}

                      {m.key === "edit" && (
                        <>
                          <MenuBtn
                            label="Hoàn tác (Undo)"
                            shortcut="Ctrl+Z"
                            onClick={() => {
                              setOpenMenu(null);
                              handleUndo();
                            }}
                          />
                          <MenuBtn
                            label="Làm lại (Redo)"
                            shortcut="Ctrl+Y"
                            onClick={() => {
                              setOpenMenu(null);
                              handleRedo();
                            }}
                          />
                          <MenuBtn
                            label="Nhân bản lớp đang chọn"
                            shortcut="Ctrl+D"
                            onClick={() => {
                              setOpenMenu(null);
                              if (!selectedLayer) return;
                              const cloned: StudioLayer = {
                                ...selectedLayer,
                                id: createLayerId("copy"),
                                name: `${selectedLayer.name} (sao)`,
                                x: selectedLayer.x + 24,
                                y: selectedLayer.y + 24,
                              };
                              commitDoc(
                                (p) => ({ ...p, layers: [...p.layers, cloned] }),
                                `Nhân bản ${selectedLayer.name}`
                              );
                              setSelectedId(cloned.id);
                            }}
                          />
                          <MenuBtn
                            label="Xoay lớp +90°"
                            onClick={() => {
                              setOpenMenu(null);
                              if (selectedLayer) {
                                updateSelectedLayer(
                                  { rotation: (selectedLayer.rotation + 90) % 360 },
                                  true,
                                  "Xoay lớp 90°"
                                );
                              }
                            }}
                          />
                        </>
                      )}

                      {m.key === "image" && (
                        <>
                          <MenuBtn
                            label="✨ AI Tách nền (Người & Vạn vật • Khử viền tóc)"
                            onClick={() => {
                              setOpenMenu(null);
                              void handleAiRemoveBg("auto");
                            }}
                          />
                          <MenuBtn
                            label="✨ Tách nền Vạn vật / Sản phẩm / Logo (0đ)"
                            onClick={() => {
                              setOpenMenu(null);
                              void handleAiRemoveBg("object");
                            }}
                          />
                          <MenuBtn
                            label="✨ Tách nền Siêu nét WebGPU (RMBG-1.4)"
                            onClick={() => {
                              setOpenMenu(null);
                              void handleAiRemoveBg("rmbg-pro");
                            }}
                          />
                          <MenuBtn
                            label="✨ Bung ảnh phẳng thành đa lớp (OCR Text Layer)"
                            onClick={() => {
                              setOpenMenu(null);
                              void handleDecomposeDesignImage();
                            }}
                          />
                          <MenuBtn
                            label="Cân sáng & Sắc nét Studio"
                            onClick={() => {
                              setOpenMenu(null);
                              handleRunAction("auto-studio");
                            }}
                          />
                          <MenuBtn
                            label="Đen trắng Tương phản (B&W)"
                            onClick={() => {
                              setOpenMenu(null);
                              handleRunAction("bw-art");
                            }}
                          />
                          <MenuBtn
                            label="Xoay chiều ngang/dọc Artboard"
                            onClick={() => {
                              setOpenMenu(null);
                              commitDoc(
                                (p) => ({ ...p, width: p.height, height: p.width }),
                                "Đảo chiều ngang/dọc trang"
                              );
                            }}
                          />
                        </>
                      )}

                      {m.key === "layer" && (
                        <>
                          <MenuBtn
                            label="Thêm lớp Chữ nghệ thuật"
                            onClick={() => {
                              setOpenMenu(null);
                              addTextLayer();
                            }}
                          />
                          <MenuBtn
                            label="Thêm lớp Hình chữ nhật"
                            onClick={() => {
                              setOpenMenu(null);
                              addShapeLayer("rect");
                            }}
                          />
                          <MenuBtn
                            label="Đóng khung viền bìa tự động"
                            onClick={() => {
                              setOpenMenu(null);
                              handleRunAction("frame-border");
                            }}
                          />
                          <MenuBtn
                            label="Đóng dấu ĐIỂM 10⁺ ONLINE"
                            onClick={() => {
                              setOpenMenu(null);
                              handleRunAction("watermark-d10");
                            }}
                          />
                          <div className="my-1 border-t border-[#3c3c3c]" />
                          <MenuBtn
                            label="Nhân bản lưới 2×2 (Ai Repeat Grid)"
                            onClick={() => {
                              setOpenMenu(null);
                              handleRepeatGrid();
                            }}
                          />
                          <MenuBtn
                            label="Gộp phẳng tất cả lớp (Flatten Image)"
                            onClick={() => {
                              setOpenMenu(null);
                              void handleFlattenDoc();
                            }}
                          />
                        </>
                      )}

                      {m.key === "select" && (
                        <>
                          <MenuBtn
                            label="Vẽ vùng chọn Marquee"
                            shortcut="M"
                            onClick={() => {
                              setOpenMenu(null);
                              setActiveTool("marquee");
                            }}
                          />
                          <MenuBtn
                            label="Cắt khung Crop"
                            shortcut="C"
                            onClick={() => {
                              setOpenMenu(null);
                              setActiveTool("crop");
                            }}
                          />
                          <MenuBtn
                            label="Bỏ vùng chọn"
                            shortcut="Esc"
                            onClick={() => {
                              setOpenMenu(null);
                              setSelectionRect(null);
                              setSelectedId(null);
                            }}
                          />
                        </>
                      )}

                      {m.key === "filter" && (
                        <>
                          <MenuBtn
                            label="Làm sắc nét HD (Unsharp Mask)"
                            onClick={() => {
                              setOpenMenu(null);
                              void handleSharpenImage();
                            }}
                          />
                          <MenuBtn
                            label="Gaussian Blur nhẹ (3px)"
                            onClick={() => {
                              setOpenMenu(null);
                              if (selectedLayer?.kind === "image") {
                                updateSelectedLayer(
                                  { blur: 3 } as Partial<ImageLayer>,
                                  true,
                                  "Filter: Gaussian Blur"
                                );
                              }
                            }}
                          />
                          <MenuBtn
                            label="LUT Điện ảnh (Cinema Teal)"
                            onClick={() => {
                              setOpenMenu(null);
                              if (selectedLayer?.kind === "image") {
                                updateSelectedLayer(
                                  { lut: "cinema-teal" } as Partial<ImageLayer>,
                                  true,
                                  "Filter: Cinema Teal"
                                );
                              }
                            }}
                          />
                          <MenuBtn
                            label="LUT Duotone Điểm 10⁺"
                            onClick={() => {
                              setOpenMenu(null);
                              if (selectedLayer?.kind === "image") {
                                updateSelectedLayer(
                                  { lut: "duotone-d10" } as Partial<ImageLayer>,
                                  true,
                                  "Filter: Duotone 10+"
                                );
                              }
                            }}
                          />
                          <MenuBtn
                            label="HDR Toning Sắc nét"
                            onClick={() => {
                              setOpenMenu(null);
                              if (selectedLayer?.kind === "image") {
                                updateSelectedLayer(
                                  { lut: "hdr-pop" } as Partial<ImageLayer>,
                                  true,
                                  "Filter: HDR Toning"
                                );
                              }
                            }}
                          />
                          <MenuBtn
                            label="Khôi phục ảnh gốc"
                            onClick={() => {
                              setOpenMenu(null);
                              handleRunAction("reset-image");
                            }}
                          />
                        </>
                      )}

                      {m.key === "vector" && (
                        <>
                          <MenuBtn
                            label="Bút vẽ Vector Bezier (Pen Tool)"
                            shortcut="P"
                            onClick={() => {
                              setOpenMenu(null);
                              setActiveTool("pen");
                            }}
                          />
                          <MenuBtn
                            label="Mở Kho Biểu tượng (Symbols)"
                            onClick={() => {
                              setOpenMenu(null);
                              setTopPanelTab("ai-vector");
                            }}
                          />
                          <MenuBtn
                            label="Tạo Biểu đồ Vector (Charts)"
                            onClick={() => {
                              setOpenMenu(null);
                              setTopPanelTab("ai-vector");
                            }}
                          />
                          <MenuBtn
                            label="Xuất tệp SVG Vector chuẩn Ai"
                            onClick={() => {
                              setOpenMenu(null);
                              void exportStudioFile(doc, "svg");
                            }}
                          />
                        </>
                      )}

                      {m.key === "view" && (
                        <>
                          <MenuBtn
                            label="Vừa khít khung nhìn"
                            shortcut="Ctrl+0"
                            onClick={() => {
                              setOpenMenu(null);
                              fitZoomToViewport();
                            }}
                          />
                          <MenuBtn
                            label={showRulers ? "✓ Ẩn thước đo (Rulers)" : "Hiện thước đo (Rulers)"}
                            onClick={() => {
                              setOpenMenu(null);
                              setShowRulers((v) => !v);
                            }}
                          />
                          <MenuBtn
                            label={showGrid ? "✓ Ẩn lưới căn lề (Grid)" : "Hiện lưới căn lề (Grid)"}
                            onClick={() => {
                              setOpenMenu(null);
                              setShowGrid((v) => !v);
                            }}
                          />
                        </>
                      )}

                      {m.key === "window" && (
                        <>
                          <MenuBtn
                            label="Workspace: Essentials (Ps + Ai)"
                            onClick={() => {
                              setOpenMenu(null);
                              setTopPanelTab("properties");
                              setBottomPanelTab("layers");
                            }}
                          />
                          <MenuBtn
                            label="Workspace: Vector & Print (Ai)"
                            onClick={() => {
                              setOpenMenu(null);
                              setTopPanelTab("ai-vector");
                              setBottomPanelTab("layers");
                            }}
                          />
                          <MenuBtn
                            label="Workspace: Lịch sử thao tác (History)"
                            onClick={() => {
                              setOpenMenu(null);
                              setBottomPanelTab("history");
                            }}
                          />
                          <MenuBtn
                            label="Chuyển sang Photosop Pro (.PSD / .AI)"
                            onClick={() => {
                              setOpenMenu(null);
                              setStudioMode("photopea");
                            }}
                          />
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </nav>
          )}
        </div>

        {/* Phải Menu Bar: 3 chế độ (Photosop 26 pro mặc định chuẩn PS CS6/Photopea · Photosop Pro dự phòng · Design 26 Pro bố cục) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-[#1b1b1d] p-0.5 rounded-md border border-[#3c3c3c] gap-0.5">
            <button
              type="button"
              onClick={() => setStudioMode("ps26")}
              className={
                "px-2.5 py-0.5 rounded text-[11px] font-extrabold transition cursor-pointer " +
                (studioMode === "ps26"
                  ? "bg-gradient-to-r from-teal-400 to-sky-400 text-slate-950 shadow-xs"
                  : "text-teal-200/80 hover:text-white")
              }
              title="Photosop 26 pro — Biên tập ảnh Raster chuẩn Photoshop CS6 & Photopea 100% tự viết, 0% quảng cáo"
            >
              Photosop 26 pro
            </button>
            <button
              type="button"
              onClick={() => setStudioMode("photopea")}
              className={
                "px-2 py-0.5 rounded text-[11px] font-bold transition cursor-pointer " +
                (studioMode === "photopea"
                  ? "bg-amber-400 text-slate-950 shadow-xs"
                  : "text-gray-300 hover:text-white")
              }
              title="Photosop Pro (Dự phòng) — Mở file .PSD / .AI quá phức tạp"
            >
              Photosop Pro
            </button>
            <button
              type="button"
              onClick={() => setStudioMode("design")}
              className={
                "px-2 py-0.5 rounded text-[11px] font-bold transition cursor-pointer " +
                (studioMode === "design"
                  ? "bg-[#31a8ff] text-[#001e36] shadow-xs"
                  : "text-gray-300 hover:text-white")
              }
              title="Design 26 Pro — Studio thiết kế Bố cục, Vector, Bìa sách A4, Biểu đồ, AI tách nền (0 quảng cáo)"
            >
              Design 26 Pro
            </button>
          </div>

          {isDesign26 ? (
            <>
              <button
                type="button"
                onClick={() => setShowDesignCopilot((v) => !v)}
                className={
                  "inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-extrabold transition cursor-pointer " +
                  (showDesignCopilot
                    ? "bg-gradient-to-r from-violet-400 to-teal-400 text-slate-950"
                    : "bg-gradient-to-r from-violet-600/85 to-teal-600/85 hover:brightness-110 text-white")
                }
                title="AI Copilot sửa trực tiếp cây JSON của Design 26 Pro (hỗ trợ BYOK)"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Copilot</span>
              </button>
              <button
                type="button"
                disabled={decomposing}
                onClick={() => void handleDecomposeDesignImage()}
                className="hidden xl:inline-flex items-center gap-1 rounded bg-[#38383c] hover:bg-violet-600/40 border border-violet-400/35 disabled:opacity-50 px-2 py-1 text-[11px] font-bold text-violet-200 cursor-pointer"
                title="Bung ảnh phẳng thành Nền sạch + Chủ thể + Text Layer gõ sửa chữ ngay lập tức"
              >
                <Sparkles className="w-3.5 h-3.5 text-violet-300" />
                <span>{decomposing ? "Đang bung..." : "Bung lớp AI"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowBatchModal(true)}
                className="inline-flex items-center gap-1 rounded bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/45 px-2 py-1 text-[11px] font-extrabold text-emerald-200 cursor-pointer"
                title="Data-Driven Batch AI: Nạp CSV/Excel hoặc AI sinh bảng → Xuất hàng loạt ảnh thành tệp .ZIP (0đ)"
              >
                <FolderArchive className="w-3.5 h-3.5 text-emerald-300" />
                <span>Batch CSV/ZIP</span>
              </button>
              <button
                type="button"
                onClick={() => setShowTemplatesModal(true)}
                className="hidden sm:inline-flex items-center gap-1 rounded bg-[#38383c] hover:bg-[#46464b] px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                title="Mở kho mẫu Design 26 Pro"
              >
                <LayoutTemplate className="w-3.5 h-3.5 text-[#31a8ff]" />
                <span>Mẫu</span>
              </button>
              <button
                type="button"
                onClick={() => designFileInputRef.current?.click()}
                className="hidden lg:inline-flex items-center gap-1 rounded bg-[#38383c] hover:bg-[#46464b] px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
                title="Mở tệp .PSD, .AI, .PDF, .SVG, ảnh (Ctrl+O)"
              >
                <FolderOpen className="w-3.5 h-3.5 text-teal-300" />
                <span>Mở tệp</span>
              </button>
              <button
                type="button"
                disabled={exportingPsd}
                onClick={() => void handleExportPsd()}
                className="inline-flex items-center gap-1 rounded bg-teal-600 hover:bg-teal-500 disabled:opacity-60 px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
                title="Xuất tệp .PSD giữ nguyên tất cả Layer độc lập"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exportingPsd ? "Đang lưu..." : "Xuất .PSD"}</span>
              </button>
              <button
                type="button"
                onClick={() => void exportStudioFile(doc, "png")}
                className="inline-flex items-center gap-1 rounded bg-[#0072bc] hover:bg-[#0284c7] px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
                title="Xuất nhanh PNG độ nét cao"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Xuất PNG</span>
              </button>
            </>
          ) : studioMode === "photopea" ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => proFileInputRef.current?.click()}
                className="inline-flex items-center gap-1 rounded bg-[#38383c] hover:bg-[#46464b] px-2 py-1 text-[11px] font-bold text-gray-200 cursor-pointer"
                title="Mở tệp .PSD/.AI phức tạp vào trình dự phòng"
              >
                <FolderOpen className="w-3.5 h-3.5 text-amber-300" />
                <span className="hidden sm:inline">Mở tệp phức tạp</span>
              </button>
              <button
                type="button"
                disabled={!photopeaReady}
                onClick={() => void handleSendCurrentDesignToPhotopea()}
                className="inline-flex items-center gap-1 rounded bg-[#0072bc] hover:bg-[#0284c7] disabled:opacity-50 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                title="Gửi bản thiết kế từ Design 26 Pro sang chế độ dự phòng"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Đẩy Design 26 sang</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setStudioMode("design");
                  setShowBatchModal(true);
                }}
                className="inline-flex items-center gap-1 rounded bg-emerald-600/25 hover:bg-emerald-600/45 border border-emerald-400/40 px-2 py-1 text-[11px] font-bold text-emerald-200 cursor-pointer"
                title="Mở ngay công cụ Batch CSV/Excel → .ZIP trong Design 26 Pro"
              >
                <FolderArchive className="w-3.5 h-3.5 text-emerald-300" />
                <span className="hidden sm:inline">Batch CSV/ZIP</span>
              </button>
              <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-teal-500/15 border border-teal-400/35 px-2.5 py-0.5 text-[10px] font-bold text-teal-300">
                100% Tự viết • 0% Quảng cáo
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Input mở mọi định dạng tệp cho Design 26 Pro (.PSD, .AI, .PDF, .SVG, ảnh, .json) */}
      <input
        ref={designFileInputRef}
        type="file"
        multiple
        accept=".psd,.ai,.pdf,.svg,.json,.huyps.json,.png,.jpg,.jpeg,.webp,.gif,.bmp"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleImportDesignFiles(e.target.files);
          }
          e.target.value = "";
        }}
        className="hidden"
      />

      {/* ==================== HÀNG 2: OPTIONS BAR NGỮ CẢNH CHO DESIGN 26 PRO ==================== */}
      {isDesign26 && (
        <div className="h-9 bg-[#232326] border-b border-[#3c3c3c] px-3 flex items-center justify-between gap-3 text-[11px] shrink-0 overflow-x-auto">
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-extrabold text-teal-300 uppercase tracking-wide">
              {activeTool === "select"
                ? "Move (V)"
                : activeTool === "marquee"
                  ? "Vùng chọn (M)"
                  : activeTool === "wand"
                    ? "Đũa thần Magic Wand (W)"
                    : activeTool === "crop"
                      ? "Cắt Crop (C)"
                      : activeTool === "eyedropper"
                        ? "Hút màu (I)"
                        : activeTool === "brush"
                          ? "Cọ vẽ (B)"
                          : activeTool === "eraser"
                            ? "Tẩy nét (E)"
                            : activeTool === "gradient"
                              ? "Chuyển sắc Gradient (G)"
                              : activeTool === "bucket"
                                ? "Thùng sơn (K)"
                                : activeTool === "pen"
                                  ? "Pen Vector Ai (P)"
                                  : activeTool === "hand"
                                    ? "Bàn tay (H)"
                                    : "Thu phóng (Z)"}
            </span>
            <span className="h-4 w-px bg-[#3c3c3c]" />

            {/* Ngữ cảnh Magic Wand (W) */}
            {activeTool === "wand" && (
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5">
                  <span className="text-gray-300">Dung sai ({wandTolerance}):</span>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={wandTolerance}
                    onChange={(e) => setWandTolerance(Number(e.target.value))}
                    className="w-24 accent-teal-400"
                  />
                </label>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={wandContiguous}
                    onChange={(e) => setWandContiguous(e.target.checked)}
                    className="accent-teal-400"
                  />
                  <span>Liền kề (Contiguous)</span>
                </label>
                <span className="text-gray-400 hidden xl:inline">
                  — Bấm vào vùng màu nền trên ảnh để xóa trong suốt PNG
                </span>
              </div>
            )}

            {/* Ngữ cảnh Paint Bucket (K) */}
            {activeTool === "bucket" && (
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5">
                  <span className="text-gray-300">Màu tô:</span>
                  <input
                    type="color"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value)}
                    className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer"
                  />
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <span className="text-gray-300">Dung sai ({wandTolerance}):</span>
                  <input
                    type="range"
                    min={5}
                    max={95}
                    value={wandTolerance}
                    onChange={(e) => setWandTolerance(Number(e.target.value))}
                    className="w-24 accent-teal-400"
                  />
                </label>
                <span className="text-gray-400 hidden xl:inline">
                  — Bấm lên ảnh để tô vùng màu, hoặc bấm lên nền để đổ màu Artboard
                </span>
              </div>
            )}

            {/* Ngữ cảnh Gradient Tool (G) */}
            {activeTool === "gradient" && (
              <div className="flex items-center gap-2.5">
                <span
                  className="w-16 h-4 rounded border border-white/30 inline-block"
                  style={{
                    background: `linear-gradient(90deg, ${fgColor}, ${bgColor})`,
                  }}
                />
                <div className="flex items-center bg-[#1b1b1d] p-0.5 rounded border border-[#3c3c3c]">
                  <button
                    type="button"
                    onClick={() => setGradientTarget("background")}
                    className={
                      "px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " +
                      (gradientTarget === "background"
                        ? "bg-teal-400 text-slate-950"
                        : "text-gray-300")
                    }
                  >
                    Đổ lên Nền trang
                  </button>
                  <button
                    type="button"
                    onClick={() => setGradientTarget("layer")}
                    className={
                      "px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer " +
                      (gradientTarget === "layer"
                        ? "bg-teal-400 text-slate-950"
                        : "text-gray-300")
                    }
                  >
                    Tạo Lớp Gradient mới
                  </button>
                </div>
                <span className="text-gray-400 hidden lg:inline">
                  — Kéo một đường trên trang để chọn hướng chuyển sắc
                </span>
              </div>
            )}

            {/* Ngữ cảnh Move (V): 6 nút Align chuẩn Illustrator */}
            {activeTool === "select" && (
              <div className="flex items-center gap-1">
                <span className="text-gray-400 mr-1">Căn gióng (Ai):</span>
                {(
                  [
                    { id: "left", ic: <AlignHorizontalJustifyStart className="w-3.5 h-3.5" />, t: "Trái" },
                    { id: "hcenter", ic: <AlignHorizontalJustifyCenter className="w-3.5 h-3.5" />, t: "Giữa ngang" },
                    { id: "right", ic: <AlignHorizontalJustifyEnd className="w-3.5 h-3.5" />, t: "Phải" },
                    { id: "top", ic: <AlignVerticalJustifyStart className="w-3.5 h-3.5" />, t: "Trên" },
                    { id: "vcenter", ic: <AlignVerticalJustifyCenter className="w-3.5 h-3.5" />, t: "Giữa dọc" },
                    { id: "bottom", ic: <AlignVerticalJustifyEnd className="w-3.5 h-3.5" />, t: "Dưới" },
                  ] as const
                ).map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    disabled={!selectedLayer}
                    onClick={() => handleAlignSelected(a.id)}
                    title={a.t}
                    className="p-1 rounded hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                  >
                    {a.ic}
                  </button>
                ))}
              </div>
            )}

            {/* Ngữ cảnh Brush / Eraser */}
            {(activeTool === "brush" || activeTool === "eraser") && (
              <div className="flex items-center gap-3">
                <label className="inline-flex items-center gap-1.5">
                  <span className="text-gray-300">Cỡ nét ({brushSize}px):</span>
                  <input
                    type="range"
                    min={2}
                    max={64}
                    value={brushSize}
                    onChange={(e) => setBrushSize(Number(e.target.value))}
                    className="w-24 accent-[#31a8ff]"
                  />
                </label>
                {activeTool === "brush" && (
                  <>
                    <label className="inline-flex items-center gap-1.5">
                      <span className="text-gray-300">Độ cứng ({brushHardness}%):</span>
                      <input
                        type="range"
                        min={15}
                        max={100}
                        value={brushHardness}
                        onChange={(e) => setBrushHardness(Number(e.target.value))}
                        className="w-20 accent-teal-400"
                      />
                    </label>
                    <label className="inline-flex items-center gap-1.5">
                      <span>Màu cọ:</span>
                      <input
                        type="color"
                        value={fgColor}
                        onChange={(e) => setFgColor(e.target.value)}
                        className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer"
                      />
                    </label>
                  </>
                )}
              </div>
            )}

            {/* Ngữ cảnh Pen Tool Bezier (Illustrator) */}
            {activeTool === "pen" && (
              <div className="flex items-center gap-2">
                <span className="text-amber-300">
                  Điểm neo: <strong>{penPoints.length}</strong> (Click đặt điểm trên trang)
                </span>
                <label className="inline-flex items-center gap-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={penFillEnabled}
                    onChange={(e) => setPenFillEnabled(e.target.checked)}
                    className="accent-[#31a8ff]"
                  />
                  <span>Tô nền khi khép kín</span>
                </label>
                <button
                  type="button"
                  disabled={penPoints.length < 3}
                  onClick={() => finalizePenPath(true)}
                  className="inline-flex items-center gap-1 rounded bg-[#31a8ff] text-[#001e36] font-bold px-2 py-0.5 disabled:opacity-40 cursor-pointer"
                >
                  <Check className="w-3 h-3" />
                  <span>Đóng kín hình</span>
                </button>
                <button
                  type="button"
                  disabled={penPoints.length < 2}
                  onClick={() => finalizePenPath(false)}
                  className="rounded bg-[#38383c] hover:bg-[#4a4a50] text-white font-semibold px-2 py-0.5 disabled:opacity-40 cursor-pointer"
                >
                  Hoàn tất nét (Enter)
                </button>
                <button
                  type="button"
                  onClick={() => setPenPoints([])}
                  className="rounded bg-rose-600/30 text-rose-200 px-2 py-0.5 cursor-pointer"
                >
                  Hủy
                </button>
              </div>
            )}

            {/* Ngữ cảnh Marquee / Crop */}
            {(activeTool === "marquee" || activeTool === "crop") && (
              <div className="flex items-center gap-2">
                <span className="text-gray-300">
                  {selectionRect && selectionRect.w > 10
                    ? `Vùng chọn: ${Math.round(selectionRect.w)} × ${Math.round(selectionRect.h)} px`
                    : "Kéo chuột trên trang để tạo vùng chọn / khung cắt"}
                </span>
                {selectionRect && selectionRect.w >= 30 && (
                  <>
                    <button
                      type="button"
                      onClick={handleApplyCropSelection}
                      className="inline-flex items-center gap-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-2.5 py-0.5 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      <span>Cắt Artboard (Apply Crop)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const rectLayer: ShapeLayer = {
                          id: createLayerId("sel"),
                          kind: "shape",
                          name: "Khung từ vùng chọn",
                          visible: true,
                          locked: false,
                          x: selectionRect.x,
                          y: selectionRect.y,
                          w: selectionRect.w,
                          h: selectionRect.h,
                          rotation: 0,
                          opacity: 0.9,
                          blendMode: "source-over",
                          shape: "rect",
                          fill: fgColor,
                          strokeColor: bgColor,
                          strokeWidth: 2,
                          dashed: false,
                          borderRadius: 12,
                          shadowBlur: 8,
                        };
                        commitDoc(
                          (p) => ({ ...p, layers: [...p.layers, rectLayer] }),
                          "Tạo hình từ vùng chọn"
                        );
                        setSelectedId(rectLayer.id);
                        setSelectionRect(null);
                        setActiveTool("select");
                      }}
                      className="rounded bg-[#31a8ff] text-[#001e36] font-bold px-2 py-0.5 cursor-pointer"
                    >
                      Tô thành hình
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectionRect(null)}
                      className="text-gray-400 hover:text-white cursor-pointer"
                    >
                      Bỏ chọn
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Ngữ cảnh Eyedropper */}
            {activeTool === "eyedropper" && (
              <div className="flex items-center gap-2">
                <span
                  className="w-4 h-4 rounded border border-white/40 inline-block"
                  style={{ background: fgColor }}
                />
                <span className="font-mono text-[#31a8ff]">
                  {fgColor.toUpperCase()}
                </span>
                <span className="text-gray-400">
                  — Bấm vào bất kỳ điểm nào trên ảnh để lấy mã màu thật
                </span>
              </div>
            )}
          </div>

          {/* Phải Options Bar: Undo / Redo / Zoom / Rulers / Grid */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={activeTab.history.length <= 1}
              className="p-1 rounded hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              title="Hoàn tác (Ctrl+Z)"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={activeTab.future.length === 0}
              className="p-1 rounded hover:bg-white/10 disabled:opacity-30 cursor-pointer"
              title="Làm lại (Ctrl+Y)"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <span className="h-4 w-px bg-[#3c3c3c] mx-0.5" />
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.2, +(z - 0.1).toFixed(2)))}
              className="p-1 rounded hover:bg-white/10 cursor-pointer"
              title="Thu nhỏ"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => fitZoomToViewport()}
              className="px-1.5 py-0.5 rounded bg-[#1b1b1d] border border-[#3c3c3c] font-mono text-[10px] hover:border-[#31a8ff] cursor-pointer"
              title="Vừa khung nhìn (Ctrl+0)"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2.5, +(z + 0.1).toFixed(2)))}
              className="p-1 rounded hover:bg-white/10 cursor-pointer"
              title="Phóng to"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowRulers((v) => !v)}
              className={
                "p-1 rounded cursor-pointer " +
                (showRulers
                  ? "bg-[#31a8ff]/20 text-[#31a8ff]"
                  : "hover:bg-white/10 text-gray-400")
              }
              title="Thước đo px (Rulers)"
            >
              <Ruler className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setShowGrid((v) => !v)}
              className={
                "p-1 rounded cursor-pointer " +
                (showGrid
                  ? "bg-[#31a8ff]/20 text-[#31a8ff]"
                  : "hover:bg-white/10 text-gray-400")
              }
              title="Lưới căn lề (Grid)"
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ==================== THÂN CHÍNH ==================== */}
      {studioMode === "ps26" ? (
        <Ps26ProWorkspace
          onSwitchToDesign26={() => setStudioMode("design")}
          onSwitchToBackupPro={() => setStudioMode("photopea")}
        />
      ) : studioMode === "photopea" ? (
        <div className="flex-1 min-h-0 relative bg-[#2b2e38]">
          <iframe
            ref={photopeaIframeRef}
            src={PHOTOPEA_EMBED_URL}
            title="Photosop Pro — Chế độ dự phòng cho tệp phức tạp"
            className="w-full h-full border-0"
            allow="clipboard-read; clipboard-write"
          />
          <input
            ref={proFileInputRef}
            type="file"
            accept=".psd,.ai,.xd,.fig,.sketch,.pdf,.png,.jpg,.jpeg,.webp,.svg,.gif"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleOpenFileInBackupPro(f);
              e.target.value = "";
            }}
            className="hidden"
          />
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
          }}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
              void handleImportDesignFiles(e.dataTransfer.files);
            }
          }}
          className="flex-1 min-h-0 flex overflow-hidden"
        >
          {/* ==================== 1. TOOLBOX 2 CỘT CHUẨN PHOTOSHOP CS6 + AI (68PX) ==================== */}
          <aside className="w-[68px] bg-[#252526] border-r border-[#3c3c3c] p-1.5 flex flex-col justify-between shrink-0 overflow-y-auto">
            <div className="grid grid-cols-2 gap-1">
              <ToolBtn
                active={activeTool === "select"}
                title="Move Tool — Chọn & Di chuyển (V)"
                onClick={() => setActiveTool("select")}
              >
                <MousePointer2 className="w-3.5 h-3.5" />
              </ToolBtn>
              <ToolBtn
                active={activeTool === "marquee"}
                title="Rectangular Marquee — Tạo vùng chọn (M)"
                onClick={() => setActiveTool("marquee")}
              >
                <BoxSelect className="w-3.5 h-3.5" />
              </ToolBtn>
              <ToolBtn
                active={activeTool === "wand"}
                title="Magic Wand — Bấm vào màu nền để xóa trong suốt (W)"
                onClick={() => setActiveTool("wand")}
              >
                <Wand2 className="w-3.5 h-3.5 text-teal-300" />
              </ToolBtn>
              <ToolBtn
                active={activeTool === "crop"}
                title="Crop Tool — Cắt khung Artboard (C)"
                onClick={() => setActiveTool("crop")}
              >
                <Crop className="w-3.5 h-3.5" />
              </ToolBtn>
              <ToolBtn
                active={activeTool === "eyedropper"}
                title="Eyedropper — Hút màu thật trên Canvas (I)"
                onClick={() => setActiveTool("eyedropper")}
              >
                <Pipette className="w-3.5 h-3.5" />
              </ToolBtn>
              <ToolBtn
                active={activeTool === "brush"}
                title="Brush Tool — Cọ vẽ tự do có độ mềm Hardness (B)"
                onClick={() => setActiveTool("brush")}
              >
                <Paintbrush className="w-3.5 h-3.5" />
              </ToolBtn>
              <ToolBtn
                active={activeTool === "eraser"}
                title="Eraser Tool — Tẩy nét (E)"
                onClick={() => setActiveTool("eraser")}
              >
                <Eraser className="w-3.5 h-3.5" />
              </ToolBtn>
              <ToolBtn
                active={activeTool === "gradient"}
                title="Gradient Tool — Kéo tạo dải màu chuyển sắc (G)"
                onClick={() => setActiveTool("gradient")}
              >
                <Blend className="w-3.5 h-3.5 text-sky-300" />
              </ToolBtn>
              <ToolBtn
                active={activeTool === "bucket"}
                title="Paint Bucket — Đổ màu vùng ảnh hoặc nền trang (K)"
                onClick={() => setActiveTool("bucket")}
              >
                <PaintBucket className="w-3.5 h-3.5 text-emerald-300" />
              </ToolBtn>
              <ToolBtn
                active={activeTool === "pen"}
                accent="amber"
                title="Pen Tool (Illustrator) — Vẽ đường cong & đa giác Vector (P)"
                onClick={() => setActiveTool("pen")}
              >
                <PenTool className="w-3.5 h-3.5" />
              </ToolBtn>
              <ToolBtn
                active={false}
                title="Type Tool — Thêm Chữ nghệ thuật (T)"
                onClick={addTextLayer}
              >
                <Type className="w-3.5 h-3.5 text-amber-300" />
              </ToolBtn>
              <ToolBtn
                active={false}
                title="Mở tệp .PSD / .AI / .PDF / .SVG (Ctrl+O)"
                onClick={() => designFileInputRef.current?.click()}
              >
                <FolderOpen className="w-3.5 h-3.5 text-teal-300" />
              </ToolBtn>

              {/* Nhóm hình Vector chuẩn Illustrator */}
              <div className="col-span-2 h-px bg-[#3c3c3c] my-0.5" />

              <ToolBtn
                active={false}
                title="Rectangle — Hình chữ nhật Vector"
                onClick={() => addShapeLayer("rect")}
              >
                <Square className="w-3.5 h-3.5" />
              </ToolBtn>
              <ToolBtn
                active={false}
                title="Ellipse — Hình tròn Vector"
                onClick={() => addShapeLayer("circle")}
              >
                <Circle className="w-3.5 h-3.5" />
              </ToolBtn>
              <ToolBtn
                active={false}
                title="Polygon — Tam giác Vector"
                onClick={() => addShapeLayer("triangle")}
              >
                <Triangle className="w-3.5 h-3.5" />
              </ToolBtn>
              <ToolBtn
                active={false}
                title="Star — Ngôi sao Vector"
                onClick={() => addShapeLayer("star")}
              >
                <Star className="w-3.5 h-3.5" />
              </ToolBtn>
              <ToolBtn
                active={false}
                title="Arrow — Mũi tên chỉ dẫn Vector"
                onClick={() => addShapeLayer("arrow")}
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </ToolBtn>
              <ToolBtn
                active={false}
                title="Line Segment — Đường thẳng Vector"
                onClick={() => addShapeLayer("line")}
              >
                <Minus className="w-3.5 h-3.5" />
              </ToolBtn>

              {/* Nhóm Mở rộng Illustrator & Ảnh */}
              <div className="col-span-2 h-px bg-[#3c3c3c] my-0.5" />

              <ToolBtn
                active={false}
                title="Chèn ảnh từ máy tính (hỗ trợ AI tách nền)"
                onClick={() => imgInputRef.current?.click()}
              >
                <ImagePlus className="w-3.5 h-3.5 text-emerald-300" />
              </ToolBtn>
              <ToolBtn
                active={topPanelTab === "ai-vector"}
                title="Illustrator Symbols & Charts"
                onClick={() => setTopPanelTab("ai-vector")}
              >
                <Shapes className="w-3.5 h-3.5 text-amber-300" />
              </ToolBtn>
              <ToolBtn
                active={false}
                title="Illustrator Charts — Chèn Biểu đồ Vector"
                onClick={() => setTopPanelTab("ai-vector")}
              >
                <BarChart3 className="w-3.5 h-3.5 text-sky-300" />
              </ToolBtn>
              <ToolBtn
                active={activeTool === "zoom"}
                title="Zoom Tool — Phóng to / Alt+Click thu nhỏ (Z)"
                onClick={() => setActiveTool("zoom")}
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </ToolBtn>
              <ToolBtn
                active={activeTool === "hand"}
                title="Hand Tool — Quan sát bản thiết kế (H)"
                onClick={() => setActiveTool("hand")}
              >
                <Hand className="w-3.5 h-3.5" />
              </ToolBtn>
            </div>

            <input
              ref={imgInputRef}
              type="file"
              multiple
              accept="image/*"
              onChange={(e) => void handleUploadImage(e)}
              className="hidden"
            />
            <input
              ref={projectInputRef}
              type="file"
              accept=".json,.huyps.json"
              onChange={handleOpenProjectJson}
              className="hidden"
            />

            {/* Ô màu Foreground / Background chồng chéo chuẩn Photoshop CS6 */}
            <div className="pt-2 border-t border-[#3c3c3c] flex flex-col items-center gap-1.5">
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
                  title="Màu Foreground (nhấn D để đặt lại Đen/Trắng)"
                  className="absolute top-0 left-0 w-6 h-6 rounded-xs border-2 border-white cursor-pointer p-0 bg-transparent shadow-md z-10"
                />
                <button
                  type="button"
                  onClick={() => {
                    setFgColor(bgColor);
                    setBgColor(fgColor);
                  }}
                  title="Đảo màu Foreground / Background (X)"
                  className="absolute top-0 right-0 text-[10px] text-gray-300 hover:text-white leading-none cursor-pointer"
                >
                  ⇄
                </button>
              </div>
              <span className="text-[9px] font-mono text-gray-400">FG/BG</span>
            </div>
          </aside>

          {/* ==================== 2. KHU VỰC DOCUMENT TABS + RULERS + ARTBOARD ==================== */}
          <main className="flex-1 min-w-0 flex flex-col bg-[#1a1a1c] overflow-hidden">
            {/* Thanh Document Tabs (mở nhiều bản thiết kế giống Photoshop CS6 & Photopea) */}
            <div className="h-7 bg-[#1f1f22] border-b border-[#3c3c3c] flex items-center px-1 gap-1 shrink-0 overflow-x-auto">
              {tabs.map((t) => {
                const isActive = t.id === activeTab.id;
                return (
                  <div
                    key={t.id}
                    onClick={() => {
                      setActiveTabId(t.id);
                      setSelectionRect(null);
                      setPenPoints([]);
                    }}
                    className={
                      "h-6 px-2.5 rounded-t flex items-center gap-2 text-[11px] border-t border-x transition cursor-pointer shrink-0 max-w-[220px] " +
                      (isActive
                        ? "bg-[#2b2b2e] border-[#31a8ff]/70 text-white font-bold"
                        : "bg-[#1a1a1c] border-transparent text-gray-400 hover:text-gray-200")
                    }
                  >
                    <span className="truncate">
                      {t.doc.title} @ {Math.round(zoom * 100)}%
                    </span>
                    {tabs.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          closeTab(t.id);
                        }}
                        className="hover:text-rose-400 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
              <button
                type="button"
                disabled={decomposing}
                onClick={() => void handleDecomposeDesignImage()}
                className="hidden xl:inline-flex items-center gap-1 rounded bg-[#38383c] hover:bg-violet-600/40 border border-violet-400/35 disabled:opacity-50 px-2 py-1 text-[11px] font-bold text-violet-200 cursor-pointer"
                title="Bung ảnh phẳng thành Nền sạch + Chủ thể + Text Layer gõ sửa chữ ngay lập tức"
              >
                <Sparkles className="w-3.5 h-3.5 text-violet-300" />
                <span>{decomposing ? "Đang bung..." : "Bung lớp AI"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowBatchModal(true)}
                className="inline-flex items-center gap-1 rounded bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/45 px-2 py-1 text-[11px] font-extrabold text-emerald-200 cursor-pointer"
                title="Data-Driven Batch AI: Nạp CSV/Excel hoặc AI sinh bảng → Xuất hàng loạt ảnh thành tệp .ZIP (0đ)"
              >
                <FolderArchive className="w-3.5 h-3.5 text-emerald-300" />
                <span>Batch CSV/ZIP</span>
              </button>
              <button
                type="button"
                onClick={() => setShowTemplatesModal(true)}
                className="w-6 h-6 rounded hover:bg-white/10 text-gray-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
                title="Mở thêm Tab thiết kế mới"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>

              {/* Rẽ nhánh thiết kế A/B thuần JSON (Git-like Versioning) */}
              <div className="ml-auto flex items-center gap-1 shrink-0 pl-2">
                {(activeTab.branches ?? []).map((br) => (
                  <button
                    key={br.id}
                    type="button"
                    onClick={() => {
                      const restored = JSON.parse(JSON.stringify(br.doc)) as StudioDoc;
                      commitDoc(() => restored, `Chuyển sang ${br.name}`);
                      setStatusMsg(`Đã chuyển sang "${br.name}"!`);
                    }}
                    className="inline-flex items-center gap-1 rounded bg-violet-500/20 hover:bg-violet-500/35 border border-violet-400/40 px-1.5 py-0.5 text-[10px] font-bold text-violet-200 cursor-pointer"
                  >
                    <GitBranch className="w-2.5 h-2.5" />
                    <span>{br.name}</span>
                  </button>
                ))}
                <button
                  type="button"
                  onClick={handleSaveDesignBranch}
                  className="inline-flex items-center gap-1 rounded bg-[#2d2d34] hover:bg-[#31a8ff]/25 border border-white/10 hover:border-[#31a8ff]/50 px-2 py-0.5 text-[10px] font-bold text-[#31a8ff] cursor-pointer"
                  title="Lưu thiết kế hiện tại thành Bản A/B mới để so sánh tức thì"
                >
                  <GitBranch className="w-2.5 h-2.5" />
                  <span>+ Lưu Bản A/B</span>
                </button>
              </div>
            </div>

            {/* Vùng Artboard + Rulers */}
            <div className="flex-1 min-h-0 relative flex flex-col overflow-hidden">
              {showRulers && (
                <div className="h-5 bg-[#232326] border-b border-[#3c3c3c] pl-5 flex items-end overflow-hidden text-[9px] font-mono text-gray-400 shrink-0">
                  <div className="flex items-end">
                    {rulerTicksX.map((tk) => (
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
                  <div className="w-5 bg-[#232326] border-r border-[#3c3c3c] overflow-hidden text-[8px] font-mono text-gray-400 shrink-0">
                    {rulerTicksY.map((tk) => (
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
                  onPointerDown={handleArtboardPointerDown}
                  className="flex-1 overflow-auto flex items-center justify-center p-8"
                >
                  <div
                    style={{
                      width: Math.round(doc.width * zoom),
                      height: Math.round(doc.height * zoom),
                    }}
                    className={
                      "relative shrink-0 shadow-[0_22px_65px_rgba(0,0,0,0.75)] ring-1 ring-white/20 " +
                      (activeTool === "brush" ||
                      activeTool === "eraser" ||
                      activeTool === "pen" ||
                      activeTool === "marquee" ||
                      activeTool === "crop" ||
                      activeTool === "wand" ||
                      activeTool === "gradient" ||
                      activeTool === "bucket"
                        ? "cursor-crosshair"
                        : activeTool === "eyedropper"
                          ? "cursor-copy"
                          : activeTool === "zoom"
                            ? "cursor-zoom-in"
                            : activeTool === "hand"
                              ? "cursor-grab"
                              : "cursor-default")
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

                    {/* Lưới căn lề */}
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

                    {/* Vùng chọn Marquee / Crop */}
                    {selectionRect && selectionRect.w > 2 && selectionRect.h > 2 && (
                      <div
                        style={{
                          left: selectionRect.x * zoom,
                          top: selectionRect.y * zoom,
                          width: selectionRect.w * zoom,
                          height: selectionRect.h * zoom,
                        }}
                        className="pointer-events-none absolute border-2 border-dashed border-white bg-[#31a8ff]/15 shadow-[0_0_0_9999px_rgba(0,0,0,0.35)] z-30"
                      />
                    )}

                    {/* Đường kéo Gradient Tool (G) */}
                    {gradientLine && (
                      <svg
                        viewBox={`0 0 ${doc.width} ${doc.height}`}
                        className="pointer-events-none absolute inset-0 w-full h-full z-30"
                      >
                        <line
                          x1={gradientLine.x1}
                          y1={gradientLine.y1}
                          x2={gradientLine.x2}
                          y2={gradientLine.y2}
                          stroke="#ffffff"
                          strokeWidth={3 / zoom}
                          strokeDasharray={`${8 / zoom} ${5 / zoom}`}
                        />
                        <circle
                          cx={gradientLine.x1}
                          cy={gradientLine.y1}
                          r={6 / zoom}
                          fill={fgColor}
                          stroke="#ffffff"
                          strokeWidth={2 / zoom}
                        />
                        <circle
                          cx={gradientLine.x2}
                          cy={gradientLine.y2}
                          r={6 / zoom}
                          fill={bgColor}
                          stroke="#ffffff"
                          strokeWidth={2 / zoom}
                        />
                      </svg>
                    )}

                    {/* Các điểm neo Pen Tool Vector đang vẽ (Illustrator) */}
                    {penPoints.length > 0 && (
                      <svg
                        viewBox={`0 0 ${doc.width} ${doc.height}`}
                        className="pointer-events-none absolute inset-0 w-full h-full z-30"
                      >
                        <polyline
                          points={penPoints.map((p) => `${p.x},${p.y}`).join(" ")}
                          fill="none"
                          stroke="#31a8ff"
                          strokeWidth={3 / zoom}
                        />
                        {penPoints.map((p, idx) => (
                          <rect
                            key={idx}
                            x={p.x - 5 / zoom}
                            y={p.y - 5 / zoom}
                            width={10 / zoom}
                            height={10 / zoom}
                            fill="#ffffff"
                            stroke="#31a8ff"
                            strokeWidth={2 / zoom}
                          />
                        ))}
                      </svg>
                    )}

                    {/* Lớp tương tác kéo/resize/xoay cho các Layer */}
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
              </div>
            </div>

            {/* Thanh trạng thái đáy chuẩn Photoshop CS6 */}
            <div className="h-6 bg-[#252526] border-t border-[#3c3c3c] px-3 flex items-center justify-between text-[10px] text-gray-400 shrink-0">
              <span className="truncate">{statusMsg}</span>
              <span className="shrink-0 font-mono text-gray-300">
                {Math.round(zoom * 100)}% • Doc: {doc.width} × {doc.height} px • RGB/8 •{" "}
                {doc.layers.length} lớp
              </span>
            </div>
          </main>

          {/* ==================== 3. CỘT PHẢI: PROPERTIES · COLOR · AI VECTOR · LAYERS · HISTORY ==================== */}
          <StudioRightPanels
            doc={doc}
            selectedLayer={selectedLayer}
            selectedId={selectedId}
            topTab={topPanelTab}
            bottomTab={bottomPanelTab}
            onChangeTopTab={setTopPanelTab}
            onChangeBottomTab={setBottomPanelTab}
            foregroundColor={fgColor}
            onChangeForegroundColor={setFgColor}
            removingBg={removingBg}
            historyEntries={activeTab.history}
            onRestoreHistoryIndex={handleRestoreHistoryIndex}
            onSelectLayer={setSelectedId}
            onUpdateSelectedLayer={updateSelectedLayer}
            onCommitDoc={commitDoc}
            onMoveLayerOrder={moveLayerOrder}
            onDuplicateSelected={() => {
              if (!selectedLayer) return;
              const cloned: StudioLayer = {
                ...selectedLayer,
                id: createLayerId("copy"),
                name: `${selectedLayer.name} (sao)`,
                x: selectedLayer.x + 22,
                y: selectedLayer.y + 22,
              };
              commitDoc(
                (prev) => ({ ...prev, layers: [...prev.layers, cloned] }),
                `Nhân bản ${selectedLayer.name}`
              );
              setSelectedId(cloned.id);
            }}
            onDeleteSelected={() => {
              if (!selectedLayer || selectedLayer.locked) return;
              commitDoc(
                (prev) => ({
                  ...prev,
                  layers: prev.layers.filter((l) => l.id !== selectedLayer.id),
                }),
                `Xóa ${selectedLayer.name}`
              );
              setSelectedId(null);
            }}
            onAiRemoveBg={() => void handleAiRemoveBg()}
            onSharpenImage={() => void handleSharpenImage()}
            sharpening={sharpening}
            onFlattenDoc={() => void handleFlattenDoc()}
            onRepeatGrid={handleRepeatGrid}
            onInsertSvgAsset={insertSvgAsset}
            onRunAction={handleRunAction}
            onAlignSelected={handleAlignSelected}
          />
        </div>
      )}

      {/* ==================== AI COPILOT CHO DESIGN 26 PRO (AGENTIC JSON EDITING) ==================== */}
      {isDesign26 && (
        <DesignAiCopilotPanel
          open={showDesignCopilot}
          mode="design26"
          docSummary={`Tài liệu Design 26 Pro: ${doc.title} (${doc.width}×${doc.height} px, nền ${doc.background}). Các lớp: ${doc.layers.map((l) => `${l.kind}:${l.name}`).join(", ")}. Lớp đang chọn: ${selectedLayer?.name ?? "không"}.`}
          onClose={() => setShowDesignCopilot(false)}
          onExecuteActions={handleExecuteDesign26AiActions}
          onUndoLast={handleUndo}
        />
      )}

      {/* ==================== HỘP THOẠI TẠO DỰ ÁN MỚI (NEW DOCUMENT — PHOTOSHOP) ==================== */}
      {showNewDocModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#252526] border border-[#454545] shadow-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-[#3c3c3c] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-gradient-to-br from-teal-500 to-sky-500 text-white font-black text-[10px] flex items-center justify-center">
                  S
                </span>
                <h2 className="font-extrabold text-sm text-white">
                  Dự án mới — Design 26 Pro
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowNewDocModal(false)}
                className="p-1 rounded-full hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-gray-300 mb-1">
                  Tên dự án
                </label>
                <input
                  type="text"
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  className="w-full rounded-lg bg-[#1e1e1e] border border-[#3c3c3c] px-3 py-2 text-white focus:outline-none focus:border-teal-400"
                />
              </div>

              <div>
                <p className="text-[11px] font-bold text-gray-300 mb-1.5">
                  Khổ chuẩn nhanh
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {ARTBOARD_PRESETS.map((ap) => (
                    <button
                      key={ap.id}
                      type="button"
                      onClick={() => {
                        setNewDocW(ap.width);
                        setNewDocH(ap.height);
                      }}
                      className={
                        "rounded-lg border px-2.5 py-1.5 text-left transition cursor-pointer " +
                        (newDocW === ap.width && newDocH === ap.height
                          ? "border-teal-400 bg-teal-500/15 text-white font-bold"
                          : "border-[#3c3c3c] bg-[#1e1e1e] text-gray-300 hover:border-gray-500")
                      }
                    >
                      <div className="truncate text-[11px]">{ap.label}</div>
                      <div className="text-[10px] font-mono text-gray-400">
                        {ap.width}×{ap.height} px
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-[11px] font-bold text-gray-300">
                    Chiều rộng (px)
                  </span>
                  <input
                    type="number"
                    min={128}
                    max={4096}
                    value={newDocW}
                    onChange={(e) => setNewDocW(Number(e.target.value) || 1280)}
                    className="mt-1 w-full rounded-lg bg-[#1e1e1e] border border-[#3c3c3c] px-3 py-1.5 text-white font-mono focus:outline-none focus:border-teal-400"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-bold text-gray-300">
                    Chiều cao (px)
                  </span>
                  <input
                    type="number"
                    min={128}
                    max={4096}
                    value={newDocH}
                    onChange={(e) => setNewDocH(Number(e.target.value) || 720)}
                    className="mt-1 w-full rounded-lg bg-[#1e1e1e] border border-[#3c3c3c] px-3 py-1.5 text-white font-mono focus:outline-none focus:border-teal-400"
                  />
                </label>
              </div>

              <div>
                <p className="text-[11px] font-bold text-gray-300 mb-1.5">
                  Nền tài liệu
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { id: "#ffffff", lbl: "Trắng" },
                    { id: "transparent", lbl: "Trong suốt" },
                    { id: "#0f172a", lbl: "Đen Studio" },
                    { id: "#004f85", lbl: "Xanh 10⁺" },
                  ].map((bg) => (
                    <button
                      key={bg.id}
                      type="button"
                      onClick={() => setNewDocBg(bg.id)}
                      className={
                        "rounded-lg border py-1.5 text-[11px] font-bold cursor-pointer " +
                        (newDocBg === bg.id
                          ? "border-teal-400 bg-teal-500/20 text-white"
                          : "border-[#3c3c3c] bg-[#1e1e1e] text-gray-300")
                      }
                    >
                      {bg.lbl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewDocModal(false)}
                  className="rounded-lg bg-[#38383c] hover:bg-[#46464b] px-4 py-2 font-bold text-gray-200 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleCreateCustomDoc}
                  className="rounded-lg bg-gradient-to-r from-teal-500 to-sky-500 hover:brightness-110 px-5 py-2 font-extrabold text-slate-950 shadow cursor-pointer"
                >
                  Tạo ngay
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================== HỘP THOẠI DATA-DRIVEN BATCH AI (CSV/EXCEL -> ZIP) ==================== */}
      {showBatchModal && (
        <BatchDesignModal
          doc={doc}
          onClose={() => setShowBatchModal(false)}
          onApplyRowToCanvas={(nextDoc, label) => {
            commitDoc(() => nextDoc, label);
            setStatusMsg(label);
          }}
          onStatus={(msg) => setStatusMsg(msg)}
        />
      )}

      {/* ==================== HỘP THOẠI MỞ MẪU MỚI (DOCUMENT TAB) ==================== */}
      {showTemplatesModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-2xl rounded-2xl bg-[#252526] border border-[#454545] shadow-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-[#3c3c3c] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <LayoutTemplate className="w-4 h-4 text-[#31a8ff]" />
                <h2 className="font-extrabold text-sm text-white">
                  Mở mẫu thiết kế mới (Tạo Tab riêng trong huy-Photosop)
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
                  title: "Bìa Sách Toán 9 Ôn Thi Vào 10 (A4)",
                  desc: "794×1123 px • Chuẩn in ấn PDF & Vector SVG",
                  grad: "from-[#003d6b] to-[#0284c7]",
                },
                {
                  id: "course-cover" as const,
                  title: "Ảnh Bìa Khóa Học Điểm 10⁺ (16:9)",
                  desc: "1280×720 px • Thumbnail YouTube, LMS & Slide",
                  grad: "from-[#003a66] to-[#0ea5e9]",
                },
                {
                  id: "poster-square" as const,
                  title: "Poster Tuyển Sinh / Khai Giảng (1:1)",
                  desc: "1080×1080 px • Đăng Facebook, Zalo siêu nét",
                  grad: "from-[#0f172a] to-[#1d4ed8]",
                },
                {
                  id: "blank" as const,
                  title: "Trang Trống Mới",
                  desc: "Tự do vẽ Pen Vector, ghép ảnh & AI tách nền",
                  grad: "from-slate-700 to-slate-800",
                },
              ].map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => openNewTabFromTemplate(tpl.id)}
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

function ToolBtn({
  active,
  title,
  accent = "blue",
  onClick,
  children,
}: {
  active: boolean;
  title: string;
  accent?: "blue" | "amber";
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={onClick}
      className={
        "w-7 h-7 rounded flex items-center justify-center transition cursor-pointer " +
        (active
          ? accent === "amber"
            ? "bg-amber-400 text-slate-950 shadow"
            : "bg-[#31a8ff] text-[#001e36] shadow"
          : "text-gray-300 hover:bg-white/10 hover:text-white")
      }
    >
      {children}
    </button>
  );
}

function MenuBtn({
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
      className="w-full px-3 py-1.5 hover:bg-[#31a8ff]/25 hover:text-white flex items-center justify-between gap-2 text-left cursor-pointer"
    >
      <span>{label}</span>
      {shortcut && (
        <span className="text-[10px] font-mono text-gray-400">{shortcut}</span>
      )}
    </button>
  );
}
