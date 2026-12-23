"use client";

import React from "react";

interface ExamDiagramProps {
  diagramId?: string;
  caption?: string;
  variant?: "prompt" | "solution";
}

/**
 * Thư viện hình vẽ hình học SVG vector chuẩn SGK Kết nối tri thức.
 * Sắc nét tuyệt đối trên mọi màn hình và khi xuất/in PDF 14pt.
 */
export default function ExamDiagram({
  diagramId,
  caption,
  variant = "prompt",
}: ExamDiagramProps) {
  if (!diagramId) return null;

  let svgContent: React.ReactNode = null;
  let defaultCaption = "";

  if (diagramId === "toan9-ck1-cau3") {
    defaultCaption =
      "Hình 1: Mô hình hóa bài toán cột đèn và bóng trên mặt đất bằng tam giác vuông ABC.";
    svgContent = (
      <svg
        viewBox="0 0 360 225"
        className="mx-auto w-full max-w-[340px] h-auto select-none"
        role="img"
        aria-label={caption ?? defaultCaption}
      >
        {/* Mặt trời góc trên trái */}
        <g transform="translate(88, 30)">
          <circle cx="0" cy="0" r="8" fill="#fef08a" stroke="#d97706" strokeWidth="1.5" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={Math.cos(rad) * 11}
                y1={Math.sin(rad) * 11}
                x2={Math.cos(rad) * 15}
                y2={Math.sin(rad) * 15}
                stroke="#d97706"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            );
          })}
        </g>

        {/* Đường mặt đất kéo dài */}
        <line x1="78" y1="186" x2="318" y2="186" stroke="#334155" strokeWidth="1.6" />

        {/* Cột đèn thẳng đứng AB */}
        <line x1="126" y1="46" x2="126" y2="186" stroke="#0f172a" strokeWidth="2.8" />

        {/* Tia nắng AC màu xanh dương */}
        <line x1="126" y1="46" x2="258" y2="186" stroke="#0072bc" strokeWidth="2.2" />

        {/* Ký hiệu góc vuông tại B */}
        <path
          d="M 126 172 L 140 172 L 140 186"
          fill="none"
          stroke="#0f172a"
          strokeWidth="1.5"
        />

        {/* Cung góc 55° tại C */}
        <path
          d="M 230 186 A 28 28 0 0 1 239 166"
          fill="none"
          stroke="#ea580c"
          strokeWidth="1.8"
        />

        {/* Các điểm đỉnh */}
        <circle cx="126" cy="46" r="2.6" fill="#0f172a" />
        <circle cx="126" cy="186" r="2.6" fill="#0f172a" />
        <circle cx="258" cy="186" r="2.6" fill="#0f172a" />

        {/* Nhãn đỉnh A, B, C */}
        <text x="122" y="36" fontSize="14" fontWeight="700" fill="#0f172a">
          A
        </text>
        <text x="121" y="206" fontSize="14" fontWeight="700" fill="#0f172a">
          B
        </text>
        <text x="255" y="206" fontSize="14" fontWeight="700" fill="#0f172a">
          C
        </text>

        {/* Nhãn kích thước và góc */}
        <text
          x="104"
          y="122"
          fontSize="14"
          fontStyle="italic"
          fontWeight="600"
          fill="#0f172a"
        >
          h
        </text>
        <text x="174" y="205" fontSize="13.5" fontWeight="600" fill="#0f172a">
          4,5 m
        </text>
        <text x="198" y="177" fontSize="13.5" fontWeight="700" fill="#ea580c">
          55°
        </text>
        <text
          x="198"
          y="112"
          fontSize="12.5"
          fontWeight="600"
          fill="#0072bc"
          transform="rotate(46.7, 198, 112)"
        >
          Tia nắng
        </text>

        {/* Chú thích bổ sung ở phần lời giải */}
        {variant === "solution" && (
          <g>
            <rect
              x="212"
              y="26"
              width="136"
              height="38"
              rx="6"
              fill="#f0f9ff"
              stroke="#7dd3fc"
              strokeWidth="1"
            />
            <text x="220" y="42" fontSize="11" fontWeight="700" fill="#004d95">
              ΔABC vuông tại B
            </text>
            <text x="220" y="57" fontSize="11" fontWeight="600" fill="#0369a1">
              h = BC·tan55° ≈ 6,4 m
            </text>
          </g>
        )}
      </svg>
    );
  } else if (diagramId === "toan9-ck1-cau4") {
    defaultCaption =
      "Hình 2: Sơ đồ khu vườn hình chữ nhật và bốn bồn hoa hình quạt tròn ở bốn góc.";
    svgContent = (
      <svg
        viewBox="0 0 380 205"
        className="mx-auto w-full max-w-[360px] h-auto select-none"
        role="img"
        aria-label={caption ?? defaultCaption}
      >
        {/* Thước đo chiều rộng x bên trái */}
        <line x1="68" y1="42" x2="68" y2="164" stroke="#0072bc" strokeWidth="1.5" />
        <line x1="63" y1="42" x2="73" y2="42" stroke="#0072bc" strokeWidth="1.5" />
        <line x1="63" y1="164" x2="73" y2="164" stroke="#0072bc" strokeWidth="1.5" />
        <text
          x="50"
          y="108"
          fontSize="14"
          fontStyle="italic"
          fontWeight="700"
          fill="#0072bc"
        >
          x
        </text>

        {/* Thước đo bán kính x/3 phía trên bên trái */}
        <line x1="88" y1="26" x2="134" y2="26" stroke="#0072bc" strokeWidth="1.5" />
        <line x1="88" y1="21" x2="88" y2="31" stroke="#0072bc" strokeWidth="1.5" />
        <line x1="134" y1="21" x2="134" y2="31" stroke="#0072bc" strokeWidth="1.5" />
        <text x="102" y="18" fontSize="13" fontWeight="700" fill="#0072bc">
          x/3
        </text>

        {/* Khu vườn hình chữ nhật */}
        <rect
          x="88"
          y="42"
          width="240"
          height="122"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="2"
        />

        {/* 4 bồn hoa hình quạt tròn góc 90° bán kính R = 46 */}
        {/* Góc trên trái */}
        <path
          d="M 88 42 L 134 42 A 46 46 0 0 1 88 88 Z"
          fill="#d5dde5"
          stroke="#0f172a"
          strokeWidth="1.6"
        />
        {/* Góc trên phải */}
        <path
          d="M 328 42 L 328 88 A 46 46 0 0 1 282 42 Z"
          fill="#d5dde5"
          stroke="#0f172a"
          strokeWidth="1.6"
        />
        {/* Góc dưới trái */}
        <path
          d="M 88 164 L 88 118 A 46 46 0 0 1 134 164 Z"
          fill="#d5dde5"
          stroke="#0f172a"
          strokeWidth="1.6"
        />
        {/* Góc dưới phải */}
        <path
          d="M 328 164 L 282 164 A 46 46 0 0 1 328 118 Z"
          fill="#d5dde5"
          stroke="#0f172a"
          strokeWidth="1.6"
        />

        {/* Chữ chính giữa */}
        <text
          x="208"
          y="108"
          textAnchor="middle"
          fontSize="14.5"
          fontWeight="700"
          fill="#0f172a"
        >
          Phần lát gạch
        </text>

        {/* Nhãn chiều dài x + 5 phía dưới */}
        <text
          x="208"
          y="188"
          textAnchor="middle"
          fontSize="14"
          fontStyle="italic"
          fontWeight="700"
          fill="#0f172a"
        >
          x + 5
        </text>

        {/* Ghi chú thêm ở phần lời giải */}
        {variant === "solution" && (
          <>
            <text x="95" y="66" fontSize="10.5" fontWeight="700" fill="#004d95">
              90°
            </text>
            <text x="299" y="66" fontSize="10.5" fontWeight="700" fill="#004d95">
              90°
            </text>
            <text x="95" y="154" fontSize="10.5" fontWeight="700" fill="#004d95">
              90°
            </text>
            <text x="299" y="154" fontSize="10.5" fontWeight="700" fill="#004d95">
              90°
            </text>
          </>
        )}
      </svg>
    );
  } else if (diagramId === "toan9-ck1-cau6") {
    defaultCaption = "Hình 3: Hình vẽ minh họa bài toán hình học Câu 6.";
    // Tọa độ chính xác theo hình học phẳng:
    // O = (255, 130), R = 76, A = (72, 130) => OA = 183
    // cos(a) = 76/183 = 0.4153, sin(a) = 0.9097
    // B = (223.4, 60.9), C = (223.4, 199.1), H = (223.4, 130)
    // Đường kính BD qua O => D = (286.6, 199.1) => CD nằm ngang, BC thẳng đứng => góc BCD = 90° chuẩn tuyệt đối!
    svgContent = (
      <svg
        viewBox="0 0 380 245"
        className="mx-auto w-full max-w-[360px] h-auto select-none"
        role="img"
        aria-label={caption ?? defaultCaption}
      >
        {/* Đường tròn (O; R) */}
        <circle
          cx="255"
          cy="130"
          r="76"
          fill="#ffffff"
          stroke="#0f172a"
          strokeWidth="1.8"
        />

        {/* Hai tiếp tuyến AB và AC */}
        <line x1="72" y1="130" x2="223.4" y2="60.9" stroke="#0f172a" strokeWidth="1.8" />
        <line x1="72" y1="130" x2="223.4" y2="199.1" stroke="#0f172a" strokeWidth="1.8" />

        {/* Đoạn OA */}
        <line x1="72" y1="130" x2="255" y2="130" stroke="#0f172a" strokeWidth="1.6" />

        {/* Dây cung BC màu xanh dương */}
        <line x1="223.4" y1="60.9" x2="223.4" y2="199.1" stroke="#0072bc" strokeWidth="2" />

        {/* Đường kính BD */}
        <line x1="223.4" y1="60.9" x2="286.6" y2="199.1" stroke="#0f172a" strokeWidth="1.8" />

        {/* Đoạn CD */}
        <line x1="223.4" y1="199.1" x2="286.6" y2="199.1" stroke="#0072bc" strokeWidth="1.8" />

        {/* Đoạn AD màu cam nổi bật */}
        <line x1="72" y1="130" x2="286.6" y2="199.1" stroke="#d97706" strokeWidth="1.9" />

        {/* Ký hiệu góc vuông tại H (OA ⊥ BC) */}
        <path
          d="M 212.4 130 L 212.4 119 L 223.4 119"
          fill="none"
          stroke="#0072bc"
          strokeWidth="1.4"
        />

        {/* Ký hiệu góc vuông tại C (∠BCD = 90°) */}
        <path
          d="M 223.4 188.1 L 234.4 188.1 L 234.4 199.1"
          fill="none"
          stroke="#0072bc"
          strokeWidth="1.4"
        />

        {/* Ký hiệu thêm ở phần lời giải: đoạn OC đứt nét chứng minh góc BCD = 90° */}
        {variant === "solution" && (
          <line
            x1="255"
            y1="130"
            x2="223.4"
            y2="199.1"
            stroke="#64748b"
            strokeWidth="1.3"
            strokeDasharray="4 3"
          />
        )}

        {/* Chấm các điểm A, B, C, D, O, H */}
        <circle cx="72" cy="130" r="3.2" fill="#0f172a" />
        <circle cx="223.4" cy="60.9" r="3.2" fill="#0f172a" />
        <circle cx="223.4" cy="199.1" r="3.2" fill="#0f172a" />
        <circle cx="286.6" cy="199.1" r="3.2" fill="#0f172a" />
        <circle cx="255" cy="130" r="3" fill="#0f172a" />
        <circle cx="223.4" cy="130" r="2.8" fill="#0072bc" />

        {/* Nhãn các đỉnh */}
        <text x="53" y="135" fontSize="14" fontWeight="700" fill="#0f172a">
          A
        </text>
        <text x="219" y="49" fontSize="14" fontWeight="700" fill="#0f172a">
          B
        </text>
        <text x="217" y="220" fontSize="14" fontWeight="700" fill="#0f172a">
          C
        </text>
        <text x="292" y="216" fontSize="14" fontWeight="700" fill="#0f172a">
          D
        </text>
        <text x="262" y="125" fontSize="14" fontWeight="700" fill="#0f172a">
          O
        </text>
        <text x="205" y="148" fontSize="13.5" fontWeight="700" fill="#0072bc">
          H
        </text>
      </svg>
    );
  }

  if (!svgContent) return null;

  return (
    <figure className="my-4 rounded-xl border border-slate-200/90 bg-white px-4 py-3.5 text-center shadow-2xs print:break-inside-avoid">
      {svgContent}
      <figcaption className="mt-2 text-xs italic text-slate-600">
        {caption ?? defaultCaption}
      </figcaption>
    </figure>
  );
}
