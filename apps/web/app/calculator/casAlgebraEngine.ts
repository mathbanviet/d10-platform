import { findAllRootsAberth } from "./polyCasEngine";

// ==================== PHÂN SỐ CHÍNH XÁC BIGINT ====================
export interface Frac {
  n: bigint;
  d: bigint; // luôn > 0
}

const ZERO_B = BigInt(0);
const ONE_B = BigInt(1);
const TEN_B = BigInt(10);

function absBig(a: bigint): bigint {
  return a < ZERO_B ? -a : a;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = absBig(a);
  let y = absBig(b);
  while (y !== ZERO_B) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === ZERO_B ? ONE_B : x;
}

function lcmBig(a: bigint, b: bigint): bigint {
  if (a === ZERO_B || b === ZERO_B) return ZERO_B;
  return absBig((a / gcdBig(a, b)) * b);
}

function makeFrac(n: bigint, d: bigint = ONE_B): Frac {
  if (d === ZERO_B) throw new Error("Lỗi chia cho 0.");
  if (n === ZERO_B) return { n: ZERO_B, d: ONE_B };
  const sign = d < ZERO_B ? -ONE_B : ONE_B;
  const nn = sign * n;
  const dd = absBig(d);
  const g = gcdBig(nn, dd);
  return { n: nn / g, d: dd / g };
}

const F_ZERO: Frac = { n: ZERO_B, d: ONE_B };
const F_ONE: Frac = { n: ONE_B, d: ONE_B };

const fIsZero = (a: Frac): boolean => a.n === ZERO_B;
const fNeg = (a: Frac): Frac => ({ n: -a.n, d: a.d });
const fAdd = (a: Frac, b: Frac): Frac => makeFrac(a.n * b.d + b.n * a.d, a.d * b.d);
const fSub = (a: Frac, b: Frac): Frac => makeFrac(a.n * b.d - b.n * a.d, a.d * b.d);
const fMul = (a: Frac, b: Frac): Frac => makeFrac(a.n * b.n, a.d * b.d);
const fDiv = (a: Frac, b: Frac): Frac => {
  if (b.n === ZERO_B) throw new Error("Lỗi chia cho 0.");
  return makeFrac(a.n * b.d, a.d * b.n);
};

function parseDecimalToFrac(numStr: string): Frac {
  const clean = numStr.replace(/,/g, ".");
  if (!clean.includes(".")) return makeFrac(BigInt(clean), ONE_B);
  const parts = clean.split(".");
  const intPart = parts[0] || "0";
  const decPart = parts[1] || "";
  const den = TEN_B ** BigInt(decPart.length);
  const num = BigInt(intPart + decPart);
  return makeFrac(num, den);
}

function fmtFracPlain(f: Frac): string {
  if (f.d === ONE_B) return f.n.toString();
  return `${f.n.toString()}/${f.d.toString()}`;
}

function fmtFracLatex(f: Frac): string {
  if (f.d === ONE_B) return f.n.toString();
  const sign = f.n < ZERO_B ? "-" : "";
  return `${sign}\\frac{${absBig(f.n).toString()}}{${f.d.toString()}}`;
}

// ==================== ĐA THỨC CHÍNH XÁC (BẬC TĂNG DẦN: c[k] * x^k) ====================
export type ExactPoly = Frac[];

function trimPoly(p: ExactPoly): ExactPoly {
  let end = p.length - 1;
  while (end >= 0 && fIsZero(p[end] ?? F_ZERO)) end--;
  return p.slice(0, end + 1);
}

const pDeg = (p: ExactPoly): number => p.length - 1;
const pIsZero = (p: ExactPoly): boolean => p.length === 0;
const pLead = (p: ExactPoly): Frac => (p.length > 0 ? p[p.length - 1]! : F_ZERO);

function pAdd(a: ExactPoly, b: ExactPoly): ExactPoly {
  const len = Math.max(a.length, b.length);
  const out: ExactPoly = [];
  for (let i = 0; i < len; i++) {
    out.push(fAdd(a[i] ?? F_ZERO, b[i] ?? F_ZERO));
  }
  return trimPoly(out);
}

function pSub(a: ExactPoly, b: ExactPoly): ExactPoly {
  const len = Math.max(a.length, b.length);
  const out: ExactPoly = [];
  for (let i = 0; i < len; i++) {
    out.push(fSub(a[i] ?? F_ZERO, b[i] ?? F_ZERO));
  }
  return trimPoly(out);
}

function pNeg(a: ExactPoly): ExactPoly {
  return a.map(fNeg);
}

function pScale(a: ExactPoly, c: Frac): ExactPoly {
  if (fIsZero(c)) return [];
  return trimPoly(a.map((v) => fMul(v, c)));
}

function pMul(a: ExactPoly, b: ExactPoly): ExactPoly {
  if (pIsZero(a) || pIsZero(b)) return [];
  const out: ExactPoly = Array.from({ length: a.length + b.length - 1 }, () => F_ZERO);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      out[i + j] = fAdd(out[i + j]!, fMul(a[i]!, b[j]!));
    }
  }
  return trimPoly(out);
}

function pPow(base: ExactPoly, exp: number): ExactPoly {
  if (!Number.isInteger(exp) || exp < 0) {
    throw new Error("Số mũ của đa thức phải là số nguyên không âm (0, 1, 2, ...).");
  }
  if (exp > 12) {
    throw new Error("Số mũ tối đa hỗ trợ khai triển là 12.");
  }
  let res: ExactPoly = [F_ONE];
  let b = base;
  let k = exp;
  while (k > 0) {
    if (k & 1) res = pMul(res, b);
    b = pMul(b, b);
    k >>= 1;
  }
  return res;
}

function pDivMod(P: ExactPoly, Q: ExactPoly): { quot: ExactPoly; rem: ExactPoly } {
  if (pIsZero(Q)) throw new Error("Không thể chia cho đa thức 0.");
  const rem = [...P];
  const dQ = pDeg(Q);
  const lQ = pLead(Q);
  if (pDeg(rem) < dQ) return { quot: [], rem };

  const quot: ExactPoly = Array.from({ length: pDeg(rem) - dQ + 1 }, () => F_ZERO);
  for (let i = pDeg(rem); i >= dQ; i--) {
    const cur = rem[i] ?? F_ZERO;
    if (fIsZero(cur)) continue;
    const q = fDiv(cur, lQ);
    const shift = i - dQ;
    quot[shift] = q;
    for (let j = 0; j <= dQ; j++) {
      rem[shift + j] = fSub(rem[shift + j] ?? F_ZERO, fMul(q, Q[j] ?? F_ZERO));
    }
  }
  return { quot: trimPoly(quot), rem: trimPoly(rem) };
}

function pEval(P: ExactPoly, x: Frac): Frac {
  let acc = F_ZERO;
  for (let i = P.length - 1; i >= 0; i--) {
    acc = fAdd(fMul(acc, x), P[i] ?? F_ZERO);
  }
  return acc;
}

// ==================== ĐỊNH DẠNG CHUỖI ĐẸP & LATEX ====================
const SUP_MAP: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
};

function toSup(n: number): string {
  return String(n)
    .split("")
    .map((c) => SUP_MAP[c] ?? c)
    .join("");
}

export function formatExactPoly(P: ExactPoly, v = "x"): string {
  if (pIsZero(P)) return "0";
  const parts: string[] = [];
  for (let deg = P.length - 1; deg >= 0; deg--) {
    const c = P[deg] ?? F_ZERO;
    if (fIsZero(c)) continue;
    const neg = c.n < ZERO_B;
    const absC: Frac = { n: absBig(c.n), d: c.d };
    const sign = neg ? (parts.length === 0 ? "−" : " − ") : parts.length === 0 ? "" : " + ";
    const isOne = absC.n === ONE_B && absC.d === ONE_B;
    const coefText =
      deg > 0 && isOne
        ? ""
        : absC.d === ONE_B
        ? absC.n.toString()
        : deg > 0
        ? `(${absC.n.toString()}/${absC.d.toString()})`
        : `${absC.n.toString()}/${absC.d.toString()}`;
    const varText = deg === 0 ? "" : deg === 1 ? v : `${v}${toSup(deg)}`;
    parts.push(`${sign}${coefText}${varText}`);
  }
  return parts.join("") || "0";
}

export function formatExactPolyLatex(P: ExactPoly, v = "x"): string {
  if (pIsZero(P)) return "0";
  const parts: string[] = [];
  for (let deg = P.length - 1; deg >= 0; deg--) {
    const c = P[deg] ?? F_ZERO;
    if (fIsZero(c)) continue;
    const neg = c.n < ZERO_B;
    const absC: Frac = { n: absBig(c.n), d: c.d };
    const sign = neg ? (parts.length === 0 ? "-" : " - ") : parts.length === 0 ? "" : " + ";
    const isOne = absC.n === ONE_B && absC.d === ONE_B;
    const coefText = deg > 0 && isOne ? "" : fmtFracLatex(absC);
    const varText = deg === 0 ? "" : deg === 1 ? v : `${v}^{${deg}}`;
    parts.push(`${sign}${coefText}${varText}`);
  }
  return parts.join("") || "0";
}

// ==================== PARSER BIỂU THỨC ĐA THỨC TỰ DO ====================
type Tok =
  | { type: "NUM"; raw: string }
  | { type: "VAR"; name: string }
  | { type: "OP"; op: string }
  | { type: "LP" }
  | { type: "RP" };

export function parsePolyExpression(raw: string): { poly: ExactPoly; variable: string } {
  const s = raw
    .trim()
    .replace(/\s+/g, "")
    .replace(/×/g, "*")
    .replace(/·/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/⁴/g, "^4")
    .replace(/⁵/g, "^5");

  if (!s) throw new Error("Hãy nhập biểu thức đa thức (VD: (2x - 3)^4 hoặc x^5 - 1).");

  const rawToks: Tok[] = [];
  let detectedVar = "";
  let i = 0;

  while (i < s.length) {
    const ch = s.charAt(i);
    if (/[0-9.,]/.test(ch)) {
      let num = "";
      while (i < s.length && /[0-9.,]/.test(s.charAt(i))) num += s.charAt(i++);
      if ((num.match(/[.,]/g) ?? []).length > 1) {
        throw new Error(`Số không hợp lệ: ${num}`);
      }
      rawToks.push({ type: "NUM", raw: num });
    } else if (/[a-zA-Z]/.test(ch)) {
      const name = ch.toLowerCase();
      if (detectedVar && detectedVar !== name) {
        throw new Error(
          `Xưởng CAS hiện xử lý đa thức 1 biến (đang thấy cả '${detectedVar}' và '${name}').`
        );
      }
      detectedVar = name;
      rawToks.push({ type: "VAR", name });
      i++;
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
      throw new Error(`Ký tự không hợp lệ trong đa thức: '${ch}'`);
    }
  }

  // Tự chèn phép nhân ngầm: 2x, 3(x+1), (x+1)(x-2), x(x-1)
  const toks: Tok[] = [];
  for (const curr of rawToks) {
    const prev = toks[toks.length - 1];
    const prevIsVal = prev && (prev.type === "NUM" || prev.type === "VAR" || prev.type === "RP");
    const currIsVal = curr.type === "VAR" || curr.type === "LP";
    if (prevIsVal && currIsVal) toks.push({ type: "OP", op: "*" });
    toks.push(curr);
  }

  let pos = 0;
  const peek = (): Tok | undefined => toks[pos];
  const consume = (): Tok | undefined => toks[pos++];

  const parseExpr = (): ExactPoly => {
    let left = parseTerm();
    while (true) {
      const t = peek();
      if (!t || t.type !== "OP" || (t.op !== "+" && t.op !== "-")) break;
      consume();
      const right = parseTerm();
      left = t.op === "+" ? pAdd(left, right) : pSub(left, right);
    }
    return left;
  };

  const parseTerm = (): ExactPoly => {
    let left = parseUnary();
    while (true) {
      const t = peek();
      if (!t || t.type !== "OP" || (t.op !== "*" && t.op !== "/")) break;
      consume();
      const right = parseUnary();
      if (t.op === "*") {
        left = pMul(left, right);
      } else {
        if (pIsZero(right)) throw new Error("Lỗi chia cho 0.");
        if (pDeg(right) === 0) {
          left = pScale(left, fDiv(F_ONE, right[0]!));
        } else {
          const { quot, rem } = pDivMod(left, right);
          if (!pIsZero(rem)) {
            throw new Error(
              "Phép chia đa thức này có dư — hãy chuyển sang tab 'Chia đa thức' hoặc 'Tách phân thức'."
            );
          }
          left = quot;
        }
      }
    }
    return left;
  };

  const parseUnary = (): ExactPoly => {
    const t = peek();
    if (t && t.type === "OP" && (t.op === "+" || t.op === "-")) {
      consume();
      const v = parseUnary();
      return t.op === "-" ? pNeg(v) : v;
    }
    return parsePow();
  };

  const parsePow = (): ExactPoly => {
    const base = parsePrimary();
    const t = peek();
    if (t && t.type === "OP" && t.op === "^") {
      consume();
      const expPoly = parseUnary();
      if (pDeg(expPoly) > 0) {
        throw new Error("Số mũ của đa thức phải là số nguyên không âm.");
      }
      const expFrac = expPoly[0] ?? F_ZERO;
      if (expFrac.d !== ONE_B || expFrac.n < ZERO_B) {
        throw new Error("Số mũ của đa thức phải là số nguyên không âm.");
      }
      return pPow(base, Number(expFrac.n));
    }
    return base;
  };

  const parsePrimary = (): ExactPoly => {
    const t = consume();
    if (!t) throw new Error("Biểu thức chưa hoàn chỉnh.");
    if (t.type === "NUM") return trimPoly([parseDecimalToFrac(t.raw)]);
    if (t.type === "VAR") return [F_ZERO, F_ONE];
    if (t.type === "LP") {
      const v = parseExpr();
      if (peek()?.type === "RP") consume();
      return v;
    }
    throw new Error("Lỗi cú pháp đa thức.");
  };

  const poly = parseExpr();
  if (pos < toks.length) throw new Error("Thừa ký tự hoặc dấu ngoặc ở cuối biểu thức.");
  return { poly, variable: detectedVar || "x" };
}

// ==================== PHÂN TÍCH NHÂN TỬ CHÍNH XÁC TRÊN Q ====================
// Đa thức nguyên bậc giảm dần (dùng nội bộ để tách nhân tử trên Q)
function toPrimitiveBigDesc(P: ExactPoly): { content: Frac; prim: bigint[] } {
  if (pIsZero(P)) return { content: F_ZERO, prim: [] };
  let lcmD = ONE_B;
  for (const c of P) lcmD = lcmBig(lcmD, c.d);

  const desc: bigint[] = [];
  for (let i = P.length - 1; i >= 0; i--) {
    const c = P[i] ?? F_ZERO;
    desc.push((c.n * lcmD) / c.d);
  }

  let g = ZERO_B;
  for (const v of desc) g = g === ZERO_B ? absBig(v) : gcdBig(g, v);
  if (g === ZERO_B) g = ONE_B;

  const sign = (desc[0] ?? ONE_B) < ZERO_B ? -ONE_B : ONE_B;
  const prim = desc.map((v) => (sign * v) / g);
  const content = makeFrac(sign * g, lcmD);
  return { content, prim };
}

function bigDescToExactPoly(desc: bigint[]): ExactPoly {
  const out: ExactPoly = [];
  for (let i = desc.length - 1; i >= 0; i--) {
    out.push(makeFrac(desc[i] ?? ZERO_B, ONE_B));
  }
  return trimPoly(out);
}

function divideBigPolyDescExact(P: bigint[], D: bigint[]): bigint[] | null {
  const n = P.length - 1;
  const m = D.length - 1;
  if (m <= 0 || m > n) return null;
  const dLead = D[0] ?? ZERO_B;
  if (dLead === ZERO_B) return null;

  const rem = [...P];
  const quot: bigint[] = [];
  for (let i = 0; i <= n - m; i++) {
    const cur = rem[i] ?? ZERO_B;
    if (cur % dLead !== ZERO_B) return null;
    const q = cur / dLead;
    quot.push(q);
    for (let j = 0; j <= m; j++) {
      rem[i + j] = (rem[i + j] ?? ZERO_B) - q * (D[j] ?? ZERO_B);
    }
  }
  for (let i = n - m + 1; i <= n; i++) {
    if ((rem[i] ?? ZERO_B) !== ZERO_B) return null;
  }
  return quot;
}

function approxRatNum(x: number, maxDen = 500, tol = 1e-5): { p: bigint; q: bigint } | null {
  if (!Number.isFinite(x)) return null;
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  if (ax < tol) return { p: ZERO_B, q: ONE_B };
  let h1 = 1, h2 = 0, k1 = 0, k2 = 1, b = ax;
  for (let iter = 0; iter < 20; iter++) {
    const a = Math.floor(b);
    const h = a * h1 + h2;
    const k = a * k1 + k2;
    if (k > maxDen) break;
    h2 = h1; h1 = h; k2 = k1; k1 = k;
    if (Math.abs(ax - h1 / k1) <= tol * Math.max(1, ax)) {
      const bp = BigInt(sign * h1);
      const bq = BigInt(k1);
      const g = gcdBig(bp, bq);
      return { p: bp / g, q: bq / g };
    }
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }
  return Math.abs(ax - h1 / k1) <= tol * Math.max(1, ax)
    ? { p: BigInt(sign * h1), q: BigInt(k1) }
    : null;
}

function getSmallDivisors(n: number, limit = 40): number[] {
  const an = Math.abs(Math.round(n));
  if (an === 0) return [1];
  const out: number[] = [];
  const lim = Math.min(Math.floor(Math.sqrt(an)), 2000);
  for (let i = 1; i <= lim; i++) {
    if (an % i === 0) {
      out.push(i);
      if (i * i !== an) out.push(an / i);
      if (out.length >= limit) break;
    }
  }
  return out.sort((a, b) => a - b);
}

export interface FactorGroup {
  poly: ExactPoly;
  power: number;
}

export interface FactorizationResult {
  content: Frac;
  groups: FactorGroup[];
  steps: string[];
}

export function factorExactPolyOverQ(P: ExactPoly, v = "x"): FactorizationResult {
  if (pIsZero(P)) return { content: F_ZERO, groups: [], steps: [] };
  if (pDeg(P) === 0) return { content: P[0]!, groups: [], steps: [] };

  const { content, prim } = toPrimitiveBigDesc(P);
  let rem = [...prim];
  const rawFactors: bigint[][] = [];
  const steps: string[] = [];

  // 1. Tách nhân tử x (nghiệm 0)
  let zeroCount = 0;
  while (rem.length > 1 && (rem[rem.length - 1] ?? ZERO_B) === ZERO_B) {
    rawFactors.push([ONE_B, ZERO_B]);
    rem = rem.slice(0, -1);
    zeroCount++;
  }
  if (zeroCount > 0) {
    steps.push(`Đặt nhân tử chung ${zeroCount === 1 ? v : `${v}${toSup(zeroCount)}`}.`);
  }

  // 2. Tách nhân tử bậc 1 (q*x - p)
  let foundLinear = true;
  while (foundLinear && rem.length > 1) {
    foundLinear = false;
    const cands = new Map<string, { p: bigint; q: bigint }>();

    const numDesc = rem.map((b) => Number(b));
    if (numDesc.every((x) => Number.isFinite(x))) {
      const roots = findAllRootsAberth(numDesc);
      for (const r of roots) {
        if (Math.abs(r.im) < 1e-4) {
          const rat = approxRatNum(r.re);
          if (rat) cands.set(`${rat.p}/${rat.q}`, rat);
        }
      }
    }

    const leadNum = Math.abs(Number(rem[0] ?? ONE_B));
    const constNum = Math.abs(Number(rem[rem.length - 1] ?? ZERO_B));
    if (leadNum <= 120 && constNum <= 1500 && constNum > 0) {
      const ps = getSmallDivisors(constNum, 32);
      const qs = getSmallDivisors(leadNum, 16);
      for (const p of ps) {
        for (const q of qs) {
          const bp = BigInt(p);
          const bq = BigInt(q);
          if (gcdBig(bp, bq) === ONE_B) {
            cands.set(`${p}/${q}`, { p: bp, q: bq });
            cands.set(`${-p}/${q}`, { p: -bp, q: bq });
          }
        }
      }
    }

    for (const { p, q } of cands.values()) {
      const lin = [q, -p];
      const next = divideBigPolyDescExact(rem, lin);
      if (next) {
        rawFactors.push(lin);
        const rText = fmtFracPlain(makeFrac(p, q));
        steps.push(`Tìm thấy nghiệm hữu tỉ ${v} = ${rText} ⇒ tách nhân tử (${formatExactPoly(bigDescToExactPoly(lin), v)}).`);
        rem = next;
        foundLinear = true;
        break;
      }
    }
  }

  // 3. Tách nhân tử bậc 2 trên Q (VD: x⁴ + 4 = (x² − 2x + 2)(x² + 2x + 2))
  let foundQuad = true;
  while (foundQuad && rem.length - 1 >= 4) {
    foundQuad = false;
    const numDesc = rem.map((b) => Number(b));
    if (!numDesc.every((x) => Number.isFinite(x))) break;
    const roots = findAllRootsAberth(numDesc);
    const lead = Math.abs(Number(rem[0] ?? ONE_B));

    outerQ: for (let i = 0; i < roots.length; i++) {
      for (let j = i + 1; j < roots.length; j++) {
        const r1 = roots[i]!;
        const r2 = roots[j]!;
        const sumRe = r1.re + r2.re;
        const sumIm = r1.im + r2.im;
        const prodRe = r1.re * r2.re - r1.im * r2.im;
        const prodIm = r1.re * r2.im + r1.im * r2.re;
        if (Math.abs(sumIm) > 1e-4 || Math.abs(prodIm) > 1e-4) continue;

        const c1f = -lead * sumRe;
        const c0f = lead * prodRe;
        const c1 = Math.round(c1f);
        const c0 = Math.round(c0f);
        if (Math.abs(c1f - c1) > 1e-3 || Math.abs(c0f - c0) > 1e-3) continue;

        const b2 = BigInt(Math.round(lead));
        const b1 = BigInt(c1);
        const b0 = BigInt(c0);
        const g = gcdBig(gcdBig(b2, b1), b0);
        const quad = [b2 / g, b1 / g, b0 / g];
        const next = divideBigPolyDescExact(rem, quad);
        if (next) {
          rawFactors.push(quad);
          steps.push(`Tách nhân tử bậc 2 trên ℚ: (${formatExactPoly(bigDescToExactPoly(quad), v)}).`);
          rem = next;
          foundQuad = true;
          break outerQ;
        }
      }
    }
  }

  // 4. Tách nhân tử bậc 3 trên Q khi bậc còn lại >= 6
  let foundCubic = true;
  while (foundCubic && rem.length - 1 >= 6) {
    foundCubic = false;
    const numDesc = rem.map((b) => Number(b));
    if (!numDesc.every((x) => Number.isFinite(x))) break;
    const roots = findAllRootsAberth(numDesc);
    const lead = Math.abs(Number(rem[0] ?? ONE_B));

    outerC: for (let i = 0; i < roots.length; i++) {
      for (let j = i + 1; j < roots.length; j++) {
        for (let k = j + 1; k < roots.length; k++) {
          const r1 = roots[i]!, r2 = roots[j]!, r3 = roots[k]!;
          const e1Re = r1.re + r2.re + r3.re;
          const e1Im = r1.im + r2.im + r3.im;
          const p12Re = r1.re * r2.re - r1.im * r2.im;
          const p12Im = r1.re * r2.im + r1.im * r2.re;
          const p23Re = r2.re * r3.re - r2.im * r3.im;
          const p23Im = r2.re * r3.im + r2.im * r3.re;
          const p31Re = r3.re * r1.re - r3.im * r1.im;
          const p31Im = r3.re * r1.im + r3.im * r1.re;
          const e2Re = p12Re + p23Re + p31Re;
          const e2Im = p12Im + p23Im + p31Im;
          const e3Re = p12Re * r3.re - p12Im * r3.im;
          const e3Im = p12Re * r3.im + p12Im * r3.re;
          if (Math.abs(e1Im) > 1e-4 || Math.abs(e2Im) > 1e-4 || Math.abs(e3Im) > 1e-4) continue;

          const c2f = -lead * e1Re, c1f = lead * e2Re, c0f = -lead * e3Re;
          const c2 = Math.round(c2f), c1 = Math.round(c1f), c0 = Math.round(c0f);
          if (Math.abs(c2f - c2) > 1e-3 || Math.abs(c1f - c1) > 1e-3 || Math.abs(c0f - c0) > 1e-3) continue;

          const b3 = BigInt(Math.round(lead));
          const b2 = BigInt(c2);
          const b1 = BigInt(c1);
          const b0 = BigInt(c0);
          const g = gcdBig(gcdBig(gcdBig(b3, b2), b1), b0);
          const cubic = [b3 / g, b2 / g, b1 / g, b0 / g];
          const next = divideBigPolyDescExact(rem, cubic);
          if (next) {
            rawFactors.push(cubic);
            steps.push(`Tách nhân tử bậc 3 trên ℚ: (${formatExactPoly(bigDescToExactPoly(cubic), v)}).`);
            rem = next;
            foundCubic = true;
            break outerC;
          }
        }
      }
    }
  }

  if (rem.length > 1) {
    // Chuẩn hóa dấu hệ số đầu dương
    if ((rem[0] ?? ONE_B) < ZERO_B) rem = rem.map((x) => -x);
    rawFactors.push(rem);
  }

  // Gom các nhân tử giống nhau và tính lại hệ số tỉ lệ chính xác
  const grouped = new Map<string, { poly: ExactPoly; power: number }>();
  let prodLead = F_ONE;
  for (const fDesc of rawFactors) {
    const ep = bigDescToExactPoly(fDesc);
    prodLead = fMul(prodLead, pLead(ep));
    const key = fDesc.map((b) => b.toString()).join(",");
    const prev = grouped.get(key);
    if (prev) prev.power++;
    else grouped.set(key, { poly: ep, power: 1 });
  }

  const exactScale = fDiv(pLead(P), prodLead);
  const groups = Array.from(grouped.values()).sort((a, b) => pDeg(a.poly) - pDeg(b.poly));
  void content;
  return { content: exactScale, groups, steps };
}

function formatFactorizedPlain(res: FactorizationResult, v = "x"): string {
  if (res.groups.length === 0) return fmtFracPlain(res.content);
  const scale = res.content;
  let prefix = "";
  if (scale.n === -ONE_B && scale.d === ONE_B) prefix = "−";
  else if (!(scale.n === ONE_B && scale.d === ONE_B)) {
    prefix = scale.d === ONE_B ? `${scale.n.toString()}` : `(${fmtFracPlain(scale)})`;
  }

  const body = res.groups
    .map(({ poly, power }) => {
      const isMonoX = pDeg(poly) === 1 && fIsZero(poly[0] ?? F_ZERO) && poly[1]?.n === ONE_B && poly[1]?.d === ONE_B;
      const base = isMonoX ? v : `(${formatExactPoly(poly, v)})`;
      return power > 1 ? `${base}${toSup(power)}` : base;
    })
    .join("");
  return `${prefix}${body}`;
}

function formatFactorizedLatex(res: FactorizationResult, v = "x"): string {
  if (res.groups.length === 0) return fmtFracLatex(res.content);
  const scale = res.content;
  let prefix = "";
  if (scale.n === -ONE_B && scale.d === ONE_B) prefix = "-";
  else if (!(scale.n === ONE_B && scale.d === ONE_B)) prefix = fmtFracLatex(scale);

  const body = res.groups
    .map(({ poly, power }) => {
      const isMonoX = pDeg(poly) === 1 && fIsZero(poly[0] ?? F_ZERO) && poly[1]?.n === ONE_B && poly[1]?.d === ONE_B;
      const base = isMonoX ? v : `(${formatExactPolyLatex(poly, v)})`;
      return power > 1 ? `${base}^{${power}}` : base;
    })
    .join("");
  return `${prefix}${body}`;
}

// ==================== GIẢI HỆ TUYẾN TÍNH CHÍNH XÁC TRÊN Q (GAUSS-JORDAN) ====================
function solveExactLinearSystem(A: Frac[][], b: Frac[]): Frac[] | null {
  const n = b.length;
  const M: Frac[][] = A.map((row, r) => [...row, b[r] ?? F_ZERO]);

  for (let col = 0; col < n; col++) {
    let pivot = -1;
    for (let r = col; r < n; r++) {
      if (!fIsZero(M[r]?.[col] ?? F_ZERO)) {
        pivot = r;
        break;
      }
    }
    if (pivot === -1) return null;
    if (pivot !== col) {
      const tmp = M[col]!;
      M[col] = M[pivot]!;
      M[pivot] = tmp;
    }

    const pivVal = M[col]![col]!;
    for (let j = col; j <= n; j++) {
      M[col]![j] = fDiv(M[col]![j]!, pivVal);
    }

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r]![col]!;
      if (fIsZero(factor)) continue;
      for (let j = col; j <= n; j++) {
        M[r]![j] = fSub(M[r]![j]!, fMul(factor, M[col]![j]!));
      }
    }
  }

  return M.map((row) => row[n] ?? F_ZERO);
}

// ==================== 4 HÀM CÔNG KHAI CHO TÍNH NĂNG 27 ====================
export interface CasToolOutput {
  ok: boolean;
  text: string;
  latex: string;
  error?: string;
}

// 1. KHAI TRIỂN (EXPAND)
export function casExpand(raw: string): CasToolOutput {
  try {
    const { poly, variable } = parsePolyExpression(raw);
    const expanded = formatExactPoly(poly, variable);
    const latex = formatExactPolyLatex(poly, variable);
    const deg = pDeg(poly);
    const pAt1 = pEval(poly, F_ONE);
    const lines = [
      `Kết quả khai triển:`,
      `P(${variable}) = ${expanded}`,
      "",
      `• Bậc đa thức: ${deg < 0 ? "Không xác định (đa thức 0)" : deg}`,
      `• Hệ số cao nhất: ${deg < 0 ? "0" : fmtFracPlain(pLead(poly))}  |  Hệ số tự do: ${fmtFracPlain(poly[0] ?? F_ZERO)}`,
      `• Tổng các hệ số P(1) = ${fmtFracPlain(pAt1)}`,
    ];
    return { ok: true, text: lines.join("\n"), latex };
  } catch (err) {
    return { ok: false, text: "", latex: "", error: err instanceof Error ? err.message : "Lỗi khai triển." };
  }
}

// 2. PHÂN TÍCH NHÂN TỬ (FACTOR)
export function casFactor(raw: string): CasToolOutput {
  try {
    const { poly, variable } = parsePolyExpression(raw);
    if (pIsZero(poly)) {
      return { ok: true, text: "0 = 0", latex: "0" };
    }
    const expanded = formatExactPoly(poly, variable);
    const fac = factorExactPolyOverQ(poly, variable);
    const facStr = formatFactorizedPlain(fac, variable);
    const facLatex = formatFactorizedLatex(fac, variable);

    const totalFactors = fac.groups.reduce((s, g) => s + g.power, 0);
    const isIrreducible = totalFactors <= 1 && pDeg(poly) >= 1;

    const lines = [
      `Dạng rút gọn: ${expanded}`,
      isIrreducible
        ? `Phân tích trên ℚ: ${facStr}  (Bất khả quy trên ℚ)`
        : `Phân tích trên ℚ: ${facStr}`,
    ];
    if (fac.steps.length > 0) {
      lines.push("", "Các bước phân tích:");
      fac.steps.forEach((st) => lines.push(`• ${st}`));
    }
    return { ok: true, text: lines.join("\n"), latex: facLatex };
  } catch (err) {
    return { ok: false, text: "", latex: "", error: err instanceof Error ? err.message : "Lỗi phân tích nhân tử." };
  }
}

// 3. CHIA ĐA THỨC & SƠ ĐỒ HORNER (POLYDIV)
export function casPolyDivide(rawP: string, rawQ: string): CasToolOutput {
  try {
    const pRes = parsePolyExpression(rawP);
    const qRes = parsePolyExpression(rawQ);
    const v = pRes.variable || qRes.variable || "x";
    if (pIsZero(qRes.poly)) throw new Error("Đa thức chia Q(x) phải khác 0.");

    const { quot, rem } = pDivMod(pRes.poly, qRes.poly);
    const pStr = formatExactPoly(pRes.poly, v);
    const qStr = formatExactPoly(qRes.poly, v);
    const hStr = formatExactPoly(quot, v);
    const rStr = formatExactPoly(rem, v);

    const lines: string[] = [
      `P(${v}) = ${pStr}`,
      `Q(${v}) = ${qStr}`,
      "",
      `• Thương H(${v}) = ${hStr}`,
      `• Số dư  R(${v}) = ${rStr}${pIsZero(rem) ? "  ⇒ Chia hết!" : ""}`,
      "",
      pIsZero(rem)
        ? `Đẳng thức: ${pStr} = (${qStr})(${hStr})`
        : `Đẳng thức: ${pStr} = (${qStr})(${hStr}) + (${rStr})`,
    ];

    // Tự động lập bảng Sơ đồ Horner khi Q(x) là bậc nhất a*x + b
    if (pDeg(qRes.poly) === 1 && pDeg(pRes.poly) >= 1) {
      const a = qRes.poly[1]!;
      const b = qRes.poly[0] ?? F_ZERO;
      const c = fNeg(fDiv(b, a)); // nghiệm c = -b/a

      const pDesc: Frac[] = [];
      for (let i = pRes.poly.length - 1; i >= 0; i--) pDesc.push(pRes.poly[i] ?? F_ZERO);

      const hornerRow: Frac[] = [];
      let acc = F_ZERO;
      for (const coef of pDesc) {
        acc = fAdd(fMul(acc, c), coef);
        hornerRow.push(acc);
      }

      const cText = fmtFracPlain(c);
      const colW = Math.max(
        5,
        cText.length + 1,
        ...pDesc.map((x) => fmtFracPlain(x).length + 1),
        ...hornerRow.map((x) => fmtFracPlain(x).length + 1)
      );
      const pad = (t: string) => t.padStart(colW, " ");
      const line1 = `${"".padStart(colW, " ")} | ${pDesc.map((x) => pad(fmtFracPlain(x))).join(" ")}`;
      const line2 = `${pad(cText)} | ${hornerRow.map((x) => pad(fmtFracPlain(x))).join(" ")}`;
      const sep = "─".repeat(Math.min(54, line1.length));

      lines.push("", `Sơ đồ Horner (với nghiệm c = ${cText}):`, line1, sep, line2);
      if (!(a.n === ONE_B && a.d === ONE_B)) {
        lines.push(`(Lưu ý: Vì hệ số đầu của Q(${v}) là ${fmtFracPlain(a)}, hệ số thương H(${v}) bằng dòng Horner chia cho ${fmtFracPlain(a)}.)`);
      }
    }

    const pLat = formatExactPolyLatex(pRes.poly, v);
    const qLat = formatExactPolyLatex(qRes.poly, v);
    const hLat = formatExactPolyLatex(quot, v);
    const rLat = formatExactPolyLatex(rem, v);
    const latex = pIsZero(rem)
      ? `\\frac{${pLat}}{${qLat}} = ${hLat}`
      : `\\frac{${pLat}}{${qLat}} = ${hLat} + \\frac{${rLat}}{${qLat}}`;

    return { ok: true, text: lines.join("\n"), latex };
  } catch (err) {
    return { ok: false, text: "", latex: "", error: err instanceof Error ? err.message : "Lỗi chia đa thức." };
  }
}

// 4. TÁCH PHÂN THỨC HỮU TỈ (PARTIAL FRACTIONS)
export function casPartialFractions(rawNum: string, rawDen: string): CasToolOutput {
  try {
    const pRes = parsePolyExpression(rawNum);
    const qRes = parsePolyExpression(rawDen);
    const v = pRes.variable || qRes.variable || "x";
    if (pIsZero(qRes.poly)) throw new Error("Mẫu thức Q(x) phải khác 0.");

    const { quot, rem } = pDivMod(pRes.poly, qRes.poly);

    if (pIsZero(rem)) {
      const hStr = formatExactPoly(quot, v);
      return {
        ok: true,
        text: `Phân thức rút gọn thành đa thức (chia hết):\n(${formatExactPoly(pRes.poly, v)}) / (${formatExactPoly(qRes.poly, v)}) = ${hStr}`,
        latex: `\\frac{${formatExactPolyLatex(pRes.poly, v)}}{${formatExactPolyLatex(qRes.poly, v)}} = ${formatExactPolyLatex(quot, v)}`,
      };
    }

    const fac = factorExactPolyOverQ(qRes.poly, v);
    const maxFacDeg = fac.groups.reduce((m, g) => Math.max(m, pDeg(g.poly)), 0);

    if (maxFacDeg > 2) {
      return {
        ok: true,
        text: [
          `Mẫu thức phân tích trên ℚ: ${formatFactorizedPlain(fac, v)}`,
          !pIsZero(quot) ? `Phần nguyên: ${formatExactPoly(quot, v)}` : "",
          `Mẫu còn nhân tử bậc ${maxFacDeg} bất khả quy trên ℚ nên giữ nguyên dạng tối giản trên ℚ.`,
        ]
          .filter(Boolean)
          .join("\n"),
        latex: `\\frac{${formatExactPolyLatex(pRes.poly, v)}}{${formatFactorizedLatex(fac, v)}}`,
      };
    }

    // Q(x) = scale * prod(F_i^{m_i}) -> đưa 1/scale lên tử R'(x) = R(x) / scale
    const remScaled = pScale(rem, fDiv(F_ONE, fac.content));
    const qProd = pScale(qRes.poly, fDiv(F_ONE, fac.content));
    const n = pDeg(qProd);

    // Tạo các phần tử cơ sở (mỗi phần tử ứng với 1 ẩn số trong hệ phương trình)
    interface BasisSlot {
      groupIdx: number;
      power: number;
      kind: "CONST" | "LIN_X";
      numerPoly: ExactPoly;
    }

    const slots: BasisSlot[] = [];
    for (let gi = 0; gi < fac.groups.length; gi++) {
      const g = fac.groups[gi]!;
      const degF = pDeg(g.poly);
      for (let k = 1; k <= g.power; k++) {
        const denomPart = pPow(g.poly, k);
        const coFactor = pDivMod(qProd, denomPart).quot;
        if (degF === 1) {
          slots.push({ groupIdx: gi, power: k, kind: "CONST", numerPoly: coFactor });
        } else {
          // Bậc 2: (B*x + C) / F^k
          slots.push({ groupIdx: gi, power: k, kind: "LIN_X", numerPoly: pMul([F_ZERO, F_ONE], coFactor) });
          slots.push({ groupIdx: gi, power: k, kind: "CONST", numerPoly: coFactor });
        }
      }
    }

    if (slots.length !== n) {
      throw new Error("Không lập được hệ tách phân thức.");
    }

    const A: Frac[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => F_ZERO));
    const b: Frac[] = Array.from({ length: n }, (_, deg) => remScaled[deg] ?? F_ZERO);

    for (let col = 0; col < n; col++) {
      const np = slots[col]!.numerPoly;
      for (let row = 0; row < n; row++) {
        A[row]![col] = np[row] ?? F_ZERO;
      }
    }

    const sol = solveExactLinearSystem(A, b);
    if (!sol) throw new Error("Hệ tách phân thức suy biến.");

    const termsPlain: string[] = [];
    const termsLatex: string[] = [];

    if (!pIsZero(quot)) {
      termsPlain.push(formatExactPoly(quot, v));
      termsLatex.push(formatExactPolyLatex(quot, v));
    }

    let idx = 0;
    for (let gi = 0; gi < fac.groups.length; gi++) {
      const g = fac.groups[gi]!;
      const degF = pDeg(g.poly);
      const basePlain = formatExactPoly(g.poly, v);
      const baseLatex = formatExactPolyLatex(g.poly, v);

      for (let k = 1; k <= g.power; k++) {
        const denPlain = k === 1 ? `(${basePlain})` : `(${basePlain})${toSup(k)}`;
        const denLatex = k === 1 ? baseLatex : `(${baseLatex})^{${k}}`;

        if (degF === 1) {
          const coef = sol[idx++] ?? F_ZERO;
          if (!fIsZero(coef)) {
            const neg = coef.n < ZERO_B;
            const absCoef: Frac = { n: absBig(coef.n), d: coef.d };
            const signP = neg ? (termsPlain.length === 0 ? "−" : " − ") : termsPlain.length === 0 ? "" : " + ";
            const signL = neg ? (termsLatex.length === 0 ? "-" : " - ") : termsLatex.length === 0 ? "" : " + ";
            const numP = absCoef.d === ONE_B ? absCoef.n.toString() : `(${fmtFracPlain(absCoef)})`;
            const fracL =
              absCoef.d === ONE_B
                ? `\\frac{${absCoef.n.toString()}}{${denLatex}}`
                : `\\frac{${absCoef.n.toString()}}{${absCoef.d.toString()}(${baseLatex})${k > 1 ? `^{${k}}` : ""}}`;
            termsPlain.push(`${signP}${numP}/${denPlain}`);
            termsLatex.push(`${signL}${fracL}`);
          }
        } else {
          const cX = sol[idx++] ?? F_ZERO;
          const c0 = sol[idx++] ?? F_ZERO;
          const numPoly = trimPoly([c0, cX]);
          if (!pIsZero(numPoly)) {
            const signP = termsPlain.length === 0 ? "" : " + ";
            const signL = termsLatex.length === 0 ? "" : " + ";
            const npPlain = formatExactPoly(numPoly, v);
            const npLatex = formatExactPolyLatex(numPoly, v);
            termsPlain.push(`${signP}(${npPlain})/${denPlain}`);
            termsLatex.push(`${signL}\\frac{${npLatex}}{${denLatex}}`);
          }
        }
      }
    }

    const joinedPlain = termsPlain.join("") || "0";
    const joinedLatex = termsLatex.join("") || "0";

    const lines = [
      `Mẫu phân tích trên ℚ: ${formatFactorizedPlain(fac, v)}`,
      "",
      `Kết quả tách phân thức:`,
      joinedPlain,
    ];
    if (!pIsZero(quot)) {
      lines.push("", `(Đã thực hiện chia đa thức lấy phần nguyên ${formatExactPoly(quot, v)} trước khi tách.)`);
    }

    return { ok: true, text: lines.join("\n"), latex: joinedLatex };
  } catch (err) {
    return {
      ok: false,
      text: "",
      latex: "",
      error: err instanceof Error ? err.message : "Lỗi tách phân thức.",
    };
  }
}