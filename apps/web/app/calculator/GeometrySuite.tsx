"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AngleMode,
  ConicResult,
  Ineq2DResult,
  LinearIneq2D,
  Point2D,
  Point3D,
  VarMap,
  evaluateExpression,
  formatDecimal,
} from "./mathEngine";

// ==================== 1. ĐỒ THỊ 2 HÀM f(x), g(x) ====================
export function GraphCanvas({
  fxExpr,
  gxExpr,
  angleMode,
  vars,
  range,
}: {
  fxExpr: string;
  gxExpr: string;
  angleMode: AngleMode;
  vars: VarMap;
  range: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const W = c.width, H = c.height;
    const xMin = -range, xMax = range, yMin = -range * (H / W), yMax = range * (H / W);
    const px = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
    const py = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    const step = range <= 5 ? 1 : range <= 14 ? 2 : 5;
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    for (let x = Math.ceil(xMin / step) * step; x <= xMax; x += step) {
      ctx.beginPath(); ctx.moveTo(px(x), 0); ctx.lineTo(px(x), H); ctx.stroke();
    }
    for (let y = Math.ceil(yMin / step) * step; y <= yMax; y += step) {
      ctx.beginPath(); ctx.moveTo(0, py(y)); ctx.lineTo(W, py(y)); ctx.stroke();
    }
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, py(0)); ctx.lineTo(W, py(0)); ctx.moveTo(px(0), 0); ctx.lineTo(px(0), H); ctx.stroke();

    const plot = (ex: string, color: string) => {
      if (!ex.trim()) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      let started = false;
      for (let i = 0; i <= W; i += 2) {
        const xv = xMin + (i / W) * (xMax - xMin);
        const r = evaluateExpression(ex, angleMode, { ...vars, x: xv });
        const yv = r.ok && r.value !== undefined ? r.value : Number.NaN;
        if (!Number.isFinite(yv) || Math.abs(yv) > range * 6) { started = false; continue; }
        if (!started) { ctx.moveTo(i, py(yv)); started = true; } else ctx.lineTo(i, py(yv));
      }
      ctx.stroke();
    };
    plot(fxExpr, "#004d95");
    plot(gxExpr, "#dc2626");
  }, [fxExpr, gxExpr, angleMode, vars, range]);

  return <canvas ref={ref} width={440} height={260} style={{ width: "100%", borderRadius: 8, border: "1px solid #cbd5e1" }} />;
}

// ==================== 2. MIỀN NGHIỆM HỆ BPT 2 ẨN ====================
export function Ineq2DCanvas({
  ineqs,
  result,
  range = 10,
}: {
  ineqs: LinearIneq2D[];
  result: Ineq2DResult;
  range?: number;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const W = c.width, H = c.height;
    const xMin = -range, xMax = range, yMin = -range * (H / W), yMax = range * (H / W);
    const px = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
    const py = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, W, H);

    // Lưới tọa độ
    const step = range <= 6 ? 1 : 2;
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    for (let x = Math.ceil(xMin / step) * step; x <= xMax; x += step) {
      ctx.beginPath(); ctx.moveTo(px(x), 0); ctx.lineTo(px(x), H); ctx.stroke();
    }
    for (let y = Math.ceil(yMin / step) * step; y <= yMax; y += step) {
      ctx.beginPath(); ctx.moveTo(0, py(y)); ctx.lineTo(W, py(y)); ctx.stroke();
    }

    // Tô sáng miền nghiệm
    if (!result.empty && result.polygon.length >= 3) {
      ctx.fillStyle = "rgba(0, 77, 149, 0.24)";
      ctx.beginPath();
      result.polygon.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(px(pt.x), py(pt.y));
        else ctx.lineTo(px(pt.x), py(pt.y));
      });
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#004d95";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Trục Ox, Oy
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, py(0)); ctx.lineTo(W, py(0)); ctx.moveTo(px(0), 0); ctx.lineTo(px(0), H); ctx.stroke();
    ctx.fillStyle = "#475569";
    ctx.font = "11px Consolas, monospace";
    ctx.fillText("O", px(0) + 4, py(0) + 12);

    // Vẽ từng đường thẳng bờ ax + by = c
    const colors = ["#dc2626", "#059669", "#d97706", "#7c3aed", "#0284c7"];
    ineqs.forEach((iq, idx) => {
      ctx.strokeStyle = colors[idx % colors.length] ?? "#dc2626";
      ctx.lineWidth = 1.6;
      ctx.setLineDash(iq.op === "<" || iq.op === ">" ? [6, 4] : []);
      ctx.beginPath();
      if (Math.abs(iq.b) > 1e-9) {
        const y1 = (iq.c - iq.a * xMin) / iq.b;
        const y2 = (iq.c - iq.a * xMax) / iq.b;
        ctx.moveTo(px(xMin), py(y1));
        ctx.lineTo(px(xMax), py(y2));
      } else if (Math.abs(iq.a) > 1e-9) {
        const xv = iq.c / iq.a;
        ctx.moveTo(px(xv), 0);
        ctx.lineTo(px(xv), H);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // Chấm đỏ các đỉnh miền nghiệm
    result.realVertices.forEach((v, idx) => {
      ctx.fillStyle = "#b91c1c";
      ctx.beginPath();
      ctx.arc(px(v.x), py(v.y), 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = "bold 10px Consolas, monospace";
      ctx.fillText(`M${idx + 1}(${formatDecimal(v.x)};${formatDecimal(v.y)})`, px(v.x) + 6, py(v.y) - 5);
    });
  }, [ineqs, result, range]);

  return <canvas ref={ref} width={440} height={270} style={{ width: "100%", borderRadius: 8, border: "1px solid #cbd5e1" }} />;
}

// ==================== 3. VẼ 3 ĐƯỜNG CONIC ====================
export function ConicCanvas({ conic }: { conic: ConicResult | null }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const W = c.width, H = c.height;
    const maxDim = conic ? Math.max(conic.a, conic.b, Math.abs(conic.c), Math.abs(conic.p), 4) * 1.8 : 10;
    const xMin = -maxDim, xMax = maxDim, yMin = -maxDim * (H / W), yMax = maxDim * (H / W);
    const px = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
    const py = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, py(0)); ctx.lineTo(W, py(0)); ctx.moveTo(px(0), 0); ctx.lineTo(px(0), H); ctx.stroke();
    if (!conic) return;

    ctx.strokeStyle = "#004d95";
    ctx.lineWidth = 2.4;

    if (conic.type === "ELLIPSE") {
      ctx.beginPath();
      for (let t = 0; t <= Math.PI * 2 + 0.05; t += 0.04) {
        const x = conic.a * Math.cos(t), y = conic.b * Math.sin(t);
        if (t === 0) ctx.moveTo(px(x), py(y));
        else ctx.lineTo(px(x), py(y));
      }
      ctx.stroke();
      const f1 = conic.majorAxis === "Ox" ? { x: -conic.c, y: 0 } : { x: 0, y: -conic.c };
      const f2 = conic.majorAxis === "Ox" ? { x: conic.c, y: 0 } : { x: 0, y: conic.c };
      [f1, f2].forEach((f, idx) => {
        ctx.fillStyle = "#dc2626";
        ctx.beginPath(); ctx.arc(px(f.x), py(f.y), 4, 0, Math.PI * 2); ctx.fill();
        ctx.font = "bold 11px Consolas"; ctx.fillText(`F${idx + 1}`, px(f.x) + 5, py(f.y) - 5);
      });
    } else if (conic.type === "HYPERBOLA") {
      // Tiệm cận
      ctx.strokeStyle = "#94a3b8";
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px(xMin), py((conic.b / conic.a) * xMin)); ctx.lineTo(px(xMax), py((conic.b / conic.a) * xMax));
      ctx.moveTo(px(xMin), py(-(conic.b / conic.a) * xMin)); ctx.lineTo(px(xMax), py(-(conic.b / conic.a) * xMax));
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = "#004d95";
      ctx.lineWidth = 2.4;
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        let first = true;
        for (let t = -2.2; t <= 2.2; t += 0.05) {
          const x = sgn * conic.a * Math.cosh(t), y = conic.b * Math.sinh(t);
          if (first) { ctx.moveTo(px(x), py(y)); first = false; } else ctx.lineTo(px(x), py(y));
        }
        ctx.stroke();
      }
      [[-conic.c, "F1"], [conic.c, "F2"]].forEach(([fx, lb]) => {
        ctx.fillStyle = "#dc2626";
        ctx.beginPath(); ctx.arc(px(Number(fx)), py(0), 4, 0, Math.PI * 2); ctx.fill();
        ctx.font = "bold 11px Consolas"; ctx.fillText(String(lb), px(Number(fx)) + 5, py(0) - 5);
      });
    } else {
      // Parabol y^2 = 2px
      ctx.strokeStyle = "#94a3b8";
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(px(-conic.p / 2), 0); ctx.lineTo(px(-conic.p / 2), H); ctx.stroke();
      ctx.setLineDash([]);

      ctx.strokeStyle = "#004d95";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      let first = true;
      for (let y = yMin; y <= yMax; y += (yMax - yMin) / 140) {
        const x = (y * y) / (2 * conic.p);
        if (first) { ctx.moveTo(px(x), py(y)); first = false; } else ctx.lineTo(px(x), py(y));
      }
      ctx.stroke();
      ctx.fillStyle = "#dc2626";
      ctx.beginPath(); ctx.arc(px(conic.p / 2), py(0), 4, 0, Math.PI * 2); ctx.fill();
      ctx.font = "bold 11px Consolas"; ctx.fillText("F", px(conic.p / 2) + 5, py(0) - 5);
    }
  }, [conic]);

  return <canvas ref={ref} width={440} height={240} style={{ width: "100%", borderRadius: 8, border: "1px solid #cbd5e1" }} />;
}

// ==================== 4. VẼ HÌNH HỌC 2D (TAM GIÁC -> LỤC GIÁC) ====================
export function Geo2DCanvas({ points }: { points: Point2D[] }) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const W = c.width, H = c.height;
    const maxCoord = Math.max(5, ...points.flatMap((p) => [Math.abs(p.x), Math.abs(p.y)])) * 1.35;
    const xMin = -maxCoord, xMax = maxCoord, yMin = -maxCoord * (H / W), yMax = maxCoord * (H / W);
    const px = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
    const py = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, py(0)); ctx.lineTo(W, py(0)); ctx.moveTo(px(0), 0); ctx.lineTo(px(0), H); ctx.stroke();

    if (points.length >= 2) {
      ctx.fillStyle = "rgba(0, 77, 149, 0.14)";
      ctx.strokeStyle = "#004d95";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      points.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(px(pt.x), py(pt.y));
        else ctx.lineTo(px(pt.x), py(pt.y));
      });
      if (points.length >= 3) ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Trọng tâm G
      const gx = points.reduce((s, p) => s + p.x, 0) / points.length;
      const gy = points.reduce((s, p) => s + p.y, 0) / points.length;
      ctx.fillStyle = "#059669";
      ctx.beginPath(); ctx.arc(px(gx), py(gy), 4, 0, Math.PI * 2); ctx.fill();
      ctx.font = "bold 11px Consolas";
      ctx.fillText(`G(${formatDecimal(gx)};${formatDecimal(gy)})`, px(gx) + 6, py(gy) + 12);
    }

    points.forEach((pt) => {
      ctx.fillStyle = "#dc2626";
      ctx.beginPath(); ctx.arc(px(pt.x), py(pt.y), 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 11px Consolas";
      ctx.fillText(`${pt.name}(${formatDecimal(pt.x)};${formatDecimal(pt.y)})`, px(pt.x) + 6, py(pt.y) - 6);
    });
  }, [points]);

  return <canvas ref={ref} width={440} height={250} style={{ width: "100%", borderRadius: 8, border: "1px solid #cbd5e1" }} />;
}

// ==================== 5. HÌNH HỌC KHÔNG GIAN 3D XOAY 360° ====================
export interface Edge3D {
  from: string;
  to: string;
  dashed?: boolean;
  color?: string;
}

export function Geo3DCanvas({
  points,
  edges,
  sphere,
}: {
  points: Point3D[];
  edges: Edge3D[];
  sphere?: { center: Point3D; radius: number } | null;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [yaw, setYaw] = useState(0.65);
  const [pitch, setPitch] = useState(0.42);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const W = c.width, H = c.height;

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, W, H);

    const allCoords = points.flatMap((p) => [Math.abs(p.x), Math.abs(p.y), Math.abs(p.z)]);
    if (sphere) allCoords.push(Math.abs(sphere.center.x) + sphere.radius, Math.abs(sphere.center.y) + sphere.radius, Math.abs(sphere.center.z) + sphere.radius);
    const maxR = Math.max(4, ...allCoords);
    const scale = (Math.min(W, H) * 0.36) / maxR;

    const project = (x: number, y: number, z: number) => {
      // Chuẩn Oxyz (z hướng lên trên)
      const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
      const cosP = Math.cos(pitch), sinP = Math.sin(pitch);
      const x1 = x * cosY - y * sinY;
      const y1 = x * sinY + y * cosY;
      const z2 = z * cosP - y1 * sinP;
      return { sx: W / 2 + x1 * scale, sy: H / 2 - z2 * scale };
    };

    // Hệ trục Oxyz
    const O = project(0, 0, 0);
    const axes: Array<[Point3D, string, string]> = [
      [{ name: "x", x: maxR * 1.15, y: 0, z: 0 }, "#f87171", "x"],
      [{ name: "y", x: 0, y: maxR * 1.15, z: 0 }, "#4ade80", "y"],
      [{ name: "z", x: 0, y: 0, z: maxR * 1.15 }, "#60a5fa", "z"],
    ];
    axes.forEach(([pt, col, lb]) => {
      const p2 = project(pt.x, pt.y, pt.z);
      ctx.strokeStyle = col;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(O.sx, O.sy); ctx.lineTo(p2.sx, p2.sy); ctx.stroke();
      ctx.fillStyle = col;
      ctx.font = "bold 11px Consolas";
      ctx.fillText(lb, p2.sx + 4, p2.sy);
    });

    // Vẽ mặt cầu nếu chọn chế độ Mặt cầu
    if (sphere && sphere.radius > 0) {
      const { center, radius } = sphere;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
      ctx.lineWidth = 1.2;
      for (let lat = -60; lat <= 60; lat += 30) {
        const phi = (lat * Math.PI) / 180;
        const r = radius * Math.cos(phi);
        const z = center.z + radius * Math.sin(phi);
        ctx.beginPath();
        for (let t = 0; t <= Math.PI * 2 + 0.1; t += 0.15) {
          const pr = project(center.x + r * Math.cos(t), center.y + r * Math.sin(t), z);
          if (t === 0) ctx.moveTo(pr.sx, pr.sy); else ctx.lineTo(pr.sx, pr.sy);
        }
        ctx.stroke();
      }
      for (let lon = 0; lon < 180; lon += 30) {
        const theta = (lon * Math.PI) / 180;
        ctx.beginPath();
        for (let t = 0; t <= Math.PI * 2 + 0.1; t += 0.15) {
          const x = center.x + radius * Math.cos(t) * Math.cos(theta);
          const y = center.y + radius * Math.cos(t) * Math.sin(theta);
          const z = center.z + radius * Math.sin(t);
          const pr = project(x, y, z);
          if (t === 0) ctx.moveTo(pr.sx, pr.sy); else ctx.lineTo(pr.sx, pr.sy);
        }
        ctx.stroke();
      }
    }

    const ptMap = new Map<string, Point3D>();
    points.forEach((p) => ptMap.set(p.name, p));

    // Vẽ các cạnh & đường nối tùy chọn
    edges.forEach((ed) => {
      const a = ptMap.get(ed.from);
      const b = ptMap.get(ed.to);
      if (!a || !b) return;
      const pa = project(a.x, a.y, a.z);
      const pb = project(b.x, b.y, b.z);
      ctx.strokeStyle = ed.color || "#f8fafc";
      ctx.lineWidth = ed.color ? 2.4 : 1.8;
      ctx.setLineDash(ed.dashed ? [6, 5] : []);
      ctx.beginPath(); ctx.moveTo(pa.sx, pa.sy); ctx.lineTo(pb.sx, pb.sy); ctx.stroke();
      ctx.setLineDash([]);
    });

    // Vẽ đỉnh và nhãn tọa độ
    points.forEach((p) => {
      const pr = project(p.x, p.y, p.z);
      ctx.fillStyle = p.name.startsWith("M") || p.name.startsWith("G") ? "#4ade80" : "#facc15";
      ctx.beginPath(); ctx.arc(pr.sx, pr.sy, 4.2, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11.5px Consolas";
      ctx.fillText(p.name, pr.sx + 6, pr.sy - 5);
    });

    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.font = "10.5px Segoe UI";
    ctx.fillText("🖱 Giữ chuột kéo để xoay hình 3D 360°", 10, H - 10);
  }, [points, edges, sphere, yaw, pitch]);

  return (
    <canvas
      ref={ref}
      width={440}
      height={280}
      style={{ width: "100%", borderRadius: 8, border: "1px solid #334155", cursor: "grab" }}
      onMouseDown={(e) => { dragRef.current = { active: true, x: e.clientX, y: e.clientY }; }}
      onMouseMove={(e) => {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.x;
        const dy = e.clientY - dragRef.current.y;
        dragRef.current = { active: true, x: e.clientX, y: e.clientY };
        setYaw((y) => y + dx * 0.01);
        setPitch((p) => Math.max(-1.4, Math.min(1.4, p + dy * 0.01)));
      }}
      onMouseUp={() => { dragRef.current.active = false; }}
      onMouseLeave={() => { dragRef.current.active = false; }}
    />
  );
}