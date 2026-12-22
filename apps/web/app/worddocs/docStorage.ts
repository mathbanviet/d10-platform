import type { JSONContent } from "@tiptap/core";
import type { DocMeta, StoredDoc } from "./wordTypes";

const INDEX_KEY = "d10_worddocs_index_v1";
const DOC_KEY = (id: string) => `d10_worddocs_doc_v1_${id}`;

export function uid(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function plainPreview(json: JSONContent): string {
  const parts: string[] = [];
  const walk = (n: JSONContent) => {
    if (parts.join(" ").length > 140) return;
    if (n.type === "text" && n.text) parts.push(n.text);
    n.content?.forEach(walk);
  };
  walk(json);
  return parts.join(" ").replace(/\s+/g, " ").trim().slice(0, 140);
}

export function listDocs(): DocMeta[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(INDEX_KEY);
    const arr = raw ? (JSON.parse(raw) as DocMeta[]) : [];
    return Array.isArray(arr) ? arr.sort((a, b) => b.updatedAt - a.updatedAt) : [];
  } catch {
    return [];
  }
}

export function loadDoc(id: string): StoredDoc | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DOC_KEY(id));
    return raw ? (JSON.parse(raw) as StoredDoc) : null;
  } catch {
    return null;
  }
}

/** Trả về true nếu lưu thành công, false nếu bộ nhớ trình duyệt đầy. */
export function saveDoc(doc: StoredDoc): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(DOC_KEY(doc.id), JSON.stringify(doc));
    const index = listDocs().filter((d) => d.id !== doc.id);
    index.push({
      id: doc.id,
      title: doc.title,
      updatedAt: doc.updatedAt,
      favorite: doc.favorite,
      preview: plainPreview(doc.json),
    });
    localStorage.setItem(INDEX_KEY, JSON.stringify(index));
    return true;
  } catch {
    return false;
  }
}

export function deleteDoc(id: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(DOC_KEY(id));
    const index = listDocs().filter((d) => d.id !== id);
    localStorage.setItem(INDEX_KEY, JSON.stringify(index));
  } catch {
    // bỏ qua
  }
}

export function toggleFavorite(id: string): void {
  const doc = loadDoc(id);
  if (!doc) return;
  saveDoc({ ...doc, favorite: !doc.favorite });
}
