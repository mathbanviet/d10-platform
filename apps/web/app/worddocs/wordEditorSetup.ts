import StarterKit from "@tiptap/starter-kit";
import { TextStyleKit } from "@tiptap/extension-text-style";
import Highlight from "@tiptap/extension-highlight";
import TextAlign from "@tiptap/extension-text-align";
import Subscript from "@tiptap/extension-subscript";
import Superscript from "@tiptap/extension-superscript";
import { TableKit } from "@tiptap/extension-table";
import Image from "@tiptap/extension-image";
import { Placeholder } from "@tiptap/extension-placeholder";
import { CharacterCount } from "@tiptap/extension-character-count";
import { TaskList, TaskItem } from "@tiptap/extension-list";
import type { Extensions } from "@tiptap/core";
import {
  CommentMark,
  MathInline,
  PageBreak,
  ParaLayout,
  SearchHighlight,
  TocBlock,
} from "./wordExtensions";

/** Danh sách tiện ích của trình soạn thảo WordDocs 365 (import tệp này để TypeScript nhận đủ lệnh của TipTap). */
export function buildExtensions(): Extensions {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3, 4, 5, 6] },
      link: { openOnClick: false, autolink: true },
    }),
    TextStyleKit.configure({ lineHeight: false }),
    Highlight.configure({ multicolor: true }),
    TextAlign.configure({ types: ["heading", "paragraph"] }),
    Subscript,
    Superscript,
    TableKit.configure({ table: { resizable: true } }),
    Image.configure({ allowBase64: true }),
    Placeholder.configure({ placeholder: "Bắt đầu soạn thảo… (bấm vào đây rồi gõ)" }),
    CharacterCount,
    TaskList,
    TaskItem.configure({ nested: true }),
    ParaLayout,
    PageBreak,
    MathInline,
    TocBlock,
    CommentMark,
    SearchHighlight,
  ];
}
