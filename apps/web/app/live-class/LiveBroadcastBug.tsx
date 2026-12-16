"use client";

import React from "react";

interface LiveBroadcastBugProps {
  isLive?: boolean;
  isRecording?: boolean;
  compact?: boolean;
}

/**
 * Logo góc truyền hình (Broadcast Bug) "ĐIỂM 10⁺" / "ONLINE" xếp dọc gọn gàng
 * Cách điệu theo phong cách truyền hình VTV1 (sắc màu Đỏ - Xanh lam - Vàng kim),
 * hiển thị ở góc trên bên phải xuyên suốt quá trình gọi video.
 */
export default function LiveBroadcastBug({
  isLive = true,
  isRecording = false,
  compact = false,
}: LiveBroadcastBugProps) {
  return (
    <div
      aria-label="ĐIỂM 10+ ONLINE"
      className={
        "pointer-events-none select-none z-30 inline-flex flex-col items-center rounded-lg " +
        "bg-slate-950/55 backdrop-blur-md border border-white/20 shadow-[0_4px_16px_rgba(0,0,0,0.45)] " +
        (compact ? "px-2 py-1 gap-0.5" : "px-2.5 py-1.5 gap-1")
      }
    >
      {/* Hàng trên: Dải 3 màu truyền hình + chữ ĐIỂM 10⁺ */}
      <div className="flex items-center gap-1 leading-none">
        <span
          aria-hidden="true"
          className="inline-flex items-center gap-[2px] mr-0.5"
        >
          <span className="w-[3px] h-2.5 rounded-full bg-[#ef4444] shadow-[0_0_5px_rgba(239,68,68,0.85)]" />
          <span className="w-[3px] h-2.5 rounded-full bg-[#38bdf8] shadow-[0_0_5px_rgba(56,189,248,0.85)]" />
          <span className="w-[3px] h-2.5 rounded-full bg-[#facc15] shadow-[0_0_5px_rgba(250,204,21,0.85)]" />
        </span>
        <span
          className={
            "font-black tracking-tight bg-gradient-to-b from-white via-sky-100 to-sky-200 bg-clip-text text-transparent drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] " +
            (compact ? "text-[10.5px]" : "text-xs")
          }
        >
          ĐIỂM{" "}
          <span className="bg-gradient-to-tr from-amber-300 via-yellow-200 to-white bg-clip-text text-transparent">
            10
          </span>
          <sup className="text-[0.72em] font-black text-amber-300 ml-[1px]">
            +
          </sup>
        </span>
      </div>

      {/* Hàng dưới: Nhãn đỏ ONLINE (hoặc REC) gọn gàng ngay bên dưới */}
      <span
        className={
          "w-full inline-flex items-center justify-center gap-1 rounded-[4px] bg-gradient-to-r from-[#dc2626] via-[#e11d48] to-[#b91c1c] text-white font-black uppercase tracking-[0.14em] leading-none shadow-[0_1px_8px_rgba(220,38,38,0.65)] " +
          (compact ? "px-1.5 py-[2px] text-[7.5px]" : "px-2 py-[3px] text-[8.5px]")
        }
      >
        {(isLive || isRecording) && (
          <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
        )}
        <span>{isRecording ? "REC" : "ONLINE"}</span>
      </span>
    </div>
  );
}
