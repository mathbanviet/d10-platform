import type { DriveResourceRef } from "./khtnDriveCatalog";

// ============================================================================
// GOOGLE DRIVE KNOWLEDGE INDEX — VAT_LI_THPT_SGK_SBT (LỚP 10–12, TỪ NĂM 2026)
// Thư mục gốc đã bật quyền anyoneWithLink (reader) — học sinh mở xem trực tiếp
// mà không tốn dung lượng repo GitHub hay băng thông Vercel.
// ============================================================================

export const PHYSICS_THPT_DRIVE_ROOT_FOLDER_ID =
  "1H5S7oHP8fvVHLpGiUIxzUNzGs85IQR9-";

export interface PhysicsThptGradeCatalog {
  grade: "10" | "11" | "12";
  folderId: string;
  editionYear: string;
  resources: DriveResourceRef[];
}

export const PHYSICS_THPT_DRIVE_CATALOG: Record<
  "10" | "11" | "12",
  PhysicsThptGradeCatalog
> = {
  "10": {
    grade: "10",
    folderId: "1sbbHRvbfId0NfikOOcmcSxNFGLIypVGr",
    editionYear: "Thống nhất từ năm 2026",
    resources: [
      {
        fileId: "1UPau8pQ2Y0rLE1IkTdnVbMNzka1uxL_h",
        title: "SGK Vật lí 10 (Bản thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "17.4 MB",
        audience: "student",
      },
      {
        fileId: "1vxCDn6ItfqPa-VuPm9eGJnROolEwOhY2",
        title: "SBT Vật lí 10 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "17.1 MB",
        audience: "student",
      },
      {
        fileId: "1C8JEeNILa30Vx-oKX0im0zgbzXjPqiO-",
        title: "SGV Vật lí 10 (Bản thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "16.9 MB",
        audience: "teacher",
      },
    ],
  },
  "11": {
    grade: "11",
    folderId: "1Nz_Tl9ujHLQZWgzu7GECZuafjxHMd5U-",
    editionYear: "Thống nhất từ năm 2026",
    resources: [
      {
        fileId: "1V1LiU6OI20LX2Pf1XCMJ3sVfqJH_8Rkg",
        title: "SGK Vật lí 11 (Bản thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "22.1 MB",
        audience: "student",
      },
      {
        fileId: "1Fsnbgs2XScI3A6nIrFkccVGZxnAkpisW",
        title: "SBT Vật lí 11 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "33.9 MB",
        audience: "student",
      },
      {
        fileId: "10melGEoZlxldDC-icqrQ6xNpPLulkGM6",
        title: "SGV Vật lí 11 (Bản thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "29.6 MB",
        audience: "teacher",
      },
    ],
  },
  "12": {
    grade: "12",
    folderId: "13jdfXHjXa0vGiWNJHU5KbObgTU2SQiTr",
    editionYear: "Thống nhất từ năm 2026",
    resources: [
      {
        fileId: "1hlG7gFVmSlcqNnJWCruhiGkziJ8NPYI4",
        title: "SGK Vật lí 12 (Bản thống nhất từ năm 2026)",
        kind: "sgk",
        sizeLabel: "21.0 MB",
        audience: "student",
      },
      {
        fileId: "1FPUFO6CBhL3BCc7aCSn3UGX9JayYnLK0",
        title: "SBT Vật lí 12 (Kết Nối Tri Thức)",
        kind: "sbt",
        sizeLabel: "42.6 MB",
        audience: "student",
      },
      {
        fileId: "1O-BAN1GD7fmoCwB-5sOfaznAy0HvuIbx",
        title: "SGV Vật lí 12 (Bản thống nhất từ năm 2026)",
        kind: "sgv",
        sizeLabel: "72.2 MB",
        audience: "teacher",
      },
    ],
  },
};
