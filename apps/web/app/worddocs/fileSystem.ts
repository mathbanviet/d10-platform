import type { JSONContent } from "@tiptap/core";
import type { CitationSource, DocSettings, StoredDoc } from "./wordTypes";

export interface WdocJsonFile {
  format: "worddocs-365-v1";
  id: string;
  title: string;
  updatedAt: number;
  settings: DocSettings;
  sources: CitationSource[];
  content: JSONContent;
}

interface FsWritable {
  write: (data: string) => Promise<void>;
  close: () => Promise<void>;
}

export interface FsFileHandle {
  name: string;
  getFile: () => Promise<File>;
  createWritable: () => Promise<FsWritable>;
}

interface FsWindow extends Window {
  showSaveFilePicker?: (opts: {
    suggestedName?: string;
    types?: Array<{ description: string; accept: Record<string, string[]> }>;
  }) => Promise<FsFileHandle>;
  showOpenFilePicker?: (opts: {
    multiple?: boolean;
    types?: Array<{ description: string; accept: Record<string, string[]> }>;
  }) => Promise<FsFileHandle[]>;
}

export function serializeWdoc(doc: StoredDoc): string {
  const payload: WdocJsonFile = {
    format: "worddocs-365-v1",
    id: doc.id,
    title: doc.title,
    updatedAt: Date.now(),
    settings: doc.settings,
    sources: doc.sources,
    content: doc.json,
  };
  return JSON.stringify(payload, null, 2);
}

/** Ghi trực tiếp tài liệu .wdoc.json ra ổ cứng qua File System Access API (fallback tải xuống nếu trình duyệt chưa hỗ trợ). */
export async function saveWdocToDisk(
  doc: StoredDoc,
  existingHandle?: FsFileHandle | null
): Promise<{ handle: FsFileHandle | null; savedDirect: boolean }> {
  const data = serializeWdoc(doc);
  const safeName = `${doc.title.replace(/[\\/:*?"<>|]+/g, "_").trim() || "tai-lieu"}.wdoc.json`;

  if (existingHandle) {
    const writable = await existingHandle.createWritable();
    await writable.write(data);
    await writable.close();
    return { handle: existingHandle, savedDirect: true };
  }

  const w = typeof window !== "undefined" ? (window as FsWindow) : null;
  if (w?.showSaveFilePicker) {
    const handle = await w.showSaveFilePicker({
      suggestedName: safeName,
      types: [
        {
          description: "WordDocs 365 JSON (*.wdoc.json)",
          accept: { "application/json": [".wdoc.json", ".json"] },
        },
      ],
    });
    const writable = await handle.createWritable();
    await writable.write(data);
    await writable.close();
    return { handle, savedDirect: true };
  }

  // Fallback tải xuống file .wdoc.json
  const blob = new Blob([data], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = safeName;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return { handle: null, savedDirect: false };
}

/** Mở tệp .wdoc.json trực tiếp từ ổ cứng qua File System Access API (trả về handle để Ctrl+S ghi đè thẳng). */
export async function openWdocFromDisk(): Promise<{
  payload: WdocJsonFile;
  handle: FsFileHandle | null;
} | null> {
  const w = typeof window !== "undefined" ? (window as FsWindow) : null;
  if (!w?.showOpenFilePicker) return null;
  const handles = await w.showOpenFilePicker({
    multiple: false,
    types: [
      {
        description: "WordDocs 365 JSON (*.wdoc.json)",
        accept: { "application/json": [".wdoc.json", ".json"] },
      },
    ],
  });
  const handle = handles[0];
  if (!handle) return null;
  const file = await handle.getFile();
  const raw = await file.text();
  const parsed = JSON.parse(raw) as Partial<WdocJsonFile>;
  if (!parsed || !parsed.content || parsed.content.type !== "doc") {
    throw new Error("Tệp không đúng định dạng WordDocs 365 (.wdoc.json).");
  }
  return {
    payload: {
      format: "worddocs-365-v1",
      id: parsed.id ?? `doc_${Date.now().toString(36)}`,
      title: parsed.title ?? file.name.replace(/\.wdoc\.json$|\.json$/i, ""),
      updatedAt: parsed.updatedAt ?? Date.now(),
      settings: parsed.settings!,
      sources: Array.isArray(parsed.sources) ? parsed.sources : [],
      content: parsed.content,
    },
    handle,
  };
}

/** Nén ảnh tự động sang định dạng WebP qua Canvas API trước khi nhúng vào JSON để giảm 5-10x dung lượng lưu trữ. */
export async function compressImageToWebp(
  file: File,
  maxWidth = 1280,
  quality = 0.82
): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Read failed"));
    reader.onerror = () => reject(new Error("Read failed"));
    reader.readAsDataURL(file);
  });

  if (typeof document === "undefined") return dataUrl;
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const webp = canvas.toDataURL("image/webp", quality);
        resolve(webp.startsWith("data:image/webp") ? webp : dataUrl);
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}
