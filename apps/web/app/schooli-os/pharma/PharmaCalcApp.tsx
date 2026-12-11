"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnonymousCalcDraft, pharmaLiveStore } from "./core/hisEngine";
import {
  BiologicalSex,
  DoseBasis,
  ScrUnit,
  calculateBodyMetrics,
  calculateCrCl,
  calculateDilution,
  calculateWeightDose,
} from "./pharmaEngine";

type CalcTab = "crcl" | "dose" | "body" | "dilution";

function parseNum(raw: string): number {
  const cleaned = raw.trim().replace(",", ".");
  if (!cleaned) return NaN;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : NaN;
}

function parseOptNum(raw: string): number | undefined {
  const n = parseNum(raw);
  return Number.isFinite(n) ? n : undefined;
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "9px 11px",
  borderRadius: 10,
  border: "1px solid #d8d0f2",
  background: "#ffffff",
  color: "#251c4a",
  fontSize: 13,
  outline: "none",
  boxSizing: "border-box",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 11.5,
  color: "#433878",
  fontWeight: 700,
  marginBottom: 4,
};

const cardStyle: React.CSSProperties = {
  background: "#ffffff",
  border: "1px solid #e6e0f8",
  borderRadius: 16,
  padding: 12,
  boxShadow: "0 8px 24px rgba(76, 59, 145, 0.06)",
};

export default function PharmaCalcApp() {
  const [tab, setTab] = useState<CalcTab>("crcl");
  const [importedBanner, setImportedBanner] = useState<string>("");

  // Tab 1: CrCl
  const [sex, setSex] = useState<BiologicalSex>("male");
  const [age, setAge] = useState<string>("");
  const [weight, setWeight] = useState<string>("");
  const [height, setHeight] = useState<string>("");
  const [scr, setScr] = useState<string>("");
  const [scrUnit, setScrUnit] = useState<ScrUnit>("umol");

  // Tab 2: Liều cân nặng & Siro
  const [doseWeight, setDoseWeight] = useState<string>("");
  const [dosePerKg, setDosePerKg] = useState<string>("");
  const [doseBasis, setDoseBasis] = useState<DoseBasis>("per_dose");
  const [dosesPerDay, setDosesPerDay] = useState<string>("3");
  const [maxDailyMg, setMaxDailyMg] = useState<string>("");
  const [concMg, setConcMg] = useState<string>("");
  const [concMl, setConcMl] = useState<string>("5");

  // Tab 3: BMI & BSA
  const [bodyWeight, setBodyWeight] = useState<string>("");
  const [bodyHeight, setBodyHeight] = useState<string>("");

  // Tab 4: Pha loãng & Quy đổi
  const [c1, setC1] = useState<string>("");
  const [c2, setC2] = useState<string>("");
  const [v2, setV2] = useState<string>("");
  const [quickMg, setQuickMg] = useState<string>("");
  const [quickMl, setQuickMl] = useState<string>("");

  // Tự động nhận sinh hiệu & SCr ẩn danh đẩy từ HIS, xóa đệm ngay sau khi nạp
  useEffect(() => {
    const consumeCalc = (draft: AnonymousCalcDraft | null) => {
      if (!draft) return;
      pharmaLiveStore.setPendingCalcDraft(null);
      setTab(draft.targetTab);
      if (draft.weightKg) {
        setWeight(draft.weightKg);
        setDoseWeight(draft.weightKg);
        setBodyWeight(draft.weightKg);
      }
      if (draft.heightCm) {
        setHeight(draft.heightCm);
        setBodyHeight(draft.heightCm);
      }
      if (draft.scrValue) setScr(draft.scrValue);
      if (draft.scrUnit) setScrUnit(draft.scrUnit);

      setImportedBanner(
        draft.sourceLabel
          ? `Đã nạp ẩn danh chỉ số từ ${draft.sourceLabel} (không truyền thông tin cá nhân) — nhập thêm Tuổi để tính CrCl.`
          : "Đã nạp ẩn danh chỉ số từ HIS — nhập thêm Tuổi để tính CrCl."
      );
    };

    consumeCalc(pharmaLiveStore.getPendingCalcDraft());
    return pharmaLiveStore.subscribe(() => {
      consumeCalc(pharmaLiveStore.getPendingCalcDraft());
    });
  }, []);

  const crclResult = useMemo(
    () =>
      calculateCrCl({
        sex,
        ageYears: parseNum(age),
        weightKg: parseNum(weight),
        heightCm: parseOptNum(height),
        scrValue: parseNum(scr),
        scrUnit,
      }),
    [sex, age, weight, height, scr, scrUnit]
  );

  const doseResult = useMemo(
    () =>
      calculateWeightDose({
        weightKg: parseNum(doseWeight),
        dosePerKg: parseNum(dosePerKg),
        basis: doseBasis,
        dosesPerDay: parseNum(dosesPerDay),
        maxDailyMg: parseOptNum(maxDailyMg),
        concMg: parseOptNum(concMg),
        concMl: parseOptNum(concMl),
      }),
    [doseWeight, dosePerKg, doseBasis, dosesPerDay, maxDailyMg, concMg, concMl]
  );

  const bodyResult = useMemo(
    () => calculateBodyMetrics(parseNum(bodyWeight), parseNum(bodyHeight)),
    [bodyWeight, bodyHeight]
  );

  const dilutionResult = useMemo(
    () => calculateDilution(parseNum(c1), parseNum(c2), parseNum(v2)),
    [c1, c2, v2]
  );

  const handleClearSession = () => {
    setImportedBanner("");
    setAge("");
    setWeight("");
    setHeight("");
    setScr("");
    setDoseWeight("");
    setDosePerKg("");
    setDosesPerDay("3");
    setMaxDailyMg("");
    setConcMg("");
    setConcMl("5");
    setBodyWeight("");
    setBodyHeight("");
    setC1("");
    setC2("");
    setV2("");
    setQuickMg("");
    setQuickMl("");
  };

  const quickMgVal = parseNum(quickMg);
  const quickMlVal = parseNum(quickMl);

  const toneColors = {
    ok: {
      bg: "#f3f0ff",
      border: "#b9a8f5",
      text: "#4c35b5",
    },
    warn: {
      bg: "#fffbeb",
      border: "#fcd34d",
      text: "#92400e",
    },
    danger: {
      bg: "#fef2f2",
      border: "#fca5a5",
      text: "#b91c1c",
    },
  };

  return (
    <div
      style={{
        height: "100%",
        overflowY: "auto",
        padding: 12,
        background:
          "radial-gradient(circle at 85% 8%, rgba(167, 139, 250, 0.24) 0%, transparent 45%), linear-gradient(180deg, #faf8ff 0%, #f3effc 100%)",
        color: "#251c4a",
        fontFamily: "system-ui, -apple-system, sans-serif",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      {/* Thanh tiêu đề & nút xóa phiên */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          background: "#ffffff",
          border: "1px solid #e6e0f8",
          borderRadius: 16,
          padding: "10px 12px",
          boxShadow: "0 6px 20px rgba(76, 59, 145, 0.05)",
        }}
      >
        <div>
          <div style={{ fontSize: 15, fontWeight: 900, color: "#2d1e6b" }}>
            ⚗️ Pharma Calc · Ẩn danh
          </div>
          <div style={{ fontSize: 11, color: "#6b6294" }}>
            Chỉ xử lý trên RAM · Không lưu dữ liệu bệnh nhân
          </div>
        </div>
        <button
          onClick={handleClearSession}
          style={{
            border: "1px solid #e9d5ff",
            background: "#faf5ff",
            color: "#6b21a8",
            borderRadius: 999,
            padding: "6px 11px",
            fontSize: 11.5,
            fontWeight: 700,
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          🧹 Xóa phiên
        </button>
      </div>

      {/* Thông báo vừa nạp chỉ số ẩn danh từ HIS */}
      {importedBanner && (
        <div
          style={{
            background: "#f3f0ff",
            border: "1px solid #b9a8f5",
            color: "#4338ca",
            borderRadius: 12,
            padding: "8px 10px",
            fontSize: 11.5,
            fontWeight: 700,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
          }}
        >
          <span>✨ {importedBanner}</span>
          <button
            onClick={() => setImportedBanner("")}
            style={{
              border: "none",
              background: "transparent",
              color: "#6b6294",
              cursor: "pointer",
              fontWeight: 800,
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* 4 Tab chuyên môn */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 5,
          background: "#ffffff",
          padding: 4,
          borderRadius: 14,
          border: "1px solid #e6e0f8",
        }}
      >
        {(
          [
            { id: "crcl", label: "CrCl" },
            { id: "dose", label: "Liều/Siro" },
            { id: "body", label: "BMI/BSA" },
            { id: "dilution", label: "Pha loãng" },
          ] as { id: CalcTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            style={{
              border: "none",
              borderRadius: 10,
              padding: "8px 4px",
              fontSize: 11.5,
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

      {/* TAB 1: CRCL */}
      {tab === "crcl" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={cardStyle}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
                marginBottom: 8,
              }}
            >
              <div>
                <span style={labelStyle}>Giới tính</span>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 6,
                  }}
                >
                  {(["male", "female"] as BiologicalSex[]).map((g) => (
                    <button
                      key={g}
                      onClick={() => setSex(g)}
                      style={{
                        border:
                          sex === g
                            ? "1.5px solid #6d5dfc"
                            : "1px solid #dcd4f5",
                        background: sex === g ? "#f1edff" : "#faf9ff",
                        color: sex === g ? "#4338ca" : "#4b436e",
                        borderRadius: 9,
                        padding: "8px 6px",
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {g === "male" ? "Nam" : "Nữ"}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={labelStyle}>Tuổi (năm)</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="VD: 60"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                />
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
                marginBottom: 8,
              }}
            >
              <div>
                <label style={labelStyle}>Cân nặng thực (kg)</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="VD: 70"
                  value={weight}
                  onChange={(e) => setWeight(e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>Chiều cao (cm · tùy chọn)</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="VD: 165"
                  value={height}
                  onChange={(e) => setHeight(e.target.value)}
                />
              </div>
            </div>

            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 4,
                }}
              >
                <label style={{ ...labelStyle, marginBottom: 0 }}>
                  Creatinin huyết thanh (SCr)
                </label>
                <button
                  onClick={() =>
                    setScrUnit((prev) => (prev === "umol" ? "mgdl" : "umol"))
                  }
                  style={{
                    border: "1px solid #c7bbf5",
                    background: "#f4f1ff",
                    color: "#5542c6",
                    borderRadius: 8,
                    padding: "3px 8px",
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  Đổi: {scrUnit === "umol" ? "µmol/L → mg/dL" : "mg/dL → µmol/L"}
                </button>
              </div>
              <input
                style={inputStyle}
                inputMode="decimal"
                placeholder={
                  scrUnit === "umol" ? "VD: 88.4 (µmol/L)" : "VD: 1.0 (mg/dL)"
                }
                value={scr}
                onChange={(e) => setScr(e.target.value)}
              />
            </div>
          </div>

          {crclResult ? (
            <div
              style={{
                borderRadius: 16,
                padding: 12,
                background: toneColors[crclResult.stageTone].bg,
                border: `1.5px solid ${toneColors[crclResult.stageTone].border}`,
              }}
            >
              <div style={{ fontSize: 11.5, color: "#5c5282", fontWeight: 600 }}>
                CrCl (Cockcroft-Gault · cân nặng thực)
              </div>
              <div
                style={{
                  fontSize: 26,
                  fontWeight: 900,
                  color: toneColors[crclResult.stageTone].text,
                  margin: "2px 0 6px",
                }}
              >
                {crclResult.crclActual} mL/phút
              </div>
              <div
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#2d1e6b",
                  marginBottom: 6,
                }}
              >
                {crclResult.stageLabel}
              </div>
              <div style={{ fontSize: 11.5, color: "#382f5e", lineHeight: 1.55 }}>
                • SCr quy đổi: <strong>{crclResult.scrMgDl} mg/dL</strong>
                {crclResult.ibwKg !== null && crclResult.crclIbw !== null && (
                  <>
                    <br />• Cân nặng lý tưởng (IBW):{" "}
                    <strong>{crclResult.ibwKg} kg</strong> → CrCl:{" "}
                    <strong>{crclResult.crclIbw} mL/phút</strong>
                  </>
                )}
                {crclResult.adjBwKg !== null && crclResult.crclAdjBw !== null && (
                  <>
                    <br />• Cân nặng hiệu chỉnh (AdjBW):{" "}
                    <strong>{crclResult.adjBwKg} kg</strong> → CrCl:{" "}
                    <strong>{crclResult.crclAdjBw} mL/phút</strong>
                  </>
                )}
              </div>
              {crclResult.notes.length > 0 && (
                <div
                  style={{
                    marginTop: 8,
                    paddingTop: 8,
                    borderTop: "1px solid rgba(109, 93, 252, 0.2)",
                    fontSize: 11.5,
                    color: "#7c2d12",
                    lineHeight: 1.45,
                  }}
                >
                  {crclResult.notes.map((n, idx) => (
                    <div key={idx}>⚠️ {n}</div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ ...cardStyle, fontSize: 12, color: "#6b6294" }}>
              Nhập đủ Tuổi, Cân nặng và SCr để tính độ thanh thải Creatinin.
            </div>
          )}
        </div>
      )}

      {/* TAB 2: LIỀU THEO CÂN NẶNG & SIRO */}
      {tab === "dose" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={cardStyle}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
                marginBottom: 8,
              }}
            >
              <div>
                <label style={labelStyle}>Cân nặng (kg)</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="VD: 15"
                  value={doseWeight}
                  onChange={(e) => setDoseWeight(e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>Liều chỉ định (mg/kg)</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="VD: 15"
                  value={dosePerKg}
                  onChange={(e) => setDosePerKg(e.target.value)}
                />
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1.4fr 1fr",
                gap: 8,
                marginBottom: 8,
              }}
            >
              <div>
                <span style={labelStyle}>Đơn vị liều</span>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    gap: 5,
                  }}
                >
                  {(
                    [
                      { id: "per_dose", label: "mg/kg/lần" },
                      { id: "per_day", label: "mg/kg/ngày" },
                    ] as { id: DoseBasis; label: string }[]
                  ).map((b) => (
                    <button
                      key={b.id}
                      onClick={() => setDoseBasis(b.id)}
                      style={{
                        border:
                          doseBasis === b.id
                            ? "1.5px solid #6d5dfc"
                            : "1px solid #dcd4f5",
                        background: doseBasis === b.id ? "#f1edff" : "#faf9ff",
                        color: doseBasis === b.id ? "#4338ca" : "#4b436e",
                        borderRadius: 9,
                        padding: "8px 4px",
                        fontSize: 11,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label style={labelStyle}>Số lần / ngày</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="VD: 3"
                  value={dosesPerDay}
                  onChange={(e) => setDosesPerDay(e.target.value)}
                />
              </div>
            </div>

            <div style={{ marginBottom: 8 }}>
              <label style={labelStyle}>
                Trần liều tối đa / ngày (mg · tùy chọn)
              </label>
              <input
                style={inputStyle}
                inputMode="decimal"
                placeholder="VD: 1000"
                value={maxDailyMg}
                onChange={(e) => setMaxDailyMg(e.target.value)}
              />
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
              }}
            >
              <div>
                <label style={labelStyle}>Hàm lượng siro (mg)</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="VD: 250"
                  value={concMg}
                  onChange={(e) => setConcMg(e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>Trên thể tích (mL)</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="VD: 5"
                  value={concMl}
                  onChange={(e) => setConcMl(e.target.value)}
                />
              </div>
            </div>
          </div>

          {doseResult ? (
            <div
              style={{
                borderRadius: 16,
                padding: 12,
                background: doseResult.exceedsMaxDaily
                  ? toneColors.danger.bg
                  : toneColors.ok.bg,
                border: `1.5px solid ${
                  doseResult.exceedsMaxDaily
                    ? toneColors.danger.border
                    : toneColors.ok.border
                }`,
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                }}
              >
                <div>
                  <div style={{ fontSize: 11, color: "#5c5282" }}>
                    Mỗi lần uống
                  </div>
                  <div
                    style={{ fontSize: 20, fontWeight: 900, color: "#5542c6" }}
                  >
                    {doseResult.perDoseMg} mg
                  </div>
                  {doseResult.perDoseMl !== null && (
                    <div
                      style={{
                        fontSize: 13.5,
                        fontWeight: 800,
                        color: "#4338ca",
                      }}
                    >
                      ≈ {doseResult.perDoseMl} mL / lần
                    </div>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#5c5282" }}>
                    Tổng liều / ngày
                  </div>
                  <div
                    style={{ fontSize: 20, fontWeight: 900, color: "#2d1e6b" }}
                  >
                    {doseResult.dailyMg} mg
                  </div>
                  {doseResult.dailyMl !== null && (
                    <div style={{ fontSize: 12.5, color: "#4b436e" }}>
                      ≈ {doseResult.dailyMl} mL / ngày
                    </div>
                  )}
                </div>
              </div>

              {doseResult.warnings.length > 0 && (
                <div
                  style={{
                    marginTop: 10,
                    paddingTop: 8,
                    borderTop: "1px solid rgba(185, 28, 28, 0.25)",
                    fontSize: 12,
                    color: "#991b1b",
                    fontWeight: 700,
                    lineHeight: 1.45,
                  }}
                >
                  {doseResult.warnings.map((w, idx) => (
                    <div key={idx}>🚨 {w}</div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ ...cardStyle, fontSize: 12, color: "#6b6294" }}>
              Nhập Cân nặng, Liều chỉ định và Số lần/ngày (thêm hàm lượng siro
              nếu cần đổi ra mL).
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BMI & BSA */}
      {tab === "body" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={cardStyle}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
              }}
            >
              <div>
                <label style={labelStyle}>Cân nặng (kg)</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="VD: 58"
                  value={bodyWeight}
                  onChange={(e) => setBodyWeight(e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>Chiều cao (cm)</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="VD: 165"
                  value={bodyHeight}
                  onChange={(e) => setBodyHeight(e.target.value)}
                />
              </div>
            </div>
          </div>

          {bodyResult ? (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
              }}
            >
              <div style={cardStyle}>
                <div style={{ fontSize: 11, color: "#6b6294" }}>
                  BMI (Châu Á)
                </div>
                <div
                  style={{ fontSize: 24, fontWeight: 900, color: "#5542c6" }}
                >
                  {bodyResult.bmi}
                </div>
                <div
                  style={{ fontSize: 11.5, color: "#382f5e", marginTop: 4 }}
                >
                  {bodyResult.bmiCategoryAsia}
                </div>
              </div>
              <div style={cardStyle}>
                <div style={{ fontSize: 11, color: "#6b6294" }}>
                  BSA (Mosteller)
                </div>
                <div
                  style={{ fontSize: 24, fontWeight: 900, color: "#4338ca" }}
                >
                  {bodyResult.bsaMosteller} m²
                </div>
                <div
                  style={{ fontSize: 11.5, color: "#382f5e", marginTop: 4 }}
                >
                  Diện tích bề mặt cơ thể
                </div>
              </div>
            </div>
          ) : (
            <div style={{ ...cardStyle, fontSize: 12, color: "#6b6294" }}>
              Nhập Cân nặng (kg) và Chiều cao (30–250 cm) để tính BMI &amp; BSA.
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PHA LOÃNG & QUY ĐỔI */}
      {tab === "dilution" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={cardStyle}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 800,
                color: "#2d1e6b",
                marginBottom: 8,
              }}
            >
              Pha loãng dung dịch (C₁ · V₁ = C₂ · V₂)
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr 1fr",
                gap: 6,
              }}
            >
              <div>
                <label style={labelStyle}>Nồng độ gốc C₁</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="VD: 90"
                  value={c1}
                  onChange={(e) => setC1(e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>Nồng độ đích C₂</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="VD: 70"
                  value={c2}
                  onChange={(e) => setC2(e.target.value)}
                />
              </div>
              <div>
                <label style={labelStyle}>Thể tích V₂ (mL)</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="VD: 100"
                  value={v2}
                  onChange={(e) => setV2(e.target.value)}
                />
              </div>
            </div>

            {parseNum(c2) > parseNum(c1) && (
              <div
                style={{
                  fontSize: 11.5,
                  color: "#b91c1c",
                  fontWeight: 700,
                  marginTop: 8,
                }}
              >
                ⚠️ Nồng độ đích C₂ phải nhỏ hơn hoặc bằng nồng độ gốc C₁.
              </div>
            )}

            {dilutionResult && (
              <div
                style={{
                  marginTop: 10,
                  padding: 10,
                  borderRadius: 12,
                  background: "#f3f0ff",
                  border: "1px solid #c7bbf5",
                  fontSize: 12.5,
                  color: "#251c4a",
                  lineHeight: 1.6,
                }}
              >
                • Lấy dung dịch gốc (V₁):{" "}
                <strong style={{ color: "#5542c6" }}>
                  {dilutionResult.stockVolume} mL
                </strong>
                <br />• Thêm dung môi vừa đủ:{" "}
                <strong style={{ color: "#3730a3" }}>
                  {dilutionResult.diluentVolume} mL
                </strong>
              </div>
            )}
          </div>

          <div style={cardStyle}>
            <div
              style={{
                fontSize: 12,
                fontWeight: 800,
                color: "#2d1e6b",
                marginBottom: 8,
              }}
            >
              Quy đổi nhanh tại quầy
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 8,
              }}
            >
              <div>
                <label style={labelStyle}>mg → mcg (×1000)</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="Nhập mg..."
                  value={quickMg}
                  onChange={(e) => setQuickMg(e.target.value)}
                />
                {Number.isFinite(quickMgVal) && (
                  <div
                    style={{ fontSize: 12, color: "#5542c6", marginTop: 4 }}
                  >
                    = <strong>{quickMgVal * 1000} mcg</strong>
                  </div>
                )}
              </div>
              <div>
                <label style={labelStyle}>mL → giọt (20 giọt/mL)</label>
                <input
                  style={inputStyle}
                  inputMode="decimal"
                  placeholder="Nhập mL..."
                  value={quickMl}
                  onChange={(e) => setQuickMl(e.target.value)}
                />
                {Number.isFinite(quickMlVal) && (
                  <div
                    style={{ fontSize: 12, color: "#3730a3", marginTop: 4 }}
                  >
                    ≈ <strong>{Math.round(quickMlVal * 20)} giọt</strong>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Miễn trừ trách nhiệm */}
      <div
        style={{
          marginTop: "auto",
          paddingTop: 6,
          fontSize: 10.5,
          color: "#6b6294",
          textAlign: "center",
          lineHeight: 1.45,
        }}
      >
        Công cụ hỗ trợ tính toán tham khảo cho nhân viên y tế — luôn đối chiếu
        Dược thư và tờ hướng dẫn sử dụng trước khi cấp phát.
      </div>
    </div>
  );
}