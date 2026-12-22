"use client";

import { Palette, Brush, Type, Rows, Layout, RectangleHorizontal, FileDown } from "lucide-react";
import type { DocSettings } from "../wordTypes";
import { RCol, RGroup, RSelect, RSmall } from "../wdUi";

export interface DesignRibbonProps {
  settings: DocSettings;
  updateSettings: (patch: Partial<DocSettings>) => void;
}

/** Tab Thiết kế: Document Formatting, Page Background. */
export function DesignRibbon({ settings, updateSettings }: DesignRibbonProps) {
  return (
    <div className="flex h-full items-stretch overflow-x-auto whitespace-nowrap">
      <RGroup label="Document Formatting" ariaLabel="Document Formatting">
        <RCol>
          <RSmall icon={Palette} label="Themes" onClick={() => window.alert("Chọn theme trong thư viện bên dưới.")} />
          <div className="flex flex-wrap gap-1 pt-1">
            {[
              { id: "office", label: "Office", color: "#2f5496" },
              { id: "vn-formal", label: "Hành chính", color: "#000000" },
              { id: "modern", label: "Hiện đại", color: "#0f766e" },
              { id: "elegant", label: "Thanh lịch", color: "#7b2d26" },
              { id: "tech", label: "Công nghệ", color: "#5b21b6" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                title={t.label}
                onClick={() => updateSettings({ themeId: t.id })}
                className={"h-6 w-6 rounded border " + (settings.themeId === t.id ? "border-[#185abd] ring-1 ring-[#185abd]" : "border-slate-300")}
                style={{ background: t.color }}
              />
            ))}
          </div>
          <RSmall icon={Type} label="Fonts" onClick={() => window.alert("Chọn phông chữ trong nhóm Font của Trang chủ.")} />
          <RSmall icon={Rows} label="Paragraph Spacing" onClick={() => updateSettings({ page: { ...settings.page, margin: settings.page.margin } })} />
          <RSmall icon={Layout} label="Effects" onClick={() => window.alert("Hiệu ứng: mở rộng.")} />
          <RSmall icon={FileDown} label="Set as Default" onClick={() => window.alert("Đặt mặc định: lưu vào cài đặt.")} />
        </RCol>
      </RGroup>

      <RGroup label="Page Background" ariaLabel="Page Background">
        <RCol>
          <RSmall icon={Brush} label="Watermark" onClick={() => window.alert("Watermark: chèn văn bản/watermark (mở rộng).")} />
          <RSmall icon={RectangleHorizontal} label="Page Color" onClick={() => { const c = window.prompt("Màu trang (hex):"); if (c) document.getElementById("wd-page")?.style.setProperty("--page-bg", c); }} />
          <RSmall icon={RectangleHorizontal} label="Page Borders" onClick={() => window.alert("Viền trang: dùng CSS/print (mở rộng).")} />
        </RCol>
      </RGroup>
    </div>
  );
}