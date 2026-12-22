import type { JSONContent } from "@tiptap/core";

export interface DiffToken {
  type: "same" | "add" | "del";
  text: string;
}

export interface CompareResult {
  tokens: DiffToken[];
  addedWords: number;
  deletedWords: number;
  unchangedWords: number;
}

/** Rút trích văn bản thuần từ cây JSON TipTap để so sánh. */
export function extractPlainTextFromJson(node: JSONContent): string {
  const lines: string[] = [];
  const walk = (n: JSONContent, buf: string[]) => {
    if (n.type === "text" && n.text) {
      buf.push(n.text);
      return;
    }
    if (n.type === "hardBreak") {
      buf.push("\n");
      return;
    }
    if (n.content && n.content.length > 0) {
      const isBlock =
        n.type === "paragraph" ||
        n.type === "heading" ||
        n.type === "listItem" ||
        n.type === "tableRow";
      if (isBlock) {
        const local: string[] = [];
        n.content.forEach((c) => walk(c, local));
        const text = local.join("").trim();
        if (text) lines.push(text);
      } else {
        n.content.forEach((c) => walk(c, buf));
      }
    }
  };
  walk(node, []);
  return lines.join("\n");
}

/** So sánh 2 văn bản theo từng từ bằng thuật toán LCS (giới hạn an toàn cho văn bản dài). */
export function compareTexts(original: string, revised: string): CompareResult {
  const a = original.trim() ? original.trim().split(/\s+/) : [];
  const b = revised.trim() ? revised.trim().split(/\s+/) : [];

  // Giới hạn độ dài bảng DP để luôn phản hồi < 30ms trên trình duyệt
  const MAX_WORDS = 900;
  const aSlice = a.slice(0, MAX_WORDS);
  const bSlice = b.slice(0, MAX_WORDS);
  const n = aSlice.length;
  const m = bSlice.length;

  const dp: number[][] = Array.from({ length: n + 1 }, () =>
    new Array<number>(m + 1).fill(0)
  );

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (aSlice[i] === bSlice[j]) {
        dp[i]![j] = (dp[i + 1]?.[j + 1] ?? 0) + 1;
      } else {
        dp[i]![j] = Math.max(dp[i + 1]?.[j] ?? 0, dp[i]?.[j + 1] ?? 0);
      }
    }
  }

  const raw: DiffToken[] = [];
  let i = 0;
  let j = 0;
  let addedWords = 0;
  let deletedWords = 0;
  let unchangedWords = 0;

  while (i < n && j < m) {
    if (aSlice[i] === bSlice[j]) {
      raw.push({ type: "same", text: aSlice[i]! });
      unchangedWords++;
      i++;
      j++;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      raw.push({ type: "del", text: aSlice[i]! });
      deletedWords++;
      i++;
    } else {
      raw.push({ type: "add", text: bSlice[j]! });
      addedWords++;
      j++;
    }
  }
  while (i < n) {
    raw.push({ type: "del", text: aSlice[i++]! });
    deletedWords++;
  }
  while (j < m) {
    raw.push({ type: "add", text: bSlice[j++]! });
    addedWords++;
  }

  // Gộp các token cùng loại liền kề cho gọn đẹp
  const tokens: DiffToken[] = [];
  for (const tok of raw) {
    const prev = tokens[tokens.length - 1];
    if (prev && prev.type === tok.type) {
      prev.text += ` ${tok.text}`;
    } else {
      tokens.push({ ...tok });
    }
  }

  return { tokens, addedWords, deletedWords, unchangedWords };
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Chuyển kết quả so sánh thành HTML có tô đỏ gạch ngang (xóa) và tô xanh (thêm mới) để chèn vào tài liệu. */
export function compareResultToHtml(res: CompareResult): string {
  const body = res.tokens
    .map((t) => {
      const safe = escapeHtml(t.text);
      if (t.type === "del") {
        return `<span style="color:#dc2626;text-decoration:line-through;background:#fee2e2">${safe}</span>`;
      }
      if (t.type === "add") {
        return `<span style="color:#15803d;text-decoration:underline;background:#dcfce7">${safe}</span>`;
      }
      return safe;
    })
    .join(" ");
  return `<h3>Bản so sánh tài liệu (+${res.addedWords} từ thêm · -${res.deletedWords} từ xóa)</h3><p>${body}</p>`;
}
