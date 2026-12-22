"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Search, Upload } from "lucide-react";
import { RPopover } from "./wdUi";
import { WORD_FONTS } from "./wordTypes";
import type { WordDict } from "./wordI18n";
import {
  VIET_FONT_CATEGORIES,
  ensureVietFontLoaded,
  getAllVietFonts,
  preloadVietFontCategory,
  registerUploadedFontFile,
  subscribeCustomFonts,
  type VietFontCategory,
} from "../design-studio/vietFonts";

type FontTab = "office" | VietFontCategory;

interface FontPickerProps {
  currentCss: string;
  onSelect: (cssFamily: string) => void;
  t: WordDict;
}

/** Nút thả xuống chọn phông chữ chuẩn Office 2024 + kho 52+ font Việt hóa & Thư pháp tiếng Việt. */
export function FontPicker({ currentCss, onSelect, t }: FontPickerProps) {
  const [tab, setTab] = useState<FontTab>("office");
  const [query, setQuery] = useState("");
  const [tick, setTick] = useState(0);
  const [uploadMsg, setUploadMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => subscribeCustomFonts(() => setTick((v) => v + 1)), []);

  const allVietFonts = useMemo(() => {
    void tick;
    return getAllVietFonts();
  }, [tick]);

  const currentLabel = useMemo(() => {
    const norm = (currentCss || "").toLowerCase();
    if (!norm) return "Calibri";
    const office = WORD_FONTS.find(
      (f) => f.css.toLowerCase() === norm || norm.includes(f.label.toLowerCase())
    );
    if (office) return office.label;
    const viet = allVietFonts.find(
      (f) =>
        f.cssFamily.toLowerCase() === norm ||
        (f.googleName && norm.includes(f.googleName.toLowerCase())) ||
        norm.includes(f.name.toLowerCase())
    );
    if (viet) return viet.googleName ?? viet.name;
    return currentCss.split(",")[0]?.replace(/['"]/g, "") || "Calibri";
  }, [allVietFonts, currentCss]);

  const handleSelectTab = (next: FontTab) => {
    setTab(next);
    if (next !== "office" && next !== "custom") {
      preloadVietFontCategory(next);
    }
  };

  const handlePickFont = (cssFamily: string, close: () => void) => {
    void ensureVietFontLoaded(cssFamily);
    onSelect(cssFamily);
    close();
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const res = await registerUploadedFontFile(f);
    setUploadMsg(res.message);
    if (res.ok && res.entry) {
      setTab("custom");
      onSelect(res.entry.cssFamily);
    }
  };

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) {
      const fromOffice = WORD_FONTS.filter((f) => f.label.toLowerCase().includes(q)).map(
        (f) => ({
          id: `office-${f.label}`,
          label: f.label,
          css: f.css,
          tag: t.fontOffice,
        })
      );
      const fromViet = allVietFonts
        .filter(
          (f) =>
            f.name.toLowerCase().includes(q) ||
            (f.googleName?.toLowerCase().includes(q) ?? false) ||
            f.tag.toLowerCase().includes(q)
        )
        .map((f) => ({
          id: f.id,
          label: f.name,
          css: f.cssFamily,
          tag: f.tag,
        }));
      return [...fromOffice, ...fromViet];
    }

    if (tab === "office") {
      return WORD_FONTS.map((f) => ({
        id: `office-${f.label}`,
        label: f.label,
        css: f.css,
        tag: t.fontOffice,
      }));
    }

    return allVietFonts
      .filter((f) => f.category === tab)
      .map((f) => ({
        id: f.id,
        label: f.name,
        css: f.cssFamily,
        tag: f.tag,
      }));
  }, [allVietFonts, query, t.fontOffice, tab]);

  return (
    <>
      <input
        ref={fileRef}
        type="file"
        accept=".ttf,.otf,.woff,.woff2"
        className="hidden"
        onChange={handleUpload}
      />
      <RPopover
        width={340}
        trigger={(_open, toggle) => (
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              preloadVietFontCategory("thuphap");
              preloadVietFontCategory("hiendai");
              toggle();
            }}
            title={t.fontPickerTitle}
            className="flex h-[26px] w-[156px] items-center justify-between gap-1 rounded border border-slate-300 bg-white px-2 text-[12px] text-slate-800 hover:border-[#185abd] focus:border-[#185abd] focus:outline-none"
          >
            <span className="truncate font-medium">{currentLabel}</span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          </button>
        )}
      >
        {(close) => (
          <div className="p-2">
            {/* Ô tìm kiếm */}
            <div className="mb-2 flex items-center gap-1.5 rounded border border-slate-300 bg-slate-50 px-2 py-1">
              <Search className="h-3.5 w-3.5 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.fontSearchPlaceholder}
                className="w-full bg-transparent text-xs outline-none"
              />
            </div>

            {/* Nhóm font */}
            <div className="mb-2 flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => handleSelectTab("office")}
                className={
                  "rounded px-2 py-0.5 text-[11px] font-medium transition " +
                  (tab === "office"
                    ? "bg-[#185abd] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200")
                }
              >
                {t.fontOffice}
              </button>
              {VIET_FONT_CATEGORIES.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleSelectTab(c.id)}
                  className={
                    "rounded px-2 py-0.5 text-[11px] font-medium transition " +
                    (tab === c.id
                      ? "bg-[#185abd] text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200")
                  }
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* Danh sách font có xem trước trực tiếp */}
            <div className="max-h-64 space-y-0.5 overflow-y-auto pr-0.5">
              {filteredItems.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-400">
                  Chưa có font phù hợp.
                </p>
              ) : (
                filteredItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handlePickFont(item.css, close)}
                    className={
                      "flex w-full items-center justify-between rounded px-2 py-1.5 text-left transition hover:bg-[#e8f0fa] " +
                      (currentCss.toLowerCase() === item.css.toLowerCase()
                        ? "bg-[#dce9f9] text-[#185abd]"
                        : "text-slate-800")
                    }
                  >
                    <span
                      style={{ fontFamily: item.css }}
                      className="truncate pr-2 text-[14px] leading-snug"
                    >
                      {item.label}
                    </span>
                    <span className="shrink-0 text-[10px] text-slate-400">
                      {item.tag}
                    </span>
                  </button>
                ))
              )}
            </div>

            {/* Nạp font từ máy (.TTF/.OTF) */}
            <div className="mt-2 border-t border-slate-200 pt-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex w-full items-center justify-center gap-1.5 rounded border border-dashed border-[#185abd]/50 bg-[#f0f6ff] py-1.5 text-[11px] font-semibold text-[#185abd] hover:bg-[#e1eefa]"
              >
                <Upload className="h-3.5 w-3.5" />
                {t.fontUpload}
              </button>
              {uploadMsg && (
                <p className="mt-1 text-center text-[11px] text-emerald-700">
                  {uploadMsg}
                </p>
              )}
            </div>
          </div>
        )}
      </RPopover>
    </>
  );
}
