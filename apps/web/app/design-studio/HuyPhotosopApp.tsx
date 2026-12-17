"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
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
  Grid,
  Hand,
  ImagePlus,
  LayoutTemplate,
  Minus,
  MousePointer2,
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
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import StudioRightPanels, {
  type BottomPanelTab,
  type TopPanelTab,
} from "./StudioRightPanels";
import {
  createLayerId,
  createTemplateDoc,
  exportStudioFile,
  FONT_FAMILIES,
  removeBackgroundOneClick,
  renderDocToCanvas,
  type ImageLayer,
  type PathLayer,
  type ShapeKind,
  type ShapeLayer,
  type StudioDoc,
  type StudioHistoryEntry,
  type StudioLayer,
  type TextLayer,
} from "./studioEngine";

type StudioMode = "internal" | "photopea";
type ActiveTool =
  | "select"
  | "marquee"
  | "crop"
  | "eyedropper"
  | "brush"
  | "eraser"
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
  const [studioMode, setStudioMode] = useState<StudioMode>("photopea");
  const [showPhotoproWelcome, setShowPhotoproWelcome] = useState(true);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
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
  const [fgColor, setFgColor] = useState("#31a8ff");
  const [bgColor, setBgColor] = useState("#ffffff");
  const [brushSize, setBrushSize] = useState(10);
  const [penFillEnabled, setPenFillEnabled] = useState(true);
  const [penPoints, setPenPoints] = useState<{ x: number; y: number }[]>([]);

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
  const [removingBg, setRemovingBg] = useState(false);
  const [photopeaReady, setPhotopeaReady] = useState(false);
  const [statusMsg, setStatusMsg] = useState(
    "huy-Photosop • Photosop Pro & Design Pro sẵn sàng"
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);
  const proFileInputRef = useRef<HTMLInputElement | null>(null);
  const projectInputRef = useRef<HTMLInputElement | null>(null);
  const photopeaIframeRef = useRef<HTMLIFrameElement | null>(null);

  const dragRef = useRef<{
    mode: "move" | "resize-se" | "rotate" | "brush" | "marquee";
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

  // Render Canvas 60fps
  useEffect(() => {
    if (studioMode !== "internal") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    void renderDocToCanvas(ctx, doc, { drawCheckerIfTransparent: true });
  }, [doc, studioMode]);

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

  // Phím tắt chuẩn Photoshop + Illustrator
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (studioMode !== "internal") return;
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
        else if (k === "c") setActiveTool("crop");
        else if (k === "i") setActiveTool("eyedropper");
        else if (k === "b") setActiveTool("brush");
        else if (k === "e") setActiveTool("eraser");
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
    studioMode,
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

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const dataUrl = reader.result;
      const tmp = new Image();
      tmp.onload = () => {
        const ratio = Math.min(
          (doc.width * 0.65) / Math.max(1, tmp.naturalWidth),
          (doc.height * 0.65) / Math.max(1, tmp.naturalHeight),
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
        commitDoc(
          (prev) => ({ ...prev, layers: [...prev.layers, layer] }),
          `Nhập ảnh ${layer.name}`
        );
        setSelectedId(layer.id);
        setActiveTool("select");
        setTopPanelTab("properties");
        setStatusMsg(`Đã nhập ảnh "${file.name}" — có thể bấm ✨ AI Tách nền 1 chạm!`);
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

  const handleAiRemoveBg = async () => {
    if (!selectedLayer || selectedLayer.kind !== "image" || removingBg) return;
    setRemovingBg(true);
    setStatusMsg("Đang chạy AI tách nền HD trực tiếp trên trình duyệt...");
    const res = await removeBackgroundOneClick(selectedLayer.src);
    setRemovingBg(false);
    if (res.ok && res.dataUrl) {
      updateSelectedLayer(
        { src: res.dataUrl } as Partial<ImageLayer>,
        true,
        "AI Tách nền PNG"
      );
      setStatusMsg("✨ " + res.message);
    } else {
      setStatusMsg(res.message);
    }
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
      setShowPhotoproWelcome(false);
      setStatusMsg("Đã gửi thiết kế từ Design Pro sang Photosop Pro!");
    }, "image/png");
  };

  const handleOpenFileInPhotopro = async (file: File) => {
    const iframe = photopeaIframeRef.current;
    if (!iframe?.contentWindow) return;
    try {
      const buf = await file.arrayBuffer();
      iframe.contentWindow.postMessage(buf, "*");
      setShowPhotoproWelcome(false);
      setStatusMsg(`Đã mở "${file.name}" trong Photopro!`);
    } catch {
      setStatusMsg("Không đọc được tệp này — vui lòng thử lại.");
    }
  };

  const handleCreateNewDocInPhotopro = () => {
    const iframe = photopeaIframeRef.current;
    if (iframe?.contentWindow) {
      iframe.contentWindow.postMessage(
        'app.documents.add(1280, 720, 72, "Photopro-D10", NewDocumentMode.RGB, DocumentFill.WHITE);',
        "*"
      );
    }
    setShowPhotoproWelcome(false);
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
      if (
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

          {/* 9 MENU THẢ XUỐNG CHUẨN PHOTOSHOP CS6 + ILLUSTRATOR */}
          {studioMode === "internal" && (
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
                            label="Tài liệu mới (Trống)"
                            shortcut="Ctrl+N"
                            onClick={() => {
                              setOpenMenu(null);
                              openNewTabFromTemplate("blank");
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
                            label="Mở ảnh từ máy tính..."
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
                            label="✨ AI Tách nền 1 chạm (PNG)"
                            onClick={() => {
                              setOpenMenu(null);
                              void handleAiRemoveBg();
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

        {/* Phải Menu Bar: Công tắc 2 chế độ (Photosop Pro đứng trước & mặc định · Design Pro đứng sau) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center bg-[#1b1b1d] p-0.5 rounded-md border border-[#3c3c3c]">
            <button
              type="button"
              onClick={() => setStudioMode("photopea")}
              className={
                "px-2.5 py-0.5 rounded text-[11px] font-bold transition cursor-pointer " +
                (studioMode === "photopea"
                  ? "bg-amber-400 text-slate-950 shadow-xs"
                  : "text-gray-300 hover:text-white")
              }
              title="Photosop Pro — Mở & chỉnh trực tiếp tệp .PSD, .AI, .PDF, .RAW"
            >
              Photosop Pro
            </button>
            <button
              type="button"
              onClick={() => setStudioMode("internal")}
              className={
                "px-2.5 py-0.5 rounded text-[11px] font-bold transition cursor-pointer " +
                (studioMode === "internal"
                  ? "bg-[#31a8ff] text-[#001e36] shadow-xs"
                  : "text-gray-300 hover:text-white")
              }
              title="Design Pro — Studio thiết kế nhanh nội bộ 0 quảng cáo (AI tách nền, Bìa sách A4, Biểu đồ Vector)"
            >
              Design Pro
            </button>
          </div>

          {studioMode === "internal" ? (
            <>
              <button
                type="button"
                onClick={() => setShowTemplatesModal(true)}
                className="inline-flex items-center gap-1 rounded bg-[#38383c] hover:bg-[#46464b] px-2 py-1 text-[11px] font-bold text-white cursor-pointer"
              >
                <LayoutTemplate className="w-3.5 h-3.5 text-[#31a8ff]" />
                <span className="hidden sm:inline">Mẫu</span>
              </button>
              <button
                type="button"
                onClick={() => void exportStudioFile(doc, "png")}
                className="inline-flex items-center gap-1 rounded bg-[#0072bc] hover:bg-[#0284c7] px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
                title="Xuất nhanh PNG độ nét cao (hoặc mở menu File để xuất JPG / SVG / PDF)"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Xuất PNG</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              {!showPhotoproWelcome && (
                <button
                  type="button"
                  onClick={() => setShowPhotoproWelcome(true)}
                  className="inline-flex items-center gap-1 rounded bg-[#38383c] hover:bg-[#46464b] px-2 py-1 text-[11px] font-bold text-gray-200 cursor-pointer"
                  title="Hiện lại màn hình chào Photopro"
                >
                  <span>Trang chủ Photopro</span>
                </button>
              )}
              <button
                type="button"
                disabled={!photopeaReady}
                onClick={() => void handleSendCurrentDesignToPhotopea()}
                className="inline-flex items-center gap-1 rounded bg-[#0072bc] hover:bg-[#0284c7] disabled:opacity-50 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                title="Đưa bản thiết kế từ Design Pro sang mở trong Photosop Pro"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Đẩy mẫu Design Pro sang</span>
              </button>
            </div>
          )}
        </div>
      </header>

      {/* ==================== HÀNG 2: OPTIONS BAR NGỮ CẢNH (PHOTOSHOP CS6 + PHOTOPEA) ==================== */}
      {studioMode === "internal" && (
        <div className="h-9 bg-[#232326] border-b border-[#3c3c3c] px-3 flex items-center justify-between gap-3 text-[11px] shrink-0 overflow-x-auto">
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-extrabold text-[#31a8ff] uppercase tracking-wide">
              {activeTool === "select"
                ? "Move (V)"
                : activeTool === "marquee"
                  ? "Vùng chọn (M)"
                  : activeTool === "crop"
                    ? "Cắt Crop (C)"
                    : activeTool === "eyedropper"
                      ? "Hút màu (I)"
                      : activeTool === "brush"
                        ? "Cọ vẽ (B)"
                        : activeTool === "eraser"
                          ? "Tẩy nét (E)"
                          : activeTool === "pen"
                            ? "Pen Vector Ai (P)"
                            : activeTool === "hand"
                              ? "Bàn tay (H)"
                              : "Thu phóng (Z)"}
            </span>
            <span className="h-4 w-px bg-[#3c3c3c]" />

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
                  <label className="inline-flex items-center gap-1.5">
                    <span>Màu cọ:</span>
                    <input
                      type="color"
                      value={fgColor}
                      onChange={(e) => setFgColor(e.target.value)}
                      className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer"
                    />
                  </label>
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
      {studioMode === "photopea" ? (
        <div className="flex-1 min-h-0 relative bg-[#2b2e38]">
          <iframe
            ref={photopeaIframeRef}
            src={PHOTOPEA_EMBED_URL}
            title="Photopro — huy-Photosop Pro"
            className="w-full h-full border-0"
            allow="clipboard-read; clipboard-write"
          />

          <input
            ref={proFileInputRef}
            type="file"
            accept=".psd,.ai,.xd,.fig,.sketch,.pdf,.png,.jpg,.jpeg,.webp,.svg,.gif"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleOpenFileInPhotopro(f);
              e.target.value = "";
            }}
            className="hidden"
          />

          {/* Màn hình chào chính chủ Photopro với Logo chữ S ở giữa (sử dụng tham số intro:false chính thức) */}
          {showPhotoproWelcome && (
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
                if (f) void handleOpenFileInPhotopro(f);
              }}
              className="absolute inset-0 z-20 bg-[#2b2e38] flex flex-col items-center justify-between py-10 px-6 text-white overflow-y-auto"
            >
              <div className="w-full max-w-2xl flex-1 flex flex-col items-center justify-center gap-7">
                {/* Logo chữ S ở giữa + Chữ Photopro */}
                <div className="flex items-center justify-center gap-5">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gradient-to-br from-[#14b8a6] via-[#0d9488] to-[#0284c7] shadow-2xl border border-teal-200/30 flex items-center justify-center">
                    <span className="font-black text-5xl sm:text-6xl tracking-tight text-white drop-shadow-md">
                      S
                    </span>
                  </div>
                  <div className="text-left">
                    <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-none">
                      Photopro
                    </h1>
                    <p className="text-xs sm:text-sm text-teal-200/80 font-medium mt-1.5">
                      huy-Photosop • Đồ họa Ảnh &amp; Vector chuẩn .PSD / .AI / .PDF
                    </p>
                  </div>
                </div>

                {/* 3 nút thao tác chính giống bố cục chuẩn */}
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={handleCreateNewDocInPhotopro}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#383c4a] hover:bg-[#464b5c] border border-white/15 px-5 py-2.5 text-sm font-semibold text-white shadow transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-teal-300" />
                    <span>Dự án mới</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => proFileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#383c4a] hover:bg-[#464b5c] border border-white/15 px-5 py-2.5 text-sm font-semibold text-white shadow transition cursor-pointer"
                  >
                    <ImagePlus className="w-4 h-4 text-sky-300" />
                    <span>Mở Tệp từ Máy tính</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setStudioMode("internal");
                      setShowTemplatesModal(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#383c4a] hover:bg-[#464b5c] border border-white/15 px-5 py-2.5 text-sm font-semibold text-white shadow transition cursor-pointer"
                  >
                    <LayoutTemplate className="w-4 h-4 text-amber-300" />
                    <span>Mẫu (Design Pro)</span>
                  </button>
                </div>

                {/* Khu vực kéo thả bất kỳ file nào vào Photopro */}
                <div
                  onClick={() => proFileInputRef.current?.click()}
                  className={
                    "w-full max-w-xl h-44 rounded-xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition cursor-pointer " +
                    (isDraggingFile
                      ? "border-teal-400 bg-teal-500/15 text-teal-100"
                      : "border-white/15 bg-black/15 hover:border-teal-400/60 hover:bg-black/25 text-gray-400")
                  }
                >
                  <span className="text-sm font-semibold">
                    {isDraggingFile
                      ? "Thả tệp ra để mở ngay trong Photopro..."
                      : "Thả bất kỳ file ở đây (.PSD, .AI, .PDF, .PNG, .JPG...)"}
                  </span>
                  <span className="text-[11px] text-gray-500">
                    {photopeaReady
                      ? "Động cơ Photopro đã sẵn sàng • Bấm hoặc kéo thả tệp"
                      : "Đang khởi động động cơ Photopro..."}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setShowPhotoproWelcome(false)}
                  className="text-xs font-semibold text-teal-300 hover:text-teal-200 underline underline-offset-4 cursor-pointer"
                >
                  Vào thẳng không gian làm việc Photopro →
                </button>
              </div>

              {/* Dải biểu tượng định dạng tệp hỗ trợ ở chân màn hình */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
                {[
                  { ext: ".PSD", badge: "PSD", bg: "bg-[#001e36] text-[#31a8ff] border-[#31a8ff]/50" },
                  { ext: ".AI", badge: "Ai", bg: "bg-[#330000] text-[#ff9a00] border-[#ff9a00]/50" },
                  { ext: ".XD", badge: "Xd", bg: "bg-[#470137] text-[#ff61f6] border-[#ff61f6]/50" },
                  { ext: ".FIG", badge: "FIG", bg: "bg-[#1e1e1e] text-emerald-300 border-emerald-400/40" },
                  { ext: ".sketch", badge: "◆", bg: "bg-amber-500/20 text-amber-300 border-amber-400/40" },
                  { ext: ".PDF", badge: "PDF", bg: "bg-rose-950 text-rose-300 border-rose-500/50" },
                  { ext: ".RAW", badge: "RAW", bg: "bg-slate-800 text-gray-200 border-gray-500/50" },
                  { ext: ".ANY", badge: "IMG", bg: "bg-sky-950 text-sky-300 border-sky-400/50" },
                ].map((f) => (
                  <button
                    key={f.ext}
                    type="button"
                    onClick={() => proFileInputRef.current?.click()}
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
          )}
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex overflow-hidden">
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
                title="Brush Tool — Cọ vẽ tự do (B)"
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
              accept="image/*"
              onChange={handleUploadImage}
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
                onClick={() => setShowTemplatesModal(true)}
                className="w-6 h-6 rounded hover:bg-white/10 text-gray-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
                title="Mở thêm Tab thiết kế mới"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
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
                      activeTool === "crop"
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
            onInsertSvgAsset={insertSvgAsset}
            onRunAction={handleRunAction}
            onAlignSelected={handleAlignSelected}
          />
        </div>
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
