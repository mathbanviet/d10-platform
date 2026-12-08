export type AngleMode = "DEG" | "RAD";
export type IneqOp = ">" | "<" | ">=" | "<=";
export type VarMap = Record<string, number>;

export interface ExactFormat {
  plain: string;
  latex: string;
  fracNum?: string;
  fracDen?: string;
}

export interface EvalResult {
  ok: boolean;
  value?: number;
  decimalText: string;
  exact?: ExactFormat;
  error?: string;
}

export interface ComplexVal {
  re: number;
  im: number;
}

export interface Point2D {
  name: string;
  x: number;
  y: number;
}

export interface Point3D {
  name: string;
  x: number;
  y: number;
  z: number;
}

type TokenType = "NUM" | "OP" | "FUNC" | "CONST" | "LPAREN" | "RPAREN" | "COMMA" | "POSTFIX";
interface Token {
  type: TokenType;
  value: string;
}

const FUNCTIONS = new Set([
  "sin", "cos", "tan", "cot",
  "asin", "acos", "atan", "acot",
  "sinh", "cosh", "tanh",
  "log", "ln", "logb",
  "sqrt", "cbrt", "nroot",
  "abs", "exp", "pow10",
  "nPr", "nCr", "GCD", "LCM", "Int", "Rnd",
]);

export function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

export function lcmInt(a: number, b: number): number {
  const x = Math.abs(Math.round(a));
  const y = Math.abs(Math.round(b));
  return x === 0 || y === 0 ? 0 : Math.abs((x / gcdInt(x, y)) * y);
}

export function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) throw new Error("Math ERROR");
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

export function factorizeInteger(n: number): string {
  if (!Number.isInteger(n) || Math.abs(n) < 2 || Math.abs(n) > 1e12) {
    return "Chỉ phân tích số nguyên (2 ≤ |n| ≤ 10¹²)";
  }
  const sign = n < 0 ? "-" : "";
  let rem = Math.abs(n);
  const factors: Array<{ p: number; exp: number }> = [];
  let d = 2;
  while (d * d <= rem) {
    if (rem % d === 0) {
      let c = 0;
      while (rem % d === 0) {
        rem = Math.floor(rem / d);
        c++;
      }
      factors.push({ p: d, exp: c });
    }
    d = d === 2 ? 3 : d + 2;
  }
  if (rem > 1) factors.push({ p: rem, exp: 1 });
  const toSup = (k: number) =>
    String(k).split("").map((ch) => "⁰¹²³⁴⁵⁶⁷⁸⁹".charAt(Number(ch))).join("");
  return sign + factors.map((f) => (f.exp === 1 ? `${f.p}` : `${f.p}${toSup(f.exp)}`)).join(" × ");
}

export function formatDMS(val: number): string {
  const sign = val < 0 ? "-" : "";
  const abs = Math.abs(val);
  const d = Math.floor(abs);
  const mF = (abs - d) * 60;
  const m = Math.floor(mF);
  const s = Number(((mF - m) * 60).toFixed(2));
  return `${sign}${d}° ${m}' ${s}"`;
}

export function formatDecimal(n: number): string {
  if (!Number.isFinite(n)) return "Math ERROR";
  if (Object.is(n, -0) || Math.abs(n) < 1e-12) return "0";
  return String(Number(n.toPrecision(10)));
}

function findSimpleRational(x: number, maxDen = 2000, tol = 1e-9): { p: number; q: number } | null {
  if (!Number.isFinite(x) || Math.abs(x) > 1e7) return null;
  const sign = x < 0 ? -1 : 1;
  const abs = Math.abs(x);
  if (Math.abs(abs - Math.round(abs)) < tol) return { p: sign * Math.round(abs), q: 1 };
  let h1 = 1, h2 = 0, k1 = 0, k2 = 1, b = abs;
  for (let i = 0; i < 32; i++) {
    const a = Math.floor(b);
    const h = a * h1 + h2;
    const k = a * k1 + k2;
    if (k > maxDen) break;
    h2 = h1; h1 = h; k2 = k1; k1 = k;
    if (Math.abs(abs - h1 / k1) < tol) return { p: sign * h1, q: k1 };
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }
  return null;
}

export function formatExactResult(val: number): ExactFormat | undefined {
  if (!Number.isFinite(val) || Math.abs(val) < 1e-11) return undefined;

  const rat = findSimpleRational(val, 5000, 1e-8);
  if (rat && rat.q > 1) {
    return {
      plain: `${rat.p}/${rat.q}`,
      latex: `\\frac{${rat.p}}{${rat.q}}`,
      fracNum: String(rat.p),
      fracDen: String(rat.q),
    };
  }
  if (rat && rat.q === 1) return undefined;

  const sign = val < 0 ? "-" : "";
  const abs = Math.abs(val);

  const sqRat = findSimpleRational(abs * abs, 500, 1e-7);
  if (sqRat && sqRat.p > 0) {
    const g0 = gcdInt(sqRat.p, sqRat.q);
    const n = sqRat.p / g0;
    const d = sqRat.q / g0;
    const prod = n * d;
    if (prod <= 100000) {
      let k = 1, r = prod;
      for (let f = 2; f * f <= r; f++) {
        while (r % (f * f) === 0) {
          r = Math.floor(r / (f * f));
          k *= f;
        }
      }
      if (r > 1 && r <= 200) {
        const g1 = gcdInt(k, d);
        const pOut = k / g1;
        const qOut = d / g1;
        const numPlain = pOut === 1 ? `√${r}` : `${pOut}√${r}`;
        const numLatex = pOut === 1 ? `\\sqrt{${r}}` : `${pOut}\\sqrt{${r}}`;
        if (qOut === 1) return { plain: `${sign}${numPlain}`, latex: `${sign}${numLatex}` };
        return {
          plain: `${sign}${numPlain}/${qOut}`,
          latex: `${sign}\\frac{${numLatex}}{${qOut}}`,
          fracNum: `${sign}${numPlain}`,
          fracDen: String(qOut),
        };
      }
    }
  }

  const piRat = findSimpleRational(val / Math.PI, 120, 1e-8);
  if (piRat && piRat.p !== 0 && Math.abs(piRat.p) <= 120) {
    const pAbs = Math.abs(piRat.p);
    const pSign = piRat.p < 0 ? "-" : "";
    const numPlain = pAbs === 1 ? `${pSign}π` : `${pSign}${pAbs}π`;
    const numLatex = pAbs === 1 ? `${pSign}\\pi` : `${pSign}${pAbs}\\pi`;
    if (piRat.q === 1) return { plain: numPlain, latex: numLatex };
    return {
      plain: `${numPlain}/${piRat.q}`,
      latex: `\\frac{${numLatex}}{${piRat.q}}`,
      fracNum: numPlain,
      fracDen: String(piRat.q),
    };
  }
  return undefined;
}

function splitTopLevelArgs(inner: string): string[] {
  const args: string[] = [];
  let depth = 0, current = "";
  for (let i = 0; i < inner.length; i++) {
    const ch = inner.charAt(i);
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      args.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  args.push(current);
  return args;
}

function preprocessCalculus(raw: string, angleMode: AngleMode, vars: VarMap): string {
  let expr = raw;
  const markers = ["d/dx(", "∫(", "Σ(", "Π("];
  for (let guard = 0; guard < 12; guard++) {
    let foundIdx = -1, foundMarker = "";
    for (const m of markers) {
      const idx = expr.lastIndexOf(m);
      if (idx > foundIdx) {
        foundIdx = idx;
        foundMarker = m;
      }
    }
    if (foundIdx === -1) break;
    const startArg = foundIdx + foundMarker.length;
    let depth = 1, endIdx = -1;
    for (let i = startArg; i < expr.length; i++) {
      const c = expr.charAt(i);
      if (c === "(") depth++;
      else if (c === ")") {
        depth--;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }
    if (endIdx === -1) throw new Error("Syntax ERROR");

    const parts = splitTopLevelArgs(expr.slice(startArg, endIdx));
    const body = parts[0] ?? "";
    let computed = 0;

    if (foundMarker === "d/dx(") {
      if (parts.length !== 2) throw new Error("Syntax ERROR");
      const aRes = evaluateExpression(parts[1] ?? "", angleMode, vars);
      if (!aRes.ok || aRes.value === undefined) throw new Error("Math ERROR");
      const a = aRes.value, h = 1e-4;
      const ev = (xv: number) => {
        const r = evaluateExpression(body, angleMode, { ...vars, x: xv });
        if (!r.ok || r.value === undefined) throw new Error("Math ERROR");
        return r.value;
      };
      computed = (-ev(a + 2 * h) + 8 * ev(a + h) - 8 * ev(a - h) + ev(a - 2 * h)) / (12 * h);
    } else if (foundMarker === "∫(") {
      if (parts.length !== 3) throw new Error("Syntax ERROR");
      const aRes = evaluateExpression(parts[1] ?? "", angleMode, vars);
      const bRes = evaluateExpression(parts[2] ?? "", angleMode, vars);
      if (!aRes.ok || !bRes.ok || aRes.value === undefined || bRes.value === undefined) {
        throw new Error("Math ERROR");
      }
      const a = aRes.value, b = bRes.value, N = 200, h = (b - a) / N;
      let sum = 0;
      for (let k = 0; k <= N; k++) {
        const r = evaluateExpression(body, angleMode, { ...vars, x: a + k * h });
        if (!r.ok || r.value === undefined) throw new Error("Math ERROR");
        const w = k === 0 || k === N ? 1 : k % 2 === 1 ? 4 : 2;
        sum += w * r.value;
      }
      computed = (h / 3) * sum;
    } else {
      if (parts.length !== 3) throw new Error("Syntax ERROR");
      const aRes = evaluateExpression(parts[1] ?? "", angleMode, vars);
      const bRes = evaluateExpression(parts[2] ?? "", angleMode, vars);
      if (!aRes.ok || !bRes.ok || aRes.value === undefined || bRes.value === undefined) {
        throw new Error("Math ERROR");
      }
      const st = Math.round(aRes.value), en = Math.round(bRes.value);
      if (en < st || en - st > 5000) throw new Error("Math ERROR");
      let acc = foundMarker === "Σ(" ? 0 : 1;
      for (let k = st; k <= en; k++) {
        const r = evaluateExpression(body, angleMode, { ...vars, x: k });
        if (!r.ok || r.value === undefined) throw new Error("Math ERROR");
        acc = foundMarker === "Σ(" ? acc + r.value : acc * r.value;
      }
      computed = acc;
    }
    expr = `${expr.slice(0, foundIdx)}(${computed})${expr.slice(endIdx + 1)}`;
  }
  return expr;
}

function tokenize(raw: string): Token[] {
  const expr = raw
    .replace(/\s+/g, "")
    .replace(/×10\^/g, "*10^")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/√/g, "sqrt")
    .replace(/∛/g, "cbrt")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/⁻¹/g, "^(-1)");

  const rawTokens: Token[] = [];
  let i = 0;
  while (i < expr.length) {
    const ch = expr.charAt(i);
    if (/[0-9.]/.test(ch)) {
      let num = "", dots = 0;
      while (i < expr.length && /[0-9.]/.test(expr.charAt(i))) {
        const c = expr.charAt(i);
        if (c === ".") dots++;
        if (dots > 1) throw new Error("Syntax ERROR");
        num += c;
        i++;
      }
      rawTokens.push({ type: "NUM", value: num });
      continue;
    }
    if (ch === "π") {
      rawTokens.push({ type: "CONST", value: "pi" });
      i++;
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let word = "";
      while (i < expr.length && /[a-zA-Z0-9]/.test(expr.charAt(i))) {
        word += expr.charAt(i);
        i++;
      }
      if (FUNCTIONS.has(word)) {
        rawTokens.push({ type: "FUNC", value: word });
      } else if (word === "Ans" || word === "PreAns" || word === "pi" || word === "e") {
        rawTokens.push({ type: "CONST", value: word });
      } else {
        for (let k = 0; k < word.length; k++) {
          const single = word.charAt(k);
          if ("ABCDEFxyM".includes(single)) rawTokens.push({ type: "CONST", value: single });
          else throw new Error("Syntax ERROR");
        }
      }
      continue;
    }
    if (ch === "(") { rawTokens.push({ type: "LPAREN", value: ch }); i++; continue; }
    if (ch === ")") { rawTokens.push({ type: "RPAREN", value: ch }); i++; continue; }
    if (ch === ",") { rawTokens.push({ type: "COMMA", value: ch }); i++; continue; }
    if (ch === "!" || ch === "%") { rawTokens.push({ type: "POSTFIX", value: ch }); i++; continue; }
    if (/[+\-*/^]/.test(ch)) { rawTokens.push({ type: "OP", value: ch }); i++; continue; }
    throw new Error("Syntax ERROR");
  }

  const tokens: Token[] = [];
  for (const curr of rawTokens) {
    const prev = tokens[tokens.length - 1];
    if (prev) {
      const prevEnds = prev.type === "NUM" || prev.type === "CONST" || prev.type === "RPAREN" || prev.type === "POSTFIX";
      const currStarts = curr.type === "NUM" || curr.type === "CONST" || curr.type === "FUNC" || curr.type === "LPAREN";
      if (prevEnds && currStarts) tokens.push({ type: "OP", value: "*" });
    }
    tokens.push(curr);
  }
  return tokens;
}

class Parser {
  private pos = 0;
  constructor(private tokens: Token[], private angleMode: AngleMode, private vars: VarMap) {}
  private peek(): Token | undefined { return this.tokens[this.pos]; }
  private consume(): Token {
    const t = this.tokens[this.pos++];
    if (!t) throw new Error("Syntax ERROR");
    return t;
  }
  public parse(): number {
    if (this.tokens.length === 0) throw new Error("Syntax ERROR");
    const v = this.parseExpr();
    if (this.pos < this.tokens.length) throw new Error("Syntax ERROR");
    return v;
  }
  private parseExpr(): number {
    let left = this.parseTerm();
    while (this.peek()?.type === "OP" && (this.peek()?.value === "+" || this.peek()?.value === "-")) {
      const op = this.consume().value;
      const right = this.parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  }
  private parseTerm(): number {
    let left = this.parseUnary();
    while (this.peek()?.type === "OP" && (this.peek()?.value === "*" || this.peek()?.value === "/")) {
      const op = this.consume().value;
      const right = this.parseUnary();
      if (op === "/") {
        if (Math.abs(right) < 1e-15) throw new Error("Math ERROR");
        left = left / right;
      } else left = left * right;
    }
    return left;
  }
  private parseUnary(): number {
    const t = this.peek();
    if (t?.type === "OP" && (t.value === "+" || t.value === "-")) {
      this.consume();
      const v = this.parseUnary();
      return t.value === "-" ? -v : v;
    }
    return this.parsePower();
  }
  private parsePower(): number {
    let base = this.parsePostfix();
    if (this.peek()?.type === "OP" && this.peek()?.value === "^") {
      this.consume();
      const exp = this.parseUnary();
      base = Math.pow(base, exp);
    }
    return base;
  }
  private parsePostfix(): number {
    let v = this.parsePrimary();
    while (this.peek()?.type === "POSTFIX") {
      const op = this.consume().value;
      if (op === "!") v = factorial(v);
      if (op === "%") v = v / 100;
    }
    return v;
  }
  private parsePrimary(): number {
    const t = this.peek();
    if (!t) throw new Error("Syntax ERROR");
    if (t.type === "NUM") {
      this.consume();
      const n = Number(t.value);
      if (Number.isNaN(n)) throw new Error("Syntax ERROR");
      return n;
    }
    if (t.type === "CONST") {
      this.consume();
      if (t.value === "pi") return Math.PI;
      if (t.value === "e") return Math.E;
      return this.vars[t.value] ?? 0;
    }
    if (t.type === "FUNC") {
      const fn = this.consume().value;
      const args: number[] = [];
      if (this.peek()?.type === "LPAREN") {
        this.consume();
        if (this.peek()?.type !== "RPAREN") {
          args.push(this.parseExpr());
          while (this.peek()?.type === "COMMA") {
            this.consume();
            args.push(this.parseExpr());
          }
        }
        if (this.peek()?.type === "RPAREN") this.consume();
      } else {
        args.push(this.parseUnary());
      }
      return this.applyFunc(fn, args);
    }
    if (t.type === "LPAREN") {
      this.consume();
      const v = this.parseExpr();
      if (this.peek()?.type === "RPAREN") this.consume();
      return v;
    }
    throw new Error("Syntax ERROR");
  }
  private applyFunc(fn: string, args: number[]): number {
    const a = args[0] ?? 0;
    const b = args[1] ?? 0;
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const toDeg = (rad: number) => (rad * 180) / Math.PI;

    switch (fn) {
      case "sin": {
        const v = Math.sin(this.angleMode === "DEG" ? toRad(a) : a);
        return Math.abs(v) < 1e-12 ? 0 : v;
      }
      case "cos": {
        const v = Math.cos(this.angleMode === "DEG" ? toRad(a) : a);
        return Math.abs(v) < 1e-12 ? 0 : v;
      }
      case "tan": {
        const rad = this.angleMode === "DEG" ? toRad(a) : a;
        if (Math.abs(Math.cos(rad)) < 1e-12) throw new Error("Math ERROR");
        const v = Math.tan(rad);
        return Math.abs(v) < 1e-12 ? 0 : v;
      }
      case "cot": {
        const rad = this.angleMode === "DEG" ? toRad(a) : a;
        const s = Math.sin(rad);
        if (Math.abs(s) < 1e-12) throw new Error("Math ERROR");
        const v = Math.cos(rad) / s;
        return Math.abs(v) < 1e-12 ? 0 : v;
      }
      case "asin": {
        if (a < -1 || a > 1) throw new Error("Math ERROR");
        return this.angleMode === "DEG" ? toDeg(Math.asin(a)) : Math.asin(a);
      }
      case "acos": {
        if (a < -1 || a > 1) throw new Error("Math ERROR");
        return this.angleMode === "DEG" ? toDeg(Math.acos(a)) : Math.acos(a);
      }
      case "atan":
        return this.angleMode === "DEG" ? toDeg(Math.atan(a)) : Math.atan(a);
      case "acot": {
        const r = a === 0 ? Math.PI / 2 : a > 0 ? Math.atan(1 / a) : Math.PI + Math.atan(1 / a);
        return this.angleMode === "DEG" ? toDeg(r) : r;
      }
      case "sinh": return Math.sinh(a);
      case "cosh": return Math.cosh(a);
      case "tanh": return Math.tanh(a);
      case "log":
        if (args.length === 2) {
          if (a <= 0 || a === 1 || b <= 0) throw new Error("Math ERROR");
          return Math.log(b) / Math.log(a);
        }
        if (a <= 0) throw new Error("Math ERROR");
        return Math.log10(a);
      case "logb":
        if (a <= 0 || a === 1 || b <= 0) throw new Error("Math ERROR");
        return Math.log(b) / Math.log(a);
      case "ln":
        if (a <= 0) throw new Error("Math ERROR");
        return Math.log(a);
      case "sqrt":
        if (a < 0) throw new Error("Math ERROR");
        return Math.sqrt(a);
      case "cbrt": return Math.cbrt(a);
      case "nroot":
        if (a === 0) throw new Error("Math ERROR");
        if (b < 0 && Number.isInteger(a) && Math.abs(a) % 2 === 1) return -Math.pow(-b, 1 / a);
        if (b < 0) throw new Error("Math ERROR");
        return Math.pow(b, 1 / a);
      case "abs": return Math.abs(a);
      case "exp": return Math.exp(a);
      case "pow10": return Math.pow(10, a);
      case "Int": return Math.trunc(a);
      case "Rnd": return Math.round(a);
      case "nPr": {
        if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || b > a) throw new Error("Math ERROR");
        let r = 1;
        for (let k = 0; k < b; k++) r *= a - k;
        return r;
      }
      case "nCr": {
        if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 || b > a) throw new Error("Math ERROR");
        const kMax = Math.min(b, a - b);
        let r = 1;
        for (let k = 1; k <= kMax; k++) r = (r * (a - kMax + k)) / k;
        return Math.round(r);
      }
      case "GCD": return gcdInt(a, b);
      case "LCM": return lcmInt(a, b);
      default: throw new Error("Syntax ERROR");
    }
  }
}

export function evaluateExpression(expression: string, angleMode: AngleMode, vars: VarMap): EvalResult {
  try {
    const pre = preprocessCalculus(expression, angleMode, vars);
    const tokens = tokenize(pre);
    const val = new Parser(tokens, angleMode, vars).parse();
    if (!Number.isFinite(val) || Number.isNaN(val)) {
      return { ok: false, decimalText: "", error: "Math ERROR" };
    }
    return { ok: true, value: val, decimalText: formatDecimal(val), exact: formatExactResult(val) };
  } catch (err) {
    return { ok: false, decimalText: "", error: err instanceof Error ? err.message : "Syntax ERROR" };
  }
}

export function solveEquationNumeric(
  rawEq: string,
  x0: number,
  angleMode: AngleMode,
  vars: VarMap
): { ok: boolean; root?: number; residual?: number; error?: string } {
  const parts = rawEq.split("=");
  const fnExpr = `(${parts[0] ?? ""})-(${parts[1] ?? "0"})`;
  const f = (xv: number): number => {
    const r = evaluateExpression(fnExpr, angleMode, { ...vars, x: xv });
    return r.ok && r.value !== undefined ? r.value : Number.NaN;
  };
  for (const start of [x0, x0 + 0.5, x0 - 0.5, 1, -1, 2, -2, 0.1, 5, -5]) {
    let x = start;
    for (let it = 0; it < 80; it++) {
      const fx = f(x);
      if (!Number.isFinite(fx)) break;
      if (Math.abs(fx) < 1e-10) return { ok: true, root: x, residual: Math.abs(fx) };
      const h = Math.max(1e-6, Math.abs(x) * 1e-6);
      const dfx = (f(x + h) - f(x - h)) / (2 * h);
      if (!Number.isFinite(dfx) || Math.abs(dfx) < 1e-12) break;
      const next = x - fx / dfx;
      if (!Number.isFinite(next) || Math.abs(next) > 1e12) break;
      if (Math.abs(next - x) < 1e-11 && Math.abs(f(next)) < 1e-7) {
        return { ok: true, root: next, residual: Math.abs(f(next)) };
      }
      x = next;
    }
  }
  return { ok: false, error: "Can't Solve" };
}

// ==================== SỐ PHỨC ====================
export function formatComplex(z: ComplexVal): string {
  const re = Math.abs(z.re) < 1e-9 ? 0 : Number(z.re.toPrecision(8));
  const im = Math.abs(z.im) < 1e-9 ? 0 : Number(z.im.toPrecision(8));
  if (im === 0) return String(re);
  if (re === 0) return im === 1 ? "i" : im === -1 ? "-i" : `${im}i`;
  return `${re}${im > 0 ? " + " : " - "}${Math.abs(im) === 1 ? "" : Math.abs(im)}i`;
}

export function formatComplexPolar(z: ComplexVal, mode: AngleMode): string {
  const r = Math.hypot(z.re, z.im);
  let ang = Math.atan2(z.im, z.re);
  if (mode === "DEG") ang = (ang * 180) / Math.PI;
  return `${formatDecimal(r)} ∠ ${formatDecimal(ang)}${mode === "DEG" ? "°" : " rad"}`;
}

// ==================== HỆ PT 2-4 ẨN & PT ĐA THỨC 2-4 ====================
export function solveLinearSystem(aug: number[][]): { status: "UNIQUE" | "INFINITE" | "NONE"; solutions?: number[] } {
  const n = aug.length;
  const m = aug.map((row) => [...row]);
  const get = (r: number, c: number) => m[r]?.[c] ?? 0;
  const set = (r: number, c: number, v: number) => {
    const row = m[r];
    if (row) row[c] = v;
  };
  let pr = 0;
  for (let col = 0; col < n && pr < n; col++) {
    let best = pr;
    for (let r = pr + 1; r < n; r++) {
      if (Math.abs(get(r, col)) > Math.abs(get(best, col))) best = r;
    }
    if (Math.abs(get(best, col)) < 1e-11) continue;
    const tmp = m[pr];
    const br = m[best];
    if (tmp && br) { m[pr] = br; m[best] = tmp; }
    const div = get(pr, col);
    for (let c = col; c <= n; c++) set(pr, c, get(pr, c) / div);
    for (let r = 0; r < n; r++) {
      if (r === pr) continue;
      const factor = get(r, col);
      for (let c = col; c <= n; c++) set(r, c, get(r, c) - factor * get(pr, c));
    }
    pr++;
  }
  for (let r = pr; r < n; r++) if (Math.abs(get(r, n)) > 1e-9) return { status: "NONE" };
  if (pr < n) return { status: "INFINITE" };
  return { status: "UNIQUE", solutions: Array.from({ length: n }, (_, r) => get(r, n)) };
}

export function solvePolynomial(coeffsInput: number[]): {
  roots: ComplexVal[];
  realRoots: number[];
  extrema: string[];
  steps: string[];
} {
  let start = 0;
  while (start < coeffsInput.length - 1 && Math.abs(coeffsInput[start] ?? 0) < 1e-12) start++;
  const coeffs = coeffsInput.slice(start);
  const deg = coeffs.length - 1;
  const steps: string[] = [];
  const extrema: string[] = [];
  if (deg <= 0) return { roots: [], realRoots: [], extrema: [], steps: ["Hằng số"] };
  if (deg === 1) {
    const x = -(coeffs[1] ?? 0) / (coeffs[0] ?? 1);
    return { roots: [{ re: x, im: 0 }], realRoots: [x], extrema: [], steps: [`x = ${formatDecimal(x)}`] };
  }
  if (deg === 2) {
    const a = coeffs[0] ?? 1, b = coeffs[1] ?? 0, c = coeffs[2] ?? 0;
    const delta = b * b - 4 * a * c;
    const xv = -b / (2 * a), yv = -delta / (4 * a);
    steps.push(`Δ = ${formatDecimal(delta)}`);
    extrema.push(`${a > 0 ? "GTNN" : "GTLN"}: (${formatDecimal(xv)} ; ${formatDecimal(yv)})`);
    if (delta > 1e-11) {
      const r1 = (-b - Math.sqrt(delta)) / (2 * a);
      const r2 = (-b + Math.sqrt(delta)) / (2 * a);
      const s = [r1, r2].sort((u, v) => u - v);
      return { roots: s.map((v) => ({ re: v, im: 0 })), realRoots: s, extrema, steps };
    }
    if (Math.abs(delta) <= 1e-11) return { roots: [{ re: xv, im: 0 }], realRoots: [xv], extrema, steps };
    const im = Math.sqrt(-delta) / Math.abs(2 * a);
    return { roots: [{ re: xv, im }, { re: xv, im: -im }], realRoots: [], extrema, steps };
  }

  const lead = coeffs[0] ?? 1;
  const monic = coeffs.map((v) => v / lead);
  const cMul = (u: ComplexVal, v: ComplexVal): ComplexVal => ({ re: u.re * v.re - u.im * v.im, im: u.re * v.im + u.im * v.re });
  const cDiv = (u: ComplexVal, v: ComplexVal): ComplexVal => {
    const d = v.re * v.re + v.im * v.im;
    return d < 1e-18 ? { re: 0, im: 0 } : { re: (u.re * v.re + u.im * v.im) / d, im: (u.im * v.re - u.re * v.im) / d };
  };
  const roots: ComplexVal[] = Array.from({ length: deg }, (_, k) => {
    const ang = (2 * Math.PI * k) / deg + 0.37;
    return { re: (1.3 + 0.1 * k) * Math.cos(ang), im: (1.3 + 0.1 * k) * Math.sin(ang) };
  });
  for (let it = 0; it < 140; it++) {
    let maxS = 0;
    for (let i = 0; i < deg; i++) {
      const zi = roots[i] ?? { re: 0, im: 0 };
      let pVal: ComplexVal = { re: 0, im: 0 };
      for (const c of monic) pVal = { re: cMul(pVal, zi).re + c, im: cMul(pVal, zi).im };
      let prod: ComplexVal = { re: 1, im: 0 };
      for (let j = 0; j < deg; j++) {
        if (i === j) continue;
        const zj = roots[j] ?? { re: 0, im: 0 };
        prod = cMul(prod, { re: zi.re - zj.re, im: zi.im - zj.im });
      }
      const d = cDiv(pVal, prod);
      roots[i] = { re: zi.re - d.re, im: zi.im - d.im };
      maxS = Math.max(maxS, Math.hypot(d.re, d.im));
    }
    if (maxS < 1e-12) break;
  }
  const cleaned = roots.map((z) => ({ re: Math.abs(z.re) < 1e-8 ? 0 : z.re, im: Math.abs(z.im) < 1e-6 ? 0 : z.im }));
  const realRoots = cleaned.filter((z) => z.im === 0).map((z) => z.re).sort((u, v) => u - v);
  return { roots: cleaned, realRoots, extrema, steps: [`Giải đa thức bậc ${deg} (Durand-Kerner).`] };
}

export function solvePolynomialInequality(coeffs: number[], op: IneqOp): string {
  const { realRoots } = solvePolynomial(coeffs);
  const uniq: number[] = [];
  for (const r of realRoots) {
    const prev = uniq[uniq.length - 1];
    if (prev === undefined || Math.abs(r - prev) > 1e-6) uniq.push(r);
  }
  const evalR = (x: number) => coeffs.reduce((acc, c) => acc * x + c, 0);
  const ok = (v: number) => (op === ">" ? v > 1e-9 : op === "<" ? v < -1e-9 : op === ">=" ? v >= -1e-9 : v <= 1e-9);
  const inc = op === ">=" || op === "<=";
  const pts = [-Infinity, ...uniq, Infinity];
  const ints: string[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const L = pts[i] ?? -Infinity, R = pts[i + 1] ?? Infinity;
    const tx = !Number.isFinite(L) && !Number.isFinite(R) ? 0 : !Number.isFinite(L) ? R - 1 : !Number.isFinite(R) ? L + 1 : (L + R) / 2;
    if (ok(evalR(tx))) {
      ints.push(`${!Number.isFinite(L) ? "(-∞" : `${inc ? "[" : "("}${formatDecimal(L)}`} ; ${!Number.isFinite(R) ? "+∞)" : `${formatDecimal(R)}${inc ? "]" : ")"}`}`);
    }
  }
  if (ints.length === 0) return inc && uniq.length > 0 ? `x ∈ {${uniq.map(formatDecimal).join("; ")}}` : "Vô nghiệm (S = ∅)";
  if (ints.length === 1 && ints[0] === "(-∞ ; +∞)") return "Nghiệm đúng ∀x ∈ ℝ";
  return `S = ${ints.join(" ∪ ")}`;
}

// ==================== HỆ BẤT PHƯƠNG TRÌNH 2 ẨN (MIỀN NGHIỆM) ====================
export interface LinearIneq2D {
  a: number;
  b: number;
  op: IneqOp;
  c: number;
}

export interface Ineq2DResult {
  polygon: Array<{ x: number; y: number }>;
  realVertices: Array<{ x: number; y: number }>;
  unbounded: boolean;
  empty: boolean;
}

export function solveLinearIneq2D(ineqs: LinearIneq2D[], bound = 200): Ineq2DResult {
  let poly: Array<{ x: number; y: number }> = [
    { x: -bound, y: -bound },
    { x: bound, y: -bound },
    { x: bound, y: bound },
    { x: -bound, y: bound },
  ];

  for (const ineq of ineqs) {
    // Chuẩn hóa về Ax + By <= C
    const flip = ineq.op === ">" || ineq.op === ">=";
    const A = flip ? -ineq.a : ineq.a;
    const B = flip ? -ineq.b : ineq.b;
    const C = flip ? -ineq.c : ineq.c;
    if (Math.abs(A) < 1e-12 && Math.abs(B) < 1e-12) {
      if (0 > C + 1e-9) return { polygon: [], realVertices: [], unbounded: false, empty: true };
      continue;
    }

    const inside = (p: { x: number; y: number }) => A * p.x + B * p.y <= C + 1e-8;
    const intersect = (p1: { x: number; y: number }, p2: { x: number; y: number }) => {
      const v1 = A * p1.x + B * p1.y - C;
      const v2 = A * p2.x + B * p2.y - C;
      const denom = v1 - v2;
      if (Math.abs(denom) < 1e-12) return p1;
      const t = v1 / denom;
      return { x: p1.x + t * (p2.x - p1.x), y: p1.y + t * (p2.y - p1.y) };
    };

    const next: Array<{ x: number; y: number }> = [];
    for (let i = 0; i < poly.length; i++) {
      const curr = poly[i];
      const prev = poly[(i + poly.length - 1) % poly.length];
      if (!curr || !prev) continue;
      const cIn = inside(curr), pIn = inside(prev);
      if (cIn) {
        if (!pIn) next.push(intersect(prev, curr));
        next.push(curr);
      } else if (pIn) {
        next.push(intersect(prev, curr));
      }
    }
    poly = next;
    if (poly.length === 0) break;
  }

  if (poly.length < 3) return { polygon: [], realVertices: [], unbounded: false, empty: true };
  const unbounded = poly.some((p) => Math.abs(p.x) >= bound - 0.5 || Math.abs(p.y) >= bound - 0.5);
  const realVertices: Array<{ x: number; y: number }> = [];
  for (const p of poly) {
    if (Math.abs(p.x) < bound - 0.5 && Math.abs(p.y) < bound - 0.5) {
      if (!realVertices.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < 1e-5)) {
        realVertices.push(p);
      }
    }
  }
  return { polygon: poly, realVertices, unbounded, empty: false };
}

// ==================== MA TRẬN ====================
export function matDet(A: number[][]): number {
  const n = A.length;
  const m = A.map((r) => [...r]);
  const get = (r: number, c: number) => m[r]?.[c] ?? 0;
  const set = (r: number, c: number, v: number) => { const row = m[r]; if (row) row[c] = v; };
  let det = 1;
  for (let col = 0; col < n; col++) {
    let pv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(get(r, col)) > Math.abs(get(pv, col))) pv = r;
    if (Math.abs(get(pv, col)) < 1e-12) return 0;
    if (pv !== col) {
      const t = m[col], p = m[pv];
      if (t && p) { m[col] = p; m[pv] = t; }
      det = -det;
    }
    const diag = get(col, col);
    det *= diag;
    for (let r = col + 1; r < n; r++) {
      const f = get(r, col) / diag;
      for (let c = col; c < n; c++) set(r, c, get(r, c) - f * get(col, c));
    }
  }
  return det;
}

export function matInverse(A: number[][]): number[][] | null {
  const n = A.length;
  const aug = A.map((row, i) => [...row, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  const get = (r: number, c: number) => aug[r]?.[c] ?? 0;
  const set = (r: number, c: number, v: number) => { const row = aug[r]; if (row) row[c] = v; };
  for (let col = 0; col < n; col++) {
    let pv = col;
    for (let r = col + 1; r < n; r++) if (Math.abs(get(r, col)) > Math.abs(get(pv, col))) pv = r;
    if (Math.abs(get(pv, col)) < 1e-11) return null;
    const t = aug[col], p = aug[pv];
    if (t && p) { aug[col] = p; aug[pv] = t; }
    const diag = get(col, col);
    for (let c = 0; c < 2 * n; c++) set(col, c, get(col, c) / diag);
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = get(r, col);
      for (let c = 0; c < 2 * n; c++) set(r, c, get(r, c) - f * get(col, c));
    }
  }
  return aug.map((row) => row.slice(n));
}

export function matTranspose(A: number[][]): number[][] {
  return Array.from({ length: A.length }, (_, r) => Array.from({ length: A.length }, (_, c) => A[c]?.[r] ?? 0));
}

export function matMul(A: number[][], B: number[][]): number[][] {
  const n = A.length;
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => {
      let s = 0;
      for (let k = 0; k < n; k++) s += (A[r]?.[k] ?? 0) * (B[k]?.[c] ?? 0);
      return s;
    })
  );
}

export function matAdd(A: number[][], B: number[][], sign = 1): number[][] {
  return Array.from({ length: A.length }, (_, r) =>
    Array.from({ length: A.length }, (_, c) => (A[r]?.[c] ?? 0) + sign * (B[r]?.[c] ?? 0))
  );
}

// ==================== THỐNG KÊ MẪU SỐ LIỆU GHÉP NHÓM (SGK 2018) ====================
export interface GroupedRow {
  a: number;
  b: number;
  freq: number;
}

export interface GroupedStatsResult {
  n: number;
  mean: number;
  mode: number;
  q1: number;
  median: number;
  q3: number;
  iqr: number;
  popVar: number;
  popSD: number;
  sampleVar: number;
  sampleSD: number;
}

export function computeGroupedStats(rowsInput: GroupedRow[]): GroupedStatsResult | null {
  const rows = rowsInput.filter((r) => Number.isFinite(r.a) && Number.isFinite(r.b) && r.b > r.a && r.freq > 0);
  if (rows.length === 0) return null;
  const n = rows.reduce((s, r) => s + r.freq, 0);
  if (n <= 0) return null;

  const mean = rows.reduce((s, r) => s + ((r.a + r.b) / 2) * r.freq, 0) / n;
  const popVar = rows.reduce((s, r) => s + r.freq * (((r.a + r.b) / 2) - mean) ** 2, 0) / n;
  const sampleVar = n > 1 ? (popVar * n) / (n - 1) : 0;

  const calcQuartile = (k: number): number => {
    const target = (k * n) / 4;
    let cum = 0;
    for (const r of rows) {
      if (cum + r.freq >= target) {
        return r.a + ((target - cum) / r.freq) * (r.b - r.a);
      }
      cum += r.freq;
    }
    return rows[rows.length - 1]?.b ?? 0;
  };

  let maxIdx = 0;
  for (let i = 1; i < rows.length; i++) {
    if ((rows[i]?.freq ?? 0) > (rows[maxIdx]?.freq ?? 0)) maxIdx = i;
  }
  const mRow = rows[maxIdx] ?? { a: 0, b: 1, freq: 1 };
  const nPrev = rows[maxIdx - 1]?.freq ?? 0;
  const nNext = rows[maxIdx + 1]?.freq ?? 0;
  const denom = (mRow.freq - nPrev) + (mRow.freq - nNext);
  const mode = denom > 0 ? mRow.a + ((mRow.freq - nPrev) / denom) * (mRow.b - mRow.a) : (mRow.a + mRow.b) / 2;

  const q1 = calcQuartile(1);
  const median = calcQuartile(2);
  const q3 = calcQuartile(3);

  return {
    n,
    mean,
    mode,
    q1,
    median,
    q3,
    iqr: q3 - q1,
    popVar,
    popSD: Math.sqrt(popVar),
    sampleVar,
    sampleSD: Math.sqrt(sampleVar),
  };
}

// ==================== 3 ĐƯỜNG CONIC ====================
export type ConicType = "ELLIPSE" | "HYPERBOLA" | "PARABOLA";

export interface ConicResult {
  type: ConicType;
  equation: string;
  lines: string[];
  a: number;
  b: number;
  c: number;
  p: number;
  majorAxis: "Ox" | "Oy";
}

export function computeConic(type: ConicType, param1: number, param2: number): ConicResult | null {
  if (type === "ELLIPSE") {
    if (param1 <= 0 || param2 <= 0) return null;
    const a = param1, b = param2;
    const majorAxis: "Ox" | "Oy" = a >= b ? "Ox" : "Oy";
    const big = Math.max(a, b), small = Math.min(a, b);
    const c = Math.sqrt(Math.max(0, big * big - small * small));
    const e = c / big;
    const lines = [
      `Bán trục lớn = ${formatDecimal(big)} | Bán trục bé = ${formatDecimal(small)}`,
      `Độ dài trục lớn = ${formatDecimal(2 * big)} | Trục bé = ${formatDecimal(2 * small)}`,
      `Tiêu cự 2c = ${formatDecimal(2 * c)} (c = ${formatDecimal(c)})`,
      `Trục tiêu: ${majorAxis}`,
      majorAxis === "Ox"
        ? `Tiêu điểm: F₁(-${formatDecimal(c)}; 0), F₂(${formatDecimal(c)}; 0)`
        : `Tiêu điểm: F₁(0; -${formatDecimal(c)}), F₂(0; ${formatDecimal(c)})`,
      `Các đỉnh: A₁(-${formatDecimal(a)}; 0), A₂(${formatDecimal(a)}; 0), B₁(0; -${formatDecimal(b)}), B₂(0; ${formatDecimal(b)})`,
      `Tâm sai e = c/a = ${formatDecimal(e)}`,
      c > 1e-9
        ? `Đường chuẩn: ${majorAxis === "Ox" ? "x" : "y"} = ±${formatDecimal(big / e)}`
        : "Đường tròn (e = 0, không có đường chuẩn hữu hạn)",
    ];
    return { type, equation: `x²/${formatDecimal(a * a)} + y²/${formatDecimal(b * b)} = 1`, lines, a, b, c, p: 0, majorAxis };
  }

  if (type === "HYPERBOLA") {
    if (param1 <= 0 || param2 <= 0) return null;
    const a = param1, b = param2;
    const c = Math.hypot(a, b);
    const e = c / a;
    const lines = [
      `Bán trục thực a = ${formatDecimal(a)} | Bán trục ảo b = ${formatDecimal(b)}`,
      `Trục thực 2a = ${formatDecimal(2 * a)} | Trục ảo 2b = ${formatDecimal(2 * b)}`,
      `Tiêu cự 2c = ${formatDecimal(2 * c)} (c = ${formatDecimal(c)})`,
      `Trục tiêu: Ox`,
      `Tiêu điểm: F₁(-${formatDecimal(c)}; 0), F₂(${formatDecimal(c)}; 0)`,
      `Đỉnh thực: A₁(-${formatDecimal(a)}; 0), A₂(${formatDecimal(a)}; 0)`,
      `Tâm sai e = c/a = ${formatDecimal(e)}`,
      `2 đường tiệm cận: y = ±${formatDecimal(b / a)}x`,
      `2 đường chuẩn: x = ±${formatDecimal(a / e)}`,
    ];
    return { type, equation: `x²/${formatDecimal(a * a)} - y²/${formatDecimal(b * b)} = 1`, lines, a, b, c, p: 0, majorAxis: "Ox" };
  }

  // PARABOLA y^2 = 2px
  if (Math.abs(param1) < 1e-9) return null;
  const p = param1;
  const lines = [
    `Tham số tiêu p = ${formatDecimal(p)}`,
    `Đỉnh: O(0; 0) | Trục tiêu (trục đối xứng): Ox`,
    `Tiêu điểm: F(${formatDecimal(p / 2)}; 0)`,
    `Đường chuẩn Δ: x = ${formatDecimal(-p / 2)}`,
    `Tâm sai: e = 1`,
  ];
  return { type, equation: `y² = ${formatDecimal(2 * p)}x`, lines, a: 0, b: 0, c: p / 2, p, majorAxis: "Ox" };
}

// ==================== PHƯƠNG TRÌNH LƯỢNG GIÁC + NGHIỆM TRÊN [A; B] ====================
export type TrigFuncType = "sin" | "cos" | "tan" | "cot";

export interface TrigSolveResult {
  ok: boolean;
  generalSolutions: string[];
  intervalRoots: Array<{ rad: string; deg: string; val: number }>;
  error?: string;
}

export function solveTrigEquation(
  fn: TrigFuncType,
  aExpr: string,
  bExpr: string,
  mExpr: string,
  minExpr: string,
  maxExpr: string,
  includeMin: boolean,
  includeMax: boolean
): TrigSolveResult {
  const vars: VarMap = {};
  const aR = evaluateExpression(aExpr || "1", "RAD", vars);
  const bR = evaluateExpression(bExpr || "0", "RAD", vars);
  const mR = evaluateExpression(mExpr || "0", "RAD", vars);
  const minR = evaluateExpression(minExpr || "0", "RAD", vars);
  const maxR = evaluateExpression(maxExpr || "2π", "RAD", vars);

  if (!aR.ok || !bR.ok || !mR.ok || aR.value === undefined || bR.value === undefined || mR.value === undefined) {
    return { ok: false, generalSolutions: [], intervalRoots: [], error: "Lỗi cú pháp hệ số a, b hoặc m." };
  }
  const a = aR.value, b = bR.value, m = mR.value;
  if (Math.abs(a) < 1e-12) return { ok: false, generalSolutions: [], intervalRoots: [], error: "Hệ số a phải khác 0." };
  if ((fn === "sin" || fn === "cos") && Math.abs(m) > 1 + 1e-9) {
    return { ok: true, generalSolutions: ["Phương trình vô nghiệm (vì |m| > 1)."], intervalRoots: [] };
  }

  const branches: Array<{ x0: number; period: number }> = [];
  const PI = Math.PI;

  if (fn === "sin") {
    const mc = Math.max(-1, Math.min(1, m));
    if (Math.abs(mc) < 1e-10) {
      branches.push({ x0: -b / a, period: PI / Math.abs(a) });
    } else if (Math.abs(mc - 1) < 1e-10) {
      branches.push({ x0: (PI / 2 - b) / a, period: (2 * PI) / Math.abs(a) });
    } else if (Math.abs(mc + 1) < 1e-10) {
      branches.push({ x0: (-PI / 2 - b) / a, period: (2 * PI) / Math.abs(a) });
    } else {
      const alpha = Math.asin(mc);
      branches.push({ x0: (alpha - b) / a, period: (2 * PI) / Math.abs(a) });
      branches.push({ x0: (PI - alpha - b) / a, period: (2 * PI) / Math.abs(a) });
    }
  } else if (fn === "cos") {
    const mc = Math.max(-1, Math.min(1, m));
    if (Math.abs(mc) < 1e-10) {
      branches.push({ x0: (PI / 2 - b) / a, period: PI / Math.abs(a) });
    } else if (Math.abs(mc - 1) < 1e-10) {
      branches.push({ x0: -b / a, period: (2 * PI) / Math.abs(a) });
    } else if (Math.abs(mc + 1) < 1e-10) {
      branches.push({ x0: (PI - b) / a, period: (2 * PI) / Math.abs(a) });
    } else {
      const alpha = Math.acos(mc);
      branches.push({ x0: (alpha - b) / a, period: (2 * PI) / Math.abs(a) });
      branches.push({ x0: (-alpha - b) / a, period: (2 * PI) / Math.abs(a) });
    }
  } else if (fn === "tan") {
    const alpha = Math.atan(m);
    branches.push({ x0: (alpha - b) / a, period: PI / Math.abs(a) });
  } else {
    const alpha = m === 0 ? PI / 2 : m > 0 ? Math.atan(1 / m) : PI + Math.atan(1 / m);
    branches.push({ x0: (alpha - b) / a, period: PI / Math.abs(a) });
  }

  const fmtPi = (v: number) => formatExactResult(v)?.plain ?? formatDecimal(v);
  const generalSolutions = branches.map((br, idx) => {
    const x0s = Math.abs(br.x0) < 1e-10 ? "" : `${fmtPi(br.x0)} + `;
    const deg0 = formatDecimal((br.x0 * 180) / PI);
    const degP = formatDecimal((br.period * 180) / PI);
    return `x${branches.length > 1 ? idx + 1 : ""} = ${x0s}k·${fmtPi(br.period)}  (≈ ${deg0}° + k·${degP}°, k ∈ ℤ)`;
  });

  const intervalRoots: Array<{ rad: string; deg: string; val: number }> = [];
  if (minR.ok && maxR.ok && minR.value !== undefined && maxR.value !== undefined && maxR.value >= minR.value) {
    const L = minR.value, R = maxR.value;
    const rawVals: number[] = [];
    for (const br of branches) {
      const kMin = Math.floor((L - br.x0) / br.period) - 1;
      const kMax = Math.ceil((R - br.x0) / br.period) + 1;
      for (let k = kMin; k <= kMax; k++) {
        const xv = br.x0 + k * br.period;
        const okL = includeMin ? xv >= L - 1e-9 : xv > L + 1e-9;
        const okR = includeMax ? xv <= R + 1e-9 : xv < R - 1e-9;
        if (okL && okR) rawVals.push(xv);
        if (rawVals.length > 200) break;
      }
    }
    rawVals.sort((u, v) => u - v);
    for (const v of rawVals) {
      const prev = intervalRoots[intervalRoots.length - 1];
      if (!prev || Math.abs(v - prev.val) > 1e-6) {
        intervalRoots.push({
          rad: fmtPi(v),
          deg: `${formatDecimal((v * 180) / PI)}°`,
          val: v,
        });
      }
    }
  }

  return { ok: true, generalSolutions, intervalRoots };
}

// ==================== GIỚI HẠN (LIMIT) ====================
export type LimitDirection = "BOTH" | "RIGHT" | "LEFT" | "POS_INF" | "NEG_INF";

export interface LimitResult {
  ok: boolean;
  display: string;
  detail: string;
}

export function computeLimit(expr: string, targetExpr: string, dir: LimitDirection, angleMode: AngleMode): LimitResult {
  const vars: VarMap = {};
  const evalAt = (x: number): number => {
    const r = evaluateExpression(expr, angleMode, { ...vars, x });
    return r.ok && r.value !== undefined ? r.value : Number.NaN;
  };

  const probeSide = (xs: number[]): { type: "FINITE" | "POS_INF" | "NEG_INF" | "NONE"; val?: number } => {
    const ys = xs.map(evalAt).filter((v) => Number.isFinite(v));
    if (ys.length < 3) return { type: "NONE" };
    const last = ys[ys.length - 1] ?? 0;
    const prev = ys[ys.length - 2] ?? 0;
    const prev2 = ys[ys.length - 3] ?? 0;

    if (Math.abs(last) > 1e6 && Math.abs(last) > Math.abs(prev) * 2) {
      return { type: last > 0 ? "POS_INF" : "NEG_INF" };
    }
    if (Math.abs(last - prev) < Math.max(1e-4, Math.abs(last) * 1e-4) && Math.abs(prev - prev2) < Math.max(1e-2, Math.abs(prev) * 1e-2)) {
      return { type: "FINITE", val: Math.abs(last) < 1e-9 ? 0 : last };
    }
    return { type: "NONE" };
  };

  const fmtSide = (s: { type: string; val?: number }) => {
    if (s.type === "POS_INF") return "+∞";
    if (s.type === "NEG_INF") return "-∞";
    if (s.type === "FINITE" && s.val !== undefined) {
      const ex = formatExactResult(s.val);
      return ex ? `${ex.plain}  (≈ ${formatDecimal(s.val)})` : formatDecimal(s.val);
    }
    return "Không xác định";
  };

  if (dir === "POS_INF" || dir === "NEG_INF") {
    const sgn = dir === "POS_INF" ? 1 : -1;
    const res = probeSide([1e2, 1e3, 1e4, 1e5, 1e6].map((v) => sgn * v));
    return { ok: res.type !== "NONE", display: fmtSide(res), detail: `Khảo sát khi x → ${sgn > 0 ? "+∞" : "-∞"}` };
  }

  const tR = evaluateExpression(targetExpr || "0", angleMode, vars);
  if (!tR.ok || tR.value === undefined) return { ok: false, display: "Lỗi giá trị x₀", detail: "" };
  const x0 = tR.value;
  const hs = [1e-2, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7];
  const right = probeSide(hs.map((h) => x0 + h));
  const left = probeSide(hs.map((h) => x0 - h));

  if (dir === "RIGHT") return { ok: right.type !== "NONE", display: fmtSide(right), detail: `Giới hạn phải x → ${formatDecimal(x0)}⁺` };
  if (dir === "LEFT") return { ok: left.type !== "NONE", display: fmtSide(left), detail: `Giới hạn trái x → ${formatDecimal(x0)}⁻` };

  if (right.type === left.type) {
    if (right.type === "FINITE" && right.val !== undefined && left.val !== undefined) {
      if (Math.abs(right.val - left.val) < Math.max(1e-3, Math.abs(right.val) * 1e-3)) {
        const avg = (right.val + left.val) / 2;
        return {
          ok: true,
          display: fmtSide({ type: "FINITE", val: avg }),
          detail: `Giới hạn trái = Giới hạn phải = ${formatDecimal(avg)}`,
        };
      }
      return {
        ok: true,
        display: "Không tồn tại giới hạn",
        detail: `Lim trái = ${fmtSide(left)} ≠ Lim phải = ${fmtSide(right)}`,
      };
    }
    if (right.type === "POS_INF" || right.type === "NEG_INF") {
      return { ok: true, display: fmtSide(right), detail: `Cả hai phía cùng tiến tới ${fmtSide(right)}` };
    }
  }
  return {
    ok: true,
    display: "Không tồn tại giới hạn",
    detail: `Lim trái = ${fmtSide(left)} | Lim phải = ${fmtSide(right)}`,
  };
}

// ==================== TÍCH PHÂN BẤT ĐỊNH (NGUYÊN HÀM + C) ====================
export function computeIndefiniteIntegral(rawInput: string): { ok: boolean; result: string; note: string } {
  const clean = rawInput
    .replace(/\s+/g, "")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/√\(x\)/g, "x^(0.5)")
    .replace(/√x/g, "x^(0.5)");

  if (!clean) return { ok: false, result: "", note: "Nhập hàm f(x)" };

  // Tách thành các hạng tử ở cấp ngoặc 0
  const terms: string[] = [];
  let depth = 0, start = 0;
  for (let i = 0; i < clean.length; i++) {
    const ch = clean.charAt(i);
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if ((ch === "+" || ch === "-") && depth === 0 && i > start) {
      const prevCh = clean.charAt(i - 1);
      if (prevCh !== "^" && prevCh !== "*" && prevCh !== "/") {
        terms.push(clean.slice(start, i));
        start = i;
      }
    }
  }
  terms.push(clean.slice(start));

  const fmtCoeff = (v: number): string => {
    const ex = formatExactResult(v);
    return ex ? `(${ex.plain})` : formatDecimal(v);
  };

  const integrateTerm = (rawTerm: string): { sign: string; body: string } | null => {
    let sign = 1;
    let t = rawTerm;
    if (t.startsWith("+")) t = t.slice(1);
    else if (t.startsWith("-")) { sign = -1; t = t.slice(1); }
    if (!t) return null;

    // 1. Hằng số thuần
    if (/^[0-9.]+$/.test(t)) {
      const c = Number(t);
      return { sign: sign < 0 ? "-" : "+", body: c === 1 ? "x" : `${formatDecimal(c)}x` };
    }

    // 2. c * x^n hoặc c * x
    const mPow = t.match(/^(?:([0-9.]+)\*?)?x(?:\^\(?(-?[0-9./]+)\)?)?$/);
    if (mPow) {
      const c = (mPow[1] ? Number(mPow[1]) : 1) * sign;
      let n = 1;
      if (mPow[2]) {
        const pEval = evaluateExpression(mPow[2], "RAD", {});
        n = pEval.ok && pEval.value !== undefined ? pEval.value : Number(mPow[2]);
      }
      if (Math.abs(n + 1) < 1e-9) {
        return { sign: c < 0 ? "-" : "+", body: `${Math.abs(c) === 1 ? "" : formatDecimal(Math.abs(c))}ln|x|` };
      }
      const newN = n + 1;
      const coeff = c / newN;
      const cAbs = Math.abs(coeff);
      const cStr = Math.abs(cAbs - 1) < 1e-9 ? "" : `${fmtCoeff(cAbs)}`;
      const expStr = Math.abs(newN - 1) < 1e-9 ? "x" : `x^${formatExactResult(newN)?.plain ? `(${formatExactResult(newN)?.plain})` : formatDecimal(newN)}`;
      return { sign: coeff < 0 ? "-" : "+", body: `${cStr}${expStr}` };
    }

    // 3. c / x hoặc c / x^n
    const mInvX = t.match(/^([0-9.]+)\/x(?:\^\(?([0-9.]+)\)?)?$/);
    if (mInvX) {
      const c = Number(mInvX[1] ?? "1") * sign;
      const n = mInvX[2] ? Number(mInvX[2]) : 1;
      if (Math.abs(n - 1) < 1e-9) {
        return { sign: c < 0 ? "-" : "+", body: `${Math.abs(c) === 1 ? "" : formatDecimal(Math.abs(c))}ln|x|` };
      }
      const newC = c / (1 - n);
      return { sign: newC < 0 ? "-" : "+", body: `${fmtCoeff(Math.abs(newC))}/x^${formatDecimal(n - 1)}` };
    }

    // 4. c / (ax + b)
    const mLinInv = t.match(/^([0-9.]+)\/\((?:(-?[0-9.]+)\*?)?x([+-][0-9.]+)?\)$/);
    if (mLinInv) {
      const c = Number(mLinInv[1] ?? "1") * sign;
      const a = mLinInv[2] ? Number(mLinInv[2]) : 1;
      const bStr = mLinInv[3] ?? "";
      const ratio = c / a;
      const inner = `${a === 1 ? "" : a}x${bStr}`;
      return { sign: ratio < 0 ? "-" : "+", body: `${Math.abs(ratio) === 1 ? "" : fmtCoeff(Math.abs(ratio))}ln|${inner}|` };
    }

    // 5. c * e^(ax+b)
    const mExp = t.match(/^(?:([0-9.]+)\*?)?e\^\(?(?:(-?[0-9.]+)\*?)?x([+-][0-9.]+)?\)?$/);
    if (mExp) {
      const c = (mExp[1] ? Number(mExp[1]) : 1) * sign;
      const a = mExp[2] ? Number(mExp[2]) : 1;
      const bStr = mExp[3] ?? "";
      const ratio = c / a;
      const inner = `${a === 1 ? "" : a}x${bStr}`;
      return { sign: ratio < 0 ? "-" : "+", body: `${Math.abs(ratio) === 1 ? "" : fmtCoeff(Math.abs(ratio))}e^(${inner})` };
    }

    // 6. c * k^x
    const mAx = t.match(/^(?:([0-9.]+)\*?)?([0-9.]+)\^x$/);
    if (mAx) {
      const c = (mAx[1] ? Number(mAx[1]) : 1) * sign;
      const k = mAx[2] ?? "2";
      return { sign: c < 0 ? "-" : "+", body: `${Math.abs(c) === 1 ? "" : `${formatDecimal(Math.abs(c))}·`}${k}^x / ln(${k})` };
    }

    // 7. sin / cos / tan / cot của (ax + b)
    const mTrig = t.match(/^(?:([0-9.]+)\*?)?(sin|cos|tan|cot)\((?:(-?[0-9.]+)\*?)?x([+-][0-9.]+)?\)$/);
    if (mTrig) {
      const c = (mTrig[1] ? Number(mTrig[1]) : 1) * sign;
      const fn = mTrig[2] ?? "sin";
      const a = mTrig[3] ? Number(mTrig[3]) : 1;
      const bStr = mTrig[4] ?? "";
      const inner = `${a === 1 ? "" : a}x${bStr}`;
      if (fn === "sin") {
        const r = -c / a;
        return { sign: r < 0 ? "-" : "+", body: `${Math.abs(r) === 1 ? "" : fmtCoeff(Math.abs(r))}cos(${inner})` };
      }
      if (fn === "cos") {
        const r = c / a;
        return { sign: r < 0 ? "-" : "+", body: `${Math.abs(r) === 1 ? "" : fmtCoeff(Math.abs(r))}sin(${inner})` };
      }
      if (fn === "tan") {
        const r = -c / a;
        return { sign: r < 0 ? "-" : "+", body: `${Math.abs(r) === 1 ? "" : fmtCoeff(Math.abs(r))}ln|cos(${inner})|` };
      }
      const r = c / a;
      return { sign: r < 0 ? "-" : "+", body: `${Math.abs(r) === 1 ? "" : fmtCoeff(Math.abs(r))}ln|sin(${inner})|` };
    }

    // 8. 1/cos(x)^2, 1/sin(x)^2, 1/(x^2 + a^2), ln(x)
    const mSec2 = t.match(/^([0-9.]+)\/cos\((?:(-?[0-9.]+)\*?)?x([+-][0-9.]+)?\)\^2$/);
    if (mSec2) {
      const c = Number(mSec2[1] ?? "1") * sign, a = mSec2[2] ? Number(mSec2[2]) : 1, bStr = mSec2[3] ?? "";
      const r = c / a;
      return { sign: r < 0 ? "-" : "+", body: `${Math.abs(r) === 1 ? "" : fmtCoeff(Math.abs(r))}tan(${a === 1 ? "" : a}x${bStr})` };
    }
    const mCsc2 = t.match(/^([0-9.]+)\/sin\((?:(-?[0-9.]+)\*?)?x([+-][0-9.]+)?\)\^2$/);
    if (mCsc2) {
      const c = Number(mCsc2[1] ?? "1") * sign, a = mCsc2[2] ? Number(mCsc2[2]) : 1, bStr = mCsc2[3] ?? "";
      const r = -c / a;
      return { sign: r < 0 ? "-" : "+", body: `${Math.abs(r) === 1 ? "" : fmtCoeff(Math.abs(r))}cot(${a === 1 ? "" : a}x${bStr})` };
    }
    const mAtan = t.match(/^([0-9.]+)\/\(x\^2\+([0-9.]+)\)$/);
    if (mAtan) {
      const c = Number(mAtan[1] ?? "1") * sign, aSq = Number(mAtan[2] ?? "1"), a = Math.sqrt(aSq);
      const r = c / a;
      return { sign: r < 0 ? "-" : "+", body: `${Math.abs(r) === 1 ? "" : fmtCoeff(Math.abs(r))}arctan(x/${formatDecimal(a)})` };
    }
    const mLn = t.match(/^(?:([0-9.]+)\*?)?ln\(x\)$/);
    if (mLn) {
      const c = (mLn[1] ? Number(mLn[1]) : 1) * sign;
      return { sign: c < 0 ? "-" : "+", body: `${Math.abs(c) === 1 ? "" : formatDecimal(Math.abs(c))}(x·ln|x| - x)` };
    }

    return null;
  };

  const parts: Array<{ sign: string; body: string }> = [];
  for (const tm of terms) {
    const res = integrateTerm(tm);
    if (!res) {
      return {
        ok: false,
        result: "",
        note: `Chưa hỗ trợ nguyên hàm giải tích cho hạng tử "${tm}". Hãy dùng đa thức, phân thức 1/(ax+b), e^(ax+b), k^x, sin/cos/tan/cot(ax+b), 1/cos(x)^2, 1/(x^2+a^2), ln(x).`,
      };
    }
    parts.push(res);
  }

  const exprStr = parts
    .map((p, idx) => (idx === 0 ? `${p.sign === "-" ? "-" : ""}${p.body}` : ` ${p.sign} ${p.body}`))
    .join("");
  return {
    ok: true,
    result: `F(x) = ${exprStr} + C`,
    note: "Nguyên hàm theo biến x (C ∈ ℝ là hằng số tùy ý).",
  };
}

// ==================== KIỂM TRA MỆNH ĐỀ ∀, ∃ ====================
export type QuantifierType = "FORALL" | "EXISTS";
export type DomainType = "N" | "N*" | "Z" | "R";
export type RelOp = ">" | "<" | ">=" | "<=" | "=" | "!=";

export interface LogicResult {
  isTrue: boolean;
  verdict: string;
  evidence: string;
  negation: string;
}

export function checkQuantifier(
  q: QuantifierType,
  domain: DomainType,
  lhs: string,
  rel: RelOp,
  rhs: string
): LogicResult {
  const negQ = q === "FORALL" ? "∃" : "∀";
  const negRelMap: Record<RelOp, RelOp> = { ">": "<=", "<": ">=", ">=": "<", "<=": ">", "=": "!=", "!=": "=" };
  const negation = `${negQ}x ∈ ${domain}, ${lhs} ${negRelMap[rel]} ${rhs}`;

  const testVal = (x: number): boolean | null => {
    const L = evaluateExpression(lhs, "RAD", { x });
    const R = evaluateExpression(rhs, "RAD", { x });
    if (!L.ok || !R.ok || L.value === undefined || R.value === undefined) return null;
    const d = L.value - R.value;
    if (rel === ">") return d > 1e-9;
    if (rel === "<") return d < -1e-9;
    if (rel === ">=") return d >= -1e-9;
    if (rel === "<=") return d <= 1e-9;
    if (rel === "=") return Math.abs(d) < 1e-7;
    return Math.abs(d) >= 1e-7;
  };

  const candidates: number[] = [];
  if (domain === "N") {
    for (let i = 0; i <= 300; i++) candidates.push(i);
  } else if (domain === "N*") {
    for (let i = 1; i <= 300; i++) candidates.push(i);
  } else if (domain === "Z") {
    for (let i = -150; i <= 150; i++) candidates.push(i);
  } else {
    candidates.push(0, 1, -1, 0.5, -0.5, 2, -2, 0.1, -0.1, 0.01, -0.01, Math.SQRT2, -Math.SQRT2, Math.PI, 10, -10, 50, -50);
    for (let x = -12; x <= 12; x += 0.25) candidates.push(x);
    // Dò nghiệm phương trình lhs = rhs để bắt chính xác mệnh đề tồn tại trên R
    for (const seed of [0, 1, -1, 2, -2, 0.5, 5, -5]) {
      const s = solveEquationNumeric(`${lhs}=${rhs}`, seed, "RAD", {});
      if (s.ok && s.root !== undefined) candidates.push(s.root);
    }
  }

  let witness: number | null = null;
  let counter: number | null = null;

  for (const x of candidates) {
    const ok = testVal(x);
    if (ok === null) continue;
    if (ok && witness === null) witness = x;
    if (!ok && counter === null) counter = x;
    if (q === "FORALL" && counter !== null) break;
    if (q === "EXISTS" && witness !== null) break;
  }

  if (q === "FORALL") {
    if (counter !== null) {
      return {
        isTrue: false,
        verdict: "MỆNH ĐỀ SAI",
        evidence: `Phản ví dụ: x = ${formatDecimal(counter)} ∈ ${domain} làm mệnh đề sai.`,
        negation,
      };
    }
    return {
      isTrue: true,
      verdict: "MỆNH ĐỀ ĐÚNG (kiểm chứng số)",
      evidence: `Đã kiểm tra ${candidates.length} giá trị đại diện trên ${domain}, không phát hiện phản ví dụ.`,
      negation,
    };
  }

  if (witness !== null) {
    return {
      isTrue: true,
      verdict: "MỆNH ĐỀ ĐÚNG",
      evidence: `Giá trị thỏa mãn: x = ${formatDecimal(witness)} ∈ ${domain}.`,
      negation,
    };
  }
  return {
    isTrue: false,
    verdict: "MỆNH ĐỀ SAI (kiểm chứng số)",
    evidence: `Không tìm thấy giá trị x ∈ ${domain} thỏa mãn mệnh đề.`,
    negation,
  };
}

// ==================== HÌNH HỌC KHÔNG GIAN 3D: GÓC, KHOẢNG CÁCH, GIAO ĐIỂM ====================
export interface PlaneEq {
  A: number;
  B: number;
  C: number;
  D: number; // Ax + By + Cz + D = 0
}

export function planeFrom3Points(p1: Point3D, p2: Point3D, p3: Point3D): PlaneEq | null {
  const u = { x: p2.x - p1.x, y: p2.y - p1.y, z: p2.z - p1.z };
  const v = { x: p3.x - p1.x, y: p3.y - p1.y, z: p3.z - p1.z };
  const A = u.y * v.z - u.z * v.y;
  const B = u.z * v.x - u.x * v.z;
  const C = u.x * v.y - u.y * v.x;
  if (Math.hypot(A, B, C) < 1e-9) return null;
  const D = -(A * p1.x + B * p1.y + C * p1.z);
  return { A, B, C, D };
}

export function distPointPlane(p: Point3D, pl: PlaneEq): number {
  return Math.abs(pl.A * p.x + pl.B * p.y + pl.C * p.z + pl.D) / Math.hypot(pl.A, pl.B, pl.C);
}

export function angleLinePlaneDeg(p1: Point3D, p2: Point3D, pl: PlaneEq): number {
  const u = { x: p2.x - p1.x, y: p2.y - p1.y, z: p2.z - p1.z };
  const lu = Math.hypot(u.x, u.y, u.z);
  const ln = Math.hypot(pl.A, pl.B, pl.C);
  if (lu < 1e-9 || ln < 1e-9) return 0;
  const sinPhi = Math.min(1, Math.abs(u.x * pl.A + u.y * pl.B + u.z * pl.C) / (lu * ln));
  return (Math.asin(sinPhi) * 180) / Math.PI;
}

export function angleTwoPlanesDeg(pl1: PlaneEq, pl2: PlaneEq): number {
  const l1 = Math.hypot(pl1.A, pl1.B, pl1.C);
  const l2 = Math.hypot(pl2.A, pl2.B, pl2.C);
  if (l1 < 1e-9 || l2 < 1e-9) return 0;
  const cosPhi = Math.min(1, Math.abs(pl1.A * pl2.A + pl1.B * pl2.B + pl1.C * pl2.C) / (l1 * l2));
  return (Math.acos(cosPhi) * 180) / Math.PI;
}

export function intersectLinePlane(p1: Point3D, p2: Point3D, pl: PlaneEq): Point3D | null {
  const dx = p2.x - p1.x, dy = p2.y - p1.y, dz = p2.z - p1.z;
  const denom = pl.A * dx + pl.B * dy + pl.C * dz;
  if (Math.abs(denom) < 1e-9) return null;
  const t = -(pl.A * p1.x + pl.B * p1.y + pl.C * p1.z + pl.D) / denom;
  return { name: "I", x: p1.x + t * dx, y: p1.y + t * dy, z: p1.z + t * dz };
}