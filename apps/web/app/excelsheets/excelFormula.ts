import {
  EXCEL_COLS,
  cellKey,
  type CellStyle,
  type SheetCell,
} from "./excelTypes";

function parseRef(ref: string): { r: number; c: number } | null {
  const m = ref.trim().toUpperCase().match(/^([A-Z])(\d+)$/);
  if (!m) return null;
  const c = EXCEL_COLS.indexOf(m[1]!);
  const r = Number.parseInt(m[2]!, 10) - 1;
  if (c < 0 || r < 0) return null;
  return { r, c };
}

/** Đánh giá giá trị công thức của 1 ô (an toàn không dùng eval). */
export function evaluateCell(
  raw: string,
  cells: Record<string, SheetCell>,
  depth = 0
): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("=") || depth > 8) return raw;
  const expr = trimmed.slice(1).trim();

  const getNum = (r: number, c: number): number => {
    const cell = cells[cellKey(r, c)];
    if (!cell || !cell.raw.trim()) return 0;
    const ev = evaluateCell(cell.raw, cells, depth + 1);
    const n = Number.parseFloat(ev.replace(/,/g, ""));
    return Number.isFinite(n) ? n : 0;
  };

  // Hàm vùng: SUM, AVERAGE, AVG, MIN, MAX, COUNT
  const fnMatch = expr.match(
    /^(SUM|AVERAGE|AVG|MIN|MAX|COUNT)\s*\(\s*([A-Za-z]\d+)\s*:\s*([A-Za-z]\d+)\s*\)$/i
  );
  if (fnMatch) {
    const fn = fnMatch[1]!.toUpperCase();
    const s = parseRef(fnMatch[2]!);
    const e = parseRef(fnMatch[3]!);
    if (!s || !e) return "#REF!";
    const nums: number[] = [];
    for (let r = Math.min(s.r, e.r); r <= Math.max(s.r, e.r); r++) {
      for (let c = Math.min(s.c, e.c); c <= Math.max(s.c, e.c); c++) {
        const cell = cells[cellKey(r, c)];
        if (cell && cell.raw.trim() !== "") {
          nums.push(getNum(r, c));
        }
      }
    }
    if (nums.length === 0) return "0";
    if (fn === "SUM") return String(Number(nums.reduce((a, b) => a + b, 0).toFixed(6)));
    if (fn === "AVERAGE" || fn === "AVG")
      return String(Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(6)));
    if (fn === "MIN") return String(Math.min(...nums));
    if (fn === "MAX") return String(Math.max(...nums));
    if (fn === "COUNT") return String(nums.length);
  }

  // Hàm IF đơn giản: =IF(A1>=5,"Đạt","Chưa đạt")
  const ifMatch = expr.match(
    /^IF\s*\(\s*([A-Za-z]\d+)\s*(>=|<=|=|>|<)\s*(-?\d+(?:\.\d+)?)\s*,\s*"([^"]*)"\s*,\s*"([^"]*)"\s*\)$/i
  );
  if (ifMatch) {
    const ref = parseRef(ifMatch[1]!);
    if (!ref) return "#REF!";
    const lhs = getNum(ref.r, ref.c);
    const op = ifMatch[2]!;
    const rhs = Number.parseFloat(ifMatch[3]!);
    const ok =
      op === ">="
        ? lhs >= rhs
        : op === "<="
          ? lhs <= rhs
          : op === ">"
            ? lhs > rhs
            : op === "<"
              ? lhs < rhs
              : lhs === rhs;
    return ok ? ifMatch[4]! : ifMatch[5]!;
  }

  // Biểu thức số học: =A1+B1, =(A1+B1)/2, =B4*C4
  const replaced = expr.replace(/\b([A-Za-z]\d+)\b/g, (m) => {
    const coords = parseRef(m);
    if (!coords) return "0";
    return String(getNum(coords.r, coords.c));
  });

  if (!/^[0-9+\-*/().\s]+$/.test(replaced)) return "#NAME?";
  const tokens = replaced.match(/\d+(?:\.\d+)?|[+\-*/()]/g);
  if (!tokens) return "#VALUE!";
  let idx = 0;

  const parseExpr = (): number => {
    let left = parseTerm();
    while (tokens[idx] === "+" || tokens[idx] === "-") {
      const op = tokens[idx++];
      const right = parseTerm();
      left = op === "+" ? left + right : left - right;
    }
    return left;
  };
  const parseTerm = (): number => {
    let left = parseFactor();
    while (tokens[idx] === "*" || tokens[idx] === "/") {
      const op = tokens[idx++];
      const right = parseFactor();
      left = op === "*" ? left * right : right === 0 ? NaN : left / right;
    }
    return left;
  };
  const parseFactor = (): number => {
    if (tokens[idx] === "(") {
      idx++;
      const v = parseExpr();
      if (tokens[idx] === ")") idx++;
      return v;
    }
    if (tokens[idx] === "-") {
      idx++;
      return -parseFactor();
    }
    return Number.parseFloat(tokens[idx++] ?? "0");
  };

  const val = parseExpr();
  if (Number.isNaN(val)) return "#DIV/0!";
  return Number.isFinite(val) ? String(Number(val.toFixed(6))) : "#ERR!";
}

/** Định dạng giá trị hiển thị theo CellStyle (Tiền tệ VNĐ, Phần trăm, Số thập phân). */
export function formatCellValue(value: string, style?: CellStyle): string {
  if (!value || value.startsWith("#")) return value;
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
