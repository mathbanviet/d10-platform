import type { DriveResourceRef } from "./khtnDriveCatalog";

// ============================================================================
// GOOGLE DRIVE KNOWLEDGE INDEX — TIENG_ANH THCS (LỚP 6–9, GLOBAL SUCCESS KNTT)
// Nguyên tắc MMP 2.0: Chỉ lưu chỉ mục metadata + File ID chuẩn hóa (0 MB nặng
// trong repo GitHub), học sinh mở xem trực tiếp toàn bộ SGK, SBT và SGV.
// ============================================================================

export const ENGLISH_THCS_DRIVE_ROOT_FOLDER_ID =
  "1rlhdtl4drUbwOGmcugnjOOXUX6AxGPIn";

export interface EnglishThcsGradeCatalog {
  grade: "6" | "7" | "8" | "9";
  folderId: string;
  series: string;
  resources: DriveResourceRef[];
}

export const ENGLISH_THCS_DRIVE_CATALOG: Record<
  "6" | "7" | "8" | "9",
  EnglishThcsGradeCatalog
> = {
  "6": {
    grade: "6",
    folderId: "1WflbSjSqORRA7_2kF5_lVbOd30NX8JCz",
    series: "Global Success (Kết Nối Tri Thức)",
    resources: [
      {
        fileId: "1vzOvWFWzGNa8C6LaWcjnk5dtVY_KZgy4",
        title: "SGK Tiếng Anh 6 — Tập 1 (Global Success)",
        kind: "sgk",
        sizeLabel: "16.0 MB",
        audience: "student",
      },
      {
        fileId: "1NFTdEXORRWeXZ9ECjTM4Z75JOpOdszyt",
        title: "SGK Tiếng Anh 6 — Tập 2 (Global Success)",
        kind: "sgk",
        sizeLabel: "15.8 MB",
        audience: "student",
      },
      {
        fileId: "19X7t9gMtKJ6wQzWmYbdycM-d4o1LIeT2",
        title: "SBT Tiếng Anh 6 — Tập 1 (Global Success)",
        kind: "sbt",
        sizeLabel: "10.9 MB",
        audience: "student",
      },
      {
        fileId: "1mx-PlgBowIF3UwF2Bk8wy70yjfzVY-EC",
        title: "SBT Tiếng Anh 6 — Tập 2 (Global Success)",
        kind: "sbt",
        sizeLabel: "12.4 MB",
        audience: "student",
      },
      {
        fileId: "1Vlk4Qizw0ewkrOnYFsVhTtdua9WjPg5D",
        title: "SGV Tiếng Anh 6 (Global Success)",
        kind: "sgv",
        sizeLabel: "36.7 MB",
        audience: "teacher",
      },
    ],
  },
  "7": {
    grade: "7",
    folderId: "1up40kfNtFUK5sLeSGflekoAFsLjVOTBm",
    series: "Global Success (Kết Nối Tri Thức)",
    resources: [
      {
        fileId: "14UMHBOd6ZYobvoRe7cWe3IcFnfKOJRNb",
        title: "SGK Tiếng Anh 7 (Global Success)",
        kind: "sgk",
        sizeLabel: "32.5 MB",
        audience: "student",
      },
      {
        fileId: "1nuQEyZUUtM6brVQMY57x3HcGTmXV8i_j",
        title: "SBT Tiếng Anh 7 (Global Success)",
        kind: "sbt",
        sizeLabel: "34.5 MB",
        audience: "student",
      },
      {
        fileId: "1Cp6-As8v-1quhMRU0m4SGYufwtt7fsil",
        title: "SGV Tiếng Anh 7 (Global Success)",
        kind: "sgv",
        sizeLabel: "41.5 MB",
        audience: "teacher",
      },
    ],
  },
  "8": {
    grade: "8",
    folderId: "1_8IIUuPJEdswyocXaqDXkEIlJjgADmqA",
    series: "Global Success (Kết Nối Tri Thức)",
    resources: [
      {
        fileId: "16XhSRr0z68l-PL0y2XnMbXANlh_5_bCV",
        title: "SGK Tiếng Anh 8 (Global Success)",
        kind: "sgk",
        sizeLabel: "32.5 MB",
        audience: "student",
      },
      {
        fileId: "1bDLW_3n4OXHbp31P5NeNmjLhr_yoa3P5",
        title: "SBT Tiếng Anh 8 (Global Success)",
        kind: "sbt",
        sizeLabel: "20.2 MB",
        audience: "student",
      },
      {
        fileId: "1TjYEeWSb628ASd0sac05dIc7r8mFsYbx",
        title: "SGV Tiếng Anh 8 (Global Success)",
        kind: "sgv",
        sizeLabel: "66.8 MB",
        audience: "teacher",
      },
    ],
  },
  "9": {
    grade: "9",
    folderId: "10Tvkoz-mHKm7IWkwLv3Er6Q3ibWyq3NK",
    series: "Global Success (Kết Nối Tri Thức)",
    resources: [
      {
        fileId: "1lPonxj4SQFHbCtd74QtLOgklBbLqdsDC",
        title: "SGK Tiếng Anh 9 (Global Success)",
        kind: "sgk",
        sizeLabel: "58.1 MB",
        audience: "student",
      },
      {
        fileId: "1gZbwifq6Et-vl6RLGBrPa7twrDRvHCLa",
        title: "SBT Tiếng Anh 9 (Global Success)",
        kind: "sbt",
        sizeLabel: "27.7 MB",
        audience: "student",
      },
      {
        fileId: "16yiE9_pArjUDDmkvOAdn44YdxgGhZHZ7",
        title: "SGV Tiếng Anh 9 (Global Success)",
        kind: "sgv",
        sizeLabel: "152.5 MB",
        audience: "teacher",
      },
    ],
  },
};
