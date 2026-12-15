// ============================================================================
// GOOGLE DRIVE KNOWLEDGE INDEX — KHTN_SGK_SBT (LỚP 6–9, NĂM HỌC 2026–2027)
// Nguyên tắc MMP 2.0: Không tải PDF nặng (18–102MB) vào GitHub; chỉ lưu
// metadata + File ID chuẩn hóa để nhúng xem trước & đồng bộ với Lưới Tri Thức.
// ============================================================================

export interface DriveResourceRef {
  fileId: string;
  title: string;
  kind: "sgk" | "sbt" | "cd" | "ppct" | "sgv";
  sizeLabel: string;
  audience: "student" | "teacher";
}

export interface KhtnGradeCatalog {
  grade: "6" | "7" | "8" | "9";
  folderId: string;
  schoolYear: string;
  chapters: string[];
  resources: DriveResourceRef[];
}

export const KHTN_DRIVE_ROOT_FOLDER_ID = "12AysspMGe99VZHY4EaelXg3K6BY64Z64";

export function buildDriveViewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/view`;
}

export function buildDrivePreviewUrl(fileId: string): string {
  return `https://drive.google.com/file/d/${fileId}/preview`;
}

export const KHTN_DRIVE_CATALOG: Record<"6" | "7" | "8" | "9", KhtnGradeCatalog> = {
  "6": {
    grade: "6",
    folderId: "1PBILuZkxKpnGlcuJk-bkc2HE6adyIF1e",
    schoolYear: "2026–2027",
    chapters: [
      "Chương I: Mở đầu về KHTN (An toàn phòng thực hành, Kính hiển vi, Đo chiều dài – khối lượng – thời gian – nhiệt độ)",
      "Chương II: Chất quanh ta (Sự đa dạng của chất, Sự chuyển thể, Oxygen – Không khí)",
      "Chương V–VII: Tế bào, Từ tế bào đến cơ thể & Đa dạng thế giới sống (Khóa lưỡng phân, Vi khuẩn, Virus)",
      "Chương VIII–IX: Lực trong đời sống (Biểu diễn lực, Lò xo, Trọng lượng, Lực ma sát) & Năng lượng",
    ],
    resources: [
      {
        fileId: "1o1BuHjB6BlqrDDBBB4kgJ2Pa_lYk407F",
        title: "SGK Khoa học tự nhiên 6 (Bản thống nhất)",
        kind: "sgk",
        sizeLabel: "25.0 MB",
        audience: "student",
      },
      {
        fileId: "1lBd-YU1JYaJFS-9tRtXvD2PYf701Ra4k",
        title: "SBT Khoa học tự nhiên 6 (KNTT)",
        kind: "sbt",
        sizeLabel: "18.4 MB",
        audience: "student",
      },
      {
        fileId: "1jGfX4OuDOMMLj6C2MP7ASOm5LNGA8zqA",
        title: "Phân phối chương trình KHTN 6 (NH 2026–2027)",
        kind: "ppct",
        sizeLabel: "52.4 KB",
        audience: "teacher",
      },
      {
        fileId: "1OsfQUmxpGpm8fnCRmqz2fbmI8wkqsOv4",
        title: "SGV Khoa học tự nhiên 6 (Nội bộ giáo viên)",
        kind: "sgv",
        sizeLabel: "47.6 MB",
        audience: "teacher",
      },
    ],
  },
  "7": {
    grade: "7",
    folderId: "1re50e6ibs1jySrQWA5omrcpi3iRcXyJf",
    schoolYear: "2026–2027",
    chapters: [
      "Chương I: Nguyên tử, Nguyên tố hóa học, Sơ lược Bảng tuần hoàn & Phân tử – Đơn chất – Hợp chất",
      "Chương III–IV: Tốc độ chuyển động, Đồ thị quãng đường – thời gian & Sóng âm, Phản xạ âm",
      "Chương VII: Trao đổi chất và chuyển hóa năng lượng ở sinh vật (Quang hợp, Hô hấp tế bào, Trao đổi nước)",
      "Chương VIII–X: Cảm ứng, Sinh trưởng – Phát triển & Sinh sản ở sinh vật",
    ],
    resources: [
      {
        fileId: "1cd9JcW01b2yaa8_QpiAomfarborQp6zG",
        title: "SGK Khoa học tự nhiên 7 (Bản thống nhất)",
        kind: "sgk",
        sizeLabel: "22.5 MB",
        audience: "student",
      },
      {
        fileId: "1gKRuWP5Z92jekYHYBX0ade4Xor2YlwoH",
        title: "SBT Khoa học tự nhiên 7 (KNTT)",
        kind: "sbt",
        sizeLabel: "24.0 MB",
        audience: "student",
      },
      {
        fileId: "1T_a7IEoMalZ0GTKYyMQaPx5YXbUidtLh",
        title: "Phân phối chương trình KHTN 7 (NH 2026–2027)",
        kind: "ppct",
        sizeLabel: "41.6 KB",
        audience: "teacher",
      },
      {
        fileId: "1kF-X6TMCUxB_cUwGUDPM7HcRmnAZrcNj",
        title: "SGV Khoa học tự nhiên 7 (Nội bộ giáo viên)",
        kind: "sgv",
        sizeLabel: "27.7 MB",
        audience: "teacher",
      },
    ],
  },
  "8": {
    grade: "8",
    folderId: "1KWC_V_g19Nb4mWUn_xWUnEYEq5zCjit6",
    schoolYear: "2026–2027",
    chapters: [
      "Chương I: Phản ứng hóa học, Mol và tỉ khối khí, Nồng độ dung dịch (C%, C_M), Định luật bảo toàn khối lượng & Tốc độ phản ứng",
      "Chương II: Acid, Base – Thang pH, Oxide, Muối & Phân bón hóa học",
      "Chương III–IV: Khối lượng riêng, Áp suất, Lực đẩy Archimedes, Moment lực & Đòn bẩy",
      "Chương V–VII: Dòng điện, Cường độ & Hiệu điện thế, Nhiệt năng – Truyền nhiệt & Hệ vận động – Tuần hoàn ở người",
    ],
    resources: [
      {
        fileId: "1Ph5dMsgxGf1QFrc6Njm0YyaKm6sdYXiG",
        title: "SGK Khoa học tự nhiên 8 (Bản thống nhất)",
        kind: "sgk",
        sizeLabel: "29.3 MB",
        audience: "student",
      },
      {
        fileId: "1WkT-CAhYcs2DvD52Oc35rRtT9GC8F-XI",
        title: "SBT Khoa học tự nhiên 8 (KNTT)",
        kind: "sbt",
        sizeLabel: "36.1 MB",
        audience: "student",
      },
      {
        fileId: "1G8YLgqgKd1bduIULW5ynR8lDHuldct3Z",
        title: "Phân phối chương trình KHTN 8 (NH 2026–2027)",
        kind: "ppct",
        sizeLabel: "54.6 KB",
        audience: "teacher",
      },
      {
        fileId: "17CMD7UJbzUxIwSYOrzs3ZTlNRqBOCIQQ",
        title: "SGV Khoa học tự nhiên 8 (Nội bộ giáo viên)",
        kind: "sgv",
        sizeLabel: "51.3 MB",
        audience: "teacher",
      },
    ],
  },
  "9": {
    grade: "9",
    folderId: "1x9gn0A6XHbXdFvJjhi_iFfusWRvgeW5k",
    schoolYear: "2026–2027",
    chapters: [
      "Chương III–IV (Vật lí): Điện trở & Định luật Ohm, Đoạn mạch nối tiếp – song song, Công suất điện, Cảm ứng điện từ & Dòng điện xoay chiều",
      "Chương VI (Hóa học): Tính chất chung của kim loại, Dãy hoạt động hóa học, Tách kim loại – Hợp kim & Phi kim",
      "Chủ đề STEM: Tạo đèn ngủ bằng pin điện hóa",
      "Chương XII–XIV (Sinh học): Nguyên phân – Giảm phân, NST giới tính, Di truyền liên kết, Đột biến NST, Công nghệ di truyền & Tiến hóa",
    ],
    resources: [
      {
        fileId: "1k-cJJi7ytNtzFovxZt-Kau6rqAjUF9CQ",
        title: "SGK Khoa học tự nhiên 9 (Bản thống nhất)",
        kind: "sgk",
        sizeLabel: "29.0 MB",
        audience: "student",
      },
      {
        fileId: "1M2dxyL7cseJSTiZxNN_8Tp3jNhfoLqix",
        title: "SBT Khoa học tự nhiên 9 (KNTT)",
        kind: "sbt",
        sizeLabel: "102.5 MB",
        audience: "student",
      },
      {
        fileId: "1eqryg_JcyMECdQc-GnC4RQrIcSzXWMlA",
        title: "Phân phối chương trình KHTN 9 HK2 (NH 2026–2027)",
        kind: "ppct",
        sizeLabel: "51.7 KB",
        audience: "teacher",
      },
      {
        fileId: "1GlHE5Evy1HN1hFBrVC7BX-oCyX_OOhqr",
        title: "SGV Khoa học tự nhiên 9 (Nội bộ giáo viên)",
        kind: "sgv",
        sizeLabel: "56.9 MB",
        audience: "teacher",
      },
    ],
  },
};
