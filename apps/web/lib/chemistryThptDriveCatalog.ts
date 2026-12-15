import type { DriveResourceRef } from "./khtnDriveCatalog";

// ============================================================================
// GOOGLE DRIVE KNOWLEDGE INDEX — HOA_HOC_THPT_SGK_SBT (LỚP 10–12, TỪ NĂM 2026)
// Thư mục gốc đã bật quyền anyoneWithLink (reader) — học sinh mở xem trực tiếp
// mà không tốn dung lượng repo GitHub hay băng thông Vercel.
// ============================================================================

export const CHEMISTRY_THPT_DRIVE_ROOT_FOLDER_ID =
  "1MPl-6svi3R1LB6fxEh3EKIMdp3sW8Xj1";

export interface ChemistryThptGradeCatalog {
  grade: "10" | "11" | "12";
  folderId: string;
  editionYear: string;
  resources: DriveResourceRef[];
}

export const CHEMISTRY_THPT_DRIVE_CATALOG: Record<
  "10" | "11" | "12",
  ChemistryThptGradeCatalog
> = {
  "10": {
    grade: "10",
    folderId: "1-7WvenVa4fKBE8kIZiQ1pnv3D9OcGDZT",
    editionYear: "Thống nhất từ năm 2026",
    resources: [
      {
        fileId: "1VdsQk6tGOslTcwRJosOavOJo79Z1YS3W",
        title: "SGK Hóa học 10 (Bản thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "22.3 MB",
        audience: "student",
      },
      {
        fileId: "1wB_CjuHd-iU8ESRbXRM2MeNOGeM2HdWk",
        title: "SBT Hóa học 10 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "20.2 MB",
        audience: "student",
      },
      {
        fileId: "1JAKn411oXvLCFZN0in9rzmzBq7BcP5iC",
        title: "SGV Hóa học 10 (Bản thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "27.2 MB",
        audience: "teacher",
      },
    ],
  },
  "11": {
    grade: "11",
    folderId: "1wCrIqyhr3MxjQoMgV6ieWnj6AhfrT_NA",
    editionYear: "Thống nhất từ năm 2026",
    resources: [
      {
        fileId: "1CxAmuMgtkZ7SlMkYP0IKOYl9M624PsCp",
        title: "SGK Hóa học 11 (Bản thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "19.0 MB",
        audience: "student",
      },
      {
        fileId: "1JKDq6OVwzCYaGSVSxM7NIDMOUW5OoYz1",
        title: "SBT Hóa học 11 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "6.1 MB",
        audience: "student",
      },
      {
        fileId: "1zmWkRyNYJcidzvn7-nokn27K6dltsD3x",
        title: "SGV Hóa học 11 (Bản thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "26.9 MB",
        audience: "teacher",
      },
    ],
  },
  "12": {
    grade: "12",
    folderId: "1b2x5tFUQ2OzMGiBodarJnrbXFMEkfcmo",
    editionYear: "Thống nhất từ năm 2026",
    resources: [
      {
        fileId: "1L-rW6sRl4RxqNLH9U-k9RiLT6l7RCdnN",
        title: "SGK Hóa học 12 (Bản thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "17.6 MB",
        audience: "student",
      },
      {
        fileId: "1IgIibQDS2Nmm4S5xpZ4aGIMEMMGonjWB",
        title: "SBT Hóa học 12 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "8.9 MB",
        audience: "student",
      },
      {
        fileId: "1p7ycQ3VIiA81GhSMel7-q2hyijjh-o5B",
        title: "SGV Hóa học 12 (Bản thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "38.9 MB",
        audience: "teacher",
      },
    ],
  },
};
