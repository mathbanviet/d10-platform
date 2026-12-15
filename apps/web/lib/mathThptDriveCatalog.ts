import type { DriveResourceRef } from "./khtnDriveCatalog";

// ============================================================================
// GOOGLE DRIVE KNOWLEDGE INDEX — TOAN_THPT_SGK_SBT (LỚP 10–12, TỪ NĂM 2026)
// Thư mục gốc đã bật quyền anyoneWithLink (reader) — học sinh mở xem trực tiếp
// mà không tốn dung lượng repo GitHub hay băng thông Vercel.
// ============================================================================

export const MATH_THPT_DRIVE_ROOT_FOLDER_ID =
  "1cSJgPdoGYYnN0suGSvoWy0XR5AjYnJrm";

export interface MathThptGradeCatalog {
  grade: "10" | "11" | "12";
  folderId: string;
  editionYear: string;
  resources: DriveResourceRef[];
}

export const MATH_THPT_DRIVE_CATALOG: Record<
  "10" | "11" | "12",
  MathThptGradeCatalog
> = {
  "10": {
    grade: "10",
    folderId: "19jhzZFpl0lZGHhfm7j2n4Hkgs3446gCv",
    editionYear: "Từ năm 2026",
    resources: [
      {
        fileId: "1yeltOjDQVc0tb9ZFwmrM4t2Vmyz8nOkC",
        title: "SGK Toán 10 — Tập 1 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "14.4 MB",
        audience: "student",
      },
      {
        fileId: "1eh6GmbEB2ZP1fLSqZ1WBKBZtcCM-PCc0",
        title: "SGK Toán 10 — Tập 2 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "16.7 MB",
        audience: "student",
      },
      {
        fileId: "15fz51HMNb9kWNk4VTHS8chKHtmMVGboJ",
        title: "SBT Toán 10 — Tập 1 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "19.8 MB",
        audience: "student",
      },
      {
        fileId: "1viAUUJHYKFrcRyoB02s2lpduSCHVvYAs",
        title: "SBT Toán 10 — Tập 2 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "15.5 MB",
        audience: "student",
      },
      {
        fileId: "1paat4Zf2pTcQRzPfzkeuNS9e03v-NjMR",
        title: "SGV Toán 10 (Sách Giáo Viên)",
        kind: "sgv",
        sizeLabel: "46.3 MB",
        audience: "teacher",
      },
    ],
  },
  "11": {
    grade: "11",
    folderId: "1qfWF3DsSqRfRSXdUf1t4r1fXjSQ0iS-E",
    editionYear: "Từ năm 2026",
    resources: [
      {
        fileId: "1hzy8N8oArOieb9aj1oXIcLzOy3eimiSG",
        title: "SGK Toán 11 — Tập 1 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "22.8 MB",
        audience: "student",
      },
      {
        fileId: "1E1cl4B2b0kNcV96-i3lbUyo2InWiAYqq",
        title: "SGK Toán 11 — Tập 2 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "18.1 MB",
        audience: "student",
      },
      {
        fileId: "16XXYOn2UcJa2N6e1cyUthPa4gileqmKZ",
        title: "SBT Toán 11 — Tập 1 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "24.3 MB",
        audience: "student",
      },
      {
        fileId: "1Lq4L-ejRQhW2BtrxKSf9H_U6nHAZO1fA",
        title: "SBT Toán 11 — Tập 2 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "19.4 MB",
        audience: "student",
      },
      {
        fileId: "1xKKPcO0oCqeXK1N-CNPX60UWC0adcAj_",
        title: "SGV Toán 11 (Sách Giáo Viên)",
        kind: "sgv",
        sizeLabel: "15.9 MB",
        audience: "teacher",
      },
    ],
  },
  "12": {
    grade: "12",
    folderId: "1qk6f-DzuxXxjODLJLI_fCa_76wDDFwaI",
    editionYear: "Từ năm 2026",
    resources: [
      {
        fileId: "1UxdK8YRrAautQTPcRBFrCaw4TEnWJ5KG",
        title: "SGK Toán 12 — Tập 1 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "11.8 MB",
        audience: "student",
      },
      {
        fileId: "1qqfgWpAl99e7vt7NotH9nO_aclf6L2Fi",
        title: "SGK Toán 12 — Tập 2 (Bản từ năm 2026)",
        kind: "sgk",
        sizeLabel: "11.6 MB",
        audience: "student",
      },
      {
        fileId: "1MBA08xy1q9FxSScpfUj9HUWekn_0owio",
        title: "SBT Toán 12 — Tập 1 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "24.5 MB",
        audience: "student",
      },
      {
        fileId: "1H_GdwE6VkwdaOkAtrX5fYa9QQ50D936G",
        title: "SBT Toán 12 — Tập 2 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "22.6 MB",
        audience: "student",
      },
      {
        fileId: "1RWcCM0brwxTkWjVvh7AJRGiAZuOXcnsE",
        title: "SGV Toán 12 (Sách Giáo Viên)",
        kind: "sgv",
        sizeLabel: "35.9 MB",
        audience: "teacher",
      },
    ],
  },
};
