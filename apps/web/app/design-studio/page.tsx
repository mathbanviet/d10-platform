import type { Metadata } from "next";
import HuyPhotosopApp from "./HuyPhotosopApp";

export const metadata: Metadata = {
  title: "Photosop 26 pro & Design 26 Pro — huy-Photosop (0% Quảng cáo) | Điểm 10⁺",
  description:
    "Photosop 26 pro (Biên tập ảnh Raster chuẩn Photoshop CS6 & Photopea 100% tự viết, Layer Mask, Marching Ants, Clone Stamp, Histogram RGB, đọc/ghi .PSD/.AI/.PDF) kết hợp Design 26 Pro (Bố cục Vector, Bìa sách A4, Biểu đồ, AI tách nền).",
};

export default function DesignStudioPage() {
  return <HuyPhotosopApp />;
}
