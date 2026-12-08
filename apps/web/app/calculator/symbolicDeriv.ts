import { AngleMode, evaluateExpression, formatDecimal } from "./mathEngine";

type Expr =
  | { kind: "num"; val: number }
  | { kind: "var"; name: string }
  | { kind: "neg"; arg: Expr }
  | { kind: "add"; left: Expr; right: Expr }
  | { kind: "sub"; left: Expr; right: Expr }
  | { kind: "mul"; left: Expr; right: Expr }
  | { kind: "div"; num: Expr; den: Expr }
  | { kind: "pow"; base: Expr; exp: Expr }
  | { kind: "call"; fn: string; arg: Expr };

type Tok =
  | { type: "NUM"; val: number }
  | { type: "ID"; name: string }
  | { type: "OP"; op: string }
  | { type: "LP" }
  | { type: "RP" };

const KNOWN_FUNCS = new Set([
  "sin",
  "cos",
  "tan",
  "cot",
  "asin",
  "acos",
  "atan",
  "acot",
  "sqrt",
  "ln",
  "log",
  "exp",
  "abs",
]);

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

function tokenize(raw: string): Tok[] {
  let s = raw
    .trim()
    .replace(/^d\s*\/\s*d[a-zA-Z]\s*\((.*)\)$/i, "$1")
    .replace(/\s+/g, "")
    .replace(/×/g, "*")
    .replace(/÷/g, "/")
    .replace(/−/g, "-")
    .replace(/²/g, "^2")
    .replace(/³/g, "^3")
    .replace(/⁻¹/g, "^(-1)")
    .replace(/√/g, "sqrt")
    .replace(/π/g, "pi");

  if (!s) throw new Error("Nhập biểu thức hàm số (VD: x^2 + 2, sin(2x+1), x^2*y).");

  const rawToks: Tok[] = [];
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
      if (KNOWN_FUNCS.has(low) || low === "pi") {
        rawToks.push({ type: "ID", name: low });
      } else if (word.length === 1) {
        rawToks.push({ type: "ID", name: word });
      } else {
        // Tách chuỗi biến viết liền như xy, xyz thành từng biến x, y, z
        for (const c of word) {
          rawToks.push({ type: "ID", name: c });
        }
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

  // Chèn dấu nhân ngầm: 2x, 3xy, 2(x+1), (x+1)(x-1), x sin(x)
  const out: Tok[] = [];
  for (const curr of rawToks) {
    const prev = out[out.length - 1];
    const prevIsVal =
      prev && (prev.type === "NUM" || prev.type === "RP" || prev.type === "ID");
    const currIsVal = curr.type === "LP" || curr.type === "ID";
    const isFuncCall =
      prev && prev.type === "ID" && KNOWN_FUNCS.has(prev.name) && curr.type === "LP";
    if (prevIsVal && currIsVal && !isFuncCall) {
      out.push({ type: "OP", op: "*" });
    }
    out.push(curr);
  }
  return out;
}

function parseExprString(raw: string): Expr {
  const toks = tokenize(raw);
  let pos = 0;
  const peek = (): Tok | undefined => toks[pos];
  const consume = (): Tok | undefined => toks[pos++];

  const parseAddSub = (): Expr => {
    let left = parseMulDiv();
    while (true) {
      const t = peek();
      if (!t || t.type !== "OP" || (t.op !== "+" && t.op !== "-")) break;
      consume();
      const right = parseMulDiv();
      left = t.op === "+" ? { kind: "add", left, right } : { kind: "sub", left, right };
    }
    return left;
  };

  const parseMulDiv = (): Expr => {
    let left = parseUnary();
    while (true) {
      const t = peek();
      if (!t || t.type !== "OP" || (t.op !== "*" && t.op !== "/")) break;
      consume();
      const right = parseUnary();
      left = t.op === "*" ? { kind: "mul", left, right } : { kind: "div", num: left, den: right };
    }
    return left;
  };

  const parseUnary = (): Expr => {
    const t = peek();
    if (t && t.type === "OP" && (t.op === "+" || t.op === "-")) {
      consume();
      const arg = parseUnary();
      return t.op === "-" ? { kind: "neg", arg } : arg;
    }
    return parsePow();
  };

  const parsePow = (): Expr => {
    const base = parsePrimary();
    const t = peek();
    if (t && t.type === "OP" && t.op === "^") {
      consume();
      const exp = parseUnary();
      return { kind: "pow", base, exp };
    }
    return base;
  };

  const parsePrimary = (): Expr => {
    const t = consume();
    if (!t) throw new Error("Biểu thức chưa hoàn chỉnh.");
    if (t.type === "NUM") return { kind: "num", val: t.val };
    if (t.type === "LP") {
      const inner = parseAddSub();
      if (peek()?.type === "RP") consume();
      return inner;
    }
    if (t.type === "ID") {
      if (KNOWN_FUNCS.has(t.name)) {
        if (peek()?.type !== "LP") throw new Error(`Thiếu dấu ngoặc cho hàm ${t.name}(...)`);
        consume();
        const arg = parseAddSub();
        if (peek()?.type === "RP") consume();
        return { kind: "call", fn: t.name, arg };
      }
      return { kind: "var", name: t.name };
    }
    throw new Error("Lỗi cú pháp biểu thức.");
  };

  const ast = parseAddSub();
  if (pos < toks.length) throw new Error("Thừa ký tự hoặc ngoặc ở cuối biểu thức.");
  return ast;
}

function hasVar(e: Expr, v: string): boolean {
  switch (e.kind) {
    case "num":
      return false;
    case "var":
      return e.name === v;
    case "neg":
    case "call":
      return hasVar(e.arg, v);
    case "add":
    case "sub":
    case "mul":
      return hasVar(e.left, v) || hasVar(e.right, v);
    case "div":
      return hasVar(e.num, v) || hasVar(e.den, v);
    case "pow":
      return hasVar(e.base, v) || hasVar(e.exp, v);
  }
}

// Quy tắc đạo hàm giải tích (hàm sơ cấp, hàm hợp, 1 biến & nhiều biến)
function diffRaw(e: Expr, v: string): Expr {
  if (!hasVar(e, v)) return { kind: "num", val: 0 };

  switch (e.kind) {
    case "num":
      return { kind: "num", val: 0 };
    case "var":
      return { kind: "num", val: e.name === v ? 1 : 0 };
    case "neg":
      return { kind: "neg", arg: diffRaw(e.arg, v) };
    case "add":
      return { kind: "add", left: diffRaw(e.left, v), right: diffRaw(e.right, v) };
    case "sub":
      return { kind: "sub", left: diffRaw(e.left, v), right: diffRaw(e.right, v) };
    case "mul":
      return {
        kind: "add",
        left: { kind: "mul", left: diffRaw(e.left, v), right: e.right },
        right: { kind: "mul", left: e.left, right: diffRaw(e.right, v) },
      };
    case "div": {
      if (!hasVar(e.den, v)) {
        return { kind: "div", num: diffRaw(e.num, v), den: e.den };
      }
      return {
        kind: "div",
        num: {
          kind: "sub",
          left: { kind: "mul", left: diffRaw(e.num, v), right: e.den },
          right: { kind: "mul", left: e.num, right: diffRaw(e.den, v) },
        },
        den: { kind: "pow", base: e.den, exp: { kind: "num", val: 2 } },
      };
    }
    case "pow": {
      const u = e.base;
      const n = e.exp;
      const du = diffRaw(u, v);
      const dn = diffRaw(n, v);

      // u(x)^c
      if (!hasVar(n, v)) {
        return {
          kind: "mul",
          left: {
            kind: "mul",
            left: n,
            right: { kind: "pow", base: u, exp: { kind: "sub", left: n, right: { kind: "num", val: 1 } } },
          },
          right: du,
        };
      }
      // a^v(x)
      if (!hasVar(u, v)) {
        if (u.kind === "var" && u.name === "e") {
          return { kind: "mul", left: e, right: dn };
        }
        return {
          kind: "mul",
          left: { kind: "mul", left: e, right: { kind: "call", fn: "ln", arg: u } },
          right: dn,
        };
      }
      // u(x)^v(x)
      return {
        kind: "mul",
        left: e,
        right: {
          kind: "add",
          left: { kind: "mul", left: dn, right: { kind: "call", fn: "ln", arg: u } },
          right: { kind: "div", num: { kind: "mul", left: n, right: du }, den: u },
        },
      };
    }
    case "call": {
      const u = e.arg;
      const du = diffRaw(u, v);
      let outer: Expr;
      switch (e.fn) {
        case "sin":
          outer = { kind: "call", fn: "cos", arg: u };
          break;
        case "cos":
          outer = { kind: "neg", arg: { kind: "call", fn: "sin", arg: u } };
          break;
        case "tan":
          outer = {
            kind: "div",
            num: { kind: "num", val: 1 },
            den: { kind: "pow", base: { kind: "call", fn: "cos", arg: u }, exp: { kind: "num", val: 2 } },
          };
          break;
        case "cot":
          outer = {
            kind: "neg",
            arg: {
              kind: "div",
              num: { kind: "num", val: 1 },
              den: { kind: "pow", base: { kind: "call", fn: "sin", arg: u }, exp: { kind: "num", val: 2 } },
            },
          };
          break;
        case "sqrt":
          outer = {
            kind: "div",
            num: { kind: "num", val: 1 },
            den: { kind: "mul", left: { kind: "num", val: 2 }, right: { kind: "call", fn: "sqrt", arg: u } },
          };
          break;
        case "ln":
          outer = { kind: "div", num: { kind: "num", val: 1 }, den: u };
          break;
        case "log":
          outer = {
            kind: "div",
            num: { kind: "num", val: 1 },
            den: { kind: "mul", left: u, right: { kind: "call", fn: "ln", arg: { kind: "num", val: 10 } } },
          };
          break;
        case "exp":
          outer = { kind: "call", fn: "exp", arg: u };
          break;
        case "asin":
          outer = {
            kind: "div",
            num: { kind: "num", val: 1 },
            den: {
              kind: "call",
              fn: "sqrt",
              arg: { kind: "sub", left: { kind: "num", val: 1 }, right: { kind: "pow", base: u, exp: { kind: "num", val: 2 } } },
            },
          };
          break;
        case "acos":
          outer = {
            kind: "neg",
            arg: {
              kind: "div",
              num: { kind: "num", val: 1 },
              den: {
                kind: "call",
                fn: "sqrt",
                arg: { kind: "sub", left: { kind: "num", val: 1 }, right: { kind: "pow", base: u, exp: { kind: "num", val: 2 } } },
              },
            },
          };
          break;
        case "atan":
          outer = {
            kind: "div",
            num: { kind: "num", val: 1 },
            den: { kind: "add", left: { kind: "num", val: 1 }, right: { kind: "pow", base: u, exp: { kind: "num", val: 2 } } },
          };
          break;
        case "acot":
          outer = {
            kind: "neg",
            arg: {
              kind: "div",
              num: { kind: "num", val: 1 },
              den: { kind: "add", left: { kind: "num", val: 1 }, right: { kind: "pow", base: u, exp: { kind: "num", val: 2 } } },
            },
          };
          break;
        case "abs":
          outer = { kind: "div", num: u, den: { kind: "call", fn: "abs", arg: u } };
          break;
        default:
          throw new Error(`Chưa hỗ trợ đạo hàm hàm ${e.fn}`);
      }
      return { kind: "mul", left: outer, right: du };
    }
  }
}

// ==================== RÚT GỌN BIỂU THỨC ĐẠI SỐ ====================
function splitCoeff(e: Expr): { coeff: number; core: Expr } {
  if (e.kind === "num") return { coeff: e.val, core: { kind: "num", val: 1 } };
  if (e.kind === "neg") {
    const inner = splitCoeff(e.arg);
    return { coeff: -inner.coeff, core: inner.core };
  }
  if (e.kind === "mul") {
    if (e.left.kind === "num") {
      const r = splitCoeff(e.right);
      return { coeff: e.left.val * r.coeff, core: r.core };
    }
    if (e.right.kind === "num") {
      const l = splitCoeff(e.left);
      return { coeff: e.right.val * l.coeff, core: l.core };
    }
  }
  return { coeff: 1, core: e };
}

function buildWithCoeff(coeff: number, core: Expr): Expr {
  if (Math.abs(coeff) < 1e-12) return { kind: "num", val: 0 };
  if (core.kind === "num" && core.val === 1) return { kind: "num", val: coeff };
  if (Math.abs(coeff - 1) < 1e-12) return core;
  if (Math.abs(coeff + 1) < 1e-12) return { kind: "neg", arg: core };
  return { kind: "mul", left: { kind: "num", val: coeff }, right: core };
}

function simplifyOnce(e: Expr): Expr {
  switch (e.kind) {
    case "num":
    case "var":
      return e;

    case "neg": {
      const a = simplifyOnce(e.arg);
      if (a.kind === "num") return { kind: "num", val: a.val === 0 ? 0 : -a.val };
      if (a.kind === "neg") return a.arg;
      if (a.kind === "mul" && a.left.kind === "num") {
        return buildWithCoeff(-a.left.val, a.right);
      }
      return { kind: "neg", arg: a };
    }

    case "add":
    case "sub": {
      // Thu gọn tổng các hạng tử đồng dạng: 2x + 3x -> 5x, x^2 + 2 - 2 -> x^2
      const terms: Array<{ sign: 1 | -1; expr: Expr }> = [];
      const collect = (node: Expr, sign: 1 | -1) => {
        if (node.kind === "add") {
          collect(node.left, sign);
          collect(node.right, sign);
        } else if (node.kind === "sub") {
          collect(node.left, sign);
          collect(node.right, sign === 1 ? -1 : 1);
        } else {
          terms.push({ sign, expr: simplifyOnce(node) });
        }
      };
      collect(e, 1);

      let constSum = 0;
      const groups = new Map<string, { coeff: number; core: Expr }>();
      const order: string[] = [];

      for (const t of terms) {
        const { coeff: rawC, core } = splitCoeff(t.expr);
        const c = t.sign * rawC;
        if (Math.abs(c) < 1e-12) continue;
        if (core.kind === "num" && core.val === 1) {
          constSum += c;
        } else {
          const key = exprToString(core);
          const prev = groups.get(key);
          if (prev) {
            prev.coeff += c;
          } else {
            groups.set(key, { coeff: c, core });
            order.push(key);
          }
        }
      }

      const rebuilt: Expr[] = [];
      for (const k of order) {
        const g = groups.get(k);
        if (g && Math.abs(g.coeff) > 1e-12) {
          rebuilt.push(buildWithCoeff(g.coeff, g.core));
        }
      }
      if (Math.abs(constSum) > 1e-12) {
        rebuilt.push({ kind: "num", val: constSum });
      }

      if (rebuilt.length === 0) return { kind: "num", val: 0 };
      let acc = rebuilt[0]!;
      for (let i = 1; i < rebuilt.length; i++) {
        const item = rebuilt[i]!;
        if (item.kind === "num" && item.val < 0) {
          acc = { kind: "sub", left: acc, right: { kind: "num", val: -item.val } };
        } else if (item.kind === "neg") {
          acc = { kind: "sub", left: acc, right: item.arg };
        } else if (item.kind === "mul" && item.left.kind === "num" && item.left.val < 0) {
          acc = {
            kind: "sub",
            left: acc,
            right: buildWithCoeff(-item.left.val, item.right),
          };
        } else {
          acc = { kind: "add", left: acc, right: item };
        }
      }
      return acc;
    }

    case "mul": {
      const l = simplifyOnce(e.left);
      const r = simplifyOnce(e.right);

      if ((l.kind === "num" && l.val === 0) || (r.kind === "num" && r.val === 0)) {
        return { kind: "num", val: 0 };
      }
      if (l.kind === "num" && l.val === 1) return r;
      if (r.kind === "num" && r.val === 1) return l;
      if (l.kind === "num" && r.kind === "num") return { kind: "num", val: l.val * r.val };

      // Nhân phân số với số hoặc biểu thức: (1 / u) * du -> du / u
      if (l.kind === "div" && l.num.kind === "num" && l.num.val === 1) {
        return simplifyOnce({ kind: "div", num: r, den: l.den });
      }
      if (r.kind === "div" && r.num.kind === "num" && r.num.val === 1) {
        return simplifyOnce({ kind: "div", num: l, den: r.den });
      }

      // Gom hệ số số học: 2 * (3 * x) -> 6 * x
      const sl = splitCoeff(l);
      const sr = splitCoeff(r);
      const totalC = sl.coeff * sr.coeff;
      if (sl.coeff !== 1 || sr.coeff !== 1) {
        if (sl.core.kind === "num" && sl.core.val === 1) return buildWithCoeff(totalC, sr.core);
        if (sr.core.kind === "num" && sr.core.val === 1) return buildWithCoeff(totalC, sl.core);
        return buildWithCoeff(totalC, { kind: "mul", left: sl.core, right: sr.core });
      }

      return { kind: "mul", left: l, right: r };
    }

    case "div": {
      const num = simplifyOnce(e.num);
      const den = simplifyOnce(e.den);
      if (num.kind === "num" && num.val === 0) return { kind: "num", val: 0 };
      if (den.kind === "num" && den.val === 1) return num;
      if (num.kind === "num" && den.kind === "num" && den.val !== 0) {
        if (Number.isInteger(num.val) && Number.isInteger(den.val)) {
          if (num.val % den.val === 0) return { kind: "num", val: num.val / den.val };
          const g = gcdInt(num.val, den.val);
          const sign = den.val < 0 ? -1 : 1;
          return {
            kind: "div",
            num: { kind: "num", val: (sign * num.val) / g },
            den: { kind: "num", val: Math.abs(den.val) / g },
          };
        }
        return { kind: "num", val: num.val / den.val };
      }

      // Rút gọn hệ số chung ở tử và mẫu: (2x) / (2*sqrt(...)) -> x / sqrt(...)
      const sn = splitCoeff(num);
      const sd = splitCoeff(den);
      if (
        Number.isInteger(sn.coeff) &&
        Number.isInteger(sd.coeff) &&
        sd.coeff !== 0 &&
        (Math.abs(sn.coeff) > 1 || Math.abs(sd.coeff) > 1)
      ) {
        const g = gcdInt(sn.coeff, sd.coeff);
        if (g > 1) {
          const sign = sd.coeff < 0 ? -1 : 1;
          const nextNum = buildWithCoeff((sign * sn.coeff) / g, sn.core);
          const nextDen = buildWithCoeff(Math.abs(sd.coeff) / g, sd.core);
          return simplifyOnce({ kind: "div", num: nextNum, den: nextDen });
        }
      }

      return { kind: "div", num, den };
    }

    case "pow": {
      const base = simplifyOnce(e.base);
      const exp = simplifyOnce(e.exp);
      if (exp.kind === "num" && exp.val === 0) return { kind: "num", val: 1 };
      if (exp.kind === "num" && exp.val === 1) return base;
      if (base.kind === "num" && base.val === 0 && exp.kind === "num" && exp.val > 0) {
        return { kind: "num", val: 0 };
      }
      if (base.kind === "num" && base.val === 1) return { kind: "num", val: 1 };
      if (base.kind === "num" && exp.kind === "num" && Number.isInteger(exp.val)) {
        return { kind: "num", val: Math.pow(base.val, exp.val) };
      }
      if (base.kind === "pow" && base.exp.kind === "num" && exp.kind === "num") {
        return simplifyOnce({
          kind: "pow",
          base: base.base,
          exp: { kind: "num", val: base.exp.val * exp.val },
        });
      }
      return { kind: "pow", base, exp };
    }

    case "call":
      return { kind: "call", fn: e.fn, arg: simplifyOnce(e.arg) };
  }
}

function simplify(e: Expr): Expr {
  let curr = e;
  for (let i = 0; i < 6; i++) {
    const next = simplifyOnce(curr);
    if (exprToString(next) === exprToString(curr)) break;
    curr = next;
  }
  return curr;
}

// ==================== XUẤT CHUỖI ĐẸP CHUẨN SÁCH GIÁO KHOA ====================
function precedence(e: Expr): number {
  switch (e.kind) {
    case "add":
    case "sub":
      return 1;
    case "mul":
    case "div":
      return 2;
    case "neg":
      return 3;
    case "pow":
      return 4;
    default:
      return 5;
  }
}

export function exprToString(e: Expr): string {
  switch (e.kind) {
    case "num":
      return formatDecimal(e.val);
    case "var":
      return e.name;
    case "neg": {
      const inner = exprToString(e.arg);
      return precedence(e.arg) <= 2 ? `-(${inner})` : `-${inner}`;
    }
    case "add":
      return `${exprToString(e.left)} + ${exprToString(e.right)}`;
    case "sub": {
      const rStr = exprToString(e.right);
      const wrapR = e.right.kind === "add" || e.right.kind === "sub";
      return `${exprToString(e.left)} - ${wrapR ? `(${rStr})` : rStr}`;
    }
    case "mul": {
      const lStr = precedence(e.left) < 2 ? `(${exprToString(e.left)})` : exprToString(e.left);
      const rStr = precedence(e.right) <= 2 ? `(${exprToString(e.right)})` : exprToString(e.right);
      // Viết gọn nhân ngầm: 2x, 3(x+1), 2cos(x), 6xy^2
      const leftIsNum = e.left.kind === "num";
      const rightStartsLetterOrParen =
        e.right.kind === "var" ||
        e.right.kind === "call" ||
        e.right.kind === "pow" ||
        precedence(e.right) < 2;
      if (leftIsNum && rightStartsLetterOrParen) {
        return `${lStr}${rStr}`;
      }
      if (e.left.kind === "var" && e.right.kind === "var") {
        return `${lStr}${rStr}`;
      }
      if (e.left.kind === "var" && e.right.kind === "pow" && e.right.base.kind === "var") {
        return `${lStr}${rStr}`;
      }
      return `${lStr}*${rStr}`;
    }
    case "div": {
      const nStr = precedence(e.num) < 2 ? `(${exprToString(e.num)})` : exprToString(e.num);
      const dStr = precedence(e.den) <= 3 ? `(${exprToString(e.den)})` : exprToString(e.den);
      return `${nStr}/${dStr}`;
    }
    case "pow": {
      const bStr =
        precedence(e.base) <= 4 && e.base.kind !== "var" && e.base.kind !== "num" && e.base.kind !== "call"
          ? `(${exprToString(e.base)})`
          : exprToString(e.base);
      const eStr =
        e.exp.kind === "num" || e.exp.kind === "var"
          ? exprToString(e.exp)
          : `(${exprToString(e.exp)})`;
      return `${bStr}^${eStr}`;
    }
    case "call":
      return `${e.fn}(${exprToString(e.arg)})`;
  }
}

export interface SymbolicDerivResult {
  ok: boolean;
  firstDeriv: string;
  secondDeriv: string;
  partialY?: string;
  secondPartialYY?: string;
  mixedPartialXY?: string;
  totalDifferential?: string;
  evalAtPoint?: string;
  error?: string;
}

export function computeSymbolicDerivative(
  rawExpr: string,
  varCount: 1 | 2,
  primaryVar: string,
  evalX: string,
  evalY: string,
  angleMode: AngleMode
): SymbolicDerivResult {
  try {
    const ast = parseExprString(rawExpr);
    const v1 = primaryVar || "x";
    const d1Ast = simplify(diffRaw(ast, v1));
    const d2Ast = simplify(diffRaw(d1Ast, v1));
    const d1Str = exprToString(d1Ast);
    const d2Str = exprToString(d2Ast);

    if (varCount === 1) {
      let evalAtPoint: string | undefined;
      if (evalX.trim() !== "") {
        const xValRes = evaluateExpression(evalX, angleMode, {});
        const xNum = xValRes.ok && xValRes.value !== undefined ? xValRes.value : Number(evalX);
        if (Number.isFinite(xNum)) {
          const valRes = evaluateExpression(d1Str, angleMode, { [v1]: xNum });
          if (valRes.ok) {
            evalAtPoint = `Tại ${v1}₀ = ${evalX}:  f'(${evalX}) = ${
              valRes.exact ? `${valRes.exact.plain} (≈ ${valRes.decimalText})` : valRes.decimalText
            }`;
          }
        }
      }
      return {
        ok: true,
        firstDeriv: d1Str,
        secondDeriv: d2Str,
        evalAtPoint,
      };
    }

    // Hàm 2 biến f(x, y)
    const fxAst = simplify(diffRaw(ast, "x"));
    const fyAst = simplify(diffRaw(ast, "y"));
    const fxxAst = simplify(diffRaw(fxAst, "x"));
    const fyyAst = simplify(diffRaw(fyAst, "y"));
    const fxyAst = simplify(diffRaw(fxAst, "y"));

    const fxStr = exprToString(fxAst);
    const fyStr = exprToString(fyAst);
    const totalDifferential = `df = (${fxStr})dx + (${fyStr})dy`;

    let evalAtPoint: string | undefined;
    if (evalX.trim() !== "" && evalY.trim() !== "") {
      const rx = evaluateExpression(evalX, angleMode, {});
      const ry = evaluateExpression(evalY, angleMode, {});
      const xn = rx.ok && rx.value !== undefined ? rx.value : Number(evalX);
      const yn = ry.ok && ry.value !== undefined ? ry.value : Number(evalY);
      if (Number.isFinite(xn) && Number.isFinite(yn)) {
        const vfx = evaluateExpression(fxStr, angleMode, { x: xn, y: yn });
        const vfy = evaluateExpression(fyStr, angleMode, { x: xn, y: yn });
        if (vfx.ok && vfy.ok) {
          evalAtPoint = `Tại M(${evalX}; ${evalY}):  f'_x = ${vfx.decimalText}  |  f'_y = ${vfy.decimalText}`;
        }
      }
    }

    return {
      ok: true,
      firstDeriv: fxStr,
      secondDeriv: exprToString(fxxAst),
      partialY: fyStr,
      secondPartialYY: exprToString(fyyAst),
      mixedPartialXY: exprToString(fxyAst),
      totalDifferential,
      evalAtPoint,
    };
  } catch (err) {
    return {
      ok: false,
      firstDeriv: "",
      secondDeriv: "",
      error: err instanceof Error ? err.message : "Không thể tính đạo hàm biểu thức này.",
    };
  }
}