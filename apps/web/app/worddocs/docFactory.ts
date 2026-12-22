import type { JSONContent } from "@tiptap/core";
import type { DocSettings, StoredDoc } from "./wordTypes";
import { uid } from "./docStorage";
import { parseCsv } from "./wordUtils";

/* ============================ HTML â†’ JSON TipTap ============================ */

interface ParseCtx {
  inTable: boolean;
}

type NodeJson = JSONContent | JSONContent[] | null;

/** Chuyá»ƒn 1 HTML block/inline thÃ nh JSONContent (cÃ³ thá»ƒ tráº£ máº£ng cho inline gá»™p). */
function nodeToJson(node: Node, ctx: ParseCtx): NodeJson {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent ?? "";
    return text ? { type: "text", text } : null;
  }
  if (!(node instanceof Element)) return null;
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  const flatten = (xs: NodeJson[]): JSONContent[] =>
    xs.flatMap((x) => (Array.isArray(x) ? x : x ? [x] : []));

  const inlineChildren = (): JSONContent[] =>
    flatten(
      Array.from(el.childNodes)
        .map((c) => nodeToJson(c, { inTable: false }))
    );

  switch (tag) {
    // Inline
    case "br": return { type: "text", text: "\n" };
    case "strong": case "b": return inlineChildren();
    case "em": case "i": return inlineChildren();
    case "u": case "ins": return inlineChildren();
    case "s": case "strike": case "del": return inlineChildren();
    case "sub": return inlineChildren();
    case "sup": return inlineChildren();
    case "code": return inlineChildren();
    case "mark": return inlineChildren();
    case "a": {
      const href = el.getAttribute("href") ?? "";
      const inner = inlineChildren();
      if (!href || inner.length === 0) return inner.length ? inner : null;
      // GÃ¡n mark link lÃªn text node (khÃ´ng bá»c paragraph)
      return inner.map((c) =>
        c.type === "text"
          ? {
              type: "text",
              text: c.text ?? "",
              marks: [...(c.marks ?? []), { type: "link", attrs: { href } }],
            }
          : c
      );
    }
    case "img": {
      const src = el.getAttribute("src") ?? "";
      if (!src) return null;
      return { type: "image", attrs: { src, alt: el.getAttribute("alt") ?? "" } };
    }
    case "span": {
      if (el.hasAttribute("data-math")) {
        return { type: "math", attrs: { latex: el.getAttribute("data-math") ?? "" } };
      }
      if (el.hasAttribute("data-comment-id")) {
        return {
          type: "text",
          text: el.textContent ?? "",
          marks: [{ type: "comment", attrs: { commentId: el.getAttribute("data-comment-id") ?? "" } }],
        };
      }
      return inlineChildren();
    }
    default: break;
  }

  // Block
  const children = (): JSONContent[] =>
    flatten(
      Array.from(el.childNodes)
        .map((c) => nodeToJson(c, ctx))
    );

  switch (tag) {
    case "div":
    case "section":
    case "article": {
      if (el.hasAttribute("data-page-break")) {
        return { type: "pageBreak" };
      }
      if (el.hasAttribute("data-toc")) {
        return { type: "toc", attrs: { items: [] } };
      }
const first = children();
      return first.length === 1
        ? (first[0] ?? null)
        : first.length > 0
          ? { type: "paragraph", content: first }
          : null;
    }
    case "p": {
      const inner = children();
      return inner.length ? { type: "paragraph", content: inner } : { type: "paragraph" };
    }
    case "h1": case "h2": case "h3": case "h4": case "h5": case "h6": {
      const inner = children();
      return {
        type: "heading",
        attrs: { level: Number(tag[1]) || 1 },
        content: inner.length ? inner : undefined,
      };
    }
    case "ul": case "ol": {
      const listType = tag === "ul" ? "bulletList" : "orderedList";
      return {
        type: listType,
        content: children().map((li) =>
          li.type === "listItem" ? li : { type: "listItem", content: li.content ? [li] : [] }
        ),
      };
    }
    case "li": {
      const inner = children();
      return { type: "listItem", content: inner.length ? inner : [{ type: "paragraph" }] };
    }
    case "blockquote": {
      return { type: "blockquote", content: children() };
    }
    case "pre": case "codeBlock": {
      return {
        type: "codeBlock",
        attrs: { language: el.getAttribute("class")?.split(" ")[0] ?? "" },
        content: [{ type: "text", text: el.textContent ?? "" }],
      };
    }
    case "table": {
      if (ctx.inTable) return null;
      const rows: JSONContent[] = [];
      Array.from(el.querySelectorAll("tr")).forEach((tr) => {
        const cells: JSONContent[] = Array.from(tr.children)
          .filter((c) => c.tagName === "TD" || c.tagName === "TH")
          .map((td) => {
            const inner = Array.from(td.childNodes)
              .map((c) => nodeToJson(c, { inTable: true }))
              .filter((c): c is JSONContent => c !== null);
            return {
              type: "tableCell",
              content: inner.length
                ? inner
                : [{ type: "paragraph", content: [{ type: "text", text: "" }] }],
            };
          });
        if (cells.length > 0) rows.push({ type: "tableRow", content: cells });
      });
      if (rows.length === 0) return null;
      return { type: "table", content: rows };
    }
    case "hr": return { type: "horizontalRule" };
default:
      // Thẻ không biết: gộp nội dung nếu là block, nếu inline thì trả children
      if (["span", "font", "label"].includes(tag)) return children();
      const rest = children();
      return rest.length === 1
        ? (rest[0] ?? null)
        : rest.length > 0
          ? { type: "paragraph", content: rest }
          : null;
  }
}

/**
 * Chuyá»ƒn HTML máº«u (chá»©a tháº» TipTap thuáº§n) thÃ nh JSON ná»™i dung.
 * Há»— trá»£: p, h1-6, ul/ol/li, blockquote, codeBlock, table, img, a, math, pageBreak, hr.
 */
export function htmlToJson(html: string): JSONContent {
  if (typeof document === "undefined") {
    return { type: "doc", content: [{ type: "paragraph" }] };
  }
  const wrapper = document.createElement("div");
  wrapper.innerHTML = html;
  const content = Array.from(wrapper.childNodes)
    .map((c) => nodeToJson(c, { inTable: false }))
    .filter((c): c is JSONContent => c !== null);
  return { type: "doc", content: content.length > 0 ? content : [{ type: "paragraph" }] };
}

/** Táº¡o má»™t StoredDoc má»›i (Ä‘Ã£ lÆ°u vÃ o localStorage). */
export function createDocFromHtml(
  title: string,
  html: string,
  settings: DocSettings
): StoredDoc {
  const json = htmlToJson(html);
  const now = Date.now();
  return {
    id: uid("doc"),
    title: title || "TÃ i liá»‡u khÃ´ng tÃªn",
    json,
    settings,
    sources: [],
    comments: {},
    recipients: null,
    createdAt: now,
    updatedAt: now,
    favorite: false,
    author: "TÃ´i",
  };
}

/** Äá»c CSV vÃ  táº¡o báº£ng dá»¯ liá»‡u cho mail merge. */
export function recipientsFromCsv(text: string): {
  fields: string[];
  rows: Record<string, string>[];
} {
  return parseCsv(text);
}

