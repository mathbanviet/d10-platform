import { zipSync, strToU8 } from "fflate";
import type { JSONContent } from "@tiptap/core";
import { downloadBlob, safeFileName } from "./wordUtils";

const OFFICE_NS = "urn:oasis:names:tc:opendocument:xmlns:office:1.0";
const TEXT_NS = "urn:oasis:names:tc:opendocument:xmlns:text:1.0";
const STYLE_NS = "urn:oasis:names:tc:opendocument:xmlns:style:1.0";
const DRAW_NS = "urn:oasis:names:tc:opendocument:xmlns:drawing:1.0";
const FO_NS = "urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0";
const XLINK_NS = "http://www.w3.org/1999/xlink";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function xmlAttr(attrs: Record<string, string>): string {
  return Object.entries(attrs)
    .map(([k, v]) => ` ${k}="${esc(v)}"`)
    .join("");
}

/** Chuyển JSON Content TipTap thành nội dung ODF <office:text>. */
function jsonToOdfText(node: JSONContent): string {
  if (node.type === "text" && node.text) {
    let t = esc(node.text);
    // Preserve line breaks inside text
    t = t.replace(/\n/g, "<text:line-break/>");
    return t;
  }
  switch (node.type) {
    case "paragraph": {
      const inner = (node.content ?? []).map(jsonToOdfText).join("");
      return `<text:p${xmlAttr({ "text:style-name": "Standard" })}>${inner}</text:p>`;
    }
    case "heading": {
      const level = Math.min(6, Math.max(1, node.attrs?.level ?? 1));
      const inner = (node.content ?? []).map(jsonToOdfText).join("");
      return `<text:p${xmlAttr({ "text:style-name": `Heading ${level}` })}>${inner}</text:p>`;
    }
    case "bulletList": {
      const items = (node.content ?? [])
        .map((li: JSONContent) => {
          const inner = (li.content ?? []).map(jsonToOdfText).join("");
          return `<text:list-item><text:p>${inner}</text:p></text:list-item>`;
        })
        .join("");
      return `<text:list text:style-name="Bullets">${items}</text:list>`;
    }
    case "orderedList": {
      const items = (node.content ?? [])
        .map((li: JSONContent) => {
          const inner = (li.content ?? []).map(jsonToOdfText).join("");
          return `<text:list-item><text:p>${inner}</text:p></text:list-item>`;
        })
        .join("");
      return `<text:list text:style-name="Numbering">${items}</text:list>`;
    }
    case "table": {
      const rows: string[] = [];
      (node.content ?? []).forEach((tr: JSONContent) => {
        const cells: string[] = [];
        (tr.content ?? []).forEach((td: JSONContent) => {
          const inner = (td.content ?? []).map(jsonToOdfText).join("");
          cells.push(`<table:table-cell>${inner}</table:table-cell>`);
        });
        rows.push(`<table:table-row>${cells.join("")}</table:table-row>`);
      });
      return `<table:table${xmlAttr({ "table:name": "Table1" })}>${rows.join("")}</table:table>`;
    }
    case "horizontalRule":
      return `<text:p><text:line-break/></text:p>`;
    case "blockquote": {
      const inner = (node.content ?? []).map(jsonToOdfText).join("");
      return `<text:p${xmlAttr({ "text:style-name": "Quotations" })}>${inner}</text:p>`;
    }
    default:
      return (node.content ?? []).map(jsonToOdfText).join("");
  }
}

/** Tạo file .odt (ODF 1.2/1.4) từ JSON Content. */
export async function exportOdt(json: JSONContent, title: string): Promise<void> {
  const bodyText = (json.content ?? []).map(jsonToOdfText).join("");

  const manifest = `<?xml version="1.0" encoding="UTF-8"?>
<manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.2">
  <manifest:file-entry manifest:media-type="application/vnd.oasis.opendocument.text" manifest:full-path="/"/>
  <manifest:file-entry manifest:media-type="text/xml" manifest:full-path="/content.xml"/>
  <manifest:file-entry manifest:media-type="text/xml" manifest:full-path="/styles.xml"/>
</manifest:manifest>`;

  const styles = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-styles xmlns:office="${OFFICE_NS}" xmlns:style="${STYLE_NS}" xmlns:fo="${FO_NS}" office:version="1.2">
  <office:automatic-styles>
    <style:style style:name="Standard" style:family="paragraph">
      <style:paragraph-properties fo:margin-top="0cm" fo:margin-bottom="0.21cm"/>
      <style:text-properties fo:font-size="12pt" style:font-name="Liberation Serif"/>
    </style:style>
    <style:style style:name="Heading 1" style:family="paragraph">
      <style:paragraph-properties fo:margin-top="0.42cm" fo:margin-bottom="0.21cm"/>
      <style:text-properties fo:font-size="16pt" fo:font-weight="bold" style:font-name="Liberation Sans"/>
    </style:style>
    <style:style style:name="Heading 2" style:family="paragraph">
      <style:paragraph-properties fo:margin-top="0.32cm" fo:margin-bottom="0.16cm"/>
      <style:text-properties fo:font-size="14pt" fo:font-weight="bold" style:font-name="Liberation Sans"/>
    </style:style>
    <style:style style:name="Heading 3" style:family="paragraph">
      <style:paragraph-properties fo:margin-top="0.24cm" fo:margin-bottom="0.12cm"/>
      <style:text-properties fo:font-size="13pt" fo:font-weight="bold" style:font-name="Liberation Sans"/>
    </style:style>
    <style:style style:name="Bullets" style:family="paragraph"/>
    <style:style style:name="Numbering" style:family="paragraph"/>
    <style:style style:name="Quotations" style:family="paragraph">
      <style:paragraph-properties fo:margin-left="0.6cm" fo:margin-right="0.6cm"/>
    </style:style>
  </office:automatic-styles>
</office:document-styles>`;

  const content = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="${OFFICE_NS}" xmlns:text="${TEXT_NS}" xmlns:table="urn:oasis:names:tc:opendocument:xmlns:table:1.0" xmlns:draw="${DRAW_NS}" xmlns:fo="${FO_NS}" xmlns:xlink="${XLINK_NS}" office:version="1.2">
  <office:body>
    <office:text>${bodyText}</office:text>
  </office:body>
</office:document-content>`;

  const files: Record<string, Uint8Array> = {
    "mimetype": strToU8("application/vnd.oasis.opendocument.text"),
    "META-INF/manifest.xml": strToU8(manifest),
    "content.xml": strToU8(content),
    "styles.xml": strToU8(styles),
  };

  const blob = new Blob([zipSync(files).buffer], { type: "application/zip" });
  downloadBlob(blob, safeFileName(title, "tai-lieu") + ".odt");
}