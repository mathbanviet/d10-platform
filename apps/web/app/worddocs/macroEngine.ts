import type { Editor, JSONContent } from "@tiptap/core";
import type { DocSettings } from "./wordTypes";

export interface WordMacroDef {
  id: string;
  name: string;
  desc: string;
  badge: string;
}

export const WORD_MACROS: WordMacroDef[] = [
  {
    id: "vn-nd30",
    name: "Chuẩn hóa Hành chính VN (Nghị định 30)",
    desc: "Times New Roman 13pt, lề chuẩn VN (2/2/3/1.5 cm), căn đều 2 bên toàn bộ văn bản.",
    badge: "Hành chính",
  },
  {
    id: "diem10-lesson",
    name: "Chuẩn hóa Giáo án & Đề thi Điểm 10⁺",
    desc: "Be Vietnam Pro 12pt, giãn dòng thoáng, khổ A4 chuẩn in ấn rõ nét.",
    badge: "Giáo dục",
  },
  {
    id: "clean-whitespace",
    name: "Dọn sạch khoảng trắng thừa & dòng trống",
    desc: "Tự động xóa các dấu cách lặp (2+ dấu cách), bỏ khoảng trắng đầu/cuối đoạn.",
    badge: "Làm sạch",
  },
  {
    id: "uppercase-headings",
    name: "Chuyển toàn bộ Tiêu đề sang CHỮ IN HOA",
    desc: "Định dạng in hoa đồng bộ tất cả các mục Heading 1–3 trong tài liệu.",
    badge: "Tiêu đề",
  },
  {
    id: "auto-number-headings",
    name: "Đánh số tự động mục lục (1., 1.1., 2...)",
    desc: "Tự động thêm số thứ tự phân cấp cho tất cả tiêu đề H1 và H2.",
    badge: "Đánh số",
  },
];

function transformJsonText(
  node: JSONContent,
  fn: (text: string, parentType?: string) => string,
  parentType?: string
): JSONContent {
  if (node.type === "text" && typeof node.text === "string") {
    return { ...node, text: fn(node.text, parentType) };
  }
  if (!node.content) return node;
  return {
    ...node,
    content: node.content.map((child) => transformJsonText(child, fn, node.type)),
  };
}

/** Chạy 1 Macro (JSON Action Pipeline) trên trình soạn thảo TipTap + DocSettings. */
export function runWordMacro(
  macroId: string,
  editor: Editor | null,
  settings: DocSettings,
  updateSettings: (patch: Partial<DocSettings>) => void
): string {
  if (!editor) return "Chưa sẵn sàng trình soạn thảo.";

  switch (macroId) {
    case "vn-nd30": {
      updateSettings({
        themeId: "vn-formal",
        paraSpacing: "default",
        page: {
          ...settings.page,
          size: "A4",
          landscape: false,
          margin: { top: 20, bottom: 20, left: 30, right: 15 },
        },
      });
      editor
        .chain()
        .focus()
        .selectAll()
        .setFontFamily("'Times New Roman', Times, serif")
        .setFontSize("13pt")
        .setTextAlign("justify")
        .run();
      return "Đã chuẩn hóa toàn văn bản theo Nghị định 30 (Times New Roman 13pt, lề 2/2/3/1.5 cm, căn đều).";
    }

    case "diem10-lesson": {
      updateSettings({
        themeId: "diem10",
        paraSpacing: "relaxed",
        page: {
          ...settings.page,
          size: "A4",
          landscape: false,
          margin: { top: 20, bottom: 20, left: 25, right: 20 },
        },
      });
      editor
        .chain()
        .focus()
        .selectAll()
        .setFontFamily("'Be Vietnam Pro', system-ui, sans-serif")
        .setFontSize("12pt")
        .run();
      return "Đã áp dụng chuẩn Giáo án / Đề thi Điểm 10⁺ (Be Vietnam Pro 12pt, giãn dòng thoáng).";
    }

    case "clean-whitespace": {
      const json = editor.getJSON();
      const cleaned = transformJsonText(json, (text) =>
        text.replace(/[ \t]{2,}/g, " ").replace(/\s+([,.;:!?])/g, "$1")
      );
      if (cleaned.content) {
        cleaned.content = cleaned.content.filter((node, idx, arr) => {
          if (node.type !== "paragraph") return true;
          const isEmpty = !node.content || node.content.length === 0;
          if (!isEmpty) return true;
          const prev = arr[idx - 1];
          const prevEmpty =
            prev?.type === "paragraph" && (!prev.content || prev.content.length === 0);
          return !prevEmpty;
        });
      }
      editor.commands.setContent(cleaned);
      return "Đã dọn sạch khoảng trắng lặp, khoảng trắng trước dấu câu và dòng trống thừa.";
    }

    case "uppercase-headings": {
      const json = editor.getJSON();
      const updated = transformJsonText(json, (text, parent) =>
        parent === "heading" ? text.toUpperCase() : text
      );
      editor.commands.setContent(updated);
      return "Đã chuyển toàn bộ tiêu đề (Heading) sang CHỮ IN HOA.";
    }

    case "auto-number-headings": {
      const json: JSONContent = editor.getJSON();
      let h1 = 0;
      let h2 = 0;
      if (json.content) {
        json.content = json.content.map((node) => {
          if (node.type !== "heading" || !node.content || node.content.length === 0) {
            return node;
          }
          const level = Number(node.attrs?.level ?? 1);
          const first = node.content[0];
          if (!first || first.type !== "text" || typeof first.text !== "string") {
            return node;
          }
          const stripped = first.text.replace(/^\d+(?:\.\d+)*\.?\s+/, "");
          if (level === 1) {
            h1++;
            h2 = 0;
            return {
              ...node,
              content: [{ ...first, text: `${h1}. ${stripped}` }, ...node.content.slice(1)],
            };
          }
          if (level === 2) {
            if (h1 === 0) h1 = 1;
            h2++;
            return {
              ...node,
              content: [
                { ...first, text: `${h1}.${h2}. ${stripped}` },
                ...node.content.slice(1),
              ],
            };
          }
          return node;
        });
      }
      editor.commands.setContent(json);
      return "Đã đánh số thứ tự tự động cho các tiêu đề cấp 1 và cấp 2.";
    }

    default:
      return "Không tìm thấy Macro.";
  }
}
