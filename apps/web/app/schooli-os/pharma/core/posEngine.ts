import {
  CatalogItem,
  ClinicalSafetyAlert,
  FefoAllocationPlan,
  FefoAllocationSlice,
  InventoryLot,
  UnitConversion,
} from "./types";
import {
  allocateLotsFefo,
  evaluateCartSafety,
  toBaseQuantity,
} from "./catalogEngine";

export type PaymentMethod = "cash" | "vietqr" | "card";

export interface PosCartLine {
  lineId: string;
  itemId: string;
  unitName: string;
  qty: number;
}

export interface PosEvaluatedLine {
  lineId: string;
  item: CatalogItem;
  unit: UnitConversion;
  qty: number;
  baseQty: number;
  unitPrice: number;
  lineTotal: number;
  vatIncluded: number;
  fefoPlan: FefoAllocationPlan;
}

export interface PosCartEvaluation {
  lines: PosEvaluatedLine[];
  subtotal: number;
  discountAmount: number;
  grandTotal: number;
  vatIncludedTotal: number;
  safetyAlerts: ClinicalSafetyAlert[];
  hasShortage: boolean;
  hasCriticalClinicalAlert: boolean;
}

export interface PosInvoiceLineSnapshot {
  itemId: string;
  tradeName: string;
  strengthText: string;
  soldUnitName: string;
  soldQty: number;
  baseQty: number;
  unitPrice: number;
  lineTotal: number;
  lotSlices: FefoAllocationSlice[];
}

export interface PosInvoice {
  id: string;
  invoiceNo: string;
  shiftId: string;
  createdAt: string;
  paymentMethod: PaymentMethod;
  subtotal: number;
  discountAmount: number;
  grandTotal: number;
  vatIncludedTotal: number;
  cashReceived?: number;
  changeDue?: number;
  status: "completed" | "voided";
  einvoiceStatus: "pending" | "issued" | "cancelled";
  voidReason?: string;
  voidedAt?: string;
  clinicalOverrideConfirmed: boolean;
  rxId?: string;
  rxCode?: string;
  bhytCoveredAmount?: number;
  lines: PosInvoiceLineSnapshot[];
}

export interface PosLedgerEntry {
  id: string;
  createdAt: string;
  movementType: "pos_sale" | "customer_return";
  itemId: string;
  tradeName: string;
  lotId: string;
  lotNumber: string;
  qtyDeltaBase: number;
  balanceAfterBase: number;
  refInvoiceNo: string;
  note: string;
}

export interface PosAuditLog {
  id: string;
  createdAt: string;
  action:
    | "OPEN_SHIFT"
    | "CREATE_INVOICE"
    | "VOID_INVOICE"
    | "CLOSE_SHIFT";
  refCode: string;
  summary: string;
  reason?: string;
}

export interface PosShift {
  id: string;
  shiftCode: string;
  cashierName: string;
  openedAt: string;
  closedAt?: string;
  openingCash: number;
  countedCash?: number;
  varianceNote?: string;
  status: "open" | "closed";
}

export interface ShiftReconciliation {
  completedCount: number;
  voidedCount: number;
  cashSales: number;
  vietqrSales: number;
  cardSales: number;
  totalRevenue: number;
  expectedCash: number;
  countedCash: number | null;
  variance: number | null;
}

export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString("vi-VN")}₫`;
}

export function getUsableStockBase(
  itemId: string,
  lots: InventoryLot[],
  referenceDate = new Date()
): { usableBase: number; expiredBlockedBase: number; nearExpiryBase: number } {
  const ref = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  ).getTime();

  let usableBase = 0;
  let expiredBlockedBase = 0;
  let nearExpiryBase = 0;

  for (const lot of lots) {
    if (lot.itemId !== itemId) continue;
    const available = Math.max(0, lot.qtyOnHandBase - lot.qtyReservedBase);
    if (available <= 0) continue;

    const expMs = new Date(`${lot.expiryDate}T00:00:00`).getTime();
    const daysLeft = Math.floor((expMs - ref) / (1000 * 60 * 60 * 24));

    if (daysLeft <= 0 || lot.status !== "active") {
      expiredBlockedBase += available;
    } else {
      usableBase += available;
      if (daysLeft <= 90) nearExpiryBase += available;
    }
  }

  return { usableBase, expiredBlockedBase, nearExpiryBase };
}

/**
 * Đánh giá toàn bộ giỏ POS: quy đổi đơn vị, tách lô FEFO tuần tự không trùng lô,
 * tính VAT đã gồm trong giá bán lẻ, và chạy quét an toàn lâm sàng.
 */
export function evaluatePosCart(
  cart: PosCartLine[],
  catalog: CatalogItem[],
  lots: InventoryLot[],
  rawDiscount: number,
  allergyKeywords: string[],
  referenceDate = new Date()
): PosCartEvaluation {
  const workingLots: InventoryLot[] = lots.map((l) => ({ ...l }));
  const evaluatedLines: PosEvaluatedLine[] = [];
  const itemsInCart: CatalogItem[] = [];

  for (const line of cart) {
    const item = catalog.find((c) => c.id === line.itemId);
    if (!item) continue;

    const conv = toBaseQuantity(item, line.unitName, line.qty);
    if (!conv) continue;

    const fefoPlan = allocateLotsFefo(
      item.id,
      conv.baseQty,
      workingLots,
      referenceDate
    );

    // Khấu trừ tạm trên bản sao workingLots để dòng sau (nếu cùng thuốc) không cấp đè lô
    for (const slice of fefoPlan.slices) {
      const target = workingLots.find((l) => l.id === slice.lotId);
      if (target) {
        target.qtyOnHandBase = Math.max(
          0,
          target.qtyOnHandBase - slice.allocatedBaseQty
        );
      }
    }

    const lineTotal = Math.round(conv.unit.retailPrice * line.qty);
    const vatIncluded =
      item.vatRate > 0
        ? Math.round(lineTotal - lineTotal / (1 + item.vatRate / 100))
        : 0;

    evaluatedLines.push({
      lineId: line.lineId,
      item,
      unit: conv.unit,
      qty: line.qty,
      baseQty: conv.baseQty,
      unitPrice: conv.unit.retailPrice,
      lineTotal,
      vatIncluded,
      fefoPlan,
    });

    itemsInCart.push(item);
  }

  const subtotal = evaluatedLines.reduce((sum, l) => sum + l.lineTotal, 0);
  const safeDiscount = Math.min(
    subtotal,
    Math.max(0, Number.isFinite(rawDiscount) ? Math.round(rawDiscount) : 0)
  );
  const grandTotal = Math.max(0, subtotal - safeDiscount);
  const rawVatIncludedTotal = evaluatedLines.reduce(
    (sum, l) => sum + l.vatIncluded,
    0
  );
  const vatIncludedTotal =
    subtotal > 0
      ? Math.round(rawVatIncludedTotal * (grandTotal / subtotal))
      : 0;

  const safetyAlerts = evaluateCartSafety(itemsInCart, allergyKeywords);
  const hasShortage = evaluatedLines.some(
    (l) => l.fefoPlan.shortageBaseQty > 0
  );
  const hasCriticalClinicalAlert = safetyAlerts.some(
    (a) => a.code === "ALLERGY_MATCH" || a.code === "DUPLICATE_INGREDIENT"
  );

  return {
    lines: evaluatedLines,
    subtotal,
    discountAmount: safeDiscount,
    grandTotal,
    vatIncludedTotal,
    safetyAlerts,
    hasShortage,
    hasCriticalClinicalAlert,
  };
}

/**
 * Chốt hóa đơn bán lẻ: trừ tồn thực trên từng lotId theo FEFO,
 * sinh bản ghi hóa đơn, sổ cái kho và nhật ký kiểm toán.
 */
export function commitPosSale(params: {
  evaluation: PosCartEvaluation;
  lots: InventoryLot[];
  shift: PosShift;
  paymentMethod: PaymentMethod;
  cashReceived?: number;
  clinicalOverrideConfirmed: boolean;
  sequenceNumber: number;
}): {
  updatedLots: InventoryLot[];
  invoice: PosInvoice;
  ledgerEntries: PosLedgerEntry[];
  auditLog: PosAuditLog;
} {
  const {
    evaluation,
    lots,
    shift,
    paymentMethod,
    cashReceived,
    clinicalOverrideConfirmed,
    sequenceNumber,
  } = params;

  const now = new Date();
  const nowIso = now.toISOString();
  const datePart = `${String(now.getFullYear()).slice(-2)}${String(
    now.getMonth() + 1
  ).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const invoiceNo = `HD-${datePart}-${String(sequenceNumber).padStart(4, "0")}`;
  const invoiceId = `inv-${Date.now()}-${sequenceNumber}`;

  const updatedLots: InventoryLot[] = lots.map((l) => ({ ...l }));
  const ledgerEntries: PosLedgerEntry[] = [];
  const lineSnapshots: PosInvoiceLineSnapshot[] = [];

  for (const line of evaluation.lines) {
    for (const slice of line.fefoPlan.slices) {
      const lot = updatedLots.find((l) => l.id === slice.lotId);
      if (lot) {
        lot.qtyOnHandBase = Math.max(
          0,
          lot.qtyOnHandBase - slice.allocatedBaseQty
        );
        ledgerEntries.push({
          id: `ldg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: nowIso,
          movementType: "pos_sale",
          itemId: line.item.id,
          tradeName: line.item.tradeName,
          lotId: lot.id,
          lotNumber: lot.lotNumber,
          qtyDeltaBase: -slice.allocatedBaseQty,
          balanceAfterBase: lot.qtyOnHandBase,
          refInvoiceNo: invoiceNo,
          note: `Bán lẻ ${line.qty} ${line.unit.unitName}`,
        });
      }
    }

    lineSnapshots.push({
      itemId: line.item.id,
      tradeName: line.item.tradeName,
      strengthText: line.item.strengthText,
      soldUnitName: line.unit.unitName,
      soldQty: line.qty,
      baseQty: line.baseQty,
      unitPrice: line.unitPrice,
      lineTotal: line.lineTotal,
      lotSlices: line.fefoPlan.slices,
    });
  }

  const safeCash =
    paymentMethod === "cash" && Number.isFinite(cashReceived)
      ? Math.max(evaluation.grandTotal, Math.round(cashReceived as number))
      : undefined;

  const invoice: PosInvoice = {
    id: invoiceId,
    invoiceNo,
    shiftId: shift.id,
    createdAt: nowIso,
    paymentMethod,
    subtotal: evaluation.subtotal,
    discountAmount: evaluation.discountAmount,
    grandTotal: evaluation.grandTotal,
    vatIncludedTotal: evaluation.vatIncludedTotal,
    cashReceived: safeCash,
    changeDue: safeCash !== undefined ? safeCash - evaluation.grandTotal : undefined,
    status: "completed",
    einvoiceStatus: "pending",
    clinicalOverrideConfirmed,
    lines: lineSnapshots,
  };

  const auditLog: PosAuditLog = {
    id: `aud-${Date.now()}-${sequenceNumber}`,
    createdAt: nowIso,
    action: "CREATE_INVOICE",
    refCode: invoiceNo,
    summary: `Thanh toán ${formatVnd(invoice.grandTotal)} (${paymentMethod.toUpperCase()}) · ${lineSnapshots.length} dòng thuốc`,
    reason: clinicalOverrideConfirmed
      ? "Dược sĩ đã xác nhận rà soát cảnh báo lâm sàng"
      : undefined,
  };

  return { updatedLots, invoice, ledgerEntries, auditLog };
}

/**
 * Hủy hóa đơn bất biến (Void): không xóa hóa đơn mà chuyển trạng thái voided,
 * hoàn lại đúng số lượng vào đúng từng lô đã xuất và ghi Audit Log.
 */
export function voidPosInvoice(params: {
  invoiceId: string;
  reason: string;
  invoices: PosInvoice[];
  lots: InventoryLot[];
}): {
  updatedInvoices: PosInvoice[];
  updatedLots: InventoryLot[];
  ledgerEntries: PosLedgerEntry[];
  auditLog: PosAuditLog;
} | null {
  const target = params.invoices.find((i) => i.id === params.invoiceId);
  const trimmedReason = params.reason.trim();
  if (!target || target.status !== "completed" || !trimmedReason) return null;

  const nowIso = new Date().toISOString();
  const updatedLots: InventoryLot[] = params.lots.map((l) => ({ ...l }));
  const ledgerEntries: PosLedgerEntry[] = [];

  for (const line of target.lines) {
    for (const slice of line.lotSlices) {
      const lot = updatedLots.find((l) => l.id === slice.lotId);
      if (lot) {
        lot.qtyOnHandBase += slice.allocatedBaseQty;
        ledgerEntries.push({
          id: `ldg-void-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          createdAt: nowIso,
          movementType: "customer_return",
          itemId: line.itemId,
          tradeName: line.tradeName,
          lotId: lot.id,
          lotNumber: lot.lotNumber,
          qtyDeltaBase: slice.allocatedBaseQty,
          balanceAfterBase: lot.qtyOnHandBase,
          refInvoiceNo: target.invoiceNo,
          note: `Hoàn kho do hủy hóa đơn: ${trimmedReason}`,
        });
      }
    }
  }

  const updatedInvoices: PosInvoice[] = params.invoices.map((inv) =>
    inv.id === target.id
      ? {
          ...inv,
          status: "voided",
          einvoiceStatus: "cancelled",
          voidReason: trimmedReason,
          voidedAt: nowIso,
        }
      : inv
  );

  const auditLog: PosAuditLog = {
    id: `aud-void-${Date.now()}`,
    createdAt: nowIso,
    action: "VOID_INVOICE",
    refCode: target.invoiceNo,
    summary: `Hủy hóa đơn ${target.invoiceNo} (${formatVnd(target.grandTotal)}) và hoàn tồn đúng lô FEFO`,
    reason: trimmedReason,
  };

  return { updatedInvoices, updatedLots, ledgerEntries, auditLog };
}

/**
 * Đối soát chốt ca thu ngân 3 lớp (Tiền mặt, VietQR, Thẻ).
 */
export function reconcileShift(
  shift: PosShift,
  invoices: PosInvoice[],
  countedCashInput: number | null
): ShiftReconciliation {
  const shiftInvoices = invoices.filter((i) => i.shiftId === shift.id);
  const completed = shiftInvoices.filter((i) => i.status === "completed");
  const voidedCount = shiftInvoices.filter((i) => i.status === "voided").length;

  let cashSales = 0;
  let vietqrSales = 0;
  let cardSales = 0;

  for (const inv of completed) {
    if (inv.paymentMethod === "cash") cashSales += inv.grandTotal;
    else if (inv.paymentMethod === "vietqr") vietqrSales += inv.grandTotal;
    else if (inv.paymentMethod === "card") cardSales += inv.grandTotal;
  }

  const totalRevenue = cashSales + vietqrSales + cardSales;
  const expectedCash = shift.openingCash + cashSales;
  const countedCash =
    countedCashInput !== null && Number.isFinite(countedCashInput)
      ? Math.round(countedCashInput)
      : null;
  const variance = countedCash !== null ? countedCash - expectedCash : null;

  return {
    completedCount: completed.length,
    voidedCount,
    cashSales,
    vietqrSales,
    cardSales,
    totalRevenue,
    expectedCash,
    countedCash,
    variance,
  };
}