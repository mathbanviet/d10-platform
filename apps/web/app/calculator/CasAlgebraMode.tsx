"use client";

import React, { useState } from "react";
import styles from "./calculator.module.css";
import {
  CasToolOutput,
  casExpand,
  casFactor,
  casPartialFractions,
  casPolyDivide,
} from "./casAlgebraEngine";

type CasTab = "EXPAND" | "FACTOR" | "DIV" | "PARTIAL";

export default function CasAlgebraMode() {
  const [tab, setTab] = useState<CasTab>("EXPAND");

  // 1. Khai triển
  const [expandIn, setExpandIn] = useState("(2x - 3)^4");
  // 2. Phân tích nhân tử
  const [factorIn, setFactorIn] = useState("x^4 + 4");
  // 3. Chia đa thức & Horner
  const [divP, setDivP] = useState("2x^3 - 3x^2 - 8x + 5");
  const [divQ, setDivQ] = useState("x - 2");
  // 4. Tách phân thức hữu tỉ
  const [pfNum, setPfNum] = useState("2x + 3");
  const [pfDen, setPfDen] = useState("(x - 1)(x + 2)");

  const [out, setOut] = useState<CasToolOutput | null>(() => casExpand("(2x - 3)^4"));
  const [copied, setCopied] = useState(false);

  const runCurrent = (nextTab: CasTab = tab) => {
    setCopied(false);
    if (nextTab === "EXPAND") setOut(casExpand(expandIn));
    else if (nextTab === "FACTOR") setOut(casFactor(factorIn));
    else if (nextTab === "DIV") setOut(casPolyDivide(divP, divQ));
    else setOut(casPartialFractions(pfNum, pfDen));
  };

  return (
    <section className={styles.workspaceCard}>
      <div className={styles.wsBody}>
        <div className={styles.wsTitle}>
          Xưởng Đại số CAS (Khai triển • Nhân tử • Horner • Phân thức)
        </div>

        <div className={styles.modeRow}>
          {(
            [
              ["EXPAND", "Khai triển"],
              ["FACTOR", "Nhân tử trên ℚ"],
              ["DIV", "Chia đa thức & Horner"],
              ["PARTIAL", "Tách phân thức"],
            ] as Array<[CasTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`${styles.modeBtn} ${tab === id ? styles.modeBtnOn : ""}`}
              onClick={() => {
                setTab(id);
                runCurrent(id);
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: KHAI TRIỂN */}
        {tab === "EXPAND" && (
          <>
            <div className={styles.modeRow}>
              <span>Biểu thức:</span>
              <input
                className={styles.modeInput}
                placeholder="VD: (2x - 3)^5 hoặc (x^2 - x + 1)(x^3 + 2x - 5)"
                value={expandIn}
                onChange={(e) => setExpandIn(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runCurrent("EXPAND")}
              />
              <button type="button" className={styles.modeBtn} onClick={() => runCurrent("EXPAND")}>
                Khai triển
              </button>
            </div>
            <div className={styles.modeRow}>
              <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>Mẫu:</span>
              {["(2x - 3)^4", "(x + 2)^5", "(x^2 - x + 1)(x^3 + 2x - 5)", "(1/2x - 1)^3"].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  className={styles.modeBtn}
                  style={{ fontSize: "10.5px", padding: "2px 6px" }}
                  onClick={() => {
                    setExpandIn(ex);
                    setOut(casExpand(ex));
                  }}
                >
                  {ex}
                </button>
              ))}
            </div>
          </>
        )}

        {/* TAB 2: PHÂN TÍCH NHÂN TỬ */}
        {tab === "FACTOR" && (
          <>
            <div className={styles.modeRow}>
              <span>Đa thức:</span>
              <input
                className={styles.modeInput}
                placeholder="VD: x^4 + 4, x^5 - 1, 2x^3 - 3x^2 - 8x - 3"
                value={factorIn}
                onChange={(e) => setFactorIn(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runCurrent("FACTOR")}
              />
              <button type="button" className={styles.modeBtn} onClick={() => runCurrent("FACTOR")}>
                Phân tích
              </button>
            </div>
            <div className={styles.modeRow}>
              <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>Mẫu:</span>
              {["x^4 + 4", "x^5 - 1", "2x^3 - 3x^2 - 8x - 3", "x^6 - 1"].map((ex) => (
                <button
                  key={ex}
                  type="button"
                  className={styles.modeBtn}
                  style={{ fontSize: "10.5px", padding: "2px 6px" }}
                  onClick={() => {
                    setFactorIn(ex);
                    setOut(casFactor(ex));
                  }}
                >
                  {ex}
                </button>
              ))}
            </div>
          </>
        )}

        {/* TAB 3: CHIA ĐA THỨC & SƠ ĐỒ HORNER */}
        {tab === "DIV" && (
          <>
            <div className={styles.modeRow}>
              <span>Bị chia P(x) =</span>
              <input
                className={styles.modeInput}
                value={divP}
                onChange={(e) => setDivP(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runCurrent("DIV")}
              />
            </div>
            <div className={styles.modeRow}>
              <span>Số chia Q(x) =</span>
              <input
                className={styles.modeInput}
                value={divQ}
                onChange={(e) => setDivQ(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runCurrent("DIV")}
              />
              <button type="button" className={styles.modeBtn} onClick={() => runCurrent("DIV")}>
                Chia & Horner
              </button>
            </div>
            <div className={styles.modeRow}>
              <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>Mẫu:</span>
              {(
                [
                  { label: "Horner (x−2)", p: "2x^3 - 3x^2 - 8x + 5", q: "x - 2" },
                  { label: "Chia bậc 2", p: "x^4 - 3x^2 + 2x - 1", q: "x^2 - x + 1" },
                  { label: "(x⁵−1):(x−1)", p: "x^5 - 1", q: "x - 1" },
                ] as const
              ).map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  className={styles.modeBtn}
                  style={{ fontSize: "10.5px", padding: "2px 6px" }}
                  onClick={() => {
                    setDivP(ex.p);
                    setDivQ(ex.q);
                    setOut(casPolyDivide(ex.p, ex.q));
                  }}
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </>
        )}

        {/* TAB 4: TÁCH PHÂN THỨC HỮU TỈ */}
        {tab === "PARTIAL" && (
          <>
            <div className={styles.modeRow}>
              <span>Tử thức P(x) =</span>
              <input
                className={styles.modeInput}
                value={pfNum}
                onChange={(e) => setPfNum(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runCurrent("PARTIAL")}
              />
            </div>
            <div className={styles.modeRow}>
              <span>Mẫu thức Q(x) =</span>
              <input
                className={styles.modeInput}
                value={pfDen}
                onChange={(e) => setPfDen(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && runCurrent("PARTIAL")}
              />
              <button type="button" className={styles.modeBtn} onClick={() => runCurrent("PARTIAL")}>
                Tách phân thức
              </button>
            </div>
            <div className={styles.modeRow}>
              <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>Mẫu:</span>
              {(
                [
                  { label: "Bậc 1 phân biệt", p: "2x + 3", q: "(x - 1)(x + 2)" },
                  { label: "Nghiệm bội", p: "3x + 5", q: "(x - 1)^2(x + 1)" },
                  { label: "Mẫu bậc 2 vô nghiệm", p: "2x^2 + 3x + 4", q: "(x - 1)(x^2 + 1)" },
                  { label: "Bậc tử ≥ mẫu", p: "x^3 + 2x", q: "x^2 - 1" },
                ] as const
              ).map((ex) => (
                <button
                  key={ex.label}
                  type="button"
                  className={styles.modeBtn}
                  style={{ fontSize: "10.5px", padding: "2px 6px" }}
                  onClick={() => {
                    setPfNum(ex.p);
                    setPfDen(ex.q);
                    setOut(casPartialFractions(ex.p, ex.q));
                  }}
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </>
        )}

        {/* KẾT QUẢ & CHÉP MÃ LATEX */}
        {out && (
          <>
            <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
              {out.ok ? out.text : out.error}
            </div>
            {out.ok && out.latex && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  background: "#f8fafc",
                  border: "1px solid #cbd5e1",
                  borderRadius: "6px",
                  padding: "6px 10px",
                  fontSize: "11.5px",
                }}
              >
                <span style={{ fontFamily: "Consolas, monospace", color: "#0f172a", wordBreak: "break-all" }}>
                  LaTeX: ${out.latex}$
                </span>
                <button
                  type="button"
                  className={styles.modeBtn}
                  onClick={() => {
                    navigator.clipboard?.writeText(`$${out.latex}$`);
                    setCopied(true);
                  }}
                >
                  {copied ? "Đã copy ✓" : "Copy LaTeX"}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}