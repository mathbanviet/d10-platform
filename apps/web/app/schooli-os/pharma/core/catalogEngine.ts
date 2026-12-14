import {
  CatalogItem,
  ClinicalSafetyAlert,
  FefoAllocationPlan,
  FefoAllocationSlice,
  InventoryLot,
  UnitConversion,
} from "./types";

const NEAR_EXPIRY_DAYS_THRESHOLD = 90;

function diffDaysFromToday(isoDate: string, referenceDate = new Date()): number {
  const target = new Date(`${isoDate}T00:00:00`);
  const ref = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffMs = target.getTime() - ref.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

/**
 * Quy đổi số lượng bán (VD: 2 Vỉ) sang số lượng đơn vị cơ sở (VD: 20 Viên).
 */
export function toBaseQuantity(
  item: CatalogItem,
  unitName: string,
  qty: number
): { baseQty: number; unit: UnitConversion } | null {
  if (!Number.isFinite(qty) || qty <= 0) return null;
  const unit = item.units.find((u) => u.unitName === unitName);
  if (!unit) return null;
  const baseQty = Math.round(qty * unit.factorToBase);
  if (baseQty <= 0) return null;
  return { baseQty, unit };
}

/**
 * Phân bổ tồn kho theo quy tắc FEFO (First-Expired, First-Out).
 * Khóa cứng lô đã hết hạn hoặc đang cách ly/thu hồi.
 */
export function allocateLotsFefo(
  itemId: string,
  requiredBaseQty: number,
  lots: InventoryLot[],
  referenceDate = new Date()
): FefoAllocationPlan {
  let remaining = Math.max(0, Math.round(requiredBaseQty));
  let blockedExpiredLotsCount = 0;

  const eligible = lots
    .filter((lot) => lot.itemId === itemId)
    .filter((lot) => {
      const daysLeft = diffDaysFromToday(lot.expiryDate, referenceDate);
      if (daysLeft <= 0) {
        if (lot.qtyOnHandBase > 0) blockedExpiredLotsCount += 1;
        return false;
      }
      return (
        lot.status === "active" &&
        lot.qtyOnHandBase - lot.qtyReservedBase > 0
      );
    })
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));

  const slices: FefoAllocationSlice[] = [];
  let allocatedTotalBase = 0;

  for (const lot of eligible) {
    if (remaining <= 0) break;
    const available = lot.qtyOnHandBase - lot.qtyReservedBase;
    const take = Math.min(remaining, available);
    const daysToExpiry = diffDaysFromToday(lot.expiryDate, referenceDate);

    slices.push({
      lotId: lot.id,
      lotNumber: lot.lotNumber,
      expiryDate: lot.expiryDate,
      allocatedBaseQty: take,
      daysToExpiry,
      nearExpiryWarning: daysToExpiry <= NEAR_EXPIRY_DAYS_THRESHOLD,
    });

    allocatedTotalBase += take;
    remaining -= take;
  }

  return {
    itemId,
    requiredBaseQty: Math.max(0, Math.round(requiredBaseQty)),
    allocatedTotalBase,
    shortageBaseQty: remaining,
    slices,
    blockedExpiredLotsCount,
  };
}

/**
 * Quét an toàn lâm sàng tức thời trên giỏ POS / đơn thuốc HIS:
 * 1. Bắt trùng hoạt chất giữa các thuốc khác tên thương mại (nguy cơ quá liều).
 * 2. Bắt khớp tiền sử dị ứng hoạt chất.
 * 3. Nhắc thuốc kê đơn, kháng sinh, thuốc kiểm soát đặc biệt, dây chuyền lạnh.
 */
export function evaluateCartSafety(
  items: CatalogItem[],
  patientAllergyKeywords: string[] = []
): ClinicalSafetyAlert[] {
  const alerts: ClinicalSafetyAlert[] = [];

  // Khử trùng lặp theo item.id khi cùng 1 thuốc xuất hiện ở nhiều dòng giỏ (khác đơn vị)
  const uniqueItems: CatalogItem[] = [];
  const seenItemIds = new Set<string>();
  for (const item of items) {
    if (!seenItemIds.has(item.id)) {
      seenItemIds.add(item.id);
      uniqueItems.push(item);
    }
  }

  // 1. Trùng hoạt chất (Ingredient Duplication)
  const ingredientMap = new Map<string, { innName: string; itemIds: Set<string>; tradeNames: Set<string> }>();
  for (const item of uniqueItems) {
    for (const ing of item.ingredients) {
      const key = ing.ingredientId;
      const existing = ingredientMap.get(key) ?? {
        innName: ing.innName,
        itemIds: new Set<string>(),
        tradeNames: new Set<string>(),
      };
      existing.itemIds.add(item.id);
      existing.tradeNames.add(item.tradeName);
      ingredientMap.set(key, existing);
    }
  }

  for (const entry of ingredientMap.values()) {
    if (entry.itemIds.size >= 2) {
      alerts.push({
        severity: "danger",
        code: "DUPLICATE_INGREDIENT",
        message: `Trùng hoạt chất ${entry.innName} giữa: ${Array.from(entry.tradeNames).join(" & ")}. Nguy cơ quá liều — rà soát trước khi cấp phát.`,
        affectedItemIds: Array.from(entry.itemIds),
      });
    }
  }

  // 2. Kiểm tra dị ứng (yêu cầu từ khóa tối thiểu 2 ký tự; 2 ký tự khớp nguyên từ để tránh báo giả)
  const normalizedAllergies = patientAllergyKeywords
    .map((k) => k.trim().toLowerCase())
    .filter((k) => k.length >= 2);

  if (normalizedAllergies.length > 0) {
    for (const item of uniqueItems) {
      const matchedIng = item.ingredients.find((ing) => {
        const innLower = ing.innName.toLowerCase();
        const innTokens = innLower.split(/[\s/+,-]+/).filter(Boolean);
        return normalizedAllergies.some((kw) =>
          kw.length === 2
            ? innTokens.includes(kw)
            : innLower.includes(kw) || kw.includes(innLower)
        );
      });
      if (matchedIng) {
        alerts.push({
          severity: "danger",
          code: "ALLERGY_MATCH",
          message: `CẢNH BÁO DỊ ỨNG: ${item.tradeName} chứa ${matchedIng.innName} khớp tiền sử dị ứng đã khai báo.`,
          affectedItemIds: [item.id],
        });
      }
    }
  }

  // 3. Phân nhóm kiểm soát & bảo quản
  for (const item of uniqueItems) {
    if (
      item.controlClass === "narcotic" ||
      item.controlClass === "psychotropic" ||
      item.controlClass === "precursor"
    ) {
      alerts.push({
        severity: "danger",
        code: "CONTROLLED_SUBSTANCE",
        message: `${item.tradeName} thuộc nhóm kiểm soát đặc biệt (${item.controlClass}) — bắt buộc kiểm tra đơn chuẩn và lưu sổ theo dõi.`,
        affectedItemIds: [item.id],
      });
    } else if (item.controlClass === "antibiotic" || item.controlClass === "rx") {
      alerts.push({
        severity: "warn",
        code: "RX_REQUIRED",
        message: `${item.tradeName} là thuốc kê đơn (${item.controlClass === "antibiotic" ? "Kháng sinh" : "Rx"}) — cần đối chiếu đơn bác sĩ.`,
        affectedItemIds: [item.id],
      });
    }

    if (item.storageTemp === "cold_2_8") {
      alerts.push({
        severity: "info",
        code: "COLD_CHAIN",
        message: `${item.tradeName} yêu cầu bảo quản lạnh 2–8°C — cấp kèm túi giữ nhiệt khi giao khách.`,
        affectedItemIds: [item.id],
      });
    }
  }

  return alerts;
}

/**
 * Dữ liệu danh mục & lô hàng mẫu chuẩn hóa (dùng cho demo POS/HIS và test FEFO)
 */
export const SEED_CATALOG_ITEMS: CatalogItem[] = [
  {
    id: "item-para-500",
    sku: "DRG-PARA500",
    barcode: "8934673001015",
    nationalDrugCode: "VD-32104-24",
    registrationNo: "VD-32104-24",
    tradeName: "Hapacol 500",
    dosageForm: "Viên nén",
    strengthText: "500mg",
    manufacturer: "DHG Pharma",
    itemKind: "drug",
    controlClass: "otc",
    storageTemp: "room_15_30",
    baseUnit: "viên",
    vatRate: 5,
    minStockBase: 100,
    isBhytCovered: true,
    ingredients: [
      {
        ingredientId: "ing-paracetamol",
        innName: "Paracetamol",
        strengthValue: 500,
        strengthUnit: "mg",
      },
    ],
    units: [
      { unitName: "Viên", factorToBase: 1, retailPrice: 1200 },
      { unitName: "Vỉ (10 viên)", factorToBase: 10, retailPrice: 11000, isDefaultSale: true },
      { unitName: "Hộp (10 vỉ)", factorToBase: 100, retailPrice: 105000 },
    ],
  },
  {
    id: "item-efferalgan-500",
    sku: "DRG-EFFE500",
    barcode: "8935012002021",
    registrationNo: "VN-22918-23",
    tradeName: "Efferalgan 500 Sủi",
    dosageForm: "Viên nén sủi bọt",
    strengthText: "500mg",
    manufacturer: "UPSA",
    itemKind: "drug",
    controlClass: "otc",
    storageTemp: "room_15_30",
    baseUnit: "viên",
    vatRate: 5,
    minStockBase: 40,
    isBhytCovered: false,
    ingredients: [
      {
        ingredientId: "ing-paracetamol",
        innName: "Paracetamol",
        strengthValue: 500,
        strengthUnit: "mg",
      },
    ],
    units: [
      { unitName: "Viên", factorToBase: 1, retailPrice: 3800 },
      { unitName: "Tuýp (16 viên)", factorToBase: 16, retailPrice: 58000, isDefaultSale: true },
    ],
  },
  {
    id: "item-augmentin-1g",
    sku: "DRG-AUG1000",
    barcode: "8935012003099",
    nationalDrugCode: "VN-21560-24",
    registrationNo: "VN-21560-24",
    tradeName: "Augmentin 1g",
    dosageForm: "Viên nén bao phim",
    strengthText: "875mg/125mg",
    manufacturer: "GSK",
    itemKind: "drug",
    controlClass: "antibiotic",
    storageTemp: "room_15_30",
    baseUnit: "viên",
    vatRate: 5,
    minStockBase: 28,
    isBhytCovered: true,
    ingredients: [
      {
        ingredientId: "ing-amoxicillin",
        innName: "Amoxicillin",
        strengthValue: 875,
        strengthUnit: "mg",
      },
      {
        ingredientId: "ing-clavulanic",
        innName: "Acid Clavulanic",
        strengthValue: 125,
        strengthUnit: "mg",
      },
    ],
    units: [
      { unitName: "Viên", factorToBase: 1, retailPrice: 18500 },
      { unitName: "Vỉ (7 viên)", factorToBase: 7, retailPrice: 126000 },
      { unitName: "Hộp (14 viên)", factorToBase: 14, retailPrice: 245000, isDefaultSale: true },
    ],
  },
  {
    id: "item-omeprazole-20",
    sku: "DRG-OMEP20",
    barcode: "8934673004054",
    registrationNo: "VD-28901-23",
    tradeName: "Omeprazol 20mg Domesco",
    dosageForm: "Viên nang cứng",
    strengthText: "20mg",
    manufacturer: "Domesco",
    itemKind: "drug",
    controlClass: "rx",
    storageTemp: "room_15_30",
    baseUnit: "viên",
    vatRate: 5,
    minStockBase: 60,
    isBhytCovered: true,
    ingredients: [
      {
        ingredientId: "ing-omeprazole",
        innName: "Omeprazole",
        strengthValue: 20,
        strengthUnit: "mg",
      },
    ],
    units: [
      { unitName: "Viên", factorToBase: 1, retailPrice: 2200 },
      { unitName: "Vỉ (14 viên)", factorToBase: 14, retailPrice: 29000, isDefaultSale: true },
      { unitName: "Hộp (28 viên)", factorToBase: 28, retailPrice: 56000 },
    ],
  },
  {
    id: "item-insulin-pen",
    sku: "DRG-INS-PEN",
    barcode: "8935012008810",
    registrationNo: "QLSP-1102-24",
    tradeName: "Insulin Aspart Bút tiêm 100UI/mL",
    dosageForm: "Bút tiêm nạp sẵn 3mL",
    strengthText: "100 UI/mL",
    manufacturer: "Novo Nordisk",
    itemKind: "drug",
    controlClass: "cold_chain",
    storageTemp: "cold_2_8",
    baseUnit: "bút",
    vatRate: 5,
    minStockBase: 5,
    isBhytCovered: true,
    ingredients: [
      {
        ingredientId: "ing-insulin-aspart",
        innName: "Insulin Aspart",
        strengthValue: 300,
        strengthUnit: "UI",
      },
    ],
    units: [
      { unitName: "Bút tiêm", factorToBase: 1, retailPrice: 185000, isDefaultSale: true },
      { unitName: "Hộp (5 bút)", factorToBase: 5, retailPrice: 910000 },
    ],
  },
];

export const SEED_INVENTORY_LOTS: InventoryLot[] = [
  // Lô hết hạn để kiểm tra bộ khóa chặn xuất
  {
    id: "lot-para-exp",
    facilityId: "fac-main",
    itemId: "item-para-500",
    lotNumber: "P2401A",
    expiryDate: "2026-10-15",
    costPriceBase: 720,
    qtyOnHandBase: 20,
    qtyReservedBase: 0,
    status: "active",
  },
  // Lô cận date (< 90 ngày) — FEFO phải ưu tiên xuất trước kèm cảnh báo
  {
    id: "lot-para-near",
    facilityId: "fac-main",
    itemId: "item-para-500",
    lotNumber: "P2503B",
    expiryDate: "2027-02-20",
    costPriceBase: 750,
    qtyOnHandBase: 15,
    qtyReservedBase: 0,
    status: "active",
  },
  // Lô date xa — tự động nối tiếp khi lô cận date hết
  {
    id: "lot-para-fresh",
    facilityId: "fac-main",
    itemId: "item-para-500",
    lotNumber: "P2609C",
    expiryDate: "2028-09-30",
    costPriceBase: 780,
    qtyOnHandBase: 250,
    qtyReservedBase: 0,
    status: "active",
  },
  {
    id: "lot-effe-1",
    facilityId: "fac-main",
    itemId: "item-efferalgan-500",
    lotNumber: "EF2605",
    expiryDate: "2028-05-31",
    costPriceBase: 2600,
    qtyOnHandBase: 80,
    qtyReservedBase: 0,
    status: "active",
  },
  {
    id: "lot-aug-1",
    facilityId: "fac-main",
    itemId: "item-augmentin-1g",
    lotNumber: "AG2608",
    expiryDate: "2027-11-30",
    costPriceBase: 13800,
    qtyOnHandBase: 56,
    qtyReservedBase: 0,
    status: "active",
  },
  {
    id: "lot-omep-1",
    facilityId: "fac-main",
    itemId: "item-omeprazole-20",
    lotNumber: "OM2607",
    expiryDate: "2028-04-15",
    costPriceBase: 1200,
    qtyOnHandBase: 140,
    qtyReservedBase: 0,
    status: "active",
  },
  {
    id: "lot-ins-1",
    facilityId: "fac-main",
    itemId: "item-insulin-pen",
    lotNumber: "IN2611",
    expiryDate: "2027-08-31",
    costPriceBase: 148000,
    qtyOnHandBase: 12,
    qtyReservedBase: 0,
    status: "active",
  },
];