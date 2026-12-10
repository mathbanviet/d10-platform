"use client";

import React, { useMemo, useState } from "react";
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
  border: "1px solid rgba(148, 163, 184, 0.3)",
  background: "rgba(15, 23, 42, 0.75)",
  color: "#f8fafc",
  fontSize: 13,
  outline: "none",
  boxSizing: "border-box",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: 11.5,
  color: "#cbd5e1",
  fontWeight: 700,
  marginBottom: 4,
};

const cardStyle: React.CSSProperties = {
  background: "rgba(30, 41, 59, 0.65)",
  border: "1px solid rgba(148, 163, 184, 0.22)",
  borderRadius: 14,
  padding: 12,
};

export default function PharmaCalcApp() {
  const [tab, setTab] = useState<CalcTab>("crcl");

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
      bg: "rgba(16, 185, 129, 0.16)",
      border: "rgba(52, 211, 153, 0.5)",
      text: "#6ee7b7",
    },
    warn: {
      bg: "rgba(245, 158, 11, 0.16)",
      border: "rgba(251, 191, 36, 0.5)",
      text: "#fcd34d",
    },
    danger: {
      bg: "rgba(239, 68, 68, 0.18)",
      border: "rgba(248, 113, 113, 0.6)",
      text: "#fca5a5",
    },
  };

  return (
    <div
      style={{
        height: "100%",
        overflowY: "auto",
        padding: 12,
        background: "linear-gradient(180deg, #0b1324 0%, #0f172a 100%)",
        color: "#f8fafc",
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
        }}
      >
        <div>
          <div style={{ fontSize: 15, fontWeight: 800 }}>
            ⚗️ Pharma Calc · Ẩn danh
          </div>
          <div style={{ fontSize: 11, color: "#94a3b8" }}>
            Chỉ xử lý trên RAM · Không lưu dữ liệu bệnh nhân
          </div>
        </div>
        <button
          onClick={handleClearSession}
          style={{
            border: "1px solid rgba(248, 113, 113, 0.45)",
            background: "rgba(239, 68, 68, 0.15)",
            color: "#fecaca",
            borderRadius: 10,
            padding: "6px 10px",
            fontSize: 11.5,
            fontWeight: 700,
            cursor: "pointer",
            flexShrink: 0,
          }}
        >
          🧹 Xóa phiên
        </button>
      </div>

      {/* 4 Tab chuyên môn */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(4, 1fr)",
          gap: 5,
          background: "rgba(15, 23, 42, 0.85)",
          padding: 4,
          borderRadius: 12,
          border: "1px solid rgba(148, 163, 184, 0.2)",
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
              borderRadius: 9,
              padding: "8px 4px",
              fontSize: 11.5,
              fontWeight: 800,
              cursor: "pointer",
              background:
                tab === t.id
                  ? "linear-gradient(135deg, #0ea5e9, #2563eb)"
                  : "transparent",
              color: tab === t.id ? "#ffffff" : "#94a3b8",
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
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                  {(["male", "female"] as BiologicalSex[]).map((g) => (
                    <button
                      key={g}
                      onClick={() => setSex(g)}
                      style={{
                        border:
                          sex === g
                            ? "1px solid #38bdf8"
                            : "1px solid rgba(148,163,184,0.25)",
                        background:
                          sex === g ? "rgba(14,165,233,0.22)" : "rgba(15,23,42,0.6)",
                        color: "#f8fafc",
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
                    border: "1px solid rgba(56, 189, 248, 0.45)",
                    background: "rgba(14, 165, 233, 0.16)",
                    color: "#7dd3fc",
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
                borderRadius: 14,
                padding: 12,
                background: toneColors[crclResult.stageTone].bg,
                border: `1px solid ${toneColors[crclResult.stageTone].border}`,
              }}
            >
              <div style={{ fontSize: 11.5, color: "#cbd5e1" }}>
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
              <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
                {crclResult.stageLabel}
              </div>
              <div style={{ fontSize: 11.5, color: "#e2e8f0", lineHeight: 1.55 }}>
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
                    borderTop: "1px solid rgba(148, 163, 184, 0.25)",
                    fontSize: 11.5,
                    color: "#fde68a",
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
            <div style={{ ...cardStyle, fontSize: 12, color: "#94a3b8" }}>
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
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 5 }}>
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
                            ? "1px solid #38bdf8"
                            : "1px solid rgba(148,163,184,0.25)",
                        background:
                          doseBasis === b.id
                            ? "rgba(14,165,233,0.22)"
                            : "rgba(15,23,42,0.6)",
                        color: "#f8fafc",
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

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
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
                borderRadius: 14,
                padding: 12,
                background: doseResult.exceedsMaxDaily
                  ? toneColors.danger.bg
                  : toneColors.ok.bg,
                border: `1px solid ${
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
                  <div style={{ fontSize: 11, color: "#cbd5e1" }}>Mỗi lần uống</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: "#38bdf8" }}>
                    {doseResult.perDoseMg} mg
                  </div>
                  {doseResult.perDoseMl !== null && (
                    <div style={{ fontSize: 13.5, fontWeight: 800, color: "#6ee7b7" }}>
                      ≈ {doseResult.perDoseMl} mL / lần
                    </div>
                  )}
                </div>
                <div>
                  <div style={{ fontSize: 11, color: "#cbd5e1" }}>Tổng liều / ngày</div>
                  <div style={{ fontSize: 20, fontWeight: 900, color: "#f8fafc" }}>
                    {doseResult.dailyMg} mg
                  </div>
                  {doseResult.dailyMl !== null && (
                    <div style={{ fontSize: 12.5, color: "#cbd5e1" }}>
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
                    borderTop: "1px solid rgba(248, 113, 113, 0.35)",
                    fontSize: 12,
                    color: "#fecaca",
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
            <div style={{ ...cardStyle, fontSize: 12, color: "#94a3b8" }}>
              Nhập Cân nặng, Liều chỉ định và Số lần/ngày (thêm hàm lượng siro nếu cần đổi ra mL).
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BMI & BSA */}
      {tab === "body" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={cardStyle}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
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
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <div style={cardStyle}>
                <div style={{ fontSize: 11, color: "#94a3b8" }}>BMI (Châu Á)</div>
                <div style={{ fontSize: 24, fontWeight: 900, color: "#38bdf8" }}>
                  {bodyResult.bmi}
                </div>
                <div style={{ fontSize: 11.5, color: "#cbd5e1", marginTop: 4 }}>
                  {bodyResult.bmiCategoryAsia}
                </div>
              </div>
              <div style={cardStyle}>
                <div style={{ fontSize: 11, color: "#94a3b8" }}>BSA (Mosteller)</div>
                <div style={{ fontSize: 24, fontWeight: 900, color: "#34d399" }}>
                  {bodyResult.bsaMosteller} m²
                </div>
                <div style={{ fontSize: 11.5, color: "#cbd5e1", marginTop: 4 }}>
                  Diện tích bề mặt cơ thể
                </div>
              </div>
            </div>
          ) : (
            <div style={{ ...cardStyle, fontSize: 12, color: "#94a3b8" }}>
              Nhập Cân nặng (kg) và Chiều cao (30–250 cm) để tính BMI &amp; BSA.
            </div>
          )}
        </div>
      )}

      {/* TAB 4: PHA LOÃNG & QUY ĐỔI */}
      {tab === "dilution" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={cardStyle}>
            <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 8 }}>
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
              <div style={{ fontSize: 11.5, color: "#fca5a5", marginTop: 8 }}>
                ⚠️ Nồng độ đích C₂ phải nhỏ hơn hoặc bằng nồng độ gốc C₁.
              </div>
            )}

            {dilutionResult && (
              <div
                style={{
                  marginTop: 10,
                  padding: 10,
                  borderRadius: 10,
                  background: "rgba(14, 165, 233, 0.14)",
                  border: "1px solid rgba(56, 189, 248, 0.35)",
                  fontSize: 12.5,
                  lineHeight: 1.6,
                }}
              >
                • Lấy dung dịch gốc (V₁):{" "}
                <strong style={{ color: "#38bdf8" }}>
                  {dilutionResult.stockVolume} mL
                </strong>
                <br />• Thêm dung môi vừa đủ:{" "}
                <strong style={{ color: "#6ee7b7" }}>
                  {dilutionResult.diluentVolume} mL
                </strong>
              </div>
            )}
          </div>

          <div style={cardStyle}>
            <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 8 }}>
              Quy đổi nhanh tại quầy
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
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
                  <div style={{ fontSize: 12, color: "#38bdf8", marginTop: 4 }}>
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
                  <div style={{ fontSize: 12, color: "#6ee7b7", marginTop: 4 }}>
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
          color: "#64748b",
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