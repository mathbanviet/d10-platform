"use client";

import { strFromU8, unzipSync } from "fflate";

// ============================================================================
// ICHAT MULTIMODAL ATTACHMENT PROCESSOR (0Đ CLIENT-SIDE — MMP 2.0)
// Hỗ trợ: Ảnh (PNG/JPG/WebP/GIF — tự nén ≤ 1400px) · PDF (≤ 3.2MB) ·
// Word (.docx kể cả công thức OMML) · Excel (.xlsx) · TXT / MD / CSV / JSON / TEX / Code
// ============================================================================

export type AttachmentKind = "image" | "pdf" | "text";

export interface ChatAttachmentPayload {
  kind: AttachmentKind;
  name: string;
  mimeType: string;
  base64?: string; // không gồm prefix data:...;base64,
  textContent?: string;
}

export interface IChatAttachment extends ChatAttachmentPayload {
  id: string;
  sizeBytes: number;
  previewUrl?: string; // Dùng hiển thị thumbnail trên UI & lịch sử chat
}

export const MAX_ATTACHMENTS_PER_MSG = 4;
const MAX_IMAGE_DIM = 1400;
const MAX_PDF_BYTES = 3.2 * 1024 * 1024;
const MAX_TEXT_CHARS = 28_000;

export const ICHAT_ACCEPT_TYPES =
  "image/*,.pdf,.docx,.xlsx,.txt,.md,.csv,.json,.tex,.py,.js,.ts,.tsx,.jsx,.html,.css,.sql,.xml,.yaml,.yml,.c,.cpp,.java";

const TEXT_EXTENSIONS = new Set([
  "txt",
  "md",
  "csv",
  "tsv",
  "json",
  "tex",
  "py",
  "js",
  "ts",
  "tsx",
  "jsx",
  "html",
  "htm",
  "css",
  "sql",
  "xml",
  "yaml",
  "yml",
  "c",
  "cpp",
  "h",
  "java",
  "log",
  "env",
]);

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getFileExt(name: string): string {
  const parts = name.toLowerCase().split(".");
  return parts.length > 1 ? (parts[parts.length - 1] ?? "") : "";
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

/** Nén ảnh về tối đa 1400px JPEG 0.85 để gửi cực nhanh & sắc nét chữ viết tay */
async function compressImageFile(file: File): Promise<{
  base64: string;
  previewUrl: string;
  mimeType: string;
}> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Không đọc được ảnh"));
    reader.onerror = () => reject(new Error("Lỗi đọc ảnh"));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Ảnh không hợp lệ"));
    el.src = dataUrl;
  });

  const origW = img.naturalWidth || img.width || 1024;
  const origH = img.naturalHeight || img.height || 1024;
  const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(origW, origH, 1));
  const targetW = Math.max(32, Math.round(origW * scale));
  const targetH = Math.max(32, Math.round(origH * scale));

  const canvas = document.createElement("canvas");
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const base64 = dataUrl.split(",")[1] ?? "";
    return { base64, previewUrl: dataUrl, mimeType: file.type || "image/jpeg" };
  }

  // Nền trắng nhẹ tránh ảnh PNG chữ đen nền trong suốt bị thành đen thui khi chuyển sang JPEG
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const outDataUrl = canvas.toDataURL("image/jpeg", 0.86);
  const base64 = outDataUrl.split(",")[1] ?? "";
  return {
    base64,
    previewUrl: outDataUrl,
    mimeType: "image/jpeg",
  };
}

function decodeXmlEntities(xml: string): string {
  return xml
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

/** Trích xuất văn bản & công thức từ tệp Word .DOCX ngay trên trình duyệt bằng fflate (0đ) */
async function extractDocxText(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const unzipped = unzipSync(buf);
  const docXmlBytes = unzipped["word/document.xml"];
  if (!docXmlBytes) {
    throw new Error("Tệp .docx không chứa nội dung word/document.xml.");
  }
  const xml = strFromU8(docXmlBytes);
  // Tách theo đoạn <w:p> và gom tất cả văn bản <w:t> lẫn công thức OMML <m:t>
  const paragraphs = xml.split(/<\/w:p>/g);
  const lines: string[] = [];
  for (const para of paragraphs) {
    const matches = para.match(/<(?:w|m):t[^>]*>([^<]*)<\/(?:w|m):t>/g);
    if (!matches || matches.length === 0) continue;
    const text = matches
      .map((tag) => tag.replace(/<[^>]+>/g, ""))
      .join("");
    const cleaned = decodeXmlEntities(text).trim();
    if (cleaned) lines.push(cleaned);
  }
  return lines.join("\n").slice(0, MAX_TEXT_CHARS);
}

/** Trích xuất nhanh dữ liệu bảng từ tệp Excel .XLSX bằng fflate (0đ) */
async function extractXlsxText(file: File): Promise<string> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const unzipped = unzipSync(buf);

  const sharedStrings: string[] = [];
  const ssBytes = unzipped["xl/sharedStrings.xml"];
  if (ssBytes) {
    const ssXml = strFromU8(ssBytes);
    const sis = ssXml.split(/<\/si>/g);
    for (const si of sis) {
      const tMatches = si.match(/<t[^>]*>([^<]*)<\/t>/g);
      if (!tMatches) continue;
      sharedStrings.push(
        decodeXmlEntities(tMatches.map((m) => m.replace(/<[^>]+>/g, "")).join(""))
      );
    }
  }

  const sheetKey = Object.keys(unzipped)
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort()[0];
  if (!sheetKey || !unzipped[sheetKey]) {
    return sharedStrings.join(" | ").slice(0, MAX_TEXT_CHARS);
  }

  const sheetXml = strFromU8(unzipped[sheetKey]!);
  const rowBlocks = sheetXml.split(/<\/row>/g);
  const rows: string[] = [];
  for (const rb of rowBlocks) {
    const cells = rb.match(/<c\b[^>]*>[\s\S]*?<\/c>/g);
    if (!cells) continue;
    const vals: string[] = [];
    for (const c of cells) {
      const isShared = /\bt="s"/.test(c);
      const vMatch = c.match(/<v>([^<]*)<\/v>/);
      const tMatch = c.match(/<t[^>]*>([^<]*)<\/t>/);
      if (vMatch) {
        const raw = vMatch[1] ?? "";
        if (isShared) {
          const idx = Number(raw);
          vals.push(sharedStrings[idx] ?? raw);
        } else {
          vals.push(raw);
        }
      } else if (tMatch) {
        vals.push(decodeXmlEntities(tMatch[1] ?? ""));
      }
    }
    if (vals.some((v) => v.trim().length > 0)) {
      rows.push(vals.join("\t"));
    }
  }
  return rows.join("\n").slice(0, MAX_TEXT_CHARS);
}

/** Chuyển 1 File bất kỳ (ảnh, PDF, DOCX, XLSX, TXT/Code) thành đối tượng đính kèm sẵn sàng gửi AI */
export async function prepareAttachmentFromFile(
  file: File
): Promise<{ ok: true; item: IChatAttachment } | { ok: false; error: string }> {
  const id = `att_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const ext = getFileExt(file.name);
  const mime = (file.type || "").toLowerCase();

  try {
    // 1. Ảnh chụp / dán từ clipboard
    if (
      mime.startsWith("image/") ||
      ["png", "jpg", "jpeg", "webp", "gif", "bmp"].includes(ext)
    ) {
      const compressed = await compressImageFile(file);
      return {
        ok: true,
        item: {
          id,
          kind: "image",
          name: file.name || `anh-dan-${Date.now().toString().slice(-4)}.jpg`,
          mimeType: compressed.mimeType,
          sizeBytes: file.size,
          previewUrl: compressed.previewUrl,
          base64: compressed.base64,
        },
      };
    }

    // 2. Tài liệu PDF (gửi nguyên bản base64 cho Gemini Vision đọc cả hình & công thức Toán)
    if (mime === "application/pdf" || ext === "pdf") {
      if (file.size > MAX_PDF_BYTES) {
        return {
          ok: false,
          error: `Tệp PDF "${file.name}" (${formatFileSize(file.size)}) vượt quá 3.2 MB. Bạn có thể tách trang bằng PDF Studio hoặc chụp ảnh trang cần hỏi rồi dán Ctrl+V nhé!`,
        };
      }
      const buf = await file.arrayBuffer();
      return {
        ok: true,
        item: {
          id,
          kind: "pdf",
          name: file.name,
          mimeType: "application/pdf",
          sizeBytes: file.size,
          base64: arrayBufferToBase64(buf),
        },
      };
    }

    // 3. Tài liệu Word .DOCX
    if (
      ext === "docx" ||
      mime ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      const textContent = await extractDocxText(file);
      if (!textContent.trim()) {
        return {
          ok: false,
          error: `Tệp Word "${file.name}" không có nội dung văn bản (nếu là file ảnh scan, hãy chụp ảnh hoặc xuất PDF).`,
        };
      }
      return {
        ok: true,
        item: {
          id,
          kind: "text",
          name: file.name,
          mimeType: "text/plain",
          sizeBytes: file.size,
          textContent,
        },
      };
    }

    // 4. Bảng tính Excel .XLSX
    if (
      ext === "xlsx" ||
      mime ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ) {
      const textContent = await extractXlsxText(file);
      if (!textContent.trim()) {
        return {
          ok: false,
          error: `Tệp Excel "${file.name}" đang trống hoặc không đọc được dữ liệu bảng.`,
        };
      }
      return {
        ok: true,
        item: {
          id,
          kind: "text",
          name: file.name,
          mimeType: "text/plain",
          sizeBytes: file.size,
          textContent,
        },
      };
    }

    // 5. Các tệp văn bản / CSV / LaTeX / mã nguồn
    if (mime.startsWith("text/") || TEXT_EXTENSIONS.has(ext)) {
      const rawText = (await file.text()).slice(0, MAX_TEXT_CHARS);
      return {
        ok: true,
        item: {
          id,
          kind: "text",
          name: file.name,
          mimeType: "text/plain",
          sizeBytes: file.size,
          textContent: rawText,
        },
      };
    }

    return {
      ok: false,
      error: `Chưa hỗ trợ định dạng "${file.name}". Hãy gửi Ảnh (PNG/JPG/WebP), PDF, Word (.docx), Excel (.xlsx), CSV, TXT, LaTeX (.tex) hoặc tệp mã nguồn!`,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : `Không thể đọc tệp "${file.name}".`,
    };
  }
}
