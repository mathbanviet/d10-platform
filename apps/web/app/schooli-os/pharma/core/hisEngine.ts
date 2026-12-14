import { SEED_CATALOG_ITEMS, SEED_INVENTORY_LOTS } from "./catalogEngine";
import {
  PosAuditLog,
  PosInvoice,
  PosLedgerEntry,
  PosShift,
} from "./posEngine";
import { CatalogItem, InventoryLot, StructuredDosage } from "./types";

export interface HisDraftRxItem {
  draftId: string;
  item: CatalogItem;
  qtyBase: number;
  dosage: StructuredDosage;
}

export interface PosLiveState {
  lots: InventoryLot[];
  shift: PosShift;
  invoices: PosInvoice[];
  ledger: PosLedgerEntry[];
  auditLogs: PosAuditLog[];
}

export function formatLocalIsoDate(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function formatLocalDateStamp(d = new Date()): string {
  return `${String(d.getFullYear()).slice(-2)}${String(
    d.getMonth() + 1
  ).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
}

export function formatCoverageLabel(
  coverageType: CoverageType,
  benefitRate = 0,
  short = false
): string {
  if (coverageType === "bhyt") return `BHYT ${benefitRate}%`;
  if (coverageType === "private_insurance") {
    return short ? "BH tư nhân" : "Bảo hiểm tư nhân";
  }
  return short ? "DV" : "Dịch vụ";
}

export type CoverageType = "bhyt" | "self_pay" | "private_insurance";
export type EncounterStatus =
  | "waiting"
  | "in_exam"
  | "awaiting_labs"
  | "prescribed"
  | "completed";

export interface Icd10Entry {
  code: string;
  name: string;
  group: string;
}

export interface HisVitals {
  bpSys: string;
  bpDia: string;
  heartRate: string;
  tempC: string;
  spo2: string;
  weightKg: string;
  heightCm: string;
}

export interface HisLabOrder {
  id: string;
  code: string;
  name: string;
  status: "ordered" | "resulted";
  resultText?: string;
  unit?: string;
  abnormalFlag?: "normal" | "high" | "low";
}

export interface HisEncounter {
  id: string;
  encounterCode: string;
  patientRefCode: string;
  coverageType: CoverageType;
  bhytCardNo: string;
  bhytBenefitRate: number; // 0, 80, 95, 100
  allergies: string[];
  vitals: HisVitals;
  chiefComplaint: string;
  icd10Primary: string;
  icd10Secondary: string[];
  labOrders: HisLabOrder[];
  clinicalNote: string;
  status: EncounterStatus;
  practitionerCode: string;
  createdAt: string;
}

export interface PrescriptionLine {
  id: string;
  itemId: string;
  tradeName: string;
  strengthText: string;
  baseUnit: string;
  prescribedQtyBase: number;
  dispensedQtyBase: number;
  dosage: StructuredDosage;
}

export interface ElectronicPrescription {
  id: string;
  rxCode: string;
  nationalRxCode: string; // Chuẩn 14 ký tự khi liên thông đơn thuốc điện tử
  encounterId: string;
  encounterCode: string;
  patientRefCode: string;
  coverageType: CoverageType;
  bhytBenefitRate: number;
  allergies: string[];
  prescriberCode: string;
  diagnosisSummary: string;
  validUntil: string; // YYYY-MM-DD
  status: "issued" | "partially_dispensed" | "fully_dispensed" | "cancelled";
  syncStatus: "pending" | "synced";
  createdAt: string;
  items: PrescriptionLine[];
}

export interface AnonymousMedCardDraft {
  packLabel: string;
  items: {
    name: string;
    morning: string;
    noon: string;
    afternoon: string;
    evening: string;
    timing: string;
    note: string;
  }[];
}

export interface AnonymousCalcDraft {
  targetTab: "crcl" | "dose" | "body" | "dilution";
  weightKg?: string;
  heightCm?: string;
  scrValue?: string;
  scrUnit?: "umol" | "mgdl";
  sourceLabel?: string;
}

export const ICD10_CATALOG: Icd10Entry[] = [
  { code: "J06.9", name: "Nhiễm khuẩn đường hô hấp trên cấp, không đặc hiệu", group: "Hô hấp" },
  { code: "J02.9", name: "Viêm họng cấp, không đặc hiệu", group: "Hô hấp" },
  { code: "J00", name: "Viêm mũi họng cấp (cảm lạnh thông thường)", group: "Hô hấp" },
  { code: "K21.9", name: "Bệnh trào ngược dạ dày - thực quản không có viêm thực quản", group: "Tiêu hóa" },
  { code: "K29.7", name: "Viêm dạ dày, không đặc hiệu", group: "Tiêu hóa" },
  { code: "E11.9", name: "Bệnh đái tháo đường không phụ thuộc insulin, chưa biến chứng", group: "Nội tiết" },
  { code: "I10", name: "Bệnh tăng huyết áp vô căn (nguyên phát)", group: "Tim mạch" },
  { code: "R50.9", name: "Sốt, không rõ nguyên nhân", group: "Triệu chứng" },
];

export const LAB_TEMPLATES: {
  code: string;
  name: string;
  sampleResult: string;
  unit: string;
  abnormalFlag: "normal" | "high" | "low";
}[] = [
  { code: "CREA", name: "Creatinin huyết thanh", sampleResult: "132", unit: "µmol/L", abnormalFlag: "high" },
  { code: "GLU", name: "Đường huyết lúc đói", sampleResult: "8.4", unit: "mmol/L", abnormalFlag: "high" },
  { code: "CBC", name: "Tổng phân tích tế bào máu (CBC)", sampleResult: "WBC 11.8", unit: "G/L", abnormalFlag: "high" },
  { code: "ALT", name: "Men gan ALT (GPT)", sampleResult: "32", unit: "U/L", abnormalFlag: "normal" },
  { code: "CXR", name: "X-quang ngực thẳng", sampleResult: "Chưa ghi nhận tổn thương nhu mô", unit: "", abnormalFlag: "normal" },
];

/**
 * Kiểm tra định dạng mã thẻ BHYT / CCCD tích hợp (tham khảo cấu trúc phổ biến tại VN;
 * cần đối chiếu cổng giám định BHXH thực tế khi tích hợp production).
 */
export function validateBhytCardFormat(raw: string): { valid: boolean; note: string } {
  const cleaned = raw.trim().replace(/[\s-]/g, "").toUpperCase();
  if (!cleaned) return { valid: false, note: "Chưa nhập mã thẻ BHYT / CCCD." };
  if (/^\d{12}$/.test(cleaned)) {
    return { valid: true, note: "Định dạng CCCD 12 số (tích hợp BHYT)." };
  }
  if (/^\d{10}$/.test(cleaned)) {
    return { valid: true, note: "Định dạng mã số BHXH 10 số." };
  }
  if (/^[A-Z]{2}\d{13}$/.test(cleaned)) {
    return { valid: true, note: "Định dạng thẻ BHYT 15 ký tự." };
  }
  return {
    valid: false,
    note: "Định dạng chưa khớp (CCCD 12 số, BHXH 10 số hoặc mã thẻ 15 ký tự).",
  };
}

export function generateNationalRxCode(seq: number): string {
  const stamp = formatLocalDateStamp();
  // Cấu trúc mô phỏng 14 ký tự: 5 ký tự mã cơ sở + 6 ký tự ngày địa phương + 3 ký tự số thứ tự
  return `79012${stamp}${String(seq).padStart(3, "0")}`;
}

export function getPrescriptionRemainingBase(line: PrescriptionLine): number {
  return Math.max(0, line.prescribedQtyBase - line.dispensedQtyBase);
}

export function computePrescriptionStatus(
  items: PrescriptionLine[]
): ElectronicPrescription["status"] {
  const totalPrescribed = items.reduce((s, i) => s + i.prescribedQtyBase, 0);
  const totalDispensed = items.reduce((s, i) => s + i.dispensedQtyBase, 0);
  if (totalDispensed <= 0) return "issued";
  if (totalDispensed >= totalPrescribed) return "fully_dispensed";
  return "partially_dispensed";
}

/**
 * Tách phần BHYT chi trả và bệnh nhân đồng chi trả theo danh mục thuốc thuộc phạm vi BHYT.
 */
export function calculateBhytCoverageSplit(
  lines: { item: CatalogItem; lineTotal: number }[],
  coverageType: CoverageType,
  benefitRate: number
): { bhytCoveredAmount: number; patientPayableAmount: number } {
  const gross = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  if (coverageType !== "bhyt" || benefitRate <= 0) {
    return { bhytCoveredAmount: 0, patientPayableAmount: gross };
  }
  const safeRate = Math.min(100, Math.max(0, benefitRate)) / 100;
  let bhytCovered = 0;
  for (const l of lines) {
    if (l.item.isBhytCovered) {
      bhytCovered += Math.round(l.lineTotal * safeRate);
    }
  }
  return {
    bhytCoveredAmount: bhytCovered,
    patientPayableAmount: Math.max(0, gross - bhytCovered),
  };
}

/**
 * Lọc thông tin cá nhân và chuyển đơn điện tử HIS sang bản nháp Thẻ uống thuốc ẩn danh.
 */
export function buildAnonymousMedCardFromRx(
  rx: ElectronicPrescription
): AnonymousMedCardDraft {
  return {
    packLabel: `Đơn ${rx.rxCode}`,
    items: rx.items.map((line) => ({
      name: `${line.tradeName} (${line.strengthText})`,
      morning: line.dosage.morning,
      noon: line.dosage.noon,
      afternoon: line.dosage.afternoon,
      evening: line.dosage.evening,
      timing: line.dosage.mealTiming || "Sau ăn",
      note: line.dosage.usageNote,
    })),
  };
}

/**
 * Chuyển hóa đơn POS sang bản nháp Thẻ uống thuốc ẩn danh;
 * nếu hóa đơn có gắn đơn HIS thì giữ nguyên liều 4 buổi bác sĩ đã kê.
 */
export function buildAnonymousMedCardFromInvoice(
  invoiceNo: string,
  lines: { itemId: string; tradeName: string; strengthText: string }[],
  linkedRx?: ElectronicPrescription | null
): AnonymousMedCardDraft {
  return {
    packLabel: `Phiếu ${invoiceNo}`,
    items: lines.map((line) => {
      const rxMatch = linkedRx?.items.find((i) => i.itemId === line.itemId);
      return {
        name: `${line.tradeName} (${line.strengthText})`,
        morning: rxMatch?.dosage.morning ?? "",
        noon: rxMatch?.dosage.noon ?? "",
        afternoon: rxMatch?.dosage.afternoon ?? "",
        evening: rxMatch?.dosage.evening ?? "",
        timing: rxMatch?.dosage.mealTiming ?? "Sau ăn",
        note: rxMatch?.dosage.usageNote ?? "",
      };
    }),
  };
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return formatLocalIsoDate(d);
}

// Dữ liệu mẫu khởi tạo để kiểm thử ngay luồng HIS → POS
const INITIAL_ENCOUNTERS: HisEncounter[] = [
  {
    id: "enc-seed-1",
    encounterCode: "KB-261211-001",
    patientRefCode: "BN-00412",
    coverageType: "bhyt",
    bhytCardNo: "DN4792600123456",
    bhytBenefitRate: 80,
    allergies: [],
    vitals: {
      bpSys: "125",
      bpDia: "78",
      heartRate: "84",
      tempC: "38.2",
      spo2: "98",
      weightKg: "62",
      heightCm: "166",
    },
    chiefComplaint: "Đau họng, sốt nhẹ 2 ngày, ho đờm đục",
    icd10Primary: "J02.9",
    icd10Secondary: ["R50.9"],
    labOrders: [
      {
        id: "lab-seed-1",
        code: "CBC",
        name: "Tổng phân tích tế bào máu (CBC)",
        status: "resulted",
        resultText: "WBC 11.8",
        unit: "G/L",
        abnormalFlag: "high",
      },
    ],
    clinicalNote: "Họng sung huyết, amydal có chấm mủ nhẹ. Kê kháng sinh + hạ sốt.",
    status: "prescribed",
    practitionerCode: "BS-001928-HCM",
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: "enc-seed-2",
    encounterCode: "KB-261211-002",
    patientRefCode: "BN-00419",
    coverageType: "bhyt",
    bhytCardNo: "079088001234",
    bhytBenefitRate: 95,
    allergies: ["Amoxicillin"],
    vitals: {
      bpSys: "138",
      bpDia: "86",
      heartRate: "76",
      tempC: "36.7",
      spo2: "99",
      weightKg: "68",
      heightCm: "164",
    },
    chiefComplaint: "Ợ chua, nóng rát thượng vị sau ăn, tiền sử đái tháo đường",
    icd10Primary: "K21.9",
    icd10Secondary: ["E11.9"],
    labOrders: [],
    clinicalNote: "Lưu ý dị ứng Amoxicillin. Cần xét nghiệm Creatinin kiểm tra chức năng thận.",
    status: "waiting",
    practitionerCode: "BS-001928-HCM",
    createdAt: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
  },
];

const augItem = SEED_CATALOG_ITEMS.find((i) => i.id === "item-augmentin-1g");
const paraItem = SEED_CATALOG_ITEMS.find((i) => i.id === "item-para-500");

const INITIAL_PRESCRIPTIONS: ElectronicPrescription[] =
  augItem && paraItem
    ? [
        {
          id: "rx-seed-1",
          rxCode: "DT-261211-001",
          nationalRxCode: generateNationalRxCode(1),
          encounterId: "enc-seed-1",
          encounterCode: "KB-261211-001",
          patientRefCode: "BN-00412",
          coverageType: "bhyt",
          bhytBenefitRate: 80,
          allergies: [],
          prescriberCode: "BS-001928-HCM",
          diagnosisSummary: "J02.9 - Viêm họng cấp, không đặc hiệu",
          validUntil: addDaysIso(5),
          status: "issued",
          syncStatus: "synced",
          createdAt: new Date(Date.now() - 20 * 60 * 1000).toISOString(),
          items: [
            {
              id: "rxl-seed-1",
              itemId: augItem.id,
              tradeName: augItem.tradeName,
              strengthText: augItem.strengthText,
              baseUnit: augItem.baseUnit,
              prescribedQtyBase: 14,
              dispensedQtyBase: 0,
              dosage: {
                morning: "1 viên",
                noon: "",
                afternoon: "",
                evening: "1 viên",
                mealTiming: "Trong bữa ăn",
                usageNote: "Uống đủ 7 ngày, không tự ý ngưng thuốc",
              },
            },
            {
              id: "rxl-seed-2",
              itemId: paraItem.id,
              tradeName: paraItem.tradeName,
              strengthText: paraItem.strengthText,
              baseUnit: paraItem.baseUnit,
              prescribedQtyBase: 10,
              dispensedQtyBase: 0,
              dosage: {
                morning: "",
                noon: "",
                afternoon: "",
                evening: "",
                mealTiming: "Khi sốt / đau",
                usageNote: "Uống 1 viên khi sốt ≥ 38.5°C, cách nhau 4–6 giờ",
              },
            },
          ],
        },
      ]
    : [];

type StoreListener = () => void;

class PharmaLiveStore {
  private encounters: HisEncounter[] = [...INITIAL_ENCOUNTERS];
  private prescriptions: ElectronicPrescription[] = [...INITIAL_PRESCRIPTIONS];
  private activeEncounterId: string =
    INITIAL_ENCOUNTERS[1]?.id ?? INITIAL_ENCOUNTERS[0]?.id ?? "";
  private draftRxByEncounterId: Record<string, HisDraftRxItem[]> = {};
  private posState: PosLiveState = {
    lots: SEED_INVENTORY_LOTS.map((l) => ({ ...l })),
    shift: {
      id: "shift-init-1",
      shiftCode: "CA-01",
      cashierName: "Dược sĩ Trực quầy",
      openedAt: new Date().toISOString(),
      openingCash: 1000000,
      status: "open",
    },
    invoices: [],
    ledger: [],
    auditLogs: [
      {
        id: "aud-open-1",
        createdAt: new Date().toISOString(),
        action: "OPEN_SHIFT",
        refCode: "CA-01",
        summary: "Mở ca quầy thuốc · Tiền mặt đầu két 1.000.000₫",
      },
    ],
  };
  private pendingPosRxId: string | null = null;
  private pendingMedCardDraft: AnonymousMedCardDraft | null = null;
  private pendingCalcDraft: AnonymousCalcDraft | null = null;
  private listeners = new Set<StoreListener>();

  subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  getEncounters(): HisEncounter[] {
    return this.encounters;
  }

  getPrescriptions(): ElectronicPrescription[] {
    return this.prescriptions;
  }

  getActiveEncounterId(): string {
    return this.activeEncounterId;
  }

  setActiveEncounterId(id: string) {
    this.activeEncounterId = id;
    this.emit();
  }

  getDraftRxItems(encounterId: string): HisDraftRxItem[] {
    return this.draftRxByEncounterId[encounterId] ?? [];
  }

  setDraftRxItems(encounterId: string, items: HisDraftRxItem[]) {
    this.draftRxByEncounterId = {
      ...this.draftRxByEncounterId,
      [encounterId]: items,
    };
    this.emit();
  }

  getPosState(): PosLiveState {
    return this.posState;
  }

  updatePosState(patch: Partial<PosLiveState>) {
    this.posState = { ...this.posState, ...patch };
    this.emit();
  }

  getPendingPosRxId(): string | null {
    return this.pendingPosRxId;
  }

  setPendingPosRxId(rxId: string | null) {
    this.pendingPosRxId = rxId;
    this.emit();
  }

  getPendingMedCardDraft(): AnonymousMedCardDraft | null {
    return this.pendingMedCardDraft;
  }

  setPendingMedCardDraft(draft: AnonymousMedCardDraft | null) {
    this.pendingMedCardDraft = draft;
    this.emit();
  }

  getPendingCalcDraft(): AnonymousCalcDraft | null {
    return this.pendingCalcDraft;
  }

  setPendingCalcDraft(draft: AnonymousCalcDraft | null) {
    this.pendingCalcDraft = draft;
    this.emit();
  }

  addEncounter(encounter: HisEncounter) {
    this.encounters = [encounter, ...this.encounters];
    this.emit();
  }

  updateEncounter(id: string, patch: Partial<HisEncounter>) {
    this.encounters = this.encounters.map((enc) =>
      enc.id === id ? { ...enc, ...patch } : enc
    );
    this.emit();
  }

  issuePrescription(rx: ElectronicPrescription) {
    this.prescriptions = [rx, ...this.prescriptions];
    this.encounters = this.encounters.map((enc) =>
      enc.id === rx.encounterId ? { ...enc, status: "prescribed" } : enc
    );
    this.emit();
  }

  /**
   * Ghi nhận cấp phát thuốc từ POS (hỗ trợ cấp một phần hoặc cấp đủ),
   * chặn cứng mọi trường hợp vượt tổng số lượng bác sĩ đã kê.
   */
  recordRxDispense(
    rxId: string,
    dispensedBaseByItemId: Record<string, number>
  ): { ok: boolean; error?: string; rx?: ElectronicPrescription } {
    const target = this.prescriptions.find((p) => p.id === rxId);
    if (!target) return { ok: false, error: "Không tìm thấy đơn thuốc điện tử." };
    if (target.status === "cancelled") {
      return { ok: false, error: "Đơn thuốc đã bị hủy, không thể cấp phát." };
    }
    const todayIso = formatLocalIsoDate();
    if (target.validUntil && target.validUntil < todayIso) {
      return {
        ok: false,
        error: `Đơn thuốc ${target.rxCode} đã quá hạn hiệu lực (${target.validUntil}), không thể cấp phát.`,
      };
    }

    for (const line of target.items) {
      const addQty = dispensedBaseByItemId[line.itemId] ?? 0;
      if (addQty < 0) {
        return { ok: false, error: "Số lượng cấp phát không hợp lệ." };
      }
      if (line.dispensedQtyBase + addQty > line.prescribedQtyBase) {
        return {
          ok: false,
          error: `Vượt hạn mức đơn đối với ${line.tradeName} (còn được cấp tối đa ${getPrescriptionRemainingBase(line)} ${line.baseUnit}).`,
        };
      }
    }

    const updatedItems = target.items.map((line) => ({
      ...line,
      dispensedQtyBase:
        line.dispensedQtyBase + (dispensedBaseByItemId[line.itemId] ?? 0),
    }));
    const nextStatus = computePrescriptionStatus(updatedItems);
    const updatedRx: ElectronicPrescription = {
      ...target,
      items: updatedItems,
      status: nextStatus,
    };

    this.prescriptions = this.prescriptions.map((p) =>
      p.id === rxId ? updatedRx : p
    );
    if (nextStatus === "fully_dispensed") {
      this.encounters = this.encounters.map((enc) =>
        enc.id === target.encounterId ? { ...enc, status: "completed" } : enc
      );
    }
    this.emit();
    return { ok: true, rx: updatedRx };
  }

  /**
   * Hoàn lại hạn mức cấp phát khi hóa đơn gắn đơn thuốc bị hủy (Void) tại POS.
   */
  revertRxDispense(
    rxId: string,
    dispensedBaseByItemId: Record<string, number>
  ) {
    const target = this.prescriptions.find((p) => p.id === rxId);
    if (!target) return;

    const updatedItems = target.items.map((line) => ({
      ...line,
      dispensedQtyBase: Math.max(
        0,
        line.dispensedQtyBase - (dispensedBaseByItemId[line.itemId] ?? 0)
      ),
    }));
    const nextStatus = computePrescriptionStatus(updatedItems);
    this.prescriptions = this.prescriptions.map((p) =>
      p.id === rxId ? { ...p, items: updatedItems, status: nextStatus } : p
    );
    if (nextStatus !== "fully_dispensed") {
      this.encounters = this.encounters.map((enc) =>
        enc.id === target.encounterId && enc.status === "completed"
          ? { ...enc, status: "prescribed" }
          : enc
      );
    }
    this.emit();
  }
}

export const pharmaLiveStore = new PharmaLiveStore();