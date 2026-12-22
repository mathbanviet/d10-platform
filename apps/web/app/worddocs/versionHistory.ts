import type { JSONContent } from "@tiptap/core";
import type { DocSettings } from "./wordTypes";

export interface DocVersionSnapshot {
  id: string;
  createdAt: number;
  title: string;
  words: number;
  note: string;
  json: JSONContent;
  settings: DocSettings;
}

const VER_KEY = (docId: string) => `d10_worddocs_versions_v1_${docId}`;
const MAX_VERSIONS = 15;

export function listVersions(docId: string): DocVersionSnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(VER_KEY(docId));
    const parsed = raw ? (JSON.parse(raw) as DocVersionSnapshot[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function pushVersionSnapshot(
  docId: string,
  snap: Omit<DocVersionSnapshot, "id" | "createdAt">
): DocVersionSnapshot[] {
  if (typeof window === "undefined") return [];
  try {
    const prev = listVersions(docId);
    const nextEntry: DocVersionSnapshot = {
      id: `v_${Date.now().toString(36)}`,
      createdAt: Date.now(),
      ...snap,
    };
    const next = [nextEntry, ...prev].slice(0, MAX_VERSIONS);
    window.localStorage.setItem(VER_KEY(docId), JSON.stringify(next));
    return next;
  } catch {
    return [];
  }
}

export function clearVersions(docId: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(VER_KEY(docId));
  } catch {
    /* ignore */
  }
}
