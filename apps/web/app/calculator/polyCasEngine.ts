import { formatComplex, formatDecimal } from "./mathEngine";

interface Cpx {
  re: number;
  im: number;
}

const cAdd = (a: Cpx, b: Cpx): Cpx => ({ re: a.re + b.re, im: a.im + b.im });
const cSub = (a: Cpx, b: Cpx): Cpx => ({ re: a.re - b.re, im: a.im - b.im });
const cMul = (a: Cpx, b: Cpx): Cpx => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
const cDiv = (a: Cpx, b: Cpx): Cpx => {
  const d = b.re * b.re + b.im * b.im;
  if (d < 1e-30) return { re: 0, im: 0 };
  return {
    re: (a.re * b.re + a.im * b.im) / d,
    im: (a.im * b.re - a.re * b.im) / d,
  };
};
const cAbs = (a: Cpx): number => Math.hypot(a.re, a.im);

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
  "-": "⁻",
};

const SUB_MAP: Record<string, string> = {
  "0": "₀",
  "1": "₁",
  "2": "₂",
  "3": "₃",
  "4": "₄",
  "5": "₅",
  "6": "₆",
  "7": "₇",
  "8": "₈",
  "9": "₉",
};

function toSup(n: number): string {
  return String(n)
    .split("")
    .map((ch) => SUP_MAP[ch] ?? ch)
    .join("");
}

function toSub(n: number): string {
  return String(n)
    .split("")
    .map((ch) => SUB_MAP[ch] ?? ch)
    .join("");
}

function gcdNum(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function lcmNum(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs(Math.round((a / gcdNum(a, b)) * b));
}

function isPerfectSquareBig(n: bigint): boolean {
  if (n < BigInt(0)) return false;
  if (n === BigInt(0)) return true;
  let x = BigInt(1) << BigInt((n.toString(2).length + 1) >> 1);
  while (true) {
    const y = (x + n / x) / BigInt(2);
    if (y >= x) return x * x === n;
    x = y;
  }
}

export function parsePolyCoeff(raw: string): number {
  const s = raw.trim().replace(/,/g, ".").replace(/−/g, "-");
  if (!s) return 0;
  if (s.includes("/")) {
    const parts = s.split("/");
    if (parts.length === 2) {
      const num = Number(parts[0]);
      const den = Number(parts[1]);
      if (Number.isFinite(num) && Number.isFinite(den) && Math.abs(den) > 1e-15) {
        return num / den;
      }
    }
  }
  const v = Number(s);
  return Number.isFinite(v) ? v : 0;
}

function approxRational(x: number, maxDen = 1000, tol = 1e-9): { p: number; q: number } | null {
  if (!Number.isFinite(x)) return null;
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  if (ax < tol) return { p: 0, q: 1 };

  let h1 = 1, h2 = 0;
  let k1 = 0, k2 = 1;
  let b = ax;
  for (let iter = 0; iter < 24; iter++) {
    const a = Math.floor(b);
    const h = a * h1 + h2;
    const k = a * k1 + k2;
    if (k > maxDen) break;
    h2 = h1;
    h1 = h;
    k2 = k1;
    k1 = k;
    if (Math.abs(ax - h1 / k1) <= tol * Math.max(1, ax)) {
      const g = gcdNum(h1, k1);
      return { p: sign * (h1 / g), q: k1 / g };
    }
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }
  return Math.abs(ax - h1 / k1) <= tol * Math.max(1, ax)
    ? { p: sign * h1, q: k1 }
    : null;
}

function fmtFrac(p: number, q: number): string {
  if (q === 0) return "ERR";
  if (p === 0) return "0";
  const sign = (p < 0) !== (q < 0) ? "-" : "";
  const ap = Math.abs(Math.round(p));
  const aq = Math.abs(Math.round(q));
  const g = gcdNum(ap, aq);
  const np = ap / g;
  const nq = aq / g;
  return nq === 1 ? `${sign}${np}` : `${sign}${np}/${nq}`;
}

export function formatPolyString(coeffs: number[], variable = "x"): string {
  const deg = coeffs.length - 1;
  const parts: string[] = [];
  for (let i = 0; i <= deg; i++) {
    const c = coeffs[i] ?? 0;
    if (Math.abs(c) < 1e-12) continue;
    const power = deg - i;
    const absC = Math.abs(c);
    const sign = c < 0 ? (parts.length === 0 ? "−" : " − ") : parts.length === 0 ? "" : " + ";
    const coefText = power > 0 && Math.abs(absC - 1) < 1e-12 ? "" : formatDecimal(absC);
    const varText = power === 0 ? "" : power === 1 ? variable : `${variable}${toSup(power)}`;
    parts.push(`${sign}${coefText}${varText}`);
  }
  return parts.length > 0 ? parts.join("") : "0";
}

// ==================== TẦNG 4: GIẢI SỐ PHỨC ABERTH–EHRLICH ====================
function evalPolyAndDerivCpx(coeffs: number[], z: Cpx): { p: Cpx; dp: Cpx } {
  let p: Cpx = { re: coeffs[0] ?? 0, im: 0 };
  let dp: Cpx = { re: 0, im: 0 };
  for (let i = 1; i < coeffs.length; i++) {
    dp = cAdd(cMul(dp, z), p);
    p = cAdd(cMul(p, z), { re: coeffs[i] ?? 0, im: 0 });
  }
  return { p, dp };
}

export function findAllRootsAberth(rawCoeffs: number[]): Cpx[] {
  let start = 0;
  while (start < rawCoeffs.length && Math.abs(rawCoeffs[start] ?? 0) < 1e-14) start++;
  const coeffs = rawCoeffs.slice(start);
  const deg = coeffs.length - 1;
  if (deg <= 0) return [];

  const lead = coeffs[0] ?? 1;
  const monic = coeffs.map((c) => c / lead);

  const roots: Cpx[] = [];
  let end = monic.length - 1;
  while (end > 0 && Math.abs(monic[end] ?? 0) < 1e-14) {
    roots.push({ re: 0, im: 0 });
    end--;
  }
  const active = monic.slice(0, end + 1);
  const n = active.length - 1;

  if (n === 1) {
    roots.push({ re: -(active[1] ?? 0), im: 0 });
    return roots;
  }
  if (n === 2) {
    const b = active[1] ?? 0;
    const c = active[2] ?? 0;
    const d = b * b - 4 * c;
    if (d >= 0) {
      const sd = Math.sqrt(d);
      roots.push({ re: (-b - sd) / 2, im: 0 }, { re: (-b + sd) / 2, im: 0 });
    } else {
      const sd = Math.sqrt(-d);
      roots.push({ re: -b / 2, im: sd / 2 }, { re: -b / 2, im: -sd / 2 });
    }
    return roots;
  }

  let maxOther = 0;
  for (let i = 1; i <= n; i++) maxOther = Math.max(maxOther, Math.abs(active[i] ?? 0));
  const radius = 1 + maxOther;
  const centerRe = -(active[1] ?? 0) / n;

  const z: Cpx[] = Array.from({ length: n }, (_, k) => {
    const theta = (2 * Math.PI * k) / n + 0.1234567;
    return {
      re: centerRe + radius * Math.cos(theta),
      im: radius * Math.sin(theta),
    };
  });

  for (let iter = 0; iter < 250; iter++) {
    let maxStep = 0;
    for (let i = 0; i < n; i++) {
      const zi = z[i]!;
      const { p, dp } = evalPolyAndDerivCpx(active, zi);
      if (cAbs(p) < 1e-15) continue;

      let sumInv: Cpx = { re: 0, im: 0 };
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const diff = cSub(zi, z[j]!);
        if (cAbs(diff) > 1e-15) {
          sumInv = cAdd(sumInv, cDiv({ re: 1, im: 0 }, diff));
        }
      }

      const newton = cAbs(dp) > 1e-24 ? cDiv(p, dp) : { re: 1e-3, im: 1e-3 };
      const denom = cSub({ re: 1, im: 0 }, cMul(newton, sumInv));
      const w = cAbs(denom) > 1e-24 ? cDiv(newton, denom) : newton;
      z[i] = cSub(zi, w);
      maxStep = Math.max(maxStep, cAbs(w));
    }
    if (maxStep < 1e-14) break;
  }

  for (const r of z) {
    const re = Math.abs(r.re) < 1e-11 ? 0 : r.re;
    const im = Math.abs(r.im) < 1e-8 ? 0 : r.im;
    roots.push({ re, im });
  }

  roots.sort((a, b) => {
    const aReal = Math.abs(a.im) < 1e-8;
    const bReal = Math.abs(b.im) < 1e-8;
    if (aReal && !bReal) return -1;
    if (!aReal && bReal) return 1;
    if (Math.abs(a.re - b.re) > 1e-6) return a.re - b.re;
    return b.im - a.im;
  });

  return roots;
}

// ==================== TẦNG 1 & 2: NHÂN TỬ HỮU TỈ, HORNER & CĂN THỨC ====================
export interface PolyRootItem {
  value: Cpx;
  exactText?: string;
  decimalText: string;
  field: "Q" | "R" | "C";
}

function toPrimitiveIntPoly(coeffs: number[]): number[] | null {
  const fracs: Array<{ p: number; q: number }> = [];
  let commonDen = 1;
  for (const c of coeffs) {
    const f = approxRational(c, 500, 1e-9);
    if (!f) return null;
    fracs.push(f);
    commonDen = lcmNum(commonDen, f.q);
    if (commonDen > 1_000_000) return null;
  }
  let ints = fracs.map((f) => Math.round((f.p * commonDen) / f.q));
  let g = 0;
  for (const v of ints) g = g === 0 ? Math.abs(v) : gcdNum(g, v);
  if (g > 1) ints = ints.map((v) => Math.round(v / g));
  if ((ints[0] ?? 0) < 0) ints = ints.map((v) => -v);
  return ints;
}

function evalIntPolyAtRat(poly: number[], p: number, q: number): bigint {
  let acc = BigInt(0);
  const bp = BigInt(p);
  const bq = BigInt(q);
  let qPow = BigInt(1);
  for (let i = 0; i < poly.length; i++) {
    const coef = BigInt(Math.round(poly[i] ?? 0));
    acc = acc * bp + coef * qPow;
    qPow *= bq;
  }
  return acc;
}

function divideByLinearExact(
  poly: number[],
  p: number,
  q: number
): { quotient: number[]; hornerTable: string } | null {
  if (evalIntPolyAtRat(poly, p, q) !== BigInt(0)) return null;
  const n = poly.length - 1;
  const hornerRow: Array<{ num: number; den: number }> = [];
  const quotient: number[] = [];

  let remNum = 0;
  let remDen = 1;
  for (let i = 0; i <= n; i++) {
    const c = Math.round(poly[i] ?? 0);
    const nextNum = remNum * p + c * remDen * q;
    const nextDen = remDen * q;
    const g = gcdNum(nextNum, nextDen);
    remNum = nextNum / g;
    remDen = nextDen / g;
    hornerRow.push({ num: remNum, den: remDen });
  }

  for (let i = 0; i < n; i++) {
    const h = hornerRow[i]!;
    const qDen = h.den * q;
    if (h.num % qDen !== 0) return null;
    quotient.push(h.num / qDen);
  }

  const rootText = fmtFrac(p, q);
  const colW = Math.max(
    5,
    rootText.length + 1,
    ...poly.map((v) => String(v).length + 1),
    ...hornerRow.map((h) => fmtFrac(h.num, h.den).length + 1)
  );
  const pad = (s: string) => s.padStart(colW, " ");
  const line1 = `${"".padStart(colW, " ")} | ${poly.map((v) => pad(String(v))).join(" ")}`;
  const line2 = `${pad(rootText)} | ${hornerRow.map((h) => pad(fmtFrac(h.num, h.den))).join(" ")}`;
  const sep = "─".repeat(Math.min(48, line1.length));

  return {
    quotient,
    hornerTable: `${line1}\n${sep}\n${line2}`,
  };
}

function divideIntPolyExact(P: number[], D: number[]): number[] | null {
  const n = P.length - 1;
  const m = D.length - 1;
  if (m <= 0 || m > n) return null;
  const dLead = D[0] ?? 0;
  if (dLead === 0) return null;

  const rem = [...P];
  const quot: number[] = [];
  for (let i = 0; i <= n - m; i++) {
    const cur = rem[i] ?? 0;
    if (cur % dLead !== 0) return null;
    const q = cur / dLead;
    quot.push(q);
    for (let j = 0; j <= m; j++) {
      rem[i + j] = (rem[i + j] ?? 0) - q * (D[j] ?? 0);
    }
  }
  for (let i = n - m + 1; i <= n; i++) {
    if ((rem[i] ?? 0) !== 0) return null;
  }
  return quot;
}

function getDivisors(n: number, limit = 200): number[] {
  const an = Math.abs(Math.round(n));
  if (an === 0) return [1];
  const out: number[] = [];
  const lim = Math.min(Math.floor(Math.sqrt(an)), 10000);
  for (let i = 1; i <= lim; i++) {
    if (an % i === 0) {
      out.push(i);
      if (i * i !== an) out.push(an / i);
      if (out.length >= limit) break;
    }
  }
  return out.sort((a, b) => a - b);
}

function simplifySqrtInt(n: number): { out: number; rad: number } {
  const an = Math.abs(Math.round(n));
  if (an === 0) return { out: 0, rad: 1 };
  let out = 1;
  let rad = an;
  for (let d = 2; d * d <= rad; d++) {
    while (rad % (d * d) === 0) {
      out *= d;
      rad /= d * d;
    }
  }
  return { out, rad };
}

function solveQuadraticExactItems(rawA: number, rawB: number, rawC: number): PolyRootItem[] {
  let a = rawA, b = rawB, c = rawC;
  if (a < 0) {
    a = -a;
    b = -b;
    c = -c;
  }
  const disc = b * b - 4 * a * c;
  const twoA = 2 * a;

  if (disc === 0) {
    const exact = fmtFrac(-b, twoA);
    const v = -b / twoA;
    const item: PolyRootItem = {
      value: { re: v, im: 0 },
      exactText: exact,
      decimalText: formatDecimal(v),
      field: "Q",
    };
    return [item, { ...item }];
  }

  if (disc > 0) {
    const { out, rad } = simplifySqrtInt(disc);
    if (rad === 1) {
      const v1 = (-b - out) / twoA;
      const v2 = (-b + out) / twoA;
      return [
        {
          value: { re: v1, im: 0 },
          exactText: fmtFrac(-b - out, twoA),
          decimalText: formatDecimal(v1),
          field: "Q",
        },
        {
          value: { re: v2, im: 0 },
          exactText: fmtFrac(-b + out, twoA),
          decimalText: formatDecimal(v2),
          field: "Q",
        },
      ];
    }
    const g = gcdNum(gcdNum(Math.abs(b), out), twoA);
    const nb = -b / g;
    const no = out / g;
    const nd = twoA / g;
    const radPart = `${no === 1 ? "" : no}√${rad}`;
    const t1 =
      nb === 0
        ? nd === 1
          ? `-${radPart}`
          : `-${radPart}/${nd}`
        : nd === 1
        ? `${nb} − ${radPart}`
        : `(${nb} − ${radPart})/${nd}`;
    const t2 =
      nb === 0
        ? nd === 1
          ? radPart
          : `${radPart}/${nd}`
        : nd === 1
        ? `${nb} + ${radPart}`
        : `(${nb} + ${radPart})/${nd}`;
    const sd = Math.sqrt(disc);
    const v1 = (-b - sd) / twoA;
    const v2 = (-b + sd) / twoA;
    return [
      { value: { re: v1, im: 0 }, exactText: t1, decimalText: formatDecimal(v1), field: "R" },
      { value: { re: v2, im: 0 }, exactText: t2, decimalText: formatDecimal(v2), field: "R" },
    ];
  }

  const absD = -disc;
  const { out, rad } = simplifySqrtInt(absD);
  const g = gcdNum(gcdNum(Math.abs(b), out), twoA);
  const nb = -b / g;
  const no = out / g;
  const nd = twoA / g;
  const imagPart = rad === 1 ? `${no === 1 ? "" : no}i` : `${no === 1 ? "" : no}i√${rad}`;
  const tPlus =
    nb === 0
      ? nd === 1
        ? imagPart
        : `${imagPart}/${nd}`
      : nd === 1
      ? `${nb} + ${imagPart}`
      : `(${nb} + ${imagPart})/${nd}`;
  const tMinus =
    nb === 0
      ? nd === 1
        ? `-${imagPart}`
        : `-${imagPart}/${nd}`
      : nd === 1
      ? `${nb} − ${imagPart}`
      : `(${nb} − ${imagPart})/${nd}`;
  const re = -b / twoA;
  const im = Math.sqrt(absD) / twoA;
  return [
    {
      value: { re, im },
      exactText: tPlus,
      decimalText: formatComplex({ re, im }),
      field: "C",
    },
    {
      value: { re, im: -im },
      exactText: tMinus,
      decimalText: formatComplex({ re, im: -im }),
      field: "C",
    },
  ];
}

// Tính biệt thức Δ cho bậc 2, 3, 4 và bậc cao
function computeDiscriminantLine(coeffs: number[], roots: Cpx[]): string | undefined {
  const deg = coeffs.length - 1;
  if (deg === 2) {
    const [a = 0, b = 0, c = 0] = coeffs;
    const delta = b * b - 4 * a * c;
    if (Number.isInteger(b) && Math.abs(b) % 2 === 0 && b !== 0) {
      const bp = b / 2;
      const deltaPrime = bp * bp - a * c;
      return `Δ = ${formatDecimal(delta)}  (Δ' = ${formatDecimal(deltaPrime)})`;
    }
    return `Δ = ${formatDecimal(delta)}`;
  }

  if (deg === 3) {
    const [a = 0, b = 0, c = 0, d = 0] = coeffs;
    const delta =
      18 * a * b * c * d -
      4 * b * b * b * d +
      b * b * c * c -
      4 * a * c * c * c -
      27 * a * a * d * d;
    if (Number.isFinite(delta)) return `Δ = ${formatDecimal(delta)}`;
    return undefined;
  }

  if (deg === 4) {
    const [a = 0, b = 0, c = 0, d = 0, e = 0] = coeffs;
    const delta =
      256 * a ** 3 * e ** 3 -
      192 * a * a * b * d * e * e -
      128 * a * a * c * c * e * e +
      144 * a * a * c * d * d * e -
      27 * a * a * d ** 4 +
      144 * a * b * b * c * e * e -
      6 * a * b * b * d * d * e -
      80 * a * b * c * c * d * e +
      18 * a * b * c * d ** 3 +
      16 * a * c ** 4 * e -
      4 * a * c ** 3 * d * d -
      27 * b ** 4 * e * e +
      18 * b ** 3 * c * d * e -
      4 * b ** 3 * d ** 3 -
      4 * b * b * c ** 3 * e +
      b * b * c * c * d * d;
    if (Number.isFinite(delta)) return `Δ = ${formatDecimal(delta)}`;
    return undefined;
  }

  if (deg >= 5 && roots.length === deg) {
    const lead = coeffs[0] ?? 1;
    let prod: Cpx = { re: Math.pow(lead, 2 * deg - 2), im: 0 };
    for (let i = 0; i < deg; i++) {
      for (let j = i + 1; j < deg; j++) {
        const diff = cSub(roots[i]!, roots[j]!);
        prod = cMul(prod, cMul(diff, diff));
      }
    }
    if (
      Number.isFinite(prod.re) &&
      Math.abs(prod.re) < 1e14 &&
      Math.abs(prod.im) < 1e-2 * Math.max(1, Math.abs(prod.re))
    ) {
      const allInts = coeffs.every((v) => Number.isInteger(v));
      const val =
        allInts && Math.abs(prod.re - Math.round(prod.re)) < 1e-2 * Math.max(1, Math.abs(prod.re))
          ? Math.round(prod.re)
          : prod.re;
      return `Δ = ${formatDecimal(val)}`;
    }
  }

  return undefined;
}

// ==================== TẦNG 3: CHẨN ĐOÁN GALOIS & RESOLVENT DUMMIT (BẬC 5) ====================
interface QuinticGaloisDiagnosis {
  solvableByRadicals: boolean | null;
  groupGuess: string;
  discriminantText: string;
  resolventNote: string;
  bringNote?: string;
}

function evalBigPoly(coeffs: bigint[], x: bigint): bigint {
  let acc = BigInt(0);
  for (const c of coeffs) acc = acc * x + c;
  return acc;
}

const S5_F20_COSETS: number[][] = [
  [0, 1, 2, 3, 4],
  [0, 2, 1, 3, 4],
  [1, 0, 2, 3, 4],
  [1, 2, 0, 3, 4],
  [2, 0, 1, 3, 4],
  [2, 1, 0, 3, 4],
];

function computeDummitTheta(roots: Cpx[], perm: number[]): Cpx {
  let sum: Cpx = { re: 0, im: 0 };
  for (let i = 0; i < 5; i++) {
    const xi = roots[perm[i]!]!;
    const x1 = roots[perm[(i + 1) % 5]!]!;
    const x4 = roots[perm[(i + 4) % 5]!]!;
    const x2 = roots[perm[(i + 2) % 5]!]!;
    const x3 = roots[perm[(i + 3) % 5]!]!;
    const term = cMul(cMul(xi, xi), cAdd(cMul(x1, x4), cMul(x2, x3)));
    sum = cAdd(sum, term);
  }
  return sum;
}

function diagnoseIrreducibleQuintic(intPoly: number[]): QuinticGaloisDiagnosis {
  const a5 = intPoly[0] ?? 1;
  const a4 = intPoly[1] ?? 0;
  const a3 = intPoly[2] ?? 0;
  const a2 = intPoly[3] ?? 0;
  const a1 = intPoly[4] ?? 0;
  const a0 = intPoly[5] ?? 0;

  if (a5 === 1 && a4 === 0 && a3 === 0 && a2 === 0) {
    const a = BigInt(a1);
    const b = BigInt(a0);
    const a2b = a * a;
    const a3b = a2b * a;
    const a4b = a2b * a2b;
    const a5b = a4b * a;
    const a6b = a5b * a;
    const b4 = b * b * b * b;

    const disc = BigInt(256) * a5b + BigInt(3125) * b4;
    const discSquare = isPerfectSquareBig(disc);

    const f20: bigint[] = [
      BigInt(1),
      BigInt(8) * a,
      BigInt(40) * a2b,
      BigInt(160) * a3b,
      BigInt(400) * a4b,
      BigInt(512) * a5b - BigInt(3125) * b4,
      BigInt(256) * a6b - BigInt(9375) * a * b4,
    ];

    let rationalRootFound: bigint | null = null;
    if (f20[6] === BigInt(0)) {
      rationalRootFound = BigInt(0);
    } else {
      const f20Num = f20.map((v) => Number(v));
      if (f20Num.every((v) => Number.isFinite(v))) {
        const candRoots = findAllRootsAberth(f20Num);
        for (const r of candRoots) {
          if (Math.abs(r.im) < 1e-4 && Number.isFinite(r.re) && Math.abs(r.re) < 1e15) {
            const base = BigInt(Math.round(r.re));
            for (let delta = -2; delta <= 2; delta++) {
              const test = base + BigInt(delta);
              if (evalBigPoly(f20, test) === BigInt(0)) {
                rationalRootFound = test;
                break;
              }
            }
          }
          if (rationalRootFound !== null) break;
        }
      }
    }

    const bringNote =
      a1 > 0
        ? `Dạng Bring–Jerrard: x = ${formatDecimal(Math.pow(a1, 0.25))} · BR(${formatDecimal(
            a0 / Math.pow(a1, 1.25)
          )}) (biểu diễn bằng Bring radical / hàm siêu bội ₄F₃).`
        : a1 < 0
        ? `Dạng Bring–Jerrard x⁵ − ${Math.abs(a1)}x ${a0 >= 0 ? "+" : "−"} ${Math.abs(
            a0
          )} = 0: nghiệm thực biểu diễn chính xác bằng Bring radical hoặc hàm siêu bội ₄F₃.`
        : undefined;

    if (rationalRootFound !== null) {
      return {
        solvableByRadicals: true,
        groupGuess: discSquare ? "C₅ hoặc D₅ (cấp 5 hoặc 10)" : "F₂₀ (nhóm Frobenius cấp 20)",
        discriminantText: `Δ = ${disc.toString()} (${discSquare ? "là số chính phương" : "không chính phương"})`,
        resolventNote: `Resolvent bậc 6 f₂₀(t) có nghiệm hữu tỉ t = ${rationalRootFound.toString()} ⇒ Giải được bằng căn thức.`,
      };
    }

    return {
      solvableByRadicals: false,
      groupGuess: discSquare ? "A₅ (nhóm thay phiên cấp 60)" : "S₅ (nhóm đối xứng cấp 120)",
      discriminantText: `Δ = ${disc.toString()} (${discSquare ? "là số chính phương" : "không chính phương"})`,
      resolventNote: "Resolvent bậc 6 f₂₀(t) không có nghiệm hữu tỉ ⇒ Không giải được bằng căn thức sơ cấp (Định lý Abel–Ruffini).",
      bringNote,
    };
  }

  const monicInt: number[] = [
    1,
    a4,
    a3 * a5,
    a2 * a5 * a5,
    a1 * a5 * a5 * a5,
    a0 * a5 * a5 * a5 * a5,
  ];

  for (const shift of [0, 1, -1]) {
    const baseRoots = findAllRootsAberth(monicInt);
    if (baseRoots.length !== 5) break;
    const shiftedRoots = baseRoots.map((r) => ({ re: r.re + shift, im: r.im }));
    const thetas = S5_F20_COSETS.map((perm) => computeDummitTheta(shiftedRoots, perm));

    let distinct = true;
    for (let i = 0; i < 6; i++) {
      for (let j = i + 1; j < 6; j++) {
        if (cAbs(cSub(thetas[i]!, thetas[j]!)) < 1e-4) {
          distinct = false;
          break;
        }
      }
      if (!distinct) break;
    }
    if (!distinct) continue;

    let polyCpx: Cpx[] = [{ re: 1, im: 0 }];
    for (const th of thetas) {
      const next: Cpx[] = Array.from({ length: polyCpx.length + 1 }, () => ({ re: 0, im: 0 }));
      for (let i = 0; i < polyCpx.length; i++) {
        next[i] = cAdd(next[i]!, polyCpx[i]!);
        next[i + 1] = cSub(next[i + 1]!, cMul(polyCpx[i]!, th));
      }
      polyCpx = next;
    }

    let precisionOk = true;
    for (const c of polyCpx) {
      const mag = Math.max(1, Math.abs(c.re));
      if (Math.abs(c.re) > 1e14 || Math.abs(c.im) > 1e-3 * mag || Math.abs(c.re - Math.round(c.re)) > 1e-3 * mag) {
        precisionOk = false;
        break;
      }
    }

    if (!precisionOk) {
      return {
        solvableByRadicals: null,
        groupGuess: "Hệ số quá lớn để kiểm định bằng số 64-bit",
        discriminantText: "—",
        resolventNote: "Đã giải đủ 5 nghiệm phức bằng Aberth–Ehrlich; hãy rút gọn hệ số để kiểm tra Galois.",
      };
    }

    const f20Ints = polyCpx.map((c) => BigInt(Math.round(c.re)));
    let rationalRoot: bigint | null = null;
    for (const th of thetas) {
      if (Math.abs(th.im) < 1e-4) {
        const cand = BigInt(Math.round(th.re));
        for (let d = -1; d <= 1; d++) {
          const test = cand + BigInt(d);
          if (evalBigPoly(f20Ints, test) === BigInt(0)) {
            rationalRoot = test;
            break;
          }
        }
      }
      if (rationalRoot !== null) break;
    }

    let discCpx: Cpx = { re: 1, im: 0 };
    for (let i = 0; i < 5; i++) {
      for (let j = i + 1; j < 5; j++) {
        const diff = cSub(baseRoots[i]!, baseRoots[j]!);
        discCpx = cMul(discCpx, cMul(diff, diff));
      }
    }
    const discAccurate = Math.abs(discCpx.re) < 1e14 && Math.abs(discCpx.im) < 1e-2 * Math.max(1, Math.abs(discCpx.re));
    const discInt = discAccurate ? BigInt(Math.round(discCpx.re)) : null;
    const discSquare = discInt !== null ? isPerfectSquareBig(discInt) : false;

    const discText =
      discInt !== null
        ? `Δ(monic) = ${discInt.toString()} (${discSquare ? "là số chính phương" : "không chính phương"})`
        : "Δ quá lớn để kiểm tra tính chính phương.";

    if (rationalRoot !== null) {
      return {
        solvableByRadicals: true,
        groupGuess:
          discInt === null
            ? "Nhóm giải được trong F₂₀ (C₅, D₅ hoặc F₂₀)"
            : discSquare
            ? "C₅ hoặc D₅ (cấp 5 hoặc 10)"
            : "F₂₀ (nhóm Frobenius cấp 20)",
        discriminantText: discText,
        resolventNote: `Resolvent bậc 6 f₂₀(t) có nghiệm nguyên t = ${rationalRoot.toString()} ⇒ Giải được bằng căn thức.`,
      };
    }

    return {
      solvableByRadicals: false,
      groupGuess:
        discInt === null
          ? "A₅ hoặc S₅ (không giải được)"
          : discSquare
          ? "A₅ (nhóm thay phiên cấp 60)"
          : "S₅ (nhóm đối xứng cấp 120)",
      discriminantText: discText,
      resolventNote: "Resolvent bậc 6 f₂₀(t) không có nghiệm hữu tỉ ⇒ Không giải được bằng căn thức sơ cấp (Định lý Abel–Ruffini).",
    };
  }

  return {
    solvableByRadicals: null,
    groupGuess: "Chưa kết luận được (resolvent suy biến)",
    discriminantText: "—",
    resolventNote: "Đã tính đủ 5 nghiệm phức độ chính xác cao bằng Aberth–Ehrlich.",
  };
}

// ==================== BỘ TỔNG HỢP 4 TẦNG CHO CHẾ ĐỘ 3 ====================
export interface HighPolyReport {
  ok: boolean;
  error?: string;
  equationText: string;
  degree: number;
  hasRationalCoeffs: boolean;
  rootItems: PolyRootItem[];
  discriminantLine?: string;
  extremaNotes: string[];
  factorizationText?: string;
  hornerTables: Array<{ root: string; table: string }>;
  specialFormNotes: string[];
  galoisNotes: string[];
}

export function solveHighDegreePoly(rawInputs: string[]): HighPolyReport {
  const parsed = rawInputs.map(parsePolyCoeff);
  let firstNonZero = 0;
  while (firstNonZero < parsed.length && Math.abs(parsed[firstNonZero] ?? 0) < 1e-14) {
    firstNonZero++;
  }
  const coeffs = parsed.slice(firstNonZero);
  const deg = coeffs.length - 1;

  if (deg <= 0) {
    return {
      ok: false,
      error: "Hệ số bậc cao nhất phải khác 0 (cần ít nhất phương trình bậc 1).",
      equationText: "",
      degree: 0,
      hasRationalCoeffs: false,
      rootItems: [],
      extremaNotes: [],
      hornerTables: [],
      specialFormNotes: [],
      galoisNotes: [],
    };
  }

  const equationText = `${formatPolyString(coeffs)} = 0`;
  const rootItems: PolyRootItem[] = [];
  const hornerTables: Array<{ root: string; table: string }> = [];
  const specialFormNotes: string[] = [];
  const galoisNotes: string[] = [];
  const extremaNotes: string[] = [];

  // 1. Nhận diện dạng đặc biệt
  const middleAllZero = coeffs.slice(1, deg).every((c) => Math.abs(c) < 1e-12);
  if (deg >= 2 && middleAllZero) {
    const a = coeffs[0] ?? 1;
    const b = coeffs[deg] ?? 0;
    const rhs = -b / a;
    specialFormNotes.push(
      `Dạng nhị thức a·x${toSup(deg)} + b = 0 ⇒ x${toSup(deg)} = ${formatDecimal(rhs)}.`
    );
  } else if (deg % 2 === 0 && deg >= 4) {
    const half = deg / 2;
    const isBiquadLike = coeffs.every(
      (c, idx) => idx === 0 || idx === half || idx === deg || Math.abs(c) < 1e-12
    );
    if (isBiquadLike) {
      specialFormNotes.push(
        `Dạng trùng phương bậc ${deg}: đặt ẩn phụ t = x${toSup(half)} để đưa về phương trình bậc 2.`
      );
    }
  }

  if (deg >= 4) {
    const isPalindromic = coeffs.every((c, i) => Math.abs(c - (coeffs[deg - i] ?? 0)) < 1e-9);
    const isAntiPalindromic = coeffs.every((c, i) => Math.abs(c + (coeffs[deg - i] ?? 0)) < 1e-9);
    if (isPalindromic) {
      specialFormNotes.push(
        deg % 2 === 1
          ? `Đa thức đối xứng bậc lẻ (${deg}): luôn có nghiệm x = −1.`
          : `Đa thức đối xứng bậc chẵn (${deg}): chia cho x${toSup(deg / 2)} rồi đặt t = x + 1/x.`
      );
    } else if (isAntiPalindromic) {
      specialFormNotes.push(
        deg % 2 === 1
          ? `Đa thức phản đối xứng bậc lẻ (${deg}): luôn có nghiệm x = 1.`
          : `Đa thức phản đối xứng bậc chẵn (${deg}): có nghiệm x = ±1 hoặc đặt t = x − 1/x.`
      );
    }
  }

  // 2. Phân tích nhân tử trên Q + tách nghiệm theo từng trường Q, R, C
  let factorizationText: string | undefined;
  const intPoly = toPrimitiveIntPoly(coeffs);

  if (intPoly) {
    let rem = [...intPoly];
    const factors: number[][] = [];

    while (rem.length > 1 && (rem[rem.length - 1] ?? 0) === 0) {
      factors.push([1, 0]);
      rem = rem.slice(0, -1);
    }

    let foundLinear = true;
    while (foundLinear && rem.length > 1) {
      foundLinear = false;
      const candidates = new Map<string, { p: number; q: number }>();

      const remRoots = findAllRootsAberth(rem);
      for (const r of remRoots) {
        if (Math.abs(r.im) < 1e-5) {
          const rat = approxRational(r.re, 500, 1e-5);
          if (rat) candidates.set(`${rat.p}/${rat.q}`, rat);
        }
      }

      const aLead = Math.abs(rem[0] ?? 1);
      const aConst = Math.abs(rem[rem.length - 1] ?? 0);
      if (aLead <= 200 && aConst <= 2000 && aConst > 0) {
        const ps = getDivisors(aConst, 40);
        const qs = getDivisors(aLead, 20);
        for (const p of ps) {
          for (const q of qs) {
            if (gcdNum(p, q) === 1) {
              candidates.set(`${p}/${q}`, { p, q });
              candidates.set(`${-p}/${q}`, { p: -p, q });
            }
          }
        }
      }

      for (const { p, q } of candidates.values()) {
        const divRes = divideByLinearExact(rem, p, q);
        if (divRes) {
          factors.push([q, -p]);
          const rStr = fmtFrac(p, q);
          if (rem.length - 1 >= 2) {
            hornerTables.push({ root: rStr, table: divRes.hornerTable });
          }
          rem = divRes.quotient;
          foundLinear = true;
          break;
        }
      }
    }

    let foundQuad = true;
    while (foundQuad && rem.length - 1 >= 4) {
      foundQuad = false;
      const remRoots = findAllRootsAberth(rem);
      const lead = Math.abs(rem[0] ?? 1);

      outerQuad: for (let i = 0; i < remRoots.length; i++) {
        for (let j = i + 1; j < remRoots.length; j++) {
          const r1 = remRoots[i]!;
          const r2 = remRoots[j]!;
          const sum = cAdd(r1, r2);
          const prod = cMul(r1, r2);
          if (Math.abs(sum.im) > 1e-4 || Math.abs(prod.im) > 1e-4) continue;

          const c1Float = -lead * sum.re;
          const c0Float = lead * prod.re;
          const c1 = Math.round(c1Float);
          const c0 = Math.round(c0Float);
          if (Math.abs(c1Float - c1) > 1e-3 || Math.abs(c0Float - c0) > 1e-3) continue;

          const g = gcdNum(gcdNum(lead, c1), c0);
          const quad = [lead / g, c1 / g, c0 / g];
          const qNext = divideIntPolyExact(rem, quad);
          if (qNext) {
            factors.push(quad);
            rem = qNext;
            foundQuad = true;
            break outerQuad;
          }
        }
      }
    }

    let foundCubic = true;
    while (foundCubic && rem.length - 1 >= 6) {
      foundCubic = false;
      const remRoots = findAllRootsAberth(rem);
      const lead = Math.abs(rem[0] ?? 1);

      outerCubic: for (let i = 0; i < remRoots.length; i++) {
        for (let j = i + 1; j < remRoots.length; j++) {
          for (let k = j + 1; k < remRoots.length; k++) {
            const r1 = remRoots[i]!;
            const r2 = remRoots[j]!;
            const r3 = remRoots[k]!;
            const e1 = cAdd(cAdd(r1, r2), r3);
            const e2 = cAdd(cAdd(cMul(r1, r2), cMul(r2, r3)), cMul(r3, r1));
            const e3 = cMul(cMul(r1, r2), r3);
            if (Math.abs(e1.im) > 1e-4 || Math.abs(e2.im) > 1e-4 || Math.abs(e3.im) > 1e-4) continue;

            const c2f = -lead * e1.re;
            const c1f = lead * e2.re;
            const c0f = -lead * e3.re;
            const c2 = Math.round(c2f);
            const c1 = Math.round(c1f);
            const c0 = Math.round(c0f);
            if (
              Math.abs(c2f - c2) > 1e-3 ||
              Math.abs(c1f - c1) > 1e-3 ||
              Math.abs(c0f - c0) > 1e-3
            ) {
              continue;
            }

            const g = gcdNum(gcdNum(gcdNum(lead, c2), c1), c0);
            const cubic = [lead / g, c2 / g, c1 / g, c0 / g];
            const qNext = divideIntPolyExact(rem, cubic);
            if (qNext) {
              factors.push(cubic);
              rem = qNext;
              foundCubic = true;
              break outerCubic;
            }
          }
        }
      }
    }

    if (rem.length > 1) factors.push(rem);

    for (const f of factors) {
      if (f.length === 2) {
        const q = f[0] ?? 1;
        const p = -(f[1] ?? 0);
        const v = p / q;
        rootItems.push({
          value: { re: v, im: 0 },
          exactText: fmtFrac(p, q),
          decimalText: formatDecimal(v),
          field: "Q",
        });
      } else if (f.length === 3) {
        rootItems.push(...solveQuadraticExactItems(f[0] ?? 1, f[1] ?? 0, f[2] ?? 0));
      } else if (f.length >= 4) {
        const numRoots = findAllRootsAberth(f);
        for (const r of numRoots) {
          const isReal = Math.abs(r.im) < 1e-8;
          rootItems.push({
            value: isReal ? { re: r.re, im: 0 } : r,
            decimalText: isReal ? formatDecimal(r.re) : formatComplex(r),
            field: isReal ? "R" : "C",
          });
        }
      }
    }

    if (factors.length > 1) {
      const grouped = new Map<string, { poly: number[]; count: number }>();
      for (const f of factors) {
        const key = f.join(",");
        const prev = grouped.get(key);
        if (prev) prev.count++;
        else grouped.set(key, { poly: f, count: 1 });
      }
      factorizationText = Array.from(grouped.values())
        .map(({ poly, count }) => {
          const text =
            poly.length === 2 && poly[0] === 1 && poly[1] === 0
              ? "x"
              : `(${formatPolyString(poly)})`;
          return count > 1 ? `${text}${toSup(count)}` : text;
        })
        .join("");
    }

    if (deg >= 5) {
      const maxFactorDeg = Math.max(...factors.map((f) => f.length - 1));
      if (maxFactorDeg <= 4) {
        galoisNotes.push(
          `Đa thức KHẢ QUY trên ℚ (tách về các nhân tử bậc ≤ ${maxFactorDeg}) ⇒ Giải được bằng căn thức.`
        );
      } else {
        const quinticFactor = factors.find((f) => f.length - 1 === 5);
        if (quinticFactor && maxFactorDeg === 5) {
          const diag = diagnoseIrreducibleQuintic(quinticFactor);
          galoisNotes.push(
            factors.length > 1
              ? `Nhân tử bậc 5 bất khả quy: ${formatPolyString(quinticFactor)}`
              : "Đa thức bậc 5 BẤT KHẢ QUY trên ℚ."
          );
          galoisNotes.push(`Nhóm Galois ước lượng: ${diag.groupGuess}`);
          galoisNotes.push(diag.discriminantText);
          galoisNotes.push(diag.resolventNote);
          if (diag.bringNote) galoisNotes.push(diag.bringNote);
        } else {
          galoisNotes.push(
            `Còn nhân tử bậc ${maxFactorDeg} bất khả quy trên ℚ: từ bậc 5 trở lên không có công thức căn thức tổng quát (Định lý Abel–Ruffini).`
          );
        }
      }
    }
  } else {
    const allNumeric = findAllRootsAberth(coeffs);
    for (const r of allNumeric) {
      const isReal = Math.abs(r.im) < 1e-8;
      rootItems.push({
        value: isReal ? { re: r.re, im: 0 } : r,
        decimalText: isReal ? formatDecimal(r.re) : formatComplex(r),
        field: isReal ? "R" : "C",
      });
    }
  }

  // Sắp xếp nghiệm: nghiệm thực tăng dần trước, cặp nghiệm phức liên hợp sau
  rootItems.sort((a, b) => {
    const aReal = a.field !== "C";
    const bReal = b.field !== "C";
    if (aReal && !bReal) return -1;
    if (!aReal && bReal) return 1;
    if (Math.abs(a.value.re - b.value.re) > 1e-6) return a.value.re - b.value.re;
    return b.value.im - a.value.im;
  });

  // Tính biệt thức Δ
  const discriminantLine = computeDiscriminantLine(
    coeffs,
    rootItems.map((it) => it.value)
  );

  // Tính GTNN / GTLN (bậc chẵn) và Cực đại / Cực tiểu (mọi bậc 2–10)
  if (deg >= 2 && deg <= 10) {
    const lead = coeffs[0] ?? 1;
    const derivCoeffs: number[] = [];
    for (let i = 0; i < deg; i++) {
      derivCoeffs.push((coeffs[i] ?? 0) * (deg - i));
    }
    const critRoots = findAllRootsAberth(derivCoeffs).filter((r) => Math.abs(r.im) < 1e-7);
    const uniqueCrits: number[] = [];
    for (const r of critRoots) {
      if (!uniqueCrits.some((u) => Math.abs(u - r.re) < 1e-5)) {
        uniqueCrits.push(r.re);
      }
    }
    uniqueCrits.sort((a, b) => a - b);

    if (uniqueCrits.length > 0 && uniqueCrits.length <= 6) {
      const evalP = (x: number) => coeffs.reduce((acc, c) => acc * x + c, 0);
      const evalP2 = (x: number) => {
        let acc = 0;
        for (let i = 0; i < deg - 1; i++) {
          acc = acc * x + (coeffs[i] ?? 0) * (deg - i) * (deg - i - 1);
        }
        return acc;
      };
      const pts = uniqueCrits.map((cx) => ({
        x: cx,
        y: evalP(cx),
        y2: evalP2(cx),
      }));

      const globalMinY =
        deg % 2 === 0 && lead > 0 ? Math.min(...pts.map((p) => p.y)) : null;
      const globalMaxY =
        deg % 2 === 0 && lead < 0 ? Math.max(...pts.map((p) => p.y)) : null;

      for (const p of pts) {
        let label = "Điểm dừng";
        if (globalMinY !== null && Math.abs(p.y - globalMinY) < 1e-6) {
          label = "GTNN";
        } else if (globalMaxY !== null && Math.abs(p.y - globalMaxY) < 1e-6) {
          label = "GTLN";
        } else if (p.y2 > 1e-6) {
          label = "Cực tiểu";
        } else if (p.y2 < -1e-6) {
          label = "Cực đại";
        }
        extremaNotes.push(`${label}: (${formatDecimal(p.x)} ; ${formatDecimal(p.y)})`);
      }
    }
  }

  return {
    ok: true,
    equationText,
    degree: deg,
    hasRationalCoeffs: intPoly !== null,
    rootItems,
    discriminantLine,
    extremaNotes,
    factorizationText,
    hornerTables,
    specialFormNotes,
    galoisNotes,
  };
}

function formatSingleRootLine(item: PolyRootItem, idx: number): string {
  const lhs = `x${toSub(idx + 1)}`;
  if (item.exactText) {
    if (item.exactText === item.decimalText) return `${lhs} = ${item.exactText}`;
    return `${lhs} = ${item.exactText}  (≈ ${item.decimalText})`;
  }
  return `${lhs} ≈ ${item.decimalText}`;
}

function formatGroupedFieldRoots(items: PolyRootItem[]): string {
  if (items.length === 0) return "∅ (vô nghiệm)";
  const groups: Array<{ item: PolyRootItem; count: number }> = [];
  for (const it of items) {
    const found = groups.find((g) => {
      if (it.exactText && g.item.exactText) return it.exactText === g.item.exactText;
      return (
        Math.abs(it.value.re - g.item.value.re) < 1e-6 &&
        Math.abs(it.value.im - g.item.value.im) < 1e-6
      );
    });
    if (found) found.count++;
    else groups.push({ item: it, count: 1 });
  }
  return groups
    .map(({ item, count }) => {
      const base = item.exactText ? item.exactText : `≈ ${item.decimalText}`;
      return count > 1 ? `${base} (bội ${count})` : base;
    })
    .join("  ;  ");
}

export function formatHighPolyReport(r: HighPolyReport): string {
  if (!r.ok) return r.error || "Không thể giải phương trình.";

  // 1. Từng nghiệm trên từng dòng riêng biệt (x₁, x₂, ...)
  const lines: string[] = r.rootItems.map((item, idx) => formatSingleRootLine(item, idx));

  // 2. GTNN / GTLN (cực trị) và biệt thức Δ
  if (r.extremaNotes.length > 0) {
    lines.push(...r.extremaNotes);
  }
  if (r.discriminantLine) {
    lines.push(r.discriminantLine);
  }

  // 3. Phân loại nghiệm trên từng trường Q, R, C
  const qRoots = r.rootItems.filter((it) => it.field === "Q");
  const rRoots = r.rootItems.filter((it) => it.field === "Q" || it.field === "R");
  const cRoots = r.rootItems;

  lines.push(
    "",
    "Nghiệm trên từng trường:",
    r.hasRationalCoeffs
      ? `• Trên ℚ (${qRoots.length} nghiệm): ${formatGroupedFieldRoots(qRoots)}`
      : "• Trên ℚ: Không xét (hệ số không hữu tỉ)",
    `• Trên ℝ (${rRoots.length} nghiệm): ${formatGroupedFieldRoots(rRoots)}`,
    `• Trên ℂ (${cRoots.length} nghiệm): ${formatGroupedFieldRoots(cRoots)}`
  );

  return lines.join("\n");
}

export function formatHighPolyAnalysis(r: HighPolyReport): string {
  if (!r.ok) return r.error || "Không thể phân tích đa thức.";

  const lines: string[] = [`PT (bậc ${r.degree}): ${r.equationText}`];

  // 1. Phân tích nhân tử trên Q
  if (!r.hasRationalCoeffs) {
    lines.push("Phân tích trên ℚ: Không áp dụng (hệ số không hữu tỉ).");
  } else if (r.factorizationText) {
    lines.push(`Phân tích trên ℚ: ${r.factorizationText} = 0`);
  } else {
    lines.push("Phân tích trên ℚ: Đa thức bất khả quy trên ℚ.");
  }

  // 2. Dạng đặc biệt (nếu có)
  if (r.specialFormNotes.length > 0) {
    lines.push("", "Dạng đặc biệt:");
    r.specialFormNotes.forEach((n) => lines.push(`• ${n}`));
  }

  // 3. Sơ đồ Horner
  if (r.hornerTables.length > 0) {
    lines.push("", "Sơ đồ Horner (hạ bậc nghiệm hữu tỉ):");
    for (const h of r.hornerTables) {
      lines.push(`Chia (x − ${h.root}):\n${h.table}`);
    }
  } else if (r.hasRationalCoeffs) {
    lines.push("", "Sơ đồ Horner: Không có nghiệm hữu tỉ để hạ bậc.");
  }

  // 4. Chẩn đoán Galois & Abel–Ruffini
  lines.push("", "Galois & Giải bằng căn thức:");
  if (r.galoisNotes.length > 0) {
    r.galoisNotes.forEach((n) => lines.push(`• ${n}`));
  } else if (r.degree <= 4) {
    lines.push(`• Bậc ${r.degree} ≤ 4: Nhóm Galois luôn giải được ⇒ Luôn có công thức căn thức.`);
  } else {
    lines.push("• Hệ số không hữu tỉ: không kiểm định nhóm Galois trên ℚ.");
  }

  return lines.join("\n");
}
// ==================== HỆ THỨC VIÈTE (CHUẨN THI TUYỂN SINH LỚP 10) ====================
type Poly2 = Map<string, number>;

function p2Key(i: number, j: number): string {
  return `${i},${j}`;
}

function p2ParseKey(k: string): [number, number] {
  const parts = k.split(",");
  return [Number(parts[0] ?? 0), Number(parts[1] ?? 0)];
}

function p2Clean(p: Poly2): Poly2 {
  const out: Poly2 = new Map();
  for (const [k, v] of p.entries()) {
    if (Math.abs(v) > 1e-10) out.set(k, v);
  }
  return out;
}

function p2Const(v: number): Poly2 {
  const m: Poly2 = new Map();
  if (Math.abs(v) > 1e-10) m.set("0,0", v);
  return m;
}

function p2Add(a: Poly2, b: Poly2, sign: 1 | -1 = 1): Poly2 {
  const out: Poly2 = new Map(a);
  for (const [k, v] of b.entries()) {
    out.set(k, (out.get(k) ?? 0) + sign * v);
  }
  return p2Clean(out);
}

function p2Scale(a: Poly2, s: number): Poly2 {
  if (Math.abs(s) <= 1e-10) return new Map();
  const out: Poly2 = new Map();
  for (const [k, v] of a.entries()) out.set(k, v * s);
  return p2Clean(out);
}

function p2Mul(a: Poly2, b: Poly2): Poly2 {
  const out: Poly2 = new Map();
  for (const [ka, va] of a.entries()) {
    const [ia, ja] = p2ParseKey(ka);
    for (const [kb, vb] of b.entries()) {
      const [ib, jb] = p2ParseKey(kb);
      const key = p2Key(ia + ib, ja + jb);
      out.set(key, (out.get(key) ?? 0) + va * vb);
    }
  }
  return p2Clean(out);
}

function p2Pow(base: Poly2, exp: number): Poly2 {
  if (!Number.isInteger(exp) || exp < 0 || exp > 8) {
    throw new Error("Số mũ trong biểu thức Viète cần là số nguyên từ 0 đến 8.");
  }
  let res = p2Const(1);
  let b = base;
  let k = exp;
  while (k > 0) {
    if (k & 1) res = p2Mul(res, b);
    b = p2Mul(b, b);
    k >>= 1;
  }
  return res;
}

function p2Eval(p: Poly2, x1: number, x2: number): number {
  let acc = 0;
  for (const [k, v] of p.entries()) {
    const [i, j] = p2ParseKey(k);
    acc += v * Math.pow(x1, i) * Math.pow(x2, j);
  }
  return acc;
}

function p2IsConst(p: Poly2): number | null {
  if (p.size === 0) return 0;
  if (p.size === 1 && p.has("0,0")) return p.get("0,0") ?? 0;
  return null;
}

type Rat2 = { num: Poly2; den: Poly2 };

function r2Normalize(r: Rat2): Rat2 {
  const cDen = p2IsConst(r.den);
  if (cDen !== null && Math.abs(cDen) > 1e-12 && Math.abs(cDen - 1) > 1e-12) {
    return { num: p2Scale(r.num, 1 / cDen), den: p2Const(1) };
  }
  return r;
}

function r2Add(a: Rat2, b: Rat2, sign: 1 | -1 = 1): Rat2 {
  return r2Normalize({
    num: p2Add(p2Mul(a.num, b.den), p2Mul(b.num, a.den), sign),
    den: p2Mul(a.den, b.den),
  });
}

function r2Mul(a: Rat2, b: Rat2): Rat2 {
  return r2Normalize({ num: p2Mul(a.num, b.num), den: p2Mul(a.den, b.den) });
}

function r2Div(a: Rat2, b: Rat2): Rat2 {
  if (b.num.size === 0) throw new Error("Lỗi chia cho 0 trong biểu thức Viète.");
  return r2Normalize({ num: p2Mul(a.num, b.den), den: p2Mul(a.den, b.num) });
}

const POLY_X1: Poly2 = new Map([["1,0", 1]]);
const POLY_X2: Poly2 = new Map([["0,1", 1]]);
const POLY_S: Poly2 = new Map([["1,0", 1], ["0,1", 1]]);
const POLY_P: Poly2 = new Map([["1,1", 1]]);

type VTok =
  | { type: "NUM"; val: number }
  | { type: "VAR"; name: "x1" | "x2" | "S" | "P" }
  | { type: "OP"; op: string }
  | { type: "LP" }
  | { type: "RP" };

function parseVieteRat2(raw: string): Rat2 {
  const s = raw
    .trim()
    .replace(/\s+/g, "")
    .replace(/x₁|x_1/gi, "x1")
    .replace(/x₂|x_2/gi, "x2")
    .replace(/×|·/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/,/g, ".")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/⁴/g, "^4");

  if (!s) throw new Error("Hãy nhập biểu thức chứa x1, x2 (VD: x1^2 + x2^2).");

  const rawToks: VTok[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s.charAt(i);
    if (/[0-9.]/.test(ch)) {
      let num = "";
      while (i < s.length && /[0-9.]/.test(s.charAt(i))) num += s.charAt(i++);
      const v = Number(num);
      if (!Number.isFinite(v)) throw new Error(`Số không hợp lệ: ${num}`);
      rawToks.push({ type: "NUM", val: v });
    } else if (s.slice(i, i + 2).toLowerCase() === "x1") {
      rawToks.push({ type: "VAR", name: "x1" });
      i += 2;
    } else if (s.slice(i, i + 2).toLowerCase() === "x2") {
      rawToks.push({ type: "VAR", name: "x2" });
      i += 2;
    } else if (ch === "S" || ch === "s") {
      rawToks.push({ type: "VAR", name: "S" });
      i++;
    } else if (ch === "P" || ch === "p") {
      rawToks.push({ type: "VAR", name: "P" });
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
      throw new Error(`Ký tự không hỗ trợ trong Viète: '${ch}'`);
    }
  }

  // Tự chèn nhân ngầm: 3x2, x1(3x2+x1), (1/2)x1, x1x2
  const toks: VTok[] = [];
  for (const curr of rawToks) {
    const prev = toks[toks.length - 1];
    const prevIsVal = prev && (prev.type === "NUM" || prev.type === "VAR" || prev.type === "RP");
    const currIsVal = curr.type === "VAR" || curr.type === "LP";
    if (prevIsVal && currIsVal) toks.push({ type: "OP", op: "*" });
    toks.push(curr);
  }

  let pos = 0;
  const peek = (): VTok | undefined => toks[pos];
  const consume = (): VTok | undefined => toks[pos++];

  const parseExpr = (): Rat2 => {
    let left = parseTerm();
    while (true) {
      const t = peek();
      if (!t || t.type !== "OP" || (t.op !== "+" && t.op !== "-")) break;
      consume();
      left = r2Add(left, parseTerm(), t.op === "+" ? 1 : -1);
    }
    return left;
  };

  const parseTerm = (): Rat2 => {
    let left = parseUnary();
    while (true) {
      const t = peek();
      if (!t || t.type !== "OP" || (t.op !== "*" && t.op !== "/")) break;
      consume();
      left = t.op === "*" ? r2Mul(left, parseUnary()) : r2Div(left, parseUnary());
    }
    return left;
  };

  const parseUnary = (): Rat2 => {
    const t = peek();
    if (t && t.type === "OP" && (t.op === "+" || t.op === "-")) {
      consume();
      const v = parseUnary();
      return t.op === "-" ? { num: p2Scale(v.num, -1), den: v.den } : v;
    }
    return parsePow();
  };

  const parsePow = (): Rat2 => {
    const base = parsePrimary();
    const t = peek();
    if (t && t.type === "OP" && t.op === "^") {
      consume();
      const expR = parseUnary();
      const cNum = p2IsConst(expR.num);
      const cDen = p2IsConst(expR.den);
      if (cNum === null || cDen === null || Math.abs(cDen) < 1e-12) {
        throw new Error("Số mũ phải là hằng số nguyên.");
      }
      const expVal = cNum / cDen;
      if (!Number.isInteger(expVal) || Math.abs(expVal) > 8) {
        throw new Error("Số mũ phải là số nguyên từ -8 đến 8.");
      }
      if (expVal >= 0) {
        return r2Normalize({ num: p2Pow(base.num, expVal), den: p2Pow(base.den, expVal) });
      }
      return r2Normalize({ num: p2Pow(base.den, -expVal), den: p2Pow(base.num, -expVal) });
    }
    return base;
  };

  const parsePrimary = (): Rat2 => {
    const t = consume();
    if (!t) throw new Error("Biểu thức Viète chưa hoàn chỉnh.");
    if (t.type === "NUM") return { num: p2Const(t.val), den: p2Const(1) };
    if (t.type === "VAR") {
      if (t.name === "x1") return { num: POLY_X1, den: p2Const(1) };
      if (t.name === "x2") return { num: POLY_X2, den: p2Const(1) };
      if (t.name === "S") return { num: POLY_S, den: p2Const(1) };
      return { num: POLY_P, den: p2Const(1) };
    }
    if (t.type === "LP") {
      const v = parseExpr();
      if (peek()?.type === "RP") consume();
      return v;
    }
    throw new Error("Lỗi cú pháp biểu thức Viète.");
  };

  const res = parseExpr();
  if (pos < toks.length) throw new Error("Thừa ký tự hoặc dấu ngoặc ở cuối biểu thức.");
  return res;
}

// Thuật toán Gauss phân tích đa thức đối xứng P(x1, x2) thành tổng các hạng tử c * S^a * P^b
interface SymTerm {
  coef: number;
  sPow: number;
  pPow: number;
}

function reduceSymmetricPoly(poly: Poly2): SymTerm[] | null {
  for (const [k, v] of poly.entries()) {
    const [i, j] = p2ParseKey(k);
    const mirror = poly.get(p2Key(j, i)) ?? 0;
    if (Math.abs(v - mirror) > 1e-7) return null;
  }

  let rem: Poly2 = new Map(poly);
  const terms: SymTerm[] = [];

  for (let iter = 0; iter < 50 && rem.size > 0; iter++) {
    let bestI = -1;
    let bestJ = -1;
    for (const k of rem.keys()) {
      const [i, j] = p2ParseKey(k);
      if (i > bestI || (i === bestI && j > bestJ)) {
        bestI = i;
        bestJ = j;
      }
    }
    if (bestI < bestJ) return null;
    const c = rem.get(p2Key(bestI, bestJ)) ?? 0;
    const sPow = bestI - bestJ;
    const pPow = bestJ;
    terms.push({ coef: c, sPow, pPow });

    const sub = p2Scale(p2Mul(p2Pow(POLY_S, sPow), p2Pow(POLY_P, pPow)), c);
    rem = p2Add(rem, sub, -1);
  }

  if (rem.size > 0) return null;
  return terms;
}

function fmtExactScalar(x: number): string {
  const f = approxRational(x, 10000, 1e-8);
  if (f) return fmtFrac(f.p, f.q);
  return formatDecimal(x);
}

function formatSymTerms(terms: SymTerm[], expandedStyle: boolean): string {
  if (terms.length === 0) return "0";
  const parts: string[] = [];
  for (const t of terms) {
    if (Math.abs(t.coef) < 1e-10) continue;
    const neg = t.coef < 0;
    const absC = Math.abs(t.coef);
    const sign = neg ? (parts.length === 0 ? "−" : " − ") : parts.length === 0 ? "" : " + ";
    const hasVar = t.sPow > 0 || t.pPow > 0;

    let coefTxt = "";
    if (!hasVar || Math.abs(absC - 1) > 1e-10) {
      const f = approxRational(absC, 1000, 1e-8);
      if (f) {
        coefTxt = f.q === 1 ? String(f.p) : hasVar ? `(${f.p}/${f.q})` : `${f.p}/${f.q}`;
      } else {
        coefTxt = formatDecimal(absC);
      }
    }

    const sSym = expandedStyle ? "(x₁ + x₂)" : "S";
    const pSym = expandedStyle ? "(x₁x₂)" : "P";
    const sTxt = t.sPow === 0 ? "" : t.sPow === 1 ? sSym : `${sSym}${toSup(t.sPow)}`;
    const pTxt = t.pPow === 0 ? "" : t.pPow === 1 ? pSym : `${pSym}${toSup(t.pPow)}`;
    const sep = sTxt && pTxt && expandedStyle ? "·" : "";
    parts.push(`${sign}${coefTxt}${sTxt}${sep}${pTxt}`);
  }
  return parts.join("") || "0";
}

export function computeVieteQuadratic(
  rawA: string,
  rawB: string,
  rawC: string,
  rawExpr: string
): string {
  const a = parsePolyCoeff(rawA);
  const b = parsePolyCoeff(rawB);
  const c = parsePolyCoeff(rawC);

  if (Math.abs(a) < 1e-12) {
    return "Hệ thức Viète áp dụng cho phương trình bậc 2 (hệ số a ≠ 0).";
  }

  const delta = b * b - 4 * a * c;
  const ptStr = `${formatPolyString([a, b, c])} = 0`;
  const lines: string[] = [
    `PT bậc 2: ${ptStr}`,
    `Δ = b² − 4ac = ${fmtExactScalar(delta)} ${
      delta > 1e-12
        ? "> 0 ⇒ PT có 2 nghiệm phân biệt x₁, x₂."
        : Math.abs(delta) <= 1e-12
        ? "= 0 ⇒ PT có nghiệm kép x₁ = x₂."
        : "< 0 ⇒ PT vô nghiệm thực (không áp dụng Viète trên ℝ)."
    }`,
  ];

  if (delta < -1e-12) return lines.join("\n");

  const S = -b / a;
  const P = c / a;
  const sStr = fmtExactScalar(S);
  const pStr = fmtExactScalar(P);

  lines.push(
    "",
    "Theo định lí Viète:",
    `• S = x₁ + x₂ = −b/a = ${sStr}`,
    `• P = x₁ · x₂ = c/a = ${pStr}`
  );

  const exprTrim = rawExpr.trim();
  if (!exprTrim) return lines.join("\n");

  const sd = Math.sqrt(Math.max(0, delta));
  const x1 = (-b - sd) / (2 * a);
  const x2 = (-b + sd) / (2 * a);

  // Trường hợp đặc biệt |x1 - x2|
  const normAbs = exprTrim.replace(/\s+/g, "").replace(/x₁|x_1/gi, "x1").replace(/x₂|x_2/gi, "x2").replace(/−/g, "-");
  if (normAbs === "|x1-x2|" || normAbs === "|x2-x1|" || normAbs === "abs(x1-x2)") {
    const diffVal = Math.abs(x1 - x2);
    lines.push(
      "",
      `Biểu thức: A = |x₁ − x₂|`,
      `• Biến đổi theo S, P: |x₁ − x₂| = √((x₁ + x₂)² − 4x₁x₂) = √(S² − 4P)`,
      `• Thay số: √((${sStr})² − 4·(${pStr})) = √(${fmtExactScalar(S * S - 4 * P)}) ≈ ${formatDecimal(diffVal)}`
    );
    return lines.join("\n");
  }

  try {
    const rat = parseVieteRat2(exprTrim);
    const denVal1 = p2Eval(rat.den, x1, x2);
    if (Math.abs(denVal1) < 1e-12) {
      lines.push("", `Lỗi: Mẫu thức bằng 0 tại nghiệm của phương trình.`);
      return lines.join("\n");
    }

    const val1 = p2Eval(rat.num, x1, x2) / denVal1;
    const denVal2 = p2Eval(rat.den, x2, x1);
    const val2 = Math.abs(denVal2) < 1e-12 ? Number.NaN : p2Eval(rat.num, x2, x1) / denVal2;

    const symNum = reduceSymmetricPoly(rat.num);
    const symDen = reduceSymmetricPoly(rat.den);

    lines.push("", `Biểu thức: A = ${exprTrim}`);

    if (symNum && symDen) {
      const denIsOne = symDen.length === 1 && symDen[0]!.sPow === 0 && symDen[0]!.pPow === 0 && Math.abs(symDen[0]!.coef - 1) < 1e-10;
      const spCompact = denIsOne
        ? formatSymTerms(symNum, false)
        : `(${formatSymTerms(symNum, false)}) / (${formatSymTerms(symDen, false)})`;
      const spExpand = denIsOne
        ? formatSymTerms(symNum, true)
        : `(${formatSymTerms(symNum, true)}) / (${formatSymTerms(symDen, true)})`;

      const exactAns = fmtExactScalar(val1);
      const decAns = formatDecimal(val1);

      lines.push(
        `• Biến đổi về S, P: A = ${spCompact}`,
        `  ⇔ A = ${spExpand}`,
        exactAns === decAns
          ? `• Giá trị: A = ${exactAns}`
          : `• Giá trị: A = ${exactAns}  (≈ ${decAns})`
      );
    } else {
      lines.push(
        "• Lưu ý: Biểu thức không đối xứng giữa x₁ và x₂ nên phụ thuộc thứ tự chọn nghiệm:",
        `  – Với x₁ ≈ ${formatDecimal(x1)}, x₂ ≈ ${formatDecimal(x2)} ⇒ A ≈ ${formatDecimal(val1)}`,
        `  – Đổi vai trò (x₁ ↔ x₂) ⇒ A ≈ ${Number.isFinite(val2) ? formatDecimal(val2) : "Không xác định"}`
      );
    }
  } catch (err) {
    lines.push("", err instanceof Error ? err.message : "Lỗi biểu thức Viète.");
  }

  return lines.join("\n");
}