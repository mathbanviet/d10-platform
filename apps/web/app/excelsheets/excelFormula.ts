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
  if (fn === "TRUE") return true;
  if (fn === "FALSE") return false;
  if (fn === "XOR") {
    let count = 0;
    for (const a of args) {
      const v = evalExpression(a, cells, visiting, pos);
      if (typeof v === "boolean" ? v : toNum(v) !== 0) count++;
    }
    return count % 2 === 1;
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
  if (fn === "ISNA") return str(0) === "#N/A";
  if (fn === "ISLOGICAL") return typeof ev(0) === "boolean";
  if (fn === "ISEVEN") {
    const n = num(0);
    return Number.isNaN(n) ? "#VALUE!" : Math.trunc(n) % 2 === 0;
  }
  if (fn === "ISODD") {
    const n = num(0);
    return Number.isNaN(n) ? "#VALUE!" : Math.abs(Math.trunc(n)) % 2 === 1;
  }
  if (fn === "ISFORMULA") {
    const ref = parseCellRef(args[0] ?? "");
    if (!ref) return false;
    return (cells[cellKey(ref.r, ref.c)]?.raw ?? "").trim().startsWith("=");
  }
  if (fn === "N") {
    const v = ev(0);
    if (typeof v === "boolean") return v ? 1 : 0;
    const n = toNum(v);
    return Number.isNaN(n) ? 0 : n;
  }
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
  if (fn === "SUMIFS") {
    const sumRange = expandRangeValues(args[0] ?? "", cells, visiting);
    if (!sumRange) return "#VALUE!";
    const pairs: Array<{ vals: string[]; crit: string }> = [];
    for (let i = 1; i + 1 < args.length; i += 2) {
      const r = expandRangeValues(args[i] ?? "", cells, visiting);
      if (!r) return "#VALUE!";
      pairs.push({ vals: r.values, crit: str(i + 1) });
    }
    let total = 0;
    sumRange.values.forEach((sv, idx) => {
      if (pairs.every((p) => matchCriteria(p.vals[idx] ?? "", p.crit))) {
        const n = Number(sv.replace(/,/g, ""));
        if (Number.isFinite(n)) total += n;
      }
    });
    return total;
  }
  if (fn === "SUBTOTAL") {
    const code = Math.round(num(0));
    const norm = code >= 101 && code <= 111 ? code - 100 : code;
    const subArgs = args.slice(1);
    const map: Record<number, string> = {
      1: "AVERAGE",
      2: "COUNT",
      3: "COUNTA",
      4: "MAX",
      5: "MIN",
      6: "PRODUCT",
      7: "STDEV.S",
      8: "STDEV.P",
      9: "SUM",
      10: "VAR.S",
      11: "VAR.P",
    };
    const targetFn = map[norm];
    return targetFn ? evalFunction(targetFn, subArgs, cells, visiting, pos) : "#VALUE!";
  }
  if (fn === "PRODUCT") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    if (c.error) return c.error;
    return c.nums.length === 0 ? 0 : c.nums.reduce((a, b) => a * b, 1);
  }
  if (fn === "SUMSQ") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    if (c.error) return c.error;
    return c.nums.reduce((a, b) => a + b * b, 0);
  }
  if (fn === "SUMX2MY2" || fn === "SUMX2PY2" || fn === "SUMXMY2") {
    const r1 = expandRangeValues(args[0] ?? "", cells, visiting)?.values ?? [];
    const r2 = expandRangeValues(args[1] ?? "", cells, visiting)?.values ?? [];
    const len = Math.min(r1.length, r2.length);
    let total = 0;
    for (let i = 0; i < len; i++) {
      const x = Number((r1[i] ?? "0").replace(/,/g, ""));
      const y = Number((r2[i] ?? "0").replace(/,/g, ""));
      if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      if (fn === "SUMX2MY2") total += x * x - y * y;
      else if (fn === "SUMX2PY2") total += x * x + y * y;
      else total += (x - y) * (x - y);
    }
    return total;
  }
  if (fn === "CEILING") {
    const x = num(0);
    const sig = num(1, 1);
    if (sig === 0) return 0;
    return Math.ceil(x / sig) * sig;
  }
  if (fn === "FLOOR") {
    const x = num(0);
    const sig = num(1, 1);
    if (sig === 0) return "#DIV/0!";
    return Math.floor(x / sig) * sig;
  }
  if (fn === "FACT") {
    const n = Math.floor(num(0));
    if (n < 0 || n > 170) return "#NUM!";
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  }
  if (fn === "SIGN") {
    const x = num(0);
    return x > 0 ? 1 : x < 0 ? -1 : 0;
  }
  if (fn === "DEGREES") return (num(0) * 180) / Math.PI;
  if (fn === "RADIANS") return (num(0) * Math.PI) / 180;
  if (fn === "ASIN") {
    const x = num(0);
    return x < -1 || x > 1 ? "#NUM!" : Math.asin(x);
  }
  if (fn === "ACOS") {
    const x = num(0);
    return x < -1 || x > 1 ? "#NUM!" : Math.acos(x);
  }
  if (fn === "ATAN") return Math.atan(num(0));
  if (fn === "QUOTIENT") {
    const d = num(1);
    return d === 0 ? "#DIV/0!" : Math.trunc(num(0) / d);
  }
  if (fn === "GCD") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    const gcd2 = (a: number, b: number): number => (b === 0 ? a : gcd2(b, a % b));
    return c.nums.reduce((acc, v) => gcd2(Math.abs(Math.trunc(acc)), Math.abs(Math.trunc(v))), 0);
  }
  if (fn === "LCM") {
    const c = collectNumericArgs(args, cells, visiting, pos);
    const gcd2 = (a: number, b: number): number => (b === 0 ? a : gcd2(b, a % b));
    return c.nums.reduce((acc, v) => {
      const a = Math.abs(Math.trunc(acc));
      const b = Math.abs(Math.trunc(v));
      return a === 0 || b === 0 ? 0 : (a * b) / gcd2(a, b);
    }, 1);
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
  if (fn === "COUNTIFS") {
    const pairs: Array<{ vals: string[]; crit: string }> = [];
    for (let i = 0; i + 1 < args.length; i += 2) {
      const r = expandRangeValues(args[i] ?? "", cells, visiting);
      if (!r) return "#VALUE!";
      pairs.push({ vals: r.values, crit: str(i + 1) });
    }
    const len = pairs[0]?.vals.length ?? 0;
    let cnt = 0;
    for (let idx = 0; idx < len; idx++) {
      if (pairs.every((p) => matchCriteria(p.vals[idx] ?? "", p.crit))) cnt++;
    }
    return cnt;
  }
  if (fn === "AVERAGEIFS") {
    const avgRange = expandRangeValues(args[0] ?? "", cells, visiting);
    if (!avgRange) return "#VALUE!";
    const pairs: Array<{ vals: string[]; crit: string }> = [];
    for (let i = 1; i + 1 < args.length; i += 2) {
      const r = expandRangeValues(args[i] ?? "", cells, visiting);
      if (!r) return "#VALUE!";
      pairs.push({ vals: r.values, crit: str(i + 1) });
    }
    let sum = 0;
    let cnt = 0;
    avgRange.values.forEach((sv, idx) => {
      if (pairs.every((p) => matchCriteria(p.vals[idx] ?? "", p.crit))) {
        const n = Number(sv.replace(/,/g, ""));
        if (Number.isFinite(n)) {
          sum += n;
          cnt++;
        }
      }
    });
    return cnt === 0 ? "#DIV/0!" : sum / cnt;
  }
  if (fn === "MAXIFS" || fn === "MINIFS") {
    const valRange = expandRangeValues(args[0] ?? "", cells, visiting);
    if (!valRange) return "#VALUE!";
    const pairs: Array<{ vals: string[]; crit: string }> = [];
    for (let i = 1; i + 1 < args.length; i += 2) {
      const r = expandRangeValues(args[i] ?? "", cells, visiting);
      if (!r) return "#VALUE!";
      pairs.push({ vals: r.values, crit: str(i + 1) });
    }
    const matched: number[] = [];
    valRange.values.forEach((sv, idx) => {
      if (pairs.every((p) => matchCriteria(p.vals[idx] ?? "", p.crit))) {
        const n = Number(sv.replace(/,/g, ""));
        if (Number.isFinite(n)) matched.push(n);
      }
    });
    if (matched.length === 0) return 0;
    return fn === "MAXIFS" ? Math.max(...matched) : Math.min(...matched);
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
    const text = str(0);
    const oldT = str(1);
    const newT = str(2);
    if (!oldT) return text;
    if (args.length >= 4) {
      const inst = Math.round(num(3));
      if (inst < 1) return "#VALUE!";
      let count = 0;
      let idx = 0;
      while ((idx = text.indexOf(oldT, idx)) !== -1) {
        count++;
        if (count === inst) {
          return text.slice(0, idx) + newT + text.slice(idx + oldT.length);
        }
        idx += oldT.length;
      }
      return text;
    }
    return text.split(oldT).join(newT);
  }
  if (fn === "EXACT") return str(0) === str(1);
  if (fn === "TEXT") {
    const v = ev(0);
    const fmt = str(1).toLowerCase();
    const n = toNum(v);
    if (!Number.isNaN(n)) {
      if (fmt.includes("%")) {
        const dec = (fmt.split(".")[1] ?? "").replace(/[^0#]/g, "").length;
        return `${(n * 100).toFixed(dec)}%`;
      }
      if (fmt.includes("#,##0") || fmt.includes("0.0")) {
        const dec = fmt.includes(".")
          ? (fmt.split(".")[1] ?? "").replace(/[^0#]/g, "").length
          : 0;
        return n.toLocaleString("en-US", {
          minimumFractionDigits: dec,
          maximumFractionDigits: dec,
        });
      }
    }
    return toStr(v);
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
  if (fn === "ROWS") {
    const tbl = expandRangeValues(args[0] ?? "", cells, visiting);
    return tbl ? tbl.matrix.length : 1;
  }
  if (fn === "COLUMNS") {
    const tbl = expandRangeValues(args[0] ?? "", cells, visiting);
    return tbl ? (tbl.matrix[0]?.length ?? 1) : 1;
  }
  if (fn === "LOOKUP") {
    const lookup = str(0).toLowerCase();
    const vec = expandRangeValues(args[1] ?? "", cells, visiting)?.values ?? [];
    const resVec = args[2]
      ? expandRangeValues(args[2], cells, visiting)?.values ?? []
      : vec;
    const idx = vec.findIndex((v) => v.trim().toLowerCase() === lookup);
    return idx < 0 ? "#N/A" : resVec[idx] ?? "#N/A";
  }
  if (fn === "HYPERLINK") {
    return args.length >= 2 ? str(1) : str(0);
  }

  // ==================== 6. NGÀY & GIỜ (Chương 8 & Tài liệu ĐHCN V.2) ====================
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
  if (fn === "DATEVALUE") {
    const t = Date.parse(str(0));
    if (Number.isNaN(t)) return "#VALUE!";
    const epoch = Date.UTC(1899, 11, 30);
    return Math.floor((t - epoch) / 86400000);
  }
  if (fn === "TIME") {
    const totalSec =
      Math.round(num(0)) * 3600 + Math.round(num(1)) * 60 + Math.round(num(2));
    const norm = ((totalSec % 86400) + 86400) % 86400;
    const hh = Math.floor(norm / 3600);
    const mm = Math.floor((norm % 3600) / 60);
    const ss = norm % 60;
    return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
  }
  if (fn === "YEAR") return new Date(str(0) || Date.now()).getFullYear();
  if (fn === "MONTH") return new Date(str(0) || Date.now()).getMonth() + 1;
  if (fn === "DAY") return new Date(str(0) || Date.now()).getDate();
  if (fn === "HOUR" || fn === "MINUTE" || fn === "SECOND") {
    const s0 = str(0).trim();
    const tm = s0.match(/(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/);
    if (tm) {
      if (fn === "HOUR") return Number(tm[1]);
      if (fn === "MINUTE") return Number(tm[2]);
      return Number(tm[3] ?? 0);
    }
    const d = s0 ? new Date(s0) : new Date();
    if (fn === "HOUR") return d.getHours();
    if (fn === "MINUTE") return d.getMinutes();
    return d.getSeconds();
  }
  if (fn === "WEEKDAY") {
    const d = new Date(str(0) || Date.now());
    const rt = Math.round(num(1, 1));
    const day = d.getDay(); // 0=CN..6=T7
    if (rt === 2) return day === 0 ? 7 : day;
    if (rt === 3) return day === 0 ? 6 : day - 1;
    return day + 1;
  }
  if (fn === "DAYS") {
    const end = Date.parse(str(0));
    const start = Date.parse(str(1));
    return Number.isNaN(end) || Number.isNaN(start)
      ? "#VALUE!"
      : Math.round((end - start) / 86400000);
  }

  // ==================== 7. TÀI CHÍNH (16 hàm chuẩn ĐHCN V.1 & Excel 365) ====================
  if (fn === "PMT") {
    const rate = num(0);
    const nper = num(1);
    const pv = num(2);
    const fv = num(3, 0);
    const type = num(4, 0);
    if (nper <= 0) return "#NUM!";
    if (rate === 0) return -(pv + fv) / nper;
    const f = Math.pow(1 + rate, nper);
    return (-(pv * f + fv) * rate) / ((1 + rate * type) * (f - 1));
  }
  if (fn === "FV") {
    const rate = num(0);
    const nper = num(1);
    const pmt = num(2);
    const pv = num(3, 0);
    const type = num(4, 0);
    if (rate === 0) return -(pv + pmt * nper);
    const factor = Math.pow(1 + rate, nper);
    return -(pv * factor + pmt * (1 + rate * type) * ((factor - 1) / rate));
  }
  if (fn === "PV") {
    const rate = num(0);
    const nper = num(1);
    const pmt = num(2);
    const fv = num(3, 0);
    const type = num(4, 0);
    if (rate === 0) return -(pmt * nper + fv);
    const f = Math.pow(1 + rate, nper);
    return -(pmt * (1 + rate * type) * ((f - 1) / rate) + fv) / f;
  }
  if (fn === "IPMT") {
    const rate = num(0);
    const per = num(1);
    const nper = num(2);
    const pv = num(3);
    const fv = num(4, 0);
    const type = num(5, 0);
    if (per < 1 || per > nper) return "#NUM!";
    const pmtVal = Number(evalFunction("PMT", [String(rate), String(nper), String(pv), String(fv), String(type)], cells, visiting, pos));
    if (per === 1 && type === 1) return 0;
    const bal = Number(evalFunction("FV", [String(rate), String(per - 1), String(pmtVal), String(pv), String(type)], cells, visiting, pos));
    return type === 1 ? (bal - pmtVal) * rate : bal * rate;
  }
  if (fn === "PPMT") {
    const rate = num(0);
    const per = num(1);
    const nper = num(2);
    const pv = num(3);
    const fv = num(4, 0);
    const type = num(5, 0);
    const pmtVal = Number(evalFunction("PMT", [String(rate), String(nper), String(pv), String(fv), String(type)], cells, visiting, pos));
    const ipmtVal = Number(evalFunction("IPMT", args, cells, visiting, pos));
    return Number.isFinite(pmtVal) && Number.isFinite(ipmtVal) ? pmtVal - ipmtVal : "#NUM!";
  }
  if (fn === "ISPMT") {
    const rate = num(0);
    const per = num(1);
    const nper = num(2);
    const pv = num(3);
    if (nper === 0) return "#DIV/0!";
    return pv * rate * (per / nper - 1);
  }
  if (fn === "NPER") {
    const rate = num(0);
    const pmt = num(1);
    const pv = num(2);
    const fv = num(3, 0);
    const type = num(4, 0);
    if (rate === 0) return pmt === 0 ? "#DIV/0!" : -(pv + fv) / pmt;
    const numTerm = pmt * (1 + rate * type) - fv * rate;
    const denTerm = pv * rate + pmt * (1 + rate * type);
    if (numTerm / denTerm <= 0) return "#NUM!";
    return Math.log(numTerm / denTerm) / Math.log(1 + rate);
  }
  if (fn === "RATE") {
    const nper = num(0);
    const pmt = num(1);
    const pv = num(2);
    const fv = num(3, 0);
    const type = num(4, 0);
    let r = num(5, 0.1);
    for (let i = 0; i < 60; i++) {
      const f = Math.pow(1 + r, nper);
      const y = pv * f + pmt * (1 + r * type) * ((f - 1) / r) + fv;
      const dy =
        nper * pv * Math.pow(1 + r, nper - 1) +
        pmt *
          ((type * (f - 1)) / r +
            (1 + r * type) * ((nper * r * Math.pow(1 + r, nper - 1) - (f - 1)) / (r * r)));
      if (!Number.isFinite(dy) || Math.abs(dy) < 1e-12) break;
      const nextR = r - y / dy;
      if (Math.abs(nextR - r) < 1e-7) return nextR;
      r = nextR;
    }
    return Number.isFinite(r) ? r : "#NUM!";
  }
  if (fn === "IRR") {
    const c = collectNumericArgs([args[0] ?? ""], cells, visiting, pos);
    const flows = c.nums;
    if (flows.length < 2) return "#NUM!";
    let r = num(1, 0.1);
    for (let i = 0; i < 60; i++) {
      let npv = 0;
      let dnpv = 0;
      flows.forEach((cf, t) => {
        const denom = Math.pow(1 + r, t);
        npv += cf / denom;
        if (t > 0) dnpv -= (t * cf) / Math.pow(1 + r, t + 1);
      });
      if (Math.abs(dnpv) < 1e-12) break;
      const nextR = r - npv / dnpv;
      if (Math.abs(nextR - r) < 1e-7) return nextR;
      r = nextR;
    }
    return Number.isFinite(r) ? r : "#NUM!";
  }
  if (fn === "MIRR") {
    const c = collectNumericArgs([args[0] ?? ""], cells, visiting, pos);
    const finRate = num(1);
    const reinvRate = num(2);
    const n = c.nums.length;
    if (n < 2) return "#NUM!";
    let posFv = 0;
    let negPv = 0;
    c.nums.forEach((cf, t) => {
      if (cf >= 0) posFv += cf * Math.pow(1 + reinvRate, n - 1 - t);
      else negPv += cf / Math.pow(1 + finRate, t);
    });
    if (negPv === 0) return "#DIV/0!";
    return Math.pow(-posFv / negPv, 1 / (n - 1)) - 1;
  }
  if (fn === "SLN") {
    const life = num(2);
    return life === 0 ? "#DIV/0!" : (num(0) - num(1)) / life;
  }
  if (fn === "SYD") {
    const cost = num(0);
    const salvage = num(1);
    const life = num(2);
    const per = num(3);
    if (life <= 0 || per < 1 || per > life) return "#NUM!";
    return ((cost - salvage) * (life - per + 1) * 2) / (life * (life + 1));
  }
  if (fn === "DB") {
    const cost = num(0);
    const salvage = num(1);
    const life = num(2);
    const period = Math.round(num(3));
    const month = num(4, 12);
    if (cost <= 0 || life <= 0 || period < 1) return "#NUM!";
    const rate = Number((1 - Math.pow(salvage / cost, 1 / life)).toFixed(3));
    let totalDep = (cost * rate * month) / 12;
    if (period === 1) return totalDep;
    let dep = 0;
    for (let p = 2; p <= period; p++) {
      if (p === life + 1) {
        dep = ((cost - totalDep) * rate * (12 - month)) / 12;
      } else {
        dep = (cost - totalDep) * rate;
      }
      totalDep += dep;
    }
    return dep;
  }
  if (fn === "DDB" || fn === "VDB") {
    const cost = num(0);
    const salvage = num(1);
    const life = num(2);
    if (life <= 0 || cost < 0) return "#NUM!";
    if (fn === "DDB") {
      const period = Math.round(num(3));
      const factor = num(4, 2);
      let book = cost;
      let dep = 0;
      for (let p = 1; p <= period; p++) {
        dep = Math.min((book * factor) / life, Math.max(0, book - salvage));
        book -= dep;
      }
      return dep;
    }
    const startP = Math.max(0, num(3));
    const endP = Math.min(life, num(4));
    const factor = num(5, 2);
    let book = cost;
    let sumDep = 0;
    for (let p = 1; p <= Math.ceil(endP); p++) {
      const dep = Math.min((book * factor) / life, Math.max(0, book - salvage));
      book -= dep;
      if (p > startP && p <= endP) sumDep += dep;
    }
    return sumDep;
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

const RAW_FUNCTION_CATALOG: ExcelFuncDoc[] = [
  // Toán học & Lượng giác
  { name: "ABS", category: "math", syntax: "ABS(số)", desc: "Trả về giá trị tuyệt đối của một số", sample: "=ABS(A1)" },
  { name: "ACOS", category: "math", syntax: "ACOS(số)", desc: "Tính arccos (radian) của một số", sample: "=ACOS(0.5)" },
  { name: "ASIN", category: "math", syntax: "ASIN(số)", desc: "Tính arcsin (radian) của một số", sample: "=ASIN(0.5)" },
  { name: "ATAN", category: "math", syntax: "ATAN(số)", desc: "Tính arctan (radian) của một số", sample: "=ATAN(1)" },
  { name: "CEILING", category: "math", syntax: "CEILING(số, bội_số)", desc: "Làm tròn lên đến bội số gần nhất", sample: "=CEILING(A1, 5)" },
  { name: "COS", category: "math", syntax: "COS(góc_rad)", desc: "Tính cosin của góc (radian)", sample: "=COS(RADIANS(60))" },
  { name: "DEGREES", category: "math", syntax: "DEGREES(radian)", desc: "Đổi radian sang độ", sample: "=DEGREES(PI())" },
  { name: "EVEN", category: "math", syntax: "EVEN(số)", desc: "Làm tròn lên số nguyên chẵn gần nhất", sample: "=EVEN(A1)" },
  { name: "EXP", category: "math", syntax: "EXP(số)", desc: "Tính e mũ số đã cho", sample: "=EXP(1)" },
  { name: "FACT", category: "math", syntax: "FACT(số)", desc: "Tính giai thừa n!", sample: "=FACT(5)" },
  { name: "FLOOR", category: "math", syntax: "FLOOR(số, bội_số)", desc: "Làm tròn xuống đến bội số gần nhất", sample: "=FLOOR(A1, 5)" },
  { name: "GCD", category: "math", syntax: "GCD(số1, số2, ...)", desc: "Tìm ước chung lớn nhất", sample: "=GCD(24, 36)" },
  { name: "INT", category: "math", syntax: "INT(số)", desc: "Lấy phần nguyên (làm tròn xuống)", sample: "=INT(A1)" },
  { name: "LCM", category: "math", syntax: "LCM(số1, số2, ...)", desc: "Tìm bội chung nhỏ nhất", sample: "=LCM(6, 8)" },
  { name: "LN", category: "math", syntax: "LN(số)", desc: "Tính logarit tự nhiên cơ số e", sample: "=LN(10)" },
  { name: "LOG", category: "math", syntax: "LOG(số, [cơ_số])", desc: "Tính logarit theo cơ số chỉ định", sample: "=LOG(8, 2)" },
  { name: "LOG10", category: "math", syntax: "LOG10(số)", desc: "Tính logarit cơ số 10", sample: "=LOG10(100)" },
  { name: "MOD", category: "math", syntax: "MOD(số_bị_chia, số_chia)", desc: "Trả về số dư của phép chia", sample: "=MOD(A1, 2)" },
  { name: "MROUND", category: "math", syntax: "MROUND(số, bội_số)", desc: "Làm tròn đến bội số gần nhất", sample: "=MROUND(A1, 10)" },
  { name: "ODD", category: "math", syntax: "ODD(số)", desc: "Làm tròn lên số nguyên lẻ gần nhất", sample: "=ODD(A1)" },
  { name: "PI", category: "math", syntax: "PI()", desc: "Trả về hằng số π (3.14159265...)", sample: "=PI()" },
  { name: "POWER", category: "math", syntax: "POWER(cơ_số, số_mũ)", desc: "Tính lũy thừa", sample: "=POWER(A1, 2)" },
  { name: "PRODUCT", category: "math", syntax: "PRODUCT(A1:A5)", desc: "Nhân tất cả các số trong vùng", sample: "=PRODUCT(A1:A5)" },
  { name: "QUOTIENT", category: "math", syntax: "QUOTIENT(tử, mẫu)", desc: "Lấy phần nguyên của phép chia", sample: "=QUOTIENT(10, 3)" },
  { name: "RADIANS", category: "math", syntax: "RADIANS(độ)", desc: "Đổi độ sang radian", sample: "=RADIANS(180)" },
  { name: "RAND", category: "math", syntax: "RAND()", desc: "Tạo số thực ngẫu nhiên từ 0 đến 1", sample: "=RAND()" },
  { name: "RANDBETWEEN", category: "math", syntax: "RANDBETWEEN(nhỏ_nhất, lớn_nhất)", desc: "Tạo số nguyên ngẫu nhiên trong khoảng", sample: "=RANDBETWEEN(1, 100)" },
  { name: "ROUND", category: "math", syntax: "ROUND(số, chữ_số_thập_phân)", desc: "Làm tròn số đến chữ số thập phân", sample: "=ROUND(AVERAGE(B4:D4), 2)" },
  { name: "ROUNDDOWN", category: "math", syntax: "ROUNDDOWN(số, n)", desc: "Làm tròn xuống tiến về 0", sample: "=ROUNDDOWN(A1, 0)" },
  { name: "ROUNDUP", category: "math", syntax: "ROUNDUP(số, n)", desc: "Làm tròn lên ra xa 0", sample: "=ROUNDUP(A1, 0)" },
  { name: "SIGN", category: "math", syntax: "SIGN(số)", desc: "Trả về dấu của số (1, 0 hoặc -1)", sample: "=SIGN(A1)" },
  { name: "SIN", category: "math", syntax: "SIN(góc_rad)", desc: "Tính sin của góc (radian)", sample: "=SIN(RADIANS(30))" },
  { name: "SQRT", category: "math", syntax: "SQRT(số)", desc: "Tính căn bậc hai", sample: "=SQRT(A1)" },
  { name: "SUBTOTAL", category: "math", syntax: "SUBTOTAL(mã_hàm, vùng)", desc: "Tính tổng hợp (1:AVG, 2:COUNT, 4:MAX, 5:MIN, 9:SUM...)", sample: "=SUBTOTAL(9, B4:B10)" },
  { name: "SUM", category: "math", syntax: "SUM(A1:A10)", desc: "Tính tổng các giá trị số trong vùng", sample: "=SUM(B4:B10)" },
  { name: "SUMIF", category: "math", syntax: 'SUMIF(vùng, điều_kiện, [vùng_tổng])', desc: "Tính tổng các ô thỏa mãn một điều kiện", sample: '=SUMIF(A4:A10, "Toán", B4:B10)' },
  { name: "SUMIFS", category: "math", syntax: 'SUMIFS(vùng_tổng, vùng_đk1, đk1, ...)', desc: "Tính tổng các ô thỏa mãn nhiều điều kiện", sample: '=SUMIFS(C4:C10, A4:A10, "Toán", B4:B10, ">=5")' },
  { name: "SUMPRODUCT", category: "math", syntax: "SUMPRODUCT(vùng1, vùng2)", desc: "Tính tổng các tích tương ứng giữa các mảng", sample: "=SUMPRODUCT(B4:B6, C4:C6)" },
  { name: "SUMSQ", category: "math", syntax: "SUMSQ(số1, số2, ...)", desc: "Tính tổng bình phương các đối số", sample: "=SUMSQ(A1:A5)" },
  { name: "SUMX2MY2", category: "math", syntax: "SUMX2MY2(mảng_x, mảng_y)", desc: "Tính tổng hiệu các bình phương Σ(x² - y²)", sample: "=SUMX2MY2(A1:A4, B1:B4)" },
  { name: "SUMX2PY2", category: "math", syntax: "SUMX2PY2(mảng_x, mảng_y)", desc: "Tính tổng của tổng các bình phương Σ(x² + y²)", sample: "=SUMX2PY2(A1:A4, B1:B4)" },
  { name: "SUMXMY2", category: "math", syntax: "SUMXMY2(mảng_x, mảng_y)", desc: "Tính tổng bình phương các hiệu Σ(x - y)²", sample: "=SUMXMY2(A1:A4, B1:B4)" },
  { name: "TAN", category: "math", syntax: "TAN(góc_rad)", desc: "Tính tang của góc (radian)", sample: "=TAN(RADIANS(45))" },
  { name: "TRUNC", category: "math", syntax: "TRUNC(số, [n])", desc: "Cắt bỏ phần thập phân không làm tròn", sample: "=TRUNC(A1, 2)" },

  // Thống kê
  { name: "AVERAGE", category: "stat", syntax: "AVERAGE(A1:A10)", desc: "Tính trung bình cộng", sample: "=AVERAGE(B4:D4)" },
  { name: "AVERAGEIF", category: "stat", syntax: 'AVERAGEIF(vùng, điều_kiện, [vùng_tb])', desc: "Tính trung bình có một điều kiện", sample: '=AVERAGEIF(B4:B10, ">=5")' },
  { name: "AVERAGEIFS", category: "stat", syntax: 'AVERAGEIFS(vùng_tb, vùng_đk1, đk1, ...)', desc: "Tính trung bình thỏa mãn nhiều điều kiện", sample: '=AVERAGEIFS(C4:C10, A4:A10, "Nam", B4:B10, ">=5")' },
  { name: "CORREL", category: "stat", syntax: "CORREL(mảng1, mảng2)", desc: "Hệ số tương quan Pearson giữa 2 tập dữ liệu", sample: "=CORREL(A1:A10, B1:B10)" },
  { name: "COUNT", category: "stat", syntax: "COUNT(A1:A10)", desc: "Đếm số ô chứa giá trị số", sample: "=COUNT(B4:B10)" },
  { name: "COUNTA", category: "stat", syntax: "COUNTA(A1:A10)", desc: "Đếm số ô không trống", sample: "=COUNTA(A4:A10)" },
  { name: "COUNTBLANK", category: "stat", syntax: "COUNTBLANK(A1:A10)", desc: "Đếm số ô trống trong vùng", sample: "=COUNTBLANK(A4:A10)" },
  { name: "COUNTIF", category: "stat", syntax: 'COUNTIF(vùng, điều_kiện)', desc: "Đếm số ô thỏa mãn một điều kiện", sample: '=COUNTIF(B4:B10, ">=8")' },
  { name: "COUNTIFS", category: "stat", syntax: 'COUNTIFS(vùng_đk1, đk1, ...)', desc: "Đếm số ô thỏa mãn nhiều điều kiện", sample: '=COUNTIFS(A4:A10, "Toán", B4:B10, ">=8")' },
  { name: "LARGE", category: "stat", syntax: "LARGE(vùng, k)", desc: "Tìm giá trị lớn thứ k trong vùng", sample: "=LARGE(B4:B10, 2)" },
  { name: "MAX", category: "stat", syntax: "MAX(A1:A10)", desc: "Tìm giá trị lớn nhất", sample: "=MAX(B4:B10)" },
  { name: "MAXIFS", category: "stat", syntax: 'MAXIFS(vùng_max, vùng_đk1, đk1, ...)', desc: "Tìm giá trị lớn nhất theo nhiều điều kiện", sample: '=MAXIFS(B4:B10, A4:A10, "Toán")' },
  { name: "MEDIAN", category: "stat", syntax: "MEDIAN(A1:A10)", desc: "Tính trung vị của tập số", sample: "=MEDIAN(B4:B10)" },
  { name: "MIN", category: "stat", syntax: "MIN(A1:A10)", desc: "Tìm giá trị nhỏ nhất", sample: "=MIN(B4:B10)" },
  { name: "MINIFS", category: "stat", syntax: 'MINIFS(vùng_min, vùng_đk1, đk1, ...)', desc: "Tìm giá trị nhỏ nhất theo nhiều điều kiện", sample: '=MINIFS(B4:B10, A4:A10, "Toán")' },
  { name: "MODE", category: "stat", syntax: "MODE(A1:A10)", desc: "Tìm giá trị xuất hiện nhiều nhất", sample: "=MODE(B4:B10)" },
  { name: "RANK", category: "stat", syntax: "RANK(số, vùng, [thứ_tự])", desc: "Xếp hạng giá trị trong danh sách", sample: "=RANK(B4, $B$4:$B$10)" },
  { name: "SMALL", category: "stat", syntax: "SMALL(vùng, k)", desc: "Tìm giá trị nhỏ thứ k trong vùng", sample: "=SMALL(B4:B10, 2)" },
  { name: "STDEV", category: "stat", syntax: "STDEV(A1:A10)", desc: "Độ lệch chuẩn mẫu", sample: "=STDEV(B4:B10)" },
  { name: "STDEV.P", category: "stat", syntax: "STDEV.P(A1:A10)", desc: "Độ lệch chuẩn tổng thể", sample: "=STDEV.P(B4:B10)" },
  { name: "STDEV.S", category: "stat", syntax: "STDEV.S(A1:A10)", desc: "Độ lệch chuẩn mẫu", sample: "=STDEV.S(B4:B10)" },
  { name: "VAR.P", category: "stat", syntax: "VAR.P(A1:A10)", desc: "Phương sai tổng thể", sample: "=VAR.P(B4:B10)" },
  { name: "VAR.S", category: "stat", syntax: "VAR.S(A1:A10)", desc: "Phương sai mẫu", sample: "=VAR.S(B4:B10)" },

  // Logic & Thông tin
  { name: "AND", category: "logic", syntax: "AND(đk1, đk2, ...)", desc: "Trả về TRUE nếu tất cả điều kiện đều đúng", sample: "=AND(B4>=5, C4>=5)" },
  { name: "FALSE", category: "logic", syntax: "FALSE()", desc: "Trả về giá trị logic FALSE", sample: "=FALSE()" },
  { name: "FORMULATEXT", category: "logic", syntax: "FORMULATEXT(ô)", desc: "Hiển thị chuỗi công thức của ô", sample: "=FORMULATEXT(D4)" },
  { name: "IF", category: "logic", syntax: 'IF(điều_kiện, nếu_đúng, nếu_sai)', desc: "Kiểm tra điều kiện rẽ nhánh", sample: '=IF(E4>=8, "Giỏi", "Khá")' },
  { name: "IFERROR", category: "logic", syntax: 'IFERROR(biểu_thức, giá_trị_lỗi)', desc: "Bắt lỗi công thức và trả về giá trị thay thế", sample: "=IFERROR(B4/C4, 0)" },
  { name: "IFNA", category: "logic", syntax: 'IFNA(biểu_thức, giá_trị_nếu_NA)', desc: "Bắt lỗi #N/A và trả về giá trị thay thế", sample: '=IFNA(VLOOKUP(A4, $A$4:$C$10, 2), "Không có")' },
  { name: "IFS", category: "logic", syntax: 'IFS(đk1, kq1, đk2, kq2)', desc: "Kiểm tra nhiều điều kiện liên tiếp", sample: '=IFS(E4>=8, "Giỏi", E4>=6.5, "Khá", TRUE, "TB")' },
  { name: "ISBLANK", category: "logic", syntax: "ISBLANK(ô)", desc: "Kiểm tra ô có trống không", sample: "=ISBLANK(A1)" },
  { name: "ISERROR", category: "logic", syntax: "ISERROR(giá_trị)", desc: "Kiểm tra xem có phải lỗi công thức không", sample: "=ISERROR(A1)" },
  { name: "ISEVEN", category: "logic", syntax: "ISEVEN(số)", desc: "Trả về TRUE nếu là số chẵn", sample: "=ISEVEN(A1)" },
  { name: "ISFORMULA", category: "logic", syntax: "ISFORMULA(ô)", desc: "Kiểm tra ô có chứa công thức không", sample: "=ISFORMULA(D4)" },
  { name: "ISLOGICAL", category: "logic", syntax: "ISLOGICAL(giá_trị)", desc: "Kiểm tra xem có phải giá trị logic TRUE/FALSE không", sample: "=ISLOGICAL(A1)" },
  { name: "ISNA", category: "logic", syntax: "ISNA(giá_trị)", desc: "Kiểm tra xem có phải lỗi #N/A không", sample: "=ISNA(A1)" },
  { name: "ISNUMBER", category: "logic", syntax: "ISNUMBER(giá_trị)", desc: "Kiểm tra xem có phải kiểu số không", sample: "=ISNUMBER(A1)" },
  { name: "ISODD", category: "logic", syntax: "ISODD(số)", desc: "Trả về TRUE nếu là số lẻ", sample: "=ISODD(A1)" },
  { name: "ISTEXT", category: "logic", syntax: "ISTEXT(giá_trị)", desc: "Kiểm tra xem có phải kiểu chuỗi không", sample: "=ISTEXT(A1)" },
  { name: "N", category: "logic", syntax: "N(giá_trị)", desc: "Chuyển giá trị sang kiểu số", sample: "=N(A1)" },
  { name: "NA", category: "logic", syntax: "NA()", desc: "Trả về giá trị lỗi #N/A", sample: "=NA()" },
  { name: "NOT", category: "logic", syntax: "NOT(điều_kiện)", desc: "Đảo ngược giá trị logic TRUE/FALSE", sample: "=NOT(A1>5)" },
  { name: "OR", category: "logic", syntax: "OR(đk1, đk2, ...)", desc: "Trả về TRUE nếu ít nhất một điều kiện đúng", sample: "=OR(B4>=8, C4>=8)" },
  { name: "TRUE", category: "logic", syntax: "TRUE()", desc: "Trả về giá trị logic TRUE", sample: "=TRUE()" },
  { name: "XOR", category: "logic", syntax: "XOR(đk1, đk2, ...)", desc: "Trả về TRUE nếu số điều kiện đúng là số lẻ", sample: "=XOR(A1>5, B1>5)" },

  // Văn bản
  { name: "CHAR", category: "text", syntax: "CHAR(mã_số)", desc: "Trả về ký tự ứng với mã ASCII/Unicode", sample: "=CHAR(65)" },
  { name: "CLEAN", category: "text", syntax: "CLEAN(chuỗi)", desc: "Loại bỏ ký tự điều khiển không in được", sample: "=CLEAN(A1)" },
  { name: "CODE", category: "text", syntax: "CODE(ký_tự)", desc: "Trả về mã số của ký tự đầu tiên", sample: '=CODE("A")' },
  { name: "CONCAT", category: "text", syntax: "CONCAT(chuỗi1, chuỗi2, ...)", desc: "Nối nhiều chuỗi hoặc vùng ô lại với nhau", sample: "=CONCAT(A4, B4)" },
  { name: "CONCATENATE", category: "text", syntax: "CONCATENATE(chuỗi1, chuỗi2, ...)", desc: "Nối nhiều chuỗi văn bản thành một chuỗi", sample: '=CONCATENATE(A4, " ", B4)' },
  { name: "DOLLAR", category: "text", syntax: "DOLLAR(số, [thập_phân])", desc: "Định dạng số thành chuỗi tiền tệ $", sample: "=DOLLAR(A1, 2)" },
  { name: "EXACT", category: "text", syntax: "EXACT(chuỗi1, chuỗi2)", desc: "So sánh 2 chuỗi có giống hệt nhau (phân biệt hoa/thường)", sample: "=EXACT(A1, B1)" },
  { name: "FIND", category: "text", syntax: "FIND(từ_tìm, chuỗi, [bắt_đầu])", desc: "Tìm vị trí chuỗi con (phân biệt hoa/thường)", sample: '=FIND("a", A4)' },
  { name: "FIXED", category: "text", syntax: "FIXED(số, [thập_phân])", desc: "Chuyển số sang chuỗi với số chữ số thập phân cố định", sample: "=FIXED(A1, 2)" },
  { name: "LEFT", category: "text", syntax: "LEFT(chuỗi, số_ký_tự)", desc: "Cắt ký tự từ bên trái chuỗi", sample: "=LEFT(A4, 6)" },
  { name: "LEN", category: "text", syntax: "LEN(chuỗi)", desc: "Đếm tổng số ký tự trong chuỗi", sample: "=LEN(A4)" },
  { name: "LOWER", category: "text", syntax: "LOWER(chuỗi)", desc: "Chuyển toàn bộ sang chữ thường", sample: "=LOWER(A4)" },
  { name: "MID", category: "text", syntax: "MID(chuỗi, bắt_đầu, số_ký_tự)", desc: "Cắt chuỗi con từ vị trí chỉ định", sample: "=MID(A4, 2, 5)" },
  { name: "PROPER", category: "text", syntax: "PROPER(chuỗi)", desc: "Viết Hoa Chữ Cái Đầu Mỗi Từ", sample: "=PROPER(A4)" },
  { name: "REPLACE", category: "text", syntax: "REPLACE(chuỗi_gốc, bắt_đầu, số_kt, chuỗi_mới)", desc: "Thay thế một đoạn ký tự theo vị trí", sample: '=REPLACE(A4, 1, 3, "VN")' },
  { name: "REPT", category: "text", syntax: "REPT(chuỗi, số_lần)", desc: "Lặp lại chuỗi ký tự nhiều lần", sample: '=REPT("★", 5)' },
  { name: "RIGHT", category: "text", syntax: "RIGHT(chuỗi, số_ký_tự)", desc: "Cắt ký tự từ bên phải chuỗi", sample: "=RIGHT(A4, 4)" },
  { name: "SEARCH", category: "text", syntax: "SEARCH(từ_tìm, chuỗi, [bắt_đầu])", desc: "Tìm vị trí chuỗi con (không phân biệt hoa/thường)", sample: '=SEARCH("toán", A4)' },
  { name: "SUBSTITUTE", category: "text", syntax: 'SUBSTITUTE(chuỗi, cũ, mới, [lần_thứ])', desc: "Thay thế chuỗi văn bản cũ bằng chuỗi mới", sample: '=SUBSTITUTE(A4, "cũ", "mới")' },
  { name: "TEXT", category: "text", syntax: 'TEXT(giá_trị, định_dạng)', desc: "Chuyển số thành văn bản theo mẫu định dạng", sample: '=TEXT(A1, "#,##0.00")' },
  { name: "TEXTJOIN", category: "text", syntax: 'TEXTJOIN(dấu_nối, bỏ_trống, vùng)', desc: "Nối nhiều ô với ký tự ngăn cách", sample: '=TEXTJOIN(", ", TRUE, A4:A8)' },
  { name: "TRIM", category: "text", syntax: "TRIM(chuỗi)", desc: "Xóa khoảng trắng thừa trong chuỗi", sample: "=TRIM(A4)" },
  { name: "UPPER", category: "text", syntax: "UPPER(chuỗi)", desc: "Chuyển sang CHỮ IN HOA", sample: "=UPPER(A4)" },
  { name: "VALUE", category: "text", syntax: "VALUE(chuỗi_số)", desc: "Chuyển chuỗi số thành giá trị số", sample: '=VALUE("1234.5")' },

  // Tra cứu & Tham chiếu
  { name: "CHOOSE", category: "lookup", syntax: "CHOOSE(chỉ_số, gt1, gt2, ...)", desc: "Chọn giá trị theo thứ tự chỉ số", sample: '=CHOOSE(2, "Tốt", "Khá", "TB")' },
  { name: "COLUMN", category: "lookup", syntax: "COLUMN([ô])", desc: "Trả về số thứ tự cột của ô", sample: "=COLUMN(B4)" },
  { name: "COLUMNS", category: "lookup", syntax: "COLUMNS(vùng)", desc: "Đếm số cột trong vùng tham chiếu", sample: "=COLUMNS(A1:E5)" },
  { name: "HLOOKUP", category: "lookup", syntax: "HLOOKUP(giá_trị, bảng, hàng_trả_về)", desc: "Tra cứu ngang theo hàng đầu tiên của bảng", sample: "=HLOOKUP(A1, $A$1:$F$5, 2)" },
  { name: "HYPERLINK", category: "lookup", syntax: 'HYPERLINK(đường_dẫn, [nhãn])', desc: "Tạo nhãn liên kết web", sample: '=HYPERLINK("https://lms.d10hub.io.vn", "Điểm 10+")' },
  { name: "INDEX", category: "lookup", syntax: "INDEX(vùng, hàng, cột)", desc: "Lấy giá trị tại vị trí (hàng, cột) trong bảng", sample: "=INDEX(A4:D10, 2, 3)" },
  { name: "LOOKUP", category: "lookup", syntax: "LOOKUP(giá_trị, vùng_tìm, [vùng_kết_quả])", desc: "Tra cứu giá trị trong một hàng hoặc một cột", sample: "=LOOKUP(A4, A1:A10, B1:B10)" },
  { name: "MATCH", category: "lookup", syntax: "MATCH(giá_trị, vùng)", desc: "Tìm vị trí xuất hiện của giá trị trong danh sách", sample: '=MATCH("Toán", A4:A10)' },
  { name: "ROW", category: "lookup", syntax: "ROW([ô])", desc: "Trả về số thứ tự hàng của ô", sample: "=ROW(B4)" },
  { name: "ROWS", category: "lookup", syntax: "ROWS(vùng)", desc: "Đếm số hàng trong vùng tham chiếu", sample: "=ROWS(A1:E10)" },
  { name: "VLOOKUP", category: "lookup", syntax: "VLOOKUP(giá_trị, bảng, cột_trả_về)", desc: "Tra cứu dọc theo cột đầu tiên của bảng", sample: "=VLOOKUP(A4, $A$4:$D$10, 3)" },
  { name: "XLOOKUP", category: "lookup", syntax: 'XLOOKUP(giá_trị, cột_tìm, cột_trả, [nếu_ko_thấy])', desc: "Tra cứu hiện đại Excel 365 theo mọi chiều", sample: '=XLOOKUP(A4, $A$4:$A$10, $D$4:$D$10, "Không có")' },

  // Ngày & Giờ
  { name: "DATE", category: "date", syntax: "DATE(năm, tháng, ngày)", desc: "Tạo ngày tháng từ năm, tháng, ngày", sample: "=DATE(2026, 12, 22)" },
  { name: "DATEVALUE", category: "date", syntax: 'DATEVALUE("yyyy-mm-dd")', desc: "Đổi chuỗi ngày tháng sang số thứ tự ngày Excel", sample: '=DATEVALUE("2026-12-22")' },
  { name: "DAY", category: "date", syntax: "DAY(ngày)", desc: "Lấy giá trị ngày trong tháng (1-31)", sample: '=DAY("2026-12-22")' },
  { name: "DAYS", category: "date", syntax: "DAYS(ngày_cuối, ngày_đầu)", desc: "Tính số ngày giữa 2 mốc thời gian", sample: '=DAYS("2026-12-31", "2026-01-01")' },
  { name: "HOUR", category: "date", syntax: "HOUR(giờ)", desc: "Lấy giá trị giờ (0-23)", sample: '=HOUR("14:30:00")' },
  { name: "MINUTE", category: "date", syntax: "MINUTE(giờ)", desc: "Lấy giá trị phút (0-59)", sample: '=MINUTE("14:30:00")' },
  { name: "MONTH", category: "date", syntax: "MONTH(ngày)", desc: "Lấy giá trị tháng (1-12)", sample: '=MONTH("2026-12-22")' },
  { name: "NOW", category: "date", syntax: "NOW()", desc: "Trả về ngày và giờ hiện tại", sample: "=NOW()" },
  { name: "SECOND", category: "date", syntax: "SECOND(giờ)", desc: "Lấy giá trị giây (0-59)", sample: '=SECOND("14:30:45")' },
  { name: "TIME", category: "date", syntax: "TIME(giờ, phút, giây)", desc: "Tạo giá trị giờ:phút:giây", sample: "=TIME(14, 30, 0)" },
  { name: "TODAY", category: "date", syntax: "TODAY()", desc: "Trả về ngày hôm nay", sample: "=TODAY()" },
  { name: "WEEKDAY", category: "date", syntax: "WEEKDAY(ngày, [kiểu_trả_về])", desc: "Trả về thứ trong tuần (1=CN..7=T7 hoặc kiểu 2: 1=T2..7=CN)", sample: '=WEEKDAY("2026-12-22", 2)' },
  { name: "YEAR", category: "date", syntax: "YEAR(ngày)", desc: "Lấy giá trị năm", sample: '=YEAR("2026-12-22")' },

  // Tài chính (đủ 16 hàm tài liệu ĐHCN + Excel 365)
  { name: "DB", category: "finance", syntax: "DB(nguyên_giá, còn_lại, đời_sống, kỳ, [tháng])", desc: "Khấu hao tài sản giảm dần cố định", sample: "=DB(10000000, 1000000, 5, 1)" },
  { name: "DDB", category: "finance", syntax: "DDB(nguyên_giá, còn_lại, đời_sống, kỳ, [hệ_số])", desc: "Khấu hao giảm dần gấp đôi", sample: "=DDB(10000000, 1000000, 5, 1, 2)" },
  { name: "EFFECT", category: "finance", syntax: "EFFECT(lãi_danh_nghĩa, số_kỳ_năm)", desc: "Tính lãi suất thực năm", sample: "=EFFECT(0.12, 12)" },
  { name: "FV", category: "finance", syntax: "FV(lãi_suất, số_kỳ, tiền_góp, [gốc], [kiểu])", desc: "Tính giá trị tương lai khoản đầu tư", sample: "=FV(0.06/12, 60, -2000000, 0)" },
  { name: "IPMT", category: "finance", syntax: "IPMT(lãi_suất, kỳ, tổng_kỳ, vốn_vay)", desc: "Tính tiền lãi phải trả trong một kỳ cụ thể", sample: "=IPMT(0.01, 1, 12, 10000000)" },
  { name: "IRR", category: "finance", syntax: "IRR(vùng_dòng_tiền, [ước_tính])", desc: "Tỷ suất hoàn vốn nội bộ (IRR)", sample: "=IRR(B4:B8)" },
  { name: "ISPMT", category: "finance", syntax: "ISPMT(lãi_suất, kỳ, tổng_kỳ, vốn_vay)", desc: "Tính lãi suất phải trả đều theo kỳ", sample: "=ISPMT(0.01, 1, 12, 10000000)" },
  { name: "MIRR", category: "finance", syntax: "MIRR(vùng_dòng_tiền, lãi_vay, lãi_tái_đầu_tư)", desc: "Tỷ suất sinh lời nội bộ có điều chỉnh (MIRR)", sample: "=MIRR(B4:B8, 0.1, 0.12)" },
  { name: "NOMINAL", category: "finance", syntax: "NOMINAL(lãi_thực, số_kỳ_năm)", desc: "Tính lãi suất danh nghĩa hàng năm", sample: "=NOMINAL(0.1268, 12)" },
  { name: "NPER", category: "finance", syntax: "NPER(lãi_suất, tiền_kỳ, vốn_vay, [fv], [kiểu])", desc: "Tính tổng số kỳ hạn thanh toán", sample: "=NPER(0.01, -1000000, 10000000)" },
  { name: "NPV", category: "finance", syntax: "NPV(lãi_chiết_khấu, dòng_tiền)", desc: "Tính giá trị hiện tại ròng (NPV)", sample: "=NPV(0.1, B4:B8)" },
  { name: "PMT", category: "finance", syntax: "PMT(lãi_suất_kỳ, số_kỳ, tiền_vay, [fv], [kiểu])", desc: "Tính tiền trả góp đều mỗi kỳ", sample: "=PMT(0.01, 12, 10000000)" },
  { name: "PPMT", category: "finance", syntax: "PPMT(lãi_suất, kỳ, tổng_kỳ, vốn_vay)", desc: "Tính tiền gốc phải trả trong một kỳ cụ thể", sample: "=PPMT(0.01, 1, 12, 10000000)" },
  { name: "PV", category: "finance", syntax: "PV(lãi_suất, số_kỳ, tiền_kỳ, [fv], [kiểu])", desc: "Tính giá trị hiện tại dòng tiền", sample: "=PV(0.08, 5, -10000000)" },
  { name: "RATE", category: "finance", syntax: "RATE(số_kỳ, tiền_kỳ, vốn_vay, [fv], [kiểu])", desc: "Tính lãi suất định kỳ của khoản vay", sample: "=RATE(12, -900000, 10000000)" },
  { name: "SLN", category: "finance", syntax: "SLN(nguyên_giá, còn_lại, đời_sống)", desc: "Khấu hao đường thẳng đều mỗi kỳ", sample: "=SLN(10000000, 1000000, 5)" },
  { name: "SYD", category: "finance", syntax: "SYD(nguyên_giá, còn_lại, đời_sống, kỳ)", desc: "Khấu hao theo phương pháp tổng số năm", sample: "=SYD(10000000, 1000000, 5, 1)" },
  { name: "VDB", category: "finance", syntax: "VDB(nguyên_giá, còn_lại, đời_sống, kỳ_đầu, kỳ_cuối)", desc: "Tổng khấu hao trong nhiều kỳ liên tiếp", sample: "=VDB(10000000, 1000000, 5, 0, 2)" },
];

export const EXCEL_FUNCTION_CATALOG: ExcelFuncDoc[] = [
  ...RAW_FUNCTION_CATALOG,
].sort((a, b) => a.name.localeCompare(b.name));
