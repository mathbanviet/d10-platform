import { AngleMode, evaluateExpression, formatDecimal } from "./mathEngine";
import { findAllRootsAberth, parsePolyCoeff } from "./polyCasEngine";
import { computeSymbolicDerivative } from "./symbolicDeriv";

export type SurveyFamily = "CUBIC" | "RAT11" | "RAT21" | "GENERAL";

export interface VariationNode {
  xLabel: string;
  kind: "END_LEFT" | "END_RIGHT" | "ZERO" | "ASYMPTOTE" | "BOUNDARY";
  yLabel?: string; // Dùng cho điểm xác định (cực trị / mút)
  yLeftLabel?: string; // Giới hạn trái tại tiệm cận đứng (x -> x0-)
  yRightLabel?: string; // Giới hạn phải tại tiệm cận đứng (x -> x0+)
  yLevel?: "TOP" | "MID" | "BOT";
  yLeftLevel?: "TOP" | "BOT";
  yRightLevel?: "TOP" | "BOT";
  tag?: string; // VD: "CĐ", "CT"
}

export interface VariationInterval {
  sign: "+" | "-" | "UNDEF";
}

export interface VariationTableData {
  nodes: VariationNode[];
  intervals: VariationInterval[];
}

export interface AsymptoteInfo {
  vertical: number[];
  horizontal: Array<{ y: number; label: string }>;
  oblique: Array<{ m: number; n: number; label: string }>;
}

export interface PlotPoint {
  x: number;
  y: number;
  label: string;
  kind: "EXTREMUM" | "SYMMETRY" | "INTERCEPT";
}

export interface SurveyResult {
  ok: boolean;
  error?: string;
  titleFormula: string;
  domainText: string;
  derivativeText: string;
  criticalPointsText: string;
  monotonicityLines: string[];
  extremaLines: string[];
  limitsAndAsymptotesLines: string[];
  graphNotesLines: string[];
  table: VariationTableData;
  asymptotes: AsymptoteInfo;
  specialPoints: PlotPoint[];
  evalFn: (x: number) => number;
  suggestedRange: { xMin: number; xMax: number; yMin: number; yMax: number };
  criticalXs: number[];
}

export interface SegmentExtremaResult {
  ok: boolean;
  text: string;
}

// ==================== ĐỊNH DẠNG PHÂN SỐ & CĂN THỨC ĐẸP CHUẨN SGK ====================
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

function approxFrac(x: number, maxDen = 64, tol = 1e-8): { p: number; q: number } | null {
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

export function fmtExactVal(x: number): string {
  if (!Number.isFinite(x)) return "ERR";
  if (Math.abs(x) < 1e-10) return "0";
  const f = approxFrac(x, 64, 1e-8);
  if (f) {
    if (f.q === 1) return String(f.p);
    return `${f.p}/${f.q}`;
  }
  return formatDecimal(x);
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

// Giải chính xác phương trình bậc 2 ax^2 + bx + c = 0 (xuất căn thức gọn như (1 − √5)/2)
function solveQuadRealExact(a: number, b: number, c: number): Array<{ val: number; label: string }> {
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) return [];
    const r = -c / b;
    return [{ val: r, label: fmtExactVal(r) }];
  }
  const disc = b * b - 4 * a * c;
  if (disc < -1e-10) return [];
  if (Math.abs(disc) <= 1e-10) {
    const r = -b / (2 * a);
    return [{ val: r, label: fmtExactVal(r) }];
  }
  const sd = Math.sqrt(disc);
  const r1 = (-b - sd) / (2 * a);
  const r2 = (-b + sd) / (2 * a);
  const lo = Math.min(r1, r2);
  const hi = Math.max(r1, r2);

  // Thử xuất dạng căn thức chính xác nếu a, b, c là số nguyên vừa phải
  if (Number.isInteger(a) && Number.isInteger(b) && Number.isInteger(c)) {
    let aa = a, bb = b, cc = c;
    if (aa < 0) {
      aa = -aa; bb = -bb; cc = -cc;
    }
    const dInt = bb * bb - 4 * aa * cc;
    const { out, rad } = simplifySqrtInt(dInt);
    if (rad === 1) {
      return [
        { val: lo, label: fmtExactVal(lo) },
        { val: hi, label: fmtExactVal(hi) },
      ];
    }
    const twoA = 2 * aa;
    const g = gcdInt(gcdInt(Math.abs(bb), out), twoA);
    const nb = -bb / g;
    const no = out / g;
    const nd = twoA / g;
    const radPart = `${no === 1 ? "" : no}√${rad}`;
    const makeLbl = (signChar: "−" | "+") => {
      if (nb === 0) {
        const s = signChar === "−" ? "-" : "";
        return nd === 1 ? `${s}${radPart}` : `${s}${radPart}/${nd}`;
      }
      return nd === 1 ? `${nb} ${signChar} ${radPart}` : `(${nb} ${signChar} ${radPart})/${nd}`;
    };
    return [
      { val: lo, label: makeLbl("−") },
      { val: hi, label: makeLbl("+") },
    ];
  }

  return [
    { val: lo, label: fmtExactVal(lo) },
    { val: hi, label: fmtExactVal(hi) },
  ];
}

function fmtLinear(m: number, n: number): string {
  const parts: string[] = [];
  if (Math.abs(m) > 1e-12) {
    if (Math.abs(m - 1) < 1e-12) parts.push("x");
    else if (Math.abs(m + 1) < 1e-12) parts.push("−x");
    else parts.push(`${fmtExactVal(m)}x`);
  }
  if (Math.abs(n) > 1e-12) {
    const absN = fmtExactVal(Math.abs(n));
    if (parts.length === 0) parts.push(n < 0 ? `−${absN}` : absN);
    else parts.push(n < 0 ? ` − ${absN}` : ` + ${absN}`);
  }
  return parts.join("") || "0";
}

function fmtQuad(a: number, b: number, c: number): string {
  const parts: string[] = [];
  if (Math.abs(a) > 1e-12) {
    if (Math.abs(a - 1) < 1e-12) parts.push("x²");
    else if (Math.abs(a + 1) < 1e-12) parts.push("−x²");
    else parts.push(`${fmtExactVal(a)}x²`);
  }
  if (Math.abs(b) > 1e-12) {
    const absB = Math.abs(b);
    const bTxt = Math.abs(absB - 1) < 1e-12 ? "x" : `${fmtExactVal(absB)}x`;
    if (parts.length === 0) parts.push(b < 0 ? `−${bTxt}` : bTxt);
    else parts.push(b < 0 ? ` − ${bTxt}` : ` + ${bTxt}`);
  }
  if (Math.abs(c) > 1e-12) {
    const absC = fmtExactVal(Math.abs(c));
    if (parts.length === 0) parts.push(c < 0 ? `−${absC}` : absC);
    else parts.push(c < 0 ? ` − ${absC}` : ` + ${absC}`);
  }
  return parts.join("") || "0";
}

function fmtCubic(a: number, b: number, c: number, d: number): string {
  const parts: string[] = [];
  if (Math.abs(a) > 1e-12) {
    if (Math.abs(a - 1) < 1e-12) parts.push("x³");
    else if (Math.abs(a + 1) < 1e-12) parts.push("−x³");
    else parts.push(`${fmtExactVal(a)}x³`);
  }
  const rest = fmtQuad(b, c, d);
  if (rest !== "0") {
    if (parts.length === 0) return rest;
    if (rest.startsWith("−")) parts.push(` − ${rest.slice(1)}`);
    else parts.push(` + ${rest}`);
  }
  return parts.join("") || "0";
}

// ==================== 1. HÀM ĐA THỨC BẬC BA (BÀI 4 MỤC 2 - TR. 27–28) ====================
export function surveyCubic(rawA: string, rawB: string, rawC: string, rawD: string): SurveyResult {
  const a = parsePolyCoeff(rawA);
  const b = parsePolyCoeff(rawB);
  const c = parsePolyCoeff(rawC);
  const d = parsePolyCoeff(rawD);

  if (Math.abs(a) < 1e-12) {
    return {
      ok: false,
      error: "Hàm bậc ba yêu cầu hệ số a ≠ 0.",
      titleFormula: "",
      domainText: "",
      derivativeText: "",
      criticalPointsText: "",
      monotonicityLines: [],
      extremaLines: [],
      limitsAndAsymptotesLines: [],
      graphNotesLines: [],
      table: { nodes: [], intervals: [] },
      asymptotes: { vertical: [], horizontal: [], oblique: [] },
      specialPoints: [],
      evalFn: () => 0,
      suggestedRange: { xMin: -5, xMax: 5, yMin: -5, yMax: 5 },
      criticalXs: [],
    };
  }

  const evalFn = (x: number) => ((a * x + b) * x + c) * x + d;
  const titleFormula = `y = ${fmtCubic(a, b, c, d)}`;
  const derivText = `y' = ${fmtQuad(3 * a, 2 * b, c)}`;
  const xI = -b / (3 * a);
  const yI = evalFn(xI);

  const crits = solveQuadRealExact(3 * a, 2 * b, c);
  const limNeg = a > 0 ? "−∞" : "+∞";
  const limPos = a > 0 ? "+∞" : "−∞";

  const specialPoints: PlotPoint[] = [
    { x: xI, y: yI, label: `I(${fmtExactVal(xI)}; ${fmtExactVal(yI)})`, kind: "SYMMETRY" },
    { x: 0, y: d, label: `(0; ${fmtExactVal(d)})`, kind: "INTERCEPT" },
  ];

  // Tìm giao điểm trục hoành Ox
  const rawRoots = findAllRootsAberth([a, b, c, d]).filter((r) => Math.abs(r.im) < 1e-7);
  const oxRoots: number[] = [];
  for (const r of rawRoots) {
    if (!oxRoots.some((u) => Math.abs(u - r.re) < 1e-5)) oxRoots.push(r.re);
  }
  oxRoots.sort((u, v) => u - v);
  for (const rx of oxRoots) {
    if (Math.abs(rx) > 1e-6) {
      specialPoints.push({ x: rx, y: 0, label: `(${fmtExactVal(rx)}; 0)`, kind: "INTERCEPT" });
    }
  }

  let criticalPointsText = "";
  const monotonicityLines: string[] = [];
  const extremaLines: string[] = [];
  let table: VariationTableData;

  if (crits.length === 2) {
    const c1 = crits[0]!;
    const c2 = crits[1]!;
    const y1 = evalFn(c1.val);
    const y2 = evalFn(c2.val);
    criticalPointsText = `y' = 0 ⇔ x = ${c1.label} hoặc x = ${c2.label}.`;

    if (a > 0) {
      monotonicityLines.push(
        `• Trên các khoảng (−∞; ${c1.label}) và (${c2.label}; +∞), y' > 0 nên hàm số đồng biến trên mỗi khoảng đó.`,
        `• Trên khoảng (${c1.label}; ${c2.label}), y' < 0 nên hàm số nghịch biến.`
      );
      extremaLines.push(
        `• Hàm số đạt cực đại tại x = ${c1.label}, giá trị cực đại y_CĐ = ${fmtExactVal(y1)}.`,
        `• Hàm số đạt cực tiểu tại x = ${c2.label}, giá trị cực tiểu y_CT = ${fmtExactVal(y2)}.`
      );
      specialPoints.push(
        { x: c1.val, y: y1, label: `CĐ(${c1.label}; ${fmtExactVal(y1)})`, kind: "EXTREMUM" },
        { x: c2.val, y: y2, label: `CT(${c2.label}; ${fmtExactVal(y2)})`, kind: "EXTREMUM" }
      );
      table = {
        nodes: [
          { xLabel: "−∞", kind: "END_LEFT", yLabel: "−∞", yLevel: "BOT" },
          { xLabel: c1.label, kind: "ZERO", yLabel: fmtExactVal(y1), yLevel: "TOP", tag: "CĐ" },
          { xLabel: c2.label, kind: "ZERO", yLabel: fmtExactVal(y2), yLevel: "BOT", tag: "CT" },
          { xLabel: "+∞", kind: "END_RIGHT", yLabel: "+∞", yLevel: "TOP" },
        ],
        intervals: [{ sign: "+" }, { sign: "-" }, { sign: "+" }],
      };
    } else {
      monotonicityLines.push(
        `• Trên khoảng (${c1.label}; ${c2.label}), y' > 0 nên hàm số đồng biến.`,
        `• Trên các khoảng (−∞; ${c1.label}) và (${c2.label}; +∞), y' < 0 nên hàm số nghịch biến trên mỗi khoảng đó.`
      );
      extremaLines.push(
        `• Hàm số đạt cực tiểu tại x = ${c1.label}, giá trị cực tiểu y_CT = ${fmtExactVal(y1)}.`,
        `• Hàm số đạt cực đại tại x = ${c2.label}, giá trị cực đại y_CĐ = ${fmtExactVal(y2)}.`
      );
      specialPoints.push(
        { x: c1.val, y: y1, label: `CT(${c1.label}; ${fmtExactVal(y1)})`, kind: "EXTREMUM" },
        { x: c2.val, y: y2, label: `CĐ(${c2.label}; ${fmtExactVal(y2)})`, kind: "EXTREMUM" }
      );
      table = {
        nodes: [
          { xLabel: "−∞", kind: "END_LEFT", yLabel: "+∞", yLevel: "TOP" },
          { xLabel: c1.label, kind: "ZERO", yLabel: fmtExactVal(y1), yLevel: "BOT", tag: "CT" },
          { xLabel: c2.label, kind: "ZERO", yLabel: fmtExactVal(y2), yLevel: "TOP", tag: "CĐ" },
          { xLabel: "+∞", kind: "END_RIGHT", yLabel: "−∞", yLevel: "BOT" },
        ],
        intervals: [{ sign: "-" }, { sign: "+" }, { sign: "-" }],
      };
    }
  } else {
    const dirWord = a > 0 ? "đồng biến" : "nghịch biến";
    const signSymbol: "+" | "-" = a > 0 ? "+" : "-";
    if (crits.length === 1) {
      const c0 = crits[0]!;
      criticalPointsText = `y' = 0 ⇔ x = ${c0.label} (nghiệm kép, y' không đổi dấu khi qua x = ${c0.label}).`;
    } else {
      criticalPointsText = a > 0 ? "y' > 0 với mọi x ∈ ℝ." : "y' < 0 với mọi x ∈ ℝ.";
    }
    monotonicityLines.push(`• Hàm số ${dirWord} trên khoảng (−∞; +∞).`);
    extremaLines.push("• Hàm số không có cực trị.");
    table = {
      nodes: [
        { xLabel: "−∞", kind: "END_LEFT", yLabel: limNeg, yLevel: a > 0 ? "BOT" : "TOP" },
        { xLabel: "+∞", kind: "END_RIGHT", yLabel: limPos, yLevel: a > 0 ? "TOP" : "BOT" },
      ],
      intervals: [{ sign: signSymbol }],
    };
  }

  const limitsAndAsymptotesLines = [
    `• Giới hạn tại vô cực: lim(x → −∞) y = ${limNeg}  ;  lim(x → +∞) y = ${limPos}.`,
    "• Đồ thị hàm số đa thức bậc ba không có đường tiệm cận.",
  ];

  const graphNotesLines = [
    `• Giao điểm với trục tung Oy: (0; ${fmtExactVal(d)}).`,
    `• Giao điểm với trục hoành Ox: ${oxRoots.map((rx) => `(${fmtExactVal(rx)}; 0)`).join(" ; ")}.`,
    `• Tính đối xứng: Đồ thị hàm số nhận điểm I(${fmtExactVal(xI)}; ${fmtExactVal(yI)}) (với y'' = 0 ⇔ x = −b/(3a)) làm tâm đối xứng.`,
  ];

  // Khung nhìn tự động bao trọn cực trị, tâm đối xứng và giao điểm trục
  const xs = specialPoints.map((p) => p.x);
  const ys = specialPoints.map((p) => p.y);
  const spanX = Math.max(4, (Math.max(...xs) - Math.min(...xs)) * 0.9 + 2);
  const midX = (Math.max(...xs) + Math.min(...xs)) / 2;
  const spanY = Math.max(5, (Math.max(...ys) - Math.min(...ys)) * 0.8 + 2.5);
  const midY = (Math.max(...ys) + Math.min(...ys)) / 2;

  return {
    ok: true,
    titleFormula,
    domainText: "Tập xác định của hàm số là D = ℝ.",
    derivativeText: derivText,
    criticalPointsText,
    monotonicityLines,
    extremaLines,
    limitsAndAsymptotesLines,
    graphNotesLines,
    table,
    asymptotes: { vertical: [], horizontal: [], oblique: [] },
    specialPoints,
    evalFn,
    suggestedRange: {
      xMin: midX - spanX,
      xMax: midX + spanX,
      yMin: midY - spanY,
      yMax: midY + spanY,
    },
    criticalXs: crits.map((k) => k.val),
  };
}

// ==================== 2. PHÂN THỨC (ax+b)/(cx+d) (BÀI 4 MỤC 3a - TR. 28–29) ====================
export function surveyRational11(rawA: string, rawB: string, rawC: string, rawD: string): SurveyResult {
  const a = parsePolyCoeff(rawA);
  const b = parsePolyCoeff(rawB);
  const c = parsePolyCoeff(rawC);
  const d = parsePolyCoeff(rawD);

  if (Math.abs(c) < 1e-12) {
    return {
      ok: false,
      error: "Hàm phân thức (ax + b)/(cx + d) yêu cầu c ≠ 0.",
      titleFormula: "",
      domainText: "",
      derivativeText: "",
      criticalPointsText: "",
      monotonicityLines: [],
      extremaLines: [],
      limitsAndAsymptotesLines: [],
      graphNotesLines: [],
      table: { nodes: [], intervals: [] },
      asymptotes: { vertical: [], horizontal: [], oblique: [] },
      specialPoints: [],
      evalFn: () => 0,
      suggestedRange: { xMin: -6, xMax: 6, yMin: -6, yMax: 6 },
      criticalXs: [],
    };
  }

  const det = a * d - b * c;
  if (Math.abs(det) < 1e-12) {
    return {
      ok: false,
      error: `Vì ad − bc = 0 nên hàm suy biến thành hàm hằng y = ${fmtExactVal(a / c)} (x ≠ ${fmtExactVal(-d / c)}).`,
      titleFormula: "",
      domainText: "",
      derivativeText: "",
      criticalPointsText: "",
      monotonicityLines: [],
      extremaLines: [],
      limitsAndAsymptotesLines: [],
      graphNotesLines: [],
      table: { nodes: [], intervals: [] },
      asymptotes: { vertical: [], horizontal: [], oblique: [] },
      specialPoints: [],
      evalFn: () => 0,
      suggestedRange: { xMin: -6, xMax: 6, yMin: -6, yMax: 6 },
      criticalXs: [],
    };
  }

  const x0 = -d / c;
  const y0 = a / c;
  const x0Str = fmtExactVal(x0);
  const y0Str = fmtExactVal(y0);
  const evalFn = (x: number) => (Math.abs(c * x + d) < 1e-12 ? Number.NaN : (a * x + b) / (c * x + d));

  const titleFormula = `y = (${fmtLinear(a, b)}) / (${fmtLinear(c, d)})`;
  const derivativeText = `y' = ${fmtExactVal(det)} / (${fmtLinear(c, d)})² ${det > 0 ? "> 0" : "< 0"} với mọi x ≠ ${x0Str}.`;

  const isInc = det > 0;
  const signSym: "+" | "-" = isInc ? "+" : "-";
  const limLeft = isInc ? "+∞" : "−∞";
  const limRight = isInc ? "−∞" : "+∞";

  const table: VariationTableData = {
    nodes: [
      { xLabel: "−∞", kind: "END_LEFT", yLabel: y0Str, yLevel: isInc ? "BOT" : "TOP" },
      {
        xLabel: x0Str,
        kind: "ASYMPTOTE",
        yLeftLabel: limLeft,
        yLeftLevel: isInc ? "TOP" : "BOT",
        yRightLabel: limRight,
        yRightLevel: isInc ? "BOT" : "TOP",
      },
      { xLabel: "+∞", kind: "END_RIGHT", yLabel: y0Str, yLevel: isInc ? "TOP" : "BOT" },
    ],
    intervals: [{ sign: signSym }, { sign: signSym }],
  };

  const specialPoints: PlotPoint[] = [
    { x: x0, y: y0, label: `I(${x0Str}; ${y0Str})`, kind: "SYMMETRY" },
  ];
  const graphNotesLines: string[] = [];

  if (Math.abs(d) > 1e-12) {
    const oy = b / d;
    specialPoints.push({ x: 0, y: oy, label: `(0; ${fmtExactVal(oy)})`, kind: "INTERCEPT" });
    graphNotesLines.push(`• Giao điểm với trục tung Oy: (0; ${fmtExactVal(oy)}).`);
  } else {
    graphNotesLines.push("• Đồ thị không cắt trục tung Oy (trục Oy là tiệm cận đứng x = 0).");
  }

  if (Math.abs(a) > 1e-12) {
    const ox = -b / a;
    specialPoints.push({ x: ox, y: 0, label: `(${fmtExactVal(ox)}; 0)`, kind: "INTERCEPT" });
    graphNotesLines.push(`• Giao điểm với trục hoành Ox: (${fmtExactVal(ox)}; 0).`);
  } else {
    graphNotesLines.push("• Đồ thị không cắt trục hoành Ox (trục Ox là tiệm cận ngang y = 0).");
  }

  const axis1 = `y = ${fmtLinear(1, y0 - x0)}`;
  const axis2 = `y = ${fmtLinear(-1, y0 + x0)}`;
  graphNotesLines.push(
    `• Tính đối xứng: Đồ thị nhận giao điểm I(${x0Str}; ${y0Str}) của hai đường tiệm cận làm tâm đối xứng và nhận hai đường phân giác (${axis1} ; ${axis2}) làm các trục đối xứng.`
  );

  return {
    ok: true,
    titleFormula,
    domainText: `Tập xác định của hàm số là D = ℝ \\ {${x0Str}}.`,
    derivativeText,
    criticalPointsText: "Đạo hàm không triệt tiêu trên D.",
    monotonicityLines: [
      `• Hàm số ${isInc ? "đồng biến" : "nghịch biến"} trên từng khoảng (−∞; ${x0Str}) và (${x0Str}; +∞).`,
    ],
    extremaLines: ["• Hàm số không có cực trị."],
    limitsAndAsymptotesLines: [
      `• Giới hạn vô cực: lim(x → ${x0Str}⁻) y = ${limLeft}  ;  lim(x → ${x0Str}⁺) y = ${limRight} ⇒ Tiệm cận đứng: x = ${x0Str}.`,
      `• Giới hạn tại vô cực: lim(x → −∞) y = ${y0Str}  ;  lim(x → +∞) y = ${y0Str} ⇒ Tiệm cận ngang: y = ${y0Str}.`,
    ],
    graphNotesLines,
    table,
    asymptotes: {
      vertical: [x0],
      horizontal: [{ y: y0, label: `y = ${y0Str}` }],
      oblique: [],
    },
    specialPoints,
    evalFn,
    suggestedRange: {
      xMin: x0 - 6,
      xMax: x0 + 6,
      yMin: y0 - 6,
      yMax: y0 + 6,
    },
    criticalXs: [],
  };
}

// ==================== 3. PHÂN THỨC (ax²+bx+c)/(px+q) (BÀI 4 MỤC 3b - TR. 30–32) ====================
export function surveyRational21(
  rawA: string,
  rawB: string,
  rawC: string,
  rawP: string,
  rawQ: string
): SurveyResult {
  const a = parsePolyCoeff(rawA);
  const b = parsePolyCoeff(rawB);
  const c = parsePolyCoeff(rawC);
  const p = parsePolyCoeff(rawP);
  const q = parsePolyCoeff(rawQ);

  if (Math.abs(a) < 1e-12 || Math.abs(p) < 1e-12) {
    return {
      ok: false,
      error: "Hàm phân thức (ax² + bx + c)/(px + q) yêu cầu a ≠ 0 và p ≠ 0.",
      titleFormula: "",
      domainText: "",
      derivativeText: "",
      criticalPointsText: "",
      monotonicityLines: [],
      extremaLines: [],
      limitsAndAsymptotesLines: [],
      graphNotesLines: [],
      table: { nodes: [], intervals: [] },
      asymptotes: { vertical: [], horizontal: [], oblique: [] },
      specialPoints: [],
      evalFn: () => 0,
      suggestedRange: { xMin: -6, xMax: 6, yMin: -6, yMax: 6 },
      criticalXs: [],
    };
  }

  const x0 = -q / p;
  const x0Str = fmtExactVal(x0);
  const m = a / p;
  const n = (b - m * q) / p;
  const k = c - n * q; // Phần dư của phép chia đa thức

  if (Math.abs(k) < 1e-10) {
    return {
      ok: false,
      error: `Đa thức tử chia hết cho mẫu (${fmtLinear(p, q)}), hàm rút gọn thành đường thẳng y = ${fmtLinear(
        m,
        n
      )} (với x ≠ ${x0Str}) nên không có tiệm cận.`,
      titleFormula: "",
      domainText: "",
      derivativeText: "",
      criticalPointsText: "",
      monotonicityLines: [],
      extremaLines: [],
      limitsAndAsymptotesLines: [],
      graphNotesLines: [],
      table: { nodes: [], intervals: [] },
      asymptotes: { vertical: [], horizontal: [], oblique: [] },
      specialPoints: [],
      evalFn: () => 0,
      suggestedRange: { xMin: -6, xMax: 6, yMin: -6, yMax: 6 },
      criticalXs: [],
    };
  }

  const evalFn = (x: number) =>
    Math.abs(p * x + q) < 1e-12 ? Number.NaN : (a * x * x + b * x + c) / (p * x + q);

  const obLabel = `y = ${fmtLinear(m, n)}`;
  const splitForm = `${fmtLinear(m, n)} ${k >= 0 ? "+" : "−"} ${fmtExactVal(Math.abs(k))}/(${fmtLinear(p, q)})`;
  const titleFormula = `y = (${fmtQuad(a, b, c)}) / (${fmtLinear(p, q)}) = ${splitForm}`;

  const dA = a * p;
  const dB = 2 * a * q;
  const dC = b * q - c * p;
  const derivativeText = `y' = (${fmtQuad(dA, dB, dC)}) / (${fmtLinear(p, q)})²`;

  const yI = m * x0 + n;
  const yIStr = fmtExactVal(yI);
  const specialPoints: PlotPoint[] = [
    { x: x0, y: yI, label: `I(${x0Str}; ${yIStr})`, kind: "SYMMETRY" },
  ];

  // Giới hạn tại vô cực và tại tiệm cận đứng x0
  const limNegInf = m > 0 ? "−∞" : "+∞";
  const limPosInf = m > 0 ? "+∞" : "−∞";
  const kpPos = k * p > 0;
  const limLeftX0 = kpPos ? "−∞" : "+∞";
  const limRightX0 = kpPos ? "+∞" : "−∞";

  const crits = solveQuadRealExact(dA, dB, dC);
  let criticalPointsText = "";
  const monotonicityLines: string[] = [];
  const extremaLines: string[] = [];
  let table: VariationTableData;

  if (crits.length === 2) {
    const c1 = crits[0]!;
    const c2 = crits[1]!;
    const y1 = evalFn(c1.val);
    const y2 = evalFn(c2.val);
    criticalPointsText = `y' = 0 ⇔ x = ${c1.label} hoặc x = ${c2.label}.`;

    if (m > 0) {
      monotonicityLines.push(
        `• Trên các khoảng (−∞; ${c1.label}) và (${c2.label}; +∞), y' > 0 nên hàm số đồng biến trên từng khoảng này.`,
        `• Trên các khoảng (${c1.label}; ${x0Str}) và (${x0Str}; ${c2.label}), y' < 0 nên hàm số nghịch biến trên từng khoảng này.`
      );
      extremaLines.push(
        `• Hàm số đạt cực đại tại x = ${c1.label} với y_CĐ = ${fmtExactVal(y1)}.`,
        `• Hàm số đạt cực tiểu tại x = ${c2.label} với y_CT = ${fmtExactVal(y2)}.`
      );
      specialPoints.push(
        { x: c1.val, y: y1, label: `CĐ(${c1.label}; ${fmtExactVal(y1)})`, kind: "EXTREMUM" },
        { x: c2.val, y: y2, label: `CT(${c2.label}; ${fmtExactVal(y2)})`, kind: "EXTREMUM" }
      );
      table = {
        nodes: [
          { xLabel: "−∞", kind: "END_LEFT", yLabel: "−∞", yLevel: "BOT" },
          { xLabel: c1.label, kind: "ZERO", yLabel: fmtExactVal(y1), yLevel: "TOP", tag: "CĐ" },
          {
            xLabel: x0Str,
            kind: "ASYMPTOTE",
            yLeftLabel: "−∞",
            yLeftLevel: "BOT",
            yRightLabel: "+∞",
            yRightLevel: "TOP",
          },
          { xLabel: c2.label, kind: "ZERO", yLabel: fmtExactVal(y2), yLevel: "BOT", tag: "CT" },
          { xLabel: "+∞", kind: "END_RIGHT", yLabel: "+∞", yLevel: "TOP" },
        ],
        intervals: [{ sign: "+" }, { sign: "-" }, { sign: "-" }, { sign: "+" }],
      };
    } else {
      monotonicityLines.push(
        `• Trên các khoảng (${c1.label}; ${x0Str}) và (${x0Str}; ${c2.label}), y' > 0 nên hàm số đồng biến trên từng khoảng này.`,
        `• Trên các khoảng (−∞; ${c1.label}) và (${c2.label}; +∞), y' < 0 nên hàm số nghịch biến trên từng khoảng này.`
      );
      extremaLines.push(
        `• Hàm số đạt cực tiểu tại x = ${c1.label} với y_CT = ${fmtExactVal(y1)}.`,
        `• Hàm số đạt cực đại tại x = ${c2.label} với y_CĐ = ${fmtExactVal(y2)}.`
      );
      specialPoints.push(
        { x: c1.val, y: y1, label: `CT(${c1.label}; ${fmtExactVal(y1)})`, kind: "EXTREMUM" },
        { x: c2.val, y: y2, label: `CĐ(${c2.label}; ${fmtExactVal(y2)})`, kind: "EXTREMUM" }
      );
      table = {
        nodes: [
          { xLabel: "−∞", kind: "END_LEFT", yLabel: "+∞", yLevel: "TOP" },
          { xLabel: c1.label, kind: "ZERO", yLabel: fmtExactVal(y1), yLevel: "BOT", tag: "CT" },
          {
            xLabel: x0Str,
            kind: "ASYMPTOTE",
            yLeftLabel: "+∞",
            yLeftLevel: "TOP",
            yRightLabel: "−∞",
            yRightLevel: "BOT",
          },
          { xLabel: c2.label, kind: "ZERO", yLabel: fmtExactVal(y2), yLevel: "TOP", tag: "CĐ" },
          { xLabel: "+∞", kind: "END_RIGHT", yLabel: "−∞", yLevel: "BOT" },
        ],
        intervals: [{ sign: "-" }, { sign: "+" }, { sign: "+" }, { sign: "-" }],
      };
    }
  } else {
    const isInc = m > 0;
    const signSym: "+" | "-" = isInc ? "+" : "-";
    criticalPointsText = isInc
      ? `y' > 0 với mọi x ≠ ${x0Str}.`
      : `y' < 0 với mọi x ≠ ${x0Str}.`;
    monotonicityLines.push(
      `• Hàm số ${isInc ? "đồng biến" : "nghịch biến"} trên từng khoảng (−∞; ${x0Str}) và (${x0Str}; +∞).`
    );
    extremaLines.push("• Hàm số không có cực trị.");
    table = {
      nodes: [
        { xLabel: "−∞", kind: "END_LEFT", yLabel: limNegInf, yLevel: isInc ? "BOT" : "TOP" },
        {
          xLabel: x0Str,
          kind: "ASYMPTOTE",
          yLeftLabel: limLeftX0,
          yLeftLevel: isInc ? "TOP" : "BOT",
          yRightLabel: limRightX0,
          yRightLevel: isInc ? "BOT" : "TOP",
        },
        { xLabel: "+∞", kind: "END_RIGHT", yLabel: limPosInf, yLevel: isInc ? "TOP" : "BOT" },
      ],
      intervals: [{ sign: signSym }, { sign: signSym }],
    };
  }

  const limitsAndAsymptotesLines = [
    `• Giới hạn tại vô cực: lim(x → −∞) y = ${limNegInf}  ;  lim(x → +∞) y = ${limPosInf}.`,
    `• Tiệm cận đứng: lim(x → ${x0Str}⁻) y = ${limLeftX0} ; lim(x → ${x0Str}⁺) y = ${limRightX0} ⇒ Đường thẳng x = ${x0Str}.`,
    `• Tiệm cận xiên: lim(x → ±∞) [y − (${fmtLinear(m, n)})] = 0 ⇒ Đường thẳng ${obLabel}.`,
  ];

  const graphNotesLines: string[] = [];
  if (Math.abs(q) > 1e-12) {
    const oy = c / q;
    specialPoints.push({ x: 0, y: oy, label: `(0; ${fmtExactVal(oy)})`, kind: "INTERCEPT" });
    graphNotesLines.push(`• Giao điểm với trục tung Oy: (0; ${fmtExactVal(oy)}).`);
  } else {
    graphNotesLines.push("• Đồ thị không cắt trục tung Oy (trục Oy là tiệm cận đứng x = 0).");
  }

  const oxRoots = solveQuadRealExact(a, b, c).filter((r) => Math.abs(r.val - x0) > 1e-7);
  if (oxRoots.length > 0) {
    for (const r of oxRoots) {
      specialPoints.push({ x: r.val, y: 0, label: `(${r.label}; 0)`, kind: "INTERCEPT" });
    }
    graphNotesLines.push(
      `• Giao điểm với trục hoành Ox: ${oxRoots.map((r) => `(${r.label}; 0)`).join(" và ")}.`
    );
  } else {
    graphNotesLines.push("• Đồ thị không cắt trục hoành Ox.");
  }

  graphNotesLines.push(
    `• Tính đối xứng: Đồ thị nhận giao điểm I(${x0Str}; ${yIStr}) của tiệm cận đứng và tiệm cận xiên làm tâm đối xứng, và nhận hai đường phân giác của các góc tạo bởi hai tiệm cận này làm các trục đối xứng.`
  );

  const xs = specialPoints.map((pt) => pt.x);
  const ys = specialPoints.map((pt) => pt.y);
  const spanX = Math.max(5.5, (Math.max(...xs) - Math.min(...xs)) * 0.9 + 3);
  const spanY = Math.max(6, (Math.max(...ys) - Math.min(...ys)) * 0.9 + 3);

  return {
    ok: true,
    titleFormula,
    domainText: `Tập xác định của hàm số là D = ℝ \\ {${x0Str}}.`,
    derivativeText,
    criticalPointsText,
    monotonicityLines,
    extremaLines,
    limitsAndAsymptotesLines,
    graphNotesLines,
    table,
    asymptotes: {
      vertical: [x0],
      horizontal: [],
      oblique: [{ m, n, label: obLabel }],
    },
    specialPoints,
    evalFn,
    suggestedRange: {
      xMin: x0 - spanX,
      xMax: x0 + spanX,
      yMin: yI - spanY,
      yMax: yI + spanY,
    },
    criticalXs: crits.map((k) => k.val),
  };
}

// ==================== 4. HÀM TỔNG QUÁT y = f(x) (BẬC 4, CĂN THỨC, MŨ, LOGA) ====================
export function surveyGeneralFunction(rawExpr: string, angleMode: AngleMode): SurveyResult {
  const expr = rawExpr.trim();
  if (!expr) {
    return {
      ok: false,
      error: "Hãy nhập biểu thức hàm số f(x) (VD: x^4 - 4x^2 + 3 hoặc sqrt(4 - x^2)).",
      titleFormula: "",
      domainText: "",
      derivativeText: "",
      criticalPointsText: "",
      monotonicityLines: [],
      extremaLines: [],
      limitsAndAsymptotesLines: [],
      graphNotesLines: [],
      table: { nodes: [], intervals: [] },
      asymptotes: { vertical: [], horizontal: [], oblique: [] },
      specialPoints: [],
      evalFn: () => Number.NaN,
      suggestedRange: { xMin: -6, xMax: 6, yMin: -6, yMax: 6 },
      criticalXs: [],
    };
  }

  const evalFn = (x: number): number => {
    const r = evaluateExpression(expr, angleMode, { x });
    return r.ok && r.value !== undefined && Number.isFinite(r.value) ? r.value : Number.NaN;
  };

  const derivRes = computeSymbolicDerivative(expr, 1, "x", "", "", angleMode);
  const evalDeriv = (x: number): number => {
    const h = 1e-5;
    const f1 = evalFn(x + h);
    const f2 = evalFn(x - h);
    if (!Number.isFinite(f1) || !Number.isFinite(f2)) return Number.NaN;
    return (f1 - f2) / (2 * h);
  };

  // Quét miền [-10; 10] để tìm tập xác định, tiệm cận đứng và điểm dừng y' = 0
  const N = 400;
  const lo = -10;
  const hi = 10;
  const step = (hi - lo) / N;
  const xs: number[] = [];
  const ys: number[] = [];
  const dys: number[] = [];

  for (let i = 0; i <= N; i++) {
    const x = lo + i * step;
    xs.push(x);
    ys.push(evalFn(x));
    dys.push(evalDeriv(x));
  }

  const validIdx = ys.map((v, i) => (Number.isFinite(v) ? i : -1)).filter((i) => i >= 0);
  if (validIdx.length < 3) {
    return {
      ok: false,
      error: "Không tính được giá trị thực của f(x) trên [−10; 10]. Kiểm tra lại cú pháp hàm.",
      titleFormula: `y = ${expr}`,
      domainText: "",
      derivativeText: "",
      criticalPointsText: "",
      monotonicityLines: [],
      extremaLines: [],
      limitsAndAsymptotesLines: [],
      graphNotesLines: [],
      table: { nodes: [], intervals: [] },
      asymptotes: { vertical: [], horizontal: [], oblique: [] },
      specialPoints: [],
      evalFn,
      suggestedRange: { xMin: -6, xMax: 6, yMin: -6, yMax: 6 },
      criticalXs: [],
    };
  }

  const leftBoundDef = validIdx[0]! > 0;
  const rightBoundDef = validIdx[validIdx.length - 1]! < N;
  const domLeft = leftBoundDef ? xs[validIdx[0]!]! : -Infinity;
  const domRight = rightBoundDef ? xs[validIdx[validIdx.length - 1]!]! : Infinity;

  // Tinh chỉnh biên xác định bằng chia đôi nếu miền bị giới hạn (VD: sqrt(4 - x^2))
  const refineBoundary = (inside: number, outside: number): number => {
    let a = inside, b = outside;
    for (let k = 0; k < 30; k++) {
      const m = (a + b) / 2;
      if (Number.isFinite(evalFn(m))) a = m;
      else b = m;
    }
    return Math.abs(a - Math.round(a * 4) / 4) < 1e-4 ? Math.round(a * 4) / 4 : a;
  };

  const exactLeft = leftBoundDef ? refineBoundary(domLeft, domLeft - step) : -Infinity;
  const exactRight = rightBoundDef ? refineBoundary(domRight, domRight + step) : Infinity;

  // Dò điểm dừng y' = 0 bằng đổi dấu đạo hàm + chia đôi
  const critXs: number[] = [];
  for (let i = 1; i < N; i++) {
    const d1 = dys[i - 1]!;
    const d2 = dys[i]!;
    if (!Number.isFinite(d1) || !Number.isFinite(d2)) continue;
    if (Math.abs(ys[i]! - ys[i - 1]!) > 50) continue; // Tránh tiệm cận đứng
    if (d1 * d2 <= 0) {
      let a = xs[i - 1]!, b = xs[i]!;
      let fa = d1;
      for (let k = 0; k < 32; k++) {
        const m = (a + b) / 2;
        const fm = evalDeriv(m);
        if (!Number.isFinite(fm)) break;
        if (fa * fm <= 0) b = m;
        else {
          a = m;
          fa = fm;
        }
      }
      const root = (a + b) / 2;
      if (Number.isFinite(evalFn(root)) && !critXs.some((u) => Math.abs(u - root) < 1e-3)) {
        critXs.push(root);
      }
    }
  }

  // Dò nghiệm trục hoành f(x) = 0
  const oxRoots: number[] = [];
  for (let i = 1; i < N; i++) {
    const y1 = ys[i - 1]!;
    const y2 = ys[i]!;
    if (!Number.isFinite(y1) || !Number.isFinite(y2)) continue;
    if (Math.abs(y2 - y1) > 40) continue;
    if (y1 * y2 <= 0) {
      let a = xs[i - 1]!, b = xs[i]!, fa = y1;
      for (let k = 0; k < 30; k++) {
        const m = (a + b) / 2;
        const fm = evalFn(m);
        if (!Number.isFinite(fm)) break;
        if (fa * fm <= 0) b = m;
        else {
          a = m;
          fa = fm;
        }
      }
      const root = (a + b) / 2;
      if (Math.abs(evalFn(root)) < 1e-3 && !oxRoots.some((u) => Math.abs(u - root) < 1e-3)) {
        oxRoots.push(root);
      }
    }
  }

  // Kiểm tra tiệm cận ngang tại ±∞ nếu tập xác định trải ra vô cực
  const asymptotes: AsymptoteInfo = { vertical: [], horizontal: [], oblique: [] };
  const limLines: string[] = [];

  const checkInfLim = (sign: 1 | -1): string => {
    const v1 = evalFn(sign * 200);
    const v2 = evalFn(sign * 1000);
    if (!Number.isFinite(v2)) return "không xác định";
    if (Math.abs(v2) > 1e4) return v2 > 0 ? "+∞" : "−∞";
    if (Math.abs(v2 - v1) < 0.05) {
      const lim = Math.abs(v2) < 1e-4 ? 0 : Number(v2.toPrecision(6));
      if (!asymptotes.horizontal.some((h) => Math.abs(h.y - lim) < 1e-3)) {
        asymptotes.horizontal.push({ y: lim, label: `y = ${fmtExactVal(lim)}` });
      }
      return fmtExactVal(lim);
    }
    return v2 > 0 ? "+∞" : "−∞";
  };

  const limNegStr = Number.isFinite(exactLeft) ? fmtExactVal(evalFn(exactLeft)) : checkInfLim(-1);
  const limPosStr = Number.isFinite(exactRight) ? fmtExactVal(evalFn(exactRight)) : checkInfLim(1);

  if (!Number.isFinite(exactLeft) || !Number.isFinite(exactRight)) {
    limLines.push(
      `• Giới hạn biên: ${!Number.isFinite(exactLeft) ? `lim(x → −∞) y = ${limNegStr}` : `y(${fmtExactVal(exactLeft)}) = ${limNegStr}`}  ;  ${!Number.isFinite(exactRight) ? `lim(x → +∞) y = ${limPosStr}` : `y(${fmtExactVal(exactRight)}) = ${limPosStr}`}.`
    );
  }
  if (asymptotes.horizontal.length > 0) {
    limLines.push(`• Tiệm cận ngang: ${asymptotes.horizontal.map((h) => h.label).join(" và ")}.`);
  } else {
    limLines.push("• Không phát hiện tiệm cận ngang trên miền khảo sát.");
  }

  // Xây dựng Bảng biến thiên & kết luận đơn điệu / cực trị
  const pts: number[] = [
    Number.isFinite(exactLeft) ? exactLeft : -10,
    ...critXs.filter((x) => x > (Number.isFinite(exactLeft) ? exactLeft + 1e-4 : -9.9) && x < (Number.isFinite(exactRight) ? exactRight - 1e-4 : 9.9)),
    Number.isFinite(exactRight) ? exactRight : 10,
  ];

  const intervals: VariationInterval[] = [];
  const incIntervals: string[] = [];
  const decIntervals: string[] = [];

  for (let i = 0; i < pts.length - 1; i++) {
    const mid = (pts[i]! + pts[i + 1]!) / 2;
    const dm = evalDeriv(mid);
    const sign: "+" | "-" = Number.isFinite(dm) && dm >= 0 ? "+" : "-";
    intervals.push({ sign });
    const lStr = i === 0 && !Number.isFinite(exactLeft) ? "−∞" : fmtExactVal(pts[i]!);
    const rStr = i === pts.length - 2 && !Number.isFinite(exactRight) ? "+∞" : fmtExactVal(pts[i + 1]!);
    if (sign === "+") incIntervals.push(`(${lStr}; ${rStr})`);
    else decIntervals.push(`(${lStr}; ${rStr})`);
  }

  const nodes: VariationNode[] = [];
  const extremaLines: string[] = [];
  const specialPoints: PlotPoint[] = [];

  for (let i = 0; i < pts.length; i++) {
    const xVal = pts[i]!;
    if (i === 0) {
      const firstSign = intervals[0]?.sign ?? "+";
      nodes.push({
        xLabel: Number.isFinite(exactLeft) ? fmtExactVal(exactLeft) : "−∞",
        kind: "END_LEFT",
        yLabel: limNegStr,
        yLevel: firstSign === "+" ? "BOT" : "TOP",
      });
    } else if (i === pts.length - 1) {
      const lastSign = intervals[intervals.length - 1]?.sign ?? "+";
      nodes.push({
        xLabel: Number.isFinite(exactRight) ? fmtExactVal(exactRight) : "+∞",
        kind: "END_RIGHT",
        yLabel: limPosStr,
        yLevel: lastSign === "+" ? "TOP" : "BOT",
      });
    } else {
      const sL = intervals[i - 1]?.sign ?? "+";
      const sR = intervals[i]?.sign ?? "+";
      const yVal = evalFn(xVal);
      const xLbl = fmtExactVal(xVal);
      const yLbl = fmtExactVal(yVal);
      let tag: string | undefined;
      let yLevel: "TOP" | "MID" | "BOT" = "MID";
      if (sL === "+" && sR === "-") {
        tag = "CĐ";
        yLevel = "TOP";
        extremaLines.push(`• Hàm số đạt cực đại tại x = ${xLbl}, giá trị cực đại y_CĐ = ${yLbl}.`);
        specialPoints.push({ x: xVal, y: yVal, label: `CĐ(${xLbl}; ${yLbl})`, kind: "EXTREMUM" });
      } else if (sL === "-" && sR === "+") {
        tag = "CT";
        yLevel = "BOT";
        extremaLines.push(`• Hàm số đạt cực tiểu tại x = ${xLbl}, giá trị cực tiểu y_CT = ${yLbl}.`);
        specialPoints.push({ x: xVal, y: yVal, label: `CT(${xLbl}; ${yLbl})`, kind: "EXTREMUM" });
      }
      nodes.push({ xLabel: xLbl, kind: "ZERO", yLabel: yLbl, yLevel, tag });
    }
  }

  if (extremaLines.length === 0) extremaLines.push("• Hàm số không có cực trị trên miền khảo sát.");

  const monotonicityLines: string[] = [];
  if (incIntervals.length > 0) {
    monotonicityLines.push(`• Hàm số đồng biến trên các khoảng: ${incIntervals.join(" và ")}.`);
  }
  if (decIntervals.length > 0) {
    monotonicityLines.push(`• Hàm số nghịch biến trên các khoảng: ${decIntervals.join(" và ")}.`);
  }

  const graphNotesLines: string[] = [];
  const yAt0 = evalFn(0);
  if (Number.isFinite(yAt0)) {
    specialPoints.push({ x: 0, y: yAt0, label: `(0; ${fmtExactVal(yAt0)})`, kind: "INTERCEPT" });
    graphNotesLines.push(`• Giao điểm với trục tung Oy: (0; ${fmtExactVal(yAt0)}).`);
  }
  if (oxRoots.length > 0) {
    for (const rx of oxRoots.slice(0, 6)) {
      specialPoints.push({ x: rx, y: 0, label: `(${fmtExactVal(rx)}; 0)`, kind: "INTERCEPT" });
    }
    graphNotesLines.push(
      `• Giao điểm với trục hoành Ox: ${oxRoots.slice(0, 6).map((rx) => `(${fmtExactVal(rx)}; 0)`).join(" ; ")}.`
    );
  }

  const domainText =
    Number.isFinite(exactLeft) || Number.isFinite(exactRight)
      ? `Tập xác định (trên miền quét): D = [${Number.isFinite(exactLeft) ? fmtExactVal(exactLeft) : "−∞"}; ${Number.isFinite(exactRight) ? fmtExactVal(exactRight) : "+∞"}].`
      : "Tập xác định (trên miền quét): D = ℝ.";

  const xMinPlot = Number.isFinite(exactLeft) ? exactLeft - 1.5 : -6;
  const xMaxPlot = Number.isFinite(exactRight) ? exactRight + 1.5 : 6;
  const finiteYs = specialPoints.map((p) => p.y).filter(Number.isFinite);
  const yMinPlot = finiteYs.length > 0 ? Math.min(-4, Math.min(...finiteYs) - 2) : -6;
  const yMaxPlot = finiteYs.length > 0 ? Math.max(4, Math.max(...finiteYs) + 2) : 6;

  return {
    ok: true,
    titleFormula: `y = ${expr}`,
    domainText,
    derivativeText: derivRes.ok ? `y' = ${derivRes.firstDeriv}` : "y' (tính xấp xỉ số)",
    criticalPointsText:
      critXs.length > 0
        ? `y' = 0 ⇔ x ∈ {${critXs.map(fmtExactVal).join(" ; ")}}.`
        : "Không tìm thấy nghiệm y' = 0 trên miền khảo sát.",
    monotonicityLines,
    extremaLines,
    limitsAndAsymptotesLines: limLines,
    graphNotesLines,
    table: { nodes, intervals },
    asymptotes,
    specialPoints,
    evalFn,
    suggestedRange: { xMin: xMinPlot, xMax: xMaxPlot, yMin: yMinPlot, yMax: yMaxPlot },
    criticalXs: critXs,
  };
}

// ==================== BÀI 2 (TR. 18): TÌM GTLN – GTNN TRÊN ĐOẠN [a; b] ====================
export function computeExtremaOnSegment(
  survey: SurveyResult,
  rawA: string,
  rawB: string
): SegmentExtremaResult {
  const a = parsePolyCoeff(rawA);
  const b = parsePolyCoeff(rawB);
  if (!Number.isFinite(a) || !Number.isFinite(b) || a >= b) {
    return { ok: false, text: "Đoạn [a; b] yêu cầu a < b." };
  }

  for (const va of survey.asymptotes.vertical) {
    if (va >= a - 1e-9 && va <= b + 1e-9) {
      return {
        ok: false,
        text: `Hàm số gián đoạn tại x = ${fmtExactVal(va)} ∈ [${fmtExactVal(a)}; ${fmtExactVal(b)}] nên không liên tục trên đoạn này.`,
      };
    }
  }

  const innerCrits = survey.criticalXs.filter((x) => x > a + 1e-7 && x < b - 1e-7);
  const candidates = [a, ...innerCrits, b];
  const evaluated: Array<{ x: number; y: number }> = [];

  for (const x of candidates) {
    const y = survey.evalFn(x);
    if (!Number.isFinite(y)) {
      return { ok: false, text: `Hàm số không xác định tại x = ${fmtExactVal(x)}.` };
    }
    evaluated.push({ x, y });
  }

  // Quét thêm 100 điểm trong (a; b) để đảm bảo không sót điểm không có đạo hàm (như |x|)
  let bestMax = evaluated[0]!;
  let bestMin = evaluated[0]!;
  for (const pt of evaluated) {
    if (pt.y > bestMax.y) bestMax = pt;
    if (pt.y < bestMin.y) bestMin = pt;
  }

  const step = (b - a) / 100;
  for (let i = 1; i < 100; i++) {
    const x = a + i * step;
    const y = survey.evalFn(x);
    if (!Number.isFinite(y)) continue;
    if (y > bestMax.y + 1e-5) bestMax = { x, y };
    if (y < bestMin.y - 1e-5) bestMin = { x, y };
  }

  const aS = fmtExactVal(a);
  const bS = fmtExactVal(b);
  const lines = [
    `Tìm GTLN và GTNN trên đoạn [${aS}; ${bS}] (theo quy tắc 3 bước SGK Bài 2):`,
    `• Bước 1 (Nghiệm y' = 0 thuộc (${aS}; ${bS})): ${
      innerCrits.length > 0 ? innerCrits.map((x) => `x = ${fmtExactVal(x)}`).join(", ") : "Không có"
    }.`,
    `• Bước 2 (Tính giá trị): ${evaluated
      .map((pt) => `y(${fmtExactVal(pt.x)}) = ${fmtExactVal(pt.y)}`)
      .join("  ;  ")}.`,
    `• Bước 3 (Kết luận):`,
    `  max_[${aS}; ${bS}] y = y(${fmtExactVal(bestMax.x)}) = ${fmtExactVal(bestMax.y)}`,
    `  min_[${aS}; ${bS}] y = y(${fmtExactVal(bestMin.x)}) = ${fmtExactVal(bestMin.y)}`,
  ];

  return { ok: true, text: lines.join("\n") };
}