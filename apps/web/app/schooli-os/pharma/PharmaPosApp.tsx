"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { SEED_CATALOG_ITEMS } from "./core/catalogEngine";
import {
  ElectronicPrescription,
  PosLiveState,
  buildAnonymousMedCardFromInvoice,
  calculateBhytCoverageSplit,
  formatCoverageLabel,
  getPrescriptionRemainingBase,
  pharmaLiveStore,
} from "./core/hisEngine";
import { CatalogItem } from "./core/types";
import {
  PaymentMethod,
  PosAuditLog,
  PosCartLine,
  PosInvoice,
  commitPosSale,
  evaluatePosCart,
  formatVnd,
  getUsableStockBase,
  reconcileShift,
  voidPosInvoice,
} from "./core/posEngine";

type PosMainTab = "sell" | "inventory" | "shift";
type InvSubTab = "lots" | "invoices" | "audit";

interface PharmaPosAppProps {
  onOpenAppById?: (id: string) => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseMoneyInput(raw: string): number {
  const digits = raw.replace(/[^0-9]/g, "");
  return digits ? Number(digits) : 0;
}

const CONTROL_LABELS: Record<
  CatalogItem["controlClass"],
  { label: string; bg: string; color: string }
> = {
  otc: { label: "OTC", bg: "#eef2ff", color: "#3730a3" },
  rx: { label: "Kê đơn Rx", bg: "#fef3c7", color: "#92400e" },
  antibiotic: { label: "Kháng sinh Rx", bg: "#ffedd5", color: "#9a3412" },
  narcotic: { label: "Gây nghiện", bg: "#fee2e2", color: "#991b1b" },
  psychotropic: { label: "Hướng thần", bg: "#fee2e2", color: "#991b1b" },
  precursor: { label: "Tiền chất", bg: "#fee2e2", color: "#991b1b" },
  cold_chain: { label: "Lạnh 2–8°C", bg: "#e0f2fe", color: "#075985" },
};

const cardStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e6e0f8",
  borderRadius: 16,
  padding: 12,
  boxShadow: "0 8px 24px rgba(76, 59, 145, 0.06)",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: 10,
  border: "1px solid #d8d0f2",
  background: "#ffffff",
  color: "#251c4a",
  fontSize: 12.5,
  outline: "none",
  boxSizing: "border-box",
};

export default function PharmaPosApp({ onOpenAppById }: PharmaPosAppProps) {
  const [mainTab, setMainTab] = useState<PosMainTab>("sell");
  const [invSubTab, setInvSubTab] = useState<InvSubTab>("lots");

  // Danh mục & Trạng thái POS đồng bộ qua pharmaLiveStore (không mất khi chuyển app)
  const [catalog] = useState<CatalogItem[]>(SEED_CATALOG_ITEMS);
  const [posState, setPosState] = useState<PosLiveState>(() =>
    pharmaLiveStore.getPosState()
  );
  const { lots, shift, invoices, ledger, auditLogs } = posState;

  // Liên thông đơn thuốc điện tử từ Schooli HIS (Chặng 3)
  const [hisPrescriptions, setHisPrescriptions] = useState<
    ElectronicPrescription[]
  >(() => pharmaLiveStore.getPrescriptions());
  const [activeRxId, setActiveRxId] = useState<string | null>(null);

  const [newOpeningCash, setNewOpeningCash] = useState<string>("1000000");
  const [countedCashInput, setCountedCashInput] = useState<string>("");
  const [varianceNote, setVarianceNote] = useState<string>("");

  // Trạng thái bán hàng POS
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [allergyText, setAllergyText] = useState<string>("");
  const [cart, setCart] = useState<PosCartLine[]>([]);
  const [discountInput, setDiscountInput] = useState<string>("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [cashReceivedInput, setCashReceivedInput] = useState<string>("");
  const [clinicalConfirmed, setClinicalConfirmed] = useState<boolean>(false);
  const [toastMsg, setToastMsg] = useState<string>("");
  const [lastCompletedInvoice, setLastCompletedInvoice] =
    useState<PosInvoice | null>(null);

  // Cấu hình VietQR đọc từ localStorage nếu đã lưu ở Ví VietQR
  const [qrBank, setQrBank] = useState<string>("VCB");
  const [qrAccount, setQrAccount] = useState<string>("");
  const [qrAccountName, setQrAccountName] = useState<string>("");

  // Hủy hóa đơn (Void)
  const [voidTargetId, setVoidTargetId] = useState<string | null>(null);
  const [voidReasonInput, setVoidReasonInput] = useState<string>("");

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 3200);
  }, []);

  const loadPrescriptionToCart = useCallback(
    (rx: ElectronicPrescription) => {
      const nextLines: PosCartLine[] = [];
      for (const rxLine of rx.items) {
        const rem = getPrescriptionRemainingBase(rxLine);
        if (rem <= 0) continue;
        const item = catalog.find((c) => c.id === rxLine.itemId);
        const baseUnitObj =
          item?.units.find((u) => u.factorToBase === 1) ?? item?.units[0];
        if (!item || !baseUnitObj) continue;
        nextLines.push({
          lineId: `rx-${rx.id}-${item.id}`,
          itemId: item.id,
          unitName: baseUnitObj.unitName,
          qty: rem,
        });
      }

      if (nextLines.length === 0) {
        showToast(`Đơn ${rx.rxCode} đã được cấp phát đủ số lượng.`);
        return;
      }

      setActiveRxId(rx.id);
      setAllergyText(rx.allergies.join(", "));
      setCart(nextLines);
      setDiscountInput("");
      setCashReceivedInput("");
      setLastCompletedInvoice(null);
      setMainTab("sell");
      showToast(`Đã nạp đơn ${rx.rxCode} (${rx.patientRefCode}) vào giỏ POS.`);
    },
    [catalog, showToast]
  );

  // Đọc VietQR từ localStorage & lắng nghe luồng đơn thuốc HIS
  useEffect(() => {
    try {
      const savedQr = localStorage.getItem("schooli_os_vietqr");
      if (savedQr) {
        const parsed = JSON.parse(savedQr) as {
          bank?: string;
          account?: string;
          name?: string;
        };
        if (parsed.bank) setQrBank(parsed.bank);
        if (parsed.account) setQrAccount(parsed.account);
        if (parsed.name) setQrAccountName(parsed.name);
      }
    } catch {
      // Bỏ qua lỗi bộ nhớ cục bộ
    }

    const syncPendingRx = () => {
      const pendingId = pharmaLiveStore.getPendingPosRxId();
      if (!pendingId) return;
      const rx = pharmaLiveStore
        .getPrescriptions()
        .find((p) => p.id === pendingId);
      pharmaLiveStore.setPendingPosRxId(null);
      if (rx) loadPrescriptionToCart(rx);
    };

    syncPendingRx();

    return pharmaLiveStore.subscribe(() => {
      setHisPrescriptions([...pharmaLiveStore.getPrescriptions()]);
      setPosState({ ...pharmaLiveStore.getPosState() });
      syncPendingRx();
    });
  }, [loadPrescriptionToCart]);

  const activeRx = useMemo(
    () => hisPrescriptions.find((p) => p.id === activeRxId) ?? null,
    [hisPrescriptions, activeRxId]
  );

  const openHisPrescriptions = useMemo(
    () =>
      hisPrescriptions.filter(
        (p) => p.status !== "fully_dispensed" && p.status !== "cancelled"
      ),
    [hisPrescriptions]
  );

  const allergyKeywords = useMemo(
    () =>
      allergyText
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter(Boolean),
    [allergyText]
  );

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter((item) => {
      const matchName = item.tradeName.toLowerCase().includes(q);
      const matchSku = item.sku.toLowerCase().includes(q);
      const matchBarcode = item.barcode?.toLowerCase().includes(q) ?? false;
      const matchIng = item.ingredients.some((i) =>
        i.innName.toLowerCase().includes(q)
      );
      return matchName || matchSku || matchBarcode || matchIng;
    });
  }, [catalog, searchQuery]);

  const evaluation = useMemo(
    () =>
      evaluatePosCart(
        cart,
        catalog,
        lots,
        parseMoneyInput(discountInput),
        allergyKeywords
      ),
    [cart, catalog, lots, discountInput, allergyKeywords]
  );

  const rxItemIds = useMemo(
    () => new Set(activeRx?.items.map((i) => i.itemId) ?? []),
    [activeRx]
  );

  // Tách BHYT chi trả & bệnh nhân đồng chi trả (chỉ áp BHYT cho các thuốc thuộc đơn HIS đang gắn)
  const bhytSplit = useMemo(() => {
    if (!activeRx) {
      return {
        bhytCoveredAmount: 0,
        appliedDiscount: evaluation.discountAmount,
        patientPayableAmount: evaluation.grandTotal,
      };
    }
    const rxLines = evaluation.lines.filter((l) => rxItemIds.has(l.item.id));
    const split = calculateBhytCoverageSplit(
      rxLines.map((l) => ({ item: l.item, lineTotal: l.lineTotal })),
      activeRx.coverageType,
      activeRx.bhytBenefitRate
    );
    const preDiscountPatientPayable = Math.max(
      0,
      evaluation.subtotal - split.bhytCoveredAmount
    );
    const appliedDiscount = Math.min(
      preDiscountPatientPayable,
      evaluation.discountAmount
    );
    return {
      bhytCoveredAmount: split.bhytCoveredAmount,
      appliedDiscount,
      patientPayableAmount: Math.max(
        0,
        preDiscountPatientPayable - appliedDiscount
      ),
    };
  }, [activeRx, rxItemIds, evaluation]);

  // Kiểm tra nhanh các dòng vượt hạn mức còn lại trên đơn HIS (nếu đang gắn đơn)
  const rxLimitViolations = useMemo(() => {
    if (!activeRx) return [];
    const baseByItem: Record<string, number> = {};
    for (const l of evaluation.lines) {
      baseByItem[l.item.id] = (baseByItem[l.item.id] ?? 0) + l.baseQty;
    }
    const errors: string[] = [];
    for (const rxLine of activeRx.items) {
      const requested = baseByItem[rxLine.itemId] ?? 0;
      const remaining = getPrescriptionRemainingBase(rxLine);
      if (requested > remaining) {
        errors.push(
          `${rxLine.tradeName}: đang chọn ${requested} ${rxLine.baseUnit}, vượt hạn mức còn lại của đơn (${remaining} ${rxLine.baseUnit}).`
        );
      }
    }
    return errors;
  }, [activeRx, evaluation.lines]);

  // Tự reset ô xác nhận cảnh báo lâm sàng khi nội dung giỏ hoặc dị ứng thay đổi
  useEffect(() => {
    setClinicalConfirmed(false);
  }, [cart, allergyText, activeRxId]);

  const shiftReport = useMemo(
    () =>
      reconcileShift(
        shift,
        invoices,
        countedCashInput.trim() ? parseMoneyInput(countedCashInput) : null
      ),
    [shift, invoices, countedCashInput]
  );

  const handleAddToCart = (item: CatalogItem) => {
    if (shift.status !== "open") {
      showToast("Ca đang đóng — hãy mở ca mới ở tab Chốt ca trước khi bán.");
      return;
    }
    const defaultUnit =
      item.units.find((u) => u.isDefaultSale) ?? item.units[0];
    if (!defaultUnit) return;

    setLastCompletedInvoice(null);
    setCart((prev) => {
      const existing = prev.find(
        (l) => l.itemId === item.id && l.unitName === defaultUnit.unitName
      );
      if (existing) {
        return prev.map((l) =>
          l.lineId === existing.lineId ? { ...l, qty: l.qty + 1 } : l
        );
      }
      return [
        ...prev,
        {
          lineId: `${item.id}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          itemId: item.id,
          unitName: defaultUnit.unitName,
          qty: 1,
        },
      ];
    });
  };

  const handleBarcodeEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter") return;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    const exactMatch = catalog.find(
      (i) => i.barcode?.toLowerCase() === q || i.sku.toLowerCase() === q
    );
    const firstFound = exactMatch ?? filteredCatalog[0];
    if (firstFound) {
      handleAddToCart(firstFound);
      setSearchQuery("");
      showToast(`Đã thêm ${firstFound.tradeName} vào giỏ.`);
    }
  };

  const updateCartLine = (lineId: string, patch: Partial<PosCartLine>) => {
    setCart((prev) =>
      prev.map((l) => (l.lineId === lineId ? { ...l, ...patch } : l))
    );
  };

  const removeCartLine = (lineId: string) => {
    setCart((prev) => prev.filter((l) => l.lineId !== lineId));
  };

  const printInvoiceK80 = (inv: PosInvoice) => {
    const win = window.open("", "_blank", "width=420,height=720");
    if (!win) return;

    const linesHtml = inv.lines
      .map((l) => {
        const lotInfo = l.lotSlices
          .map((s) => `Lô ${escapeHtml(s.lotNumber)} (HSD ${s.expiryDate})`)
          .join(", ");
        return `
          <tr>
            <td>
              <strong>${escapeHtml(l.tradeName)}</strong> (${escapeHtml(l.strengthText)})
              <div class="lot">${lotInfo}</div>
              <div class="sub">${l.soldQty} ${escapeHtml(l.soldUnitName)} × ${formatVnd(l.unitPrice)}</div>
            </td>
            <td class="r">${formatVnd(l.lineTotal)}</td>
          </tr>`;
      })
      .join("");

    win.document.write(`<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(inv.invoiceNo)}</title>
<style>
  @page { size: 80mm auto; margin: 4mm; }
  body { font-family: Arial, sans-serif; color: #000; margin: 0; font-size: 11px; }
  h1 { font-size: 14px; text-align: center; margin: 0 0 2px; }
  .center { text-align: center; }
  .meta { font-size: 10px; text-align: center; margin-bottom: 8px; border-bottom: 1px dashed #000; padding-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 4px 0; vertical-align: top; border-bottom: 1px dotted #999; }
  .r { text-align: right; white-space: nowrap; font-weight: bold; }
  .lot { font-size: 9.5px; color: #333; }
  .sub { font-size: 10px; }
  .totals { margin-top: 8px; border-top: 1px dashed #000; padding-top: 6px; }
  .row { display: flex; justify-content: space-between; margin: 2px 0; }
  .grand { font-size: 13px; font-weight: bold; margin-top: 4px; }
  .foot { margin-top: 10px; text-align: center; font-size: 9.5px; border-top: 1px dashed #000; padding-top: 6px; }
</style>
</head>
<body>
  <h1>NHÀ THUỐC SCHOOLI PHARMA</h1>
  <div class="meta">
    Hóa đơn: <strong>${escapeHtml(inv.invoiceNo)}</strong><br/>
    ${inv.rxCode ? `Đơn HIS: <strong>${escapeHtml(inv.rxCode)}</strong><br/>` : ""}
    ${new Date(inv.createdAt).toLocaleString("vi-VN")}<br/>
    Trạng thái: ${inv.status === "voided" ? "ĐÃ HỦY" : "Hợp lệ"} · HĐĐT: ${escapeHtml(inv.einvoiceStatus.toUpperCase())}
  </div>
  <table><tbody>${linesHtml}</tbody></table>
  <div class="totals">
    <div class="row"><span>Tạm tính:</span><span>${formatVnd(inv.subtotal)}</span></div>
    ${inv.bhytCoveredAmount && inv.bhytCoveredAmount > 0 ? `<div class="row"><span>BHYT chi trả:</span><span>-${formatVnd(inv.bhytCoveredAmount)}</span></div>` : ""}
    ${inv.discountAmount > 0 ? `<div class="row"><span>Giảm giá:</span><span>-${formatVnd(inv.discountAmount)}</span></div>` : ""}
    <div class="row"><span>VAT (đã gồm trong giá):</span><span>${formatVnd(inv.vatIncludedTotal)}</span></div>
    <div class="row grand"><span>KHÁCH THANH TOÁN:</span><span>${formatVnd(inv.grandTotal)}</span></div>
    <div class="row"><span>Hình thức:</span><span>${escapeHtml(inv.paymentMethod.toUpperCase())}</span></div>
    ${inv.cashReceived !== undefined ? `<div class="row"><span>Khách đưa:</span><span>${formatVnd(inv.cashReceived)}</span></div>` : ""}
    ${inv.changeDue !== undefined ? `<div class="row"><span>Tiền thối:</span><span>${formatVnd(inv.changeDue)}</span></div>` : ""}
  </div>
  <div class="foot">
    Đối chiếu kỹ tên thuốc &amp; hạn dùng tại quầy.<br/>
    Cảm ơn Quý khách!
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

  // Chặng 4: Chuyển tiếp ẩn danh 1 chạm sang Thẻ uống thuốc (giữ liều 4 buổi nếu gắn đơn HIS)
  const handleSendInvoiceToMedCard = (inv: PosInvoice) => {
    const linkedRx = inv.rxId
      ? hisPrescriptions.find((p) => p.id === inv.rxId) ?? null
      : null;
    pharmaLiveStore.setPendingMedCardDraft(
      buildAnonymousMedCardFromInvoice(inv.invoiceNo, inv.lines, linkedRx)
    );
    onOpenAppById?.("med-card");
  };

  const payableAmount = bhytSplit.patientPayableAmount;
  const hasTypedCash = cashReceivedInput.trim().length > 0;
  const cashTyped = parseMoneyInput(cashReceivedInput);
  const isCashInsufficient =
    paymentMethod === "cash" && hasTypedCash && cashTyped < payableAmount;

  const handleCheckout = (shouldPrint: boolean) => {
    if (shift.status !== "open") {
      showToast("Ca làm việc đang đóng.");
      return;
    }
    if (evaluation.lines.length === 0) {
      showToast("Giỏ hàng đang trống.");
      return;
    }
    if (evaluation.hasShortage) {
      showToast("Có mặt hàng vượt quá tồn kho khả dụng (đã khóa lô hết hạn).");
      return;
    }
    if (rxLimitViolations.length > 0) {
      showToast(rxLimitViolations[0] ?? "Số lượng vượt hạn mức đơn thuốc.");
      return;
    }
    if (isCashInsufficient) {
      showToast(
        `Tiền khách đưa chưa đủ (còn thiếu ${formatVnd(payableAmount - cashTyped)}).`
      );
      return;
    }
    if (evaluation.hasCriticalClinicalAlert && !clinicalConfirmed) {
      showToast(
        "Cần tick xác nhận đã rà soát cảnh báo lâm sàng trước khi thanh toán."
      );
      return;
    }

    // Ghi nhận cấp phát & khóa kiểm soát hạn mức đơn HIS
    if (activeRx) {
      const dispensedByItemId: Record<string, number> = {};
      for (const l of evaluation.lines) {
        if (!rxItemIds.has(l.item.id)) continue;
        dispensedByItemId[l.item.id] =
          (dispensedByItemId[l.item.id] ?? 0) + l.baseQty;
      }
      const rxCheck = pharmaLiveStore.recordRxDispense(
        activeRx.id,
        dispensedByItemId
      );
      if (!rxCheck.ok) {
        showToast(rxCheck.error ?? "Số lượng vượt hạn mức đơn thuốc HIS.");
        return;
      }
    }

    const cashVal =
      paymentMethod === "cash"
        ? hasTypedCash
          ? cashTyped
          : payableAmount
        : undefined;

    const netRatio =
      evaluation.subtotal > 0
        ? Math.max(0, evaluation.subtotal - bhytSplit.appliedDiscount) /
          evaluation.subtotal
        : 0;
    const rawVatTotal = evaluation.lines.reduce(
      (sum, l) => sum + l.vatIncluded,
      0
    );
    const adjustedVatIncludedTotal = Math.round(rawVatTotal * netRatio);

    // Truyền grandTotal = số tiền khách thực trả sau BHYT & discount khớp công thức hóa đơn
    const result = commitPosSale({
      evaluation: {
        ...evaluation,
        discountAmount: bhytSplit.appliedDiscount,
        grandTotal: payableAmount,
        vatIncludedTotal: adjustedVatIncludedTotal,
      },
      lots,
      shift,
      paymentMethod,
      cashReceived: cashVal,
      clinicalOverrideConfirmed: clinicalConfirmed,
      sequenceNumber: invoices.length + 1,
    });

    const enrichedInvoice: PosInvoice = {
      ...result.invoice,
      rxId: activeRx?.id,
      rxCode: activeRx?.rxCode,
      bhytCoveredAmount: bhytSplit.bhytCoveredAmount,
    };

    const enrichedAuditLog: PosAuditLog = activeRx
      ? {
          ...result.auditLog,
          summary: `${result.auditLog.summary} · Gắn đơn ${activeRx.rxCode} (BHYT trả ${formatVnd(bhytSplit.bhytCoveredAmount)})`,
        }
      : result.auditLog;

    pharmaLiveStore.updatePosState({
      lots: result.updatedLots,
      invoices: [enrichedInvoice, ...invoices],
      ledger: [...result.ledgerEntries, ...ledger],
      auditLogs: [enrichedAuditLog, ...auditLogs],
    });
    setLastCompletedInvoice(enrichedInvoice);

    setCart([]);
    setActiveRxId(null);
    setAllergyText("");
    setDiscountInput("");
    setCashReceivedInput("");
    setClinicalConfirmed(false);

    showToast(
      activeRx
        ? `Đã cấp đơn ${activeRx.rxCode} · HĐ ${enrichedInvoice.invoiceNo} (trừ lô FEFO).`
        : `Đã chốt đơn ${enrichedInvoice.invoiceNo} và trừ lô FEFO.`
    );
    if (shouldPrint) printInvoiceK80(enrichedInvoice);
  };

  const handleConfirmVoid = () => {
    if (!voidTargetId) return;
    const targetInv = invoices.find((i) => i.id === voidTargetId);
    const res = voidPosInvoice({
      invoiceId: voidTargetId,
      reason: voidReasonInput,
      invoices,
      lots,
    });
    if (!res) {
      showToast("Cần nhập lý do hủy hóa đơn hợp lệ.");
      return;
    }

    // Nếu hóa đơn gắn đơn HIS, hoàn trả lại hạn mức đã cấp trên đơn
    if (targetInv?.rxId) {
      const revertMap: Record<string, number> = {};
      for (const l of targetInv.lines) {
        revertMap[l.itemId] = (revertMap[l.itemId] ?? 0) + l.baseQty;
      }
      pharmaLiveStore.revertRxDispense(targetInv.rxId, revertMap);
    }

    pharmaLiveStore.updatePosState({
      invoices: res.updatedInvoices,
      lots: res.updatedLots,
      ledger: [...res.ledgerEntries, ...ledger],
      auditLogs: [res.auditLog, ...auditLogs],
    });
    if (lastCompletedInvoice?.id === voidTargetId) {
      setLastCompletedInvoice(null);
    }
    setVoidTargetId(null);
    setVoidReasonInput("");
    showToast(
      targetInv?.rxCode
        ? `Đã hủy hóa đơn, hoàn lô FEFO và hoàn hạn mức đơn ${targetInv.rxCode}.`
        : "Đã hủy hóa đơn và hoàn tồn về đúng lô FEFO."
    );
  };

  const handleCloseShift = () => {
    if (shift.status !== "open") return;
    if (shiftReport.countedCash === null) {
      showToast(
        "Nhập số tiền mặt kiểm đếm thực tế trong két trước khi chốt ca."
      );
      return;
    }
    if (shiftReport.variance !== 0 && !varianceNote.trim()) {
      showToast(
        "Quỹ có chênh lệch — cần ghi rõ lý do chênh lệch trước khi chốt ca."
      );
      return;
    }

    const nowIso = new Date().toISOString();
    pharmaLiveStore.updatePosState({
      shift: {
        ...shift,
        closedAt: nowIso,
        countedCash: shiftReport.countedCash ?? 0,
        varianceNote: varianceNote.trim() || undefined,
        status: "closed",
      },
      auditLogs: [
        {
          id: `aud-close-${Date.now()}`,
          createdAt: nowIso,
          action: "CLOSE_SHIFT",
          refCode: shift.shiftCode,
          summary: `Chốt ca ${shift.shiftCode} · DT ${formatVnd(shiftReport.totalRevenue)} · Chênh lệch TM ${formatVnd(shiftReport.variance ?? 0)}`,
          reason: varianceNote.trim() || "Khớp quỹ",
        },
        ...auditLogs,
      ],
    });
    showToast(`Đã chốt ca ${shift.shiftCode}.`);
  };

  const handleOpenNewShift = () => {
    const opening = parseMoneyInput(newOpeningCash);
    const nextCode = `CA-${String(
      auditLogs.filter((a) => a.action === "OPEN_SHIFT").length + 1
    ).padStart(2, "0")}`;
    const nowIso = new Date().toISOString();

    pharmaLiveStore.updatePosState({
      shift: {
        id: `shift-${Date.now()}`,
        shiftCode: nextCode,
        cashierName: "Dược sĩ Trực quầy",
        openedAt: nowIso,
        openingCash: opening,
        status: "open",
      },
      auditLogs: [
        {
          id: `aud-open-${Date.now()}`,
          createdAt: nowIso,
          action: "OPEN_SHIFT",
          refCode: nextCode,
          summary: `Mở ca ${nextCode} · Tiền mặt đầu két ${formatVnd(opening)}`,
        },
        ...auditLogs,
      ],
    });
    setCountedCashInput("");
    setVarianceNote("");
    showToast(`Đã mở ${nextCode}.`);
  };

  const previewChange =
    paymentMethod === "cash" && cashTyped > payableAmount
      ? cashTyped - payableAmount
      : 0;

  const cleanQrAcc = qrAccount.replace(/\s+/g, "");
  const vietQrImgUrl =
    paymentMethod === "vietqr" && cleanQrAcc && payableAmount > 0
      ? `https://img.vietqr.io/image/${qrBank}-${encodeURIComponent(
          cleanQrAcc
        )}-compact2.png?amount=${payableAmount}&addInfo=${encodeURIComponent(
          activeRx ? `POS ${activeRx.rxCode}` : `POS ${shift.shiftCode}`
        )}&accountName=${encodeURIComponent(qrAccountName)}`
      : "";

  const checkoutDisabled =
    evaluation.hasShortage ||
    rxLimitViolations.length > 0 ||
    isCashInsufficient ||
    (evaluation.hasCriticalClinicalAlert && !clinicalConfirmed);

  return (
    <div
      style={{
        height: "100%",
        overflowY: "auto",
        padding: 12,
        background:
          "radial-gradient(circle at 85% 6%, rgba(167, 139, 250, 0.24) 0%, transparent 45%), linear-gradient(180deg, #faf8ff 0%, #f3effc 100%)",
        color: "#251c4a",
        fontFamily: "system-ui, -apple-system, sans-serif",
        display: "flex",
        flexDirection: "column",
        gap: 10,
      }}
    >
      {/* Header trạng thái POS & Ca làm việc */}
      <div
        style={{
          ...cardStyle,
          padding: "10px 12px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 8,
        }}
      >
        <div>
          <div style={{ fontSize: 15, fontWeight: 900, color: "#2d1e6b" }}>
            🏪 Schooli Pharma POS · FEFO
          </div>
          <div style={{ fontSize: 11, color: "#6b6294" }}>
            {shift.shiftCode} · {shift.cashierName} · Liên thông HIS &amp; BHYT
          </div>
        </div>
        <span
          style={{
            padding: "4px 10px",
            borderRadius: 999,
            fontSize: 11,
            fontWeight: 800,
            background: shift.status === "open" ? "#dcfce7" : "#fee2e2",
            color: shift.status === "open" ? "#166534" : "#991b1b",
            flexShrink: 0,
          }}
        >
          {shift.status === "open" ? "● Ca đang mở" : "○ Ca đã chốt"}
        </span>
      </div>

      {/* Thông báo nhanh */}
      {toastMsg && (
        <div
          style={{
            background: "#2d1e6b",
            color: "#ffffff",
            padding: "8px 12px",
            borderRadius: 12,
            fontSize: 12,
            fontWeight: 700,
          }}
        >
          ✓ {toastMsg}
        </div>
      )}

      {/* 3 Tab chính */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 5,
          background: "#ffffff",
          padding: 4,
          borderRadius: 14,
          border: "1px solid #e6e0f8",
        }}
      >
        {(
          [
            { id: "sell", label: `🛒 Bán hàng (${cart.length})` },
            { id: "inventory", label: `📦 Kho & Bill (${invoices.length})` },
            { id: "shift", label: "🔐 Chốt ca" },
          ] as { id: PosMainTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setMainTab(t.id)}
            style={{
              border: "none",
              borderRadius: 10,
              padding: "8px 4px",
              fontSize: 11.5,
              fontWeight: 800,
              cursor: "pointer",
              background:
                mainTab === t.id
                  ? "linear-gradient(135deg, #6d5dfc, #5741d9)"
                  : "transparent",
              color: mainTab === t.id ? "#ffffff" : "#5c5282",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: BÁN HÀNG POS ==================== */}
      {mainTab === "sell" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {/* Lối tắt 1 chạm sau khi vừa chốt hóa đơn (Chặng 4) */}
          {lastCompletedInvoice && (
            <div
              style={{
                ...cardStyle,
                padding: 10,
                background: "#f3f0ff",
                borderColor: "#b9a8f5",
                display: "flex",
                flexDirection: "column",
                gap: 7,
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <div
                  style={{ fontSize: 12, fontWeight: 900, color: "#2d1e6b" }}
                >
                  ✅ Vừa chốt {lastCompletedInvoice.invoiceNo} ·{" "}
                  {formatVnd(lastCompletedInvoice.grandTotal)}
                </div>
                <button
                  onClick={() => setLastCompletedInvoice(null)}
                  style={{
                    border: "none",
                    background: "transparent",
                    color: "#6b6294",
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  ✕
                </button>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {onOpenAppById && (
                  <button
                    onClick={() =>
                      handleSendInvoiceToMedCard(lastCompletedInvoice)
                    }
                    style={{
                      border: "none",
                      borderRadius: 9,
                      padding: "6px 11px",
                      background: "linear-gradient(135deg, #6d5dfc, #5741d9)",
                      color: "#ffffff",
                      fontSize: 11.5,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    💊 Tạo Thẻ uống thuốc ngay
                  </button>
                )}
                <button
                  onClick={() => printInvoiceK80(lastCompletedInvoice)}
                  style={{
                    border: "1px solid #c7bbf5",
                    borderRadius: 9,
                    padding: "6px 10px",
                    background: "#ffffff",
                    color: "#4338ca",
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  🧾 In lại K80
                </button>
              </div>
            </div>
          )}

          {/* Đơn điện tử chờ cấp phát liên thông từ HIS */}
          {openHisPrescriptions.length > 0 && (
            <div
              style={{
                ...cardStyle,
                padding: 9,
                background: "#f4f1ff",
                borderColor: "#c7bbf5",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 6,
                }}
              >
                <div
                  style={{ fontSize: 11.5, fontWeight: 800, color: "#2d1e6b" }}
                >
                  📥 Đơn điện tử chờ cấp từ HIS ({openHisPrescriptions.length}):
                </div>
                {activeRx && (
                  <button
                    onClick={() => {
                      setActiveRxId(null);
                      setCart([]);
                      setAllergyText("");
                    }}
                    style={{
                      border: "1px solid #c7bbf5",
                      background: "#ffffff",
                      color: "#6b21a8",
                      borderRadius: 999,
                      padding: "2px 8px",
                      fontSize: 10,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    ✕ Bỏ gắn đơn
                  </button>
                )}
              </div>

              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                {openHisPrescriptions.map((rx) => (
                  <button
                    key={rx.id}
                    onClick={() => loadPrescriptionToCart(rx)}
                    style={{
                      border:
                        activeRx?.id === rx.id
                          ? "1.5px solid #5741d9"
                          : "1px solid #c7bbf5",
                      background:
                        activeRx?.id === rx.id ? "#6d5dfc" : "#ffffff",
                      color: activeRx?.id === rx.id ? "#ffffff" : "#4338ca",
                      borderRadius: 999,
                      padding: "4px 10px",
                      fontSize: 11,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    {rx.rxCode} ({rx.patientRefCode} ·{" "}
                    {formatCoverageLabel(
                      rx.coverageType,
                      rx.bhytBenefitRate,
                      true
                    )}
                    )
                  </button>
                ))}
              </div>

              {activeRx && (
                <div
                  style={{
                    marginTop: 7,
                    paddingTop: 6,
                    borderTop: "1px solid rgba(109, 93, 252, 0.2)",
                    fontSize: 11,
                    color: "#382f5e",
                    lineHeight: 1.5,
                  }}
                >
                  Đang cấp đơn <strong>{activeRx.nationalRxCode}</strong> · Chẩn
                  đoán: <strong>{activeRx.diagnosisSummary}</strong>
                  <br />
                  BHYT chi trả:{" "}
                  <strong style={{ color: "#15803d" }}>
                    {formatVnd(bhytSplit.bhytCoveredAmount)}
                  </strong>{" "}
                  · Khách đồng chi trả:{" "}
                  <strong style={{ color: "#4c35b5" }}>
                    {formatVnd(bhytSplit.patientPayableAmount)}
                  </strong>
                </div>
              )}
            </div>
          )}

          {/* Tìm kiếm / Quét mã vạch & Lọc dị ứng */}
          <div
            style={{
              ...cardStyle,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <input
              style={{ ...inputStyle, fontWeight: 700 }}
              placeholder="🔍 Tìm tên thuốc, hoạt chất (Paracetamol, Amoxicillin...) hoặc bắn mã vạch + Enter"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={handleBarcodeEnter}
            />
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: "#991b1b",
                  whiteSpace: "nowrap",
                }}
              >
                ⚠️ Tiền sử dị ứng:
              </span>
              <input
                style={{
                  ...inputStyle,
                  padding: "6px 9px",
                  fontSize: 11.5,
                  borderColor:
                    allergyKeywords.length > 0 ? "#fca5a5" : "#e6e0f8",
                  background:
                    allergyKeywords.length > 0 ? "#fef2f2" : "#faf9ff",
                }}
                placeholder="VD: Paracetamol, Amoxicillin (tự nạp khi gắn đơn HIS)"
                value={allergyText}
                onChange={(e) => setAllergyText(e.target.value)}
              />
            </div>

            {/* Danh sách chọn nhanh */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))",
                gap: 7,
                maxHeight: 210,
                overflowY: "auto",
                paddingRight: 2,
              }}
            >
              {filteredCatalog.map((item) => {
                const stock = getUsableStockBase(item.id, lots);
                const badge = CONTROL_LABELS[item.controlClass];
                const defUnit =
                  item.units.find((u) => u.isDefaultSale) ?? item.units[0];
                return (
                  <button
                    key={item.id}
                    onClick={() => handleAddToCart(item)}
                    disabled={stock.usableBase <= 0}
                    style={{
                      textAlign: "left",
                      background: stock.usableBase > 0 ? "#faf8ff" : "#f1f5f9",
                      border: "1px solid #e2daf7",
                      borderRadius: 12,
                      padding: 8,
                      cursor: stock.usableBase > 0 ? "pointer" : "not-allowed",
                      opacity: stock.usableBase > 0 ? 1 : 0.6,
                      display: "flex",
                      flexDirection: "column",
                      gap: 3,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 4,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 9.5,
                          fontWeight: 800,
                          padding: "2px 6px",
                          borderRadius: 999,
                          background: badge.bg,
                          color: badge.color,
                        }}
                      >
                        {badge.label}
                      </span>
                      <span
                        style={{
                          fontSize: 10,
                          color: "#6b6294",
                          fontWeight: 700,
                        }}
                      >
                        Tồn: {stock.usableBase} {item.baseUnit}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: "#251c4a",
                      }}
                    >
                      {item.tradeName}
                    </div>
                    <div style={{ fontSize: 10.5, color: "#5c5282" }}>
                      {item.ingredients.map((i) => i.innName).join(" + ")}
                    </div>
                    <div
                      style={{
                        marginTop: "auto",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        paddingTop: 3,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 12,
                          fontWeight: 900,
                          color: "#5542c6",
                        }}
                      >
                        {defUnit ? formatVnd(defUnit.retailPrice) : "—"}
                      </span>
                      <span style={{ fontSize: 10, color: "#6b6294" }}>
                        /{defUnit?.unitName ?? item.baseUnit}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cảnh báo vượt hạn mức đơn HIS */}
          {rxLimitViolations.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {rxLimitViolations.map((err, i) => (
                <div
                  key={i}
                  style={{
                    background: "#fef2f2",
                    border: "1.5px solid #f87171",
                    color: "#991b1b",
                    borderRadius: 12,
                    padding: "8px 10px",
                    fontSize: 11.5,
                    fontWeight: 800,
                  }}
                >
                  🔒 CHẶN VƯỢT ĐƠN HIS: {err}
                </div>
              ))}
            </div>
          )}

          {/* Bảng cảnh báo an toàn lâm sàng tức thời */}
          {evaluation.safetyAlerts.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              {evaluation.safetyAlerts.map((alert, idx) => {
                const palette =
                  alert.severity === "danger"
                    ? {
                        bg: "#fef2f2",
                        border: "#fca5a5",
                        color: "#991b1b",
                        icon: "🚨",
                      }
                    : alert.severity === "warn"
                      ? {
                          bg: "#fffbeb",
                          border: "#fcd34d",
                          color: "#92400e",
                          icon: "⚠️",
                        }
                      : {
                          bg: "#f0f9ff",
                          border: "#7dd3fc",
                          color: "#075985",
                          icon: "❄️",
                        };
                return (
                  <div
                    key={`${alert.code}-${idx}`}
                    style={{
                      background: palette.bg,
                      border: `1.5px solid ${palette.border}`,
                      color: palette.color,
                      borderRadius: 12,
                      padding: "8px 10px",
                      fontSize: 11.5,
                      fontWeight: 700,
                      lineHeight: 1.45,
                    }}
                  >
                    {palette.icon} {alert.message}
                  </div>
                );
              })}
            </div>
          )}

          {/* Giỏ hàng + Quy đổi đơn vị + Lô FEFO tự động */}
          <div style={cardStyle}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 8,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 900, color: "#2d1e6b" }}>
                🧾 Giỏ hàng tại quầy ({evaluation.lines.length} dòng)
              </div>
              {cart.length > 0 && (
                <button
                  onClick={() => {
                    setCart([]);
                    setActiveRxId(null);
                  }}
                  style={{
                    border: "1px solid #fecaca",
                    background: "#fef2f2",
                    color: "#b91c1c",
                    borderRadius: 999,
                    padding: "3px 9px",
                    fontSize: 10.5,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Xóa giỏ
                </button>
              )}
            </div>

            {evaluation.lines.length === 0 ? (
              <div
                style={{
                  fontSize: 12,
                  color: "#6b6294",
                  textAlign: "center",
                  padding: "14px 0",
                }}
              >
                Chọn đơn từ HIS, bấm chọn thuốc ở danh mục phía trên hoặc quét
                mã vạch để bắt đầu bán hàng.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {evaluation.lines.map((line) => {
                  const rxLineMatch = activeRx?.items.find(
                    (i) => i.itemId === line.item.id
                  );
                  const rxRemaining = rxLineMatch
                    ? getPrescriptionRemainingBase(rxLineMatch)
                    : null;

                  return (
                    <div
                      key={line.lineId}
                      style={{
                        background: "#faf8ff",
                        border:
                          line.fefoPlan.shortageBaseQty > 0 ||
                          (rxRemaining !== null && line.baseQty > rxRemaining)
                            ? "1.5px solid #f87171"
                            : "1px solid #e6e0f8",
                        borderRadius: 12,
                        padding: 9,
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          gap: 6,
                        }}
                      >
                        <div>
                          <div
                            style={{
                              fontSize: 12.5,
                              fontWeight: 800,
                              color: "#251c4a",
                            }}
                          >
                            {line.item.tradeName}{" "}
                            <span
                              style={{ fontWeight: 600, color: "#6b6294" }}
                            >
                              ({line.item.strengthText})
                            </span>
                            {line.item.isBhytCovered &&
                              activeRx?.coverageType === "bhyt" &&
                              rxItemIds.has(line.item.id) && (
                                <span
                                  style={{
                                    marginLeft: 6,
                                    fontSize: 9.5,
                                    fontWeight: 800,
                                    padding: "1px 6px",
                                    borderRadius: 999,
                                    background: "#dcfce7",
                                    color: "#166534",
                                  }}
                                >
                                  BHYT {activeRx.bhytBenefitRate}%
                                </span>
                              )}
                          </div>
                          <div
                            style={{
                              fontSize: 10.5,
                              color: "#5542c6",
                              fontWeight: 700,
                            }}
                          >
                            Quy đổi: {line.baseQty} {line.item.baseUnit} ·{" "}
                            {formatVnd(line.unitPrice)} / {line.unit.unitName}
                            {rxRemaining !== null && (
                              <span style={{ color: "#6b6294" }}>
                                {" "}
                                · Hạn mức đơn còn: {rxRemaining}{" "}
                                {line.item.baseUnit}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => removeCartLine(line.lineId)}
                          style={{
                            border: "none",
                            background: "transparent",
                            color: "#b91c1c",
                            fontWeight: 800,
                            cursor: "pointer",
                            fontSize: 13,
                          }}
                        >
                          ✕
                        </button>
                      </div>

                      {/* Chọn đơn vị tính & Số lượng */}
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: "1.3fr auto auto",
                          gap: 6,
                          alignItems: "center",
                        }}
                      >
                        <select
                          style={{
                            ...inputStyle,
                            padding: "5px 8px",
                            fontSize: 11.5,
                          }}
                          value={line.unit.unitName}
                          onChange={(e) =>
                            updateCartLine(line.lineId, {
                              unitName: e.target.value,
                            })
                          }
                        >
                          {line.item.units.map((u) => (
                            <option key={u.unitName} value={u.unitName}>
                              {u.unitName} ({formatVnd(u.retailPrice)})
                            </option>
                          ))}
                        </select>

                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 4,
                          }}
                        >
                          <button
                            onClick={() =>
                              line.qty <= 1
                                ? removeCartLine(line.lineId)
                                : updateCartLine(line.lineId, {
                                    qty: line.qty - 1,
                                  })
                            }
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 7,
                              border: "1px solid #d8d0f2",
                              background: "#ffffff",
                              fontWeight: 900,
                              cursor: "pointer",
                            }}
                          >
                            −
                          </button>
                          <span
                            style={{
                              minWidth: 22,
                              textAlign: "center",
                              fontWeight: 800,
                              fontSize: 12.5,
                            }}
                          >
                            {line.qty}
                          </span>
                          <button
                            onClick={() =>
                              updateCartLine(line.lineId, { qty: line.qty + 1 })
                            }
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 7,
                              border: "1px solid #d8d0f2",
                              background: "#ffffff",
                              fontWeight: 900,
                              cursor: "pointer",
                            }}
                          >
                            +
                          </button>
                        </div>

                        <div
                          style={{
                            textAlign: "right",
                            fontSize: 13,
                            fontWeight: 900,
                            color: "#2d1e6b",
                          }}
                        >
                          {formatVnd(line.lineTotal)}
                        </div>
                      </div>

                      {/* Hiển thị các lô FEFO được tự động trích xuất */}
                      <div
                        style={{ display: "flex", flexWrap: "wrap", gap: 4 }}
                      >
                        {line.fefoPlan.slices.map((s) => (
                          <span
                            key={`${line.lineId}-${s.lotId}`}
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: "2px 7px",
                              borderRadius: 999,
                              background: s.nearExpiryWarning
                                ? "#fef3c7"
                                : "#ede9fe",
                              color: s.nearExpiryWarning
                                ? "#92400e"
                                : "#4338ca",
                            }}
                          >
                            {s.nearExpiryWarning ? "⏳ Cận date · " : "✓ "}Lô{" "}
                            {s.lotNumber} · HSD {s.expiryDate} (lấy{" "}
                            {s.allocatedBaseQty} {line.item.baseUnit})
                          </span>
                        ))}
                        {line.fefoPlan.blockedExpiredLotsCount > 0 && (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: "2px 7px",
                              borderRadius: 999,
                              background: "#fee2e2",
                              color: "#991b1b",
                            }}
                          >
                            🔒 Đã khóa {line.fefoPlan.blockedExpiredLotsCount}{" "}
                            lô hết hạn
                          </span>
                        )}
                        {line.fefoPlan.shortageBaseQty > 0 && (
                          <span
                            style={{
                              fontSize: 10.5,
                              fontWeight: 800,
                              color: "#b91c1c",
                            }}
                          >
                            🚨 Thiếu {line.fefoPlan.shortageBaseQty}{" "}
                            {line.item.baseUnit} trong kho khả dụng!
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Khu vực thanh toán & Xác nhận lâm sàng */}
          {evaluation.lines.length > 0 && (
            <div
              style={{
                ...cardStyle,
                display: "flex",
                flexDirection: "column",
                gap: 9,
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 8,
                }}
              >
                <div>
                  <label
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#433878",
                    }}
                  >
                    Giảm giá (VND)
                  </label>
                  <input
                    style={inputStyle}
                    inputMode="numeric"
                    placeholder="0"
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                  />
                </div>
                <div>
                  <div
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: "#433878",
                    }}
                  >
                    {bhytSplit.bhytCoveredAmount > 0
                      ? "Khách đồng chi trả"
                      : "Tổng thanh toán"}
                  </div>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 900,
                      color: "#4c35b5",
                      marginTop: 2,
                    }}
                  >
                    {formatVnd(payableAmount)}
                  </div>
                  <div style={{ fontSize: 10, color: "#6b6294" }}>
                    {bhytSplit.bhytCoveredAmount > 0
                      ? `BHYT trả: ${formatVnd(bhytSplit.bhytCoveredAmount)} · VAT gồm: ${formatVnd(evaluation.vatIncludedTotal)}`
                      : `Đã gồm VAT: ${formatVnd(evaluation.vatIncludedTotal)}`}
                  </div>
                </div>
              </div>

              {/* Chọn hình thức thanh toán */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: 6,
                }}
              >
                {(
                  [
                    { id: "cash", label: "💵 Tiền mặt" },
                    { id: "vietqr", label: "📱 VietQR" },
                    { id: "card", label: "💳 Thẻ" },
                  ] as { id: PaymentMethod; label: string }[]
                ).map((pm) => (
                  <button
                    key={pm.id}
                    onClick={() => setPaymentMethod(pm.id)}
                    style={{
                      border:
                        paymentMethod === pm.id
                          ? "1.5px solid #6d5dfc"
                          : "1px solid #dcd4f5",
                      background:
                        paymentMethod === pm.id ? "#f1edff" : "#faf9ff",
                      color: paymentMethod === pm.id ? "#4338ca" : "#4b436e",
                      borderRadius: 10,
                      padding: "8px 4px",
                      fontSize: 11.5,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>

              {/* Chi tiết Tiền mặt */}
              {paymentMethod === "cash" && (
                <div
                  style={{
                    background: "#faf8ff",
                    padding: 9,
                    borderRadius: 12,
                    border: "1px solid #e6e0f8",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <input
                      style={{ ...inputStyle, maxWidth: 160 }}
                      inputMode="numeric"
                      placeholder="Khách đưa (VND)"
                      value={cashReceivedInput}
                      onChange={(e) => setCashReceivedInput(e.target.value)}
                    />
                    <div
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        color: "#2d1e6b",
                      }}
                    >
                      {isCashInsufficient ? (
                        <span style={{ color: "#b91c1c" }}>
                          Thiếu {formatVnd(payableAmount - cashTyped)}
                        </span>
                      ) : (
                        <>
                          Tiền thối:{" "}
                          <span style={{ color: "#16a34a" }}>
                            {formatVnd(previewChange)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      gap: 5,
                      flexWrap: "wrap",
                      marginTop: 6,
                    }}
                  >
                    {[payableAmount, 100000, 200000, 500000].map((amt, i) => (
                      <button
                        key={i}
                        onClick={() => setCashReceivedInput(String(amt))}
                        style={{
                          border: "1px solid #d8d0f2",
                          background: "#ffffff",
                          color: "#4c35b5",
                          borderRadius: 999,
                          padding: "3px 8px",
                          fontSize: 10.5,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {i === 0 ? "Đưa đủ" : formatVnd(amt)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chi tiết VietQR */}
              {paymentMethod === "vietqr" && (
                <div
                  style={{
                    background: "#faf8ff",
                    padding: 9,
                    borderRadius: 12,
                    border: "1px solid #e6e0f8",
                    textAlign: "center",
                  }}
                >
                  {vietQrImgUrl ? (
                    <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={vietQrImgUrl}
                        alt="VietQR Thanh toán POS"
                        style={{
                          width: 170,
                          height: "auto",
                          borderRadius: 10,
                          margin: "0 auto",
                          display: "block",
                        }}
                      />
                      <div
                        style={{
                          fontSize: 11,
                          color: "#5c5282",
                          marginTop: 4,
                        }}
                      >
                        {qrBank} · {cleanQrAcc} · {formatVnd(payableAmount)}
                      </div>
                    </>
                  ) : (
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "1fr 1.6fr",
                        gap: 6,
                      }}
                    >
                      <input
                        style={inputStyle}
                        placeholder="Mã NH (VD: VCB, MB)"
                        value={qrBank}
                        onChange={(e) =>
                          setQrBank(e.target.value.toUpperCase())
                        }
                      />
                      <input
                        style={inputStyle}
                        placeholder="Nhập STK để hiện mã VietQR"
                        value={qrAccount}
                        onChange={(e) => setQrAccount(e.target.value)}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Khóa xác nhận lâm sàng khi có cảnh báo Đỏ */}
              {evaluation.hasCriticalClinicalAlert && (
                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 8,
                    background: "#fef2f2",
                    border: "1px solid #fca5a5",
                    borderRadius: 10,
                    padding: "8px 10px",
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: "#991b1b",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={clinicalConfirmed}
                    onChange={(e) => setClinicalConfirmed(e.target.checked)}
                    style={{ marginTop: 2 }}
                  />
                  <span>
                    Tôi (Dược sĩ) đã kiểm tra trực tiếp cảnh báo trùng hoạt chất
                    / dị ứng và chịu trách nhiệm chuyên môn khi cấp phát.
                  </span>
                </label>
              )}

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1.3fr 1fr",
                  gap: 8,
                }}
              >
                <button
                  onClick={() => handleCheckout(true)}
                  disabled={checkoutDisabled}
                  style={{
                    border: "none",
                    borderRadius: 12,
                    padding: "11px 10px",
                    background: checkoutDisabled
                      ? "#cbd5e1"
                      : "linear-gradient(135deg, #6d5dfc, #5741d9)",
                    color: "#ffffff",
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: checkoutDisabled ? "not-allowed" : "pointer",
                  }}
                >
                  ✅ Thanh toán &amp; In K80
                </button>
                <button
                  onClick={() => handleCheckout(false)}
                  disabled={checkoutDisabled}
                  style={{
                    border: "1px solid #c7bbf5",
                    borderRadius: 12,
                    padding: "11px 10px",
                    background: "#ffffff",
                    color: checkoutDisabled ? "#94a3b8" : "#4338ca",
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: checkoutDisabled ? "not-allowed" : "pointer",
                  }}
                >
                  💾 Lưu không in
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 2: KHO LÔ FEFO & HÓA ĐƠN ==================== */}
      {mainTab === "inventory" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", gap: 6 }}>
            {(
              [
                { id: "lots", label: `Lô hàng (${lots.length})` },
                { id: "invoices", label: `Hóa đơn (${invoices.length})` },
                { id: "audit", label: `Sổ cái & Audit (${auditLogs.length})` },
              ] as { id: InvSubTab; label: string }[]
            ).map((st) => (
              <button
                key={st.id}
                onClick={() => setInvSubTab(st.id)}
                style={{
                  border:
                    invSubTab === st.id
                      ? "1.5px solid #6d5dfc"
                      : "1px solid #dcd4f5",
                  background: invSubTab === st.id ? "#f1edff" : "#ffffff",
                  color: invSubTab === st.id ? "#4338ca" : "#5c5282",
                  borderRadius: 999,
                  padding: "6px 10px",
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {st.label}
              </button>
            ))}
          </div>

          {invSubTab === "lots" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
              {lots.map((lot) => {
                const item = catalog.find((c) => c.id === lot.itemId);
                const today = new Date();
                const expMs = new Date(`${lot.expiryDate}T00:00:00`).getTime();
                const refMs = new Date(
                  today.getFullYear(),
                  today.getMonth(),
                  today.getDate()
                ).getTime();
                const daysLeft = Math.floor(
                  (expMs - refMs) / (1000 * 60 * 60 * 24)
                );
                const isExpired = daysLeft <= 0;
                const isNear = !isExpired && daysLeft <= 90;

                return (
                  <div
                    key={lot.id}
                    style={{
                      ...cardStyle,
                      padding: 10,
                      borderColor: isExpired
                        ? "#fca5a5"
                        : isNear
                          ? "#fcd34d"
                          : "#e6e0f8",
                      background: isExpired
                        ? "#fef2f2"
                        : isNear
                          ? "#fffbeb"
                          : "#ffffff",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 6,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 12.5,
                          fontWeight: 800,
                          color: "#251c4a",
                        }}
                      >
                        {item?.tradeName ?? lot.itemId} · Lô {lot.lotNumber}
                      </div>
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 800,
                          padding: "2px 7px",
                          borderRadius: 999,
                          background: isExpired
                            ? "#fee2e2"
                            : isNear
                              ? "#fef3c7"
                              : "#ede9fe",
                          color: isExpired
                            ? "#991b1b"
                            : isNear
                              ? "#92400e"
                              : "#4338ca",
                        }}
                      >
                        {isExpired
                          ? "🔒 HẾT HẠN · ĐÃ KHÓA"
                          : isNear
                            ? `⏳ Cận date (${daysLeft} ngày)`
                            : `Còn ${daysLeft} ngày`}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 11.5,
                        color: "#5c5282",
                        marginTop: 4,
                      }}
                    >
                      HSD: <strong>{lot.expiryDate}</strong> · Tồn thực:{" "}
                      <strong>
                        {lot.qtyOnHandBase} {item?.baseUnit ?? "đv"}
                      </strong>{" "}
                      · Giá vốn: {formatVnd(lot.costPriceBase)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {invSubTab === "invoices" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {invoices.length === 0 ? (
                <div
                  style={{
                    ...cardStyle,
                    fontSize: 12,
                    color: "#6b6294",
                    textAlign: "center",
                  }}
                >
                  Chưa có hóa đơn nào trong phiên này.
                </div>
              ) : (
                invoices.map((inv) => (
                  <div key={inv.id} style={cardStyle}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: 900,
                            color: "#2d1e6b",
                          }}
                        >
                          {inv.invoiceNo}
                        </span>{" "}
                        {inv.rxCode && (
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 800,
                              padding: "2px 6px",
                              borderRadius: 999,
                              background: "#ede9fe",
                              color: "#4338ca",
                              marginRight: 4,
                            }}
                          >
                            {inv.rxCode}
                          </span>
                        )}
                        <span
                          style={{
                            fontSize: 10,
                            fontWeight: 800,
                            padding: "2px 6px",
                            borderRadius: 999,
                            background:
                              inv.status === "completed"
                                ? "#dcfce7"
                                : "#fee2e2",
                            color:
                              inv.status === "completed"
                                ? "#166534"
                                : "#991b1b",
                          }}
                        >
                          {inv.status === "completed" ? "Hợp lệ" : "ĐÃ HỦY"}
                        </span>
                      </div>
                      <div
                        style={{
                          fontSize: 13.5,
                          fontWeight: 900,
                          color: "#5542c6",
                        }}
                      >
                        {formatVnd(inv.grandTotal)}
                      </div>
                    </div>
                    <div
                      style={{
                        fontSize: 11,
                        color: "#6b6294",
                        marginTop: 3,
                      }}
                    >
                      {new Date(inv.createdAt).toLocaleString("vi-VN")} ·{" "}
                      {inv.paymentMethod.toUpperCase()} · {inv.lines.length}{" "}
                      dòng thuốc
                      {inv.bhytCoveredAmount && inv.bhytCoveredAmount > 0
                        ? ` · BHYT trả ${formatVnd(inv.bhytCoveredAmount)}`
                        : ""}
                    </div>
                    {inv.voidReason && (
                      <div
                        style={{
                          fontSize: 11,
                          color: "#991b1b",
                          marginTop: 4,
                          fontWeight: 700,
                        }}
                      >
                        Lý do hủy: {inv.voidReason}
                      </div>
                    )}
                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        marginTop: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <button
                        onClick={() => printInvoiceK80(inv)}
                        style={{
                          border: "1px solid #c7bbf5",
                          background: "#f6f3ff",
                          color: "#4338ca",
                          borderRadius: 8,
                          padding: "5px 9px",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        🧾 In lại K80
                      </button>
                      {onOpenAppById && (
                        <button
                          onClick={() => handleSendInvoiceToMedCard(inv)}
                          style={{
                            border: "1px solid #b9a8f5",
                            background: "#ede9fe",
                            color: "#4c35b5",
                            borderRadius: 8,
                            padding: "5px 9px",
                            fontSize: 11,
                            fontWeight: 800,
                            cursor: "pointer",
                          }}
                        >
                          💊 Phiếu uống thuốc
                        </button>
                      )}
                      {inv.status === "completed" && (
                        <button
                          onClick={() => {
                            setVoidTargetId(inv.id);
                            setVoidReasonInput("");
                          }}
                          style={{
                            border: "1px solid #fecaca",
                            background: "#fef2f2",
                            color: "#b91c1c",
                            borderRadius: 8,
                            padding: "5px 9px",
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          ↩️ Hủy hóa đơn (Void)
                        </button>
                      )}
                    </div>

                    {voidTargetId === inv.id && (
                      <div
                        style={{
                          marginTop: 8,
                          padding: 8,
                          borderRadius: 10,
                          background: "#fef2f2",
                          border: "1px solid #fca5a5",
                          display: "flex",
                          flexDirection: "column",
                          gap: 6,
                        }}
                      >
                        <input
                          style={inputStyle}
                          placeholder="Nhập lý do hủy bắt buộc (VD: Khách đổi thuốc, nhập sai số lượng)"
                          value={voidReasonInput}
                          onChange={(e) => setVoidReasonInput(e.target.value)}
                        />
                        <div style={{ display: "flex", gap: 6 }}>
                          <button
                            onClick={handleConfirmVoid}
                            style={{
                              border: "none",
                              background: "#dc2626",
                              color: "#ffffff",
                              borderRadius: 8,
                              padding: "6px 10px",
                              fontSize: 11,
                              fontWeight: 800,
                              cursor: "pointer",
                            }}
                          >
                            Xác nhận hủy &amp; Hoàn kho
                          </button>
                          <button
                            onClick={() => setVoidTargetId(null)}
                            style={{
                              border: "1px solid #d8d0f2",
                              background: "#ffffff",
                              color: "#4b436e",
                              borderRadius: 8,
                              padding: "6px 10px",
                              fontSize: 11,
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            Đóng
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {invSubTab === "audit" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={cardStyle}>
                <div
                  style={{
                    fontSize: 12.5,
                    fontWeight: 900,
                    color: "#2d1e6b",
                    marginBottom: 6,
                  }}
                >
                  🛡️ Nhật ký Kiểm toán Bất biến (Audit Log)
                </div>
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    style={{
                      padding: "6px 0",
                      borderBottom: "1px solid #efeafd",
                      fontSize: 11.5,
                    }}
                  >
                    <div style={{ fontWeight: 800, color: "#4338ca" }}>
                      [{log.action}] {log.refCode} ·{" "}
                      <span style={{ color: "#6b6294", fontWeight: 600 }}>
                        {new Date(log.createdAt).toLocaleTimeString("vi-VN")}
                      </span>
                    </div>
                    <div style={{ color: "#251c4a" }}>{log.summary}</div>
                    {log.reason && (
                      <div style={{ color: "#92400e", fontSize: 11 }}>
                        Ghi chú: {log.reason}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {ledger.length > 0 && (
                <div style={cardStyle}>
                  <div
                    style={{
                      fontSize: 12.5,
                      fontWeight: 900,
                      color: "#2d1e6b",
                      marginBottom: 6,
                    }}
                  >
                    📒 Sổ cái Biến động Lô (Inventory Ledger)
                  </div>
                  {ledger.map((e) => (
                    <div
                      key={e.id}
                      style={{
                        padding: "5px 0",
                        borderBottom: "1px solid #efeafd",
                        fontSize: 11,
                        display: "flex",
                        justifyContent: "space-between",
                        gap: 8,
                      }}
                    >
                      <div>
                        <strong>{e.tradeName}</strong> · Lô {e.lotNumber} (
                        {e.refInvoiceNo})
                        <div style={{ color: "#6b6294" }}>{e.note}</div>
                      </div>
                      <div
                        style={{
                          textAlign: "right",
                          fontWeight: 800,
                          color: e.qtyDeltaBase < 0 ? "#b91c1c" : "#15803d",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {e.qtyDeltaBase > 0
                          ? `+${e.qtyDeltaBase}`
                          : e.qtyDeltaBase}
                        <div style={{ color: "#6b6294", fontWeight: 600 }}>
                          Còn: {e.balanceAfterBase}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: CHỐT CA 3 LỚP ==================== */}
      {mainTab === "shift" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={cardStyle}>
            <div
              style={{
                fontSize: 13.5,
                fontWeight: 900,
                color: "#2d1e6b",
                marginBottom: 8,
              }}
            >
              🔐 Đối soát {shift.shiftCode} (
              {shift.status === "open" ? "Đang hoạt động" : "Đã chốt"})
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
              }}
            >
              <div
                style={{
                  background: "#faf8ff",
                  padding: 9,
                  borderRadius: 10,
                  border: "1px solid #e6e0f8",
                }}
              >
                <div style={{ fontSize: 10.5, color: "#6b6294" }}>
                  Tiền mặt đầu két
                </div>
                <div
                  style={{ fontSize: 15, fontWeight: 900, color: "#2d1e6b" }}
                >
                  {formatVnd(shift.openingCash)}
                </div>
              </div>
              <div
                style={{
                  background: "#faf8ff",
                  padding: 9,
                  borderRadius: 10,
                  border: "1px solid #e6e0f8",
                }}
              >
                <div style={{ fontSize: 10.5, color: "#6b6294" }}>
                  Thực thu ca (sau BHYT)
                </div>
                <div
                  style={{ fontSize: 15, fontWeight: 900, color: "#5542c6" }}
                >
                  {formatVnd(shiftReport.totalRevenue)}
                </div>
              </div>
              <div
                style={{
                  background: "#faf8ff",
                  padding: 9,
                  borderRadius: 10,
                  border: "1px solid #e6e0f8",
                }}
              >
                <div style={{ fontSize: 10.5, color: "#6b6294" }}>
                  Thu Tiền mặt
                </div>
                <div style={{ fontSize: 14, fontWeight: 800 }}>
                  {formatVnd(shiftReport.cashSales)}
                </div>
              </div>
              <div
                style={{
                  background: "#faf8ff",
                  padding: 9,
                  borderRadius: 10,
                  border: "1px solid #e6e0f8",
                }}
              >
                <div style={{ fontSize: 10.5, color: "#6b6294" }}>
                  Thu VietQR / Thẻ
                </div>
                <div style={{ fontSize: 14, fontWeight: 800 }}>
                  {formatVnd(shiftReport.vietqrSales + shiftReport.cardSales)}
                </div>
              </div>
            </div>

            <div
              style={{
                marginTop: 10,
                padding: 10,
                borderRadius: 12,
                background: "#f3f0ff",
                border: "1px solid #c7bbf5",
                fontSize: 12,
                lineHeight: 1.6,
              }}
            >
              • Hóa đơn hợp lệ: <strong>{shiftReport.completedCount}</strong> ·
              Hóa đơn đã hủy: <strong>{shiftReport.voidedCount}</strong>
              <br />• Tiền mặt hệ thống yêu cầu trong két:{" "}
              <strong style={{ color: "#4c35b5", fontSize: 14 }}>
                {formatVnd(shiftReport.expectedCash)}
              </strong>
            </div>

            {shift.status === "open" ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  marginTop: 10,
                }}
              >
                <div>
                  <label
                    style={{
                      fontSize: 11.5,
                      fontWeight: 700,
                      color: "#433878",
                    }}
                  >
                    Tiền mặt kiểm đếm thực tế trong két (VND)
                  </label>
                  <input
                    style={inputStyle}
                    inputMode="numeric"
                    placeholder={`VD: ${shiftReport.expectedCash}`}
                    value={countedCashInput}
                    onChange={(e) => setCountedCashInput(e.target.value)}
                  />
                </div>

                {shiftReport.variance !== null && (
                  <div
                    style={{
                      padding: "8px 10px",
                      borderRadius: 10,
                      fontSize: 12,
                      fontWeight: 800,
                      background:
                        shiftReport.variance === 0 ? "#dcfce7" : "#fef2f2",
                      color:
                        shiftReport.variance === 0 ? "#166534" : "#991b1b",
                    }}
                  >
                    {shiftReport.variance === 0
                      ? "✓ Khớp két (Chênh lệch: 0₫)"
                      : `⚠️ Chênh lệch quỹ: ${shiftReport.variance > 0 ? "+" : ""}${formatVnd(shiftReport.variance)}`}
                  </div>
                )}

                {shiftReport.variance !== null &&
                  shiftReport.variance !== 0 && (
                    <input
                      style={inputStyle}
                      placeholder="Ghi rõ lý do thừa/thiếu quỹ (bắt buộc)..."
                      value={varianceNote}
                      onChange={(e) => setVarianceNote(e.target.value)}
                    />
                  )}

                <button
                  onClick={handleCloseShift}
                  style={{
                    border: "none",
                    borderRadius: 11,
                    padding: "10px 12px",
                    background: "linear-gradient(135deg, #6d5dfc, #5741d9)",
                    color: "#ffffff",
                    fontSize: 12.5,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  🔒 Xác nhận Chốt ca &amp; Khóa sổ
                </button>
              </div>
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  marginTop: 10,
                }}
              >
                <div
                  style={{ fontSize: 12, color: "#166534", fontWeight: 700 }}
                >
                  ✓ Ca đã chốt lúc{" "}
                  {shift.closedAt
                    ? new Date(shift.closedAt).toLocaleString("vi-VN")
                    : ""}
                  .
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <input
                    style={inputStyle}
                    inputMode="numeric"
                    placeholder="Tiền mặt đầu két ca mới"
                    value={newOpeningCash}
                    onChange={(e) => setNewOpeningCash(e.target.value)}
                  />
                  <button
                    onClick={handleOpenNewShift}
                    style={{
                      border: "none",
                      borderRadius: 10,
                      padding: "8px 14px",
                      background: "linear-gradient(135deg, #6d5dfc, #5741d9)",
                      color: "#ffffff",
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    Mở ca mới
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}