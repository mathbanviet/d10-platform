import type { DriveResourceRef } from "./khtnDriveCatalog";

// ============================================================================
// GOOGLE DRIVE KNOWLEDGE INDEX — TOAN_THCS_SGK_SBT (LỚP 6–9, TỪ NĂM 2026)
// Thư mục gốc đã bật quyền anyoneWithLink (reader) — học sinh mở xem trực tiếp
// mà không tốn dung lượng repo GitHub hay băng thông Vercel.
// ============================================================================

export const MATH_THCS_DRIVE_ROOT_FOLDER_ID =
  "147JgJ4t756R_lEOVI9wYbCmY5ZFGxfVQ";

export interface MathThcsGradeCatalog {
  grade: "6" | "7" | "8" | "9";
  folderId: string;
  editionYear: string;
  resources: DriveResourceRef[];
}

export const MATH_THCS_DRIVE_CATALOG: Record<
  "6" | "7" | "8" | "9",
  MathThcsGradeCatalog
> = {
  "6": {
    grade: "6",
    folderId: "12iN2zJ_g1lTC-EDP6MT2HZO9WpKUI2my",
    editionYear: "Từ năm 2026",
    resources: [
      {
        fileId: "1G5YXvCS0TP7Q1xbUThSdL91vfF7WpaSw",
        title: "SGK Toán 6 — Tập 1 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "14.0 MB",
        audience: "student",
      },
      {
        fileId: "1pdTuBnPNGSRvWMOs5Ax1coKyVOwfkYRl",
        title: "SGK Toán 6 — Tập 2 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "12.6 MB",
        audience: "student",
      },
      {
        fileId: "19f0o8rOMHAR_67KcWqHQlB66aS43fQ8E",
        title: "SBT Toán 6 — Tập 1 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "18.3 MB",
        audience: "student",
      },
      {
        fileId: "1TswOBa3yBaxhOYhqlW3mA4WpidXR7Yko",
        title: "SBT Toán 6 — Tập 2 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "21.2 MB",
        audience: "student",
      },
      {
        fileId: "1hY3Q-dFlK583HAGCNDCVJolCxu9ewiNt",
        title: "SGV Toán 6 (Sách Giáo Viên)",
        kind: "sgv",
        sizeLabel: "40.4 MB",
        audience: "teacher",
      },
    ],
  },
  "7": {
    grade: "7",
    folderId: "1mNxOBaNV8bmnJLw_5PYDek6bYyf0_sdT",
    editionYear: "Từ năm 2026",
    resources: [
      {
        fileId: "1rkSHoblWiIRc_8IB61TLjCOFVrMZu3A5",
        title: "SGK Toán 7 — Tập 1 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "12.8 MB",
        audience: "student",
      },
      {
        fileId: "1qmaRegP5upbpOi2O7RgvTmuZ21nDBTnn",
        title: "SGK Toán 7 — Tập 2 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "13.3 MB",
        audience: "student",
      },
      {
        fileId: "1kRYEwxf9SD880bj0KcG3QAW5T8vGZm8z",
        title: "SBT Toán 7 — Tập 1 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "18.7 MB",
        audience: "student",
      },
      {
        fileId: "11KmRBQBsQ5zQwI8ONbQ4yMrqY1jiXbFf",
        title: "SBT Toán 7 — Tập 2 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "16.1 MB",
        audience: "student",
      },
      {
        fileId: "1I7OKnu76k3Ararhwp5293WZId_FGdCbi",
        title: "SGV Toán 7 (Sách Giáo Viên)",
        kind: "sgv",
        sizeLabel: "44.2 MB",
        audience: "teacher",
      },
    ],
  },
  "8": {
    grade: "8",
    folderId: "1C1NXmBiHNLeum2xJrHohnTT9Wgzir3nr",
    editionYear: "Từ năm 2026",
    resources: [
      {
        fileId: "1rt2ZV-nw5G-ipH84-49i2cfAspd8rrQ0",
        title: "SGK Toán 8 — Tập 1 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "13.3 MB",
        audience: "student",
      },
      {
        fileId: "1VyR6SRVU7uHkfw-2n5yQ4CEvnt1IVvnF",
        title: "SGK Toán 8 — Tập 2 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "17.2 MB",
        audience: "student",
      },
      {
        fileId: "1dYHmO9njfR25zVAh201i_prJGUQl7yBO",
        title: "SBT Toán 8 — Tập 1 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "12.4 MB",
        audience: "student",
      },
      {
        fileId: "10ZoTZ6EZA3_ato28-fvF08Vk2RFa9MuW",
        title: "SBT Toán 8 — Tập 2 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "18.2 MB",
        audience: "student",
      },
      {
        fileId: "1eXUFqxDKl2br4r7dHun4J9i5JR3fkx7x",
        title: "SGV Toán 8 (Sách Giáo Viên)",
        kind: "sgv",
        sizeLabel: "47.5 MB",
        audience: "teacher",
      },
    ],
  },
  "9": {
    grade: "9",
    folderId: "1rrqgNAg0LrVFkKuRKFQbpxo2jTahVd3N",
    editionYear: "Từ năm 2026",
    resources: [
      {
        fileId: "1tCaXWqDSM_B5hak9N31ShJNcVt3nyI-U",
        title: "SGK Toán 9 — Tập 1 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "13.2 MB",
        audience: "student",
      },
      {
        fileId: "1u1tx7z0QbuWZPfvQAYXbW9rjgVNrgCsL",
        title: "SGK Toán 9 — Tập 2 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "15.6 MB",
        audience: "student",
      },
      {
        fileId: "18WE67q2BEF0pTrGGX8DIXXk8Q31AikzC",
        title: "SBT Toán 9 — Tập 1 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "5.8 MB",
        audience: "student",
      },
      {
        fileId: "1WCZuKhzTc-gXK-ZOWb7QjlHONYy2ieGb",
        title: "SBT Toán 9 — Tập 2 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "5.7 MB",
        audience: "student",
      },
      {
        fileId: "1mmBDfbcUVMGokjwJu4IEIXSQ56d2BB-v",
        title: "SGV Toán 9 (Sách Giáo Viên)",
        kind: "sgv",
        sizeLabel: "47.3 MB",
        audience: "teacher",
      },
    ],
  },
};
