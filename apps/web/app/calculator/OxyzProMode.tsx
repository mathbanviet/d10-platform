"use client";

import React, { useMemo, useState } from "react";
import styles from "./calculator.module.css";
import { evaluateExpression, formatDecimal } from "./mathEngine";

type OxyzTab = "PLANE" | "LINE" | "MIN_DIST" | "ATTACH";
type Vec3 = [number, number, number];

function parseVal(raw: string): number {
  const s = raw.trim().replace(/,/g, ".").replace(/−/g, "-");
  if (!s) return 0;
  const ev = evaluateExpression(s, "DEG", {});
  if (ev.ok && ev.value !== undefined && Number.isFinite(ev.value)) return ev.value;
  const v = Number(s);
  return Number.isFinite(v) ? v : 0;
}

const vAdd = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const vSub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const vScale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const vDot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vCross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const vLen = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
const fmtV = (v: Vec3): string => `(${formatDecimal(v[0])}; ${formatDecimal(v[1])}; ${formatDecimal(v[2])})`;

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

function approxFrac(x: number, maxDen = 500, tol = 1e-7): { p: number; q: number } | null {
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

// Tự nhận diện dạng căn thức đẹp từ bình phương v² = p/q (VD: 3√6, 3√3/5, 3√2/5)
function fmtExactDist(val: number): string {
  if (!Number.isFinite(val)) return "ERR";
  if (Math.abs(val) < 1e-9) return "0";
  const sq = val * val;
  const f = approxFrac(sq, 400, 1e-6);
  if (f && f.p > 0) {
    const prod = f.p * f.q;
    if (prod <= 1_000_000) {
      let out = 1;
      let rad = prod;
      for (let d = 2; d * d <= rad; d++) {
        while (rad % (d * d) === 0) {
          out *= d;
          rad /= d * d;
        }
      }
      const g = gcdInt(out, f.q);
      const nOut = out / g;
      const nQ = f.q / g;
      const exact =
        rad === 1
          ? nQ === 1
            ? `${nOut}`
            : `${nOut}/${nQ}`
          : nQ === 1
          ? `${nOut === 1 ? "" : nOut}√${rad}`
          : `${nOut === 1 ? "" : nOut}√${rad}/${nQ}`;
      return `${exact}  (≈ ${formatDecimal(val)} | 2 chữ số: ${val.toFixed(2)})`;
    }
  }
  return `${formatDecimal(val)}  (2 chữ số: ${val.toFixed(2)})`;
}

// Rút gọn bộ 3 hệ số nguyên (hoặc hữu tỉ) cho VTPT / VTCP
function simplifyVec3(v: Vec3): Vec3 {
  const f0 = approxFrac(v[0], 100);
  const f1 = approxFrac(v[1], 100);
  const f2 = approxFrac(v[2], 100);
  if (f0 && f1 && f2) {
    const lcm12 = (f0.q / gcdInt(f0.q, f1.q)) * f1.q;
    const lcmAll = (lcm12 / gcdInt(lcm12, f2.q)) * f2.q;
    let i0 = Math.round((f0.p * lcmAll) / f0.q);
    let i1 = Math.round((f1.p * lcmAll) / f1.q);
    let i2 = Math.round((f2.p * lcmAll) / f2.q);
    const g = gcdInt(gcdInt(i0, i1), i2);
    if (g > 1) {
      i0 /= g;
      i1 /= g;
      i2 /= g;
    }
    const firstNonZero = i0 !== 0 ? i0 : i1 !== 0 ? i1 : i2;
    if (firstNonZero < 0) {
      i0 = -i0;
      i1 = -i1;
      i2 = -i2;
    }
    return [i0, i1, i2];
  }
  return v;
}

function fmtPlaneEq(n: Vec3, D: number): string {
  const vars = ["x", "y", "z"];
  const parts: string[] = [];
  for (let i = 0; i < 3; i++) {
    const c = n[i]!;
    if (Math.abs(c) < 1e-10) continue;
    const absC = Math.abs(c);
    const sign = c < 0 ? (parts.length === 0 ? "−" : " − ") : parts.length === 0 ? "" : " + ";
    const coef = Math.abs(absC - 1) < 1e-10 ? "" : formatDecimal(absC);
    parts.push(`${sign}${coef}${vars[i]}`);
  }
  if (Math.abs(D) > 1e-10) {
    const absD = formatDecimal(Math.abs(D));
    parts.push(D < 0 ? ` − ${absD}` : parts.length === 0 ? absD : ` + ${absD}`);
  }
  return `${parts.join("") || "0"} = 0`;
}

function fmtParamLine(M: Vec3, u: Vec3): string {
  const fmtCoord = (m: number, k: number, name: string) => {
    const mStr = formatDecimal(m);
    if (Math.abs(k) < 1e-10) return `${name} = ${mStr}`;
    const absK = Math.abs(k);
    const kStr = Math.abs(absK - 1) < 1e-10 ? "t" : `${formatDecimal(absK)}t`;
    if (Math.abs(m) < 1e-10) return `${name} = ${k < 0 ? `−${kStr}` : kStr}`;
    return `${name} = ${mStr} ${k < 0 ? "−" : "+"} ${kStr}`;
  };
  return `{ ${fmtCoord(M[0], u[0], "x")} ;  ${fmtCoord(M[1], u[1], "y")} ;  ${fmtCoord(M[2], u[2], "z")} }  (t ∈ ℝ)`;
}

function fmtCanonLine(M: Vec3, u: Vec3): string {
  if (Math.abs(u[0]) < 1e-10 || Math.abs(u[1]) < 1e-10 || Math.abs(u[2]) < 1e-10) {
    return "(Có thành phần VTCP bằng 0 nên dùng dạng tham số).";
  }
  const part = (v: string, m: number, k: number) => {
    const top = Math.abs(m) < 1e-10 ? v : m > 0 ? `(${v} − ${formatDecimal(m)})` : `(${v} + ${formatDecimal(-m)})`;
    return `${top}/${formatDecimal(k)}`;
  };
  return `${part("x", M[0], u[0])} = ${part("y", M[1], u[1])} = ${part("z", M[2], u[2])}`;
}

function distTwoLines(A1: Vec3, u1: Vec3, A2: Vec3, u2: Vec3): { relation: string; dist: number } {
  const cross = vCross(u1, u2);
  const lenCross = vLen(cross);
  const a12 = vSub(A2, A1);
  if (lenCross < 1e-9) {
    const l1 = vLen(u1);
    const d = l1 > 1e-9 ? vLen(vCross(a12, u1)) / l1 : vLen(a12);
    return {
      relation: d < 1e-7 ? "Hai đường thẳng TRÙNG NHAU" : "Hai đường thẳng SONG SONG",
      dist: d,
    };
  }
  const mixed = Math.abs(vDot(cross, a12));
  const d = mixed / lenCross;
  return {
    relation: d < 1e-7 ? "Hai đường thẳng CẮT NHAU" : "Hai đường thẳng CHÉO NHAU",
    dist: d,
  };
}

export default function OxyzProMode() {
  const [tab, setTab] = useState<OxyzTab>("PLANE");

  // --- TAB 1: MẶT PHẲNG (P) & d(Q, (P)), HÌNH CHIẾU H ---
  const [planeMode, setPlaneMode] = useState<"3PTS" | "PT_N">("3PTS");
  // Mặc định THPT 2026 P3 C1: M(6;0;6), E(6;3;0), D(0;0;0), điểm cần tính P(0;6;6)
  const [pA, setPA] = useState(["6", "0", "6"]);
  const [pB, setPB] = useState(["6", "3", "0"]);
  const [pC, setPC] = useState(["0", "0", "0"]);
  const [pNorm, setPNorm] = useState(["3", "2", "-1"]);
  const [pQuery, setPQuery] = useState(["0", "6", "6"]);

  // --- TAB 2: ĐƯỜNG THẲNG, 3 GÓC CHỈ PHƯƠNG & 2 ĐƯỜNG THẲNG CHÉO NHAU ---
  const [lineSub, setLineSub] = useState<"SKEW" | "ANGLES">("SKEW");
  // Đường thẳng 1 qua A1, B1 và đường thẳng 2 qua A2, B2 (Mặc định THPT 2025 P3 C4: AC & SD)
  const [l1A, setL1A] = useState(["-1", "0", "0"]);
  const [l1B, setL1B] = useState(["1", "0", "0"]);
  const [l2A, setL2A] = useState(["0", "sqrt(3)/3", "sqrt(3)"]);
  const [l2B, setL2B] = useState(["0", "-sqrt(3)", "0"]);
  // Chuyển động theo 3 góc chỉ phương (THPT 2025 P2 C3)
  const [angA, setAngA] = useState(["5", "5", "0"]);
  const [angDeg, setAngDeg] = useState(["60", "60", "45"]);
  const [moveDist, setMoveDist] = useState("1525");

  // --- TAB 3: CỰC TRỊ KHOẢNG CÁCH TRÊN ĐOẠN / ĐƯỜNG THẲNG (UAV & VÀNH ĐAI TRÒN) ---
  // Mặc định THPT 2026 P2 C4: M(5;10;4) -> N(14;-2;4), vòng tròn tâm O(0;0;0), R=7 trong (Oxy), tỉ lệ 10m
  const [uavM, setUavM] = useState(["5", "10", "4"]);
  const [uavN, setUavN] = useState(["14", "-2", "4"]);
  const [ringCenter, setRingCenter] = useState(["0", "0", "0"]);
  const [ringR, setRingR] = useState("7");
  const [unitScale, setUnitScale] = useState("10");
  const [targetType, setTargetType] = useState<"RING_OXY" | "SPHERE_PT">("RING_OXY");

  // --- TAB 4: GẮN HỆ TRỤC NHANH (LẬP PHƯƠNG / CHÓP ĐÁY VUÔNG / CHÓP ĐÁY THOI) ---
  const [attachKind, setAttachKind] = useState<"CUBE_MED" | "PYR_RHOMBUS" | "PYR_SQUARE">("PYR_RHOMBUS");
  const [cubeA, setCubeA] = useState("6");
  const [pyrSide, setPyrSide] = useState("2");
  const [pyrSH, setPyrSH] = useState("sqrt(3)");
  const [rhombAngle, setRhombAngle] = useState("60");

  // 1. Tính toán Tab Mặt phẳng
  const planeOut = useMemo(() => {
    const A: Vec3 = [parseVal(pA[0]!), parseVal(pA[1]!), parseVal(pA[2]!)];
    const Q: Vec3 = [parseVal(pQuery[0]!), parseVal(pQuery[1]!), parseVal(pQuery[2]!)];
    let nRaw: Vec3;

    if (planeMode === "3PTS") {
      const B: Vec3 = [parseVal(pB[0]!), parseVal(pB[1]!), parseVal(pB[2]!)];
      const C: Vec3 = [parseVal(pC[0]!), parseVal(pC[1]!), parseVal(pC[2]!)];
      nRaw = vCross(vSub(B, A), vSub(C, A));
      if (vLen(nRaw) < 1e-10) return "Ba điểm đã nhập thẳng hàng — không xác định được mặt phẳng duy nhất.";
    } else {
      nRaw = [parseVal(pNorm[0]!), parseVal(pNorm[1]!), parseVal(pNorm[2]!)];
      if (vLen(nRaw) < 1e-10) return "Vectơ pháp tuyến n phải khác vectơ-không.";
    }

    const n = simplifyVec3(nRaw);
    const D = -vDot(n, A);
    const nLen = vLen(n);
    const signedVal = vDot(n, Q) + D;
    const dist = Math.abs(signedVal) / nLen;

    // Hình chiếu vuông góc H của Q lên (P) và điểm đối xứng Q'
    const tProj = -signedVal / (nLen * nLen);
    const H = vAdd(Q, vScale(n, tProj));
    const Qsym = vAdd(Q, vScale(n, 2 * tProj));

    return [
      `• VTPT tối giản: n = ${fmtV(n)}`,
      `• Phương trình mặt phẳng (P): ${fmtPlaneEq(n, D)}`,
      "",
      `Với điểm cần xét P₀${fmtV(Q)}:`,
      `• Khoảng cách d(P₀, (P)) = ${fmtExactDist(dist)}`,
      `• Hình chiếu vuông góc lên (P): H${fmtV(H)}`,
      `• Điểm đối xứng qua (P): P'${fmtV(Qsym)}`,
    ].join("\n");
  }, [pA, pB, pC, pNorm, pQuery, planeMode]);

  // 2. Tính toán Tab Đường thẳng & 2 đường thẳng chéo nhau
  const lineOut = useMemo(() => {
    if (lineSub === "SKEW") {
      const A1: Vec3 = [parseVal(l1A[0]!), parseVal(l1A[1]!), parseVal(l1A[2]!)];
      const B1: Vec3 = [parseVal(l1B[0]!), parseVal(l1B[1]!), parseVal(l1B[2]!)];
      const A2: Vec3 = [parseVal(l2A[0]!), parseVal(l2A[1]!), parseVal(l2A[2]!)];
      const B2: Vec3 = [parseVal(l2B[0]!), parseVal(l2B[1]!), parseVal(l2B[2]!)];
      const u1 = simplifyVec3(vSub(B1, A1));
      const u2 = simplifyVec3(vSub(B2, A2));
      if (vLen(u1) < 1e-10 || vLen(u2) < 1e-10) return "Hai điểm tạo thành mỗi đường thẳng phải phân biệt.";

      const { relation, dist } = distTwoLines(A1, u1, A2, u2);
      const cosAng = Math.min(1, Math.abs(vDot(u1, u2)) / (vLen(u1) * vLen(u2)));
      const angDegVal = (Math.acos(cosAng) * 180) / Math.PI;

      // Hình chiếu của A2 lên đường thẳng 1
      const tProj = vDot(vSub(A2, A1), u1) / vDot(u1, u1);
      const H1 = vAdd(A1, vScale(u1, tProj));
      const dA2L1 = vLen(vSub(A2, H1));

      return [
        `• Δ₁ qua ${fmtV(A1)}, VTCP u₁ = ${fmtV(u1)}`,
        `  Tham số: ${fmtParamLine(A1, u1)}`,
        `• Δ₂ qua ${fmtV(A2)}, VTCP u₂ = ${fmtV(u2)}`,
        `  Tham số: ${fmtParamLine(A2, u2)}`,
        "",
        `⇒ Vị trí tương đối: ${relation}`,
        `⇒ Khoảng cách d(Δ₁, Δ₂) = ${fmtExactDist(dist)}`,
        `⇒ Góc giữa hai đường thẳng: ∠(Δ₁, Δ₂) ≈ ${formatDecimal(angDegVal)}°`,
        `⇒ Khoảng cách d(A₂, Δ₁) = ${fmtExactDist(dA2L1)}  (hình chiếu H${fmtV(H1)})`,
      ].join("\n");
    }

    // Chế độ 3 góc chỉ phương (THPT 2025 P2 C3)
    const A: Vec3 = [parseVal(angA[0]!), parseVal(angA[1]!), parseVal(angA[2]!)];
    const al = (parseVal(angDeg[0]!) * Math.PI) / 180;
    const be = (parseVal(angDeg[1]!) * Math.PI) / 180;
    const ga = (parseVal(angDeg[2]!) * Math.PI) / 180;
    const u: Vec3 = [Math.cos(al), Math.cos(be), Math.cos(ga)];
    const uNorm = vLen(u);
    const s = parseVal(moveDist);
    const B = vAdd(A, vScale(u, s));

    // Tìm tỉ lệ VTCP gọn theo thành phần nhỏ nhất khác 0
    const nonZeros = u.map(Math.abs).filter((v) => v > 1e-6);
    const minNZ = nonZeros.length > 0 ? Math.min(...nonZeros) : 1;
    const uRatio: Vec3 = [u[0] / minNZ, u[1] / minNZ, u[2] / minNZ];

    return [
      `• Vectơ đơn vị hướng chuyển động u = (cos α; cos β; cos γ):`,
      `  u = ${fmtV(u)}   (|u| = ${formatDecimal(uNorm)}${Math.abs(uNorm - 1) > 1e-3 ? " — Lưu ý: cos²α + cos²β + cos²γ ≠ 1!" : " = 1 ✓"})`,
      `• VTCP tỉ lệ gọn: (${formatDecimal(uRatio[0])}; ${formatDecimal(uRatio[1])}; ${formatDecimal(uRatio[2])})`,
      `• PT chính tắc AB: ${fmtCanonLine(A, uRatio)}`,
      `• PT tham số AB: ${fmtParamLine(A, u)}`,
      "",
      `Sau khi đi quãng đường s = ${formatDecimal(s)} từ A${fmtV(A)} theo hướng u:`,
      `⇒ Tọa độ đích B = A + s·u = ${fmtV(B)}`,
    ].join("\n");
  }, [angA, angDeg, l1A, l1B, l2A, l2B, lineSub, moveDist]);

  // 3. Tính toán Tab Cực trị khoảng cách trên đoạn MN (UAV & Vành đai tròn / Mặt cầu)
  const minDistOut = useMemo(() => {
    const M: Vec3 = [parseVal(uavM[0]!), parseVal(uavM[1]!), parseVal(uavM[2]!)];
    const N: Vec3 = [parseVal(uavN[0]!), parseVal(uavN[1]!), parseVal(uavN[2]!)];
    const C: Vec3 = [parseVal(ringCenter[0]!), parseVal(ringCenter[1]!), parseVal(ringCenter[2]!)];
    const R = Math.max(0, parseVal(ringR));
    const scale = Math.max(1e-9, parseVal(unitScale));
    const MN = vSub(N, M);
    if (vLen(MN) < 1e-10) return "Hai điểm M và N phải phân biệt.";

    const uSimple = simplifyVec3(MN);

    // Hàm khoảng cách từ điểm Q(s) = M + s*MN đến đối tượng mục tiêu
    const distAt = (s: number): number => {
      const Q = vAdd(M, vScale(MN, s));
      if (targetType === "RING_OXY") {
        // Đường tròn tâm C(cx, cy, cz) bán kính R nằm trong mặt phẳng z = cz
        const rPlanar = Math.hypot(Q[0] - C[0], Q[1] - C[1]);
        const dr = Math.abs(rPlanar - R);
        const dz = Q[2] - C[2];
        return Math.hypot(dr, dz);
      }
      // Điểm hoặc mặt cầu tâm C bán kính R
      return Math.abs(vLen(vSub(Q, C)) - R);
    };

    // Quét thô 400 điểm trên đoạn [0; 1] rồi tinh chỉnh Golden Section
    let bestS = 0;
    let bestD = distAt(0);
    for (let i = 1; i <= 400; i++) {
      const s = i / 400;
      const d = distAt(s);
      if (d < bestD) {
        bestD = d;
        bestS = s;
      }
    }

    let lo = Math.max(0, bestS - 1 / 200);
    let hi = Math.min(1, bestS + 1 / 200);
    const phi = (Math.sqrt(5) - 1) / 2;
    for (let iter = 0; iter < 50; iter++) {
      const m1 = hi - phi * (hi - lo);
      const m2 = lo + phi * (hi - lo);
      if (distAt(m1) < distAt(m2)) hi = m2;
      else lo = m1;
    }
    const optS = (lo + hi) / 2;
    const optD = distAt(optS);
    const optQ = vAdd(M, vScale(MN, optS));

    return [
      `• Vectơ MN = ${fmtV(MN)}  |  VTCP rút gọn u = ${fmtV(uSimple)}`,
      `• PT tham số MN: ${fmtParamLine(M, uSimple)}`,
      "",
      targetType === "RING_OXY"
        ? `Khoảng cách ngắn nhất từ đoạn MN đến đường tròn tâm C${fmtV(C)}, R = ${formatDecimal(R)} (trong mp z = ${formatDecimal(C[2])}):`
        : `Khoảng cách ngắn nhất từ đoạn MN đến ${R > 0 ? `mặt cầu tâm C${fmtV(C)}, R = ${formatDecimal(R)}` : `điểm C${fmtV(C)}`}:`,
      `⇒ Vị trí đạt GTNN: Q${fmtV(optQ)}  (tỉ lệ MQ/MN = ${formatDecimal(optS)})`,
      `⇒ Khoảng cách ngắn nhất (theo đơn vị hệ trục): d_min = ${fmtExactDist(optD)}`,
      `⇒ Đổi ra thực tế (× ${formatDecimal(scale)}): d_min = ${formatDecimal(optD * scale)}`,
    ].join("\n");
  }, [ringCenter, ringR, targetType, uavM, uavN, unitScale]);

  // 4. Tính toán Tab Gắn hệ trục nhanh cho Hình học không gian 12
  const attachOut = useMemo(() => {
    if (attachKind === "CUBE_MED") {
      const a = parseVal(cubeA);
      if (a <= 0) return "Cạnh hình lập phương a phải dương.";
      const D: Vec3 = [0, 0, 0];
      const M: Vec3 = [a, 0, a];
      const E: Vec3 = [a, a / 2, 0];
      const P: Vec3 = [0, a, a];
      const n = simplifyVec3(vCross(vSub(M, D), vSub(E, D)));
      const dVal = Math.abs(vDot(n, P)) / vLen(n);
      return [
        `Hình lập phương ABCD.MNPQ cạnh a = ${formatDecimal(a)} (gắn D(0;0;0), DA≡Ox, DC≡Oy, DQ≡Oz):`,
        `• D(0; 0; 0), A(${formatDecimal(a)}; 0; 0), B(${formatDecimal(a)}; ${formatDecimal(a)}; 0), C(0; ${formatDecimal(a)}; 0)`,
        `• M${fmtV(M)}, P${fmtV(P)}, Trung điểm AB là E${fmtV(E)}`,
        `• Phương trình mp(MED): ${fmtPlaneEq(n, 0)}  (VTPT n = ${fmtV(n)})`,
        `⇒ Khoảng cách d(P, (MED)) = ${fmtExactDist(dVal)}`,
      ].join("\n");
    }

    if (attachKind === "PYR_RHOMBUS") {
      const a = parseVal(pyrSide);
      const sh = parseVal(pyrSH);
      const deg = parseVal(rhombAngle);
      if (a <= 0 || sh <= 0 || deg <= 0 || deg >= 180) {
        return "Nhập cạnh đáy a > 0, chiều cao SH > 0 và góc hình thoi ∈ (0°; 180°).";
      }
      const halfRad = ((deg / 2) * Math.PI) / 180;
      const oa = a * Math.sin(halfRad);
      const ob = a * Math.cos(halfRad);
      const A: Vec3 = [-oa, 0, 0];
      const C: Vec3 = [oa, 0, 0];
      const B: Vec3 = [0, ob, 0];
      const D: Vec3 = [0, -ob, 0];
      const H: Vec3 = [0, ob / 3, 0]; // Trọng tâm ΔABC
      const S: Vec3 = [0, ob / 3, sh];
      const { dist } = distTwoLines(A, vSub(C, A), S, vSub(D, S));
      const vol = ((1 / 3) * (2 * oa * ob) * sh);
      return [
        `Hình chóp S.ABCD đáy hình thoi cạnh a = ${formatDecimal(a)}, ∠ABC = ${formatDecimal(deg)}°, H là trọng tâm ΔABC, SH = ${formatDecimal(sh)}:`,
        `• Gắn O = AC ∩ BD là gốc (0;0;0), AC ≡ Ox, BD ≡ Oy:`,
        `• A${fmtV(A)}, C${fmtV(C)}, B${fmtV(B)}, D${fmtV(D)}`,
        `• H${fmtV(H)}  ⇒  S${fmtV(S)}`,
        `⇒ Khoảng cách hai đường chéo nhau d(AC, SD) = ${fmtExactDist(dist)}`,
        `⇒ Thể tích khối chóp V(S.ABCD) = ${fmtExactDist(vol)}`,
      ].join("\n");
    }

    // PYR_SQUARE: Đáy hình vuông cạnh a, H là trọng tâm ΔABC, chiều cao SH
    const a = parseVal(pyrSide);
    const sh = parseVal(pyrSH);
    if (a <= 0 || sh <= 0) return "Nhập cạnh hình vuông a > 0 và chiều cao SH > 0.";
    const A: Vec3 = [0, 0, 0];
    const B: Vec3 = [a, 0, 0];
    const C: Vec3 = [a, a, 0];
    const D: Vec3 = [0, a, 0];
    const H: Vec3 = [(2 * a) / 3, a / 3, 0];
    const S: Vec3 = [(2 * a) / 3, a / 3, sh];
    const { dist } = distTwoLines(A, vSub(C, A), S, vSub(D, S));
    const vol = (a * a * sh) / 3;
    return [
      `Hình chóp S.ABCD đáy hình vuông cạnh a = ${formatDecimal(a)}, H là trọng tâm ΔABC, SH = ${formatDecimal(sh)}:`,
      `• Gắn A(0;0;0), AB ≡ Ox, AD ≡ Oy:`,
      `• B${fmtV(B)}, C${fmtV(C)}, D${fmtV(D)}`,
      `• H${fmtV(H)}  ⇒  S${fmtV(S)}`,
      `⇒ Khoảng cách hai đường chéo nhau d(AC, SD) = ${fmtExactDist(dist)}`,
      `⇒ Thể tích khối chóp V(S.ABCD) = ${fmtExactDist(vol)}`,
    ].join("\n");
  }, [attachKind, cubeA, pyrSH, pyrSide, rhombAngle]);

  const renderVecInputs = (
    label: string,
    arr: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>
  ) => (
    <div className={styles.modeRow}>
      <span style={{ minWidth: 52, fontWeight: 700 }}>{label}</span>
      {["x", "y", "z"].map((axis, idx) => (
        <input
          key={axis}
          className={styles.modeInput}
          style={{ maxWidth: 74 }}
          placeholder={axis}
          value={arr[idx] ?? "0"}
          onChange={(e) => {
            const next = [...arr];
            next[idx] = e.target.value;
            setter(next);
          }}
        />
      ))}
    </div>
  );

  return (
    <section className={styles.workspaceCard}>
      <div className={styles.wsBody}>
        <div className={styles.wsTitle}>
          Hình học Giải tích Oxyz Pro (Mặt phẳng • Đường chéo nhau • Cực trị UAV • Tọa độ hóa)
        </div>

        <div className={styles.modeRow}>
          {(
            [
              ["PLANE", "Mặt phẳng & d(P₀,(P))"],
              ["LINE", "Đường thẳng & 2 đt chéo nhau"],
              ["MIN_DIST", "Cực trị khoảng cách (UAV)"],
              ["ATTACH", "Tọa độ hóa Chóp/Lập phương"],
            ] as Array<[OxyzTab, string]>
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

        {/* TAB 1: MẶT PHẲNG */}
        {tab === "PLANE" && (
          <>
            <div className={styles.modeRow}>
              <button
                type="button"
                className={`${styles.modeBtn} ${planeMode === "3PTS" ? styles.modeBtnOn : ""}`}
                onClick={() => setPlaneMode("3PTS")}
              >
                Qua 3 điểm M, E, D
              </button>
              <button
                type="button"
                className={`${styles.modeBtn} ${planeMode === "PT_N" ? styles.modeBtnOn : ""}`}
                onClick={() => setPlaneMode("PT_N")}
              >
                Qua 1 điểm &amp; VTPT n
              </button>
              <button
                type="button"
                className={styles.modeBtn}
                style={{ fontSize: "10.5px", padding: "2px 6px" }}
                onClick={() => {
                  setPlaneMode("3PTS");
                  setPA(["6", "0", "6"]);
                  setPB(["6", "3", "0"]);
                  setPC(["0", "0", "0"]);
                  setPQuery(["0", "6", "6"]);
                }}
              >
                Mẫu THPT 2026: d(P,(MED))
              </button>
            </div>
            {renderVecInputs("Điểm M:", pA, setPA)}
            {planeMode === "3PTS" ? (
              <>
                {renderVecInputs("Điểm E:", pB, setPB)}
                {renderVecInputs("Điểm D:", pC, setPC)}
              </>
            ) : (
              renderVecInputs("VTPT n:", pNorm, setPNorm)
            )}
            {renderVecInputs("Điểm P₀:", pQuery, setPQuery)}
            <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
              {planeOut}
            </div>
          </>
        )}

        {/* TAB 2: ĐƯỜNG THẲNG & 2 ĐƯỜNG CHÉO NHAU */}
        {tab === "LINE" && (
          <>
            <div className={styles.modeRow}>
              <button
                type="button"
                className={`${styles.modeBtn} ${lineSub === "SKEW" ? styles.modeBtnOn : ""}`}
                onClick={() => setLineSub("SKEW")}
              >
                Khoảng cách 2 đt chéo nhau
              </button>
              <button
                type="button"
                className={`${styles.modeBtn} ${lineSub === "ANGLES" ? styles.modeBtnOn : ""}`}
                onClick={() => setLineSub("ANGLES")}
              >
                Đường thẳng theo 3 góc (α, β, γ)
              </button>
            </div>

            {lineSub === "SKEW" ? (
              <>
                <div className={styles.modeRow}>
                  <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>Mẫu:</span>
                  <button
                    type="button"
                    className={styles.modeBtn}
                    style={{ fontSize: "10.5px", padding: "2px 6px" }}
                    onClick={() => {
                      setL1A(["-1", "0", "0"]);
                      setL1B(["1", "0", "0"]);
                      setL2A(["0", "sqrt(3)/3", "sqrt(3)"]);
                      setL2B(["0", "-sqrt(3)", "0"]);
                    }}
                  >
                    THPT 2025 (0101): d(AC, SD)
                  </button>
                  <button
                    type="button"
                    className={styles.modeBtn}
                    style={{ fontSize: "10.5px", padding: "2px 6px" }}
                    onClick={() => {
                      setL1A(["0", "0", "0"]);
                      setL1B(["2", "2", "0"]);
                      setL2A(["4/3", "2/3", "sqrt(2)"]);
                      setL2B(["0", "2", "0"]);
                    }}
                  >
                    THPT 2025 (0102): d(AC, SD)
                  </button>
                </div>
                {renderVecInputs("Δ₁ qua A₁:", l1A, setL1A)}
                {renderVecInputs("và B₁:", l1B, setL1B)}
                {renderVecInputs("Δ₂ qua A₂:", l2A, setL2A)}
                {renderVecInputs("và B₂:", l2B, setL2B)}
              </>
            ) : (
              <>
                <div className={styles.modeRow}>
                  <button
                    type="button"
                    className={styles.modeBtn}
                    style={{ fontSize: "10.5px", padding: "2px 6px" }}
                    onClick={() => {
                      setAngA(["5", "5", "0"]);
                      setAngDeg(["60", "60", "45"]);
                      setMoveDist("1525");
                    }}
                  >
                    Mẫu THPT 2025 (0101): A(5;5;0), s=1525
                  </button>
                </div>
                {renderVecInputs("Điểm A:", angA, setAngA)}
                {renderVecInputs("Góc (°):", angDeg, setAngDeg)}
                <div className={styles.modeRow}>
                  <span>Quãng đường s =</span>
                  <input
                    className={styles.modeInput}
                    style={{ maxWidth: 96 }}
                    value={moveDist}
                    onChange={(e) => setMoveDist(e.target.value)}
                  />
                </div>
              </>
            )}

            <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
              {lineOut}
            </div>
          </>
        )}

        {/* TAB 3: CỰC TRỊ KHOẢNG CÁCH (UAV & VÀNH ĐAI TRÒN / MẶT CẦU) */}
        {tab === "MIN_DIST" && (
          <>
            <div className={styles.modeRow}>
              <button
                type="button"
                className={`${styles.modeBtn} ${targetType === "RING_OXY" ? styles.modeBtnOn : ""}`}
                onClick={() => setTargetType("RING_OXY")}
              >
                Đến đường tròn (mp z = z_C)
              </button>
              <button
                type="button"
                className={`${styles.modeBtn} ${targetType === "SPHERE_PT" ? styles.modeBtnOn : ""}`}
                onClick={() => setTargetType("SPHERE_PT")}
              >
                Đến điểm / mặt cầu tâm C
              </button>
              <button
                type="button"
                className={styles.modeBtn}
                style={{ fontSize: "10.5px", padding: "2px 6px" }}
                onClick={() => {
                  setTargetType("RING_OXY");
                  setUavM(["5", "10", "4"]);
                  setUavN(["14", "-2", "4"]);
                  setRingCenter(["0", "0", "0"]);
                  setRingR("7");
                  setUnitScale("10");
                }}
              >
                Mẫu THPT 2026: UAV &amp; Vành đai
              </button>
            </div>
            {renderVecInputs("Điểm M:", uavM, setUavM)}
            {renderVecInputs("Điểm N:", uavN, setUavN)}
            {renderVecInputs("Tâm C:", ringCenter, setRingCenter)}
            <div className={styles.modeRow}>
              <span>Bán kính R =</span>
              <input className={styles.modeInput} style={{ maxWidth: 66 }} value={ringR} onChange={(e) => setRingR(e.target.value)} />
              <span>1 đơn vị =</span>
              <input className={styles.modeInput} style={{ maxWidth: 66 }} value={unitScale} onChange={(e) => setUnitScale(e.target.value)} />
              <span>(m / km thực tế)</span>
            </div>
            <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
              {minDistOut}
            </div>
          </>
        )}

        {/* TAB 4: TỌA ĐỘ HÓA NHANH LẬP PHƯƠNG / CHÓP */}
        {tab === "ATTACH" && (
          <>
            <div className={styles.modeRow}>
              <button
                type="button"
                className={`${styles.modeBtn} ${attachKind === "PYR_RHOMBUS" ? styles.modeBtnOn : ""}`}
                onClick={() => {
                  setAttachKind("PYR_RHOMBUS");
                  setPyrSide("2");
                  setPyrSH("sqrt(3)");
                  setRhombAngle("60");
                }}
              >
                Chóp đáy thoi (THPT 2025)
              </button>
              <button
                type="button"
                className={`${styles.modeBtn} ${attachKind === "PYR_SQUARE" ? styles.modeBtnOn : ""}`}
                onClick={() => {
                  setAttachKind("PYR_SQUARE");
                  setPyrSide("2");
                  setPyrSH("sqrt(2)");
                }}
              >
                Chóp đáy vuông (THPT 2025)
              </button>
              <button
                type="button"
                className={`${styles.modeBtn} ${attachKind === "CUBE_MED" ? styles.modeBtnOn : ""}`}
                onClick={() => {
                  setAttachKind("CUBE_MED");
                  setCubeA("6");
                }}
              >
                Lập phương d(P,(MED)) (2026)
              </button>
            </div>

            {attachKind === "CUBE_MED" ? (
              <div className={styles.modeRow}>
                <span>Cạnh hình lập phương a =</span>
                <input className={styles.modeInput} style={{ maxWidth: 72 }} value={cubeA} onChange={(e) => setCubeA(e.target.value)} />
              </div>
            ) : (
              <div className={styles.modeRow}>
                <span>Cạnh đáy a =</span>
                <input className={styles.modeInput} style={{ maxWidth: 66 }} value={pyrSide} onChange={(e) => setPyrSide(e.target.value)} />
                <span>Chiều cao SH =</span>
                <input className={styles.modeInput} style={{ maxWidth: 78 }} value={pyrSH} onChange={(e) => setPyrSH(e.target.value)} />
                {attachKind === "PYR_RHOMBUS" && (
                  <>
                    <span>Góc ∠ABC (°) =</span>
                    <input className={styles.modeInput} style={{ maxWidth: 56 }} value={rhombAngle} onChange={(e) => setRhombAngle(e.target.value)} />
                  </>
                )}
              </div>
            )}

            <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
              {attachOut}
            </div>
          </>
        )}
      </div>
    </section>
  );
}