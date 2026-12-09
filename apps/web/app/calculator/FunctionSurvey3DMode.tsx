"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "./calculator.module.css";
import { AngleMode, evaluateExpression, formatDecimal } from "./mathEngine";
import { computeSymbolicDerivative } from "./symbolicDeriv";
import {
  SurveyFamily,
  SurveyResult,
  ValueTableData,
  VariationTableData,
  computeExtremaOnSegment,
  findPointsOnParabola,
  fmtExactVal,
  surveyBiquadratic,
  surveyCubic,
  surveyGeneralFunction,
  surveyLinear,
  surveyQuadratic,
  surveyRational11,
  surveyRational21,
} from "./surveyEngine";

// ==================== 0. BẢNG GIÁ TRỊ CHUẨN SGK LỚP 8 – 9 – 10 – 12 ====================
function ValueTableView({ data }: { data: ValueTableData }) {
  if (data.xVals.length === 0) return null;
  return (
    <div style={{ margin: "4px 0 6px" }}>
      <div style={{ fontSize: "12px", fontWeight: 700, color: "#004d95", marginBottom: 4 }}>
        {data.title}
      </div>
      <div style={{ overflowX: "auto" }}>
        <table
          style={{
            width: "100%",
            borderCollapse: "collapse",
            background: "#ffffff",
            border: "1.5px solid #334155",
            fontFamily: "Cambria, 'Times New Roman', serif",
            fontSize: "13px",
            color: "#0f172a",
          }}
        >
          <tbody>
            <tr style={{ borderBottom: "1px solid #334155" }}>
              <th
                style={{
                  width: 44,
                  borderRight: "1.5px solid #334155",
                  padding: "5px 6px",
                  fontStyle: "italic",
                  background: "#f8fafc",
                }}
              >
                x
              </th>
              {data.xVals.map((xv, i) => (
                <td
                  key={`vx-${i}`}
                  style={{
                    textAlign: "center",
                    fontWeight: 700,
                    padding: "5px 8px",
                    borderRight: i < data.xVals.length - 1 ? "1px solid #cbd5e1" : undefined,
                  }}
                >
                  {xv}
                </td>
              ))}
            </tr>
            <tr>
              <th
                style={{
                  borderRight: "1.5px solid #334155",
                  padding: "5px 6px",
                  fontStyle: "italic",
                  background: "#f8fafc",
                }}
              >
                y
              </th>
              {data.yVals.map((yv, i) => (
                <td
                  key={`vy-${i}`}
                  style={{
                    textAlign: "center",
                    fontWeight: 700,
                    padding: "5px 8px",
                    color: "#004d95",
                    borderRight: i < data.yVals.length - 1 ? "1px solid #cbd5e1" : undefined,
                  }}
                >
                  {yv}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ==================== 1. BẢNG BIẾN THIÊN SVG CHUẨN SGK ====================
function VariationTableView({ table }: { table: VariationTableData }) {
  const { nodes, intervals, hideDerivRow } = table;
  if (nodes.length === 0) return null;

  return (
    <div style={{ overflowX: "auto", margin: "6px 0" }}>
      <table
        style={{
          width: "100%",
          minWidth: Math.max(320, nodes.length * 86),
          borderCollapse: "collapse",
          background: "#ffffff",
          border: "1.5px solid #334155",
          fontFamily: "Cambria, 'Times New Roman', serif",
          fontSize: "13px",
          color: "#0f172a",
        }}
      >
        <tbody>
          {/* HÀNG 1: x */}
          <tr style={{ borderBottom: "1px solid #334155" }}>
            <th
              style={{
                width: 44,
                borderRight: "1.5px solid #334155",
                padding: "5px 6px",
                fontStyle: "italic",
                background: "#f8fafc",
              }}
            >
              x
            </th>
            {nodes.map((node, idx) => (
              <React.Fragment key={`x-${idx}`}>
                <td
                  style={{
                    textAlign: "center",
                    fontWeight: 700,
                    padding: "5px 4px",
                    minWidth: node.kind === "ASYMPTOTE" ? 54 : 38,
                  }}
                >
                  {node.xLabel}
                </td>
                {idx < intervals.length && <td style={{ minWidth: 62 }} />}
              </React.Fragment>
            ))}
          </tr>

          {/* HÀNG 2: y' (ẩn ở hàm bậc hai chuẩn SGK Toán 10) */}
          {!hideDerivRow && (
            <tr style={{ borderBottom: "1px solid #334155" }}>
              <th
                style={{
                  borderRight: "1.5px solid #334155",
                  padding: "5px 6px",
                  fontStyle: "italic",
                  background: "#f8fafc",
                }}
              >
                y&apos;
              </th>
              {nodes.map((node, idx) => (
                <React.Fragment key={`dy-${idx}`}>
                  <td style={{ textAlign: "center", padding: 0, position: "relative" }}>
                    {node.kind === "ZERO" ? (
                      <span style={{ fontWeight: 700 }}>0</span>
                    ) : node.kind === "ASYMPTOTE" ? (
                      <span
                        style={{
                          display: "inline-block",
                          width: 4,
                          height: 26,
                          borderLeft: "1.5px solid #0f172a",
                          borderRight: "1.5px solid #0f172a",
                          verticalAlign: "middle",
                        }}
                      />
                    ) : null}
                  </td>
                  {idx < intervals.length && (
                    <td style={{ textAlign: "center", fontWeight: 700, fontSize: "14px" }}>
                      {intervals[idx]?.sign === "+" ? "+" : intervals[idx]?.sign === "-" ? "−" : ""}
                    </td>
                  )}
                </React.Fragment>
              ))}
            </tr>
          )}

          {/* HÀNG 3: y + MŨI TÊN CHÉO */}
          <tr style={{ height: 80 }}>
            <th
              style={{
                borderRight: "1.5px solid #334155",
                padding: "5px 6px",
                fontStyle: "italic",
                background: "#f8fafc",
              }}
            >
              y
            </th>
            {nodes.map((node, idx) => {
              const intervalSign = idx < intervals.length ? intervals[idx]?.sign : undefined;
              return (
                <React.Fragment key={`y-${idx}`}>
                  <td
                    style={{
                      padding: "4px 2px",
                      verticalAlign:
                        node.kind === "ASYMPTOTE"
                          ? "middle"
                          : node.yLevel === "TOP"
                          ? "top"
                          : node.yLevel === "BOT"
                          ? "bottom"
                          : "middle",
                      textAlign: "center",
                    }}
                  >
                    {node.kind === "ASYMPTOTE" ? (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "stretch",
                          justifyContent: "center",
                          height: 72,
                          gap: 3,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: node.yLeftLevel === "TOP" ? "flex-start" : "flex-end",
                            fontSize: "12px",
                            fontWeight: 700,
                          }}
                        >
                          {node.yLeftLabel}
                        </div>
                        <div
                          style={{
                            width: 4,
                            borderLeft: "1.5px solid #0f172a",
                            borderRight: "1.5px solid #0f172a",
                          }}
                        />
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: node.yRightLevel === "TOP" ? "flex-start" : "flex-end",
                            fontSize: "12px",
                            fontWeight: 700,
                          }}
                        >
                          {node.yRightLabel}
                        </div>
                      </div>
                    ) : (
                      <div style={{ fontWeight: 700, lineHeight: 1.15 }}>
                        <div>{node.yLabel}</div>
                        {node.tag && (
                          <div
                            style={{
                              fontSize: "10px",
                              color: "#004d95",
                              fontFamily: "Segoe UI, sans-serif",
                            }}
                          >
                            ({node.tag})
                          </div>
                        )}
                      </div>
                    )}
                  </td>

                  {idx < intervals.length && (
                    <td style={{ padding: 0, verticalAlign: "middle" }}>
                      {intervalSign === "+" && (
                        <svg width="100%" height="68" viewBox="0 0 100 68" preserveAspectRatio="none">
                          <line x1="6" y1="58" x2="90" y2="12" stroke="#0f172a" strokeWidth="1.6" />
                          <polygon points="94,10 83,11 88,19" fill="#0f172a" />
                        </svg>
                      )}
                      {intervalSign === "-" && (
                        <svg width="100%" height="68" viewBox="0 0 100 68" preserveAspectRatio="none">
                          <line x1="6" y1="12" x2="90" y2="58" stroke="#0f172a" strokeWidth="1.6" />
                          <polygon points="94,60 88,51 83,59" fill="#0f172a" />
                        </svg>
                      )}
                    </td>
                  )}
                </React.Fragment>
              );
            })}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// ==================== 2. ĐỒ THỊ 2D CHUẨN MÀU SGK ====================
function Survey2DCanvas({
  survey,
  zoomFactor,
}: {
  survey: SurveyResult;
  zoomFactor: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !survey.ok) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, W, H);

    const { xMin: rxMin, xMax: rxMax, yMin: ryMin, yMax: ryMax } = survey.suggestedRange;
    const cx = (rxMin + rxMax) / 2;
    const cy = (ryMin + ryMax) / 2;
    const halfX = ((rxMax - rxMin) / 2) * zoomFactor;
    const halfY = ((ryMax - ryMin) / 2) * zoomFactor;
    const xMin = cx - halfX;
    const xMax = cx + halfX;
    const yMin = cy - halfY;
    const yMax = cy + halfY;

    const toPxX = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
    const toPxY = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;

    // Lưới tọa độ nhẹ
    const gridStep = Math.max(1, Math.pow(10, Math.floor(Math.log10((xMax - xMin) / 6))));
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 1;
    for (let gx = Math.ceil(xMin / gridStep) * gridStep; gx <= xMax; gx += gridStep) {
      const px = toPxX(gx);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, H);
      ctx.stroke();
    }
    for (let gy = Math.ceil(yMin / gridStep) * gridStep; gy <= yMax; gy += gridStep) {
      const py = toPxY(gy);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(W, py);
      ctx.stroke();
    }

    // Trục Ox, Oy
    const px0 = toPxX(0);
    const py0 = toPxY(0);
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1.6;
    if (py0 >= 0 && py0 <= H) {
      ctx.beginPath();
      ctx.moveTo(0, py0);
      ctx.lineTo(W, py0);
      ctx.stroke();
      ctx.fillStyle = "#0284c7";
      ctx.font = "italic bold 13px Cambria, serif";
      ctx.fillText("x", W - 14, Math.max(14, py0 - 6));
    }
    if (px0 >= 0 && px0 <= W) {
      ctx.beginPath();
      ctx.moveTo(px0, 0);
      ctx.lineTo(px0, H);
      ctx.stroke();
      ctx.fillStyle = "#0284c7";
      ctx.font = "italic bold 13px Cambria, serif";
      ctx.fillText("y", Math.min(W - 14, px0 + 6), 14);
    }
    if (px0 >= 0 && px0 <= W && py0 >= 0 && py0 <= H) {
      ctx.fillStyle = "#0284c7";
      ctx.font = "italic 12px Cambria, serif";
      ctx.fillText("O", px0 - 13, py0 + 14);
    }

    // Trục đối xứng nét đứt (Parabol / Hàm trùng phương)
    if (survey.symmetryAxes && survey.symmetryAxes.length > 0) {
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = "#6366f1";
      ctx.lineWidth = 1.4;
      ctx.fillStyle = "#4f46e5";
      ctx.font = "bold 11px Segoe UI, sans-serif";
      for (const ax of survey.symmetryAxes) {
        if (Math.abs(ax.x) < 1e-9) continue;
        const px = toPxX(ax.x);
        ctx.beginPath();
        ctx.moveTo(px, 0);
        ctx.lineTo(px, H);
        ctx.stroke();
        ctx.fillText(ax.label, Math.min(W - 56, px + 5), 18);
      }
      ctx.restore();
    }

    // Đường tiệm cận màu xanh lam (#0284c7)
    ctx.save();
    ctx.strokeStyle = "#0284c7";
    ctx.lineWidth = 1.6;
    ctx.fillStyle = "#0284c7";
    ctx.font = "bold 11.5px Segoe UI, sans-serif";

    for (const vx of survey.asymptotes.vertical) {
      const px = toPxX(vx);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, H);
      ctx.stroke();
      ctx.fillText(`x = ${fmtExactVal(vx)}`, px + 4, 24);
    }
    for (const h of survey.asymptotes.horizontal) {
      const py = toPxY(h.y);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(W, py);
      ctx.stroke();
      ctx.fillText(h.label, 8, Math.max(14, py - 5));
    }
    for (const ob of survey.asymptotes.oblique) {
      const yL = ob.m * xMin + ob.n;
      const yR = ob.m * xMax + ob.n;
      ctx.beginPath();
      ctx.moveTo(toPxX(xMin), toPxY(yL));
      ctx.lineTo(toPxX(xMax), toPxY(yR));
      ctx.stroke();
      ctx.fillText(
        ob.label,
        W - 92,
        Math.min(H - 12, Math.max(18, toPxY(ob.m * (xMax - 1.2) + ob.n) - 6))
      );
    }
    ctx.restore();

    // Đồ thị hàm số màu cam chuẩn SGK (#ea580c)
    ctx.strokeStyle = "#ea580c";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    let penDown = false;
    let prevPy = 0;
    const samples = W * 2;
    for (let i = 0; i <= samples; i++) {
      const x = xMin + (i / samples) * (xMax - xMin);
      const nearVA = survey.asymptotes.vertical.some((vx) => Math.abs(x - vx) < (xMax - xMin) / 220);
      if (nearVA) {
        penDown = false;
        continue;
      }
      const y = survey.evalFn(x);
      if (!Number.isFinite(y) || y < yMin - (yMax - yMin) * 2 || y > yMax + (yMax - yMin) * 2) {
        penDown = false;
        continue;
      }
      const px = toPxX(x);
      const py = toPxY(y);
      if (!penDown || Math.abs(py - prevPy) > H * 0.65) {
        ctx.moveTo(px, py);
        penDown = true;
      } else {
        ctx.lineTo(px, py);
      }
      prevPy = py;
    }
    ctx.stroke();

    // Chấm các điểm thuộc bảng giá trị (nhỏ gọn)
    if (survey.valuePlotPoints) {
      for (const vp of survey.valuePlotPoints) {
        const px = toPxX(vp.x);
        const py = toPxY(vp.y);
        if (px < 0 || px > W || py < 0 || py > H) continue;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fillStyle = "#004d95";
        ctx.fill();
      }
    }

    // Đường gióng nét đứt & điểm cực trị, tâm đối xứng I, điểm đi qua đặc biệt
    for (const pt of survey.specialPoints) {
      const px = toPxX(pt.x);
      const py = toPxY(pt.y);
      if (px < -10 || px > W + 10 || py < -10 || py > H + 10) continue;

      if (pt.kind === "EXTREMUM" || pt.kind === "SYMMETRY") {
        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = "#475569";
        ctx.lineWidth = 1;
        if (py0 >= 0 && py0 <= H) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px, py0);
          ctx.stroke();
        }
        if (px0 >= 0 && px0 <= W) {
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px0, py);
          ctx.stroke();
        }
        ctx.restore();
      }

      ctx.beginPath();
      ctx.arc(px, py, pt.kind === "INTERCEPT" && !pt.showLabel ? 3.2 : 4.2, 0, Math.PI * 2);
      ctx.fillStyle = pt.kind === "SYMMETRY" ? "#0284c7" : pt.kind === "EXTREMUM" ? "#dc2626" : "#0f172a";
      ctx.fill();

      if (pt.kind !== "INTERCEPT" || pt.showLabel) {
        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 10.5px Segoe UI, sans-serif";
        ctx.fillText(pt.label, Math.min(W - 92, Math.max(4, px + 6)), Math.max(14, py - 6));
      }
    }
  }, [survey, zoomFactor]);

  return (
    <canvas
      ref={canvasRef}
      width={460}
      height={300}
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

// ==================== 3. ĐỒ THỊ MẶT CONG 3D z = f(x, y) TRONG HỆ Oxyz ====================
function Surface3DCanvas({
  expr,
  angleMode,
  range,
  showTangent,
  x0,
  y0,
  fxVal,
  fyVal,
  z0Val,
}: {
  expr: string;
  angleMode: AngleMode;
  range: number;
  showTangent: boolean;
  x0: number;
  y0: number;
  fxVal: number;
  fyVal: number;
  z0Val: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [rotZ, setRotZ] = useState(-0.65);
  const [rotX, setRotX] = useState(0.58);
  const dragRef = useRef<{ active: boolean; x: number; y: number }>({ active: false, x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, W, H);

    const scale = Math.min(W, H) / (range * 3.1);
    const cosZ = Math.cos(rotZ), sinZ = Math.sin(rotZ);
    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

    const project = (x: number, y: number, z: number) => {
      const xr = x * cosZ - y * sinZ;
      const yr = x * sinZ + y * cosZ;
      const yp = yr * cosX - z * sinX;
      const zp = yr * sinX + z * cosX;
      return {
        sx: W / 2 + xr * scale,
        sy: H / 2 - zp * scale,
        depth: yp,
      };
    };

    const N = 20;
    const grid: Array<Array<{ x: number; y: number; z: number }>> = [];
    let zMin = Infinity;
    let zMax = -Infinity;
    const zClamp = range * 1.8;

    for (let i = 0; i <= N; i++) {
      const row: Array<{ x: number; y: number; z: number }> = [];
      const x = -range + (2 * range * i) / N;
      for (let j = 0; j <= N; j++) {
        const y = -range + (2 * range * j) / N;
        const ev = evaluateExpression(expr, angleMode, { x, y });
        let z = ev.ok && ev.value !== undefined && Number.isFinite(ev.value) ? ev.value : Number.NaN;
        if (Number.isFinite(z)) {
          z = Math.max(-zClamp, Math.min(zClamp, z));
          if (z < zMin) zMin = z;
          if (z > zMax) zMax = z;
        }
        row.push({ x, y, z });
      }
      grid.push(row);
    }

    const zSpan = Math.max(1e-6, zMax - zMin);

    const drawAxis = (x: number, y: number, z: number, color: string, label: string) => {
      const o = project(0, 0, 0);
      const p = project(x, y, z);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(o.sx, o.sy);
      ctx.lineTo(p.sx, p.sy);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.fillText(label, p.sx + 4, p.sy + 4);
    };

    const axLen = range * 1.15;
    drawAxis(axLen, 0, 0, "#dc2626", "x (i)");
    drawAxis(0, axLen, 0, "#16a34a", "y (j)");
    drawAxis(0, 0, axLen, "#004d95", "z (k)");

    interface Quad {
      pts: Array<{ sx: number; sy: number }>;
      depth: number;
      fill: string;
      stroke: string;
    }

    const quads: Quad[] = [];
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const p00 = grid[i]![j]!;
        const p10 = grid[i + 1]![j]!;
        const p11 = grid[i + 1]![j + 1]!;
        const p01 = grid[i]![j + 1]!;
        if (
          !Number.isFinite(p00.z) ||
          !Number.isFinite(p10.z) ||
          !Number.isFinite(p11.z) ||
          !Number.isFinite(p01.z)
        ) {
          continue;
        }
        const s00 = project(p00.x, p00.y, p00.z);
        const s10 = project(p10.x, p10.y, p10.z);
        const s11 = project(p11.x, p11.y, p11.z);
        const s01 = project(p01.x, p01.y, p01.z);
        const avgZ = (p00.z + p10.z + p11.z + p01.z) / 4;
        const t = (avgZ - zMin) / zSpan;
        const hue = Math.round(220 - t * 200);
        quads.push({
          pts: [s00, s10, s11, s01],
          depth: (s00.depth + s10.depth + s11.depth + s01.depth) / 4,
          fill: `hsla(${hue}, 78%, 55%, 0.78)`,
          stroke: "rgba(15, 23, 42, 0.28)",
        });
      }
    }

    quads.sort((a, b) => a.depth - b.depth);
    for (const q of quads) {
      ctx.beginPath();
      ctx.moveTo(q.pts[0]!.sx, q.pts[0]!.sy);
      ctx.lineTo(q.pts[1]!.sx, q.pts[1]!.sy);
      ctx.lineTo(q.pts[2]!.sx, q.pts[2]!.sy);
      ctx.lineTo(q.pts[3]!.sx, q.pts[3]!.sy);
      ctx.closePath();
      ctx.fillStyle = q.fill;
      ctx.fill();
      ctx.strokeStyle = q.stroke;
      ctx.lineWidth = 0.7;
      ctx.stroke();
    }

    if (showTangent && Number.isFinite(z0Val) && Number.isFinite(fxVal) && Number.isFinite(fyVal)) {
      const rPatch = range * 0.35;
      const corners = [
        [x0 - rPatch, y0 - rPatch],
        [x0 + rPatch, y0 - rPatch],
        [x0 + rPatch, y0 + rPatch],
        [x0 - rPatch, y0 + rPatch],
      ].map(([cx, cy]) => {
        const cz = z0Val + fxVal * (cx! - x0) + fyVal * (cy! - y0);
        return project(cx!, cy!, Math.max(-zClamp, Math.min(zClamp, cz)));
      });

      ctx.beginPath();
      ctx.moveTo(corners[0]!.sx, corners[0]!.sy);
      ctx.lineTo(corners[1]!.sx, corners[1]!.sy);
      ctx.lineTo(corners[2]!.sx, corners[2]!.sy);
      ctx.lineTo(corners[3]!.sx, corners[3]!.sy);
      ctx.closePath();
      ctx.fillStyle = "rgba(250, 204, 21, 0.42)";
      ctx.fill();
      ctx.strokeStyle = "#b45309";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      const m0 = project(x0, y0, z0Val);
      const nLen = Math.hypot(fxVal, fyVal, 1);
      const nEnd = project(
        x0 - (fxVal / nLen) * 1.4,
        y0 - (fyVal / nLen) * 1.4,
        z0Val + (1 / nLen) * 1.4
      );

      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(m0.sx, m0.sy);
      ctx.lineTo(nEnd.sx, nEnd.sy);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(m0.sx, m0.sy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = "#dc2626";
      ctx.fill();
      ctx.fillStyle = "#991b1b";
      ctx.font = "bold 11px Segoe UI, sans-serif";
      ctx.fillText("M₀", m0.sx + 6, m0.sy - 4);
      ctx.fillText("n", nEnd.sx + 4, nEnd.sy - 4);
    }
  }, [angleMode, expr, fxVal, fyVal, range, rotX, rotZ, showTangent, x0, y0, z0Val]);

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={460}
        height={310}
        style={{
          width: "100%",
          height: "auto",
          border: "1px solid #cbd5e1",
          borderRadius: "6px",
          cursor: "grab",
          touchAction: "none",
        }}
        onMouseDown={(e) => {
          dragRef.current = { active: true, x: e.clientX, y: e.clientY };
        }}
        onMouseMove={(e) => {
          if (!dragRef.current.active) return;
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          dragRef.current.x = e.clientX;
          dragRef.current.y = e.clientY;
          setRotZ((r) => r + dx * 0.01);
          setRotX((r) => Math.max(-1.4, Math.min(1.4, r + dy * 0.01)));
        }}
        onMouseUp={() => {
          dragRef.current.active = false;
        }}
        onMouseLeave={() => {
          dragRef.current.active = false;
        }}
      />
      <div style={{ fontSize: "11px", color: "#475569", textAlign: "center", marginTop: "3px" }}>
        Kéo chuột trên hình để xoay 360° trong không gian Oxyz
      </div>
    </div>
  );
}

// ==================== COMPONENT CHÍNH: TÍNH NĂNG 28 ====================
export default function FunctionSurvey3DMode({ angleMode }: { angleMode: AngleMode }) {
  const [mainTab, setMainTab] = useState<"SURVEY" | "SURFACE3D">("SURVEY");
  const [family, setFamily] = useState<SurveyFamily>("CUBIC");

  // 1. Bậc nhất (Lớp 8): y = ax + b
  const [lA, setLA] = useState("2");
  const [lB, setLB] = useState("-4");

  // 2. Bậc hai (Lớp 9 & 10): y = ax² + bx + c
  const [qA, setQA] = useState("1/2");
  const [qB, setQB] = useState("0");
  const [qC, setQC] = useState("0");
  const [quadFindMode, setQuadFindMode] = useState<"BY_X" | "BY_Y">("BY_Y");
  const [quadFindVal, setQuadFindVal] = useState("18");
  const [showQuadFind, setShowQuadFind] = useState(false);

  // 3. Bậc ba (Lớp 12): y = ax³ + bx² + cx + d (mặc định VD1 tr.27)
  const [cA, setCA] = useState("-1");
  const [cB, setCB] = useState("3");
  const [cC, setCC] = useState("0");
  const [cD, setCD] = useState("-4");

  // 4. Trùng phương (Lớp 12): y = ax⁴ + bx² + c (mặc định LT5a tr.12 / BT1.40b)
  const [bA, setBA] = useState("1");
  const [bB, setBB] = useState("-2");
  const [bC, setBC] = useState("-1");

  // 5. Phân thức 1/1 (VD3 tr.28)
  const [r1A, setR1A] = useState("1");
  const [r1B, setR1B] = useState("1");
  const [r1C, setR1C] = useState("1");
  const [r1D, setR1D] = useState("-2");

  // 6. Phân thức 2/1 (VD4 tr.30)
  const [r2A, setR2A] = useState("1");
  const [r2B, setR2B] = useState("-1");
  const [r2C, setR2C] = useState("-1");
  const [r2P, setR2P] = useState("1");
  const [r2Q, setR2Q] = useState("-2");

  // 7. Hàm tổng quát
  const [genExpr, setGenExpr] = useState("sqrt(4 - x^2)");

  const [zoomFactor, setZoomFactor] = useState(1);
  const [segA, setSegA] = useState("-1");
  const [segB, setSegB] = useState("3");
  const [showSegment, setShowSegment] = useState(false);

  const survey: SurveyResult = useMemo(() => {
    if (family === "LINEAR") return surveyLinear(lA, lB);
    if (family === "QUAD") return surveyQuadratic(qA, qB, qC);
    if (family === "BIQUAD") return surveyBiquadratic(bA, bB, bC);
    if (family === "CUBIC") return surveyCubic(cA, cB, cC, cD);
    if (family === "RAT11") return surveyRational11(r1A, r1B, r1C, r1D);
    if (family === "RAT21") return surveyRational21(r2A, r2B, r2C, r2P, r2Q);
    return surveyGeneralFunction(genExpr, angleMode);
  }, [
    angleMode,
    bA,
    bB,
    bC,
    cA,
    cB,
    cC,
    cD,
    family,
    genExpr,
    lA,
    lB,
    qA,
    qB,
    qC,
    r1A,
    r1B,
    r1C,
    r1D,
    r2A,
    r2B,
    r2C,
    r2P,
    r2Q,
  ]);

  const segmentOut = useMemo(() => {
    if (!showSegment || !survey.ok) return null;
    return computeExtremaOnSegment(survey, segA, segB);
  }, [segA, segB, showSegment, survey]);

  const quadLookup = useMemo(() => {
    if (family !== "QUAD" || !showQuadFind) return null;
    return findPointsOnParabola(qA, qB, qC, quadFindMode, quadFindVal);
  }, [family, qA, qB, qC, quadFindMode, quadFindVal, showQuadFind]);

  // --- State Tab 2: Đồ thị mặt cong 3D z = f(x, y) ---
  const [expr3D, setExpr3D] = useState("x^2 - y^2");
  const [range3D, setRange3D] = useState(3);
  const [showTangent, setShowTangent] = useState(true);
  const [tanX0, setTanX0] = useState("1");
  const [tanY0, setTanY0] = useState("1");

  const surfaceInfo = useMemo(() => {
    const x0 = Number(tanX0) || 0;
    const y0 = Number(tanY0) || 0;
    const deriv = computeSymbolicDerivative(expr3D, 2, "x", String(x0), String(y0), angleMode);
    const zEv = evaluateExpression(expr3D, angleMode, { x: x0, y: y0 });
    const z0Val = zEv.ok && zEv.value !== undefined ? zEv.value : Number.NaN;

    let fxVal = Number.NaN;
    let fyVal = Number.NaN;
    if (deriv.ok) {
      const rx = evaluateExpression(deriv.firstDeriv, angleMode, { x: x0, y: y0 });
      const ry = evaluateExpression(deriv.partialY ?? "0", angleMode, { x: x0, y: y0 });
      if (rx.ok && rx.value !== undefined) fxVal = rx.value;
      if (ry.ok && ry.value !== undefined) fyVal = ry.value;
    }

    const dConst =
      Number.isFinite(z0Val) && Number.isFinite(fxVal) && Number.isFinite(fyVal)
        ? z0Val - fxVal * x0 - fyVal * y0
        : Number.NaN;

    return { x0, y0, z0Val, fxVal, fyVal, dConst, deriv };
  }, [angleMode, expr3D, tanX0, tanY0]);

  return (
    <section className={styles.workspaceCard}>
      <div className={styles.wsBody}>
        <div className={styles.wsTitle}>
          Khảo sát Hàm số (Lớp 8 – 9 – 10 – 12) &amp; Đồ thị Mặt cong 3D Oxyz
        </div>

        <div className={styles.modeRow}>
          <button
            type="button"
            className={`${styles.modeBtn} ${mainTab === "SURVEY" ? styles.modeBtnOn : ""}`}
            onClick={() => setMainTab("SURVEY")}
          >
            📈 Khảo sát &amp; Bảng biến thiên
          </button>
          <button
            type="button"
            className={`${styles.modeBtn} ${mainTab === "SURFACE3D" ? styles.modeBtnOn : ""}`}
            onClick={() => setMainTab("SURFACE3D")}
          >
            🧊 Đồ thị Mặt cong 3D z = f(x, y)
          </button>
        </div>

        {mainTab === "SURVEY" ? (
          <>
            {/* Chọn dạng hàm chuẩn SGK Lớp 8, 9, 10, 12 */}
            <div className={styles.modeRow}>
              {(
                [
                  ["LINEAR", "Bậc nhất (Lớp 8)"],
                  ["QUAD", "Bậc hai (Lớp 9–10)"],
                  ["CUBIC", "Bậc ba"],
                  ["BIQUAD", "Trùng phương"],
                  ["RAT11", "Phân thức (ax+b)/(cx+d)"],
                  ["RAT21", "Phân thức (ax²+bx+c)/(px+q)"],
                  ["GENERAL", "Hàm tổng quát f(x)"],
                ] as Array<[SurveyFamily, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`${styles.modeBtn} ${family === id ? styles.modeBtnOn : ""}`}
                  onClick={() => {
                    setFamily(id);
                    setZoomFactor(1);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            {/* Mẫu ví dụ SGK tương ứng từng dạng hàm */}
            {family === "LINEAR" && (
              <div className={styles.modeRow}>
                <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>
                  Mẫu SGK Toán 8:
                </span>
                {(
                  [
                    ["y = 2x (qua O)", "2", "0"],
                    ["y = 2x − 4 (a > 0)", "2", "-4"],
                    ["y = −x + 3 (a < 0)", "-1", "3"],
                    ["y = (1/2)x + 2", "1/2", "2"],
                  ] as const
                ).map(([lbl, a, b]) => (
                  <button
                    key={lbl}
                    type="button"
                    className={styles.modeBtn}
                    style={{ fontSize: "10.5px", padding: "2px 6px" }}
                    onClick={() => {
                      setLA(a);
                      setLB(b);
                      setZoomFactor(1);
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}

            {family === "QUAD" && (
              <div className={styles.modeRow}>
                <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>
                  Mẫu SGK &amp; TS10:
                </span>
                {(
                  [
                    ["TS10 2025: (1/2)x²", "1/2", "0", "0", "BY_Y", "18"],
                    ["TS10 2026: (1/4)x²", "1/4", "0", "0", "BY_X", "6"],
                    ["Lớp 9: −(1/2)x²", "-1/2", "0", "0", "BY_X", "2"],
                    ["Lớp 10: x²−4x+3", "1", "-4", "3", "BY_Y", "0"],
                  ] as const
                ).map(([lbl, a, b, c, fm, fv]) => (
                  <button
                    key={lbl}
                    type="button"
                    className={styles.modeBtn}
                    style={{ fontSize: "10.5px", padding: "2px 6px" }}
                    onClick={() => {
                      setQA(a);
                      setQB(b);
                      setQC(c);
                      setQuadFindMode(fm);
                      setQuadFindVal(fv);
                      setShowQuadFind(true);
                      setZoomFactor(1);
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}

            {family === "BIQUAD" && (
              <div className={styles.modeRow}>
                <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>
                  Mẫu SGK Lớp 12:
                </span>
                {(
                  [
                    ["BT 1.40b: x⁴−2x²−1", "1", "-2", "-1"],
                    ["LT 5a: x⁴−3x²+1", "1", "-3", "1"],
                    ["BT 1.7b: x⁴−4x²+2", "1", "-4", "2"],
                    ["1 cực trị: x⁴+2x²−1", "1", "2", "-1"],
                  ] as const
                ).map(([lbl, a, b, c]) => (
                  <button
                    key={lbl}
                    type="button"
                    className={styles.modeBtn}
                    style={{ fontSize: "10.5px", padding: "2px 6px" }}
                    onClick={() => {
                      setBA(a);
                      setBB(b);
                      setBC(c);
                      setZoomFactor(1);
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}

            {(family === "CUBIC" || family === "RAT11" || family === "RAT21") && (
              <div className={styles.modeRow}>
                <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>
                  Mẫu SGK 12 tr.27–31:
                </span>
                <button
                  type="button"
                  className={styles.modeBtn}
                  style={{ fontSize: "10.5px", padding: "2px 6px" }}
                  onClick={() => {
                    setFamily("CUBIC");
                    setCA("-1");
                    setCB("3");
                    setCC("0");
                    setCD("-4");
                    setZoomFactor(1);
                  }}
                >
                  VD1: −x³+3x²−4
                </button>
                <button
                  type="button"
                  className={styles.modeBtn}
                  style={{ fontSize: "10.5px", padding: "2px 6px" }}
                  onClick={() => {
                    setFamily("CUBIC");
                    setCA("1");
                    setCB("-2");
                    setCC("2");
                    setCD("-1");
                    setZoomFactor(1);
                  }}
                >
                  VD2: x³−2x²+2x−1
                </button>
                <button
                  type="button"
                  className={styles.modeBtn}
                  style={{ fontSize: "10.5px", padding: "2px 6px" }}
                  onClick={() => {
                    setFamily("RAT11");
                    setR1A("1");
                    setR1B("1");
                    setR1C("1");
                    setR1D("-2");
                    setZoomFactor(1);
                  }}
                >
                  VD3: (x+1)/(x−2)
                </button>
                <button
                  type="button"
                  className={styles.modeBtn}
                  style={{ fontSize: "10.5px", padding: "2px 6px" }}
                  onClick={() => {
                    setFamily("RAT21");
                    setR2A("1");
                    setR2B("-1");
                    setR2C("-1");
                    setR2P("1");
                    setR2Q("-2");
                    setZoomFactor(1);
                  }}
                >
                  VD4: (x²−x−1)/(x−2)
                </button>
                <button
                  type="button"
                  className={styles.modeBtn}
                  style={{ fontSize: "10.5px", padding: "2px 6px" }}
                  onClick={() => {
                    setFamily("RAT21");
                    setR2A("1");
                    setR2B("1");
                    setR2C("-2");
                    setR2P("1");
                    setR2Q("1");
                    setZoomFactor(1);
                  }}
                >
                  VD5: (x²+x−2)/(x+1)
                </button>
              </div>
            )}

            {/* Ô nhập hệ số tự nhiên theo từng dạng hàm */}
            {family === "LINEAR" && (
              <div className={styles.modeRow}>
                <span>y =</span>
                <input
                  className={styles.modeInput}
                  style={{ maxWidth: 54 }}
                  value={lA}
                  onChange={(e) => setLA(e.target.value)}
                />
                <span>x +</span>
                <input
                  className={styles.modeInput}
                  style={{ maxWidth: 54 }}
                  value={lB}
                  onChange={(e) => setLB(e.target.value)}
                />
              </div>
            )}

            {family === "QUAD" && (
              <>
                <div className={styles.modeRow}>
                  <span>y =</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 50 }}
                    value={qA}
                    onChange={(e) => setQA(e.target.value)}
                  />
                  <span>x² +</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 50 }}
                    value={qB}
                    onChange={(e) => setQB(e.target.value)}
                  />
                  <span>x +</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 50 }}
                    value={qC}
                    onChange={(e) => setQC(e.target.value)}
                  />
                </div>

                {/* Công cụ tìm tọa độ điểm thuộc Parabol (chuẩn bài 1b đề TS10) */}
                <div className={styles.modeRow}>
                  <label
                    style={{
                      fontSize: "11.5px",
                      display: "flex",
                      alignItems: "center",
                      gap: 4,
                      fontWeight: 600,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={showQuadFind}
                      onChange={(e) => setShowQuadFind(e.target.checked)}
                    />
                    Tìm điểm M ∈ (P):
                  </label>
                  {showQuadFind && (
                    <>
                      <select
                        className={styles.modeInput}
                        style={{ maxWidth: 112 }}
                        value={quadFindMode}
                        onChange={(e) => setQuadFindMode(e.target.value as "BY_X" | "BY_Y")}
                      >
                        <option value="BY_X">Biết hoành độ x₀</option>
                        <option value="BY_Y">Biết tung độ y₀</option>
                      </select>
                      <span>=</span>
                      <input
                        className={styles.modeInput}
                        style={{ maxWidth: 56 }}
                        value={quadFindVal}
                        onChange={(e) => setQuadFindVal(e.target.value)}
                      />
                    </>
                  )}
                </div>

                {quadLookup && (
                  <div
                    style={{
                      background: "#fefce8",
                      border: "1px solid #fde047",
                      borderLeft: "4px solid #ca8a04",
                      borderRadius: "6px",
                      padding: "7px 10px",
                      fontSize: "12px",
                      fontFamily: "Consolas, monospace",
                      whiteSpace: "pre-wrap",
                      color: "#713f12",
                    }}
                  >
                    {quadLookup.text}
                  </div>
                )}
              </>
            )}

            {family === "BIQUAD" && (
              <div className={styles.modeRow}>
                <span>y =</span>
                <input
                  className={styles.modeInput}
                  style={{ maxWidth: 50 }}
                  value={bA}
                  onChange={(e) => setBA(e.target.value)}
                />
                <span>x⁴ +</span>
                <input
                  className={styles.modeInput}
                  style={{ maxWidth: 50 }}
                  value={bB}
                  onChange={(e) => setBB(e.target.value)}
                />
                <span>x² +</span>
                <input
                  className={styles.modeInput}
                  style={{ maxWidth: 50 }}
                  value={bC}
                  onChange={(e) => setBC(e.target.value)}
                />
              </div>
            )}

            {family === "CUBIC" && (
              <div className={styles.modeRow}>
                <span>y =</span>
                <input
                  className={styles.modeInput}
                  style={{ maxWidth: 46 }}
                  value={cA}
                  onChange={(e) => setCA(e.target.value)}
                />
                <span>x³ +</span>
                <input
                  className={styles.modeInput}
                  style={{ maxWidth: 46 }}
                  value={cB}
                  onChange={(e) => setCB(e.target.value)}
                />
                <span>x² +</span>
                <input
                  className={styles.modeInput}
                  style={{ maxWidth: 46 }}
                  value={cC}
                  onChange={(e) => setCC(e.target.value)}
                />
                <span>x +</span>
                <input
                  className={styles.modeInput}
                  style={{ maxWidth: 46 }}
                  value={cD}
                  onChange={(e) => setCD(e.target.value)}
                />
              </div>
            )}

            {family === "RAT11" && (
              <>
                <div className={styles.modeRow}>
                  <span>Tử:</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 52 }}
                    value={r1A}
                    onChange={(e) => setR1A(e.target.value)}
                  />
                  <span>x +</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 52 }}
                    value={r1B}
                    onChange={(e) => setR1B(e.target.value)}
                  />
                </div>
                <div className={styles.modeRow}>
                  <span>Mẫu:</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 52 }}
                    value={r1C}
                    onChange={(e) => setR1C(e.target.value)}
                  />
                  <span>x +</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 52 }}
                    value={r1D}
                    onChange={(e) => setR1D(e.target.value)}
                  />
                </div>
              </>
            )}

            {family === "RAT21" && (
              <>
                <div className={styles.modeRow}>
                  <span>Tử:</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 46 }}
                    value={r2A}
                    onChange={(e) => setR2A(e.target.value)}
                  />
                  <span>x² +</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 46 }}
                    value={r2B}
                    onChange={(e) => setR2B(e.target.value)}
                  />
                  <span>x +</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 46 }}
                    value={r2C}
                    onChange={(e) => setR2C(e.target.value)}
                  />
                </div>
                <div className={styles.modeRow}>
                  <span>Mẫu:</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 46 }}
                    value={r2P}
                    onChange={(e) => setR2P(e.target.value)}
                  />
                  <span>x +</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 46 }}
                    value={r2Q}
                    onChange={(e) => setR2Q(e.target.value)}
                  />
                </div>
              </>
            )}

            {family === "GENERAL" && (
              <div className={styles.modeRow}>
                <span>y = f(x) =</span>
                <input
                  className={styles.modeInput}
                  placeholder="VD: sqrt(4 - x^2), x/(x^2 + 1), x*exp(-x)"
                  value={genExpr}
                  onChange={(e) => setGenExpr(e.target.value)}
                />
              </div>
            )}

            {/* Thanh tùy chọn GTLN/GTNN trên đoạn [a; b] + Zoom đồ thị */}
            <div className={styles.modeRow}>
              <label
                style={{
                  fontSize: "11.5px",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  fontWeight: 600,
                }}
              >
                <input
                  type="checkbox"
                  checked={showSegment}
                  onChange={(e) => setShowSegment(e.target.checked)}
                />
                Tìm GTLN–GTNN trên [a; b]:
              </label>
              {showSegment && (
                <>
                  <span>[</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 46 }}
                    value={segA}
                    onChange={(e) => setSegA(e.target.value)}
                  />
                  <span>;</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 46 }}
                    value={segB}
                    onChange={(e) => setSegB(e.target.value)}
                  />
                  <span>]</span>
                </>
              )}
              <button
                type="button"
                className={styles.modeBtn}
                onClick={() => setZoomFactor((z) => Math.max(0.4, z * 0.8))}
              >
                Phóng to
              </button>
              <button
                type="button"
                className={styles.modeBtn}
                onClick={() => setZoomFactor((z) => Math.min(2.5, z * 1.25))}
              >
                Thu nhỏ
              </button>
            </div>

            {!survey.ok ? (
              <div className={styles.modeResultBox}>{survey.error}</div>
            ) : (
              <>
                {/* BƯỚC 1 & 2: LỜI GIẢI KHẢO SÁT CHUẨN SGK */}
                <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
                  {survey.customReportText ??
                    [
                      `Hàm số: ${survey.titleFormula}`,
                      "",
                      `1. Tập xác định: ${survey.domainText}`,
                      "",
                      "2. Sự biến thiên:",
                      `• Đạo hàm: ${survey.derivativeText}`,
                      `• ${survey.criticalPointsText}`,
                      ...survey.monotonicityLines,
                      ...survey.extremaLines,
                      ...survey.limitsAndAsymptotesLines,
                    ].join("\n")}
                </div>

                {/* BẢNG BIẾN THIÊN (ẩn với hàm bậc nhất lớp 8; 2 dòng với bậc hai; 3 dòng với lớp 12) */}
                {survey.table.nodes.length > 0 && (
                  <>
                    <div style={{ fontSize: "12px", fontWeight: 700, color: "#004d95", marginTop: 2 }}>
                      Bảng biến thiên:
                    </div>
                    <VariationTableView table={survey.table} />
                  </>
                )}

                {/* BẢNG GIÁ TRỊ (Hàm bậc nhất lớp 8, Bậc hai lớp 9–10, Trùng phương lớp 12) */}
                {survey.valueTable && <ValueTableView data={survey.valueTable} />}

                {/* BƯỚC 3: ĐỒ THỊ & ĐIỂM ĐẶC BIỆT */}
                <div style={{ fontSize: "12px", fontWeight: 700, color: "#004d95", marginTop: 4 }}>
                  {family === "LINEAR" ? "4. Đồ thị đường thẳng:" : "3. Đồ thị hàm số:"}
                </div>
                <Survey2DCanvas survey={survey} zoomFactor={zoomFactor} />
                <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
                  {survey.graphNotesLines.join("\n")}
                </div>

                {segmentOut && (
                  <div
                    style={{
                      background: "#eff6ff",
                      border: "1px solid #93c5fd",
                      borderLeft: "4px solid #004d95",
                      borderRadius: "6px",
                      padding: "8px 10px",
                      fontSize: "12px",
                      fontFamily: "Consolas, monospace",
                      whiteSpace: "pre-wrap",
                      color: "#1e3a8a",
                    }}
                  >
                    {segmentOut.text}
                  </div>
                )}
              </>
            )}
          </>
        ) : (
          /* TAB 2: ĐỒ THỊ MẶT CONG 3D z = f(x, y) */
          <>
            <div className={styles.modeRow}>
              <span>z = f(x, y) =</span>
              <input
                className={styles.modeInput}
                placeholder="VD: x^2 - y^2, x^2 + y^2, 2*sin(sqrt(x^2 + y^2))"
                value={expr3D}
                onChange={(e) => setExpr3D(e.target.value)}
              />
            </div>

            <div className={styles.modeRow}>
              <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>Mặt mẫu:</span>
              {(
                [
                  ["Yên ngựa", "x^2 - y^2"],
                  ["Paraboloid", "0.5*(x^2 + y^2) - 2"],
                  ["Sóng tròn", "2*sin(sqrt(x^2 + y^2))"],
                  ["Đỉnh chuông", "3*exp(-(x^2 + y^2)/4)"],
                  ["Mặt phẳng", "2 - 0.5*x - 0.5*y"],
                ] as const
              ).map(([label, formula]) => (
                <button
                  key={label}
                  type="button"
                  className={styles.modeBtn}
                  style={{ fontSize: "10.5px", padding: "2px 6px" }}
                  onClick={() => setExpr3D(formula)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className={styles.modeRow}>
              <label
                style={{
                  fontSize: "11.5px",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  fontWeight: 600,
                }}
              >
                <input
                  type="checkbox"
                  checked={showTangent}
                  onChange={(e) => setShowTangent(e.target.checked)}
                />
                Mặt phẳng tiếp diện tại M₀(
              </label>
              <input
                className={styles.modeInput}
                style={{ maxWidth: 42 }}
                value={tanX0}
                onChange={(e) => setTanX0(e.target.value)}
              />
              <span>;</span>
              <input
                className={styles.modeInput}
                style={{ maxWidth: 42 }}
                value={tanY0}
                onChange={(e) => setTanY0(e.target.value)}
              />
              <span>)</span>
              <button
                type="button"
                className={styles.modeBtn}
                onClick={() => setRange3D((r) => Math.max(1.5, r - 0.5))}
              >
                Phóng to
              </button>
              <button
                type="button"
                className={styles.modeBtn}
                onClick={() => setRange3D((r) => Math.min(8, r + 0.5))}
              >
                Thu nhỏ
              </button>
            </div>

            <Surface3DCanvas
              expr={expr3D}
              angleMode={angleMode}
              range={range3D}
              showTangent={showTangent}
              x0={surfaceInfo.x0}
              y0={surfaceInfo.y0}
              fxVal={surfaceInfo.fxVal}
              fyVal={surfaceInfo.fyVal}
              z0Val={surfaceInfo.z0Val}
            />

            <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
              {surfaceInfo.deriv.ok
                ? [
                    `Đạo hàm riêng: z'_x = ${surfaceInfo.deriv.firstDeriv}  |  z'_y = ${surfaceInfo.deriv.partialY}`,
                    Number.isFinite(surfaceInfo.z0Val)
                      ? `Điểm M₀(${fmtExactVal(surfaceInfo.x0)}; ${fmtExactVal(surfaceInfo.y0)}; ${formatDecimal(surfaceInfo.z0Val)})`
                      : "M₀ không nằm trong tập xác định của mặt cong.",
                    Number.isFinite(surfaceInfo.fxVal) &&
                    Number.isFinite(surfaceInfo.fyVal) &&
                    Number.isFinite(surfaceInfo.dConst)
                      ? `Vectơ pháp tuyến n = (${formatDecimal(surfaceInfo.fxVal)}; ${formatDecimal(surfaceInfo.fyVal)}; -1)`
                      : "",
                    Number.isFinite(surfaceInfo.fxVal) &&
                    Number.isFinite(surfaceInfo.fyVal) &&
                    Number.isFinite(surfaceInfo.dConst)
                      ? `Mặt phẳng tiếp diện: z = ${formatDecimal(surfaceInfo.fxVal)}x + ${formatDecimal(surfaceInfo.fyVal)}y + ${formatDecimal(surfaceInfo.dConst)}`
                      : "",
                  ]
                    .filter(Boolean)
                    .join("\n")
                : `Lỗi biểu thức mặt cong: ${surfaceInfo.deriv.error}`}
            </div>
          </>
        )}
      </div>
    </section>
  );
}