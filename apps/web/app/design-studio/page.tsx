import type { Metadata } from "next";
import HuyPhotosopApp from "./HuyPhotosopApp";

export const metadata: Metadata = {
  title: "huy-Photosop — Thiết Kế Ảnh & Vector Online | Điểm 10⁺ Online",
  description:
    "Trình thiết kế đồ họa Ảnh & Vector chuẩn Photoshop + Illustrator ngay trên trình duyệt: quản lý Layers, 3DLUTs, Swatches, Gradients, AI tách nền 1 chạm, mẫu bìa sách A4, xuất PNG/JPG/SVG/PDF và chế độ Pro mở trực tiếp .PSD/.AI.",
};

export default function DesignStudioPage() {
  return <HuyPhotosopApp />;
}
