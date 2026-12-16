"use client";

import React from "react";

interface LiveBroadcastBugProps {
  /** Hiện chấm đỏ TRỰC TIẾP khi đang gọi video hoặc ghi hình */
  isLive?: boolean;
  isRecording?: boolean;
  compact?: boolean;
}

/**
 * Logo góc truyền hình (Broadcast Bug) "ĐIỂM 10⁺ ONLINE"
 * Cách điệu theo phong cách đồ họa truyền hình VTV1 (dải đỏ - xanh - vàng sắc nét,
 * gọn nhẹ, trong suốt vừa phải, đặt góc trên bên phải xuyên suốt cuộc gọi video).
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
        "pointer-events-none select-none z-30 flex items-center gap-1.5 rounded-lg " +
        "bg-slate-950/55 backdrop-blur-md border border-white/20 shadow-[0_4px_18px_rgba(0,0,0,0.4)] " +
        (compact ? "px-2 py-1" : "px-2.5 py-1.5")
      }
    >
      {/* Dải 3 sọc sắc màu truyền hình (Đỏ - Xanh lam - Vàng kim) */}
      <div className="flex flex-col gap-[2px] shrink-0" aria-hidden="true">
        <span className="block w-1.5 h-1.5 rounded-xs bg-[#ef4444] shadow-[0_0_6px_rgba(239,68,68,0.85)]" />
        <span className="block w-1.5 h-1.5 rounded-xs bg-[#38bdf8] shadow-[0_0_6px_rgba(56,189,248,0.85)]" />
        <span className="block w-1.5 h-1.5 rounded-xs bg-[#facc15] shadow-[0_0_6px_rgba(250,204,21,0.85)]" />
      </div>

      {/* Khối chữ cách điệu ĐIỂM 10⁺ ONLINE */}
      <div className="flex items-center gap-1.5 leading-none">
        <span
          className={
            "font-black tracking-tight bg-gradient-to-b from-white via-sky-100 to-sky-200 bg-clip-text text-transparent drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)] " +
            (compact ? "text-[11px]" : "text-xs sm:text-[13px]")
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

        {/* Dải nhãn đỏ kiểu VTV1 */}
        <span
          className={
            "inline-flex items-center gap-1 rounded-[4px] bg-gradient-to-r from-[#dc2626] via-[#e11d48] to-[#b91c1c] text-white font-black uppercase tracking-wider shadow-[0_1px_8px_rgba(220,38,38,0.65)] " +
            (compact ? "px-1.5 py-[2px] text-[8.5px]" : "px-1.5 py-[3px] text-[9.5px]")
          }
        >
          {(isLive || isRecording) && (
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
          )}
          <span>{isRecording ? "REC" : "ONLINE"}</span>
        </span>
      </div>
    </div>
  );
}
