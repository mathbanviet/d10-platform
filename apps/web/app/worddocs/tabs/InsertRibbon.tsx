"use client";

import {
  Minus,
  FileDown,
  LayoutTemplate,
  Rows,
  Columns,
  Image as ImageIcon,
  Shapes,
  PanelsTopLeft,
  ChartNoAxesCombined,
  Video,
  Link2,
  Bookmark,
  Quote,
  MessageSquareText,
  PanelTop,
  PanelBottom,
  Type,
  TextCursor,
  Signature,
  CalendarDays,
  Box,
  Sigma,
  Asterisk,
  BadgeCheck,
  Table,
} from "lucide-react";
import type { Editor } from "@tiptap/core";
import { RCol, RGroup, RIcon, RSmall } from "../wdUi";

export interface InsertRibbonProps {
  editor: Editor | null;
}

/** Tab ChÃ¨n: Pages, Tables, Illustrations, Media, Links, Comments, Header/Footer, Text, Symbols, eSignature. */
export function InsertRibbon({ editor }: InsertRibbonProps) {
  const run = (fn: () => void) => {
    if (!editor) return;
    try {
      fn();
    } catch {
      /* ignore */
    }
  };

  const insertHtml = (html: string) => run(() => editor?.chain().focus().insertContent(html).run());

  const pickImage = (fromDevice: boolean) => {
    if (fromDevice) {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.onchange = () => {
        const f = input.files?.[0];
        if (!f || !editor) return;
        const r = new FileReader();
        r.onload = () => typeof r.result === "string" && editor.chain().focus().setImage({ src: r.result }).run();
        r.readAsDataURL(f);
      };
      input.click();
    } else {
      const u = window.prompt("URL áº£nh:");
      if (u) run(() => editor?.chain().focus().setImage({ src: u }).run());
    }
  };

  return (
    <div className="flex h-full items-stretch overflow-x-auto whitespace-nowrap">
      <RGroup label="Pages" ariaLabel="Pages">
        <RCol>
          <RIcon icon={LayoutTemplate} title="Cover Page" onClick={() => insertHtml("<h1 style=\"text-align:center\">COVER PAGE</h1><p></p>")} />
          <RIcon icon={FileDown} title="Blank Page" onClick={() => insertHtml("<p></p>")} />
          <RIcon icon={Minus} title="Page Break" onClick={() => insertHtml("<div data-page-break></div>")} />
        </RCol>
      </RGroup>

      <RGroup label="Tables" ariaLabel="Tables">
        <RCol>
          <RIcon icon={Table} title="Insert Table" onClick={() => insertHtml("<table><tbody><tr><td><p></p></td><td><p></p></td><td><p></p></td></tr><tr><td><p></p></td><td><p></p></td><td><p></p></td></tr><tr><td><p></p></td><td><p></p></td><td><p></p></td></tr></tbody></table>")} />
          <RSmall icon={Rows} label="Rows" onClick={() => window.alert("ChÃ¨n hÃ ng: dÃ¹ng báº£ng máº«u hoáº·c má»Ÿ rá»™ng.")} />
          <RSmall icon={Columns} label="Columns" onClick={() => window.alert("ChÃ¨n cá»™t: dÃ¹ng báº£ng máº«u hoáº·c má»Ÿ rá»™ng.")} />
        </RCol>
      </RGroup>

      <RGroup label="Illustrations" ariaLabel="Illustrations">
        <RCol>
          <RIcon icon={ImageIcon} title="Pictures (URL)" onClick={() => pickImage(false)} />
          <RIcon icon={ImageIcon} title="Pictures (Device)" onClick={() => pickImage(true)} />
          <RIcon icon={Shapes} title="Shapes" onClick={() => window.alert("HÃ¬nh: há»— trá»£ má»Ÿ rá»™ng.")} />
          <RIcon icon={PanelsTopLeft} title="Icons" onClick={() => window.alert("Biá»ƒu tÆ°á»£ng: há»— trá»£ má»Ÿ rá»™ng.")} />
          <RIcon icon={ChartNoAxesCombined} title="Chart" onClick={() => insertHtml("<table><tbody><tr><td><p>Chart placeholder</p></td></tr></tbody></table>")} />
          <RIcon icon={ChartNoAxesCombined} title="SmartArt" onClick={() => window.alert("SmartArt: há»— trá»£ má»Ÿ rá»™ng.")} />
        </RCol>
      </RGroup>

      <RGroup label="Media" ariaLabel="Media">
        <RCol>
          <RIcon icon={Video} title="Online Videos" onClick={() => window.alert("Nháº­p URL video (má»Ÿ rá»™ng):")} />
        </RCol>
      </RGroup>

      <RGroup label="Links" ariaLabel="Links">
        <RCol>
          <RIcon icon={Link2} title="Link" onClick={() => { const u = window.prompt("URL:"); if (u) run(() => editor?.chain().focus().setLink({ href: u }).run()); }} />
          <RIcon icon={Bookmark} title="Bookmark" onClick={() => window.alert("Bookmark: há»— trá»£ má»Ÿ rá»™ng.")} />
          <RIcon icon={Quote} title="Cross-reference" onClick={() => window.alert("Cross-reference: há»— trá»£ má»Ÿ rá»™ng.")} />
        </RCol>
      </RGroup>

      <RGroup label="Comments" ariaLabel="Comments">
        <RCol>
          <RIcon icon={MessageSquareText} title="Comment" onClick={() => editor?.chain().focus().insertContent('<span data-comment-id="c1">[comment]</span>').run()} />
        </RCol>
      </RGroup>

      <RGroup label="Header & Footer" ariaLabel="Header & Footer">
        <RCol>
          <RIcon icon={PanelTop} title="Header" onClick={() => window.alert("Header: há»— trá»£ má»Ÿ rá»™ng.")} />
          <RIcon icon={PanelBottom} title="Footer" onClick={() => window.alert("Footer: há»— trá»£ má»Ÿ rá»™ng.")} />
          <RIcon icon={Type} title="Page Number" onClick={() => insertHtml("<p>[Page Number]</p>")} />
        </RCol>
      </RGroup>

      <RGroup label="Text" ariaLabel="Text">
        <RCol>
          <RIcon icon={TextCursor} title="Text Box" onClick={() => window.alert("Text Box: há»— trá»£ má»Ÿ rá»™ng.")} />
          <RIcon icon={FileDown} title="Quick Parts" onClick={() => window.alert("Quick Parts: há»— trá»£ má»Ÿ rá»™ng.")} />
          <RIcon icon={Type} title="WordArt" onClick={() => insertHtml("<p style=\"font-size:28px;font-weight:bold;text-align:center\">WORDART</p>")} />
          <RIcon icon={Type} title="Drop Cap" onClick={() => window.alert("Drop Cap: há»— trá»£ má»Ÿ rá»™ng.")} />
          <RIcon icon={Signature} title="Signature Line" onClick={() => insertHtml("<p>_________________<br><em>NgÆ°á»i kÃ½</em></p>")} />
          <RIcon icon={CalendarDays} title="Date & Time" onClick={() => insertHtml(`<p>${new Date().toLocaleString("vi-VN")}</p>`)} />
          <RIcon icon={Box} title="Object" onClick={() => window.alert("Object: há»— trá»£ má»Ÿ rá»™ng.")} />
        </RCol>
      </RGroup>

      <RGroup label="Symbols" ariaLabel="Symbols">
        <RCol>
<RIcon icon={Sigma} title="Equation" onClick={() => insertHtml("<p>[x² + y² = z²]</p>")} />
          <RIcon icon={Asterisk} title="Symbol" onClick={() => insertHtml("<p>§ © ™</p>")} />
        </RCol>
      </RGroup>

      <RGroup label="eSignature" ariaLabel="eSignature">
        <RCol>
          <RIcon icon={BadgeCheck} title="eSignature fields" onClick={() => insertHtml("<p>[E-signature field]</p>")} />
        </RCol>
      </RGroup>
    </div>
  );
}
