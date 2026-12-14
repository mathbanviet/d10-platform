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
  solvePolynomialInequality,
  solveTrigEquation,
} from "./mathEngine";
import {
  ConicCanvas,
  Edge3D,
  Geo2DCanvas,
  Geo3DCanvas,
  Ineq2DCanvas,
} from "./GeometrySuite";
import GraphCanvas from "./GraphCanvas";
import ScienceModes, { ExtraMode } from "./ScienceModes";
import MensurationModes, { Feature25_26Mode } from "./MensurationModes";
import CasAlgebraMode from "./CasAlgebraMode";
import FunctionSurvey3DMode from "./FunctionSurvey3DMode";
import CalculusAppMode from "./CalculusAppMode";
import OxyzProMode from "./OxyzProMode";
import SeqExpMode from "./SeqExpMode";
import {
  computeVieteQuadratic,
  formatHighPolyAnalysis,
  formatHighPolyReport,
  solveHighDegreePoly,
} from "./polyCasEngine";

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
  | ExtraMode
  | Feature25_26Mode
  | "CAS"
  | "SURVEY3D"
  | "CALC_APP"
  | "OXYZ_PRO"
  | "SEQ_EXP";

type MatVal = { kind: "SCALAR"; s: number } | { kind: "MAT"; m: number[][] };
type MatTok =
  | { type: "NUM"; val: number }
  | { type: "ID"; name: string }
  | { type: "OP"; op: string }
  | { type: "LP" }
  | { type: "RP" };

function matIdentity(n: number): number[][] {
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => (r === c ? 1 : 0))
  );
}

function matScale(M: number[][], k: number): number[][] {
  return M.map((row) => row.map((v) => v * k));
}

function matPow(M: number[][], exp: number): number[][] {
  if (!Number.isInteger(exp)) throw new Error("Số mũ của ma trận phải là số nguyên.");
  if (exp === 0) return matIdentity(M.length);
  let base = M;
  if (exp < 0) {
    const inv = matInverse(M);
    if (!inv) throw new Error("det = 0 ⇒ Không tồn tại ma trận nghịch đảo.");
    base = inv;
  }
  let res = matIdentity(M.length);
  let k = Math.abs(exp);
  while (k > 0) {
    if (k & 1) res = matMul(res, base);
    base = matMul(base, base);
    k >>= 1;
  }
  return res;
}

function evaluateMatrixExpr(raw: string, A: number[][], B: number[][]): MatVal {
  const s = raw
    .replace(/\s+/g, "")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/⁻¹/g, "^(-1)")
    .replace(/ᵀ/g, "^T");

  if (!s) throw new Error("Nhập biểu thức ma trận (VD: 2A - 3B).");

  const rawToks: MatTok[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s.charAt(i);
    if (/[0-9.]/.test(ch)) {
      let num = "";
      while (i < s.length && /[0-9.]/.test(s.charAt(i))) num += s.charAt(i++);
      const v = Number(num);
      if (!Number.isFinite(v)) throw new Error(`Số không hợp lệ: ${num}`);
      rawToks.push({ type: "NUM", val: v });
    } else if (/[a-zA-Z]/.test(ch)) {
      let word = "";
      while (i < s.length && /[a-zA-Z]/.test(s.charAt(i))) word += s.charAt(i++);
      const low = word.toLowerCase();
      if (low === "det" || low === "inv" || low === "trans" || low === "matran") {
        rawToks.push({ type: "ID", name: low });
      } else if (low === "t") {
        rawToks.push({ type: "ID", name: "T" });
      } else if (/^[abi]+$/.test(low)) {
        for (const c of word) rawToks.push({ type: "ID", name: c.toUpperCase() });
      } else {
        throw new Error(`Không nhận diện: ${word}`);
      }
    } else if ("+-*/^".includes(ch)) {
      rawToks.push({ type: "OP", op: ch });
      i++;
    } else if (ch === "(") {
      rawToks.push({ type: "LP" });
      i++;
    } else if (ch === ")") {
      rawToks.push({ type: "RP" });
      i++;
    } else {
      throw new Error(`Ký tự không hợp lệ: ${ch}`);
    }
  }

  // Tự chèn dấu nhân ngầm: 2A, 3B, AB, 2(A-B), (A+B)(A-B)
  const toks: MatTok[] = [];
  for (const curr of rawToks) {
    const prev = toks[toks.length - 1];
    const prevIsVal =
      prev &&
      (prev.type === "NUM" ||
        prev.type === "RP" ||
        (prev.type === "ID" && (prev.name === "A" || prev.name === "B" || prev.name === "I")));
    const currIsVal = curr.type === "LP" || curr.type === "ID";
    if (prevIsVal && currIsVal) toks.push({ type: "OP", op: "*" });
    toks.push(curr);
  }

  let pos = 0;
  const peek = (offset = 0): MatTok | undefined => toks[pos + offset];
  const consume = (): MatTok | undefined => toks[pos++];

  const parseExpr = (): MatVal => {
    let left = parseTerm();
    while (true) {
      const t = peek();
      if (!t || t.type !== "OP" || (t.op !== "+" && t.op !== "-")) break;
      consume();
      const right = parseTerm();
      if (left.kind === "SCALAR" && right.kind === "SCALAR") {
        left = { kind: "SCALAR", s: t.op === "+" ? left.s + right.s : left.s - right.s };
      } else if (left.kind === "MAT" && right.kind === "MAT") {
        left = { kind: "MAT", m: matAdd(left.m, right.m, t.op === "+" ? 1 : -1) };
      } else {
        throw new Error("Không thể cộng/trừ số với ma trận (dùng I cho ma trận đơn vị).");
      }
    }
    return left;
  };

  const parseTerm = (): MatVal => {
    let left = parseUnary();
    while (true) {
      const t = peek();
      if (!t || t.type !== "OP" || (t.op !== "*" && t.op !== "/")) break;
      consume();
      const right = parseUnary();
      if (t.op === "*") {
        if (left.kind === "SCALAR" && right.kind === "SCALAR") {
          left = { kind: "SCALAR", s: left.s * right.s };
        } else if (left.kind === "SCALAR" && right.kind === "MAT") {
          left = { kind: "MAT", m: matScale(right.m, left.s) };
        } else if (left.kind === "MAT" && right.kind === "SCALAR") {
          left = { kind: "MAT", m: matScale(left.m, right.s) };
        } else if (left.kind === "MAT" && right.kind === "MAT") {
          left = { kind: "MAT", m: matMul(left.m, right.m) };
        }
      } else {
        if (right.kind !== "SCALAR") {
          throw new Error("Không chia trực tiếp cho ma trận (hãy dùng B^(-1)).");
        }
        if (Math.abs(right.s) < 1e-15) throw new Error("Math ERROR (Chia cho 0).");
        left =
          left.kind === "SCALAR"
            ? { kind: "SCALAR", s: left.s / right.s }
            : { kind: "MAT", m: matScale(left.m, 1 / right.s) };
      }
    }
    return left;
  };

  const parseUnary = (): MatVal => {
    const t = peek();
    if (t && t.type === "OP" && (t.op === "+" || t.op === "-")) {
      consume();
      const v = parseUnary();
      if (t.op === "+") return v;
      return v.kind === "SCALAR" ? { kind: "SCALAR", s: -v.s } : { kind: "MAT", m: matScale(v.m, -1) };
    }
    return parsePower();
  };

  const parsePower = (): MatVal => {
    let base = parsePrimary();
    while (true) {
      const t = peek();
      if (!t || t.type !== "OP" || t.op !== "^") break;
      consume();
      const next = peek();
      if (next && next.type === "ID" && next.name === "T" && peek(1)?.type !== "LP") {
        consume();
        if (base.kind !== "MAT") throw new Error("Chỉ chuyển vị được ma trận.");
        base = { kind: "MAT", m: matTranspose(base.m) };
        continue;
      }
      const exp = parseUnary();
      if (exp.kind !== "SCALAR") throw new Error("Số mũ phải là một số.");
      base =
        base.kind === "SCALAR"
          ? { kind: "SCALAR", s: Math.pow(base.s, exp.s) }
          : { kind: "MAT", m: matPow(base.m, exp.s) };
    }
    return base;
  };

  const parsePrimary = (): MatVal => {
    const t = consume();
    if (!t) throw new Error("Syntax ERROR.");
    if (t.type === "NUM") return { kind: "SCALAR", s: t.val };
    if (t.type === "LP") {
      const v = parseExpr();
      if (peek()?.type === "RP") consume();
      return v;
    }
    if (t.type === "ID") {
      if (t.name === "A") return { kind: "MAT", m: A };
      if (t.name === "B") return { kind: "MAT", m: B };
      if (t.name === "I") return { kind: "MAT", m: matIdentity(A.length) };
      if (peek()?.type === "LP") {
        consume();
        const arg = parseExpr();
        if (peek()?.type === "RP") consume();
        if (t.name === "matran") return arg;
        if (arg.kind !== "MAT") throw new Error(`Hàm ${t.name}(...) yêu cầu đối số là ma trận.`);
        if (t.name === "det") return { kind: "SCALAR", s: matDet(arg.m) };
        if (t.name === "inv") {
          const inv = matInverse(arg.m);
          if (!inv) throw new Error("det = 0 ⇒ Không có ma trận nghịch đảo.");
          return { kind: "MAT", m: inv };
        }
        if (t.name === "trans" || t.name === "T") return { kind: "MAT", m: matTranspose(arg.m) };
      }
    }
    throw new Error("Syntax ERROR.");
  };

  const out = parseExpr();
  if (pos < toks.length) throw new Error("Syntax ERROR.");
  return out;
}

type Vec3 = [number, number, number];
type VecVal = { kind: "SCALAR"; s: number } | { kind: "VEC"; v: Vec3 };
type VecTok =
  | { type: "NUM"; val: number }
  | { type: "ID"; name: string }
  | { type: "OP"; op: string }
  | { type: "LP" }
  | { type: "RP" }
  | { type: "COMMA" };

const vAdd = (a: Vec3, b: Vec3, sign: 1 | -1): Vec3 => [
  a[0] + sign * b[0],
  a[1] + sign * b[1],
  a[2] + sign * b[2],
];
const vScale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
const vDot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vCross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const vLen = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);

function evaluateVectorExpr(
  raw: string,
  u: Vec3,
  v: Vec3,
  angleMode: AngleMode
): VecVal {
  const s = raw
    .replace(/\s+/g, "")
    .replace(/×/g, "*")
    .replace(/·/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/²/g, "^2");

  if (!s) throw new Error("Nhập biểu thức vectơ (VD: 2u - 3v).");

  const rawToks: VecTok[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s.charAt(i);
    if (/[0-9.]/.test(ch)) {
      let num = "";
      while (i < s.length && /[0-9.]/.test(s.charAt(i))) num += s.charAt(i++);
      const val = Number(num);
      if (!Number.isFinite(val)) throw new Error(`Số không hợp lệ: ${num}`);
      rawToks.push({ type: "NUM", val });
    } else if (/[a-zA-Z]/.test(ch)) {
      let word = "";
      while (i < s.length && /[a-zA-Z]/.test(s.charAt(i))) word += s.charAt(i++);
      const low = word.toLowerCase();
      if (["vecto", "vec", "dot", "cross", "abs", "angle", "unit"].includes(low)) {
        rawToks.push({ type: "ID", name: low });
      } else if (/^[uvab]+$/.test(low)) {
        for (const c of low) rawToks.push({ type: "ID", name: c });
      } else {
        throw new Error(`Không nhận diện: ${word}`);
      }
    } else if ("+-*/^".includes(ch)) {
      rawToks.push({ type: "OP", op: ch });
      i++;
    } else if (ch === "(") {
      rawToks.push({ type: "LP" });
      i++;
    } else if (ch === ")") {
      rawToks.push({ type: "RP" });
      i++;
    } else if (ch === ",") {
      rawToks.push({ type: "COMMA" });
      i++;
    } else {
      throw new Error(`Ký tự không hợp lệ: ${ch}`);
    }
  }

  // Tự chèn dấu nhân ngầm: 2u, 3v, 2vecto(u), 2(u-v)
  const toks: VecTok[] = [];
  for (const curr of rawToks) {
    const prev = toks[toks.length - 1];
    const prevIsVal =
      prev &&
      (prev.type === "NUM" ||
        prev.type === "RP" ||
        (prev.type === "ID" && ["u", "v", "a", "b"].includes(prev.name)));
    const currIsVal = curr.type === "LP" || curr.type === "ID";
    if (prevIsVal && currIsVal) toks.push({ type: "OP", op: "*" });
    toks.push(curr);
  }

  let pos = 0;
  const peek = (): VecTok | undefined => toks[pos];
  const consume = (): VecTok | undefined => toks[pos++];

  const parseExpr = (): VecVal => {
    let left = parseTerm();
    while (true) {
      const t = peek();
      if (!t || t.type !== "OP" || (t.op !== "+" && t.op !== "-")) break;
      consume();
      const right = parseTerm();
      if (left.kind === "SCALAR" && right.kind === "SCALAR") {
        left = { kind: "SCALAR", s: t.op === "+" ? left.s + right.s : left.s - right.s };
      } else if (left.kind === "VEC" && right.kind === "VEC") {
        left = { kind: "VEC", v: vAdd(left.v, right.v, t.op === "+" ? 1 : -1) };
      } else {
        throw new Error("Không thể cộng/trừ một số với một vectơ.");
      }
    }
    return left;
  };

  const parseTerm = (): VecVal => {
    let left = parseUnary();
    while (true) {
      const t = peek();
      if (!t || t.type !== "OP" || (t.op !== "*" && t.op !== "/")) break;
      consume();
      const right = parseUnary();
      if (t.op === "*") {
        if (left.kind === "SCALAR" && right.kind === "SCALAR") {
          left = { kind: "SCALAR", s: left.s * right.s };
        } else if (left.kind === "SCALAR" && right.kind === "VEC") {
          left = { kind: "VEC", v: vScale(right.v, left.s) };
        } else if (left.kind === "VEC" && right.kind === "SCALAR") {
          left = { kind: "VEC", v: vScale(left.v, right.s) };
        } else if (left.kind === "VEC" && right.kind === "VEC") {
          left = { kind: "SCALAR", s: vDot(left.v, right.v) };
        }
      } else {
        if (right.kind !== "SCALAR") throw new Error("Không thể chia cho vectơ.");
        if (Math.abs(right.s) < 1e-15) throw new Error("Math ERROR (Chia cho 0).");
        left =
          left.kind === "SCALAR"
            ? { kind: "SCALAR", s: left.s / right.s }
            : { kind: "VEC", v: vScale(left.v, 1 / right.s) };
      }
    }
    return left;
  };

  const parseUnary = (): VecVal => {
    const t = peek();
    if (t && t.type === "OP" && (t.op === "+" || t.op === "-")) {
      consume();
      const val = parseUnary();
      if (t.op === "+") return val;
      return val.kind === "SCALAR"
        ? { kind: "SCALAR", s: -val.s }
        : { kind: "VEC", v: vScale(val.v, -1) };
    }
    return parsePower();
  };

  const parsePower = (): VecVal => {
    let base = parsePrimary();
    while (true) {
      const t = peek();
      if (!t || t.type !== "OP" || t.op !== "^") break;
      consume();
      const exp = parseUnary();
      if (exp.kind !== "SCALAR") throw new Error("Số mũ phải là một số.");
      if (base.kind === "SCALAR") {
        base = { kind: "SCALAR", s: Math.pow(base.s, exp.s) };
      } else if (Math.abs(exp.s - 2) < 1e-12) {
        base = { kind: "SCALAR", s: vDot(base.v, base.v) };
      } else {
        throw new Error("Với vectơ chỉ hỗ trợ bình phương vô hướng (^2).");
      }
    }
    return base;
  };

  const parsePrimary = (): VecVal => {
    const t = consume();
    if (!t) throw new Error("Syntax ERROR.");
    if (t.type === "NUM") return { kind: "SCALAR", s: t.val };
    if (t.type === "LP") {
      const val = parseExpr();
      if (peek()?.type === "RP") consume();
      return val;
    }
    if (t.type === "ID") {
      if (t.name === "u" || t.name === "a") return { kind: "VEC", v: u };
      if (t.name === "v" || t.name === "b") return { kind: "VEC", v: v };
      if (peek()?.type === "LP") {
        consume();
        const arg1 = parseExpr();
        let arg2: VecVal | undefined;
        if (peek()?.type === "COMMA") {
          consume();
          arg2 = parseExpr();
        }
        if (peek()?.type === "RP") consume();

        if (t.name === "vecto" || t.name === "vec") {
          if (arg1.kind !== "VEC") throw new Error("Đối số của vecto(...) phải là vectơ.");
          return arg1;
        }
        if (t.name === "abs") {
          return { kind: "SCALAR", s: arg1.kind === "SCALAR" ? Math.abs(arg1.s) : vLen(arg1.v) };
        }
        if (t.name === "unit") {
          if (arg1.kind !== "VEC") throw new Error("unit(...) yêu cầu đối số là vectơ.");
          const len = vLen(arg1.v);
          if (len < 1e-15) throw new Error("Vectơ không có độ dài bằng 0.");
          return { kind: "VEC", v: vScale(arg1.v, 1 / len) };
        }
        if (t.name === "dot" || t.name === "cross" || t.name === "angle") {
          if (arg1.kind !== "VEC" || !arg2 || arg2.kind !== "VEC") {
            throw new Error(`Hàm ${t.name}(u, v) cần 2 vectơ cách nhau bằng dấu phẩy.`);
          }
          if (t.name === "dot") return { kind: "SCALAR", s: vDot(arg1.v, arg2.v) };
          if (t.name === "cross") return { kind: "VEC", v: vCross(arg1.v, arg2.v) };
          const l1 = vLen(arg1.v), l2 = vLen(arg2.v);
          if (l1 < 1e-15 || l2 < 1e-15) throw new Error("Không xác định góc với vectơ không.");
          const cosA = Math.max(-1, Math.min(1, vDot(arg1.v, arg2.v) / (l1 * l2)));
          const rad = Math.acos(cosA);
          return { kind: "SCALAR", s: angleMode === "DEG" ? (rad * 180) / Math.PI : rad };
        }
      }
    }
    throw new Error("Syntax ERROR.");
  };

  const out = parseExpr();
  if (pos < toks.length) throw new Error("Syntax ERROR.");
  return out;
}

interface UngroupedStatsResult {
  n: number;
  sumX: number;
  sumX2: number;
  mean: number;
  min: number;
  max: number;
  range: number;
  q1: number;
  median: number;
  q3: number;
  iqr: number;
  modes: string;
  outliers: string;
  popVar: number;
  popSD: number;
  sampleVar: number;
  sampleSD: number;
}

function kthOrderedValue(pairs: Array<{ x: number; freq: number }>, k: number): number {
  let acc = 0;
  for (const p of pairs) {
    acc += p.freq;
    if (acc >= k) return p.x;
  }
  return pairs[pairs.length - 1]?.x ?? 0;
}

function rangeMedian(pairs: Array<{ x: number; freq: number }>, left: number, right: number): number {
  const len = right - left + 1;
  if (len <= 0) return 0;
  if (len % 2 === 1) {
    return kthOrderedValue(pairs, left + Math.floor(len / 2));
  }
  const m1 = kthOrderedValue(pairs, left + len / 2 - 1);
  const m2 = kthOrderedValue(pairs, left + len / 2);
  return (m1 + m2) / 2;
}

function computeUngroupedStats(
  rawPairs: Array<{ x: number; freq: number }>
): UngroupedStatsResult | null {
  const merged = new Map<number, number>();
  for (const item of rawPairs) {
    if (!Number.isFinite(item.x) || !Number.isFinite(item.freq)) continue;
    const f = Math.round(item.freq);
    if (f <= 0) continue;
    merged.set(item.x, (merged.get(item.x) ?? 0) + f);
  }

  const pairs = Array.from(merged.entries())
    .map(([x, freq]) => ({ x, freq }))
    .sort((a, b) => a.x - b.x);

  const n = pairs.reduce((s, p) => s + p.freq, 0);
  if (n <= 0 || pairs.length === 0) return null;

  let sumX = 0;
  let sumX2 = 0;
  let maxFreq = 0;
  for (const p of pairs) {
    sumX += p.x * p.freq;
    sumX2 += p.x * p.x * p.freq;
    if (p.freq > maxFreq) maxFreq = p.freq;
  }

  const mean = sumX / n;
  const min = pairs[0]?.x ?? 0;
  const max = pairs[pairs.length - 1]?.x ?? 0;
  const range = max - min;

  // Tứ phân vị chuẩn Chương trình GDPT 2018
  const median = rangeMedian(pairs, 1, n);
  const half = Math.floor(n / 2);
  const q1 = n === 1 ? median : rangeMedian(pairs, 1, half);
  const q3 = n === 1 ? median : rangeMedian(pairs, n % 2 === 1 ? half + 2 : half + 1, n);
  const iqr = q3 - q1;

  // Mốt M_o
  let modes = "Không có (mọi tần số bằng 1)";
  if (maxFreq > 1) {
    const modeVals = pairs.filter((p) => p.freq === maxFreq).map((p) => formatDecimal(p.x));
    modes = `${modeVals.join("; ")} (n = ${maxFreq})`;
  }

  // Giá trị bất thường (ngoại lệ): < Q1 - 1.5*ΔQ hoặc > Q3 + 1.5*ΔQ
  const lowFence = q1 - 1.5 * iqr;
  const highFence = q3 + 1.5 * iqr;
  const outVals = pairs
    .filter((p) => p.x < lowFence - 1e-12 || p.x > highFence + 1e-12)
    .map((p) => formatDecimal(p.x));
  const outliers = outVals.length > 0 ? outVals.join("; ") : "Không có";

  let sse = 0;
  for (const p of pairs) {
    const diff = p.x - mean;
    sse += p.freq * diff * diff;
  }
  const popVar = sse / n;
  const popSD = Math.sqrt(popVar);
  const sampleVar = n > 1 ? sse / (n - 1) : 0;
  const sampleSD = Math.sqrt(sampleVar);

  return {
    n,
    sumX,
    sumX2,
    mean,
    min,
    max,
    range,
    q1,
    median,
    q3,
    iqr,
    modes,
    outliers,
    popVar,
    popSD,
    sampleVar,
    sampleSD,
  };
}

export default function AdvancedModes({
  mode,
  angleMode,
  vars,
  initialPhyTab,
}: {
  mode: CalcMode;
  angleMode: AngleMode;
  vars: VarMap;
  initialPhyTab?: "UNIT" | "CONST" | "SOLVER";
}) {
  // 1. COMPLEX
  const [z1Re, setZ1Re] = useState("3");
  const [z1Im, setZ1Im] = useState("4");
  const [z2Re, setZ2Re] = useState("1");
  const [z2Im, setZ2Im] = useState("-2");
  const [complexOut, setComplexOut] = useState("");

  // 2. POLY (Bậc 2–10 • CAS + Horner + Galois + Viète)
  const [polyDeg, setPolyDeg] = useState<number>(2);
  const [polyC, setPolyC] = useState<string[]>([
    "1", "3", "-2", "0", "0", "0", "0", "0", "0", "0", "0",
  ]);
  const [polyOut, setPolyOut] = useState("");
  const [polyView, setPolyView] = useState<"SOLVE" | "CAS" | "VIETE">("SOLVE");
  const [vieteExpr, setVieteExpr] = useState("x1*(3*x2 + x1) + x2^2");

  // 3. SYSTEM 2-3-4 (kèm tính nhanh T = p1*x + p2*y + p3*z + p4*t)
  const [sysN, setSysN] = useState<2 | 3 | 4>(3);
  const [sysG, setSysG] = useState<string[][]>([
    ["2", "1", "-1", "8", "0"],
    ["-3", "-1", "2", "-11", "0"],
    ["-2", "1", "2", "-3", "0"],
    ["0", "0", "0", "1", "1"],
  ]);
  const [sysOut, setSysOut] = useState("");
  const [sysSol, setSysSol] = useState<number[] | null>(null);
  const [sysEvalC, setSysEvalC] = useState(["50", "25", "20", "0"]);

  // 4. INEQ 1D
  const [iqDeg, setIqDeg] = useState<2 | 3 | 4>(2);
  const [iqOp, setIqOp] = useState<IneqOp>(">");
  const [iqC, setIqC] = useState(["1", "-3", "2", "0", "0"]);
  const [iqOut, setIqOut] = useState("");

  // 5. INEQ 2D (hỗ trợ nhập số thập phân/âm & tối ưu nguyên)
  const [ineqs2D, setIneqs2D] = useState<
    Array<{ a: string; b: string; op: IneqOp; c: string }>
  >([
    { a: "1", b: "0", op: ">=", c: "0" },
    { a: "0", b: "1", op: ">=", c: "0" },
    { a: "1", b: "1", op: "<=", c: "6" },
    { a: "2", b: "1", op: "<=", c: "8" },
  ]);
  const [objP, setObjP] = useState("3");
  const [objQ, setObjQ] = useState("2");
  const [ineq2DIntOnly, setIneq2DIntOnly] = useState(false);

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
  const [matExpr, setMatExpr] = useState("2A - 3B");

  // 8. VECTOR 2D & 3D
  const [vecDim, setVecDim] = useState<2 | 3>(2);
  const [vecU, setVecU] = useState(["3", "4", "0"]);
  const [vecV, setVecV] = useState(["1", "2", "2"]);
  const [vecOut, setVecOut] = useState("");
  const [vecExpr, setVecExpr] = useState("2u - 3v");

  // 9. STATS (KHÔNG GHÉP NHÓM & GHÉP NHÓM)
  const [grpRows, setGrpRows] = useState<Array<{ a: string; b: string; freq: string }>>([
    { a: "4", b: "5", freq: "3" },
    { a: "5", b: "6", freq: "7" },
    { a: "6", b: "7", freq: "12" },
    { a: "7", b: "8", freq: "10" },
    { a: "8", b: "9", freq: "5" },
    { a: "9", b: "10", freq: "3" },
  ]);
  const [statsTab, setStatsTab] = useState<"RAW" | "FREQ" | "GROUPED">("RAW");
  const [rawListStr, setRawListStr] = useState("4, 5, 6, 7, 7, 8, 9, 10");
  const [freqRows, setFreqRows] = useState<Array<{ x: string; freq: string }>>([
    { x: "5", freq: "2" },
    { x: "7", freq: "4" },
    { x: "8", freq: "5" },
    { x: "10", freq: "1" },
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
  const [trigTab, setTrigTab] = useState<"GENERAL" | "FILTER">("GENERAL");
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
    { from: "A", to: "B" },
    { from: "B", to: "C" },
    { from: "C", to: "D" },
    { from: "D", to: "A", dashed: true },
    { from: "S", to: "A", dashed: true },
    { from: "S", to: "B" },
    { from: "S", to: "C" },
    { from: "S", to: "D" },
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
        { name: "A", x: -2, y: -2, z: 0 },
        { name: "B", x: 2, y: -2, z: 0 },
        { name: "C", x: 2, y: 2, z: 0 },
        { name: "D", x: -2, y: 2, z: 0 },
      ]);
      setEdges3D([
        { from: "A", to: "B" },
        { from: "B", to: "C" },
        { from: "C", to: "D" },
        { from: "D", to: "A", dashed: true },
        { from: "S", to: "A", dashed: true },
        { from: "S", to: "B" },
        { from: "S", to: "C" },
        { from: "S", to: "D" },
      ]);
    } else if (kind === "TETRA") {
      setPts3D([
        { name: "S", x: 0, y: 0, z: 4 },
        { name: "A", x: 0, y: 2.5, z: 0 },
        { name: "B", x: -2.2, y: -1.5, z: 0 },
        { name: "C", x: 2.2, y: -1.5, z: 0 },
      ]);
      setEdges3D([
        { from: "A", to: "B", dashed: true },
        { from: "B", to: "C" },
        { from: "C", to: "A" },
        { from: "S", to: "A" },
        { from: "S", to: "B" },
        { from: "S", to: "C" },
      ]);
    } else if (kind === "PRISM") {
      setPts3D([
        { name: "A", x: 0, y: 2, z: 0 },
        { name: "B", x: -2, y: -1.5, z: 0 },
        { name: "C", x: 2, y: -1.5, z: 0 },
        { name: "A'", x: 0, y: 2, z: 3.5 },
        { name: "B'", x: -2, y: -1.5, z: 3.5 },
        { name: "C'", x: 2, y: -1.5, z: 3.5 },
      ]);
      setEdges3D([
        { from: "A", to: "B", dashed: true },
        { from: "B", to: "C" },
        { from: "C", to: "A" },
        { from: "A'", to: "B'" },
        { from: "B'", to: "C'" },
        { from: "C'", to: "A'" },
        { from: "A", to: "A'", dashed: true },
        { from: "B", to: "B'" },
        { from: "C", to: "C'" },
      ]);
    } else if (kind === "BOX" || kind === "CUBE") {
      const lx = kind === "CUBE" ? 3 : 4;
      const ly = kind === "CUBE" ? 3 : 2.5;
      const lz = 3;
      setPts3D([
        { name: "A", x: 0, y: 0, z: 0 },
        { name: "B", x: lx, y: 0, z: 0 },
        { name: "C", x: lx, y: ly, z: 0 },
        { name: "D", x: 0, y: ly, z: 0 },
        { name: "A'", x: 0, y: 0, z: lz },
        { name: "B'", x: lx, y: 0, z: lz },
        { name: "C'", x: lx, y: ly, z: lz },
        { name: "D'", x: 0, y: ly, z: lz },
      ]);
      setEdges3D([
        { from: "A", to: "B", dashed: true },
        { from: "B", to: "C" },
        { from: "C", to: "D" },
        { from: "D", to: "A", dashed: true },
        { from: "A'", to: "B'" },
        { from: "B'", to: "C'" },
        { from: "C'", to: "D'" },
        { from: "D'", to: "A'" },
        { from: "A", to: "A'", dashed: true },
        { from: "B", to: "B'" },
        { from: "C", to: "C'" },
        { from: "D", to: "D'" },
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
    return (
      <ScienceModes
        key={initialPhyTab ?? "SOLVER"}
        mode={mode as ExtraMode}
        angleMode={angleMode}
        vars={vars}
        initialPhyTab={initialPhyTab}
      />
    );
  }
  if (mode === "DERIV" || mode === "MENSURATION") {
    return <MensurationModes mode={mode} angleMode={angleMode} />;
  }
  if (mode === "CAS") return <CasAlgebraMode />;
  if (mode === "SURVEY3D") return <FunctionSurvey3DMode angleMode={angleMode} />;
  if (mode === "CALC_APP") return <CalculusAppMode angleMode={angleMode} />;
  if (mode === "OXYZ_PRO") return <OxyzProMode />;
  if (mode === "SEQ_EXP") return <SeqExpMode />;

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
                  const a = Number(z1Re) || 0;
                  const b = Number(z1Im) || 0;
                  const c = Number(z2Re) || 0;
                  const d = Number(z2Im) || 0;
                  if (op === "POLAR") {
                    setComplexOut(
                      `z₁ = ${formatComplex({ re: a, im: b })}\nDạng cực: ${formatComplexPolar(
                        { re: a, im: b },
                        angleMode
                      )}\nLiên hợp: ${formatComplex({ re: a, im: -b })}`
                    );
                    return;
                  }
                  const denom = c * c + d * d;
                  if (op === "/" && denom === 0) {
                    setComplexOut("Math ERROR");
                    return;
                  }
                  const r =
                    op === "+"
                      ? { re: a + c, im: b + d }
                      : op === "-"
                      ? { re: a - c, im: b - d }
                      : op === "*"
                      ? { re: a * c - b * d, im: a * d + b * c }
                      : { re: (a * c + b * d) / denom, im: (b * c - a * d) / denom };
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

      {/* POLY: ĐA THỨC BẬC CAO 2–10 (CAS + HORNER + GALOIS + VIÈTE) */}
      {mode === "POLY" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Giải PT Đa thức (Bậc 2–10)</div>

          <div className={styles.modeRow}>
            {[2, 3, 4, 5, 6].map((d) => (
              <button
                key={d}
                type="button"
                className={`${styles.modeBtn} ${polyDeg === d ? styles.modeBtnOn : ""}`}
                onClick={() => {
                  setPolyDeg(d);
                  if (d !== 2 && polyView === "VIETE") setPolyView("SOLVE");
                  setPolyOut("");
                }}
              >
                Bậc {d}
              </button>
            ))}
            <select
              className={styles.modeInput}
              style={{ maxWidth: 82 }}
              value={polyDeg > 6 ? polyDeg : ""}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v >= 7 && v <= 10) {
                  setPolyDeg(v);
                  if (polyView === "VIETE") setPolyView("SOLVE");
                  setPolyOut("");
                }
              }}
            >
              <option value="">Bậc 7–10</option>
              <option value="7">Bậc 7</option>
              <option value="8">Bậc 8</option>
              <option value="9">Bậc 9</option>
              <option value="10">Bậc 10</option>
            </select>
          </div>

          {/* Nhập hệ số tự nhiên: [a] x² + [b] x + [c] = 0 */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              gap: "5px 4px",
              padding: "4px 2px",
            }}
          >
            {Array.from({ length: polyDeg + 1 }, (_, i) => {
              const pwr = polyDeg - i;
              const isLast = i === polyDeg;
              return (
                <span
                  key={i}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "3px",
                  }}
                >
                  <input
                    className={styles.modeInput}
                    style={{
                      width: polyDeg <= 3 ? "46px" : "40px",
                      minWidth: "36px",
                      flex: "0 0 auto",
                      textAlign: "center",
                      padding: "3px 4px",
                    }}
                    placeholder="0"
                    value={polyC[i] ?? "0"}
                    onChange={(e) => {
                      const next = [...polyC];
                      while (next.length <= polyDeg) next.push("0");
                      next[i] = e.target.value;
                      setPolyC(next);
                    }}
                  />
                  {pwr > 0 && (
                    <span style={{ fontSize: "12.5px", fontWeight: 700, color: "#0f172a" }}>
                      x{pwr > 1 && <sup style={{ fontSize: "9px" }}>{pwr}</sup>}
                    </span>
                  )}
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "#334155" }}>
                    {isLast ? "= 0" : "+"}
                  </span>
                </span>
              );
            })}
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: polyDeg === 2 ? "1fr 1.15fr 0.7fr" : "1fr 1.25fr",
              gap: "5px",
            }}
          >
            <button
              type="button"
              className={`${styles.modeBtn} ${polyOut && polyView === "SOLVE" ? styles.modeBtnOn : ""}`}
              onClick={() => {
                const rep = solveHighDegreePoly(polyC.slice(0, polyDeg + 1));
                setPolyView("SOLVE");
                setPolyOut(formatHighPolyReport(rep));
              }}
            >
              Giải PT
            </button>
            <button
              type="button"
              className={`${styles.modeBtn} ${polyOut && polyView === "CAS" ? styles.modeBtnOn : ""}`}
              onClick={() => {
                const rep = solveHighDegreePoly(polyC.slice(0, polyDeg + 1));
                setPolyView("CAS");
                setPolyOut(formatHighPolyAnalysis(rep));
              }}
            >
              Nhân tử • Horner • Galois
            </button>
            {polyDeg === 2 && (
              <button
                type="button"
                className={`${styles.modeBtn} ${polyView === "VIETE" ? styles.modeBtnOn : ""}`}
                onClick={() => {
                  setPolyView("VIETE");
                  setPolyOut(
                    computeVieteQuadratic(
                      polyC[0] ?? "0",
                      polyC[1] ?? "0",
                      polyC[2] ?? "0",
                      vieteExpr
                    )
                  );
                }}
              >
                Viète
              </button>
            )}
          </div>

          {polyDeg === 2 && polyView === "VIETE" && (
            <>
              <div className={styles.modeRow}>
                <span>A =</span>
                <input
                  className={styles.modeInput}
                  placeholder="VD: x1^2 + x2^2 + (1/2)x1 + (1/2)x2"
                  value={vieteExpr}
                  onChange={(e) => setVieteExpr(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      setPolyOut(
                        computeVieteQuadratic(
                          polyC[0] ?? "0",
                          polyC[1] ?? "0",
                          polyC[2] ?? "0",
                          vieteExpr
                        )
                      );
                    }
                  }}
                />
                <button
                  type="button"
                  className={styles.modeBtn}
                  onClick={() =>
                    setPolyOut(
                      computeVieteQuadratic(
                        polyC[0] ?? "0",
                        polyC[1] ?? "0",
                        polyC[2] ?? "0",
                        vieteExpr
                      )
                    )
                  }
                >
                  Tính A
                </button>
              </div>
              <div className={styles.modeRow}>
                <span style={{ fontSize: "10px", color: "#475569", fontWeight: 700 }}>Mẫu TS10:</span>
                {(
                  [
                    { lbl: "TS10 2025", a: "2", b: "-7", c: "4", expr: "x1*(3*x2 + x1) + x2^2" },
                    { lbl: "TS10 2026", a: "2", b: "-3", c: "-4", expr: "x1^2 + x2^2 + (1/2)*x1 + (1/2)*x2" },
                    { lbl: "1/x₁+1/x₂", a: "2", b: "-7", c: "4", expr: "1/x1 + 1/x2" },
                    { lbl: "|x₁−x₂|", a: "2", b: "-7", c: "4", expr: "|x1 - x2|" },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.lbl}
                    type="button"
                    className={styles.modeBtn}
                    style={{ fontSize: "10px", padding: "2px 5px" }}
                    onClick={() => {
                      const next = [...polyC];
                      next[0] = m.a;
                      next[1] = m.b;
                      next[2] = m.c;
                      setPolyC(next);
                      setVieteExpr(m.expr);
                      setPolyOut(computeVieteQuadratic(m.a, m.b, m.c, m.expr));
                    }}
                  >
                    {m.lbl}
                  </button>
                ))}
              </div>
            </>
          )}

          {polyOut && (
            <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
              {polyOut}
            </div>
          )}

          {/* Mẫu thử nhanh bậc 5–6 */}
          <div className={styles.modeRow} style={{ marginTop: "2px" }}>
            <span style={{ fontSize: "10px", color: "#475569", fontWeight: 700 }}>Mẫu bậc cao:</span>
            {(
              [
                { label: "x⁵−x−1 (S₅)", deg: 5, c: ["1", "0", "0", "0", "-1", "-1"] },
                { label: "x⁵+15x+12 (F₂₀)", deg: 5, c: ["1", "0", "0", "0", "15", "12"] },
                { label: "x⁵−1", deg: 5, c: ["1", "0", "0", "0", "0", "-1"] },
                { label: "x⁶−1", deg: 6, c: ["1", "0", "0", "0", "0", "0", "-1"] },
              ] as const
            ).map((preset) => (
              <button
                key={preset.label}
                type="button"
                className={styles.modeBtn}
                style={{ fontSize: "10px", padding: "2px 5px" }}
                onClick={() => {
                  const padded = [...preset.c];
                  while (padded.length < 11) padded.push("0");
                  setPolyDeg(preset.deg);
                  setPolyC(padded);
                  const nextView = polyView === "CAS" ? "CAS" : "SOLVE";
                  setPolyView(nextView);
                  const rep = solveHighDegreePoly(preset.c.slice());
                  setPolyOut(
                    nextView === "CAS" ? formatHighPolyAnalysis(rep) : formatHighPolyReport(rep)
                  );
                }}
              >
                {preset.label}
              </button>
            ))}
          </div>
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
                onClick={() => {
                  setSysN(n);
                  setSysSol(null);
                  setSysOut("");
                }}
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
                setSysSol(null);
                setSysOut("Hệ phương trình vô nghiệm.");
              } else if (res.status === "INFINITE") {
                setSysSol(null);
                setSysOut("Hệ phương trình có vô số nghiệm.");
              } else {
                const sols = res.solutions ?? [];
                setSysSol(sols);
                const names = ["x", "y", "z", "t"];
                const lines = sols.map((v, i) => {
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

          {sysSol && sysSol.length >= sysN && (
            <div style={{ display: "flex", flexDirection: "column", gap: "5px", marginTop: "4px" }}>
              <div className={styles.modeRow}>
                <span style={{ fontSize: "11px", fontWeight: 700, color: "#004d95" }}>
                  Tính nhanh T =
                </span>
                {Array.from({ length: sysN }, (_, i) => (
                  <React.Fragment key={`se-${i}`}>
                    {i > 0 && <span>+</span>}
                    <input
                      className={styles.modeInput}
                      style={{ maxWidth: 48 }}
                      value={sysEvalC[i] ?? "0"}
                      onChange={(e) => {
                        const next = [...sysEvalC];
                        next[i] = e.target.value;
                        setSysEvalC(next);
                      }}
                    />
                    <span>{["x", "y", "z", "t"][i]}</span>
                  </React.Fragment>
                ))}
              </div>
              <div className={styles.modeResultBox}>
                {`⇒ T = ${formatDecimal(
                  Array.from(
                    { length: sysN },
                    (_, i) => (Number(sysEvalC[i]) || 0) * (sysSol[i] ?? 0)
                  ).reduce((s, v) => s + v, 0)
                )}`}
              </div>
            </div>
          )}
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

      {/* SYSTEM OF 2D INEQUALITIES & FEASIBLE REGION (HỖ TRỢ SỐ THẬP PHÂN & TỐI ƯU NGUYÊN) */}
      {mode === "INEQ2D" &&
        (() => {
          const parseDec = (s: string) => {
            const v = Number(s.trim().replace(",", ".").replace("−", "-"));
            return Number.isFinite(v) ? v : 0;
          };
          const numIneqs: LinearIneq2D[] = ineqs2D.map((iq) => ({
            a: parseDec(iq.a),
            b: parseDec(iq.b),
            op: iq.op,
            c: parseDec(iq.c),
          }));

          const maxC = numIneqs.reduce((m, iq) => {
            const denom = Math.max(Math.abs(iq.a), Math.abs(iq.b), 0.1);
            return Math.max(m, Math.abs(iq.c) / denom);
          }, 10);
          const bound = Math.max(50, Math.ceil(maxC * 2.5));
          const res2D = solveLinearIneq2D(numIneqs, bound);

          const pVal = parseDec(objP);
          const qVal = parseDec(objQ);
          const evalVerts = res2D.realVertices.map((v, idx) => ({
            x: v.x,
            y: v.y,
            label: `M${idx + 1}(${formatDecimal(v.x)}; ${formatDecimal(v.y)})`,
            fVal: pVal * v.x + qVal * v.y,
          }));
          const maxF = evalVerts.reduce((m, v) => Math.max(m, v.fVal), -Infinity);
          const minF = evalVerts.reduce((m, v) => Math.min(m, v.fVal), Infinity);

          const maxVertCoord = res2D.realVertices.reduce(
            (m, v) => Math.max(m, Math.abs(v.x), Math.abs(v.y)),
            8
          );
          const plotRange = Math.max(10, Math.ceil(maxVertCoord * 1.2));

          // Dùng object bọc để tránh lỗi hẹp kiểu (closure narrowing) của TypeScript strict
          const bestInt: {
            max: { x: number; y: number; f: number } | null;
            min: { x: number; y: number; f: number } | null;
          } = { max: null, min: null };

          if (ineq2DIntOnly && !res2D.empty && !res2D.unbounded && res2D.realVertices.length > 0) {
            const satisfiesAll = (x: number, y: number) =>
              numIneqs.every((iq) => {
                const lhs = iq.a * x + iq.b * y;
                if (iq.op === "<=") return lhs <= iq.c + 1e-9;
                if (iq.op === ">=") return lhs >= iq.c - 1e-9;
                if (iq.op === "<") return lhs < iq.c - 1e-9;
                return lhs > iq.c + 1e-9;
              });

            const minX = Math.floor(Math.min(...res2D.realVertices.map((v) => v.x)));
            const maxX = Math.ceil(Math.max(...res2D.realVertices.map((v) => v.x)));
            const minY = Math.floor(Math.min(...res2D.realVertices.map((v) => v.y)));
            const maxY = Math.ceil(Math.max(...res2D.realVertices.map((v) => v.y)));

            const testPoint = (x: number, y: number) => {
              if (!satisfiesAll(x, y)) return;
              const f = pVal * x + qVal * y;
              if (!bestInt.max || f > bestInt.max.f) bestInt.max = { x, y, f };
              if (!bestInt.min || f < bestInt.min.f) bestInt.min = { x, y, f };
            };

            if ((maxX - minX + 1) * (maxY - minY + 1) <= 60000) {
              for (let x = minX; x <= maxX; x++) {
                for (let y = minY; y <= maxY; y++) testPoint(x, y);
              }
            } else {
              for (const v of res2D.realVertices) {
                const bx = Math.round(v.x);
                const by = Math.round(v.y);
                for (let dx = -15; dx <= 15; dx++) {
                  for (let dy = -15; dy <= 15; dy++) testPoint(bx + dx, by + dy);
                }
              }
            }
          }

          return (
            <div className={styles.wsBody}>
              <div className={styles.wsTitle}>
                Hệ bất phương trình 2 ẩn &amp; Quy hoạch tuyến tính
              </div>
              <div className={styles.modeRow}>
                <span style={{ fontSize: "10.5px", color: "#475569", fontWeight: 700 }}>
                  Mẫu đề:
                </span>
                <button
                  type="button"
                  className={styles.modeBtn}
                  style={{ fontSize: "10.5px", padding: "2px 6px" }}
                  onClick={() => {
                    setIneqs2D([
                      { a: "1", b: "0", op: ">=", c: "0" },
                      { a: "0", b: "1", op: ">=", c: "0" },
                      { a: "2", b: "3", op: "<=", c: "165" },
                      { a: "1", b: "2", op: "<=", c: "100" },
                    ]);
                    setObjP("30");
                    setObjQ("50");
                    setIneq2DIntOnly(true);
                  }}
                >
                  THPT 2025: Nước chanh &amp; Khoai chiên
                </button>
              </div>

              {ineqs2D.map((iq, idx) => (
                <div key={idx} className={styles.modeRow}>
                  <input
                    className={styles.modeInput}
                    value={iq.a}
                    onChange={(e) =>
                      setIneqs2D(
                        ineqs2D.map((item, i) => (i === idx ? { ...item, a: e.target.value } : item))
                      )
                    }
                  />
                  <span>x +</span>
                  <input
                    className={styles.modeInput}
                    value={iq.b}
                    onChange={(e) =>
                      setIneqs2D(
                        ineqs2D.map((item, i) => (i === idx ? { ...item, b: e.target.value } : item))
                      )
                    }
                  />
                  <span>y</span>
                  <select
                    className={styles.modeInput}
                    value={iq.op}
                    onChange={(e) =>
                      setIneqs2D(
                        ineqs2D.map((item, i) =>
                          i === idx ? { ...item, op: e.target.value as IneqOp } : item
                        )
                      )
                    }
                  >
                    <option value="<=">≤</option>
                    <option value=">=">≥</option>
                    <option value="<">&lt;</option>
                    <option value=">">&gt;</option>
                  </select>
                  <input
                    className={styles.modeInput}
                    value={iq.c}
                    onChange={(e) =>
                      setIneqs2D(
                        ineqs2D.map((item, i) => (i === idx ? { ...item, c: e.target.value } : item))
                      )
                    }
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
                  onClick={() => setIneqs2D([...ineqs2D, { a: "1", b: "1", op: "<=", c: "4" }])}
                >
                  + Thêm BPT
                </button>
                <span>F =</span>
                <input
                  className={styles.modeInput}
                  style={{ maxWidth: 52 }}
                  value={objP}
                  onChange={(e) => setObjP(e.target.value)}
                />
                <span>x +</span>
                <input
                  className={styles.modeInput}
                  style={{ maxWidth: 52 }}
                  value={objQ}
                  onChange={(e) => setObjQ(e.target.value)}
                />
                <span>y</span>
                <label
                  style={{
                    fontSize: "11px",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                    fontWeight: 600,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={ineq2DIntOnly}
                    onChange={(e) => setIneq2DIntOnly(e.target.checked)}
                  />
                  Nghiệm nguyên (x, y ∈ ℤ)
                </label>
              </div>

              <Ineq2DCanvas ineqs={numIneqs} result={res2D} range={plotRange} />

              <div className={styles.modeResultBox} style={{ whiteSpace: "pre-wrap" }}>
                {res2D.empty
                  ? "Miền nghiệm rỗng (hệ vô nghiệm)."
                  : [
                      res2D.unbounded
                        ? "Miền nghiệm không bị chặn (vô hạn)."
                        : `Miền nghiệm là đa giác ${res2D.realVertices.length} đỉnh:`,
                      ...evalVerts.map(
                        (v) =>
                          `• ${v.label} ⇒ F = ${formatDecimal(v.fVal)}${
                            !res2D.unbounded && Math.abs(v.fVal - maxF) < 1e-9 ? "  [MAX]" : ""
                          }${!res2D.unbounded && Math.abs(v.fVal - minF) < 1e-9 ? "  [MIN]" : ""}`
                      ),
                      ...(ineq2DIntOnly && bestInt.max && bestInt.min
                        ? [
                            "",
                            "Tối ưu trên tập nghiệm nguyên (x, y ∈ ℤ):",
                            `• MAX nguyên = ${formatDecimal(bestInt.max.f)} tại (${bestInt.max.x}; ${bestInt.max.y})`,
                            `• MIN nguyên = ${formatDecimal(bestInt.min.f)} tại (${bestInt.min.x}; ${bestInt.min.y})`,
                          ]
                        : []),
                    ].join("\n")}
              </div>
            </div>
          );
        })()}

      {/* TABLE */}
      {mode === "TABLE" &&
        (() => {
          const maxFx = tblRows.reduce(
            (m, r) => (Number.isFinite(r.fx) ? Math.max(m, r.fx) : m),
            -Infinity
          );
          const minFx = tblRows.reduce(
            (m, r) => (Number.isFinite(r.fx) ? Math.min(m, r.fx) : m),
            Infinity
          );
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
                    const st = Number(tblS);
                    const en = Number(tblE);
                    const sp = Number(tblSt);
                    if (!Number.isFinite(st) || !Number.isFinite(en) || !Number.isFinite(sp) || sp <= 0)
                      return;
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
                          <td
                            className={
                              r.fx === maxFx
                                ? styles.cellMax
                                : r.fx === minFx
                                ? styles.cellMin
                                : ""
                            }
                          >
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
                    M.map(
                      (row) => "[ " + row.map((v) => formatDecimal(v).padStart(7, " ")).join(" ") + " ]"
                    ).join("\n");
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
                {op === "DET"
                  ? "det(A)"
                  : op === "INV"
                  ? "A⁻¹"
                  : op === "TRANS"
                  ? "Aᵀ"
                  : op === "ADD"
                  ? "A+B"
                  : op === "SUB"
                  ? "A−B"
                  : "A×B"}
              </button>
            ))}
          </div>
          <div className={styles.modeRow}>
            <span>Biểu thức:</span>
            <input
              className={styles.modeInput}
              placeholder="VD: 2A - 3B, A^2 + 3I, A^(-1)*B"
              value={matExpr}
              onChange={(e) => setMatExpr(e.target.value)}
            />
            <button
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
                  M.map(
                    (row) => "[ " + row.map((v) => formatDecimal(v).padStart(7, " ")).join(" ") + " ]"
                  ).join("\n");
                try {
                  const res = evaluateMatrixExpr(matExpr, A, B);
                  setMatOut(
                    res.kind === "SCALAR"
                      ? `${matExpr} = ${formatDecimal(res.s)}`
                      : `${matExpr} =\n${fmt(res.m)}`
                  );
                } catch (err) {
                  setMatOut(err instanceof Error ? err.message : "Syntax ERROR");
                }
              }}
            >
              Tính
            </button>
          </div>

          {matOut && <div className={styles.modeResultBox}>{matOut}</div>}
        </div>
      )}

      {/* VECTOR 2D & 3D */}
      {mode === "VECTOR" && (
        <div className={styles.wsBody}>
          <div className={styles.wsTitle}>Vectơ 2 chiều (Oxy) &amp; 3 chiều (Oxyz)</div>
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
                    `Tích vô hướng u · v = ${formatDecimal(dot)}${
                      Math.abs(dot) < 1e-9 ? "  (u ⊥ v)" : ""
                    }`,
                    `|u| = ${formatDecimal(lenU)}  |  |v| = ${formatDecimal(lenV)}`,
                    `Góc ∠(u, v) = ${formatDecimal(ang)}${unit}`,
                    `Định thức [u, v] = ${formatDecimal(det2)}${
                      Math.abs(det2) < 1e-9
                        ? "  (Cùng phương)"
                        : `  ⇒ S(Δ) = ${formatDecimal(Math.abs(det2) / 2)}`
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
                    `Tích vô hướng u · v = ${formatDecimal(dot)}${
                      Math.abs(dot) < 1e-9 ? "  (u ⊥ v)" : ""
                    }`,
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
          <div className={styles.modeRow}>
            <span>Biểu thức:</span>
            <input
              className={styles.modeInput}
              placeholder="VD: 2u - 3v, abs(2u-3v), cross(u,v)"
              value={vecExpr}
              onChange={(e) => setVecExpr(e.target.value)}
            />
            <button
              type="button"
              className={styles.modeBtn}
              onClick={() => {
                const u: Vec3 = [
                  Number(vecU[0] ?? "0") || 0,
                  Number(vecU[1] ?? "0") || 0,
                  vecDim === 3 ? Number(vecU[2] ?? "0") || 0 : 0,
                ];
                const v: Vec3 = [
                  Number(vecV[0] ?? "0") || 0,
                  Number(vecV[1] ?? "0") || 0,
                  vecDim === 3 ? Number(vecV[2] ?? "0") || 0 : 0,
                ];
                try {
                  const res = evaluateVectorExpr(vecExpr, u, v, angleMode);
                  if (res.kind === "SCALAR") {
                    setVecOut(`${vecExpr} = ${formatDecimal(res.s)}`);
                  } else {
                    const coord =
                      vecDim === 2
                        ? `(${formatDecimal(res.v[0])} ; ${formatDecimal(res.v[1])})`
                        : `(${formatDecimal(res.v[0])} ; ${formatDecimal(res.v[1])} ; ${formatDecimal(res.v[2])})`;
                    setVecOut(`${vecExpr} = ${coord}\nĐộ dài |${vecExpr}| = ${formatDecimal(vLen(res.v))}`);
                  }
                } catch (err) {
                  setVecOut(err instanceof Error ? err.message : "Syntax ERROR");
                }
              }}
            >
              Tính
            </button>
          </div>
          {vecOut && <div className={styles.modeResultBox}>{vecOut}</div>}
        </div>
      )}

      {/* STATS: KHÔNG GHÉP NHÓM (DÃY SỐ / BẢNG TẦN SỐ) & GHÉP NHÓM */}
      {mode === "STATS" &&
        (() => {
          const parseDec = (s: string) => Number(s.trim().replace(",", "."));

          const parsedRawPairs = rawListStr
            .split(/[\s,;]+/)
            .map((s) => s.trim())
            .filter(Boolean)
            .map((s) => ({ x: Number(s), freq: 1 }));

          const parsedFreqPairs = freqRows.map((r) => ({
            x: parseDec(r.x),
            freq: parseDec(r.freq),
          }));

          const ungrouped =
            statsTab === "RAW"
              ? computeUngroupedStats(parsedRawPairs)
              : statsTab === "FREQ"
              ? computeUngroupedStats(parsedFreqPairs)
              : null;

          const parsedGrpRows: GroupedRow[] = grpRows
            .map((r) => ({
              a: parseDec(r.a),
              b: parseDec(r.b),
              freq: parseDec(r.freq),
            }))
            .filter(
              (r) =>
                Number.isFinite(r.a) &&
                Number.isFinite(r.b) &&
                Number.isFinite(r.freq) &&
                r.b > r.a &&
                r.freq > 0
            );

          const grouped =
            statsTab === "GROUPED" ? computeGroupedStats(parsedGrpRows) : null;

          const sortedGrp = [...parsedGrpRows].sort((u, v) => u.a - v.a);
          const grpRangeR =
            sortedGrp.length > 0
              ? sortedGrp[sortedGrp.length - 1]!.b - sortedGrp[0]!.a
              : 0;
          const findQuartileGroup = (ratio: number): string => {
            if (!grouped || sortedGrp.length === 0) return "—";
            const target = ratio * grouped.n;
            let acc = 0;
            for (const row of sortedGrp) {
              acc += row.freq;
              if (acc >= target - 1e-9) {
                return `[${formatDecimal(row.a)}; ${formatDecimal(row.b)})`;
              }
            }
            const last = sortedGrp[sortedGrp.length - 1]!;
            return `[${formatDecimal(last.a)}; ${formatDecimal(last.b)})`;
          };

          return (
            <div className={styles.wsBody}>
              <div className={styles.wsTitle}>Thống kê (Không ghép nhóm &amp; Ghép nhóm)</div>
              <div className={styles.modeRow}>
                <button
                  type="button"
                  className={`${styles.modeBtn} ${statsTab === "RAW" ? styles.modeBtnOn : ""}`}
                  onClick={() => setStatsTab("RAW")}
                >
                  Dãy số
                </button>
                <button
                  type="button"
                  className={`${styles.modeBtn} ${statsTab === "FREQ" ? styles.modeBtnOn : ""}`}
                  onClick={() => setStatsTab("FREQ")}
                >
                  Bảng xᵢ, nᵢ
                </button>
                <button
                  type="button"
                  className={`${styles.modeBtn} ${statsTab === "GROUPED" ? styles.modeBtnOn : ""}`}
                  onClick={() => setStatsTab("GROUPED")}
                >
                  Ghép nhóm
                </button>
              </div>

              {statsTab === "RAW" && (
                <>
                  <div className={styles.modeRow}>
                    <input
                      className={styles.modeInput}
                      placeholder="Nhập các số cách nhau bằng dấu phẩy (VD: 5, 7, 8, 10)"
                      value={rawListStr}
                      onChange={(e) => setRawListStr(e.target.value)}
                    />
                  </div>
                  <div className={styles.modeResultBox}>
                    {ungrouped
                      ? [
                          `Cỡ mẫu n = ${ungrouped.n}  |  Σx = ${formatDecimal(ungrouped.sumX)}  |  Σx² = ${formatDecimal(ungrouped.sumX2)}`,
                          `Số trung bình x̄ = ${formatDecimal(ungrouped.mean)}`,
                          `Mốt Mₒ = ${ungrouped.modes}`,
                          `Min = ${formatDecimal(ungrouped.min)} | Max = ${formatDecimal(ungrouped.max)} | Khoảng biến thiên R = ${formatDecimal(ungrouped.range)}`,
                          `Tứ phân vị: Q₁ = ${formatDecimal(ungrouped.q1)} | Mₑ (Q₂) = ${formatDecimal(ungrouped.median)} | Q₃ = ${formatDecimal(ungrouped.q3)}`,
                          `Khoảng tứ phân vị ΔQ = ${formatDecimal(ungrouped.iqr)}`,
                          `Giá trị bất thường: ${ungrouped.outliers}`,
                          `Phương sai s² (chia n) = ${formatDecimal(ungrouped.popVar)}  ⇒  Độ lệch chuẩn s = ${formatDecimal(ungrouped.popSD)}`,
                          `Phương sai hiệu chỉnh (chia n−1) = ${formatDecimal(ungrouped.sampleVar)}  ⇒  s' = ${formatDecimal(ungrouped.sampleSD)}`,
                        ].join("\n")
                      : "Nhập ít nhất 1 số hợp lệ (ngăn cách bằng dấu phẩy hoặc khoảng trắng)."}
                  </div>
                </>
              )}

              {statsTab === "FREQ" && (
                <>
                  {freqRows.map((row, idx) => (
                    <div key={idx} className={styles.modeRow}>
                      <span>x{idx + 1} =</span>
                      <input
                        className={styles.modeInput}
                        value={row.x}
                        onChange={(e) =>
                          setFreqRows(
                            freqRows.map((r, i) => (i === idx ? { ...r, x: e.target.value } : r))
                          )
                        }
                      />
                      <span>n{idx + 1} =</span>
                      <input
                        className={styles.modeInput}
                        value={row.freq}
                        onChange={(e) =>
                          setFreqRows(
                            freqRows.map((r, i) => (i === idx ? { ...r, freq: e.target.value } : r))
                          )
                        }
                      />
                      <button
                        type="button"
                        className={styles.modeBtnDanger}
                        onClick={() => setFreqRows(freqRows.filter((_, i) => i !== idx))}
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    className={styles.modeBtn}
                    onClick={() => setFreqRows([...freqRows, { x: "0", freq: "1" }])}
                  >
                    + Thêm giá trị
                  </button>
                  <div className={styles.modeResultBox}>
                    {ungrouped
                      ? [
                          `Cỡ mẫu n = ${ungrouped.n}  |  Σx = ${formatDecimal(ungrouped.sumX)}  |  Σx² = ${formatDecimal(ungrouped.sumX2)}`,
                          `Số trung bình x̄ = ${formatDecimal(ungrouped.mean)}`,
                          `Mốt Mₒ = ${ungrouped.modes}`,
                          `Min = ${formatDecimal(ungrouped.min)} | Max = ${formatDecimal(ungrouped.max)} | Khoảng biến thiên R = ${formatDecimal(ungrouped.range)}`,
                          `Tứ phân vị: Q₁ = ${formatDecimal(ungrouped.q1)} | Mₑ (Q₂) = ${formatDecimal(ungrouped.median)} | Q₃ = ${formatDecimal(ungrouped.q3)}`,
                          `Khoảng tứ phân vị ΔQ = ${formatDecimal(ungrouped.iqr)}`,
                          `Giá trị bất thường: ${ungrouped.outliers}`,
                          `Phương sai s² (chia n) = ${formatDecimal(ungrouped.popVar)}  ⇒  Độ lệch chuẩn s = ${formatDecimal(ungrouped.popSD)}`,
                          `Phương sai hiệu chỉnh (chia n−1) = ${formatDecimal(ungrouped.sampleVar)}  ⇒  s' = ${formatDecimal(ungrouped.sampleSD)}`,
                        ].join("\n")
                      : "Nhập ít nhất 1 dòng hợp lệ (giá trị số và tần số nᵢ ≥ 1)."}
                  </div>
                </>
              )}

              {statsTab === "GROUPED" && (
                <>
                  {grpRows.map((row, idx) => (
                    <div key={idx} className={styles.modeRow}>
                      <span>[</span>
                      <input
                        className={styles.modeInput}
                        value={row.a}
                        onChange={(e) => {
                          const next = grpRows.map((r, i) =>
                            i === idx ? { ...r, a: e.target.value } : r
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
                            i === idx ? { ...r, b: e.target.value } : r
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
                            i === idx ? { ...r, freq: e.target.value } : r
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
                      const lastA = last ? parseDec(last.a) : 0;
                      const lastB = last ? parseDec(last.b) : 0;
                      const step =
                        Number.isFinite(lastA) && Number.isFinite(lastB) && lastB > lastA
                          ? Number((lastB - lastA).toFixed(6))
                          : 1;
                      const nextA = Number.isFinite(lastB) ? lastB : 0;
                      const nextB = Number((nextA + step).toFixed(6));
                      setGrpRows([
                        ...grpRows,
                        { a: String(nextA), b: String(nextB), freq: "1" },
                      ]);
                    }}
                  >
                    + Thêm nhóm
                  </button>
                  <div className={styles.modeResultBox}>
                    {grouped
                      ? [
                          `Cỡ mẫu n = ${grouped.n}  |  Khoảng biến thiên R = ${formatDecimal(grpRangeR)}`,
                          `Nhóm chứa: Q₁ ∈ ${findQuartileGroup(0.25)}  |  Mₑ ∈ ${findQuartileGroup(0.5)}  |  Q₃ ∈ ${findQuartileGroup(0.75)}`,
                          `Số trung bình x̄ = ${formatDecimal(grouped.mean)}`,
                          `Mốt Mₒ = ${formatDecimal(grouped.mode)}`,
                          `Tứ phân vị: Q₁ = ${formatDecimal(grouped.q1)}  |  Mₑ (Q₂) = ${formatDecimal(grouped.median)}  |  Q₃ = ${formatDecimal(grouped.q3)}`,
                          `Khoảng tứ phân vị ΔQ = Q₃ − Q₁ = ${formatDecimal(grouped.iqr)}`,
                          `Phương sai s² (chia n) = ${formatDecimal(grouped.popVar)}  ⇒  Độ lệch chuẩn s = ${formatDecimal(grouped.popSD)}`,
                          `Phương sai hiệu chỉnh (chia n−1) = ${formatDecimal(grouped.sampleVar)}  ⇒  s' = ${formatDecimal(grouped.sampleSD)}`,
                        ].join("\n")
                      : "Nhập ít nhất 1 nhóm hợp lệ (b > a và tần số nᵢ > 0)."}
                  </div>
                </>
              )}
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
          <div className={styles.wsTitle}>
            {trigTab === "GENERAL"
              ? "Giải phương trình lượng giác (k ∈ ℤ)"
              : "Giải PT lượng giác & lọc nghiệm trên miền"}
          </div>

          <div className={styles.modeRow}>
            <button
              type="button"
              className={`${styles.modeBtn} ${trigTab === "GENERAL" ? styles.modeBtnOn : ""}`}
              onClick={() => {
                setTrigTab("GENERAL");
                setTrigOut(null);
              }}
            >
              Giải PT thường (k ∈ ℤ)
            </button>
            <button
              type="button"
              className={`${styles.modeBtn} ${trigTab === "FILTER" ? styles.modeBtnOn : ""}`}
              onClick={() => {
                setTrigTab("FILTER");
                setTrigOut(null);
              }}
            >
              Lọc nghiệm trên miền
            </button>
          </div>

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
            <input
              className={styles.modeInput}
              placeholder="a"
              value={trigA}
              onChange={(e) => setTrigA(e.target.value)}
            />
            <span>x +</span>
            <input
              className={styles.modeInput}
              placeholder="b"
              value={trigB}
              onChange={(e) => setTrigB(e.target.value)}
            />
            <span>) =</span>
            <input
              className={styles.modeInput}
              placeholder="m"
              value={trigM}
              onChange={(e) => setTrigM(e.target.value)}
            />
          </div>

          {trigTab === "GENERAL" ? (
            <button
              type="button"
              className={styles.modeBtn}
              onClick={() =>
                setTrigOut(solveTrigEquation(trigFn, trigA, trigB, trigM, "0", "2π", true, true))
              }
            >
              Giải PT (tìm họ nghiệm)
            </button>
          ) : (
            <div className={styles.modeRow}>
              <span>Miền x ∈</span>
              <button
                type="button"
                className={styles.modeBtn}
                onClick={() => setTrigIncMin((v) => !v)}
              >
                {trigIncMin ? "[" : "("}
              </button>
              <input
                className={styles.modeInput}
                value={trigMin}
                onChange={(e) => setTrigMin(e.target.value)}
              />
              <span>;</span>
              <input
                className={styles.modeInput}
                value={trigMax}
                onChange={(e) => setTrigMax(e.target.value)}
              />
              <button
                type="button"
                className={styles.modeBtn}
                onClick={() => setTrigIncMax((v) => !v)}
              >
                {trigIncMax ? "]" : ")"}
              </button>
              <button
                type="button"
                className={styles.modeBtn}
                onClick={() =>
                  setTrigOut(
                    solveTrigEquation(
                      trigFn,
                      trigA,
                      trigB,
                      trigM,
                      trigMin,
                      trigMax,
                      trigIncMin,
                      trigIncMax
                    )
                  )
                }
              >
                Giải
              </button>
            </div>
          )}

          {trigOut && (
            <div className={styles.modeResultBox}>
              {!trigOut.ok
                ? trigOut.error
                : (() => {
                    const fmtGen = (s: string) =>
                      s.includes("ℤ") || /\bk\s*∈\s*Z\b/i.test(s) ? s : `${s}  (k ∈ ℤ)`;
                    const genBlock = [
                      "Họ nghiệm tổng quát (với k ∈ ℤ):",
                      ...trigOut.generalSolutions.map((s) => `• ${fmtGen(s)}`),
                    ];
                    if (trigTab === "GENERAL") {
                      return genBlock.join("\n");
                    }
                    return [
                      ...genBlock,
                      "",
                      `Nghiệm thuộc ${trigIncMin ? "[" : "("}${trigMin}; ${trigMax}${
                        trigIncMax ? "]" : ")"
                      } (${trigOut.intervalRoots.length} nghiệm):`,
                      trigOut.intervalRoots.length === 0
                        ? "• Không có nghiệm nào trong miền đã chọn."
                        : trigOut.intervalRoots
                            .map((r, i) => `x${i + 1} = ${r.rad}  (${r.deg})`)
                            .join("\n"),
                    ].join("\n");
                  })()}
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
              <div className={styles.wsTitle}>Hình học trực quan 2D &amp; 3D (Xoay 360°)</div>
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
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset2D(3)}>
                      Tam giác
                    </button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset2D(4)}>
                      Tứ giác
                    </button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset2D(5)}>
                      Ngũ giác
                    </button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset2D(6)}>
                      Lục giác
                    </button>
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
                          setPts2D(
                            pts2D.map((p, i) =>
                              i === idx ? { ...p, x: Number(e.target.value) || 0 } : p
                            )
                          )
                        }
                      />
                      <span>y:</span>
                      <input
                        className={styles.modeInput}
                        value={pt.y}
                        onChange={(e) =>
                          setPts2D(
                            pts2D.map((p, i) =>
                              i === idx ? { ...p, y: Number(e.target.value) || 0 } : p
                            )
                          )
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
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset3D("PYR4")}>
                      Chóp S.ABCD
                    </button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset3D("TETRA")}>
                      Tứ diện
                    </button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset3D("PRISM")}>
                      Lăng trụ
                    </button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset3D("BOX")}>
                      Hình hộp CN
                    </button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset3D("CUBE")}>
                      Lập phương
                    </button>
                    <button type="button" className={styles.modeBtn} onClick={() => applyPreset3D("SPHERE")}>
                      Mặt cầu
                    </button>
                  </div>

                  <Geo3DCanvas points={pts3D} edges={edges3D} sphere={sphere3D} />

                  <div className={styles.modeRow}>
                    <span>P1:</span>
                    <select className={styles.modeInput} value={selP1} onChange={(e) => setSelP1(e.target.value)}>
                      {pNames3D.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                    <span>P2:</span>
                    <select className={styles.modeInput} value={selP2} onChange={(e) => setSelP2(e.target.value)}>
                      {pNames3D.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
                    </select>
                    <span>P3:</span>
                    <select className={styles.modeInput} value={selP3} onChange={(e) => setSelP3(e.target.value)}>
                      {pNames3D.map((n) => (
                        <option key={n} value={n}>
                          {n}
                        </option>
                      ))}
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
                          setEdges3D([
                            ...edges3D,
                            { from: selP1, to: selP2, dashed: customDash, color: "#f97316" },
                          ]);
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
                        setGeo3DMeasure(
                          `Trung điểm ${mName}(${formatDecimal(mid.x)}; ${formatDecimal(mid.y)}; ${formatDecimal(mid.z)})`
                        );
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
                        setGeo3DMeasure(
                          `Trọng tâm ${gName}(${formatDecimal(g.x)}; ${formatDecimal(g.y)}; ${formatDecimal(g.z)})`
                        );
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
                        if (!pl) {
                          setGeo3DMeasure("3 điểm mặt đáy thẳng hàng.");
                          return;
                        }
                        const ang = angleLinePlaneDeg(a, b, pl);
                        const distA = distPointPlane(a, pl);
                        const inter = intersectLinePlane(a, b, pl);
                        setGeo3DMeasure(
                          [
                            `Độ dài ${a.name}${b.name} = ${formatDecimal(
                              Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)
                            )}`,
                            `d(${a.name}, (${baseA.name}${baseB.name}${baseC.name})) = ${formatDecimal(distA)}`,
                            `Góc (${a.name}${b.name}, (${baseA.name}${baseB.name}${baseC.name})) = ${formatDecimal(ang)}°`,
                            inter
                              ? `Giao điểm với mp(${baseA.name}${baseB.name}${baseC.name}): I(${formatDecimal(
                                  inter.x
                                )}; ${formatDecimal(inter.y)}; ${formatDecimal(inter.z)})`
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
                        if (!pl1 || !pl2) {
                          setGeo3DMeasure("Cần chọn 3 điểm không thẳng hàng để tạo mặt phẳng.");
                          return;
                        }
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

                  <div
                    style={{
                      maxHeight: 150,
                      overflowY: "auto",
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                    }}
                  >
                    {pts3D.map((pt, idx) => (
                      <div key={idx} className={styles.modeRow}>
                        <input
                          className={styles.modeInput}
                          style={{ maxWidth: 50 }}
                          value={pt.name}
                          onChange={(e) =>
                            setPts3D(
                              pts3D.map((p, i) => (i === idx ? { ...p, name: e.target.value } : p))
                            )
                          }
                        />
                        <input
                          className={styles.modeInput}
                          value={pt.x}
                          onChange={(e) =>
                            setPts3D(
                              pts3D.map((p, i) =>
                                i === idx ? { ...p, x: Number(e.target.value) || 0 } : p
                              )
                            )
                          }
                        />
                        <input
                          className={styles.modeInput}
                          value={pt.y}
                          onChange={(e) =>
                            setPts3D(
                              pts3D.map((p, i) =>
                                i === idx ? { ...p, y: Number(e.target.value) || 0 } : p
                              )
                            )
                          }
                        />
                        <input
                          className={styles.modeInput}
                          value={pt.z}
                          onChange={(e) =>
                            setPts3D(
                              pts3D.map((p, i) =>
                                i === idx ? { ...p, z: Number(e.target.value) || 0 } : p
                              )
                            )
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
            <button
              type="button"
              className={styles.modeBtn}
              onClick={() => setGraphRange((r) => Math.max(2, r - 2))}
            >
              Phóng to
            </button>
            <button
              type="button"
              className={styles.modeBtn}
              onClick={() => setGraphRange((r) => Math.min(30, r + 2))}
            >
              Thu nhỏ
            </button>
          </div>
          <GraphCanvas
            fxExpr={graphFx}
            gxExpr={graphGx}
            angleMode={angleMode}
            vars={vars}
            range={graphRange}
          />
        </div>
      )}
    </section>
  );
}