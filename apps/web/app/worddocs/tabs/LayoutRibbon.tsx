"use client";

import { AlignLeft, AlignRight, AlignJustify, Columns, FileDown, IndentDecrease, IndentIncrease, MoveUp, SpellCheck, Square, Type } from "lucide-react";
import type { DocSettings } from "../wordTypes";
import { RCol, RGroup, RSelect, RSmall } from "../wdUi";
import { PAGE_SIZES } from "../wordTypes";

export interface LayoutRibbonProps {
  settings: DocSettings;
  updateSettings: (patch: Partial<DocSettings>) => void;
  onZoom: (delta: number) => void;
  onToggleRuler: () => void;
}

/** Tab Bố cục: Page Setup, Paragraph, Arrange. */
export function LayoutRibbon({ settings, updateSettings, onZoom, onToggleRuler }: LayoutRibbonProps) {
  return (
    <div className="flex h-full items-stretch overflow-x-auto whitespace-nowrap">
      <RGroup label="Page Setup" ariaLabel="Page Setup">
        <RCol>
          <RSelect
            value={settings.page.size}
            onChange={(v) => updateSettings({ page: { ...settings.page, size: v as DocSettings["page"]["size"] } })}
            options={Object.values(PAGE_SIZES).map((p) => ({ value: p.label, label: p.label }))}
            width={140}
            title="Size"
          />
          <RSmall icon={AlignJustify} label="Margins" onClick={() => window.alert("Chọn lề trong tab Trang chủ/Bố cục.")} />
          <RSmall icon={MoveUp} label="Orientation" onClick={() => updateSettings({ page: { ...settings.page, landscape: !settings.page.landscape } })} />
          <RSmall icon={Columns} label="Columns" onClick={() => window.alert("Chọn số cột (1/2/3).")} />
          <RSmall icon={MoveUp} label="Breaks" onClick={() => window.alert("Chèn ngắt trang/trang (Chèn > Page Break).")} />
          <RSmall icon={FileDown} label="Line Numbers" onClick={() => window.alert("Số dòng: hỗ trợ mở rộng.")} />
          <RSmall icon={SpellCheck} label="Hyphenation" onClick={() => window.alert("Yếu tố ngắt: hỗ trợ mở rộng.")} />
        </RCol>
      </RGroup>

      <RGroup label="Paragraph" ariaLabel="Paragraph">
        <RCol>
          <RSmall icon={IndentDecrease} label="Left -" onClick={() => window.alert("Indent Left: nhập theo inch/cm (mở rộng).")} />
          <RSmall icon={IndentIncrease} label="Right +" onClick={() => window.alert("Indent Right: nhập theo inch/cm (mở rộng).")} />
          <RSmall icon={AlignLeft} label="Before" onClick={() => window.alert("Spacing Before: nhập pt (mở rộng).")} />
          <RSmall icon={AlignRight} label="After" onClick={() => window.alert("Spacing After: nhập pt (mở rộng).")} />
          <RSmall icon={AlignJustify} label="Align" onClick={() => window.alert("Căn lề: dùng Trang chủ > Paragraph.")} />
        </RCol>
      </RGroup>

      <RGroup label="Arrange" ariaLabel="Arrange">
        <RCol>
          <RSmall icon={MoveUp} label="Position" onClick={() => window.alert("Position: hỗ trợ mở rộng.")} />
          <RSmall icon={FileDown} label="Wrap Text" onClick={() => window.alert("Wrap Text: hỗ trợ mở rộng.")} />
          <RSmall icon={AlignLeft} label="Align" onClick={() => window.alert("Align: hỗ trợ mở rộng.")} />
          <RSmall icon={FileDown} label="Rotate" onClick={() => window.alert("Rotate: hỗ trợ mở rộng.")} />
          <RSmall icon={Square} label="Selection Pane" onClick={() => window.alert("Selection Pane: hỗ trợ mở rộng.")} />
        </RCol>
      </RGroup>

      <RGroup label="View" ariaLabel="View">
        <RCol>
          <RSmall icon={Square} label="Zoom" onClick={() => onZoom(10)} />
          <RSmall icon={Type} label="Ruler" onClick={onToggleRuler} />
        </RCol>
      </RGroup>
    </div>
  );
}