import { formatDecimal } from "./mathEngine";

// ==================== 1. XÁC SUẤT, BAYES & PHÂN PHỐI ====================
export function factorialInt(n: number): number {
  if (n <= 1) return 1;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

export function nCrCalc(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k) || k < 0 || k > n) return 0;
  const r = Math.min(k, n - k);
  let res = 1;
  for (let i = 1; i <= r; i++) res = (res * (n - r + i)) / i;
  return Math.round(res);
}

export function binomialPMF(k: number, n: number, p: number): number {
  if (!Number.isInteger(k) || !Number.isInteger(n) || k < 0 || k > n || p < 0 || p > 1) return 0;
  return nCrCalc(n, k) * Math.pow(p, k) * Math.pow(1 - p, n - k);
}

export function binomialCDF(k: number, n: number, p: number): number {
  let s = 0;
  for (let i = 0; i <= Math.min(n, Math.floor(k)); i++) s += binomialPMF(i, n, p);
  return s;
}

export function poissonPMF(k: number, lambda: number): number {
  if (!Number.isInteger(k) || k < 0 || lambda <= 0) return 0;
  return (Math.exp(-lambda) * Math.pow(lambda, k)) / factorialInt(k);
}

function erfApprox(x: number): number {
  const sign = x >= 0 ? 1 : -1;
  const a = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * a);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) *
      Math.exp(-a * a);
  return sign * y;
}

export function normalCDF(x: number, mu: number, sigma: number): number {
  if (sigma <= 0) return Number.NaN;
  return 0.5 * (1 + erfApprox((x - mu) / (sigma * Math.SQRT2)));
}

export interface BayesInput {
  pH: number;
  pAGivenH: number;
}

export function computeBayes(hyps: BayesInput[]): {
  ok: boolean;
  pA: number;
  posteriors: number[];
  sumH: number;
  error?: string;
} {
  const sumH = hyps.reduce((s, h) => s + h.pH, 0);
  if (hyps.some((h) => h.pH < 0 || h.pAGivenH < 0 || h.pAGivenH > 1)) {
    return { ok: false, pA: 0, posteriors: [], sumH, error: "Xác suất phải nằm trong [0 ; 1]." };
  }
  const pA = hyps.reduce((s, h) => s + h.pH * h.pAGivenH, 0);
  if (pA <= 1e-15) {
    return { ok: false, pA: 0, posteriors: [], sumH, error: "P(A) = 0 ⇒ Không tính được xác suất hậu nghiệm Bayes." };
  }
  const posteriors = hyps.map((h) => (h.pH * h.pAGivenH) / pA);
  return { ok: true, pA, posteriors, sumH };
}

// ==================== 2. GIẢI TAM GIÁC, HERON, HÌNH QUẠT & OXYZ ====================
export interface TriangleResult {
  ok: boolean;
  lines: string[];
}

export function solveTriangle(
  mode: "SSS" | "SAS" | "ASA",
  v1: number,
  v2: number,
  v3: number
): TriangleResult {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  let a = 0, b = 0, c = 0, A = 0, B = 0, C = 0;

  if (mode === "SSS") {
    a = v1; b = v2; c = v3;
    if (a <= 0 || b <= 0 || c <= 0 || a + b <= c || a + c <= b || b + c <= a) {
      return { ok: false, lines: ["3 cạnh không thỏa mãn bất đẳng thức tam giác."] };
    }
    A = toDeg(Math.acos(Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c)))));
    B = toDeg(Math.acos(Math.max(-1, Math.min(1, (a * a + c * c - b * b) / (2 * a * c)))));
    C = 180 - A - B;
  } else if (mode === "SAS") {
    // v1 = b, v2 = góc A (độ), v3 = c
    b = v1; A = v2; c = v3;
    if (b <= 0 || c <= 0 || A <= 0 || A >= 180) {
      return { ok: false, lines: ["Cạnh phải > 0 và góc xen giữa phải thuộc (0°; 180°)."] };
    }
    a = Math.sqrt(b * b + c * c - 2 * b * c * Math.cos(toRad(A)));
    B = toDeg(Math.acos(Math.max(-1, Math.min(1, (a * a + c * c - b * b) / (2 * a * c)))));
    C = 180 - A - B;
  } else {
    // v1 = góc B, v2 = cạnh a, v3 = góc C
    B = v1; a = v2; C = v3;
    A = 180 - B - C;
    if (a <= 0 || B <= 0 || C <= 0 || A <= 0) {
      return { ok: false, lines: ["Tổng 2 góc phải nhỏ hơn 180° và cạnh a > 0."] };
    }
    b = (a * Math.sin(toRad(B))) / Math.sin(toRad(A));
    c = (a * Math.sin(toRad(C))) / Math.sin(toRad(A));
  }

  const p = (a + b + c) / 2;
  const S = Math.sqrt(Math.max(0, p * (p - a) * (p - b) * (p - c)));
  const R = S > 0 ? (a * b * c) / (4 * S) : 0;
  const r = p > 0 ? S / p : 0;

  return {
    ok: true,
    lines: [
      `Cạnh: a = ${formatDecimal(a)} | b = ${formatDecimal(b)} | c = ${formatDecimal(c)}`,
      `Góc: A = ${formatDecimal(A)}° | B = ${formatDecimal(B)}° | C = ${formatDecimal(C)}°`,
      `Chu vi 2p = ${formatDecimal(2 * p)} | Nửa CV p = ${formatDecimal(p)}`,
      `Diện tích (Heron) S = ${formatDecimal(S)}`,
      `Bán kính ngoại tiếp R = ${formatDecimal(R)} | Nội tiếp r = ${formatDecimal(r)}`,
    ],
  };
}

// ==================== 3. BẢNG TUẦN HOÀN CHUẨN KNTT (IUPAC) & PARSER HÓA HỌC ====================
export interface ChemElement {
  z: number;
  sym: string;
  name: string;
  mass: number;
  valence: string;
  group: string;
}

export const CHEM_ELEMENTS: ChemElement[] = [
  { z: 1, sym: "H", name: "Hydrogen", mass: 1.008, valence: "I", group: "IA" },
  { z: 2, sym: "He", name: "Helium", mass: 4.003, valence: "0", group: "VIIIA" },
  { z: 3, sym: "Li", name: "Lithium", mass: 6.94, valence: "I", group: "IA" },
  { z: 4, sym: "Be", name: "Beryllium", mass: 9.012, valence: "II", group: "IIA" },
  { z: 5, sym: "B", name: "Boron", mass: 10.81, valence: "III", group: "IIIA" },
  { z: 6, sym: "C", name: "Carbon", mass: 12.01, valence: "II, IV", group: "IVA" },
  { z: 7, sym: "N", name: "Nitrogen", mass: 14.01, valence: "I..V", group: "VA" },
  { z: 8, sym: "O", name: "Oxygen", mass: 16.0, valence: "II", group: "VIA" },
  { z: 9, sym: "F", name: "Fluorine", mass: 19.0, valence: "I", group: "VIIA" },
  { z: 10, sym: "Ne", name: "Neon", mass: 20.18, valence: "0", group: "VIIIA" },
  { z: 11, sym: "Na", name: "Sodium", mass: 22.99, valence: "I", group: "IA" },
  { z: 12, sym: "Mg", name: "Magnesium", mass: 24.31, valence: "II", group: "IIA" },
  { z: 13, sym: "Al", name: "Aluminium", mass: 26.98, valence: "III", group: "IIIA" },
  { z: 14, sym: "Si", name: "Silicon", mass: 28.09, valence: "IV", group: "IVA" },
  { z: 15, sym: "P", name: "Phosphorus", mass: 30.97, valence: "III, V", group: "VA" },
  { z: 16, sym: "S", name: "Sulfur", mass: 32.06, valence: "II, IV, VI", group: "VIA" },
  { z: 17, sym: "Cl", name: "Chlorine", mass: 35.45, valence: "I, III, V, VII", group: "VIIA" },
  { z: 18, sym: "Ar", name: "Argon", mass: 39.95, valence: "0", group: "VIIIA" },
  { z: 19, sym: "K", name: "Potassium", mass: 39.1, valence: "I", group: "IA" },
  { z: 20, sym: "Ca", name: "Calcium", mass: 40.08, valence: "II", group: "IIA" },
  { z: 24, sym: "Cr", name: "Chromium", mass: 52.0, valence: "II, III, VI", group: "VIB" },
  { z: 25, sym: "Mn", name: "Manganese", mass: 54.94, valence: "II, IV, VII", group: "VIIB" },
  { z: 26, sym: "Fe", name: "Iron", mass: 55.85, valence: "II, III", group: "VIIIB" },
  { z: 28, sym: "Ni", name: "Nickel", mass: 58.69, valence: "II", group: "VIIIB" },
  { z: 29, sym: "Cu", name: "Copper", mass: 63.55, valence: "I, II", group: "IB" },
  { z: 30, sym: "Zn", name: "Zinc", mass: 65.38, valence: "II", group: "IIB" },
  { z: 35, sym: "Br", name: "Bromine", mass: 79.9, valence: "I", group: "VIIA" },
  { z: 47, sym: "Ag", name: "Silver", mass: 107.87, valence: "I", group: "IB" },
  { z: 53, sym: "I", name: "Iodine", mass: 126.9, valence: "I", group: "VIIA" },
  { z: 56, sym: "Ba", name: "Barium", mass: 137.33, valence: "II", group: "IIA" },
  { z: 79, sym: "Au", name: "Gold", mass: 196.97, valence: "I, III", group: "IB" },
  { z: 80, sym: "Hg", name: "Mercury", mass: 200.59, valence: "I, II", group: "IIB" },
  { z: 82, sym: "Pb", name: "Lead", mass: 207.2, valence: "II, IV", group: "IVA" },
];

// Bảng khối lượng nguyên tử làm tròn phổ thông SGK KNTT
const MASS_SCHOOL: Record<string, number> = {
  H: 1, He: 4, Li: 7, Be: 9, B: 11, C: 12, N: 14, O: 16, F: 19, Ne: 20,
  Na: 23, Mg: 24, Al: 27, Si: 28, P: 31, S: 32, Cl: 35.5, Ar: 40, K: 39, Ca: 40,
  Cr: 52, Mn: 55, Fe: 56, Ni: 59, Cu: 64, Zn: 65, Br: 80, Ag: 108, I: 127, Ba: 137,
  Au: 197, Hg: 201, Pb: 207,
};

export interface FormulaResult {
  ok: boolean;
  molarMass: number;
  composition: Array<{ sym: string; count: number; percent: number }>;
  error?: string;
}

export function parseChemFormula(raw: string): FormulaResult {
  const clean = raw.replace(/\s+/g, "");
  if (!clean) return { ok: false, molarMass: 0, composition: [], error: "Nhập công thức hóa học (VD: H2SO4, Fe2(SO4)3, CuSO4.5H2O)" };

  const totals: Record<string, number> = {};
  const parts = clean.split(/[·.]/);

  for (const part of parts) {
    if (!part) continue;
    let leadMult = 1;
    let body = part;
    const mLead = part.match(/^(\d+)(.+)$/);
    if (mLead) {
      leadMult = Number(mLead[1] ?? "1");
      body = mLead[2] ?? "";
    }

    const stack: Array<Record<string, number>> = [{}];
    let i = 0;
    while (i < body.length) {
      const ch = body.charAt(i);
      if (ch === "(" || ch === "[") {
        stack.push({});
        i++;
      } else if (ch === ")" || ch === "]") {
        i++;
        let numStr = "";
        while (i < body.length && /[0-9]/.test(body.charAt(i))) {
          numStr += body.charAt(i++);
        }
        const mult = numStr ? Number(numStr) : 1;
        const popped = stack.pop();
        const top = stack[stack.length - 1];
        if (!popped || !top) {
          return { ok: false, molarMass: 0, composition: [], error: "Sai cặp dấu ngoặc trong công thức." };
        }
        for (const [sym, cnt] of Object.entries(popped)) {
          top[sym] = (top[sym] ?? 0) + cnt * mult;
        }
      } else if (/[A-Z]/.test(ch)) {
        let sym = ch;
        i++;
        if (i < body.length && /[a-z]/.test(body.charAt(i))) {
          sym += body.charAt(i++);
        }
        if (MASS_SCHOOL[sym] === undefined) {
          return { ok: false, molarMass: 0, composition: [], error: `Không nhận diện được nguyên tố "${sym}".` };
        }
        let numStr = "";
        while (i < body.length && /[0-9]/.test(body.charAt(i))) {
          numStr += body.charAt(i++);
        }
        const cnt = numStr ? Number(numStr) : 1;
        const top = stack[stack.length - 1];
        if (top) top[sym] = (top[sym] ?? 0) + cnt;
      } else {
        return { ok: false, molarMass: 0, composition: [], error: `Ký tự không hợp lệ "${ch}".` };
      }
    }

    if (stack.length !== 1) {
      return { ok: false, molarMass: 0, composition: [], error: "Thiếu dấu đóng ngoặc." };
    }
    const base = stack[0] ?? {};
    for (const [sym, cnt] of Object.entries(base)) {
      totals[sym] = (totals[sym] ?? 0) + cnt * leadMult;
    }
  }

  let molarMass = 0;
  for (const [sym, cnt] of Object.entries(totals)) {
    molarMass += (MASS_SCHOOL[sym] ?? 0) * cnt;
  }
  const composition = Object.entries(totals).map(([sym, count]) => ({
    sym,
    count,
    percent: molarMass > 0 ? (((MASS_SCHOOL[sym] ?? 0) * count) / molarMass) * 100 : 0,
  }));

  return { ok: true, molarMass, composition };
}

// ==================== 4. HẰNG SỐ KHOA HỌC & CHUYỂN ĐỔI ĐƠN VỊ (LÝ - HÓA) ====================
export const SCI_CONSTANTS: Array<{ sym: string; name: string; val: string; unit: string }> = [
  { sym: "V_đkc", name: "Thể tích mol khí đkc (25°C, 1 bar - KNTT)", val: "24.79", unit: "L/mol" },
  { sym: "N_A", name: "Hằng số Avogadro", val: "6.022 × 10²³", unit: "mol⁻¹" },
  { sym: "R", name: "Hằng số khí lí tưởng", val: "8.314", unit: "J/(mol·K)" },
  { sym: "g", name: "Gia tốc trọng trường chuẩn", val: "9.80665", unit: "m/s²" },
  { sym: "c", name: "Tốc độ ánh sáng trong chân không", val: "2.998 × 10⁸", unit: "m/s" },
  { sym: "h", name: "Hằng số Planck", val: "6.626 × 10⁻³⁴", unit: "J·s" },
  { sym: "e", name: "Điện tích nguyên tố", val: "1.602 × 10⁻¹⁹", unit: "C" },
  { sym: "m_e", name: "Khối lượng electron", val: "9.109 × 10⁻³¹", unit: "kg" },
  { sym: "m_p", name: "Khối lượng proton", val: "1.673 × 10⁻²⁷", unit: "kg" },
  { sym: "k", name: "Hằng số Coulomb (1/4πε₀)", val: "8.988 × 10⁹", unit: "N·m²/C²" },
  { sym: "G", name: "Hằng số hấp dẫn", val: "6.674 × 10⁻¹¹", unit: "N·m²/kg²" },
  { sym: "k_B", name: "Hằng số Boltzmann", val: "1.381 × 10⁻²³", unit: "J/K" },
];

export type UnitCategory = "SPEED" | "TEMP" | "ENERGY" | "PRESSURE" | "LENGTH";

export function convertUnitValue(cat: UnitCategory, val: number, from: string, to: string): number {
  if (cat === "TEMP") {
    const inC = from === "C" ? val : from === "K" ? val - 273.15 : (val - 32) * (5 / 9);
    if (to === "C") return inC;
    if (to === "K") return inC + 273.15;
    return inC * (9 / 5) + 32;
  }
  const factors: Record<string, Record<string, number>> = {
    SPEED: { "m/s": 1, "km/h": 1 / 3.6, "cm/s": 0.01 },
    ENERGY: { J: 1, kJ: 1000, cal: 4.184, kcal: 4184, kWh: 3.6e6, eV: 1.602176634e-19 },
    PRESSURE: { Pa: 1, kPa: 1000, bar: 1e5, atm: 101325, mmHg: 133.322 },
    LENGTH: { m: 1, cm: 0.01, mm: 0.001, km: 1000, µm: 1e-6, nm: 1e-9, Å: 1e-10 },
  };
  const table = factors[cat] ?? {};
  const fFrom = table[from] ?? 1;
  const fTo = table[to] ?? 1;
  return (val * fFrom) / fTo;
}