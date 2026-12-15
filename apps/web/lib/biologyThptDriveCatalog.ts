import type { DriveResourceRef } from "./khtnDriveCatalog";

// ============================================================================
// GOOGLE DRIVE KNOWLEDGE INDEX — SINH_HOC_THPT_SGK_SBT (LỚP 10–12, TỪ NĂM 2026)
// Thư mục gốc đã bật quyền anyoneWithLink (reader) — học sinh mở xem trực tiếp
// mà không tốn dung lượng repo GitHub hay băng thông Vercel.
// ============================================================================

export const BIOLOGY_THPT_DRIVE_ROOT_FOLDER_ID =
  "1dpeK83NstTpSGpgny9pSRtF_d-SXRHy5";

export interface BiologyThptGradeCatalog {
  grade: "10" | "11" | "12";
  folderId: string;
  editionYear: string;
  resources: DriveResourceRef[];
}

export const BIOLOGY_THPT_DRIVE_CATALOG: Record<
  "10" | "11" | "12",
  BiologyThptGradeCatalog
> = {
  "10": {
    grade: "10",
    folderId: "1V6VuG_cKeGfzQCTAQqix_5NIHCX1MvpE",
    editionYear: "Thống nhất từ năm 2026",
    resources: [
      {
        fileId: "1-hxzfumsFJxkaGfY2iNogUptp8buZhWy",
        title: "SGK Sinh học 10 (Bản thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "31.6 MB",
        audience: "student",
      },
      {
        fileId: "1ERcA7x2BA6F-gCX4UHR_4UodGSzT-wMy",
        title: "Sách Chuyên đề học tập Sinh học 10 (Từ năm 2026)",
        kind: "cd",
        sizeLabel: "10.7 MB",
        audience: "student",
      },
      {
        fileId: "14EOOlAObTcrBStL1ISSsHL65TEpT9SPu",
        title: "SGV Sinh học 10 (Bản thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "27.8 MB",
        audience: "teacher",
      },
    ],
  },
  "11": {
    grade: "11",
    folderId: "17mmwlO0YfYB0I8SjLOSq8ZmgsAw6KUOt",
    editionYear: "Thống nhất từ năm 2026",
    resources: [
      {
        fileId: "1osLf6RD5yOsVWTDQTma6dITRtWkBpLUJ",
        title: "SGK Sinh học 11 (Bản thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "27.1 MB",
        audience: "student",
      },
      {
        fileId: "1K_rTTZmiRPcR7gd9dVbU9YLqCR4iyi9u",
        title: "Sách Chuyên đề học tập Sinh học 11 (Từ năm 2026)",
        kind: "cd",
        sizeLabel: "8.8 MB",
        audience: "student",
      },
      {
        fileId: "1zYsg1_72IkvJsdbjkVwtf4eUVEoyJBzp",
        title: "SGV Sinh học 11 (Bản thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "26.8 MB",
        audience: "teacher",
      },
    ],
  },
  "12": {
    grade: "12",
    folderId: "16cyuw5kW0r9rzyxrWoAXG0wJAkwjcAD3",
    editionYear: "Thống nhất từ năm 2026",
    resources: [
      {
        fileId: "1kM6xOxALf3hHo0lCZbQx_XHxjIwfEsqo",
        title: "SGK Sinh học 12 (Bản thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "29.7 MB",
        audience: "student",
      },
      {
        fileId: "171hLQQt81NnszDTCXROLhqisODuEvNBR",
        title: "Sách Chuyên đề học tập Sinh học 12 (Từ năm 2026)",
        kind: "cd",
        sizeLabel: "10.8 MB",
        audience: "student",
      },
      {
        fileId: "1iLqGTWenOFJ37Z3JLhfo-OBN5bFnjBNl",
        title: "SGV Sinh học 12 (Bản thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "60.0 MB",
        audience: "teacher",
      },
    ],
  },
};
