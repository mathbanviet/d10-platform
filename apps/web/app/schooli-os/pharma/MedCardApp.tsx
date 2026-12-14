"use client";

import React, { useEffect, useState } from "react";
import { AnonymousMedCardDraft, pharmaLiveStore } from "./core/hisEngine";

interface MedRow {
  id: string;
  name: string;
  morning: string;
  noon: string;
  afternoon: string;
  evening: string;
  timing: string;
  note: string;
}

const TIMING_OPTIONS = [
  "Sau ăn",
  "Trước ăn 30p",
  "Trong bữa ăn",
  "Trước khi ngủ",
  "Khi sốt / đau",
];

function createEmptyRow(): MedRow {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: "",
    morning: "",
    noon: "",
    afternoon: "",
    evening: "",
    timing: "Sau ăn",
    note: "",
  };
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "7px 9px",
  borderRadius: 9,
  border: "1px solid #d8d0f2",
  background: "#ffffff",
  color: "#251c4a",
  fontSize: 12.5,
  outline: "none",
  boxSizing: "border-box",
};

export default function MedCardApp() {
  const [packLabel, setPackLabel] = useState<string>("");
  const [rows, setRows] = useState<MedRow[]>([createEmptyRow()]);
  const [importedBanner, setImportedBanner] = useState<string>("");
  const [generalNote, setGeneralNote] = useState<string>(
    "Uống với nước lọc. Nếu có dấu hiệu bất thường, ngưng thuốc và liên hệ dược sĩ / bác sĩ."
  );

  // Tự động nhận bản nháp ẩn danh đẩy từ HIS hoặc POS và xóa đệm ngay lập tức
  useEffect(() => {
    const consumeDraft = (draft: AnonymousMedCardDraft | null) => {
      if (!draft || draft.items.length === 0) return;
      pharmaLiveStore.setPendingMedCardDraft(null);
      setPackLabel(draft.packLabel);
      setRows(
        draft.items.map((item, idx) => ({
          id: `imp-${Date.now()}-${idx}`,
          name: item.name,
          morning: item.morning,
          noon: item.noon,
          afternoon: item.afternoon,
          evening: item.evening,
          timing: TIMING_OPTIONS.includes(item.timing) ? item.timing : "Sau ăn",
          note: item.note,
        }))
      );
      setImportedBanner(
        `Đã nạp ẩn danh ${draft.items.length} thuốc từ ${draft.packLabel} (đã lược bỏ thông tin cá nhân).`
      );
    };

    consumeDraft(pharmaLiveStore.getPendingMedCardDraft());
    return pharmaLiveStore.subscribe(() => {
      consumeDraft(pharmaLiveStore.getPendingMedCardDraft());
    });
  }, []);

  const updateRow = (id: string, patch: Partial<MedRow>) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, ...patch } : row))
    );
  };

  const applyPresetToRow = (
    id: string,
    preset: "bid" | "tid" | "am30" | "prn"
  ) => {
    if (preset === "bid") {
      updateRow(id, {
        morning: "1 viên",
        noon: "",
        afternoon: "",
        evening: "1 viên",
        timing: "Sau ăn",
      });
    } else if (preset === "tid") {
      updateRow(id, {
        morning: "1 viên",
        noon: "1 viên",
        afternoon: "",
        evening: "1 viên",
        timing: "Sau ăn",
      });
    } else if (preset === "am30") {
      updateRow(id, {
        morning: "1 viên",
        noon: "",
        afternoon: "",
        evening: "",
        timing: "Trước ăn 30p",
      });
    } else {
      updateRow(id, {
        morning: "",
        noon: "",
        afternoon: "",
        evening: "",
        timing: "Khi sốt / đau",
        note: "Cách nhau tối thiểu 4–6 giờ",
      });
    }
  };

  const removeRow = (id: string) => {
    setRows((prev) =>
      prev.length <= 1 ? [createEmptyRow()] : prev.filter((r) => r.id !== id)
    );
  };

  const handleClearSession = () => {
    setPackLabel("");
    setRows([createEmptyRow()]);
    setImportedBanner("");
    setGeneralNote(
      "Uống với nước lọc. Nếu có dấu hiệu bất thường, ngưng thuốc và liên hệ dược sĩ / bác sĩ."
    );
  };

  const validRows = rows.filter(
    (r) =>
      r.name.trim() ||
      r.morning.trim() ||
      r.noon.trim() ||
      r.afternoon.trim() ||
      r.evening.trim()
  );

  const handleExportPng = () => {
    const items = validRows.length > 0 ? validRows : rows;
    const width = 960;
    const headerHeight = 128;
    const rowHeight = 112;
    const footerHeight = 120;
    const height = headerHeight + 52 + items.length * rowHeight + footerHeight;

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "#4b38b3";
    ctx.fillRect(0, 0, width, headerHeight);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText("PHIẾU HƯỚNG DẪN UỐNG THUỐC", 36, 56);

    ctx.fillStyle = "#ede9fe";
    ctx.font = "600 20px sans-serif";
    const subTitle = packLabel.trim()
      ? `Nhãn đơn: ${packLabel.trim()}  •  Chế độ Ẩn danh (không lưu thông tin cá nhân)`
      : "Chế độ Ẩn danh  •  Đối chiếu trực tiếp theo vỉ / hộp thuốc";
    ctx.fillText(subTitle, 36, 98);

    const tableY = headerHeight;
    ctx.fillStyle = "#f3f0ff";
    ctx.fillRect(0, tableY, width, 52);
    ctx.fillStyle = "#2d1e6b";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("TÊN THUỐC & THỜI ĐIỂM", 32, tableY + 33, 410);
    ctx.textAlign = "center";
    ctx.fillText("SÁNG", 500, tableY + 33, 108);
    ctx.fillText("TRƯA", 620, tableY + 33, 108);
    ctx.fillText("CHIỀU", 740, tableY + 33, 108);
    ctx.fillText("TỐI", 860, tableY + 33, 108);

    items.forEach((item, idx) => {
      const y = tableY + 52 + idx * rowHeight;
      ctx.fillStyle = idx % 2 === 0 ? "#ffffff" : "#faf8ff";
      ctx.fillRect(0, y, width, rowHeight);

      ctx.strokeStyle = "#e6e0f8";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y + rowHeight);
      ctx.lineTo(width, y + rowHeight);
      ctx.stroke();

      ctx.textAlign = "left";
      ctx.fillStyle = "#251c4a";
      ctx.font = "bold 22px sans-serif";
      const title = item.name.trim() || `Thuốc số ${idx + 1}`;
      ctx.fillText(title, 32, y + 38, 410);

      ctx.fillStyle = "#5542c6";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(`⏰ ${item.timing}`, 32, y + 68, 410);

      if (item.note.trim()) {
        ctx.fillStyle = "#5c5282";
        ctx.font = "16.5px sans-serif";
        ctx.fillText(`Lưu ý: ${item.note.trim()}`, 32, y + 96, 410);
      }

      const drawSlot = (val: string, centerX: number) => {
        const text = val.trim() || "—";
        ctx.textAlign = "center";
        ctx.fillStyle = val.trim() ? "#251c4a" : "#a59dc4";
        ctx.font = val.trim() ? "bold 20px sans-serif" : "20px sans-serif";
        ctx.fillText(text, centerX, y + 64, 108);
      };

      drawSlot(item.morning, 500);
      drawSlot(item.noon, 620);
      drawSlot(item.afternoon, 740);
      drawSlot(item.evening, 860);
    });

    ctx.textAlign = "left";
    const footerY = tableY + 52 + items.length * rowHeight;
    ctx.fillStyle = "#faf5ff";
    ctx.fillRect(24, footerY + 14, width - 48, 56);
    ctx.fillStyle = "#4b38b3";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(`Lưu ý chung: ${generalNote}`, 38, footerY + 48, width - 76);

    ctx.fillStyle = "#6b6294";
    ctx.font = "15px sans-serif";
    ctx.fillText(
      "Phiếu hướng dẫn hỗ trợ ghi nhớ • Không thay thế đơn thuốc của bác sĩ",
      36,
      footerY + 98,
      width - 72
    );

    const link = document.createElement("a");
    link.download = `the-uong-thuoc-${Date.now()}.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  const handlePrint = (paper: "a5" | "k80") => {
    const items = validRows.length > 0 ? validRows : rows;
    const win = window.open("", "_blank", "width=720,height=800");
    if (!win) return;

    const isK80 = paper === "k80";
    const rowsHtml = items
      .map(
        (item, idx) => `
      <tr>
        <td>
          <strong>${escapeHtml(item.name.trim() || `Thuốc số ${idx + 1}`)}</strong>
          <div class="sub">⏰ ${escapeHtml(item.timing)}${
          item.note.trim() ? ` · ${escapeHtml(item.note.trim())}` : ""
        }</div>
        </td>
        <td class="c">${escapeHtml(item.morning.trim() || "—")}</td>
        <td class="c">${escapeHtml(item.noon.trim() || "—")}</td>
        <td class="c">${escapeHtml(item.afternoon.trim() || "—")}</td>
        <td class="c">${escapeHtml(item.evening.trim() || "—")}</td>
      </tr>`
      )
      .join("");

    win.document.write(`<!doctype html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>Phiếu uống thuốc</title>
<style>
  @page { size: ${isK80 ? "80mm auto" : "A5 portrait"}; margin: ${
      isK80 ? "4mm" : "10mm"
    }; }
  body { font-family: Arial, sans-serif; color: #000; margin: 0; font-size: ${
    isK80 ? "11px" : "13px"
  }; }
  h1 { font-size: ${isK80 ? "14px" : "18px"}; margin: 0 0 4px; text-align: center; }
  .meta { text-align: center; font-size: ${
    isK80 ? "10px" : "11px"
  }; margin-bottom: 10px; }
  table { width: 100%; border-collapse: collapse; }
  th, td { border: 1px solid #000; padding: ${
    isK80 ? "4px 3px" : "7px 6px"
  }; vertical-align: top; }
  th { background: #eee; font-size: ${isK80 ? "10px" : "12px"}; }
  .c { text-align: center; font-weight: bold; white-space: nowrap; }
  .sub { font-size: ${isK80 ? "9.5px" : "11px"}; margin-top: 2px; }
  .note { margin-top: 10px; padding: 6px; border: 1px dashed #000; font-size: ${
    isK80 ? "10px" : "12px"
  }; }
</style>
</head>
<body>
  <h1>PHIẾU HƯỚNG DẪN UỐNG THUỐC</h1>
  <div class="meta">${
    packLabel.trim() ? `Nhãn đơn: ${escapeHtml(packLabel.trim())} · ` : ""
  }Phiếu ẩn danh (không lưu thông tin cá nhân)</div>
  <table>
    <thead>
      <tr>
        <th>Tên thuốc / Cách dùng</th>
        <th>Sáng</th>
        <th>Trưa</th>
        <th>Chiều</th>
        <th>Tối</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="note"><strong>Lưu ý chung:</strong> ${escapeHtml(generalNote)}</div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`);
    win.document.close();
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
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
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
            📋 Thẻ Uống Thuốc · Ẩn danh
          </div>
          <div style={{ fontSize: 11, color: "#6b6294" }}>
            Không thu thập tên / SĐT · Xuất ảnh PNG hoặc in phiếu tại chỗ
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

      {/* Thông báo vừa nạp tự động từ HIS/POS */}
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

      {/* Nhãn gợi nhớ tùy chọn */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e6e0f8",
          borderRadius: 14,
          padding: 10,
          boxShadow: "0 6px 20px rgba(76, 59, 145, 0.04)",
        }}
      >
        <label
          style={{
            display: "block",
            fontSize: 11.5,
            fontWeight: 700,
            color: "#433878",
            marginBottom: 4,
          }}
        >
          Nhãn gợi nhớ tùy chọn (không ghi họ tên / SĐT)
        </label>
        <input
          style={inputStyle}
          placeholder="VD: Đơn ngày 11/12 · Gói số 1"
          value={packLabel}
          onChange={(e) => setPackLabel(e.target.value)}
        />
      </div>

      {/* Danh sách dòng thuốc */}
      {rows.map((row, idx) => (
        <div
          key={row.id}
          style={{
            background: "#ffffff",
            border: "1px solid #e6e0f8",
            borderRadius: 16,
            padding: 10,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            boxShadow: "0 8px 24px rgba(76, 59, 145, 0.06)",
          }}
        >
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <input
              style={{ ...inputStyle, fontWeight: 700 }}
              placeholder={`Tên thuốc #${idx + 1} + hàm lượng (VD: Paracetamol 500mg)`}
              value={row.name}
              onChange={(e) => updateRow(row.id, { name: e.target.value })}
            />
            <button
              onClick={() => removeRow(row.id)}
              title="Xóa dòng thuốc"
              style={{
                border: "1px solid #fecaca",
                background: "#fef2f2",
                color: "#b91c1c",
                borderRadius: 8,
                padding: "6px 9px",
                fontSize: 12,
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              ✕
            </button>
          </div>

          {/* Nút mẫu nhanh 1 chạm */}
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
            {[
              { key: "bid" as const, label: "Sáng 1 · Tối 1" },
              { key: "tid" as const, label: "Sáng 1 · Trưa 1 · Tối 1" },
              { key: "am30" as const, label: "Trước ăn sáng 30p" },
              { key: "prn" as const, label: "Khi sốt / đau" },
            ].map((p) => (
              <button
                key={p.key}
                onClick={() => applyPresetToRow(row.id, p.key)}
                style={{
                  border: "1px solid #d8d0f2",
                  background: "#f4f1ff",
                  color: "#4c35b5",
                  borderRadius: 999,
                  padding: "3px 8px",
                  fontSize: 10.5,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                ⚡ {p.label}
              </button>
            ))}
          </div>

          {/* 4 ô buổi uống */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 6,
            }}
          >
            <div>
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: "#6b21a8",
                  marginBottom: 3,
                }}
              >
                ☀️ Sáng
              </div>
              <input
                style={inputStyle}
                placeholder="1 viên"
                value={row.morning}
                onChange={(e) => updateRow(row.id, { morning: e.target.value })}
              />
            </div>
            <div>
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: "#4338ca",
                  marginBottom: 3,
                }}
              >
                🌤️ Trưa
              </div>
              <input
                style={inputStyle}
                placeholder="—"
                value={row.noon}
                onChange={(e) => updateRow(row.id, { noon: e.target.value })}
              />
            </div>
            <div>
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: "#7c2d12",
                  marginBottom: 3,
                }}
              >
                🌇 Chiều
              </div>
              <input
                style={inputStyle}
                placeholder="—"
                value={row.afternoon}
                onChange={(e) =>
                  updateRow(row.id, { afternoon: e.target.value })
                }
              />
            </div>
            <div>
              <div
                style={{
                  fontSize: 10.5,
                  fontWeight: 700,
                  color: "#312e81",
                  marginBottom: 3,
                }}
              >
                🌙 Tối
              </div>
              <input
                style={inputStyle}
                placeholder="1 viên"
                value={row.evening}
                onChange={(e) => updateRow(row.id, { evening: e.target.value })}
              />
            </div>
          </div>

          {/* Thời điểm & Ghi chú */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1.3fr",
              gap: 6,
            }}
          >
            <select
              style={inputStyle}
              value={row.timing}
              onChange={(e) => updateRow(row.id, { timing: e.target.value })}
            >
              {TIMING_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
            <input
              style={inputStyle}
              placeholder="Ghi chú (VD: Lắc đều, gây buồn ngủ)"
              value={row.note}
              onChange={(e) => updateRow(row.id, { note: e.target.value })}
            />
          </div>
        </div>
      ))}

      <button
        onClick={() => setRows((prev) => [...prev, createEmptyRow()])}
        style={{
          border: "1.5px dashed #9f8ef7",
          background: "#f6f3ff",
          color: "#4c35b5",
          borderRadius: 12,
          padding: "9px 12px",
          fontSize: 12.5,
          fontWeight: 800,
          cursor: "pointer",
        }}
      >
        ➕ Thêm dòng thuốc
      </button>

      {/* Lưu ý chung */}
      <div
        style={{
          background: "#ffffff",
          border: "1px solid #e6e0f8",
          borderRadius: 14,
          padding: 10,
        }}
      >
        <label
          style={{
            display: "block",
            fontSize: 11.5,
            fontWeight: 700,
            color: "#433878",
            marginBottom: 4,
          }}
        >
          Lưu ý chung cuối phiếu
        </label>
        <input
          style={inputStyle}
          value={generalNote}
          onChange={(e) => setGeneralNote(e.target.value)}
        />
      </div>

      {/* Xem trước phiếu cỡ chữ lớn */}
      <div
        style={{
          background: "#ffffff",
          color: "#251c4a",
          borderRadius: 16,
          padding: 12,
          border: "1.5px solid #c7bbf5",
          boxShadow: "0 10px 24px rgba(76, 59, 145, 0.08)",
        }}
      >
        <div
          style={{
            fontSize: 13.5,
            fontWeight: 900,
            textAlign: "center",
            color: "#2d1e6b",
            borderBottom: "2px solid #dcd4f5",
            paddingBottom: 6,
            marginBottom: 8,
          }}
        >
          XEM TRƯỚC PHIẾU UỐNG THUỐC
          {packLabel.trim() ? ` · ${packLabel.trim()}` : ""}
        </div>

        {(validRows.length > 0 ? validRows : rows).map((r, i) => (
          <div
            key={r.id}
            style={{
              padding: "6px 0",
              borderBottom: "1px solid #efeafd",
              fontSize: 12,
            }}
          >
            <div style={{ fontWeight: 800, fontSize: 13, color: "#251c4a" }}>
              {i + 1}. {r.name.trim() || "(Chưa nhập tên thuốc)"}
            </div>
            <div style={{ color: "#5542c6", fontWeight: 700, marginTop: 2 }}>
              ⏰ {r.timing}
              {r.note.trim() ? ` · ${r.note.trim()}` : ""}
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: 4,
                marginTop: 5,
                background: "#f5f2ff",
                color: "#2d1e6b",
                padding: "5px 6px",
                borderRadius: 8,
                textAlign: "center",
                fontWeight: 800,
              }}
            >
              <span>Sáng: {r.morning.trim() || "—"}</span>
              <span>Trưa: {r.noon.trim() || "—"}</span>
              <span>Chiều: {r.afternoon.trim() || "—"}</span>
              <span>Tối: {r.evening.trim() || "—"}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Cụm nút xuất cục bộ */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1.2fr 1fr 1fr",
          gap: 6,
          paddingBottom: 6,
        }}
      >
        <button
          onClick={handleExportPng}
          style={{
            border: "none",
            borderRadius: 11,
            background: "linear-gradient(135deg, #6d5dfc, #5741d9)",
            color: "#ffffff",
            padding: "10px 8px",
            fontSize: 12,
            fontWeight: 800,
            cursor: "pointer",
            boxShadow: "0 6px 16px rgba(87, 65, 217, 0.25)",
          }}
        >
          🖼️ Tải ảnh PNG
        </button>
        <button
          onClick={() => handlePrint("a5")}
          style={{
            border: "1px solid #c7bbf5",
            borderRadius: 11,
            background: "#ffffff",
            color: "#4338ca",
            padding: "10px 8px",
            fontSize: 12,
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          🖨️ In A5
        </button>
        <button
          onClick={() => handlePrint("k80")}
          style={{
            border: "1px solid #dcd4f5",
            borderRadius: 11,
            background: "#f6f3ff",
            color: "#2d1e6b",
            padding: "10px 8px",
            fontSize: 12,
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          🧾 In K80
        </button>
      </div>
    </div>
  );
}