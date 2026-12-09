"use client";

import React, { useState } from "react";
import styles from "./calculator.module.css";
import { AngleMode, formatDecimal } from "./mathEngine";
import { SymbolicDerivResult, computeSymbolicDerivative } from "./symbolicDeriv";
import SolidExtrasPanel from "./SolidExtrasPanel";

export type Feature25_26Mode = "DERIV" | "MENSURATION";

type AreaShape =
  | "TRI_GEN"
  | "TRI_EQU"
  | "TRI_ISO"
  | "TRI_RIGHT"
  | "QUAD"
  | "CIRCLE"
  | "SECTOR"
  | "SEGMENT"
  | "ANNULUS";

type QuadSub = "SQUARE" | "RECT" | "PARALLELOGRAM" | "RHOMBUS" | "TRAPEZOID";

type VolumeShape =
  | "BOX"
  | "CUBE"
  | "PRISM"
  | "PYRAMID"
  | "FRUSTUM_PYR"
  | "CYLINDER"
  | "CONE"
  | "FRUSTUM_CONE"
  | "SPHERE";

// Hiển thị đẹp kết quả có chứa π (VD: 100π/3) kèm giá trị thập phân
function fmtPi(coef: number): string {
  if (!Number.isFinite(coef)) return "ERR";
  if (Math.abs(coef) < 1e-12) return "0";
  const val = coef * Math.PI;
  const r = Math.round(coef);
  if (Math.abs(coef - r) < 1e-10) {
    return `${r === 1 ? "" : r === -1 ? "-" : r}π  (≈ ${formatDecimal(val)})`;
  }
  for (const d of [2, 3, 4, 6, 8, 12, 360]) {
    const num = Math.round(coef * d);
    if (Math.abs(coef * d - num) < 1e-9) {
      return `${num === 1 ? "" : num === -1 ? "-" : num}π/${d}  (≈ ${formatDecimal(val)})`;
    }
  }
  return `${formatDecimal(coef)}π  (≈ ${formatDecimal(val)})`;
}

export default function MensurationModes({
  mode,
  angleMode,
}: {
  mode: Feature25_26Mode;
  angleMode: AngleMode;
}) {
  // ==================== TÍNH NĂNG 25: ĐẠO HÀM GIẢI TÍCH ====================
  const [varCount, setVarCount] = useState<1 | 2>(1);
  const [derivVar, setDerivVar] = useState("x");
  const [derivExpr, setDerivExpr] = useState("x^2 + 2");
  const [evalX, setEvalX] = useState("");
  const [evalY, setEvalY] = useState("");
  const [derivOut, setDerivOut] = useState<SymbolicDerivResult | null>(null);

  // ==================== TÍNH NĂNG 26: DIỆN TÍCH & THỂ TÍCH KNTT ====================
  const [mainTab, setMainTab] = useState<"AREA" | "VOL">("AREA");

  // Diện tích hình phẳng
  const [areaShape, setAreaShape] = useState<AreaShape>("TRI_GEN");
  const [triSub, setTriSub] = useState<"BH" | "SSS">("BH");
  const [quadSub, setQuadSub] = useState<QuadSub>("TRAPEZOID");
  const [p1, setP1] = useState("6");
  const [p2, setP2] = useState("4");
  const [p3, setP3] = useState("5");

  // Thể tích hình khối
  const [volShape, setVolShape] = useState<VolumeShape>("CONE");
  const [v1, setV1] = useState("3");
  const [v2, setV2] = useState("4");
  const [v3, setV3] = useState("5");

  if (mode === "DERIV") {
    return (
      <div className={styles.wsBody}>
        <div className={styles.wsTitle}>
          Đạo hàm giải tích (1 biến, 2 biến, hàm hợp)
        </div>

        <div className={styles.modeRow}>
          <button
            type="button"
            className={`${styles.modeBtn} ${varCount === 1 ? styles.modeBtnOn : ""}`}
            onClick={() => {
              setVarCount(1);
              setDerivOut(null);
            }}
          >
            Hàm 1 biến f(x)
          </button>
          <button
            type="button"
            className={`${styles.modeBtn} ${varCount === 2 ? styles.modeBtnOn : ""}`}
            onClick={() => {
              setVarCount(2);
              if (derivExpr === "x^2 + 2") setDerivExpr("x^2*y + 3x*y^2");
              setDerivOut(null);
            }}
          >
            Hàm 2 biến f(x,y)
          </button>
          {varCount === 1 && (
            <>
              <span>Biến:</span>
              <select
                className={styles.modeInput}
                style={{ maxWidth: 52 }}
                value={derivVar}
                onChange={(e) => setDerivVar(e.target.value)}
              >
                <option value="x">x</option>
                <option value="t">t</option>
                <option value="u">u</option>
              </select>
            </>
          )}
        </div>

        <div className={styles.modeRow}>
          <span>{varCount === 1 ? `d/d${derivVar}(` : "f(x,y) ="}</span>
          <input
            className={styles.modeInput}
            placeholder="VD: x^2 + 2, sin(2x+1), (3x-1)^4"
            value={derivExpr}
            onChange={(e) => setDerivExpr(e.target.value)}
          />
          {varCount === 1 && <span>)</span>}
        </div>

        <div className={styles.modeRow}>
          <span>Tính tại (tùy chọn): {varCount === 1 ? `${derivVar}₀=` : "x₀="}</span>
          <input
            className={styles.modeInput}
            style={{ maxWidth: 68 }}
            placeholder="Trống"
            value={evalX}
            onChange={(e) => setEvalX(e.target.value)}
          />
          {varCount === 2 && (
            <>
              <span>y₀=</span>
              <input
                className={styles.modeInput}
                style={{ maxWidth: 68 }}
                placeholder="Trống"
                value={evalY}
                onChange={(e) => setEvalY(e.target.value)}
              />
            </>
          )}
          <button
            type="button"
            className={styles.modeBtn}
            onClick={() =>
              setDerivOut(
                computeSymbolicDerivative(derivExpr, varCount, derivVar, evalX, evalY, angleMode)
              )
            }
          >
            Tính đạo hàm
          </button>
        </div>

        {derivOut && (
          <div className={styles.modeResultBox}>
            {!derivOut.ok
              ? derivOut.error
              : varCount === 1
              ? [
                  `f'(${derivVar}) = ${derivOut.firstDeriv}`,
                  `f''(${derivVar}) = ${derivOut.secondDeriv}`,
                  ...(derivOut.evalAtPoint ? [derivOut.evalAtPoint] : []),
                ].join("\n")
              : [
                  `Đạo hàm riêng theo x:  f'_x = ${derivOut.firstDeriv}`,
                  `Đạo hàm riêng theo y:  f'_y = ${derivOut.partialY}`,
                  `Đạo hàm cấp 2:  f''_xx = ${derivOut.secondDeriv}  |  f''_yy = ${derivOut.secondPartialYY}`,
                  `Đạo hàm hỗn hợp:  f''_xy = ${derivOut.mixedPartialXY}`,
                  `Vi phân toàn phần:  ${derivOut.totalDifferential}`,
                  ...(derivOut.evalAtPoint ? [derivOut.evalAtPoint] : []),
                ].join("\n")}
          </div>
        )}
        <SolidExtrasPanel />
      </div>
    );
  }

  // ==================== TÍNH NĂNG 26: DIỆN TÍCH & THỂ TÍCH ====================
  const a = Number(p1) || 0;
  const b = Number(p2) || 0;
  const c = Number(p3) || 0;

  const computeAreaDisplay = (): { result: string; formula: string } => {
    switch (areaShape) {
      case "TRI_GEN": {
        if (triSub === "BH") {
          const S = 0.5 * a * b;
          return {
            result: `Diện tích tam giác S = ${formatDecimal(S)}`,
            formula: "S = (1/2) · a · h   (a: cạnh đáy, h: chiều cao tương ứng)",
          };
        }
        if (a <= 0 || b <= 0 || c <= 0 || a + b <= c || a + c <= b || b + c <= a) {
          return {
            result: "3 cạnh chưa tạo thành tam giác hợp lệ.",
            formula: "Công thức Heron: S = √[p(p − a)(p − b)(p − c)] với p = (a + b + c)/2",
          };
        }
        const p = (a + b + c) / 2;
        const S = Math.sqrt(p * (p - a) * (p - b) * (p - c));
        return {
          result: `Nửa chu vi p = ${formatDecimal(p)}\nDiện tích tam giác S = ${formatDecimal(S)}`,
          formula: "S = √[p(p − a)(p − b)(p − c)]   với   p = (a + b + c)/2",
        };
      }
      case "TRI_EQU": {
        const S = (a * a * Math.sqrt(3)) / 4;
        const h = (a * Math.sqrt(3)) / 2;
        return {
          result: `Diện tích S = ${formatDecimal(S)}\nĐường cao h = ${formatDecimal(h)} | Chu vi P = ${formatDecimal(3 * a)}`,
          formula: "S = (a²√3) / 4   |   Đường cao: h = (a√3) / 2",
        };
      }
      case "TRI_ISO": {
        const disc = a * a - (b * b) / 4;
        if (a <= 0 || b <= 0 || disc <= 0) {
          return {
            result: "Cạnh bên a phải lớn hơn nửa cạnh đáy b/2.",
            formula: "h = √(a² − b²/4)   ⇒   S = (1/2) · b · h = (b/4)√(4a² − b²)",
          };
        }
        const h = Math.sqrt(disc);
        const S = 0.5 * b * h;
        return {
          result: `Đường cao ứng với đáy h = ${formatDecimal(h)}\nDiện tích tam giác cân S = ${formatDecimal(S)}`,
          formula: "h = √(a² − (b/2)²)   ⇒   S = (1/2) · b · h   (a: cạnh bên, b: cạnh đáy)",
        };
      }
      case "TRI_RIGHT": {
        const hyp = Math.hypot(a, b);
        const S = 0.5 * a * b;
        const h = hyp > 0 ? (a * b) / hyp : 0;
        return {
          result: `Cạnh huyền c = ${formatDecimal(hyp)} | Đường cao h = ${formatDecimal(h)}\nDiện tích tam giác vuông S = ${formatDecimal(S)}`,
          formula: "S = (1/2) · a · b   |   c = √(a² + b²)   |   h = (a · b)/c",
        };
      }
      case "QUAD": {
        if (quadSub === "SQUARE") {
          return {
            result: `Diện tích hình vuông S = ${formatDecimal(a * a)}\nChu vi P = ${formatDecimal(4 * a)} | Đường chéo d = ${formatDecimal(a * Math.SQRT2)}`,
            formula: "S = a²   |   P = 4a   |   Đường chéo d = a√2",
          };
        }
        if (quadSub === "RECT") {
          return {
            result: `Diện tích hình chữ nhật S = ${formatDecimal(a * b)}\nChu vi P = ${formatDecimal(2 * (a + b))}`,
            formula: "S = a · b   |   P = 2(a + b)",
          };
        }
        if (quadSub === "PARALLELOGRAM") {
          return {
            result: `Diện tích hình bình hành S = ${formatDecimal(a * b)}`,
            formula: "S = a · h   (a: cạnh đáy, h: chiều cao tương ứng)",
          };
        }
        if (quadSub === "RHOMBUS") {
          return {
            result: `Diện tích hình thoi S = ${formatDecimal(0.5 * a * b)}`,
            formula: "S = (1/2) · d₁ · d₂   (d₁, d₂: độ dài hai đường chéo)",
          };
        }
        return {
          result: `Diện tích hình thang S = ${formatDecimal(((a + b) * c) / 2)}`,
          formula: "S = [(a + b) · h] / 2   (a, b: hai đáy; h: chiều cao)",
        };
      }
      case "CIRCLE":
        return {
          result: `Diện tích hình tròn S = ${fmtPi(a * a)}\nChu vi đường tròn C = ${fmtPi(2 * a)}`,
          formula: "S = πR²   |   Chu vi C = 2πR",
        };
      case "SECTOR": {
        const S = (Math.PI * a * a * b) / 360;
        const l = (Math.PI * a * b) / 180;
        return {
          result: `Diện tích hình quạt S = ${fmtPi((a * a * b) / 360)}\nĐộ dài cung tròn l = ${fmtPi((a * b) / 180)}`,
          formula: "S_quạt = (πR²n) / 360   |   Độ dài cung l = (πRn) / 180   (n°: số đo cung)",
        };
      }
      case "SEGMENT": {
        const rad = (b * Math.PI) / 180;
        const sSector = (Math.PI * a * a * b) / 360;
        const sTri = 0.5 * a * a * Math.sin(rad);
        const S = sSector - sTri;
        return {
          result: `S_quạt = ${formatDecimal(sSector)} | S_tam giác = ${formatDecimal(sTri)}\nDiện tích hình viên phân S = ${formatDecimal(S)}`,
          formula: "S_viên phân = S_quạt − S_ΔOAB = (πR²n)/360 − (1/2)R²·sin(n°)",
        };
      }
      case "ANNULUS": {
        const diff = a * a - b * b;
        return {
          result:
            a < b
              ? "Bán kính ngoài R phải lớn hơn bán kính trong r."
              : `Diện tích hình vành khăn S = ${fmtPi(diff)}`,
          formula: "S_vành khăn = π(R² − r²)   (R: bán kính ngoài, r: bán kính trong)",
        };
      }
    }
  };

  const x = Number(v1) || 0;
  const y = Number(v2) || 0;
  const z = Number(v3) || 0;

  const computeVolDisplay = (): { result: string; formula: string } => {
    switch (volShape) {
      case "BOX": {
        const V = x * y * z;
        const Sxq = 2 * (x + y) * z;
        const Stp = Sxq + 2 * x * y;
        return {
          result: `Thể tích V = ${formatDecimal(V)}\nS_xq = ${formatDecimal(Sxq)} | S_tp = ${formatDecimal(Stp)}`,
          formula: "V = a · b · c   |   S_xq = 2(a + b)c   |   S_tp = S_xq + 2ab",
        };
      }
      case "CUBE":
        return {
          result: `Thể tích V = ${formatDecimal(x ** 3)}\nS_xq = ${formatDecimal(4 * x * x)} | S_tp = ${formatDecimal(6 * x * x)} | Đường chéo d = ${formatDecimal(x * Math.sqrt(3))}`,
          formula: "V = a³   |   S_xq = 4a²   |   S_tp = 6a²   |   d = a√3",
        };
      case "PRISM": {
        const V = x * z;
        const Sxq = y * z;
        return {
          result: `Thể tích lăng trụ đứng V = ${formatDecimal(V)}\nS_xq = ${formatDecimal(Sxq)} | S_tp = ${formatDecimal(Sxq + 2 * x)}`,
          formula: "V = B · h   |   S_xq = C_đáy · h   |   S_tp = S_xq + 2B",
        };
      }
      case "PYRAMID": {
        const V = (x * y) / 3;
        return {
          result: `Thể tích hình chóp V = ${formatDecimal(V)}`,
          formula: "V = (1/3) · B · h   |   Chóp đều: S_xq = (1/2) · C_đáy · d (d: trung đoạn)",
        };
      }
      case "FRUSTUM_PYR": {
        const V = (z / 3) * (x + Math.sqrt(Math.max(0, x * y)) + y);
        return {
          result: `Thể tích chóp cụt đều V = ${formatDecimal(V)}`,
          formula: "V = (h / 3) · (B + √(B · B') + B')   (B, B': diện tích 2 đáy; h: chiều cao)",
        };
      }
      case "CYLINDER":
        return {
          result: `Thể tích hình trụ V = ${fmtPi(x * x * y)}\nS_xq = ${fmtPi(2 * x * y)} | S_tp = ${fmtPi(2 * x * y + 2 * x * x)}`,
          formula: "V = πR²h   |   S_xq = 2πRh   |   S_tp = 2πRh + 2πR²",
        };
      case "CONE": {
        const l = Math.hypot(x, y);
        return {
          result: `Đường sinh l = ${formatDecimal(l)}\nThể tích hình nón V = ${fmtPi((x * x * y) / 3)}\nS_xq = ${fmtPi(x * l)} | S_tp = ${fmtPi(x * l + x * x)}`,
          formula: "V = (1/3)πR²h   |   l = √(R² + h²)   |   S_xq = πRl   |   S_tp = πRl + πR²",
        };
      }
      case "FRUSTUM_CONE": {
        const l = Math.hypot(x - y, z);
        const coefV = (z / 3) * (x * x + x * y + y * y);
        const coefSxq = (x + y) * l;
        return {
          result: `Đường sinh l = ${formatDecimal(l)}\nThể tích nón cụt V = ${fmtPi(coefV)}\nS_xq = ${fmtPi(coefSxq)} | S_tp = ${fmtPi(coefSxq + x * x + y * y)}`,
          formula: "V = (1/3)πh(R² + Rr + r²)   |   l = √[(R − r)² + h²]   |   S_xq = π(R + r)l",
        };
      }
      case "SPHERE":
        return {
          result: `Thể tích khối cầu V = ${fmtPi((4 / 3) * x ** 3)}\nDiện tích mặt cầu S = ${fmtPi(4 * x * x)}`,
          formula: "V = (4/3)πR³   |   Diện tích mặt cầu S = 4πR²",
        };
    }
  };

  const activeOut = mainTab === "AREA" ? computeAreaDisplay() : computeVolDisplay();

  return (
    <section className={styles.workspaceCard}>
      <div className={styles.wsBody}>
        <div className={styles.wsTitle}>
          Diện tích hình phẳng & Thể tích hình khối (SGK Kết nối tri thức)
        </div>

        <div className={styles.modeRow}>
          <button
            type="button"
            className={`${styles.modeBtn} ${mainTab === "AREA" ? styles.modeBtnOn : ""}`}
            onClick={() => setMainTab("AREA")}
          >
            📐 Diện tích hình phẳng (9 hình)
          </button>
          <button
            type="button"
            className={`${styles.modeBtn} ${mainTab === "VOL" ? styles.modeBtnOn : ""}`}
            onClick={() => setMainTab("VOL")}
          >
            🧊 Thể tích hình khối (9 khối)
          </button>
        </div>

        {mainTab === "AREA" ? (
          <>
            <div className={styles.modeRow}>
              {(
                [
                  ["TRI_GEN", "TG thường"],
                  ["TRI_EQU", "TG đều"],
                  ["TRI_ISO", "TG cân"],
                  ["TRI_RIGHT", "TG vuông"],
                  ["QUAD", "Tứ giác"],
                  ["CIRCLE", "Hình tròn"],
                  ["SECTOR", "Hình quạt"],
                  ["SEGMENT", "Viên phân"],
                  ["ANNULUS", "Vành khăn"],
                ] as Array<[AreaShape, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`${styles.modeBtn} ${areaShape === id ? styles.modeBtnOn : ""}`}
                  onClick={() => setAreaShape(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            {areaShape === "TRI_GEN" && (
              <div className={styles.modeRow}>
                <button
                  type="button"
                  className={`${styles.modeBtn} ${triSub === "BH" ? styles.modeBtnOn : ""}`}
                  onClick={() => setTriSub("BH")}
                >
                  Biết đáy a & cao h
                </button>
                <button
                  type="button"
                  className={`${styles.modeBtn} ${triSub === "SSS" ? styles.modeBtnOn : ""}`}
                  onClick={() => setTriSub("SSS")}
                >
                  Biết 3 cạnh a, b, c (Heron)
                </button>
              </div>
            )}

            {areaShape === "QUAD" && (
              <div className={styles.modeRow}>
                {(
                  [
                    ["SQUARE", "Hình vuông"],
                    ["RECT", "Hình chữ nhật"],
                    ["PARALLELOGRAM", "Hình bình hành"],
                    ["RHOMBUS", "Hình thoi"],
                    ["TRAPEZOID", "Hình thang"],
                  ] as Array<[QuadSub, string]>
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    className={`${styles.modeBtn} ${quadSub === id ? styles.modeBtnOn : ""}`}
                    onClick={() => setQuadSub(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {/* Các ô nhập kích thước theo từng hình phẳng */}
            <div className={styles.modeRow}>
              <span>
                {areaShape === "TRI_GEN" && triSub === "BH"
                  ? "Đáy a ="
                  : areaShape === "TRI_GEN" && triSub === "SSS"
                  ? "Cạnh a ="
                  : areaShape === "TRI_EQU"
                  ? "Cạnh a ="
                  : areaShape === "TRI_ISO"
                  ? "Cạnh bên a ="
                  : areaShape === "TRI_RIGHT"
                  ? "Cạnh góc vuông a ="
                  : areaShape === "QUAD" && quadSub === "SQUARE"
                  ? "Cạnh a ="
                  : areaShape === "QUAD" && quadSub === "RECT"
                  ? "Chiều dài a ="
                  : areaShape === "QUAD" && quadSub === "PARALLELOGRAM"
                  ? "Cạnh đáy a ="
                  : areaShape === "QUAD" && quadSub === "RHOMBUS"
                  ? "Đường chéo d₁ ="
                  : areaShape === "QUAD" && quadSub === "TRAPEZOID"
                  ? "Đáy lớn a ="
                  : areaShape === "ANNULUS"
                  ? "Bán kính ngoài R ="
                  : "Bán kính R ="}
              </span>
              <input className={styles.modeInput} value={p1} onChange={(e) => setP1(e.target.value)} />

              {((areaShape === "TRI_GEN") ||
                areaShape === "TRI_ISO" ||
                areaShape === "TRI_RIGHT" ||
                (areaShape === "QUAD" && quadSub !== "SQUARE") ||
                areaShape === "SECTOR" ||
                areaShape === "SEGMENT" ||
                areaShape === "ANNULUS") && (
                <>
                  <span>
                    {areaShape === "TRI_GEN" && triSub === "BH"
                      ? "Cao h ="
                      : areaShape === "TRI_GEN" && triSub === "SSS"
                      ? "Cạnh b ="
                      : areaShape === "TRI_ISO"
                      ? "Cạnh đáy b ="
                      : areaShape === "TRI_RIGHT"
                      ? "Cạnh góc vuông b ="
                      : areaShape === "QUAD" && quadSub === "RECT"
                      ? "Chiều rộng b ="
                      : areaShape === "QUAD" && quadSub === "PARALLELOGRAM"
                      ? "Chiều cao h ="
                      : areaShape === "QUAD" && quadSub === "RHOMBUS"
                      ? "Đường chéo d₂ ="
                      : areaShape === "QUAD" && quadSub === "TRAPEZOID"
                      ? "Đáy nhỏ b ="
                      : areaShape === "ANNULUS"
                      ? "Bán kính trong r ="
                      : "Số đo cung n° ="}
                  </span>
                  <input className={styles.modeInput} value={p2} onChange={(e) => setP2(e.target.value)} />
                </>
              )}

              {((areaShape === "TRI_GEN" && triSub === "SSS") ||
                (areaShape === "QUAD" && quadSub === "TRAPEZOID")) && (
                <>
                  <span>{areaShape === "TRI_GEN" ? "Cạnh c =" : "Chiều cao h ="}</span>
                  <input className={styles.modeInput} value={p3} onChange={(e) => setP3(e.target.value)} />
                </>
              )}
            </div>
          </>
        ) : (
          <>
            <div className={styles.modeRow}>
              {(
                [
                  ["BOX", "Hộp CN"],
                  ["CUBE", "Lập phương"],
                  ["PRISM", "Lăng trụ đứng"],
                  ["PYRAMID", "Hình chóp"],
                  ["FRUSTUM_PYR", "Chóp cụt đều"],
                  ["CYLINDER", "Hình trụ"],
                  ["CONE", "Hình nón"],
                  ["FRUSTUM_CONE", "Nón cụt"],
                  ["SPHERE", "Khối cầu"],
                ] as Array<[VolumeShape, string]>
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  className={`${styles.modeBtn} ${volShape === id ? styles.modeBtnOn : ""}`}
                  onClick={() => setVolShape(id)}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className={styles.modeRow}>
              <span>
                {volShape === "BOX"
                  ? "Dài a ="
                  : volShape === "CUBE"
                  ? "Cạnh a ="
                  : volShape === "PRISM" || volShape === "PYRAMID"
                  ? "Diện tích đáy B ="
                  : volShape === "FRUSTUM_PYR"
                  ? "Đáy lớn B ="
                  : volShape === "FRUSTUM_CONE"
                  ? "Bán kính lớn R ="
                  : "Bán kính R ="}
              </span>
              <input className={styles.modeInput} value={v1} onChange={(e) => setV1(e.target.value)} />

              {volShape !== "CUBE" && volShape !== "SPHERE" && (
                <>
                  <span>
                    {volShape === "BOX"
                      ? "Rộng b ="
                      : volShape === "PRISM"
                      ? "Chu vi đáy C ="
                      : volShape === "FRUSTUM_PYR"
                      ? "Đáy nhỏ B' ="
                      : volShape === "FRUSTUM_CONE"
                      ? "Bán kính nhỏ r ="
                      : "Chiều cao h ="}
                  </span>
                  <input className={styles.modeInput} value={v2} onChange={(e) => setV2(e.target.value)} />
                </>
              )}

              {(volShape === "BOX" ||
                volShape === "PRISM" ||
                volShape === "FRUSTUM_PYR" ||
                volShape === "FRUSTUM_CONE") && (
                <>
                  <span>Chiều cao h =</span>
                  <input className={styles.modeInput} value={v3} onChange={(e) => setV3(e.target.value)} />
                </>
              )}
            </div>
          </>
        )}

        {/* Kết quả kèm khung nhắc lại công thức SGK Kết nối tri thức */}
        <div className={styles.modeResultBox}>{activeOut.result}</div>
        <div
          style={{
            background: "#eff6ff",
            border: "1px solid #93c5fd",
            borderLeft: "4px solid #004d95",
            borderRadius: "6px",
            padding: "8px 11px",
            fontSize: "12px",
            color: "#1e3a8a",
            fontWeight: 600,
          }}
        >
          📖 Công thức ghi nhớ (SGK KNTT): <span style={{ fontFamily: "Consolas, monospace" }}>{activeOut.formula}</span>
        </div>
      </div>
    </section>
  );
}