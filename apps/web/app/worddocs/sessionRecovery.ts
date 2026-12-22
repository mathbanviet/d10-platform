import type { JSONContent } from "@tiptap/core";
import type { DocSettings } from "./wordTypes";
import type { CitationSource } from "./wordTypes";

const DRAFT_PREFIX = "d10_worddocs_draft_";

function draftKey(docId: string): string {
  return `${DRAFT_PREFIX}${docId}`;
}

export interface DraftDoc {
  docId: string;
  title: string;
  json: JSONContent;
  settings: DocSettings;
  sources: CitationSource[];
  updatedAt: number;
}

/** Lưu bản nháp tạm thời (auto-recover). */
export function saveDraft(draft: DraftDoc): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(draftKey(draft.docId), JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

/** Tải bản nháp tạm thời. */
export function loadDraft(docId: string): DraftDoc | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(draftKey(docId));
    return raw ? (JSON.parse(raw) as DraftDoc) : null;
  } catch {
    return null;
  }
}

/** Xoá bản nháp sau khi lưu chính thức. */
export function clearDraft(docId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(draftKey(docId));
  } catch {
    // bỏ qua
  }
}

/** Liệt kê tất cả bản nháp. */
export function listDrafts(): DraftDoc[] {
  if (typeof window === "undefined") return [];
  try {
    const out: DraftDoc[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (key?.startsWith(DRAFT_PREFIX)) {
        try {
          const d = JSON.parse(window.localStorage.getItem(key) ?? "") as DraftDoc;
          out.push(d);
        } catch {
          // bỏ qua
        }
      }
    }
    return out.sort((a, b) => b.updatedAt - a.updatedAt);
  } catch {
    return [];
  }
}