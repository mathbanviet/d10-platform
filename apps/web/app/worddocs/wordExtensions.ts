import { Extension, Mark, Node, mergeAttributes } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { Node as PMNode } from "@tiptap/pm/model";
import katex from "katex";
import "katex/dist/katex.min.css";

/* ============ 1. ĐỊNH DẠNG ĐOẠN: thụt lề, giãn dòng, khoảng cách trước/sau ============ */
function numAttr(styleProp: string, unit: string) {
  return {
    default: null as number | null,
    parseHTML: (el: HTMLElement) => {
      const raw = el.style.getPropertyValue(styleProp);
      if (!raw) return null;
      const n = parseFloat(raw);
      return Number.isFinite(n) && raw.endsWith(unit) ? n : null;
    },
  };
}

export const ParaLayout = Extension.create({
  name: "paraLayout",
  addGlobalAttributes() {
    return [
      {
        types: ["paragraph", "heading"],
        attributes: {
          indentLeft: {
            ...numAttr("margin-left", "cm"),
            renderHTML: (attrs: Record<string, unknown>) =>
              typeof attrs.indentLeft === "number" && attrs.indentLeft > 0
                ? { style: `margin-left:${attrs.indentLeft}cm` }
                : {},
          },
          indentRight: {
            ...numAttr("margin-right", "cm"),
            renderHTML: (attrs: Record<string, unknown>) =>
              typeof attrs.indentRight === "number" && attrs.indentRight > 0
                ? { style: `margin-right:${attrs.indentRight}cm` }
                : {},
          },
          firstLine: {
            ...numAttr("text-indent", "cm"),
            renderHTML: (attrs: Record<string, unknown>) =>
              typeof attrs.firstLine === "number" && attrs.firstLine !== 0
                ? { style: `text-indent:${attrs.firstLine}cm` }
                : {},
          },
          spaceBefore: {
            ...numAttr("margin-top", "pt"),
            renderHTML: (attrs: Record<string, unknown>) =>
              typeof attrs.spaceBefore === "number"
                ? { style: `margin-top:${attrs.spaceBefore}pt` }
                : {},
          },
          spaceAfter: {
            ...numAttr("margin-bottom", "pt"),
            renderHTML: (attrs: Record<string, unknown>) =>
              typeof attrs.spaceAfter === "number"
                ? { style: `margin-bottom:${attrs.spaceAfter}pt` }
                : {},
          },
          lineSpacing: {
            default: null as number | null,
            parseHTML: (el: HTMLElement) => {
              const n = parseFloat(el.style.lineHeight);
              return Number.isFinite(n) && !el.style.lineHeight.endsWith("pt") ? n : null;
            },
            renderHTML: (attrs: Record<string, unknown>) =>
              typeof attrs.lineSpacing === "number"
                ? { style: `line-height:${attrs.lineSpacing}` }
                : {},
          },
        },
      },
    ];
  },
});

/* ============ 2. NGẮT TRANG ============ */
export const PageBreak = Node.create({
  name: "pageBreak",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  parseHTML() {
    return [{ tag: "div[data-page-break]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, { "data-page-break": "true", class: "wd-page-break" }),
    ];
  },
});

/* ============ 3. CÔNG THỨC TOÁN (KaTeX) ============ */
export const MathInline = Node.create({
  name: "math",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      latex: {
        default: "x^2",
        parseHTML: (el: HTMLElement) => el.getAttribute("data-math") || "",
      },
    };
  },
  parseHTML() {
    return [{ tag: "span[data-math]" }];
  },
  renderHTML({ node }) {
    return [
      "span",
      { "data-math": String(node.attrs.latex), class: "wd-math-src" },
      `\\(${String(node.attrs.latex)}\\)`,
    ];
  },
  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement("span");
      dom.className = "wd-math";
      dom.contentEditable = "false";
      try {
        dom.innerHTML = katex.renderToString(String(node.attrs.latex), {
          throwOnError: false,
          displayMode: false,
        });
      } catch {
        dom.textContent = String(node.attrs.latex);
      }
      return { dom };
    };
  },
});

/* ============ 4. MỤC LỤC TỰ ĐỘNG ============ */
export interface TocItem {
  level: number;
  text: string;
}

export const TocBlock = Node.create({
  name: "toc",
  group: "block",
  atom: true,
  selectable: true,
  addAttributes() {
    return {
      items: {
        default: [] as TocItem[],
        parseHTML: (el: HTMLElement) => {
          try {
            const parsed = JSON.parse(el.getAttribute("data-items") || "[]") as TocItem[];
            return Array.isArray(parsed) ? parsed : [];
          } catch {
            return [];
          }
        },
      },
    };
  },
  parseHTML() {
    return [{ tag: "div[data-toc]" }];
  },
  renderHTML({ node }) {
    const items = (node.attrs.items as TocItem[]) || [];
    return [
      "div",
      { "data-toc": "true", "data-items": JSON.stringify(items), class: "wd-toc" },
      ["div", { class: "wd-toc-title" }, "Mục lục"],
      ...items.map((it) => [
        "div",
        { class: `wd-toc-item wd-toc-l${Math.min(3, Math.max(1, it.level))}` },
        it.text,
      ] as [string, Record<string, string>, string]),
    ];
  },
});

/* ============ 5. BÌNH LUẬN (COMMENT) ============ */
export const CommentMark = Mark.create({
  name: "comment",
  inclusive: false,
  addAttributes() {
    return {
      commentId: {
        default: "",
        parseHTML: (el: HTMLElement) => el.getAttribute("data-comment-id") || "",
        renderHTML: (attrs: Record<string, unknown>) => ({
          "data-comment-id": String(attrs.commentId || ""),
        }),
      },
    };
  },
  parseHTML() {
    return [{ tag: "span[data-comment-id]" }];
  },
  renderHTML({ HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes, { class: "wd-comment" }), 0];
  },
});

/* ============ 6. TÌM KIẾM + TÔ SÁNG ============ */
export interface SearchState {
  term: string;
  caseSensitive: boolean;
  current: number;
}

export const searchKey = new PluginKey<SearchState>("wdSearch");

export function collectMatches(
  doc: PMNode,
  term: string,
  caseSensitive: boolean
): { from: number; to: number }[] {
  const out: { from: number; to: number }[] = [];
  if (!term) return out;
  const needle = caseSensitive ? term : term.toLowerCase();
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    let text = "";
    const map: number[] = [];
    node.forEach((child, offset) => {
      const base = pos + 1 + offset;
      if (child.isText && child.text) {
        for (let i = 0; i < child.text.length; i++) {
          text += child.text.charAt(i);
          map.push(base + i);
        }
      } else {
        text += "\uFFFC";
        map.push(base);
      }
    });
    const hay = caseSensitive ? text : text.toLowerCase();
    let idx = hay.indexOf(needle);
    while (idx >= 0) {
      const start = map[idx];
      const last = map[idx + needle.length - 1];
      if (start !== undefined && last !== undefined) out.push({ from: start, to: last + 1 });
      idx = hay.indexOf(needle, idx + needle.length);
    }
    return false;
  });
  return out;
}

export const SearchHighlight = Extension.create({
  name: "searchHighlight",
  addProseMirrorPlugins() {
    return [
      new Plugin<SearchState>({
        key: searchKey,
        state: {
          init: () => ({ term: "", caseSensitive: false, current: -1 }),
          apply(tr, prev) {
            const meta = tr.getMeta(searchKey) as SearchState | undefined;
            return meta ?? prev;
          },
        },
        props: {
          decorations(state) {
            const s = searchKey.getState(state);
            if (!s || !s.term) return DecorationSet.empty;
            const matches = collectMatches(state.doc, s.term, s.caseSensitive);
            return DecorationSet.create(
              state.doc,
              matches.map((m, i) =>
                Decoration.inline(m.from, m.to, {
                  class: i === s.current ? "wd-find-current" : "wd-find",
                })
              )
            );
          },
        },
      }),
    ];
  },
});
