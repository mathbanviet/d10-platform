"use client";

import {
  Columns,
  FileText,
  Maximize2,
  RotateCw,
  Ruler,
  ZoomIn,
} from "lucide-react";
import {
  MARGIN_PRESETS,
  PAGE_SIZES,
  type DocSettings,
  type PageSizeId,
} from "../wordTypes";
import { RBig, RCol, RGroup, RMenuItem, RPopover, RSmall } from "../wdUi";
import type { WordDict } from "../wordI18n";

export interface LayoutRibbonProps {
  settings: DocSettings;
  updateSettings: (patch: Partial<DocSettings>) => void;
  onZoom: (delta: number) => void;
  onToggleRuler: () => void;
  t: WordDict;
}

/** Tab Bố cục chuẩn Microsoft Word 2024: Lề trang, Hướng giấy, Khổ giấy, Chia cột. */
export function LayoutRibbon({
  settings,
  updateSettings,
  onZoom,
  onToggleRuler,
  t,
}: LayoutRibbonProps) {
  return (
    <div className="flex h-full items-stretch whitespace-nowrap">
      {/* Thiết lập trang */}
      <RGroup label={t.gPageSetup}>
        <RPopover
          width={260}
          trigger={(_open, toggle) => (
            <RBig icon={Maximize2} label={t.margins} arrow onClick={toggle} />
          )}
        >
          {(close) => (
            <>
              {MARGIN_PRESETS.map((m) => (
                <RMenuItem
                  key={m.id}
                  label={m.label}
                  hint={m.hint}
                  onClick={() => {
                    updateSettings({ page: { ...settings.page, margin: m.margin } });
                    close();
                  }}
                />
              ))}
            </>
          )}
        </RPopover>

        <RBig
          icon={RotateCw}
          label={`${t.orientation}: ${settings.page.landscape ? t.landscape : t.portrait}`}
          active={settings.page.landscape}
          onClick={() =>
            updateSettings({
              page: { ...settings.page, landscape: !settings.page.landscape },
            })
          }
        />

        <RPopover
          width={220}
          trigger={(_open, toggle) => (
            <RBig
              icon={FileText}
              label={`${t.paperSize} (${settings.page.size})`}
              arrow
              onClick={toggle}
            />
          )}
        >
          {(close) => (
            <>
              {(Object.keys(PAGE_SIZES) as PageSizeId[]).map((id) => (
                <RMenuItem
                  key={id}
                  label={PAGE_SIZES[id].label}
                  active={settings.page.size === id}
                  onClick={() => {
                    updateSettings({ page: { ...settings.page, size: id } });
                    close();
                  }}
                />
              ))}
            </>
          )}
        </RPopover>

        <RPopover
          width={180}
          trigger={(_open, toggle) => (
            <RBig
              icon={Columns}
              label={`${t.columns} (${settings.page.columns})`}
              arrow
              onClick={toggle}
            />
          )}
        >
          {(close) => (
            <>
              <RMenuItem
                label={t.col1}
                active={settings.page.columns === 1}
                onClick={() => {
                  updateSettings({ page: { ...settings.page, columns: 1 } });
                  close();
                }}
              />
              <RMenuItem
                label={t.col2}
                active={settings.page.columns === 2}
                onClick={() => {
                  updateSettings({ page: { ...settings.page, columns: 2 } });
                  close();
                }}
              />
              <RMenuItem
                label={t.col3}
                active={settings.page.columns === 3}
                onClick={() => {
                  updateSettings({ page: { ...settings.page, columns: 3 } });
                  close();
                }}
              />
            </>
          )}
        </RPopover>
      </RGroup>

      {/* Hiển thị nhanh */}
      <RGroup label={t.gShow}>
        <RCol>
          <RSmall icon={Ruler} label={t.ruler} onClick={onToggleRuler} />
          <RSmall icon={ZoomIn} label={t.zoomIn} onClick={() => onZoom(10)} />
        </RCol>
      </RGroup>
    </div>
  );
}
