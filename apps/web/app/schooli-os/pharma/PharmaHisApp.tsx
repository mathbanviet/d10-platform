"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  SEED_CATALOG_ITEMS,
  evaluateCartSafety,
} from "./core/catalogEngine";
import {
  CoverageType,
  ElectronicPrescription,
  HisDraftRxItem,
  HisEncounter,
  HisLabOrder,
  ICD10_CATALOG,
  LAB_TEMPLATES,
  PrescriptionLine,
  buildAnonymousMedCardFromRx,
  formatCoverageLabel,
  formatLocalDateStamp,
  formatLocalIsoDate,
  generateNationalRxCode,
  getPrescriptionRemainingBase,
  pharmaLiveStore,
  validateBhytCardFormat,
} from "./core/hisEngine";
import { CatalogItem, StructuredDosage } from "./core/types";

type HisTab = "queue" | "exam" | "rx_list";

interface PharmaHisAppProps {
  onOpenAppById: (id: string) => void;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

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

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 11,
  fontWeight: 700,
  color: "#433878",
  marginBottom: 4,
};

const STATUS_BADGE: Record<
  HisEncounter["status"],
  { label: string; bg: string; color: string }
> = {
  waiting: { label: "Chờ khám", bg: "#fef3c7", color: "#92400e" },
  in_exam: { label: "Đang khám", bg: "#e0f2fe", color: "#075985" },
  awaiting_labs: { label: "Chờ CLS", bg: "#f3e8ff", color: "#6b21a8" },
  prescribed: { label: "Đã kê đơn", bg: "#ede9fe", color: "#4338ca" },
  completed: { label: "Đã cấp đủ", bg: "#dcfce7", color: "#166534" },
};

const RX_STATUS_BADGE: Record<
  ElectronicPrescription["status"],
  { label: string; bg: string; color: string }
> = {
  issued: { label: "Chờ POS cấp", bg: "#fef3c7", color: "#92400e" },
  partially_dispensed: { label: "Đã cấp 1 phần", bg: "#e0f2fe", color: "#075985" },
  fully_dispensed: { label: "Đã cấp đủ", bg: "#dcfce7", color: "#166534" },
  cancelled: { label: "Đã hủy", bg: "#fee2e2", color: "#991b1b" },
};

export default function PharmaHisApp({ onOpenAppById }: PharmaHisAppProps) {
  const [tab, setTab] = useState<HisTab>("queue");
  const [encounters, setEncounters] = useState<HisEncounter[]>(() =>
    pharmaLiveStore.getEncounters()
  );
  const [prescriptions, setPrescriptions] = useState<ElectronicPrescription[]>(
    () => pharmaLiveStore.getPrescriptions()
  );
  const [activeEncounterId, setActiveEncounterIdState] = useState<string>(() =>
    pharmaLiveStore.getActiveEncounterId()
  );
  const [storeTick, setStoreTick] = useState<number>(0);
  const [toast, setToast] = useState<string>("");

  const setActiveEncounterId = (id: string) => {
    setActiveEncounterIdState(id);
    pharmaLiveStore.setActiveEncounterId(id);
  };

  // Form Tiếp nhận nhanh
  const [newPatientRef, setNewPatientRef] = useState<string>("");
  const [newCoverage, setNewCoverage] = useState<CoverageType>("bhyt");
  const [newBhytCard, setNewBhytCard] = useState<string>("");
  const [newBenefitRate, setNewBenefitRate] = useState<number>(80);
  const [newAllergies, setNewAllergies] = useState<string>("");
  const [newComplaint, setNewComplaint] = useState<string>("");
  const [newBpSys, setNewBpSys] = useState<string>("120");
  const [newBpDia, setNewBpDia] = useState<string>("80");
  const [newTempC, setNewTempC] = useState<string>("37.0");
  const [newWeightKg, setNewWeightKg] = useState<string>("60");

  // Form Khám & Kê đơn
  const [icdQuery, setIcdQuery] = useState<string>("");
  const [drugQuery, setDrugQuery] = useState<string>("");
  const [overrideAlertChecked, setOverrideAlertChecked] = useState<boolean>(false);

  useEffect(() => {
    return pharmaLiveStore.subscribe(() => {
      setEncounters([...pharmaLiveStore.getEncounters()]);
      setPrescriptions([...pharmaLiveStore.getPrescriptions()]);
      setActiveEncounterIdState(pharmaLiveStore.getActiveEncounterId());
      setStoreTick((t) => t + 1);
    });
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const activeEncounter = useMemo(
    () =>
      encounters.find((e) => e.id === activeEncounterId) ??
      encounters[0] ??
      null,
    [encounters, activeEncounterId]
  );

  const draftRxItems = useMemo<HisDraftRxItem[]>(() => {
    void storeTick;
    return activeEncounter
      ? pharmaLiveStore.getDraftRxItems(activeEncounter.id)
      : [];
  }, [activeEncounter, storeTick]);

  const setDraftRxItemsForActive = (
    updater: (prev: HisDraftRxItem[]) => HisDraftRxItem[],
    encounterId = activeEncounter?.id
  ) => {
    if (!encounterId) return;
    const current = pharmaLiveStore.getDraftRxItems(encounterId);
    pharmaLiveStore.setDraftRxItems(encounterId, updater(current));
  };

  const bhytValidation = useMemo(
    () => validateBhytCardFormat(newBhytCard),
    [newBhytCard]
  );

  const filteredIcd = useMemo(() => {
    const q = icdQuery.trim().toLowerCase();
    if (!q) return ICD10_CATALOG;
    return ICD10_CATALOG.filter(
      (i) =>
        i.code.toLowerCase().includes(q) ||
        i.name.toLowerCase().includes(q) ||
        i.group.toLowerCase().includes(q)
    );
  }, [icdQuery]);

  const filteredDrugs = useMemo(() => {
    const q = drugQuery.trim().toLowerCase();
    if (!q) return SEED_CATALOG_ITEMS;
    return SEED_CATALOG_ITEMS.filter(
      (d) =>
        d.tradeName.toLowerCase().includes(q) ||
        d.ingredients.some((ing) => ing.innName.toLowerCase().includes(q))
    );
  }, [drugQuery]);

  const rxSafetyAlerts = useMemo(
    () =>
      evaluateCartSafety(
        draftRxItems.map((d) => d.item),
        activeEncounter?.allergies ?? []
      ),
    [draftRxItems, activeEncounter]
  );

  const hasCriticalRxAlert = rxSafetyAlerts.some(
    (a) => a.code === "ALLERGY_MATCH" || a.code === "DUPLICATE_INGREDIENT"
  );

  const handleRegisterEncounter = () => {
    const refCode =
      newPatientRef.trim().toUpperCase() ||
      `BN-${String(420 + encounters.length).padStart(5, "0")}`;
    const d = new Date();
    const datePart = formatLocalDateStamp(d);
    const encCode = `KB-${datePart}-${String(encounters.length + 1).padStart(3, "0")}`;

    const created: HisEncounter = {
      id: `enc-${Date.now()}`,
      encounterCode: encCode,
      patientRefCode: refCode,
      coverageType: newCoverage,
      bhytCardNo: newCoverage === "bhyt" ? newBhytCard.trim().toUpperCase() : "",
      bhytBenefitRate: newCoverage === "bhyt" ? newBenefitRate : 0,
      allergies: newAllergies
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter(Boolean),
      vitals: {
        bpSys: newBpSys.trim() || "120",
        bpDia: newBpDia.trim() || "80",
        heartRate: "78",
        tempC: newTempC.trim() || "37.0",
        spo2: "98",
        weightKg: newWeightKg.trim() || "60",
        heightCm: "165",
      },
      chiefComplaint: newComplaint.trim() || "Khám bệnh ngoại trú",
      icd10Primary: "",
      icd10Secondary: [],
      labOrders: [],
      clinicalNote: "",
      status: "in_exam",
      practitionerCode: "BS-001928-HCM",
      createdAt: d.toISOString(),
    };

    pharmaLiveStore.addEncounter(created);
    setActiveEncounterId(created.id);
    pharmaLiveStore.setDraftRxItems(created.id, []);
    setOverrideAlertChecked(false);
    setNewPatientRef("");
    setNewBhytCard("");
    setNewAllergies("");
    setNewComplaint("");
    setTab("exam");
    showToast(`Đã tiếp nhận ${encCode} (${refCode}).`);
  };

  const handleOrderLab = (tpl: (typeof LAB_TEMPLATES)[number]) => {
    if (!activeEncounter) return;
    if (activeEncounter.labOrders.some((l) => l.code === tpl.code)) return;
    const nextOrder: HisLabOrder = {
      id: `lab-${Date.now()}-${tpl.code}`,
      code: tpl.code,
      name: tpl.name,
      status: "ordered",
    };
    const preserveFinalStatus =
      activeEncounter.status === "prescribed" ||
      activeEncounter.status === "completed";
    pharmaLiveStore.updateEncounter(activeEncounter.id, {
      labOrders: [...activeEncounter.labOrders, nextOrder],
      ...(preserveFinalStatus ? {} : { status: "awaiting_labs" }),
    });
  };

  const handleSimulateLabResults = () => {
    if (!activeEncounter) return;
    const resulted = activeEncounter.labOrders.map((order) => {
      if (order.status === "resulted") return order;
      const tpl = LAB_TEMPLATES.find((t) => t.code === order.code);
      return {
        ...order,
        status: "resulted" as const,
        resultText: tpl?.sampleResult ?? "Trong giới hạn bình thường",
        unit: tpl?.unit ?? "",
        abnormalFlag: tpl?.abnormalFlag ?? "normal",
      };
    });
    const preserveFinalStatus =
      activeEncounter.status === "prescribed" ||
      activeEncounter.status === "completed";
    pharmaLiveStore.updateEncounter(activeEncounter.id, {
      labOrders: resulted,
      ...(preserveFinalStatus ? {} : { status: "in_exam" }),
    });
    showToast("Đã nhận kết quả cận lâm sàng vào bệnh án.");
  };

  const handleAddDrugToRx = (item: CatalogItem) => {
    if (draftRxItems.some((d) => d.item.id === item.id)) {
      showToast(`${item.tradeName} đã có trong đơn nháp.`);
      return;
    }
    setDraftRxItemsForActive((prev) => [
      ...prev,
      {
        draftId: `drx-${Date.now()}-${item.id}`,
        item,
        qtyBase: item.baseUnit === "bút" ? 1 : 10,
        dosage: {
          morning: item.baseUnit === "bút" ? "Theo chỉ định" : "1 viên",
          noon: "",
          afternoon: "",
          evening: item.baseUnit === "bút" ? "" : "1 viên",
          mealTiming: "Sau ăn",
          usageNote: "",
        },
      },
    ]);
    setOverrideAlertChecked(false);
  };

  const updateDraftRx = (draftId: string, patch: Partial<HisDraftRxItem>) => {
    setDraftRxItemsForActive((prev) =>
      prev.map((d) => (d.draftId === draftId ? { ...d, ...patch } : d))
    );
  };

  const updateDraftDosage = (
    draftId: string,
    patch: Partial<StructuredDosage>
  ) => {
    setDraftRxItemsForActive((prev) =>
      prev.map((d) =>
        d.draftId === draftId ? { ...d, dosage: { ...d.dosage, ...patch } } : d
      )
    );
  };

  const handleIssuePrescription = () => {
    if (!activeEncounter) return;
    if (!activeEncounter.icd10Primary) {
      showToast("Cần chọn mã chẩn đoán ICD-10 chính trước khi ký đơn.");
      return;
    }
    if (draftRxItems.length === 0) {
      showToast("Chưa có thuốc nào trong đơn.");
      return;
    }
    if (hasCriticalRxAlert && !overrideAlertChecked) {
      showToast("Cần tick xác nhận rà soát cảnh báo dị ứng / trùng hoạt chất.");
      return;
    }

    const icdInfo = ICD10_CATALOG.find(
      (i) => i.code === activeEncounter.icd10Primary
    );
    const seq = prescriptions.length + 1;
    const d = new Date();
    const datePart = formatLocalDateStamp(d);
    const validUntilDate = new Date();
    validUntilDate.setDate(validUntilDate.getDate() + 5);

    const rxLines: PrescriptionLine[] = draftRxItems.map((dr, idx) => ({
      id: `rxl-${Date.now()}-${idx}`,
      itemId: dr.item.id,
      tradeName: dr.item.tradeName,
      strengthText: dr.item.strengthText,
      baseUnit: dr.item.baseUnit,
      prescribedQtyBase: Math.max(1, Math.round(dr.qtyBase)),
      dispensedQtyBase: 0,
      dosage: dr.dosage,
    }));

    const newRx: ElectronicPrescription = {
      id: `rx-${Date.now()}`,
      rxCode: `DT-${datePart}-${String(seq).padStart(3, "0")}`,
      nationalRxCode: generateNationalRxCode(seq),
      encounterId: activeEncounter.id,
      encounterCode: activeEncounter.encounterCode,
      patientRefCode: activeEncounter.patientRefCode,
      coverageType: activeEncounter.coverageType,
      bhytBenefitRate: activeEncounter.bhytBenefitRate,
      allergies: activeEncounter.allergies,
      prescriberCode: activeEncounter.practitionerCode,
      diagnosisSummary: icdInfo
        ? `${icdInfo.code} - ${icdInfo.name}`
        : activeEncounter.icd10Primary,
      validUntil: formatLocalIsoDate(validUntilDate),
      status: "issued",
      syncStatus: "synced",
      createdAt: d.toISOString(),
      items: rxLines,
    };

    pharmaLiveStore.issuePrescription(newRx);
    pharmaLiveStore.setDraftRxItems(activeEncounter.id, []);
    setOverrideAlertChecked(false);
    setTab("rx_list");
    showToast(`Đã ký & liên thông đơn ${newRx.nationalRxCode}.`);
  };

  const handlePushToPos = (rxId: string) => {
    pharmaLiveStore.setPendingPosRxId(rxId);
    onOpenAppById("pharma-pos");
  };

  // Chặng 4: Chuyển tiếp ẩn danh 1 chạm sang Thẻ uống thuốc (không truyền mã BN / BHYT)
  const handlePushRxToMedCard = (rx: ElectronicPrescription) => {
    pharmaLiveStore.setPendingMedCardDraft(buildAnonymousMedCardFromRx(rx));
    onOpenAppById("med-card");
  };

  // Chặng 4: Chuyển sinh hiệu & SCr ẩn danh sang Pharma Calc (mở thẳng tab CrCl)
  const handleOpenCrClFromEncounter = () => {
    if (!activeEncounter) return;
    const creaLab = activeEncounter.labOrders.find(
      (l) => l.code === "CREA" && l.status === "resulted"
    );
    pharmaLiveStore.setPendingCalcDraft({
      targetTab: "crcl",
      weightKg: activeEncounter.vitals.weightKg,
      heightCm: activeEncounter.vitals.heightCm,
      scrValue: creaLab?.resultText?.replace(/[^0-9.,]/g, ""),
      scrUnit: "umol",
      sourceLabel: activeEncounter.encounterCode,
    });
    onOpenAppById("pharma-calc");
  };

  const printPrescriptionA5 = (rx: ElectronicPrescription) => {
    const win = window.open("", "_blank", "width=680,height=820");
    if (!win) return;

    const rowsHtml = rx.items
      .map(
        (line, idx) => `
        <tr>
          <td><strong>${idx + 1}. ${escapeHtml(line.tradeName)}</strong> (${escapeHtml(line.strengthText)})
            <div class="usage">Sáng: ${escapeHtml(line.dosage.morning || "—")} · Trưa: ${escapeHtml(line.dosage.noon || "—")} · Chiều: ${escapeHtml(line.dosage.afternoon || "—")} · Tối: ${escapeHtml(line.dosage.evening || "—")} (${escapeHtml(line.dosage.mealTiming)})</div>
            ${line.dosage.usageNote ? `<div class="note">Lưu ý: ${escapeHtml(line.dosage.usageNote)}</div>` : ""}
          </td>
          <td class="c">${line.prescribedQtyBase} ${escapeHtml(line.baseUnit)}</td>
        </tr>`
      )
      .join("");

    win.document.write(`<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>Đơn thuốc ${escapeHtml(rx.rxCode)}</title>
<style>
  @page { size: A5 portrait; margin: 10mm; }
  body { font-family: Arial, sans-serif; color: #000; font-size: 12px; margin: 0; }
  h1 { text-align: center; font-size: 16px; margin: 0 0 4px; }
  .meta { font-size: 11px; margin-bottom: 10px; line-height: 1.5; border-bottom: 1px solid #000; padding-bottom: 6px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th, td { border: 1px solid #000; padding: 6px; vertical-align: top; }
  th { background: #f2f2f2; }
  .c { text-align: center; font-weight: bold; white-space: nowrap; }
  .usage { font-size: 11px; margin-top: 3px; }
  .note { font-size: 10.5px; font-style: italic; margin-top: 2px; }
  .sign { margin-top: 18px; display: flex; justify-content: space-between; font-size: 11px; }
</style>
</head>
<body>
  <h1>ĐƠN THUỐC ĐIỆN TỬ (HIS)</h1>
  <div class="meta">
    Mã đơn quốc gia: <strong>${escapeHtml(rx.nationalRxCode)}</strong> · Mã nội bộ: ${escapeHtml(rx.rxCode)}<br/>
    Mã bệnh nhân: <strong>${escapeHtml(rx.patientRefCode)}</strong> · Đối tượng: ${escapeHtml(formatCoverageLabel(rx.coverageType, rx.bhytBenefitRate))}<br/>
    Chẩn đoán: <strong>${escapeHtml(rx.diagnosisSummary)}</strong><br/>
    ${rx.allergies.length > 0 ? `Tiền sử dị ứng: <strong>${escapeHtml(rx.allergies.join(", "))}</strong><br/>` : ""}
    Hiệu lực mua thuốc đến: ${escapeHtml(rx.validUntil)}
  </div>
  <table>
    <thead><tr><th>Tên thuốc · Hàm lượng · Cách dùng</th><th>Số lượng</th></tr></thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="sign">
    <div>Ngày kê: ${new Date(rx.createdAt).toLocaleDateString("vi-VN")}</div>
    <div style="text-align:center;"><strong>Bác sĩ khám bệnh</strong><br/>Mã CCHN: ${escapeHtml(rx.prescriberCode)}</div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

  const hasHighCreatinine = activeEncounter?.labOrders.some(
    (l) =>
      l.code === "CREA" &&
      l.status === "resulted" &&
      l.abnormalFlag === "high"
  );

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
      {/* Header HIS */}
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
            🏥 Schooli HIS · Khám &amp; Kê đơn ICD-10
          </div>
          <div style={{ fontSize: 11, color: "#6b6294" }}>
            Liên thông trực tiếp sang POS · Kiểm soát hạn mức cấp phát
          </div>
        </div>
        <button
          onClick={() => onOpenAppById("pharma-pos")}
          style={{
            border: "1px solid #c7bbf5",
            background: "#f4f1ff",
            color: "#4c35b5",
            borderRadius: 999,
            padding: "5px 10px",
            fontSize: 11,
            fontWeight: 800,
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          🏪 Sang POS
        </button>
      </div>

      {toast && (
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
          ✓ {toast}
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
            { id: "queue", label: `🩺 Tiếp nhận (${encounters.length})` },
            { id: "exam", label: "📋 Khám & Kê đơn" },
            { id: "rx_list", label: `📤 Đơn điện tử (${prescriptions.length})` },
          ] as { id: HisTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              border: "none",
              borderRadius: 10,
              padding: "8px 4px",
              fontSize: 11,
              fontWeight: 800,
              cursor: "pointer",
              background:
                tab === t.id
                  ? "linear-gradient(135deg, #6d5dfc, #5741d9)"
                  : "transparent",
              color: tab === t.id ? "#ffffff" : "#5c5282",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: TIẾP NHẬN & HÀNG ĐỢI ==================== */}
      {tab === "queue" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div
            style={{
              ...cardStyle,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ fontSize: 13, fontWeight: 900, color: "#2d1e6b" }}>
              ➕ Tiếp nhận lượt khám mới (Mã định danh không PII)
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
              }}
            >
              <div>
                <label style={labelStyle}>
                  Mã BN nội bộ (tự sinh nếu trống)
                </label>
                <input
                  style={inputStyle}
                  placeholder="VD: BN-00425"
                  value={newPatientRef}
                  onChange={(e) => setNewPatientRef(e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>Đối tượng chi trả</label>
                <select
                  style={inputStyle}
                  value={newCoverage}
                  onChange={(e) =>
                    setNewCoverage(e.target.value as CoverageType)
                  }
                >
                  <option value="bhyt">BHYT</option>
                  <option value="self_pay">Dịch vụ (Tự trả)</option>
                  <option value="private_insurance">Bảo hiểm tư nhân</option>
                </select>
              </div>
            </div>

            {newCoverage === "bhyt" && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1.6fr 1fr",
                  gap: 8,
                }}
              >
                <div>
                  <label style={labelStyle}>Mã thẻ BHYT / CCCD tích hợp</label>
                  <input
                    style={inputStyle}
                    placeholder="12 số CCCD hoặc 15 ký tự BHYT"
                    value={newBhytCard}
                    onChange={(e) => setNewBhytCard(e.target.value)}
                  />
                  {newBhytCard.trim() && (
                    <div
                      style={{
                        fontSize: 10.5,
                        marginTop: 3,
                        fontWeight: 700,
                        color: bhytValidation.valid ? "#15803d" : "#b45309",
                      }}
                    >
                      {bhytValidation.valid ? "✓ " : "⚠️ "}
                      {bhytValidation.note}
                    </div>
                  )}
                </div>
                <div>
                  <label style={labelStyle}>Mức hưởng (%)</label>
                  <select
                    style={inputStyle}
                    value={newBenefitRate}
                    onChange={(e) => setNewBenefitRate(Number(e.target.value))}
                  >
                    <option value={80}>80%</option>
                    <option value={95}>95%</option>
                    <option value={100}>100%</option>
                  </select>
                </div>
              </div>
            )}

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: 6,
              }}
            >
              <div>
                <label style={labelStyle}>HA tâm thu</label>
                <input
                  style={inputStyle}
                  value={newBpSys}
                  onChange={(e) => setNewBpSys(e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>HA tâm trương</label>
                <input
                  style={inputStyle}
                  value={newBpDia}
                  onChange={(e) => setNewBpDia(e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>Nhiệt độ °C</label>
                <input
                  style={inputStyle}
                  value={newTempC}
                  onChange={(e) => setNewTempC(e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>Cân nặng kg</label>
                <input
                  style={inputStyle}
                  value={newWeightKg}
                  onChange={(e) => setNewWeightKg(e.target.value)}
                />
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
              }}
            >
              <div>
                <label style={{ ...labelStyle, color: "#991b1b" }}>
                  Tiền sử dị ứng thuốc
                </label>
                <input
                  style={inputStyle}
                  placeholder="VD: Amoxicillin, Paracetamol"
                  value={newAllergies}
                  onChange={(e) => setNewAllergies(e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>Lý do đến khám</label>
                <input
                  style={inputStyle}
                  placeholder="VD: Sốt, ho, đau thượng vị..."
                  value={newComplaint}
                  onChange={(e) => setNewComplaint(e.target.value)}
                />
              </div>
            </div>

            <button
              onClick={handleRegisterEncounter}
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
              ✅ Tạo lượt khám &amp; Vào phòng khám
            </button>
          </div>

          {/* Danh sách hàng đợi */}
          <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
            {encounters.map((enc) => {
              const st = STATUS_BADGE[enc.status];
              return (
                <div
                  key={enc.id}
                  style={{
                    ...cardStyle,
                    padding: 10,
                    borderColor:
                      enc.id === activeEncounter?.id ? "#6d5dfc" : "#e6e0f8",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 6,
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
                        {enc.encounterCode}
                      </span>{" "}
                      <span
                        style={{
                          fontSize: 11.5,
                          color: "#5542c6",
                          fontWeight: 700,
                        }}
                      >
                        · {enc.patientRefCode}
                      </span>
                    </div>
                    <span
                      style={{
                        fontSize: 10,
                        fontWeight: 800,
                        padding: "2px 8px",
                        borderRadius: 999,
                        background: st.bg,
                        color: st.color,
                      }}
                    >
                      {st.label}
                    </span>
                  </div>
                  <div
                    style={{ fontSize: 11.5, color: "#4b436e", marginTop: 4 }}
                  >
                    {enc.chiefComplaint} ·{" "}
                    <strong>
                      {formatCoverageLabel(
                        enc.coverageType,
                        enc.bhytBenefitRate
                      )}
                    </strong>
                  </div>
                  {enc.allergies.length > 0 && (
                    <div
                      style={{
                        fontSize: 11,
                        color: "#b91c1c",
                        fontWeight: 800,
                        marginTop: 3,
                      }}
                    >
                      🚨 Dị ứng: {enc.allergies.join(", ")}
                    </div>
                  )}
                  <div
                    style={{
                      marginTop: 7,
                      display: "flex",
                      justifyContent: "flex-end",
                    }}
                  >
                    <button
                      onClick={() => {
                        setActiveEncounterId(enc.id);
                        setOverrideAlertChecked(false);
                        setTab("exam");
                      }}
                      style={{
                        border: "1px solid #c7bbf5",
                        background: "#f4f1ff",
                        color: "#4338ca",
                        borderRadius: 8,
                        padding: "5px 10px",
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      🩺 Mở bệnh án &amp; Kê đơn →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 2: KHÁM · CLS · KÊ ĐƠN ICD-10 ==================== */}
      {tab === "exam" && activeEncounter && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {/* Thông tin lượt khám đang mở */}
          <div
            style={{
              ...cardStyle,
              background: "#f6f3ff",
              borderColor: "#c7bbf5",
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
                style={{ fontSize: 13.5, fontWeight: 900, color: "#2d1e6b" }}
              >
                {activeEncounter.encounterCode} · {activeEncounter.patientRefCode}
              </div>
              <span
                style={{ fontSize: 11, fontWeight: 800, color: "#4338ca" }}
              >
                {formatCoverageLabel(
                  activeEncounter.coverageType,
                  activeEncounter.bhytBenefitRate
                )}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 6,
                marginTop: 4,
                flexWrap: "wrap",
              }}
            >
              <div style={{ fontSize: 11.5, color: "#382f5e" }}>
                Sinh hiệu: HA {activeEncounter.vitals.bpSys}/
                {activeEncounter.vitals.bpDia} mmHg · T°{" "}
                {activeEncounter.vitals.tempC}°C ·{" "}
                {activeEncounter.vitals.weightKg} kg
              </div>
              <button
                onClick={handleOpenCrClFromEncounter}
                style={{
                  border: "1px solid #c7bbf5",
                  background: "#ffffff",
                  color: "#4c35b5",
                  borderRadius: 999,
                  padding: "3px 9px",
                  fontSize: 10.5,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                ⚗️ Mở Pharma Calc
              </button>
            </div>
            {activeEncounter.allergies.length > 0 && (
              <div
                style={{
                  marginTop: 6,
                  padding: "6px 8px",
                  borderRadius: 9,
                  background: "#fef2f2",
                  border: "1px solid #fca5a5",
                  color: "#991b1b",
                  fontSize: 11.5,
                  fontWeight: 800,
                }}
              >
                🚨 TIỀN SỬ DỊ ỨNG: {activeEncounter.allergies.join(", ")} (hệ
                thống tự chặn khi kê trùng)
              </div>
            )}
          </div>

          {/* Chẩn đoán ICD-10 */}
          <div
            style={{
              ...cardStyle,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ fontSize: 12.5, fontWeight: 900, color: "#2d1e6b" }}>
              1. Chẩn đoán theo chuẩn ICD-10
            </div>
            <input
              style={inputStyle}
              placeholder="🔍 Tìm mã hoặc tên bệnh (VD: J02.9, K21.9, đái tháo đường, tăng huyết áp...)"
              value={icdQuery}
              onChange={(e) => setIcdQuery(e.target.value)}
            />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
              {filteredIcd.map((icd) => {
                const selected = activeEncounter.icd10Primary === icd.code;
                return (
                  <button
                    key={icd.code}
                    onClick={() =>
                      pharmaLiveStore.updateEncounter(activeEncounter.id, {
                        icd10Primary: icd.code,
                      })
                    }
                    style={{
                      border: selected
                        ? "1.5px solid #6d5dfc"
                        : "1px solid #dcd4f5",
                      background: selected ? "#ede9fe" : "#faf9ff",
                      color: selected ? "#4338ca" : "#4b436e",
                      borderRadius: 9,
                      padding: "4px 8px",
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: "pointer",
                      textAlign: "left",
                    }}
                  >
                    <strong>{icd.code}</strong> · {icd.name}
                  </button>
                );
              })}
            </div>
            <input
              style={inputStyle}
              placeholder="Ghi chú lâm sàng / Diễn tiến bệnh..."
              value={activeEncounter.clinicalNote}
              onChange={(e) =>
                pharmaLiveStore.updateEncounter(activeEncounter.id, {
                  clinicalNote: e.target.value,
                })
              }
            />
          </div>

          {/* Chỉ định Cận lâm sàng (CLS) */}
          <div
            style={{
              ...cardStyle,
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
                style={{ fontSize: 12.5, fontWeight: 900, color: "#2d1e6b" }}
              >
                2. Chỉ định Cận lâm sàng (CLS)
              </div>
              {activeEncounter.labOrders.some(
                (l) => l.status === "ordered"
              ) && (
                <button
                  onClick={handleSimulateLabResults}
                  style={{
                    border: "1px solid #c7bbf5",
                    background: "#f4f1ff",
                    color: "#4c35b5",
                    borderRadius: 8,
                    padding: "4px 8px",
                    fontSize: 10.5,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  ⚡ Trả kết quả CLS
                </button>
              )}
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
              {LAB_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.code}
                  onClick={() => handleOrderLab(tpl)}
                  style={{
                    border: "1px solid #d8d0f2",
                    background: "#faf8ff",
                    color: "#4338ca",
                    borderRadius: 999,
                    padding: "4px 9px",
                    fontSize: 10.5,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  + {tpl.name}
                </button>
              ))}
            </div>

            {activeEncounter.labOrders.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                {activeEncounter.labOrders.map((l) => (
                  <div
                    key={l.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "6px 8px",
                      borderRadius: 9,
                      background:
                        l.abnormalFlag === "high" ? "#fef2f2" : "#faf8ff",
                      border:
                        l.abnormalFlag === "high"
                          ? "1px solid #fca5a5"
                          : "1px solid #e6e0f8",
                      fontSize: 11.5,
                    }}
                  >
                    <span>
                      <strong>{l.name}</strong>
                    </span>
                    <span
                      style={{
                        fontWeight: 800,
                        color:
                          l.status === "ordered"
                            ? "#6b6294"
                            : l.abnormalFlag === "high"
                              ? "#b91c1c"
                              : "#15803d",
                      }}
                    >
                      {l.status === "ordered"
                        ? "⏳ Đang chờ kết quả"
                        : `${l.resultText} ${l.unit ?? ""}`}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {hasHighCreatinine && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                  padding: "7px 9px",
                  borderRadius: 10,
                  background: "#fffbeb",
                  border: "1px solid #fcd34d",
                  fontSize: 11,
                  color: "#92400e",
                  fontWeight: 700,
                }}
              >
                <span>
                  ⚠️ Creatinin tăng cao — cân nhắc tính CrCl chỉnh liều thận.
                </span>
                <button
                  onClick={handleOpenCrClFromEncounter}
                  style={{
                    border: "none",
                    background: "#6d5dfc",
                    color: "#ffffff",
                    borderRadius: 8,
                    padding: "4px 8px",
                    fontSize: 10.5,
                    fontWeight: 800,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                  }}
                >
                  ⚗️ Tính CrCl
                </button>
              </div>
            )}
          </div>

          {/* Kê đơn điện tử */}
          <div
            style={{
              ...cardStyle,
              display: "flex",
              flexDirection: "column",
              gap: 8,
            }}
          >
            <div style={{ fontSize: 12.5, fontWeight: 900, color: "#2d1e6b" }}>
              3. Kê đơn thuốc điện tử (liều chuẩn 4 buổi)
            </div>
            <input
              style={inputStyle}
              placeholder="🔍 Tìm thuốc theo tên hoặc hoạt chất để thêm vào đơn..."
              value={drugQuery}
              onChange={(e) => setDrugQuery(e.target.value)}
            />
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
              {filteredDrugs.map((d) => (
                <button
                  key={d.id}
                  onClick={() => handleAddDrugToRx(d)}
                  style={{
                    border: "1px solid #d8d0f2",
                    background: "#faf8ff",
                    color: "#2d1e6b",
                    borderRadius: 9,
                    padding: "5px 8px",
                    fontSize: 11,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  + {d.tradeName} {d.isBhytCovered ? "· BHYT" : ""}
                </button>
              ))}
            </div>

            {rxSafetyAlerts.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                {rxSafetyAlerts.map((a, i) => (
                  <div
                    key={i}
                    style={{
                      padding: "7px 9px",
                      borderRadius: 10,
                      fontSize: 11.5,
                      fontWeight: 700,
                      background:
                        a.severity === "danger" ? "#fef2f2" : "#fffbeb",
                      border:
                        a.severity === "danger"
                          ? "1px solid #fca5a5"
                          : "1px solid #fcd34d",
                      color: a.severity === "danger" ? "#991b1b" : "#92400e",
                    }}
                  >
                    {a.severity === "danger" ? "🚨 " : "⚠️ "}
                    {a.message}
                  </div>
                ))}
              </div>
            )}

            {draftRxItems.map((dr) => (
              <div
                key={dr.draftId}
                style={{
                  background: "#faf8ff",
                  border: "1px solid #e6e0f8",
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
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <div style={{ fontSize: 12.5, fontWeight: 800 }}>
                    {dr.item.tradeName} ({dr.item.strengthText})
                  </div>
                  <div
                    style={{ display: "flex", alignItems: "center", gap: 6 }}
                  >
                    <input
                      type="number"
                      min={1}
                      style={{
                        ...inputStyle,
                        width: 64,
                        padding: "4px 6px",
                        textAlign: "center",
                        fontWeight: 800,
                      }}
                      value={dr.qtyBase}
                      onChange={(e) =>
                        updateDraftRx(dr.draftId, {
                          qtyBase: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                    />
                    <span style={{ fontSize: 11, color: "#6b6294" }}>
                      {dr.item.baseUnit}
                    </span>
                    <button
                      onClick={() =>
                        setDraftRxItemsForActive((prev) =>
                          prev.filter((x) => x.draftId !== dr.draftId)
                        )
                      }
                      style={{
                        border: "none",
                        background: "transparent",
                        color: "#b91c1c",
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: 5,
                  }}
                >
                  <input
                    style={{ ...inputStyle, padding: "5px 6px", fontSize: 11 }}
                    placeholder="Sáng"
                    value={dr.dosage.morning}
                    onChange={(e) =>
                      updateDraftDosage(dr.draftId, { morning: e.target.value })
                    }
                  />
                  <input
                    style={{ ...inputStyle, padding: "5px 6px", fontSize: 11 }}
                    placeholder="Trưa"
                    value={dr.dosage.noon}
                    onChange={(e) =>
                      updateDraftDosage(dr.draftId, { noon: e.target.value })
                    }
                  />
                  <input
                    style={{ ...inputStyle, padding: "5px 6px", fontSize: 11 }}
                    placeholder="Chiều"
                    value={dr.dosage.afternoon}
                    onChange={(e) =>
                      updateDraftDosage(dr.draftId, {
                        afternoon: e.target.value,
                      })
                    }
                  />
                  <input
                    style={{ ...inputStyle, padding: "5px 6px", fontSize: 11 }}
                    placeholder="Tối"
                    value={dr.dosage.evening}
                    onChange={(e) =>
                      updateDraftDosage(dr.draftId, { evening: e.target.value })
                    }
                  />
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1.4fr",
                    gap: 6,
                  }}
                >
                  <select
                    style={{ ...inputStyle, padding: "5px 7px", fontSize: 11 }}
                    value={dr.dosage.mealTiming}
                    onChange={(e) =>
                      updateDraftDosage(dr.draftId, {
                        mealTiming: e.target.value,
                      })
                    }
                  >
                    <option value="Sau ăn">Sau ăn</option>
                    <option value="Trước ăn 30p">Trước ăn 30p</option>
                    <option value="Trong bữa ăn">Trong bữa ăn</option>
                    <option value="Trước khi ngủ">Trước khi ngủ</option>
                    <option value="Khi sốt / đau">Khi sốt / đau</option>
                  </select>
                  <input
                    style={{ ...inputStyle, padding: "5px 7px", fontSize: 11 }}
                    placeholder="Ghi chú uống thuốc..."
                    value={dr.dosage.usageNote}
                    onChange={(e) =>
                      updateDraftDosage(dr.draftId, {
                        usageNote: e.target.value,
                      })
                    }
                  />
                </div>
              </div>
            ))}

            {hasCriticalRxAlert && (
              <label
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 8,
                  padding: "7px 9px",
                  borderRadius: 10,
                  background: "#fef2f2",
                  border: "1px solid #fca5a5",
                  fontSize: 11,
                  fontWeight: 700,
                  color: "#991b1b",
                  cursor: "pointer",
                }}
              >
                <input
                  type="checkbox"
                  checked={overrideAlertChecked}
                  onChange={(e) => setOverrideAlertChecked(e.target.checked)}
                />
                <span>
                  Bác sĩ đã đánh giá lợi ích/nguy cơ đối với cảnh báo dị ứng
                  hoặc trùng hoạt chất này.
                </span>
              </label>
            )}

            <button
              onClick={handleIssuePrescription}
              disabled={
                draftRxItems.length === 0 ||
                (hasCriticalRxAlert && !overrideAlertChecked)
              }
              style={{
                border: "none",
                borderRadius: 11,
                padding: "11px 12px",
                background:
                  draftRxItems.length === 0 ||
                  (hasCriticalRxAlert && !overrideAlertChecked)
                    ? "#cbd5e1"
                    : "linear-gradient(135deg, #6d5dfc, #5741d9)",
                color: "#ffffff",
                fontSize: 12.5,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              ✍️ Ký &amp; Phát hành Đơn thuốc Điện tử
            </button>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: ĐƠN ĐIỆN TỬ & LIÊN THÔNG POS ==================== */}
      {tab === "rx_list" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          {prescriptions.map((rx) => {
            const st = RX_STATUS_BADGE[rx.status];
            const totalPrescribed = rx.items.reduce(
              (s, i) => s + i.prescribedQtyBase,
              0
            );
            const totalDispensed = rx.items.reduce(
              (s, i) => s + i.dispensedQtyBase,
              0
            );
            const pct =
              totalPrescribed > 0
                ? Math.min(100, Math.round((totalDispensed / totalPrescribed) * 100))
                : 0;

            return (
              <div key={rx.id} style={cardStyle}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 900,
                        color: "#2d1e6b",
                      }}
                    >
                      {rx.rxCode} · {rx.patientRefCode}
                    </div>
                    <div
                      style={{
                        fontSize: 10.5,
                        color: "#5542c6",
                        fontWeight: 700,
                      }}
                    >
                      Mã ĐTQG: {rx.nationalRxCode} ·{" "}
                      {formatCoverageLabel(rx.coverageType, rx.bhytBenefitRate)}
                    </div>
                  </div>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 800,
                      padding: "3px 8px",
                      borderRadius: 999,
                      background: st.bg,
                      color: st.color,
                    }}
                  >
                    {st.label}
                  </span>
                </div>

                <div
                  style={{ fontSize: 11.5, color: "#382f5e", marginTop: 5 }}
                >
                  Chẩn đoán: <strong>{rx.diagnosisSummary}</strong>
                </div>

                {/* Chi tiết tiến độ cấp phát từng dòng thuốc */}
                <div
                  style={{
                    marginTop: 7,
                    display: "flex",
                    flexDirection: "column",
                    gap: 4,
                  }}
                >
                  {rx.items.map((line) => {
                    const rem = getPrescriptionRemainingBase(line);
                    return (
                      <div
                        key={line.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          fontSize: 11.5,
                          background: "#faf8ff",
                          padding: "5px 8px",
                          borderRadius: 8,
                          border: "1px solid #efeafd",
                        }}
                      >
                        <span>
                          <strong>{line.tradeName}</strong> ({line.strengthText})
                        </span>
                        <span
                          style={{
                            fontWeight: 800,
                            color: rem === 0 ? "#15803d" : "#4338ca",
                          }}
                        >
                          Đã cấp {line.dispensedQtyBase}/{line.prescribedQtyBase}{" "}
                          {line.baseUnit}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Thanh tiến độ tổng */}
                <div style={{ marginTop: 8 }}>
                  <div
                    style={{
                      height: 6,
                      borderRadius: 999,
                      background: "#ede9fe",
                      overflow: "hidden",
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: "100%",
                        background: pct === 100 ? "#16a34a" : "#6d5dfc",
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: 6,
                    marginTop: 9,
                    flexWrap: "wrap",
                  }}
                >
                  {rx.status !== "fully_dispensed" &&
                    rx.status !== "cancelled" && (
                      <button
                        onClick={() => handlePushToPos(rx.id)}
                        style={{
                          border: "none",
                          borderRadius: 9,
                          padding: "7px 11px",
                          background:
                            "linear-gradient(135deg, #6d5dfc, #5741d9)",
                          color: "#ffffff",
                          fontSize: 11.5,
                          fontWeight: 800,
                          cursor: "pointer",
                        }}
                      >
                        🏪 Đẩy sang POS cấp phát
                      </button>
                    )}
                  <button
                    onClick={() => handlePushRxToMedCard(rx)}
                    style={{
                      border: "1px solid #b9a8f5",
                      borderRadius: 9,
                      padding: "7px 10px",
                      background: "#f4f1ff",
                      color: "#4c35b5",
                      fontSize: 11.5,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    💊 Thẻ uống thuốc
                  </button>
                  <button
                    onClick={() => printPrescriptionA5(rx)}
                    style={{
                      border: "1px solid #c7bbf5",
                      borderRadius: 9,
                      padding: "7px 10px",
                      background: "#ffffff",
                      color: "#4338ca",
                      fontSize: 11.5,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    🖨️ In Đơn A5
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}