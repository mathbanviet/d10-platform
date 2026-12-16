"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Atom,
  Box,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Circle,
  Compass,
  Download,
  Eraser,
  FilePlus2,
  FileText,
  FlaskConical,
  FolderOpen,
  Grid3X3,
  Highlighter,
  LineChart,
  Maximize2,
  Minimize2,
  Minus,
  Moon,
  MousePointer2,
  PenLine,
  Pencil,
  Plus,
  Redo2,
  RotateCw,
  Save,
  Sparkles,
  Square,
  Sticker,
  Sun,
  Table2,
  Trash2,
  TrendingUp,
  Type,
  Undo2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import MathContent from "../../components/MathContent";
import LiveBroadcastBug from "./LiveBroadcastBug";
import {
  docMa,
  MA_MAU_DO_THI,
  MA_MAU_HINH,
  MAX_DOCX_BYTES,
  parseExTest,
  readDocx,
  veSvg,
} from "../../lib/schooli/tich-hop";
import {
  BOARD_H,
  BOARD_STICKERS,
  BOARD_W,
  build2DDiagramSvg,
  build3DSolidSvg,
  buildCustomVariationTableSvg,
  buildFunctionGraphSvg,
  buildStickerSvg,
  buildValueTableSvg,
  createBoardId,
  createEmptyPage,
  createInitialBoardDoc,
  createSampleSabcdPage,
  detectAutoDrawFromPrompt,
  drawPaperBackground,
  drawShapeElement,
  drawSmoothStroke,
  exportBoardToPdf,
  renderPdfPagesToDataUrls,
  svgToDataUri,
  type BoardElement,
  type BoardPage,
  type BoardTool,
  type Diagram2DPreset,
  type GraphicElement,
  type MathBoardDoc,
  type PaperStyle,
  type ShapeElement,
  type Solid3DMeta,
  type Solid3DPreset,
  type StrokeElement,
  type TextElement,
} from "./mathBoardEngine";

interface MathBoardProps {
  roomTitle?: string;
  isFullscreen?: boolean;
  isRecording?: boolean;
  onToggleFullscreen?: () => void;
  onDocChange?: (doc: MathBoardDoc) => void;
  externalDoc?: MathBoardDoc | null;
}

type LeftToolPanel =
  | null
  | "2d"
  | "3d"
  | "autodraw"
  | "graph"
  | "table"
  | "physics"
  | "chemistry"
  | "pdf"
  | "stickers";

const STORAGE_KEY = "d10_math_board_v2";

const INK_SWATCHES = [
  { label: "Mực đen", value: "#0f172a", dot: "#0f172a", defaultWidth: 2.5 },
  { label: "Xanh dương", value: "#1d4ed8", dot: "#2563eb", defaultWidth: 2.5 },
  { label: "Đỏ chữa bài", value: "#dc2626", dot: "#dc2626", defaultWidth: 3.5 },
  { label: "Vàng dạ quang", value: "#eab308", dot: "#facc15", defaultWidth: 16 },
] as const;

const PAPER_LABELS: Record<PaperStyle, string> = {
  ruled: "Giấy kẻ ngang",
  grid: "Giấy ô li",
  blank: "Giấy trắng",
};

function distancePointToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function hitTestEraser(el: BoardElement, x: number, y: number): boolean {
  const radius = 18;
  if (el.kind === "stroke") {
    for (let i = 0; i < el.points.length - 2; i += 2) {
      if (
        distancePointToSegment(
          x,
          y,
          el.points[i]!,
          el.points[i + 1]!,
          el.points[i + 2]!,
          el.points[i + 3]!
        ) <=
        radius + el.width
      ) {
        return true;
      }
    }
    return false;
  }
  if (el.kind === "shape") {
    return (
      distancePointToSegment(x, y, el.x1, el.y1, el.x2, el.y2) <=
        radius + el.width ||
      (x >= Math.min(el.x1, el.x2) - 10 &&
        x <= Math.max(el.x1, el.x2) + 10 &&
        y >= Math.min(el.y1, el.y2) - 10 &&
        y <= Math.max(el.y1, el.y2) + 10 &&
        (el.shape === "rect" || el.shape === "circle"))
    );
  }
  return false;
}

export default function MathBoard({
  roomTitle = "Vở số Toán – Lý – Hóa Điểm 10⁺",
  isFullscreen = false,
  isRecording = false,
  onToggleFullscreen,
  onDocChange,
  externalDoc,
}: MathBoardProps) {
  const [doc, setDoc] = useState<MathBoardDoc>(() => {
    if (typeof window !== "undefined") {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as MathBoardDoc;
          if (parsed && Array.isArray(parsed.pages) && parsed.pages.length > 0) {
            return parsed;
          }
        }
      } catch {
        // dùng trang mẫu mặc định
      }
    }
    return createInitialBoardDoc();
  });

  const [history, setHistory] = useState<BoardPage[][]>([]);
  const [redoStack, setRedoStack] = useState<BoardPage[][]>([]);

  const [tool, setTool] = useState<BoardTool>("pen");
  const [inkColor, setInkColor] = useState<string>("#0f172a");
  const [strokeWidth, setStrokeWidth] = useState<number>(2.5);
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Magic Share (Lark): cho phép HS tự lật xem trang trước mà không bị kéo về trang GV
  const [followPresenter, setFollowPresenter] = useState<boolean>(true);
  const [presenterPageIdx, setPresenterPageIdx] = useState<number | null>(null);

  const [activePanel, setActivePanel] = useState<LeftToolPanel>(null);
  const [showCalculator, setShowCalculator] = useState(false);
  const [calcPos, setCalcPos] = useState<{ x: number; y: number }>({
    x: 24,
    y: 24,
  });
  const [exportingPdf, setExportingPdf] = useState(false);
  const [importingPdf, setImportingPdf] = useState(false);
  const [pdfPageFrom, setPdfPageFrom] = useState(1);
  const [pdfPageTo, setPdfPageTo] = useState(3);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // State công cụ Toán–Lý–Hóa
  const [solidPreset, setSolidPreset] =
    useState<Solid3DPreset>("pyramid-sabcd");
  const [yawDeg, setYawDeg] = useState<number>(28);
  const [pitchDeg, setPitchDeg] = useState<number>(18);
  const [showCrossSection, setShowCrossSection] = useState<boolean>(true);
  const [graphExpr, setGraphExpr] = useState<string>("0.5*x^2; x + 1.5");
  const [autoPrompt, setAutoPrompt] = useState<string>(
    "Cho hình chóp S.ABCD có đáy ABCD là hình vuông cạnh a, SA vuông góc với đáy, gọi H, K là hình chiếu của A lên SB, SD."
  );
  const [autoMode, setAutoMode] = useState<"prompt" | "ve">("prompt");
  const [veInput, setVeInput] = useState<string>(MA_MAU_HINH);

  // State bảng biến thiên / bảng giá trị tùy chỉnh
  const [tableTab, setTableTab] = useState<"bbt" | "val">("bbt");
  const [bbtX, setBbtX] = useState("-∞, -1, 1, +∞");
  const [bbtSigns, setBbtSigns] = useState("+, -, +");
  const [bbtY, setBbtY] = useState("-∞, 2, -2, +∞");
  const [valX, setValX] = useState("-2, -1, 0, 1, 2");
  const [valY, setValY] = useState("2, 0.5, 0, 0.5, 2");

  // Modal gõ chữ & KaTeX
  const [textModal, setTextModal] = useState<{
    x: number;
    y: number;
    editId?: string;
    value: string;
    bold: boolean;
    boxed: boolean;
    fontSize: number;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileImgRef = useRef<HTMLInputElement | null>(null);
  const fileDocxRef = useRef<HTMLInputElement | null>(null);
  const filePdfRef = useRef<HTMLInputElement | null>(null);
  const fileNoteRef = useRef<HTMLInputElement | null>(null);
  const draftStrokeRef = useRef<StrokeElement | null>(null);
  const draftShapeRef = useRef<ShapeElement | null>(null);
  const isDrawingRef = useRef(false);
  const laserTrailRef = useRef<{ x: number; y: number; ts: number }[]>([]);
  const laserRafRef = useRef<number | null>(null);
  const draggingItemRef = useRef<{
    id: string;
    mode: "move" | "resize";
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);
  const lastRevRef = useRef<number>(doc.rev);

  const currentPage =
    doc.pages[doc.activePageIndex] ?? doc.pages[0] ?? createEmptyPage(0);

  const selectedElement = useMemo(
    () => currentPage.elements.find((e) => e.id === selectedId) ?? null,
    [currentPage.elements, selectedId]
  );

  const flashStatus = useCallback((msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 2800);
  }, []);

  // Tự động lưu vở offline vào localStorage (chống mất bài khi F5)
  useEffect(() => {
    try {
      const json = JSON.stringify(doc);
      if (json.length < 3_500_000) {
        localStorage.setItem(STORAGE_KEY, json);
      }
    } catch {
      // vượt hạn mức localStorage khi nhiều ảnh lớn -> bỏ qua im lặng
    }
  }, [doc]);

  // Đồng bộ từ PeerJS (hỗ trợ Magic Share: nếu đang tắt "Theo GV" thì không ép chuyển trang)
  useEffect(() => {
    if (externalDoc && externalDoc.rev > lastRevRef.current) {
      lastRevRef.current = externalDoc.rev;
      setPresenterPageIdx(externalDoc.activePageIndex);
      setDoc((prev) => ({
        ...externalDoc,
        activePageIndex: followPresenter
          ? externalDoc.activePageIndex
          : Math.min(prev.activePageIndex, externalDoc.pages.length - 1),
      }));
    }
  }, [externalDoc, followPresenter]);

  const commitDoc = useCallback(
    (updater: (prev: MathBoardDoc) => MathBoardDoc, pushHistory = true) => {
      setDoc((prev) => {
        if (pushHistory) {
          setHistory((h) => [...h.slice(-24), prev.pages]);
          setRedoStack([]);
        }
        const nextBase = updater(prev);
        const next: MathBoardDoc = { ...nextBase, rev: prev.rev + 1 };
        lastRevRef.current = next.rev;
        onDocChange?.(next);
        return next;
      });
    },
    [onDocChange]
  );

  const updateCurrentPage = useCallback(
    (updater: (page: BoardPage) => BoardPage, pushHistory = true) => {
      commitDoc(
        (prev) => ({
          ...prev,
          pages: prev.pages.map((p, idx) =>
            idx === prev.activePageIndex ? updater(p) : p
          ),
        }),
        pushHistory
      );
    },
    [commitDoc]
  );

  // Vẽ Canvas 60FPS
  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    drawPaperBackground(ctx, currentPage.paper, doc.darkMode);

    for (const el of currentPage.elements) {
      if (el.kind === "shape") drawShapeElement(ctx, el, doc.darkMode);
      if (el.kind === "stroke") drawSmoothStroke(ctx, el, doc.darkMode);
    }

    if (draftStrokeRef.current) {
      drawSmoothStroke(ctx, draftStrokeRef.current, doc.darkMode);
    }
    if (draftShapeRef.current) {
      drawShapeElement(ctx, draftShapeRef.current, doc.darkMode);
    }

    const now = performance.now();
    laserTrailRef.current = laserTrailRef.current.filter(
      (pt) => now - pt.ts < 650
    );
    const trail = laserTrailRef.current;
    if (trail.length > 1) {
      for (let i = 1; i < trail.length; i++) {
        const prev = trail[i - 1]!;
        const curr = trail[i]!;
        const alpha = Math.max(0, 1 - (now - curr.ts) / 650);
        ctx.save();
        ctx.strokeStyle = `rgba(239, 68, 68, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 4 + alpha * 5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.stroke();
        ctx.restore();
      }
      const head = trail[trail.length - 1]!;
      ctx.save();
      ctx.fillStyle = "#ef4444";
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(head.x, head.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }, [currentPage, doc.darkMode]);

  useEffect(() => {
    renderCanvas();
  }, [renderCanvas]);

  const scheduleLaserLoop = useCallback(() => {
    if (laserRafRef.current !== null) return;
    const step = () => {
      renderCanvas();
      if (laserTrailRef.current.length > 0) {
        laserRafRef.current = requestAnimationFrame(step);
      } else {
        laserRafRef.current = null;
      }
    };
    laserRafRef.current = requestAnimationFrame(step);
  }, [renderCanvas]);

  useEffect(() => {
    return () => {
      if (laserRafRef.current !== null)
        cancelAnimationFrame(laserRafRef.current);
    };
  }, []);

  const toBoardPoint = (clientX: number, clientY: number) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * BOARD_W,
      y: ((clientY - rect.top) / rect.height) * BOARD_H,
    };
  };

  // ==================== POINTER EVENTS (WACOM / APPLE PENCIL / CHUỘT) ====================
  const handleCanvasPointerDown = (
    e: React.PointerEvent<HTMLCanvasElement>
  ) => {
    if (tool === "pan") return;
    const pt = toBoardPoint(e.clientX, e.clientY);

    if (tool === "select") {
      setSelectedId(null);
      return;
    }

    if (tool === "text") {
      setTextModal({
        x: Math.max(40, Math.min(BOARD_W - 360, pt.x)),
        y: Math.max(30, Math.min(BOARD_H - 120, pt.y)),
        value: "",
        bold: false,
        boxed: false,
        fontSize: 17,
      });
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;

    if (tool === "laser") {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, ts: performance.now() });
      scheduleLaserLoop();
      return;
    }

    if (tool === "eraser") {
      const hitIds = currentPage.elements
        .filter((el) => hitTestEraser(el, pt.x, pt.y))
        .map((el) => el.id);
      if (hitIds.length > 0) {
        updateCurrentPage((p) => ({
          ...p,
          elements: p.elements.filter((el) => !hitIds.includes(el.id)),
        }));
      }
      return;
    }

    if (tool === "pen" || tool === "highlighter") {
      const isHi = tool === "highlighter";
      const pressureBoost =
        e.pointerType === "pen" && e.pressure > 0
          ? Math.max(0.65, Math.min(1.5, e.pressure * 1.6))
          : 1;
      draftStrokeRef.current = {
        id: createBoardId("st"),
        kind: "stroke",
        color: isHi ? "#facc15" : inkColor,
        width: isHi
          ? Math.max(16, strokeWidth * 3.2)
          : Number((strokeWidth * pressureBoost).toFixed(2)),
        opacity: isHi ? 0.36 : 1,
        points: [pt.x, pt.y],
      };
      renderCanvas();
      return;
    }

    draftShapeRef.current = {
      id: createBoardId("sh"),
      kind: "shape",
      shape: tool,
      x1: pt.x,
      y1: pt.y,
      x2: pt.x,
      y2: pt.y,
      color: inkColor,
      width: strokeWidth,
    };
    renderCanvas();
  };

  const handleCanvasPointerMove = (
    e: React.PointerEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawingRef.current) return;
    const pt = toBoardPoint(e.clientX, e.clientY);

    if (tool === "laser") {
      laserTrailRef.current.push({ x: pt.x, y: pt.y, ts: performance.now() });
      scheduleLaserLoop();
      return;
    }

    if (tool === "eraser") {
      const hitIds = currentPage.elements
        .filter((el) => hitTestEraser(el, pt.x, pt.y))
        .map((el) => el.id);
      if (hitIds.length > 0) {
        updateCurrentPage(
          (p) => ({
            ...p,
            elements: p.elements.filter((el) => !hitIds.includes(el.id)),
          }),
          false
        );
      }
      return;
    }

    if (draftStrokeRef.current) {
      const pts = draftStrokeRef.current.points;
      const lastX = pts[pts.length - 2] ?? 0;
      const lastY = pts[pts.length - 1] ?? 0;
      if (Math.hypot(pt.x - lastX, pt.y - lastY) >= 2.0) {
        pts.push(pt.x, pt.y);
        renderCanvas();
      }
      return;
    }

    if (draftShapeRef.current) {
      draftShapeRef.current.x2 = pt.x;
      draftShapeRef.current.y2 = pt.y;
      renderCanvas();
    }
  };

  const handleCanvasPointerUp = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;

    if (draftStrokeRef.current) {
      const finalized = draftStrokeRef.current;
      draftStrokeRef.current = null;
      updateCurrentPage((p) => ({
        ...p,
        elements: [...p.elements, finalized],
      }));
      return;
    }

    if (draftShapeRef.current) {
      const finalized = draftShapeRef.current;
      draftShapeRef.current = null;
      if (
        Math.hypot(finalized.x2 - finalized.x1, finalized.y2 - finalized.y1) > 4
      ) {
        updateCurrentPage((p) => ({
          ...p,
          elements: [...p.elements, finalized],
        }));
      } else {
        renderCanvas();
      }
    }
  };

  // Kéo thả & đổi cỡ đối tượng (hình/chữ/nhãn dán)
  const startDragOverlay = (
    e: React.PointerEvent,
    el: TextElement | GraphicElement,
    mode: "move" | "resize"
  ) => {
    e.stopPropagation();
    setSelectedId(el.id);
    const pt = toBoardPoint(e.clientX, e.clientY);
    draggingItemRef.current = {
      id: el.id,
      mode,
      startX: pt.x,
      startY: pt.y,
      origX: el.x,
      origY: el.y,
      origW: el.w,
      origH: el.kind === "graphic" ? el.h : 60,
    };

    const onMove = (ev: PointerEvent) => {
      const drag = draggingItemRef.current;
      if (!drag) return;
      const curr = toBoardPoint(ev.clientX, ev.clientY);
      const dx = curr.x - drag.startX;
      const dy = curr.y - drag.startY;
      updateCurrentPage(
        (p) => ({
          ...p,
          elements: p.elements.map((item) => {
            if (item.id !== drag.id) return item;
            if (drag.mode === "move") {
              if (item.kind === "text" || item.kind === "graphic") {
                return {
                  ...item,
                  x: Math.max(10, Math.min(BOARD_W - 80, drag.origX + dx)),
                  y: Math.max(10, Math.min(BOARD_H - 40, drag.origY + dy)),
                };
              }
            } else if (item.kind === "graphic") {
              return {
                ...item,
                w: Math.max(110, Math.min(BOARD_W - 60, drag.origW + dx)),
                h: Math.max(60, Math.min(BOARD_H - 60, drag.origH + dy)),
              };
            } else if (item.kind === "text") {
              return {
                ...item,
                w: Math.max(160, Math.min(BOARD_W - 80, drag.origW + dx)),
              };
            }
            return item;
          }),
        }),
        false
      );
    };

    const onUp = () => {
      draggingItemRef.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Kéo thả cửa sổ nổi Máy tính huy-990 PRO
  const startDragCalc = (e: React.PointerEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const orig = { ...calcPos };
    const onMove = (ev: PointerEvent) => {
      setCalcPos({
        x: Math.max(8, orig.x + (startX - ev.clientX)),
        y: Math.max(8, orig.y + (startY - ev.clientY)),
      });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Xoay 3D trực tiếp ngay trên hình đã chèn lên bảng!
  const updateSelected3D = (patch: Partial<Solid3DMeta>) => {
    if (!selectedElement || selectedElement.kind !== "graphic" || !selectedElement.solid3D) {
      return;
    }
    const nextMeta: Solid3DMeta = { ...selectedElement.solid3D, ...patch };
    const nextSrc = svgToDataUri(
      build3DSolidSvg(
        nextMeta.preset,
        nextMeta.yawDeg,
        nextMeta.pitchDeg,
        nextMeta.showCrossSection
      )
    );
    updateCurrentPage(
      (p) => ({
        ...p,
        elements: p.elements.map((el) =>
          el.id === selectedElement.id && el.kind === "graphic"
            ? { ...el, src: nextSrc, solid3D: nextMeta }
            : el
        ),
      }),
      false
    );
  };

  const handleUndo = useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const prevPages = h[h.length - 1]!;
      setRedoStack((r) => [...r, doc.pages]);
      commitDoc(
        (cur) => ({
          ...cur,
          pages: prevPages,
          activePageIndex: Math.min(cur.activePageIndex, prevPages.length - 1),
        }),
        false
      );
      return h.slice(0, -1);
    });
  }, [commitDoc, doc.pages]);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const nextPages = r[r.length - 1]!;
      setHistory((h) => [...h, doc.pages]);
      commitDoc(
        (cur) => ({
          ...cur,
          pages: nextPages,
          activePageIndex: Math.min(cur.activePageIndex, nextPages.length - 1),
        }),
        false
      );
      return r.slice(0, -1);
    });
  }, [commitDoc, doc.pages]);

  const insertGraphic = useCallback(
    (
      src: string,
      label: string,
      w = 420,
      h = 320,
      opts?: { solid3D?: Solid3DMeta; preserveColorInDark?: boolean }
    ) => {
      const el: GraphicElement = {
        id: createBoardId("gfx"),
        kind: "graphic",
        x:
          Math.round((BOARD_W - w) / 2) +
          Math.round((Math.random() - 0.5) * 70),
        y:
          Math.round((BOARD_H - h) / 2) +
          Math.round((Math.random() - 0.5) * 40),
        w,
        h,
        src,
        label,
        solid3D: opts?.solid3D,
        preserveColorInDark: opts?.preserveColorInDark,
      };
      updateCurrentPage((p) => ({ ...p, elements: [...p.elements, el] }));
      setSelectedId(el.id);
      setTool("select");
      setActivePanel(null);
      flashStatus(`Đã chèn: ${label}`);
    },
    [flashStatus, updateCurrentPage]
  );

  // Phím tắt 1–0 giống Qπote + Ctrl+Z / Ctrl+Y / Ctrl+V dán ảnh
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (!file) continue;
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") {
              insertGraphic(reader.result, "Ảnh chụp đề (Ctrl+V)", 540, 340, {
                preserveColorInDark: true,
              });
            }
          };
          reader.readAsDataURL(file);
          break;
        }
      }
    };

    const shortcutTools: Record<string, BoardTool> = {
      "1": "pen",
      "2": "highlighter",
      "3": "eraser",
      "4": "line",
      "5": "dashed",
      "6": "arrow",
      "7": "rect",
      "8": "circle",
      "9": "select",
      "0": "text",
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      } else if (!e.ctrlKey && !e.metaKey && !e.altKey && shortcutTools[e.key]) {
        setTool(shortcutTools[e.key]!);
      } else if ((e.key === "Delete" || e.key === "Backspace") && selectedId) {
        updateCurrentPage((p) => ({
          ...p,
          elements: p.elements.filter((el) => el.id !== selectedId),
        }));
        setSelectedId(null);
      } else if (e.key === "Escape") {
        setActivePanel(null);
        setTextModal(null);
      }
    };

    window.addEventListener("paste", onPaste);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [handleRedo, handleUndo, insertGraphic, selectedId, updateCurrentPage]);

  // ==================== CHÈN ẢNH / FILE PDF CHỮA BÀI / FILE WORD / LƯU VỞ ====================
  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        insertGraphic(reader.result, file.name, 560, 360, {
          preserveColorInDark: true,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleImportPdfToBoard = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setImportingPdf(true);
    try {
      const rendered = await renderPdfPagesToDataUrls(
        file,
        pdfPageFrom,
        pdfPageTo
      );
      if (rendered.length === 0) {
        flashStatus("Không đọc được trang nào từ tệp PDF.");
        return;
      }
      const newPages: BoardPage[] = rendered.map((r) => ({
        id: createBoardId("pg"),
        title: `${file.name.slice(0, 18)} · Tr.${r.pageNo}`,
        paper: "blank",
        backgroundImage: r.dataUrl,
        elements: [],
      }));
      commitDoc((prev) => ({
        ...prev,
        pages: [...prev.pages, ...newPages],
        activePageIndex: prev.pages.length,
      }));
      setTool("pen");
      setInkColor("#dc2626");
      setActivePanel(null);
      flashStatus(
        `Đã nạp ${newPages.length} trang PDF làm nền — sẵn sàng chữa bài bằng bút đỏ!`
      );
    } catch (err) {
      flashStatus(
        err instanceof Error ? err.message : "Không thể mở file PDF này."
      );
    } finally {
      setImportingPdf(false);
    }
  };

  const handleImportWordToBoard = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (file.size > MAX_DOCX_BYTES) {
      flashStatus("File Word lớn quá 10 MB.");
      return;
    }
    try {
      const buf = await file.arrayBuffer();
      const res = readDocx(new Uint8Array(buf));
      const parsed = parseExTest(res.exTest);
      const textBlocks: TextElement[] = parsed.questions
        .slice(0, 4)
        .map((q, idx) => ({
          id: createBoardId("txt"),
          kind: "text",
          x: 68,
          y: 44 + idx * 170,
          w: 1200,
          text: `Câu ${idx + 1}. ${q.stem}${
            q.choices?.length
              ? "\n" +
                q.choices
                  .map((c, ci) => `${["A", "B", "C", "D"][ci] ?? ci + 1}. ${c}`)
                  .join("   ")
              : ""
          }`,
          color: "#0f172a",
          fontSize: 16,
        }));
      if (textBlocks.length === 0) {
        flashStatus("Chưa đọc được câu hỏi từ file Word này.");
        return;
      }
      updateCurrentPage((p) => ({
        ...p,
        elements: [...p.elements, ...textBlocks],
      }));
      setActivePanel(null);
      flashStatus(`Đã chèn ${textBlocks.length} câu từ ${file.name} lên bảng!`);
    } catch {
      flashStatus("Không đọc được tệp Word (.docx).");
    }
  };

  const handleSaveNotebookFile = () => {
    const blob = new Blob([JSON.stringify(doc)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vo-so-d10-${new Date().toISOString().slice(0, 10)}.d10note`;
    a.click();
    URL.revokeObjectURL(url);
    flashStatus("Đã lưu tệp vở .d10note về máy (mở lại bất cứ lúc nào)!");
  };

  const handleLoadNotebookFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as MathBoardDoc;
        if (!parsed?.pages?.length) throw new Error();
        commitDoc(() => parsed);
        flashStatus(`Đã mở vở số (${parsed.pages.length} trang)!`);
      } catch {
        flashStatus("Tệp vở không hợp lệ.");
      }
    };
    reader.readAsText(file);
  };

  // Xem trước 3D, Đồ thị, Bảng biến thiên, Đọc đề -> Tự vẽ, .ve
  const preview3DSvg = useMemo(
    () =>
      svgToDataUri(
        build3DSolidSvg(solidPreset, yawDeg, pitchDeg, showCrossSection)
      ),
    [solidPreset, yawDeg, pitchDeg, showCrossSection]
  );

  const previewGraphSvg = useMemo(
    () => svgToDataUri(buildFunctionGraphSvg(graphExpr, -5, 5, -4, 4)),
    [graphExpr]
  );

  const previewAutoDraw = useMemo(
    () => detectAutoDrawFromPrompt(autoPrompt),
    [autoPrompt]
  );

  const previewVe = useMemo(() => {
    if (activePanel !== "autodraw" || autoMode !== "ve") return null;
    const model = docMa(veInput);
    if (model.loi.length > 0) {
      return { errors: model.loi, uri: null as string | null };
    }
    return { errors: [] as string[], uri: svgToDataUri(veSvg(model)) };
  }, [activePanel, autoMode, veInput]);

  const previewTableSvg = useMemo(() => {
    if (tableTab === "bbt") {
      return svgToDataUri(
        buildCustomVariationTableSvg(
          bbtX.split(",").map((s) => s.trim()).filter(Boolean),
          bbtSigns.split(",").map((s) => s.trim()).filter(Boolean),
          bbtY.split(",").map((s) => s.trim())
        )
      );
    }
    return svgToDataUri(
      buildValueTableSvg(
        valX.split(",").map((s) => s.trim()).filter(Boolean),
        valY.split(",").map((s) => s.trim()).filter(Boolean)
      )
    );
  }, [tableTab, bbtX, bbtSigns, bbtY, valX, valY]);

  const handleExportPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      const slug = roomTitle
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .slice(0, 32);
      await exportBoardToPdf(doc, `vo-so-${slug || "d10"}.pdf`);
      flashStatus(`Đã xuất PDF độ nét cao (${doc.pages.length} trang)!`);
    } catch {
      flashStatus("Có lỗi khi xuất PDF — vui lòng thử lại.");
    } finally {
      setExportingPdf(false);
    }
  };

  const handleAddPage = () => {
    commitDoc((prev) => {
      const nextPages = [
        ...prev.pages,
        createEmptyPage(prev.pages.length, currentPage.paper),
      ];
      return {
        ...prev,
        pages: nextPages,
        activePageIndex: nextPages.length - 1,
      };
    });
    setSelectedId(null);
  };

  const handleLoadSampleSabcd = () => {
    const sample = createSampleSabcdPage();
    commitDoc((prev) => ({
      ...prev,
      pages: [...prev.pages, sample],
      activePageIndex: prev.pages.length,
    }));
    setTool("select");
    flashStatus("Đã mở trang mẫu Hình chóp S.ABCD (bấm vào hình để xoay 3D!)");
  };

  const cyclePaper = () => {
    const order: PaperStyle[] = ["ruled", "grid", "blank"];
    const next = order[(order.indexOf(currentPage.paper) + 1) % order.length]!;
    updateCurrentPage((p) => ({ ...p, paper: next }));
    flashStatus(`Nền vở: ${PAPER_LABELS[next]}`);
  };

  const saveTextModal = () => {
    if (!textModal) return;
    const trimmed = textModal.value.trim();
    if (!trimmed) {
      setTextModal(null);
      return;
    }
    if (textModal.editId) {
      updateCurrentPage((p) => ({
        ...p,
        elements: p.elements.map((el) =>
          el.id === textModal.editId && el.kind === "text"
            ? {
                ...el,
                text: trimmed,
                bold: textModal.bold,
                boxed: textModal.boxed,
                fontSize: textModal.fontSize,
              }
            : el
        ),
      }));
    } else {
      const newText: TextElement = {
        id: createBoardId("txt"),
        kind: "text",
        x: textModal.x,
        y: textModal.y,
        w: 580,
        text: trimmed,
        color: inkColor,
        fontSize: textModal.fontSize,
        bold: textModal.bold,
        boxed: textModal.boxed,
      };
      updateCurrentPage((p) => ({ ...p, elements: [...p.elements, newText] }));
      setSelectedId(newText.id);
    }
    setTextModal(null);
    setTool("select");
  };

  const overlayElements = currentPage.elements.filter(
    (el): el is TextElement | GraphicElement =>
      el.kind === "text" || el.kind === "graphic"
  );

  return (
    <div
      className={
        "flex flex-col rounded-2xl border overflow-hidden shadow-xl select-none " +
        (doc.darkMode
          ? "bg-slate-900 border-slate-700 text-slate-100"
          : "bg-[#dce5f2] border-slate-300 text-slate-900") +
        (isFullscreen
          ? " fixed inset-0 z-50 rounded-none border-0"
          : " h-full min-h-[620px]")
      }
    >
      {/* ==================== THANH CÔNG CỤ NGANG PHÍA TRÊN (CHUẨN Qπote + PHÍM TẮT 1–0) ==================== */}
      <div
        className={
          "flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 border-b text-xs " +
          (doc.darkMode
            ? "bg-slate-950 border-slate-800"
            : "bg-white/95 border-slate-200")
        }
      >
        <div className="flex flex-wrap items-center gap-0.5">
          <span
            title="D10π — Vở số Toán – Lý – Hóa 60FPS"
            className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 font-black px-2 py-1 text-[11px] mr-1 shadow-2xs"
          >
            D10π
          </span>

          <button
            type="button"
            onClick={cyclePaper}
            title={`Đổi nền giấy (${PAPER_LABELS[currentPage.paper]})`}
            className="p-1.5 rounded-lg hover:bg-slate-200/70 cursor-pointer"
          >
            <Grid3X3 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            title="Hoàn tác (Ctrl+Z)"
            className="p-1.5 rounded-lg hover:bg-slate-200/70 disabled:opacity-30 cursor-pointer"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Làm lại (Ctrl+Y)"
            className="p-1.5 rounded-lg hover:bg-slate-200/70 disabled:opacity-30 cursor-pointer"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <span className="w-px h-5 bg-slate-300 mx-1" />

          {(
            [
              { id: "pen", key: "1", icon: Pencil, title: "Bút viết 60FPS (Phím 1)" },
              { id: "highlighter", key: "2", icon: Highlighter, title: "Dạ quang (Phím 2)" },
              { id: "eraser", key: "3", icon: Eraser, title: "Tẩy nét (Phím 3)" },
              { id: "line", key: "4", icon: Minus, title: "Đoạn thẳng (Phím 4)" },
              { id: "dashed", key: "5", icon: PenLine, title: "Nét đứt 3D (Phím 5)" },
              { id: "arrow", key: "6", icon: ArrowRight, title: "Mũi tên / Vecto (Phím 6)" },
              { id: "rect", key: "7", icon: Square, title: "Hình chữ nhật (Phím 7)" },
              { id: "circle", key: "8", icon: Circle, title: "Đường tròn (Phím 8)" },
              { id: "select", key: "9", icon: MousePointer2, title: "Chọn · Kéo · Xoay 3D (Phím 9)" },
              { id: "text", key: "0", icon: Type, title: "Gõ chữ & KaTeX (Phím 0)" },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={item.title}
                onClick={() => setTool(item.id)}
                className={
                  "relative px-1.5 pt-1 pb-2 rounded-lg transition cursor-pointer flex flex-col items-center " +
                  (active
                    ? "bg-[#0072bc] text-white shadow-2xs ring-1 ring-sky-300"
                    : doc.darkMode
                      ? "text-slate-300 hover:bg-slate-800"
                      : "text-slate-700 hover:bg-slate-100")
                }
              >
                <Icon className="w-3.5 h-3.5" />
                <span
                  className={
                    "text-[8px] font-bold leading-none absolute bottom-0.5 right-1 " +
                    (active ? "text-sky-100" : "text-slate-400")
                  }
                >
                  {item.key}
                </span>
              </button>
            );
          })}
        </div>

        {/* Nhóm phải: Trang + Laser + Zoom + Lưu/Mở vở + F5 + Xuất PDF */}
        <div className="flex flex-wrap items-center gap-1">
          <div
            className={
              "inline-flex items-center rounded-lg border px-1 py-0.5 text-[11px] font-bold " +
              (doc.darkMode
                ? "border-slate-700 bg-slate-900"
                : "border-slate-200 bg-slate-50")
            }
          >
            <button
              type="button"
              disabled={doc.activePageIndex === 0}
              onClick={() => {
                if (presenterPageIdx !== null) setFollowPresenter(false);
                commitDoc(
                  (p) => ({
                    ...p,
                    activePageIndex: Math.max(0, p.activePageIndex - 1),
                  }),
                  false
                );
              }}
              className="p-0.5 disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-1">
              Trang {doc.activePageIndex + 1}/{doc.pages.length}
            </span>
            <button
              type="button"
              disabled={doc.activePageIndex >= doc.pages.length - 1}
              onClick={() => {
                if (presenterPageIdx !== null) setFollowPresenter(false);
                commitDoc(
                  (p) => ({
                    ...p,
                    activePageIndex: Math.min(
                      p.pages.length - 1,
                      p.activePageIndex + 1
                    ),
                  }),
                  false
                );
              }}
              className="p-0.5 disabled:opacity-30 cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {presenterPageIdx !== null && (
            <button
              type="button"
              onClick={() => {
                const next = !followPresenter;
                setFollowPresenter(next);
                if (next) {
                  setDoc((prev) => ({
                    ...prev,
                    activePageIndex: Math.min(
                      presenterPageIdx,
                      prev.pages.length - 1
                    ),
                  }));
                }
              }}
              className={
                "rounded-lg px-2 py-1 text-[10px] font-bold border transition cursor-pointer " +
                (followPresenter
                  ? "bg-sky-50 border-sky-200 text-[#005896]"
                  : "bg-amber-100 border-amber-300 text-amber-900")
              }
              title="Magic Share: tự lật trang xem lại không ảnh hưởng trang giáo viên đang giảng"
            >
              {followPresenter
                ? "Theo GV"
                : `Tự xem (GV ở Tr.${presenterPageIdx + 1})`}
            </button>
          )}

          <button
            type="button"
            onClick={() => setTool(tool === "laser" ? "pen" : "laser")}
            className={
              "inline-flex items-center gap-1 rounded-lg px-2 py-1.5 font-bold transition cursor-pointer " +
              (tool === "laser"
                ? "bg-rose-600 text-white"
                : doc.darkMode
                  ? "bg-slate-800 text-amber-300"
                  : "bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100")
            }
            title="Con trỏ Laser đỏ phát sáng"
          >
            <Wand2 className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Chỉ bút</span>
          </button>

          {/* Zoom */}
          <div className="hidden sm:inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-1 py-0.5 text-[10px] font-bold text-slate-700">
            <button
              type="button"
              onClick={() => setZoomPct((z) => Math.max(75, z - 15))}
              className="p-0.5 hover:text-[#0072bc] cursor-pointer"
              title="Thu nhỏ"
            >
              <ZoomOut className="w-3 h-3" />
            </button>
            <span className="px-1">{zoomPct}%</span>
            <button
              type="button"
              onClick={() => setZoomPct((z) => Math.min(145, z + 15))}
              className="p-0.5 hover:text-[#0072bc] cursor-pointer"
              title="Phóng to"
            >
              <ZoomIn className="w-3 h-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleAddPage}
            className={
              "inline-flex items-center gap-0.5 rounded-lg px-2 py-1.5 font-bold transition cursor-pointer " +
              (doc.darkMode
                ? "bg-slate-800 hover:bg-slate-700"
                : "bg-slate-100 hover:bg-slate-200 text-slate-800")
            }
            title="Thêm trang vở mới"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Trang</span>
          </button>

          {/* Lưu / Mở vở .d10note */}
          <input
            ref={fileNoteRef}
            type="file"
            accept=".d10note,.json"
            onChange={handleLoadNotebookFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={handleSaveNotebookFile}
            className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-600 cursor-pointer"
            title="Lưu vở (.d10note) về máy"
          >
            <Save className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => fileNoteRef.current?.click()}
            className="p-1.5 rounded-lg hover:bg-slate-200/70 text-slate-600 cursor-pointer"
            title="Mở tệp vở (.d10note) đã lưu"
          >
            <FolderOpen className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              updateCurrentPage((p) => ({
                ...p,
                elements: [],
                backgroundImage: undefined,
              }));
              setSelectedId(null);
              flashStatus("Đã lau sạch trang hiện tại.");
            }}
            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
            title="Lau sạch trang"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>

          {onToggleFullscreen && (
            <button
              type="button"
              onClick={onToggleFullscreen}
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              title={isFullscreen ? "Thu gọn" : "Chiếu toàn màn hình (F5)"}
            >
              {isFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          <button
            type="button"
            disabled={exportingPdf}
            onClick={() => void handleExportPdf()}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold px-2.5 py-1.5 shadow-2xs transition cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingPdf ? "Đang xuất..." : "Lưu PDF"}</span>
          </button>
        </div>
      </div>

      {/* ==================== THÂN BẢNG: THANH DỌC TRÁI + VỞ GHI + THANH MỰC PHẢI ==================== */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* THANH CÔNG CỤ DỌC BÊN TRÁI (13 CÔNG CỤ TOÁN – LÝ – HÓA – PDF – NHÃN DÁN – CASIO) */}
        <aside
          className={
            "w-[66px] shrink-0 border-r flex flex-col items-center py-2 gap-1 overflow-y-auto " +
            (doc.darkMode
              ? "bg-slate-950 border-slate-800"
              : "bg-white/95 border-slate-200")
          }
        >
          {(
            [
              {
                key: "2d",
                label: "Hình 2D",
                icon: Compass,
                accent: "text-emerald-600",
                active: activePanel === "2d",
                onClick: () =>
                  setActivePanel(activePanel === "2d" ? null : "2d"),
              },
              {
                key: "3d",
                label: "Hình 3D",
                icon: Box,
                accent: "text-indigo-600",
                active: activePanel === "3d" && solidPreset !== "oxyz",
                onClick: () => {
                  setSolidPreset("pyramid-sabcd");
                  setActivePanel(activePanel === "3d" ? null : "3d");
                },
              },
              {
                key: "oxy",
                label: "Oxy",
                icon: Grid3X3,
                accent: "text-sky-600",
                active: false,
                onClick: () =>
                  insertGraphic(
                    svgToDataUri(build2DDiagramSvg("oxy-grid")),
                    "Hệ trục Oxy",
                    420,
                    330
                  ),
              },
              {
                key: "oxyz",
                label: "Oxyz",
                icon: Box,
                accent: "text-violet-600",
                active: activePanel === "3d" && solidPreset === "oxyz",
                onClick: () => {
                  setSolidPreset("oxyz");
                  setActivePanel("3d");
                },
              },
              {
                key: "autodraw",
                label: "Tự vẽ",
                icon: Sparkles,
                accent: "text-amber-600",
                active: activePanel === "autodraw",
                onClick: () =>
                  setActivePanel(
                    activePanel === "autodraw" ? null : "autodraw"
                  ),
              },
              {
                key: "graph",
                label: "Đồ thị",
                icon: LineChart,
                accent: "text-blue-600",
                active: activePanel === "graph",
                onClick: () =>
                  setActivePanel(activePanel === "graph" ? null : "graph"),
              },
              {
                key: "table",
                label: "Bảng",
                icon: Table2,
                accent: "text-teal-600",
                active: activePanel === "table",
                onClick: () =>
                  setActivePanel(activePanel === "table" ? null : "table"),
              },
              {
                key: "calc",
                label: "Máy tính",
                icon: Calculator,
                accent: "text-slate-700",
                active: showCalculator,
                onClick: () => setShowCalculator((v) => !v),
              },
              {
                key: "physics",
                label: "Vật lý",
                icon: Atom,
                accent: "text-cyan-600",
                active: activePanel === "physics",
                onClick: () =>
                  setActivePanel(activePanel === "physics" ? null : "physics"),
              },
              {
                key: "chemistry",
                label: "Hóa học",
                icon: FlaskConical,
                accent: "text-purple-600",
                active: activePanel === "chemistry",
                onClick: () =>
                  setActivePanel(
                    activePanel === "chemistry" ? null : "chemistry"
                  ),
              },
              {
                key: "pdf",
                label: "PDF/Đề",
                icon: FileText,
                accent: "text-rose-600",
                active: activePanel === "pdf",
                onClick: () =>
                  setActivePanel(activePanel === "pdf" ? null : "pdf"),
              },
              {
                key: "stickers",
                label: "Nhãn dán",
                icon: Sticker,
                accent: "text-orange-500",
                active: activePanel === "stickers",
                onClick: () =>
                  setActivePanel(
                    activePanel === "stickers" ? null : "stickers"
                  ),
              },
              {
                key: "dark",
                label: doc.darkMode ? "Nền sáng" : "Nền tối",
                icon: doc.darkMode ? Sun : Moon,
                accent: doc.darkMode ? "text-amber-400" : "text-slate-600",
                active: doc.darkMode,
                onClick: () =>
                  commitDoc((p) => ({ ...p, darkMode: !p.darkMode }), false),
              },
            ] as const
          ).map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.key}
                type="button"
                onClick={btn.onClick}
                className={
                  "w-14 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 transition cursor-pointer " +
                  (btn.active
                    ? "bg-[#0072bc] text-white shadow-2xs"
                    : doc.darkMode
                      ? "text-slate-300 hover:bg-slate-800"
                      : "text-slate-700 hover:bg-slate-100")
                }
              >
                <Icon
                  className={
                    "w-4 h-4 " + (btn.active ? "text-white" : btn.accent)
                  }
                />
                <span className="text-[9px] font-bold leading-tight text-center">
                  {btn.label}
                </span>
              </button>
            );
          })}
        </aside>

        {/* KHUNG TỜ GIẤY VỞ TRUNG TÂM */}
        <div className="flex-1 relative overflow-auto p-3 sm:p-5 flex items-center justify-center">
          <div
            style={{
              width: `${zoomPct}%`,
              maxWidth: zoomPct <= 100 ? "1180px" : `${(1180 * zoomPct) / 100}px`,
            }}
            className={
              "relative aspect-[5/3] rounded-xl overflow-hidden shadow-xl border transition-[width] duration-150 " +
              (doc.darkMode ? "border-slate-700" : "border-slate-300/90 bg-white")
            }
          >
            {/* Logo truyền hình ĐIỂM 10⁺ ONLINE góc trên bên phải khi chiếu F5 hoặc đang ghi hình */}
            {(isFullscreen || isRecording) && (
              <div className="absolute top-3 right-3 z-30">
                <LiveBroadcastBug
                  isLive
                  isRecording={isRecording}
                  compact={!isFullscreen}
                />
              </div>
            )}

            {/* LỚP 0: TRANG PDF NỀN CHỮA BÀI (NẾU CÓ) */}
            {currentPage.backgroundImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={currentPage.backgroundImage}
                alt="Trang PDF đề bài đang chữa"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none z-0 bg-white"
              />
            )}

            {/* LỚP 1: CANVAS 60 FPS */}
            <canvas
              ref={canvasRef}
              width={BOARD_W}
              height={BOARD_H}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handleCanvasPointerMove}
              onPointerUp={handleCanvasPointerUp}
              onPointerCancel={handleCanvasPointerUp}
              className={
                "absolute inset-0 w-full h-full touch-none z-10 " +
                (currentPage.backgroundImage ? "opacity-95 mix-blend-multiply " : "") +
                (tool === "select"
                  ? "cursor-default"
                  : tool === "text"
                    ? "cursor-text"
                    : tool === "eraser"
                      ? "cursor-cell"
                      : "cursor-crosshair")
              }
            />

            {/* LỚP 2: ĐỐI TƯỢNG SVG / ẢNH / NHÃN DÁN / CHỮ KATEX */}
            <div className="absolute inset-0 pointer-events-none z-20">
              {overlayElements.map((el) => {
                const isSel = selectedId === el.id;
                const leftPct = `${(el.x / BOARD_W) * 100}%`;
                const topPct = `${(el.y / BOARD_H) * 100}%`;
                const widthPct = `${(el.w / BOARD_W) * 100}%`;

                if (el.kind === "graphic") {
                  const heightPct = `${(el.h / BOARD_H) * 100}%`;
                  return (
                    <div
                      key={el.id}
                      onPointerDown={(e) =>
                        tool === "select"
                          ? startDragOverlay(e, el, "move")
                          : undefined
                      }
                      style={{
                        left: leftPct,
                        top: topPct,
                        width: widthPct,
                        height: heightPct,
                      }}
                      className={
                        "absolute group rounded-lg " +
                        (tool === "select"
                          ? "pointer-events-auto cursor-move "
                          : "pointer-events-none ") +
                        (isSel
                          ? "ring-2 ring-[#0072bc] bg-sky-50/15"
                          : "hover:ring-1 hover:ring-sky-400/70")
                      }
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={el.src}
                        alt={el.label ?? "Hình minh họa"}
                        draggable={false}
                        className={
                          "w-full h-full object-contain " +
                          (doc.darkMode && !el.preserveColorInDark
                            ? "invert hue-rotate-180 opacity-95"
                            : "")
                        }
                      />

                      {/* Thanh xoay 3D trực tiếp ngay trên hình 3D khi được chọn! */}
                      {tool === "select" && isSel && el.solid3D && (
                        <div
                          onPointerDown={(e) => e.stopPropagation()}
                          className="absolute -bottom-12 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-slate-900/95 text-white px-3 py-1.5 text-[10px] font-bold flex items-center gap-2 shadow-xl z-30"
                        >
                          <RotateCw className="w-3 h-3 text-amber-400" />
                          <span>Xoay 3D:</span>
                          <input
                            type="range"
                            min={-180}
                            max={180}
                            value={el.solid3D.yawDeg}
                            onChange={(e) =>
                              updateSelected3D({ yawDeg: Number(e.target.value) })
                            }
                            className="w-20 accent-amber-400"
                          />
                          <input
                            type="range"
                            min={-40}
                            max={55}
                            value={el.solid3D.pitchDeg}
                            onChange={(e) =>
                              updateSelected3D({
                                pitchDeg: Number(e.target.value),
                              })
                            }
                            className="w-16 accent-sky-400"
                          />
                        </div>
                      )}

                      {tool === "select" && isSel && (
                        <>
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={() => {
                              updateCurrentPage((p) => ({
                                ...p,
                                elements: p.elements.filter(
                                  (i) => i.id !== el.id
                                ),
                              }));
                              setSelectedId(null);
                            }}
                            className="absolute -top-2.5 -right-2.5 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                            title="Xóa hình"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <div
                            onPointerDown={(e) =>
                              startDragOverlay(e, el, "resize")
                            }
                            className="absolute -bottom-2 -right-2 w-4 h-4 rounded bg-[#0072bc] border-2 border-white cursor-nwse-resize shadow"
                            title="Kéo góc để đổi kích thước"
                          />
                        </>
                      )}
                    </div>
                  );
                }

                return (
                  <div
                    key={el.id}
                    onPointerDown={(e) =>
                      tool === "select"
                        ? startDragOverlay(e, el, "move")
                        : undefined
                    }
                    onDoubleClick={() => {
                      if (tool !== "select") return;
                      setTextModal({
                        x: el.x,
                        y: el.y,
                        editId: el.id,
                        value: el.text,
                        bold: Boolean(el.bold),
                        boxed: Boolean(el.boxed),
                        fontSize: el.fontSize,
                      });
                    }}
                    style={{
                      left: leftPct,
                      top: topPct,
                      width: widthPct,
                      color:
                        doc.darkMode && el.color === "#0f172a"
                          ? "#f8fafc"
                          : el.color,
                      fontSize: `clamp(11px, ${(el.fontSize / BOARD_W) * 100}vw, ${el.fontSize}px)`,
                    }}
                    className={
                      "absolute leading-relaxed whitespace-pre-line " +
                      (el.bold ? "font-extrabold " : "font-medium ") +
                      (el.boxed
                        ? "rounded-xl border-2 border-rose-600 bg-rose-50/90 px-3 py-1.5 shadow-2xs "
                        : "px-1 ") +
                      (tool === "select"
                        ? "pointer-events-auto cursor-move "
                        : "pointer-events-none ") +
                      (isSel ? "ring-2 ring-[#0072bc] rounded-lg" : "")
                    }
                  >
                    <MathContent text={el.text} as="div" />
                    {tool === "select" && isSel && (
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => {
                          updateCurrentPage((p) => ({
                            ...p,
                            elements: p.elements.filter((i) => i.id !== el.id),
                          }));
                          setSelectedId(null);
                        }}
                        className="absolute -top-2.5 -right-2.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center shadow cursor-pointer"
                        title="Xóa khối chữ"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* THANH NỔI CHỌN MÀU MỰC & CỠ NÉT BÊN PHẢI (GIỐNG Qπote) */}
          <div
            className={
              "absolute right-3 top-1/2 -translate-y-1/2 rounded-full border shadow-xl px-1.5 py-2.5 flex flex-col items-center gap-2 z-30 " +
              (doc.darkMode
                ? "bg-slate-900/95 border-slate-700"
                : "bg-white/95 border-slate-200")
            }
          >
            {INK_SWATCHES.map((sw) => {
              const active =
                (sw.value === "#eab308" && tool === "highlighter") ||
                (tool !== "highlighter" &&
                  tool !== "eraser" &&
                  inkColor === sw.value);
              return (
                <button
                  key={sw.value}
                  type="button"
                  title={sw.label}
                  onClick={() => {
                    if (sw.value === "#eab308") {
                      setTool("highlighter");
                    } else {
                      setInkColor(sw.value);
                      setStrokeWidth(sw.defaultWidth);
                      if (tool === "highlighter" || tool === "eraser") {
                        setTool("pen");
                      }
                    }
                  }}
                  className={
                    "flex flex-col items-center gap-0.5 p-1 rounded-full transition cursor-pointer " +
                    (active ? "ring-2 ring-[#0072bc] bg-sky-50" : "")
                  }
                >
                  <span
                    className="w-4 h-4 rounded-full border border-slate-300 shadow-2xs"
                    style={{
                      backgroundColor:
                        doc.darkMode && sw.value === "#0f172a"
                          ? "#f8fafc"
                          : sw.dot,
                    }}
                  />
                  <span className="text-[8px] font-bold text-slate-500">
                    {sw.value === "#eab308" ? "HL" : sw.defaultWidth}
                  </span>
                </button>
              );
            })}

            <div className="w-5 h-px bg-slate-200 my-0.5" />

            {[2, 4, 7].map((w) => (
              <button
                key={w}
                type="button"
                title={`Độ dày nét ${w}px`}
                onClick={() => {
                  setStrokeWidth(w);
                  if (tool === "eraser") setTool("pen");
                }}
                className={
                  "w-6 h-6 rounded-full flex items-center justify-center cursor-pointer " +
                  (strokeWidth === w
                    ? "bg-[#0072bc]/15 ring-1 ring-[#0072bc]"
                    : "hover:bg-slate-100")
                }
              >
                <span
                  className="rounded-full bg-slate-700"
                  style={{ width: w + 3, height: w + 3 }}
                />
              </button>
            ))}

            <button
              type="button"
              title="Tẩy nét (Phím 3)"
              onClick={() => setTool("eraser")}
              className={
                "p-1.5 rounded-full cursor-pointer " +
                (tool === "eraser"
                  ? "bg-rose-600 text-white"
                  : "text-slate-600 hover:bg-slate-100")
              }
            >
              <Eraser className="w-3.5 h-3.5" />
            </button>
          </div>

          {statusMsg && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-40 rounded-full bg-slate-900/95 text-white px-4 py-1.5 text-xs font-semibold shadow-lg">
              {statusMsg}
            </div>
          )}

          {/* ==================== BẢNG CHỌN CÔNG CỤ TRÁI ==================== */}
          {activePanel && (
            <div className="absolute left-3 top-3 z-40 w-[350px] sm:w-[420px] max-h-[88%] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl p-4 text-slate-900 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-[#005896]">
                  {activePanel === "2d" && "Hình học phẳng 2D (6 mẫu chuẩn)"}
                  {activePanel === "3d" && "Hình không gian 3D & Oxyz xoay 360°"}
                  {activePanel === "autodraw" &&
                    "Đọc đề → Tự vẽ 2D/3D (Offline) & Mã .ve"}
                  {activePanel === "graph" && "Vẽ Đồ thị hàm số y = f(x)"}
                  {activePanel === "table" && "Bảng biến thiên & Bảng giá trị"}
                  {activePanel === "physics" && "Sơ đồ Vật lý (5 bộ chuẩn)"}
                  {activePanel === "chemistry" &&
                    "Hóa học (Cấu tạo · Dụng cụ · pH · Dãy KL)"}
                  {activePanel === "pdf" &&
                    "Chữa PDF trực tiếp · Chèn Word · Ảnh đề"}
                  {activePanel === "stickers" && "Nhãn dán chấm bài & nhấn mạnh"}
                </h3>
                <button
                  type="button"
                  onClick={() => setActivePanel(null)}
                  className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* 2D */}
              {activePanel === "2d" && (
                <div className="grid grid-cols-2 gap-2.5">
                  {(
                    [
                      { id: "right-triangle", name: "Tam giác vuông + AH" },
                      { id: "isosceles-triangle", name: "Tam giác cân / đều" },
                      { id: "circle-inscribed", name: "Đường tròn · Tứ giác NT" },
                      { id: "parallelogram", name: "Hình bình hành ABCD" },
                      { id: "trapezoid", name: "Hình thang + Đường cao" },
                      { id: "oxy-grid", name: "Hệ trục tọa độ Oxy" },
                    ] as { id: Diagram2DPreset; name: string }[]
                  ).map((item) => {
                    const uri = svgToDataUri(build2DDiagramSvg(item.id));
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => insertGraphic(uri, item.name, 380, 275)}
                        className="rounded-xl border border-slate-200 hover:border-[#0072bc] bg-slate-50/70 p-2 text-center space-y-1 cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={uri}
                          alt={item.name}
                          className="h-20 w-full object-contain bg-white rounded-lg p-1"
                        />
                        <div className="text-[11px] font-bold text-slate-800">
                          {item.name}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* 3D + OXYZ XOAY 360° */}
              {activePanel === "3d" && (
                <div className="space-y-3">
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "pyramid-sabcd", label: "Chóp S.ABCD" },
                        { id: "pyramid-sabc", label: "Chóp S.ABC" },
                        { id: "tetrahedron", label: "Tứ diện đều" },
                        { id: "cube", label: "Lập phương" },
                        { id: "prism-abc", label: "Lăng trụ" },
                        { id: "cylinder", label: "Hình trụ" },
                        { id: "cone", label: "Hình nón" },
                        { id: "sphere", label: "Mặt cầu" },
                        { id: "oxyz", label: "Trục Oxyz" },
                      ] as { id: Solid3DPreset; label: string }[]
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSolidPreset(item.id)}
                        className={
                          "rounded-lg px-2 py-1.5 text-[11px] font-bold border cursor-pointer " +
                          (solidPreset === item.id
                            ? "bg-[#0072bc] text-white border-[#0072bc]"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100")
                        }
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>

                  <div
                    onPointerDown={(e) => {
                      e.preventDefault();
                      const startX = e.clientX;
                      const startY = e.clientY;
                      const startYaw = yawDeg;
                      const startPitch = pitchDeg;
                      const onMove = (ev: PointerEvent) => {
                        const dx = ev.clientX - startX;
                        const dy = ev.clientY - startY;
                        let nextYaw = Math.round(startYaw + dx * 0.9);
                        while (nextYaw > 180) nextYaw -= 360;
                        while (nextYaw < -180) nextYaw += 360;
                        const nextPitch = Math.max(
                          -45,
                          Math.min(60, Math.round(startPitch + dy * 0.6))
                        );
                        setYawDeg(nextYaw);
                        setPitchDeg(nextPitch);
                      };
                      const onUp = () => {
                        window.removeEventListener("pointermove", onMove);
                        window.removeEventListener("pointerup", onUp);
                      };
                      window.addEventListener("pointermove", onMove);
                      window.addEventListener("pointerup", onUp);
                    }}
                    className="relative rounded-xl border border-slate-200 bg-slate-50 p-2 flex items-center justify-center cursor-grab active:cursor-grabbing select-none touch-none"
                    title="Kéo chuột trực tiếp lên hình để xoay 3D 360°"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preview3DSvg}
                      alt="Xem trước hình 3D"
                      draggable={false}
                      className="h-44 w-auto object-contain pointer-events-none"
                    />
                    <span className="pointer-events-none absolute bottom-1.5 right-2 rounded-md bg-white/85 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 border border-slate-200/80">
                      Kéo để xoay 360°
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <label className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-600">
                        Xoay ngang ({yawDeg}°)
                      </span>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={yawDeg}
                        onChange={(e) => setYawDeg(Number(e.target.value))}
                        className="w-48 accent-[#0072bc]"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-600">
                        Góc nghiêng ({pitchDeg}°)
                      </span>
                      <input
                        type="range"
                        min={-45}
                        max={60}
                        value={pitchDeg}
                        onChange={(e) => setPitchDeg(Number(e.target.value))}
                        className="w-48 accent-[#0072bc]"
                      />
                    </label>
                    <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={showCrossSection}
                        onChange={(e) => setShowCrossSection(e.target.checked)}
                        className="accent-[#0072bc]"
                      />
                      <span>Hiện thiết diện / đường cao / vectơ nổi bật</span>
                    </label>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        insertGraphic(
                          preview3DSvg,
                          `Hình 3D ${solidPreset}`,
                          430,
                          350,
                          {
                            solid3D: {
                              preset: solidPreset,
                              yawDeg,
                              pitchDeg,
                              showCrossSection,
                            },
                          }
                        )
                      }
                      className="flex-1 rounded-xl bg-[#0072bc] hover:bg-[#005896] text-white font-bold text-xs py-2.5 cursor-pointer"
                    >
                      Chèn hình (xoay tiếp 360° trên bảng)
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadSampleSabcd}
                      className="rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 font-bold text-xs px-3 py-2.5 cursor-pointer"
                      title="Mở trang bài giảng mẫu S.ABCD hoàn chỉnh"
                    >
                      Bài mẫu
                    </button>
                  </div>
                </div>
              )}

              {/* ĐỌC ĐỀ -> TỰ VẼ 2D/3D (OFFLINE) & TỰ VẼ .VE */}
              {activePanel === "autodraw" && (
                <div className="space-y-3">
                  <div className="inline-flex rounded-lg bg-slate-100 p-1 text-xs w-full">
                    <button
                      type="button"
                      onClick={() => setAutoMode("prompt")}
                      className={
                        "flex-1 py-1.5 rounded-md font-bold cursor-pointer " +
                        (autoMode === "prompt"
                          ? "bg-white text-[#0072bc] shadow-2xs"
                          : "text-slate-600")
                      }
                    >
                      Đọc đề → Tự vẽ 2D/3D
                    </button>
                    <button
                      type="button"
                      onClick={() => setAutoMode("ve")}
                      className={
                        "flex-1 py-1.5 rounded-md font-bold cursor-pointer " +
                        (autoMode === "ve"
                          ? "bg-white text-[#0072bc] shadow-2xs"
                          : "text-slate-600")
                      }
                    >
                      Mã tự vẽ .ve (Schooli)
                    </button>
                  </div>

                  {autoMode === "prompt" ? (
                    <div className="space-y-2.5">
                      <p className="text-[11px] text-slate-500">
                        Dán đề bài Toán / Lý / Hóa vào đây — hệ thống tự nhận diện hình chóp 3D, đồ thị parabol, đường tròn, mạch RLC hay vòng Benzen <strong>tức thì không cần mạng</strong>:
                      </p>
                      <textarea
                        rows={3}
                        value={autoPrompt}
                        onChange={(e) => setAutoPrompt(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 p-2.5 text-xs text-slate-800"
                      />
                      <div className="rounded-xl border border-sky-200 bg-sky-50/40 p-2 text-center space-y-1">
                        <div className="text-[11px] font-bold text-[#005896]">
                          Gợi ý hình: {previewAutoDraw.title}
                        </div>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={previewAutoDraw.src}
                          alt={previewAutoDraw.title}
                          className="h-36 w-auto mx-auto object-contain bg-white rounded-lg p-1"
                        />
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            insertGraphic(
                              previewAutoDraw.src,
                              previewAutoDraw.title,
                              previewAutoDraw.w,
                              previewAutoDraw.h,
                              { solid3D: previewAutoDraw.solid3D }
                            )
                          }
                          className="flex-1 rounded-xl bg-[#0072bc] hover:bg-[#005896] text-white font-bold text-xs py-2 cursor-pointer"
                        >
                          Chỉ chèn hình
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const txt: TextElement = {
                              id: createBoardId("txt"),
                              kind: "text",
                              x: 68,
                              y: 48,
                              w: 1220,
                              text: autoPrompt.trim(),
                              color: "#0f172a",
                              fontSize: 16,
                              bold: true,
                            };
                            const gfx: GraphicElement = {
                              id: createBoardId("gfx"),
                              kind: "graphic",
                              x: 92,
                              y: 158,
                              w: previewAutoDraw.w,
                              h: previewAutoDraw.h,
                              src: previewAutoDraw.src,
                              label: previewAutoDraw.title,
                              solid3D: previewAutoDraw.solid3D,
                            };
                            updateCurrentPage((p) => ({
                              ...p,
                              elements: [...p.elements, txt, gfx],
                            }));
                            setSelectedId(gfx.id);
                            setTool("select");
                            setActivePanel(null);
                            flashStatus(
                              `Đã chèn Đề bài + Hình ${previewAutoDraw.title}!`
                            );
                          }}
                          className="flex-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2 cursor-pointer"
                        >
                          Chèn cả Đề + Hình
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => setVeInput(MA_MAU_HINH)}
                          className="rounded-lg bg-slate-100 hover:bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 cursor-pointer"
                        >
                          Mẫu Đường tròn
                        </button>
                        <button
                          type="button"
                          onClick={() => setVeInput(MA_MAU_DO_THI)}
                          className="rounded-lg bg-slate-100 hover:bg-sky-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 cursor-pointer"
                        >
                          Mẫu Parabol
                        </button>
                      </div>
                      <textarea
                        rows={5}
                        value={veInput}
                        onChange={(e) => setVeInput(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 p-2 text-xs font-mono text-slate-800"
                      />
                      {previewVe?.errors.length ? (
                        <div className="text-[11px] text-rose-600 space-y-0.5">
                          {previewVe.errors.map((err, i) => (
                            <div key={i}>• {err}</div>
                          ))}
                        </div>
                      ) : previewVe?.uri ? (
                        <>
                          <div className="rounded-xl border border-slate-200 p-2 bg-slate-50 flex justify-center">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={previewVe.uri}
                              alt="Hình vẽ .ve"
                              className="h-36 w-auto object-contain"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              insertGraphic(
                                previewVe.uri!,
                                "Hình vẽ .ve",
                                380,
                                300
                              )
                            }
                            className="w-full rounded-xl bg-[#0072bc] hover:bg-[#005896] text-white font-bold text-xs py-2 cursor-pointer"
                          >
                            Chèn hình .ve lên bảng
                          </button>
                        </>
                      ) : null}
                    </div>
                  )}
                </div>
              )}

              {/* ĐỒ THỊ */}
              {activePanel === "graph" && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Nhập hàm số (nhiều hàm ngăn cách bởi <code>;</code>):
                    </label>
                    <input
                      type="text"
                      value={graphExpr}
                      onChange={(e) => setGraphExpr(e.target.value)}
                      placeholder="VD: 0.5*x^2; x + 1.5"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900"
                    />
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {[
                        { label: "Parabol & ĐT", val: "0.5*x^2; x + 1.5" },
                        { label: "Bậc 3", val: "0.25*x^3 - 1.5*x" },
                        { label: "Trùng phương", val: "0.25*x^4 - 1.5*x^2 + 1" },
                        { label: "Phân thức", val: "(x+1)/(x-1)" },
                        { label: "sin(x)", val: "2*sin(x)" },
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => setGraphExpr(p.val)}
                          className="rounded bg-slate-100 hover:bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700 cursor-pointer"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-1.5 bg-slate-50 flex justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewGraphSvg}
                      alt="Xem trước đồ thị"
                      className="h-44 w-auto object-contain"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      insertGraphic(
                        previewGraphSvg,
                        `Đồ thị y = ${graphExpr}`,
                        440,
                        345
                      )
                    }
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0072bc] hover:bg-[#005896] text-white font-bold text-xs py-2.5 cursor-pointer"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>Chèn đồ thị lên bảng</span>
                  </button>
                </div>
              )}

              {/* BẢNG BIẾN THIÊN & BẢNG GIÁ TRỊ TÙY CHỈNH */}
              {activePanel === "table" && (
                <div className="space-y-3 text-xs">
                  <div className="inline-flex rounded-lg bg-slate-100 p-1 w-full">
                    <button
                      type="button"
                      onClick={() => setTableTab("bbt")}
                      className={
                        "flex-1 py-1.5 rounded-md font-bold cursor-pointer " +
                        (tableTab === "bbt"
                          ? "bg-white text-[#0072bc] shadow-2xs"
                          : "text-slate-600")
                      }
                    >
                      Bảng biến thiên
                    </button>
                    <button
                      type="button"
                      onClick={() => setTableTab("val")}
                      className={
                        "flex-1 py-1.5 rounded-md font-bold cursor-pointer " +
                        (tableTab === "val"
                          ? "bg-white text-[#0072bc] shadow-2xs"
                          : "text-slate-600")
                      }
                    >
                      Bảng giá trị (x, y)
                    </button>
                  </div>

                  {tableTab === "bbt" ? (
                    <div className="space-y-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500">
                          Các mốc x (ngăn cách dấu phẩy):
                        </label>
                        <input
                          type="text"
                          value={bbtX}
                          onChange={(e) => setBbtX(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-slate-500">
                            Dấu y&apos; (+ / -):
                          </label>
                          <input
                            type="text"
                            value={bbtSigns}
                            onChange={(e) => setBbtSigns(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-500">
                            Giá trị y tương ứng:
                          </label>
                          <input
                            type="text"
                            value={bbtY}
                            onChange={(e) => setBbtY(e.target.value)}
                            className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500">
                          Hàng x:
                        </label>
                        <input
                          type="text"
                          value={valX}
                          onChange={(e) => setValX(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-500">
                          Hàng y:
                        </label>
                        <input
                          type="text"
                          value={valY}
                          onChange={(e) => setValY(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl border border-slate-200 p-2 bg-slate-50 flex justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewTableSvg}
                      alt="Xem trước bảng"
                      className="max-h-36 w-auto object-contain"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      insertGraphic(
                        previewTableSvg,
                        tableTab === "bbt" ? "Bảng biến thiên" : "Bảng giá trị",
                        tableTab === "bbt" ? 500 : 440,
                        tableTab === "bbt" ? 200 : 112
                      )
                    }
                    className="w-full rounded-xl bg-[#0072bc] hover:bg-[#005896] text-white font-bold text-xs py-2.5 cursor-pointer"
                  >
                    Chèn bảng lên vở
                  </button>
                </div>
              )}

              {/* VẬT LÝ */}
              {activePanel === "physics" && (
                <div className="space-y-2">
                  {(
                    [
                      { id: "physics-circuit", name: "Mạch điện xoay chiều R-L-C", h: 205 },
                      { id: "physics-incline", name: "Mặt phẳng nghiêng & Phân tích lực", h: 235 },
                      { id: "physics-lens", name: "Thấu kính hội tụ & Tia sáng", h: 220 },
                      { id: "physics-pendulum", name: "Con lắc đơn & Trọng lực", h: 260 },
                      { id: "physics-wave", name: "Đồ thị Sóng cơ / Dao động điều hòa", h: 205 },
                    ] as { id: Diagram2DPreset; name: string; h: number }[]
                  ).map((item) => {
                    const uri = svgToDataUri(build2DDiagramSvg(item.id));
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => insertGraphic(uri, item.name, 420, item.h)}
                        className="w-full rounded-xl border border-slate-200 hover:border-[#0072bc] bg-slate-50/70 p-2 flex items-center gap-3 text-left cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={uri}
                          alt={item.name}
                          className="h-14 w-24 object-contain bg-white rounded-lg p-1 shrink-0"
                        />
                        <span className="text-xs font-bold text-slate-800">
                          {item.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* HÓA HỌC */}
              {activePanel === "chemistry" && (
                <div className="space-y-2">
                  {(
                    [
                      { id: "chem-benzene", name: "Vòng Benzen (C₆H₆)", w: 280, h: 245 },
                      { id: "chem-ethanol", name: "Công thức cấu tạo Etanol (C₂H₅OH)", w: 420, h: 190 },
                      { id: "chem-lab", name: "Bình tam giác & Ống nghiệm thí nghiệm", w: 360, h: 250 },
                      { id: "chem-ph", name: "Thang đo pH (Axit · Trung tính · Base)", w: 460, h: 150 },
                      { id: "chem-reactivity", name: "Dãy hoạt động hóa học kim loại (K → Au)", w: 560, h: 120 },
                    ] as { id: Diagram2DPreset; name: string; w: number; h: number }[]
                  ).map((item) => {
                    const uri = svgToDataUri(build2DDiagramSvg(item.id));
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          insertGraphic(uri, item.name, item.w, item.h, {
                            preserveColorInDark: true,
                          })
                        }
                        className="w-full rounded-xl border border-slate-200 hover:border-purple-500 bg-slate-50/70 p-2 flex items-center gap-3 text-left cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={uri}
                          alt={item.name}
                          className="h-14 w-24 object-contain bg-white rounded-lg p-1 shrink-0"
                        />
                        <span className="text-xs font-bold text-slate-800">
                          {item.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* CHỮA PDF / CẮT TRANG PDF / CHÈN WORD / ẢNH ĐỀ */}
              {activePanel === "pdf" && (
                <div className="space-y-3 text-xs">
                  <input
                    ref={filePdfRef}
                    type="file"
                    accept=".pdf"
                    onChange={(e) => void handleImportPdfToBoard(e)}
                    className="hidden"
                  />
                  <input
                    ref={fileImgRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageFile}
                    className="hidden"
                  />
                  <input
                    ref={fileDocxRef}
                    type="file"
                    accept=".docx"
                    onChange={(e) => void handleImportWordToBoard(e)}
                    className="hidden"
                  />

                  <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 space-y-2.5">
                    <div className="font-extrabold text-rose-900">
                      Chữa &amp; Cắt đề PDF trực tiếp trên bảng
                    </div>
                    <p className="text-[11px] text-rose-800/90 leading-relaxed">
                      Chọn khoảng trang PDF muốn cắt (tối đa 6 trang/lần) — mỗi trang PDF tự trải thành nền vở để thầy khoanh chữa bằng bút đỏ rồi bấm <strong>Lưu PDF</strong> gửi lại lớp!
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-700">Từ trang:</span>
                      <input
                        type="number"
                        min={1}
                        value={pdfPageFrom}
                        onChange={(e) =>
                          setPdfPageFrom(Math.max(1, Number(e.target.value) || 1))
                        }
                        className="w-16 rounded-lg border border-rose-300 bg-white px-2 py-1 text-xs font-bold"
                      />
                      <span className="font-semibold text-slate-700">đến:</span>
                      <input
                        type="number"
                        min={pdfPageFrom}
                        value={pdfPageTo}
                        onChange={(e) =>
                          setPdfPageTo(
                            Math.max(pdfPageFrom, Number(e.target.value) || pdfPageFrom)
                          )
                        }
                        className="w-16 rounded-lg border border-rose-300 bg-white px-2 py-1 text-xs font-bold"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={importingPdf}
                      onClick={() => filePdfRef.current?.click()}
                      className="w-full rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold py-2.5 cursor-pointer"
                    >
                      {importingPdf
                        ? "Đang dựng trang PDF..."
                        : "Mở file PDF để chữa bài"}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => fileImgRef.current?.click()}
                    className="w-full rounded-xl border-2 border-dashed border-sky-300 bg-sky-50/60 hover:bg-sky-100/70 p-3 text-center space-y-0.5 cursor-pointer"
                  >
                    <div className="font-extrabold text-[#005896]">
                      Chèn ảnh đề bài (.png, .jpg)
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Hoặc chụp màn hình rồi bấm <strong>Ctrl + V</strong> dán thẳng!
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => fileDocxRef.current?.click()}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0072bc] hover:bg-[#005896] text-white font-bold py-2.5 cursor-pointer"
                  >
                    <FilePlus2 className="w-4 h-4" />
                    <span>Nhập câu hỏi từ file Word (.docx)</span>
                  </button>
                </div>
              )}

              {/* NHÃN DÁN CHẤM BÀI (STICKERS) */}
              {activePanel === "stickers" && (
                <div className="grid grid-cols-2 gap-2">
                  {BOARD_STICKERS.map((st) => {
                    const uri = svgToDataUri(buildStickerSvg(st));
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          insertGraphic(uri, st.label, 250, 62, {
                            preserveColorInDark: true,
                          })
                        }
                        className="rounded-xl border border-slate-200 hover:border-amber-400 p-1.5 bg-slate-50 hover:bg-amber-50/40 cursor-pointer"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={uri}
                          alt={st.label}
                          className="w-full h-11 object-contain"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== CỬA SỔ NỔI MÁY TÍNH HUY-990 PRO (KÉO THẢ ĐƯỢC) ==================== */}
          {showCalculator && (
            <div
              style={{ right: `${calcPos.x}px`, bottom: `${calcPos.y}px` }}
              className="absolute z-40 w-[340px] sm:w-[390px] h-[520px] rounded-2xl bg-slate-950 border-2 border-sky-500/70 shadow-2xl flex flex-col overflow-hidden"
            >
              <div
                onPointerDown={startDragCalc}
                className="px-3 py-2 bg-slate-900 border-b border-slate-700 flex items-center justify-between text-xs text-white font-bold cursor-move"
                title="Giữ và kéo thanh này để di chuyển máy tính"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Calculator className="w-4 h-4 text-amber-400" />
                  <span>huy-990 PRO (kéo để di chuyển)</span>
                </span>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() => setShowCalculator(false)}
                  className="p-1 rounded hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <iframe
                src="/calculator?embed=1"
                title="Máy tính huy-990 PRO"
                className="flex-1 w-full bg-slate-950 border-0"
              />
            </div>
          )}

          {/* ==================== MODAL SOẠN CHỮ & CÔNG THỨC KATEX ==================== */}
          {textModal && (
            <div className="absolute inset-0 z-50 bg-slate-950/45 flex items-center justify-center p-4">
              <div className="w-full max-w-lg rounded-2xl bg-white border border-slate-200 shadow-2xl p-4 text-slate-900 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    Gõ chữ &amp; Công thức KaTeX (đặt trong <code>$...$</code>)
                  </h3>
                  <button
                    type="button"
                    onClick={() => setTextModal(null)}
                    className="p-1 rounded hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <textarea
                  rows={4}
                  autoFocus
                  value={textModal.value}
                  onChange={(e) =>
                    setTextModal({ ...textModal, value: e.target.value })
                  }
                  placeholder="VD: Ta có $d(A,(SBC)) = AH = \dfrac{a\sqrt{6}}{3}$"
                  className="w-full rounded-xl border border-slate-300 p-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-[#0072bc]"
                />

                {textModal.value.trim() && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 text-sm">
                    <div className="text-[10px] font-bold text-slate-400 uppercase mb-1">
                      Xem trước KaTeX:
                    </div>
                    <MathContent text={textModal.value} as="div" />
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-3">
                    <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={textModal.bold}
                        onChange={(e) =>
                          setTextModal({ ...textModal, bold: e.target.checked })
                        }
                      />
                      <span>In đậm</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={textModal.boxed}
                        onChange={(e) =>
                          setTextModal({
                            ...textModal,
                            boxed: e.target.checked,
                          })
                        }
                      />
                      <span>Đóng khung đỏ</span>
                    </label>
                    <select
                      value={textModal.fontSize}
                      onChange={(e) =>
                        setTextModal({
                          ...textModal,
                          fontSize: Number(e.target.value),
                        })
                      }
                      className="rounded border border-slate-300 px-2 py-1 text-xs"
                    >
                      <option value={15}>Cỡ nhỏ (15px)</option>
                      <option value={17}>Cỡ vừa (17px)</option>
                      <option value={22}>Tiêu đề (22px)</option>
                    </select>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setTextModal(null)}
                      className="rounded-lg bg-slate-100 hover:bg-slate-200 px-3 py-1.5 font-bold text-slate-700 cursor-pointer"
                    >
                      Hủy
                    </button>
                    <button
                      type="button"
                      onClick={saveTextModal}
                      className="rounded-lg bg-[#0072bc] hover:bg-[#005896] text-white px-4 py-1.5 font-bold cursor-pointer"
                    >
                      Đưa lên bảng
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
