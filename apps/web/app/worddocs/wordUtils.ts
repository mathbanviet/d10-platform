import type { JSONContent } from "@tiptap/core";

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function safeFileName(name: string, fallback = "tai-lieu"): string {
  const cleaned = name
    .replace(/[\\/:*?"<>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return cleaned || fallback;
}

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).length : 0;
}

export function formatDateVn(d: Date = new Date()): string {
  return `ngày ${d.getDate()} tháng ${d.getMonth() + 1} năm ${d.getFullYear()}`;
}

export function formatDateTimeShort(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("read"));
    reader.onerror = () => reject(new Error("read"));
    reader.readAsDataURL(file);
  });
}

export function htmlToPlainText(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("br").forEach((br) => br.replaceWith("\n"));
  doc
    .querySelectorAll("p,h1,h2,h3,h4,h5,h6,li,tr,div[data-toc],blockquote")
    .forEach((el) => el.append("\n"));
  doc.querySelectorAll("td,th").forEach((el) => el.append("\t"));
  return (doc.body.textContent || "").replace(/\n{3,}/g, "\n\n").trim();
}

/** Chuyển HTML của trình soạn thảo sang Markdown cơ bản. */
export function htmlToMarkdown(html: string): string {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const walk = (node: Node, listDepth = 0, ordered = false, idx = { n: 0 }): string => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent || "";
    if (!(node instanceof HTMLElement)) return "";
    const tag = node.tagName.toLowerCase();
    const kids = (d = listDepth) =>
      Array.from(node.childNodes)
        .map((c) => walk(c, d, ordered, idx))
        .join("");
    switch (tag) {
      case "h1": case "h2": case "h3": case "h4": case "h5": case "h6":
        return `\n${"#".repeat(Number(tag[1]))} ${kids().trim()}\n\n`;
      case "p": return `${kids().trim()}\n\n`;
      case "strong": case "b": return `**${kids()}**`;
      case "em": case "i": return `*${kids()}*`;
      case "s": case "strike": return `~~${kids()}~~`;
      case "code": return `\`${kids()}\``;
      case "pre": return `\n\`\`\`\n${node.textContent || ""}\n\`\`\`\n\n`;
      case "br": return "  \n";
      case "hr": return "\n---\n\n";
      case "a": return `[${kids()}](${node.getAttribute("href") || ""})`;
      case "img": return `![${node.getAttribute("alt") || ""}](${node.getAttribute("src") || ""})`;
      case "blockquote": return kids().trim().split("\n").map((l) => `> ${l}`).join("\n") + "\n\n";
      case "ul": case "ol": {
        const counter = { n: 0 };
        const body = Array.from(node.childNodes)
          .map((c) => walk(c, listDepth + 1, tag === "ol", counter))
          .join("");
        return listDepth === 0 ? `${body}\n` : body;
      }
      case "li": {
        idx.n += 1;
        const bullet = ordered ? `${idx.n}.` : "-";
        const inner = kids().trim().replace(/\n{2,}/g, "\n");
        return `${"  ".repeat(Math.max(0, listDepth - 1))}${bullet} ${inner}\n`;
      }
      case "table": {
        const rows = Array.from(node.querySelectorAll("tr")).map((tr) =>
          Array.from(tr.querySelectorAll("th,td")).map((c) => (c.textContent || "").replace(/\|/g, "\\|").replace(/\s+/g, " ").trim())
        );
        if (rows.length === 0) return "";
        const width = Math.max(...rows.map((r) => r.length));
        const pad = (r: string[]) => `| ${Array.from({ length: width }, (_, i) => r[i] ?? "").join(" | ")} |`;
        const head = rows[0] ?? [];
        return `\n${pad(head)}\n| ${Array.from({ length: width }, () => "---").join(" | ")} |\n${rows.slice(1).map(pad).join("\n")}\n\n`;
      }
      default:
        if (node.hasAttribute("data-math")) return `$${node.getAttribute("data-math")}$`;
        if (node.hasAttribute("data-page-break")) return "\n---\n\n";
        if (node.hasAttribute("data-toc")) return "\n[Mục lục]\n\n";
        return kids();
    }
  };
  return Array.from(doc.body.childNodes).map((n) => walk(n)).join("").replace(/\n{3,}/g, "\n\n").trim() + "\n";
}

/** Markdown (kết quả của AI) -> HTML an toàn cho trình soạn thảo. */
export function mdToHtml(md: string): string {
  const lines = md.replace(/\r/g, "").split("\n");
  const inline = (s: string) =>
    escapeHtml(s)
      .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\n]+)\*/g, "$1<em>$2</em>")
      .replace(/`([^`]+)`/g, "<code>$1</code>")
      .replace(/\$([^$\n]+)\$/g, (_m, tex: string) => `<span data-math="${tex.replace(/&quot;/g, "'")}"></span>`);
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i] ?? "";
    const t = line.trim();
    if (!t) { i++; continue; }
    const h = t.match(/^(#{1,6})\s+(.*)$/);
    if (h) { out.push(`<h${h[1]!.length}>${inline(h[2] ?? "")}</h${h[1]!.length}>`); i++; continue; }
    if (/^\|.*\|$/.test(t)) {
      const rows: string[][] = [];
      while (i < lines.length && /^\|.*\|$/.test((lines[i] ?? "").trim())) {
        const cells = (lines[i] ?? "").trim().slice(1, -1).split("|").map((c) => c.trim());
        if (!cells.every((c) => /^:?-{2,}:?$/.test(c))) rows.push(cells);
        i++;
      }
      out.push("<table><tbody>" + rows.map((r, ri) => "<tr>" + r.map((c) => `<${ri === 0 ? "th" : "td"}><p>${inline(c)}</p></${ri === 0 ? "th" : "td"}>`).join("") + "</tr>").join("") + "</tbody></table>");
      continue;
    }
    if (/^[-*]\s+/.test(t)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i] ?? "")) { items.push((lines[i] ?? "").replace(/^\s*[-*]\s+/, "")); i++; }
      out.push("<ul>" + items.map((x) => `<li><p>${inline(x)}</p></li>`).join("") + "</ul>");
      continue;
    }
    if (/^\d+[.)]\s+/.test(t)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i] ?? "")) { items.push((lines[i] ?? "").replace(/^\s*\d+[.)]\s+/, "")); i++; }
      out.push("<ol>" + items.map((x) => `<li><p>${inline(x)}</p></li>`).join("") + "</ol>");
      continue;
    }
    out.push(`<p>${inline(t)}</p>`);
    i++;
  }
  return out.join("");
}

/** Đọc CSV (tự nhận dấu phân cách , ; hoặc tab, hỗ trợ ngoặc kép). */
export function parseCsv(text: string): { fields: string[]; rows: Record<string, string>[] } {
  const src = text.replace(/^\uFEFF/, "").replace(/\r/g, "");
  const firstLine = src.split("\n")[0] ?? "";
  const delim = [",", ";", "\t"].sort(
    (a, b) => firstLine.split(b).length - firstLine.split(a).length
  )[0] ?? ",";
  const table: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src.charAt(i);
    if (q) {
      if (ch === '"' && src.charAt(i + 1) === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === delim) { row.push(cell); cell = ""; }
    else if (ch === "\n") { row.push(cell); table.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell.length > 0 || row.length > 0) { row.push(cell); table.push(row); }
  const clean = table.filter((r) => r.some((c) => c.trim() !== ""));
  const header = (clean[0] ?? []).map((h) => h.trim());
  const fields = header.map((h, i) => h || `cot${i + 1}`);
  const rows = clean.slice(1).map((r) => {
    const o: Record<string, string> = {};
    fields.forEach((f, i) => { o[f] = (r[i] ?? "").trim(); });
    return o;
  });
  return { fields, rows };
}

/* ============ TRỘN THƯ ============ */
export const MERGE_RE = /\{\{\s*([^{}]+?)\s*\}\}/g;

export function applyMergeToJson(json: JSONContent, row: Record<string, string>): JSONContent {
  const clone = JSON.parse(JSON.stringify(json)) as JSONContent;
  const walk = (n: JSONContent) => {
    if (n.type === "text" && typeof n.text === "string") {
      n.text = n.text.replace(MERGE_RE, (_m, key: string) => row[key.trim()] ?? "");
    }
    n.content?.forEach(walk);
  };
  walk(clone);
  return clone;
}

export function applyMergeToHtml(html: string, row: Record<string, string>): string {
  return html.replace(MERGE_RE, (_m, key: string) => escapeHtml(row[key.trim()] ?? ""));
}

/** Chuyển SVG data-URL sang PNG data-URL (để chèn vào .docx / vẽ canvas). */
export function svgToPngDataUrl(svgDataUrl: string, w: number, h: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = w * 2;
      c.height = h * 2;
      const ctx = c.getContext("2d");
      if (!ctx) return reject(new Error("canvas"));
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL("image/png"));
    };
    img.onerror = () => reject(new Error("svg"));
    img.src = svgDataUrl;
  });
}

export function loadImageSize(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth || 400, h: img.naturalHeight || 300 });
    img.onerror = () => resolve({ w: 400, h: 300 });
    img.src = src;
  });
}
