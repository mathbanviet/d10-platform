"use client";

import React, { useMemo, useState } from "react";
import styles from "./calculator.module.css";
import { formatDecimal } from "./mathEngine";

type PanelTab = "TABLE2X2" | "PERCENT" | "COMB_SHELF";

function parseNum(s: string): number {
  const v = Number(s.trim().replace(/,/g, ".").replace(/−/g, "-"));
  return Number.isFinite(v) ? v : 0;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < BigInt(0) ? -a : a;
  let y = b < BigInt(0) ? -b : b;
  while (y !== BigInt(0)) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === BigInt(0) ? BigInt(1) : x;
}

function fmtRatio(num: number, den: number): string {
  if (den <= 0) return "ERR";
  const val = num / den;
  if (Number.isInteger(num) && Number.isInteger(den)) {
    const bn = BigInt(Math.round(num));
    const bd = BigInt(Math.round(den));
    const g = gcdBig(bn, bd);
    const frac = bd / g === BigInt(1) ? `${(bn / g).toString()}` : `${(bn / g).toString()}/${(bd / g).toString()}`;
    return `${frac} ≈ ${formatDecimal(val)} (${(val * 100).toFixed(2)}%)`;
  }
  return `${formatDecimal(val)} (${(val * 100).toFixed(2)}%)`;
}

function factBig(n: number): bigint {
  let res = BigInt(1);
  for (let i = 2; i <= n; i++) res *= BigInt(i);
  return res;
}

function combBig(n: number, k: number): bigint {
  if (k < 0 || k > n) return BigInt(0);
  const kk = Math.min(k, n - k);
  let num = BigInt(1);
  let den = BigInt(1);
  for (let i = 1; i <= kk; i++) {
    num *= BigInt(n - kk + i);
    den *= BigInt(i);
  }
  return num / den;
}

export default function BayesExtrasPanel() {
  const [tab, setTab] = useState<PanelTab>("TABLE2X2");

  // 1. Bảng chéo 2×2 (Mặc định THPT 2026 P2 C1: 10.000 người tầm soát bệnh)
  const [aLabel, setALabel] = useState("Cảnh báo (A)");
  const [bLabel, setBLabel] = useState("Có bệnh (B)");
  const [nAB, setNAB] = useState("700"); // A & B
  const [nANB, setNANB] = useState("300"); // A & không B
  const [nNAB, setNNAB] = useState("100"); // Không A & B
  const [nNANB, setNNANB] = useState("8900"); // Không A & không B

  // 2. Nhập trực tiếp theo tỉ lệ % (Mặc định THPT 2025 P2 C4: lọc tin nhắn quảng cáo)
  const [pctA, setPctA] = useState("15"); // % bị đánh dấu
  const [pctNotBGivenA, setPctNotBGivenA] = useState("10"); // % KHÔNG quảng cáo trong nhóm bị đánh dấu
  const [pctBGivenNotA, setPctBGivenNotA] = useState("5"); // % CÓ quảng cáo trong nhóm KHÔNG bị đánh dấu

  // 3. Tổ hợp chia ngăn / Chia kẹo Euler (Mặc định THPT 2025 P3 C5)
  const [combN, setCombN] = useState("7");
  const [combK, setCombK] = useState("4");
  const [combDiv, setCombDiv] = useState("100");

  const out2x2 = useMemo(() => {
    const ab = parseNum(nAB);
    const anb = parseNum(nANB);
    const nab = parseNum(nNAB);
    const nanb = parseNum(nNANB);
    const total = ab + anb + nab + nanb;
    if (ab < 0 || anb < 0 || nab < 0 || nanb < 0 || total <= 0) {
      return "Nhập 4 ô tần số không âm (tổng N > 0).";
    }
    const rowA = ab + anb;
    const rowNA = nab + nanb;
    const colB = ab + nab;
    const colNB = anb + nanb;

    return [
      `Tổng cỡ mẫu N = ${formatDecimal(total)}  |  n(A) = ${formatDecimal(rowA)}, n(Ā) = ${formatDecimal(rowNA)}  |  n(B) = ${formatDecimal(colB)}, n(B̄) = ${formatDecimal(colNB)}`,
      "",
      "1. Xác suất đơn:",
      `• P(A)  = ${fmtRatio(rowA, total)}`,
      `• P(Ā)  = ${fmtRatio(rowNA, total)}`,
      `• P(B)  = ${fmtRatio(colB, total)}`,
      `• P(B̄)  = ${fmtRatio(colNB, total)}`,
      "",
      "2. Xác suất có điều kiện (theo A, Ā):",
      `• P(B | A)  = ${fmtRatio(ab, rowA)}   |   P(B̄ | A) = ${fmtRatio(anb, rowA)}`,
      `• P(B | Ā)  = ${fmtRatio(nab, rowNA)}   |   P(B̄ | Ā) = ${fmtRatio(nanb, rowNA)}`,
      "",
      "3. Công thức Bayes ngược (theo B, B̄):",
      `• P(A | B)  = ${fmtRatio(ab, colB)}   |   P(Ā | B) = ${fmtRatio(nab, colB)}`,
      `• P(A | B̄)  = ${fmtRatio(anb, colNB)}   |   P(Ā | B̄) = ${fmtRatio(nanb, colNB)}`,
    ].join("\n");
  }, [nAB, nANB, nNAB, nNANB]);

  const outPercent = useMemo(() => {
    const pA = parseNum(pctA) / 100;
    const pNB_A = parseNum(pctNotBGivenA) / 100;
    const pB_NA = parseNum(pctBGivenNotA) / 100;
    if (pA < 0 || pA > 1 || pNB_A < 0 || pNB_A > 1 || pB_NA < 0 || pB_NA > 1) {
      return "Nhập các tỉ lệ % hợp lệ trong đoạn [0; 100].";
    }
    const pNA = 1 - pA;
    const pB_A = 1 - pNB_A;
    const pNB_NA = 1 - pB_NA;

    const pB = pA * pB_A + pNA * pB_NA;
    const pNB = pA * pNB_A + pNA * pNB_NA;
    const pA_B = pB > 1e-12 ? (pA * pB_A) / pB : Number.NaN;
    const pNA_NB = pNB > 1e-12 ? (pNA * pNB_NA) / pNB : Number.NaN;
    const pA_NB = pNB > 1e-12 ? (pA * pNB_A) / pNB : Number.NaN;

    return [
      "Quy ước: A = Bị đánh dấu, Ā = Không bị đánh dấu; B = Là quảng cáo, B̄ = Không phải quảng cáo.",
      `• P(A) = ${formatDecimal(pA)}  |  P(Ā) = ${formatDecimal(pNA)}`,
      `• P(B | A) = ${formatDecimal(pB_A)}  |  P(B̄ | A) = ${formatDecimal(pNB_A)}`,
      `• P(B | Ā) = ${formatDecimal(pB_NA)}  |  P(B̄ | Ā) = ${formatDecimal(pNB_NA)}`,
      "",
      "Công thức xác suất toàn phần:",
      `• P(B)  = ${formatDecimal(pB)}`,
      `• P(B̄)  = ${formatDecimal(pNB)}`,
      "",
      "Công thức Bayes:",
      `• P(A | B)  = ${Number.isFinite(pA_B) ? formatDecimal(pA_B) : "ERR"}`,
      `• P(Ā | B̄)  = ${Number.isFinite(pNA_NB) ? formatDecimal(pNA_NB) : "ERR"}`,
      `• P(A | B̄)  = ${Number.isFinite(pA_NB) ? formatDecimal(pA_NB) : "ERR"}`,
    ].join("\n");
  }, [pctA, pctBGivenNotA, pctNotBGivenA]);

  const outComb = useMemo(() => {
    const n = Math.round(parseNum(combN));
    const k = Math.round(parseNum(combK));
    const div = parseNum(combDiv);
    if (n < 1 || k < 1 || n > 20 || k > 20) {
      return "Nhập số nguyên dương 1 ≤ n, k ≤ 20.";
    }

    const lines: string[] = [];
    if (n >= k) {
      const eulerPos = combBig(n - 1, k - 1);
      const orderedShelf = factBig(n) * eulerPos;
      lines.push(
        `1. Xếp ${n} vật KHÁC NHAU vào ${k} ngăn đánh số (mỗi ngăn ≥ 1, có thứ tự trong từng ngăn):`,
        `   T = n! · C(n−1, k−1) = ${n}! · C(${n - 1}, ${k - 1}) = ${orderedShelf.toLocaleString("vi-VN")}`
      );
      if (div > 0) {
        const scaled = Number(orderedShelf) / div;
        lines.push(`   ⇒ T / ${formatDecimal(div)} = ${formatDecimal(scaled)}`);
      }
      lines.push(
        "",
        `2. Chia kẹo Euler (${n} vật GIỐNG NHAU vào ${k} ngăn, mỗi ngăn ≥ 1):`,
        `   C(${n - 1}, ${k - 1}) = ${eulerPos.toLocaleString("vi-VN")}`
      );
    } else {
      lines.push(`Không thể xếp mỗi ngăn ≥ 1 vật vì số vật n = ${n} < số ngăn k = ${k}.`);
    }

    const eulerZero = combBig(n + k - 1, k - 1);
    const orderedAllowEmpty = factBig(n) * eulerZero;
    lines.push(
      "",
      `3. Chia kẹo Euler (ngăn CÓ THỂ RỖNG): C(${n + k - 1}, ${k - 1}) = ${eulerZero.toLocaleString("vi-VN")}`,
      `4. Xếp ${n} vật khác nhau vào ${k} ngăn có thứ tự (ngăn có thể rỗng): ${orderedAllowEmpty.toLocaleString("vi-VN")}`
    );

    return lines.join("\n");
  }, [combDiv, combK, combN]);

  return (
    <div
      style={{
        marginTop: "10px",
        paddingTop: "10px",
        borderTop: "2px dashed #cbd5e1",
        display: "flex",
        flexDirection: "column",
        gap: "7px",
      }}
    >
      <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#004d95" }}>
        📊 Mở rộng thi THPT (Bảng chéo 2×2 • Cây tỉ lệ % • Tổ hợp chia ngăn)
      </div>

      <div className={styles.modeRow}>
        {(
          [
            ["TABLE2X2", "Bảng chéo 2×2"],
            ["PERCENT", "Bayes theo %"],
            ["COMB_SHELF", "Tổ hợp chia ngăn"],
          ] as Array<[PanelTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={`${styles.modeBtn} ${tab === id ? styles.modeBtnOn : ""}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* TAB 1: BẢNG CHÉO 2×2 */}
      {tab === "TABLE2X2" && (
        <>
          <div className={styles.modeRow}>
            <button
              type="button"
              className={styles.modeBtn}
              style={{ fontSize: "10.5px", padding: "2px 6px" }}
              onClick={() => {
                setALabel("Cảnh báo (A)");
                setBLabel("Có bệnh (B)");
                setNAB("700"); setNANB("300");
                setNNAB("100"); setNNANB("8900");
              }}
            >
              Mẫu THPT 2026: Tầm soát 10.000 người
            </button>
          </div>
          <div style={{ overflowX: "auto" }}>
            <table className={styles.miniTable} style={{ width: "100%", textAlign: "center" }}>
              <thead>
                <tr>
                  <th>Biến cố</th>
                  <th>{bLabel}</th>
                  <th>Không B (B̄)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>{aLabel}</strong></td>
                  <td>
                    <input className={styles.modeInput} value={nAB} onChange={(e) => setNAB(e.target.value)} />
                  </td>
                  <td>
                    <input className={styles.modeInput} value={nANB} onChange={(e) => setNANB(e.target.value)} />
                  </td>
                </tr>
                <tr>
                  <td><strong>Không A (Ā)</strong></td>
                  <td>
                    <input className={styles.modeInput} value={nNAB} onChange={(e) => setNNAB(e.target.value)} />
                  </td>
                  <td>
                    <input className={styles.modeInput} value={nNANB} onChange={(e) => setNNANB(e.target.value)} />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
            {out2x2}
          </div>
        </>
      )}

      {/* TAB 2: BAYES THEO % */}
      {tab === "PERCENT" && (
        <>
          <div className={styles.modeRow}>
            <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>Mẫu THPT 2025:</span>
            <button
              type="button"
              className={styles.modeBtn}
              style={{ fontSize: "10.5px", padding: "2px 6px" }}
              onClick={() => { setPctA("15"); setPctNotBGivenA("10"); setPctBGivenNotA("5"); }}
            >
              Mã 0101 (15% / 10% / 5%)
            </button>
            <button
              type="button"
              className={styles.modeBtn}
              style={{ fontSize: "10.5px", padding: "2px 6px" }}
              onClick={() => { setPctA("20"); setPctNotBGivenA("10"); setPctBGivenNotA("10"); }}
            >
              Mã 0102 (20% / 10% / 10%)
            </button>
          </div>
          <div className={styles.modeRow}>
            <span>P(A) (%):</span>
            <input className={styles.modeInput} style={{ maxWidth: 58 }} value={pctA} onChange={(e) => setPctA(e.target.value)} />
            <span>P(B̄ | A) (%):</span>
            <input className={styles.modeInput} style={{ maxWidth: 58 }} value={pctNotBGivenA} onChange={(e) => setPctNotBGivenA(e.target.value)} />
            <span>P(B | Ā) (%):</span>
            <input className={styles.modeInput} style={{ maxWidth: 58 }} value={pctBGivenNotA} onChange={(e) => setPctBGivenNotA(e.target.value)} />
          </div>
          <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
            {outPercent}
          </div>
        </>
      )}

      {/* TAB 3: TỔ HỢP CHIA NGĂN */}
      {tab === "COMB_SHELF" && (
        <>
          <div className={styles.modeRow}>
            <button
              type="button"
              className={styles.modeBtn}
              style={{ fontSize: "10.5px", padding: "2px 6px" }}
              onClick={() => { setCombN("7"); setCombK("4"); setCombDiv("100"); }}
            >
              THPT 2025 (0101): 7 sách / 4 ngăn / ÷100
            </button>
            <button
              type="button"
              className={styles.modeBtn}
              style={{ fontSize: "10.5px", padding: "2px 6px" }}
              onClick={() => { setCombN("8"); setCombK("4"); setCombDiv("600"); }}
            >
              THPT 2025 (0102): 8 sách / 4 ngăn / ÷600
            </button>
          </div>
          <div className={styles.modeRow}>
            <span>Số vật n =</span>
            <input className={styles.modeInput} style={{ maxWidth: 54 }} value={combN} onChange={(e) => setCombN(e.target.value)} />
            <span>Số ngăn k =</span>
            <input className={styles.modeInput} style={{ maxWidth: 54 }} value={combK} onChange={(e) => setCombK(e.target.value)} />
            <span>Chia tỉ lệ (T/m): m =</span>
            <input className={styles.modeInput} style={{ maxWidth: 66 }} value={combDiv} onChange={(e) => setCombDiv(e.target.value)} />
          </div>
          <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
            {outComb}
          </div>
        </>
      )}
    </div>
  );
}