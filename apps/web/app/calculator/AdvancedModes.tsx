"use client";

import React, { useState } from "react";
import styles from "./calculator.module.css";
import {
  AngleMode,
  ConicResult,
  ConicType,
  DomainType,
  GroupedRow,
  IneqOp,
  LimitDirection,
  LinearIneq2D,
  Point2D,
  Point3D,
  QuantifierType,
  RelOp,
  TrigFuncType,
  VarMap,
  angleLinePlaneDeg,
  angleTwoPlanesDeg,
  checkQuantifier,
  computeConic,
  computeGroupedStats,
  computeIndefiniteIntegral,
  computeLimit,
  distPointPlane,
  evaluateExpression,
  formatComplex,
  formatComplexPolar,
  formatDecimal,
  intersectLinePlane,
  matAdd,
  matDet,
  matInverse,
  matMul,
  matTranspose,
  planeFrom3Points,
  solveLinearIneq2D,
  solveLinearSystem,
  solvePolynomial,
  solvePolynomialInequality,
  solveTrigEquation,
} from "./mathEngine";
import {
  ConicCanvas,
  Edge3D,
  Geo2DCanvas,
  Geo3DCanvas,
  GraphCanvas,
  Ineq2DCanvas,
} from "./GeometrySuite";
import ScienceModes, { ExtraMode } from "./ScienceModes";

export type CalcMode =
  | "MENU"
  | "CALC"
  | "COMPLEX"
  | "POLY"
  | "SYS"
  | "INEQ1D"
  | "INEQ2D"
  | "TABLE"
  | "MATRIX"
  | "VECTOR"
  | "STATS"
  | "LOGIC"
  | "CONIC"
  | "TRIG"
  | "LIMIT"
  | "ANTIDERIV"
  | "GEO"
  | "GRAPH"
  | ExtraMode;

export default function AdvancedModes({
  mode,
  angleMode,
  vars,
}: {
  mode: CalcMode;
  angleMode: AngleMode;
  vars: VarMap;
}) {
  // 1. COMPLEX
  const [z1Re, setZ1Re] = useState("3");
  const [z1Im, setZ1Im] = useState("4");
  const [z2Re, setZ2Re] = useState("1");
  const [z2Im, setZ2Im] = useState("-2");
  const [complexOut, setComplexOut] = useState("");

  // 2. POLY
  const [polyDeg, setPolyDeg] = useState<2 | 3 | 4>(2);
  const [polyC, setPolyC] = useState(["1", "-5", "6", "0", "0"]);
  const [polyOut, setPolyOut] = useState("");

  // 3. SYSTEM 2-3-4
  const [sysN, setSysN] = useState<2 | 3 | 4>(3);
  const [sysG, setSysG] = useState<string[][]>([
    ["2", "1", "-1", "8", "0"],
    ["-3", "-1", "2", "-11", "0"],
    ["-2", "1", "2", "-3", "0"],
    ["0", "0", "0", "1", "1"],
  ]);
  const [sysOut, setSysOut] = useState("");

  // 4. INEQ 1D
  const [iqDeg, setIqDeg] = useState<2 | 3 | 4>(2);
  const [iqOp, setIqOp] = useState<IneqOp>(">");
  const [iqC, setIqC] = useState(["1", "-3", "2", "0", "0"]);
  const [iqOut, setIqOut] = useState("");

  // 5. INEQ 2D
  const [ineqs2D, setIneqs2D] = useState<LinearIneq2D[]>([
    { a: 1, b: 0, op: ">=", c: 0 },
    { a: 0, b: 1, op: ">=", c: 0 },
    { a: 1, b: 1, op: "<=", c: 6 },
    { a: 2, b: 1, op: "<=", c: 8 },
  ]);
  const [objP, setObjP] = useState("3");
  const [objQ, setObjQ] = useState("2");

  // 6. TABLE
  const [tblFx, setTblFx] = useState("x^2 - 4x + 3");
  const [tblGx, setTblGx] = useState("2x - 1");
  const [tblS, setTblS] = useState("-2");
  const [tblE, setTblE] = useState("6");
  const [tblSt, setTblSt] = useState("1");
  const [tblRows, setTblRows] = useState<Array<{ x: number; fx: number; gx: number }>>([]);

  // 7. MATRIX
  const [matN, setMatN] = useState<2 | 3 | 4>(3);
  const [matA, setMatA] = useState<string[][]>([
    ["1", "2", "0", "0"],
    ["0", "1", "3", "0"],
    ["2", "0", "1", "0"],
    ["0", "0", "0", "1"],
  ]);
  const [matB, setMatB] = useState<string[][]>([
    ["2", "0", "1", "0"],
    ["1", "1", "0", "0"],
    ["0", "2", "1", "0"],
    ["0", "0", "0", "1"],
  ]);
  const [matOut, setMatOut] = useState("");

  // 8. VECTOR 2D & 3D
  const [vecDim, setVecDim] = useState<2 | 3>(2);
  const [vecU, setVecU] = useState(["3", "4", "0"]);
  const [vecV, setVecV] = useState(["1", "2", "2"]);
  const [vecOut, setVecOut] = useState("");

  // 9. GROUPED STATS
  const [grpRows, setGrpRows] = useState<GroupedRow[]>([
    { a: 4, b: 5, freq: 3 },
    { a: 5, b: 6, freq: 7 },
    { a: 6, b: 7, freq: 12 },
    { a: 7, b: 8, freq: 10 },
    { a: 8, b: 9, freq: 5 },
    { a: 9, b: 10, freq: 3 },
  ]);

  // 10. LOGIC ∀, ∃
  const [quant, setQuant] = useState<QuantifierType>("FORALL");
  const [domain, setDomain] = useState<DomainType>("R");
  const [logLhs, setLogLhs] = useState("x^2 - 4x + 5");
  const [logRel, setLogRel] = useState<RelOp>(">");
  const [logRhs, setLogRhs] = useState("0");
  const [logOut, setLogOut] = useState<ReturnType<typeof checkQuantifier> | null>(null);

  // 11. CONIC
  const [conicType, setConicType] = useState<ConicType>("ELLIPSE");
  const [conicP1, setConicP1] = useState("5");
  const [conicP2, setConicP2] = useState("3");

  // 12. TRIG
  const [trigFn, setTrigFn] = useState<TrigFuncType>("sin");
  const [trigA, setTrigA] = useState("2");
  const [trigB, setTrigB] = useState("-π/3");
  const [trigM, setTrigM] = useState("√(2)/2");
  const [trigMin, setTrigMin] = useState("0");
  const [trigMax, setTrigMax] = useState("2π");
  const [trigIncMin, setTrigIncMin] = useState(true);
  const [trigIncMax, setTrigIncMax] = useState(true);
  const [trigOut, setTrigOut] = useState<ReturnType<typeof solveTrigEquation> | null>(null);

  // 13. LIMIT
  const [limExpr, setLimExpr] = useState("(x^2 - 4)/(x - 2)");
  const [limX0, setLimX0] = useState("2");
  const [limDir, setLimDir] = useState<LimitDirection>("BOTH");
  const [limOut, setLimOut] = useState<ReturnType<typeof computeLimit> | null>(null);

  // 14. ANTIDERIVATIVE
  const [antiExpr, setAntiExpr] = useState("3x^2 - 2x + 5 + sin(2x) + e^(3x)");
  const [antiOut, setAntiOut] = useState<ReturnType<typeof computeIndefiniteIntegral> | null>(null);

  // 15. GEO 2D & 3D
  const [geoTab, setGeoTab] = useState<"2D" | "3D">("3D");
  const [pts2D, setPts2D] = useState<Point2D[]>([
    { name: "A", x: 0, y: 0 },
    { name: "B", x: 5, y: 0 },
    { name: "C", x: 2, y: 4 },
  ]);
  const [pts3D, setPts3D] = useState<Point3D[]>([
    { name: "S", x: 0, y: 0, z: 4 },
    { name: "A", x: -2, y: -2, z: 0 },
    { name: "B", x: 2, y: -2, z: 0 },
    { name: "C", x: 2, y: 2, z: 0 },
    { name: "D", x: -2, y: 2, z: 0 },
  ]);
  const [edges3D, setEdges3D] = useState<Edge3D[]>([
    { from: "A", to: "B" }, { from: "B", to: "C" }, { from: "C", to: "D" }, { from: "D", to: "A", dashed: true },
    { from: "S", to: "A", dashed: true }, { from: "S", to: "B" }, { from: "S", to: "C" }, { from: "S", to: "D" },
  ]);
  const [sphere3D, setSphere3D] = useState<{ center: Point3D; radius: number } | null>(null);
  const [selP1, setSelP1] = useState("S");
  const [selP2, setSelP2] = useState("B");
  const [selP3, setSelP3] = useState("C");
  const [customDash, setCustomDash] = useState(false);
  const [geo3DMeasure, setGeo3DMeasure] = useState("");

  // 16. GRAPH
  const [graphFx, setGraphFx] = useState("x^2 - 2x - 3");
  const [graphGx, setGraphGx] = useState("x - 1");
  const [graphRange, setGraphRange] = useState(8);

  // Helpers cho Hình học 3D
  const applyPreset3D = (kind: string) => {
    setSphere3D(null);
    setGeo3DMeasure("");
    if (kind === "PYR4") {
      setPts3D([
        { name: "S", x: 0, y: 0, z: 4 },
        { name: "A", x: -2, y: -2, z: 0 }, { name: "B", x: 2, y: -2, z: 0 },
        { name: "C", x: 2, y: 2, z: 0 }, { name: "D", x: -2, y: 2, z: 0 },
      ]);
      setEdges3D([
        { from: "A", to: "B" }, { from: "B", to: "C" }, { from: "C", to: "D" }, { from: "D", to: "A", dashed: true },
        { from: "S", to: "A", dashed: true }, { from: "S", to: "B" }, { from: "S", to: "C" }, { from: "S", to: "D" },
      ]);
    } else if (kind === "TETRA") {
      setPts3D([
        { name: "S", x: 0, y: 0, z: 4 },
        { name: "A", x: 0, y: 2.5, z: 0 }, { name: "B", x: -2.2, y: -1.5, z: 0 }, { name: "C", x: 2.2, y: -1.5, z: 0 },
      ]);
      setEdges3D([
        { from: "A", to: "B", dashed: true }, { from: "B", to: "C" }, { from: "C", to: "A" },
        { from: "S", to: "A" }, { from: "S", to: "B" }, { from: "S", to: "C" },
      ]);
    } else if (kind === "PRISM") {
      setPts3D([
        { name: "A", x: 0, y: 2, z: 0 }, { name: "B", x: -2, y: -1.5, z: 0 }, { name: "C", x: 2, y: -1.5, z: 0 },
        { name: "A'", x: 0, y: 2, z: 3.5 }, { name: "B'", x: -2, y: -1.5, z: 3.5 }, { name: "C'", x: 2, y: -1.5, z: 3.5 },
      ]);
      setEdges3D([
        { from: "A", to: "B", dashed: true }, { from: "B", to: "C" }, { from: "C", to: "A" },
        { from: "A'", to: "B'" }, { from: "B'", to: "C'" }, { from: "C'", to: "A'" },
        { from: "A", to: "A'", dashed: true }, { from: "B", to: "B'" }, { from: "C", to: "C'" },
      ]);
    } else if (kind === "BOX" || kind === "CUBE") {
      const lx = kind === "CUBE" ? 3 : 4, ly = kind === "CUBE" ? 3 : 2.5, lz = 3;
      setPts3D([
        { name: "A", x: 0, y: 0, z: 0 }, { name: "B", x: lx, y: 0, z: 0 }, { name: "C", x: lx, y: ly, z: 0 }, { name: "D", x: 0, y: ly, z: 0 },
        { name: "A'", x: 0, y: 0, z: lz }, { name: "B'", x: lx, y: 0, z: lz }, { name: "C'", x: lx, y: ly, z: lz }, { name: "D'", x: 0, y: ly, z: lz },
      ]);
      setEdges3D([
        { from: "A", to: "B", dashed: true }, { from: "B", to: "C" }, { from: "C", to: "D" }, { from: "D", to: "A", dashed: true },
        { from: "A'", to: "B'" }, { from: "B'", to: "C'" }, { from: "C'", to: "D'" }, { from: "D'", to: "A'" },
        { from: "A", to: "A'", dashed: true }, { from: "B", to: "B'" }, { from: "C", to: "C'" }, { from: "D", to: "D'" },
      ]);
    } else if (kind === "SPHERE") {
      const center = { name: "I", x: 0, y: 0, z: 0 };
      setPts3D([center, { name: "N", x: 0, y: 0, z: 3 }, { name: "E", x: 3, y: 0, z: 0 }]);
      setEdges3D([{ from: "I", to: "E", color: "#f97316" }]);
      setSphere3D({ center, radius: 3 });
    }
  };

  const applyPreset2D = (nSides: number) => {
    const names = ["A", "B", "C", "D", "E", "F"];
    const r = 4;
    const pts: Point2D[] = Array.from({ length: nSides }, (_, i) => {
      const ang = (2 * Math.PI * i) / nSides - Math.PI / 2;
      return {
        name: names[i] ?? `P${i + 1}`,
        x: Number((r * Math.cos(ang)).toFixed(2)),
        y: Number((r * Math.sin(ang)).toFixed(2)),
      };
    });
    setPts2D(pts);
  };

  if (mode === "CALC" || mode === "MENU") return null;
if (["BAYES", "TRIANGLE", "BASEN", "SHEET", "CHEM", "PHYSICS", "BIO"].includes(mode)) {
  return <ScienceModes mode={mode as ExtraMode} angleMode={angleMode} vars={vars} />;
}

  return (
    <section className={styles.workspaceCard}>
      {/* COMPLEX */}
      {mode === "COMPLEX" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Số phức (Complex)</div>
          <div className={styles.modeRow}>
            <span>z₁ =</span>
            <input className={styles.modeInput} value={z1Re} onChange={(e) => setZ1Re(e.target.value)} />
            <span>+</span>
            <input className={styles.modeInput} value={z1Im} onChange={(e) => setZ1Im(e.target.value)} />
            <span>i</span>
          </div>
          <div className={styles.modeRow}>
            <span>z₂ =</span>
            <input className={styles.modeInput} value={z2Re} onChange={(e) => setZ2Re(e.target.value)} />
            <span>+</span>
            <input className={styles.modeInput} value={z2Im} onChange={(e) => setZ2Im(e.target.value)} />
            <span>i</span>
          </div>
          <div className={styles.modeRow}>
            {(["+", "-", "*", "/", "POLAR"] as const).map((op) => (
              <button
                key={op}
                type="button"
                className={styles.modeBtn}
                onClick={() => {
                  const a = Number(z1Re) || 0, b = Number(z1Im) || 0, c = Number(z2Re) || 0, d = Number(z2Im) || 0;
                  if (op === "POLAR") {
                    setComplexOut(`z₁ = ${formatComplex({ re: a, im: b })}\nDạng cực: ${formatComplexPolar({ re: a, im: b }, angleMode)}\nLiên hợp: ${formatComplex({ re: a, im: -b })}`);
                    return;
                  }
                  const denom = c * c + d * d;
                  if (op === "/" && denom === 0) { setComplexOut("Math ERROR"); return; }
                  const r =
                    op === "+" ? { re: a + c, im: b + d } :
                    op === "-" ? { re: a - c, im: b - d } :
                    op === "*" ? { re: a * c - b * d, im: a * d + b * c } :
                    { re: (a * c + b * d) / denom, im: (b * c - a * d) / denom };
                  setComplexOut(`KQ = ${formatComplex(r)}\nCực = ${formatComplexPolar(r, angleMode)}`);
                }}
              >
                {op === "POLAR" ? "r∠θ & z̄" : `z₁ ${op} z₂`}
              </button>
            ))}
          </div>
          {complexOut && <div className={styles.modeResultBox}>{complexOut}</div>}
        </div>
      )}

      {/* POLY */}
      {mode === "POLY" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Giải phương trình đa thức (Bậc 2, 3, 4)</div>
          <div className={styles.modeRow}>
            {([2, 3, 4] as const).map((d) => (
              <button key={d} type="button" className={`${styles.modeBtn} ${polyDeg === d ? styles.modeBtnOn : ""}`} onClick={() => setPolyDeg(d)}>
                Bậc {d}
              </button>
            ))}
          </div>
          <div className={styles.modeRow}>
            {Array.from({ length: polyDeg + 1 }, (_, i) => (
              <input
                key={i}
                className={styles.modeInput}
                placeholder={`a${polyDeg - i}`}
                value={polyC[i] ?? "0"}
                onChange={(e) => { const n = [...polyC]; n[i] = e.target.value; setPolyC(n); }}
              />
            ))}
            <button
              type="button"
              className={styles.modeBtn}
              onClick={() => {
                const s = solvePolynomial(polyC.slice(0, polyDeg + 1).map((v) => Number(v) || 0));
                setPolyOut([...s.roots.map((r, i) => `x${i + 1} = ${formatComplex(r)}`), ...s.extrema, ...s.steps].join("\n"));
              }}
            >
              Giải PT
            </button>
          </div>
          {polyOut && <div className={styles.modeResultBox}>{polyOut}</div>}
        </div>
      )}

{/* SYSTEM 2-3-4 */}
      {mode === "SYS" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Giải hệ phương trình tuyến tính (2, 3, 4 ẩn)</div>
          <div className={styles.modeRow}>
            {([2, 3, 4] as const).map((n) => (
              <button
                key={n}
                type="button"
                className={`${styles.modeBtn} ${sysN === n ? styles.modeBtnOn : ""}`}
                onClick={() => setSysN(n)}
              >
                Hệ {n} ẩn
              </button>
            ))}
          </div>
          {Array.from({ length: sysN }, (_, r) => (
            <div key={r} className={styles.modeRow}>
              {Array.from({ length: sysN + 1 }, (_, c) => (
                <React.Fragment key={c}>
                  {c === sysN && <strong>=</strong>}
                  <input
                    className={styles.modeInput}
                    placeholder={c < sysN ? `${["x", "y", "z", "t"][c] ?? `x${c + 1}`}` : "c"}
                    value={sysG[r]?.[c] ?? "0"}
                    onChange={(e) => {
                      const next = sysG.map((row) => [...row]);
                      const row = next[r];
                      if (row) row[c] = e.target.value;
                      setSysG(next);
                    }}
                  />
                </React.Fragment>
              ))}
            </div>
          ))}
          <button
            type="button"
            className={styles.modeBtn}
            onClick={() => {
              const aug = Array.from({ length: sysN }, (_, r) =>
                Array.from({ length: sysN + 1 }, (_, c) => Number(sysG[r]?.[c] ?? "0") || 0)
              );
              const res = solveLinearSystem(aug);
              if (res.status === "NONE") {
                setSysOut("Hệ phương trình vô nghiệm.");
              } else if (res.status === "INFINITE") {
                setSysOut("Hệ phương trình có vô số nghiệm.");
              } else {
                const names = ["x", "y", "z", "t"];
                const lines = (res.solutions ?? []).map((v, i) => {
                  const ex = evaluateExpression(String(v), angleMode, vars).exact;
                  return `${names[i] ?? `x${i + 1}`} = ${
                    ex ? `${ex.plain}  (≈ ${formatDecimal(v)})` : formatDecimal(v)
                  }`;
                });
                setSysOut(lines.join("\n"));
              }
            }}
          >
            Giải hệ phương trình
          </button>
          {sysOut && <div className={styles.modeResultBox}>{sysOut}</div>}
        </div>
      )}

      {/* INEQUALITY 1D */}
      {mode === "INEQ1D" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Giải bất phương trình 1 ẩn (Bậc 2, 3, 4)</div>
          <div className={styles.modeRow}>
            {([2, 3, 4] as const).map((d) => (
              <button
                key={d}
                type="button"
                className={`${styles.modeBtn} ${iqDeg === d ? styles.modeBtnOn : ""}`}
                onClick={() => setIqDeg(d)}
              >
                Bậc {d}
              </button>
            ))}
            <select
              className={styles.modeInput}
              value={iqOp}
              onChange={(e) => setIqOp(e.target.value as IneqOp)}
            >
              <option value=">">&gt; 0</option>
              <option value="<">&lt; 0</option>
              <option value=">=">≥ 0</option>
              <option value="<=">≤ 0</option>
            </select>
          </div>
          <div className={styles.modeRow}>
            {Array.from({ length: iqDeg + 1 }, (_, i) => (
              <input
                key={i}
                className={styles.modeInput}
                placeholder={`a${iqDeg - i}`}
                value={iqC[i] ?? "0"}
                onChange={(e) => {
                  const next = [...iqC];
                  next[i] = e.target.value;
                  setIqC(next);
                }}
              />
            ))}
            <button
              type="button"
              className={styles.modeBtn}
              onClick={() => {
                const coeffs = iqC.slice(0, iqDeg + 1).map((s) => Number(s) || 0);
                setIqOut(solvePolynomialInequality(coeffs, iqOp));
              }}
            >
              Giải BPT
            </button>
          </div>
          {iqOut && <div className={styles.modeResultBox}>{iqOut}</div>}
        </div>
      )}

      {/* SYSTEM OF 2D INEQUALITIES & FEASIBLE REGION */}
      {mode === "INEQ2D" &&
        (() => {
          const res2D = solveLinearIneq2D(ineqs2D, 50);
          const pVal = Number(objP) || 0;
          const qVal = Number(objQ) || 0;
          const evalVerts = res2D.realVertices.map((v, idx) => ({
            label: `M${idx + 1}(${formatDecimal(v.x)}; ${formatDecimal(v.y)})`,
            fVal: pVal * v.x + qVal * v.y,
          }));
          const maxF = evalVerts.reduce((m, v) => Math.max(m, v.fVal), -Infinity);
          const minF = evalVerts.reduce((m, v) => Math.min(m, v.fVal), Infinity);

          return (
            <div className={styles.wsBody}>
              <div className={styles.wsTitle}>Hệ bất phương trình 2 ẩn & Vẽ miền nghiệm</div>
              {ineqs2D.map((iq, idx) => (
                <div key={idx} className={styles.modeRow}>
                  <input
                    className={styles.modeInput}
                    value={iq.a}
                    onChange={(e) => {
                      const next = ineqs2D.map((item, i) =>
                        i === idx ? { ...item, a: Number(e.target.value) || 0 } : item
                      );
                      setIneqs2D(next);
                    }}
                  />
                  <span>x +</span>
                  <input
                    className={styles.modeInput}
                    value={iq.b}
                    onChange={(e) => {
                      const next = ineqs2D.map((item, i) =>
                        i === idx ? { ...item, b: Number(e.target.value) || 0 } : item
                      );
                      setIneqs2D(next);
                    }}
                  />
                  <span>y</span>
                  <select
                    className={styles.modeInput}
                    value={iq.op}
                    onChange={(e) => {
                      const next = ineqs2D.map((item, i) =>
                        i === idx ? { ...item, op: e.target.value as IneqOp } : item
                      );
                      setIneqs2D(next);
                    }}
                  >
                    <option value="<=">≤</option>
                    <option value=">=">≥</option>
                    <option value="<">&lt;</option>
                    <option value=">">&gt;</option>
                  </select>
                  <input
                    className={styles.modeInput}
                    value={iq.c}
                    onChange={(e) => {
                      const next = ineqs2D.map((item, i) =>
                        i === idx ? { ...item, c: Number(e.target.value) || 0 } : item
                      );
                      setIneqs2D(next);
                    }}
                  />
                  <button
                    type="button"
                    className={styles.modeBtnDanger}
                    onClick={() => setIneqs2D(ineqs2D.filter((_, i) => i !== idx))}
                  >
                    ✕
                  </button>
                </div>
              ))}
              <div className={styles.modeRow}>
                <button
                  type="button"
                  className={styles.modeBtn}
                  onClick={() => setIneqs2D([...ineqs2D, { a: 1, b: 1, op: "<=", c: 4 }])}
                >
                  + Thêm BPT
                </button>
                <span>Hàm mục tiêu F =</span>
                <input className={styles.modeInput} value={objP} onChange={(e) => setObjP(e.target.value)} />
                <span>x +</span>
                <input className={styles.modeInput} value={objQ} onChange={(e) => setObjQ(e.target.value)} />
                <span>y</span>
              </div>

              <Ineq2DCanvas ineqs={ineqs2D} result={res2D} range={10} />

              <div className={styles.modeResultBox}>
                {res2D.empty
                  ? "Miền nghiệm rỗng (hệ vô nghiệm)."
                  : [
                      res2D.unbounded
                        ? "Miền nghiệm không bị chặn (vô hạn)."
                        : `Miền nghiệm là đa giác ${res2D.realVertices.length} đỉnh:`,
                      ...evalVerts.map(
                        (v) =>
                          `• ${v.label} ⇒ F = ${formatDecimal(v.fVal)}${
                            !res2D.unbounded && v.fVal === maxF ? "  [MAX]" : ""
                          }${!res2D.unbounded && v.fVal === minF ? "  [MIN]" : ""}`
                      ),
                    ].join("\n")}
              </div>
            </div>
          );
        })()}

      {/* TABLE */}
      {mode === "TABLE" &&
        (() => {
          const maxFx = tblRows.reduce((m, r) => (Number.isFinite(r.fx) ? Math.max(m, r.fx) : m), -Infinity);
          const minFx = tblRows.reduce((m, r) => (Number.isFinite(r.fx) ? Math.min(m, r.fx) : m), Infinity);
          return (
            <div className={styles.wsBody}>
              <div className={styles.wsTitle}>Bảng giá trị hàm số f(x), g(x) (Tự tô MAX / MIN)</div>
              <div className={styles.modeRow}>
                <span>f(x) =</span>
                <input className={styles.modeInput} value={tblFx} onChange={(e) => setTblFx(e.target.value)} />
              </div>
              <div className={styles.modeRow}>
                <span>g(x) =</span>
                <input className={styles.modeInput} value={tblGx} onChange={(e) => setTblGx(e.target.value)} />
              </div>
              <div className={styles.modeRow}>
                <span>Start</span>
                <input className={styles.modeInput} value={tblS} onChange={(e) => setTblS(e.target.value)} />
                <span>End</span>
                <input className={styles.modeInput} value={tblE} onChange={(e) => setTblE(e.target.value)} />
                <span>Step</span>
                <input className={styles.modeInput} value={tblSt} onChange={(e) => setTblSt(e.target.value)} />
                <button
                  type="button"
                  className={styles.modeBtn}
                  onClick={() => {
                    const st = Number(tblS), en = Number(tblE), sp = Number(tblSt);
                    if (!Number.isFinite(st) || !Number.isFinite(en) || !Number.isFinite(sp) || sp <= 0) return;
                    const rows: Array<{ x: number; fx: number; gx: number }> = [];
                    for (let k = 0; k < 200; k++) {
                      const xv = Number((st + k * sp).toPrecision(10));
                      if (xv > en + 1e-9) break;
                      const rf = evaluateExpression(tblFx, angleMode, { ...vars, x: xv });
                      const rg = tblGx.trim()
                        ? evaluateExpression(tblGx, angleMode, { ...vars, x: xv })
                        : { ok: false, decimalText: "" };
                      rows.push({
                        x: xv,
                        fx: rf.ok && rf.value !== undefined ? rf.value : Number.NaN,
                        gx: rg.ok && rg.value !== undefined ? rg.value : Number.NaN,
                      });
                    }
                    setTblRows(rows);
                  }}
                >
                  Lập bảng
                </button>
              </div>
              {tblRows.length > 0 && (
                <div style={{ maxHeight: 260, overflowY: "auto" }}>
                  <table className={styles.miniTable}>
                    <thead>
                      <tr>
                        <th>x</th>
                        <th>f(x)</th>
                        <th>g(x)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {tblRows.map((r, idx) => (
                        <tr key={idx}>
                          <td>{formatDecimal(r.x)}</td>
                          <td className={r.fx === maxFx ? styles.cellMax : r.fx === minFx ? styles.cellMin : ""}>
                            {Number.isFinite(r.fx) ? formatDecimal(r.fx) : "ERR"}
                          </td>
                          <td>{Number.isFinite(r.gx) ? formatDecimal(r.gx) : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          );
        })()}

      {/* MATRIX */}
      {mode === "MATRIX" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Ma trận vuông (2×2, 3×3, 4×4)</div>
          <div className={styles.modeRow}>
            {([2, 3, 4] as const).map((n) => (
              <button
                key={n}
                type="button"
                className={`${styles.modeBtn} ${matN === n ? styles.modeBtnOn : ""}`}
                onClick={() => setMatN(n)}
              >
                {n}×{n}
              </button>
            ))}
          </div>
          <div className={styles.wsGrid2}>
            <div>
              <strong>Ma trận A</strong>
              {Array.from({ length: matN }, (_, r) => (
                <div key={r} className={styles.modeRow}>
                  {Array.from({ length: matN }, (_, c) => (
                    <input
                      key={c}
                      className={styles.modeInput}
                      value={matA[r]?.[c] ?? "0"}
                      onChange={(e) => {
                        const next = matA.map((row) => [...row]);
                        const row = next[r];
                        if (row) row[c] = e.target.value;
                        setMatA(next);
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
            <div>
              <strong>Ma trận B</strong>
              {Array.from({ length: matN }, (_, r) => (
                <div key={r} className={styles.modeRow}>
                  {Array.from({ length: matN }, (_, c) => (
                    <input
                      key={c}
                      className={styles.modeInput}
                      value={matB[r]?.[c] ?? "0"}
                      onChange={(e) => {
                        const next = matB.map((row) => [...row]);
                        const row = next[r];
                        if (row) row[c] = e.target.value;
                        setMatB(next);
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className={styles.modeRow}>
            {(["DET", "INV", "TRANS", "ADD", "SUB", "MUL"] as const).map((op) => (
              <button
                key={op}
                type="button"
                className={styles.modeBtn}
                onClick={() => {
                  const A = Array.from({ length: matN }, (_, r) =>
                    Array.from({ length: matN }, (_, c) => Number(matA[r]?.[c] ?? "0") || 0)
                  );
                  const B = Array.from({ length: matN }, (_, r) =>
                    Array.from({ length: matN }, (_, c) => Number(matB[r]?.[c] ?? "0") || 0)
                  );
                  const fmt = (M: number[][]) =>
                    M.map((row) => "[ " + row.map((v) => formatDecimal(v).padStart(7, " ")).join(" ") + " ]").join("\n");
                  if (op === "DET") setMatOut(`det(A) = ${formatDecimal(matDet(A))}`);
                  else if (op === "INV") {
                    const inv = matInverse(A);
                    setMatOut(inv ? `A⁻¹ =\n${fmt(inv)}` : "det(A) = 0 ⇒ Không có ma trận nghịch đảo.");
                  } else if (op === "TRANS") setMatOut(`Aᵀ =\n${fmt(matTranspose(A))}`);
                  else if (op === "ADD") setMatOut(`A + B =\n${fmt(matAdd(A, B, 1))}`);
                  else if (op === "SUB") setMatOut(`A − B =\n${fmt(matAdd(A, B, -1))}`);
                  else setMatOut(`A × B =\n${fmt(matMul(A, B))}`);
                }}
              >
                {op === "DET" ? "det(A)" : op === "INV" ? "A⁻¹" : op === "TRANS" ? "Aᵀ" : op === "ADD" ? "A+B" : op === "SUB" ? "A−B" : "A×B"}
              </button>
            ))}
          </div>
          {matOut && <div className={styles.modeResultBox}>{matOut}</div>}
        </div>
      )}

      {/* VECTOR 2D & 3D */}
      {mode === "VECTOR" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Vectơ 2 chiều (Oxy) & 3 chiều (Oxyz)</div>
          <div className={styles.modeRow}>
            <button
              type="button"
              className={`${styles.modeBtn} ${vecDim === 2 ? styles.modeBtnOn : ""}`}
              onClick={() => setVecDim(2)}
            >
              2 chiều (Oxy)
            </button>
            <button
              type="button"
              className={`${styles.modeBtn} ${vecDim === 3 ? styles.modeBtnOn : ""}`}
              onClick={() => setVecDim(3)}
            >
              3 chiều (Oxyz)
            </button>
          </div>
          <div className={styles.modeRow}>
            <span>u =</span>
            {Array.from({ length: vecDim }, (_, i) => (
              <input
                key={i}
                className={styles.modeInput}
                placeholder={["x", "y", "z"][i]}
                value={vecU[i] ?? "0"}
                onChange={(e) => {
                  const next = [...vecU];
                  next[i] = e.target.value;
                  setVecU(next);
                }}
              />
            ))}
          </div>
          <div className={styles.modeRow}>
            <span>v =</span>
            {Array.from({ length: vecDim }, (_, i) => (
              <input
                key={i}
                className={styles.modeInput}
                placeholder={["x", "y", "z"][i]}
                value={vecV[i] ?? "0"}
                onChange={(e) => {
                  const next = [...vecV];
                  next[i] = e.target.value;
                  setVecV(next);
                }}
              />
            ))}
          </div>
          <button
            type="button"
            className={styles.modeBtn}
            onClick={() => {
              const ux = Number(vecU[0] ?? "0") || 0;
              const uy = Number(vecU[1] ?? "0") || 0;
              const uz = vecDim === 3 ? Number(vecU[2] ?? "0") || 0 : 0;
              const vx = Number(vecV[0] ?? "0") || 0;
              const vy = Number(vecV[1] ?? "0") || 0;
              const vz = vecDim === 3 ? Number(vecV[2] ?? "0") || 0 : 0;

              const dot = ux * vx + uy * vy + uz * vz;
              const lenU = Math.hypot(ux, uy, uz);
              const lenV = Math.hypot(vx, vy, vz);
              const cosA = lenU > 0 && lenV > 0 ? Math.max(-1, Math.min(1, dot / (lenU * lenV))) : 0;
              const ang = angleMode === "DEG" ? (Math.acos(cosA) * 180) / Math.PI : Math.acos(cosA);
              const unit = angleMode === "DEG" ? "°" : " rad";

              if (vecDim === 2) {
                const det2 = ux * vy - uy * vx;
                setVecOut(
                  [
                    `u + v = (${formatDecimal(ux + vx)} ; ${formatDecimal(uy + vy)})`,
                    `u − v = (${formatDecimal(ux - vx)} ; ${formatDecimal(uy - vy)})`,
                    `Tích vô hướng u · v = ${formatDecimal(dot)}${Math.abs(dot) < 1e-9 ? "  (u ⊥ v)" : ""}`,
                    `|u| = ${formatDecimal(lenU)}  |  |v| = ${formatDecimal(lenV)}`,
                    `Góc ∠(u, v) = ${formatDecimal(ang)}${unit}`,
                    `Định thức [u, v] = ${formatDecimal(det2)}${
                      Math.abs(det2) < 1e-9 ? "  (Cùng phương)" : `  ⇒ S(Δ) = ${formatDecimal(Math.abs(det2) / 2)}`
                    }`,
                  ].join("\n")
                );
              } else {
                const cx = uy * vz - uz * vy;
                const cy = uz * vx - ux * vz;
                const cz = ux * vy - uy * vx;
                const lenC = Math.hypot(cx, cy, cz);
                setVecOut(
                  [
                    `u + v = (${formatDecimal(ux + vx)} ; ${formatDecimal(uy + vy)} ; ${formatDecimal(uz + vz)})`,
                    `u − v = (${formatDecimal(ux - vx)} ; ${formatDecimal(uy - vy)} ; ${formatDecimal(uz - vz)})`,
                    `Tích vô hướng u · v = ${formatDecimal(dot)}${Math.abs(dot) < 1e-9 ? "  (u ⊥ v)" : ""}`,
                    `Tích có hướng u × v = (${formatDecimal(cx)} ; ${formatDecimal(cy)} ; ${formatDecimal(cz)})`,
                    `|u| = ${formatDecimal(lenU)}  |  |v| = ${formatDecimal(lenV)}  |  |u × v| = ${formatDecimal(lenC)}`,
                    `Diện tích Δ tạo bởi u, v: S = ${formatDecimal(lenC / 2)}`,
                    `Góc ∠(u, v) = ${formatDecimal(ang)}${unit}`,
                  ].join("\n")
                );
              }
            }}
          >
            Tính toàn bộ tính chất vectơ ({vecDim}D)
          </button>
          {vecOut && <div className={styles.modeResultBox}>{vecOut}</div>}
        </div>
      )}

      {/* GROUPED STATS */}
      {mode === "STATS" &&
        (() => {
          const st = computeGroupedStats(grpRows);
          return (
            <div className={styles.wsBody}>
              <div className={styles.wsTitle}>Thống kê mẫu số liệu ghép nhóm [aᵢ ; bᵢ)</div>
              {grpRows.map((row, idx) => (
                <div key={idx} className={styles.modeRow}>
                  <span>[</span>
                  <input
                    className={styles.modeInput}
                    value={row.a}
                    onChange={(e) => {
                      const next = grpRows.map((r, i) =>
                        i === idx ? { ...r, a: Number(e.target.value) || 0 } : r
                      );
                      setGrpRows(next);
                    }}
                  />
                  <span>;</span>
                  <input
                    className={styles.modeInput}
                    value={row.b}
                    onChange={(e) => {
                      const next = grpRows.map((r, i) =>
                        i === idx ? { ...r, b: Number(e.target.value) || 0 } : r
                      );
                      setGrpRows(next);
                    }}
                  />
                  <span>)  nᵢ =</span>
                  <input
                    className={styles.modeInput}
                    value={row.freq}
                    onChange={(e) => {
                      const next = grpRows.map((r, i) =>
                        i === idx ? { ...r, freq: Number(e.target.value) || 0 } : r
                      );
                      setGrpRows(next);
                    }}
                  />
                  <button
                    type="button"
                    className={styles.modeBtnDanger}
                    onClick={() => setGrpRows(grpRows.filter((_, i) => i !== idx))}
                  >
                    ✕
                  </button>
                </div>
              ))}
              <button
                type="button"
                className={styles.modeBtn}
                onClick={() => {
                  const last = grpRows[grpRows.length - 1];
                  const step = last ? Math.max(1, last.b - last.a) : 1;
                  const a = last ? last.b : 0;
                  setGrpRows([...grpRows, { a, b: a + step, freq: 1 }]);
                }}
              >
                + Thêm nhóm
              </button>
              <div className={styles.modeResultBox}>
                {st
                  ? [
                      `Cỡ mẫu n = ${st.n}`,
                      `Số trung bình x̄ = ${formatDecimal(st.mean)}`,
                      `Mốt Mₒ = ${formatDecimal(st.mode)}`,
                      `Tứ phân vị: Q₁ = ${formatDecimal(st.q1)}  |  Mₑ (Q₂) = ${formatDecimal(st.median)}  |  Q₃ = ${formatDecimal(st.q3)}`,
                      `Khoảng tứ phân vị ΔQ = Q₃ − Q₁ = ${formatDecimal(st.iqr)}`,
                      `Phương sai s² (chia n) = ${formatDecimal(st.popVar)}  ⇒  Độ lệch chuẩn s = ${formatDecimal(st.popSD)}`,
                      `Phương sai hiệu chỉnh (chia n−1) = ${formatDecimal(st.sampleVar)}  ⇒  s' = ${formatDecimal(st.sampleSD)}`,
                    ].join("\n")
                  : "Nhập ít nhất 1 nhóm hợp lệ (b > a và tần số nᵢ > 0)."}
              </div>
            </div>
          );
        })()}

      {/* QUANTIFIER LOGIC ∀, ∃ */}
      {mode === "LOGIC" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Kiểm tra tính Đúng/Sai mệnh đề ∀, ∃</div>
          <div className={styles.modeRow}>
            <select
              className={styles.modeInput}
              value={quant}
              onChange={(e) => setQuant(e.target.value as QuantifierType)}
            >
              <option value="FORALL">∀ (Với mọi)</option>
              <option value="EXISTS">∃ (Tồn tại)</option>
            </select>
            <span>x ∈</span>
            <select
              className={styles.modeInput}
              value={domain}
              onChange={(e) => setDomain(e.target.value as DomainType)}
            >
              <option value="R">ℝ (Số thực)</option>
              <option value="Z">ℤ (Số nguyên)</option>
              <option value="N">ℕ (Số tự nhiên)</option>
              <option value="N*">ℕ* (Nguyên dương)</option>
            </select>
          </div>
          <div className={styles.modeRow}>
            <input className={styles.modeInput} value={logLhs} onChange={(e) => setLogLhs(e.target.value)} />
            <select
              className={styles.modeInput}
              style={{ maxWidth: 68 }}
              value={logRel}
              onChange={(e) => setLogRel(e.target.value as RelOp)}
            >
              <option value=">">&gt;</option>
              <option value="<">&lt;</option>
              <option value=">=">≥</option>
              <option value="<=">≤</option>
              <option value="=">=</option>
              <option value="!=">≠</option>
            </select>
            <input className={styles.modeInput} value={logRhs} onChange={(e) => setLogRhs(e.target.value)} />
            <button
              type="button"
              className={styles.modeBtn}
              onClick={() => setLogOut(checkQuantifier(quant, domain, logLhs, logRel, logRhs))}
            >
              Kiểm tra
            </button>
          </div>
          {logOut && (
            <div className={styles.modeResultBox}>
              {`Kết luận: ${logOut.verdict}\nGiải thích: ${logOut.evidence}\nMệnh đề phủ định: ${logOut.negation}`}
            </div>
          )}
        </div>
      )}

      {/* 3 CONIC SECTIONS */}
      {mode === "CONIC" &&
        (() => {
          const conicRes: ConicResult | null = computeConic(
            conicType,
            Number(conicP1) || 0,
            Number(conicP2) || 0
          );
          return (
            <div className={styles.wsBody}>
              <div className={styles.wsTitle}>3 đường Conic (Elip, Hypebol, Parabol)</div>
              <div className={styles.modeRow}>
                {(["ELLIPSE", "HYPERBOLA", "PARABOLA"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`${styles.modeBtn} ${conicType === t ? styles.modeBtnOn : ""}`}
                    onClick={() => setConicType(t)}
                  >
                    {t === "ELLIPSE" ? "Elip" : t === "HYPERBOLA" ? "Hypebol" : "Parabol"}
                  </button>
                ))}
              </div>
              <div className={styles.modeRow}>
                {conicType === "PARABOLA" ? (
                  <>
                    <span>y² = 2px với p =</span>
                    <input className={styles.modeInput} value={conicP1} onChange={(e) => setConicP1(e.target.value)} />
                  </>
                ) : (
                  <>
                    <span>a =</span>
                    <input className={styles.modeInput} value={conicP1} onChange={(e) => setConicP1(e.target.value)} />
                    <span>b =</span>
                    <input className={styles.modeInput} value={conicP2} onChange={(e) => setConicP2(e.target.value)} />
                  </>
                )}
              </div>
              <ConicCanvas conic={conicRes} />
              <div className={styles.modeResultBox}>
                {conicRes
                  ? [`Phương trình chính tắc: ${conicRes.equation}`, ...conicRes.lines].join("\n")
                  : "Nhập tham số dương hợp lệ."}
              </div>
            </div>
          );
        })()}

      {/* TRIGONOMETRIC EQUATION */}
      {mode === "TRIG" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Giải phương trình lượng giác & lọc nghiệm trên khoảng/đoạn</div>
          <div className={styles.modeRow}>
            <select
              className={styles.modeInput}
              style={{ maxWidth: 74 }}
              value={trigFn}
              onChange={(e) => setTrigFn(e.target.value as TrigFuncType)}
            >
              <option value="sin">sin</option>
              <option value="cos">cos</option>
              <option value="tan">tan</option>
              <option value="cot">cot</option>
            </select>
            <span>(</span>
            <input className={styles.modeInput} placeholder="a" value={trigA} onChange={(e) => setTrigA(e.target.value)} />
            <span>x +</span>
            <input className={styles.modeInput} placeholder="b" value={trigB} onChange={(e) => setTrigB(e.target.value)} />
            <span>) =</span>
            <input className={styles.modeInput} placeholder="m" value={trigM} onChange={(e) => setTrigM(e.target.value)} />
          </div>
          <div className={styles.modeRow}>
            <span>Miền x ∈</span>
            <button type="button" className={styles.modeBtn} onClick={() => setTrigIncMin((v) => !v)}>
              {trigIncMin ? "[" : "("}
            </button>
            <input className={styles.modeInput} value={trigMin} onChange={(e) => setTrigMin(e.target.value)} />
            <span>;</span>
            <input className={styles.modeInput} value={trigMax} onChange={(e) => setTrigMax(e.target.value)} />
            <button type="button" className={styles.modeBtn} onClick={() => setTrigIncMax((v) => !v)}>
              {trigIncMax ? "]" : ")"}
            </button>
            <button
              type="button"
              className={styles.modeBtn}
              onClick={() =>
                setTrigOut(
                  solveTrigEquation(trigFn, trigA, trigB, trigM, trigMin, trigMax, trigIncMin, trigIncMax)
                )
              }
            >
              Giải
            </button>
          </div>
          {trigOut && (
            <div className={styles.modeResultBox}>
              {!trigOut.ok
                ? trigOut.error
                : [
                    "Họ nghiệm tổng quát:",
                    ...trigOut.generalSolutions.map((s) => `• ${s}`),
                    "",
                    `Các nghiệm thuộc ${trigIncMin ? "[" : "("}${trigMin}; ${trigMax}${trigIncMax ? "]" : ")"} (${trigOut.intervalRoots.length} nghiệm):`,
                    trigOut.intervalRoots.length === 0
                      ? "• Không có nghiệm nào trong miền đã chọn."
                      : trigOut.intervalRoots.map((r, i) => `x${i + 1} = ${r.rad}  (${r.deg})`).join("\n"),
                  ].join("\n")}
            </div>
          )}
        </div>
      )}

      {/* LIMIT */}
      {mode === "LIMIT" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Tính giới hạn hàm số (Limit)</div>
          <div className={styles.modeRow}>
            <span>f(x) =</span>
            <input className={styles.modeInput} value={limExpr} onChange={(e) => setLimExpr(e.target.value)} />
          </div>
          <div className={styles.modeRow}>
            <span>Chiều:</span>
            <select
              className={styles.modeInput}
              value={limDir}
              onChange={(e) => setLimDir(e.target.value as LimitDirection)}
            >
              <option value="BOTH">x → x₀ (2 phía)</option>
              <option value="RIGHT">x → x₀⁺ (Bên phải)</option>
              <option value="LEFT">x → x₀⁻ (Bên trái)</option>
              <option value="POS_INF">x → +∞</option>
              <option value="NEG_INF">x → −∞</option>
            </select>
            {(limDir === "BOTH" || limDir === "RIGHT" || limDir === "LEFT") && (
              <>
                <span>x₀ =</span>
                <input className={styles.modeInput} value={limX0} onChange={(e) => setLimX0(e.target.value)} />
              </>
            )}
            <button
              type="button"
              className={styles.modeBtn}
              onClick={() => setLimOut(computeLimit(limExpr, limX0, limDir, angleMode))}
            >
              Tính lim
            </button>
          </div>
          {limOut && (
            <div className={styles.modeResultBox}>
              {`Kết quả: ${limOut.display}\n${limOut.detail}`}
            </div>
          )}
        </div>
      )}

      {/* ANTIDERIVATIVE (INDEFINITE INTEGRAL + C) */}
      {mode === "ANTIDERIV" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Tích phân không cận (Nguyên hàm + C)</div>
          <div className={styles.modeRow}>
            <span>∫ (</span>
            <input className={styles.modeInput} value={antiExpr} onChange={(e) => setAntiExpr(e.target.value)} />
            <span>) dx</span>
            <button
              type="button"
              className={styles.modeBtn}
              onClick={() => setAntiOut(computeIndefiniteIntegral(antiExpr))}
            >
              Tìm nguyên hàm
            </button>
          </div>
          {antiOut && (
            <div className={styles.modeResultBox}>
              {antiOut.ok ? `${antiOut.result}\n${antiOut.note}` : antiOut.note}
            </div>
          )}
        </div>
      )}

      {/* GEOMETRY 2D & 3D */}
      {mode === "GEO" &&
        (() => {
          // Tính chu vi & diện tích đa giác 2D (Shoelace)
          let perim2D = 0;
          let area2D = 0;
          for (let i = 0; i < pts2D.length; i++) {
            const a = pts2D[i];
            const b = pts2D[(i + 1) % pts2D.length];
            if (a && b) {
              perim2D += Math.hypot(b.x - a.x, b.y - a.y);
              area2D += a.x * b.y - b.x * a.y;
            }
          }
          area2D = Math.abs(area2D) / 2;

          const pNames3D = pts3D.map((p) => p.name);

          return (
            <div className={styles.wsBody}>
              <div className={styles.wsTitle}>Hình học trực quan 2D & 3D (Xoay 360°)</div>
              <div className={styles.modeRow}>
                <button
                  type="button"
                  className={`${styles.modeBtn} ${geoTab === "2D" ? styles.modeBtnOn : ""}`}
                  onClick={() => setGeoTab("2D")}
                >
                  Hình học phẳng 2D
                </button>
                <button
                  type="button"
                  className={`${styles.modeBtn} ${geoTab === "3D" ? styles.modeBtnOn : ""}`}
                  onClick={() => setGeoTab("3D")}
                >
                  Hình học không gian 3D
                </button>
              </div>

              {geoTab === "2D" ? (
                <>
                  <div className={styles.modeRow}>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset2D(3)}>Tam giác</button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset2D(4)}>Tứ giác</button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset2D(5)}>Ngũ giác</button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset2D(6)}>Lục giác</button>
                    <button
                      type="button"
                      className={styles.modeBtn}
                      onClick={() =>
                        setPts2D([...pts2D, { name: `P${pts2D.length + 1}`, x: 1, y: 1 }])
                      }
                    >
                      + Đỉnh
                    </button>
                  </div>
                  <Geo2DCanvas points={pts2D} />
                  {pts2D.map((pt, idx) => (
                    <div key={idx} className={styles.modeRow}>
                      <input
                        className={styles.modeInput}
                        style={{ maxWidth: 46 }}
                        value={pt.name}
                        onChange={(e) =>
                          setPts2D(pts2D.map((p, i) => (i === idx ? { ...p, name: e.target.value } : p)))
                        }
                      />
                      <span>x:</span>
                      <input
                        className={styles.modeInput}
                        value={pt.x}
                        onChange={(e) =>
                          setPts2D(pts2D.map((p, i) => (i === idx ? { ...p, x: Number(e.target.value) || 0 } : p)))
                        }
                      />
                      <span>y:</span>
                      <input
                        className={styles.modeInput}
                        value={pt.y}
                        onChange={(e) =>
                          setPts2D(pts2D.map((p, i) => (i === idx ? { ...p, y: Number(e.target.value) || 0 } : p)))
                        }
                      />
                      <button
                        type="button"
                        className={styles.modeBtnDanger}
                        onClick={() => setPts2D(pts2D.filter((_, i) => i !== idx))}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <div className={styles.modeResultBox}>
                    {`Số đỉnh: ${pts2D.length} | Chu vi ≈ ${formatDecimal(perim2D)} | Diện tích ≈ ${formatDecimal(area2D)}`}
                  </div>
                </>
              ) : (
                <>
                  <div className={styles.modeRow}>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset3D("PYR4")}>Chóp S.ABCD</button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset3D("TETRA")}>Tứ diện</button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset3D("PRISM")}>Lăng trụ</button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset3D("BOX")}>Hình hộp CN</button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset3D("CUBE")}>Lập phương</button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset3D("SPHERE")}>Mặt cầu</button>
                  </div>

                  <Geo3DCanvas points={pts3D} edges={edges3D} sphere={sphere3D} />

                  {/* Công cụ dựng hình phụ & đo đường-mặt / mặt-mặt */}
                  <div className={styles.modeRow}>
                    <span>P1:</span>
                    <select className={styles.modeInput} value={selP1} onChange={(e) => setSelP1(e.target.value)}>
                      {pNames3D.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                    <span>P2:</span>
                    <select className={styles.modeInput} value={selP2} onChange={(e) => setSelP2(e.target.value)}>
                      {pNames3D.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                    <span>P3:</span>
                    <select className={styles.modeInput} value={selP3} onChange={(e) => setSelP3(e.target.value)}>
                      {pNames3D.map((n) => <option key={n} value={n}>{n}</option>)}
                    </select>
                  </div>

                  <div className={styles.modeRow}>
                    <label style={{ fontSize: 11, display: "flex", alignItems: "center", gap: 4 }}>
                      <input
                        type="checkbox"
                        checked={customDash}
                        onChange={(e) => setCustomDash(e.target.checked)}
                      />
                      Nét đứt
                    </label>
                    <button
                      type="button"
                      className={styles.modeBtn}
                      onClick={() => {
                        if (selP1 && selP2 && selP1 !== selP2) {
                          setEdges3D([...edges3D, { from: selP1, to: selP2, dashed: customDash, color: "#f97316" }]);
                        }
                      }}
                    >
                      Nối P1–P2
                    </button>
                    <button
                      type="button"
                      className={styles.modeBtn}
                      onClick={() => {
                        const a = pts3D.find((p) => p.name === selP1);
                        const b = pts3D.find((p) => p.name === selP2);
                        if (!a || !b) return;
                        const mName = `M_${a.name}${b.name}`;
                        const mid: Point3D = {
                          name: mName,
                          x: (a.x + b.x) / 2,
                          y: (a.y + b.y) / 2,
                          z: (a.z + b.z) / 2,
                        };
                        if (!pts3D.some((p) => p.name === mName)) setPts3D([...pts3D, mid]);
                        setGeo3DMeasure(`Trung điểm ${mName}(${formatDecimal(mid.x)}; ${formatDecimal(mid.y)}; ${formatDecimal(mid.z)})`);
                      }}
                    >
                      + Trung điểm
                    </button>
                    <button
                      type="button"
                      className={styles.modeBtn}
                      onClick={() => {
                        const a = pts3D.find((p) => p.name === selP1);
                        const b = pts3D.find((p) => p.name === selP2);
                        const c = pts3D.find((p) => p.name === selP3);
                        if (!a || !b || !c) return;
                        const gName = `G_${a.name}${b.name}${c.name}`;
                        const g: Point3D = {
                          name: gName,
                          x: (a.x + b.x + c.x) / 3,
                          y: (a.y + b.y + c.y) / 3,
                          z: (a.z + b.z + c.z) / 3,
                        };
                        if (!pts3D.some((p) => p.name === gName)) setPts3D([...pts3D, g]);
                        setGeo3DMeasure(`Trọng tâm ${gName}(${formatDecimal(g.x)}; ${formatDecimal(g.y)}; ${formatDecimal(g.z)})`);
                      }}
                    >
                      + Trọng tâm
                    </button>
                  </div>

                  <div className={styles.modeRow}>
                    <button
                      type="button"
                      className={styles.modeBtn}
                      onClick={() => {
                        const a = pts3D.find((p) => p.name === selP1);
                        const b = pts3D.find((p) => p.name === selP2);
                        const baseA = pts3D.find((p) => p.name === "A") ?? pts3D[0];
                        const baseB = pts3D.find((p) => p.name === "B") ?? pts3D[1];
                        const baseC = pts3D.find((p) => p.name === "C") ?? pts3D[2];
                        if (!a || !b || !baseA || !baseB || !baseC) return;
                        const pl = planeFrom3Points(baseA, baseB, baseC);
                        if (!pl) { setGeo3DMeasure("3 điểm mặt đáy thẳng hàng."); return; }
                        const ang = angleLinePlaneDeg(a, b, pl);
                        const distA = distPointPlane(a, pl);
                        const inter = intersectLinePlane(a, b, pl);
                        setGeo3DMeasure(
                          [
                            `Độ dài ${a.name}${b.name} = ${formatDecimal(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z))}`,
                            `d(${a.name}, (${baseA.name}${baseB.name}${baseC.name})) = ${formatDecimal(distA)}`,
                            `Góc (${a.name}${b.name}, (${baseA.name}${baseB.name}${baseC.name})) = ${formatDecimal(ang)}°`,
                            inter
                              ? `Giao điểm với mp(${baseA.name}${baseB.name}${baseC.name}): I(${formatDecimal(inter.x)}; ${formatDecimal(inter.y)}; ${formatDecimal(inter.z)})`
                              : "Đường thẳng song song hoặc nằm trong mặt phẳng đáy.",
                          ].join("\n")
                        );
                      }}
                    >
                      Đường – Mặt
                    </button>
                    <button
                      type="button"
                      className={styles.modeBtn}
                      onClick={() => {
                        const a = pts3D.find((p) => p.name === selP1);
                        const b = pts3D.find((p) => p.name === selP2);
                        const c = pts3D.find((p) => p.name === selP3);
                        const baseA = pts3D.find((p) => p.name === "A") ?? pts3D[0];
                        const baseB = pts3D.find((p) => p.name === "B") ?? pts3D[1];
                        const baseC = pts3D.find((p) => p.name === "C") ?? pts3D[2];
                        if (!a || !b || !c || !baseA || !baseB || !baseC) return;
                        const pl1 = planeFrom3Points(a, b, c);
                        const pl2 = planeFrom3Points(baseA, baseB, baseC);
                        if (!pl1 || !pl2) { setGeo3DMeasure("Cần chọn 3 điểm không thẳng hàng để tạo mặt phẳng."); return; }
                        const ang = angleTwoPlanesDeg(pl1, pl2);
                        setGeo3DMeasure(
                          `Góc giữa mp(${a.name}${b.name}${c.name}) và mp(${baseA.name}${baseB.name}${baseC.name}) = ${formatDecimal(ang)}°`
                        );
                      }}
                    >
                      Mặt – Mặt
                    </button>
                    <button
                      type="button"
                      className={styles.modeBtn}
                      onClick={() =>
                        setPts3D([...pts3D, { name: `K${pts3D.length}`, x: 1, y: 1, z: 2 }])
                      }
                    >
                      + Điểm tọa độ
                    </button>
                  </div>

                  {geo3DMeasure && <div className={styles.modeResultBox}>{geo3DMeasure}</div>}

                  {/* Danh sách tọa độ điểm 3D cho phép sửa trực tiếp */}
                  <div style={{ maxHeight: 150, overflowY: "auto", display: "flex", flexDirection: "column", gap: 4 }}>
                    {pts3D.map((pt, idx) => (
                      <div key={idx} className={styles.modeRow}>
                        <input
                          className={styles.modeInput}
                          style={{ maxWidth: 50 }}
                          value={pt.name}
                          onChange={(e) =>
                            setPts3D(pts3D.map((p, i) => (i === idx ? { ...p, name: e.target.value } : p)))
                          }
                        />
                        <input
                          className={styles.modeInput}
                          value={pt.x}
                          onChange={(e) =>
                            setPts3D(pts3D.map((p, i) => (i === idx ? { ...p, x: Number(e.target.value) || 0 } : p)))
                          }
                        />
                        <input
                          className={styles.modeInput}
                          value={pt.y}
                          onChange={(e) =>
                            setPts3D(pts3D.map((p, i) => (i === idx ? { ...p, y: Number(e.target.value) || 0 } : p)))
                          }
                        />
                        <input
                          className={styles.modeInput}
                          value={pt.z}
                          onChange={(e) =>
                            setPts3D(pts3D.map((p, i) => (i === idx ? { ...p, z: Number(e.target.value) || 0 } : p)))
                          }
                        />
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })()}

      {/* GRAPH PRO */}
      {mode === "GRAPH" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Vẽ đồ thị 2 hàm số f(x), g(x)</div>
          <div className={styles.modeRow}>
            <span style={{ color: "#004d95", fontWeight: 700 }}>f(x) =</span>
            <input className={styles.modeInput} value={graphFx} onChange={(e) => setGraphFx(e.target.value)} />
          </div>
          <div className={styles.modeRow}>
            <span style={{ color: "#dc2626", fontWeight: 700 }}>g(x) =</span>
            <input className={styles.modeInput} value={graphGx} onChange={(e) => setGraphGx(e.target.value)} />
            <button type="button" className={styles.modeBtn} onClick={() => setGraphRange((r) => Math.max(2, r - 2))}>
              Phóng to
            </button>
            <button type="button" className={styles.modeBtn} onClick={() => setGraphRange((r) => Math.min(30, r + 2))}>
              Thu nhỏ
            </button>
          </div>
          <GraphCanvas fxExpr={graphFx} gxExpr={graphGx} angleMode={angleMode} vars={vars} range={graphRange} />
        </div>
      )}
    </section>
  );
}