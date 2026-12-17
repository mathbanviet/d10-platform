"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Check,
  Cpu,
  Maximize2,
  Minimize2,
  Move,
  RotateCcw,
  RotateCw,
  Undo2,
  X,
  Zap,
} from "lucide-react";
import {
  GpuLiquifySession,
  type LiquifyBrushMode,
} from "./webglFilterEngine";

interface LiquifyGpuModalProps {
  layerName: string;
  sourceCanvas: HTMLCanvasElement;
  onApply: (resultCanvas: HTMLCanvasElement, usedGpu: boolean) => void;
  onClose: () => void;
}

const BRUSH_MODES: {
  id: LiquifyBrushMode;
  label: string;
  short: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "push",
    label: "Forward Warp (Đẩy)",
    short: "Đẩy",
    icon: <Move className="w-3.5 h-3.5" />,
  },
  {
    id: "bloat",
    label: "Bloat (Phồng to)",
    short: "Phồng",
    icon: <Maximize2 className="w-3.5 h-3.5" />,
  },
  {
    id: "pucker",
    label: "Pucker (Thu nhỏ)",
    short: "Thu nhỏ",
    icon: <Minimize2 className="w-3.5 h-3.5" />,
  },
  {
    id: "twirl-cw",
    label: "Twirl CW (Xoáy phải)",
    short: "Xoáy phải",
    icon: <RotateCw className="w-3.5 h-3.5" />,
  },
  {
    id: "twirl-ccw",
    label: "Twirl CCW (Xoáy trái)",
    short: "Xoáy trái",
    icon: <RotateCcw className="w-3.5 h-3.5" />,
  },
];

/** Fallback CPU đơn giản nếu trình duyệt không hỗ trợ WebGL2 */
function applyCpuLiquifyDab(
  canvas: HTMLCanvasElement,
  cx: number,
  cy: number,
  dx: number,
  dy: number,
  radius: number,
  strength: number,
  mode: LiquifyBrushMode
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const r = Math.max(4, Math.round(radius));
  const x0 = Math.max(0, Math.floor(cx - r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const x1 = Math.min(canvas.width - 1, Math.ceil(cx + r));
  const y1 = Math.min(canvas.height - 1, Math.ceil(cy + r));
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  if (bw <= 2 || bh <= 2) return;

  const img = ctx.getImageData(x0, y0, bw, bh);
  const src = new Uint8ClampedArray(img.data);
  const dst = img.data;
  const lcx = cx - x0;
  const lcy = cy - y0;

  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const vx = x - lcx;
      const vy = y - lcy;
      const dist = Math.hypot(vx, vy);
      if (dist >= r) continue;
      const norm = dist / r;
      const falloff = Math.pow(1 - norm * norm, 2);
      let sx = x;
      let sy = y;

      if (mode === "push") {
        sx = x - dx * falloff * strength;
        sy = y - dy * falloff * strength;
      } else if (mode === "bloat") {
        sx = lcx + vx * (1 - 0.2 * falloff * strength);
        sy = lcy + vy * (1 - 0.2 * falloff * strength);
      } else if (mode === "pucker") {
        sx = lcx + vx * (1 + 0.26 * falloff * strength);
        sy = lcy + vy * (1 + 0.26 * falloff * strength);
      } else {
        const dir = mode === "twirl-cw" ? -1 : 1;
        const ang = dir * falloff * 0.4 * strength;
        const s = Math.sin(ang);
        const c = Math.cos(ang);
        sx = lcx + vx * c - vy * s;
        sy = lcy + vx * s + vy * c;
      }

      const ix = Math.max(0, Math.min(bw - 1, Math.round(sx)));
      const iy = Math.max(0, Math.min(bh - 1, Math.round(sy)));
      const dIdx = (y * bw + x) * 4;
      const sIdx = (iy * bw + ix) * 4;
      dst[dIdx] = src[sIdx] ?? 0;
      dst[dIdx + 1] = src[sIdx + 1] ?? 0;
      dst[dIdx + 2] = src[sIdx + 2] ?? 0;
      dst[dIdx + 3] = src[sIdx + 3] ?? 255;
    }
  }
  ctx.putImageData(img, x0, y0);
}

export default function LiquifyGpuModal({
  layerName,
  sourceCanvas,
  onApply,
  onClose,
}: LiquifyGpuModalProps) {
  const [mode, setMode] = useState<LiquifyBrushMode>("push");
  const [brushRadius, setBrushRadius] = useState<number>(() =>
    Math.max(24, Math.min(220, Math.round(Math.min(sourceCanvas.width, sourceCanvas.height) * 0.1)))
  );
  const [strength, setStrength] = useState<number>(0.65);
  const [isGpu, setIsGpu] = useState<boolean>(true);
  const [strokeCount, setStrokeCount] = useState<number>(0);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const sessionRef = useRef<GpuLiquifySession | null>(null);
  const drawingRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    canvas.width = sourceCanvas.width;
    canvas.height = sourceCanvas.height;
    const ctx = canvas.getContext("2d");
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
    ctx?.drawImage(sourceCanvas, 0, 0);

    const session = new GpuLiquifySession(sourceCanvas);
    sessionRef.current = session;
    setIsGpu(session.isGpu);
    if (session.isGpu) {
      session.renderToCanvas(canvas);
    }

    return () => {
      session.dispose();
      sessionRef.current = null;
    };
  }, [sourceCanvas]);

  const toCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
    const y = ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;
    return { x, y };
  };

  const applyPoint = (x: number, y: number, dx: number, dy: number) => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const session = sessionRef.current;
    if (session && session.isGpu) {
      session.applyDab(x, y, dx, dy, brushRadius, strength, mode);
      session.renderToCanvas(canvas);
    } else {
      applyCpuLiquifyDab(canvas, x, y, dx, dy, brushRadius, strength, mode);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toCanvasCoords(e);
    drawingRef.current = { active: true, lastX: pt.x, lastY: pt.y };
    if (mode !== "push") {
      applyPoint(pt.x, pt.y, 0, 0);
      setStrokeCount((c) => c + 1);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current.active) return;
    const pt = toCanvasCoords(e);
    const dx = pt.x - drawingRef.current.lastX;
    const dy = pt.y - drawingRef.current.lastY;
    const dist = Math.hypot(dx, dy);
    if (mode === "push" && dist < 1.5) return;

    const steps = Math.max(1, Math.min(8, Math.ceil(dist / Math.max(6, brushRadius * 0.22))));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      applyPoint(
        drawingRef.current.lastX + dx * t,
        drawingRef.current.lastY + dy * t,
        dx / steps,
        dy / steps
      );
    }

    drawingRef.current.lastX = pt.x;
    drawingRef.current.lastY = pt.y;
    setStrokeCount((c) => c + 1);
  };

  const handlePointerUp = () => {
    drawingRef.current.active = false;
  };

  const handleReset = () => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const session = sessionRef.current;
    if (session && session.isGpu) {
      session.resetFromCanvas(sourceCanvas);
      session.renderToCanvas(canvas);
    } else {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
      ctx?.drawImage(sourceCanvas, 0, 0);
    }
    setStrokeCount(0);
  };

  const handleCommit = () => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const out = document.createElement("canvas");
    out.width = sourceCanvas.width;
    out.height = sourceCanvas.height;
    out.getContext("2d")?.drawImage(canvas, 0, 0);
    onApply(out, isGpu);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-3">
      <div className="w-full max-w-5xl max-h-[92dvh] rounded-2xl bg-[#222328] border border-[#3e404a] shadow-2xl flex flex-col overflow-hidden text-xs text-gray-200">
        {/* HEADER */}
        <div className="px-4 py-2.5 bg-[#2a2b32] border-b border-[#3c3e48] flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-extrabold text-sm text-white truncate">
              Liquify Studio (Shift+Ctrl+X) — Lớp: {layerName}
            </span>
            <span
              className={
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold " +
                (isGpu
                  ? "bg-emerald-500/20 border border-emerald-400/40 text-emerald-300"
                  : "bg-amber-500/20 border border-amber-400/40 text-amber-300")
              }
            >
              {isGpu ? <Zap className="w-3 h-3" /> : <Cpu className="w-3 h-3" />}
              <span>{isGpu ? "WebGL2 GPU 60 FPS" : "CPU 2D Fallback"}</span>
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* BODY */}
        <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
          {/* CỘT CÔNG CỤ LIQUIFY */}
          <div className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-[#363842] p-3.5 space-y-3.5 bg-[#25262e] overflow-y-auto">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-teal-300">
                Công cụ biến dạng (kéo trực tiếp trên ảnh)
              </p>
              <div className="grid grid-cols-2 md:grid-cols-1 gap-1.5">
                {BRUSH_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={
                      "flex items-center gap-2 rounded-lg px-2.5 py-2 border text-left transition cursor-pointer " +
                      (mode === m.id
                        ? "bg-teal-500/25 border-teal-400 text-white font-bold"
                        : "bg-[#1c1d23] border-[#383a46] text-gray-300 hover:border-gray-500")
                    }
                  >
                    <span className="text-teal-300">{m.icon}</span>
                    <span>{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#363842]">
              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-gray-300">Bán kính cọ</span>
                  <span className="font-mono text-teal-300">{brushRadius} px</span>
                </div>
                <input
                  type="range"
                  min={16}
                  max={Math.max(200, Math.round(Math.min(sourceCanvas.width, sourceCanvas.height) * 0.45))}
                  value={brushRadius}
                  onChange={(e) => setBrushRadius(Number(e.target.value))}
                  className="w-full accent-teal-400"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-gray-300">Lực kéo (Strength)</span>
                  <span className="font-mono text-teal-300">
                    {Math.round(strength * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={Math.round(strength * 100)}
                  onChange={(e) => setStrength(Number(e.target.value) / 100)}
                  className="w-full accent-teal-400"
                />
              </label>
            </div>

            <div className="pt-2 border-t border-[#363842] space-y-2">
              <button
                type="button"
                disabled={strokeCount === 0}
                onClick={handleReset}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#343642] hover:bg-[#424554] disabled:opacity-45 px-3 py-2 font-bold text-gray-200 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Khôi phục ảnh gốc</span>
              </button>
              <p className="text-[10px] text-gray-400 leading-relaxed">
                Mẹo: Dùng <strong>Đẩy</strong> để chỉnh đường nét gương mặt/tóc/vật thể,{" "}
                <strong>Phồng</strong> hoặc <strong>Thu nhỏ</strong> bằng cách giữ chuột tại điểm cần chỉnh.
              </p>
            </div>
          </div>

          {/* KHUNG CANVAS LIQUIFY TƯƠNG TÁC */}
          <div className="flex-1 bg-[#141519] p-4 flex items-center justify-center overflow-auto">
            <canvas
              ref={previewCanvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="max-w-full max-h-[68dvh] object-contain rounded shadow-2xl border border-white/15 cursor-crosshair touch-none"
              style={{
                backgroundImage:
                  "linear-gradient(45deg,#2a2a2e 25%,transparent 25%),linear-gradient(-45deg,#2a2a2e 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#2a2a2e 75%),linear-gradient(-45deg,transparent 75%,#2a2a2e 75%)",
                backgroundSize: "16px 16px",
                backgroundPosition: "0 0,0 8px,8px -8px,-8px 0",
              }}
            />
          </div>
        </div>

        {/* FOOTER */}
        <div className="px-4 py-2.5 bg-[#2a2b32] border-t border-[#3c3e48] flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-gray-400">
            Kích thước lớp: {sourceCanvas.width}×{sourceCanvas.height} px • Số nhịp biến dạng: {strokeCount}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-[#3a3c47] hover:bg-[#494c5a] px-4 py-1.5 font-bold text-gray-200 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="button"
              onClick={handleCommit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-teal-500 to-emerald-500 hover:brightness-110 px-4 py-1.5 font-extrabold text-slate-950 shadow cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Áp dụng Liquify</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
