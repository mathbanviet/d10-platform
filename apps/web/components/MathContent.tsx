import React from "react";
import { hienNoiDung } from "../lib/schooli/tich-hop";

interface MathContentProps {
  text: string;
  className?: string;
  as?: "span" | "div";
}

/**
 * Hiển thị văn bản có công thức LaTeX ($...$, $$...$$, \(...\), \[...\]) bằng KaTeX.
 * Gọi trực tiếp hienNoiDung() của @repo/schooli/tich-hop:
 * - Phần chữ được thoát HTML (chống XSS <script>).
 * - Phần toán vẽ bằng KaTeX (trust: false).
 * - Công thức sai cú pháp hiện nguyên văn trong khung đỏ nhạt (.loi-cong-thuc), không vỡ trang.
 */
export default function MathContent({
  text,
  className,
  as = "span",
}: MathContentProps) {
  const html = hienNoiDung(text ?? "");
  if (as === "div") {
    return (
      <div
        className={className}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }
  return (
    <span
      className={className}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
