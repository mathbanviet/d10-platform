import React from "react";

export interface SgkDiagramBoxProps {
  diagramId?: string;
  caption?: string;
  variant?: "theory" | "prompt" | "solution";
  compact?: boolean;
}

/**
 * Vẽ ký hiệu căn bậc hai chuẩn sách giáo khoa (có gạch ngang trên đầu số dưới dấu căn).
 * Tọa độ (x, y) là góc dưới-trái của cụm căn thức (baseline của chữ).
 */
function SvgSqrt({
  x,
  y,
  radicand,
  prefix = "",
  color = "#0f172a",
  fontSize = 13.5,
}: {
  x: number;
  y: number;
  radicand: string;
  prefix?: string;
  color?: string;
  fontSize?: number;
}) {
  const prefixWidth = prefix ? prefix.length * (fontSize * 0.62) : 0;
  const radWidth = Math.max(10, radicand.length * (fontSize * 0.65) + 4);
  const sx = x + prefixWidth;
  const topY = y - fontSize * 0.92;
  const midY = y - fontSize * 0.36;

  return (
    <g>
      {prefix && (
        <text
          x={x}
          y={y}
          fontSize={fontSize}
          fontWeight="700"
          fill={color}
          fontFamily="KaTeX_Main, 'Times New Roman', serif"
        >
          {prefix}
        </text>
      )}
      <path
        d={`M ${sx},${midY} L ${sx + 2.5},${midY} L ${sx + 5.5},${y + 1.5} L ${sx + 10.5},${topY} L ${sx + 10.5 + radWidth},${topY}`}
        fill="none"
        stroke={color}
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x={sx + 12.2}
        y={y}
        fontSize={fontSize}
        fontWeight="700"
        fill={color}
        fontFamily="KaTeX_Main, 'Times New Roman', serif"
      >
        {radicand}
      </text>
    </g>
  );
}

function renderDiagramSvg(id: string): React.ReactNode | null {
  switch (id) {
    /* =====================================================================
       CHƯƠNG 3 — BÀI 3.30: LỰC GIÓ TÁC DỤNG LÊN CÁNH BUỒM
    ===================================================================== */
    case "ch3-3-30-prompt":
      return (
        <svg
          viewBox="0 0 380 215"
          className="w-full max-w-[380px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 3.30: Gió thổi vuông góc với bề mặt cánh buồm của con thuyền"
        >
          {/* Bầu trời & sóng nước nhẹ */}
          <rect x="0" y="0" width="380" height="162" fill="#f0f9ff" rx="10" />
          <path
            d="M 0,162 Q 32,154 64,162 T 128,162 T 192,162 T 256,162 T 320,162 T 380,162 L 380,215 L 0,215 Z"
            fill="#bae6fd"
          />
          <path
            d="M 0,174 Q 32,167 64,174 T 128,174 T 192,174 T 256,174 T 320,174 T 380,174"
            fill="none"
            stroke="#38bdf8"
            strokeWidth="1.6"
          />

          {/* Thân thuyền */}
          <path
            d="M 155,158 L 325,158 L 298,184 L 182,184 Z"
            fill="#92400e"
            stroke="#451a03"
            strokeWidth="2"
          />
          <line
            x1="170"
            y1="168"
            x2="312"
            y2="168"
            stroke="#fbbf24"
            strokeWidth="2"
          />

          {/* Cột buồm */}
          <line
            x1="230"
            y1="30"
            x2="230"
            y2="158"
            stroke="#451a03"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Cánh buồm chính (bề mặt đứng hứng gió) */}
          <path
            d="M 232,38 L 308,142 L 232,142 Z"
            fill="#ffffff"
            stroke="#0284c7"
            strokeWidth="2.2"
          />
          {/* Cánh buồm phụ */}
          <path
            d="M 227,52 L 178,142 L 227,142 Z"
            fill="#e0f2fe"
            stroke="#0284c7"
            strokeWidth="1.8"
          />

          {/* Luồng gió thổi ngang vuông góc bề mặt cánh buồm */}
          <defs>
            <marker
              id="windArrow"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="4"
              orient="auto"
            >
              <path d="M 0,1 L 7,4 L 0,7 Z" fill="#0284c7" />
            </marker>
            <marker
              id="forceArrow"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="4"
              orient="auto"
            >
              <path d="M 0,1 L 7,4 L 0,7 Z" fill="#dc2626" />
            </marker>
          </defs>

          <line
            x1="36"
            y1="72"
            x2="196"
            y2="72"
            stroke="#0284c7"
            strokeWidth="2.2"
            strokeDasharray="6 4"
            markerEnd="url(#windArrow)"
          />
          <line
            x1="36"
            y1="100"
            x2="224"
            y2="100"
            stroke="#dc2626"
            strokeWidth="2.8"
            markerEnd="url(#forceArrow)"
          />
          <line
            x1="36"
            y1="128"
            x2="176"
            y2="128"
            stroke="#0284c7"
            strokeWidth="2.2"
            strokeDasharray="6 4"
            markerEnd="url(#windArrow)"
          />

          {/* Ký hiệu vuông góc giữa phương gió và cột/bề mặt cánh buồm */}
          <polyline
            points="216,100 216,86 230,86"
            fill="none"
            stroke="#dc2626"
            strokeWidth="1.8"
          />

          {/* Nhãn tốc độ gió & lực F */}
          <text
            x="98"
            y="63"
            fontSize="12.5"
            fontWeight="700"
            fill="#0369a1"
            textAnchor="middle"
          >
            Gió (tốc độ v)
          </text>
          <text
            x="115"
            y="93"
            fontSize="13.5"
            fontWeight="800"
            fill="#dc2626"
            textAnchor="middle"
          >
            Lực F = 30v²
          </text>
          <text
            x="275"
            y="128"
            fontSize="11.5"
            fontWeight="700"
            fill="#0f172a"
            textAnchor="middle"
          >
            Cánh buồm
          </text>
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 4 — BÀI 11: TỈ SỐ LƯỢNG GIÁC CỦA GÓC NHỌN
    ===================================================================== */
    case "ch4-b11-tslg-dinh-nghia":
      return (
        <svg
          viewBox="0 0 360 225"
          className="w-full max-w-[340px] h-auto mx-auto"
          role="img"
          aria-label="Tam giác vuông ABC minh họa cạnh đối, cạnh kề, cạnh huyền của góc nhọn alpha"
        >
          <polygon
            points="75,180 295,180 75,42"
            fill="#f0f9ff"
            stroke="none"
          />
          {/* Ký hiệu góc vuông tại A(75,180) */}
          <polyline
            points="75,162 93,162 93,180"
            fill="none"
            stroke="#334155"
            strokeWidth="1.8"
          />
          {/* Cung góc nhọn alpha tại B(295,180) */}
          <path
            d="M 257,180 A 38,38 0 0,1 262.6,160"
            fill="none"
            stroke="#0284c7"
            strokeWidth="2.2"
          />
          <text
            x="240"
            y="172"
            fontSize="15"
            fontWeight="700"
            fontStyle="italic"
            fill="#0284c7"
          >
            α
          </text>

          {/* 3 cạnh tô màu phân biệt */}
          <line
            x1="75"
            y1="42"
            x2="75"
            y2="180"
            stroke="#dc2626"
            strokeWidth="3"
          />
          <line
            x1="75"
            y1="180"
            x2="295"
            y2="180"
            stroke="#004d95"
            strokeWidth="3"
          />
          <line
            x1="75"
            y1="42"
            x2="295"
            y2="180"
            stroke="#059669"
            strokeWidth="3"
          />

          {/* Các đỉnh */}
          <circle cx="75" cy="180" r="3.5" fill="#0f172a" />
          <circle cx="295" cy="180" r="3.5" fill="#0f172a" />
          <circle cx="75" cy="42" r="3.5" fill="#0f172a" />

          <text x="57" y="193" fontSize="15" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="303" y="193" fontSize="15" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="61" y="34" fontSize="15" fontWeight="800" fill="#0f172a">
            C
          </text>

          {/* Nhãn tên cạnh */}
          <text
            x="65"
            y="112"
            fontSize="13"
            fontWeight="700"
            fill="#dc2626"
            textAnchor="end"
          >
            Cạnh đối
          </text>
          <text
            x="185"
            y="204"
            fontSize="13"
            fontWeight="700"
            fill="#004d95"
            textAnchor="middle"
          >
            Cạnh kề
          </text>
          <text
            x="206"
            y="99"
            fontSize="13"
            fontWeight="700"
            fill="#059669"
            transform="rotate(32.1 206 99)"
            textAnchor="middle"
          >
            Cạnh huyền
          </text>
        </svg>
      );

    case "ch4-b11-hai-goc-phu-nhau":
      return (
        <svg
          viewBox="0 0 440 205"
          className="w-full max-w-[440px] h-auto mx-auto"
          role="img"
          aria-label="Hai tam giác vuông đặc biệt 45-45-90 và 30-60-90"
        >
          {/* Hình trái: Tam giác vuông cân 45° - 45° */}
          <g transform="translate(20, 12)">
            <polygon
              points="30,142 150,142 30,22"
              fill="#fef3c7"
              fillOpacity="0.45"
              stroke="#0f172a"
              strokeWidth="2.2"
            />
            <polyline
              points="30,128 44,128 44,142"
              fill="none"
              stroke="#334155"
              strokeWidth="1.6"
            />
            <path
              d="M 122,142 A 28,28 0 0,1 130.2,122.2"
              fill="none"
              stroke="#d97706"
              strokeWidth="2"
            />
            <text x="96" y="134" fontSize="12" fontWeight="700" fill="#b45309">
              45°
            </text>
            <path
              d="M 30,50 A 28,28 0 0,0 49.8,41.8"
              fill="none"
              stroke="#d97706"
              strokeWidth="2"
            />
            <text x="36" y="66" fontSize="12" fontWeight="700" fill="#b45309">
              45°
            </text>
            <text x="15" y="87" fontSize="13.5" fontWeight="700" fill="#0f172a">
              1
            </text>
            <text x="87" y="161" fontSize="13.5" fontWeight="700" fill="#0f172a">
              1
            </text>
            {/* Dấu căn bậc hai chuẩn SGK cho √2 */}
            <SvgSqrt x={100} y={76} radicand="2" color="#059669" fontSize={14} />
            <text
              x="90"
              y="181"
              fontSize="11.5"
              fontWeight="700"
              fill="#475569"
              textAnchor="middle"
            >
              Tam giác vuông cân (45°)
            </text>
          </g>

          {/* Hình phải: Tam giác nửa đều 30° - 60° */}
          <g transform="translate(225, 12)">
            <polygon
              points="35,142 190,142 35,52.5"
              fill="#e0f2fe"
              fillOpacity="0.55"
              stroke="#0f172a"
              strokeWidth="2.2"
            />
            <polyline
              points="35,128 49,128 49,142"
              fill="none"
              stroke="#334155"
              strokeWidth="1.6"
            />
            <path
              d="M 158,142 A 32,32 0 0,1 162.3,126"
              fill="none"
              stroke="#0284c7"
              strokeWidth="2"
            />
            <text x="131" y="135" fontSize="12" fontWeight="700" fill="#0369a1">
              30°
            </text>
            <path
              d="M 35,78 A 25.5,25.5 0 0,0 57.1,65.3"
              fill="none"
              stroke="#dc2626"
              strokeWidth="2"
            />
            <text x="45" y="92" fontSize="12" fontWeight="700" fill="#dc2626">
              60°
            </text>
            <text x="19" y="102" fontSize="13.5" fontWeight="700" fill="#0f172a">
              1
            </text>
            {/* Dấu căn bậc hai chuẩn SGK cho √3 */}
            <SvgSqrt x={102} y={162} radicand="3" color="#004d95" fontSize={14} />
            <text x="122" y="90" fontSize="13.5" fontWeight="800" fill="#059669">
              2
            </text>
            <text
              x="112"
              y="181"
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
          viewBox="0 0 460 220"
          className="w-full max-w-[460px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.1 câu a và câu b: Tam giác ABC vuông tại A"
        >
          {/* Câu a: AB = 8, BC = 17, AC = ? */}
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
            <line
              x1="45"
              y1="35"
              x2="45"
              y2="165"
              stroke="#dc2626"
              strokeWidth="2.6"
              strokeDasharray="5 3"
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
              y="183"
              fontSize="12.5"
              fontWeight="700"
              fill="#0f172a"
              textAnchor="middle"
            >
              8 cm
            </text>
            <text
              x="128"
              y="92"
              fontSize="12.5"
              fontWeight="700"
              fill="#004d95"
            >
              17 cm
            </text>
            <text
              x="36"
              y="105"
              fontSize="16"
              fontWeight="800"
              fill="#dc2626"
              textAnchor="end"
            >
              ?
            </text>
            <text
              x="115"
              y="202"
              fontSize="12"
              fontWeight="700"
              fill="#475569"
              textAnchor="middle"
            >
              Hình câu a)
            </text>
          </g>

          {/* Câu b: AB = 1,2, AC = 0,9, BC = ? */}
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
            <line
              x1="45"
              y1="60"
              x2="185"
              y2="165"
              stroke="#dc2626"
              strokeWidth="2.6"
              strokeDasharray="5 3"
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
              y="183"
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
              fontSize="16"
              fontWeight="800"
              fill="#dc2626"
            >
              ?
            </text>
            <text
              x="115"
              y="202"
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
          className="w-full max-w-[300px] h-auto mx-auto"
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
          {/* Cạnh đối cần tính đánh dấu ? */}
          <line
            x1="95"
            y1="35"
            x2="95"
            y2="175"
            stroke="#dc2626"
            strokeWidth="2.8"
            strokeDasharray="5 3"
          />
          {/* Cung góc 60° tại B(215,175) */}
          <path
            d="M 185,175 A 30,30 0 0,1 195.5,152.2"
            fill="none"
            stroke="#0284c7"
            strokeWidth="2"
          />
          <text x="163" y="166" fontSize="13" fontWeight="700" fill="#0284c7">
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
            3 cm
          </text>
          <text
            x="84"
            y="110"
            fontSize="17"
            fontWeight="800"
            fill="#dc2626"
            textAnchor="end"
          >
            ?
          </text>
        </svg>
      );

    case "ch4-b11-4-3-sol":
      return (
        <svg
          viewBox="0 0 360 200"
          className="w-full max-w-[330px] h-auto mx-auto"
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
          {/* Cạnh huyền cần tính đánh dấu ? */}
          <line
            x1="70"
            y1="55"
            x2="290"
            y2="165"
            stroke="#dc2626"
            strokeWidth="2.8"
            strokeDasharray="5 3"
          />
          {/* Cung góc 30° tại B(290,165) */}
          <path
            d="M 248,165 A 42,42 0 0,1 252.5,146.2"
            fill="none"
            stroke="#0284c7"
            strokeWidth="2"
          />
          <text x="220" y="158" fontSize="13" fontWeight="700" fill="#0284c7">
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
            x="194"
            y="98"
            fontSize="17"
            fontWeight="800"
            fill="#dc2626"
          >
            ?
          </text>
        </svg>
      );

    case "ch4-b11-4-4-sol":
      return (
        <svg
          viewBox="0 0 360 205"
          className="w-full max-w-[330px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.4: Hình chữ nhật ABCD chiều dài 3, chiều rộng căn 3"
        >
          <rect
            x="80"
            y="45"
            width="205"
            height="121"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          <polygon
            points="80,45 285,45 80,166"
            fill="#e0f2fe"
            fillOpacity="0.65"
          />
          <line
            x1="285"
            y1="45"
            x2="80"
            y2="166"
            stroke="#059669"
            strokeWidth="2.4"
          />
          <polyline
            points="80,60 95,60 95,45"
            fill="none"
            stroke="#334155"
            strokeWidth="1.6"
          />
          {/* Cung góc alpha cần tính tại D */}
          <path
            d="M 80,134 A 32,32 0 0,1 107.7,150"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.2"
          />
          <text x="94" y="131" fontSize="14.5" fontWeight="800" fill="#dc2626">
            α = ?
          </text>

          <text x="63" y="42" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="292" y="42" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="292" y="178" fontSize="14" fontWeight="800" fill="#0f172a">
            C
          </text>
          <text x="63" y="178" fontSize="14" fontWeight="800" fill="#0f172a">
            D
          </text>

          <text
            x="182"
            y="36"
            fontSize="13.5"
            fontWeight="700"
            fill="#004d95"
            textAnchor="middle"
          >
            3
          </text>
          {/* Dấu căn bậc hai chuẩn SGK cho √3 ở cạnh AD */}
          <SvgSqrt x={48} y={110} radicand="3" color="#004d95" fontSize={14} />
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
  compact = false,
}: SgkDiagramBoxProps) {
  if (!diagramId) return null;
  const svg = renderDiagramSvg(diagramId);
  if (!svg) return null;

  const wrapperClass = compact
    ? "rounded-xl border border-slate-200/80 bg-white p-2.5 text-center"
    : variant === "solution"
      ? "my-3 rounded-xl border border-emerald-200/70 bg-white p-3 text-center"
      : "my-3 rounded-xl border border-slate-200/80 bg-white p-3 text-center";

  return (
    <figure className={wrapperClass}>
      <div className="overflow-x-auto">{svg}</div>
      {caption && (
        <figcaption className="mt-1.5 text-xs italic text-slate-600">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
