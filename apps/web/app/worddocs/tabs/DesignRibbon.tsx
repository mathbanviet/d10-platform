"use client";

import {
  Brush,
  Frame,
  PaintBucket,
  Palette,
  Rows3,
} from "lucide-react";
import { DOC_THEMES, type DocSettings } from "../wordTypes";
import { ColorMenu, RBig, RCol, RGroup, RPopover, RSmall } from "../wdUi";
import type { WordDict } from "../wordI18n";

export interface DesignRibbonProps {
  settings: DocSettings;
  updateSettings: (patch: Partial<DocSettings>) => void;
  t: WordDict;
}

/** Tab Thiết kế chuẩn Microsoft Word 2024: Chủ đề, Giãn đoạn, Hình mờ, Màu trang, Viền trang. */
export function DesignRibbon({ settings, updateSettings, t }: DesignRibbonProps) {
  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      {/* Định dạng tài liệu (Themes) */}
      <RGroup label={t.gDocFormat}>
        <div className="flex items-center gap-1.5">
          {DOC_THEMES.slice(0, 6).map((th) => {
            const active = settings.themeId === th.id;
            return (
              <button
                key={th.id}
                type="button"
                onClick={() => updateSettings({ themeId: th.id })}
                title={th.label}
                className={
                  "flex h-[58px] min-w-[78px] flex-col items-start justify-center rounded border px-2 text-left transition " +
                  (active
                    ? "border-[#185abd] bg-[#e8f0fa] shadow-xs"
                    : "border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50")
                }
              >
                <span
                  className="text-[12px] font-bold leading-tight"
                  style={{ color: th.headingColor, fontFamily: th.headingFont }}
                >
                  Tiêu đề
                </span>
                <span className="mt-0.5 text-[10px] text-slate-600">{th.label}</span>
              </button>
            );
          })}
        </div>

        <RCol className="ml-1">
          <RSmall
            icon={Rows3}
            label={`${t.paraSpacing}: ${t.spacingDefault}`}
            active={settings.paraSpacing === "default"}
            onClick={() => updateSettings({ paraSpacing: "default" })}
          />
          <RSmall
            icon={Rows3}
            label={`${t.paraSpacing}: ${t.spacingCompact}`}
            active={settings.paraSpacing === "compact"}
            onClick={() => updateSettings({ paraSpacing: "compact" })}
          />
          <RSmall
            icon={Rows3}
            label={`${t.paraSpacing}: ${t.spacingRelaxed}`}
            active={settings.paraSpacing === "relaxed"}
            onClick={() => updateSettings({ paraSpacing: "relaxed" })}
          />
        </RCol>
      </RGroup>

      {/* Nền trang (Page Background) */}
      <RGroup label={t.gPageBg}>
        <RBig
          icon={Brush}
          label={t.watermark}
          active={Boolean(settings.watermark)}
          onClick={() => {
            const val = window.prompt(
              "Nhập chữ Hình mờ (để trống để tắt):",
              settings.watermark || "BẢN NHÁP"
            );
            if (val !== null) updateSettings({ watermark: val.trim() });
          }}
        />

        <RPopover
          width={215}
          trigger={(_open, toggle) => (
            <RBig
              icon={PaintBucket}
              label={t.pageColor}
              arrow
              onClick={toggle}
            />
          )}
        >
          {(close) => (
            <ColorMenu
              title={t.pageColor}
              clearLabel={t.noColor}
              onPick={(c) => {
                updateSettings({ pageColor: c });
                close();
              }}
              onClear={() => {
                updateSettings({ pageColor: "#ffffff" });
                close();
              }}
            />
          )}
        </RPopover>

        <RBig
          icon={Frame}
          label={t.pageBorders}
          active={settings.pageBorder}
          onClick={() => updateSettings({ pageBorder: !settings.pageBorder })}
        />

        <RBig
          icon={Palette}
          label={t.themes}
          onClick={() => updateSettings({ themeId: "office", pageColor: "#ffffff", pageBorder: false, watermark: "" })}
        />
      </RGroup>
    </div>
  );
}
