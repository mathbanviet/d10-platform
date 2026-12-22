import { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell } from "docx";
import type { JSONContent } from "@tiptap/core";
import { downloadBlob, safeFileName, escapeHtml, htmlToMarkdown } from "./wordUtils";
import { exportOdt } from "./odfExport";

export type ExportFormat = "docx" | "html" | "txt" | "pdf" | "md" | "odt";

/** Xuất docx từ JSON nội dung TipTap. */
export async function exportDocx(json: JSONContent, title: string): Promise<void> {
  const children: (Paragraph | Table)[] = [];
  const walk = (node: JSONContent) => {
    const run = (t: string) => new TextRun(t);
    switch (node.type) {
      case "text":
        children.push(new Paragraph({ children: node.text ? [run(node.text)] : [] }));
        return;
      case "paragraph":
        children.push(
          new Paragraph({
            children: (node.content ?? []).flatMap((c) =>
              c.type === "text" && c.text ? [run(c.text)] : []
            ),
          })
        );
        return;
      case "heading": {
        const lvl = Math.min(6, Math.max(1, node.attrs?.level ?? 1));
        const heading = `Heading${lvl}` as "Heading1" | "Heading2" | "Heading3" | "Heading4" | "Heading5" | "Heading6";
        children.push(
          new Paragraph({
            heading,
            children: (node.content ?? []).flatMap((c) =>
              c.type === "text" && c.text ? [run(c.text)] : []
            ),
          })
        );
        return;
      }
      case "bulletList":
        children.push(
          new Paragraph({
            children: (node.content ?? []).flatMap((li: JSONContent) =>
              (li.content ?? []).flatMap((c) =>
                c.type === "text" && c.text ? [run(c.text)] : []
              )
            ),
          })
        );
        return;
      case "table":
        children.push(
          new Table({
            rows: (node.content ?? []).map((tr: JSONContent) =>
              new TableRow({
                children: (tr.content ?? []).map((td: JSONContent) =>
                  new TableCell({
                    children: (td.content ?? []).map((c) =>
                      new Paragraph({
                        children: c.type === "text" && c.text ? [run(c.text)] : [],
                      })
                    ),
                  })
                ),
              })
            ),
          })
        );
        return;
      default:
        (node.content ?? []).forEach((c) => walk(c as JSONContent));
    }
  };
  walk(json);

  const doc = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, safeFileName(title, "tai-lieu") + ".docx");
}

/** Xuất HTML toàn trang (gồm style cơ bản). */
export function exportHtml(json: JSONContent, title: string): void {
  const body = JSON.stringify(json);
  const html = `<!doctype html><html lang="vi"><head><meta charset="utf-8">
<title>${escapeHtml(title)}</title>
<style>body{font-family:Calibri,Carlito,Arial,sans-serif;line-height:1.4;margin:2cm}
h1,h2,h3{color:#2f5496}table{border-collapse:collapse}td,th{border:1px solid #999;padding:4px 8px}</style>
</head><body>${bodyToHtml(json)}</body></html>`;
  downloadBlob(new Blob([html], { type: "text/html;charset=utf-8" }), safeFileName(title) + ".html");
}

function bodyToHtml(node: JSONContent): string {
  if (node.type === "text" && node.text) return escapeHtml(node.text);
  switch (node.type) {
    case "paragraph":
      return `<p>${(node.content ?? []).map(bodyToHtml).join("")}</p>`;
    case "heading":
      return `<h${(node.attrs?.level ?? 1)}>${(node.content ?? []).map(bodyToHtml).join("")}</h${(node.attrs?.level ?? 1)}</h${(node.attrs?.level ?? 1)}>`;
    case "bulletList":
      return `<ul>${(node.content ?? []).map((li: JSONContent) => `<li>${(li.content ?? []).map(bodyToHtml).join("")}</li>`).join("")}</ul>`;
    case "orderedList":
      return `<ol>${(node.content ?? []).map((li: JSONContent) => `<li>${(li.content ?? []).map(bodyToHtml).join("")}</li>`).join("")}</ol>`;
    case "table": {
      const rows = (node.content ?? []).map(
        (tr: JSONContent) =>
          `<tr>${(tr.content ?? []).map((td: JSONContent) => `<td>${(td.content ?? []).map(bodyToHtml).join("")}</td>`).join("")}</tr>`
      );
      return `<table><tbody>${rows.join("")}</tbody></table>`;
    }
    default:
      return (node.content ?? []).map(bodyToHtml).join("");
  }
}

/** Xuất text thuần. */
export function exportTxt(json: JSONContent, title: string): void {
  const text = jsonToText(json);
  downloadBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), safeFileName(title) + ".txt");
}

export function jsonToText(node: JSONContent): string {
  if (node.type === "text" && node.text) return node.text;
  switch (node.type) {
    case "paragraph":
      return (node.content ?? []).map(jsonToText).join("") + "\n\n";
    case "heading":
      return (node.content ?? []).map(jsonToText).join("") + "\n\n";
    case "bulletList":
      return (node.content ?? []).map((li: JSONContent) => "- " + (li.content ?? []).map(jsonToText).join("")).join("");
    case "orderedList":
      return (node.content ?? []).map((li: JSONContent, i: number) => `${i + 1}. ` + (li.content ?? []).map(jsonToText).join("")).join("");
    case "table": {
      const rows = (node.content ?? []).map(
        (tr: JSONContent) =>
          (tr.content ?? [])
            .map((td: JSONContent) => (td.content ?? []).map(jsonToText).join("\t").trim())
            .join(" | ")
      );
      return rows.join("\n") + "\n\n";
    }
    default:
      return (node.content ?? []).map(jsonToText).join("");
  }
}

/** Xuất Markdown. */
export function exportMd(json: JSONContent, title: string): void {
  const md = htmlToMarkdown(jsonToHtml(json));
  downloadBlob(new Blob([md], { type: "text/markdown;charset=utf-8" }), safeFileName(title) + ".md");
}

export function jsonToHtml(node: JSONContent): string {
  return (node.content ?? []).map(bodyToHtml).join("");
}

/** In bằng trình duyệt (xuất PDF từ dialog in). */
export function printDocument(): void {
  window.print();
}