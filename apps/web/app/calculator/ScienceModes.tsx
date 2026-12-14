"use client";

import React, { useState } from "react";
import styles from "./calculator.module.css";
import BayesExtrasPanel from "./BayesExtrasPanel";
import {
  AngleMode,
  VarMap,
  evaluateExpression,
  formatDecimal,
  planeFrom3Points,
} from "./mathEngine";
import {
  CHEM_ELEMENTS,
  SCI_CONSTANTS,
  UnitCategory,
  binomialCDF,
  binomialPMF,
  computeBayes,
  convertUnitValue,
  normalCDF,
  parseChemFormula,
  poissonPMF,
  solveTriangle,
} from "./scienceData";

export type ExtraMode = "BAYES" | "TRIANGLE" | "BASEN" | "SHEET" | "CHEM" | "PHYSICS" | "BIO";

export default function ScienceModes({
  mode,
  angleMode,
  vars,
  initialPhyTab = "SOLVER",
}: {
  mode: ExtraMode;
  angleMode: AngleMode;
  vars: VarMap;
  initialPhyTab?: "UNIT" | "CONST" | "SOLVER";
}) {
  // ===== 18. BAYES, PHÂN PHỐI & Mô phỏng xác suất =====
  const [probTab, setProbTab] = useState<"BAYES" | "DIST" | "BOX">("BAYES");
  const [hypCount, setHypCount] = useState<2 | 3>(2);
  const [pH, setPH] = useState(["0.4", "0.6", "0"]);
  const [pAGivenH, setPAGivenH] = useState(["0.8", "0.3", "0.5"]);
  const [bayesOut, setBayesOut] = useState("");

  const [distKind, setDistKind] = useState<"BINOM" | "NORMAL" | "POISSON">("BINOM");
  const [dP1, setDP1] = useState("10");
  const [dP2, setDP2] = useState("0.5");
  const [dX, setDX] = useState("5");
  const [distOut, setDistOut] = useState("");

  const [boxType, setBoxType] = useState<"COIN" | "DICE">("DICE");
  const [boxTrials, setBoxTrials] = useState("100");
  const [boxOut, setBoxOut] = useState("");

  // ===== 19. GIẢI TAM GIÁC, HÌNH QUẠT & OXYZ =====
  const [triTab, setTriTab] = useState<"TRI" | "SECTOR" | "OXYZ">("TRI");
  const [triCase, setTriCase] = useState<"SSS" | "SAS" | "ASA">("SSS");
  const [triV1, setTriV1] = useState("3");
  const [triV2, setTriV2] = useState("4");
  const [triV3, setTriV3] = useState("5");
  const [triOut, setTriOut] = useState("");

  const [secR, setSecR] = useState("6");
  const [secDeg, setSecDeg] = useState("60");
  const [secOut, setSecOut] = useState("");

  const [oxA, setOxA] = useState(["1", "0", "0"]);
  const [oxB, setOxB] = useState(["0", "2", "0"]);
  const [oxC, setOxC] = useState(["0", "0", "3"]);
  const [oxLine, setOxLine] = useState(["3", "-4", "5"]);
  const [oxOut, setOxOut] = useState("");

  // ===== 20. BASE-N & TỈ LỆ THỨC =====
  const [baseIn, setBaseIn] = useState("255");
  const [baseRadix, setBaseRadix] = useState<10 | 2 | 8 | 16>(10);
  const [bitB, setBitB] = useState("15");
  const [ratA, setRatA] = useState("3");
  const [ratB, setRatB] = useState("4");
  const [ratC, setRatC] = useState("9");

  // ===== 21. SPREADSHEET & CẤP SỐ =====
  const [sheetTab, setSheetTab] = useState<"SHEET" | "SEQ">("SHEET");
  const [cells, setCells] = useState<string[][]>([
    ["10", "20", "=A1+B1", ""],
    ["15", "25", "=A2+B2", ""],
    ["30", "10", "=A3+B3", ""],
    ["=SUM(A1:A3)", "=AVG(B1:B3)", "=SUM(C1:C3)", ""],
    ["", "", "", ""],
    ["", "", "", ""],
  ]);
  const [seqKind, setSeqKind] = useState<"CSC" | "CSN">("CSC");
  const [seqU1, setSeqU1] = useState("2");
  const [seqD, setSeqD] = useState("3");
  const [seqN, setSeqN] = useState("10");

  // ===== 22. HÓA HỌC KNTT =====
  const [chemTab, setChemTab] = useState<"MOLAR" | "TABLE" | "SOL">("MOLAR");
  const [chemFormula, setChemFormula] = useState("Fe2(SO4)3");
  const [chemSearch, setChemSearch] = useState("");
  const [molN, setMolN] = useState("0.2");
  const [volL, setVolL] = useState("0.5");
  const [mCt, setMCt] = useState("20");
  const [mDd, setMDd] = useState("200");
  const [hConc, setHConc] = useState("0.001");

  // ===== 23. VẬT LÝ & ĐỔI ĐƠN VỊ =====
  const [phyTab, setPhyTab] = useState<"UNIT" | "CONST" | "SOLVER">(initialPhyTab);
  const [uCat, setUCat] = useState<UnitCategory>("SPEED");
  const [uVal, setUVal] = useState("36");
  const [uFrom, setUFrom] = useState("km/h");
  const [uTo, setUTo] = useState("m/s");
  const [lensF, setLensF] = useState("10");
  const [lensD, setLensD] = useState("15");
  const [ohmU, setOhmU] = useState("12");
  const [ohmR, setOhmR] = useState("4");
  const [oscA, setOscA] = useState("5");
  const [oscW, setOscW] = useState("2*pi");

  // ===== 24. SINH HỌC ADN & PHÂN BÀO =====
  const [bioN, setBioN] = useState("3000");
  const [bioPctA, setBioPctA] = useState("20");
  const [bio2n, setBio2n] = useState("8");
  const [bioK, setBioK] = useState("4");

  // Helper đánh giá ô Spreadsheet
  const evalCell = (raw: string, depth = 0): string => {
    const t = raw.trim();
    if (!t.startsWith("=") || depth > 6) return t;
    let body = t.slice(1).toUpperCase();

    const readNum = (colCh: string, rowNum: number): number => {
      const cIdx = colCh.charCodeAt(0) - 65;
      const rIdx = rowNum - 1;
      const valStr = evalCell(cells[rIdx]?.[cIdx] ?? "0", depth + 1);
      const n = Number(valStr);
      return Number.isFinite(n) ? n : 0;
    };

    // SUM(A1:A3), AVG(B1:B3)
    body = body.replace(/(SUM|AVG)\(([A-D])(\d+):([A-D])(\d+)\)/g, (_, fn, c1, r1, c2, r2) => {
      const colStart = Math.min(c1.charCodeAt(0) - 65, c2.charCodeAt(0) - 65);
      const colEnd = Math.max(c1.charCodeAt(0) - 65, c2.charCodeAt(0) - 65);
      const rowStart = Math.min(Number(r1), Number(r2));
      const rowEnd = Math.max(Number(r1), Number(r2));
      let sum = 0, cnt = 0;
      for (let r = rowStart; r <= rowEnd; r++) {
        for (let c = colStart; c <= colEnd; c++) {
          sum += readNum(String.fromCharCode(65 + c), r);
          cnt++;
        }
      }
      return String(fn === "AVG" && cnt > 0 ? sum / cnt : sum);
    });

    // Tham chiếu ô đơn A1..D6
    body = body.replace(/\b([A-D])(\d+)\b/g, (_, colCh, rowStr) =>
      String(readNum(colCh, Number(rowStr)))
    );

    const r = evaluateExpression(body, angleMode, vars);
    return r.ok ? r.decimalText : "ERR";
  };

  return (
    <section className={styles.workspaceCard}>
      {/* ===== 18. XÁC SUẤT, BAYES & Mô phỏng xác suất ===== */}
      {mode === "BAYES" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Xác suất toàn phần, Công thức Bayes & Mô phỏng xác suất</div>
          <div className={styles.modeRow}>
            <button type="button" className={`${styles.modeBtn} ${probTab === "BAYES" ? styles.modeBtnOn : ""}`} onClick={() => setProbTab("BAYES")}>
              Bayes & XS Toàn phần
            </button>
            <button type="button" className={`${styles.modeBtn} ${probTab === "DIST" ? styles.modeBtnOn : ""}`} onClick={() => setProbTab("DIST")}>
              Phân phối (B, N, P)
            </button>
            <button type="button" className={`${styles.modeBtn} ${probTab === "BOX" ? styles.modeBtnOn : ""}`} onClick={() => setProbTab("BOX")}>
              Mô phỏng xác suất (Mô phỏng)
            </button>
          </div>

          {probTab === "BAYES" && (
            <>
              <div className={styles.modeRow}>
                <button type="button" className={`${styles.modeBtn} ${hypCount === 2 ? styles.modeBtnOn : ""}`} onClick={() => setHypCount(2)}>2 giả thuyết (H₁, H₂)</button>
                <button type="button" className={`${styles.modeBtn} ${hypCount === 3 ? styles.modeBtnOn : ""}`} onClick={() => setHypCount(3)}>3 giả thuyết (H₁, H₂, H₃)</button>
              </div>
              {Array.from({ length: hypCount }, (_, i) => (
                <div key={i} className={styles.modeRow}>
                  <span>P(H{i + 1})=</span>
                  <input
                    className={styles.modeInput}
                    value={pH[i] ?? "0"}
                    onChange={(e) => { const n = [...pH]; n[i] = e.target.value; setPH(n); }}
                  />
                  <span>P(A|H{i + 1})=</span>
                  <input
                    className={styles.modeInput}
                    value={pAGivenH[i] ?? "0"}
                    onChange={(e) => { const n = [...pAGivenH]; n[i] = e.target.value; setPAGivenH(n); }}
                  />
                </div>
              ))}
              <button
                type="button"
                className={styles.modeBtn}
                onClick={() => {
                  const hyps = Array.from({ length: hypCount }, (_, i) => ({
                    pH: Number(pH[i] ?? "0") || 0,
                    pAGivenH: Number(pAGivenH[i] ?? "0") || 0,
                  }));
                  const res = computeBayes(hyps);
                  if (!res.ok) {
                    setBayesOut(res.error || "Lỗi dữ liệu.");
                  } else {
                    const warn = Math.abs(res.sumH - 1) > 1e-6 ? `\n⚠ Lưu ý: ΣP(Hᵢ) = ${formatDecimal(res.sumH)} ≠ 1` : "";
                    setBayesOut(
                      [
                        `Xác suất toàn phần P(A) = ${formatDecimal(res.pA)}  (${formatDecimal(res.pA * 100)}%)`,
                        ...res.posteriors.map(
                          (val, i) => `Bayes P(H${i + 1}|A) = ${formatDecimal(val)}  (${formatDecimal(val * 100)}%)`
                        ),
                      ].join("\n") + warn
                    );
                  }
                }}
              >
                Tính P(A) & Công thức Bayes
              </button>
              {bayesOut && <div className={styles.modeResultBox}>{bayesOut}</div>}
            </>
          )}

          {probTab === "DIST" && (
            <>
              <div className={styles.modeRow}>
                {(["BINOM", "NORMAL", "POISSON"] as const).map((k) => (
                  <button key={k} type="button" className={`${styles.modeBtn} ${distKind === k ? styles.modeBtnOn : ""}`} onClick={() => setDistKind(k)}>
                    {k === "BINOM" ? "Nhị thức B(n,p)" : k === "NORMAL" ? "Chuẩn N(μ,σ)" : "Poisson P(λ)"}
                  </button>
                ))}
              </div>
              <div className={styles.modeRow}>
                <span>{distKind === "BINOM" ? "n=" : distKind === "NORMAL" ? "μ=" : "λ="}</span>
                <input className={styles.modeInput} value={dP1} onChange={(e) => setDP1(e.target.value)} />
                {distKind !== "POISSON" && (
                  <>
                    <span>{distKind === "BINOM" ? "p=" : "σ="}</span>
                    <input className={styles.modeInput} value={dP2} onChange={(e) => setDP2(e.target.value)} />
                  </>
                )}
                <span>x (hoặc k)=</span>
                <input className={styles.modeInput} value={dX} onChange={(e) => setDX(e.target.value)} />
                <button
                  type="button"
                  className={styles.modeBtn}
                  onClick={() => {
                    const p1 = Number(dP1) || 0, p2 = Number(dP2) || 0, xv = Number(dX) || 0;
                    if (distKind === "BINOM") {
                      const pmf = binomialPMF(Math.round(xv), Math.round(p1), p2);
                      const cdf = binomialCDF(Math.round(xv), Math.round(p1), p2);
                      setDistOut(`P(X = ${Math.round(xv)}) = ${formatDecimal(pmf)}\nP(X ≤ ${Math.round(xv)}) = ${formatDecimal(cdf)}\nKỳ vọng E(X) = ${formatDecimal(p1 * p2)} | Độ lệch chuẩn σ = ${formatDecimal(Math.sqrt(p1 * p2 * (1 - p2)))}`);
                    } else if (distKind === "NORMAL") {
                      const cdf = normalCDF(xv, p1, p2);
                      setDistOut(`P(X ≤ ${xv}) = ${formatDecimal(cdf)}\nP(X > ${xv}) = ${formatDecimal(1 - cdf)}\nĐiểm chuẩn hóa Z = ${formatDecimal((xv - p1) / p2)}`);
                    } else {
                      const pmf = poissonPMF(Math.round(xv), p1);
                      setDistOut(`Poisson P(X = ${Math.round(xv)}) = ${formatDecimal(pmf)}\nKỳ vọng E(X) = Phương sai V(X) = ${formatDecimal(p1)}`);
                    }
                  }}
                >
                  Tính
                </button>
              </div>
              {distOut && <div className={styles.modeResultBox}>{distOut}</div>}
            </>
          )}

          {probTab === "BOX" && (
            <>
              <div className={styles.modeRow}>
                <button type="button" className={`${styles.modeBtn} ${boxType === "COIN" ? styles.modeBtnOn : ""}`} onClick={() => setBoxType("COIN")}>🪙 Tung đồng xu</button>
                <button type="button" className={`${styles.modeBtn} ${boxType === "DICE" ? styles.modeBtnOn : ""}`} onClick={() => setBoxType("DICE")}>🎲 Tung xúc xắc</button>
                <span>Số lần:</span>
                <input className={styles.modeInput} value={boxTrials} onChange={(e) => setBoxTrials(e.target.value)} />
                <button
                  type="button"
                  className={styles.modeBtn}
                  onClick={() => {
                    const N = Math.max(1, Math.min(10000, Math.round(Number(boxTrials) || 100)));
                    if (boxType === "COIN") {
                      let s = 0, n = 0;
                      for (let i = 0; i < N; i++) { if (Math.random() < 0.5) s++; else n++; }
                      setBoxOut(`Mô phỏng ${N} lần tung đồng xu:\n• Mặt Sấp (S): ${s} lần (${formatDecimal((s / N) * 100)}%)\n• Mặt Ngửa (N): ${n} lần (${formatDecimal((n / N) * 100)}%)`);
                    } else {
                      const cnt = [0, 0, 0, 0, 0, 0];
                      for (let i = 0; i < N; i++) {
                        const f = Math.floor(Math.random() * 6);
                        cnt[f] = (cnt[f] ?? 0) + 1;
                      }
                      setBoxOut(
                        `Mô phỏng ${N} lần tung xúc xắc:\n` +
                          cnt.map((c, idx) => `• Mặt ${idx + 1}: ${c} lần (${formatDecimal((c / N) * 100)}%)`).join("\n")
                      );
                    }
                  }}
                >
                  Chạy thử
                </button>
              </div>
              {boxOut && <div className={styles.modeResultBox}>{boxOut}</div>}
            </>
          )}
          <BayesExtrasPanel />
        </div>
      )}

      {/* ===== 19. GIẢI TAM GIÁC, HERON, HÌNH QUẠT & OXYZ ===== */}
      {mode === "TRIANGLE" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Giải Tam giác, Hình quạt & Oxyz</div>
          <div className={styles.modeRow}>
            <button type="button" className={`${styles.modeBtn} ${triTab === "TRI" ? styles.modeBtnOn : ""}`} onClick={() => setTriTab("TRI")}>Tam giác / Heron</button>
            <button type="button" className={`${styles.modeBtn} ${triTab === "SECTOR" ? styles.modeBtnOn : ""}`} onClick={() => setTriTab("SECTOR")}>Hình quạt</button>
            <button type="button" className={`${styles.modeBtn} ${triTab === "OXYZ" ? styles.modeBtnOn : ""}`} onClick={() => setTriTab("OXYZ")}>Khoảng cách & MP</button>
          </div>

          {triTab === "TRI" && (
            <>
              <div className={styles.modeRow}>
                <button type="button" className={`${styles.modeBtn} ${triCase === "SSS" ? styles.modeBtnOn : ""}`} onClick={() => setTriCase("SSS")}>3 cạnh (a,b,c)</button>
                <button type="button" className={`${styles.modeBtn} ${triCase === "SAS" ? styles.modeBtnOn : ""}`} onClick={() => setTriCase("SAS")}>b, ∠A°, c</button>
                <button type="button" className={`${styles.modeBtn} ${triCase === "ASA" ? styles.modeBtnOn : ""}`} onClick={() => setTriCase("ASA")}>∠B°, a, ∠C°</button>
              </div>
              <div className={styles.modeRow}>
                <input className={styles.modeInput} value={triV1} onChange={(e) => setTriV1(e.target.value)} />
                <input className={styles.modeInput} value={triV2} onChange={(e) => setTriV2(e.target.value)} />
                <input className={styles.modeInput} value={triV3} onChange={(e) => setTriV3(e.target.value)} />
                <button
                  type="button"
                  className={styles.modeBtn}
                  onClick={() => {
                    const r = solveTriangle(triCase, Number(triV1) || 0, Number(triV2) || 0, Number(triV3) || 0);
                    setTriOut(r.lines.join("\n"));
                  }}
                >
                  Giải
                </button>
              </div>
              {triOut && <div className={styles.modeResultBox}>{triOut}</div>}
            </>
          )}

          {triTab === "SECTOR" && (
            <>
              <div className={styles.modeRow}>
                <span>R =</span>
                <input className={styles.modeInput} value={secR} onChange={(e) => setSecR(e.target.value)} />
                <span>Góc n° =</span>
                <input className={styles.modeInput} value={secDeg} onChange={(e) => setSecDeg(e.target.value)} />
                <button
                  type="button"
                  className={styles.modeBtn}
                  onClick={() => {
                    const R = Number(secR) || 0, n = Number(secDeg) || 0;
                    const S = (Math.PI * R * R * n) / 360;
                    const l = (Math.PI * R * n) / 180;
                    setSecOut(`Diện tích hình quạt S = ${formatDecimal(S)}\nĐộ dài cung tròn l = ${formatDecimal(l)}`);
                  }}
                >
                  Tính
                </button>
              </div>
              {secOut && <div className={styles.modeResultBox}>{secOut}</div>}
            </>
          )}

          {triTab === "OXYZ" && (
            <>
              <div className={styles.modeRow}>
                <span>A:</span>
                {[0, 1, 2].map((i) => <input key={i} className={styles.modeInput} value={oxA[i] ?? "0"} onChange={(e) => { const n = [...oxA]; n[i] = e.target.value; setOxA(n); }} />)}
              </div>
              <div className={styles.modeRow}>
                <span>B:</span>
                {[0, 1, 2].map((i) => <input key={i} className={styles.modeInput} value={oxB[i] ?? "0"} onChange={(e) => { const n = [...oxB]; n[i] = e.target.value; setOxB(n); }} />)}
              </div>
              <div className={styles.modeRow}>
                <span>C:</span>
                {[0, 1, 2].map((i) => <input key={i} className={styles.modeInput} value={oxC[i] ?? "0"} onChange={(e) => { const n = [...oxC]; n[i] = e.target.value; setOxC(n); }} />)}
              </div>
              <div className={styles.modeRow}>
                <span>Δ(2D) Ax+By+C=0:</span>
                {[0, 1, 2].map((i) => <input key={i} className={styles.modeInput} value={oxLine[i] ?? "0"} onChange={(e) => { const n = [...oxLine]; n[i] = e.target.value; setOxLine(n); }} />)}
              </div>
              <button
                type="button"
                className={styles.modeBtn}
                onClick={() => {
                  const A = { name: "A", x: Number(oxA[0]) || 0, y: Number(oxA[1]) || 0, z: Number(oxA[2]) || 0 };
                  const B = { name: "B", x: Number(oxB[0]) || 0, y: Number(oxB[1]) || 0, z: Number(oxB[2]) || 0 };
                  const C = { name: "C", x: Number(oxC[0]) || 0, y: Number(oxC[1]) || 0, z: Number(oxC[2]) || 0 };
                  const dAB = Math.hypot(B.x - A.x, B.y - A.y, B.z - A.z);
                  const pl = planeFrom3Points(A, B, C);
                  const la = Number(oxLine[0]) || 0, lb = Number(oxLine[1]) || 0, lc = Number(oxLine[2]) || 0;
                  const dLine = Math.hypot(la, lb) > 0 ? Math.abs(la * A.x + lb * A.y + lc) / Math.hypot(la, lb) : 0;
                  setOxOut(
                    [
                      `Khoảng cách AB = ${formatDecimal(dAB)}`,
                      `d(A(x,y), Δ) = ${formatDecimal(dLine)}`,
                      pl
                        ? `PT mặt phẳng (ABC): ${formatDecimal(pl.A)}x + (${formatDecimal(pl.B)})y + (${formatDecimal(pl.C)})z + (${formatDecimal(pl.D)}) = 0`
                        : "A, B, C thẳng hàng (không tạo thành mặt phẳng).",
                    ].join("\n")
                  );
                }}
              >
                Tính khoảng cách & PT (ABC)
              </button>
              {oxOut && <div className={styles.modeResultBox}>{oxOut}</div>}
            </>
          )}
        </div>
      )}

      {/* ===== 20. HỆ ĐẾM BASE-N & TỈ LỆ THỨC ===== */}
      {mode === "BASEN" &&
        (() => {
          const parsedA = Number.parseInt(baseIn.trim(), baseRadix);
          const validA = Number.isFinite(parsedA);
          const parsedB = Number.parseInt(bitB.trim(), 10) || 0;
          const aR = Number(ratA) || 0, bR = Number(ratB) || 0, cR = Number(ratC) || 0;
          const xRat = aR !== 0 ? (bR * cR) / aR : Number.NaN;

          return (
            <div className={styles.wsBody}>
              <div className={styles.wsTitle}>Hệ đếm Base-N & Tỉ lệ thức</div>
              <div className={styles.modeRow}>
                {([10, 2, 8, 16] as const).map((r) => (
                  <button key={r} type="button" className={`${styles.modeBtn} ${baseRadix === r ? styles.modeBtnOn : ""}`} onClick={() => setBaseRadix(r)}>
                    {r === 10 ? "DEC" : r === 2 ? "BIN" : r === 8 ? "OCT" : "HEX"}
                  </button>
                ))}
                <input className={styles.modeInput} value={baseIn} onChange={(e) => setBaseIn(e.target.value)} />
              </div>
              <div className={styles.modeRow}>
                <span>Toán tử Bit với B (DEC):</span>
                <input className={styles.modeInput} value={bitB} onChange={(e) => setBitB(e.target.value)} />
              </div>
              <div className={styles.modeResultBox}>
                {validA
                  ? [
                      `DEC = ${parsedA}  |  HEX = ${parsedA.toString(16).toUpperCase()}`,
                      `BIN = ${parsedA.toString(2)}  |  OCT = ${parsedA.toString(8)}`,
                      `AND: ${parsedA & parsedB} | OR: ${parsedA | parsedB} | XOR: ${parsedA ^ parsedB} | NOT A: ${~parsedA}`,
                    ].join("\n")
                  : "Số không hợp lệ ở hệ cơ số đang chọn."}
              </div>
              <div className={styles.modeRow}>
                <span>Tỉ lệ thức:</span>
                <input className={styles.modeInput} value={ratA} onChange={(e) => setRatA(e.target.value)} />
                <span>:</span>
                <input className={styles.modeInput} value={ratB} onChange={(e) => setRatB(e.target.value)} />
                <span>=</span>
                <input className={styles.modeInput} value={ratC} onChange={(e) => setRatC(e.target.value)} />
                <span>: X ⇒ X = <strong>{Number.isFinite(xRat) ? formatDecimal(xRat) : "ERR"}</strong></span>
              </div>
            </div>
          );
        })()}

      {/* ===== 21. BẢNG TÍNH SPREADSHEET & CẤP SỐ ===== */}
      {mode === "SHEET" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Bảng tính Spreadsheet (Excel mini) & Cấp số</div>
          <div className={styles.modeRow}>
            <button type="button" className={`${styles.modeBtn} ${sheetTab === "SHEET" ? styles.modeBtnOn : ""}`} onClick={() => setSheetTab("SHEET")}>Bảng tính (A1:D6)</button>
            <button type="button" className={`${styles.modeBtn} ${sheetTab === "SEQ" ? styles.modeBtnOn : ""}`} onClick={() => setSheetTab("SEQ")}>Cấp số cộng / nhân</button>
          </div>
          {sheetTab === "SHEET" ? (
            <>
              <div style={{ fontSize: 11, color: "#475569" }}>Hỗ trợ công thức bắt đầu bằng <code>=</code> (VD: <code>=A1+B1</code>, <code>=SUM(A1:A3)</code>, <code>=AVG(B1:B3)</code>).</div>
              <table className={styles.miniTable}>
                <thead>
                  <tr><th>#</th><th>A</th><th>B</th><th>C</th><th>D</th></tr>
                </thead>
                <tbody>
                  {cells.map((row, rIdx) => (
                    <tr key={rIdx}>
                      <td style={{ textAlign: "center", fontWeight: 700 }}>{rIdx + 1}</td>
                      {row.map((val, cIdx) => (
                        <td key={cIdx} style={{ padding: 2 }}>
                          <input
                            className={styles.modeInput}
                            style={{ width: "100%", minWidth: 55, padding: "2px 4px" }}
                            value={val}
                            onChange={(e) => {
                              const next = cells.map((r) => [...r]);
                              const target = next[rIdx];
                              if (target) target[cIdx] = e.target.value;
                              setCells(next);
                            }}
                          />
                          {val.trim().startsWith("=") && (
                            <div style={{ fontSize: 10.5, color: "#004d95", fontWeight: 700 }}>
                              = {evalCell(val)}
                            </div>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            (() => {
              const u1 = Number(seqU1) || 0, d = Number(seqD) || 0, n = Math.max(1, Math.round(Number(seqN) || 1));
              const un = seqKind === "CSC" ? u1 + (n - 1) * d : u1 * Math.pow(d, n - 1);
              const sn = seqKind === "CSC" ? (n * (u1 + un)) / 2 : d === 1 ? n * u1 : (u1 * (1 - Math.pow(d, n))) / (1 - d);
              return (
                <>
                  <div className={styles.modeRow}>
                    <button type="button" className={`${styles.modeBtn} ${seqKind === "CSC" ? styles.modeBtnOn : ""}`} onClick={() => setSeqKind("CSC")}>Cấp số cộng (d)</button>
                    <button type="button" className={`${styles.modeBtn} ${seqKind === "CSN" ? styles.modeBtnOn : ""}`} onClick={() => setSeqKind("CSN")}>Cấp số nhân (q)</button>
                  </div>
                  <div className={styles.modeRow}>
                    <span>u₁=</span><input className={styles.modeInput} value={seqU1} onChange={(e) => setSeqU1(e.target.value)} />
                    <span>{seqKind === "CSC" ? "d=" : "q="}</span><input className={styles.modeInput} value={seqD} onChange={(e) => setSeqD(e.target.value)} />
                    <span>n=</span><input className={styles.modeInput} value={seqN} onChange={(e) => setSeqN(e.target.value)} />
                  </div>
                  <div className={styles.modeResultBox}>
                    {`Số hạng thứ ${n}: u_${n} = ${formatDecimal(un)}\nTổng ${n} số hạng đầu: S_${n} = ${formatDecimal(sn)}`}
                  </div>
                </>
              );
            })()
          )}
        </div>
      )}

      {/* ===== 22. HÓA HỌC KNTT & BẢNG TUẦN HOÀN ===== */}
      {mode === "CHEM" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Hóa học KNTT (IUPAC, M phân tử, đkc 24.79 L/mol)</div>
          <div className={styles.modeRow}>
            <button type="button" className={`${styles.modeBtn} ${chemTab === "MOLAR" ? styles.modeBtnOn : ""}`} onClick={() => setChemTab("MOLAR")}>Tính M & % khối lượng</button>
            <button type="button" className={`${styles.modeBtn} ${chemTab === "TABLE" ? styles.modeBtnOn : ""}`} onClick={() => setChemTab("TABLE")}>Bảng tuần hoàn</button>
            <button type="button" className={`${styles.modeBtn} ${chemTab === "SOL" ? styles.modeBtnOn : ""}`} onClick={() => setChemTab("SOL")}>Mol / C_M / C% / pH</button>
          </div>

          {chemTab === "MOLAR" &&
            (() => {
              const res = parseChemFormula(chemFormula);
              return (
                <>
                  <div className={styles.modeRow}>
                    <span>Công thức:</span>
                    <input
                      className={styles.modeInput}
                      value={chemFormula}
                      onChange={(e) => setChemFormula(e.target.value)}
                      placeholder="VD: H2SO4, Ca(OH)2, CuSO4.5H2O"
                    />
                  </div>
                  <div className={styles.modeResultBox}>
                    {res.ok
                      ? [
                          `Khối lượng mol phân tử M(${chemFormula}) = ${formatDecimal(res.molarMass)} g/mol`,
                          ...res.composition.map(
                            (c) => `• %${c.sym} (${c.count} nguyên tử) = ${formatDecimal(c.percent)}%`
                          ),
                        ].join("\n")
                      : res.error}
                  </div>
                </>
              );
            })()}

          {chemTab === "TABLE" && (
            <>
              <input
                className={styles.modeInput}
                placeholder="Tìm theo Z, ký hiệu hoặc tên (VD: Fe, Sodium, 17...)"
                value={chemSearch}
                onChange={(e) => setChemSearch(e.target.value)}
              />
              <div style={{ maxHeight: 240, overflowY: "auto" }}>
                <table className={styles.miniTable}>
                  <thead>
                    <tr><th>Z</th><th>KH</th><th>Tên IUPAC (KNTT)</th><th>M</th><th>Hóa trị</th></tr>
                  </thead>
                  <tbody>
                    {CHEM_ELEMENTS.filter((el) => {
                      const q = chemSearch.trim().toLowerCase();
                      if (!q) return true;
                      return String(el.z) === q || el.sym.toLowerCase().includes(q) || el.name.toLowerCase().includes(q);
                    }).map((el) => (
                      <tr key={el.z}>
                        <td style={{ textAlign: "center" }}>{el.z}</td>
                        <td style={{ textAlign: "center", fontWeight: 800, color: "#004d95" }}>{el.sym}</td>
                        <td style={{ textAlign: "left" }}>{el.name}</td>
                        <td>{el.mass}</td>
                        <td style={{ textAlign: "center" }}>{el.valence}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {chemTab === "SOL" &&
            (() => {
              const n = Number(molN) || 0, v = Number(volL) || 0;
              const mc = Number(mCt) || 0, md = Number(mDd) || 0;
              const h = Number(hConc) || 0;
              const ph = h > 0 ? -Math.log10(h) : Number.NaN;
              return (
                <>
                  <div className={styles.modeRow}>
                    <span>n (mol)=</span><input className={styles.modeInput} value={molN} onChange={(e) => setMolN(e.target.value)} />
                    <span>V_dd (L)=</span><input className={styles.modeInput} value={volL} onChange={(e) => setVolL(e.target.value)} />
                  </div>
                  <div className={styles.modeRow}>
                    <span>m_ct (g)=</span><input className={styles.modeInput} value={mCt} onChange={(e) => setMCt(e.target.value)} />
                    <span>m_dd (g)=</span><input className={styles.modeInput} value={mDd} onChange={(e) => setMDd(e.target.value)} />
                  </div>
                  <div className={styles.modeRow}>
                    <span>[H⁺] (M)=</span><input className={styles.modeInput} value={hConc} onChange={(e) => setHConc(e.target.value)} />
                  </div>
                  <div className={styles.modeResultBox}>
                    {[
                      `Thể tích khí ở đkc (25°C, 1 bar): V = n × 24,79 = ${formatDecimal(n * 24.79)} L`,
                      `Nồng độ mol C_M = n / V = ${v > 0 ? `${formatDecimal(n / v)} M` : "ERR"}`,
                      `Nồng độ phần trăm C% = ${md > 0 ? `${formatDecimal((mc / md) * 100)}%` : "ERR"}`,
                      `pH = ${Number.isFinite(ph) ? `${formatDecimal(ph)}  (pOH = ${formatDecimal(14 - ph)})` : "ERR"}`,
                    ].join("\n")}
                  </div>
                </>
              );
            })()}
        </div>
      )}

      {/* ===== 23. VẬT LÝ KNTT, HẰNG SỐ & ĐỔI ĐƠN VỊ ===== */}
      {mode === "PHYSICS" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Vật lý KNTT, Hằng số khoa học & Đổi đơn vị</div>
          <div className={styles.modeRow}>
            <button type="button" className={`${styles.modeBtn} ${phyTab === "SOLVER" ? styles.modeBtnOn : ""}`} onClick={() => setPhyTab("SOLVER")}>Giải nhanh Lý</button>
            <button type="button" className={`${styles.modeBtn} ${phyTab === "UNIT" ? styles.modeBtnOn : ""}`} onClick={() => setPhyTab("UNIT")}>Đổi đơn vị</button>
            <button type="button" className={`${styles.modeBtn} ${phyTab === "CONST" ? styles.modeBtnOn : ""}`} onClick={() => setPhyTab("CONST")}>Hằng số</button>
          </div>

          {phyTab === "SOLVER" &&
            (() => {
              const f = Number(lensF) || 0, d = Number(lensD) || 0;
              const dPrime = d - f !== 0 ? (d * f) / (d - f) : Number.NaN;
              const kLens = d !== 0 ? -dPrime / d : Number.NaN;
              const U = Number(ohmU) || 0, R = Number(ohmR) || 0;
              const I = R > 0 ? U / R : Number.NaN;
              const A = Number(oscA) || 0;
              const wEval = evaluateExpression(oscW, "RAD", {});
              const w = wEval.ok && wEval.value ? wEval.value : Number(oscW) || 1;
              return (
                <>
                  <div className={styles.modeRow}>
                    <span>Thấu kính f=</span><input className={styles.modeInput} value={lensF} onChange={(e) => setLensF(e.target.value)} />
                    <span>d=</span><input className={styles.modeInput} value={lensD} onChange={(e) => setLensD(e.target.value)} />
                  </div>
                  <div className={styles.modeRow}>
                    <span>Mạch điện U(V)=</span><input className={styles.modeInput} value={ohmU} onChange={(e) => setOhmU(e.target.value)} />
                    <span>R(Ω)=</span><input className={styles.modeInput} value={ohmR} onChange={(e) => setOhmR(e.target.value)} />
                  </div>
                  <div className={styles.modeRow}>
                    <span>Dao động A(cm)=</span><input className={styles.modeInput} value={oscA} onChange={(e) => setOscA(e.target.value)} />
                    <span>ω(rad/s)=</span><input className={styles.modeInput} value={oscW} onChange={(e) => setOscW(e.target.value)} />
                  </div>
                  <div className={styles.modeResultBox}>
                    {[
                      `Thấu kính: d' = ${Number.isFinite(dPrime) ? formatDecimal(dPrime) : "∞"} | k = ${Number.isFinite(kLens) ? formatDecimal(kLens) : "∞"} (${dPrime > 0 ? "Ảnh thật, ngược chiều" : "Ảnh ảo, cùng chiều"})`,
                      `Điện học: I = ${Number.isFinite(I) ? formatDecimal(I) : "ERR"} A | Công suất P = ${Number.isFinite(I) ? formatDecimal(U * I) : "ERR"} W`,
                      `Dao động: T = ${formatDecimal((2 * Math.PI) / w)} s | f = ${formatDecimal(w / (2 * Math.PI))} Hz | v_max = ${formatDecimal(w * A)} cm/s | a_max = ${formatDecimal(w * w * A)} cm/s²`,
                    ].join("\n")}
                  </div>
                </>
              );
            })()}

          {phyTab === "UNIT" &&
            (() => {
              const unitMap: Record<UnitCategory, string[]> = {
                SPEED: ["km/h", "m/s", "cm/s"],
                TEMP: ["C", "K", "F"],
                ENERGY: ["J", "kJ", "cal", "kcal", "kWh", "eV"],
                PRESSURE: ["Pa", "kPa", "bar", "atm", "mmHg"],
                LENGTH: ["km", "m", "cm", "mm", "µm", "nm", "Å"],
              };
              const list = unitMap[uCat];
              const converted = convertUnitValue(uCat, Number(uVal) || 0, uFrom, uTo);
              return (
                <>
                  <div className={styles.modeRow}>
                    {(["SPEED", "TEMP", "ENERGY", "PRESSURE", "LENGTH"] as const).map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`${styles.modeBtn} ${uCat === c ? styles.modeBtnOn : ""}`}
                        onClick={() => {
                          setUCat(c);
                          const l = unitMap[c];
                          setUFrom(l[0] ?? "");
                          setUTo(l[1] ?? "");
                        }}
                      >
                        {c === "SPEED" ? "Vận tốc" : c === "TEMP" ? "Nhiệt độ" : c === "ENERGY" ? "Năng lượng" : c === "PRESSURE" ? "Áp suất" : "Độ dài"}
                      </button>
                    ))}
                  </div>
                  <div className={styles.modeRow}>
                    <input className={styles.modeInput} value={uVal} onChange={(e) => setUVal(e.target.value)} />
                    <select className={styles.modeInput} value={uFrom} onChange={(e) => setUFrom(e.target.value)}>
                      {list.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                    <span>→</span>
                    <select className={styles.modeInput} value={uTo} onChange={(e) => setUTo(e.target.value)}>
                      {list.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                  <div className={styles.modeResultBox}>
                    {`${uVal} ${uFrom}  =  ${formatDecimal(converted)} ${uTo}`}
                  </div>
                </>
              );
            })()}

          {phyTab === "CONST" && (
            <div style={{ maxHeight: 250, overflowY: "auto" }}>
              <table className={styles.miniTable}>
                <thead><tr><th>KH</th><th>Tên hằng số</th><th>Giá trị</th></tr></thead>
                <tbody>
                  {SCI_CONSTANTS.map((c) => (
                    <tr key={c.sym}>
                      <td style={{ textAlign: "center", fontWeight: 700, color: "#004d95" }}>{c.sym}</td>
                      <td style={{ textAlign: "left" }}>{c.name}</td>
                      <td>{c.val} {c.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ===== 24. SINH HỌC & DI TRUYỀN KNTT ===== */}
      {mode === "BIO" &&
        (() => {
          const N = Math.max(0, Number(bioN) || 0);
          const pctA = Math.max(0, Math.min(50, Number(bioPctA) || 0));
          const pctG = 50 - pctA;
          const A = (N * pctA) / 100;
          const G = (N * pctG) / 100;
          const L = (N / 2) * 3.4;
          const M = N * 300;
          const C = N / 20;
          const H = 2 * A + 3 * G;
          const nst2n = Number(bio2n) || 0;
          const k = Math.max(0, Math.round(Number(bioK) || 0));
          const cellsOut = Math.pow(2, k);

          return (
            <div className={styles.wsBody}>
              <div className={styles.wsTitle}>Sinh học & Di truyền KNTT (ADN – Phân bào)</div>
              <div className={styles.modeRow}>
                <span>Tổng số Nu (N)=</span>
                <input className={styles.modeInput} value={bioN} onChange={(e) => setBioN(e.target.value)} />
                <span>%A=</span>
                <input className={styles.modeInput} value={bioPctA} onChange={(e) => setBioPctA(e.target.value)} />
              </div>
              <div className={styles.modeRow}>
                <span>Bộ NST 2n=</span>
                <input className={styles.modeInput} value={bio2n} onChange={(e) => setBio2n(e.target.value)} />
                <span>Số lần nguyên phân k=</span>
                <input className={styles.modeInput} value={bioK} onChange={(e) => setBioK(e.target.value)} />
              </div>
              <div className={styles.modeResultBox}>
                {[
                  `Chiều dài L = ${formatDecimal(L)} Å (${formatDecimal(L / 10000)} µm) | Chu kì xoắn C = ${formatDecimal(C)}`,
                  `Khối lượng M = ${formatDecimal(M)} đvC`,
                  `Số Nu: A = T = ${formatDecimal(A)} (${pctA}%) | G = X = ${formatDecimal(G)} (${pctG}%)`,
                  `Liên kết Hydro H = 2A + 3G = ${formatDecimal(H)} | Liên kết HT giữa các Nu = ${formatDecimal(N - 2)}`,
                  `Nguyên phân ${k} lần: Tạo ${cellsOut} tế bào con | NST môi trường cung cấp = ${formatDecimal(nst2n * (cellsOut - 1))}`,
                ].join("\n")}
              </div>
            </div>
          );
        })()}
    </section>
  );
}