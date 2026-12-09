"use client";

import React, { useMemo, useState } from "react";
import styles from "./calculator.module.css";
import { evaluateExpression, formatDecimal } from "./mathEngine";

type SeqTab = "CSC" | "CSN" | "EXP";

function parseVal(raw: string): number {
  const s = raw.trim().replace(/,/g, ".").replace(/−/g, "-");
  if (!s) return Number.NaN;
  const ev = evaluateExpression(s, "RAD", {});
  if (ev.ok && ev.value !== undefined && Number.isFinite(ev.value)) return ev.value;
  const v = Number(s);
  return Number.isFinite(v) ? v : Number.NaN;
}

function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function approxFrac(x: number, maxDen = 120, tol = 1e-7): { p: number; q: number } | null {
  if (!Number.isFinite(x)) return null;
  if (Math.abs(x) < tol) return { p: 0, q: 1 };
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  let h1 = 1, h2 = 0, k1 = 0, k2 = 1, b = ax;
  for (let i = 0; i < 20; i++) {
    const a = Math.floor(b);
    const h = a * h1 + h2;
    const k = a * k1 + k2;
    if (k > maxDen) break;
    h2 = h1; h1 = h; k2 = k1; k1 = k;
    if (Math.abs(ax - h1 / k1) <= tol * Math.max(1, ax)) {
      const g = gcdInt(h1, k1);
      return { p: sign * (h1 / g), q: k1 / g };
    }
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }
  return Math.abs(ax - h1 / k1) <= tol * Math.max(1, ax) ? { p: sign * h1, q: k1 } : null;
}

function fmtExact(x: number): string {
  if (!Number.isFinite(x)) return "ERR";
  if (Math.abs(x) < 1e-10) return "0";
  const f = approxFrac(x, 120, 1e-7);
  if (f) return f.q === 1 ? String(f.p) : `${f.p}/${f.q}`;
  return formatDecimal(x);
}

// Nhận diện biểu diễn đẹp theo ln(2), ln(3), ln(5), ln(10) hoặc ln(p/q)
function formatLogExact(val: number): string {
  if (!Number.isFinite(val)) return "ERR";
  if (Math.abs(val) < 1e-10) return "0";

  const bases: Array<{ label: string; lnVal: number }> = [
    { label: "ln(2)", lnVal: Math.LN2 },
    { label: "ln(3)", lnVal: Math.log(3) },
    { label: "ln(5)", lnVal: Math.log(5) },
    { label: "ln(10)", lnVal: Math.LN10 },
  ];

  for (const base of bases) {
    const ratio = val / base.lnVal;
    const f = approxFrac(ratio, 60, 1e-7);
    if (f && f.p !== 0) {
      const sign = f.p < 0 ? "−" : "";
      const ap = Math.abs(f.p);
      let sym = "";
      if (f.q === 1) {
        sym = ap === 1 ? `${sign}${base.label}` : `${sign}${ap}·${base.label}`;
      } else {
        sym = ap === 1 ? `${sign}${base.label}/${f.q}` : `${sign}(${ap}/${f.q})·${base.label}`;
      }
      return `${sym}  (≈ ${formatDecimal(val)})`;
    }
  }

  const expVal = Math.exp(val);
  const fe = approxFrac(expVal, 100, 1e-7);
  if (fe && fe.p > 0) {
    const inner = fe.q === 1 ? String(fe.p) : `${fe.p}/${fe.q}`;
    return `ln(${inner})  (≈ ${formatDecimal(val)})`;
  }

  return formatDecimal(val);
}

export default function SeqExpMode() {
  const [tab, setTab] = useState<SeqTab>("EXP");

  // --- TAB 1: CẤP SỐ CỘNG (CSC) ---
  const [cscMode, setCscMode] = useState<"U1_D" | "UP_UQ">("U1_D");
  const [cscU1, setCscU1] = useState("4");
  const [cscD, setCscD] = useState("-3");
  const [cscP, setCscP] = useState("3");
  const [cscUp, setCscUp] = useState("10");
  const [cscQ, setCscQ] = useState("7");
  const [cscUq, setCscUq] = useState("22");
  const [cscN, setCscN] = useState("5");
  const [cscCheck, setCscCheck] = useState("-23");

  // --- TAB 2: CẤP SỐ NHÂN (CSN) ---
  const [csnMode, setCsnMode] = useState<"U1_Q" | "UP_UQ">("U1_Q");
  const [csnU1, setCsnU1] = useState("2");
  const [csnQ, setCsnQ] = useState("3");
  const [csnPIdx, setCsnPIdx] = useState("2");
  const [csnUp, setCsnUp] = useState("6");
  const [csnQIdx, setCsnQIdx] = useState("5");
  const [csnUq, setCsnUq] = useState("162");
  const [csnN, setCsnN] = useState("4");

  // --- TAB 3: MÔ HÌNH MŨ y'(t) = k·y(t) (THPT 2025 P2 C2) ---
  const [expT1, setExpT1] = useState("6");
  const [expY1, setExpY1] = useState("2");
  const [expT2, setExpT2] = useState("12");
  const [expY2, setExpY2] = useState("1");
  const [expT3, setExpT3] = useState("25");
  const [expYTarget, setExpYTarget] = useState("0.25");

  // 1. Kết quả Cấp số cộng
  const cscOut = useMemo(() => {
    const n = Math.round(parseVal(cscN));
    if (!Number.isFinite(n) || n < 1) return "Chỉ số n phải là số nguyên dương (n ≥ 1).";

    let u1 = 0;
    let d = 0;
    if (cscMode === "U1_D") {
      u1 = parseVal(cscU1);
      d = parseVal(cscD);
      if (!Number.isFinite(u1) || !Number.isFinite(d)) return "Nhập u₁ và công sai d hợp lệ.";
    } else {
      const p = Math.round(parseVal(cscP));
      const q = Math.round(parseVal(cscQ));
      const up = parseVal(cscUp);
      const uq = parseVal(cscUq);
      if (!Number.isFinite(p) || !Number.isFinite(q) || p < 1 || q < 1 || p === q) {
        return "Chỉ số p, q phải là hai số nguyên dương phân biệt.";
      }
      if (!Number.isFinite(up) || !Number.isFinite(uq)) return "Nhập u_p và u_q hợp lệ.";
      d = (uq - up) / (q - p);
      u1 = up - (p - 1) * d;
    }

    const un = u1 + (n - 1) * d;
    const sn = (n * (2 * u1 + (n - 1) * d)) / 2;
    const first6 = Array.from({ length: 6 }, (_, i) => fmtExact(u1 + i * d)).join("; ");

    const lines = [
      `Cấp số cộng (u_n): u₁ = ${fmtExact(u1)}  |  Công sai d = ${fmtExact(d)}`,
      `• Số hạng tổng quát: u_n = ${fmtExact(u1)} + (n − 1)·(${fmtExact(d)})`,
      `• Giá trị u_${n} = ${fmtExact(un)}  (≈ ${formatDecimal(un)})`,
      `• Tổng ${n} số hạng đầu: S_${n} = ${fmtExact(sn)}  (≈ ${formatDecimal(sn)})`,
      `• 6 số hạng đầu: ${first6}, ...`,
    ];

    const kVal = parseVal(cscCheck);
    if (Number.isFinite(kVal) && cscCheck.trim() !== "") {
      if (Math.abs(d) < 1e-12) {
        lines.push(
          Math.abs(kVal - u1) < 1e-9
            ? `• Kiểm tra số ${fmtExact(kVal)}: Thuộc dãy (dãy hằng bằng ${fmtExact(u1)}).`
            : `• Kiểm tra số ${fmtExact(kVal)}: Không thuộc dãy.`
        );
      } else {
        const idx = (kVal - u1) / d + 1;
        if (idx >= 1 - 1e-9 && Math.abs(idx - Math.round(idx)) < 1e-7) {
          lines.push(`• Kiểm tra số ${fmtExact(kVal)}: LÀ số hạng thứ ${Math.round(idx)} (u_${Math.round(idx)} = ${fmtExact(kVal)}).`);
        } else {
          lines.push(`• Kiểm tra số ${fmtExact(kVal)}: KHÔNG thuộc cấp số cộng (n = ${formatDecimal(idx)} ∉ ℕ*).`);
        }
      }
    }

    return lines.join("\n");
  }, [cscCheck, cscD, cscMode, cscN, cscP, cscQ, cscU1, cscUp, cscUq]);

  // 2. Kết quả Cấp số nhân
  const csnOut = useMemo(() => {
    const n = Math.round(parseVal(csnN));
    if (!Number.isFinite(n) || n < 1) return "Chỉ số n phải là số nguyên dương (n ≥ 1).";

    const buildBranch = (u1: number, q: number, title?: string): string => {
      const un = u1 * Math.pow(q, n - 1);
      const sn = Math.abs(q - 1) < 1e-12 ? n * u1 : (u1 * (1 - Math.pow(q, n))) / (1 - q);
      const first6 = Array.from({ length: 6 }, (_, i) => fmtExact(u1 * Math.pow(q, i))).join("; ");
      const rows = [
        title ? `${title}: u₁ = ${fmtExact(u1)}  |  Công bội q = ${fmtExact(q)}` : `Cấp số nhân (u_n): u₁ = ${fmtExact(u1)}  |  Công bội q = ${fmtExact(q)}`,
        `• Công thức tổng quát: u_n = ${fmtExact(u1)} · (${fmtExact(q)})^(n−1)`,
        `• Giá trị u_${n} = ${fmtExact(un)}  (≈ ${formatDecimal(un)})`,
        `• Tổng ${n} số hạng đầu: S_${n} = ${fmtExact(sn)}  (≈ ${formatDecimal(sn)})`,
        `• 6 số hạng đầu: ${first6}, ...`,
      ];
      if (Math.abs(q) < 1 - 1e-12) {
        const sInf = u1 / (1 - q);
        rows.push(`• Vì |q| < 1 (CSN lùi vô hạn): S_∞ = u₁/(1 − q) = ${fmtExact(sInf)}  (≈ ${formatDecimal(sInf)})`);
      }
      return rows.join("\n");
    };

    if (csnMode === "U1_Q") {
      const u1 = parseVal(csnU1);
      const q = parseVal(csnQ);
      if (!Number.isFinite(u1) || !Number.isFinite(q)) return "Nhập u₁ và công bội q hợp lệ.";
      return buildBranch(u1, q);
    }

    const p = Math.round(parseVal(csnPIdx));
    const qIdx = Math.round(parseVal(csnQIdx));
    const up = parseVal(csnUp);
    const uq = parseVal(csnUq);
    if (!Number.isFinite(p) || !Number.isFinite(qIdx) || p < 1 || qIdx < 1 || p === qIdx) {
      return "Chỉ số p, m phải là hai số nguyên dương phân biệt.";
    }
    if (!Number.isFinite(up) || !Number.isFinite(uq) || Math.abs(up) < 1e-12) {
      return "Nhập u_p ≠ 0 và u_m hợp lệ.";
    }

    const diff = qIdx - p;
    const ratio = uq / up;
    const absDiff = Math.abs(diff);

    if (absDiff % 2 === 0 && ratio < 0) {
      return `Không tồn tại công bội thực vì q^(${diff}) = ${formatDecimal(ratio)} < 0 (bậc chẵn).`;
    }

    const qPos = Math.sign(ratio) * Math.pow(Math.abs(ratio), 1 / diff);
    if (absDiff % 2 === 0 && Math.abs(qPos) > 1e-12) {
      const u1a = up / Math.pow(qPos, p - 1);
      const u1b = up / Math.pow(-qPos, p - 1);
      return [
        `Có 2 trường hợp công bội q = ±${fmtExact(Math.abs(qPos))}:`,
        "",
        buildBranch(u1a, Math.abs(qPos), "Trường hợp 1 (q > 0)"),
        "",
        buildBranch(u1b, -Math.abs(qPos), "Trường hợp 2 (q < 0)"),
      ].join("\n");
    }

    const u1 = up / Math.pow(qPos, p - 1);
    return buildBranch(u1, qPos);
  }, [csnMode, csnN, csnPIdx, csnQ, csnQIdx, csnU1, csnUp, csnUq]);

  // 3. Kết quả Mô hình mũ y'(t) = k·y(t)
  const expOut = useMemo(() => {
    const t1 = parseVal(expT1);
    const y1 = parseVal(expY1);
    const t2 = parseVal(expT2);
    const y2 = parseVal(expY2);
    if (!Number.isFinite(t1) || !Number.isFinite(t2) || Math.abs(t2 - t1) < 1e-12) {
      return "Hai mốc thời gian t₁ và t₂ phải khác nhau.";
    }
    if (!Number.isFinite(y1) || !Number.isFinite(y2) || y1 <= 0 || y2 <= 0) {
      return "Giá trị đo y(t₁), y(t₂) phải dương (y > 0).";
    }

    const k = Math.log(y2 / y1) / (t2 - t1);
    const C = Math.log(y1) - k * t1;
    const y0 = Math.exp(C);

    const lines = [
      "Mô hình: y'(t) = k·y(t)  ⇔  y(t) = e^(g(t)) với g(t) = k·t + C  (hay y(t) = y₀·e^(kt))",
      "",
      `• Hằng số k = ln(y₂/y₁) / (t₂ − t₁) = ${formatLogExact(k)}`,
      `• Hằng số C = ln(y₁) − k·t₁ = ${formatLogExact(C)}`,
      `• Giá trị ban đầu lúc t = 0: y₀ = e^C = ${fmtExact(y0)}  (≈ ${formatDecimal(y0)})`,
    ];

    if (Math.abs(k) > 1e-12) {
      const halfOrDouble = Math.LN2 / Math.abs(k);
      lines.push(
        k < 0
          ? `• Chu kỳ bán rã (giảm một nửa): T = ln(2)/|k| = ${fmtExact(halfOrDouble)}  (≈ ${formatDecimal(halfOrDouble)})`
          : `• Chu kỳ nhân đôi (tăng gấp đôi): T = ln(2)/k = ${fmtExact(halfOrDouble)}  (≈ ${formatDecimal(halfOrDouble)})`
      );
    }

    const t3 = parseVal(expT3);
    if (Number.isFinite(t3) && expT3.trim() !== "") {
      const y3 = Math.exp(k * t3 + C);
      lines.push(
        "",
        `• Tại t = ${formatDecimal(t3)}: y(${formatDecimal(t3)}) = ${formatDecimal(y3)}  (4 chữ số: ${y3.toFixed(4)})`
      );
    }

    const yTar = parseVal(expYTarget);
    if (Number.isFinite(yTar) && yTar > 0 && Math.abs(k) > 1e-12 && expYTarget.trim() !== "") {
      const tHit = (Math.log(yTar) - C) / k;
      lines.push(
        `• Thời điểm đạt y(t) = ${formatDecimal(yTar)}: t = ${fmtExact(tHit)}  (≈ ${formatDecimal(tHit)})`
      );
    }

    return lines.join("\n");
  }, [expT1, expT2, expT3, expY1, expY2, expYTarget]);

  return (
    <section className={styles.workspaceCard}>
      <div className={styles.wsBody}>
        <div className={styles.wsTitle}>
          Cấp số cộng (CSC) • Cấp số nhân (CSN) • Mô hình Tăng trưởng / Suy giảm Mũ
        </div>

        <div className={styles.modeRow}>
          {(
            [
              ["CSC", "Cấp số cộng (CSC)"],
              ["CSN", "Cấp số nhân (CSN)"],
              ["EXP", "Mô hình Mũ y'(t) = k·y(t)"],
            ] as Array<[SeqTab, string]>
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

        {/* TAB 1: CẤP SỐ CỘNG */}
        {tab === "CSC" && (
          <>
            <div className={styles.modeRow}>
              <button
                type="button"
                className={`${styles.modeBtn} ${cscMode === "U1_D" ? styles.modeBtnOn : ""}`}
                onClick={() => setCscMode("U1_D")}
              >
                Biết u₁ và d
              </button>
              <button
                type="button"
                className={`${styles.modeBtn} ${cscMode === "UP_UQ" ? styles.modeBtnOn : ""}`}
                onClick={() => setCscMode("UP_UQ")}
              >
                Biết 2 số hạng u_p, u_q
              </button>
              <button
                type="button"
                className={styles.modeBtn}
                style={{ fontSize: "10.5px", padding: "2px 6px" }}
                onClick={() => {
                  setCscMode("U1_D");
                  setCscU1("4");
                  setCscD("-3");
                  setCscN("5");
                }}
              >
                Mẫu THPT 2025
              </button>
              <button
                type="button"
                className={styles.modeBtn}
                style={{ fontSize: "10.5px", padding: "2px 6px" }}
                onClick={() => {
                  setCscMode("U1_D");
                  setCscU1("5");
                  setCscD("-1");
                  setCscN("2");
                }}
              >
                Mẫu THPT 2026
              </button>
            </div>

            {cscMode === "U1_D" ? (
              <div className={styles.modeRow}>
                <span>u₁ =</span>
                <input className={styles.modeInput} style={{ maxWidth: 66 }} value={cscU1} onChange={(e) => setCscU1(e.target.value)} />
                <span>Công sai d =</span>
                <input className={styles.modeInput} style={{ maxWidth: 66 }} value={cscD} onChange={(e) => setCscD(e.target.value)} />
                <span>Tính n =</span>
                <input className={styles.modeInput} style={{ maxWidth: 54 }} value={cscN} onChange={(e) => setCscN(e.target.value)} />
              </div>
            ) : (
              <>
                <div className={styles.modeRow}>
                  <span>p =</span>
                  <input className={styles.modeInput} style={{ maxWidth: 46 }} value={cscP} onChange={(e) => setCscP(e.target.value)} />
                  <span>u_p =</span>
                  <input className={styles.modeInput} style={{ maxWidth: 66 }} value={cscUp} onChange={(e) => setCscUp(e.target.value)} />
                  <span>q =</span>
                  <input className={styles.modeInput} style={{ maxWidth: 46 }} value={cscQ} onChange={(e) => setCscQ(e.target.value)} />
                  <span>u_q =</span>
                  <input className={styles.modeInput} style={{ maxWidth: 66 }} value={cscUq} onChange={(e) => setCscUq(e.target.value)} />
                </div>
                <div className={styles.modeRow}>
                  <span>Tính u_n, S_n với n =</span>
                  <input className={styles.modeInput} style={{ maxWidth: 56 }} value={cscN} onChange={(e) => setCscN(e.target.value)} />
                </div>
              </>
            )}

            <div className={styles.modeRow}>
              <span>Kiểm tra số có thuộc dãy không (tùy chọn):</span>
              <input className={styles.modeInput} style={{ maxWidth: 74 }} value={cscCheck} onChange={(e) => setCscCheck(e.target.value)} />
            </div>

            <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
              {cscOut}
            </div>
          </>
        )}

        {/* TAB 2: CẤP SỐ NHÂN */}
        {tab === "CSN" && (
          <>
            <div className={styles.modeRow}>
              <button
                type="button"
                className={`${styles.modeBtn} ${csnMode === "U1_Q" ? styles.modeBtnOn : ""}`}
                onClick={() => setCsnMode("U1_Q")}
              >
                Biết u₁ và q
              </button>
              <button
                type="button"
                className={`${styles.modeBtn} ${csnMode === "UP_UQ" ? styles.modeBtnOn : ""}`}
                onClick={() => setCsnMode("UP_UQ")}
              >
                Biết 2 số hạng u_p, u_m
              </button>
            </div>

            {csnMode === "U1_Q" ? (
              <div className={styles.modeRow}>
                <span>u₁ =</span>
                <input className={styles.modeInput} style={{ maxWidth: 66 }} value={csnU1} onChange={(e) => setCsnU1(e.target.value)} />
                <span>Công bội q =</span>
                <input className={styles.modeInput} style={{ maxWidth: 66 }} value={csnQ} onChange={(e) => setCsnQ(e.target.value)} />
                <span>Tính n =</span>
                <input className={styles.modeInput} style={{ maxWidth: 54 }} value={csnN} onChange={(e) => setCsnN(e.target.value)} />
              </div>
            ) : (
              <>
                <div className={styles.modeRow}>
                  <span>p =</span>
                  <input className={styles.modeInput} style={{ maxWidth: 46 }} value={csnPIdx} onChange={(e) => setCsnPIdx(e.target.value)} />
                  <span>u_p =</span>
                  <input className={styles.modeInput} style={{ maxWidth: 66 }} value={csnUp} onChange={(e) => setCsnUp(e.target.value)} />
                  <span>m =</span>
                  <input className={styles.modeInput} style={{ maxWidth: 46 }} value={csnQIdx} onChange={(e) => setCsnQIdx(e.target.value)} />
                  <span>u_m =</span>
                  <input className={styles.modeInput} style={{ maxWidth: 66 }} value={csnUq} onChange={(e) => setCsnUq(e.target.value)} />
                </div>
                <div className={styles.modeRow}>
                  <span>Tính u_n, S_n với n =</span>
                  <input className={styles.modeInput} style={{ maxWidth: 56 }} value={csnN} onChange={(e) => setCsnN(e.target.value)} />
                </div>
              </>
            )}

            <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
              {csnOut}
            </div>
          </>
        )}

        {/* TAB 3: MÔ HÌNH MŨ y'(t) = k·y(t) */}
        {tab === "EXP" && (
          <>
            <div className={styles.modeRow}>
              <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>Mẫu đề THPT:</span>
              <button
                type="button"
                className={styles.modeBtn}
                style={{ fontSize: "10.5px", padding: "2px 6px" }}
                onClick={() => {
                  setExpT1("6"); setExpY1("2");
                  setExpT2("12"); setExpY2("1");
                  setExpT3("25"); setExpYTarget("0.25");
                }}
              >
                THPT 2025 (0101): Tồn dư thuốc (t=25)
              </button>
              <button
                type="button"
                className={styles.modeBtn}
                style={{ fontSize: "10.5px", padding: "2px 6px" }}
                onClick={() => {
                  setExpT1("6"); setExpY1("2");
                  setExpT2("12"); setExpY2("1");
                  setExpT3("20"); setExpYTarget("0.4");
                }}
              >
                THPT 2025 (0102): Tồn dư thuốc (t=20)
              </button>
            </div>

            <div className={styles.modeRow}>
              <span>Mốc 1: t₁ =</span>
              <input className={styles.modeInput} style={{ maxWidth: 58 }} value={expT1} onChange={(e) => setExpT1(e.target.value)} />
              <span>⇒ y(t₁) =</span>
              <input className={styles.modeInput} style={{ maxWidth: 68 }} value={expY1} onChange={(e) => setExpY1(e.target.value)} />
            </div>
            <div className={styles.modeRow}>
              <span>Mốc 2: t₂ =</span>
              <input className={styles.modeInput} style={{ maxWidth: 58 }} value={expT2} onChange={(e) => setExpT2(e.target.value)} />
              <span>⇒ y(t₂) =</span>
              <input className={styles.modeInput} style={{ maxWidth: 68 }} value={expY2} onChange={(e) => setExpY2(e.target.value)} />
            </div>
            <div className={styles.modeRow}>
              <span>Tính y tại t₃ =</span>
              <input className={styles.modeInput} style={{ maxWidth: 58 }} value={expT3} onChange={(e) => setExpT3(e.target.value)} />
              <span>Tìm t để y(t) =</span>
              <input className={styles.modeInput} style={{ maxWidth: 68 }} value={expYTarget} onChange={(e) => setExpYTarget(e.target.value)} />
            </div>

            <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
              {expOut}
            </div>
          </>
        )}
      </div>
    </section>
  );
}