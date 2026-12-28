import type { Metadata } from "next";
import { SITE_BASE_URL } from "../../lib/quantumMesh";

export const metadata: Metadata = {
  title: "Gia Sư AI iChat – Hỏi Đáp Toán, Lý, Hóa Chuẩn SGK Kết Nối Tri Thức | Điểm 10⁺ Online",
  description:
    "Trợ lý học tập AI iChat giải thích từng bước bài tập Toán – Lý – Hóa – Sinh lớp 6 đến 12 chuẩn SGK Kết nối tri thức, kèm kiểm chứng công thức chính xác.",
  alternates: {
    canonical: `${SITE_BASE_URL}/ichat`,
  },
  openGraph: {
    title: "Gia Sư AI iChat | Điểm 10⁺ Online",
    description:
      "Hỏi đáp trực tiếp mọi bước giải bài tập SGK Kết nối tri thức cùng Gia sư AI iChat.",
    url: `${SITE_BASE_URL}/ichat`,
    type: "website",
  },
};

export default function IChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
