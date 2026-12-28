import type { Metadata } from "next";
import { SITE_BASE_URL } from "../../lib/quantumMesh";

export const metadata: Metadata = {
  title: "Phòng Luyện Đề Thi Trắc Nghiệm & Tự Luận Online (Lớp 6–12) | Điểm 10⁺ Online",
  description:
    "Luyện đề kiểm tra giữa kỳ, cuối kỳ, tuyển sinh lớp 10 và tốt nghiệp THPT chuẩn cấu trúc mới nhất. Chấm điểm tự động, xem lời giải chi tiết từng câu.",
  alternates: {
    canonical: `${SITE_BASE_URL}/practice`,
  },
  openGraph: {
    title: "Phòng Luyện Đề Thi Online | Điểm 10⁺ Online",
    description:
      "Kho đề thi kiểm tra học kỳ, thi vào 10 và THPT Quốc gia có đáp án và lời giải chi tiết.",
    url: `${SITE_BASE_URL}/practice`,
    type: "website",
  },
};

export default function PracticeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
