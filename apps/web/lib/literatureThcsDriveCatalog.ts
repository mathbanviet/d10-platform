import type { DriveResourceRef } from "./khtnDriveCatalog";

// ============================================================================
// GOOGLE DRIVE KNOWLEDGE INDEX — NGU_VAN_THCS_SGK_SBT (LỚP 6–9, THỐNG NHẤT)
// Thư mục gốc đã bật quyền anyoneWithLink (reader) — học sinh mở xem trực tiếp
// mà không tốn dung lượng repo GitHub hay băng thông Vercel.
// ============================================================================

export const LITERATURE_THCS_DRIVE_ROOT_FOLDER_ID =
  "14R-seFtUUCSf5iBbj8rVL0jEcvf-mT-9";

export interface LiteratureThcsGradeCatalog {
  grade: "6" | "7" | "8" | "9";
  folderId: string;
  editionYear: string;
  resources: DriveResourceRef[];
}

export const LITERATURE_THCS_DRIVE_CATALOG: Record<
  "6" | "7" | "8" | "9",
  LiteratureThcsGradeCatalog
> = {
  "6": {
    grade: "6",
    folderId: "1sBHPDjrh8IxKDmKYaw394bEJ_LwZX0t-",
    editionYear: "Bản thống nhất",
    resources: [
      {
        fileId: "1ZXfTtmLV7pomjWKKNDIowm1J9YkHxW1D",
        title: "SGK Ngữ văn 6 — Tập 1 (Bản thống nhất)",
        kind: "sgk",
        sizeLabel: "19.8 MB",
        audience: "student",
      },
      {
        fileId: "190GIxJJtWk_d7TXS5qhb5uhWxWrEf_ED",
        title: "SGK Ngữ văn 6 — Tập 2 (Bản thống nhất)",
        kind: "sgk",
        sizeLabel: "22.1 MB",
        audience: "student",
      },
      {
        fileId: "1twHn6H6fS9slngkgynCsIyh5RtB4gDah",
        title: "SGV Ngữ văn 6 — Tập 1 (Bản thống nhất)",
        kind: "sgv",
        sizeLabel: "26.7 MB",
        audience: "teacher",
      },
      {
        fileId: "1D0yxox2ksV_Sc0ouAXv6RIOfl4lWhCWP",
        title: "SGV Ngữ văn 6 — Tập 2 (Bản thống nhất)",
        kind: "sgv",
        sizeLabel: "23.4 MB",
        audience: "teacher",
      },
    ],
  },
  "7": {
    grade: "7",
    folderId: "1GiFKmkCre3oC2fHKLc1M0Cw6TLd8nT5e",
    editionYear: "Bản thống nhất",
    resources: [
      {
        fileId: "15DpaWjpxJowMRPWg7XCDT7xjLSu6bRHS",
        title: "SGK Ngữ văn 7 — Tập 1 (Bản thống nhất)",
        kind: "sgk",
        sizeLabel: "20.0 MB",
        audience: "student",
      },
      {
        fileId: "1lxVFa3xOR4__tte4ssjg2IlcULR46GIK",
        title: "SGK Ngữ văn 7 — Tập 2 (Bản thống nhất)",
        kind: "sgk",
        sizeLabel: "19.8 MB",
        audience: "student",
      },
      {
        fileId: "1lTPGrYIapqzEUi60T8CjaErNLkdWW1TL",
        title: "SGV Ngữ văn 7 — Tập 1 (Bản thống nhất)",
        kind: "sgv",
        sizeLabel: "28.6 MB",
        audience: "teacher",
      },
      {
        fileId: "1n36WzpvMC1jRvlTaIhJT8Kr81c-__hym",
        title: "SGV Ngữ văn 7 — Tập 2 (Bản thống nhất)",
        kind: "sgv",
        sizeLabel: "21.2 MB",
        audience: "teacher",
      },
    ],
  },
  "8": {
    grade: "8",
    folderId: "12w31dv-dlwWQhw8LMj2evB13up6yIu1W",
    editionYear: "Bản thống nhất",
    resources: [
      {
        fileId: "1K_mfvrJM-MwTo0I9bRJWuEY3w82nNXeN",
        title: "SGK Ngữ văn 8 — Tập 1 (Bản thống nhất)",
        kind: "sgk",
        sizeLabel: "19.8 MB",
        audience: "student",
      },
      {
        fileId: "1LixYgosu0frroVrKcZhs3lXpwM7w7xFh",
        title: "SGK Ngữ văn 8 — Tập 2 (Bản thống nhất)",
        kind: "sgk",
        sizeLabel: "25.0 MB",
        audience: "student",
      },
      {
        fileId: "1qF8esMOEYmGykMwz1gX4IKN9VaXBUbWa",
        title: "SGV Ngữ văn 8 — Tập 1 (Bản thống nhất)",
        kind: "sgv",
        sizeLabel: "29.0 MB",
        audience: "teacher",
      },
      {
        fileId: "1tNPnO0AJ-wGbopqqtmXmmoBEdCM-Yfgt",
        title: "SGV Ngữ văn 8 — Tập 2 (Bản thống nhất)",
        kind: "sgv",
        sizeLabel: "23.2 MB",
        audience: "teacher",
      },
    ],
  },
  "9": {
    grade: "9",
    folderId: "1q0hrWFqsHpoEU3CT2_-0fNCb7O26Pno1",
    editionYear: "Bản thống nhất",
    resources: [
      {
        fileId: "167J6cPIcmVAA5EpAiW8cJq0Ns3woiHE1",
        title: "SGK Ngữ văn 9 — Tập 1 (Bản thống nhất)",
        kind: "sgk",
        sizeLabel: "23.5 MB",
        audience: "student",
      },
      {
        fileId: "1Av0ENL-4JD_nucbJKyqUTHuBDZ_pgVMz",
        title: "SGK Ngữ văn 9 — Tập 2 (Bản thống nhất)",
        kind: "sgk",
        sizeLabel: "22.8 MB",
        audience: "student",
      },
      {
        fileId: "1JPsZ2l1Oh7atMORDkpXPmHoKAk5zPNzs",
        title: "SGV Ngữ văn 9 — Tập 1 (Bản thống nhất)",
        kind: "sgv",
        sizeLabel: "36.6 MB",
        audience: "teacher",
      },
      {
        fileId: "1qbU_JjetpKo-6eUgRAtmCa5AgVHbOq91",
        title: "SGV Ngữ văn 9 — Tập 2 (Bản thống nhất)",
        kind: "sgv",
        sizeLabel: "21.9 MB",
        audience: "teacher",
      },
    ],
  },
};
