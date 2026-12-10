export type BiologicalSex = "male" | "female";
export type ScrUnit = "umol" | "mgdl";
export type DoseBasis = "per_day" | "per_dose";

export interface CrClInput {
  sex: BiologicalSex;
  ageYears: number;
  weightKg: number;
  heightCm?: number;
  scrValue: number;
  scrUnit: ScrUnit;
}

export interface CrClResult {
  scrMgDl: number;
  crclActual: number;
  ibwKg: number | null;
  adjBwKg: number | null;
  crclIbw: number | null;
  crclAdjBw: number | null;
  recommendAdjBw: boolean;
  stageLabel: string;
  stageTone: "ok" | "warn" | "danger";
  notes: string[];
}

export interface WeightDoseInput {
  weightKg: number;
  dosePerKg: number;
  basis: DoseBasis;
  dosesPerDay: number;
  maxDailyMg?: number;
  concMg?: number;
  concMl?: number;
}

export interface WeightDoseResult {
  perDoseMg: number;
  dailyMg: number;
  perDoseMl: number | null;
  dailyMl: number | null;
  exceedsMaxDaily: boolean;
  warnings: string[];
}

export interface BodyMetricsResult {
  bmi: number;
  bmiCategoryAsia: string;
  bsaMosteller: number;
}

export interface DilutionResult {
  stockVolume: number;
  diluentVolume: number;
}

function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function calculateCrCl(input: CrClInput): CrClResult | null {
  const { sex, ageYears, weightKg, heightCm, scrValue, scrUnit } = input;

  if (
    !Number.isFinite(ageYears) ||
    !Number.isFinite(weightKg) ||
    !Number.isFinite(scrValue) ||
    ageYears <= 0 ||
    ageYears > 120 ||
    weightKg <= 0 ||
    weightKg > 300 ||
    scrValue <= 0
  ) {
    return null;
  }

  const scrMgDl = scrUnit === "umol" ? scrValue / 88.4 : scrValue;
  const sexFactor = sex === "female" ? 0.85 : 1;

  const computeCg = (wKg: number): number =>
    (((140 - ageYears) * wKg) / (72 * scrMgDl)) * sexFactor;

  const crclActual = roundTo(computeCg(weightKg), 1);
  const notes: string[] = [];

  if (ageYears < 18) {
    notes.push(
      "Cockcroft-Gault thiết kế cho người lớn; với trẻ em cần đối chiếu công thức Bedside Schwartz."
    );
  }
  if (scrMgDl < 0.4) {
    notes.push(
      "SCr rất thấp có thể làm ước tính CrCl cao giả tạo ở bệnh nhân suy kiệt hoặc lớn tuổi."
    );
  }

  let ibwKg: number | null = null;
  let adjBwKg: number | null = null;
  let crclIbw: number | null = null;
  let crclAdjBw: number | null = null;
  let recommendAdjBw = false;

  if (heightCm && Number.isFinite(heightCm) && heightCm >= 100 && heightCm <= 240) {
    if (heightCm < 152.4) {
      notes.push(
        "Chiều cao dưới 152,4 cm: công thức IBW Devine có thể kém chính xác, ưu tiên đánh giá lâm sàng."
      );
    } else {
      const inchesOver60 = heightCm / 2.54 - 60;
      const baseIbw = sex === "male" ? 50 : 45.5;
      ibwKg = roundTo(baseIbw + 2.3 * inchesOver60, 1);
      crclIbw = roundTo(computeCg(ibwKg), 1);

      if (weightKg > ibwKg * 1.2) {
        recommendAdjBw = true;
        adjBwKg = roundTo(ibwKg + 0.4 * (weightKg - ibwKg), 1);
        crclAdjBw = roundTo(computeCg(adjBwKg), 1);
        notes.push(
          "Cân nặng thực tế vượt 120% IBW: cân nhắc dùng CrCl theo cân nặng hiệu chỉnh (AdjBW)."
        );
      }
    }
  }

  const primaryCrCl = recommendAdjBw && crclAdjBw !== null ? crclAdjBw : crclActual;
  let stageLabel = "Chức năng thận bảo tồn (≥ 60 mL/phút)";
  let stageTone: "ok" | "warn" | "danger" = "ok";

  if (primaryCrCl < 15) {
    stageLabel = "Suy thận rất nặng (< 15 mL/phút) — Bắt buộc rà soát chống chỉ định/chỉnh liều";
    stageTone = "danger";
  } else if (primaryCrCl < 30) {
    stageLabel = "Suy thận nặng (15–29 mL/phút) — Cần hiệu chỉnh liều đa số thuốc thải qua thận";
    stageTone = "danger";
  } else if (primaryCrCl < 60) {
    stageLabel = "Giảm chức năng thận trung bình (30–59 mL/phút) — Kiểm tra ngưỡng chỉnh liều";
    stageTone = "warn";
  }

  return {
    scrMgDl: roundTo(scrMgDl, 2),
    crclActual,
    ibwKg,
    adjBwKg,
    crclIbw,
    crclAdjBw,
    recommendAdjBw,
    stageLabel,
    stageTone,
    notes,
  };
}

export function calculateWeightDose(
  input: WeightDoseInput
): WeightDoseResult | null {
  const {
    weightKg,
    dosePerKg,
    basis,
    dosesPerDay,
    maxDailyMg,
    concMg,
    concMl,
  } = input;

  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(dosePerKg) ||
    !Number.isFinite(dosesPerDay) ||
    weightKg <= 0 ||
    dosePerKg <= 0 ||
    dosesPerDay <= 0
  ) {
    return null;
  }

  const dailyMgRaw =
    basis === "per_day"
      ? weightKg * dosePerKg
      : weightKg * dosePerKg * dosesPerDay;
  const perDoseMgRaw =
    basis === "per_day" ? dailyMgRaw / dosesPerDay : weightKg * dosePerKg;

  const dailyMg = roundTo(dailyMgRaw, 1);
  const perDoseMg = roundTo(perDoseMgRaw, 1);

  let perDoseMl: number | null = null;
  let dailyMl: number | null = null;
  const warnings: string[] = [];

  if (concMg && concMl && concMg > 0 && concMl > 0) {
    perDoseMl = roundTo((perDoseMgRaw / concMg) * concMl, 1);
    dailyMl = roundTo((dailyMgRaw / concMg) * concMl, 1);
    if (perDoseMl > 30) {
      warnings.push(
        "Thể tích mỗi lần uống vượt 30 mL — kiểm tra lại nồng độ chai hỗn dịch hoặc cân nhắc dạng hàm lượng cao hơn."
      );
    }
  }

  const exceedsMaxDaily = Boolean(
    maxDailyMg && maxDailyMg > 0 && dailyMg > maxDailyMg
  );
  if (exceedsMaxDaily && maxDailyMg) {
    warnings.push(
      `Tổng liều tính được (${dailyMg} mg/ngày) vượt ngưỡng tối đa đã khai báo (${maxDailyMg} mg/ngày).`
    );
  }

  return {
    perDoseMg,
    dailyMg,
    perDoseMl,
    dailyMl,
    exceedsMaxDaily,
    warnings,
  };
}

export function calculateBodyMetrics(
  weightKg: number,
  heightCm: number
): BodyMetricsResult | null {
  if (
    !Number.isFinite(weightKg) ||
    !Number.isFinite(heightCm) ||
    weightKg <= 0 ||
    heightCm < 30 ||
    heightCm > 250
  ) {
    return null;
  }

  const heightM = heightCm / 100;
  const bmi = roundTo(weightKg / (heightM * heightM), 1);
  const bsaMosteller = roundTo(Math.sqrt((heightCm * weightKg) / 3600), 2);

  let bmiCategoryAsia = "Bình thường (18,5 – 22,9)";
  if (bmi < 18.5) bmiCategoryAsia = "Thiếu cân (< 18,5)";
  else if (bmi < 23) bmiCategoryAsia = "Bình thường (18,5 – 22,9)";
  else if (bmi < 25) bmiCategoryAsia = "Thừa cân (23,0 – 24,9)";
  else if (bmi < 30) bmiCategoryAsia = "Béo phì độ I (25,0 – 29,9)";
  else bmiCategoryAsia = "Béo phì độ II (≥ 30,0)";

  return { bmi, bmiCategoryAsia, bsaMosteller };
}

export function calculateDilution(
  c1: number,
  c2: number,
  v2: number
): DilutionResult | null {
  if (
    !Number.isFinite(c1) ||
    !Number.isFinite(c2) ||
    !Number.isFinite(v2) ||
    c1 <= 0 ||
    c2 <= 0 ||
    v2 <= 0 ||
    c2 > c1
  ) {
    return null;
  }
  const stockVolume = roundTo((c2 * v2) / c1, 2);
  const diluentVolume = roundTo(v2 - stockVolume, 2);
  return { stockVolume, diluentVolume };
}