import { AngleMode, VarMap, formatDecimal } from "./mathEngine";

export interface CNum {
  re: number;
  im: number;
}

export interface ComplexEvalResult {
  ok: boolean;
  value?: CNum;
  algebraic: string;
  polar: string;
  latex: string;
  error?: string;
}

const cAdd = (a: CNum, b: CNum): CNum => ({ re: a.re + b.re, im: a.im + b.im });
const cSub = (a: CNum, b: CNum): CNum => ({ re: a.re - b.re, im: a.im - b.im });
const cMul = (a: CNum, b: CNum): CNum => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
const cDiv = (a: CNum, b: CNum): CNum => {
  const d = b.re * b.re + b.im * b.im;
  if (d < 1e-15) throw new Error("Math ERROR (Chia cho 0)");
  return {
    re: (a.re * b.re + a.im * b.im) / d,
    im: (a.im * b.re - a.re * b.im) / d,
  };
};
const cAbs = (z: CNum): number => Math.hypot(z.re, z.im);
const cArg = (z: CNum): number => Math.atan2(z.im, z.re);

const cPow = (base: CNum, exp: CNum): CNum => {
  // Lũy thừa nguyên dương/âm tính trực tiếp cho độ chính xác cao
  if (Math.abs(exp.im) < 1e-12 && Number.isInteger(exp.re)) {
    const n = exp.re;
    if (n === 0) return { re: 1, im: 0 };
    let res: CNum = { re: 1, im: 0 };
    let b = n > 0 ? base : cDiv({ re: 1, im: 0 }, base);
    let k = Math.abs(n);
    while (k > 0) {
      if (k & 1) res = cMul(res, b);
      b = cMul(b, b);
      k >>= 1;
    }
    return res;
  }
  const r = cAbs(base);
  if (r < 1e-15) return { re: 0, im: 0 };
  const theta = cArg(base);
  const lnR = Math.log(r);
  const a = exp.re * lnR - exp.im * theta;
  const b = exp.re * theta + exp.im * lnR;
  const mag = Math.exp(a);
  return { re: mag * Math.cos(b), im: mag * Math.sin(b) };
};

const cSqrt = (z: CNum): CNum => cPow(z, { re: 0.5, im: 0 });
const cExp = (z: CNum): CNum => {
  const m = Math.exp(z.re);
  return { re: m * Math.cos(z.im), im: m * Math.sin(z.im) };
};
const cLn = (z: CNum): CNum => ({ re: Math.log(cAbs(z)), im: cArg(z) });

function cleanZero(x: number): number {
  return Math.abs(x) < 1e-11 ? 0 : x;
}

export function formatComplexAlgebraic(z: CNum): string {
  const re = cleanZero(z.re);
  const im = cleanZero(z.im);
  if (im === 0) return formatDecimal(re);
  const absIm = Math.abs(im);
  const imPart = Math.abs(absIm - 1) < 1e-11 ? "i" : `${formatDecimal(absIm)}i`;
  if (re === 0) return im < 0 ? `-${imPart}` : imPart;
  return `${formatDecimal(re)} ${im < 0 ? "−" : "+"} ${imPart}`;
}

export function formatComplexPolar(z: CNum, angleMode: AngleMode): string {
  const r = cleanZero(cAbs(z));
  const rad = cleanZero(cArg(z));
  const ang = angleMode === "DEG" ? (rad * 180) / Math.PI : rad;
  return `${formatDecimal(r)} ∠ ${formatDecimal(ang)}${angleMode === "DEG" ? "°" : " rad"}`;
}

// Kiểm tra biểu thức có chứa đơn vị ảo i độc lập (tránh nhầm với sin, pi, asin, Int)
export function hasComplexUnit(expr: string): boolean {
  const stripped = expr.replace(/\b(asin|acos|atan|acot|sin|cos|tan|cot|pi|Int|conj|arg|abs|sqrt|exp|ln|Re|Im)\b/gi, "");
  return /\bi\b|\d+i\b|\)i\b/.test(stripped);
}

type Tok =
  | { type: "NUM"; val: number }
  | { type: "IMAG" }
  | { type: "ID"; name: string }
  | { type: "OP"; op: string }
  | { type: "LP" }
  | { type: "RP" };

function tokenizeComplex(raw: string): Tok[] {
  const s = raw
    .replace(/\s+/g, "")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/⁻¹/g, "^(-1)")
    .replace(/√/g, "sqrt")
    .replace(/π/g, "pi");

  const rawToks: Tok[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s.charAt(i);
    if (/[0-9.]/.test(ch)) {
      let num = "";
      while (i < s.length && /[0-9.]/.test(s.charAt(i))) num += s.charAt(i++);
      rawToks.push({ type: "NUM", val: Number(num) });
    } else if (/[a-zA-Z]/.test(ch)) {
      let id = "";
      while (i < s.length && /[a-zA-Z]/.test(s.charAt(i))) id += s.charAt(i++);
      if (id === "i") rawToks.push({ type: "IMAG" });
      else rawToks.push({ type: "ID", name: id });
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
      throw new Error(`Ký tự không hỗ trợ: ${ch}`);
    }
  }

  // Tự chèn phép nhân ngầm: 2i, 2(1+i), (1+i)(2-i), i(1+i), 2pi
  const out: Tok[] = [];
  for (let k = 0; k < rawToks.length; k++) {
    const prev = out[out.length - 1];
    const curr = rawToks[k];
    if (!curr) continue;
    const prevIsVal =
      prev && (prev.type === "NUM" || prev.type === "IMAG" || prev.type === "RP" || (prev.type === "ID" && ["pi", "e", "A", "B", "C", "D", "E", "F", "x", "y", "M", "Ans"].includes(prev.name)));
    const currIsVal =
      curr.type === "IMAG" || curr.type === "LP" || curr.type === "ID";
    if (prevIsVal && currIsVal) {
      out.push({ type: "OP", op: "*" });
    }
    out.push(curr);
  }
  return out;
}

export function evaluateComplexExpression(
  raw: string,
  angleMode: AngleMode,
  vars: VarMap
): ComplexEvalResult {
  try {
    const toks = tokenizeComplex(raw);
    let pos = 0;

    const peek = (): Tok | undefined => toks[pos];
    const consume = (): Tok | undefined => toks[pos++];

    const parseExpr = (): CNum => {
      let left = parseTerm();
      while (peek()?.type === "OP" && (peek() as { type: "OP"; op: string }).op.match(/^[+-]$/)) {
        const op = (consume() as { type: "OP"; op: string }).op;
        const right = parseTerm();
        left = op === "+" ? cAdd(left, right) : cSub(left, right);
      }
      return left;
    };

    const parseTerm = (): CNum => {
      let left = parseUnary();
      while (peek()?.type === "OP" && (peek() as { type: "OP"; op: string }).op.match(/^[*/]$/)) {
        const op = (consume() as { type: "OP"; op: string }).op;
        const right = parseUnary();
        left = op === "*" ? cMul(left, right) : cDiv(left, right);
      }
      return left;
    };

    const parseUnary = (): CNum => {
      const t = peek();
      if (t?.type === "OP" && (t.op === "+" || t.op === "-")) {
        consume();
        const v = parseUnary();
        return t.op === "-" ? { re: -v.re, im: -v.im } : v;
      }
      return parsePower();
    };

    const parsePower = (): CNum => {
      const base = parsePrimary();
      if (peek()?.type === "OP" && (peek() as { type: "OP"; op: string }).op === "^") {
        consume();
        const exp = parseUnary();
        return cPow(base, exp);
      }
      return base;
    };

    const parsePrimary = (): CNum => {
      const t = consume();
      if (!t) throw new Error("Syntax ERROR");

      if (t.type === "NUM") return { re: t.val, im: 0 };
      if (t.type === "IMAG") return { re: 0, im: 1 };

      if (t.type === "LP") {
        const v = parseExpr();
        if (peek()?.type === "RP") consume();
        return v;
      }

      if (t.type === "ID") {
        const name = t.name;
        if (name === "pi") return { re: Math.PI, im: 0 };
        if (name === "e") return { re: Math.E, im: 0 };
        if (vars[name] !== undefined && peek()?.type !== "LP") {
          return { re: vars[name] ?? 0, im: 0 };
        }
        // Hàm số phức: abs(z), conj(z), arg(z), Re(z), Im(z), sqrt(z), exp(z), ln(z)
        if (peek()?.type === "LP") {
          consume();
          const arg = parseExpr();
          if (peek()?.type === "RP") consume();
          const fn = name.toLowerCase();
          if (fn === "abs") return { re: cAbs(arg), im: 0 };
          if (fn === "conj") return { re: arg.re, im: -arg.im };
          if (fn === "re") return { re: arg.re, im: 0 };
          if (fn === "im") return { re: arg.im, im: 0 };
          if (fn === "arg") {
            const rad = cArg(arg);
            return { re: angleMode === "DEG" ? (rad * 180) / Math.PI : rad, im: 0 };
          }
          if (fn === "sqrt") return cSqrt(arg);
          if (fn === "exp") return cExp(arg);
          if (fn === "ln") return cLn(arg);
        }
        throw new Error(`Không nhận diện: ${name}`);
      }

      throw new Error("Syntax ERROR");
    };

    const val = parseExpr();
    if (pos < toks.length) throw new Error("Syntax ERROR");

    const algebraic = formatComplexAlgebraic(val);
    const polar = formatComplexPolar(val, angleMode);
    return {
      ok: true,
      value: val,
      algebraic,
      polar,
      latex: algebraic.replace(/−/g, "-"),
    };
  } catch (err) {
    return {
      ok: false,
      algebraic: "",
      polar: "",
      latex: "",
      error: err instanceof Error ? err.message : "Syntax ERROR",
    };
  }
}