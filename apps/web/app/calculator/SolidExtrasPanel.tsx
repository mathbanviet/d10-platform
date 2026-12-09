"use client";

import React, { useMemo, useState } from "react";
import styles from "./calculator.module.css";
import { formatDecimal } from "./mathEngine";

type ExtraTab = "FRUSTUM" | "CAP" | "COMPOSITE" | "REVERSE";
type SolidKind = "FRUSTUM" | "CAP_RR" | "CYLINDER" | "HEMISPHERE" | "SPHERE" | "CONE" | "BOX";

function parseNum(s: string): number {
  const v = Number(s.trim().replace(/,/g, ".").replace(/−/g, "-"));
  return Number.isFinite(v) ? v : 0;
}

interface SolidMeasure {
  ok: boolean;
  label: string;
  volume: number;
  surfArea: number; // Diện tích toàn phần / xung quanh tương ứng
  detail: string;
}

function calcSolid(
  kind: SolidKind,
  p1: number,
  p2: number,
  p3: number,
  piVal: number
): SolidMeasure {
  if (kind === "FRUSTUM") {
    const a = p1, b = p2, h = p3;
    if (a <= 0 || b <= 0 || h <= 0) {
      return { ok: false, label: "Chóp cụt tứ giác đều", volume: 0, surfArea: 0, detail: "Nhập a, b, h > 0." };
    }
    const v = (h / 3) * (a * a + b * b + a * b);
    const d = Math.hypot(h, Math.abs(a - b) / 2);
    const sXq = 2 * (a + b) * d;
    const sTp = sXq + a * a + b * b;
    return {
      ok: true,
      label: `Chóp cụt đều (a=${formatDecimal(a)}, b=${formatDecimal(b)}, h=${formatDecimal(h)})`,
      volume: v,
      surfArea: sTp,
      detail: `V = (h/3)(a² + b² + ab) = ${formatDecimal(v)} | S_xq = ${formatDecimal(sXq)} | S_tp = ${formatDecimal(sTp)}`,
    };
  }

  if (kind === "CAP_RR") {
    const R = p1, r = p2;
    if (R <= 0 || r <= 0 || r > R) {
      return { ok: false, label: "Chỏm cầu (R, r)", volume: 0, surfArea: 0, detail: "Yêu cầu 0 < r ≤ R." };
    }
    const dist = Math.sqrt(Math.max(0, R * R - r * r));
    const h = R - dist;
    const v = (piVal * h * h * (3 * R - h)) / 3;
    const sCap = 2 * piVal * R * h;
    return {
      ok: true,
      label: `Chỏm cầu (R=${formatDecimal(R)}, r=${formatDecimal(r)})`,
      volume: v,
      surfArea: sCap,
      detail: `h = R − √(R² − r²) = ${formatDecimal(h)} | V = πh²(3R − h)/3 = ${formatDecimal(v)} | S_chỏm = ${formatDecimal(sCap)}`,
    };
  }

  if (kind === "CYLINDER") {
    const R = p1, h = p2;
    if (R <= 0 || h <= 0) {
      return { ok: false, label: "Hình trụ", volume: 0, surfArea: 0, detail: "Nhập R, h > 0." };
    }
    const v = piVal * R * R * h;
    const sXq = 2 * piVal * R * h;
    const sDay = piVal * R * R;
    return {
      ok: true,
      label: `Hình trụ (R=${formatDecimal(R)}, h=${formatDecimal(h)})`,
      volume: v,
      surfArea: sXq + sDay, // Mặt xung quanh + 1 đáy (phù hợp khối ghép bình nắp bán cầu)
      detail: `V = πR²h = ${formatDecimal(v)} | S_xq = ${formatDecimal(sXq)} | 1 đáy = ${formatDecimal(sDay)} | S_tp = ${formatDecimal(sXq + 2 * sDay)}`,
    };
  }

  if (kind === "HEMISPHERE") {
    const R = p1;
    if (R <= 0) return { ok: false, label: "Nửa hình cầu", volume: 0, surfArea: 0, detail: "Nhập R > 0." };
    const v = (2 / 3) * piVal * R ** 3;
    const s = 2 * piVal * R * R;
    return {
      ok: true,
      label: `Nửa hình cầu (R=${formatDecimal(R)})`,
      volume: v,
      surfArea: s,
      detail: `V = (2/3)πR³ = ${formatDecimal(v)} | S_mặt cong = 2πR² = ${formatDecimal(s)}`,
    };
  }

  if (kind === "SPHERE") {
    const R = p1;
    if (R <= 0) return { ok: false, label: "Hình cầu", volume: 0, surfArea: 0, detail: "Nhập R > 0." };
    const v = (4 / 3) * piVal * R ** 3;
    const s = 4 * piVal * R * R;
    return {
      ok: true,
      label: `Hình cầu (R=${formatDecimal(R)})`,
      volume: v,
      surfArea: s,
      detail: `V = (4/3)πR³ = ${formatDecimal(v)} | S = 4πR² = ${formatDecimal(s)}`,
    };
  }

  if (kind === "CONE") {
    const R = p1, h = p2;
    if (R <= 0 || h <= 0) return { ok: false, label: "Hình nón", volume: 0, surfArea: 0, detail: "Nhập R, h > 0." };
    const l = Math.hypot(R, h);
    const v = (1 / 3) * piVal * R * R * h;
    const sXq = piVal * R * l;
    return {
      ok: true,
      label: `Hình nón (R=${formatDecimal(R)}, h=${formatDecimal(h)})`,
      volume: v,
      surfArea: sXq,
      detail: `l = ${formatDecimal(l)} | V = (1/3)πR²h = ${formatDecimal(v)} | S_xq = ${formatDecimal(sXq)}`,
    };
  }

  // BOX
  const a = p1, b = p2, c = p3;
  if (a <= 0 || b <= 0 || c <= 0) {
    return { ok: false, label: "Hình hộp CN", volume: 0, surfArea: 0, detail: "Nhập a, b, c > 0." };
  }
  const v = a * b * c;
  const sTp = 2 * (a * b + b * c + c * a);
  return {
    ok: true,
    label: `Hình hộp CN (${formatDecimal(a)}×${formatDecimal(b)}×${formatDecimal(c)})`,
    volume: v,
    surfArea: sTp,
    detail: `V = abc = ${formatDecimal(v)} | S_tp = 2(ab + bc + ca) = ${formatDecimal(sTp)}`,
  };
}

const SOLID_LABELS: Record<SolidKind, { name: string; p1: string; p2?: string; p3?: string }> = {
  FRUSTUM: { name: "Chóp cụt tứ giác đều", p1: "a", p2: "b", p3: "h" },
  CAP_RR: { name: "Chỏm cầu (R, r)", p1: "R cầu", p2: "r cắt" },
  CYLINDER: { name: "Hình trụ", p1: "R", p2: "h" },
  HEMISPHERE: { name: "Nửa hình cầu", p1: "R" },
  SPHERE: { name: "Hình cầu", p1: "R" },
  CONE: { name: "Hình nón", p1: "R", p2: "h" },
  BOX: { name: "Hình hộp CN", p1: "a", p2: "b", p3: "c" },
};

export default function SolidExtrasPanel() {
  const [tab, setTab] = useState<ExtraTab>("COMPOSITE");
  const [piMode, setPiMode] = useState<"EXACT" | "314">("EXACT");
  const piVal = piMode === "EXACT" ? Math.PI : 3.14;

  // 1. Chóp cụt đều / tổng quát
  const [frA, setFrA] = useState("7.4");
  const [frB, setFrB] = useState("10.4");
  const [frH, setFrH] = useState("1.5");

  // 2. Chỏm cầu
  const [capMode, setCapMode] = useState<"RR" | "RH">("RR");
  const [capR, setCapR] = useState("5.8");
  const [capSecond, setCapSecond] = useState("3.5");

  // 3. Khối ghép Cộng / Trừ + Sơn phủ
  const [s1Kind, setS1Kind] = useState<SolidKind>("FRUSTUM");
  const [s1P1, setS1P1] = useState("7.4");
  const [s1P2, setS1P2] = useState("10.4");
  const [s1P3, setS1P3] = useState("1.5");
  const [op, setOp] = useState<"SUB" | "ADD">("SUB");
  const [s2Kind, setS2Kind] = useState<SolidKind>("CAP_RR");
  const [s2P1, setS2P1] = useState("5.8");
  const [s2P2, setS2P2] = useState("3.5");
  const [s2P3, setS2P3] = useState("1");
  const [paintPrice, setPaintPrice] = useState("210000");

  // 4. Tính ngược & Đổi đơn vị
  const [revType, setRevType] = useState<"SPHERE_S" | "SPHERE_V" | "CYL_R" | "CYL_H" | "CONE_R">("SPHERE_S");
  const [revVal1, setRevVal1] = useState("132.67");
  const [revVal2, setRevVal2] = useState("20");
  const [convAreaCm2, setConvAreaCm2] = useState("3380");
  const [convUnitPrice, setConvUnitPrice] = useState("210000");

  // Tính kết quả Chóp cụt
  const frustumOut = useMemo(() => {
    const a = parseNum(frA), b = parseNum(frB), h = parseNum(frH);
    if (a <= 0 || b <= 0 || h <= 0) return "Nhập độ dài cạnh đáy a, b và chiều cao h đều dương.";
    const s1 = a * a, s2 = b * b;
    const v = (h / 3) * (s1 + s2 + a * b);
    const d = Math.hypot(h, Math.abs(a - b) / 2);
    const sXq = 2 * (a + b) * d;
    const sTp = sXq + s1 + s2;
    return [
      `Chóp cụt tứ giác đều: a = ${formatDecimal(a)}, b = ${formatDecimal(b)}, h = ${formatDecimal(h)}`,
      `• Diện tích 2 đáy: S₁ = ${formatDecimal(s1)}  ;  S₂ = ${formatDecimal(s2)}`,
      `• Thể tích: V = (h/3)(a² + b² + ab) = ${formatDecimal(v)}  (làm tròn 1 chữ số: ${v.toFixed(1)})`,
      `• Trung đoạn mặt bên: d = ${formatDecimal(d)}`,
      `• S_xq = ${formatDecimal(sXq)}  |  S_tp = ${formatDecimal(sTp)}`,
    ].join("\n");
  }, [frA, frB, frH]);

  // Tính kết quả Chỏm cầu
  const capOut = useMemo(() => {
    const R = parseNum(capR), x = parseNum(capSecond);
    if (R <= 0 || x <= 0) return "Nhập bán kính cầu R > 0 và r (hoặc h) > 0.";
    let h = 0;
    let rCut = 0;
    if (capMode === "RR") {
      if (x > R) return "Bán kính mặt cắt r không được lớn hơn bán kính cầu R.";
      rCut = x;
      h = R - Math.sqrt(Math.max(0, R * R - rCut * rCut));
    } else {
      if (x > 2 * R) return "Chiều cao chỏm cầu h không được vượt quá đường kính 2R.";
      h = x;
      rCut = Math.sqrt(Math.max(0, h * (2 * R - h)));
    }
    const v = (piVal * h * h * (3 * R - h)) / 3;
    const sCap = 2 * piVal * R * h;
    const sBase = piVal * rCut * rCut;
    return [
      `Chỏm cầu bán kính R = ${formatDecimal(R)} (${piMode === "EXACT" ? "π chính xác" : "π = 3,14"}):`,
      `• Chiều cao chỏm h = ${formatDecimal(h)}  |  Bán kính mặt cắt r = ${formatDecimal(rCut)}`,
      `• Thể tích chỏm cầu: V = πh²(3R − h)/3 = ${formatDecimal(v)}  (≈ ${v.toFixed(2)})`,
      `• Diện tích mặt cong chỏm: S_chỏm = 2πRh = ${formatDecimal(sCap)}`,
      `• Diện tích toàn phần chỏm (kèm mặt cắt): S_tp = ${formatDecimal(sCap + sBase)}`,
    ].join("\n");
  }, [capMode, capR, capSecond, piMode, piVal]);

  // Tính kết quả Khối ghép
  const compositeOut = useMemo(() => {
    const m1 = calcSolid(s1Kind, parseNum(s1P1), parseNum(s1P2), parseNum(s1P3), piVal);
    const m2 = calcSolid(s2Kind, parseNum(s2P1), parseNum(s2P2), parseNum(s2P3), piVal);
    if (!m1.ok) return `Khối 1: ${m1.detail}`;
    if (!m2.ok) return `Khối 2: ${m2.detail}`;
    const vTotal = op === "ADD" ? m1.volume + m2.volume : m1.volume - m2.volume;
    const sOuter = m1.surfArea + m2.surfArea;
    const price = parseNum(paintPrice);
    const cost = (sOuter / 10000) * price;

    const lines = [
      `• Khối 1 — ${m1.label}:\n  ${m1.detail}`,
      `• Khối 2 — ${m2.label}:\n  ${m2.detail}`,
      "",
      `⇒ THỂ TÍCH KHỐI GHÉP (V₁ ${op === "ADD" ? "+" : "−"} V₂):`,
      `  V = ${formatDecimal(vTotal)} cm³  (1 chữ số: ${vTotal.toFixed(1)} | 2 chữ số: ${vTotal.toFixed(2)} | Nguyên: ${Math.round(vTotal)})`,
    ];

    if (op === "ADD") {
      lines.push(
        `⇒ Diện tích bề mặt ngoài (cộng phần mặt ngoài ghép):`,
        `  S_ngoài = ${formatDecimal(sOuter)} cm² = ${formatDecimal(sOuter / 10000)} m²`
      );
      if (price > 0) {
        lines.push(
          `  Chi phí sơn (${formatDecimal(price)} đ/m²): ${formatDecimal(cost)} đ  (làm tròn nghìn đồng: ${(Math.round(cost / 1000) * 1000).toLocaleString("vi-VN")} đ)`
        );
      }
    }
    return lines.join("\n");
  }, [op, paintPrice, piVal, s1Kind, s1P1, s1P2, s1P3, s2Kind, s2P1, s2P2, s2P3]);

  // Tính ngược & Đổi đơn vị
  const reverseOut = useMemo(() => {
    const v1 = parseNum(revVal1), v2 = parseNum(revVal2);
    if (v1 <= 0) return "Nhập giá trị dương hợp lệ.";
    if (revType === "SPHERE_S") {
      const R = Math.sqrt(v1 / (4 * piVal));
      const V = (4 / 3) * piVal * R ** 3;
      return `Biết S_cầu = ${formatDecimal(v1)} (${piMode === "EXACT" ? "π chính xác" : "π = 3,14"}):\n• Bán kính R = √(S / 4π) = ${formatDecimal(R)}  (làm tròn phần trăm: ${R.toFixed(2)})\n• Đường kính d = ${formatDecimal(2 * R)}  |  Thể tích V = ${formatDecimal(V)}`;
    }
    if (revType === "SPHERE_V") {
      const R = Math.cbrt((3 * v1) / (4 * piVal));
      const S = 4 * piVal * R * R;
      return `Biết V_cầu = ${formatDecimal(v1)}:\n• Bán kính R = ∛(3V / 4π) = ${formatDecimal(R)}  (≈ ${R.toFixed(2)})\n• Diện tích mặt cầu S = ${formatDecimal(S)}`;
    }
    if (revType === "CYL_R") {
      if (v2 <= 0) return "Nhập chiều cao h > 0.";
      const R = Math.sqrt(v1 / (piVal * v2));
      return `Biết V_trụ = ${formatDecimal(v1)}, h = ${formatDecimal(v2)}:\n• Bán kính đáy R = √(V / πh) = ${formatDecimal(R)}  (≈ ${R.toFixed(2)})`;
    }
    if (revType === "CYL_H") {
      if (v2 <= 0) return "Nhập bán kính R > 0.";
      const h = v1 / (piVal * v2 * v2);
      return `Biết V_trụ = ${formatDecimal(v1)}, R = ${formatDecimal(v2)}:\n• Chiều cao h = V / (πR²) = ${formatDecimal(h)}  (≈ ${h.toFixed(2)})`;
    }
    if (v2 <= 0) return "Nhập chiều cao h > 0.";
    const R = Math.sqrt((3 * v1) / (piVal * v2));
    return `Biết V_nón = ${formatDecimal(v1)}, h = ${formatDecimal(v2)}:\n• Bán kính đáy R = √(3V / πh) = ${formatDecimal(R)}  (≈ ${R.toFixed(2)})`;
  }, [piMode, piVal, revType, revVal1, revVal2]);

  const s1Meta = SOLID_LABELS[s1Kind];
  const s2Meta = SOLID_LABELS[s2Kind];
  const areaCm2Num = parseNum(convAreaCm2);
  const unitPriceNum = parseNum(convUnitPrice);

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
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "6px" }}>
        <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#004d95" }}>
          🧱 Nâng cao Thực tế (Chóp cụt • Chỏm cầu • Khối ghép • Tính ngược)
        </span>
        <div style={{ display: "flex", gap: "4px" }}>
          <button
            type="button"
            className={`${styles.modeBtn} ${piMode === "EXACT" ? styles.modeBtnOn : ""}`}
            style={{ fontSize: "10.5px", padding: "2px 6px" }}
            onClick={() => setPiMode("EXACT")}
          >
            π chuẩn
          </button>
          <button
            type="button"
            className={`${styles.modeBtn} ${piMode === "314" ? styles.modeBtnOn : ""}`}
            style={{ fontSize: "10.5px", padding: "2px 6px" }}
            onClick={() => setPiMode("314")}
          >
            π = 3,14
          </button>
        </div>
      </div>

      <div className={styles.modeRow}>
        {(
          [
            ["COMPOSITE", "Khối ghép (V₁ ± V₂)"],
            ["FRUSTUM", "Chóp cụt đều"],
            ["CAP", "Chỏm cầu"],
            ["REVERSE", "Tính ngược & Đổi ĐV"],
          ] as Array<[ExtraTab, string]>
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

      {/* TAB 1: KHỐI GHÉP V1 +- V2 */}
      {tab === "COMPOSITE" && (
        <>
          <div className={styles.modeRow}>
            <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>Mẫu đề thi:</span>
            <button
              type="button"
              className={styles.modeBtn}
              style={{ fontSize: "10.5px", padding: "2px 6px" }}
              onClick={() => {
                setPiMode("EXACT");
                setS1Kind("FRUSTUM"); setS1P1("7.4"); setS1P2("10.4"); setS1P3("1.5");
                setOp("SUB");
                setS2Kind("CAP_RR"); setS2P1("5.8"); setS2P2("3.5");
              }}
            >
              THPT 2025 (Chóp cụt − Chỏm cầu)
            </button>
            <button
              type="button"
              className={styles.modeBtn}
              style={{ fontSize: "10.5px", padding: "2px 6px" }}
              onClick={() => {
                setPiMode("314");
                setS1Kind("CYLINDER"); setS1P1("4"); setS1P2("20");
                setOp("ADD");
                setS2Kind("HEMISPHERE"); setS2P1("4");
                setPaintPrice("210000");
              }}
            >
              TS10 2026 (Bình inox = Trụ + Nửa cầu)
            </button>
          </div>

          {/* Khối 1 */}
          <div className={styles.modeRow}>
            <strong>Khối 1:</strong>
            <select
              className={styles.modeInput}
              style={{ maxWidth: 155 }}
              value={s1Kind}
              onChange={(e) => setS1Kind(e.target.value as SolidKind)}
            >
              {(Object.keys(SOLID_LABELS) as SolidKind[]).map((k) => (
                <option key={k} value={k}>{SOLID_LABELS[k].name}</option>
              ))}
            </select>
            <span>{s1Meta.p1}:</span>
            <input className={styles.modeInput} style={{ maxWidth: 48 }} value={s1P1} onChange={(e) => setS1P1(e.target.value)} />
            {s1Meta.p2 && (
              <>
                <span>{s1Meta.p2}:</span>
                <input className={styles.modeInput} style={{ maxWidth: 48 }} value={s1P2} onChange={(e) => setS1P2(e.target.value)} />
              </>
            )}
            {s1Meta.p3 && (
              <>
                <span>{s1Meta.p3}:</span>
                <input className={styles.modeInput} style={{ maxWidth: 48 }} value={s1P3} onChange={(e) => setS1P3(e.target.value)} />
              </>
            )}
          </div>

          {/* Phép toán + Khối 2 */}
          <div className={styles.modeRow}>
            <select
              className={styles.modeInput}
              style={{ maxWidth: 108 }}
              value={op}
              onChange={(e) => setOp(e.target.value as "SUB" | "ADD")}
            >
              <option value="SUB">− Khoét bỏ</option>
              <option value="ADD">+ Ghép thêm</option>
            </select>
            <select
              className={styles.modeInput}
              style={{ maxWidth: 145 }}
              value={s2Kind}
              onChange={(e) => setS2Kind(e.target.value as SolidKind)}
            >
              {(Object.keys(SOLID_LABELS) as SolidKind[]).map((k) => (
                <option key={k} value={k}>{SOLID_LABELS[k].name}</option>
              ))}
            </select>
            <span>{s2Meta.p1}:</span>
            <input className={styles.modeInput} style={{ maxWidth: 48 }} value={s2P1} onChange={(e) => setS2P1(e.target.value)} />
            {s2Meta.p2 && (
              <>
                <span>{s2Meta.p2}:</span>
                <input className={styles.modeInput} style={{ maxWidth: 48 }} value={s2P2} onChange={(e) => setS2P2(e.target.value)} />
              </>
            )}
            {s2Meta.p3 && (
              <>
                <span>{s2Meta.p3}:</span>
                <input className={styles.modeInput} style={{ maxWidth: 48 }} value={s2P3} onChange={(e) => setS2P3(e.target.value)} />
              </>
            )}
          </div>

          {op === "ADD" && (
            <div className={styles.modeRow}>
              <span>Đơn giá sơn (đ/m²):</span>
              <input
                className={styles.modeInput}
                style={{ maxWidth: 96 }}
                value={paintPrice}
                onChange={(e) => setPaintPrice(e.target.value)}
              />
            </div>
          )}

          <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
            {compositeOut}
          </div>
        </>
      )}

      {/* TAB 2: CHÓP CỤT TỨ GIÁC ĐỀU */}
      {tab === "FRUSTUM" && (
        <>
          <div className={styles.modeRow}>
            <span>Cạnh đáy nhỏ a:</span>
            <input className={styles.modeInput} style={{ maxWidth: 58 }} value={frA} onChange={(e) => setFrA(e.target.value)} />
            <span>Đáy lớn b:</span>
            <input className={styles.modeInput} style={{ maxWidth: 58 }} value={frB} onChange={(e) => setFrB(e.target.value)} />
            <span>Cao h:</span>
            <input className={styles.modeInput} style={{ maxWidth: 58 }} value={frH} onChange={(e) => setFrH(e.target.value)} />
          </div>
          <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
            {frustumOut}
          </div>
        </>
      )}

      {/* TAB 3: CHỎM CẦU */}
      {tab === "CAP" && (
        <>
          <div className={styles.modeRow}>
            <button
              type="button"
              className={`${styles.modeBtn} ${capMode === "RR" ? styles.modeBtnOn : ""}`}
              onClick={() => setCapMode("RR")}
            >
              Biết R cầu &amp; r mặt cắt
            </button>
            <button
              type="button"
              className={`${styles.modeBtn} ${capMode === "RH" ? styles.modeBtnOn : ""}`}
              onClick={() => setCapMode("RH")}
            >
              Biết R cầu &amp; chiều cao h
            </button>
          </div>
          <div className={styles.modeRow}>
            <span>Bán kính cầu R:</span>
            <input className={styles.modeInput} style={{ maxWidth: 64 }} value={capR} onChange={(e) => setCapR(e.target.value)} />
            <span>{capMode === "RR" ? "Bán kính mặt cắt r:" : "Chiều cao chỏm h:"}</span>
            <input className={styles.modeInput} style={{ maxWidth: 64 }} value={capSecond} onChange={(e) => setCapSecond(e.target.value)} />
          </div>
          <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
            {capOut}
          </div>
        </>
      )}

      {/* TAB 4: TÍNH NGƯỢC & ĐỔI ĐƠN VỊ / CHI PHÍ */}
      {tab === "REVERSE" && (
        <>
          <div className={styles.modeRow}>
            <select
              className={styles.modeInput}
              value={revType}
              onChange={(e) => setRevType(e.target.value as typeof revType)}
            >
              <option value="SPHERE_S">Biết S mặt cầu ⇒ Tìm R</option>
              <option value="SPHERE_V">Biết V hình cầu ⇒ Tìm R</option>
              <option value="CYL_R">Biết V trụ &amp; h ⇒ Tìm R</option>
              <option value="CYL_H">Biết V trụ &amp; R ⇒ Tìm h</option>
              <option value="CONE_R">Biết V nón &amp; h ⇒ Tìm R</option>
            </select>
            <span>{revType === "SPHERE_S" ? "S =" : "V ="}</span>
            <input className={styles.modeInput} style={{ maxWidth: 72 }} value={revVal1} onChange={(e) => setRevVal1(e.target.value)} />
            {(revType === "CYL_R" || revType === "CYL_H" || revType === "CONE_R") && (
              <>
                <span>{revType === "CYL_H" ? "R =" : "h ="}</span>
                <input className={styles.modeInput} style={{ maxWidth: 56 }} value={revVal2} onChange={(e) => setRevVal2(e.target.value)} />
              </>
            )}
          </div>
          <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
            {reverseOut}
          </div>

          <div className={styles.modeRow} style={{ marginTop: "4px" }}>
            <strong>Đổi cm² → m² &amp; Giá:</strong>
            <input className={styles.modeInput} style={{ maxWidth: 70 }} value={convAreaCm2} onChange={(e) => setConvAreaCm2(e.target.value)} />
            <span>cm² ×</span>
            <input className={styles.modeInput} style={{ maxWidth: 82 }} value={convUnitPrice} onChange={(e) => setConvUnitPrice(e.target.value)} />
            <span>đ/m²</span>
          </div>
          <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
            {[
              `• ${formatDecimal(areaCm2Num)} cm² = ${formatDecimal(areaCm2Num / 100)} dm² = ${formatDecimal(areaCm2Num / 10000)} m²  (làm tròn phần trăm: ${(areaCm2Num / 10000).toFixed(2)} m²)`,
              `• Thành tiền = ${formatDecimal((areaCm2Num / 10000) * unitPriceNum)} đ  (làm tròn nghìn đồng: ${(Math.round(((areaCm2Num / 10000) * unitPriceNum) / 1000) * 1000).toLocaleString("vi-VN")} đ)`,
            ].join("\n")}
          </div>
        </>
      )}
    </div>
  );
}