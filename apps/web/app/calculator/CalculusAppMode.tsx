"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "./calculator.module.css";
import { AngleMode, evaluateExpression, formatDecimal } from "./mathEngine";

type CalcAppTab = "AREA" | "VOLUME" | "PHYSICS";

function parseNum(raw: string): number {
  const s = raw.trim().replace(/,/g, ".").replace(/−/g, "-");
  if (!s) return Number.NaN;
  const ev = evaluateExpression(s, "RAD", {});
  if (ev.ok && ev.value !== undefined && Number.isFinite(ev.value)) return ev.value;
  const v = Number(s);
  return Number.isFinite(v) ? v : Number.NaN;
}

// Cho phép người dùng nhập biến t (vật lý) hoặc x đều tính được qua mathEngine
function normalizeVarToX(expr: string): string {
  return expr
    .trim()
    .replace(/,/g, ".")
    .replace(/−/g, "-")
    .replace(/(?<![a-zA-Z])t(?![a-zA-Z])/g, "x");
}

function makeEvaluator(rawExpr: string, angleMode: AngleMode): (x: number) => number {
  const normalized = normalizeVarToX(rawExpr);
  if (!normalized) return () => 0;
  return (x: number) => {
    const res = evaluateExpression(normalized, angleMode, { x });
    return res.ok && res.value !== undefined && Number.isFinite(res.value) ? res.value : Number.NaN;
  };
}

// Tích phân số Simpson ghép (400 đoạn, tự lùi nhẹ ở mút nếu hàm chứa căn biên bằng 0)
function integrateSimpson(fn: (x: number) => number, a: number, b: number, n = 400): number {
  if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b - a) < 1e-14) return 0;
  const sign = a <= b ? 1 : -1;
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const steps = n % 2 === 0 ? n : n + 1;
  const h = (hi - lo) / steps;

  const safeEval = (x: number, isLeft: boolean, isRight: boolean): number => {
    const v = fn(x);
    if (Number.isFinite(v)) return v;
    const nudge = isLeft ? 1e-9 : isRight ? -1e-9 : 1e-9;
    const v2 = fn(x + nudge);
    return Number.isFinite(v2) ? v2 : Number.NaN;
  };

  let sum = 0;
  const y0 = safeEval(lo, true, false);
  const yn = safeEval(hi, false, true);
  if (!Number.isFinite(y0) || !Number.isFinite(yn)) return Number.NaN;
  sum += y0 + yn;

  for (let i = 1; i < steps; i++) {
    const x = lo + i * h;
    const y = fn(x);
    if (!Number.isFinite(y)) return Number.NaN;
    sum += (i % 2 === 0 ? 2 : 4) * y;
  }
  return sign * ((h / 3) * sum);
}

// Dò các giao điểm thực của f(x) = g(x) trên [scanMin; scanMax]
function findIntersections(
  f: (x: number) => number,
  g: (x: number) => number,
  scanMin = -10,
  scanMax = 10
): number[] {
  const N = 800;
  const h = (scanMax - scanMin) / N;
  const roots: number[] = [];
  const diff = (x: number) => f(x) - g(x);

  const pushRoot = (r: number) => {
    const clean = Math.abs(r) < 1e-7 ? 0 : r;
    if (!roots.some((u) => Math.abs(u - clean) < 1e-4)) roots.push(clean);
  };

  let prevX = scanMin;
  let prevY = diff(prevX);

  for (let i = 1; i <= N; i++) {
    const x = scanMin + i * h;
    const y = diff(x);
    if (Number.isFinite(prevY) && Math.abs(prevY) < 1e-7) {
      pushRoot(prevX);
    }
    if (Number.isFinite(prevY) && Number.isFinite(y) && prevY * y <= 0 && Math.abs(y - prevY) < 1e4) {
      let a = prevX;
      let b = x;
      let fa = prevY;
      for (let k = 0; k < 44; k++) {
        const m = (a + b) / 2;
        const fm = diff(m);
        if (!Number.isFinite(fm)) break;
        if (Math.abs(fm) < 1e-12) {
          a = m;
          b = m;
          break;
        }
        if (fa * fm <= 0) b = m;
        else {
          a = m;
          fa = fm;
        }
      }
      const r = (a + b) / 2;
      if (Number.isFinite(diff(r)) && Math.abs(diff(r)) < 1e-3) pushRoot(r);
    }
    prevX = x;
    prevY = y;
  }

  return roots.sort((u, v) => u - v);
}

// Canvas vẽ 2 đường f(x), g(x) và tô màu miền tích phân trên [a; b]
function IntegralRegionCanvas({
  fFn,
  gFn,
  a,
  b,
  mode,
}: {
  fFn: (x: number) => number;
  gFn: (x: number) => number;
  a: number;
  b: number;
  mode: "AREA" | "VOLUME";
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(b - a) < 1e-9) return;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const padX = Math.max(0.8, (hi - lo) * 0.35);
    const xMin = lo - padX;
    const xMax = hi + padX;

    // Ước lượng khung tung độ [yMin; yMax]
    let yMin = 0;
    let yMax = 0;
    for (let i = 0; i <= 160; i++) {
      const x = xMin + (i / 160) * (xMax - xMin);
      const y1 = fFn(x);
      const y2 = gFn(x);
      if (Number.isFinite(y1) && Math.abs(y1) < 1e4) {
        yMin = Math.min(yMin, y1);
        yMax = Math.max(yMax, y1);
      }
      if (Number.isFinite(y2) && Math.abs(y2) < 1e4) {
        yMin = Math.min(yMin, y2);
        yMax = Math.max(yMax, y2);
      }
    }
    const padY = Math.max(0.6, (yMax - yMin) * 0.25);
    yMin -= padY;
    yMax += padY;
    if (yMax - yMin < 1e-4) {
      yMin = -2;
      yMax = 2;
    }

    const toPxX = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
    const toPxY = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;

    // Lưới nhẹ
    const gridX = Math.max(0.5, Math.pow(10, Math.floor(Math.log10((xMax - xMin) / 5))));
    const gridY = Math.max(0.5, Math.pow(10, Math.floor(Math.log10((yMax - yMin) / 4))));
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    for (let gx = Math.ceil(xMin / gridX) * gridX; gx <= xMax; gx += gridX) {
      const px = toPxX(gx);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, H);
      ctx.stroke();
    }
    for (let gy = Math.ceil(yMin / gridY) * gridY; gy <= yMax; gy += gridY) {
      const py = toPxY(gy);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(W, py);
      ctx.stroke();
    }

    // Tô màu miền phẳng giới hạn giữa f(x) và g(x) trên [lo; hi]
    const strips = 180;
    ctx.fillStyle = mode === "AREA" ? "rgba(14, 165, 233, 0.28)" : "rgba(234, 88, 12, 0.26)";
    for (let i = 0; i < strips; i++) {
      const x1 = lo + (i / strips) * (hi - lo);
      const x2 = lo + ((i + 1) / strips) * (hi - lo);
      const xm = (x1 + x2) / 2;
      const yf = fFn(xm);
      const yg = gFn(xm);
      if (!Number.isFinite(yf) || !Number.isFinite(yg)) continue;
      const px1 = toPxX(x1);
      const px2 = toPxX(x2);
      const pyTop = toPxY(Math.max(yf, yg));
      const pyBot = toPxY(Math.min(yf, yg));
      ctx.fillRect(px1, pyTop, Math.max(1, px2 - px1 + 0.5), Math.max(1, pyBot - pyTop));
    }

    // Trục tọa độ Ox, Oy
    const px0 = toPxX(0);
    const py0 = toPxY(0);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1.5;
    if (py0 >= 0 && py0 <= H) {
      ctx.beginPath();
      ctx.moveTo(0, py0);
      ctx.lineTo(W, py0);
      ctx.stroke();
    }
    if (px0 >= 0 && px0 <= W) {
      ctx.beginPath();
      ctx.moveTo(px0, 0);
      ctx.lineTo(px0, H);
      ctx.stroke();
    }

    // Vạch nét đứt hai cận x = a, x = b
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1.2;
    for (const bound of [lo, hi]) {
      const px = toPxX(bound);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, H);
      ctx.stroke();
      ctx.fillStyle = "#334155";
      ctx.font = "bold 10.5px Consolas, monospace";
      ctx.fillText(`x=${formatDecimal(bound)}`, Math.min(W - 62, Math.max(4, px + 3)), 14);
    }
    ctx.restore();

    // Vẽ đường cong f(x) (xanh dương) và g(x) (đỏ)
    const drawCurve = (fn: (x: number) => number, color: string) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      let down = false;
      for (let i = 0; i <= 400; i++) {
        const x = xMin + (i / 400) * (xMax - xMin);
        const y = fn(x);
        if (!Number.isFinite(y) || y < yMin - (yMax - yMin) * 2 || y > yMax + (yMax - yMin) * 2) {
          down = false;
          continue;
        }
        const px = toPxX(x);
        const py = toPxY(y);
        if (!down) {
          ctx.moveTo(px, py);
          down = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    };

    drawCurve(fFn, "#004d95");
    drawCurve(gFn, "#dc2626");
  }, [a, b, fFn, gFn, mode]);

  return (
    <canvas
      ref={canvasRef}
      width={460}
      height={240}
      style={{
        width: "100%",
        height: "auto",
        border: "1px solid #cbd5e1",
        borderRadius: "6px",
        background: "#ffffff",
      }}
    />
  );
}

export default function CalculusAppMode({ angleMode }: { angleMode: AngleMode }) {
  const [tab, setTab] = useState<CalcAppTab>("VOLUME");

  // --- Tab 1 & 2: Diện tích S & Thể tích tròn xoay V ---
  const [fxExpr, setFxExpr] = useState("sqrt(1 - x^2/2.25)");
  const [gxExpr, setGxExpr] = useState("0.2");
  const [boundA, setBoundA] = useState("-sqrt(2.16)");
  const [boundB, setBoundB] = useState("sqrt(2.16)");
  const [intersectNote, setIntersectNote] = useState("");

  // --- Tab 3: Tích phân Vật lý / Năng lượng & Tìm tham số beta ---
  const [vtExpr, setVtExpr] = useState("-0.3*t^2 + 3.6*t");
  const [t1Str, setT1Str] = useState("1");
  const [t2Str, setT2Str] = useState("4");
  const [t3Str, setT3Str] = useState("7");
  // Tìm tham số β cho v(t) = βt + v0 khi biết quãng đường s trên [0; T]
  const [v0Str, setV0Str] = useState("300");
  const [sTimeStr, setSTimeStr] = useState("2");
  const [sDistStr, setSDistStr] = useState("604");
  const [tQueryStr, setTQueryStr] = useState("5");

  const fFn = useMemo(() => makeEvaluator(fxExpr, angleMode), [angleMode, fxExpr]);
  const gFn = useMemo(() => makeEvaluator(gxExpr, angleMode), [angleMode, gxExpr]);
  const aVal = useMemo(() => parseNum(boundA), [boundA]);
  const bVal = useMemo(() => parseNum(boundB), [boundB]);

  const areaVolOut = useMemo(() => {
    if (!Number.isFinite(aVal) || !Number.isFinite(bVal)) {
      return "Nhập cận a, b hợp lệ (hỗ trợ cả căn thức như -sqrt(2.16) hoặc pi).";
    }
    if (tab === "AREA") {
      const sAbs = integrateSimpson((x) => Math.abs(fFn(x) - gFn(x)), aVal, bVal, 600);
      const sSigned = integrateSimpson((x) => fFn(x) - gFn(x), aVal, bVal, 600);
      if (!Number.isFinite(sAbs)) {
        return "Không tính được tích phân trên [a; b] (kiểm tra tập xác định của f(x), g(x)).";
      }
      return [
        `Công thức chuẩn SGK: S = ∫[${formatDecimal(aVal)} → ${formatDecimal(bVal)}] |f(x) − g(x)| dx`,
        `• Diện tích hình phẳng S = ${formatDecimal(sAbs)}  (1 chữ số: ${sAbs.toFixed(1)} | 2 chữ số: ${sAbs.toFixed(2)})`,
        `• Tích phân có dấu ∫(f(x) − g(x)) dx = ${formatDecimal(sSigned)}`,
        Math.abs(sAbs - Math.abs(sSigned)) > 1e-5
          ? "  (Lưu ý: Hai đồ thị cắt nhau bên trong (a; b) nên cần giữ dấu trị tuyệt đối |f − g|)."
          : "  (f(x) − g(x) giữ nguyên một dấu trên đoạn [a; b]).",
      ].join("\n");
    }

    // VOLUME: quay quanh Ox (đặc nếu g(x)=0, khoét lỗ/vành khuyên nếu g(x)≠0)
    const vOverPi = integrateSimpson(
      (x) => Math.abs(fFn(x) * fFn(x) - gFn(x) * gFn(x)),
      aVal,
      bVal,
      600
    );
    if (!Number.isFinite(vOverPi)) {
      return "Không tính được thể tích trên [a; b] (kiểm tra tập xác định hoặc cận giao điểm).";
    }
    const vTotal = Math.PI * vOverPi;
    const isHollow = gxExpr.trim() !== "" && gxExpr.trim() !== "0";
    return [
      isHollow
        ? `Công thức (khối rỗng / khoét lỗ quanh Ox): V = π · ∫[${formatDecimal(aVal)} → ${formatDecimal(bVal)}] |f²(x) − g²(x)| dx`
        : `Công thức (khối đặc quanh Ox): V = π · ∫[${formatDecimal(aVal)} → ${formatDecimal(bVal)}] f²(x) dx`,
      `• Dạng theo π: V = ${formatDecimal(vOverPi)}·π`,
      `• Giá trị thập phân: V ≈ ${formatDecimal(vTotal)}`,
      `• Làm tròn: hàng phần mười ≈ ${vTotal.toFixed(1)}  |  hàng phần trăm ≈ ${vTotal.toFixed(2)}`,
    ].join("\n");
  }, [aVal, bVal, fFn, gFn, gxExpr, tab]);

  const physicsOut = useMemo(() => {
    const vf = makeEvaluator(vtExpr, angleMode);
    const t1 = parseNum(t1Str);
    const t2 = parseNum(t2Str);
    const t3 = parseNum(t3Str);
    const lines: string[] = [];

    if (Number.isFinite(t1) && Number.isFinite(t2)) {
      const val12 = integrateSimpson(vf, t1, t2, 400);
      const valAbs12 = integrateSimpson((x) => Math.abs(vf(x)), t1, t2, 400);
      if (Number.isFinite(val12)) {
        lines.push(
          `1. Tích phân tốc độ f(t) = ${vtExpr}:`,
          `• ΔF(t₁→t₂) = ∫[${formatDecimal(t1)} → ${formatDecimal(t2)}] f(t) dt = ${formatDecimal(val12)}`,
          Math.abs(valAbs12 - Math.abs(val12)) > 1e-6
            ? `• Tổng quãng đường (∫|v(t)|dt) = ${formatDecimal(valAbs12)}`
            : ""
        );
        if (Number.isFinite(t3)) {
          const val13 = integrateSimpson(vf, t1, t3, 400);
          if (Number.isFinite(val13)) {
            const ratio = Math.abs(val12) > 1e-12 ? val13 / val12 : Number.NaN;
            lines.push(
              `• ΔF(t₁→t₃) = ∫[${formatDecimal(t1)} → ${formatDecimal(t3)}] f(t) dt = ${formatDecimal(val13)}`,
              Number.isFinite(ratio)
                ? `• Tỉ số ΔF(t₁→t₃) / ΔF(t₁→t₂) = ${formatDecimal(ratio)} (≈ ${ratio.toFixed(2)} lần)`
                : ""
            );
          }
        }
      } else {
        lines.push("1. Không tính được tích phân của f(t) trên [t₁; t₂].");
      }
    }

    // 2. Giải ngược tham số β trong v(t) = βt + v0 khi biết quãng đường s sau T giây
    const v0 = parseNum(v0Str);
    const T = parseNum(sTimeStr);
    const sKnown = parseNum(sDistStr);
    const tQ = parseNum(tQueryStr);
    if (Number.isFinite(v0) && Number.isFinite(T) && T > 0 && Number.isFinite(sKnown)) {
      // s(T) = ∫_0^T (βt + v0) dt = (β/2)T² + v0*T  =>  β = 2*(s - v0*T) / T²
      const beta = (2 * (sKnown - v0 * T)) / (T * T);
      const sQuery = Number.isFinite(tQ) ? 0.5 * beta * tQ * tQ + v0 * tQ : Number.NaN;
      const vQuery = Number.isFinite(tQ) ? beta * tQ + v0 : Number.NaN;
      lines.push(
        "",
        `2. Chuyển động thẳng v(t) = βt + ${formatDecimal(v0)} (biết s(${formatDecimal(T)}) = ${formatDecimal(sKnown)}):`,
        `• Hệ số gia tốc: β = 2·(s − v₀T) / T² = ${formatDecimal(beta)}`,
        `• Hàm vận tốc: v(t) = ${formatDecimal(beta)}t + ${formatDecimal(v0)}`,
        Number.isFinite(sQuery)
          ? `• Tại t = ${formatDecimal(tQ)}: Quãng đường s(${formatDecimal(tQ)}) = ${formatDecimal(sQuery)}  |  Vận tốc v(${formatDecimal(tQ)}) = ${formatDecimal(vQuery)}`
          : ""
      );
    }

    return lines.filter(Boolean).join("\n");
  }, [angleMode, sDistStr, sTimeStr, t1Str, t2Str, t3Str, tQueryStr, v0Str, vtExpr]);

  const handleAutoIntersections = () => {
    const roots = findIntersections(fFn, gFn, -10, 10);
    if (roots.length >= 2) {
      const rFirst = roots[0]!;
      const rLast = roots[roots.length - 1]!;
      setBoundA(formatDecimal(rFirst));
      setBoundB(formatDecimal(rLast));
      setIntersectNote(
        `Tìm thấy ${roots.length} giao điểm: ${roots.map(formatDecimal).join(" ; ")} ⇒ Đã tự điền cận [${formatDecimal(rFirst)} ; ${formatDecimal(rLast)}].`
      );
    } else if (roots.length === 1) {
      setIntersectNote(`Chỉ tìm thấy 1 giao điểm tại x ≈ ${formatDecimal(roots[0]!)} trên [−10; 10].`);
    } else {
      setIntersectNote("Không tìm thấy giao điểm thực của f(x) = g(x) trên [−10; 10].");
    }
  };

  return (
    <section className={styles.workspaceCard}>
      <div className={styles.wsBody}>
        <div className={styles.wsTitle}>
          Ứng dụng Tích phân (Diện tích S • Thể tích tròn xoay V • Vận tốc &amp; Tích lũy)
        </div>

        <div className={styles.modeRow}>
          {(
            [
              ["AREA", "Diện tích hình phẳng S"],
              ["VOLUME", "Thể tích tròn xoay V (Đặc / Khoét lỗ)"],
              ["PHYSICS", "Vận tốc & Tích lũy (Vật lý)"],
            ] as Array<[CalcAppTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`${styles.modeBtn} ${tab === id ? styles.modeBtnOn : ""}`}
              onClick={() => {
                setTab(id);
                setIntersectNote("");
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {tab !== "PHYSICS" ? (
          <>
            <div className={styles.modeRow}>
              <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>Mẫu đề THPT:</span>
              <button
                type="button"
                className={styles.modeBtn}
                style={{ fontSize: "10.5px", padding: "2px 6px" }}
                onClick={() => {
                  setTab("VOLUME");
                  setFxExpr("sqrt(1 - x^2/2.25)");
                  setGxExpr("0.2");
                  setBoundA("-sqrt(2.16)");
                  setBoundB("sqrt(2.16)");
                  setIntersectNote("");
                }}
              >
                THPT 2026: Hạt cườm Elip khoét trụ
              </button>
              <button
                type="button"
                className={styles.modeBtn}
                style={{ fontSize: "10.5px", padding: "2px 6px" }}
                onClick={() => {
                  setTab("AREA");
                  setFxExpr("2*x - 3");
                  setGxExpr("0");
                  setBoundA("1");
                  setBoundB("2");
                  setIntersectNote("");
                }}
              >
                THPT 2025: S(|2x−3|) trên [1;2]
              </button>
              <button
                type="button"
                className={styles.modeBtn}
                style={{ fontSize: "10.5px", padding: "2px 6px" }}
                onClick={() => {
                  setTab("AREA");
                  setFxExpr("x^2 - 2*x");
                  setGxExpr("x");
                  setBoundA("0");
                  setBoundB("3");
                  setIntersectNote("");
                }}
              >
                Miền giữa Parabol &amp; đt
              </button>
            </div>

            <div className={styles.modeRow}>
              <span style={{ color: "#004d95", fontWeight: 700 }}>f(x) =</span>
              <input
                className={styles.modeInput}
                placeholder="VD: sqrt(1 - x^2/2.25)"
                value={fxExpr}
                onChange={(e) => setFxExpr(e.target.value)}
              />
            </div>
            <div className={styles.modeRow}>
              <span style={{ color: "#dc2626", fontWeight: 700 }}>g(x) =</span>
              <input
                className={styles.modeInput}
                placeholder="0 nếu giới hạn bởi trục Ox"
                value={gxExpr}
                onChange={(e) => setGxExpr(e.target.value)}
              />
            </div>
            <div className={styles.modeRow}>
              <span>Cận a =</span>
              <input
                className={styles.modeInput}
                style={{ maxWidth: 96 }}
                value={boundA}
                onChange={(e) => setBoundA(e.target.value)}
              />
              <span>Cận b =</span>
              <input
                className={styles.modeInput}
                style={{ maxWidth: 96 }}
                value={boundB}
                onChange={(e) => setBoundB(e.target.value)}
              />
              <button type="button" className={styles.modeBtn} onClick={handleAutoIntersections}>
                Tự tìm giao điểm f = g
              </button>
            </div>

            {intersectNote && (
              <div style={{ fontSize: "11.5px", color: "#004d95", fontWeight: 600 }}>
                {intersectNote}
              </div>
            )}

            <IntegralRegionCanvas fFn={fFn} gFn={gFn} a={aVal} b={bVal} mode={tab} />

            <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
              {areaVolOut}
            </div>
          </>
        ) : (
          /* TAB 3: TÍCH PHÂN VẬT LÝ / NĂNG LƯỢNG & TÌM THAM SỐ BETA */
          <>
            <div className={styles.modeRow}>
              <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>Mẫu đề THPT:</span>
              <button
                type="button"
                className={styles.modeBtn}
                style={{ fontSize: "10.5px", padding: "2px 6px" }}
                onClick={() => {
                  setVtExpr("-0.3*t^2 + 3.6*t");
                  setT1Str("1");
                  setT2Str("4");
                  setT3Str("7");
                }}
              >
                THPT 2026: Pin mặt trời f(t)
              </button>
              <button
                type="button"
                className={styles.modeBtn}
                style={{ fontSize: "10.5px", padding: "2px 6px" }}
                onClick={() => {
                  setV0Str("300");
                  setSTimeStr("2");
                  setSDistStr("604");
                  setTQueryStr("5");
                }}
              >
                THPT 2025: Tìm β (s(2)=604)
              </button>
            </div>

            <div className={styles.modeRow}>
              <span>Hàm tốc độ f(t) =</span>
              <input
                className={styles.modeInput}
                value={vtExpr}
                onChange={(e) => setVtExpr(e.target.value)}
              />
            </div>
            <div className={styles.modeRow}>
              <span>t₁ =</span>
              <input className={styles.modeInput} style={{ maxWidth: 52 }} value={t1Str} onChange={(e) => setT1Str(e.target.value)} />
              <span>t₂ =</span>
              <input className={styles.modeInput} style={{ maxWidth: 52 }} value={t2Str} onChange={(e) => setT2Str(e.target.value)} />
              <span>So sánh với t₃ =</span>
              <input className={styles.modeInput} style={{ maxWidth: 52 }} value={t3Str} onChange={(e) => setT3Str(e.target.value)} />
            </div>

            <div
              style={{
                borderTop: "1px dashed #cbd5e1",
                paddingTop: "6px",
                marginTop: "2px",
                fontSize: "11.5px",
                fontWeight: 700,
                color: "#004d95",
              }}
            >
              Tìm tham số β trong v(t) = βt + v₀ (biết quãng đường sau T giây):
            </div>
            <div className={styles.modeRow}>
              <span>v₀ =</span>
              <input className={styles.modeInput} style={{ maxWidth: 56 }} value={v0Str} onChange={(e) => setV0Str(e.target.value)} />
              <span>Sau T =</span>
              <input className={styles.modeInput} style={{ maxWidth: 46 }} value={sTimeStr} onChange={(e) => setSTimeStr(e.target.value)} />
              <span>đi được s =</span>
              <input className={styles.modeInput} style={{ maxWidth: 62 }} value={sDistStr} onChange={(e) => setSDistStr(e.target.value)} />
              <span>Tính tại t =</span>
              <input className={styles.modeInput} style={{ maxWidth: 46 }} value={tQueryStr} onChange={(e) => setTQueryStr(e.target.value)} />
            </div>

            <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
              {physicsOut}
            </div>
          </>
        )}
      </div>
    </section>
  );
}