import type { Metadata } from "next";
import HuyPhotosopApp from "./HuyPhotosopApp";

export const metadata: Metadata = {
  title: "Photosop 26 pro — huy-Photosop (Đọc/Ghi .PSD, .AI, .PDF, .SVG) | Điểm 10⁺",
  description:
    "Photosop 26 pro (Photopro 100% tự viết, sạch 100% quảng cáo): tự đọc & ghi tệp .PSD nhiều lớp, mở .AI/.PDF/.SVG, Magic Wand, Layer Styles fx, Pen Vector Illustrator, AI tách nền 1 chạm và xuất .PSD/.PNG/.JPG/.SVG/.PDF.",
};

export default function DesignStudioPage() {
  return <HuyPhotosopApp />;
}
