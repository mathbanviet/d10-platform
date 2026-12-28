import type { Metadata } from "next";
import { SITE_BASE_URL } from "../../lib/quantumMesh";

export const metadata: Metadata = {
  title: "Schooli OS – Hệ Sinh Thái Học Tập, Game Giáo Dục & Tiện Ích Học Sinh | Điểm 10⁺ Online",
  description:
    "Trải nghiệm siêu ứng dụng Schooli OS trực tiếp trên trình duyệt và PWA: Máy tính huy-990 PRO, Giải SGK, Gia sư AI, D10 Game Center, WordDocs & ExcelSheets 365.",
  alternates: {
    canonical: `${SITE_BASE_URL}/schooli-os`,
  },
  openGraph: {
    title: "Schooli OS | Điểm 10⁺ Online",
    description:
      "Siêu ứng dụng học tập mô phỏng điện thoại cho học sinh, sinh viên trên nền tảng Điểm 10⁺ Online.",
    url: `${SITE_BASE_URL}/schooli-os`,
    type: "website",
  },
};

export default function SchooliOsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
