import {
  EXCEL_COLS,
  cellAddr,
  cellKey,
  type CellStyle,
  type SheetCell,
} from "./excelTypes";

export const EXCEL_ERRORS = new Set([
  "#DIV/0!",
  "#VALUE!",
  "#NAME?",
  "#REF!",
  "#NUM!",
  "#N/A",
  "#NULL!",
  "#CIRC!",
  "#ERR!",
]);

export function isExcelError(val: string): boolean {
  return EXCEL_ERRORS.has(val.trim());
}

/** Chuyển địa chỉ ô (có hỗ trợ $A$1, $A1, A$1) sang tọa độ 0-indexed. */
export function parseCellRef(ref: string): { r: number; c: number } | null {
  const m = ref.trim().toUpperCase().match(/^\$?([A-Z])\$?(\d+)$/);
  if (!m) return null;
  const c = EXCEL_COLS.indexOf(m[1]!);
  const r = Number.parseInt(m[2]!, 10) - 1;
  if (c < 0 || r < 0) return null;
  return { r, c };
}

/** Rút trích danh sách tọa độ các ô được tham chiếu trong công thức (dùng cho Trace Precedents). */
export function extractPrecedents(raw: string): Array<{ r: number; c: number }> {
  if (!raw.trim().startsWith("=")) return [];
  const seen = new Set<string>();
  const list: Array<{ r: number; c: number }> = [];
  const add = (r: number, c: number) => {
    const k = cellKey(r, c);
    if (!seen.has(k)) {
      seen.add(k);
      list.push({ r, c });
    }
  };

  // Vùng A1:B5
  const rangeRegex = /\$?([A-Za-z])\$?(\d+)\s*:\s*\$?([A-Za-z])\$?(\d+)/g;
  let m: RegExpExecArray | null;
  while ((m = rangeRegex.exec(raw)) !== null) {
    const s = parseCellRef(`${m[1]}${m[2]}`);
    const e = parseCellRef(`${m[3]}${m[4]}`);
    if (s && e) {
      for (let r = Math.min(s.r, e.r); r <= Math.max(s.r, e.r); r++) {
        for (let c = Math.min(s.c, e.c); c <= Math.max(s.c, e.c); c++) {
          add(r, c);
        }
      }
    }
  }

  // Ô đơn lẻ A1
  const cellRegex = /\b\$?([A-Za-z])\$?(\d+)\b/g;
  while ((m = cellRegex.exec(raw)) !== null) {
    const p = parseCellRef(`${m[1]}${m[2]}`);
    if (p) add(p.r, p.c);
  }
  return list;
}

/** Tìm tất cả các ô đang phụ thuộc vào ô (targetR, targetC) (dùng cho Trace Dependents). */
export function findDependents(
  targetR: number,
  targetC: number,
  cells: Record<string, SheetCell>
): Array<{ r: number; c: number }> {
  const result: Array<{ r: number; c: number }> = [];
  for (const [k, cell] of Object.entries(cells)) {
    if (!cell.raw.trim().startsWith("=")) continue;
    const precs = extractPrecedents(cell.raw);
    if (precs.some((p) => p.r === targetR && p.c === targetC)) {
      const [rs, cs] = k.split(",");
      result.push({ r: Number(rs) || 0, c: Number(cs) || 0 });
    }
  }
  return result;
}

/** Quét toàn bộ trang tính tìm các ô đang có lỗi công thức (Error Checking - Chương 3). */
export function scanFormulaErrors(
  cells: Record<string, SheetCell>
): Array<{ r: number; c: number; addr: string; raw: string; error: string }> {
  const errs: Array<{ r: number; c: number; addr: string; raw: string; error: string }> = [];
  for (const [k, cell] of Object.entries(cells)) {
    if (!cell.raw.trim().startsWith("=")) continue;
    const [rs, cs] = k.split(",");
    const r = Number(rs) || 0;
    const c = Number(cs) || 0;
    const val = evaluateCell(cell.raw, cells, new Set([k]));
    if (isExcelError(val)) {
      errs.push({ r, c, addr: cellAddr(r, c), raw: cell.raw, error: val });
    }
  }
  return errs;
}

/* ============================ BỘ PHÂN TÍCH BIỂU THỨC & 60+ HÀM EXCEL 365 ============================ */

type EvalValue = string | number | boolean;

function toNum(v: EvalValue): number {
  if (typeof v === "number") return v;
  if (typeof v === "boolean") return v ? 1 : 0;
  const s = String(v).trim();
  if (!s) return 0;
  const n = Number(s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : NaN;
}

function toStr(v: EvalValue): string {
  if (typeof v === "boolean") return v ? "TRUE" : "FALSE";
  return String(v);
}

/** Tách đối số hàm ở cấp ngoặc ngoài cùng (tôn trọng chuỗi "..." và hàm lồng nhau). */
function splitArgs(argStr: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let inQuotes = false;
  let cur = "";
  for (let i = 0; i < argStr.length; i++) {
    const ch = argStr[i]!;
    if (ch === '"') {
      inQuotes = !inQuotes;
      cur += ch;
    } else if (!inQuotes && ch === "(") {
      depth++;
      cur += ch;
    } else if (!inQuotes && ch === ")") {
      depth--;
      cur += ch;
    } else if (!inQuotes && depth === 0 && ch === ",") {
      args.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim() !== "" || args.length > 0) {
    args.push(cur.trim());
  }
  return args;
}

function expandRangeValues(
  rangeExpr: string,
  cells: Record<string, SheetCell>,
  visiting: Set<string>
): { values: string[]; matrix: string[][] } | null {
  const m = rangeExpr
    .trim()
    .match(/^\$?([A-Za-z])\$?(\d+)\s*:\s*\$?([A-Za-z])\$?(\d+)$/);
  if (!m) return null;
  const s = parseCellRef(`${m[1]}${m[2]}`);
  const e = parseCellRef(`${m[3]}${m[4]}`);
  if (!s || !e) return null;
  const r1 = Math.min(s.r, e.r);
  const r2 = Math.max(s.r, e.r);
  const c1 = Math.min(s.c, e.c);
  const c2 = Math.max(s.c, e.c);
  const values: string[] = [];
  const matrix: string[][] = [];
  for (let r = r1; r <= r2; r++) {
    const rowArr: string[] = [];
    for (let c = c1; c <= c2; c++) {
      const k = cellKey(r, c);
      const raw = cells[k]?.raw ?? "";
      const val = raw.trim().startsWith("=")
        ? evaluateCell(raw, cells, new Set(visiting))
        : raw;
      values.push(val);
      rowArr.push(val);
    }
    matrix.push(rowArr);
  }
  return { values, matrix };
}

function matchCriteria(val: string, criteria: string): boolean {
  const c = criteria.trim();
  const cmp = c.match(/^(>=|<=|<>|>|<|=)(.*)$/);
  if (cmp) {
    const op = cmp[1]!;
    const rhsStr = cmp[2]!.trim();
    const lhsNum = Number(val);
    const rhsNum = Number(rhsStr);
    if (Number.isFinite(lhsNum) && Number.isFinite(rhsNum) && val.trim() !== "" && rhsStr !== "") {
      if (op === ">=") return lhsNum >= rhsNum;
      if (op === "<=") return lhsNum <= rhsNum;
      if (op === "<>") return lhsNum !== rhsNum;
      if (op === ">") return lhsNum > rhsNum;
      if (op === "<") return lhsNum < rhsNum;
      return lhsNum === rhsNum;
    }
    if (op === "<>") return val.toLowerCase() !== rhsStr.toLowerCase();
    return val.toLowerCase() === rhsStr.toLowerCase();
  }
  return val.trim().toLowerCase() === c.toLowerCase();
}

function evalExpression(
  expr: string,
  cells: Record<string, SheetCell>,
  visiting: Set<string>,
  currentCellPos?: { r: number; c: number }
): EvalValue {
  const s = expr.trim();
  if (!s) return "";

  // Bóc cặp ngoặc bao toàn bộ biểu thức: (...)
  if (s.startsWith("(") && s.endsWith(")")) {
    let depth = 0;
    let inQ = false;
    let wrapsAll = true;
    for (let i = 0; i < s.length; i++) {
      const ch = s[i]!;
      if (ch === '"') inQ = !inQ;
      else if (!inQ && ch === "(") depth++;
      else if (!inQ && ch === ")") {
        depth--;
        if (depth === 0 && i < s.length - 1) {
          wrapsAll = false;
          break;
        }
      }
    }
    if (wrapsAll) return evalExpression(s.slice(1, -1), cells, visiting, currentCellPos);
  }

  // 1. Toán tử so sánh mức thấp nhất: >=, <=, <>, =, >, <
  const splitTopOp = (ops: string[]): { left: string; op: string; right: string } | null => {
    let depth = 0;
    let inQ = false;
    for (let i = s.length - 1; i >= 0; i--) {
      const ch = s[i]!;
      if (ch === '"') inQ = !inQ;
      else if (!inQ && ch === ")") depth++;
      else if (!inQ && ch === "(") depth--;
      else if (!inQ && depth === 0) {
        for (const op of ops) {
          const start = i - op.length + 1;
          if (start > 0 && s.slice(start, i + 1) === op) {
            // Tránh cắt dấu +/- đơn nguyên hoặc phần 2 ký tự của >=, <=, <>
            const prevChar = s.slice(0, start).trimEnd().slice(-1);
            if ((op === "+" || op === "-") && (!prevChar || /[+\-*/^=<>(&,]/.test(prevChar))) {
              continue;
            }
            if ((op === "=" || op === ">" || op === "<") && /[<>]/.test(prevChar)) {
              continue;
            }
            return {
              left: s.slice(0, start).trim(),
              op,
              right: s.slice(i + 1).trim(),
            };
          }
        }
      }
    }
    return null;
  };

  const cmpSplit = splitTopOp(["<>", ">=", "<=", "=", ">", "<"]);
  if (cmpSplit) {
    const l = evalExpression(cmpSplit.left, cells, visiting, currentCellPos);
    const r = evalExpression(cmpSplit.right, cells, visiting, currentCellPos);
    const ln = toNum(l);
    const rn = toNum(r);
    const bothNum = !Number.isNaN(ln) && !Number.isNaN(rn) && toStr(l) !== "" && toStr(r) !== "";
    if (bothNum) {
      switch (cmpSplit.op) {
        case "=": return ln === rn;
        case "<>": return ln !== rn;
        case ">": return ln > rn;
        case "<": return ln < rn;
        case ">=": return ln >= rn;
        case "<=": return ln <= rn;
      }
    }
    const ls = toStr(l).toLowerCase();
    const rs = toStr(r).toLowerCase();
    switch (cmpSplit.op) {
      case "=": return ls === rs;
      case "<>": return ls !== rs;
      case ">": return ls > rs;
      case "<": return ls < rs;
      case ">=": return ls >= rs;
      case "<=": return ls <= rs;
    }
  }

  // 2. Toán tử nối chuỗi &
  const concatSplit = splitTopOp(["&"]);
  if (concatSplit) {
    const l = evalExpression(concatSplit.left, cells, visiting, currentCellPos);
    const r = evalExpression(concatSplit.right, cells, visiting, currentCellPos);
    return toStr(l) + toStr(r);
  }

  // 3. Cộng / Trừ
  const addSplit = splitTopOp(["+", "-"]);
  if (addSplit) {
    const l = evalExpression(addSplit.left, cells, visiting, currentCellPos);
    const r = evalExpression(addSplit.right, cells, visiting, currentCellPos);
    if (isExcelError(toStr(l))) return l;
    if (isExcelError(toStr(r))) return r;
    const ln = toNum(l);
    const rn = toNum(r);
    if (Number.isNaN(ln) || Number.isNaN(rn)) return "#VALUE!";
    return addSplit.op === "+" ? ln + rn : ln - rn;
  }

  // 4. Nhân / Chia
  const mulSplit = splitTopOp(["*", "/"]);
  if (mulSplit) {
    const l = evalExpression(mulSplit.left, cells, visiting, currentCellPos);
    const r = evalExpression(mulSplit.right, cells, visiting, currentCellPos);
    if (isExcelError(toStr(l))) return l;
    if (isExcelError(toStr(r))) return r;
    const ln = toNum(l);
    const rn = toNum(r);
    if (Number.isNaN(ln) || Number.isNaN(rn)) return "#VALUE!";
    if (mulSplit.op === "/") {
      if (rn === 0) return "#DIV/0!";
      return ln / rn;
    }
    return ln * rn;
  }

  // 5. Lũy thừa ^
  const powSplit = splitTopOp(["^"]);
  if (powSplit) {
    const l = toNum(evalExpression(powSplit.left, cells, visiting, currentCellPos));
    const r = toNum(evalExpression(powSplit.right, cells, visiting, currentCellPos));
    if (Number.isNaN(l) || Number.isNaN(r)) return "#VALUE!";
    return Math.pow(l, r);
  }

  // 6. Dấu âm đơn nguyên
  if (s.startsWith("-")) {
    const v = toNum(evalExpression(s.slice(1), cells, visiting, currentCellPos));
    return Number.isNaN(v) ? "#VALUE!" : -v;
  }

  // 7. Chuỗi literal "..."
  if (s.startsWith('"') && s.endsWith('"') && s.length >= 2) {
    return s.slice(1, -1).replace(/""/g, '"');
  }

  // 8. Hằng số & Boolean
  if (s.toUpperCase() === "TRUE") return true;
  if (s.toUpperCase() === "FALSE") return false;
  if (/^\d+(?:\.\d+)?%$/.test(s)) return Number.parseFloat(s) / 100;
  if (/^\d+(?:\.\d+)?$/.test(s)) return Number.parseFloat(s);

  // 9. Lời gọi hàm: FUNC(arg1, arg2, ...)
  const fnMatch = s.match(/^([A-Za-z][A-Za-z0-9._]*)\s*\(([\s\S]*)\)$/);
  if (fnMatch) {
    const fnName = fnMatch[1]!.toUpperCase();
    const rawArgs = fnMatch[2]!.trim() === "" ? [] : splitArgs(fnMatch[2]!);
    return evalFunction(fnName, rawArgs, cells, visiting, currentCellPos);
  }

  // 10. Tham chiếu ô đơn: A1, $B$2
  const ref = parseCellRef(s);
  if (ref) {
    const k = cellKey(ref.r, ref.c);
    if (visiting.has(k)) return "#CIRC!";
    const cell = cells[k];
    if (!cell || cell.raw.trim() === "") return 0;
    if (cell.raw.trim().startsWith("=")) {
      const nextSet = new Set(visiting);
      nextSet.add(k);
      const res = evaluateCell(cell.raw, cells, nextSet, ref);
      const n = Number(res);
      return res !== "" && Number.isFinite(n) ? n : res;
    }
    const n = Number(cell.raw.replace(/,/g, ""));
    return Number.isFinite(n) ? n : cell.raw;
  }

  return "#NAME?";
}

function collectNumericArgs(
  rawArgs: string[],
  cells: Record<string, SheetCell>,
  visiting: Set<string>,
  currentCellPos?: { r: number; c: number }
): { nums: number[]; allVals: string[]; error?: string } {
  const nums: number[] = [];
  const allVals: string[] = [];
  for (const a of rawArgs) {
    const expanded = expandRangeValues(a, cells, visiting);
    if (expanded) {
      for (const v of expanded.values) {
        if (isExcelError(v)) return { nums, allVals, error: v };
        allVals.push(v);
        if (v.trim() !== "") {
          const n = Number(v.replace(/,/g, ""));
          if (Number.isFinite(n)) nums.push(n);
        }
      }
    } else {
      const ev = evalExpression(a, cells, visiting, currentCellPos);
      const sv = toStr(ev);
      if (isExcelError(sv)) return { nums, allVals, error: sv };
      allVals.push(sv);
      const n = toNum(ev);
      if (!Number.isNaN(n)) nums.push(n);
    }
  }
  return { nums, allVals };
}

function evalFunction(
  fn: string,
  args: string[],
  cells: Record<string, SheetCell>,
  visiting: Set<string>,
  pos?: { r: number; c: number }
): EvalValue {
  const ev = (i: number): EvalValue =>
    i < args.length ? evalExpression(args[i]!, cells, visiting, pos) : "";
  const num = (i: number, fallback = 0): number => {
    if (i >= args.length) return fallback;
    const n = toNum(ev(i));
    return Number.isNaN(n) ? NaN : n;
  };
  const str = (i: number): string => (i < args.length ? toStr(ev(i)) : "");

  // ==================== 1. LOGIC & THÔNG TIN (Chương 6) ====================
  if (fn === "IF") {
    const cond = ev(0);
    const truthy = typeof cond === "boolean" ? cond : toNum(cond) !== 0;
    return truthy ? ev(1) : args.length >= 3 ? ev(2) : false;
  }
  if (fn === "IFS") {
    for (let i = 0; i + 1 < args.length; i += 2) {
      const c = ev(i);
      if (typeof c === "boolean" ? c : toNum(c) !== 0) return ev(i + 1);
    }
    return "#N/A";
  }
  if (fn === "AND") {
    return args.every((a) => {
      const v = evalExpression(a, cells, visiting, pos);
      return typeof v === "boolean" ? v : toNum(v) !== 0;
    });
  }
  if (fn === "OR") {
    return args.some((a) => {
      const v = evalExpression(a, cells, visiting, pos);
      return typeof v === "boolean" ? v : toNum(v) !== 0;
    });
  }
  if (fn === "NOT") {
    const v = ev(0);
    return !(typeof v === "boolean" ? v : toNum(v) !== 0);
  }
  if (fn === "IFERROR") {
    const v = ev(0);
    return isExcelError(toStr(v)) ? ev(1) : v;
  }
  if (fn === "IFNA") {
    const v = ev(0);
    return toStr(v) === "#N/A" ? ev(1) : v;
  }
  if (fn === "NA") return "#N/A";
  if (fn === "ISBLANK") return str(0).trim() === "";
  if (fn === "ISNUMBER") return !Number.isNaN(toNum(ev(0))) && str(0).trim() !== "";
  if (fn === "ISTEXT") return typeof ev(0) === "string" && Number.isNaN(Number(str(0)));
  if (fn === "ISERROR") return isExcelError(str(0));
  if (fn === "FORMULATEXT") {
    const ref = parseCellRef(args[0] ?? "");
    if (!ref) return "#N/A";
    const raw = cells[cellKey(ref.r, ref.c)]?.raw ?? "";
    return raw.startsWith("=") ? raw : "#N/A";
  }

  // ==================== 2. TOÁN HỌC & LƯỢNG GIÁC (Chương 9) ====================
  if (fn === "SUM") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    if (c.error) return c.error;
    return c.nums.reduce((a, b) => a + b, 0);
  }
  if (fn === "SUMIF") {
    const range = expandRangeValues(args[0] ?? "", cells, visiting);
    if (!range) return "#VALUE!";
    const criteria = str(1);
    const sumRange = args[2] ? expandRangeValues(args[2], cells, visiting) : range;
    if (!sumRange) return "#VALUE!";
    let total = 0;
    range.values.forEach((v, idx) => {
      if (matchCriteria(v, criteria)) {
        const n = Number((sumRange.values[idx] ?? "0").replace(/,/g, ""));
        if (Number.isFinite(n)) total += n;
      }
    });
    return total;
  }
  if (fn === "SUMPRODUCT") {
    const ranges = args.map((a) => expandRangeValues(a, cells, visiting)?.values ?? []);
    const len = ranges[0]?.length ?? 0;
    let total = 0;
    for (let i = 0; i < len; i++) {
      let prod = 1;
      for (const r of ranges) {
        const n = Number((r[i] ?? "0").replace(/,/g, ""));
        prod *= Number.isFinite(n) ? n : 0;
      }
      total += prod;
    }
    return total;
  }
  if (fn === "ROUND") {
    const x = num(0);
    const d = num(1, 0);
    const f = Math.pow(10, d);
    return Math.round(x * f) / f;
  }
  if (fn === "ROUNDUP") {
    const x = num(0);
    const d = num(1, 0);
    const f = Math.pow(10, d);
    return (x >= 0 ? Math.ceil(x * f) : Math.floor(x * f)) / f;
  }
  if (fn === "ROUNDDOWN" || fn === "TRUNC") {
    const x = num(0);
    const d = num(1, 0);
    const f = Math.pow(10, d);
    return Math.trunc(x * f) / f;
  }
  if (fn === "MROUND") {
    const x = num(0);
    const m = num(1);
    if (m === 0) return 0;
    return Math.round(x / m) * m;
  }
  if (fn === "INT") return Math.floor(num(0));
  if (fn === "ABS") return Math.abs(num(0));
  if (fn === "SQRT") {
    const x = num(0);
    return x < 0 ? "#NUM!" : Math.sqrt(x);
  }
  if (fn === "POWER") return Math.pow(num(0), num(1));
  if (fn === "MOD") {
    const d = num(1);
    return d === 0 ? "#DIV/0!" : ((num(0) % d) + d) % d;
  }
  if (fn === "PI") return Math.PI;
  if (fn === "SIN") return Math.sin(num(0));
  if (fn === "COS") return Math.cos(num(0));
  if (fn === "TAN") return Math.tan(num(0));
  if (fn === "LOG") {
    const x = num(0);
    const base = num(1, 10);
    return x <= 0 || base <= 0 || base === 1 ? "#NUM!" : Math.log(x) / Math.log(base);
  }
  if (fn === "LOG10") {
    const x = num(0);
    return x <= 0 ? "#NUM!" : Math.log10(x);
  }
  if (fn === "LN") {
    const x = num(0);
    return x <= 0 ? "#NUM!" : Math.log(x);
  }
  if (fn === "EXP") return Math.exp(num(0));
  if (fn === "EVEN") {
    const x = num(0);
    return x >= 0 ? Math.ceil(x / 2) * 2 : Math.floor(x / 2) * 2;
  }
  if (fn === "ODD") {
    const x = num(0);
    const n = Math.ceil(Math.abs(x));
    const odd = n % 2 === 0 ? n + 1 : n;
    return x < 0 ? -odd : odd;
  }
  if (fn === "RAND") return Number(Math.random().toFixed(6));
  if (fn === "RANDBETWEEN") {
    const lo = Math.ceil(num(0));
    const hi = Math.floor(num(1));
    return lo > hi ? "#NUM!" : Math.floor(Math.random() * (hi - lo + 1)) + lo;
  }

  // ==================== 3. THỐNG KÊ (Chương 11-12) ====================
  if (fn === "AVERAGE" || fn === "AVG") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    if (c.error) return c.error;
    return c.nums.length === 0 ? "#DIV/0!" : c.nums.reduce((a, b) => a + b, 0) / c.nums.length;
  }
  if (fn === "AVERAGEIF") {
    const range = expandRangeValues(args[0] ?? "", cells, visiting);
    if (!range) return "#VALUE!";
    const criteria = str(1);
    const avgRange = args[2] ? expandRangeValues(args[2], cells, visiting) : range;
    if (!avgRange) return "#VALUE!";
    let sum = 0;
    let cnt = 0;
    range.values.forEach((v, idx) => {
      if (matchCriteria(v, criteria)) {
        const n = Number((avgRange.values[idx] ?? "").replace(/,/g, ""));
        if (Number.isFinite(n)) {
          sum += n;
          cnt++;
        }
      }
    });
    return cnt === 0 ? "#DIV/0!" : sum / cnt;
  }
  if (fn === "COUNT") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    return c.nums.length;
  }
  if (fn === "COUNTA") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    return c.allVals.filter((v) => v.trim() !== "").length;
  }
  if (fn === "COUNTBLANK") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    return c.allVals.filter((v) => v.trim() === "").length;
  }
  if (fn === "COUNTIF") {
    const range = expandRangeValues(args[0] ?? "", cells, visiting);
    if (!range) return "#VALUE!";
    const criteria = str(1);
    return range.values.filter((v) => matchCriteria(v, criteria)).length;
  }
  if (fn === "MAX") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    if (c.error) return c.error;
    return c.nums.length === 0 ? 0 : Math.max(...c.nums);
  }
  if (fn === "MIN") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    if (c.error) return c.error;
    return c.nums.length === 0 ? 0 : Math.min(...c.nums);
  }
  if (fn === "MEDIAN") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    if (c.nums.length === 0) return "#NUM!";
    const sorted = [...c.nums].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0
      ? (sorted[mid - 1]! + sorted[mid]!) / 2
      : sorted[mid]!;
  }
  if (fn === "MODE") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    if (c.nums.length === 0) return "#N/A";
    const freq = new Map<number, number>();
    let best = c.nums[0]!;
    let bestCnt = 0;
    for (const n of c.nums) {
      const cnt = (freq.get(n) ?? 0) + 1;
      freq.set(n, cnt);
      if (cnt > bestCnt) {
        bestCnt = cnt;
        best = n;
      }
    }
    return bestCnt <= 1 ? "#N/A" : best;
  }
  if (fn === "LARGE" || fn === "SMALL") {
    const range = expandRangeValues(args[0] ?? "", cells, visiting);
    const k = Math.round(num(1));
    if (!range || k < 1) return "#NUM!";
    const nums = range.values
      .map((v) => Number(v.replace(/,/g, "")))
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => (fn === "LARGE" ? b - a : a - b));
    return k > nums.length ? "#NUM!" : nums[k - 1]!;
  }
  if (fn === "STDEV.S" || fn === "STDEV" || fn === "STDEV.P" || fn === "VAR.S" || fn === "VAR.P") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    const isPop = fn.endsWith(".P");
    if (c.nums.length < (isPop ? 1 : 2)) return "#DIV/0!";
    const mean = c.nums.reduce((a, b) => a + b, 0) / c.nums.length;
    const sumSq = c.nums.reduce((a, x) => a + (x - mean) ** 2, 0);
    const variance = sumSq / (isPop ? c.nums.length : c.nums.length - 1);
    return fn.startsWith("VAR") ? variance : Math.sqrt(variance);
  }
  if (fn === "RANK") {
    const x = num(0);
    const range = expandRangeValues(args[1] ?? "", cells, visiting);
    const order = num(2, 0);
    if (!range) return "#N/A";
    const nums = range.values
      .map((v) => Number(v.replace(/,/g, "")))
      .filter((n) => Number.isFinite(n))
      .sort((a, b) => (order === 0 ? b - a : a - b));
    const idx = nums.indexOf(x);
    return idx < 0 ? "#N/A" : idx + 1;
  }
  if (fn === "CORREL") {
    const r1 = expandRangeValues(args[0] ?? "", cells, visiting)?.values.map(Number) ?? [];
    const r2 = expandRangeValues(args[1] ?? "", cells, visiting)?.values.map(Number) ?? [];
    const n = Math.min(r1.length, r2.length);
    if (n < 2) return "#DIV/0!";
    const m1 = r1.slice(0, n).reduce((a, b) => a + b, 0) / n;
    const m2 = r2.slice(0, n).reduce((a, b) => a + b, 0) / n;
    let numSum = 0;
    let d1 = 0;
    let d2 = 0;
    for (let i = 0; i < n; i++) {
      const dx = r1[i]! - m1;
      const dy = r2[i]! - m2;
      numSum += dx * dy;
      d1 += dx * dx;
      d2 += dy * dy;
    }
    return d1 === 0 || d2 === 0 ? "#DIV/0!" : numSum / Math.sqrt(d1 * d2);
  }

  // ==================== 4. VĂN BẢN (Chương 5) ====================
  if (fn === "LEN") return str(0).length;
  if (fn === "LOWER") return str(0).toLowerCase();
  if (fn === "UPPER") return str(0).toUpperCase();
  if (fn === "PROPER") {
    return str(0).replace(/\S+/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  }
  if (fn === "TRIM") return str(0).replace(/\s+/g, " ").trim();
  if (fn === "CLEAN") return str(0).replace(/[\x00-\x1F]/g, "");
  if (fn === "LEFT") return str(0).slice(0, Math.max(0, Math.round(num(1, 1))));
  if (fn === "RIGHT") {
    const s0 = str(0);
    const n = Math.max(0, Math.round(num(1, 1)));
    return n === 0 ? "" : s0.slice(-n);
  }
  if (fn === "MID") {
    const s0 = str(0);
    const start = Math.max(1, Math.round(num(1, 1))) - 1;
    const len = Math.max(0, Math.round(num(2, 1)));
    return s0.slice(start, start + len);
  }
  if (fn === "CONCAT" || fn === "CONCATENATE") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    return c.allVals.join("");
  }
  if (fn === "TEXTJOIN") {
    const delim = str(0);
    const ignoreEmpty = Boolean(ev(1));
    const c = collectNumericArgs(args.slice(2), cells, visiting, pos);
    const vals = ignoreEmpty ? c.allVals.filter((v) => v.trim() !== "") : c.allVals;
    return vals.join(delim);
  }
  if (fn === "FIND" || fn === "SEARCH") {
    const needle = str(0);
    const hay = str(1);
    const start = Math.max(1, Math.round(num(2, 1))) - 1;
    const idx =
      fn === "FIND"
        ? hay.indexOf(needle, start)
        : hay.toLowerCase().indexOf(needle.toLowerCase(), start);
    return idx < 0 ? "#VALUE!" : idx + 1;
  }
  if (fn === "SUBSTITUTE") {
    return str(0).split(str(1)).join(str(2));
  }
  if (fn === "REPLACE") {
    const s0 = str(0);
    const start = Math.max(1, Math.round(num(1))) - 1;
    const count = Math.max(0, Math.round(num(2)));
    return s0.slice(0, start) + str(3) + s0.slice(start + count);
  }
  if (fn === "REPT") return str(0).repeat(Math.min(500, Math.max(0, Math.round(num(1)))));
  if (fn === "CHAR") return String.fromCharCode(Math.round(num(0)));
  if (fn === "CODE") return str(0).charCodeAt(0) || "#VALUE!";
  if (fn === "VALUE") {
    const n = Number(str(0).replace(/,/g, ""));
    return Number.isFinite(n) ? n : "#VALUE!";
  }
  if (fn === "FIXED") return num(0).toFixed(Math.max(0, Math.round(num(1, 2))));
  if (fn === "DOLLAR") return `$${num(0).toLocaleString("en-US", { minimumFractionDigits: Math.max(0, Math.round(num(1, 2))), maximumFractionDigits: Math.max(0, Math.round(num(1, 2))) })}`;

  // ==================== 5. TRA CỨU & THAM CHIẾU (Chương 7) ====================
  if (fn === "VLOOKUP") {
    const lookup = str(0).toLowerCase();
    const tbl = expandRangeValues(args[1] ?? "", cells, visiting);
    const colIdx = Math.round(num(2)) - 1;
    if (!tbl || colIdx < 0 || colIdx >= (tbl.matrix[0]?.length ?? 0)) return "#REF!";
    for (const row of tbl.matrix) {
      if ((row[0] ?? "").trim().toLowerCase() === lookup) {
        return row[colIdx] ?? "";
      }
    }
    return "#N/A";
  }
  if (fn === "HLOOKUP") {
    const lookup = str(0).toLowerCase();
    const tbl = expandRangeValues(args[1] ?? "", cells, visiting);
    const rowIdx = Math.round(num(2)) - 1;
    if (!tbl || rowIdx < 0 || rowIdx >= tbl.matrix.length) return "#REF!";
    const firstRow = tbl.matrix[0] ?? [];
    const colIdx = firstRow.findIndex((v) => v.trim().toLowerCase() === lookup);
    return colIdx < 0 ? "#N/A" : tbl.matrix[rowIdx]?.[colIdx] ?? "";
  }
  if (fn === "XLOOKUP") {
    const lookup = str(0).toLowerCase();
    const lookupArr = expandRangeValues(args[1] ?? "", cells, visiting)?.values ?? [];
    const returnArr = expandRangeValues(args[2] ?? "", cells, visiting)?.values ?? [];
    const notFound = args.length >= 4 ? ev(3) : "#N/A";
    const idx = lookupArr.findIndex((v) => v.trim().toLowerCase() === lookup);
    return idx < 0 ? notFound : returnArr[idx] ?? notFound;
  }
  if (fn === "INDEX") {
    const tbl = expandRangeValues(args[0] ?? "", cells, visiting);
    const rIdx = Math.round(num(1, 1)) - 1;
    const cIdx = Math.round(num(2, 1)) - 1;
    if (!tbl) return "#REF!";
    return tbl.matrix[rIdx]?.[cIdx] ?? "#REF!";
  }
  if (fn === "MATCH") {
    const lookup = str(0).toLowerCase();
    const arr = expandRangeValues(args[1] ?? "", cells, visiting)?.values ?? [];
    const idx = arr.findIndex((v) => v.trim().toLowerCase() === lookup);
    return idx < 0 ? "#N/A" : idx + 1;
  }
  if (fn === "CHOOSE") {
    const idx = Math.round(num(0));
    return idx < 1 || idx >= args.length ? "#VALUE!" : ev(idx);
  }
  if (fn === "ROW") {
    const ref = args[0] ? parseCellRef(args[0]) : pos;
    return ref ? ref.r + 1 : 1;
  }
  if (fn === "COLUMN") {
    const ref = args[0] ? parseCellRef(args[0]) : pos;
    return ref ? ref.c + 1 : 1;
  }

  // ==================== 6. NGÀY & GIỜ (Chương 8) ====================
  if (fn === "TODAY") {
    const d = new Date();
    return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  }
  if (fn === "NOW") {
    return new Date().toLocaleString("vi-VN");
  }
  if (fn === "DATE") {
    const d = new Date(Math.round(num(0)), Math.round(num(1)) - 1, Math.round(num(2)));
    return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  }
  if (fn === "YEAR") return new Date(str(0) || Date.now()).getFullYear();
  if (fn === "MONTH") return new Date(str(0) || Date.now()).getMonth() + 1;
  if (fn === "DAY") return new Date(str(0) || Date.now()).getDate();
  if (fn === "HOUR") return new Date().getHours();
  if (fn === "MINUTE") return new Date().getMinutes();
  if (fn === "SECOND") return new Date().getSeconds();
  if (fn === "WEEKDAY") return new Date(str(0) || Date.now()).getDay() + 1;
  if (fn === "DAYS") {
    const end = Date.parse(str(0));
    const start = Date.parse(str(1));
    return Number.isNaN(end) || Number.isNaN(start)
      ? "#VALUE!"
      : Math.round((end - start) / 86400000);
  }

  // ==================== 7. TÀI CHÍNH (Chương 14-16) ====================
  if (fn === "PMT") {
    const rate = num(0);
    const nper = num(1);
    const pv = num(2);
    if (nper <= 0) return "#NUM!";
    if (rate === 0) return -pv / nper;
    return (-pv * rate * Math.pow(1 + rate, nper)) / (Math.pow(1 + rate, nper) - 1);
  }
  if (fn === "FV") {
    const rate = num(0);
    const nper = num(1);
    const pmt = num(2);
    const pv = num(3, 0);
    if (rate === 0) return -(pv + pmt * nper);
    const factor = Math.pow(1 + rate, nper);
    return -(pv * factor + pmt * ((factor - 1) / rate));
  }
  if (fn === "PV") {
    const rate = num(0);
    const nper = num(1);
    const pmt = num(2);
    if (rate === 0) return -pmt * nper;
    return -pmt * ((1 - Math.pow(1 + rate, -nper)) / rate);
  }
  if (fn === "NPV") {
    const rate = num(0);
    const c = collectNumericArgs(args.slice(1), cells, visiting, pos);
    return c.nums.reduce((acc, cf, idx) => acc + cf / Math.pow(1 + rate, idx + 1), 0);
  }
  if (fn === "EFFECT") {
    const nominal = num(0);
    const npery = Math.round(num(1));
    return npery < 1 ? "#NUM!" : Math.pow(1 + nominal / npery, npery) - 1;
  }
  if (fn === "NOMINAL") {
    const eff = num(0);
    const npery = Math.round(num(1));
    return npery < 1 ? "#NUM!" : npery * (Math.pow(1 + eff, 1 / npery) - 1);
  }

  return "#NAME?";
}

/** Hàm đánh giá công thức công khai cho toàn bộ ứng dụng ExcelSheets 365. */
export function evaluateCell(
  raw: string,
  cells: Record<string, SheetCell>,
  visiting: Set<string> = new Set(),
  currentCellPos?: { r: number; c: number }
): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("=")) return raw;
  try {
    const res = evalExpression(trimmed.slice(1), cells, visiting, currentCellPos);
    if (typeof res === "number") {
      if (!Number.isFinite(res)) return "#NUM!";
      return String(Number(res.toFixed(6)));
    }
    return toStr(res);
  } catch {
    return "#ERR!";
  }
}

/** Thuật toán Goal Seek (Tìm kiếm mục tiêu - Chương 19): tìm giá trị ô đầu vào để ô công thức đạt đúng mục tiêu. */
export function runGoalSeek(
  targetAddr: string,
  desiredValue: number,
  changingAddr: string,
  cells: Record<string, SheetCell>
): { ok: boolean; value: number; achieved: number; message: string } {
  const tPos = parseCellRef(targetAddr);
  const cPos = parseCellRef(changingAddr);
  if (!tPos || !cPos) {
    return { ok: false, value: 0, achieved: 0, message: "Địa chỉ ô không hợp lệ (ví dụ: D6, B4)." };
  }
  const tKey = cellKey(tPos.r, tPos.c);
  const cKey = cellKey(cPos.r, cPos.c);
  const targetRaw = cells[tKey]?.raw ?? "";
  if (!targetRaw.trim().startsWith("=")) {
    return { ok: false, value: 0, achieved: 0, message: `Ô ${targetAddr} phải chứa công thức (=...).` };
  }

  const evalAt = (x: number): number => {
    const copy: Record<string, SheetCell> = {
      ...cells,
      [cKey]: { ...(cells[cKey] ?? {}), raw: String(x) },
    };
    const out = evaluateCell(targetRaw, copy, new Set([tKey]), tPos);
    return Number(out);
  };

  let x0 = Number(cells[cKey]?.raw ?? "1") || 1;
  let x1 = x0 + 1;
  let y0 = evalAt(x0);
  let y1 = evalAt(x1);

  for (let iter = 0; iter < 60; iter++) {
    if (Math.abs(y1 - desiredValue) < 1e-6) {
      return {
        ok: true,
        value: Number(x1.toFixed(4)),
        achieved: Number(y1.toFixed(4)),
        message: `Đã tìm thấy: ${changingAddr.toUpperCase()} = ${Number(x1.toFixed(4))} → ${targetAddr.toUpperCase()} = ${Number(y1.toFixed(4))}`,
      };
    }
    const dy = y1 - y0;
    if (!Number.isFinite(dy) || Math.abs(dy) < 1e-12) break;
    const xNext = x1 - ((y1 - desiredValue) * (x1 - x0)) / dy;
    x0 = x1;
    y0 = y1;
    x1 = xNext;
    y1 = evalAt(x1);
  }

  return {
    ok: Math.abs(y1 - desiredValue) < 0.05,
    value: Number(x1.toFixed(4)),
    achieved: Number(y1.toFixed(4)),
    message: `Kết quả xấp xỉ: ${changingAddr.toUpperCase()} ≈ ${Number(x1.toFixed(4))} (đạt ${Number(y1.toFixed(4))})`,
  };
}

/** Định dạng giá trị hiển thị theo CellStyle (Tiền tệ VNĐ, Phần trăm, Số thập phân). */
export function formatCellValue(value: string, style?: CellStyle): string {
  if (!value || isExcelError(value)) return value;
  const num = Number(value);
  if (!Number.isFinite(num) || value.trim() === "") return value;

  const fmt = style?.numFmt ?? "general";
  const dec = style?.decimals;
  if (fmt === "currency") {
    return `${num.toLocaleString("vi-VN", {
      minimumFractionDigits: dec ?? 0,
      maximumFractionDigits: dec ?? 0,
    })} ₫`;
  }
  if (fmt === "percent") {
    return `${(num * 100).toLocaleString("vi-VN", {
      minimumFractionDigits: dec ?? 0,
      maximumFractionDigits: dec ?? 1,
    })}%`;
  }
  if (fmt === "number") {
    return num.toLocaleString("vi-VN", {
      minimumFractionDigits: dec ?? 2,
      maximumFractionDigits: dec ?? 2,
    });
  }
  if (typeof dec === "number") {
    return num.toLocaleString("vi-VN", {
      minimumFractionDigits: dec,
      maximumFractionDigits: dec,
    });
  }
  return value;
}

/** Danh mục tra cứu 60+ hàm chuẩn cho hộp thoại Insert Function (Chương 4). */
export interface ExcelFuncDoc {
  name: string;
  category: "math" | "stat" | "logic" | "text" | "lookup" | "date" | "finance";
  syntax: string;
  desc: string;
  sample: string;
}

export const EXCEL_FUNCTION_CATALOG: ExcelFuncDoc[] = [
  { name: "SUM", category: "math", syntax: "SUM(A1:A10)", desc: "Tính tổng các giá trị số trong vùng", sample: "=SUM(B4:B10)" },
  { name: "SUMIF", category: "math", syntax: 'SUMIF(vùng, điều_kiện, [vùng_tổng])', desc: "Tính tổng các ô thỏa mãn điều kiện", sample: '=SUMIF(A4:A10, "Toán", B4:B10)' },
  { name: "SUMPRODUCT", category: "math", syntax: "SUMPRODUCT(vùng1, vùng2)", desc: "Tính tổng các tích tương ứng", sample: "=SUMPRODUCT(B4:B6, C4:C6)" },
  { name: "ROUND", category: "math", syntax: "ROUND(số, chữ_số_thập_phân)", desc: "Làm tròn số đến chữ số thập phân", sample: "=ROUND(AVERAGE(B4:D4), 2)" },
  { name: "ROUNDUP", category: "math", syntax: "ROUNDUP(số, n)", desc: "Làm tròn lên", sample: "=ROUNDUP(A1, 0)" },
  { name: "ROUNDDOWN", category: "math", syntax: "ROUNDDOWN(số, n)", desc: "Làm tròn xuống", sample: "=ROUNDDOWN(A1, 0)" },
  { name: "SQRT", category: "math", syntax: "SQRT(số)", desc: "Tính căn bậc hai", sample: "=SQRT(A1)" },
  { name: "MOD", category: "math", syntax: "MOD(số_bị_chia, số_chia)", desc: "Trả về số dư phép chia", sample: "=MOD(A1, 2)" },
  { name: "RANDBETWEEN", category: "math", syntax: "RANDBETWEEN(nhỏ_nhất, lớn_nhất)", desc: "Tạo số nguyên ngẫu nhiên trong khoảng", sample: "=RANDBETWEEN(1, 100)" },
  { name: "AVERAGE", category: "stat", syntax: "AVERAGE(A1:A10)", desc: "Tính trung bình cộng", sample: "=AVERAGE(B4:D4)" },
  { name: "AVERAGEIF", category: "stat", syntax: 'AVERAGEIF(vùng, điều_kiện)', desc: "Trung bình có điều kiện", sample: '=AVERAGEIF(B4:B10, ">=5")' },
  { name: "COUNT", category: "stat", syntax: "COUNT(A1:A10)", desc: "Đếm số ô chứa giá trị số", sample: "=COUNT(B4:B10)" },
  { name: "COUNTA", category: "stat", syntax: "COUNTA(A1:A10)", desc: "Đếm số ô không trống", sample: "=COUNTA(A4:A10)" },
  { name: "COUNTIF", category: "stat", syntax: 'COUNTIF(vùng, điều_kiện)', desc: "Đếm số ô thỏa điều kiện", sample: '=COUNTIF(B4:B10, ">=8")' },
  { name: "MAX", category: "stat", syntax: "MAX(A1:A10)", desc: "Tìm giá trị lớn nhất", sample: "=MAX(B4:B10)" },
  { name: "MIN", category: "stat", syntax: "MIN(A1:A10)", desc: "Tìm giá trị nhỏ nhất", sample: "=MIN(B4:B10)" },
  { name: "MEDIAN", category: "stat", syntax: "MEDIAN(A1:A10)", desc: "Tính trung vị", sample: "=MEDIAN(B4:B10)" },
  { name: "STDEV.S", category: "stat", syntax: "STDEV.S(A1:A10)", desc: "Độ lệch chuẩn mẫu", sample: "=STDEV.S(B4:B10)" },
  { name: "RANK", category: "stat", syntax: "RANK(số, vùng, [thứ_tự])", desc: "Xếp hạng giá trị trong danh sách", sample: "=RANK(B4, $B$4:$B$10)" },
  { name: "IF", category: "logic", syntax: 'IF(điều_kiện, nếu_đúng, nếu_sai)', desc: "Kiểm tra điều kiện rẽ nhánh", sample: '=IF(E4>=8, "Giỏi", "Khá")' },
  { name: "IFS", category: "logic", syntax: 'IFS(đk1, kq1, đk2, kq2)', desc: "Kiểm tra nhiều điều kiện liên tiếp", sample: '=IFS(E4>=8, "Giỏi", E4>=6.5, "Khá", TRUE, "TB")' },
  { name: "AND", category: "logic", syntax: "AND(đk1, đk2)", desc: "Trả về TRUE nếu tất cả đều đúng", sample: "=AND(B4>=5, C4>=5)" },
  { name: "OR", category: "logic", syntax: "OR(đk1, đk2)", desc: "Trả về TRUE nếu ít nhất 1 đúng", sample: "=OR(B4>=8, C4>=8)" },
  { name: "IFERROR", category: "logic", syntax: 'IFERROR(biểu_thức, giá_trị_lỗi)', desc: "Bắt lỗi công thức và trả về giá trị thay thế", sample: '=IFERROR(B4/C4, 0)' },
  { name: "FORMULATEXT", category: "logic", syntax: "FORMULATEXT(ô)", desc: "Hiển thị chuỗi công thức của ô", sample: "=FORMULATEXT(D4)" },
  { name: "LEFT", category: "text", syntax: "LEFT(chuỗi, số_ký_tự)", desc: "Cắt ký tự từ bên trái", sample: "=LEFT(A4, 6)" },
  { name: "RIGHT", category: "text", syntax: "RIGHT(chuỗi, số_ký_tự)", desc: "Cắt ký tự từ bên phải", sample: "=RIGHT(A4, 4)" },
  { name: "MID", category: "text", syntax: "MID(chuỗi, bắt_đầu, số_ký_tự)", desc: "Cắt chuỗi con ở giữa", sample: "=MID(A4, 2, 5)" },
  { name: "UPPER", category: "text", syntax: "UPPER(chuỗi)", desc: "Chuyển sang CHỮ IN HOA", sample: "=UPPER(A4)" },
  { name: "LOWER", category: "text", syntax: "LOWER(chuỗi)", desc: "Chuyển sang chữ thường", sample: "=LOWER(A4)" },
  { name: "PROPER", category: "text", syntax: "PROPER(chuỗi)", desc: "Viết Hoa Chữ Cái Đầu Mỗi Từ", sample: "=PROPER(A4)" },
  { name: "TRIM", category: "text", syntax: "TRIM(chuỗi)", desc: "Xóa khoảng trắng thừa", sample: "=TRIM(A4)" },
  { name: "TEXTJOIN", category: "text", syntax: 'TEXTJOIN(dấu_nối, bỏ_trống, vùng)', desc: "Nối nhiều ô với ký tự ngăn cách", sample: '=TEXTJOIN(", ", TRUE, A4:A8)' },
  { name: "VLOOKUP", category: "lookup", syntax: "VLOOKUP(giá_trị, bảng, cột_trả_về)", desc: "Tra cứu dọc theo cột đầu tiên của bảng", sample: "=VLOOKUP(A4, $A$4:$D$10, 3)" },
  { name: "HLOOKUP", category: "lookup", syntax: "HLOOKUP(giá_trị, bảng, hàng_trả_về)", desc: "Tra cứu ngang theo hàng đầu tiên", sample: "=HLOOKUP(A1, $A$1:$F$5, 2)" },
  { name: "XLOOKUP", category: "lookup", syntax: 'XLOOKUP(giá_trị, cột_tìm, cột_trả, [nếu_ko_thấy])', desc: "Tra cứu hiện đại Excel 365 mọi chiều", sample: '=XLOOKUP(A4, $A$4:$A$10, $D$4:$D$10, "Không có")' },
  { name: "INDEX", category: "lookup", syntax: "INDEX(vùng, hàng, cột)", desc: "Lấy giá trị tại vị trí (hàng, cột)", sample: "=INDEX(A4:D10, 2, 3)" },
  { name: "MATCH", category: "lookup", syntax: "MATCH(giá_trị, vùng)", desc: "Tìm vị trí xuất hiện trong danh sách", sample: '=MATCH("Toán", A4:A10)' },
  { name: "TODAY", category: "date", syntax: "TODAY()", desc: "Trả về ngày hiện tại", sample: "=TODAY()" },
  { name: "NOW", category: "date", syntax: "NOW()", desc: "Trả về ngày và giờ hiện tại", sample: "=NOW()" },
  { name: "DAYS", category: "date", syntax: "DAYS(ngày_cuối, ngày_đầu)", desc: "Tính số ngày giữa 2 mốc thời gian", sample: '=DAYS("2026-12-31", "2026-01-01")' },
  { name: "PMT", category: "finance", syntax: "PMT(lãi_suất_kỳ, số_kỳ, tiền_vay)", desc: "Tính tiền trả góp đều mỗi kỳ", sample: "=PMT(0.01, 12, 10000000)" },
  { name: "FV", category: "finance", syntax: "FV(lãi_suất, số_kỳ, tiền_góp, [gốc])", desc: "Tính giá trị tương lai khoản đầu tư", sample: "=FV(0.06/12, 60, -2000000, 0)" },
  { name: "PV", category: "finance", syntax: "PV(lãi_suất, số_kỳ, tiền_kỳ)", desc: "Tính giá trị hiện tại dòng tiền", sample: "=PV(0.08, 5, -10000000)" },
  { name: "NPV", category: "finance", syntax: "NPV(lãi_chiết_khấu, dòng_tiền)", desc: "Tính giá trị hiện tại ròng (NPV)", sample: "=NPV(0.1, B4:B8)" },
];
