"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, Sparkles, Upload } from "lucide-react";
import {
  ensureVietFontLoaded,
  findVietFontByCss,
  getAllVietFonts,
  preloadVietFontCategory,
  registerUploadedFontFile,
  subscribeCustomFonts,
  VIET_FONT_CATEGORIES,
  type VietFontCategory,
  type VietFontEntry,
} from "./vietFonts";

interface VietFontPickerProps {
  value: string; // cssFamily hiện tại
  onChange: (cssFamily: string, entry: VietFontEntry) => void;
  compact?: boolean;
  align?: "left" | "right";
  onNotify?: (msg: string) => void;
}

export default function VietFontPicker({
  value,
  onChange,
  compact = false,
  align = "left",
  onNotify,
}: VietFontPickerProps) {
  const [open, setOpen] = useState(false);
  const [activeCat, setActiveCat] = useState<VietFontCategory>("thuphap");
  const [query, setQuery] = useState("");
  const [fontListVersion, setFontListVersion] = useState(0);
  const [uploading, setUploading] = useState(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return subscribeCustomFonts(() => setFontListVersion((v) => v + 1));
  }, []);

  // Tự tải font hiện đang được chọn để nút hiển thị đúng dáng chữ
  useEffect(() => {
    void ensureVietFontLoaded(value);
  }, [value]);

  // Khi mở dropdown, tải lười toàn bộ font của danh mục đang xem để xem trước thật
  useEffect(() => {
    if (!open) return;
    preloadVietFontCategory(activeCat);
  }, [open, activeCat]);

  // Đóng khi bấm ra ngoài
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("mousedown", onDown);
    return () => window.removeEventListener("mousedown", onDown);
  }, [open]);

  const allFonts = useMemo(() => {
    void fontListVersion;
    return getAllVietFonts();
  }, [fontListVersion]);

  const currentEntry = useMemo(
    () => findVietFontByCss(value),
    [value, allFonts] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const filteredFonts = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      // Nếu đang gõ tìm kiếm -> tìm trên toàn bộ 52+ font và tải preview các nhóm khớp
      const hits = allFonts.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          f.tag.toLowerCase().includes(q) ||
          (f.googleName?.toLowerCase().includes(q) ?? false)
      );
      return hits;
    }
    return allFonts.filter((f) => f.category === activeCat);
  }, [allFonts, activeCat, query]);

  const handleSelectFont = async (entry: VietFontEntry) => {
    await ensureVietFontLoaded(entry.cssFamily, entry.defaultWeight ?? 400);
    onChange(entry.cssFamily, entry);
    setOpen(false);
  };

  const handleUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    let lastEntry: VietFontEntry | undefined;
    let okCount = 0;
    let lastMsg = "";
    for (const file of Array.from(files)) {
      const res = await registerUploadedFontFile(file);
      lastMsg = res.message;
      if (res.ok && res.entry) {
        okCount++;
        lastEntry = res.entry;
      }
    }
    setUploading(false);
    if (okCount > 0 && lastEntry) {
      setActiveCat("custom");
      onChange(lastEntry.cssFamily, lastEntry);
      onNotify?.(
        okCount > 1
          ? `✨ Đã cài ${okCount} font chữ từ máy tính vào Studio!`
          : lastMsg
      );
    } else if (lastMsg) {
      onNotify?.(lastMsg);
    }
  };

  const displayName = currentEntry
    ? currentEntry.name.replace(/\s*\([^)]+\)\s*$/, "")
    : value.split(",")[0]?.replace(/['"]/g, "") || "Chọn Font Việt";

  return (
    <div ref={wrapperRef} className="relative inline-block">
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".ttf,.otf,.woff,.woff2"
        className="hidden"
        onChange={(e) => {
          void handleUploadFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <button
        type="button"
        onClick={() => {
          if (!open && currentEntry) {
            setActiveCat(currentEntry.category);
          }
          setOpen((v) => !v);
        }}
        className={
          "inline-flex items-center justify-between gap-1.5 rounded border transition cursor-pointer text-left " +
          (compact
            ? "h-6 px-2 min-w-[168px] max-w-[210px] bg-[#1b1c22] hover:border-teal-400/70 border-[#434652] text-white text-[11px]"
            : "w-full px-2.5 py-1.5 bg-[#1e1e1e] hover:border-[#31a8ff] border-[#3c3c3c] text-white text-xs")
        }
        title="Chọn Font chữ Tiếng Việt / Thư pháp Việt hóa hoặc nạp tệp .TTF/.OTF"
      >
        <span
          className="truncate"
          style={{
            fontFamily: value,
            fontSize: compact ? "13px" : "14px",
            lineHeight: 1.15,
          }}
        >
          {displayName}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-teal-300 shrink-0" />
      </button>

      {open && (
        <div
          className={
            "absolute top-full mt-1 z-[70] w-[340px] sm:w-[390px] rounded-xl bg-[#1f2128] border border-teal-400/45 shadow-2xl overflow-hidden text-xs text-gray-200 " +
            (align === "right" ? "right-0" : "left-0")
          }
        >
          {/* Thanh tìm kiếm + nút tải font .TTF/.OTF */}
          <div className="p-2 bg-[#262832] border-b border-[#373a47] flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm font thư pháp, poster, viết tay..."
                className="w-full rounded-lg bg-[#16171d] border border-[#3a3d4c] focus:border-teal-400 outline-none pl-7 pr-2 py-1 text-[11px] text-white placeholder:text-gray-500"
              />
            </div>
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-lg bg-teal-500/20 hover:bg-teal-500/35 border border-teal-400/45 px-2 py-1 text-[10px] font-bold text-teal-200 cursor-pointer shrink-0"
              title="Nạp thêm font .TTF / .OTF / .WOFF2 có sẵn trong máy tính (UTM, UVN, HL-Thư pháp, SVN...)"
            >
              <Upload className="w-3 h-3" />
              <span>{uploading ? "Đang nạp..." : "+ .TTF/.OTF"}</span>
            </button>
          </div>

          {/* 6 Tab danh mục Font Việt hóa */}
          {!query.trim() && (
            <div className="px-2 py-1.5 bg-[#23252e] border-b border-[#343744] flex flex-wrap gap-1">
              {VIET_FONT_CATEGORIES.map((cat) => {
                const count = allFonts.filter((f) => f.category === cat.id).length;
                const active = activeCat === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCat(cat.id)}
                    className={
                      "rounded-md px-2 py-0.5 text-[10px] font-bold transition cursor-pointer " +
                      (active
                        ? "bg-teal-400 text-slate-950 shadow"
                        : "bg-[#2f3240] text-gray-300 hover:bg-[#3a3e50]")
                    }
                  >
                    {cat.label} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {/* Danh sách Font kèm xem trước trực tiếp bằng chữ Tiếng Việt có dấu */}
          <div className="max-h-72 overflow-y-auto p-1.5 space-y-1">
            {filteredFonts.length === 0 ? (
              <div className="py-6 px-3 text-center text-gray-400 space-y-2">
                {activeCat === "custom" ? (
                  <>
                    <p className="text-xs text-gray-300 font-semibold">
                      Chưa có font cá nhân nào được nạp từ máy tính.
                    </p>
                    <p className="text-[11px]">
                      Bấm nút <strong>+ .TTF/.OTF</strong> ở trên để cài ngay bộ font{" "}
                      <strong>UTM, UVN, SVN, HL-Thư pháp</strong> có sẵn trong máy bạn!
                    </p>
                  </>
                ) : (
                  <p>Không tìm thấy font phù hợp với từ khóa &ldquo;{query}&rdquo;.</p>
                )}
              </div>
            ) : (
              filteredFonts.map((entry) => {
                const isSelected = currentEntry?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => void handleSelectFont(entry)}
                    className={
                      "w-full rounded-lg px-2.5 py-2 text-left border transition cursor-pointer flex items-center justify-between gap-2 " +
                      (isSelected
                        ? "bg-teal-500/20 border-teal-400 text-white"
                        : "bg-[#252730] hover:bg-[#2f3240] border-transparent text-gray-200")
                    }
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-semibold text-teal-300 truncate">
                          {entry.name}
                        </span>
                        <span className="text-[9px] rounded bg-white/10 px-1.5 py-0.5 text-gray-300 shrink-0">
                          {entry.tag}
                        </span>
                      </div>
                      <div
                        className="mt-1 text-white truncate"
                        style={{
                          fontFamily: entry.cssFamily,
                          fontWeight: entry.defaultWeight ?? 400,
                          fontSize:
                            entry.category === "thuphap" ? "22px" : "16px",
                          lineHeight: 1.25,
                        }}
                      >
                        {entry.sampleText ?? "Thư Pháp Tiếng Việt • Điểm 10⁺"}
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-4 h-4 text-teal-300 shrink-0" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          <div className="px-2.5 py-1.5 bg-[#191a20] border-t border-[#323440] flex items-center justify-between text-[10px] text-gray-400">
            <span className="inline-flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-teal-300" />
              <span>52 font chuẩn dấu Tiếng Việt • 20 font Thư pháp</span>
            </span>
            <span className="text-teal-300 font-semibold">0đ • Tải lười</span>
          </div>
        </div>
      )}
    </div>
  );
}
