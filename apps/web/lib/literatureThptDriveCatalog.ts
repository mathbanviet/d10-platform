import type { DriveResourceRef } from "./khtnDriveCatalog";

// ============================================================================
// GOOGLE DRIVE KNOWLEDGE INDEX — NGU_VAN_THPT_SGK_SBT (LỚP 10–12, TỪ NĂM 2026)
// Thư mục gốc đã bật quyền anyoneWithLink (reader) — học sinh mở xem trực tiếp
// mà không tốn dung lượng repo GitHub hay băng thông Vercel.
// ============================================================================

export const LITERATURE_THPT_DRIVE_ROOT_FOLDER_ID =
  "1jkWUVXoEMzSauHvoGvcvrQ5ncB91-hmr";

export interface LiteratureThptGradeCatalog {
  grade: "10" | "11" | "12";
  folderId: string;
  editionYear: string;
  resources: DriveResourceRef[];
}

export const LITERATURE_THPT_DRIVE_CATALOG: Record<
  "10" | "11" | "12",
  LiteratureThptGradeCatalog
> = {
  "10": {
    grade: "10",
    folderId: "1N0zDV4Ob7DMQ1sLzLj-eHl4ia_D1pb09",
    editionYear: "Thống nhất từ năm 2026",
    resources: [
      {
        fileId: "1mZ4M1vjRDovTG_85NMK_hsQ_eV4uXyhL",
        title: "SGK Ngữ văn 10 — Tập 1 (Thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "23.5 MB",
        audience: "student",
      },
      {
        fileId: "1WDWBpYjUKOx2EnOA7DrlBSJNWK3IpPFK",
        title: "SGK Ngữ văn 10 — Tập 2 (Thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "14.7 MB",
        audience: "student",
      },
      {
        fileId: "1VF7DuNfjIlRvNySgp-4GbVE6yikVkEQF",
        title: "Sách Chuyên đề học tập Ngữ văn 10 (Từ năm 2026)",
        kind: "cd",
        sizeLabel: "23.4 MB",
        audience: "student",
      },
      {
        fileId: "1shQZC4BfWVjf9yhG5BoKBpc7I47Jd99Z",
        title: "SGV Ngữ văn 10 — Tập 1 (Thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "28.6 MB",
        audience: "teacher",
      },
      {
        fileId: "11CkJNDjbXPCOdPke2Uz2xH6xMNboqVbT",
        title: "SGV Ngữ văn 10 — Tập 2 (Thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "32.1 MB",
        audience: "teacher",
      },
      {
        fileId: "1TZ0pEyxHMKNUYtC5qvuxrAzcujKHKaBq",
        title: "SGV Chuyên đề Ngữ văn 10 (Thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "27.7 MB",
        audience: "teacher",
      },
    ],
  },
  "11": {
    grade: "11",
    folderId: "1xONBq_4oBn5dmnhWH6D4UN5ohzYnW9T6",
    editionYear: "Thống nhất từ năm 2026",
    resources: [
      {
        fileId: "1KtfBaIjUV75G9JsHNROi_F35eJGhMKk0",
        title: "SGK Ngữ văn 11 — Tập 1 (Thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "19.2 MB",
        audience: "student",
      },
      {
        fileId: "1h9ywQg-NKtyopiKVRlXF2CjMaGVXpE5d",
        title: "SGK Ngữ văn 11 — Tập 2 (Thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "19.3 MB",
        audience: "student",
      },
      {
        fileId: "1fZ-M3KbU3cyM47cBXEZkPi-EKp9baSoX",
        title: "Sách Chuyên đề học tập Ngữ văn 11 (Từ năm 2026)",
        kind: "cd",
        sizeLabel: "30.3 MB",
        audience: "student",
      },
      {
        fileId: "1qZWYh26eRkaXGLHm--EGIzfEdQ9ZijOi",
        title: "SGV Ngữ văn 11 — Tập 1 (Thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "19.6 MB",
        audience: "teacher",
      },
      {
        fileId: "1XbGSB8L48lXivbTTUs4GY6CH4x24RHmA",
        title: "SGV Ngữ văn 11 — Tập 2 (Thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "16.0 MB",
        audience: "teacher",
      },
      {
        fileId: "1hgErKZc7MP59szSytuNdjwX-ucR9TZR0",
        title: "SGV Chuyên đề Ngữ văn 11 (Thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "10.8 MB",
        audience: "teacher",
      },
    ],
  },
  "12": {
    grade: "12",
    folderId: "1GL375P8It8w0lpcUMVsgUDs7DPNzap7A",
    editionYear: "Thống nhất từ năm 2026",
    resources: [
      {
        fileId: "1-VfzTstn884HHohKcptNNnmYeEGPoi9Y",
        title: "SGK Ngữ văn 12 — Tập 1 (Thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "19.7 MB",
        audience: "student",
      },
      {
        fileId: "1n-L95r2gZ7tKG4g6_XORlgdNydhT0oNd",
        title: "SGK Ngữ văn 12 — Tập 2 (Thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "16.3 MB",
        audience: "student",
      },
      {
        fileId: "1bFya73if0Cwzp-F_y53CZ0E1-rUWc4r3",
        title: "Sách Chuyên đề học tập Ngữ văn 12 (Từ năm 2026)",
        kind: "cd",
        sizeLabel: "11.2 MB",
        audience: "student",
      },
      {
        fileId: "1bBoE8iF7QcUVmdwv3-ZdbcBrmKGxGCAk",
        title: "SGV Ngữ văn 12 — Tập 1 (Thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "19.9 MB",
        audience: "teacher",
      },
      {
        fileId: "1OMkLUlkv5iOWcgICkHTKMbNsHXubdsi8",
        title: "SGV Ngữ văn 12 — Tập 2 (Thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "15.3 MB",
        audience: "teacher",
      },
      {
        fileId: "1VCcyXEZkGHLvma7dOCuowBHgdpJZniic",
        title: "SGV Chuyên đề Ngữ văn 12 (Thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "9.7 MB",
        audience: "teacher",
      },
    ],
  },
};
