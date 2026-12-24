import React from "react";

export interface SgkDiagramBoxProps {
  diagramId?: string;
  caption?: string;
  variant?: "theory" | "prompt" | "solution";
}

function renderDiagramSvg(id: string): React.ReactNode | null {
  switch (id) {
    /* =====================================================================
       CHƯƠNG 4 — BÀI 11: TỈ SỐ LƯỢNG GIÁC CỦA GÓC NHỌN
    ===================================================================== */
    case "ch4-b11-tslg-dinh-nghia":
      return (
        <svg
          viewBox="0 0 380 230"
          className="w-full max-w-[380px] h-auto mx-auto"
          role="img"
          aria-label="Tam giác vuông ABC minh họa cạnh đối, cạnh kề, cạnh huyền của góc nhọn alpha"
        >
          {/* Đổ nền nhạt tam giác */}
          <polygon
            points="70,185 300,185 70,45"
            fill="#f0f9ff"
            stroke="none"
          />
          {/* Ký hiệu góc vuông tại A(70,185) */}
          <polyline
            points="70,167 88,167 88,185"
            fill="none"
            stroke="#334155"
            strokeWidth="1.8"
          />
          {/* Cung góc nhọn alpha tại B(300,185) */}
          <path
            d="M 262,185 A 38,38 0 0,1 267.5,165.2"
            fill="none"
            stroke="#0284c7"
            strokeWidth="2.2"
          />
          <text
            x="245"
            y="177"
            fontSize="15"
            fontWeight="700"
            fontStyle="italic"
            fill="#0284c7"
          >
            α
          </text>

          {/* 3 cạnh tô màu phân biệt */}
          {/* Cạnh đối AC */}
          <line
            x1="70"
            y1="45"
            x2="70"
            y2="185"
            stroke="#dc2626"
            strokeWidth="3"
          />
          {/* Cạnh kề AB */}
          <line
            x1="70"
            y1="185"
            x2="300"
            y2="185"
            stroke="#004d95"
            strokeWidth="3"
          />
          {/* Cạnh huyền BC */}
          <line
            x1="70"
            y1="45"
            x2="300"
            y2="185"
            stroke="#059669"
            strokeWidth="3"
          />

          {/* Các đỉnh */}
          <circle cx="70" cy="185" r="3.5" fill="#0f172a" />
          <circle cx="300" cy="185" r="3.5" fill="#0f172a" />
          <circle cx="70" cy="45" r="3.5" fill="#0f172a" />

          <text x="52" y="198" fontSize="15" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="308" y="198" fontSize="15" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="56" y="38" fontSize="15" fontWeight="800" fill="#0f172a">
            C
          </text>

          {/* Nhãn tên cạnh */}
          <text
            x="60"
            y="115"
            fontSize="13"
            fontWeight="700"
            fill="#dc2626"
            textAnchor="end"
          >
            Cạnh đối
          </text>
          <text
            x="185"
            y="208"
            fontSize="13"
            fontWeight="700"
            fill="#004d95"
            textAnchor="middle"
          >
            Cạnh kề
          </text>
          <text
            x="208"
            y="102"
            fontSize="13"
            fontWeight="700"
            fill="#059669"
            transform="rotate(31.3 208 102)"
            textAnchor="middle"
          >
            Cạnh huyền
          </text>
        </svg>
      );

    case "ch4-b11-hai-goc-phu-nhau":
      return (
        <svg
          viewBox="0 0 440 190"
          className="w-full max-w-[440px] h-auto mx-auto"
          role="img"
          aria-label="Hai tam giác vuông đặc biệt 45-45-90 và 30-60-90"
        >
          {/* Hình trái: Tam giác vuông cân 45° - 45° */}
          <g transform="translate(20, 15)">
            <polygon
              points="30,140 150,140 30,20"
              fill="#fef3c7"
              fillOpacity="0.45"
              stroke="#0f172a"
              strokeWidth="2.2"
            />
            <polyline
              points="30,126 44,126 44,140"
              fill="none"
              stroke="#334155"
              strokeWidth="1.6"
            />
            <path
              d="M 122,140 A 28,28 0 0,1 130.2,120.2"
              fill="none"
              stroke="#d97706"
              strokeWidth="2"
            />
            <text x="96" y="132" fontSize="12" fontWeight="700" fill="#b45309">
              45°
            </text>
            <path
              d="M 30,48 A 28,28 0 0,0 49.8,39.8"
              fill="none"
              stroke="#d97706"
              strokeWidth="2"
            />
            <text x="36" y="64" fontSize="12" fontWeight="700" fill="#b45309">
              45°
            </text>
            <text x="16" y="85" fontSize="13" fontWeight="700" fill="#0f172a">
              1
            </text>
            <text x="88" y="158" fontSize="13" fontWeight="700" fill="#0f172a">
              1
            </text>
            <text x="102" y="72" fontSize="13" fontWeight="800" fill="#059669">
              √2
            </text>
            <text
              x="90"
              y="174"
              fontSize="11.5"
              fontWeight="700"
              fill="#475569"
              textAnchor="middle"
            >
              Tam giác vuông cân (45°)
            </text>
          </g>

          {/* Hình phải: Tam giác nửa đều 30° - 60° */}
          <g transform="translate(225, 15)">
            <polygon
              points="35,140 190,140 35,50.5"
              fill="#e0f2fe"
              fillOpacity="0.55"
              stroke="#0f172a"
              strokeWidth="2.2"
            />
            <polyline
              points="35,126 49,126 49,140"
              fill="none"
              stroke="#334155"
              strokeWidth="1.6"
            />
            <path
              d="M 158,140 A 32,32 0 0,1 162.3,124"
              fill="none"
              stroke="#0284c7"
              strokeWidth="2"
            />
            <text x="131" y="133" fontSize="12" fontWeight="700" fill="#0369a1">
              30°
            </text>
            <path
              d="M 35,76 A 25.5,25.5 0 0,0 57.1,63.3"
              fill="none"
              stroke="#dc2626"
              strokeWidth="2"
            />
            <text x="45" y="90" fontSize="12" fontWeight="700" fill="#dc2626">
              60°
            </text>
            <text x="20" y="100" fontSize="13" fontWeight="700" fill="#0f172a">
              1
            </text>
            <text
              x="110"
              y="158"
              fontSize="13"
              fontWeight="700"
              fill="#004d95"
              textAnchor="middle"
            >
              √3
            </text>
            <text x="122" y="88" fontSize="13" fontWeight="800" fill="#059669">
              2
            </text>
            <text
              x="112"
              y="174"
              fontSize="11.5"
              fontWeight="700"
              fill="#475569"
              textAnchor="middle"
            >
              Tam giác vuông 30° – 60°
            </text>
          </g>
        </svg>
      );

    case "ch4-b11-4-1-sol":
      return (
        <svg
          viewBox="0 0 460 215"
          className="w-full max-w-[460px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.1 câu a và câu b: Tam giác ABC vuông tại A"
        >
          {/* Câu a: AB = 8, AC = 15, BC = 17 */}
          <g transform="translate(15, 10)">
            <polygon
              points="45,165 185,165 45,35"
              fill="#f8fafc"
              stroke="#0f172a"
              strokeWidth="2.2"
            />
            <polyline
              points="45,151 59,151 59,165"
              fill="none"
              stroke="#334155"
              strokeWidth="1.6"
            />
            {/* Cạnh AC tính được bằng Pythagore */}
            <line
              x1="45"
              y1="35"
              x2="45"
              y2="165"
              stroke="#059669"
              strokeWidth="2.8"
            />
            <text x="28" y="176" fontSize="14" fontWeight="800" fill="#0f172a">
              A
            </text>
            <text x="192" y="176" fontSize="14" fontWeight="800" fill="#0f172a">
              B
            </text>
            <text x="34" y="28" fontSize="14" fontWeight="800" fill="#0f172a">
              C
            </text>
            <text
              x="115"
              y="182"
              fontSize="12.5"
              fontWeight="700"
              fill="#0f172a"
              textAnchor="middle"
            >
              8 cm
            </text>
            <text
              x="130"
              y="92"
              fontSize="12.5"
              fontWeight="700"
              fill="#004d95"
            >
              17 cm
            </text>
            <text
              x="38"
              y="104"
              fontSize="12.5"
              fontWeight="800"
              fill="#059669"
              textAnchor="end"
            >
              15 cm
            </text>
            <text
              x="115"
              y="200"
              fontSize="12"
              fontWeight="700"
              fill="#475569"
              textAnchor="middle"
            >
              Hình câu a)
            </text>
          </g>

          {/* Câu b: AB = 1,2, AC = 0,9, BC = 1,5 */}
          <g transform="translate(245, 10)">
            <polygon
              points="45,165 185,165 45,60"
              fill="#f8fafc"
              stroke="#0f172a"
              strokeWidth="2.2"
            />
            <polyline
              points="45,151 59,151 59,165"
              fill="none"
              stroke="#334155"
              strokeWidth="1.6"
            />
            {/* Cạnh huyền BC tính được bằng Pythagore */}
            <line
              x1="45"
              y1="60"
              x2="185"
              y2="165"
              stroke="#059669"
              strokeWidth="2.8"
            />
            <text x="28" y="176" fontSize="14" fontWeight="800" fill="#0f172a">
              A
            </text>
            <text x="192" y="176" fontSize="14" fontWeight="800" fill="#0f172a">
              B
            </text>
            <text x="34" y="52" fontSize="14" fontWeight="800" fill="#0f172a">
              C
            </text>
            <text
              x="115"
              y="182"
              fontSize="12.5"
              fontWeight="700"
              fill="#0f172a"
              textAnchor="middle"
            >
              1,2 cm
            </text>
            <text
              x="38"
              y="116"
              fontSize="12.5"
              fontWeight="700"
              fill="#004d95"
              textAnchor="end"
            >
              0,9 cm
            </text>
            <text
              x="128"
              y="102"
              fontSize="12.5"
              fontWeight="800"
              fill="#059669"
            >
              1,5 cm
            </text>
            <text
              x="115"
              y="200"
              fontSize="12"
              fontWeight="700"
              fill="#475569"
              textAnchor="middle"
            >
              Hình câu b)
            </text>
          </g>
        </svg>
      );

    case "ch4-b11-4-2-sol":
      return (
        <svg
          viewBox="0 0 320 215"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.2: Tam giác vuông có góc 60 độ và cạnh kề 3 cm"
        >
          <polygon
            points="95,175 215,175 95,35"
            fill="#f0f9ff"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          <polyline
            points="95,160 110,160 110,175"
            fill="none"
            stroke="#334155"
            strokeWidth="1.6"
          />
          {/* Cạnh đối cần tìm tô xanh lá */}
          <line
            x1="95"
            y1="35"
            x2="95"
            y2="175"
            stroke="#059669"
            strokeWidth="3"
          />
          {/* Cung góc 60° tại B(215,175) */}
          <path
            d="M 185,175 A 30,30 0 0,1 195.5,152.2"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2"
          />
          <text x="163" y="166" fontSize="13" fontWeight="700" fill="#dc2626">
            60°
          </text>
          <text x="78" y="187" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="223" y="187" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="84" y="28" fontSize="14" fontWeight="800" fill="#0f172a">
            C
          </text>
          <text
            x="155"
            y="196"
            fontSize="13"
            fontWeight="700"
            fill="#004d95"
            textAnchor="middle"
          >
            3 cm (cạnh kề)
          </text>
          <text
            x="86"
            y="108"
            fontSize="13"
            fontWeight="800"
            fill="#059669"
            textAnchor="end"
          >
            a = 3√3 cm
          </text>
        </svg>
      );

    case "ch4-b11-4-3-sol":
      return (
        <svg
          viewBox="0 0 360 200"
          className="w-full max-w-[360px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.3: Tam giác vuông có góc 30 độ và cạnh đối 5 cm"
        >
          <polygon
            points="70,165 290,165 70,55"
            fill="#f0f9ff"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          <polyline
            points="70,150 85,150 85,165"
            fill="none"
            stroke="#334155"
            strokeWidth="1.6"
          />
          {/* Cạnh huyền cần tìm tô xanh lá */}
          <line
            x1="70"
            y1="55"
            x2="290"
            y2="165"
            stroke="#059669"
            strokeWidth="3"
          />
          {/* Cung góc 30° tại B(290,165) */}
          <path
            d="M 248,165 A 42,42 0 0,1 252.5,146.2"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2"
          />
          <text x="220" y="158" fontSize="13" fontWeight="700" fill="#dc2626">
            30°
          </text>
          <text x="53" y="177" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="298" y="177" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="58" y="48" fontSize="14" fontWeight="800" fill="#0f172a">
            C
          </text>
          <text
            x="62"
            y="115"
            fontSize="13"
            fontWeight="700"
            fill="#004d95"
            textAnchor="end"
          >
            5 cm
          </text>
          <text
            x="198"
            y="98"
            fontSize="13.5"
            fontWeight="800"
            fill="#059669"
          >
            c = 10 cm
          </text>
        </svg>
      );

    case "ch4-b11-4-4-sol":
      return (
        <svg
          viewBox="0 0 360 205"
          className="w-full max-w-[360px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.4: Hình chữ nhật ABCD chiều dài 3, chiều rộng căn 3"
        >
          {/* Hình chữ nhật ABCD: A(75,45), B(285,45), C(285,166), D(75,166) */}
          <rect
            x="75"
            y="45"
            width="210"
            height="121"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          {/* Tam giác vuông ABD tô nhạt */}
          <polygon
            points="75,45 285,45 75,166"
            fill="#e0f2fe"
            fillOpacity="0.65"
          />
          {/* Đường chéo BD */}
          <line
            x1="285"
            y1="45"
            x2="75"
            y2="166"
            stroke="#059669"
            strokeWidth="2.6"
          />
          {/* Góc vuông tại A */}
          <polyline
            points="75,60 90,60 90,45"
            fill="none"
            stroke="#334155"
            strokeWidth="1.6"
          />
          {/* Cung góc alpha tại D(75,166) giữa DA (lên trên) và DB */}
          <path
            d="M 75,134 A 32,32 0 0,1 102.7,150"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.2"
          />
          <text x="90" y="132" fontSize="13.5" fontWeight="800" fill="#dc2626">
            α = 60°
          </text>

          {/* Đỉnh */}
          <text x="58" y="42" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="292" y="42" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="292" y="178" fontSize="14" fontWeight="800" fill="#0f172a">
            C
          </text>
          <text x="58" y="178" fontSize="14" fontWeight="800" fill="#0f172a">
            D
          </text>

          {/* Số đo cạnh */}
          <text
            x="180"
            y="36"
            fontSize="13.5"
            fontWeight="700"
            fill="#004d95"
            textAnchor="middle"
          >
            3
          </text>
          <text
            x="64"
            y="110"
            fontSize="13.5"
            fontWeight="700"
            fill="#004d95"
            textAnchor="end"
          >
            √3
          </text>
        </svg>
      );

    default:
      return null;
  }
}

export default function SgkDiagramBox({
  diagramId,
  caption,
  variant = "prompt",
}: SgkDiagramBoxProps) {
  if (!diagramId) return null;
  const svg = renderDiagramSvg(diagramId);
  if (!svg) return null;

  const badgeText =
    variant === "theory"
      ? "Hình minh họa lý thuyết"
      : variant === "solution"
        ? "Hình vẽ minh họa lời giải"
        : "Hình vẽ đề bài";

  const borderClass =
    variant === "solution"
      ? "border-emerald-200/90 bg-white"
      : variant === "theory"
        ? "border-sky-200/90 bg-white"
        : "border-slate-200 bg-slate-50/40";

  return (
    <figure
      className={`my-3 rounded-xl border ${borderClass} p-3 sm:p-4 text-center shadow-2xs`}
    >
      <div className="mb-2 flex items-center justify-center">
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
          {badgeText}
        </span>
      </div>
      <div className="overflow-x-auto">{svg}</div>
      {caption && (
        <figcaption className="mt-2 text-xs italic text-slate-600">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
