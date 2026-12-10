"use client";

import React, { useState } from "react";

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
  borderRadius: 8,
  border: "1px solid rgba(148, 163, 184, 0.3)",
  background: "rgba(15, 23, 42, 0.8)",
  color: "#f8fafc",
  fontSize: 12.5,
  outline: "none",
  boxSizing: "border-box",
};

export default function MedCardApp() {
  const [packLabel, setPackLabel] = useState<string>("");
  const [rows, setRows] = useState<MedRow[]>([createEmptyRow()]);
  const [generalNote, setGeneralNote] = useState<string>(
    "Uống với nước lọc. Nếu có dấu hiệu bất thường, ngưng thuốc và liên hệ dược sĩ / bác sĩ."
  );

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
    setRows((prev) => (prev.length <= 1 ? [createEmptyRow()] : prev.filter((r) => r.id !== id)));
  };

  const handleClearSession = () => {
    setPackLabel("");
    setRows([createEmptyRow()]);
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

    // Nền trắng độ tương phản cao
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    // Header xanh đậm
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, width, headerHeight);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 34px sans-serif";
    ctx.fillText("PHIẾU HƯỚNG DẪN UỐNG THUỐC", 36, 56);

    ctx.fillStyle = "#7dd3fc";
    ctx.font = "600 20px sans-serif";
    const subTitle = packLabel.trim()
      ? `Nhãn đơn: ${packLabel.trim()}  •  Chế độ Ẩn danh (không lưu thông tin cá nhân)`
      : "Chế độ Ẩn danh  •  Đối chiếu trực tiếp theo vỉ / hộp thuốc";
    ctx.fillText(subTitle, 36, 98);

    // Thanh tiêu đề cột
    const tableY = headerHeight;
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(0, tableY, width, 52);
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("TÊN THUỐC & THỜI ĐIỂM", 32, tableY + 33);
    ctx.fillText("SÁNG", 470, tableY + 33);
    ctx.fillText("TRƯA", 590, tableY + 33);
    ctx.fillText("CHIỀU", 705, tableY + 33);
    ctx.fillText("TỐI", 840, tableY + 33);

    // Các dòng thuốc
    items.forEach((item, idx) => {
      const y = tableY + 52 + idx * rowHeight;
      ctx.fillStyle = idx % 2 === 0 ? "#ffffff" : "#f8fafc";
      ctx.fillRect(0, y, width, rowHeight);

      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, y + rowHeight);
      ctx.lineTo(width, y + rowHeight);
      ctx.stroke();

      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 24px sans-serif";
      const title = item.name.trim() || `Thuốc số ${idx + 1}`;
      ctx.fillText(title.slice(0, 34), 32, y + 38);

      ctx.fillStyle = "#0369a1";
      ctx.font = "bold 18px sans-serif";
      ctx.fillText(`⏰ ${item.timing}`, 32, y + 68);

      if (item.note.trim()) {
        ctx.fillStyle = "#475569";
        ctx.font = "17px sans-serif";
        ctx.fillText(`Lưu ý: ${item.note.trim().slice(0, 42)}`, 32, y + 96);
      }

      const drawSlot = (val: string, x: number) => {
        ctx.fillStyle = val.trim() ? "#0f172a" : "#94a3b8";
        ctx.font = val.trim() ? "bold 24px sans-serif" : "20px sans-serif";
        ctx.fillText(val.trim() || "—", x, y + 64);
      };

      drawSlot(item.morning, 468);
      drawSlot(item.noon, 588);
      drawSlot(item.afternoon, 706);
      drawSlot(item.evening, 832);
    });

    // Lưu ý chung
    const footerY = tableY + 52 + items.length * rowHeight;
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(24, footerY + 14, width - 48, 56);
    ctx.fillStyle = "#92400e";
    ctx.font = "bold 18px sans-serif";
    ctx.fillText(`Lưu ý chung: ${generalNote.slice(0, 82)}`, 38, footerY + 48);

    ctx.fillStyle = "#64748b";
    ctx.font = "15px sans-serif";
    ctx.fillText(
      "Phiếu hướng dẫn hỗ trợ ghi nhớ • Không thay thế đơn thuốc của bác sĩ",
      36,
      footerY + 98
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
        background: "linear-gradient(180deg, #0b1324 0%, #0f172a 100%)",
        color: "#f8fafc",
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
        }}
      >
        <div>
          <div style={{ fontSize: 15, fontWeight: 800 }}>
            📋 Thẻ Uống Thuốc · Ẩn danh
          </div>
          <div style={{ fontSize: 11, color: "#94a3b8" }}>
            Không thu thập tên / SĐT · Xuất ảnh PNG hoặc in phiếu tại chỗ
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

      {/* Nhãn gợi nhớ tùy chọn */}
      <div
        style={{
          background: "rgba(30, 41, 59, 0.65)",
          border: "1px solid rgba(148, 163, 184, 0.22)",
          borderRadius: 12,
          padding: 10,
        }}
      >
        <label
          style={{
            display: "block",
            fontSize: 11.5,
            fontWeight: 700,
            color: "#cbd5e1",
            marginBottom: 4,
          }}
        >
          Nhãn gợi nhớ tùy chọn (không ghi họ tên / SĐT)
        </label>
        <input
          style={inputStyle}
          placeholder="VD: Đơn ngày 10/12 · Gói số 1"
          value={packLabel}
          onChange={(e) => setPackLabel(e.target.value)}
        />
      </div>

      {/* Danh sách dòng thuốc */}
      {rows.map((row, idx) => (
        <div
          key={row.id}
          style={{
            background: "rgba(30, 41, 59, 0.72)",
            border: "1px solid rgba(148, 163, 184, 0.25)",
            borderRadius: 14,
            padding: 10,
            display: "flex",
            flexDirection: "column",
            gap: 8,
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
                border: "1px solid rgba(148,163,184,0.3)",
                background: "transparent",
                color: "#fca5a5",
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
                  border: "1px solid rgba(56, 189, 248, 0.35)",
                  background: "rgba(14, 165, 233, 0.14)",
                  color: "#7dd3fc",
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
              <div style={{ fontSize: 10.5, color: "#fde68a", marginBottom: 3 }}>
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
              <div style={{ fontSize: 10.5, color: "#bae6fd", marginBottom: 3 }}>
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
              <div style={{ fontSize: 10.5, color: "#fed7aa", marginBottom: 3 }}>
                🌇 Chiều
              </div>
              <input
                style={inputStyle}
                placeholder="—"
                value={row.afternoon}
                onChange={(e) => updateRow(row.id, { afternoon: e.target.value })}
              />
            </div>
            <div>
              <div style={{ fontSize: 10.5, color: "#c7d2fe", marginBottom: 3 }}>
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
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1.3fr", gap: 6 }}>
            <select
              style={inputStyle}
              value={row.timing}
              onChange={(e) => updateRow(row.id, { timing: e.target.value })}
            >
              {TIMING_OPTIONS.map((opt) => (
                <option key={opt} value={opt} style={{ color: "#0f172a" }}>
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
          border: "1px dashed rgba(56, 189, 248, 0.55)",
          background: "rgba(14, 165, 233, 0.1)",
          color: "#7dd3fc",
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
          background: "rgba(30, 41, 59, 0.65)",
          border: "1px solid rgba(148, 163, 184, 0.22)",
          borderRadius: 12,
          padding: 10,
        }}
      >
        <label
          style={{
            display: "block",
            fontSize: 11.5,
            fontWeight: 700,
            color: "#cbd5e1",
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
          color: "#0f172a",
          borderRadius: 14,
          padding: 12,
          boxShadow: "0 10px 28px rgba(0,0,0,0.35)",
        }}
      >
        <div
          style={{
            fontSize: 13.5,
            fontWeight: 900,
            textAlign: "center",
            borderBottom: "2px solid #0f172a",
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
              borderBottom: "1px solid #e2e8f0",
              fontSize: 12,
            }}
          >
            <div style={{ fontWeight: 800, fontSize: 13 }}>
              {i + 1}. {r.name.trim() || "(Chưa nhập tên thuốc)"}
            </div>
            <div style={{ color: "#0369a1", fontWeight: 700, marginTop: 2 }}>
              ⏰ {r.timing}
              {r.note.trim() ? ` · ${r.note.trim()}` : ""}
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4, 1fr)",
                gap: 4,
                marginTop: 5,
                background: "#f1f5f9",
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
            borderRadius: 10,
            background: "linear-gradient(135deg, #16a34a, #0ea5e9)",
            color: "#ffffff",
            padding: "10px 8px",
            fontSize: 12,
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          🖼️ Tải ảnh PNG
        </button>
        <button
          onClick={() => handlePrint("a5")}
          style={{
            border: "1px solid rgba(56, 189, 248, 0.5)",
            borderRadius: 10,
            background: "rgba(30, 41, 59, 0.9)",
            color: "#e0f2fe",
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
            border: "1px solid rgba(148, 163, 184, 0.4)",
            borderRadius: 10,
            background: "rgba(30, 41, 59, 0.9)",
            color: "#f8fafc",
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