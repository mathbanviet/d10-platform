import type { Metadata } from "next";
import { SITE_BASE_URL } from "../../lib/quantumMesh";

export const metadata: Metadata = {
  title: "Máy Tính Khoa Học huy-990 PRO / 880BTG Plus Online (CAS, Đồ thị 2D/3D) | Điểm 10⁺ Online",
  description:
    "Máy tính khoa học trực tuyến huy-990 PRO & 880BTG Plus hỗ trợ 24+ chế độ Toán – Lý – Hóa – Sinh KNTT, giải phương trình, hệ phương trình, CAS đại số, tích phân, đồ thị 2D/3D và hình học Oxyz miễn phí.",
  alternates: {
    canonical: `${SITE_BASE_URL}/calculator`,
  },
  openGraph: {
    title: "Máy Tính Khoa Học huy-990 PRO Online | Điểm 10⁺ Online",
    description:
      "Bấm máy giải phương trình, hệ phương trình, ma trận, tích phân, đồ thị 2D/3D chuẩn SGK Kết nối tri thức ngay trên trình duyệt.",
    url: `${SITE_BASE_URL}/calculator`,
    type: "website",
  },
};

export default function CalculatorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
