"use client";

import React, { useEffect, useRef } from "react";
import { AngleMode, VarMap, evaluateExpression, formatDecimal } from "./mathEngine";

interface GraphCanvasProps {
  fxExpr: string;
  gxExpr: string;
  angleMode: AngleMode;
  vars: VarMap;
  range: number;
}

export default function GraphCanvas({
  fxExpr,
  gxExpr,
  angleMode,
  vars,
  range,
}: GraphCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const xMin = -range;
    const xMax = range;
    const yMin = -range * (H / W);
    const yMax = range * (H / W);

    const toPxX = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
    const toPxY = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;

    // Nền lưới tọa độ
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    const step = range <= 5 ? 1 : range <= 14 ? 2 : 5;
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;

    for (let x = Math.ceil(xMin / step) * step; x <= xMax; x += step) {
      const px = toPxX(x);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, H);
      ctx.stroke();
    }
    for (let y = Math.ceil(yMin / step) * step; y <= yMax; y += step) {
      const py = toPxY(y);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(W, py);
      ctx.stroke();
    }

    // Trục Ox, Oy
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.5;
    const ox = toPxX(0);
    const oy = toPxY(0);
    ctx.beginPath();
    ctx.moveTo(0, oy);
    ctx.lineTo(W, oy);
    ctx.moveTo(ox, 0);
    ctx.lineTo(ox, H);
    ctx.stroke();

    ctx.fillStyle = "#64748b";
    ctx.font = "10px Consolas, monospace";
    ctx.fillText("O", ox + 4, oy + 12);
    ctx.fillText(`${range}`, W - 18, oy - 4);

    const plotFunc = (expr: string, color: string): number[] => {
      const ys: number[] = [];
      if (!expr.trim()) return ys;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      let started = false;
      for (let px = 0; px <= W; px += 2) {
        const xv = xMin + (px / W) * (xMax - xMin);
        const res = evaluateExpression(expr, angleMode, { ...vars, x: xv });
        const yv = res.ok && res.value !== undefined ? res.value : Number.NaN;
        ys.push(yv);
        if (!Number.isFinite(yv) || Math.abs(yv) > range * 6) {
          started = false;
          continue;
        }
        const py = toPxY(yv);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
      return ys;
    };

    const yF = plotFunc(fxExpr, "#004d95");
    const yG = plotFunc(gxExpr, "#dc2626");

    // Tự động chấm các nghiệm của f(x)=0 (xanh lá) và giao điểm f(x)=g(x) (cam) có khử trùng
    const drawnDots: Array<{ x: number; y: number; color: string }> = [];
    const minSep = Math.max(1e-3, range * 0.04);
    const drawDot = (x: number, y: number, label: string, color: string) => {
      if (
        drawnDots.some(
          (d) =>
            d.color === color &&
            Math.hypot(d.x - x, d.y - y) < minSep
        )
      ) {
        return;
      }
      const px = toPxX(x);
      const py = toPxY(y);
      if (px < 4 || px > W - 4 || py < 4 || py > H - 4) return;
      drawnDots.push({ x, y, color });
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "bold 9.5px Consolas, monospace";
      ctx.fillText(label, Math.min(W - 72, px + 5), Math.max(12, py - 4));
    };

    for (let i = 1; i < yF.length; i++) {
      const prevF = yF[i - 1] ?? Number.NaN;
      const currF = yF[i] ?? Number.NaN;
      const xPrev = xMin + (((i - 1) * 2) / W) * (xMax - xMin);
      const xCurr = xMin + ((i * 2) / W) * (xMax - xMin);

      // Nghiệm f(x) = 0
      if (Number.isFinite(prevF) && Number.isFinite(currF) && prevF * currF <= 0 && Math.abs(currF - prevF) < range * 3) {
        const t = Math.abs(currF - prevF) > 1e-9 ? Math.abs(prevF) / Math.abs(currF - prevF) : 0.5;
        const xRoot = xPrev + t * (xCurr - xPrev);
        drawDot(xRoot, 0, `(${formatDecimal(xRoot)},0)`, "#059669");
      }

      // Giao điểm f(x) = g(x)
      const prevG = yG[i - 1] ?? Number.NaN;
      const currG = yG[i] ?? Number.NaN;
      if (Number.isFinite(prevF) && Number.isFinite(currF) && Number.isFinite(prevG) && Number.isFinite(currG)) {
        const d1 = prevF - prevG;
        const d2 = currF - currG;
        if (d1 * d2 <= 0 && Math.abs(d2 - d1) < range * 3) {
          const t = Math.abs(d2 - d1) > 1e-9 ? Math.abs(d1) / Math.abs(d2 - d1) : 0.5;
          const xInt = xPrev + t * (xCurr - xPrev);
          const yInt = prevF + t * (currF - prevF);
          drawDot(xInt, yInt, `(${formatDecimal(xInt)},${formatDecimal(yInt)})`, "#d97706");
        }
      }
    }
  }, [fxExpr, gxExpr, angleMode, vars, range]);

  return (
    <canvas
      ref={canvasRef}
      width={440}
      height={260}
      style={{
        width: "100%",
        borderRadius: "8px",
        border: "1px solid #cbd5e1",
        display: "block",
      }}
    />
  );
}