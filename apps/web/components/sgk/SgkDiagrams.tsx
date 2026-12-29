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

/**
 * Sinh chuỗi điểm SVG polyline mượt cho đồ thị parabol y = a * x^2 trong hệ trục tọa độ Oxy.
 */
function buildParabolaPath(
  a: number,
  xMin: number,
  xMax: number,
  originX: number,
  originY: number,
  scaleX: number,
  scaleY: number,
  steps = 48
): string {
  const pts: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = xMin + ((xMax - xMin) * i) / steps;
    const y = a * x * x;
    const px = originX + x * scaleX;
    const py = originY - y * scaleY;
    pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
  }
  return pts.join(" ");
}

/**
 * Tạo path SVG cho một hình quạt tròn từ góc startDeg đến endDeg (0° hướng 12 giờ, chiều kim đồng hồ).
 */
function buildPieSlice(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number
): string {
  const sRad = ((startDeg - 90) * Math.PI) / 180;
  const eRad = ((endDeg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(sRad);
  const y1 = cy + r * Math.sin(sRad);
  const x2 = cx + r * Math.cos(eRad);
  const y2 = cy + r * Math.sin(eRad);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${cx},${cy} L ${x1.toFixed(1)},${y1.toFixed(1)} A ${r},${r} 0 ${largeArc},1 ${x2.toFixed(1)},${y2.toFixed(1)} Z`;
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

    /* =====================================================================
       CHƯƠNG 4 — BÀI 12: HỆ THỨC CẠNH – GÓC TRONG TAM GIÁC VUÔNG
    ===================================================================== */
    case "ch4-b12-he-thuc":
      return (
        <svg
          viewBox="0 0 340 215"
          className="w-full max-w-[330px] h-auto mx-auto"
          role="img"
          aria-label="Tam giác ABC vuông tại A với các cạnh a, b, c"
        >
          <polygon
            points="65,175 275,175 65,42"
            fill="#f0f9ff"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          <polyline
            points="65,158 82,158 82,175"
            fill="none"
            stroke="#334155"
            strokeWidth="1.7"
          />
          {/* Cung góc B và C */}
          <path
            d="M 240,175 A 35,35 0 0,1 245.5,156.2"
            fill="none"
            stroke="#0284c7"
            strokeWidth="2"
          />
          <path
            d="M 65,76 A 34,34 0 0,0 93.8,60.2"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2"
          />
          <text x="48" y="188" fontSize="15" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="283" y="188" fontSize="15" fontWeight="800" fill="#0284c7">
            B
          </text>
          <text x="53" y="34" fontSize="15" fontWeight="800" fill="#dc2626">
            C
          </text>
          <text
            x="52"
            y="112"
            fontSize="15"
            fontWeight="700"
            fontStyle="italic"
            fill="#dc2626"
            textAnchor="end"
          >
            b
          </text>
          <text
            x="170"
            y="197"
            fontSize="15"
            fontWeight="700"
            fontStyle="italic"
            fill="#004d95"
            textAnchor="middle"
          >
            c
          </text>
          <text
            x="184"
            y="99"
            fontSize="15"
            fontWeight="700"
            fontStyle="italic"
            fill="#059669"
          >
            a
          </text>
        </svg>
      );

    case "ch4-b12-4-8-sol":
      return (
        <svg
          viewBox="0 0 510 190"
          className="w-full max-w-[510px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.8 câu a, b, c: Giải tam giác ABC vuông tại A"
        >
          {/* Câu a: a = 21, b = 18, c = ?, B = ?, C = ? */}
          <g transform="translate(8, 8)">
            <polygon
              points="35,140 135,140 35,32"
              fill="#f8fafc"
              stroke="#0f172a"
              strokeWidth="2"
            />
            <polyline
              points="35,128 47,128 47,140"
              fill="none"
              stroke="#334155"
              strokeWidth="1.5"
            />
            {/* Cạnh c cần tìm nét liền đỏ */}
            <line
              x1="35"
              y1="140"
              x2="135"
              y2="140"
              stroke="#dc2626"
              strokeWidth="2.6"
            />
            <path
              d="M 111,140 A 24,24 0 0,1 118.7,122.4"
              fill="none"
              stroke="#dc2626"
              strokeWidth="1.8"
            />
            <path
              d="M 35,58 A 26,26 0 0,0 52.6,51.1"
              fill="none"
              stroke="#dc2626"
              strokeWidth="1.8"
            />
            <text x="20" y="151" fontSize="13" fontWeight="800" fill="#0f172a">
              A
            </text>
            <text x="140" y="151" fontSize="13" fontWeight="800" fill="#0f172a">
              B
            </text>
            <text x="25" y="25" fontSize="13" fontWeight="800" fill="#0f172a">
              C
            </text>
            <text
              x="29"
              y="90"
              fontSize="12"
              fontWeight="700"
              fill="#004d95"
              textAnchor="end"
            >
              18
            </text>
            <text x="95" y="79" fontSize="12" fontWeight="700" fill="#004d95">
              21
            </text>
            <text
              x="85"
              y="156"
              fontSize="13"
              fontWeight="800"
              fill="#dc2626"
              textAnchor="middle"
            >
              c = ?
            </text>
            <text x="99" y="133" fontSize="11.5" fontWeight="800" fill="#dc2626">
              ?
            </text>
            <text x="41" y="70" fontSize="11.5" fontWeight="800" fill="#dc2626">
              ?
            </text>
            <text
              x="85"
              y="174"
              fontSize="11.5"
              fontWeight="700"
              fill="#475569"
              textAnchor="middle"
            >
              Câu a)
            </text>
          </g>

          {/* Câu b: b = 10, C = 30°, a = ?, c = ?, B = ? */}
          <g transform="translate(178, 8)">
            <polygon
              points="35,140 135,140 35,40"
              fill="#f8fafc"
              stroke="#0f172a"
              strokeWidth="2"
            />
            <polyline
              points="35,128 47,128 47,140"
              fill="none"
              stroke="#334155"
              strokeWidth="1.5"
            />
            {/* Cạnh a và c cần tìm nét liền đỏ */}
            <line
              x1="35"
              y1="140"
              x2="135"
              y2="140"
              stroke="#dc2626"
              strokeWidth="2.6"
            />
            <line
              x1="35"
              y1="40"
              x2="135"
              y2="140"
              stroke="#dc2626"
              strokeWidth="2.6"
            />
            <path
              d="M 35,68 A 28,28 0 0,0 54.8,59.8"
              fill="none"
              stroke="#0284c7"
              strokeWidth="1.8"
            />
            <path
              d="M 111,140 A 24,24 0 0,1 118,123"
              fill="none"
              stroke="#dc2626"
              strokeWidth="1.8"
            />
            <text x="20" y="151" fontSize="13" fontWeight="800" fill="#0f172a">
              A
            </text>
            <text x="140" y="151" fontSize="13" fontWeight="800" fill="#0f172a">
              B
            </text>
            <text x="25" y="33" fontSize="13" fontWeight="800" fill="#0f172a">
              C
            </text>
            <text
              x="29"
              y="95"
              fontSize="12"
              fontWeight="700"
              fill="#004d95"
              textAnchor="end"
            >
              10
            </text>
            <text x="41" y="80" fontSize="11" fontWeight="700" fill="#0284c7">
              30°
            </text>
            <text x="98" y="133" fontSize="11.5" fontWeight="800" fill="#dc2626">
              ?
            </text>
            <text x="93" y="82" fontSize="13" fontWeight="800" fill="#dc2626">
              a = ?
            </text>
            <text
              x="85"
              y="156"
              fontSize="13"
              fontWeight="800"
              fill="#dc2626"
              textAnchor="middle"
            >
              c = ?
            </text>
            <text
              x="85"
              y="174"
              fontSize="11.5"
              fontWeight="700"
              fill="#475569"
              textAnchor="middle"
            >
              Câu b)
            </text>
          </g>

          {/* Câu c: b = 3, c = 5, a = ?, B = ?, C = ? */}
          <g transform="translate(348, 8)">
            <polygon
              points="35,140 145,140 35,74"
              fill="#f8fafc"
              stroke="#0f172a"
              strokeWidth="2"
            />
            <polyline
              points="35,128 47,128 47,140"
              fill="none"
              stroke="#334155"
              strokeWidth="1.5"
            />
            {/* Cạnh huyền a cần tìm nét liền đỏ */}
            <line
              x1="35"
              y1="74"
              x2="145"
              y2="140"
              stroke="#dc2626"
              strokeWidth="2.6"
            />
            <path
              d="M 118,140 A 27,27 0 0,1 121.8,126.1"
              fill="none"
              stroke="#dc2626"
              strokeWidth="1.8"
            />
            <path
              d="M 35,98 A 24,24 0 0,0 55.6,86.3"
              fill="none"
              stroke="#dc2626"
              strokeWidth="1.8"
            />
            <text x="20" y="151" fontSize="13" fontWeight="800" fill="#0f172a">
              A
            </text>
            <text x="150" y="151" fontSize="13" fontWeight="800" fill="#0f172a">
              B
            </text>
            <text x="25" y="66" fontSize="13" fontWeight="800" fill="#0f172a">
              C
            </text>
            <text
              x="29"
              y="112"
              fontSize="12"
              fontWeight="700"
              fill="#004d95"
              textAnchor="end"
            >
              3
            </text>
            <text
              x="90"
              y="156"
              fontSize="12"
              fontWeight="700"
              fill="#004d95"
              textAnchor="middle"
            >
              5
            </text>
            <text x="95" y="97" fontSize="13" fontWeight="800" fill="#dc2626">
              a = ?
            </text>
            <text x="106" y="133" fontSize="11.5" fontWeight="800" fill="#dc2626">
              ?
            </text>
            <text x="45" y="106" fontSize="11.5" fontWeight="800" fill="#dc2626">
              ?
            </text>
            <text
              x="90"
              y="174"
              fontSize="11.5"
              fontWeight="700"
              fill="#475569"
              textAnchor="middle"
            >
              Câu c)
            </text>
          </g>
        </svg>
      );

    case "ch4-b12-4-9-prompt":
      return (
        <svg
          viewBox="0 0 380 215"
          className="w-full max-w-[360px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.22: Thùng xe chở rác nâng nghiêng góc alpha, cạnh kề 4 m, cạnh huyền 5 m"
        >
          {/* Khung xe + cabin tối giản chuẩn SGK */}
          <rect
            x="80"
            y="150"
            width="195"
            height="12"
            rx="3"
            fill="#64748b"
          />
          {/* Cabin xe bên phải */}
          <path
            d="M 275,162 L 330,162 L 330,126 L 318,98 L 275,98 Z"
            fill="#65a30d"
            stroke="#365314"
            strokeWidth="1.8"
          />
          <polygon
            points="296,104 314,104 322,124 296,124"
            fill="#e0f2fe"
            stroke="#365314"
            strokeWidth="1.2"
          />
          {/* Bánh xe */}
          <circle cx="115" cy="168" r="16" fill="#1e293b" />
          <circle cx="115" cy="168" r="7" fill="#cbd5e1" />
          <circle cx="154" cy="168" r="16" fill="#1e293b" />
          <circle cx="154" cy="168" r="7" fill="#cbd5e1" />
          <circle cx="300" cy="168" r="16" fill="#1e293b" />
          <circle cx="300" cy="168" r="7" fill="#cbd5e1" />

          {/* Thùng xe nghiêng 36.87° (tỉ lệ 4:3:5 chuẩn) */}
          {/* Đỉnh A(85,150), đỉnh góc vuông H(187.4, 73.2), đỉnh khung B(245, 150) */}
          <polygon
            points="85,150 187.4,73.2 156,31.3 53.6,108.1"
            fill="#84cc16"
            stroke="#365314"
            strokeWidth="2"
          />
          {/* Tam giác vuông minh họa kích thước 4 m – 5 m */}
          <line
            x1="85"
            y1="150"
            x2="187.4"
            y2="73.2"
            stroke="#004d95"
            strokeWidth="2.4"
          />
          <line
            x1="187.4"
            y1="73.2"
            x2="245"
            y2="150"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          <line
            x1="85"
            y1="150"
            x2="245"
            y2="150"
            stroke="#004d95"
            strokeWidth="2.4"
          />

          {/* Ký hiệu góc vuông tại H(187.4, 73.2) */}
          <polyline
            points="177.8,80.4 185,90 194.6,82.8"
            fill="none"
            stroke="#0f172a"
            strokeWidth="1.6"
          />

          {/* Cung góc alpha cần tìm (nét liền đỏ) tại A(85,150) */}
          <path
            d="M 122,150 A 37,37 0 0,0 114.6,127.8"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.4"
          />
          <text x="126" y="142" fontSize="14" fontWeight="800" fill="#dc2626">
            α = ?
          </text>

          {/* Nhãn 4 m và 5 m */}
          <text
            x="150"
            y="122"
            fontSize="13"
            fontWeight="700"
            fill="#004d95"
            transform="rotate(-36.9 150 122)"
            textAnchor="middle"
          >
            4 m
          </text>
          <line
            x1="85"
            y1="195"
            x2="245"
            y2="195"
            stroke="#475569"
            strokeWidth="1.3"
          />
          <line x1="85" y1="190" x2="85" y2="200" stroke="#475569" strokeWidth="1.3" />
          <line x1="245" y1="190" x2="245" y2="200" stroke="#475569" strokeWidth="1.3" />
          <text
            x="165"
            y="211"
            fontSize="13"
            fontWeight="700"
            fill="#004d95"
            textAnchor="middle"
          >
            5 m
          </text>
        </svg>
      );

    case "ch4-b12-4-10-prompt":
      return (
        <svg
          viewBox="0 0 400 205"
          className="w-full max-w-[380px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.23: Mái nhà kho cao 0,9 m, rộng ngang 15 m, cần tìm chiều rộng mái AB và góc nghiêng alpha"
        >
          {/* Phần tường nhà kho */}
          <rect
            x="70"
            y="88"
            width="235"
            height="92"
            fill="#fef3c7"
            stroke="#78350f"
            strokeWidth="1.8"
          />
          {/* Hông phải phối cảnh nhẹ */}
          <polygon
            points="305,88 355,60 355,150 305,180"
            fill="#fde68a"
            stroke="#78350f"
            strokeWidth="1.8"
          />
          {/* Mái tôn phía trên */}
          <polygon
            points="70,56 125,30 355,60 305,88"
            fill="#bbf7d0"
            stroke="#166534"
            strokeWidth="1.8"
          />
          {/* Tam giác vuông mặt cắt mái: A(70,56), H(70,88), B(305,88) */}
          <polygon
            points="70,56 70,88 305,88"
            fill="#e0f2fe"
            fillOpacity="0.85"
            stroke="#0f172a"
            strokeWidth="1.8"
          />
          {/* Cạnh mái AB cần tính (nét liền đỏ) */}
          <line
            x1="70"
            y1="56"
            x2="305"
            y2="88"
            stroke="#dc2626"
            strokeWidth="2.8"
          />
          {/* Góc vuông tại chân tường */}
          <polyline
            points="70,78 80,78 80,88"
            fill="none"
            stroke="#334155"
            strokeWidth="1.5"
          />
          {/* Cung góc alpha cần tính tại B(305,88) */}
          <path
            d="M 248,88 A 57,57 0 0,1 248.6,80.3"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.2"
          />
          <text x="225" y="106" fontSize="13.5" fontWeight="800" fill="#dc2626">
            α = ?
          </text>

          {/* Đỉnh A, B */}
          <text x="55" y="54" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="311" y="102" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>

          {/* Số liệu */}
          <text
            x="62"
            y="78"
            fontSize="13"
            fontWeight="700"
            fill="#004d95"
            textAnchor="end"
          >
            0,9 m
          </text>
          <text
            x="190"
            y="62"
            fontSize="13.5"
            fontWeight="800"
            fill="#dc2626"
            textAnchor="middle"
          >
            AB = ?
          </text>
          <text
            x="187"
            y="170"
            fontSize="13.5"
            fontWeight="700"
            fill="#004d95"
            textAnchor="middle"
          >
            15 m
          </text>
        </svg>
      );

    case "ch4-b12-4-11-sol":
      return (
        <svg
          viewBox="0 0 380 215"
          className="w-full max-w-[360px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.11: Hình thoi ABCD có hai đường chéo 2 căn 3 và 2"
        >
          {/* Hình thoi ABCD: A(45,108), B(190,34), C(335,108), D(190,182), O(190,108) */}
          <polygon
            points="45,108 190,34 335,108 190,182"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          {/* Tam giác vuông AOB tô nhạt */}
          <polygon
            points="45,108 190,34 190,108"
            fill="#e0f2fe"
            fillOpacity="0.7"
          />
          {/* Hai đường chéo AC, BD */}
          <line x1="45" y1="108" x2="335" y2="108" stroke="#004d95" strokeWidth="1.9" />
          <line x1="190" y1="34" x2="190" y2="182" stroke="#004d95" strokeWidth="1.9" />
          {/* Góc vuông tại O */}
          <polyline
            points="178,108 178,96 190,96"
            fill="none"
            stroke="#334155"
            strokeWidth="1.6"
          />
          {/* Cung góc A và B cần tìm (nét liền đỏ) */}
          <path
            d="M 76,92.2 A 35,35 0 0,1 76,123.8"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.2"
          />
          <text x="82" y="102" fontSize="13" fontWeight="800" fill="#dc2626">
            ?
          </text>
          <path
            d="M 167.8,45.3 A 25,25 0 0,0 212.2,45.3"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.2"
          />
          <text x="186" y="69" fontSize="13" fontWeight="800" fill="#dc2626">
            ?
          </text>

          {/* Đỉnh */}
          <text x="27" y="113" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="185" y="24" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="342" y="113" fontSize="14" fontWeight="800" fill="#0f172a">
            C
          </text>
          <text x="185" y="201" fontSize="14" fontWeight="800" fill="#0f172a">
            D
          </text>
          <text x="196" y="124" fontSize="13" fontWeight="800" fill="#0f172a">
            O
          </text>

          {/* Độ dài OA = √3 (dấu căn chuẩn SGK) và OB = 1 */}
          <SvgSqrt x={112} y={128} radicand="3" color="#004d95" fontSize={14} />
          <text x="197" y="79" fontSize="13.5" fontWeight="700" fill="#004d95">
            1
          </text>
        </svg>
      );

    case "ch4-b12-4-12-sol":
      return (
        <svg
          viewBox="0 0 400 205"
          className="w-full max-w-[380px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.12: Hình thang vuông ABCD có AD = 16 cm, BC = 4 cm, góc ACD = 90 độ, đường cao CE"
        >
          {/* Tọa độ chuẩn tỉ lệ: A(45,165), D(365,165) [AD=320 => 16cm], E(125,165) [AE=80 => 4cm],
              B(45,45), C(125,45) [AB=CE=120 => 4√3≈6.93cm -> vẽ tỉ lệ đẹp 115px] */}
          {/* Kiểm tra góc ACD = 90°: vec(CA)=(-80,120), vec(CD)=(240,120) -> dot=-19200+14400.
              Để ∠ACD = 90° CHÍNH XÁC 100%: CE = √(AE·ED) = √(80·240) = √19200 ≈ 138.6px!
              Đặt A(45,172), D(365,172), E(125,172), B(45,33.4), C(125,33.4)! */}
          <polygon
            points="45,172 365,172 125,33.4 45,33.4"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          {/* Đường cao CE */}
          <line
            x1="125"
            y1="33.4"
            x2="125"
            y2="172"
            stroke="#004d95"
            strokeWidth="2"
          />
          {/* Đường chéo AC cần tính (nét liền đỏ) */}
          <line
            x1="45"
            y1="172"
            x2="125"
            y2="33.4"
            stroke="#dc2626"
            strokeWidth="2.8"
          />

          {/* Các góc vuông tại A, B, E và C (∠ACD = 90°) */}
          <polyline points="45,158 59,158 59,172" fill="none" stroke="#334155" strokeWidth="1.5" />
          <polyline points="45,47.4 59,47.4 59,33.4" fill="none" stroke="#334155" strokeWidth="1.5" />
          <polyline points="125,158 139,158 139,172" fill="none" stroke="#334155" strokeWidth="1.5" />
          {/* Góc vuông chính xác tại C giữa CA (hướng -0.5, +0.866) và CD (hướng +0.866, +0.5) */}
          <polyline
            points="118.5,44.7 129.8,51.2 136.3,39.9"
            fill="none"
            stroke="#334155"
            strokeWidth="1.5"
          />

          {/* Cung góc D cần tính (nét liền đỏ) */}
          <path
            d="M 328,172 A 37,37 0 0,1 333,153.5"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.2"
          />
          <text x="310" y="166" fontSize="13.5" fontWeight="800" fill="#dc2626">
            ?
          </text>

          {/* Đỉnh */}
          <text x="30" y="182" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="30" y="34" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="128" y="26" fontSize="14" fontWeight="800" fill="#0f172a">
            C
          </text>
          <text x="372" y="182" fontSize="14" fontWeight="800" fill="#0f172a">
            D
          </text>
          <text x="120" y="189" fontSize="13.5" fontWeight="800" fill="#0f172a">
            E
          </text>

          {/* Số liệu */}
          <text
            x="85"
            y="24"
            fontSize="12.5"
            fontWeight="700"
            fill="#004d95"
            textAnchor="middle"
          >
            4 cm
          </text>
          <text x="68" y="102" fontSize="14.5" fontWeight="800" fill="#dc2626">
            ?
          </text>
          <text
            x="235"
            y="194"
            fontSize="12.5"
            fontWeight="700"
            fill="#004d95"
            textAnchor="middle"
          >
            AD = 16 cm
          </text>
        </svg>
      );

    case "ch4-b12-4-13-prompt":
      return (
        <svg
          viewBox="0 0 420 215"
          className="w-full max-w-[400px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.24: Người đứng tại A cách gương B 1,2 m nhìn thấy ngọn cây tại C cách B 4,8 m"
        >
          {/* Mặt đất */}
          <line x1="25" y1="175" x2="395" y2="175" stroke="#78350f" strokeWidth="2.5" />

          {/* Người đứng tại A(75,175), mắt tại M(75,122) */}
          <line x1="75" y1="175" x2="75" y2="122" stroke="#004d95" strokeWidth="2.6" />
          <circle cx="75" cy="117" r="6" fill="#0f172a" />

          {/* Gương phẳng đặt tại B(140,175) */}
          <line x1="128" y1="175" x2="152" y2="175" stroke="#dc2626" strokeWidth="4" />

          {/* Cây thẳng đứng tại C(345,175), ngọn cây N(345,25) */}
          <line x1="345" y1="175" x2="345" y2="95" stroke="#78350f" strokeWidth="7" />
          <ellipse cx="345" cy="70" rx="34" ry="42" fill="#86efac" stroke="#15803d" strokeWidth="1.8" />
          {/* Đường đo chiều cao cây cần tính (nét liền đỏ) */}
          <line x1="345" y1="28" x2="345" y2="175" stroke="#dc2626" strokeWidth="2.6" />

          {/* Tia sáng phản xạ M -> B -> N */}
          <line x1="75" y1="122" x2="140" y2="175" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="140" y1="175" x2="345" y2="28" stroke="#0f172a" strokeWidth="1.8" />

          {/* Ký hiệu hai góc bằng nhau tại gương B */}
          <path d="M 116,175 A 24,24 0 0,1 121.4,159.8" fill="none" stroke="#0284c7" strokeWidth="2" />
          <path d="M 164,175 A 24,24 0 0,0 159.5,161" fill="none" stroke="#0284c7" strokeWidth="2" />

          {/* Góc vuông tại A và C */}
          <polyline points="75,164 86,164 86,175" fill="none" stroke="#334155" strokeWidth="1.4" />
          <polyline points="334,175 334,164 345,164" fill="none" stroke="#334155" strokeWidth="1.4" />

          {/* Nhãn điểm và số đo */}
          <text x="68" y="195" fontSize="13.5" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="135" y="195" fontSize="13.5" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="340" y="195" fontSize="13.5" fontWeight="800" fill="#0f172a">
            C
          </text>

          <text x="66" y="152" fontSize="12.5" fontWeight="700" fill="#004d95" textAnchor="end">
            1,65 m
          </text>
          <text x="107" y="192" fontSize="12.5" fontWeight="700" fill="#004d95" textAnchor="middle">
            1,2 m
          </text>
          <text x="242" y="192" fontSize="12.5" fontWeight="700" fill="#004d95" textAnchor="middle">
            4,8 m
          </text>
          <text x="357" y="106" fontSize="16" fontWeight="800" fill="#dc2626">
            ?
          </text>
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 4 — LUYỆN TẬP CHUNG TRANG 80 (BÀI 4.14 – 4.20)
    ===================================================================== */
    case "ch4-ltc-4-14-sol":
      return (
        <svg
          viewBox="0 0 360 215"
          className="w-full max-w-[340px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.14: Cuốn sách hình chữ nhật 17 x 24 cm, góc alpha giữa đường chéo và cạnh 17 cm"
        >
          {/* Hình chữ nhật sách: rộng 17 (cao 128px), dài 24 (ngang 180px) */}
          <rect
            x="90"
            y="42"
            width="180"
            height="128"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          <polygon points="90,42 270,42 90,170" fill="#e0f2fe" fillOpacity="0.65" />
          {/* Đường chéo */}
          <line x1="270" y1="42" x2="90" y2="170" stroke="#004d95" strokeWidth="2.4" />
          {/* Góc vuông tại A */}
          <polyline points="90,56 104,56 104,42" fill="none" stroke="#334155" strokeWidth="1.5" />
          {/* Cung góc alpha cần tính giữa cạnh 17 cm (AD) và đường chéo (BD) */}
          <path
            d="M 90,136 A 34,34 0 0,1 117.7,150.3"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.3"
          />
          <text x="104" y="133" fontSize="14" fontWeight="800" fill="#dc2626">
            α = ?
          </text>

          <text x="74" y="38" fontSize="13.5" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="276" y="38" fontSize="13.5" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="276" y="182" fontSize="13.5" fontWeight="800" fill="#0f172a">
            C
          </text>
          <text x="74" y="182" fontSize="13.5" fontWeight="800" fill="#0f172a">
            D
          </text>

          <text x="180" y="33" fontSize="13" fontWeight="700" fill="#004d95" textAnchor="middle">
            24 cm
          </text>
          <text x="80" y="110" fontSize="13" fontWeight="700" fill="#004d95" textAnchor="end">
            17 cm
          </text>
        </svg>
      );

    case "ch4-ltc-4-15-sol":
      return (
        <svg
          viewBox="0 0 380 215"
          className="w-full max-w-[360px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.15: Tam giác ABC có đường cao AH, HB = 3 cm, HC = 6 cm, góc HAC = 60 độ"
        >
          {/* Tỉ lệ chính xác: B(45,172), H(145,172) [HB=100 => 3cm], C(345,172) [HC=200 => 6cm],
              AH = 2√3 cm => 115.5px => A(145, 56.5) */}
          <polygon
            points="145,56.5 45,172 345,172"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          {/* Hai cạnh AB, AC cần tính (nét liền đỏ) */}
          <line x1="145" y1="56.5" x2="45" y2="172" stroke="#dc2626" strokeWidth="2.6" />
          <line x1="145" y1="56.5" x2="345" y2="172" stroke="#dc2626" strokeWidth="2.6" />
          {/* Đường cao AH */}
          <line x1="145" y1="56.5" x2="145" y2="172" stroke="#004d95" strokeWidth="2" />
          {/* Góc vuông tại H */}
          <polyline points="145,158 159,158 159,172" fill="none" stroke="#334155" strokeWidth="1.5" />

          {/* Góc HAC = 60° */}
          <path d="M 145,90 A 33.5,33.5 0 0,0 174,73.3" fill="none" stroke="#0284c7" strokeWidth="2" />
          <text x="155" y="102" fontSize="12.5" fontWeight="700" fill="#0284c7">
            60°
          </text>

          {/* Góc B và C cần tính (nét liền đỏ) */}
          <path d="M 75,172 A 30,30 0 0,0 64.6,149.4" fill="none" stroke="#dc2626" strokeWidth="2" />
          <text x="78" y="164" fontSize="12.5" fontWeight="800" fill="#dc2626">
            ?
          </text>
          <path d="M 308,172 A 37,37 0 0,1 313,153.5" fill="none" stroke="#dc2626" strokeWidth="2" />
          <text x="294" y="166" fontSize="12.5" fontWeight="800" fill="#dc2626">
            ?
          </text>

          <text x="140" y="47" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="29" y="182" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="140" y="191" fontSize="13.5" fontWeight="800" fill="#0f172a">
            H
          </text>
          <text x="352" y="182" fontSize="14" fontWeight="800" fill="#0f172a">
            C
          </text>

          <text x="95" y="191" fontSize="12.5" fontWeight="700" fill="#004d95" textAnchor="middle">
            3 cm
          </text>
          <text x="245" y="191" fontSize="12.5" fontWeight="700" fill="#004d95" textAnchor="middle">
            6 cm
          </text>
          <text x="80" y="108" fontSize="14.5" fontWeight="800" fill="#dc2626">
            ?
          </text>
          <text x="255" y="105" fontSize="14.5" fontWeight="800" fill="#dc2626">
            ?
          </text>
        </svg>
      );

    case "ch4-ltc-4-16-prompt":
      return (
        <svg
          viewBox="0 0 380 200"
          className="w-full max-w-[360px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.27: Tìm chiều rộng d của dòng sông với góc 40 độ và đoạn dọc bờ 50 m"
        >
          {/* Hai bờ cỏ xanh và lòng sông xanh dương */}
          <rect x="20" y="20" width="340" height="18" fill="#86efac" rx="3" />
          <rect x="20" y="38" width="340" height="114" fill="#7dd3fc" />
          <rect x="20" y="152" width="340" height="18" fill="#86efac" rx="3" />
          <line x1="20" y1="38" x2="360" y2="38" stroke="#0369a1" strokeWidth="1.8" />
          <line x1="20" y1="152" x2="360" y2="152" stroke="#0369a1" strokeWidth="1.8" />

          {/* Tam giác vuông: A(95,152), B(260,152) [50 m], C(260,38) [chiều rộng d = ?] */}
          <line x1="95" y1="152" x2="260" y2="38" stroke="#0f172a" strokeWidth="2.2" />
          {/* Chiều rộng d cần tính (nét liền đỏ) */}
          <line x1="260" y1="38" x2="260" y2="152" stroke="#dc2626" strokeWidth="2.8" />
          {/* Góc vuông tại chân bờ dưới */}
          <polyline points="246,152 246,138 260,138" fill="none" stroke="#0f172a" strokeWidth="1.5" />

          {/* Hai góc so le trong 40° */}
          <path d="M 131,152 A 36,36 0 0,0 124.6,131.5" fill="none" stroke="#004d95" strokeWidth="2" />
          <text x="136" y="144" fontSize="13" fontWeight="700" fill="#004d95">
            40°
          </text>
          <path d="M 224,38 A 36,36 0 0,0 230.4,58.5" fill="none" stroke="#004d95" strokeWidth="2" />
          <text x="195" y="54" fontSize="13" fontWeight="700" fill="#004d95">
            40°
          </text>

          {/* Nhãn d = ? và 50 m */}
          <text x="272" y="100" fontSize="15" fontWeight="800" fill="#dc2626">
            d = ?
          </text>
          <line x1="95" y1="180" x2="260" y2="180" stroke="#475569" strokeWidth="1.3" />
          <line x1="95" y1="175" x2="95" y2="185" stroke="#475569" strokeWidth="1.3" />
          <line x1="260" y1="175" x2="260" y2="185" stroke="#475569" strokeWidth="1.3" />
          <text x="177" y="196" fontSize="13" fontWeight="700" fill="#004d95" textAnchor="middle">
            50 m
          </text>
        </svg>
      );

    case "ch4-ltc-4-17-prompt":
      return (
        <svg
          viewBox="0 0 560 175"
          className="w-full max-w-[560px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.28: Bốn hình a, b, c, d tìm các số liệu còn thiếu dấu chấm hỏi"
        >
          {/* Hình a): góc 40°, cạnh kề 3, cạnh đối ? */}
          <g transform="translate(10, 12)">
            <polygon points="10,122 105,122 105,42" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
            <line x1="105" y1="42" x2="105" y2="122" stroke="#dc2626" strokeWidth="2.6" />
            <polyline points="94,122 94,111 105,111" fill="none" stroke="#334155" strokeWidth="1.4" />
            <path d="M 38,122 A 28,28 0 0,0 31.4,104" fill="none" stroke="#0284c7" strokeWidth="1.8" />
            <text x="41" y="114" fontSize="11.5" fontWeight="700" fill="#0284c7">
              40°
            </text>
            <text x="58" y="139" fontSize="12.5" fontWeight="700" fill="#004d95" textAnchor="middle">
              3
            </text>
            <text x="113" y="86" fontSize="15" fontWeight="800" fill="#dc2626">
              ?
            </text>
            <text x="58" y="157" fontSize="12" fontWeight="700" fill="#475569" textAnchor="middle">
              a)
            </text>
          </g>

          {/* Hình b): hình chữ nhật đường chéo 10, cạnh đứng 7, góc ? */}
          <g transform="translate(150, 12)">
            <rect x="10" y="34" width="88" height="88" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
            <line x1="10" y1="34" x2="98" y2="122" stroke="#0f172a" strokeWidth="2" />
            <polyline points="10,111 21,111 21,122" fill="none" stroke="#334155" strokeWidth="1.4" />
            <polyline points="87,34 87,45 98,45" fill="none" stroke="#334155" strokeWidth="1.4" />
            <path d="M 73,122 A 25,25 0 0,1 80.3,104.3" fill="none" stroke="#dc2626" strokeWidth="2.2" />
            <text x="59" y="116" fontSize="13.5" fontWeight="800" fill="#dc2626">
              ?
            </text>
            <text x="38" y="86" fontSize="12.5" fontWeight="700" fill="#004d95">
              10
            </text>
            <text x="106" y="82" fontSize="12.5" fontWeight="700" fill="#004d95">
              7
            </text>
            <text x="54" y="157" fontSize="12" fontWeight="700" fill="#475569" textAnchor="middle">
              b)
            </text>
          </g>

          {/* Hình c): tam giác vuông cạnh góc vuông 5 và 7, góc ? đối diện cạnh 7 */}
          <g transform="translate(278, 12)">
            {/* Đỉnh vuông ở trên C(38,44), A(10,122) [CA≈83 -> 5], B(126,122) [CB≈117 -> 7] */}
            <polygon points="10,122 126,122 38,54" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
            {/* Góc vuông tại (38,54) */}
            <polyline points="34.2,63.2 43.4,67 47.2,57.8" fill="none" stroke="#334155" strokeWidth="1.4" />
            {/* Góc ? tại đỉnh trái dưới */}
            <path d="M 35,122 A 25,25 0 0,0 19.5,98.9" fill="none" stroke="#dc2626" strokeWidth="2.2" />
            <text x="36" y="112" fontSize="13.5" fontWeight="800" fill="#dc2626">
              ?
            </text>
            <text x="10" y="84" fontSize="12.5" fontWeight="700" fill="#004d95">
              5
            </text>
            <text x="86" y="82" fontSize="12.5" fontWeight="700" fill="#004d95">
              7
            </text>
            <text x="68" y="157" fontSize="12" fontWeight="700" fill="#475569" textAnchor="middle">
              c)
            </text>
          </g>

          {/* Hình d): hai tam giác vuông chung góc 35°, cạnh huyền 3 và 2, hai cạnh đối ? */}
          <g transform="translate(422, 12)">
            <polygon points="6,122 118,122 118,42" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
            {/* Hai cạnh đối cần tính nét liền đỏ */}
            <line x1="73" y1="74" x2="73" y2="122" stroke="#dc2626" strokeWidth="2.5" />
            <line x1="118" y1="42" x2="118" y2="122" stroke="#dc2626" strokeWidth="2.5" />
            <polyline points="64,122 64,113 73,113" fill="none" stroke="#334155" strokeWidth="1.3" />
            <polyline points="109,122 109,113 118,113" fill="none" stroke="#334155" strokeWidth="1.3" />
            <path d="M 34,122 A 28,28 0 0,0 28.8,105.7" fill="none" stroke="#0284c7" strokeWidth="1.8" />
            <text x="36" y="116" fontSize="11" fontWeight="700" fill="#0284c7">
              35°
            </text>
            <text x="33" y="92" fontSize="12" fontWeight="700" fill="#004d95">
              3
            </text>
            <text x="90" y="52" fontSize="12" fontWeight="700" fill="#004d95">
              2
            </text>
            <text x="79" y="103" fontSize="14" fontWeight="800" fill="#dc2626">
              ?
            </text>
            <text x="124" y="88" fontSize="14" fontWeight="800" fill="#dc2626">
              ?
            </text>
            <text x="64" y="157" fontSize="12" fontWeight="700" fill="#475569" textAnchor="middle">
              d)
            </text>
          </g>
        </svg>
      );

    case "ch4-ltc-4-18-prompt":
      return (
        <svg
          viewBox="0 0 400 205"
          className="w-full max-w-[380px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.29: Khoảng cách AB qua hồ nước với CB = 150 m, CA = 90 m, góc ACB = 120 độ"
        >
          {/* Hồ nước ở giữa đoạn AB */}
          <ellipse cx="185" cy="115" rx="95" ry="38" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.5" />

          {/* Tam giác ABC và đường cao AH: B(55,158), C(250,158) [150m], H(308.5,158) [45m], A(308.5,56.7) [45√3m] */}
          {/* Cạnh AB cần tính (nét liền đỏ) */}
          <line x1="55" y1="158" x2="308.5" y2="56.7" stroke="#dc2626" strokeWidth="2.8" />
          <line x1="55" y1="158" x2="250" y2="158" stroke="#0f172a" strokeWidth="2.2" />
          <line x1="250" y1="158" x2="308.5" y2="56.7" stroke="#0f172a" strokeWidth="2.2" />

          {/* Đường kéo dài CH và đường cao AH */}
          <line x1="250" y1="158" x2="308.5" y2="158" stroke="#64748b" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="308.5" y1="56.7" x2="308.5" y2="158" stroke="#64748b" strokeWidth="1.6" strokeDasharray="4 3" />
          <polyline points="296.5,158 296.5,146 308.5,146" fill="none" stroke="#334155" strokeWidth="1.5" />

          {/* Cung góc 120° tại C */}
          <path d="M 222,158 A 28,28 0 0,1 264,133.8" fill="none" stroke="#0284c7" strokeWidth="2" />
          <text x="218" y="139" fontSize="12" fontWeight="700" fill="#0284c7">
            120°
          </text>

          {/* Đỉnh */}
          <text x="312" y="50" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="38" y="166" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="245" y="177" fontSize="14" fontWeight="800" fill="#0f172a">
            C
          </text>
          <text x="310" y="177" fontSize="14" fontWeight="800" fill="#0f172a">
            H
          </text>

          {/* Số đo */}
          <text x="152" y="177" fontSize="13" fontWeight="700" fill="#004d95" textAnchor="middle">
            150 m
          </text>
          <text
            x="291"
            y="112"
            fontSize="12.5"
            fontWeight="700"
            fill="#004d95"
            transform="rotate(-60 291 112)"
            textAnchor="middle"
          >
            90 m
          </text>
          <text x="168" y="96" fontSize="14.5" fontWeight="800" fill="#dc2626">
            AB = ?
          </text>
        </svg>
      );

    case "ch4-ltc-4-19-prompt":
      return (
        <svg
          viewBox="0 0 400 205"
          className="w-full max-w-[380px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.30: Mặt cắt ngang đập ngăn nước hình thang ABCD, AB = 3 m, cao 3,5 m"
        >
          {/* Hình thang ABCD: A(142,46), B(247,46) [3m=105px], D(44,168) [DE=2.8m=98px], C(329,168) [CF=2.33m=82px], h=3.5m=122px */}
          <polygon
            points="142,46 247,46 329,168 44,168"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2"
          />
          {/* Các cạnh cần tính AD, BC, CD (nét liền đỏ) */}
          <line x1="142" y1="46" x2="44" y2="168" stroke="#dc2626" strokeWidth="2.6" />
          <line x1="247" y1="46" x2="329" y2="168" stroke="#dc2626" strokeWidth="2.6" />
          <line x1="44" y1="168" x2="329" y2="168" stroke="#dc2626" strokeWidth="2.6" />

          {/* Đường cao AE và BF */}
          <line x1="142" y1="46" x2="142" y2="168" stroke="#004d95" strokeWidth="2" />
          <line x1="247" y1="46" x2="247" y2="168" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
          <polyline points="142,155 155,155 155,168" fill="none" stroke="#334155" strokeWidth="1.5" />
          <polyline points="234,168 234,155 247,155" fill="none" stroke="#334155" strokeWidth="1.5" />

          {/* Đỉnh */}
          <text x="132" y="38" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="250" y="38" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="336" y="176" fontSize="14" fontWeight="800" fill="#0f172a">
            C
          </text>
          <text x="27" y="176" fontSize="14" fontWeight="800" fill="#0f172a">
            D
          </text>
          <text x="137" y="185" fontSize="13" fontWeight="700" fill="#475569">
            E
          </text>
          <text x="242" y="185" fontSize="13" fontWeight="700" fill="#475569">
            F
          </text>

          {/* Số đo */}
          <text x="195" y="37" fontSize="13" fontWeight="700" fill="#004d95" textAnchor="middle">
            3 m
          </text>
          <text x="150" y="112" fontSize="13" fontWeight="700" fill="#004d95">
            3,5 m
          </text>
          <text x="76" y="102" fontSize="14" fontWeight="800" fill="#dc2626">
            ?
          </text>
          <text x="296" y="102" fontSize="14" fontWeight="800" fill="#dc2626">
            ?
          </text>
          <text x="195" y="196" fontSize="13.5" fontWeight="800" fill="#dc2626" textAnchor="middle">
            CD = ?
          </text>
        </svg>
      );

    case "ch4-ltc-4-20-prompt":
      return (
        <svg
          viewBox="0 0 400 195"
          className="w-full max-w-[380px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.31: Tàu ngầm lặn xuống tạo góc 21 độ với mặt biển AB"
        >
          {/* Nền bầu trời và nước biển */}
          <rect x="18" y="18" width="364" height="36" fill="#f0f9ff" rx="6" />
          <rect x="18" y="54" width="364" height="122" fill="#bae6fd" rx="4" />
          <line x1="18" y1="54" x2="382" y2="54" stroke="#0284c7" strokeWidth="2.2" />

          {/* Tam giác vuông ABH: A(58,54), B(320,54), H(320,154) */}
          <line x1="58" y1="54" x2="320" y2="154" stroke="#0f172a" strokeWidth="2.2" />
          {/* Độ sâu BH cần tính (nét liền đỏ) */}
          <line x1="320" y1="54" x2="320" y2="154" stroke="#dc2626" strokeWidth="2.8" />
          <polyline points="306,54 306,68 320,68" fill="none" stroke="#334155" strokeWidth="1.5" />

          {/* Cung góc 21° tại A */}
          <path d="M 110,54 A 52,52 0 0,1 106.5,72.6" fill="none" stroke="#004d95" strokeWidth="2" />
          <text x="116" y="74" fontSize="13" fontWeight="700" fill="#004d95">
            21°
          </text>

          {/* Biểu tượng tàu ngầm nhỏ tại H */}
          <ellipse cx="320" cy="154" rx="22" ry="9" fill="#475569" stroke="#1e293b" strokeWidth="1.5" />
          <rect x="315" y="140" width="9" height="8" rx="2" fill="#475569" />

          {/* Nhãn */}
          <text x="43" y="47" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="325" y="47" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="348" y="160" fontSize="14" fontWeight="800" fill="#0f172a">
            H
          </text>
          <text x="195" y="44" fontSize="12.5" fontWeight="700" fill="#0369a1" textAnchor="middle">
            Mặt biển
          </text>
          <text x="331" y="108" fontSize="15" fontWeight="800" fill="#dc2626">
            ?
          </text>
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 4 — BÀI TẬP CUỐI CHƯƠNG 4 (HÌNH 4.32 – HÌNH 4.38)
    ===================================================================== */
    case "ch4-end-4-21-prompt":
      return (
        <svg
          viewBox="0 0 320 175"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.32: Tam giác vuông có cạnh 3, 4, 5 và góc nhọn alpha"
        >
          {/* Tỉ lệ 3:4:5 chuẩn: A(45,140), B(275,140) [5=230px], C(127.8,29.6) [AC=138=3, BC=184=4] */}
          <polygon
            points="45,140 275,140 127.8,29.6"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          {/* Góc vuông tại C(127.8, 29.6) */}
          <polyline
            points="120.6,39.2 130.2,46.4 137.4,36.8"
            fill="none"
            stroke="#334155"
            strokeWidth="1.5"
          />
          {/* Cung góc alpha tại đỉnh trái */}
          <path
            d="M 80,140 A 35,35 0 0,0 66,112"
            fill="none"
            stroke="#0284c7"
            strokeWidth="2"
          />
          <text x="85" y="131" fontSize="14" fontWeight="700" fontStyle="italic" fill="#0284c7">
            α
          </text>
          <text x="72" y="78" fontSize="13.5" fontWeight="700" fill="#004d95">
            3
          </text>
          <text x="210" y="76" fontSize="13.5" fontWeight="700" fill="#004d95">
            4
          </text>
          <text x="160" y="160" fontSize="13.5" fontWeight="700" fill="#004d95" textAnchor="middle">
            5
          </text>
        </svg>
      );

    case "ch4-end-4-22-prompt":
      return (
        <svg
          viewBox="0 0 300 175"
          className="w-full max-w-[280px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.33: Tam giác MNP vuông tại M"
        >
          <polygon
            points="60,140 250,140 60,38"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          <polyline
            points="60,126 74,126 74,140"
            fill="none"
            stroke="#334155"
            strokeWidth="1.5"
          />
          <text x="44" y="153" fontSize="14.5" fontWeight="800" fill="#0f172a">
            M
          </text>
          <text x="46" y="32" fontSize="14.5" fontWeight="800" fill="#0f172a">
            N
          </text>
          <text x="256" y="153" fontSize="14.5" fontWeight="800" fill="#0f172a">
            P
          </text>
        </svg>
      );

    case "ch4-end-4-23-prompt":
      return (
        <svg
          viewBox="0 0 300 175"
          className="w-full max-w-[280px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.34: Tam giác ABC vuông tại A"
        >
          <polygon
            points="50,140 245,140 245,38"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          <polyline
            points="231,140 231,126 245,126"
            fill="none"
            stroke="#334155"
            strokeWidth="1.5"
          />
          <text x="36" y="153" fontSize="14.5" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="251" y="153" fontSize="14.5" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="241" y="30" fontSize="14.5" fontWeight="800" fill="#0f172a">
            C
          </text>
        </svg>
      );

    case "ch4-end-4-27-prompt":
      return (
        <svg
          viewBox="0 0 360 190"
          className="w-full max-w-[340px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.35: Mặt cắt túp lều hình tam giác cân cao 1,8 m, đáy rộng 4,4 m, góc alpha"
        >
          {/* Tam giác cân: Đỉnh (180,35), trái (48,150), phải (312,150) */}
          <polygon
            points="180,35 48,150 312,150"
            fill="#dbeafe"
            fillOpacity="0.65"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          {/* Đường cao 1,8 m */}
          <line x1="180" y1="35" x2="180" y2="150" stroke="#004d95" strokeWidth="2" strokeDasharray="5 3" />
          <polyline points="180,137 193,137 193,150" fill="none" stroke="#334155" strokeWidth="1.5" />

          {/* Cung góc alpha cần tìm (nét liền đỏ) */}
          <path d="M 272,150 A 40,40 0 0,1 281.8,123.7" fill="none" stroke="#dc2626" strokeWidth="2.3" />
          <text x="245" y="143" fontSize="14" fontWeight="800" fill="#dc2626">
            α = ?
          </text>

          {/* Số đo */}
          <text x="188" y="98" fontSize="13" fontWeight="700" fill="#004d95">
            1,8 m
          </text>
          <line x1="48" y1="168" x2="312" y2="168" stroke="#475569" strokeWidth="1.3" />
          <line x1="48" y1="163" x2="48" y2="173" stroke="#475569" strokeWidth="1.3" />
          <line x1="312" y1="163" x2="312" y2="173" stroke="#475569" strokeWidth="1.3" />
          <text x="180" y="185" fontSize="13.5" fontWeight="700" fill="#004d95" textAnchor="middle">
            4,4 m
          </text>
        </svg>
      );

    case "ch4-end-4-28-prompt":
      return (
        <svg
          viewBox="0 0 400 190"
          className="w-full max-w-[380px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.36: Cây bị gãy tạo với mặt đất góc 20 độ, chắn ngang lối đi 5 m"
        >
          {/* Mặt đất */}
          <line x1="25" y1="150" x2="375" y2="150" stroke="#78350f" strokeWidth="3" />
          {/* Tán lá xanh dọc đoạn thân gãy */}
          <ellipse
            cx="195"
            cy="104"
            rx="82"
            ry="20"
            fill="#86efac"
            fillOpacity="0.6"
            stroke="#15803d"
            strokeWidth="1.2"
            transform="rotate(-20 195 104)"
          />
          {/* Tam giác vuông: Ngọn chạm đất A(62,150), gốc cây B(325,150) [5m=263px], điểm gãy C(325,54.3) [5·tan20°≈95.7px] */}
          {/* Thân cây đứng BC và thân gãy AC cần tính tổng chiều cao (nét liền đỏ) */}
          <line x1="325" y1="150" x2="325" y2="54.3" stroke="#dc2626" strokeWidth="3.2" />
          <line x1="62" y1="150" x2="325" y2="54.3" stroke="#dc2626" strokeWidth="3.2" />
          <line x1="62" y1="150" x2="325" y2="150" stroke="#004d95" strokeWidth="2.2" />
          <polyline points="312,150 312,137 325,137" fill="none" stroke="#334155" strokeWidth="1.5" />

          {/* Cung góc 20° tại ngọn chạm đất */}
          <path d="M 118,150 A 56,56 0 0,0 114.6,130.8" fill="none" stroke="#0284c7" strokeWidth="2" />
          <text x="124" y="142" fontSize="13" fontWeight="700" fill="#0284c7">
            20°
          </text>

          {/* Nhãn */}
          <text x="336" y="106" fontSize="15" fontWeight="800" fill="#dc2626">
            ?
          </text>
          <text x="190" y="84" fontSize="15" fontWeight="800" fill="#dc2626">
            ?
          </text>
          <text x="193" y="172" fontSize="13.5" fontWeight="700" fill="#004d95" textAnchor="middle">
            5 m
          </text>
        </svg>
      );

    case "ch4-end-4-29-prompt":
      return (
        <svg
          viewBox="0 0 280 190"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.37: Tam giác ABC vuông tại A, góc B bằng alpha"
        >
          <polygon
            points="58,155 215,155 215,32"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          <polyline
            points="201,155 201,141 215,141"
            fill="none"
            stroke="#334155"
            strokeWidth="1.5"
          />
          <path
            d="M 92,155 A 34,34 0 0,0 84.8,134"
            fill="none"
            stroke="#0284c7"
            strokeWidth="2"
          />
          <text x="98" y="147" fontSize="14" fontWeight="700" fontStyle="italic" fill="#0284c7">
            α
          </text>
          <text x="42" y="166" fontSize="14.5" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="222" y="166" fontSize="14.5" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="210" y="25" fontSize="14.5" fontWeight="800" fill="#0f172a">
            C
          </text>
        </svg>
      );

    case "ch4-end-4-30-prompt":
      return (
        <svg
          viewBox="0 0 380 220"
          className="w-full max-w-[360px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.38: Mô hình Eratosthenes ước lượng chu vi Trái Đất từ Syene và Alexandria"
        >
          {/* Trái Đất tâm O(135, 130), bán kính R = 74 */}
          <circle cx="135" cy="130" r="74" fill="#38bdf8" fillOpacity="0.28" stroke="#0284c7" strokeWidth="2.2" />
          {/* Mặt Trời góc phải trên */}
          <circle cx="332" cy="36" r="18" fill="#fbbf24" stroke="#f59e0b" strokeWidth="2" />

          {/* Điểm S (Syene) trên đường tròn hướng về Mặt Trời: góc -30° => S(199.1, 93) */}
          {/* Điểm A (Alexandria) trên đường tròn: góc -58° => A(174.2, 67.2), đỉnh tháp H(190.1, 41.8) */}
          {/* Tia nắng 1 chiếu thẳng xuống đáy giếng tại S (đi qua tâm O) */}
          <line x1="135" y1="130" x2="314" y2="44" stroke="#f59e0b" strokeWidth="2" />
          {/* Tia nắng 2 song song đi qua đỉnh tháp H xuống bóng B trên tiếp tuyến tại A */}
          <line x1="158" y1="57" x2="314" y2="22" stroke="#f59e0b" strokeWidth="2" />

          {/* Bán kính OA kéo dài thành tháp AH */}
          <line x1="135" y1="130" x2="190.1" y2="41.8" stroke="#0f172a" strokeWidth="2" />
          {/* Tháp AH nổi bật màu đỏ */}
          <line x1="174.2" y1="67.2" x2="190.1" y2="41.8" stroke="#dc2626" strokeWidth="3.2" />
          {/* Bóng AB trên mặt đất */}
          <line x1="174.2" y1="67.2" x2="158" y2="57" stroke="#004d95" strokeWidth="2.6" />

          {/* Cung AS = 800 km màu đỏ */}
          <path d="M 174.2,67.2 A 74,74 0 0,1 199.1,93" fill="none" stroke="#dc2626" strokeWidth="3" />

          {/* Cung góc bằng nhau tại O và H */}
          <path d="M 150,106 A 28,28 0 0,1 160.2,117.8" fill="none" stroke="#dc2626" strokeWidth="2" />

          {/* Các điểm */}
          <circle cx="135" cy="130" r="3" fill="#0f172a" />
          <circle cx="199.1" cy="93" r="3" fill="#0f172a" />
          <circle cx="174.2" cy="67.2" r="3" fill="#0f172a" />
          <circle cx="190.1" cy="41.8" r="2.8" fill="#dc2626" />

          <text x="120" y="146" fontSize="13.5" fontWeight="800" fill="#0f172a">
            O
          </text>
          <text x="206" y="102" fontSize="13.5" fontWeight="800" fill="#0f172a">
            S
          </text>
          <text x="179" y="75" fontSize="13" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="145" y="54" fontSize="13" fontWeight="800" fill="#004d95">
            B
          </text>
          <text x="192" y="34" fontSize="13.5" fontWeight="800" fill="#dc2626">
            H
          </text>
          <text x="202" y="72" fontSize="11.5" fontWeight="700" fill="#dc2626">
            800 km
          </text>
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 5 — BÀI 13: MỞ ĐẦU VỀ ĐƯỜNG TRÒN
    ===================================================================== */
    case "ch5-b13-vi-tri-diem":
      return (
        <svg
          viewBox="0 0 320 205"
          className="w-full max-w-[310px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa vị trí tương đối của điểm và đường tròn (O; R)"
        >
          {/* Đường tròn (O; R) tâm O(135, 105), R = 70 */}
          <circle
            cx="135"
            cy="105"
            r="70"
            fill="#f0f9ff"
            stroke="#004d95"
            strokeWidth="2.3"
          />
          <circle cx="135" cy="105" r="3.2" fill="#0f172a" />
          <text x="122" y="121" fontSize="13.5" fontWeight="800" fill="#0f172a">
            O
          </text>

          {/* Bán kính R */}
          <line x1="135" y1="105" x2="184.5" y2="55.5" stroke="#004d95" strokeWidth="1.8" />
          <text x="150" y="76" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#004d95">
            R
          </text>

          {/* M1 nằm trong (OM1 < R) */}
          <circle cx="96" cy="86" r="3.5" fill="#059669" />
          <text x="72" y="81" fontSize="12.5" fontWeight="800" fill="#059669">
            M₁ (trong)
          </text>

          {/* M2 nằm trên (OM2 = R) */}
          <circle cx="184.5" cy="55.5" r="3.8" fill="#004d95" />
          <text x="192" y="52" fontSize="12.5" fontWeight="800" fill="#004d95">
            M₂ (trên)
          </text>

          {/* M3 nằm ngoài (OM3 > R) */}
          <circle cx="242" cy="128" r="3.8" fill="#dc2626" />
          <text x="234" y="148" fontSize="12.5" fontWeight="800" fill="#dc2626" textAnchor="middle">
            M₃ (ngoài)
          </text>
        </svg>
      );

    case "ch5-b13-doi-xung":
      return (
        <svg
          viewBox="0 0 320 205"
          className="w-full max-w-[310px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa tâm đối xứng O và trục đối xứng d của đường tròn"
        >
          {/* Đường tròn (O) tâm O(160, 102), R = 72 */}
          <circle
            cx="160"
            cy="102"
            r="72"
            fill="#f8fafc"
            stroke="#0f172a"
            strokeWidth="2.2"
          />
          {/* Trục đối xứng d đi qua tâm O */}
          <line x1="48" y1="102" x2="274" y2="102" stroke="#004d95" strokeWidth="2" />
          <text x="266" y="94" fontSize="13.5" fontWeight="800" fontStyle="italic" fill="#004d95">
            d
          </text>

          {/* M(211, 51) [góc -45°], N đối xứng qua O -> (109, 153), P đối xứng qua d -> (211, 153), H(211, 102) */}
          <line x1="109" y1="153" x2="211" y2="51" stroke="#dc2626" strokeWidth="1.9" />
          <line x1="211" y1="51" x2="211" y2="153" stroke="#059669" strokeWidth="1.9" />
          <polyline points="200,102 200,91 211,91" fill="none" stroke="#334155" strokeWidth="1.4" />

          {/* Các điểm */}
          <circle cx="160" cy="102" r="3.2" fill="#0f172a" />
          <circle cx="211" cy="51" r="3.5" fill="#0f172a" />
          <circle cx="109" cy="153" r="3.5" fill="#dc2626" />
          <circle cx="211" cy="153" r="3.5" fill="#059669" />

          <text x="148" y="96" fontSize="13.5" fontWeight="800" fill="#0f172a">
            O
          </text>
          <text x="218" y="47" fontSize="13.5" fontWeight="800" fill="#0f172a">
            M
          </text>
          <text x="92" y="164" fontSize="13.5" fontWeight="800" fill="#dc2626">
            N
          </text>
          <text x="218" y="164" fontSize="13.5" fontWeight="800" fill="#059669">
            P
          </text>
          <text x="218" y="116" fontSize="12.5" fontWeight="700" fill="#475569">
            H
          </text>
        </svg>
      );

    case "ch5-b13-5-1-sol":
      return (
        <svg
          viewBox="0 0 320 275"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.1: Đường tròn (O; căn 5) và các điểm M(0; 2), N(0; -3), P(2; -1) trên mặt phẳng Oxy"
        >
          {/* Gốc O(150, 125), 1 đơn vị = 34px => R = √5 ≈ 2.236 * 34 = 76px */}
          {/* Lưới ô tọa độ */}
          {[-3, -2, -1, 1, 2, 3].map((k) => (
            <g key={k}>
              <line
                x1={150 + k * 34}
                y1="20"
                x2={150 + k * 34}
                y2="255"
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <line
                x1="36"
                y1={125 - k * 34}
                x2="275"
                y2={125 - k * 34}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
            </g>
          ))}

          {/* Trục Ox và Oy */}
          <line x1="32" y1="125" x2="282" y2="125" stroke="#334155" strokeWidth="1.6" />
          <line x1="150" y1="258" x2="150" y2="14" stroke="#334155" strokeWidth="1.6" />
          <polygon points="282,125 274,121 274,129" fill="#334155" />
          <polygon points="150,14 146,22 154,22" fill="#334155" />
          <text x="276" y="117" fontSize="13" fontWeight="700" fontStyle="italic" fill="#334155">
            x
          </text>
          <text x="158" y="23" fontSize="13" fontWeight="700" fontStyle="italic" fill="#334155">
            y
          </text>
          <text x="137" y="140" fontSize="12.5" fontWeight="800" fill="#0f172a">
            O
          </text>

          {/* Đường tròn (O; √5) */}
          <circle
            cx="150"
            cy="125"
            r="76"
            fill="#e0f2fe"
            fillOpacity="0.35"
            stroke="#004d95"
            strokeWidth="2.2"
          />

          {/* Đoạn OP = √5 */}
          <line x1="150" y1="125" x2="218" y2="159" stroke="#004d95" strokeWidth="1.8" />
          <SvgSqrt x={178} y={139} radicand="5" color="#004d95" fontSize={13} />

          {/* Điểm M(0; 2) -> (150, 57) nằm trong */}
          <circle cx="150" cy="57" r="4" fill="#059669" />
          <text x="158" y="61" fontSize="12.5" fontWeight="800" fill="#059669">
            M(0; 2)
          </text>

          {/* Điểm P(2; -1) -> (218, 159) nằm trên */}
          <line x1="218" y1="125" x2="218" y2="159" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
          <line x1="150" y1="159" x2="218" y2="159" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
          <circle cx="218" cy="159" r="4.2" fill="#004d95" />
          <text x="225" y="170" fontSize="12.5" fontWeight="800" fill="#004d95">
            P(2; -1)
          </text>

          {/* Điểm N(0; -3) -> (150, 227) nằm ngoài */}
          <circle cx="150" cy="227" r="4.2" fill="#dc2626" />
          <text x="158" y="232" fontSize="12.5" fontWeight="800" fill="#dc2626">
            N(0; -3)
          </text>

          {/* Nhãn số trên trục */}
          <text x="215" y="119" fontSize="11" fill="#475569">2</text>
          <text x="135" y="163" fontSize="11" fill="#475569">-1</text>
        </svg>
      );

    case "ch5-b13-5-2-sol":
      return (
        <svg
          viewBox="0 0 320 215"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.2: Đường tròn tâm O ngoại tiếp tam giác ABC vuông tại A (AB = 3 cm, AC = 4 cm)"
        >
          {/* Đường tròn tâm O(160, 110), bán kính R = 80 (tỉ lệ 5cm = 160px => 1cm = 32px)
              B(80, 110), C(240, 110), A(117.6, 42.2) [AB = 96px = 3cm, AC = 128px = 4cm] */}
          <circle
            cx="160"
            cy="110"
            r="80"
            fill="#f0f9ff"
            fillOpacity="0.4"
            stroke="#004d95"
            strokeWidth="2"
          />
          <polygon
            points="117.6,42.2 80,110 240,110"
            fill="#ffffff"
            fillOpacity="0.7"
            stroke="#0f172a"
            strokeWidth="2.1"
          />
          {/* Góc vuông tại A(117.6, 42.2) */}
          <polyline
            points="111.7,52.8 122.3,58.7 128.2,48.1"
            fill="none"
            stroke="#334155"
            strokeWidth="1.5"
          />
          {/* Bán kính OA = R = ? (nét liền đỏ) */}
          <line x1="160" y1="110" x2="117.6" y2="42.2" stroke="#dc2626" strokeWidth="2.6" />
          <circle cx="160" cy="110" r="3.2" fill="#0f172a" />

          {/* Đỉnh */}
          <text x="110" y="34" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="63" y="115" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="247" y="115" fontSize="14" fontWeight="800" fill="#0f172a">
            C
          </text>
          <text x="156" y="128" fontSize="13.5" fontWeight="800" fill="#0f172a">
            O
          </text>

          {/* Số liệu */}
          <text x="64" y="74" fontSize="12.5" fontWeight="700" fill="#004d95">
            3 cm
          </text>
          <text x="188" y="68" fontSize="12.5" fontWeight="700" fill="#004d95">
            4 cm
          </text>
          <text x="142" y="84" fontSize="13.5" fontWeight="800" fill="#dc2626">
            R = ?
          </text>
        </svg>
      );

    case "ch5-b13-5-3-sol":
      return (
        <svg
          viewBox="0 0 340 215"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.3: Hình chữ nhật ABCD nội tiếp đường tròn (O) đối xứng qua đường thẳng d"
        >
          {/* Đường tròn (O) tâm O(170, 108), R = 82 */}
          <circle cx="170" cy="108" r="82" fill="#f8fafc" stroke="#004d95" strokeWidth="2.1" />
          {/* Đường thẳng d đi qua tâm O nằm ngang */}
          <line x1="48" y1="108" x2="294" y2="108" stroke="#0284c7" strokeWidth="1.9" />
          <text x="286" y="100" fontSize="13.5" fontWeight="800" fontStyle="italic" fill="#0284c7">
            d
          </text>

          {/* Hình chữ nhật ABCD: A(104, 59), B(104, 157), C(236, 157), D(236, 59) */}
          <rect
            x="104"
            y="59"
            width="132"
            height="98"
            fill="#e0f2fe"
            fillOpacity="0.35"
            stroke="#0f172a"
            strokeWidth="2.1"
          />
          {/* Hai đường chéo AC, BD cắt nhau tại O */}
          <line x1="104" y1="59" x2="236" y2="157" stroke="#64748b" strokeWidth="1.6" />
          <line x1="104" y1="157" x2="236" y2="59" stroke="#64748b" strokeWidth="1.6" />

          {/* Ký hiệu vuông góc của d với AB và CD */}
          <polyline points="104,97 115,97 115,108" fill="none" stroke="#334155" strokeWidth="1.4" />
          <polyline points="225,108 225,97 236,97" fill="none" stroke="#334155" strokeWidth="1.4" />

          <circle cx="170" cy="108" r="3.2" fill="#0f172a" />
          <text x="166" y="125" fontSize="13" fontWeight="800" fill="#0f172a">
            O
          </text>
          <text x="88" y="54" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="88" y="170" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="242" y="170" fontSize="14" fontWeight="800" fill="#0f172a">
            C
          </text>
          <text x="242" y="54" fontSize="14" fontWeight="800" fill="#0f172a">
            D
          </text>
        </svg>
      );

    case "ch5-b13-5-4-sol":
      return (
        <svg
          viewBox="0 0 320 220"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.4: Đường tròn tâm E ngoại tiếp hình vuông ABCD cạnh 3 cm"
        >
          {/* Đường tròn tâm E(160, 110), R = 82 */}
          <circle cx="160" cy="110" r="82" fill="#f0f9ff" fillOpacity="0.4" stroke="#004d95" strokeWidth="2.1" />
          {/* Hình vuông ABCD nội tiếp: cạnh = 82*√2 ≈ 116 => nửa cạnh 58 */}
          <rect
            x="102"
            y="52"
            width="116"
            height="116"
            fill="#ffffff"
            fillOpacity="0.65"
            stroke="#0f172a"
            strokeWidth="2.1"
          />
          {/* Hai đường chéo AC, BD */}
          <line x1="102" y1="52" x2="218" y2="168" stroke="#64748b" strokeWidth="1.6" />
          <line x1="218" y1="52" x2="102" y2="168" stroke="#64748b" strokeWidth="1.6" />
          {/* Bán kính EA = R = ? (nét liền đỏ) */}
          <line x1="160" y1="110" x2="102" y2="52" stroke="#dc2626" strokeWidth="2.6" />

          <circle cx="160" cy="110" r="3.2" fill="#0f172a" />
          <text x="155" y="127" fontSize="13.5" fontWeight="800" fill="#0f172a">
            E
          </text>
          <text x="86" y="48" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="223" y="48" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="223" y="179" fontSize="14" fontWeight="800" fill="#0f172a">
            C
          </text>
          <text x="86" y="179" fontSize="14" fontWeight="800" fill="#0f172a">
            D
          </text>

          <text x="160" y="44" fontSize="12.5" fontWeight="700" fill="#004d95" textAnchor="middle">
            3 cm
          </text>
          <text x="135" y="76" fontSize="13" fontWeight="800" fill="#dc2626">
            R = ?
          </text>
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 5 — BÀI 14: CUNG VÀ DÂY CỦA MỘT ĐƯỜNG TRÒN
    ===================================================================== */
    case "ch5-b14-day-duong-kinh":
      return (
        <svg
          viewBox="0 0 300 205"
          className="w-full max-w-[290px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa dây CD và đường kính AB của đường tròn (O)"
        >
          <circle cx="150" cy="105" r="76" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.2" />
          {/* Đường kính AB đi qua tâm O */}
          <line x1="74" y1="105" x2="226" y2="105" stroke="#004d95" strokeWidth="2.4" />
          {/* Dây cung CD không đi qua tâm */}
          <line x1="86" y1="64" x2="188" y2="39" stroke="#dc2626" strokeWidth="2.4" />

          <circle cx="150" cy="105" r="3.2" fill="#0f172a" />
          <text x="145" y="124" fontSize="13.5" fontWeight="800" fill="#0f172a">
            O
          </text>
          <text x="58" y="110" fontSize="14" fontWeight="800" fill="#004d95">
            A
          </text>
          <text x="232" y="110" fontSize="14" fontWeight="800" fill="#004d95">
            B
          </text>
          <text x="70" y="62" fontSize="14" fontWeight="800" fill="#dc2626">
            C
          </text>
          <text x="193" y="34" fontSize="14" fontWeight="800" fill="#dc2626">
            D
          </text>
          <text x="140" y="68" fontSize="11.5" fontWeight="700" fill="#dc2626">
            Dây CD
          </text>
          <text x="180" y="122" fontSize="11.5" fontWeight="700" fill="#004d95">
            Đường kính
          </text>
        </svg>
      );

    case "ch5-b14-goc-o-tam":
      return (
        <svg
          viewBox="0 0 300 205"
          className="w-full max-w-[290px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa góc ở tâm AOB, cung nhỏ AmB và cung lớn AnB"
        >
          {/* Cung lớn AnB màu xanh dương */}
          <circle cx="150" cy="105" r="74" fill="#f8fafc" stroke="#004d95" strokeWidth="2.2" />
          {/* A(102.4, 48.3) [góc -130°], B(206.7, 57.4) [góc -40°] => góc ở tâm 90° */}
          {/* Cung nhỏ AmB tô nét liền đỏ nổi bật */}
          <path d="M 102.4,48.3 A 74,74 0 0,1 206.7,57.4" fill="none" stroke="#dc2626" strokeWidth="3.2" />
          <line x1="150" y1="105" x2="102.4" y2="48.3" stroke="#0f172a" strokeWidth="2" />
          <line x1="150" y1="105" x2="206.7" y2="57.4" stroke="#0f172a" strokeWidth="2" />
          {/* Cung góc ở tâm */}
          <path d="M 134,86 A 25,25 0 0,1 169,89" fill="none" stroke="#dc2626" strokeWidth="2" />

          <circle cx="150" cy="105" r="3.2" fill="#0f172a" />
          <text x="145" y="123" fontSize="13.5" fontWeight="800" fill="#0f172a">
            O
          </text>
          <text x="86" y="45" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="213" y="54" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="155" y="24" fontSize="12" fontWeight="700" fill="#dc2626" textAnchor="middle">
            m (cung nhỏ)
          </text>
          <text x="150" y="196" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="middle">
            n (cung lớn)
          </text>
        </svg>
      );

    case "ch5-b14-5-5-sol":
      return (
        <svg
          viewBox="0 0 340 185"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.5: Nửa đường tròn đường kính AB, điểm M và khoảng cách MH vuông góc AB"
        >
          {/* Nửa đường tròn tâm O(170, 145), bán kính R = 105 */}
          <path
            d="M 65,145 A 105,105 0 0,1 275,145 Z"
            fill="#f0f9ff"
            stroke="#004d95"
            strokeWidth="2.2"
          />
          {/* M(235, 62.6) trên nửa đường tròn, H(235, 145) */}
          <line x1="170" y1="145" x2="235" y2="62.6" stroke="#0f172a" strokeWidth="2" />
          <line x1="235" y1="62.6" x2="235" y2="145" stroke="#dc2626" strokeWidth="2.6" />
          <polyline points="222,145 222,132 235,132" fill="none" stroke="#334155" strokeWidth="1.5" />

          <circle cx="170" cy="145" r="3.2" fill="#0f172a" />
          <circle cx="235" cy="62.6" r="3.5" fill="#0f172a" />
          <text x="48" y="152" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="281" y="152" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="165" y="164" fontSize="13.5" fontWeight="800" fill="#0f172a">
            O
          </text>
          <text x="230" y="164" fontSize="13.5" fontWeight="800" fill="#0f172a">
            H
          </text>
          <text x="242" y="57" fontSize="14" fontWeight="800" fill="#0f172a">
            M
          </text>
          <text x="190" y="96" fontSize="13" fontWeight="700" fontStyle="italic" fill="#004d95">
            R
          </text>
        </svg>
      );

    case "ch5-b14-5-6-sol":
      return (
        <svg
          viewBox="0 0 320 215"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.6: Đường tròn (O; 5 cm), dây AB = 6 cm, khoảng cách OH vuông góc AB"
        >
          {/* Đường tròn tâm O(160, 108), R = 82 */}
          <circle cx="160" cy="108" r="82" fill="#f8fafc" stroke="#004d95" strokeWidth="2.1" />
          {/* Tỉ lệ 3-4-5: OH = 4/5 * 82 = 65.6, AH = 3/5 * 82 = 49.2 => H(160, 173.6), A(110.8, 173.6), B(209.2, 173.6) */}
          <line x1="110.8" y1="173.6" x2="209.2" y2="173.6" stroke="#0f172a" strokeWidth="2.2" />
          <line x1="160" y1="108" x2="110.8" y2="173.6" stroke="#0f172a" strokeWidth="2" />
          <line x1="160" y1="108" x2="209.2" y2="173.6" stroke="#0f172a" strokeWidth="2" />
          {/* Khoảng cách OH cần tính (nét liền đỏ) */}
          <line x1="160" y1="108" x2="160" y2="173.6" stroke="#dc2626" strokeWidth="2.6" />
          <polyline points="160,162 171,162 171,173.6" fill="none" stroke="#334155" strokeWidth="1.4" />

          {/* Cung góc alpha = ∠AOH */}
          <path d="M 145,128 A 25,25 0 0,0 160,133" fill="none" stroke="#0284c7" strokeWidth="2" />
          <text x="145" y="146" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#0284c7">
            α
          </text>

          <circle cx="160" cy="108" r="3.2" fill="#0f172a" />
          <text x="155" y="98" fontSize="14" fontWeight="800" fill="#0f172a">
            O
          </text>
          <text x="95" y="185" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="215" y="185" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="156" y="191" fontSize="13.5" fontWeight="800" fill="#0f172a">
            H
          </text>

          <text x="115" y="135" fontSize="12.5" fontWeight="700" fill="#004d95" textAnchor="end">
            5 cm
          </text>
          <text x="167" y="146" fontSize="14" fontWeight="800" fill="#dc2626">
            ?
          </text>
          <text x="160" y="207" fontSize="12.5" fontWeight="700" fill="#004d95" textAnchor="middle">
            AB = 6 cm
          </text>
        </svg>
      );

    case "ch5-b14-5-7-sol":
      return (
        <svg
          viewBox="0 0 320 215"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.7: Tâm O cách dây AB 3 cm, cung nhỏ AB bằng 100 độ, tính bán kính R"
        >
          {/* Tâm O(160, 108), R = 82; ∠AOB = 100° => nửa góc 50° => OH = 82*cos50° ≈ 52.7, AH = 82*sin50° ≈ 62.8 */}
          <circle cx="160" cy="108" r="82" fill="#f8fafc" stroke="#004d95" strokeWidth="2.1" />
          <line x1="97.2" y1="160.7" x2="222.8" y2="160.7" stroke="#0f172a" strokeWidth="2.2" />
          {/* Bán kính OA = R = ? (nét liền đỏ) */}
          <line x1="160" y1="108" x2="97.2" y2="160.7" stroke="#dc2626" strokeWidth="2.6" />
          <line x1="160" y1="108" x2="222.8" y2="160.7" stroke="#0f172a" strokeWidth="2" />
          {/* Khoảng cách OH = 3 cm */}
          <line x1="160" y1="108" x2="160" y2="160.7" stroke="#004d95" strokeWidth="2" />
          <polyline points="160,149 171,149 171,160.7" fill="none" stroke="#334155" strokeWidth="1.4" />

          {/* Cung góc ở tâm 100° */}
          <path d="M 140.8,124.1 A 25,25 0 0,0 179.2,124.1" fill="none" stroke="#0284c7" strokeWidth="2" />
          <text x="160" y="96" fontSize="13.5" fontWeight="800" fill="#0f172a" textAnchor="middle">
            O
          </text>
          <text x="82" y="172" fontSize="14" fontWeight="800" fill="#0f172a">
            A
          </text>
          <text x="229" y="172" fontSize="14" fontWeight="800" fill="#0f172a">
            B
          </text>
          <text x="155" y="177" fontSize="13.5" fontWeight="800" fill="#0f172a">
            H
          </text>

          <text x="115" y="128" fontSize="13.5" fontWeight="800" fill="#dc2626" textAnchor="end">
            R = ?
          </text>
          <text x="167" y="140" fontSize="12" fontWeight="700" fill="#004d95">
            3 cm
          </text>
          <text x="160" y="206" fontSize="12.5" fontWeight="700" fill="#0284c7" textAnchor="middle">
            sđ cung AB = 100°
          </text>
        </svg>
      );

    case "ch5-b14-5-8-prompt":
      return (
        <svg
          viewBox="0 0 220 220"
          className="w-full max-w-[210px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.12: Mặt đồng hồ tròn với 12 số và 60 vạch chia phút"
        >
          {/* Viền đồng hồ màu đỏ giống Hình 5.12 SGK */}
          <circle cx="110" cy="110" r="96" fill="#dc2626" stroke="#991b1b" strokeWidth="3" />
          <circle cx="110" cy="110" r="84" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />

          {/* 60 vạch chia phút */}
          {Array.from({ length: 60 }).map((_, i) => {
            const angle = (i * 6 - 90) * (Math.PI / 180);
            const isHour = i % 5 === 0;
            const r1 = isHour ? 73 : 76.5;
            const r2 = 81;
            return (
              <line
                key={i}
                x1={110 + r1 * Math.cos(angle)}
                y1={110 + r1 * Math.sin(angle)}
                x2={110 + r2 * Math.cos(angle)}
                y2={110 + r2 * Math.sin(angle)}
                stroke="#0f172a"
                strokeWidth={isHour ? 2.2 : 1}
              />
            );
          })}

          {/* 12 chữ số giờ */}
          {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((num, idx) => {
            const angle = (idx * 30 - 90) * (Math.PI / 180);
            const r = 61;
            return (
              <text
                key={num}
                x={110 + r * Math.cos(angle)}
                y={110 + r * Math.sin(angle) + 4.5}
                fontSize="13"
                fontWeight="700"
                fill="#0f172a"
                textAnchor="middle"
              >
                {num}
              </text>
            );
          })}

          {/* Kim giờ (hướng ~10h10) và kim phút (hướng số 2) giống Hình 5.12 */}
          <line x1="110" y1="110" x2="72" y2="88" stroke="#0f172a" strokeWidth="4.2" strokeLinecap="round" />
          <line x1="110" y1="110" x2="162" y2="80" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
          {/* Kim giây mỏng màu đỏ */}
          <line x1="110" y1="110" x2="80" y2="156" stroke="#dc2626" strokeWidth="1.5" strokeLinecap="round" />
          <circle cx="110" cy="110" r="5" fill="#0f172a" />
          <circle cx="110" cy="110" r="2" fill="#ffffff" />
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 5 — BÀI 15: ĐỘ DÀI CUNG TRÒN, HÌNH QUẠT TRÒN & VÀNH KHUYÊN
    ===================================================================== */
    case "ch5-b15-do-dai-cung":
      return (
        <svg
          viewBox="0 0 280 200"
          className="w-full max-w-[270px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa độ dài l của cung tròn số đo n độ trên đường tròn (O; R)"
        >
          <circle cx="140" cy="105" r="74" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.8" />
          {/* Cung n° từ góc -135° đến -45° */}
          <path d="M 87.7,52.7 A 74,74 0 0,1 192.3,52.7" fill="none" stroke="#dc2626" strokeWidth="3.4" />
          <line x1="140" y1="105" x2="87.7" y2="52.7" stroke="#004d95" strokeWidth="2" />
          <line x1="140" y1="105" x2="192.3" y2="52.7" stroke="#004d95" strokeWidth="2" />
          <path d="M 122.3,87.3 A 25,25 0 0,1 157.7,87.3" fill="none" stroke="#dc2626" strokeWidth="2" />

          <circle cx="140" cy="105" r="3" fill="#0f172a" />
          <text x="135" y="122" fontSize="13.5" fontWeight="800" fill="#0f172a">
            O
          </text>
          <text x="140" y="74" fontSize="13" fontWeight="700" fill="#dc2626" textAnchor="middle">
            n°
          </text>
          <text x="140" y="23" fontSize="14" fontWeight="800" fontStyle="italic" fill="#dc2626" textAnchor="middle">
            l
          </text>
          <text x="172" y="88" fontSize="13.5" fontWeight="700" fontStyle="italic" fill="#004d95">
            R
          </text>
        </svg>
      );

    case "ch5-b15-quat-vanh-khuyen":
      return (
        <svg
          viewBox="0 0 400 190"
          className="w-full max-w-[390px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa hình quạt tròn và hình vành khuyên"
        >
          {/* Trái: Hình quạt tròn */}
          <g transform="translate(10, 8)">
            <circle cx="90" cy="82" r="64" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.6" />
            <path
              d="M 90,82 L 44.7,36.7 A 64,64 0 0,1 135.3,36.7 Z"
              fill="#bae6fd"
              stroke="#004d95"
              strokeWidth="2.2"
            />
            <circle cx="90" cy="82" r="2.8" fill="#0f172a" />
            <text x="85" y="99" fontSize="12.5" fontWeight="800" fill="#0f172a">
              O
            </text>
            <text x="90" y="53" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="middle">
              n°
            </text>
            <text x="119" y="69" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#004d95">
              R
            </text>
            <text x="90" y="168" fontSize="12" fontWeight="700" fill="#475569" textAnchor="middle">
              Hình quạt tròn
            </text>
          </g>

          {/* Phải: Hình vành khuyên */}
          <g transform="translate(210, 8)">
            <circle cx="90" cy="82" r="64" fill="#a7f3d0" stroke="#059669" strokeWidth="2.2" />
            <circle cx="90" cy="82" r="36" fill="#ffffff" stroke="#004d95" strokeWidth="2" />
            <line x1="90" y1="82" x2="126" y2="82" stroke="#004d95" strokeWidth="1.8" />
            <line x1="90" y1="82" x2="44.7" y2="36.7" stroke="#059669" strokeWidth="1.8" />
            <circle cx="90" cy="82" r="2.8" fill="#0f172a" />
            <text x="85" y="99" fontSize="12.5" fontWeight="800" fill="#0f172a">
              O
            </text>
            <text x="108" y="76" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#004d95">
              r
            </text>
            <text x="58" y="65" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#047857">
              R
            </text>
            <text x="90" y="168" fontSize="12" fontWeight="700" fill="#475569" textAnchor="middle">
              Hình vành khuyên
            </text>
          </g>
        </svg>
      );

    case "ch5-b15-5-9-sol":
      return (
        <svg
          viewBox="0 0 420 205"
          className="w-full max-w-[400px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.9: Hai trường hợp tam giác ABC cân tại A nội tiếp đường tròn (O; 4 cm)"
        >
          {/* TH1: A nằm trên cung lớn BC */}
          <g transform="translate(15, 8)">
            <circle cx="95" cy="92" r="68" fill="#f8fafc" stroke="#004d95" strokeWidth="2" />
            {/* Cung nhỏ BC = 70° ở đáy: B(56, 147.7), C(134, 147.7); A đỉnh trên (95, 24) */}
            <polygon points="95,24 56,147.7 134,147.7" fill="#e0f2fe" fillOpacity="0.45" stroke="#0f172a" strokeWidth="2" />
            <line x1="95" y1="92" x2="56" y2="147.7" stroke="#64748b" strokeWidth="1.5" />
            <line x1="95" y1="92" x2="134" y2="147.7" stroke="#64748b" strokeWidth="1.5" />
            <path d="M 81,112 A 24,24 0 0,0 109,112" fill="none" stroke="#0284c7" strokeWidth="1.8" />
            <text x="95" y="128" fontSize="11.5" fontWeight="700" fill="#0284c7" textAnchor="middle">
              70°
            </text>
            <circle cx="95" cy="92" r="2.8" fill="#0f172a" />
            <text x="90" y="18" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
            <text x="41" y="158" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
            <text x="139" y="158" fontSize="13.5" fontWeight="800" fill="#0f172a">C</text>
            <text x="102" y="92" fontSize="12.5" fontWeight="800" fill="#0f172a">O</text>
            <text x="95" y="186" fontSize="11.5" fontWeight="700" fill="#475569" textAnchor="middle">
              TH1: A trên cung lớn BC
            </text>
          </g>

          {/* TH2: A nằm trên cung nhỏ BC */}
          <g transform="translate(215, 8)">
            <circle cx="95" cy="92" r="68" fill="#f8fafc" stroke="#004d95" strokeWidth="2" />
            {/* Cung nhỏ BC = 70° ở đáy: B(56, 147.7), C(134, 147.7); A đỉnh đáy (95, 160) */}
            <polygon points="95,160 56,147.7 134,147.7" fill="#fee2e2" fillOpacity="0.65" stroke="#0f172a" strokeWidth="2" />
            <line x1="95" y1="92" x2="56" y2="147.7" stroke="#64748b" strokeWidth="1.5" />
            <line x1="95" y1="92" x2="134" y2="147.7" stroke="#64748b" strokeWidth="1.5" />
            <line x1="95" y1="92" x2="95" y2="160" stroke="#64748b" strokeWidth="1.5" />
            <circle cx="95" cy="92" r="2.8" fill="#0f172a" />
            <text x="90" y="173" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
            <text x="41" y="158" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
            <text x="139" y="158" fontSize="13.5" fontWeight="800" fill="#0f172a">C</text>
            <text x="102" y="90" fontSize="12.5" fontWeight="800" fill="#0f172a">O</text>
            <text x="95" y="186" fontSize="11.5" fontWeight="700" fill="#475569" textAnchor="middle">
              TH2: A trên cung nhỏ BC
            </text>
          </g>
        </svg>
      );

    case "ch5-b15-5-10-sol":
      return (
        <svg
          viewBox="0 0 280 185"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.10: Hình quạt tròn bán kính 4 cm, góc ở tâm 36 độ"
        >
          {/* Quạt tròn tâm O(55, 130), bán kính R = 165px, góc 36° (từ 0° lên -36°) */}
          <path
            d="M 55,130 L 220,130 A 165,165 0 0,0 188.5,33 Z"
            fill="#fee2e2"
            fillOpacity="0.6"
            stroke="#dc2626"
            strokeWidth="2.4"
          />
          <path d="M 95,130 A 40,40 0 0,0 87.4,106.5" fill="none" stroke="#004d95" strokeWidth="2" />
          <circle cx="55" cy="130" r="3" fill="#0f172a" />
          <text x="40" y="142" fontSize="13.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="100" y="122" fontSize="13" fontWeight="700" fill="#004d95">36°</text>
          <text x="138" y="150" fontSize="13" fontWeight="700" fill="#004d95" textAnchor="middle">
            4 cm
          </text>
          <text x="164" y="102" fontSize="14.5" fontWeight="800" fill="#dc2626">
            S = ?
          </text>
        </svg>
      );

    case "ch5-b15-5-11-sol":
      return (
        <svg
          viewBox="0 0 260 200"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.11: Hình vành khuyên giữa hai đường tròn đồng tâm bán kính 6 cm và 4 cm"
        >
          <circle cx="130" cy="100" r="78" fill="#fee2e2" fillOpacity="0.65" stroke="#dc2626" strokeWidth="2.4" />
          <circle cx="130" cy="100" r="52" fill="#ffffff" stroke="#004d95" strokeWidth="2" />
          <line x1="130" y1="100" x2="182" y2="100" stroke="#004d95" strokeWidth="2" />
          <line x1="130" y1="100" x2="74.8" y2="44.8" stroke="#dc2626" strokeWidth="2" />
          <circle cx="130" cy="100" r="3" fill="#0f172a" />
          <text x="125" y="116" fontSize="13" fontWeight="800" fill="#0f172a">O</text>
          <text x="155" y="94" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="middle">
            4 cm
          </text>
          <text x="92" y="76" fontSize="12" fontWeight="700" fill="#dc2626">
            6 cm
          </text>
          <text x="130" y="169" fontSize="13.5" fontWeight="800" fill="#dc2626" textAnchor="middle">
            S = ?
          </text>
        </svg>
      );

    case "ch5-b15-5-12-prompt":
      return (
        <svg
          viewBox="0 0 420 205"
          className="w-full max-w-[400px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.18: Hai chiếc bánh pizza đường kính 16 cm chia 6 miếng và đường kính 18 cm chia 8 miếng"
        >
          {/* Pizza 1: đường kính 16 cm, chia 6 miếng */}
          <g transform="translate(15, 8)">
            <circle cx="88" cy="86" r="64" fill="#fde68a" stroke="#b45309" strokeWidth="4" />
            {/* 1 miếng quạt nổi bật (60°) */}
            <path d="M 88,86 L 152,86 A 64,64 0 0,0 120,30.6 Z" fill="#fca5a5" stroke="#dc2626" strokeWidth="2.2" />
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1="88"
                  y1="86"
                  x2={88 + 64 * Math.cos(rad)}
                  y2={86 + 64 * Math.sin(rad)}
                  stroke="#92400e"
                  strokeWidth="1.5"
                />
              );
            })}
            <text x="118" y="74" fontSize="12.5" fontWeight="800" fill="#b91c1c">
              S₁
            </text>
            <text x="88" y="172" fontSize="12" fontWeight="700" fill="#0f172a" textAnchor="middle">
              d = 16 cm (6 miếng)
            </text>
          </g>

          {/* Pizza 2: đường kính 18 cm, chia 8 miếng */}
          <g transform="translate(215, 8)">
            <circle cx="96" cy="86" r="72" fill="#fde68a" stroke="#b45309" strokeWidth="4" />
            {/* 1 miếng quạt nổi bật (45°) */}
            <path d="M 96,86 L 168,86 A 72,72 0 0,0 146.9,35.1 Z" fill="#fca5a5" stroke="#dc2626" strokeWidth="2.2" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              return (
                <line
                  key={deg}
                  x1="96"
                  y1="86"
                  x2={96 + 72 * Math.cos(rad)}
                  y2={86 + 72 * Math.sin(rad)}
                  stroke="#92400e"
                  strokeWidth="1.5"
                />
              );
            })}
            <text x="132" y="74" fontSize="12.5" fontWeight="800" fill="#b91c1c">
              S₂
            </text>
            <text x="96" y="178" fontSize="12" fontWeight="700" fill="#0f172a" textAnchor="middle">
              d = 18 cm (8 miếng)
            </text>
          </g>
        </svg>
      );

    case "ch5-b15-5-13-prompt":
      return (
        <svg
          viewBox="0 0 360 190"
          className="w-full max-w-[340px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.19: Chiếc quạt giấy nửa hình tròn bán kính 2,2 dm, phần giấy dài 1,6 dm"
        >
          {/* Tâm quạt O(180, 155), R = 132 (2,2 dm), r = 36 (0,6 dm) */}
          {/* Phần giấy nửa hình vành khuyên tô xanh giống Hình 5.19 SGK */}
          <path
            d="M 48,155 A 132,132 0 0,1 312,155 L 216,155 A 36,36 0 0,0 144,155 Z"
            fill="#93c5fd"
            fillOpacity="0.65"
            stroke="#004d95"
            strokeWidth="2.2"
          />
          {/* Các nan quạt tỏa từ tâm O */}
          {Array.from({ length: 13 }).map((_, i) => {
            const deg = 180 + i * 15;
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={i}
                x1="180"
                y1="155"
                x2={180 + 132 * Math.cos(rad)}
                y2={155 + 132 * Math.sin(rad)}
                stroke="#334155"
                strokeWidth={i === 0 || i === 12 ? 2.2 : 1.1}
              />
            );
          })}
          {/* Đoạn phần giấy 1,6 dm nổi bật */}
          <line x1="216" y1="155" x2="312" y2="155" stroke="#dc2626" strokeWidth="2.8" />
          <circle cx="180" cy="155" r="4" fill="#1e293b" />

          <text x="180" y="88" fontSize="15" fontWeight="800" fill="#dc2626" textAnchor="middle">
            S = ?
          </text>
          <text x="264" y="175" fontSize="12.5" fontWeight="700" fill="#dc2626" textAnchor="middle">
            1,6 dm
          </text>
          <text x="114" y="175" fontSize="12.5" fontWeight="700" fill="#004d95" textAnchor="middle">
            R = 2,2 dm
          </text>
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 5 — LUYỆN TẬP CHUNG TRANG 97, 98 (BÀI 5.14 – 5.19)
    ===================================================================== */
    case "ch5-ltc-5-14-sol":
      return (
        <svg
          viewBox="0 0 320 215"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.14: Đường trung trực của dây A'B' đi qua tâm O của đường tròn (O)"
        >
          {/* Đường tròn (O) tâm O(160, 108), R = 78 */}
          <circle cx="160" cy="108" r="78" fill="#f8fafc" stroke="#004d95" strokeWidth="2.1" />
          {/* Dây AB phía trên: A(104.8, 52.8), B(215.2, 52.8) */}
          <line x1="104.8" y1="52.8" x2="215.2" y2="52.8" stroke="#64748b" strokeWidth="2" />
          {/* Dây A'B' đối xứng qua O ở phía dưới: A'(215.2, 163.2), B'(104.8, 163.2) */}
          <line x1="104.8" y1="163.2" x2="215.2" y2="163.2" stroke="#0f172a" strokeWidth="2.2" />
          {/* Các đoạn nối qua tâm O */}
          <line x1="104.8" y1="52.8" x2="215.2" y2="163.2" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="215.2" y1="52.8" x2="104.8" y2="163.2" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="4 3" />
          {/* Đường trung trực của A'B' đi qua O */}
          <line x1="160" y1="16" x2="160" y2="200" stroke="#dc2626" strokeWidth="2.2" />
          <polyline points="160,152 171,152 171,163.2" fill="none" stroke="#334155" strokeWidth="1.4" />

          <circle cx="160" cy="108" r="3.2" fill="#0f172a" />
          <text x="167" y="106" fontSize="13.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="88" y="48" fontSize="13.5" fontWeight="800" fill="#475569">A</text>
          <text x="220" y="48" fontSize="13.5" fontWeight="800" fill="#475569">B</text>
          <text x="86" y="176" fontSize="13.5" fontWeight="800" fill="#0f172a">B&apos;</text>
          <text x="220" y="176" fontSize="13.5" fontWeight="800" fill="#0f172a">A&apos;</text>
          <text x="168" y="25" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#dc2626">
            d
          </text>
        </svg>
      );

    case "ch5-ltc-5-15-sol":
      return (
        <svg
          viewBox="0 0 340 220"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.15: Hai chân đường cao H, K cùng thuộc đường tròn đường kính BC"
        >
          {/* Đường tròn đường kính BC: tâm O(170, 145), R = 88 => B(82, 145), C(258, 145) */}
          {/* A(142, 24); H trên AC và thuộc (O); K trên AB và thuộc (O) */}
          <circle cx="170" cy="145" r="88" fill="#f0f9ff" fillOpacity="0.4" stroke="#004d95" strokeWidth="2" />
          <polygon points="142,24 82,145 258,145" fill="none" stroke="#0f172a" strokeWidth="2.1" />
          {/* Đường cao BH (H(212.2, 68.7)) và CK (K(106.5, 95.6)) */}
          <line x1="82" y1="145" x2="212.2" y2="68.7" stroke="#0284c7" strokeWidth="1.7" />
          <line x1="258" y1="145" x2="106.5" y2="95.6" stroke="#0284c7" strokeWidth="1.7" />
          {/* Dây KH nổi bật màu đỏ */}
          <line x1="106.5" y1="95.6" x2="212.2" y2="68.7" stroke="#dc2626" strokeWidth="2.4" />

          <circle cx="170" cy="145" r="3" fill="#0f172a" />
          <circle cx="212.2" cy="68.7" r="3.2" fill="#dc2626" />
          <circle cx="106.5" cy="95.6" r="3.2" fill="#dc2626" />

          <text x="137" y="18" fontSize="14" fontWeight="800" fill="#0f172a">A</text>
          <text x="66" y="152" fontSize="14" fontWeight="800" fill="#0f172a">B</text>
          <text x="265" y="152" fontSize="14" fontWeight="800" fill="#0f172a">C</text>
          <text x="165" y="164" fontSize="13.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="219" y="67" fontSize="13.5" fontWeight="800" fill="#dc2626">H</text>
          <text x="89" y="95" fontSize="13.5" fontWeight="800" fill="#dc2626">K</text>
        </svg>
      );

    case "ch5-ltc-5-16-prompt":
      return (
        <svg
          viewBox="0 0 300 220"
          className="w-full max-w-[280px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.22: Mô hình guồng nước hình tròn, dây mặt nước AB = 4 m, điểm ngập sâu nhất HC = 0,5 m"
        >
          {/* Tâm O(150, 102), R = 84; H(150, 166) [HC = 20px minh họa 0,5 m], A(95.4, 166), B(204.6, 166), C(150, 186) */}
          <circle cx="150" cy="102" r="84" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.2" />
          {/* Phần chìm dưới mặt nước tô xanh dương */}
          <path d="M 95.4,166 A 84,84 0 0,0 204.6,166 Z" fill="#7dd3fc" fillOpacity="0.65" />
          {/* Đường mặt nước ngang qua A, B */}
          <line x1="48" y1="166" x2="252" y2="166" stroke="#0284c7" strokeWidth="2.2" />
          {/* Bán kính OC vuông góc AB tại H */}
          <line x1="150" y1="102" x2="150" y2="186" stroke="#004d95" strokeWidth="2" />
          {/* Bán kính OA = R = ? (nét liền đỏ) */}
          <line x1="150" y1="102" x2="95.4" y2="166" stroke="#dc2626" strokeWidth="2.6" />
          <polyline points="139,166 139,155 150,155" fill="none" stroke="#334155" strokeWidth="1.4" />

          <circle cx="150" cy="102" r="3" fill="#0f172a" />
          <text x="157" y="102" fontSize="13.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="82" y="182" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="208" y="182" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="155" y="162" fontSize="12.5" fontWeight="800" fill="#0f172a">H</text>
          <text x="145" y="203" fontSize="13.5" fontWeight="800" fill="#0f172a">C</text>

          <text x="106" y="128" fontSize="13.5" fontWeight="800" fill="#dc2626" textAnchor="end">
            R = ?
          </text>
          <text x="156" y="182" fontSize="11.5" fontWeight="700" fill="#004d95">
            0,5 m
          </text>
          <text x="225" y="159" fontSize="11.5" fontWeight="700" fill="#0284c7">
            AB = 4 m
          </text>
        </svg>
      );

    case "ch5-ltc-5-17-sol":
      return (
        <svg
          viewBox="0 0 320 215"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.17: Đường tròn (O; 5 cm), dây AB cách O bằng 2,5 cm"
        >
          {/* Tâm O(160, 108), R = 82; OH = 41 (2,5 cm), AH = 41√3 ≈ 71 => H(160, 149), A(89, 149), B(231, 149), M(160, 190) */}
          <circle cx="160" cy="108" r="82" fill="#f8fafc" stroke="#004d95" strokeWidth="2.1" />
          {/* Hình quạt tròn OAB tô nhạt */}
          <path d="M 160,108 L 89,149 A 82,82 0 0,0 231,149 Z" fill="#e0f2fe" fillOpacity="0.6" />
          {/* Dây AB cần tính (nét liền đỏ) */}
          <line x1="89" y1="149" x2="231" y2="149" stroke="#dc2626" strokeWidth="2.6" />
          <line x1="160" y1="108" x2="89" y2="149" stroke="#0f172a" strokeWidth="2" />
          <line x1="160" y1="108" x2="231" y2="149" stroke="#0f172a" strokeWidth="2" />
          <line x1="160" y1="108" x2="160" y2="190" stroke="#004d95" strokeWidth="1.9" />
          <polyline points="160,138 171,138 171,149" fill="none" stroke="#334155" strokeWidth="1.4" />

          <circle cx="160" cy="108" r="3" fill="#0f172a" />
          <text x="155" y="98" fontSize="13.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="73" y="156" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="237" y="156" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="165" y="164" fontSize="12.5" fontWeight="800" fill="#0f172a">H</text>
          <text x="155" y="206" fontSize="13" fontWeight="800" fill="#0f172a">M</text>

          <text x="116" y="122" fontSize="12.5" fontWeight="700" fill="#004d95" textAnchor="end">
            5 cm
          </text>
          <text x="166" y="133" fontSize="11.5" fontWeight="700" fill="#004d95">
            2,5 cm
          </text>
          <text x="122" y="165" fontSize="13.5" fontWeight="800" fill="#dc2626">
            AB = ?
          </text>
        </svg>
      );

    case "ch5-ltc-5-18-prompt":
      return (
        <svg
          viewBox="0 0 400 185"
          className="w-full max-w-[380px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.23: Bộ truyền động xe đạp gồm bánh xe đường kính 65 cm, líp bán kính 4 cm và giò đĩa bán kính 15 cm"
        >
          {/* Bánh xe sau (đường kính 65 cm): tâm (105, 96), R_bánh = 68 */}
          <circle cx="105" cy="96" r="68" fill="#f8fafc" stroke="#334155" strokeWidth="5" />
          <circle cx="105" cy="96" r="62" fill="none" stroke="#94a3b8" strokeWidth="1.2" />
          {/* Nan hoa */}
          {[0, 30, 60, 90, 120, 150].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            return (
              <line
                key={deg}
                x1={105 - 62 * Math.cos(rad)}
                y1={96 - 62 * Math.sin(rad)}
                x2={105 + 62 * Math.cos(rad)}
                y2={96 + 62 * Math.sin(rad)}
                stroke="#cbd5e1"
                strokeWidth="1"
              />
            );
          })}

          {/* Líp gắn đồng tâm bánh xe sau (R = 4 cm -> 13px) */}
          <circle cx="105" cy="96" r="13" fill="#bae6fd" stroke="#004d95" strokeWidth="2.4" />
          {/* Giò đĩa ở giữa (R = 15 cm -> 36px): tâm (268, 96) */}
          <circle cx="268" cy="96" r="36" fill="#fee2e2" stroke="#dc2626" strokeWidth="2.5" />
          <circle cx="268" cy="96" r="6" fill="#0f172a" />
          {/* Bàn đạp minh họa */}
          <line x1="268" y1="96" x2="314" y2="128" stroke="#334155" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="306" y="124" width="20" height="7" rx="2" fill="#0f172a" />

          {/* Dây xích nối líp và giò đĩa */}
          <line x1="103" y1="83" x2="262" y2="60.5" stroke="#0f172a" strokeWidth="2.4" />
          <line x1="103" y1="109" x2="262" y2="131.5" stroke="#0f172a" strokeWidth="2.4" />

          {/* Nhãn chú thích chuẩn Hình 5.23 */}
          <text x="105" y="18" fontSize="12" fontWeight="700" fill="#334155" textAnchor="middle">
            Bánh xe (d = 65 cm)
          </text>
          <text x="105" y="179" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="middle">
            Líp (r = 4 cm)
          </text>
          <text x="268" y="179" fontSize="12" fontWeight="700" fill="#dc2626" textAnchor="middle">
            Giò đĩa (R = 15 cm)
          </text>
          <text x="192" y="57" fontSize="11.5" fontWeight="700" fill="#475569" textAnchor="middle">
            Bộ xích
          </text>
        </svg>
      );

    case "ch5-ltc-5-19-prompt":
      return (
        <svg
          viewBox="0 0 320 220"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.24: Tam giác đều ABC cạnh 2 căn 3 cm và nửa đường tròn đường kính BC cắt AB, AC tại D, E"
        >
          {/* Tam giác đều ABC: B(60, 185), C(260, 185) [BC = 200], A(160, 11.8) [h = 100√3 ≈ 173.2]
              Tâm O(160, 185), R = 100; D trung điểm AB = (110, 98.4), E trung điểm AC = (210, 98.4) */}
          <polygon points="160,11.8 60,185 260,185" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.1" />
          {/* Nửa đường tròn đường kính BC */}
          <path d="M 60,185 A 100,100 0 0,1 260,185" fill="none" stroke="#004d95" strokeWidth="2.1" />
          {/* Hình viên phân giới hạn bởi dây BD và cung nhỏ BD tô đỏ nhạt */}
          <path d="M 60,185 A 100,100 0 0,1 110,98.4 L 60,185 Z" fill="#fca5a5" fillOpacity="0.65" stroke="#dc2626" strokeWidth="2.2" />

          {/* Bán kính OD, OE nét mảnh giúp dễ hình dung 3 cung 60° */}
          <line x1="160" y1="185" x2="110" y2="98.4" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="160" y1="185" x2="210" y2="98.4" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <circle cx="160" cy="185" r="2.8" fill="#0f172a" />

          <text x="155" y="10" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="44" y="192" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="266" y="192" fontSize="13.5" fontWeight="800" fill="#0f172a">C</text>
          <text x="93" y="96" fontSize="13.5" fontWeight="800" fill="#0f172a">D</text>
          <text x="216" y="96" fontSize="13.5" fontWeight="800" fill="#0f172a">E</text>
          <text x="155" y="203" fontSize="13" fontWeight="800" fill="#475569">O</text>

          {/* Nhãn cạnh 2√3 (dấu căn chuẩn SGK) và S = ? */}
          <SvgSqrt x={225} y={145} prefix="2" radicand="3" color="#004d95" fontSize={13.5} />
          <text x="72" y="138" fontSize="13" fontWeight="800" fill="#dc2626">
            ?
          </text>
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 5 — BÀI 16: VỊ TRÍ TƯƠNG ĐỐI CỦA ĐƯỜNG THẲNG VÀ ĐƯỜNG TRÒN
    ===================================================================== */
    case "ch5-b16-vi-tri-duong-thang":
      return (
        <svg
          viewBox="0 0 420 155"
          className="w-full max-w-[410px] h-auto mx-auto"
          role="img"
          aria-label="Ba vị trí tương đối của đường thẳng và đường tròn: cắt nhau, tiếp xúc, không giao nhau"
        >
          {/* 1. Cắt nhau (d < R) */}
          <g transform="translate(8, 8)">
            <circle cx="62" cy="54" r="42" fill="#f0f9ff" stroke="#004d95" strokeWidth="2" />
            <line x1="10" y1="78" x2="114" y2="78" stroke="#dc2626" strokeWidth="2.2" />
            <line x1="62" y1="54" x2="62" y2="78" stroke="#0f172a" strokeWidth="1.5" />
            <circle cx="62" cy="54" r="2.5" fill="#0f172a" />
            <text x="68" y="69" fontSize="11" fontWeight="700" fontStyle="italic" fill="#0f172a">d</text>
            <text x="62" y="122" fontSize="11.5" fontWeight="700" fill="#0f172a" textAnchor="middle">
              Cắt nhau
            </text>
            <text x="62" y="138" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="middle">
              (d &lt; R)
            </text>
          </g>

          {/* 2. Tiếp xúc (d = R) */}
          <g transform="translate(148, 8)">
            <circle cx="62" cy="54" r="42" fill="#f0f9ff" stroke="#004d95" strokeWidth="2" />
            <line x1="10" y1="96" x2="114" y2="96" stroke="#dc2626" strokeWidth="2.2" />
            <line x1="62" y1="54" x2="62" y2="96" stroke="#0f172a" strokeWidth="1.5" />
            <polyline points="62,88 70,88 70,96" fill="none" stroke="#334155" strokeWidth="1.2" />
            <circle cx="62" cy="54" r="2.5" fill="#0f172a" />
            <circle cx="62" cy="96" r="3" fill="#dc2626" />
            <text x="68" y="76" fontSize="11" fontWeight="700" fontStyle="italic" fill="#0f172a">d</text>
            <text x="62" y="122" fontSize="11.5" fontWeight="700" fill="#0f172a" textAnchor="middle">
              Tiếp xúc
            </text>
            <text x="62" y="138" fontSize="11" fontWeight="700" fill="#059669" textAnchor="middle">
              (d = R)
            </text>
          </g>

          {/* 3. Không giao nhau (d > R) */}
          <g transform="translate(288, 8)">
            <circle cx="62" cy="48" r="36" fill="#f0f9ff" stroke="#004d95" strokeWidth="2" />
            <line x1="10" y1="98" x2="114" y2="98" stroke="#dc2626" strokeWidth="2.2" />
            <line x1="62" y1="48" x2="62" y2="98" stroke="#0f172a" strokeWidth="1.5" />
            <circle cx="62" cy="48" r="2.5" fill="#0f172a" />
            <text x="68" y="74" fontSize="11" fontWeight="700" fontStyle="italic" fill="#0f172a">d</text>
            <text x="62" y="122" fontSize="11.5" fontWeight="700" fill="#0f172a" textAnchor="middle">
              Không giao nhau
            </text>
            <text x="62" y="138" fontSize="11" fontWeight="700" fill="#dc2626" textAnchor="middle">
              (d &gt; R)
            </text>
          </g>
        </svg>
      );

    case "ch5-b16-hai-tiep-tuyen":
      return (
        <svg
          viewBox="0 0 340 200"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Tính chất hai tiếp tuyến MA, MB cắt nhau tại M của đường tròn (O)"
        >
          {/* Tâm O(225, 100), R = 65; M(55, 100) [OM = 170]; cos(∠AOM) = 65/170 ≈ 0.3824 => A(200.1, 39.9), B(200.1, 160.1) */}
          <circle cx="225" cy="100" r="65" fill="#f0f9ff" stroke="#004d95" strokeWidth="2.1" />
          {/* Hai tiếp tuyến MA, MB */}
          <line x1="55" y1="100" x2="200.1" y2="39.9" stroke="#dc2626" strokeWidth="2.4" />
          <line x1="55" y1="100" x2="200.1" y2="160.1" stroke="#dc2626" strokeWidth="2.4" />
          {/* Bán kính OA, OB và tia phân giác OM */}
          <line x1="225" y1="100" x2="200.1" y2="39.9" stroke="#004d95" strokeWidth="1.9" />
          <line x1="225" y1="100" x2="200.1" y2="160.1" stroke="#004d95" strokeWidth="1.9" />
          <line x1="55" y1="100" x2="225" y2="100" stroke="#059669" strokeWidth="1.8" strokeDasharray="5 3" />

          {/* Ký hiệu góc vuông tại A và B */}
          <polyline points="189.9,44.1 194.1,54.3 204.3,50.1" fill="none" stroke="#334155" strokeWidth="1.4" />
          <polyline points="189.9,155.9 194.1,145.7 204.3,149.9" fill="none" stroke="#334155" strokeWidth="1.4" />

          <circle cx="225" cy="100" r="3" fill="#0f172a" />
          <circle cx="55" cy="100" r="3" fill="#0f172a" />
          <circle cx="200.1" cy="39.9" r="3" fill="#dc2626" />
          <circle cx="200.1" cy="160.1" r="3" fill="#dc2626" />

          <text x="36" y="105" fontSize="14" fontWeight="800" fill="#0f172a">M</text>
          <text x="232" y="105" fontSize="14" fontWeight="800" fill="#0f172a">O</text>
          <text x="196" y="30" fontSize="14" fontWeight="800" fill="#0f172a">A</text>
          <text x="196" y="180" fontSize="14" fontWeight="800" fill="#0f172a">B</text>
        </svg>
      );

    case "ch5-b16-5-20-sol":
      return (
        <svg
          viewBox="0 0 460 190"
          className="w-full max-w-[450px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.20: Bốn hình tròn bán kính 4, 6, 7, 8 cm đặt tâm trên đường thẳng b song song và cách a 6 cm"
        >
          {/* Đường thẳng b (y = 85) và đường thẳng a (y = 133) => khoảng cách d = 6 cm = 48px (1 cm = 8px) */}
          <line x1="18" y1="85" x2="442" y2="85" stroke="#004d95" strokeWidth="1.8" strokeDasharray="5 3" />
          <line x1="18" y1="133" x2="442" y2="133" stroke="#0f172a" strokeWidth="2.2" />
          <text x="434" y="78" fontSize="12.5" fontWeight="800" fontStyle="italic" fill="#004d95">b</text>
          <text x="434" y="126" fontSize="12.5" fontWeight="800" fontStyle="italic" fill="#0f172a">a</text>

          {/* 1. R = 4 cm (32px) - không giao nhau */}
          <circle cx="62" cy="85" r="32" fill="#e2e8f0" fillOpacity="0.65" stroke="#475569" strokeWidth="2" />
          <circle cx="62" cy="85" r="2.5" fill="#0f172a" />
          <text x="62" y="172" fontSize="11.5" fontWeight="700" fill="#475569" textAnchor="middle">R = 4 cm</text>

          {/* 2. R = 6 cm (48px) - tiếp xúc */}
          <circle cx="158" cy="85" r="48" fill="#d1fae5" fillOpacity="0.65" stroke="#059669" strokeWidth="2" />
          <circle cx="158" cy="85" r="2.5" fill="#0f172a" />
          <text x="158" y="172" fontSize="11.5" fontWeight="700" fill="#059669" textAnchor="middle">R = 6 cm</text>

          {/* 3. R = 7 cm (56px) - cắt (che khuất đoạn đỏ) */}
          <circle cx="268" cy="85" r="56" fill="#fee2e2" fillOpacity="0.65" stroke="#dc2626" strokeWidth="2.2" />
          <circle cx="268" cy="85" r="2.5" fill="#0f172a" />
          <text x="268" y="172" fontSize="11.5" fontWeight="700" fill="#dc2626" textAnchor="middle">R = 7 cm</text>

          {/* 4. R = 8 cm (64px) - cắt (che khuất đoạn đỏ) */}
          <circle cx="384" cy="85" r="64" fill="#fee2e2" fillOpacity="0.65" stroke="#dc2626" strokeWidth="2.2" />
          <circle cx="384" cy="85" r="2.5" fill="#0f172a" />
          <text x="384" y="172" fontSize="11.5" fontWeight="700" fill="#dc2626" textAnchor="middle">R = 8 cm</text>
        </svg>
      );

    case "ch5-b16-5-21-sol":
      return (
        <svg
          viewBox="0 0 320 215"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.21: Đường thẳng d đi qua A và song song BC là tiếp tuyến của đường tròn (O) ngoại tiếp tam giác cân ABC"
        >
          {/* Đường tròn (O) tâm O(160, 114), R = 76; A(160, 38), B(94.2, 152), C(225.8, 152) */}
          <circle cx="160" cy="114" r="76" fill="#f8fafc" stroke="#004d95" strokeWidth="2.1" />
          <polygon points="160,38 94.2,152 225.8,152" fill="#e0f2fe" fillOpacity="0.4" stroke="#0f172a" strokeWidth="2.1" />
          {/* Đường thẳng d qua A song song BC */}
          <line x1="48" y1="38" x2="272" y2="38" stroke="#dc2626" strokeWidth="2.4" />
          {/* Đường trung trực OA vuông góc BC và d */}
          <line x1="160" y1="38" x2="160" y2="152" stroke="#004d95" strokeWidth="1.8" />
          <polyline points="160,49 171,49 171,38" fill="none" stroke="#dc2626" strokeWidth="1.5" />
          <polyline points="160,141 171,141 171,152" fill="none" stroke="#334155" strokeWidth="1.4" />

          <circle cx="160" cy="114" r="3" fill="#0f172a" />
          <text x="155" y="28" fontSize="14" fontWeight="800" fill="#0f172a">A</text>
          <text x="77" y="162" fontSize="14" fontWeight="800" fill="#0f172a">B</text>
          <text x="231" y="162" fontSize="14" fontWeight="800" fill="#0f172a">C</text>
          <text x="167" y="116" fontSize="13.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="266" y="30" fontSize="13.5" fontWeight="800" fontStyle="italic" fill="#dc2626">d</text>
        </svg>
      );

    case "ch5-b16-5-22-sol":
      return (
        <svg
          viewBox="0 0 340 205"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.22: OA và OB là hai tiếp tuyến của đường tròn (M; MA)"
        >
          {/* O(45, 102), M(215, 102) [OM = 170], bán kính R = MA = 65 => A(190.1, 41.9), B(190.1, 162.1) */}
          <circle cx="215" cy="102" r="65" fill="#f0f9ff" stroke="#004d95" strokeWidth="2.1" />
          {/* Hai tia Ox, Oy và tia phân giác Ot */}
          <line x1="45" y1="102" x2="255" y2="15" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="45" y1="102" x2="255" y2="189" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="45" y1="102" x2="310" y2="102" stroke="#059669" strokeWidth="1.8" />
          {/* Bán kính MA, MB */}
          <line x1="215" y1="102" x2="190.1" y2="41.9" stroke="#004d95" strokeWidth="2" />
          <line x1="215" y1="102" x2="190.1" y2="162.1" stroke="#004d95" strokeWidth="2" />
          <polyline points="179.9,46.1 184.1,56.3 194.3,52.1" fill="none" stroke="#334155" strokeWidth="1.4" />
          <polyline points="179.9,157.9 184.1,147.7 194.3,151.9" fill="none" stroke="#334155" strokeWidth="1.4" />

          <circle cx="45" cy="102" r="3" fill="#0f172a" />
          <circle cx="215" cy="102" r="3" fill="#0f172a" />
          <circle cx="190.1" cy="41.9" r="3" fill="#dc2626" />
          <circle cx="190.1" cy="162.1" r="3" fill="#dc2626" />

          <text x="27" y="107" fontSize="14" fontWeight="800" fill="#0f172a">O</text>
          <text x="222" y="96" fontSize="14" fontWeight="800" fill="#0f172a">M</text>
          <text x="184" y="32" fontSize="14" fontWeight="800" fill="#0f172a">A</text>
          <text x="184" y="180" fontSize="14" fontWeight="800" fill="#0f172a">B</text>
          <text x="260" y="21" fontSize="13" fontWeight="700" fontStyle="italic" fill="#dc2626">x</text>
          <text x="260" y="193" fontSize="13" fontWeight="700" fontStyle="italic" fill="#dc2626">y</text>
          <text x="304" y="95" fontSize="13" fontWeight="700" fontStyle="italic" fill="#059669">t</text>
        </svg>
      );

    case "ch5-b16-5-23-sol":
      return (
        <svg
          viewBox="0 0 360 215"
          className="w-full max-w-[340px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.23: Hai tiếp tuyến SA, SB của (O) và tiếp tuyến thứ ba EF tại M thuộc cung nhỏ AB"
        >
          {/* O(242, 108), R = 68; S(46, 108) [OS = 196]; cos = 68/196 ≈ 0.347 => A(218.4, 44.2), B(218.4, 171.8)
              M trên cung nhỏ AB chọn ở (174, 108) [giao điểm SO với (O) để minh họa rõ cả câu a và b]:
              tiếp tuyến tại M thẳng đứng x = 174, cắt SA tại E(174, 60.7) và cắt SB tại F(174, 155.3) */}
          <circle cx="242" cy="108" r="68" fill="#f0f9ff" stroke="#004d95" strokeWidth="2.1" />
          {/* Tam giác SEF tô nhạt nổi bật */}
          <polygon points="46,108 174,60.7 174,155.3" fill="#fee2e2" fillOpacity="0.45" stroke="none" />
          {/* Hai tiếp tuyến SA, SB */}
          <line x1="46" y1="108" x2="218.4" y2="44.2" stroke="#0f172a" strokeWidth="2.1" />
          <line x1="46" y1="108" x2="218.4" y2="171.8" stroke="#0f172a" strokeWidth="2.1" />
          {/* Tiếp tuyến EF tại M */}
          <line x1="174" y1="60.7" x2="174" y2="155.3" stroke="#dc2626" strokeWidth="2.5" />
          {/* Đoạn SO và bán kính OA, OB */}
          <line x1="46" y1="108" x2="242" y2="108" stroke="#059669" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="242" y1="108" x2="218.4" y2="44.2" stroke="#64748b" strokeWidth="1.5" />
          <line x1="242" y1="108" x2="218.4" y2="171.8" stroke="#64748b" strokeWidth="1.5" />
          <polyline points="174,97 185,97 185,108" fill="none" stroke="#dc2626" strokeWidth="1.4" />

          <circle cx="242" cy="108" r="3" fill="#0f172a" />
          <circle cx="46" cy="108" r="3" fill="#0f172a" />
          <circle cx="174" cy="108" r="3.2" fill="#dc2626" />
          <circle cx="174" cy="60.7" r="3" fill="#dc2626" />
          <circle cx="174" cy="155.3" r="3" fill="#dc2626" />

          <text x="29" y="113" fontSize="14" fontWeight="800" fill="#0f172a">S</text>
          <text x="249" y="113" fontSize="14" fontWeight="800" fill="#0f172a">O</text>
          <text x="216" y="35" fontSize="14" fontWeight="800" fill="#0f172a">A</text>
          <text x="216" y="191" fontSize="14" fontWeight="800" fill="#0f172a">B</text>
          <text x="166" y="51" fontSize="13.5" fontWeight="800" fill="#dc2626">E</text>
          <text x="166" y="175" fontSize="13.5" fontWeight="800" fill="#dc2626">F</text>
          <text x="155" y="103" fontSize="13" fontWeight="800" fill="#dc2626">M</text>
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 5 — BÀI 17: VỊ TRÍ TƯƠNG ĐỐI CỦA HAI ĐƯỜNG TRÒN
    ===================================================================== */
    case "ch5-b17-vi-tri-hai-duong-tron":
      return (
        <svg
          viewBox="0 0 380 215"
          className="w-full max-w-[370px] h-auto mx-auto"
          role="img"
          aria-label="Năm vị trí tương đối của hai đường tròn (O; R) và (O'; R')"
        >
          {/* Hàng 1: Cắt nhau | Tiếp xúc ngoài | Tiếp xúc trong */}
          <g transform="translate(8, 8)">
            <circle cx="42" cy="40" r="28" fill="#e0f2fe" fillOpacity="0.45" stroke="#004d95" strokeWidth="1.9" />
            <circle cx="72" cy="40" r="20" fill="#fee2e2" fillOpacity="0.4" stroke="#dc2626" strokeWidth="1.9" />
            <circle cx="42" cy="40" r="2" fill="#0f172a" />
            <circle cx="72" cy="40" r="2" fill="#0f172a" />
            <text x="57" y="84" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle">
              Cắt nhau
            </text>
          </g>
          <g transform="translate(132, 8)">
            <circle cx="38" cy="40" r="28" fill="#e0f2fe" fillOpacity="0.45" stroke="#004d95" strokeWidth="1.9" />
            <circle cx="86" cy="40" r="20" fill="#fee2e2" fillOpacity="0.4" stroke="#dc2626" strokeWidth="1.9" />
            <circle cx="38" cy="40" r="2" fill="#0f172a" />
            <circle cx="86" cy="40" r="2" fill="#0f172a" />
            <circle cx="66" cy="40" r="2.6" fill="#059669" />
            <text x="60" y="84" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle">
              Tiếp xúc ngoài
            </text>
          </g>
          <g transform="translate(262, 8)">
            <circle cx="54" cy="40" r="30" fill="#e0f2fe" fillOpacity="0.45" stroke="#004d95" strokeWidth="1.9" />
            <circle cx="66" cy="40" r="18" fill="#fee2e2" fillOpacity="0.45" stroke="#dc2626" strokeWidth="1.9" />
            <circle cx="54" cy="40" r="2" fill="#0f172a" />
            <circle cx="66" cy="40" r="2" fill="#0f172a" />
            <circle cx="84" cy="40" r="2.6" fill="#059669" />
            <text x="54" y="84" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle">
              Tiếp xúc trong
            </text>
          </g>

          {/* Hàng 2: Ở ngoài nhau | Đựng nhau */}
          <g transform="translate(55, 112)">
            <circle cx="36" cy="38" r="26" fill="#e0f2fe" fillOpacity="0.45" stroke="#004d95" strokeWidth="1.9" />
            <circle cx="96" cy="38" r="19" fill="#fee2e2" fillOpacity="0.4" stroke="#dc2626" strokeWidth="1.9" />
            <circle cx="36" cy="38" r="2" fill="#0f172a" />
            <circle cx="96" cy="38" r="2" fill="#0f172a" />
            <text x="64" y="82" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle">
              Ở ngoài nhau
            </text>
          </g>
          <g transform="translate(215, 112)">
            <circle cx="56" cy="38" r="30" fill="#e0f2fe" fillOpacity="0.45" stroke="#004d95" strokeWidth="1.9" />
            <circle cx="62" cy="38" r="15" fill="#fee2e2" fillOpacity="0.5" stroke="#dc2626" strokeWidth="1.9" />
            <circle cx="56" cy="38" r="2" fill="#0f172a" />
            <circle cx="62" cy="38" r="2" fill="#0f172a" />
            <text x="56" y="82" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle">
              Đựng nhau
            </text>
          </g>
        </svg>
      );

    case "ch5-b17-5-24-prompt":
      return (
        <svg
          viewBox="0 0 280 205"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.37: Các sản phẩm mây tre đan dạng đường tròn được đánh số từ 1 đến 7"
        >
          {/* 7 đĩa tròn mây tre đan đánh số (1) -> (7) mô phỏng chuẩn Hình 5.37 */}
          <circle cx="110" cy="46" r="28" fill="#fef3c7" stroke="#92400e" strokeWidth="2" />
          <text x="110" y="51" fontSize="12" fontWeight="800" fill="#78350f" textAnchor="middle">(1)</text>

          <circle cx="168" cy="64" r="25" fill="#fde68a" stroke="#92400e" strokeWidth="2" />
          <text x="168" y="69" fontSize="12" fontWeight="800" fill="#78350f" textAnchor="middle">(2)</text>

          <circle cx="80" cy="96" r="26" fill="#fed7aa" stroke="#9a3412" strokeWidth="2" />
          <text x="80" y="101" fontSize="12" fontWeight="800" fill="#7c2d12" textAnchor="middle">(3)</text>

          {/* Đĩa (4) cắt đĩa (3) và gần đĩa (5) */}
          <circle cx="122" cy="112" r="27" fill="#fef9c3" fillOpacity="0.88" stroke="#854d0e" strokeWidth="2" />
          <text x="122" y="117" fontSize="12" fontWeight="800" fill="#713f12" textAnchor="middle">(4)</text>

          <circle cx="72" cy="158" r="22" fill="#e7e5e4" stroke="#57534e" strokeWidth="2" />
          <text x="72" y="163" fontSize="12" fontWeight="800" fill="#292524" textAnchor="middle">(5)</text>

          <circle cx="118" cy="166" r="24" fill="#d6d3d1" stroke="#44403c" strokeWidth="2" />
          <text x="118" y="171" fontSize="12" fontWeight="800" fill="#1c1917" textAnchor="middle">(6)</text>

          {/* Đĩa lớn (7) góc dưới phải cắt đĩa (4) */}
          <circle cx="188" cy="142" r="44" fill="#a8a29e" fillOpacity="0.45" stroke="#1c1917" strokeWidth="2.4" />
          <text x="188" y="147" fontSize="13" fontWeight="800" fill="#0f172a" textAnchor="middle">(7)</text>
        </svg>
      );

    case "ch5-b17-5-25-sol":
      return (
        <svg
          viewBox="0 0 460 155"
          className="w-full max-w-[450px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.25 câu a, b, c: Vị trí tương đối của (O; 3 cm) và (O'; R') với OO' = 5 cm"
        >
          {/* Câu a: Cắt nhau (R=3, R'=3, OO'=5) */}
          <g transform="translate(8, 10)">
            <circle cx="42" cy="56" r="30" fill="#e0f2fe" fillOpacity="0.45" stroke="#004d95" strokeWidth="2" />
            <circle cx="92" cy="56" r="30" fill="#fee2e2" fillOpacity="0.4" stroke="#dc2626" strokeWidth="2" />
            <line x1="42" y1="56" x2="92" y2="56" stroke="#0f172a" strokeWidth="1.5" />
            <circle cx="42" cy="56" r="2.3" fill="#0f172a" />
            <circle cx="92" cy="56" r="2.3" fill="#0f172a" />
            <text x="34" y="51" fontSize="11" fontWeight="800" fill="#0f172a">O</text>
            <text x="95" y="51" fontSize="11" fontWeight="800" fill="#0f172a">O&apos;</text>
            <text x="67" y="114" fontSize="11.5" fontWeight="700" fill="#0f172a" textAnchor="middle">
              a) Cắt nhau
            </text>
          </g>

          {/* Câu b: Ở ngoài nhau (R=3, R'=1, OO'=5) */}
          <g transform="translate(158, 10)">
            <circle cx="42" cy="56" r="30" fill="#e0f2fe" fillOpacity="0.45" stroke="#004d95" strokeWidth="2" />
            <circle cx="92" cy="56" r="10" fill="#fee2e2" fillOpacity="0.5" stroke="#dc2626" strokeWidth="2" />
            <line x1="42" y1="56" x2="92" y2="56" stroke="#0f172a" strokeWidth="1.5" />
            <circle cx="42" cy="56" r="2.3" fill="#0f172a" />
            <circle cx="92" cy="56" r="2.3" fill="#0f172a" />
            <text x="34" y="51" fontSize="11" fontWeight="800" fill="#0f172a">O</text>
            <text x="95" y="51" fontSize="11" fontWeight="800" fill="#0f172a">O&apos;</text>
            <text x="67" y="114" fontSize="11.5" fontWeight="700" fill="#0f172a" textAnchor="middle">
              b) Ở ngoài nhau
            </text>
          </g>

          {/* Câu c: Tiếp xúc trong (R=3 -> 21px, R'=8 -> 56px, OO'=5 -> 35px) */}
          <g transform="translate(310, 4)">
            <circle cx="68" cy="62" r="56" fill="#fee2e2" fillOpacity="0.35" stroke="#dc2626" strokeWidth="2" />
            <circle cx="33" cy="62" r="21" fill="#e0f2fe" fillOpacity="0.6" stroke="#004d95" strokeWidth="2" />
            <line x1="33" y1="62" x2="68" y2="62" stroke="#0f172a" strokeWidth="1.5" />
            <circle cx="33" cy="62" r="2.3" fill="#0f172a" />
            <circle cx="68" cy="62" r="2.3" fill="#0f172a" />
            <text x="27" y="56" fontSize="11" fontWeight="800" fill="#0f172a">O</text>
            <text x="72" y="56" fontSize="11" fontWeight="800" fill="#0f172a">O&apos;</text>
            <text x="68" y="138" fontSize="11.5" fontWeight="700" fill="#0f172a" textAnchor="middle">
              c) Tiếp xúc trong
            </text>
          </g>
        </svg>
      );

    case "ch5-b17-5-26-sol":
      return (
        <svg
          viewBox="0 0 460 150"
          className="w-full max-w-[450px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.26: Ba trường hợp vị trí của ba điểm thẳng hàng O, A, O'"
        >
          {/* a) A giữa O và O' -> tiếp xúc ngoài */}
          <g transform="translate(10, 8)">
            <circle cx="42" cy="54" r="30" fill="#e0f2fe" fillOpacity="0.45" stroke="#004d95" strokeWidth="1.9" />
            <circle cx="94" cy="54" r="22" fill="#fee2e2" fillOpacity="0.4" stroke="#dc2626" strokeWidth="1.9" />
            <line x1="42" y1="54" x2="94" y2="54" stroke="#0f172a" strokeWidth="1.4" />
            <circle cx="42" cy="54" r="2.3" fill="#0f172a" />
            <circle cx="72" cy="54" r="2.8" fill="#059669" />
            <circle cx="94" cy="54" r="2.3" fill="#0f172a" />
            <text x="34" y="48" fontSize="11" fontWeight="800" fill="#0f172a">O</text>
            <text x="68" y="45" fontSize="11" fontWeight="800" fill="#059669">A</text>
            <text x="97" y="48" fontSize="11" fontWeight="800" fill="#0f172a">O&apos;</text>
            <text x="66" y="114" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle">
              a) Tiếp xúc ngoài
            </text>
          </g>

          {/* b) O giữa A và O' -> tiếp xúc trong ((O') chứa (O)) */}
          <g transform="translate(168, 8)">
            <circle cx="68" cy="54" r="44" fill="#fee2e2" fillOpacity="0.35" stroke="#dc2626" strokeWidth="1.9" />
            <circle cx="46" cy="54" r="22" fill="#e0f2fe" fillOpacity="0.55" stroke="#004d95" strokeWidth="1.9" />
            <line x1="24" y1="54" x2="68" y2="54" stroke="#0f172a" strokeWidth="1.4" />
            <circle cx="24" cy="54" r="2.8" fill="#059669" />
            <circle cx="46" cy="54" r="2.3" fill="#0f172a" />
            <circle cx="68" cy="54" r="2.3" fill="#0f172a" />
            <text x="11" y="58" fontSize="11" fontWeight="800" fill="#059669">A</text>
            <text x="41" y="47" fontSize="11" fontWeight="800" fill="#0f172a">O</text>
            <text x="72" y="47" fontSize="11" fontWeight="800" fill="#0f172a">O&apos;</text>
            <text x="66" y="118" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle">
              b) Tiếp xúc trong
            </text>
          </g>

          {/* c) O' giữa A và O -> tiếp xúc trong ((O) chứa (O')) */}
          <g transform="translate(320, 8)">
            <circle cx="62" cy="54" r="44" fill="#e0f2fe" fillOpacity="0.4" stroke="#004d95" strokeWidth="1.9" />
            <circle cx="40" cy="54" r="22" fill="#fee2e2" fillOpacity="0.5" stroke="#dc2626" strokeWidth="1.9" />
            <line x1="18" y1="54" x2="62" y2="54" stroke="#0f172a" strokeWidth="1.4" />
            <circle cx="18" cy="54" r="2.8" fill="#059669" />
            <circle cx="40" cy="54" r="2.3" fill="#0f172a" />
            <circle cx="62" cy="54" r="2.3" fill="#0f172a" />
            <text x="5" y="58" fontSize="11" fontWeight="800" fill="#059669">A</text>
            <text x="34" y="47" fontSize="11" fontWeight="800" fill="#0f172a">O&apos;</text>
            <text x="66" y="47" fontSize="11" fontWeight="800" fill="#0f172a">O</text>
            <text x="62" y="118" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle">
              c) Tiếp xúc trong
            </text>
          </g>
        </svg>
      );

    case "ch5-b17-5-27-sol":
      return (
        <svg
          viewBox="0 0 360 205"
          className="w-full max-w-[340px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.27: Hai đường tròn (O) và (O') tiếp xúc ngoài tại A, đường thẳng qua A cắt tại B và C, OB // O'C"
        >
          {/* (O; 68) tại O(118, 105); (O'; 48) tại O'(234, 105); tiếp điểm A(186, 105) */}
          <circle cx="118" cy="105" r="68" fill="#f0f9ff" fillOpacity="0.45" stroke="#004d95" strokeWidth="2" />
          <circle cx="234" cy="105" r="48" fill="#fef2f2" fillOpacity="0.45" stroke="#004d95" strokeWidth="2" />
          {/* Đường nối tâm OO' qua A */}
          <line x1="118" y1="105" x2="234" y2="105" stroke="#64748b" strokeWidth="1.6" />
          {/* Đường thẳng qua A(186, 105) góc -35° cắt (O) tại B(94.6, 41) và (O') tại C(250.6, 150.2) */}
          <line x1="80" y1="30.8" x2="265" y2="160.3" stroke="#0f172a" strokeWidth="2" />
          {/* Hai bán kính song song OB // O'C nổi bật màu đỏ */}
          <line x1="118" y1="105" x2="94.6" y2="41" stroke="#dc2626" strokeWidth="2.6" />
          <line x1="234" y1="105" x2="250.6" y2="150.2" stroke="#dc2626" strokeWidth="2.6" />

          <circle cx="118" cy="105" r="3" fill="#0f172a" />
          <circle cx="234" cy="105" r="3" fill="#0f172a" />
          <circle cx="186" cy="105" r="3.2" fill="#059669" />
          <circle cx="94.6" cy="41" r="3" fill="#dc2626" />
          <circle cx="250.6" cy="150.2" r="3" fill="#dc2626" />

          <text x="103" y="120" fontSize="13.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="239" y="102" fontSize="13.5" fontWeight="800" fill="#0f172a">O&apos;</text>
          <text x="182" y="95" fontSize="13.5" fontWeight="800" fill="#059669">A</text>
          <text x="80" y="34" fontSize="13.5" fontWeight="800" fill="#dc2626">B</text>
          <text x="256" y="165" fontSize="13.5" fontWeight="800" fill="#dc2626">C</text>
        </svg>
      );

    case "ch5-b17-5-28-sol":
      return (
        <svg
          viewBox="0 0 340 190"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.28: Điểm O nằm giữa hai đường thẳng song song a và b, cách a 2 cm và cách b 3 cm"
        >
          {/* Đường thẳng a (y = 40), O(170, 92) [d_a = 52px = 2cm], đường thẳng b (y = 170) [d_b = 78px = 3cm] */}
          <line x1="25" y1="40" x2="315" y2="40" stroke="#0f172a" strokeWidth="2.2" />
          <line x1="25" y1="170" x2="315" y2="170" stroke="#0f172a" strokeWidth="2.2" />
          {/* Đường tròn (O; 2 cm) tiếp xúc a và không giao b */}
          <circle cx="170" cy="92" r="52" fill="#e0f2fe" fillOpacity="0.55" stroke="#004d95" strokeWidth="2.2" />
          {/* Khoảng cách từ O đến a và b */}
          <line x1="170" y1="40" x2="170" y2="170" stroke="#dc2626" strokeWidth="1.9" />
          <polyline points="170,51 181,51 181,40" fill="none" stroke="#334155" strokeWidth="1.4" />
          <polyline points="170,159 181,159 181,170" fill="none" stroke="#334155" strokeWidth="1.4" />

          <circle cx="170" cy="92" r="3" fill="#0f172a" />
          <text x="155" y="96" fontSize="13.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="304" y="32" fontSize="13.5" fontWeight="800" fontStyle="italic" fill="#0f172a">a</text>
          <text x="304" y="162" fontSize="13.5" fontWeight="800" fontStyle="italic" fill="#0f172a">b</text>
          <text x="178" y="72" fontSize="12.5" fontWeight="700" fill="#dc2626">2 cm</text>
          <text x="178" y="136" fontSize="12.5" fontWeight="700" fill="#dc2626">3 cm</text>
        </svg>
      );

    case "ch5-b17-5-30-sol":
      return (
        <svg
          viewBox="0 0 360 225"
          className="w-full max-w-[340px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.30: Hình thang vuông ABNM với đường tròn đường kính MN tiếp xúc AB tại O"
        >
          {/* Đường tròn (O; 62) tâm O(180, 152), đường kính AB ngang: A(118, 152), B(242, 152)
              Tiếp tuyến xx' tại A (x = 118), yy' tại B (x = 242).
              Tiếp điểm P(149, 98.3) [góc -120°] => tiếp tuyến MN cắt xx' tại M(118, 116.2) và yy' tại N(242, 44.6).
              Trung điểm Q của MN là (180, 80.4), OQ = 71.6 = MN/2! */}
          <circle cx="180" cy="152" r="62" fill="#f0f9ff" fillOpacity="0.4" stroke="#004d95" strokeWidth="2" />
          {/* Đường tròn đường kính MN tâm Q(180, 80.4) bán kính 71.6 tiếp xúc AB tại O */}
          <circle cx="180" cy="80.4" r="71.6" fill="none" stroke="#dc2626" strokeWidth="2" strokeDasharray="5 3" />

          {/* Đường kính AB, hai tiếp tuyến đứng, tiếp tuyến MN và đường trung bình OQ */}
          <line x1="118" y1="152" x2="242" y2="152" stroke="#0f172a" strokeWidth="2.2" />
          <line x1="118" y1="30" x2="118" y2="195" stroke="#0f172a" strokeWidth="1.9" />
          <line x1="242" y1="20" x2="242" y2="195" stroke="#0f172a" strokeWidth="1.9" />
          <line x1="118" y1="116.2" x2="242" y2="44.6" stroke="#dc2626" strokeWidth="2.4" />
          <line x1="180" y1="152" x2="180" y2="80.4" stroke="#059669" strokeWidth="2" />
          <polyline points="180,141 191,141 191,152" fill="none" stroke="#334155" strokeWidth="1.4" />

          <circle cx="180" cy="152" r="3" fill="#0f172a" />
          <circle cx="180" cy="80.4" r="3" fill="#059669" />
          <circle cx="149" cy="98.3" r="3" fill="#dc2626" />

          <text x="103" y="158" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="248" y="158" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="176" y="169" fontSize="13.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="100" y="119" fontSize="13.5" fontWeight="800" fill="#dc2626">M</text>
          <text x="248" y="47" fontSize="13.5" fontWeight="800" fill="#dc2626">N</text>
          <text x="140" y="92" fontSize="13" fontWeight="800" fill="#dc2626">P</text>
          <text x="184" y="74" fontSize="13" fontWeight="800" fill="#059669">Q</text>
        </svg>
      );

    case "ch5-b17-5-31-sol":
      return (
        <svg
          viewBox="0 0 360 205"
          className="w-full max-w-[340px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.31: Hai đường tròn (O) và (O') tiếp xúc ngoài tại A, cùng tiếp xúc đường thẳng d tại B và C, tam giác ABC vuông tại A"
        >
          {/* Đặt d là đường ngang dưới y = 172:
              (O; 64) tại O(110, 108) -> B(110, 172);
              (O'; 36) tại O'(206, 136) -> C(206, 172);
              Kiểm tra OO' = √(96² + 28²) = √(9216 + 784) = √10000 = 100 = 64 + 36 (CHÍNH XÁC 100%!)
              Tiếp điểm A = O + 0.64*(96, 28) = (171.44, 125.92);
              Trung điểm M của BC = (158, 172) [MA = MB = MC = 48!] */}
          <circle cx="110" cy="108" r="64" fill="#f0f9ff" fillOpacity="0.45" stroke="#004d95" strokeWidth="2" />
          <circle cx="206" cy="136" r="36" fill="#fef2f2" fillOpacity="0.45" stroke="#004d95" strokeWidth="2" />
          {/* Tiếp tuyến chung ngoài d */}
          <line x1="36" y1="172" x2="310" y2="172" stroke="#0f172a" strokeWidth="2.2" />
          <text x="302" y="164" fontSize="13" fontWeight="800" fontStyle="italic" fill="#0f172a">d</text>
          {/* Đường nối tâm OO' */}
          <line x1="110" y1="108" x2="206" y2="136" stroke="#64748b" strokeWidth="1.6" />
          {/* Tam giác ABC vuông tại A */}
          <polygon points="171.4,125.9 110,172 206,172" fill="#fee2e2" fillOpacity="0.35" stroke="#dc2626" strokeWidth="2.2" />
          {/* Tiếp tuyến chung trong MA */}
          <line x1="158" y1="172" x2="171.4" y2="125.9" stroke="#059669" strokeWidth="2.2" />

          <circle cx="110" cy="108" r="2.8" fill="#0f172a" />
          <circle cx="206" cy="136" r="2.8" fill="#0f172a" />
          <circle cx="171.4" cy="125.9" r="3.2" fill="#dc2626" />
          <circle cx="158" cy="172" r="3" fill="#059669" />

          <text x="95" y="106" fontSize="13.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="212" y="136" fontSize="13.5" fontWeight="800" fill="#0f172a">O&apos;</text>
          <text x="173" y="118" fontSize="13.5" fontWeight="800" fill="#dc2626">A</text>
          <text x="104" y="190" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="202" y="190" fontSize="13.5" fontWeight="800" fill="#0f172a">C</text>
          <text x="152" y="190" fontSize="13.5" fontWeight="800" fill="#059669">M</text>
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 5 — BÀI TẬP CUỐI CHƯƠNG 5 (HÌNH 5.43 – HÌNH 5.46 & TỰ LUẬN)
    ===================================================================== */
    case "ch5-end-5-33-prompt":
      return (
        <svg
          viewBox="0 0 240 215"
          className="w-full max-w-[230px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.43: Đường tròn (O) đường kính BD, góc AOB = 40 độ, góc BOC = 100 độ"
        >
          {/* Tâm O(120, 108), R = 74; đường kính BD nghiêng nhẹ giống Hình 5.43:
              D góc -105° -> (100.8, 36.5), B góc 75° -> (139.2, 179.5)
              A góc 115° (cách B 40°) -> (88.7, 175.1), C góc -25° (cách B 100°) -> (187.1, 76.7) */}
          <circle cx="120" cy="108" r="74" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.1" />
          <line x1="100.8" y1="36.5" x2="139.2" y2="179.5" stroke="#0f172a" strokeWidth="1.9" />
          <line x1="120" y1="108" x2="88.7" y2="175.1" stroke="#0f172a" strokeWidth="1.9" />
          <line x1="120" y1="108" x2="187.1" y2="76.7" stroke="#0f172a" strokeWidth="1.9" />

          {/* Cung góc 40° và 100° */}
          <path d="M 109.9,129.7 A 24,24 0 0,0 126.2,131.2" fill="none" stroke="#0284c7" strokeWidth="1.8" />
          <path d="M 126.2,131.2 A 24,24 0 0,0 141.7,97.9" fill="none" stroke="#dc2626" strokeWidth="1.8" />

          <circle cx="120" cy="108" r="2.8" fill="#0f172a" />
          <text x="103" y="109" fontSize="13" fontWeight="800" fill="#0f172a">O</text>
          <text x="95" y="29" fontSize="13.5" fontWeight="800" fill="#0f172a">D</text>
          <text x="139" y="196" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="74" y="187" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="193" y="76" fontSize="13.5" fontWeight="800" fill="#0f172a">C</text>

          <text x="105" y="149" fontSize="11.5" fontWeight="700" fill="#0284c7">40°</text>
          <text x="140" y="128" fontSize="11.5" fontWeight="700" fill="#dc2626">100°</text>
        </svg>
      );

    case "ch5-end-5-34-prompt":
      return (
        <svg
          viewBox="0 0 320 190"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.44: Hai đường tròn (A; R1) và (B; R2) cắt nhau tại C"
        >
          {/* (A; 72) tại A(108, 98); (B; 52) tại B(204, 98) [AB = 96] -> giao điểm C(169.3, 59.1) */}
          <circle cx="108" cy="98" r="72" fill="#f0f9ff" fillOpacity="0.4" stroke="#0f172a" strokeWidth="2" />
          <circle cx="204" cy="98" r="52" fill="#fef2f2" fillOpacity="0.35" stroke="#0f172a" strokeWidth="2" />
          <polygon points="108,98 204,98 169.3,59.1" fill="none" stroke="#004d95" strokeWidth="2" />

          <circle cx="108" cy="98" r="2.8" fill="#0f172a" />
          <circle cx="204" cy="98" r="2.8" fill="#0f172a" />
          <circle cx="169.3" cy="59.1" r="2.8" fill="#dc2626" />

          <text x="92" y="103" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="211" y="103" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="172" y="51" fontSize="13.5" fontWeight="800" fill="#dc2626">C</text>
          <text x="128" y="74" fontSize="12" fontWeight="700" fontStyle="italic" fill="#004d95">R₁</text>
          <text x="190" y="75" fontSize="12" fontWeight="700" fontStyle="italic" fill="#004d95">R₂</text>
        </svg>
      );

    case "ch5-end-5-35-prompt":
      return (
        <svg
          viewBox="0 0 320 190"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.45: Đường tròn (O; R) cắt đường thẳng a1 (khoảng cách d1) và tiếp xúc đường thẳng a2 (khoảng cách d2)"
        >
          {/* Tâm O(165, 102), R = 64; a2 tiếp xúc ngang ở đáy y = 166; a1 nghiêng cắt phía trên */}
          <circle cx="165" cy="102" r="64" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.1" />
          {/* Đường thẳng a1 cắt (O) */}
          <line x1="42" y1="88" x2="225" y2="20" stroke="#004d95" strokeWidth="2" />
          {/* Đường thẳng a2 tiếp xúc (O) tại (165, 166) */}
          <line x1="42" y1="166" x2="278" y2="166" stroke="#dc2626" strokeWidth="2" />

          {/* Khoảng cách d1 (từ O vuông góc a1) và d2 (từ O vuông góc a2) + bán kính R */}
          <line x1="165" y1="102" x2="147.8" y2="55.6" stroke="#004d95" strokeWidth="1.7" />
          <line x1="165" y1="102" x2="165" y2="166" stroke="#dc2626" strokeWidth="1.7" />
          <line x1="165" y1="102" x2="227.5" y2="88" stroke="#059669" strokeWidth="1.8" />
          <polyline points="165,156 175,156 175,166" fill="none" stroke="#334155" strokeWidth="1.4" />

          <circle cx="165" cy="102" r="2.8" fill="#0f172a" />
          <text x="148" y="108" fontSize="13" fontWeight="800" fill="#0f172a">O</text>
          <text x="64" y="72" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#004d95">a₁</text>
          <text x="64" y="159" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#dc2626">a₂</text>
          <text x="140" y="84" fontSize="12" fontWeight="700" fontStyle="italic" fill="#004d95">d₁</text>
          <text x="171" y="138" fontSize="12" fontWeight="700" fontStyle="italic" fill="#dc2626">d₂</text>
          <text x="198" y="90" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#059669">R</text>
        </svg>
      );

    case "ch5-end-5-36-sol":
      return (
        <svg
          viewBox="0 0 320 205"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.36: Đường tròn (O) đường kính BC = 6 cm, tam giác ABC vuông tại A với góc B = 60 độ và hình quạt OAC"
        >
          {/* Tâm O(160, 110), R = 78; B(82, 110), C(238, 110); A(121, 42.5) [góc -120° => ΔOAB đều, ∠AOC = 120°] */}
          <circle cx="160" cy="110" r="78" fill="#f8fafc" stroke="#004d95" strokeWidth="2.1" />
          {/* Hình quạt tròn OAC (120°) tô xanh nhạt */}
          <path d="M 160,110 L 121,42.5 A 78,78 0 0,1 238,110 Z" fill="#bae6fd" fillOpacity="0.55" />
          <polygon points="121,42.5 82,110 238,110" fill="none" stroke="#0f172a" strokeWidth="2.1" />
          <line x1="160" y1="110" x2="121" y2="42.5" stroke="#004d95" strokeWidth="1.9" />
          {/* Cung nhỏ AC nổi bật màu đỏ */}
          <path d="M 121,42.5 A 78,78 0 0,1 238,110" fill="none" stroke="#dc2626" strokeWidth="3" />

          <circle cx="160" cy="110" r="3" fill="#0f172a" />
          <text x="112" y="34" fontSize="14" fontWeight="800" fill="#0f172a">A</text>
          <text x="66" y="116" fontSize="14" fontWeight="800" fill="#0f172a">B</text>
          <text x="244" y="116" fontSize="14" fontWeight="800" fill="#0f172a">C</text>
          <text x="155" y="128" fontSize="13.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="160" y="146" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="middle">
            BC = 6 cm
          </text>
        </svg>
      );

    case "ch5-end-5-37-sol":
      return (
        <svg
          viewBox="0 0 280 210"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.37: Hình vuông ABCD nội tiếp đường tròn (O; 4 cm), cung lớn AB và hình quạt OAB"
        >
          {/* Tâm O(140, 105), R = 76; A(86.3, 51.3), B(193.7, 51.3), C(193.7, 158.7), D(86.3, 158.7) */}
          {/* Cung lớn AB (270°) tô nét đỏ */}
          <circle cx="140" cy="105" r="76" fill="#f8fafc" stroke="#dc2626" strokeWidth="2.8" />
          {/* Hình quạt nhỏ OAB (90°) tô xanh nhạt */}
          <path d="M 140,105 L 86.3,51.3 A 76,76 0 0,1 193.7,51.3 Z" fill="#bae6fd" fillOpacity="0.6" stroke="#004d95" strokeWidth="2.2" />
          <rect x="86.3" y="51.3" width="107.4" height="107.4" fill="none" stroke="#0f172a" strokeWidth="2" />
          <line x1="86.3" y1="51.3" x2="193.7" y2="158.7" stroke="#64748b" strokeWidth="1.5" />
          <line x1="193.7" y1="51.3" x2="86.3" y2="158.7" stroke="#64748b" strokeWidth="1.5" />

          <circle cx="140" cy="105" r="3" fill="#0f172a" />
          <text x="70" y="48" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="198" y="48" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="198" y="172" fontSize="13.5" fontWeight="800" fill="#0f172a">C</text>
          <text x="70" y="172" fontSize="13.5" fontWeight="800" fill="#0f172a">D</text>
          <text x="135" y="124" fontSize="13" fontWeight="800" fill="#0f172a">O</text>
        </svg>
      );

    case "ch5-end-5-38-sol":
      return (
        <svg
          viewBox="0 0 360 215"
          className="w-full max-w-[340px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.38: Ba đường tròn (A; 1,5 cm), (B; 3 cm) và (C; 2 cm) với AB = 2 cm, BC = 1 cm"
        >
          {/* 1 cm = 28px => A(110, 108) [R=42], B(166, 108) [R=84], C(194, 108) [R=56]
              Kiểm tra tiếp xúc trong (B) và (C): 166 + 84 = 250 = 194 + 56 (CHÍNH XÁC 100%!) */}
          <circle cx="166" cy="108" r="84" fill="#e0f2fe" fillOpacity="0.35" stroke="#004d95" strokeWidth="2.1" />
          <circle cx="194" cy="108" r="56" fill="#d1fae5" fillOpacity="0.4" stroke="#059669" strokeWidth="2.1" />
          <circle cx="110" cy="108" r="42" fill="#fee2e2" fillOpacity="0.4" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="68" y1="108" x2="262" y2="108" stroke="#64748b" strokeWidth="1.4" />

          <circle cx="110" cy="108" r="2.8" fill="#dc2626" />
          <circle cx="166" cy="108" r="2.8" fill="#004d95" />
          <circle cx="194" cy="108" r="2.8" fill="#059669" />
          <circle cx="250" cy="108" r="3" fill="#059669" />

          <text x="105" y="100" fontSize="13" fontWeight="800" fill="#dc2626">A</text>
          <text x="161" y="100" fontSize="13" fontWeight="800" fill="#004d95">B</text>
          <text x="190" y="100" fontSize="13" fontWeight="800" fill="#059669">C</text>
          <text x="138" y="123" fontSize="11" fontWeight="700" fill="#475569" textAnchor="middle">2</text>
          <text x="180" y="123" fontSize="11" fontWeight="700" fill="#475569" textAnchor="middle">1</text>
        </svg>
      );

    case "ch5-end-5-39-sol":
      return (
        <svg
          viewBox="0 0 340 215"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 5.39: Hai đường tròn (B; BA) và (C; CA) cắt nhau tại A và A' của tam giác vuông ABC"
        >
          {/* Tam giác vuông tỉ lệ 3-4-5: B(112, 108) [R=60], C(212, 108) [R=80], BC = 100
              A(148, 60) và A'(148, 156) [BA = 60, CA = 80, ∠BAC = ∠BA'C = 90° chính xác 100%!] */}
          <circle cx="112" cy="108" r="60" fill="#f0f9ff" fillOpacity="0.4" stroke="#004d95" strokeWidth="2" />
          <circle cx="212" cy="108" r="80" fill="#fef2f2" fillOpacity="0.35" stroke="#dc2626" strokeWidth="2" />
          <polygon points="148,60 112,108 148,156 212,108" fill="none" stroke="#0f172a" strokeWidth="2.1" />
          <line x1="112" y1="108" x2="212" y2="108" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />

          <circle cx="112" cy="108" r="2.8" fill="#0f172a" />
          <circle cx="212" cy="108" r="2.8" fill="#0f172a" />
          <circle cx="148" cy="60" r="3" fill="#0f172a" />
          <circle cx="148" cy="156" r="3" fill="#0f172a" />

          <text x="143" y="51" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="142" y="174" fontSize="13.5" fontWeight="800" fill="#0f172a">A&apos;</text>
          <text x="96" y="113" fontSize="13.5" fontWeight="800" fill="#004d95">B</text>
          <text x="218" y="113" fontSize="13.5" fontWeight="800" fill="#dc2626">C</text>
        </svg>
      );

    case "ch5-end-5-40-prompt":
      return (
        <svg
          viewBox="0 0 380 215"
          className="w-full max-w-[360px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.46: Hai đường tròn (O) và (O') cắt nhau tại A, B, đường thẳng d qua A tạo hình thang vuông OO'KI"
        >
          {/* (O; 72) tại O(136, 114); (O'; 58) tại O'(238, 114) [OO' = 102]
              Giao điểm A(195.8, 74.1), B(195.8, 153.9).
              Đường thẳng d nghiêng nhẹ qua A(195.8, 74.1) cắt (O) tại E(86.6, 61.9) và (O') tại F(281.5, 83.6).
              I trung điểm AE = (141.2, 68), K trung điểm AF = (238.6, 78.8) -> hình thang vuông OO'KI! */}
          <circle cx="136" cy="114" r="72" fill="#f8fafc" stroke="#004d95" strokeWidth="2" />
          <circle cx="238" cy="114" r="58" fill="#f8fafc" fillOpacity="0.5" stroke="#004d95" strokeWidth="2" />

          {/* Hình thang vuông OO'KI tô nhạt nổi bật */}
          <polygon points="136,114 238,114 238.6,78.8 141.2,68" fill="#fee2e2" fillOpacity="0.5" stroke="#dc2626" strokeWidth="2.1" />
          {/* Đường thẳng d qua E, A, F */}
          <line x1="65" y1="59.5" x2="310" y2="86.8" stroke="#0f172a" strokeWidth="2.1" />

          <circle cx="136" cy="114" r="2.8" fill="#0f172a" />
          <circle cx="238" cy="114" r="2.8" fill="#0f172a" />
          <circle cx="195.8" cy="74.1" r="3" fill="#0f172a" />
          <circle cx="195.8" cy="153.9" r="2.8" fill="#0f172a" />
          <circle cx="141.2" cy="68" r="2.8" fill="#dc2626" />
          <circle cx="238.6" cy="78.8" r="2.8" fill="#dc2626" />

          <text x="122" y="128" fontSize="13.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="242" y="128" fontSize="13.5" fontWeight="800" fill="#0f172a">O&apos;</text>
          <text x="193" y="65" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="193" y="172" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="72" y="55" fontSize="13" fontWeight="800" fill="#0f172a">E</text>
          <text x="284" y="77" fontSize="13" fontWeight="800" fill="#0f172a">F</text>
          <text x="137" y="59" fontSize="13" fontWeight="800" fill="#dc2626">I</text>
          <text x="236" y="70" fontSize="13" fontWeight="800" fill="#dc2626">K</text>
          <text x="306" y="81" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#0f172a">d</text>
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 6 (TOÁN 9 TẬP 2) — ĐỒ THỊ PARABOL y = ax² & HÌNH MINH HỌA
    ===================================================================== */
    case "ch6-b18-parabol-theory":
      return (
        <svg
          viewBox="0 0 380 185"
          className="w-full max-w-[370px] h-auto mx-auto"
          role="img"
          aria-label="Đồ thị parabol y = ax² trong hai trường hợp a > 0 và a < 0"
        >
          {/* Trái: a > 0 */}
          <g transform="translate(10, 8)">
            <line x1="15" y1="130" x2="165" y2="130" stroke="#334155" strokeWidth="1.5" />
            <line x1="90" y1="145" x2="90" y2="14" stroke="#334155" strokeWidth="1.5" />
            <polygon points="165,130 158,126.5 158,133.5" fill="#334155" />
            <polygon points="90,14 86.5,21 93.5,21" fill="#334155" />
            <polyline
              points={buildParabolaPath(0.6, -2.6, 2.6, 90, 130, 24, 24)}
              fill="none"
              stroke="#004d95"
              strokeWidth="2.5"
            />
            <circle cx="90" cy="130" r="3" fill="#dc2626" />
            <text x="159" y="123" fontSize="11.5" fontStyle="italic" fill="#334155">x</text>
            <text x="96" y="22" fontSize="11.5" fontStyle="italic" fill="#334155">y</text>
            <text x="77" y="143" fontSize="11.5" fontWeight="700" fill="#0f172a">O</text>
            <text x="90" y="167" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="middle">
              a &gt; 0 (trên Ox)
            </text>
          </g>

          {/* Phải: a < 0 */}
          <g transform="translate(200, 8)">
            <line x1="15" y1="36" x2="165" y2="36" stroke="#334155" strokeWidth="1.5" />
            <line x1="90" y1="145" x2="90" y2="14" stroke="#334155" strokeWidth="1.5" />
            <polygon points="165,36 158,32.5 158,39.5" fill="#334155" />
            <polygon points="90,14 86.5,21 93.5,21" fill="#334155" />
            <polyline
              points={buildParabolaPath(-0.6, -2.6, 2.6, 90, 36, 24, 24)}
              fill="none"
              stroke="#dc2626"
              strokeWidth="2.5"
            />
            <circle cx="90" cy="36" r="3" fill="#dc2626" />
            <text x="159" y="29" fontSize="11.5" fontStyle="italic" fill="#334155">x</text>
            <text x="96" y="22" fontSize="11.5" fontStyle="italic" fill="#334155">y</text>
            <text x="77" y="31" fontSize="11.5" fontWeight="700" fill="#0f172a">O</text>
            <text x="90" y="167" fontSize="12" fontWeight="700" fill="#dc2626" textAnchor="middle">
              a &lt; 0 (dưới Ox)
            </text>
          </g>
        </svg>
      );

    case "ch6-b18-6-4-sol":
      return (
        <svg
          viewBox="0 0 420 195"
          className="w-full max-w-[400px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 6.4: Đồ thị hàm số y = 3x² và y = -(1/3)x²"
        >
          {/* a) y = 3x² */}
          <g transform="translate(10, 8)">
            <line x1="18" y1="142" x2="182" y2="142" stroke="#334155" strokeWidth="1.5" />
            <line x1="100" y1="158" x2="100" y2="12" stroke="#334155" strokeWidth="1.5" />
            <polyline
              points={buildParabolaPath(3, -1.75, 1.75, 100, 142, 34, 13)}
              fill="none"
              stroke="#004d95"
              strokeWidth="2.4"
            />
            {/* Điểm (-1; 3) và (1; 3) */}
            <line x1="66" y1="103" x2="134" y2="103" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
            <line x1="66" y1="103" x2="66" y2="142" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
            <line x1="134" y1="103" x2="134" y2="142" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
            <circle cx="66" cy="103" r="3" fill="#004d95" />
            <circle cx="134" cy="103" r="3" fill="#004d95" />
            <circle cx="100" cy="142" r="2.8" fill="#0f172a" />
            <text x="61" y="155" fontSize="10.5" fill="#475569">-1</text>
            <text x="131" y="155" fontSize="10.5" fill="#475569">1</text>
            <text x="104" y="100" fontSize="10.5" fill="#475569">3</text>
            <text x="100" y="178" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="middle">
              a) y = 3x²
            </text>
          </g>

          {/* b) y = -(1/3)x² */}
          <g transform="translate(215, 8)">
            <line x1="18" y1="36" x2="182" y2="36" stroke="#334155" strokeWidth="1.5" />
            <line x1="100" y1="158" x2="100" y2="12" stroke="#334155" strokeWidth="1.5" />
            <polyline
              points={buildParabolaPath(-1 / 3, -3.5, 3.5, 100, 36, 20, 26)}
              fill="none"
              stroke="#dc2626"
              strokeWidth="2.4"
            />
            {/* Điểm (-3; -3) và (3; -3) */}
            <line x1="40" y1="114" x2="160" y2="114" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
            <line x1="40" y1="36" x2="40" y2="114" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
            <line x1="160" y1="36" x2="160" y2="114" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 2" />
            <circle cx="40" cy="114" r="3" fill="#dc2626" />
            <circle cx="160" cy="114" r="3" fill="#dc2626" />
            <circle cx="100" cy="36" r="2.8" fill="#0f172a" />
            <text x="34" y="30" fontSize="10.5" fill="#475569">-3</text>
            <text x="157" y="30" fontSize="10.5" fill="#475569">3</text>
            <text x="104" y="125" fontSize="10.5" fill="#475569">-3</text>
            <text x="100" y="178" fontSize="12" fontWeight="700" fill="#dc2626" textAnchor="middle">
              b) y = -(1/3)x²
            </text>
          </g>
        </svg>
      );

    case "ch6-b18-6-5-prompt":
      return (
        <svg
          viewBox="0 0 280 205"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Hình 6.6: Đồ thị parabol y = ax² đi qua điểm M(2; 2)"
        >
          {/* O(140, 165), 1 đơn vị = 28px => M(2; 2) = (196, 109) */}
          <line x1="28" y1="165" x2="256" y2="165" stroke="#334155" strokeWidth="1.6" />
          <line x1="140" y1="188" x2="140" y2="14" stroke="#334155" strokeWidth="1.6" />
          <polygon points="256,165 248,161.5 248,168.5" fill="#334155" />
          <polygon points="140,14 136.5,22 143.5,22" fill="#334155" />
          <polyline
            points={buildParabolaPath(0.5, -3.1, 3.1, 140, 165, 28, 28)}
            fill="none"
            stroke="#004d95"
            strokeWidth="2.5"
          />
          <line x1="196" y1="109" x2="196" y2="165" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 2" />
          <line x1="140" y1="109" x2="196" y2="109" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 2" />
          <circle cx="196" cy="109" r="3.6" fill="#dc2626" />
          <circle cx="140" cy="165" r="2.8" fill="#0f172a" />

          <text x="203" y="106" fontSize="12.5" fontWeight="800" fill="#dc2626">M(2; 2)</text>
          <text x="193" y="180" fontSize="11.5" fill="#475569">2</text>
          <text x="128" y="113" fontSize="11.5" fill="#475569">2</text>
          <text x="128" y="179" fontSize="11.5" fontWeight="700" fill="#0f172a">O</text>
          <text x="249" y="157" fontSize="12" fontStyle="italic" fill="#334155">x</text>
          <text x="147" y="23" fontSize="12" fontStyle="italic" fill="#334155">y</text>
        </svg>
      );

    case "ch6-b18-6-6-prompt":
      return (
        <svg
          viewBox="0 0 280 215"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Hình 6.7: Hai đường cong parabol y = x² màu cam nằm trên Ox và y = -3x² màu xanh lá nằm dưới Ox"
        >
          {/* O(140, 108), scaleX = 28, scaleY = 18 */}
          <line x1="24" y1="108" x2="256" y2="108" stroke="#334155" strokeWidth="1.6" />
          <line x1="140" y1="198" x2="140" y2="14" stroke="#334155" strokeWidth="1.6" />
          <polygon points="256,108 248,104.5 248,111.5" fill="#334155" />
          <polygon points="140,14 136.5,22 143.5,22" fill="#334155" />

          {/* Parabol y = x² màu cam nằm trên Ox */}
          <polyline
            points={buildParabolaPath(1, -2.2, 2.2, 140, 108, 36, 18)}
            fill="none"
            stroke="#ea580c"
            strokeWidth="2.6"
          />
          {/* Parabol y = -3x² màu xanh lá nằm dưới Ox */}
          <polyline
            points={buildParabolaPath(-3, -1.25, 1.25, 140, 108, 36, 18)}
            fill="none"
            stroke="#16a34a"
            strokeWidth="2.6"
          />
          <circle cx="140" cy="108" r="2.8" fill="#0f172a" />
          <text x="128" y="122" fontSize="11.5" fontWeight="700" fill="#0f172a">O</text>
          <text x="249" y="100" fontSize="12" fontStyle="italic" fill="#334155">x</text>
          <text x="147" y="23" fontSize="12" fontStyle="italic" fill="#334155">y</text>
        </svg>
      );

    case "ch6-b18-6-7-prompt":
      return (
        <svg
          viewBox="0 0 360 215"
          className="w-full max-w-[340px] h-auto mx-auto"
          role="img"
          aria-label="Hình 6.8: Cổng vòm parabol y = ax² rộng AB = 6 m, cao OI = 4,5 m, điểm H cách I 2 m"
        >
          {/* O(180, 42), scaleX = 36 (3m = 108px), scaleY = 28 (4.5m = 126px)
              A(-3; -4.5) = (72, 168), B(3; -4.5) = (288, 168), I(0; -4.5) = (180, 168)
              H(2; -4.5) = (252, 168), K(2; -2) = (252, 98) */}
          {/* Nền cổng vòm tô nhạt */}
          <line x1="36" y1="42" x2="324" y2="42" stroke="#334155" strokeWidth="1.5" />
          <line x1="180" y1="186" x2="180" y2="14" stroke="#334155" strokeWidth="1.5" />
          <polygon points="324,42 316,38.5 316,45.5" fill="#334155" />
          <polygon points="180,14 176.5,22 183.5,22" fill="#334155" />

          {/* Vòm parabol y = -0,5x² */}
          <polyline
            points={buildParabolaPath(-0.5, -3, 3, 180, 42, 36, 28)}
            fill="none"
            stroke="#004d95"
            strokeWidth="2.8"
          />
          {/* Mặt đất AB */}
          <line x1="50" y1="168" x2="310" y2="168" stroke="#78350f" strokeWidth="2.2" />
          {/* Đoạn HK cần tính (nét liền đỏ) */}
          <line x1="252" y1="98" x2="252" y2="168" stroke="#dc2626" strokeWidth="2.8" />
          <polyline points="242,168 242,158 252,158" fill="none" stroke="#334155" strokeWidth="1.4" />

          <circle cx="180" cy="42" r="2.8" fill="#0f172a" />
          <circle cx="252" cy="98" r="3" fill="#dc2626" />

          <text x="166" y="36" fontSize="13" fontWeight="800" fill="#0f172a">O</text>
          <text x="64" y="185" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="284" y="185" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="176" y="185" fontSize="13" fontWeight="800" fill="#0f172a">I</text>
          <text x="248" y="185" fontSize="13" fontWeight="800" fill="#dc2626">H</text>
          <text x="259" y="96" fontSize="13" fontWeight="800" fill="#dc2626">K</text>

          <text x="173" y="112" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="end">4,5 m</text>
          <text x="216" y="183" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">2 m</text>
          <text x="261" y="138" fontSize="14.5" fontWeight="800" fill="#dc2626">?</text>
          <text x="180" y="206" fontSize="12" fontWeight="700" fill="#475569" textAnchor="middle">
            AB = 6 m
          </text>
        </svg>
      );

    case "ch6-ltc-6-16-sol":
      return (
        <svg
          viewBox="0 0 280 205"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 6.16: Đồ thị hàm số y = √3 x² đi qua điểm A(2; 4√3)"
        >
          {/* O(140, 168), scaleX = 32, scaleY = 18 => A(2; 4√3 ≈ 6.93) = (204, 43.3) */}
          <line x1="26" y1="168" x2="256" y2="168" stroke="#334155" strokeWidth="1.5" />
          <line x1="140" y1="188" x2="140" y2="14" stroke="#334155" strokeWidth="1.5" />
          <polygon points="256,168 248,164.5 248,171.5" fill="#334155" />
          <polygon points="140,14 136.5,22 143.5,22" fill="#334155" />
          <polyline
            points={buildParabolaPath(Math.sqrt(3), -2.15, 2.15, 140, 168, 32, 18)}
            fill="none"
            stroke="#004d95"
            strokeWidth="2.5"
          />
          <line x1="204" y1="43.3" x2="204" y2="168" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 2" />
          <line x1="140" y1="43.3" x2="204" y2="43.3" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 2" />
          <circle cx="204" cy="43.3" r="3.4" fill="#dc2626" />
          <circle cx="140" cy="168" r="2.8" fill="#0f172a" />

          <text x="201" y="182" fontSize="11.5" fill="#475569">2</text>
          <text x="128" y="182" fontSize="11.5" fontWeight="700" fill="#0f172a">O</text>
          <text x="210" y="42" fontSize="12" fontWeight="800" fill="#dc2626">A</text>
          <SvgSqrt x={100} y={48} prefix="4" radicand="3" color="#004d95" fontSize={12.5} />
        </svg>
      );

    case "ch6-ltc-6-21-sol":
      return (
        <svg
          viewBox="0 0 260 205"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 6.21: Tấm tôn hình vuông cạnh x cắt bỏ 4 góc vuông cạnh 8 cm"
        >
          {/* Hình vuông ngoài 150x150 tại (55, 25), cắt 4 góc vuông 34x34 */}
          <rect x="55" y="25" width="150" height="150" fill="#e0f2fe" stroke="#0f172a" strokeWidth="2" />
          {/* 4 góc bị cắt tô xám gạch */}
          <rect x="55" y="25" width="34" height="34" fill="#fca5a5" fillOpacity="0.65" stroke="#dc2626" strokeWidth="1.6" />
          <rect x="171" y="25" width="34" height="34" fill="#fca5a5" fillOpacity="0.65" stroke="#dc2626" strokeWidth="1.6" />
          <rect x="55" y="141" width="34" height="34" fill="#fca5a5" fillOpacity="0.65" stroke="#dc2626" strokeWidth="1.6" />
          <rect x="171" y="141" width="34" height="34" fill="#fca5a5" fillOpacity="0.65" stroke="#dc2626" strokeWidth="1.6" />
          {/* Đáy hộp hình vuông ở giữa */}
          <rect x="89" y="59" width="82" height="82" fill="#ffffff" stroke="#004d95" strokeWidth="1.8" strokeDasharray="4 3" />

          <text x="130" y="104" fontSize="12.5" fontWeight="700" fill="#004d95" textAnchor="middle">
            x - 16
          </text>
          <text x="72" y="46" fontSize="11.5" fontWeight="800" fill="#b91c1c" textAnchor="middle">
            8
          </text>
          <text x="130" y="195" fontSize="13.5" fontWeight="800" fill="#dc2626" textAnchor="middle">
            x = ?
          </text>
        </svg>
      );

    case "ch6-end-6-40-prompt":
      return (
        <svg
          viewBox="0 0 280 215"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Hình 6.11: Hai đường parabol y = ax² nằm trên Ox và y = bx² nằm dưới Ox"
        >
          <line x1="24" y1="108" x2="256" y2="108" stroke="#334155" strokeWidth="1.6" />
          <line x1="140" y1="198" x2="140" y2="14" stroke="#334155" strokeWidth="1.6" />
          <polygon points="256,108 248,104.5 248,111.5" fill="#334155" />
          <polygon points="140,14 136.5,22 143.5,22" fill="#334155" />

          {/* y = ax² nằm trên Ox */}
          <polyline
            points={buildParabolaPath(0.7, -2.5, 2.5, 140, 108, 32, 19)}
            fill="none"
            stroke="#004d95"
            strokeWidth="2.5"
          />
          {/* y = bx² nằm dưới Ox */}
          <polyline
            points={buildParabolaPath(-0.7, -2.5, 2.5, 140, 108, 32, 19)}
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.5"
          />
          <circle cx="140" cy="108" r="2.8" fill="#0f172a" />
          <text x="200" y="42" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#004d95">
            y = ax²
          </text>
          <text x="200" y="178" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#dc2626">
            y = bx²
          </text>
          <text x="128" y="122" fontSize="11.5" fontWeight="700" fill="#0f172a">O</text>
          <text x="249" y="100" fontSize="12" fontStyle="italic" fill="#334155">x</text>
          <text x="147" y="23" fontSize="12" fontStyle="italic" fill="#334155">y</text>
        </svg>
      );

    case "ch6-end-6-45-sol":
      return (
        <svg
          viewBox="0 0 280 215"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 6.45: Hai đồ thị đối xứng y = (5/2)x² và y = -(5/2)x² trên cùng mặt phẳng tọa độ"
        >
          <line x1="24" y1="108" x2="256" y2="108" stroke="#334155" strokeWidth="1.6" />
          <line x1="140" y1="198" x2="140" y2="14" stroke="#334155" strokeWidth="1.6" />
          <polygon points="256,108 248,104.5 248,111.5" fill="#334155" />
          <polygon points="140,14 136.5,22 143.5,22" fill="#334155" />

          <polyline
            points={buildParabolaPath(2.5, -1.8, 1.8, 140, 108, 34, 10)}
            fill="none"
            stroke="#004d95"
            strokeWidth="2.5"
          />
          <polyline
            points={buildParabolaPath(-2.5, -1.8, 1.8, 140, 108, 34, 10)}
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.5"
          />
          <circle cx="140" cy="108" r="2.8" fill="#0f172a" />
          <text x="196" y="42" fontSize="12" fontWeight="700" fill="#004d95">y = (5/2)x²</text>
          <text x="194" y="178" fontSize="12" fontWeight="700" fill="#dc2626">y = -(5/2)x²</text>
          <text x="128" y="122" fontSize="11.5" fontWeight="700" fill="#0f172a">O</text>
        </svg>
      );

    case "ch6-end-6-46-sol":
      return (
        <svg
          viewBox="0 0 280 205"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 6.46: Đồ thị parabol y = (1/3)x² đi qua điểm A(3; 3)"
        >
          {/* O(140, 168), scaleX = 24, scaleY = 26 => A(3; 3) = (212, 90) */}
          <line x1="24" y1="168" x2="256" y2="168" stroke="#334155" strokeWidth="1.5" />
          <line x1="140" y1="188" x2="140" y2="14" stroke="#334155" strokeWidth="1.5" />
          <polygon points="256,168 248,164.5 248,171.5" fill="#334155" />
          <polygon points="140,14 136.5,22 143.5,22" fill="#334155" />

          <polyline
            points={buildParabolaPath(1 / 3, -3.9, 3.9, 140, 168, 24, 26)}
            fill="none"
            stroke="#004d95"
            strokeWidth="2.5"
          />
          <line x1="212" y1="90" x2="212" y2="168" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 2" />
          <line x1="140" y1="90" x2="212" y2="90" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 2" />
          <circle cx="212" cy="90" r="3.4" fill="#dc2626" />
          <circle cx="140" cy="168" r="2.8" fill="#0f172a" />

          <text x="218" y="88" fontSize="12.5" fontWeight="800" fill="#dc2626">A(3; 3)</text>
          <text x="209" y="182" fontSize="11.5" fill="#475569">3</text>
          <text x="128" y="94" fontSize="11.5" fill="#475569">3</text>
          <text x="128" y="182" fontSize="11.5" fontWeight="700" fill="#0f172a">O</text>
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 7 (TOÁN 9 TẬP 2) — BẢNG & BIỂU ĐỒ TẦN SỐ, TẦN SỐ TƯƠNG ĐỐI
    ===================================================================== */
    case "ch7-b22-bieu-do-tan-so-theory":
      return (
        <svg
          viewBox="0 0 360 175"
          className="w-full max-w-[350px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa biểu đồ tần số dạng cột và dạng đoạn thẳng"
        >
          {/* Trái: Biểu đồ cột */}
          <g transform="translate(8, 10)">
            <line x1="24" y1="126" x2="162" y2="126" stroke="#334155" strokeWidth="1.5" />
            <line x1="24" y1="126" x2="24" y2="18" stroke="#334155" strokeWidth="1.5" />
            <rect x="40" y="68" width="24" height="58" fill="#0284c7" rx="2" />
            <rect x="80" y="38" width="24" height="88" fill="#004d95" rx="2" />
            <rect x="120" y="84" width="24" height="42" fill="#38bdf8" rx="2" />
            <text x="52" y="63" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">8</text>
            <text x="92" y="33" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">12</text>
            <text x="132" y="79" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">6</text>
            <text x="92" y="152" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">
              Biểu đồ cột
            </text>
          </g>

          {/* Phải: Biểu đồ đoạn thẳng */}
          <g transform="translate(188, 10)">
            <line x1="24" y1="126" x2="162" y2="126" stroke="#334155" strokeWidth="1.5" />
            <line x1="24" y1="126" x2="24" y2="18" stroke="#334155" strokeWidth="1.5" />
            <polyline points="52,68 92,38 132,84" fill="none" stroke="#dc2626" strokeWidth="2.4" />
            <circle cx="52" cy="68" r="3.5" fill="#dc2626" />
            <circle cx="92" cy="38" r="3.5" fill="#dc2626" />
            <circle cx="132" cy="84" r="3.5" fill="#dc2626" />
            <text x="52" y="60" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">8</text>
            <text x="92" y="30" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">12</text>
            <text x="132" y="76" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">6</text>
            <text x="92" y="152" fontSize="11.5" fontWeight="700" fill="#dc2626" textAnchor="middle">
              Biểu đồ đoạn thẳng
            </text>
          </g>
        </svg>
      );

    case "ch7-b22-7-3-prompt":
      return (
        <svg
          viewBox="0 0 360 205"
          className="w-full max-w-[350px] h-auto mx-auto"
          role="img"
          aria-label="Hình 7.7: Biểu đồ cột phương tiện đến trường của bạn Mai trong tháng Chín"
        >
          <text x="185" y="18" fontSize="12.5" fontWeight="800" fill="#004d95" textAnchor="middle">
            Phương tiện đến trường của Mai
          </text>
          {/* Lưới ngang y: 0 -> 12 (1 đơn vị = 10px, đáy y = 160) */}
          {[0, 2, 4, 6, 8, 10, 12].map((v) => (
            <g key={v}>
              <line x1="48" y1={160 - v * 10} x2="332" y2={160 - v * 10} stroke="#e2e8f0" strokeWidth="1" />
              <text x="41" y={164 - v * 10} fontSize="10.5" fill="#475569" textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          <line x1="48" y1="160" x2="335" y2="160" stroke="#334155" strokeWidth="1.5" />
          <line x1="48" y1="160" x2="48" y2="32" stroke="#334155" strokeWidth="1.5" />

          {/* 3 cột: Xe buýt (9), Xe máy (5), Xe đạp (8) */}
          <rect x="78" y="70" width="44" height="90" fill="#0284c7" rx="2" />
          <rect x="168" y="110" width="44" height="50" fill="#0284c7" rx="2" />
          <rect x="258" y="80" width="44" height="80" fill="#0284c7" rx="2" />

          <text x="100" y="64" fontSize="11.5" fontWeight="800" fill="#0f172a" textAnchor="middle">9</text>
          <text x="190" y="104" fontSize="11.5" fontWeight="800" fill="#0f172a" textAnchor="middle">5</text>
          <text x="280" y="74" fontSize="11.5" fontWeight="800" fill="#0f172a" textAnchor="middle">8</text>

          <text x="100" y="178" fontSize="11.5" fontWeight="700" fill="#334155" textAnchor="middle">Xe buýt</text>
          <text x="190" y="178" fontSize="11.5" fontWeight="700" fill="#334155" textAnchor="middle">Xe máy</text>
          <text x="280" y="178" fontSize="11.5" fontWeight="700" fill="#334155" textAnchor="middle">Xe đạp</text>
          <text x="16" y="102" fontSize="11" fontWeight="700" fill="#004d95" transform="rotate(-90 16 102)" textAnchor="middle">
            Số ngày
          </text>
        </svg>
      );

    case "ch7-b22-7-4-prompt":
      return (
        <svg
          viewBox="0 0 380 205"
          className="w-full max-w-[370px] h-auto mx-auto"
          role="img"
          aria-label="Hình 7.8: Biểu đồ đoạn thẳng số lượng các loại ô tô qua trạm thu phí trong 1 giờ"
        >
          <text x="195" y="18" fontSize="12.5" fontWeight="800" fill="#004d95" textAnchor="middle">
            Số lượng các loại ô tô
          </text>
          {/* Lưới ngang y: 0, 5, 10, 15 (1 đơn vị = 8px, đáy y = 156) */}
          {[0, 5, 10, 15].map((v) => (
            <g key={v}>
              <line x1="48" y1={156 - v * 8} x2="352" y2={156 - v * 8} stroke="#e2e8f0" strokeWidth="1" />
              <text x="41" y={160 - v * 8} fontSize="10.5" fill="#475569" textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          <line x1="48" y1="156" x2="355" y2="156" stroke="#334155" strokeWidth="1.5" />
          <line x1="48" y1="156" x2="48" y2="30" stroke="#334155" strokeWidth="1.5" />

          {/* Các điểm: (88, 9->84), (168, 14->44), (248, 5->116), (328, 3->132) */}
          <polyline points="88,84 168,44 248,116 328,132" fill="none" stroke="#004d95" strokeWidth="2.6" />
          <circle cx="88" cy="84" r="4" fill="#004d95" />
          <circle cx="168" cy="44" r="4" fill="#004d95" />
          <circle cx="248" cy="116" r="4" fill="#004d95" />
          <circle cx="328" cy="132" r="4" fill="#004d95" />

          <text x="98" y="82" fontSize="11.5" fontWeight="800" fill="#0f172a">9</text>
          <text x="178" y="45" fontSize="11.5" fontWeight="800" fill="#dc2626">14</text>
          <text x="258" y="114" fontSize="11.5" fontWeight="800" fill="#0f172a">5</text>
          <text x="338" y="135" fontSize="11.5" fontWeight="800" fill="#0f172a">3</text>

          <text x="88" y="174" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">Xe 4 chỗ</text>
          <text x="168" y="174" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">Xe 7 chỗ</text>
          <text x="248" y="174" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">Xe 9 chỗ</text>
          <text x="328" y="174" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">Xe ≥16 chỗ</text>
          <text x="16" y="96" fontSize="11" fontWeight="700" fill="#004d95" transform="rotate(-90 16 96)" textAnchor="middle">
            Số xe
          </text>
        </svg>
      );

    case "ch7-b22-7-5-sol":
      return (
        <svg
          viewBox="0 0 420 215"
          className="w-full max-w-[410px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 7.5: Biểu đồ cột và đoạn thẳng số lượng các thiên tai tại Việt Nam 1990-2021"
        >
          <text x="215" y="18" fontSize="12" fontWeight="800" fill="#004d95" textAnchor="middle">
            Số lượng các thiên tai tại Việt Nam (1990 – 2021)
          </text>
          {/* Lưới ngang y: 0, 20, 40, 60, 80, 100 (100 = 125px => 1 đơn vị = 1.25px, đáy y = 165) */}
          {[0, 20, 40, 60, 80, 100].map((v) => (
            <g key={v}>
              <line x1="48" y1={165 - v * 1.25} x2="395" y2={165 - v * 1.25} stroke="#e2e8f0" strokeWidth="1" />
              <text x="42" y={169 - v * 1.25} fontSize="10" fill="#475569" textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          <line x1="48" y1="165" x2="398" y2="165" stroke="#334155" strokeWidth="1.5" />
          <line x1="48" y1="165" x2="48" y2="34" stroke="#334155" strokeWidth="1.5" />

          {/* 5 cột: Hạn hán (6), Bệnh dịch (9), Lũ lụt (71), Sạt lở đất (6), Bão (94) */}
          {[
            { label: "Hạn hán", v: 6, x: 82 },
            { label: "Bệnh dịch", v: 9, x: 152 },
            { label: "Lũ lụt", v: 71, x: 222 },
            { label: "Sạt lở đất", v: 6, x: 292 },
            { label: "Bão", v: 94, x: 362 },
          ].map((item) => {
            const h = item.v * 1.25;
            const y = 165 - h;
            return (
              <g key={item.label}>
                <rect x={item.x - 18} y={y} width="36" height={h} fill="#38bdf8" fillOpacity="0.75" rx="2" />
                <text x={item.x} y={y - 6} fontSize="11" fontWeight="800" fill="#0f172a" textAnchor="middle">
                  {item.v}
                </text>
                <text x={item.x} y="183" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">
                  {item.label}
                </text>
              </g>
            );
          })}
          {/* Đường gấp khúc đoạn thẳng chồng lên đỉnh cột để học sinh thấy cả 2 dạng biểu đồ */}
          <polyline
            points="82,157.5 152,153.75 222,76.25 292,157.5 362,47.5"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.2"
          />
          {[
            [82, 157.5],
            [152, 153.75],
            [222, 76.25],
            [292, 157.5],
            [362, 47.5],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="3.5" fill="#dc2626" />
          ))}
        </svg>
      );

    /* ---- BÀI 23: TẦN SỐ TƯƠNG ĐỐI & BIỂU ĐỒ HÌNH QUẠT TRÒN ---- */
    case "ch7-b23-quat-tron-theory":
      return (
        <svg
          viewBox="0 0 320 175"
          className="w-full max-w-[310px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa biểu đồ hình quạt tròn biểu diễn bảng tần số tương đối"
        >
          {/* Quạt 50% (xanh dương), 37,5% (đỏ), 12,5% (xanh lá) chuẩn Hình 7.12 */}
          <path d={buildPieSlice(95, 88, 68, 0, 180)} fill="#3b82f6" stroke="#ffffff" strokeWidth="1.5" />
          <path d={buildPieSlice(95, 88, 68, 180, 315)} fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />
          <path d={buildPieSlice(95, 88, 68, 315, 360)} fill="#22c55e" stroke="#ffffff" strokeWidth="1.5" />

          <text x="128" y="92" fontSize="11.5" fontWeight="800" fill="#ffffff" textAnchor="middle">50%</text>
          <text x="64" y="108" fontSize="11" fontWeight="800" fill="#ffffff" textAnchor="middle">37,5%</text>
          <text x="80" y="45" fontSize="10.5" fontWeight="800" fill="#ffffff" textAnchor="middle">12,5%</text>

          {/* Chú giải bên phải */}
          <rect x="184" y="52" width="12" height="12" fill="#3b82f6" rx="2" />
          <text x="202" y="62" fontSize="11.5" fontWeight="700" fill="#334155">50% (180°)</text>
          <rect x="184" y="78" width="12" height="12" fill="#ef4444" rx="2" />
          <text x="202" y="88" fontSize="11.5" fontWeight="700" fill="#334155">37,5% (135°)</text>
          <rect x="184" y="104" width="12" height="12" fill="#22c55e" rx="2" />
          <text x="202" y="114" fontSize="11.5" fontWeight="700" fill="#334155">12,5% (45°)</text>
        </svg>
      );

    case "ch7-b23-7-8-sol":
      return (
        <svg
          viewBox="0 0 340 190"
          className="w-full max-w-[330px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 7.8: Biểu đồ hình quạt tròn tỉ lệ mũi tên chỉ vào các màu xanh, đỏ, tím, vàng"
        >
          <text x="170" y="16" fontSize="12" fontWeight="800" fill="#004d95" textAnchor="middle">
            Tỉ lệ mũi tên chỉ vào từng màu (150 lần quay)
          </text>
          {/* Xanh 40% (0-144°), Đỏ 20% (144-216°), Tím 26.7% (216-312°), Vàng 13.3% (312-360°) */}
          <path d={buildPieSlice(105, 102, 70, 0, 144)} fill="#22c55e" stroke="#ffffff" strokeWidth="1.5" />
          <path d={buildPieSlice(105, 102, 70, 144, 216)} fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />
          <path d={buildPieSlice(105, 102, 70, 216, 312)} fill="#8b5cf6" stroke="#ffffff" strokeWidth="1.5" />
          <path d={buildPieSlice(105, 102, 70, 312, 360)} fill="#eab308" stroke="#ffffff" strokeWidth="1.5" />

          <text x="144" y="92" fontSize="11" fontWeight="800" fill="#ffffff" textAnchor="middle">40%</text>
          <text x="105" y="152" fontSize="11" fontWeight="800" fill="#ffffff" textAnchor="middle">20%</text>
          <text x="64" y="96" fontSize="10.5" fontWeight="800" fill="#ffffff" textAnchor="middle">26,7%</text>
          <text x="89" y="55" fontSize="10" fontWeight="800" fill="#0f172a" textAnchor="middle">13,3%</text>

          <rect x="200" y="56" width="12" height="12" fill="#22c55e" rx="2" />
          <text x="218" y="66" fontSize="11.5" fontWeight="700" fill="#334155">Xanh (40%)</text>
          <rect x="200" y="82" width="12" height="12" fill="#ef4444" rx="2" />
          <text x="218" y="92" fontSize="11.5" fontWeight="700" fill="#334155">Đỏ (20%)</text>
          <rect x="200" y="108" width="12" height="12" fill="#8b5cf6" rx="2" />
          <text x="218" y="118" fontSize="11.5" fontWeight="700" fill="#334155">Tím (26,7%)</text>
          <rect x="200" y="134" width="12" height="12" fill="#eab308" rx="2" />
          <text x="218" y="144" fontSize="11.5" fontWeight="700" fill="#334155">Vàng (13,3%)</text>
        </svg>
      );

    case "ch7-b23-7-9-sol":
      return (
        <svg
          viewBox="0 0 380 190"
          className="w-full max-w-[370px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 7.9: Biểu đồ hình quạt tròn cơ cấu lao động Việt Nam năm 2021"
        >
          <text x="190" y="16" fontSize="12" fontWeight="800" fill="#004d95" textAnchor="middle">
            Cơ cấu lao động Việt Nam năm 2021
          </text>
          {/* Nông-lâm-thủy sản 27.5% (0-99°), CN & XD 33.5% (99-219.6°), Dịch vụ 39.0% (219.6-360°) */}
          <path d={buildPieSlice(96, 104, 68, 0, 99)} fill="#22c55e" stroke="#ffffff" strokeWidth="1.5" />
          <path d={buildPieSlice(96, 104, 68, 99, 219.6)} fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
          <path d={buildPieSlice(96, 104, 68, 219.6, 360)} fill="#0284c7" stroke="#ffffff" strokeWidth="1.5" />

          <text x="128" y="84" fontSize="10.5" fontWeight="800" fill="#ffffff" textAnchor="middle">27,5%</text>
          <text x="108" y="146" fontSize="10.5" fontWeight="800" fill="#ffffff" textAnchor="middle">33,5%</text>
          <text x="58" y="96" fontSize="11" fontWeight="800" fill="#ffffff" textAnchor="middle">39%</text>

          <rect x="184" y="64" width="12" height="12" fill="#22c55e" rx="2" />
          <text x="202" y="74" fontSize="11" fontWeight="700" fill="#334155">Nông, lâm, thủy sản (27,5%)</text>
          <rect x="184" y="94" width="12" height="12" fill="#f59e0b" rx="2" />
          <text x="202" y="104" fontSize="11" fontWeight="700" fill="#334155">Công nghiệp &amp; XD (33,5%)</text>
          <rect x="184" y="124" width="12" height="12" fill="#0284c7" rx="2" />
          <text x="202" y="134" fontSize="11" fontWeight="700" fill="#334155">Dịch vụ (39,0%)</text>
        </svg>
      );

    case "ch7-b23-7-10-sol":
      return (
        <svg
          viewBox="0 0 380 205"
          className="w-full max-w-[370px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 7.10: Biểu đồ cột tỉ lệ tăng trưởng GDP năm 2022 theo khu vực kinh tế"
        >
          <text x="195" y="18" fontSize="12" fontWeight="800" fill="#004d95" textAnchor="middle">
            Tỉ lệ tăng trưởng GDP năm 2022 theo khu vực (%)
          </text>
          {[0, 2, 4, 6, 8, 10, 12].map((v) => (
            <g key={v}>
              <line x1="48" y1={160 - v * 10} x2="356" y2={160 - v * 10} stroke="#e2e8f0" strokeWidth="1" />
              <text x="41" y={164 - v * 10} fontSize="10" fill="#475569" textAnchor="end">
                {v}%
              </text>
            </g>
          ))}
          <line x1="48" y1="160" x2="358" y2="160" stroke="#334155" strokeWidth="1.5" />
          <line x1="48" y1="160" x2="48" y2="34" stroke="#334155" strokeWidth="1.5" />

          {/* 3 cột: 3,36%, 7,78%, 9,99% */}
          <rect x="82" y="126.4" width="48" height="33.6" fill="#22c55e" rx="2" />
          <rect x="182" y="82.2" width="48" height="77.8" fill="#f59e0b" rx="2" />
          <rect x="282" y="60.1" width="48" height="99.9" fill="#0284c7" rx="2" />

          <text x="106" y="120" fontSize="11" fontWeight="800" fill="#0f172a" textAnchor="middle">3,36%</text>
          <text x="206" y="76" fontSize="11" fontWeight="800" fill="#0f172a" textAnchor="middle">7,78%</text>
          <text x="306" y="54" fontSize="11" fontWeight="800" fill="#0f172a" textAnchor="middle">9,99%</text>

          <text x="106" y="178" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">Nông – lâm – TS</text>
          <text x="206" y="178" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">CN &amp; Xây dựng</text>
          <text x="306" y="178" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">Dịch vụ</text>
        </svg>
      );

    /* ---- LUYỆN TẬP CHUNG CHƯƠNG 7 (TRANG 44, 45) ---- */
    case "ch7-ltc-7-14-prompt":
      return (
        <svg
          viewBox="0 0 380 205"
          className="w-full max-w-[370px] h-auto mx-auto"
          role="img"
          aria-label="Hình 7.16: Biểu đồ cột cỡ giày của các bạn nam khối lớp 9"
        >
          <text x="195" y="18" fontSize="12.5" fontWeight="800" fill="#004d95" textAnchor="middle">
            Cỡ giày của các bạn nam khối lớp 9
          </text>
          {[0, 10, 20, 30, 40].map((v) => (
            <g key={v}>
              <line x1="46" y1={160 - v * 3} x2="356" y2={160 - v * 3} stroke="#e2e8f0" strokeWidth="1" />
              <text x="40" y={164 - v * 3} fontSize="10" fill="#475569" textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          <line x1="46" y1="160" x2="358" y2="160" stroke="#334155" strokeWidth="1.5" />
          <line x1="46" y1="160" x2="46" y2="34" stroke="#334155" strokeWidth="1.5" />

          {[
            { size: "36", v: 28, x: 82 },
            { size: "37", v: 37, x: 144 },
            { size: "38", v: 30, x: 206 },
            { size: "39", v: 10, x: 268 },
            { size: "40", v: 15, x: 330 },
          ].map((it) => {
            const h = it.v * 3;
            const y = 160 - h;
            return (
              <g key={it.size}>
                <rect x={it.x - 16} y={y} width="32" height={h} fill="#3b82f6" rx="2" />
                <text x={it.x} y={y - 5} fontSize="11" fontWeight="800" fill="#0f172a" textAnchor="middle">
                  {it.v}
                </text>
                <text x={it.x} y="177" fontSize="11" fontWeight="700" fill="#334155" textAnchor="middle">
                  {it.size}
                </text>
              </g>
            );
          })}
          <text x="195" y="196" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="middle">
            Cỡ giày
          </text>
        </svg>
      );

    case "ch7-ltc-7-15-sol":
      return (
        <svg
          viewBox="0 0 380 205"
          className="w-full max-w-[370px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 7.15: Biểu đồ tần số dạng đoạn thẳng điểm thi môn Toán"
        >
          <text x="195" y="18" fontSize="12.5" fontWeight="800" fill="#004d95" textAnchor="middle">
            Biểu đồ tần số điểm thi môn Toán
          </text>
          {[0, 3, 6, 9, 12].map((v) => (
            <g key={v}>
              <line x1="46" y1={160 - v * 10} x2="356" y2={160 - v * 10} stroke="#e2e8f0" strokeWidth="1" />
              <text x="40" y={164 - v * 10} fontSize="10" fill="#475569" textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          <line x1="46" y1="160" x2="358" y2="160" stroke="#334155" strokeWidth="1.5" />
          <line x1="46" y1="160" x2="46" y2="32" stroke="#334155" strokeWidth="1.5" />

          {/* Điểm: 6->5 (110), 7->8 (80), 8->12 (40), 9->10 (60), 10->4 (120) */}
          <polyline points="82,110 144,80 206,40 268,60 330,120" fill="none" stroke="#dc2626" strokeWidth="2.6" />
          {[
            { d: "6", v: 5, x: 82, y: 110 },
            { d: "7", v: 8, x: 144, y: 80 },
            { d: "8", v: 12, x: 206, y: 40 },
            { d: "9", v: 10, x: 268, y: 60 },
            { d: "10", v: 4, x: 330, y: 120 },
          ].map((pt) => (
            <g key={pt.d}>
              <circle cx={pt.x} cy={pt.y} r="4" fill="#dc2626" />
              <text x={pt.x} y={pt.y - 8} fontSize="11" fontWeight="800" fill="#0f172a" textAnchor="middle">
                {pt.v}
              </text>
              <text x={pt.x} y="177" fontSize="11" fontWeight="700" fill="#334155" textAnchor="middle">
                {pt.d}
              </text>
            </g>
          ))}
          <text x="195" y="196" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="middle">
            Điểm thi môn Toán
          </text>
        </svg>
      );

    case "ch7-ltc-7-16-sol":
      return (
        <svg
          viewBox="0 0 340 190"
          className="w-full max-w-[330px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 7.16: Biểu đồ hình quạt tròn thời tiết tại điểm du lịch trong 30 ngày"
        >
          <text x="170" y="16" fontSize="12" fontWeight="800" fill="#004d95" textAnchor="middle">
            Tỉ lệ thời tiết trong 30 ngày
          </text>
          {/* Không mưa 33.3% (0-120°), Mưa nhỏ 26.7% (120-216°), Mưa to 40% (216-360°) */}
          <path d={buildPieSlice(102, 102, 68, 0, 120)} fill="#fbbf24" stroke="#ffffff" strokeWidth="1.5" />
          <path d={buildPieSlice(102, 102, 68, 120, 216)} fill="#38bdf8" stroke="#ffffff" strokeWidth="1.5" />
          <path d={buildPieSlice(102, 102, 68, 216, 360)} fill="#004d95" stroke="#ffffff" strokeWidth="1.5" />

          <text x="136" y="88" fontSize="10.5" fontWeight="800" fill="#0f172a" textAnchor="middle">33,3%</text>
          <text x="108" y="148" fontSize="10.5" fontWeight="800" fill="#0f172a" textAnchor="middle">26,7%</text>
          <text x="64" y="96" fontSize="11" fontWeight="800" fill="#ffffff" textAnchor="middle">40%</text>

          <rect x="194" y="64" width="12" height="12" fill="#fbbf24" rx="2" />
          <text x="212" y="74" fontSize="11" fontWeight="700" fill="#334155">Không mưa (33,3%)</text>
          <rect x="194" y="94" width="12" height="12" fill="#38bdf8" rx="2" />
          <text x="212" y="104" fontSize="11" fontWeight="700" fill="#334155">Mưa nhỏ (26,7%)</text>
          <rect x="194" y="124" width="12" height="12" fill="#004d95" rx="2" />
          <text x="212" y="134" fontSize="11" fontWeight="700" fill="#334155">Mưa to (40%)</text>
        </svg>
      );

    /* ---- BÀI 24: BẢNG & BIỂU ĐỒ TẦN SỐ TƯƠNG ĐỐI GHÉP NHÓM ---- */
    case "ch7-b24-ghep-nhom-theory":
      return (
        <svg
          viewBox="0 0 360 185"
          className="w-full max-w-[350px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa biểu đồ tần số tương đối ghép nhóm dạng cột liền kề và dạng đoạn thẳng"
        >
          <text x="185" y="16" fontSize="11.5" fontWeight="800" fill="#004d95" textAnchor="middle">
            Biểu đồ ghép nhóm (cột liền kề &amp; đoạn thẳng)
          </text>
          {[0, 10, 20, 30].map((v) => (
            <g key={v}>
              <line x1="42" y1={148 - v * 3.5} x2="338" y2={148 - v * 3.5} stroke="#e2e8f0" strokeWidth="1" />
              <text x="36" y={152 - v * 3.5} fontSize="10" fill="#475569" textAnchor="end">{v}%</text>
            </g>
          ))}
          <line x1="42" y1="148" x2="342" y2="148" stroke="#334155" strokeWidth="1.5" />
          <line x1="42" y1="148" x2="42" y2="30" stroke="#334155" strokeWidth="1.5" />

          {/* 5 cột liền kề: 15%, 20%, 30%, 25%, 10% (chuẩn Hình 7.21) */}
          {[
            { g: "1,25", v: 15, x: 56 },
            { g: "1,75", v: 20, x: 112 },
            { g: "2,25", v: 30, x: 168 },
            { g: "2,75", v: 25, x: 224 },
            { g: "3,25", v: 10, x: 280 },
          ].map((c) => {
            const h = c.v * 3.5;
            const y = 148 - h;
            return (
              <g key={c.g}>
                <rect x={c.x} y={y} width="56" height={h} fill="#bae6fd" stroke="#004d95" strokeWidth="1.4" />
                <text x={c.x + 28} y="164" fontSize="10" fontWeight="700" fill="#334155" textAnchor="middle">
                  {c.g}
                </text>
              </g>
            );
          })}
          {/* Đường đoạn thẳng nối giá trị đại diện */}
          <polyline
            points="84,95.5 140,78 196,43 252,60.5 308,113"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.4"
          />
          {[
            [84, 95.5, "15"],
            [140, 78, "20"],
            [196, 43, "30"],
            [252, 60.5, "25"],
            [308, 113, "10"],
          ].map(([cx, cy, lbl], i) => (
            <g key={i}>
              <circle cx={Number(cx)} cy={Number(cy)} r="3.6" fill="#dc2626" />
              <text x={Number(cx)} y={Number(cy) - 7} fontSize="10.5" fontWeight="800" fill="#dc2626" textAnchor="middle">
                {lbl}%
              </text>
            </g>
          ))}
        </svg>
      );

    case "ch7-b24-7-20-sol":
      return (
        <svg
          viewBox="0 0 420 205"
          className="w-full max-w-[410px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 7.20: Biểu đồ tần số tương đối ghép nhóm dạng cột chiều dài củ cà rốt"
        >
          <text x="215" y="18" fontSize="12" fontWeight="800" fill="#004d95" textAnchor="middle">
            Chiều dài các củ cà rốt thu hoạch (%)
          </text>
          {[0, 10, 20, 30].map((v) => (
            <g key={v}>
              <line x1="46" y1={160 - v * 4} x2="392" y2={160 - v * 4} stroke="#e2e8f0" strokeWidth="1" />
              <text x="40" y={164 - v * 4} fontSize="10" fill="#475569" textAnchor="end">{v}%</text>
            </g>
          ))}
          <line x1="46" y1="160" x2="395" y2="160" stroke="#334155" strokeWidth="1.5" />
          <line x1="46" y1="160" x2="46" y2="30" stroke="#334155" strokeWidth="1.5" />

          {/* 6 cột liền kề: 8%, 17%, 30%, 28%, 12%, 5% */}
          {[
            { g: "[15;16)", v: 8, x: 58 },
            { g: "[16;17)", v: 17, x: 112 },
            { g: "[17;18)", v: 30, x: 166 },
            { g: "[18;19)", v: 28, x: 220 },
            { g: "[19;20)", v: 12, x: 274 },
            { g: "[20;21)", v: 5, x: 328 },
          ].map((c) => {
            const h = c.v * 4;
            const y = 160 - h;
            return (
              <g key={c.g}>
                <rect x={c.x} y={y} width="54" height={h} fill="#f97316" fillOpacity="0.82" stroke="#9a3412" strokeWidth="1.3" />
                <text x={c.x + 27} y={y - 5} fontSize="10.5" fontWeight="800" fill="#0f172a" textAnchor="middle">
                  {c.v}%
                </text>
                <text x={c.x + 27} y="177" fontSize="9.5" fontWeight="700" fill="#334155" textAnchor="middle">
                  {c.g}
                </text>
              </g>
            );
          })}
          <text x="220" y="196" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="middle">
            Chiều dài (cm)
          </text>
        </svg>
      );

    case "ch7-b24-7-21-sol":
      return (
        <svg
          viewBox="0 0 420 205"
          className="w-full max-w-[410px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 7.21: Biểu đồ tần số tương đối ghép nhóm dạng đoạn thẳng thời gian chờ mua vé bóng đá"
        >
          <text x="215" y="18" fontSize="12" fontWeight="800" fill="#004d95" textAnchor="middle">
            Thời gian chờ mua vé xem bóng đá (%)
          </text>
          {[0, 10, 20, 30, 35].map((v) => (
            <g key={v}>
              <line x1="46" y1={160 - v * 3.5} x2="392" y2={160 - v * 3.5} stroke="#e2e8f0" strokeWidth="1" />
              <text x="40" y={164 - v * 3.5} fontSize="10" fill="#475569" textAnchor="end">{v}%</text>
            </g>
          ))}
          <line x1="46" y1="160" x2="395" y2="160" stroke="#334155" strokeWidth="1.5" />
          <line x1="46" y1="160" x2="46" y2="30" stroke="#334155" strokeWidth="1.5" />

          {/* Các điểm đại diện: 2,5 (9,375%); 7,5 (23,75%); 12,5 (31,25%); 17,5 (16,875%); 22,5 (12,5%); 27,5 (6,25%) */}
          <polyline
            points="78,127.2 134,76.9 190,50.6 246,100.9 302,116.3 358,138.1"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.5"
          />
          {[
            { rep: "2,5", lbl: "9,4%", x: 78, y: 127.2 },
            { rep: "7,5", lbl: "23,8%", x: 134, y: 76.9 },
            { rep: "12,5", lbl: "31,3%", x: 190, y: 50.6 },
            { rep: "17,5", lbl: "16,9%", x: 246, y: 100.9 },
            { rep: "22,5", lbl: "12,5%", x: 302, y: 116.3 },
            { rep: "27,5", lbl: "6,3%", x: 358, y: 138.1 },
          ].map((pt) => (
            <g key={pt.rep}>
              <circle cx={pt.x} cy={pt.y} r="3.8" fill="#dc2626" />
              <text x={pt.x} y={pt.y - 8} fontSize="10" fontWeight="800" fill="#0f172a" textAnchor="middle">
                {pt.lbl}
              </text>
              <text x={pt.x} y="177" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">
                {pt.rep}
              </text>
            </g>
          ))}
          <text x="218" y="196" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="middle">
            Thời gian chờ đại diện (phút)
          </text>
        </svg>
      );

    /* ---- BÀI TẬP CUỐI CHƯƠNG 7 (HÌNH 7.22 & 7.27 – 7.30) ---- */
    case "ch7-end-7-26-prompt":
      return (
        <svg
          viewBox="0 0 380 205"
          className="w-full max-w-[370px] h-auto mx-auto"
          role="img"
          aria-label="Hình 7.22: Biểu đồ tần số tương đối ghép nhóm tỉ lệ chiều cao các cây keo trồng trong nhà kính"
        >
          <text x="195" y="18" fontSize="12" fontWeight="800" fill="#004d95" textAnchor="middle">
            Tỉ lệ chiều cao các cây keo giống trồng trong nhà kính
          </text>
          {[0, 10, 20, 30, 40].map((v) => (
            <g key={v}>
              <line x1="48" y1={160 - v * 3} x2="352" y2={160 - v * 3} stroke="#e2e8f0" strokeWidth="1" />
              <text x="42" y={164 - v * 3} fontSize="10" fill="#475569" textAnchor="end">{v}%</text>
            </g>
          ))}
          <line x1="48" y1="160" x2="355" y2="160" stroke="#334155" strokeWidth="1.5" />
          <line x1="48" y1="160" x2="48" y2="32" stroke="#334155" strokeWidth="1.5" />

          {[
            { g: "[0; 10)", v: 10, x: 64 },
            { g: "[10; 20)", v: 20, x: 132 },
            { g: "[20; 30)", v: 40, x: 200 },
            { g: "[30; 40)", v: 30, x: 268 },
          ].map((c) => {
            const h = c.v * 3;
            const y = 160 - h;
            return (
              <g key={c.g}>
                <rect x={c.x} y={y} width="68" height={h} fill="#3b82f6" stroke="#1d4ed8" strokeWidth="1.3" />
                <text x={c.x + 34} y={y - 5} fontSize="11" fontWeight="800" fill="#0f172a" textAnchor="middle">
                  {c.v}%
                </text>
                <text x={c.x + 34} y="177" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">
                  {c.g}
                </text>
              </g>
            );
          })}
          <text x="200" y="196" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="middle">
            Chiều cao (cm)
          </text>
        </svg>
      );

    case "ch7-end-7-27-sol":
      return (
        <svg
          viewBox="0 0 380 205"
          className="w-full max-w-[370px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 7.27: Biểu đồ tần số tương đối ghép nhóm tỉ lệ chiều cao các cây keo trồng ngoài trời"
        >
          <text x="195" y="18" fontSize="12" fontWeight="800" fill="#004d95" textAnchor="middle">
            Tỉ lệ chiều cao các cây keo giống trồng ngoài trời
          </text>
          {[0, 15, 30, 45].map((v) => (
            <g key={v}>
              <line x1="48" y1={160 - v * 2.6} x2="352" y2={160 - v * 2.6} stroke="#e2e8f0" strokeWidth="1" />
              <text x="42" y={164 - v * 2.6} fontSize="10" fill="#475569" textAnchor="end">{v}%</text>
            </g>
          ))}
          <line x1="48" y1="160" x2="355" y2="160" stroke="#334155" strokeWidth="1.5" />
          <line x1="48" y1="160" x2="48" y2="32" stroke="#334155" strokeWidth="1.5" />

          {[
            { g: "[0; 10)", v: 25, x: 64 },
            { g: "[10; 20)", v: 45, x: 132 },
            { g: "[20; 30)", v: 20, x: 200 },
            { g: "[30; 40)", v: 10, x: 268 },
          ].map((c) => {
            const h = c.v * 2.6;
            const y = 160 - h;
            return (
              <g key={c.g}>
                <rect x={c.x} y={y} width="68" height={h} fill="#22c55e" stroke="#15803d" strokeWidth="1.3" />
                <text x={c.x + 34} y={y - 5} fontSize="11" fontWeight="800" fill="#0f172a" textAnchor="middle">
                  {c.v}%
                </text>
                <text x={c.x + 34} y="177" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">
                  {c.g}
                </text>
              </g>
            );
          })}
          <text x="200" y="196" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="middle">
            Chiều cao (cm)
          </text>
        </svg>
      );

    case "ch7-end-7-28-sol":
      return (
        <svg
          viewBox="0 0 340 190"
          className="w-full max-w-[330px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 7.28: Biểu đồ hình quạt tròn tỉ lệ bình chọn cầu thủ xuất sắc nhất"
        >
          <text x="170" y="16" fontSize="12" fontWeight="800" fill="#004d95" textAnchor="middle">
            Tỉ lệ bình chọn cầu thủ xuất sắc nhất
          </text>
          {/* Huy 30% (0-108°), Minh 25% (108-198°), An 10% (198-234°), Thảo 35% (234-360°) */}
          <path d={buildPieSlice(105, 102, 68, 0, 108)} fill="#3b82f6" stroke="#ffffff" strokeWidth="1.5" />
          <path d={buildPieSlice(105, 102, 68, 108, 198)} fill="#22c55e" stroke="#ffffff" strokeWidth="1.5" />
          <path d={buildPieSlice(105, 102, 68, 198, 234)} fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
          <path d={buildPieSlice(105, 102, 68, 234, 360)} fill="#ef4444" stroke="#ffffff" strokeWidth="1.5" />

          <text x="140" y="84" fontSize="11" fontWeight="800" fill="#ffffff" textAnchor="middle">30%</text>
          <text x="122" y="148" fontSize="11" fontWeight="800" fill="#ffffff" textAnchor="middle">25%</text>
          <text x="74" y="142" fontSize="10" fontWeight="800" fill="#0f172a" textAnchor="middle">10%</text>
          <text x="68" y="82" fontSize="11" fontWeight="800" fill="#ffffff" textAnchor="middle">35%</text>

          <rect x="196" y="56" width="12" height="12" fill="#3b82f6" rx="2" />
          <text x="214" y="66" fontSize="11.5" fontWeight="700" fill="#334155">Huy (30%)</text>
          <rect x="196" y="82" width="12" height="12" fill="#22c55e" rx="2" />
          <text x="214" y="92" fontSize="11.5" fontWeight="700" fill="#334155">Minh (25%)</text>
          <rect x="196" y="108" width="12" height="12" fill="#f59e0b" rx="2" />
          <text x="214" y="118" fontSize="11.5" fontWeight="700" fill="#334155">An (10%)</text>
          <rect x="196" y="134" width="12" height="12" fill="#ef4444" rx="2" />
          <text x="214" y="144" fontSize="11.5" fontWeight="700" fill="#334155">Thảo (35%)</text>
        </svg>
      );

    case "ch7-end-7-29-sol":
      return (
        <svg
          viewBox="0 0 360 205"
          className="w-full max-w-[350px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 7.29: Biểu đồ tần số tương đối ghép nhóm dạng đoạn thẳng độ cận thị học sinh lớp 9A"
        >
          <text x="185" y="18" fontSize="12" fontWeight="800" fill="#004d95" textAnchor="middle">
            Độ cận thị của 20 học sinh lớp 9A (%)
          </text>
          {[0, 10, 20, 30, 40, 50].map((v) => (
            <g key={v}>
              <line x1="48" y1={160 - v * 2.4} x2="332" y2={160 - v * 2.4} stroke="#e2e8f0" strokeWidth="1" />
              <text x="42" y={164 - v * 2.4} fontSize="10" fill="#475569" textAnchor="end">{v}%</text>
            </g>
          ))}
          <line x1="48" y1="160" x2="335" y2="160" stroke="#334155" strokeWidth="1.5" />
          <line x1="48" y1="160" x2="48" y2="30" stroke="#334155" strokeWidth="1.5" />

          {/* Đại diện: 1,75 (50% -> 40), 4,75 (40% -> 64), 8,25 (10% -> 136) */}
          <polyline points="102,40 192,64 282,136" fill="none" stroke="#dc2626" strokeWidth="2.6" />
          {[
            { rep: "1,75", lbl: "50%", x: 102, y: 40 },
            { rep: "4,75", lbl: "40%", x: 192, y: 64 },
            { rep: "8,25", lbl: "10%", x: 282, y: 136 },
          ].map((pt) => (
            <g key={pt.rep}>
              <circle cx={pt.x} cy={pt.y} r="4" fill="#dc2626" />
              <text x={pt.x} y={pt.y - 8} fontSize="11" fontWeight="800" fill="#0f172a" textAnchor="middle">
                {pt.lbl}
              </text>
              <text x={pt.x} y="177" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">
                {pt.rep}
              </text>
            </g>
          ))}
          <text x="192" y="196" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="middle">
            Độ cận thị đại diện (dioptre)
          </text>
        </svg>
      );

    case "ch7-end-7-30-sol":
      return (
        <svg
          viewBox="0 0 400 205"
          className="w-full max-w-[390px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 7.30: Biểu đồ tần số tương đối ghép nhóm dạng cột lương công nhân nhà máy"
        >
          <text x="205" y="18" fontSize="12" fontWeight="800" fill="#004d95" textAnchor="middle">
            Lương của 200 công nhân nhà máy (%)
          </text>
          {[0, 10, 20, 30, 40].map((v) => (
            <g key={v}>
              <line x1="46" y1={160 - v * 3} x2="376" y2={160 - v * 3} stroke="#e2e8f0" strokeWidth="1" />
              <text x="40" y={164 - v * 3} fontSize="10" fill="#475569" textAnchor="end">{v}%</text>
            </g>
          ))}
          <line x1="46" y1="160" x2="378" y2="160" stroke="#334155" strokeWidth="1.5" />
          <line x1="46" y1="160" x2="46" y2="30" stroke="#334155" strokeWidth="1.5" />

          {[
            { g: "[5; 7)", v: 10, x: 62 },
            { g: "[7; 9)", v: 25, x: 122 },
            { g: "[9; 11)", v: 35, x: 182 },
            { g: "[11; 13)", v: 20, x: 242 },
            { g: "[13; 15)", v: 10, x: 302 },
          ].map((c) => {
            const h = c.v * 3;
            const y = 160 - h;
            return (
              <g key={c.g}>
                <rect x={c.x} y={y} width="60" height={h} fill="#0284c7" stroke="#0369a1" strokeWidth="1.3" />
                <text x={c.x + 30} y={y - 5} fontSize="10.5" fontWeight="800" fill="#0f172a" textAnchor="middle">
                  {c.v}%
                </text>
                <text x={c.x + 30} y="177" fontSize="10" fontWeight="700" fill="#334155" textAnchor="middle">
                  {c.g}
                </text>
              </g>
            );
          })}
          <text x="212" y="196" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="middle">
            Lương (triệu đồng)
          </text>
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 9 (TOÁN 9 TẬP 2) — BÀI 27: GÓC NỘI TIẾP
    ===================================================================== */
    case "ch9-b27-goc-noi-tiep-theory":
      return (
        <svg
          viewBox="0 0 260 215"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa góc nội tiếp BAC và góc ở tâm BOC cùng chắn cung nhỏ BC"
        >
          {/* Tâm O(130, 108), R = 76; A(130, 32), B(71.8, 156.9), C(188.2, 156.9) */}
          <circle cx="130" cy="108" r="76" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.1" />
          {/* Cung bị chắn BC tô đỏ */}
          <path d="M 71.8,156.9 A 76,76 0 0,0 188.2,156.9" fill="none" stroke="#dc2626" strokeWidth="3.2" />
          {/* Góc nội tiếp BAC và góc ở tâm BOC */}
          <line x1="130" y1="32" x2="71.8" y2="156.9" stroke="#004d95" strokeWidth="2.1" />
          <line x1="130" y1="32" x2="188.2" y2="156.9" stroke="#004d95" strokeWidth="2.1" />
          <line x1="130" y1="108" x2="71.8" y2="156.9" stroke="#dc2626" strokeWidth="1.9" />
          <line x1="130" y1="108" x2="188.2" y2="156.9" stroke="#dc2626" strokeWidth="1.9" />

          <path d="M 118,58 A 28,28 0 0,0 142,58" fill="none" stroke="#004d95" strokeWidth="2" />
          <path d="M 111.6,123.5 A 24,24 0 0,0 148.4,123.5" fill="none" stroke="#dc2626" strokeWidth="2" />

          <circle cx="130" cy="108" r="2.8" fill="#0f172a" />
          <text x="125" y="23" fontSize="14" fontWeight="800" fill="#0f172a">A</text>
          <text x="55" y="167" fontSize="14" fontWeight="800" fill="#0f172a">B</text>
          <text x="193" y="167" fontSize="14" fontWeight="800" fill="#0f172a">C</text>
          <text x="125" y="100" fontSize="13" fontWeight="800" fill="#0f172a">O</text>
        </svg>
      );

    case "ch9-b27-9-2-prompt":
      return (
        <svg
          viewBox="0 0 260 210"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.7: Đường tròn (O) với góc AOB = 120 độ, góc BOC = 80 độ"
        >
          {/* Tâm O(130, 105), R = 74; A góc -150° -> (65.9, 68), B góc -30° -> (194.1, 68), C góc 50° -> (177.6, 161.7) */}
          <circle cx="130" cy="105" r="74" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
          <polygon points="65.9,68 194.1,68 177.6,161.7" fill="#e0f2fe" fillOpacity="0.35" stroke="#0f172a" strokeWidth="1.9" />
          <line x1="130" y1="105" x2="65.9" y2="68" stroke="#004d95" strokeWidth="1.8" />
          <line x1="130" y1="105" x2="194.1" y2="68" stroke="#004d95" strokeWidth="1.8" />
          <line x1="130" y1="105" x2="177.6" y2="161.7" stroke="#004d95" strokeWidth="1.8" />

          <circle cx="130" cy="105" r="2.8" fill="#0f172a" />
          <text x="51" y="66" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="199" y="66" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="182" y="176" fontSize="13.5" fontWeight="800" fill="#0f172a">C</text>
          <text x="115" y="116" fontSize="13" fontWeight="800" fill="#0f172a">O</text>

          <text x="130" y="88" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">120°</text>
          <text x="155" y="116" fontSize="11.5" fontWeight="700" fill="#004d95">80°</text>
        </svg>
      );

    case "ch9-b27-9-3-prompt":
      return (
        <svg
          viewBox="0 0 260 210"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.8: Hai dây AC, BD cắt nhau tại X với góc ADB = 30 độ và góc DBC = 50 độ"
        >
          {/* Tâm O(130, 105), R = 74; A(88, 44), B(166, 40), C(166, 170), D(58, 122) -> X giao AC, BD */}
          <circle cx="130" cy="105" r="74" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
          <line x1="88" y1="44" x2="166" y2="170" stroke="#0f172a" strokeWidth="1.9" />
          <line x1="166" y1="40" x2="58" y2="122" stroke="#0f172a" strokeWidth="1.9" />
          <line x1="88" y1="44" x2="58" y2="122" stroke="#004d95" strokeWidth="1.7" />
          <line x1="166" y1="40" x2="166" y2="170" stroke="#004d95" strokeWidth="1.7" />

          {/* Giao điểm X(114.6, 87) và cung góc AXB = ? màu đỏ */}
          <path d="M 105,71.5 A 18,18 0 0,1 129,76" fill="none" stroke="#dc2626" strokeWidth="2.2" />
          <circle cx="130" cy="105" r="2.6" fill="#0f172a" />
          <circle cx="114.6" cy="87" r="2.6" fill="#dc2626" />

          <text x="74" y="40" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="171" y="38" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="171" y="182" fontSize="13.5" fontWeight="800" fill="#0f172a">C</text>
          <text x="42" y="128" fontSize="13.5" fontWeight="800" fill="#0f172a">D</text>
          <text x="135" y="114" fontSize="12.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="108" y="65" fontSize="13" fontWeight="800" fill="#dc2626">?</text>
          <text x="118" y="96" fontSize="12" fontWeight="800" fill="#dc2626">X</text>

          <text x="71" y="106" fontSize="11" fontWeight="700" fill="#004d95">30°</text>
          <text x="142" y="72" fontSize="11" fontWeight="700" fill="#004d95">50°</text>
        </svg>
      );

    case "ch9-b27-9-4-prompt":
      return (
        <svg
          viewBox="0 0 260 210"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.9: Hai dây AB, CD cắt nhau tại I trong đường tròn (O) với góc AOC = 60 độ, góc BOD = 80 độ"
        >
          {/* Tâm O(130, 105), R = 74; A(-150°)->(65.9, 68), C(150°)->(65.9, 142) [∠AOC=60°],
              B(20°)->(199.5, 130.3), D(-60°)->(167, 40.9) [∠BOD=80°] */}
          <circle cx="130" cy="105" r="74" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
          <line x1="65.9" y1="68" x2="199.5" y2="130.3" stroke="#0f172a" strokeWidth="2" />
          <line x1="65.9" y1="142" x2="167" y2="40.9" stroke="#0f172a" strokeWidth="2" />
          <line x1="130" y1="105" x2="65.9" y2="68" stroke="#004d95" strokeWidth="1.6" />
          <line x1="130" y1="105" x2="65.9" y2="142" stroke="#004d95" strokeWidth="1.6" />
          <line x1="130" y1="105" x2="199.5" y2="130.3" stroke="#004d95" strokeWidth="1.6" />
          <line x1="130" y1="105" x2="167" y2="40.9" stroke="#004d95" strokeWidth="1.6" />

          {/* Giao điểm I(119, 92.8) */}
          <circle cx="130" cy="105" r="2.6" fill="#0f172a" />
          <circle cx="119" cy="92.8" r="2.8" fill="#dc2626" />

          <text x="50" y="66" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="205" y="136" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="50" y="150" fontSize="13.5" fontWeight="800" fill="#0f172a">C</text>
          <text x="171" y="36" fontSize="13.5" fontWeight="800" fill="#0f172a">D</text>
          <text x="128" y="122" fontSize="12.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="120" y="83" fontSize="12.5" fontWeight="800" fill="#dc2626">I</text>

          <text x="86" y="109" fontSize="11" fontWeight="700" fill="#004d95">60°</text>
          <text x="150" y="104" fontSize="11" fontWeight="700" fill="#004d95">80°</text>
        </svg>
      );

    case "ch9-b27-9-5-prompt":
      return (
        <svg
          viewBox="0 0 340 205"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.10: Đường tròn (O) đường kính AB, S ngoài (O), SA và SB cắt (O) tại M, N; P là giao BM và AN, SP vuông góc AB"
        >
          {/* Tâm O(105, 102), R = 72; A(105, 30), B(105, 174), S(298, 72)
              SA cắt (O) tại M(146.5, 43.2); SB cắt (O) tại N(169.3, 134.5); P = BM ∩ AN = (133.5, 72) */}
          <circle cx="105" cy="102" r="72" fill="#f8fafc" stroke="#004d95" strokeWidth="2" />
          <line x1="105" y1="30" x2="105" y2="174" stroke="#0f172a" strokeWidth="2.1" />
          <line x1="105" y1="30" x2="298" y2="72" stroke="#0f172a" strokeWidth="1.9" />
          <line x1="105" y1="174" x2="298" y2="72" stroke="#0f172a" strokeWidth="1.9" />
          <line x1="105" y1="174" x2="146.5" y2="43.2" stroke="#0284c7" strokeWidth="1.8" />
          <line x1="105" y1="30" x2="169.3" y2="134.5" stroke="#0284c7" strokeWidth="1.8" />
          {/* Đường SP vuông góc AB nổi bật màu đỏ */}
          <line x1="105" y1="72" x2="298" y2="72" stroke="#dc2626" strokeWidth="2.2" />
          <polyline points="105,83 116,83 116,72" fill="none" stroke="#dc2626" strokeWidth="1.4" />

          <circle cx="105" cy="102" r="2.8" fill="#0f172a" />
          <circle cx="133.5" cy="72" r="3" fill="#dc2626" />
          <text x="98" y="22" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="98" y="191" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="89" y="106" fontSize="13" fontWeight="800" fill="#0f172a">O</text>
          <text x="304" y="76" fontSize="14" fontWeight="800" fill="#0f172a">S</text>
          <text x="148" y="34" fontSize="13" fontWeight="800" fill="#0284c7">M</text>
          <text x="174" y="148" fontSize="13" fontWeight="800" fill="#0284c7">N</text>
          <text x="122" y="88" fontSize="13" fontWeight="800" fill="#dc2626">P</text>
        </svg>
      );

    case "ch9-b27-9-6-prompt":
      return (
        <svg
          viewBox="0 0 360 205"
          className="w-full max-w-[340px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.11: Mô hình góc sút phạt đền 36 độ tại điểm O cách hai cọc gôn A, B là 11,6 m và điểm sút C cách O 11,6 m"
        >
          {/* Nền sân cỏ xanh */}
          <rect x="14" y="14" width="332" height="177" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.8" rx="8" />
          {/* Đường tròn tâm O(165, 102), R = 74 (11,6 m): hai cọc gôn A(94.6, 79.1), B(94.6, 124.9) [góc AOB = 36°]; điểm bóng C(239, 102) */}
          <circle cx="165" cy="102" r="74" fill="none" stroke="#004d95" strokeWidth="1.5" strokeDasharray="4 3" />
          {/* Khung thành AB */}
          <line x1="94.6" y1="79.1" x2="94.6" y2="124.9" stroke="#0f172a" strokeWidth="4" />
          <line x1="165" y1="102" x2="94.6" y2="79.1" stroke="#004d95" strokeWidth="1.8" />
          <line x1="165" y1="102" x2="94.6" y2="124.9" stroke="#004d95" strokeWidth="1.8" />
          {/* Góc sút tại C (nét liền đỏ) */}
          <line x1="239" y1="102" x2="94.6" y2="79.1" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="239" y1="102" x2="94.6" y2="124.9" stroke="#dc2626" strokeWidth="2.2" />

          <path d="M 142,94.5 A 24,24 0 0,0 142,109.5" fill="none" stroke="#004d95" strokeWidth="1.8" />
          <path d="M 205,96.6 A 34,34 0 0,0 205,107.4" fill="none" stroke="#dc2626" strokeWidth="2" />

          <circle cx="165" cy="102" r="3.2" fill="#004d95" />
          <circle cx="239" cy="102" r="4" fill="#dc2626" />

          <text x="80" y="76" fontSize="13" fontWeight="800" fill="#0f172a">A</text>
          <text x="80" y="136" fontSize="13" fontWeight="800" fill="#0f172a">B</text>
          <text x="160" y="122" fontSize="12.5" fontWeight="800" fill="#004d95">O</text>
          <text x="247" y="106" fontSize="13.5" fontWeight="800" fill="#dc2626">C</text>
          <text x="115" y="106" fontSize="11.5" fontWeight="700" fill="#004d95">36°</text>
          <text x="192" y="106" fontSize="13" fontWeight="800" fill="#dc2626">?</text>
          <text x="132" y="74" fontSize="11" fontWeight="700" fill="#004d95">11,6 m</text>
          <text x="204" y="128" fontSize="11" fontWeight="700" fill="#475569">11,6 m</text>
        </svg>
      );

    /* ---- BÀI 28: ĐƯỜNG TRÒN NGOẠI TIẾP & NỘI TIẾP TAM GIÁC ---- */
    case "ch9-b28-ngoai-noi-tiep-theory":
      return (
        <svg
          viewBox="0 0 380 185"
          className="w-full max-w-[370px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa đường tròn ngoại tiếp (O; R) và đường tròn nội tiếp (I; r) của tam giác ABC"
        >
          {/* Trái: Đường tròn ngoại tiếp (O; R) */}
          <g transform="translate(8, 6)">
            <circle cx="88" cy="84" r="64" fill="#f0f9ff" stroke="#004d95" strokeWidth="2" />
            <polygon points="88,20 32.6,116 143.4,116" fill="#ffffff" fillOpacity="0.65" stroke="#0f172a" strokeWidth="2" />
            <line x1="88" y1="84" x2="88" y2="20" stroke="#dc2626" strokeWidth="1.9" />
            <circle cx="88" cy="84" r="2.8" fill="#0f172a" />
            <text x="94" y="56" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#dc2626">R</text>
            <text x="94" y="90" fontSize="12" fontWeight="800" fill="#0f172a">O</text>
            <text x="88" y="168" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">
              Ngoại tiếp (O; R)
            </text>
          </g>

          {/* Phải: Đường tròn nội tiếp (I; r) */}
          <g transform="translate(196, 6)">
            <polygon points="88,18 22,132 154,132" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
            {/* Tâm nội tiếp tam giác đều: I(88, 94), r = 38 */}
            <circle cx="88" cy="94" r="38" fill="#fee2e2" fillOpacity="0.45" stroke="#dc2626" strokeWidth="2" />
            <line x1="88" y1="94" x2="88" y2="132" stroke="#dc2626" strokeWidth="1.9" />
            <polyline points="88,123 97,123 97,132" fill="none" stroke="#334155" strokeWidth="1.3" />
            <circle cx="88" cy="94" r="2.8" fill="#0f172a" />
            <text x="94" y="116" fontSize="12.5" fontWeight="700" fontStyle="italic" fill="#dc2626">r</text>
            <text x="94" y="92" fontSize="12" fontWeight="800" fill="#0f172a">I</text>
            <text x="88" y="168" fontSize="11.5" fontWeight="700" fill="#dc2626" textAnchor="middle">
              Nội tiếp (I; r)
            </text>
          </g>
        </svg>
      );

    case "ch9-b28-9-7-sol":
      return (
        <svg
          viewBox="0 0 280 205"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 9.7: Đường tròn (O) ngoại tiếp tam giác vuông cân ABC có cạnh bên 2 căn 2 cm"
        >
          <circle cx="140" cy="105" r="76" fill="#f0f9ff" fillOpacity="0.4" stroke="#004d95" strokeWidth="2" />
          <polygon points="140,29 64,105 216,105" fill="#ffffff" fillOpacity="0.7" stroke="#0f172a" strokeWidth="2.1" />
          <polyline points="131,38 140,47 149,38" fill="none" stroke="#334155" strokeWidth="1.5" />
          {/* Bán kính OA = R = ? nét liền đỏ */}
          <line x1="140" y1="105" x2="140" y2="29" stroke="#dc2626" strokeWidth="2.4" />
          <circle cx="140" cy="105" r="3" fill="#0f172a" />

          <text x="135" y="21" fontSize="14" fontWeight="800" fill="#0f172a">A</text>
          <text x="48" y="110" fontSize="14" fontWeight="800" fill="#0f172a">B</text>
          <text x="222" y="110" fontSize="14" fontWeight="800" fill="#0f172a">C</text>
          <text x="135" y="124" fontSize="13.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="147" y="75" fontSize="13.5" fontWeight="800" fill="#dc2626">R = ?</text>
          <SvgSqrt x={62} y={62} prefix="2" radicand="2" color="#004d95" fontSize={13.5} />
        </svg>
      );

    case "ch9-b28-9-8-sol":
      return (
        <svg
          viewBox="0 0 260 205"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 9.8: Tam giác đều ABC nội tiếp đường tròn (O; 3 cm)"
        >
          <circle cx="130" cy="106" r="76" fill="#f0f9ff" fillOpacity="0.4" stroke="#004d95" strokeWidth="2" />
          <polygon points="130,30 64.2,144 195.8,144" fill="#ffffff" fillOpacity="0.7" stroke="#0f172a" strokeWidth="2.1" />
          <line x1="130" y1="106" x2="130" y2="30" stroke="#004d95" strokeWidth="2" />
          <circle cx="130" cy="106" r="3" fill="#0f172a" />

          <text x="125" y="22" fontSize="14" fontWeight="800" fill="#0f172a">A</text>
          <text x="48" y="152" fontSize="14" fontWeight="800" fill="#0f172a">B</text>
          <text x="201" y="152" fontSize="14" fontWeight="800" fill="#0f172a">C</text>
          <text x="137" y="114" fontSize="13" fontWeight="800" fill="#0f172a">O</text>
          <text x="137" y="72" fontSize="12.5" fontWeight="700" fill="#004d95">3 cm</text>
        </svg>
      );

    case "ch9-b28-9-9-sol":
      return (
        <svg
          viewBox="0 0 280 215"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 9.9: Tam giác ABC nội tiếp (O), trực tâm H, đường kính AD, góc BAH bằng góc OAC"
        >
          {/* O(140, 108), R = 78; A(110, 36), D đối xứng A qua O = (170, 180)
              B(67.2, 136), C(212.8, 136) -> đường cao AH vuông góc BC tại (110, 136) */}
          <circle cx="140" cy="108" r="78" fill="#f8fafc" stroke="#004d95" strokeWidth="2" />
          <polygon points="110,36 67.2,136 212.8,136" fill="none" stroke="#0f172a" strokeWidth="2" />
          {/* Đường kính phụ AD và dây CD */}
          <line x1="110" y1="36" x2="170" y2="180" stroke="#dc2626" strokeWidth="2" />
          <line x1="212.8" y1="136" x2="170" y2="180" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="4 3" />
          {/* Đường cao AH */}
          <line x1="110" y1="36" x2="110" y2="136" stroke="#dc2626" strokeWidth="2" />
          <polyline points="110,126 120,126 120,136" fill="none" stroke="#334155" strokeWidth="1.4" />

          <circle cx="140" cy="108" r="2.8" fill="#0f172a" />
          <circle cx="110" cy="104" r="2.8" fill="#dc2626" />
          <text x="104" y="28" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="52" y="142" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="219" y="142" fontSize="13.5" fontWeight="800" fill="#0f172a">C</text>
          <text x="174" y="192" fontSize="13.5" fontWeight="800" fill="#dc2626">D</text>
          <text x="147" y="109" fontSize="13" fontWeight="800" fill="#0f172a">O</text>
          <text x="95" y="107" fontSize="13" fontWeight="800" fill="#dc2626">H</text>
        </svg>
      );

    case "ch9-b28-9-10-sol":
      return (
        <svg
          viewBox="0 0 280 205"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 9.10: Đường tròn (I) nội tiếp tam giác ABC với hai tiếp điểm E, F trên AB, AC"
        >
          <polygon points="140,26 46,174 234,174" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.1" />
          {/* Đường tròn nội tiếp (I; 46) tại I(140, 128) */}
          <circle cx="140" cy="128" r="46" fill="#e0f2fe" fillOpacity="0.45" stroke="#004d95" strokeWidth="2" />
          {/* Hai bán kính tiếp điểm IE, IF */}
          <line x1="140" y1="128" x2="101.2" y2="103.3" stroke="#dc2626" strokeWidth="2" />
          <line x1="140" y1="128" x2="178.8" y2="103.3" stroke="#dc2626" strokeWidth="2" />
          <circle cx="140" cy="128" r="2.8" fill="#0f172a" />
          <circle cx="101.2" cy="103.3" r="2.8" fill="#dc2626" />
          <circle cx="178.8" cy="103.3" r="2.8" fill="#dc2626" />

          <text x="135" y="19" fontSize="14" fontWeight="800" fill="#0f172a">A</text>
          <text x="31" y="182" fontSize="14" fontWeight="800" fill="#0f172a">B</text>
          <text x="240" y="182" fontSize="14" fontWeight="800" fill="#0f172a">C</text>
          <text x="136" y="146" fontSize="13.5" fontWeight="800" fill="#0f172a">I</text>
          <text x="86" y="102" fontSize="13.5" fontWeight="800" fill="#dc2626">E</text>
          <text x="184" y="102" fontSize="13.5" fontWeight="800" fill="#dc2626">F</text>
        </svg>
      );

    case "ch9-b28-9-12-prompt":
      return (
        <svg
          viewBox="0 0 280 215"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.23: Khung gỗ tam giác đều bọc vừa khít chiếc đồng hồ tròn đường kính 30 cm"
        >
          {/* Khung gỗ tam giác đều bọc ngoài */}
          <polygon points="140,18 36,188 244,188" fill="#fef3c7" stroke="#92400e" strokeWidth="6" />
          {/* Cạnh đáy cần tính đánh dấu nét liền đỏ */}
          <line x1="36" y1="188" x2="244" y2="188" stroke="#dc2626" strokeWidth="2.8" />
          {/* Chiếc đồng hồ tròn nội tiếp tâm I(140, 134), bán kính r = 51 */}
          <circle cx="140" cy="134" r="51" fill="#ffffff" stroke="#1e293b" strokeWidth="3" />
          <line x1="140" y1="134" x2="118" y2="118" stroke="#0f172a" strokeWidth="3" strokeLinecap="round" />
          <line x1="140" y1="134" x2="164" y2="112" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
          <circle cx="140" cy="134" r="3" fill="#dc2626" />

          <text x="140" y="96" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">12</text>
          <text x="178" y="138" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">3</text>
          <text x="140" y="179" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">6</text>
          <text x="102" y="138" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">9</text>

          <text x="140" y="207" fontSize="14" fontWeight="800" fill="#dc2626" textAnchor="middle">
            a = ?
          </text>
        </svg>
      );

    /* ---- BÀI 29: TỨ GIÁC NỘI TIẾP ---- */
    case "ch9-b29-tu-giac-noi-tiep-theory":
      return (
        <svg
          viewBox="0 0 260 205"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa tứ giác ABCD nội tiếp đường tròn (O) có tổng hai góc đối bằng 180 độ"
        >
          {/* Tâm O(130, 102), R = 74; A(92, 39), B(57, 114), C(152, 173), D(202, 86) */}
          <circle cx="130" cy="102" r="74" fill="#f8fafc" stroke="#004d95" strokeWidth="2" />
          <polygon points="92,39 57,114 152,173 202,86" fill="#e0f2fe" fillOpacity="0.4" stroke="#0f172a" strokeWidth="2.1" />
          <path d="M 83,59 A 22,22 0 0,0 111,48" fill="none" stroke="#dc2626" strokeWidth="2" />
          <path d="M 163,154 A 22,22 0 0,0 133,161" fill="none" stroke="#dc2626" strokeWidth="2" />
          <circle cx="130" cy="102" r="2.8" fill="#0f172a" />

          <text x="79" y="33" fontSize="13.5" fontWeight="800" fill="#dc2626">A</text>
          <text x="41" y="120" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="152" y="191" fontSize="13.5" fontWeight="800" fill="#dc2626">C</text>
          <text x="208" y="88" fontSize="13.5" fontWeight="800" fill="#0f172a">D</text>
          <text x="135" y="106" fontSize="12.5" fontWeight="800" fill="#0f172a">O</text>
        </svg>
      );

    case "ch9-b29-9-19-sol":
      return (
        <svg
          viewBox="0 0 340 195"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 9.19: Hai cát tuyến IAB và ICD cắt đường tròn (O), chứng minh IA·IB = IC·ID"
        >
          {/* O(225, 98), R = 70; I(38, 98)
              Cát tuyến trên: A(164, 63), B(255, 35) -> kéo dài từ I(38,98) qua A(164,63) đến B(258,36)
              Cát tuyến dưới: C(164, 133), D(258, 160) */}
          <circle cx="225" cy="98" r="70" fill="#f8fafc" stroke="#004d95" strokeWidth="2" />
          <line x1="38" y1="98" x2="258" y2="36" stroke="#0f172a" strokeWidth="2" />
          <line x1="38" y1="98" x2="258" y2="160" stroke="#0f172a" strokeWidth="2" />
          {/* Dây AC và BD nổi bật màu đỏ */}
          <line x1="164" y1="63" x2="164" y2="133" stroke="#dc2626" strokeWidth="2" />
          <line x1="258" y1="36" x2="258" y2="160" stroke="#dc2626" strokeWidth="2" />

          <circle cx="225" cy="98" r="2.6" fill="#0f172a" />
          <circle cx="38" cy="98" r="3" fill="#0f172a" />
          <circle cx="164" cy="63" r="2.8" fill="#dc2626" />
          <circle cx="164" cy="133" r="2.8" fill="#dc2626" />
          <circle cx="258" cy="36" r="2.8" fill="#dc2626" />
          <circle cx="258" cy="160" r="2.8" fill="#dc2626" />

          <text x="23" y="103" fontSize="14" fontWeight="800" fill="#0f172a">I</text>
          <text x="155" y="54" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="262" y="33" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="155" y="152" fontSize="13.5" fontWeight="800" fill="#0f172a">C</text>
          <text x="262" y="172" fontSize="13.5" fontWeight="800" fill="#0f172a">D</text>
          <text x="230" y="102" fontSize="12.5" fontWeight="800" fill="#0f172a">O</text>
        </svg>
      );

    case "ch9-b29-9-21-sol":
      return (
        <svg
          viewBox="0 0 260 205"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 9.21: Hình thang ABCD nội tiếp đường tròn (O) là hình thang cân"
        >
          <circle cx="130" cy="102" r="74" fill="#f8fafc" stroke="#004d95" strokeWidth="2" />
          {/* AB song song CD: A(86, 42.5), B(174, 42.5), C(200.5, 124.9), D(59.5, 124.9) */}
          <polygon points="86,42.5 174,42.5 200.5,124.9 59.5,124.9" fill="#e0f2fe" fillOpacity="0.45" stroke="#0f172a" strokeWidth="2.1" />
          <circle cx="130" cy="102" r="2.8" fill="#0f172a" />

          <text x="72" y="39" fontSize="13.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="179" y="39" fontSize="13.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="206" y="132" fontSize="13.5" fontWeight="800" fill="#0f172a">C</text>
          <text x="43" y="132" fontSize="13.5" fontWeight="800" fill="#0f172a">D</text>
          <text x="135" y="106" fontSize="12.5" fontWeight="800" fill="#0f172a">O</text>
        </svg>
      );

    case "ch9-b29-9-23-prompt":
      return (
        <svg
          viewBox="0 0 340 190"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.37: Khung cổng hình chữ nhật rộng 4 m, cao 3 m bọc bởi khung thép dạng nửa đường tròn"
        >
          {/* Tâm O(170, 162), 1 m = 34px => rộng 4m = 136px (x: 102..238), cao 3m = 102px (y: 60..162)
              Bán kính R = √(2² + 3²) = √13 m ≈ 3.606 * 34 ≈ 122.6px */}
          <path d="M 47.4,162 A 122.6,122.6 0 0,1 292.6,162" fill="#f0f9ff" fillOpacity="0.45" stroke="#dc2626" strokeWidth="2.8" />
          <line x1="47.4" y1="162" x2="292.6" y2="162" stroke="#0f172a" strokeWidth="2" />
          <rect x="102" y="60" width="136" height="102" fill="#ffffff" stroke="#004d95" strokeWidth="2.1" />
          {/* Bán kính phụ từ O đến góc trên phải */}
          <line x1="170" y1="162" x2="238" y2="60" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
          <circle cx="170" cy="162" r="2.8" fill="#0f172a" />

          <text x="170" y="76" fontSize="13" fontWeight="700" fill="#004d95" textAnchor="middle">4 m</text>
          <text x="110" y="116" fontSize="13" fontWeight="700" fill="#004d95">3 m</text>
          <text x="165" y="178" fontSize="12.5" fontWeight="800" fill="#0f172a">O</text>
          <text x="278" y="88" fontSize="14" fontWeight="800" fill="#dc2626">l = ?</text>
        </svg>
      );

    /* ---- LUYỆN TẬP CHUNG CHƯƠNG 9 (TRANG 79) ---- */
    case "ch9-ltc-9-15-prompt":
      return (
        <svg
          viewBox="0 0 260 205"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.26: Tam giác đều ABC cạnh 3 cm nội tiếp đường tròn (O) và hình viên phân cung nhỏ BC"
        >
          {/* Tâm O(130, 104), R = 74; A(130, 30), B(65.9, 141), C(194.1, 141) */}
          <circle cx="130" cy="104" r="74" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
          {/* Hình viên phân giới hạn bởi dây BC và cung nhỏ BC tô cam đỏ nhạt giống Hình 9.26 */}
          <path d="M 65.9,141 A 74,74 0 0,0 194.1,141 Z" fill="#fb923c" fillOpacity="0.65" stroke="#dc2626" strokeWidth="2.1" />
          <polygon points="130,30 65.9,141 194.1,141" fill="none" stroke="#0f172a" strokeWidth="2" />
          <circle cx="130" cy="104" r="2.8" fill="#004d95" />

          <text x="125" y="22" fontSize="13.5" fontWeight="800" fill="#004d95">A</text>
          <text x="50" y="149" fontSize="13.5" fontWeight="800" fill="#004d95">B</text>
          <text x="199" y="149" fontSize="13.5" fontWeight="800" fill="#004d95">C</text>
          <text x="137" y="102" fontSize="13" fontWeight="800" fill="#004d95">O</text>
          <text x="130" y="164" fontSize="13.5" fontWeight="800" fill="#b91c1c" textAnchor="middle">S = ?</text>
        </svg>
      );

    case "ch9-ltc-9-17-prompt":
      return (
        <svg
          viewBox="0 0 340 205"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.27: Khu dân cư hình tam giác vuông cạnh 900 m, 1 200 m, 1 500 m và vị trí khách sạn cách đều ba con đường"
        >
          {/* Tỉ lệ 3-4-5 chuẩn: A(58, 170), B(58, 35) [900m=135px], C(238, 170) [1200m=180px], BC = 225px = 1500m
              Tâm nội tiếp I = (58 + 45, 170 - 45) = (103, 125), r = 45px = 300m */}
          <polygon points="58,170 58,35 238,170" fill="#f8fafc" stroke="#0f172a" strokeWidth="2.2" />
          {/* Đường tròn nội tiếp minh họa khoảng cách r = ? */}
          <circle cx="103" cy="125" r="45" fill="#e0f2fe" fillOpacity="0.35" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="4 3" />
          {/* 3 khoảng cách từ khách sạn I đến 3 con đường (nét liền đỏ) */}
          <line x1="103" y1="125" x2="58" y2="125" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="103" y1="125" x2="103" y2="170" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="103" y1="125" x2="130" y2="89" stroke="#dc2626" strokeWidth="2.2" />
          <polyline points="58,135 68,135 68,125" fill="none" stroke="#334155" strokeWidth="1.3" />
          <polyline points="103,160 113,160 113,170" fill="none" stroke="#334155" strokeWidth="1.3" />

          <circle cx="103" cy="125" r="4.2" fill="#dc2626" />
          <text x="48" y="106" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="end">900 m</text>
          <text x="148" y="189" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="middle">1 200 m</text>
          <text x="166" y="96" fontSize="12" fontWeight="700" fill="#004d95" transform="rotate(36.9 166 96)">
            1 500 m
          </text>
          <text x="112" y="128" fontSize="12.5" fontWeight="800" fill="#dc2626">I (r = ?)</text>
        </svg>
      );

    /* ---- BÀI 30: ĐA GIÁC ĐỀU ---- */
    case "ch9-b30-da-giac-deu-theory":
      return (
        <svg
          viewBox="0 0 250 205"
          className="w-full max-w-[235px] h-auto mx-auto"
          role="img"
          aria-label="Lục giác đều ABCDEF nội tiếp đường tròn tâm O với góc ở tâm 60 độ"
        >
          {/* Tâm O(125, 102), R = 70 */}
          <circle cx="125" cy="102" r="70" fill="#f0f9ff" stroke="#0284c7" strokeWidth="1.8" strokeDasharray="4 3" />
          {/* Lục giác đều: A(125,32), B(64.4,67), C(64.4,137), D(125,172), E(185.6,137), F(185.6,67) */}
          <polygon
            points="125,32 64.4,67 64.4,137 125,172 185.6,137 185.6,67"
            fill="#dbeafe"
            fillOpacity="0.45"
            stroke="#004d95"
            strokeWidth="2.2"
          />
          <line x1="125" y1="102" x2="125" y2="32" stroke="#64748b" strokeWidth="1.5" />
          <line x1="125" y1="102" x2="185.6" y2="67" stroke="#64748b" strokeWidth="1.5" />
          {/* Cung góc ở tâm 60° */}
          <path d="M 125,74 A 28,28 0 0,1 149.2,88" fill="none" stroke="#dc2626" strokeWidth="2.1" />
          <text x="137" y="79" fontSize="11.5" fontWeight="800" fill="#dc2626">60°</text>
          <circle cx="125" cy="102" r="3" fill="#0f172a" />

          <text x="120" y="23" fontSize="12.5" fontWeight="800" fill="#0f172a">A</text>
          <text x="48" y="68" fontSize="12.5" fontWeight="800" fill="#0f172a">B</text>
          <text x="48" y="143" fontSize="12.5" fontWeight="800" fill="#0f172a">C</text>
          <text x="120" y="189" fontSize="12.5" fontWeight="800" fill="#0f172a">D</text>
          <text x="191" y="143" fontSize="12.5" fontWeight="800" fill="#0f172a">E</text>
          <text x="191" y="68" fontSize="12.5" fontWeight="800" fill="#0f172a">F</text>
          <text x="112" y="116" fontSize="12" fontWeight="800" fill="#0f172a">O</text>
        </svg>
      );

    case "ch9-b30-9-24-prompt":
      return (
        <svg
          viewBox="0 0 440 112"
          className="w-full max-w-[430px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.52: Năm hình phẳng a, b, c, d, e để nhận diện đa giác đều"
        >
          {/* a) Ngôi sao 6 cánh tím */}
          <polygon
            points="44,12 54,28 73,28 63,45 73,62 54,62 44,78 34,62 15,62 25,45 15,28 34,28"
            fill="#9333ea"
            stroke="#6b21a8"
            strokeWidth="1.2"
          />
          <text x="44" y="100" fontSize="13" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">a)</text>

          {/* b) Hình vuông xanh lá */}
          <rect x="98" y="14" width="62" height="62" fill="#15803d" stroke="#166534" strokeWidth="1.2" />
          <text x="129" y="100" fontSize="13" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">b)</text>

          {/* c) Hình chữ thập cam */}
          <polygon
            points="204,14 228,14 228,33 247,33 247,57 228,57 228,76 204,76 204,57 185,57 185,33 204,33"
            fill="#f59e0b"
            stroke="#d97706"
            strokeWidth="1.2"
          />
          <text x="216" y="100" fontSize="13" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">c)</text>

          {/* d) Lục giác đều xanh dương */}
          <polygon
            points="288,16 322,16 339,45 322,74 288,74 271,45"
            fill="#0055a4"
            stroke="#003d7a"
            strokeWidth="1.2"
          />
          <text x="305" y="100" fontSize="13" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">d)</text>

          {/* e) Ngôi sao 5 cánh vàng */}
          <polygon
            points="394,13 402,36 426,36 407,50 414,74 394,59 374,74 381,50 362,36 386,36"
            fill="#facc15"
            stroke="#ca8a04"
            strokeWidth="1.2"
          />
          <text x="394" y="100" fontSize="13" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">e)</text>
        </svg>
      );

    case "ch9-b30-9-25-prompt":
      return (
        <svg
          viewBox="0 0 440 122"
          className="w-full max-w-[430px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.53: Bốn hình vẽ hai điểm M và N xét phép quay thuận chiều 60 độ tâm O"
        >
          {/* a) O(18,86), OM ngang dài 72, ON góc 60° dài 60 (OM != ON) */}
          <line x1="18" y1="86" x2="90" y2="86" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="18" y1="86" x2="48" y2="34" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M 38,86 A 20,20 0 0,0 28,68.7" fill="none" stroke="#0284c7" strokeWidth="1.6" />
          <text x="34" y="81" fontSize="10.5" fontWeight="700" fill="#0f172a">60°</text>
          <circle cx="18" cy="86" r="2.2" fill="#004d95" />
          <circle cx="90" cy="86" r="2.2" fill="#004d95" />
          <circle cx="48" cy="34" r="2.2" fill="#004d95" />
          <text x="5" y="92" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">O</text>
          <text x="94" y="88" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">M</text>
          <text x="51" y="31" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">N</text>
          <text x="52" y="112" fontSize="12.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">a)</text>

          {/* b) O(130,86), OM=ON có vạch bằng nhau, góc 60°, M ở dưới N ở trên (ngược chiều) */}
          <line x1="130" y1="86" x2="196" y2="82" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="130" y1="86" x2="160" y2="27" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="162" y1="80" x2="164" y2="88" stroke="#0f172a" strokeWidth="1.4" />
          <line x1="142" y1="54" x2="149" y2="58" stroke="#0f172a" strokeWidth="1.4" />
          <path d="M 150,84.8 A 20,20 0 0,0 139,68.2" fill="none" stroke="#0284c7" strokeWidth="1.6" />
          <text x="145" y="80" fontSize="10.5" fontWeight="700" fill="#0f172a">60°</text>
          <circle cx="130" cy="86" r="2.2" fill="#004d95" />
          <circle cx="196" cy="82" r="2.2" fill="#004d95" />
          <circle cx="160" cy="27" r="2.2" fill="#004d95" />
          <text x="116" y="92" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">O</text>
          <text x="200" y="85" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">M</text>
          <text x="164" y="25" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">N</text>
          <text x="162" y="112" fontSize="12.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">b)</text>

          {/* c) O(240,86), góc 50°, M ở trên, N ở dưới */}
          <line x1="240" y1="86" x2="303" y2="66" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="240" y1="86" x2="262" y2="23" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="270" y1="73" x2="273" y2="80" stroke="#0f172a" strokeWidth="1.4" />
          <line x1="247" y1="53" x2="255" y2="56" stroke="#0f172a" strokeWidth="1.4" />
          <path d="M 259,80 A 20,20 0 0,0 247,67" fill="none" stroke="#0284c7" strokeWidth="1.6" />
          <text x="255" y="75" fontSize="10.5" fontWeight="700" fill="#0f172a">50°</text>
          <circle cx="240" cy="86" r="2.2" fill="#004d95" />
          <circle cx="303" cy="66" r="2.2" fill="#004d95" />
          <circle cx="262" cy="23" r="2.2" fill="#004d95" />
          <text x="226" y="92" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">O</text>
          <text x="266" y="23" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">M</text>
          <text x="307" y="68" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">N</text>
          <text x="272" y="112" fontSize="12.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">c)</text>

          {/* d) O(346,86), OM=ON, góc 60°, M ở trên, N ở dưới (thuận chiều 60° đúng!) */}
          <line x1="346" y1="86" x2="414" y2="86" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="346" y1="86" x2="380" y2="27" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="380" y1="82" x2="380" y2="90" stroke="#0f172a" strokeWidth="1.4" />
          <line x1="359" y1="54" x2="366" y2="58" stroke="#0f172a" strokeWidth="1.4" />
          <path d="M 366,86 A 20,20 0 0,0 356,68.7" fill="none" stroke="#0284c7" strokeWidth="1.6" />
          <text x="362" y="81" fontSize="10.5" fontWeight="700" fill="#0f172a">60°</text>
          <circle cx="346" cy="86" r="2.2" fill="#004d95" />
          <circle cx="414" cy="86" r="2.2" fill="#004d95" />
          <circle cx="380" cy="27" r="2.2" fill="#004d95" />
          <text x="332" y="92" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">O</text>
          <text x="384" y="25" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">M</text>
          <text x="418" y="88" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">N</text>
          <text x="382" y="112" fontSize="12.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">d)</text>
        </svg>
      );

    case "ch9-b30-9-28-prompt":
      return (
        <svg
          viewBox="0 0 240 200"
          className="w-full max-w-[220px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.54: Tam giác đều ABC nội tiếp đường tròn tâm O"
        >
          {/* Tâm O(120, 100), R = 70; xoay nhẹ góc -105°: A(101.9, 32.4), B(70.5, 149.5), C(187.6, 118.1) */}
          <circle cx="120" cy="100" r="70" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
          <polygon points="101.9,32.4 70.5,149.5 187.6,118.1" fill="#e0f2fe" fillOpacity="0.4" stroke="#0f172a" strokeWidth="2" />
          <circle cx="120" cy="100" r="2.8" fill="#004d95" />

          <text x="94" y="24" fontSize="13.5" fontWeight="800" fill="#004d95">A</text>
          <text x="56" y="164" fontSize="13.5" fontWeight="800" fill="#004d95">B</text>
          <text x="193" y="123" fontSize="13.5" fontWeight="800" fill="#004d95">C</text>
          <text x="115" y="116" fontSize="13" fontWeight="800" fill="#004d95">O</text>
        </svg>
      );

    case "ch9-b30-9-30-prompt":
      return (
        <svg
          viewBox="0 0 280 230"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.55: Vòng quay mặt trời gồm 8 cabin đều nhau và góc quay thuận chiều từ cabin A lên vị trí cao nhất"
        >
          {/* Chân đế vòng quay */}
          <line x1="130" y1="118" x2="96" y2="210" stroke="#9a3412" strokeWidth="4" />
          <line x1="130" y1="118" x2="164" y2="210" stroke="#9a3412" strokeWidth="4" />
          <rect x="82" y="206" width="96" height="10" rx="3" fill="#b45309" />

          {/* Vành vòng quay tâm O(130, 118), R = 68 */}
          <circle cx="130" cy="118" r="68" fill="none" stroke="#f59e0b" strokeWidth="3.2" />
          <circle cx="130" cy="118" r="46" fill="none" stroke="#fdba74" strokeWidth="1.4" />
          {/* 8 nan hoa */}
          {[0, 45, 90, 135].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const dx = 68 * Math.cos(rad);
            const dy = 68 * Math.sin(rad);
            return (
              <line
                key={deg}
                x1={130 - dx}
                y1={118 - dy}
                x2={130 + dx}
                y2={118 + dy}
                stroke="#f59e0b"
                strokeWidth="1.6"
              />
            );
          })}
          {/* 8 cabin tại các góc -90, -45, 0, 45, 90, 135 (A), 180, 225 */}
          {[
            { deg: -90, color: "#ef4444" },
            { deg: -45, color: "#0ea5e9" },
            { deg: 0, color: "#f97316" },
            { deg: 45, color: "#14b8a6" },
            { deg: 90, color: "#ef4444" },
            { deg: 135, color: "#0284c7" },
            { deg: 180, color: "#f97316" },
            { deg: 225, color: "#ef4444" },
          ].map(({ deg, color }) => {
            const rad = (deg * Math.PI) / 180;
            const cx = 130 + 68 * Math.cos(rad);
            const cy = 118 + 68 * Math.sin(rad);
            return (
              <g key={deg}>
                <circle cx={cx} cy={cy} r="3" fill="#9a3412" />
                <rect x={cx - 8} y={cy + 3} width="16" height="14" rx="4" fill={color} stroke="#ffffff" strokeWidth="1.2" />
              </g>
            );
          })}

          {/* Cung mũi tên quay thuận chiều kim đồng hồ từ A (135°) lên đỉnh (-90°) màu đỏ nét liền */}
          <path
            d="M 80,168 A 78,78 0 0,1 124,40"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.4"
          />
          <polygon points="128,40 119,35 120,45" fill="#dc2626" />
          <text x="50" y="74" fontSize="14" fontWeight="800" fill="#dc2626">α = ?</text>

          {/* Chú thích vị trí cao nhất & cabin A */}
          <line x1="138" y1="44" x2="178" y2="28" stroke="#004d95" strokeWidth="1.4" />
          <text x="182" y="32" fontSize="12" fontWeight="700" fill="#004d95">Vị trí cao nhất</text>
          <text x="61" y="182" fontSize="14" fontWeight="800" fill="#004d95">A</text>
          <circle cx="130" cy="118" r="4" fill="#0f172a" />
        </svg>
      );

    /* ---- LUYỆN TẬP CHUNG CHƯƠNG 9 (TRANG 91) ---- */
    case "ch9-ltc91-9-32-prompt":
      return (
        <svg
          viewBox="0 0 310 245"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.58: Tứ giác ABCD nội tiếp đường tròn (O), AB cắt CD tại E (40 độ), AD cắt BC tại F (20 độ)"
        >
          {/* O(95, 98), R = 50; A(47.8, 81.8), D(131.7, 64.0), C(139.3, 121.2), B(96.4, 148.0), F(282, 32), E(153.1, 225.2) */}
          <circle cx="95" cy="98" r="50" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
          {/* Cát tuyến AF và BF */}
          <line x1="47.8" y1="81.8" x2="282" y2="32" stroke="#0f172a" strokeWidth="1.9" />
          <line x1="96.4" y1="148.0" x2="282" y2="32" stroke="#0f172a" strokeWidth="1.9" />
          {/* Cát tuyến AE và DE */}
          <line x1="47.8" y1="81.8" x2="153.1" y2="225.2" stroke="#0f172a" strokeWidth="1.9" />
          <line x1="131.7" y1="64.0" x2="153.1" y2="225.2" stroke="#0f172a" strokeWidth="1.9" />

          {/* Góc 20° tại F và 40° tại E */}
          <path d="M 244,40 A 39,39 0 0,0 249,53" fill="none" stroke="#0284c7" strokeWidth="1.8" />
          <text x="218" y="54" fontSize="11.5" fontWeight="700" fill="#0284c7">20°</text>
          <path d="M 134,199 A 32,32 0 0,1 149,193" fill="none" stroke="#0284c7" strokeWidth="1.8" />
          <text x="122" y="188" fontSize="11.5" fontWeight="700" fill="#0284c7">40°</text>

          <circle cx="95" cy="98" r="2.6" fill="#004d95" />
          <text x="33" y="86" fontSize="13" fontWeight="800" fill="#004d95">A</text>
          <text x="86" y="164" fontSize="13" fontWeight="800" fill="#004d95">B</text>
          <text x="145" y="128" fontSize="13" fontWeight="800" fill="#004d95">C</text>
          <text x="129" y="56" fontSize="13" fontWeight="800" fill="#004d95">D</text>
          <text x="159" y="230" fontSize="13" fontWeight="800" fill="#004d95">E</text>
          <text x="286" y="34" fontSize="13" fontWeight="800" fill="#004d95">F</text>
          <text x="101" y="102" fontSize="12.5" fontWeight="800" fill="#004d95">O</text>
        </svg>
      );

    case "ch9-ltc91-9-35-prompt":
      return (
        <svg
          viewBox="0 0 240 205"
          className="w-full max-w-[225px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.59: Ngũ giác đều ABCDE nội tiếp đường tròn (O)"
        >
          {/* Tâm O(120, 102), R = 70; đỉnh C ở dưới (90°):
              C(120, 172), D(186.6, 123.6), E(161.1, 45.4), A(78.9, 45.4), B(53.4, 123.6) */}
          <circle cx="120" cy="102" r="70" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
          <polygon
            points="78.9,45.4 53.4,123.6 120,172 186.6,123.6 161.1,45.4"
            fill="#e0f2fe"
            fillOpacity="0.4"
            stroke="#0f172a"
            strokeWidth="2"
          />
          <circle cx="120" cy="102" r="2.8" fill="#004d95" />

          <text x="66" y="39" fontSize="13.5" fontWeight="800" fill="#004d95">A</text>
          <text x="38" y="129" fontSize="13.5" fontWeight="800" fill="#004d95">B</text>
          <text x="115" y="191" fontSize="13.5" fontWeight="800" fill="#004d95">C</text>
          <text x="192" y="129" fontSize="13.5" fontWeight="800" fill="#004d95">D</text>
          <text x="165" y="39" fontSize="13.5" fontWeight="800" fill="#004d95">E</text>
          <text x="126" y="106" fontSize="12.5" fontWeight="800" fill="#004d95">O</text>
        </svg>
      );

    case "ch9-ltc91-9-36-prompt":
      return (
        <svg
          viewBox="0 0 280 210"
          className="w-full max-w-[265px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.60: Khay đựng bánh kẹo hình lục giác đều cạnh 10 cm chia thành 1 lục giác đều nhỏ và 6 hình thang cân"
        >
          {/* Lục giác lớn tâm O(140, 102), R = 78 */}
          <polygon
            points="101,34.5 179,34.5 218,102 179,169.5 101,169.5 62,102"
            fill="#fed7aa"
            stroke="#9a3412"
            strokeWidth="2.4"
          />
          {/* 6 đường chia hình thang cân nối đỉnh lục giác lớn với đỉnh lục giác nhỏ (r = 39) */}
          <line x1="101" y1="34.5" x2="120.5" y2="68.2" stroke="#9a3412" strokeWidth="2" />
          <line x1="179" y1="34.5" x2="159.5" y2="68.2" stroke="#9a3412" strokeWidth="2" />
          <line x1="218" y1="102" x2="179" y2="102" stroke="#9a3412" strokeWidth="2" />
          <line x1="179" y1="169.5" x2="159.5" y2="135.8" stroke="#9a3412" strokeWidth="2" />
          <line x1="101" y1="169.5" x2="120.5" y2="135.8" stroke="#9a3412" strokeWidth="2" />
          <line x1="62" y1="102" x2="101" y2="102" stroke="#9a3412" strokeWidth="2" />

          {/* Lục giác đều nhỏ ở giữa có cạnh cần tìm màu đỏ nét liền */}
          <polygon
            points="120.5,68.2 159.5,68.2 179,102 159.5,135.8 120.5,135.8 101,102"
            fill="#fef3c7"
            stroke="#dc2626"
            strokeWidth="2.4"
          />

          <text x="140" y="24" fontSize="13" fontWeight="700" fill="#004d95" textAnchor="middle">10 cm</text>
          <text x="140" y="106" fontSize="14" fontWeight="800" fill="#dc2626" textAnchor="middle">x = ?</text>
        </svg>
      );

    /* ---- BÀI TẬP CUỐI CHƯƠNG 9 ---- */
    case "ch9-c9-9-40-sol":
      return (
        <svg
          viewBox="0 0 290 225"
          className="w-full max-w-[275px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa lời giải bài 9.40: Tam giác ABC có trực tâm H, đường tròn (I) ngoại tiếp tứ giác AEHF và tiếp tuyến ME, MF"
        >
          {/* A(115, 28), B(42, 192), C(248, 192)
              BE ⊥ AC, CF ⊥ AB, trực tâm H(115, 134), I là trung điểm AH = (115, 81), bán kính R_I = 53
              M là trung điểm BC = (145, 192) */}
          <polygon points="115,28 42,192 248,192" fill="#f8fafc" stroke="#0f172a" strokeWidth="2" />
          {/* Đường tròn (I) đường kính AH */}
          <circle cx="115" cy="81" r="53" fill="#dbeafe" fillOpacity="0.3" stroke="#0284c7" strokeWidth="1.8" />
          {/* Đường cao AH, BE, CF */}
          <line x1="115" y1="28" x2="115" y2="134" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="42" y1="192" x2="164" y2="88.5" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="248" y1="192" x2="77.5" y2="112" stroke="#0f172a" strokeWidth="1.7" />
          {/* Hai tiếp tuyến ME, MF nổi bật màu xanh lá */}
          <line x1="145" y1="192" x2="164" y2="88.5" stroke="#059669" strokeWidth="2" />
          <line x1="145" y1="192" x2="77.5" y2="112" stroke="#059669" strokeWidth="2" />
          {/* Bán kính IE, IF */}
          <line x1="115" y1="81" x2="164" y2="88.5" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="3 3" />
          <line x1="115" y1="81" x2="77.5" y2="112" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="3 3" />

          <circle cx="115" cy="81" r="2.8" fill="#0284c7" />
          <circle cx="115" cy="134" r="2.8" fill="#dc2626" />
          <circle cx="145" cy="192" r="2.8" fill="#059669" />

          <text x="110" y="20" fontSize="13" fontWeight="800" fill="#0f172a">A</text>
          <text x="28" y="200" fontSize="13" fontWeight="800" fill="#0f172a">B</text>
          <text x="254" y="200" fontSize="13" fontWeight="800" fill="#0f172a">C</text>
          <text x="171" y="88" fontSize="13" fontWeight="800" fill="#004d95">E</text>
          <text x="61" y="114" fontSize="13" fontWeight="800" fill="#004d95">F</text>
          <text x="119" y="148" fontSize="12.5" fontWeight="800" fill="#dc2626">H</text>
          <text x="103" y="79" fontSize="12.5" fontWeight="800" fill="#0284c7">I</text>
          <text x="140" y="210" fontSize="13" fontWeight="800" fill="#059669">M</text>
        </svg>
      );

    case "ch9-c9-9-43-prompt":
      return (
        <svg
          viewBox="0 0 240 220"
          className="w-full max-w-[220px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.61: Hình vuông ABCD nội tiếp đường tròn tâm O trên lưới ô vuông"
        >
          {/* Lưới ô vuông 4x4 từ x=40..200, y=30..190 (bước 40px) */}
          {[40, 80, 120, 160, 200].map((x) => (
            <line key={`vx-${x}`} x1={x} y1="30" x2={x} y2="190" stroke="#94a3b8" strokeWidth="1" />
          ))}
          {[30, 70, 110, 150, 190].map((y) => (
            <line key={`hy-${y}`} x1="40" y1={y} x2="200" y2={y} stroke="#94a3b8" strokeWidth="1" />
          ))}
          {/* Đường tròn tâm O(120, 110), bán kính R = 80 (đi qua 4 điểm góc của hình vuông nội tiếp cạnh 80√2) */}
          <circle cx="120" cy="110" r="80" fill="none" stroke="#0f172a" strokeWidth="2.1" />
          {/* Hình vuông ABCD nội tiếp: A(63.4, 53.4), B(63.4, 166.6), C(176.6, 166.6), D(176.6, 53.4) */}
          <rect x="63.4" y="53.4" width="113.2" height="113.2" fill="none" stroke="#0f172a" strokeWidth="2" />
          <circle cx="120" cy="110" r="3" fill="#004d95" />

          <text x="48" y="48" fontSize="13" fontWeight="800" fill="#004d95">A</text>
          <text x="48" y="182" fontSize="13" fontWeight="800" fill="#004d95">B</text>
          <text x="182" y="182" fontSize="13" fontWeight="800" fill="#004d95">C</text>
          <text x="182" y="48" fontSize="13" fontWeight="800" fill="#004d95">D</text>
          <text x="115" y="128" fontSize="12.5" fontWeight="800" fill="#004d95">O</text>
        </svg>
      );

    case "ch9-c9-9-44-prompt":
      return (
        <svg
          viewBox="0 0 360 190"
          className="w-full max-w-[350px] h-auto mx-auto"
          role="img"
          aria-label="Hình 9.62: Hình ngôi sao 5 cánh với ngũ giác đều ABCDE và hình gấp đôi tờ giấy để cắt"
        >
          {/* Trái: Ngôi sao 5 cánh tâm (95, 102), R ngoài = 74, r trong = 28.3 */}
          <polygon
            points="95,28 111.6,79.1 165.4,79.1 121.9,110.7 138.5,161.9 95,130.3 51.5,161.9 68.1,110.7 24.6,79.1 78.4,79.1"
            fill="#f5c6aa"
            stroke="#c2410c"
            strokeWidth="1.4"
          />
          {/* Ngũ giác đều ABCDE bên trong */}
          <polygon
            points="78.4,79.1 111.6,79.1 121.9,110.7 95,130.3 68.1,110.7"
            fill="#fed7aa"
            stroke="#9a3412"
            strokeWidth="1.3"
          />
          <text x="64" y="74" fontSize="12.5" fontWeight="800" fill="#004d95">A</text>
          <text x="116" y="74" fontSize="12.5" fontWeight="800" fill="#004d95">B</text>
          <text x="128" y="116" fontSize="12.5" fontWeight="800" fill="#004d95">C</text>
          <text x="90" y="147" fontSize="12.5" fontWeight="800" fill="#004d95">D</text>
          <text x="53" y="116" fontSize="12.5" fontWeight="800" fill="#004d95">E</text>

          {/* Phải: Tờ giấy gấp đôi (nếp gấp ở cạnh phải x = 310) */}
          <rect x="208" y="24" width="102" height="146" fill="#f5c6aa" fillOpacity="0.7" stroke="#c2410c" strokeWidth="1.2" />
          {/* Đường nếp gấp bên phải */}
          <line x1="310" y1="24" x2="310" y2="170" stroke="#dc2626" strokeWidth="2.4" />
          {/* Nửa ngôi sao cắt từ đỉnh trên nếp gấp (310, 28) */}
          <polyline
            points="310,28 293.4,79.1 239.6,79.1 283.1,110.7 266.5,161.9 310,130.3"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.2"
          />
          {/* Cung góc cần tìm giữa lưỡi kéo và nếp gấp (tại đỉnh trên) */}
          <path d="M 310,56 A 28,28 0 0,1 301.4,54.6" fill="none" stroke="#dc2626" strokeWidth="2" />
          <text x="285" y="49" fontSize="13.5" fontWeight="800" fill="#dc2626">?</text>
          <text x="316" y="102" fontSize="11" fontWeight="700" fill="#9a3412">Nếp</text>
          <text x="316" y="116" fontSize="11" fontWeight="700" fill="#9a3412">gấp</text>
        </svg>
      );

    /* =====================================================================
       CHƯƠNG 10 — MỘT SỐ HÌNH KHỐI TRONG THỰC TIỄN
    ===================================================================== */
    case "ch10-b31-tru-non-theory":
      return (
        <svg
          viewBox="0 0 320 190"
          className="w-full max-w-[310px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa hình trụ (bán kính R, chiều cao h) và hình nón (bán kính r, chiều cao h, đường sinh l)"
        >
          {/* Trái: Hình trụ tâm trên (76, 40), tâm dưới (76, 145), rx=44, ry=13 */}
          <ellipse cx="76" cy="40" rx="44" ry="13" fill="#dbeafe" fillOpacity="0.6" stroke="#004d95" strokeWidth="2" />
          <line x1="32" y1="40" x2="32" y2="145" stroke="#004d95" strokeWidth="2" />
          <line x1="120" y1="40" x2="120" y2="145" stroke="#004d95" strokeWidth="2" />
          <path d="M 32,145 A 44,13 0 0,0 120,145" fill="none" stroke="#004d95" strokeWidth="2" />
          <path d="M 32,145 A 44,13 0 0,1 120,145" fill="none" stroke="#004d95" strokeWidth="1.5" strokeDasharray="4 3" />
          {/* Trục h và bán kính R */}
          <line x1="76" y1="40" x2="76" y2="145" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="76" y1="145" x2="120" y2="145" stroke="#dc2626" strokeWidth="2" />
          <circle cx="76" cy="40" r="2.2" fill="#0f172a" />
          <circle cx="76" cy="145" r="2.2" fill="#0f172a" />
          <text x="82" y="96" fontSize="13" fontStyle="italic" fontWeight="700" fill="#0284c7">h</text>
          <text x="96" y="139" fontSize="13" fontStyle="italic" fontWeight="700" fill="#dc2626">R</text>
          <text x="76" y="178" fontSize="12.5" fontWeight="800" fill="#0f172a" textAnchor="middle">Hình trụ</text>

          {/* Phải: Hình nón đỉnh S(235, 28), tâm đáy O(235, 145), rx=48, ry=14 */}
          <line x1="235" y1="28" x2="187" y2="145" stroke="#004d95" strokeWidth="2" />
          <line x1="235" y1="28" x2="283" y2="145" stroke="#004d95" strokeWidth="2" />
          <path d="M 187,145 A 48,14 0 0,0 283,145" fill="none" stroke="#004d95" strokeWidth="2" />
          <path d="M 187,145 A 48,14 0 0,1 283,145" fill="none" stroke="#004d95" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="235" y1="28" x2="235" y2="145" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="235" y1="145" x2="283" y2="145" stroke="#dc2626" strokeWidth="2" />
          <polyline points="235,134 246,134 246,145" fill="none" stroke="#334155" strokeWidth="1.3" />
          <circle cx="235" cy="145" r="2.2" fill="#0f172a" />
          <text x="232" y="21" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0f172a">S</text>
          <text x="223" y="96" fontSize="13" fontStyle="italic" fontWeight="700" fill="#0284c7">h</text>
          <text x="256" y="139" fontSize="13" fontStyle="italic" fontWeight="700" fill="#dc2626">r</text>
          <text x="267" y="84" fontSize="13" fontStyle="italic" fontWeight="700" fill="#059669">l</text>
          <text x="235" y="178" fontSize="12.5" fontWeight="800" fill="#0f172a" textAnchor="middle">Hình nón</text>
        </svg>
      );

    case "ch10-b31-10-1-prompt":
      return (
        <svg
          viewBox="0 0 190 175"
          className="w-full max-w-[175px] h-auto mx-auto"
          role="img"
          aria-label="Hình trụ bán kính đáy R và chiều cao h"
        >
          <ellipse cx="95" cy="36" rx="50" ry="15" fill="#f0f9ff" stroke="#0f172a" strokeWidth="2" />
          <line x1="45" y1="36" x2="45" y2="136" stroke="#0f172a" strokeWidth="2" />
          <line x1="145" y1="36" x2="145" y2="136" stroke="#0f172a" strokeWidth="2" />
          <path d="M 45,136 A 50,15 0 0,0 145,136" fill="none" stroke="#0f172a" strokeWidth="2" />
          <path d="M 45,136 A 50,15 0 0,1 145,136" fill="none" stroke="#0f172a" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="95" y1="36" x2="95" y2="136" stroke="#004d95" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="95" y1="136" x2="145" y2="136" stroke="#004d95" strokeWidth="1.6" strokeDasharray="4 3" />
          <circle cx="95" cy="36" r="2.2" fill="#0f172a" />
          <circle cx="95" cy="136" r="2.2" fill="#0f172a" />
          <text x="103" y="92" fontSize="13.5" fontStyle="italic" fontWeight="700" fill="#004d95">h</text>
          <text x="116" y="131" fontSize="13.5" fontStyle="italic" fontWeight="700" fill="#004d95">R</text>
        </svg>
      );

    case "ch10-b31-10-3-prompt":
      return (
        <svg
          viewBox="0 0 240 205"
          className="w-full max-w-[225px] h-auto mx-auto"
          role="img"
          aria-label="Hình 10.14: Hình nón đỉnh S, tâm đáy O, bán kính OA = 8 cm, đường sinh SA = 17 cm"
        >
          {/* Đỉnh S(120, 26), tâm đáy O(120, 152), A(48, 152), B(192, 152) */}
          <line x1="120" y1="26" x2="48" y2="152" stroke="#0f172a" strokeWidth="2.1" />
          <line x1="120" y1="26" x2="192" y2="152" stroke="#0f172a" strokeWidth="2.1" />
          <path d="M 48,152 A 72,22 0 0,0 192,152" fill="none" stroke="#0f172a" strokeWidth="2.1" />
          <path d="M 48,152 A 72,22 0 0,1 192,152" fill="none" stroke="#0f172a" strokeWidth="1.5" strokeDasharray="4 3" />
          {/* Đường cao SO và đường kính AB */}
          <line x1="120" y1="26" x2="120" y2="152" stroke="#0f172a" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="48" y1="152" x2="192" y2="152" stroke="#0f172a" strokeWidth="1.6" strokeDasharray="4 3" />
          <polyline points="120,139 133,139 133,152" fill="none" stroke="#0f172a" strokeWidth="1.4" />

          <circle cx="120" cy="152" r="2.5" fill="#0f172a" />
          <text x="116" y="19" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">S</text>
          <text x="34" y="159" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">A</text>
          <text x="197" y="159" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">B</text>
          <text x="115" y="170" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">O</text>
          <text x="64" y="86" fontSize="12.5" fontWeight="700" fill="#004d95" transform="rotate(-60 64 86)">17 cm</text>
          <text x="72" y="146" fontSize="12.5" fontWeight="700" fill="#004d95">8 cm</text>
        </svg>
      );

    case "ch10-b31-10-4-prompt":
      return (
        <svg
          viewBox="0 0 320 155"
          className="w-full max-w-[300px] h-auto mx-auto"
          role="img"
          aria-label="Hình 10.15: Bóng đèn huỳnh quang hình trụ đặt khít trong hộp giấy hình hộp chữ nhật dài 0,6 m, đáy vuông cạnh 4 cm"
        >
          {/* Hộp chữ nhật nghiêng 3D */}
          <polygon points="36,108 62,108 282,26 256,26" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
          <polygon points="62,108 62,134 282,52 282,26" fill="#e2e8f0" fillOpacity="0.65" stroke="#0f172a" strokeWidth="1.8" />
          <rect x="36" y="108" width="26" height="26" fill="#ffffff" stroke="#0f172a" strokeWidth="1.8" />
          {/* Đường khuất của hộp */}
          <line x1="36" y1="134" x2="256" y2="52" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="256" y1="26" x2="256" y2="52" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="256" y1="52" x2="282" y2="52" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          {/* Bóng đèn hình trụ bên trong hộp */}
          <circle cx="49" cy="121" r="12" fill="#e0f2fe" stroke="#004d95" strokeWidth="1.8" />
          <circle cx="49" cy="121" r="4" fill="#004d95" />
          <line x1="45" y1="110" x2="265" y2="28" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="5 3" />
          <line x1="53" y1="132" x2="273" y2="50" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="5 3" />

          <text x="165" y="114" fontSize="12.5" fontWeight="700" fill="#004d95" transform="rotate(-20.5 165 114)">0,6 m</text>
          <text x="20" y="125" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="end">4 cm</text>
          <text x="49" y="149" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">4 cm</text>
        </svg>
      );

    case "ch10-b31-10-5-prompt":
      return (
        <svg
          viewBox="0 0 260 230"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Hình 10.16: Dụng cụ gồm hình nón cao 50 cm đặt trên hình trụ cao 100 cm, bán kính đáy 40 cm"
        >
          {/* Hình nón trên: đỉnh (155, 24), đáy tại y=76, rx=56, ry=18 */}
          <line x1="155" y1="24" x2="99" y2="76" stroke="#0f172a" strokeWidth="2" />
          <line x1="155" y1="24" x2="211" y2="76" stroke="#0f172a" strokeWidth="2" />
          <path d="M 99,76 A 56,18 0 0,0 211,76" fill="none" stroke="#0f172a" strokeWidth="1.9" />
          <path d="M 99,76 A 56,18 0 0,1 211,76" fill="none" stroke="#0f172a" strokeWidth="1.4" strokeDasharray="4 3" />
          {/* Hình trụ dưới: từ y=76 đến y=184 */}
          <line x1="99" y1="76" x2="99" y2="184" stroke="#0f172a" strokeWidth="2" />
          <line x1="211" y1="76" x2="211" y2="184" stroke="#0f172a" strokeWidth="2" />
          <path d="M 99,184 A 56,18 0 0,0 211,184" fill="none" stroke="#0f172a" strokeWidth="2" />
          <path d="M 99,184 A 56,18 0 0,1 211,184" fill="none" stroke="#0f172a" strokeWidth="1.4" strokeDasharray="4 3" />
          {/* Trục & bán kính */}
          <line x1="155" y1="24" x2="155" y2="184" stroke="#0f172a" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="155" y1="184" x2="211" y2="184" stroke="#004d95" strokeWidth="1.7" strokeDasharray="4 3" />
          <circle cx="155" cy="76" r="2.3" fill="#0f172a" />
          <circle cx="155" cy="184" r="2.3" fill="#0f172a" />

          {/* Thước đo bên trái: 50 cm và 100 cm */}
          <line x1="36" y1="24" x2="155" y2="24" stroke="#64748b" strokeWidth="1.2" />
          <line x1="36" y1="76" x2="99" y2="76" stroke="#64748b" strokeWidth="1.2" />
          <line x1="36" y1="184" x2="99" y2="184" stroke="#64748b" strokeWidth="1.2" />
          <line x1="46" y1="26" x2="46" y2="74" stroke="#004d95" strokeWidth="1.5" />
          <line x1="46" y1="78" x2="46" y2="182" stroke="#004d95" strokeWidth="1.5" />

          <text x="54" y="55" fontSize="12.5" fontWeight="700" fill="#004d95">50 cm</text>
          <text x="54" y="135" fontSize="12.5" fontWeight="700" fill="#004d95">100 cm</text>
          <text x="165" y="179" fontSize="12.5" fontWeight="700" fill="#004d95">40 cm</text>
        </svg>
      );

    case "ch10-b31-10-6-prompt":
      return (
        <svg
          viewBox="0 0 260 195"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Hình 10.17: Hình ABCD gồm hai tam giác vuông đối đỉnh quay quanh trục AD"
        >
          {/* A(110, 32), B(54, 32) [4cm=56px], O(110, 74) [3cm=42px], D(110, 158) [6cm=84px], C(222, 158) [8cm=112px] */}
          <line x1="54" y1="32" x2="110" y2="32" stroke="#0f172a" strokeWidth="2.1" />
          <line x1="110" y1="32" x2="110" y2="158" stroke="#0f172a" strokeWidth="2.1" />
          <line x1="110" y1="158" x2="222" y2="158" stroke="#0f172a" strokeWidth="2.1" />
          <line x1="54" y1="32" x2="222" y2="158" stroke="#0f172a" strokeWidth="2.1" />
          {/* Ký hiệu góc vuông tại A và D */}
          <polyline points="99,32 99,43 110,43" fill="none" stroke="#334155" strokeWidth="1.4" />
          <polyline points="110,147 121,147 121,158" fill="none" stroke="#334155" strokeWidth="1.4" />

          <text x="38" y="34" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">B</text>
          <text x="116" y="34" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">A</text>
          <text x="95" y="168" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">D</text>
          <text x="228" y="165" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">C</text>

          <text x="82" y="24" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="middle">4 cm</text>
          <text x="117" y="57" fontSize="12" fontWeight="700" fill="#004d95">3 cm</text>
          <text x="74" y="118" fontSize="12" fontWeight="700" fill="#004d95">6 cm</text>
          <text x="166" y="151" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="middle">8 cm</text>
        </svg>
      );

    case "ch10-b32-hinh-cau-theory":
      return (
        <svg
          viewBox="0 0 230 195"
          className="w-full max-w-[215px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa hình cầu tâm O, bán kính R, đường kính AB và đường tròn lớn"
        >
          {/* Hình cầu tâm O(115, 98), R = 72 */}
          <circle cx="115" cy="98" r="72" fill="#e0f2fe" fillOpacity="0.45" stroke="#004d95" strokeWidth="2.2" />
          {/* Đường tròn lớn (xích đạo) */}
          <path d="M 43,98 A 72,22 0 0,0 187,98" fill="none" stroke="#004d95" strokeWidth="1.9" />
          <path d="M 43,98 A 72,22 0 0,1 187,98" fill="none" stroke="#004d95" strokeWidth="1.4" strokeDasharray="4 3" />
          {/* Đường kính AB */}
          <line x1="115" y1="26" x2="115" y2="170" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
          {/* Bán kính OM = R */}
          <line x1="115" y1="98" x2="165.9" y2="47.1" stroke="#dc2626" strokeWidth="2.1" />
          <circle cx="115" cy="98" r="3" fill="#0f172a" />
          <circle cx="165.9" cy="47.1" r="2.8" fill="#dc2626" />

          <text x="110" y="19" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0f172a">A</text>
          <text x="110" y="186" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0f172a">B</text>
          <text x="122" y="109" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0f172a">O</text>
          <text x="171" y="45" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#dc2626">M</text>
          <text x="134" y="69" fontSize="13" fontStyle="italic" fontWeight="800" fill="#dc2626">R</text>
        </svg>
      );

    /* ---- LUYỆN TẬP CHUNG CHƯƠNG 10 (TRANG 106, 107) ---- */
    case "ch10-ltc-10-12-prompt":
      return (
        <svg
          viewBox="0 0 240 200"
          className="w-full max-w-[225px] h-auto mx-auto"
          role="img"
          aria-label="Hình 10.30: Vòng bi thép hình trụ rỗng cao 10 cm, bán kính ngoài 7 cm, bán kính trong 5 cm"
        >
          {/* Hình trụ ngoài: tâm trên (135, 52), tâm dưới (135, 162), rx=56, ry=15 */}
          <path d="M 79,52 L 79,162 A 56,15 0 0,0 191,162 L 191,52 Z" fill="#fdba74" fillOpacity="0.6" stroke="#0f172a" strokeWidth="1.9" />
          <ellipse cx="135" cy="52" rx="56" ry="15" fill="#fed7aa" stroke="#0f172a" strokeWidth="1.9" />
          {/* Lỗ trụ trong: rx=36, ry=9.5 */}
          <ellipse cx="135" cy="52" rx="36" ry="9.5" fill="#fef9c3" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="99" y1="52" x2="99" y2="162" stroke="#0f172a" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="171" y1="52" x2="171" y2="162" stroke="#0f172a" strokeWidth="1.3" strokeDasharray="4 3" />
          <path d="M 99,162 A 36,9.5 0 0,0 171,162" fill="none" stroke="#0f172a" strokeWidth="1.3" strokeDasharray="4 3" />
          {/* Trục giữa */}
          <line x1="135" y1="22" x2="135" y2="174" stroke="#0f172a" strokeWidth="1.3" strokeDasharray="5 3" />

          {/* Kích thước 7 cm (từ mép trái đến trục) và 5 cm (từ trục đến mép trong phải) */}
          <line x1="79" y1="22" x2="79" y2="52" stroke="#64748b" strokeWidth="1.1" />
          <line x1="171" y1="30" x2="171" y2="52" stroke="#64748b" strokeWidth="1.1" />
          <line x1="79" y1="28" x2="135" y2="28" stroke="#004d95" strokeWidth="1.5" />
          <line x1="135" y1="38" x2="171" y2="38" stroke="#004d95" strokeWidth="1.5" />
          <text x="107" y="22" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="middle">7 cm</text>
          <text x="176" y="34" fontSize="12" fontWeight="700" fill="#004d95">5 cm</text>

          {/* Chiều cao 10 cm bên trái */}
          <line x1="48" y1="52" x2="79" y2="52" stroke="#64748b" strokeWidth="1.1" />
          <line x1="48" y1="162" x2="79" y2="162" stroke="#64748b" strokeWidth="1.1" />
          <line x1="56" y1="52" x2="56" y2="162" stroke="#004d95" strokeWidth="1.5" />
          <text x="48" y="112" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="end">10 cm</text>
        </svg>
      );

    case "ch10-ltc-10-13-prompt":
      return (
        <svg
          viewBox="0 0 280 195"
          className="w-full max-w-[265px] h-auto mx-auto"
          role="img"
          aria-label="Hình 10.31: Chiếc mũ chú hề có chóp nón đường sinh 30 cm, vành rộng 10 cm, đường kính ngoài 35 cm"
        >
          {/* Vành mũ elip lớn tâm (140, 142), rx=104, ry=24 */}
          <ellipse cx="140" cy="142" rx="104" ry="24" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.9" />
          {/* Chóp nón: đỉnh (140, 22), đáy rx=44, ry=11 */}
          <polygon points="140,22 96,142 184,142" fill="#e0f2fe" stroke="#0f172a" strokeWidth="1.9" />
          <path d="M 96,142 A 44,11 0 0,0 184,142" fill="#bae6fd" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M 96,142 A 44,11 0 0,1 184,142" fill="none" stroke="#0f172a" strokeWidth="1.2" strokeDasharray="4 3" />

          {/* Kích thước đường sinh 30 cm */}
          <line x1="147" y1="20" x2="191" y2="138" stroke="#004d95" strokeWidth="1.4" />
          <text x="179" y="76" fontSize="12" fontWeight="700" fill="#004d95" transform="rotate(69.5 179 76)">30 cm</text>

          {/* Bề rộng vành 10 cm */}
          <line x1="36" y1="142" x2="96" y2="142" stroke="#004d95" strokeWidth="1.6" />
          <text x="66" y="156" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">10 cm</text>

          {/* Đường kính ngoài 35 cm */}
          <line x1="36" y1="178" x2="244" y2="178" stroke="#004d95" strokeWidth="1.5" />
          <text x="140" y="191" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="middle">35 cm</text>
        </svg>
      );

    case "ch10-ltc-10-15-prompt":
      return (
        <svg
          viewBox="0 0 320 140"
          className="w-full max-w-[305px] h-auto mx-auto"
          role="img"
          aria-label="Hình 10.32: Bồn chứa xăng gồm hình trụ dài 3,6 m, đường kính 1,8 m và hai nửa hình cầu ở hai đầu"
        >
          {/* Thân trụ từ x=76 đến x=224 (148px), y=34 đến y=110 (76px = R=38) */}
          <line x1="76" y1="34" x2="224" y2="34" stroke="#0f172a" strokeWidth="2" />
          <line x1="76" y1="110" x2="224" y2="110" stroke="#0f172a" strokeWidth="2" />
          {/* Nửa hình cầu trái và phải */}
          <path d="M 76,34 A 38,38 0 0,0 76,110" fill="#f0f9ff" stroke="#0f172a" strokeWidth="2" />
          <path d="M 224,34 A 38,38 0 0,1 224,110" fill="#f0f9ff" stroke="#0f172a" strokeWidth="2" />
          {/* Đường nối mặt cắt hình trụ */}
          <ellipse cx="76" cy="72" rx="12" ry="38" fill="none" stroke="#0f172a" strokeWidth="1.4" />
          <path d="M 224,34 A 12,38 0 0,1 224,110" fill="none" stroke="#0f172a" strokeWidth="1.4" />
          <path d="M 224,34 A 12,38 0 0,0 224,110" fill="none" stroke="#0f172a" strokeWidth="1.3" strokeDasharray="4 3" />

          {/* Kích thước 3,6 m và 1,8 m */}
          <line x1="76" y1="22" x2="224" y2="22" stroke="#004d95" strokeWidth="1.5" />
          <text x="150" y="16" fontSize="12.5" fontWeight="700" fill="#004d95" textAnchor="middle">3,6 m</text>
          <line x1="274" y1="34" x2="274" y2="110" stroke="#004d95" strokeWidth="1.5" />
          <line x1="224" y1="34" x2="280" y2="34" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="224" y1="110" x2="280" y2="110" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
          <text x="280" y="76" fontSize="12.5" fontWeight="700" fill="#004d95">1,8 m</text>
        </svg>
      );

    case "ch10-ltc-10-16-prompt":
      return (
        <svg
          viewBox="0 0 360 145"
          className="w-full max-w-[345px] h-auto mx-auto"
          role="img"
          aria-label="Hình 10.33: Sơ đồ 2 cách gò tấm tôn hình chữ nhật thành 1 thùng hoặc 2 thùng hình trụ"
        >
          {/* Cách 1 */}
          <text x="12" y="38" fontSize="12.5" fontStyle="italic" fontWeight="700" fill="#0f172a">Cách 1:</text>
          <rect x="74" y="14" width="136" height="38" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="218" y1="33" x2="244" y2="33" stroke="#0f172a" strokeWidth="1.6" />
          <polygon points="248,33 240,29 240,37" fill="#0f172a" />
          {/* 1 thùng trụ lớn */}
          <ellipse cx="294" cy="18" rx="34" ry="8" fill="#e0f2fe" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="260" y1="18" x2="260" y2="54" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="328" y1="18" x2="328" y2="54" stroke="#0f172a" strokeWidth="1.6" />
          <path d="M 260,54 A 34,8 0 0,0 328,54" fill="none" stroke="#0f172a" strokeWidth="1.6" />

          {/* Cách 2 */}
          <text x="12" y="108" fontSize="12.5" fontStyle="italic" fontWeight="700" fill="#0f172a">Cách 2:</text>
          <rect x="74" y="84" width="136" height="38" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="142" y1="78" x2="142" y2="128" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="218" y1="103" x2="244" y2="103" stroke="#0f172a" strokeWidth="1.6" />
          <polygon points="248,103 240,99 240,107" fill="#0f172a" />
          {/* 2 thùng trụ nhỏ */}
          {[274, 322].map((cx) => (
            <g key={cx}>
              <ellipse cx={cx} cy="88" rx="19" ry="6.5" fill="#e0f2fe" stroke="#0f172a" strokeWidth="1.6" />
              <line x1={cx - 19} y1="88" x2={cx - 19} y2="124" stroke="#0f172a" strokeWidth="1.6" />
              <line x1={cx + 19} y1="88" x2={cx + 19} y2="124" stroke="#0f172a" strokeWidth="1.6" />
              <path d={`M ${cx - 19},124 A 19,6.5 0 0,0 ${cx + 19},124`} fill="none" stroke="#0f172a" strokeWidth="1.6" />
            </g>
          ))}
        </svg>
      );

    /* ---- BÀI TẬP CUỐI CHƯƠNG 10 ---- */
    case "ch10-c10-10-23-prompt":
      return (
        <svg
          viewBox="0 0 240 195"
          className="w-full max-w-[225px] h-auto mx-auto"
          role="img"
          aria-label="Hình 10.34: Hình nón đỉnh S, tâm đáy O, bán kính OB = 9 cm, đường sinh SB = 15 cm"
        >
          <line x1="120" y1="24" x2="50" y2="148" stroke="#0f172a" strokeWidth="2.1" />
          <line x1="120" y1="24" x2="190" y2="148" stroke="#0f172a" strokeWidth="2.1" />
          <path d="M 50,148 A 70,21 0 0,0 190,148" fill="none" stroke="#0f172a" strokeWidth="2.1" />
          <path d="M 50,148 A 70,21 0 0,1 190,148" fill="none" stroke="#0f172a" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="120" y1="24" x2="120" y2="148" stroke="#0f172a" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="50" y1="148" x2="190" y2="148" stroke="#0f172a" strokeWidth="1.5" strokeDasharray="4 3" />
          <polyline points="108,148 108,136 120,136" fill="none" stroke="#0f172a" strokeWidth="1.4" />

          <circle cx="120" cy="148" r="2.4" fill="#0f172a" />
          <text x="116" y="17" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">S</text>
          <text x="36" y="156" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">A</text>
          <text x="196" y="156" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">B</text>
          <text x="115" y="166" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">O</text>
          <text x="163" y="84" fontSize="12.5" fontWeight="700" fill="#004d95" transform="rotate(60.5 163 84)">15 cm</text>
          <text x="139" y="142" fontSize="12.5" fontWeight="700" fill="#004d95">9 cm</text>
        </svg>
      );

    case "ch10-c10-10-26-prompt":
      return (
        <svg
          viewBox="0 0 420 205"
          className="w-full max-w-[410px] h-auto mx-auto"
          role="img"
          aria-label="Hình 10.37: Ba hình khối ghép a, b, c từ nửa hình cầu, hình trụ và hình nón"
        >
          {/* a) Nửa hình cầu + hình trụ (đường kính 8 cm, cao 6 cm) */}
          <path d="M 32,76 A 38,38 0 0,1 108,76" fill="#e0f2fe" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M 32,76 A 38,10 0 0,0 108,76" fill="none" stroke="#0f172a" strokeWidth="1.7" />
          <path d="M 32,76 A 38,10 0 0,1 108,76" fill="none" stroke="#0f172a" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="32" y1="76" x2="32" y2="140" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="108" y1="76" x2="108" y2="140" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M 32,140 A 38,10 0 0,0 108,140" fill="none" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M 32,140 A 38,10 0 0,1 108,140" fill="none" stroke="#0f172a" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="118" y1="76" x2="118" y2="140" stroke="#004d95" strokeWidth="1.4" />
          <text x="122" y="112" fontSize="11" fontWeight="700" fill="#004d95">6 cm</text>
          <line x1="32" y1="160" x2="108" y2="160" stroke="#004d95" strokeWidth="1.4" />
          <text x="70" y="174" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="middle">8 cm</text>
          <text x="70" y="194" fontSize="12.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">a)</text>

          {/* b) Nửa hình cầu + hình nón (bán kính 4 cm, cao 10 cm) */}
          <path d="M 168,78 A 38,38 0 0,1 244,78" fill="#e0f2fe" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M 168,78 A 38,10 0 0,0 244,78" fill="none" stroke="#0f172a" strokeWidth="1.7" />
          <path d="M 168,78 A 38,10 0 0,1 244,78" fill="none" stroke="#0f172a" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="168" y1="78" x2="206" y2="170" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="244" y1="78" x2="206" y2="170" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="206" y1="78" x2="244" y2="78" stroke="#004d95" strokeWidth="1.4" strokeDasharray="3 3" />
          <line x1="206" y1="78" x2="206" y2="170" stroke="#004d95" strokeWidth="1.4" strokeDasharray="3 3" />
          <text x="210" y="73" fontSize="10.5" fontWeight="700" fill="#004d95">4 cm</text>
          <text x="200" y="128" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="end">10 cm</text>
          <text x="206" y="194" fontSize="12.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">b)</text>

          {/* c) Nửa hình cầu (R=1 cm) + trụ (5 cm) + nón (5 cm) */}
          <path d="M 326,56 A 32,26 0 0,1 390,56" fill="#e0f2fe" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M 326,56 A 32,8 0 0,0 390,56" fill="none" stroke="#0f172a" strokeWidth="1.6" />
          <path d="M 326,56 A 32,8 0 0,1 390,56" fill="none" stroke="#0f172a" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="326" y1="56" x2="326" y2="112" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="390" y1="56" x2="390" y2="112" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M 326,112 A 32,8 0 0,0 390,112" fill="none" stroke="#0f172a" strokeWidth="1.6" />
          <path d="M 326,112 A 32,8 0 0,1 390,112" fill="none" stroke="#0f172a" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="326" y1="112" x2="358" y2="170" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="390" y1="112" x2="358" y2="170" stroke="#0f172a" strokeWidth="1.8" />

          <line x1="312" y1="30" x2="312" y2="56" stroke="#004d95" strokeWidth="1.4" />
          <line x1="312" y1="58" x2="312" y2="112" stroke="#004d95" strokeWidth="1.4" />
          <line x1="312" y1="114" x2="312" y2="170" stroke="#004d95" strokeWidth="1.4" />
          <text x="307" y="47" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="end">1 cm</text>
          <text x="307" y="88" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="end">5 cm</text>
          <text x="307" y="146" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="end">5 cm</text>
          <text x="358" y="194" fontSize="12.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">c)</text>
        </svg>
      );

    case "ch10-c10-10-27-prompt":
      return (
        <svg
          viewBox="0 0 240 215"
          className="w-full max-w-[225px] h-auto mx-auto"
          role="img"
          aria-label="Hình 10.38: Hình lập phương ABCD.A'B'C'D' cạnh a chứa hình nón đỉnh O tâm ABCD và đáy nội tiếp A'B'C'D'"
        >
          {/* Hình lập phương: A(42,64), B(142,64), C(186,28), D(86,28); A'(42,174), B'(142,174), C'(186,138), D'(86,138) */}
          <polygon points="42,64 142,64 186,28 86,28" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="42" y1="64" x2="42" y2="174" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="142" y1="64" x2="142" y2="174" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="186" y1="28" x2="186" y2="138" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="42" y1="174" x2="142" y2="174" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="142" y1="174" x2="186" y2="138" stroke="#0f172a" strokeWidth="1.8" />
          {/* Cạnh khuất */}
          <line x1="86" y1="28" x2="86" y2="138" stroke="#64748b" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="42" y1="174" x2="86" y2="138" stroke="#64748b" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="86" y1="138" x2="186" y2="138" stroke="#64748b" strokeWidth="1.3" strokeDasharray="4 3" />
          {/* Đường chéo mặt trên giao tại O(114, 46) */}
          <line x1="42" y1="64" x2="186" y2="28" stroke="#0f172a" strokeWidth="1.2" />
          <line x1="142" y1="64" x2="86" y2="28" stroke="#0f172a" strokeWidth="1.2" />
          {/* Hình nón bên trong: đỉnh O(114,46), tâm đáy O'(114,156), elip nội tiếp đáy */}
          <ellipse cx="114" cy="156" rx="50" ry="18" fill="#dbeafe" fillOpacity="0.45" stroke="#004d95" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="114" y1="46" x2="64" y2="156" stroke="#004d95" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="114" y1="46" x2="164" y2="156" stroke="#004d95" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="114" y1="46" x2="114" y2="156" stroke="#dc2626" strokeWidth="1.4" strokeDasharray="4 3" />
          <circle cx="114" cy="46" r="2.6" fill="#004d95" />

          <text x="27" y="68" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#004d95">A</text>
          <text x="147" y="72" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#004d95">B</text>
          <text x="191" y="30" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#004d95">C</text>
          <text x="72" y="26" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#004d95">D</text>
          <text x="110" y="39" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#004d95">O</text>
          <text x="25" y="185" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#004d95">A&apos;</text>
          <text x="145" y="188" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#004d95">B&apos;</text>
          <text x="191" y="144" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#004d95">C&apos;</text>
          <text x="89" y="133" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#004d95">D&apos;</text>
          <text x="29" y="124" fontSize="12.5" fontStyle="italic" fontWeight="700" fill="#0f172a">a</text>
          <text x="134" y="21" fontSize="12.5" fontStyle="italic" fontWeight="700" fill="#0f172a">a</text>
        </svg>
      );

    case "ch10-c10-10-29-prompt":
      return (
        <svg
          viewBox="0 0 180 185"
          className="w-full max-w-[165px] h-auto mx-auto"
          role="img"
          aria-label="Hình 10.39: Chiếc kem ốc quế gồm nửa hình cầu ở trên và hình nón ở dưới"
        >
          {/* Nửa hình cầu tâm (90, 68), R = 42 */}
          <path d="M 48,68 A 42,42 0 0,1 132,68" fill="#fef3c7" stroke="#0f172a" strokeWidth="1.9" />
          <path d="M 48,68 A 42,11 0 0,0 132,68" fill="none" stroke="#0f172a" strokeWidth="1.8" />
          <path d="M 48,68 A 42,11 0 0,1 132,68" fill="none" stroke="#0f172a" strokeWidth="1.3" strokeDasharray="4 3" />
          {/* Phần nón phía dưới cao 2R = 84px => đỉnh (90, 152) */}
          <line x1="48" y1="68" x2="90" y2="162" stroke="#0f172a" strokeWidth="1.9" />
          <line x1="132" y1="68" x2="90" y2="162" stroke="#0f172a" strokeWidth="1.9" />
        </svg>
      );

    /* =====================================================================
       TOÁN 12 KNTT — CHƯƠNG 1: ỨNG DỤNG ĐẠO HÀM KHẢO SÁT HÀM SỐ
    ===================================================================== */
    case "t12-c1-b1-theory":
      return (
        <svg
          viewBox="0 0 280 185"
          className="w-full max-w-[265px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa đồ thị hàm số có khoảng đồng biến, nghịch biến, điểm cực đại và điểm cực tiểu"
        >
          {/* Hệ trục Oxy */}
          <line x1="18" y1="128" x2="262" y2="128" stroke="#334155" strokeWidth="1.5" />
          <polygon points="265,128 258,124 258,132" fill="#334155" />
          <line x1="58" y1="168" x2="58" y2="18" stroke="#334155" strokeWidth="1.5" />
          <polygon points="58,15 54,22 62,22" fill="#334155" />
          <text x="256" y="143" fontSize="12" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="45" y="25" fontSize="12" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="45" y="141" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">O</text>

          {/* Đường cong bậc 3: cực đại (118, 48), cực tiểu (196, 110) */}
          <path
            d="M 48,162 C 74,116 94,48 118,48 C 144,48 170,110 196,110 C 218,110 236,68 252,24"
            fill="none"
            stroke="#004d95"
            strokeWidth="2.4"
          />
          {/* Đường gióng cực đại & cực tiểu */}
          <line x1="118" y1="48" x2="118" y2="128" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="58" y1="48" x2="118" y2="48" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="196" y1="110" x2="196" y2="128" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="58" y1="110" x2="196" y2="110" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />

          <circle cx="118" cy="48" r="3.8" fill="#dc2626" />
          <circle cx="196" cy="110" r="3.8" fill="#059669" />

          <text x="118" y="37" fontSize="11.5" fontWeight="800" fill="#dc2626" textAnchor="middle">Cực đại</text>
          <text x="196" y="102" fontSize="11.5" fontWeight="800" fill="#059669" textAnchor="middle">Cực tiểu</text>
          <text x="118" y="143" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">x₁</text>
          <text x="196" y="143" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">x₂</text>
          <text x="48" y="52" fontSize="11" fontStyle="italic" fontWeight="700" fill="#dc2626" textAnchor="end">yCĐ</text>
          <text x="48" y="114" fontSize="11" fontStyle="italic" fontWeight="700" fill="#059669" textAnchor="end">yCT</text>
        </svg>
      );

    case "t12-c1-b1-1-1-prompt":
      return (
        <svg
          viewBox="0 0 430 190"
          className="w-full max-w-[420px] h-auto mx-auto"
          role="img"
          aria-label="Hình 1.11 và Hình 1.12: Đồ thị hàm số y = x^3 - 3/2 x^2 và y = căn bậc ba của (x^2 - 4)^2"
        >
          {/* Trái: Hình 1.11 - y = x^3 - 1.5 x^2; O(86, 114), scale x=42px/unit, y=38px/unit */}
          <line x1="16" y1="114" x2="190" y2="114" stroke="#334155" strokeWidth="1.4" />
          <polygon points="193,114 186,110.5 186,117.5" fill="#334155" />
          <line x1="86" y1="166" x2="86" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="86,13 82.5,20 89.5,20" fill="#334155" />
          <text x="186" y="127" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="74" y="22" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="75" y="126" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#334155">O</text>

          {/* Đường cong y = x^3 - 1.5x^2: (-0.7,-1.08), (0,0), (1,-0.5), (1.5,0), (2,2) */}
          <path
            d="M 56,162 C 66,130 76,114 86,114 C 98,114 114,133 128,133 C 142,133 149,114 149,114 C 158,92 166,64 173,26"
            fill="none"
            stroke="#d97706"
            strokeWidth="2.1"
          />
          <line x1="128" y1="114" x2="128" y2="133" stroke="#0284c7" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="86" y1="133" x2="128" y2="133" stroke="#0284c7" strokeWidth="1.1" strokeDasharray="3 3" />
          <circle cx="128" cy="133" r="2.6" fill="#0284c7" />
          <text x="128" y="109" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="middle">1</text>
          <text x="150" y="128" fontSize="10" fontWeight="700" fill="#004d95" textAnchor="middle">3/2</text>
          <text x="170" y="109" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="middle">2</text>
          <text x="78" y="137" fontSize="9.5" fontWeight="700" fill="#004d95" textAnchor="end">-1/2</text>
          <text x="78" y="79" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="end">1</text>
          <text x="100" y="182" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#b45309" textAnchor="middle">Hình 1.11</text>

          {/* Phải: Hình 1.12 - y = cbrt((x^2 - 4)^2); O(315, 136), scale x=30px/unit, y=34px/unit */}
          <line x1="215" y1="136" x2="416" y2="136" stroke="#334155" strokeWidth="1.4" />
          <polygon points="419,136 412,132.5 412,139.5" fill="#334155" />
          <line x1="315" y1="168" x2="315" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="315,13 311.5,20 318.5,20" fill="#334155" />
          <text x="412" y="149" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="303" y="22" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="304" y="148" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#334155">O</text>

          {/* 3 nhánh chạm Ox tại x = -2 (255,136) và x = 2 (375,136), đỉnh tại (315, 50) */}
          <path d="M 222,28 C 234,62 246,104 255,136" fill="none" stroke="#d97706" strokeWidth="2.1" />
          <path d="M 255,136 C 266,76 288,50 315,50 C 342,50 364,76 375,136" fill="none" stroke="#d97706" strokeWidth="2.1" />
          <path d="M 375,136 C 384,104 396,62 408,28" fill="none" stroke="#d97706" strokeWidth="2.1" />

          <text x="255" y="149" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="middle">-2</text>
          <text x="285" y="149" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="middle">-1</text>
          <text x="345" y="149" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="middle">1</text>
          <text x="375" y="149" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="middle">2</text>
          <text x="306" y="105" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="end">1</text>
          <text x="306" y="71" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="end">2</text>
          <text x="315" y="182" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#b45309" textAnchor="middle">Hình 1.12</text>
        </svg>
      );

    case "t12-c1-b1-1-6-prompt":
      return (
        <svg
          viewBox="0 0 360 185"
          className="w-full max-w-[350px] h-auto mx-auto"
          role="img"
          aria-label="Hình 1.13: Đồ thị hàm số đạo hàm y = f'(x) cắt trục hoành tại x = 2, x = 4, x = 6"
        >
          {/* O(52, 98), scale x = 36px/unit => 1(88), 2(124), 3(160), 4(196), 5(232), 6(268) */}
          <line x1="20" y1="98" x2="342" y2="98" stroke="#334155" strokeWidth="1.5" />
          <polygon points="345,98 338,94.5 338,101.5" fill="#334155" />
          <line x1="52" y1="168" x2="52" y2="16" stroke="#334155" strokeWidth="1.5" />
          <polygon points="52,13 48.5,20 55.5,20" fill="#334155" />
          <text x="338" y="112" fontSize="12" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="40" y="23" fontSize="12" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="41" y="112" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">O</text>

          {/* Vạch chia 1..6 */}
          {[1, 2, 3, 4, 5, 6].map((k) => {
            const x = 52 + k * 36;
            return (
              <g key={k}>
                <line x1={x} y1="94" x2={x} y2="102" stroke="#334155" strokeWidth="1.3" />
                <text x={x} y="114" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">{k}</text>
              </g>
            );
          })}

          {/* Đồ thị y = f'(x): âm trên (0;2), dương trên (2;4), âm trên (4;6), dương trên (6;+∞) */}
          <path
            d="M 52,98 C 66,136 78,154 88,154 C 102,154 114,122 124,98 C 136,70 148,46 160,46 C 174,46 186,74 196,98 C 208,128 220,156 232,156 C 246,156 258,126 268,98 C 280,68 292,48 304,56 C 314,62 322,56 334,24"
            fill="none"
            stroke="#d97706"
            strokeWidth="2.3"
          />
          <text x="158" y="34" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0284c7" textAnchor="middle">y = f&apos;(x)</text>
        </svg>
      );

    case "t12-c1-b2-theory":
      return (
        <svg
          viewBox="0 0 280 185"
          className="w-full max-w-[265px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa giá trị lớn nhất M và giá trị nhỏ nhất m của hàm số liên tục trên đoạn [a; b]"
        >
          <line x1="18" y1="150" x2="262" y2="150" stroke="#334155" strokeWidth="1.5" />
          <polygon points="265,150 258,146.5 258,153.5" fill="#334155" />
          <line x1="48" y1="170" x2="48" y2="16" stroke="#334155" strokeWidth="1.5" />
          <polygon points="48,13 44.5,20 51.5,20" fill="#334155" />
          <text x="256" y="164" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="36" y="23" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="36" y="163" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">O</text>

          {/* Đường cong trên [a; b]: a=80 (y=112), cực đại (140, 38) -> M, cực tiểu (200, 128) -> m, b=236 (y=68) */}
          <path
            d="M 80,112 C 102,88 118,38 140,38 C 164,38 178,128 200,128 C 216,128 226,96 236,68"
            fill="none"
            stroke="#004d95"
            strokeWidth="2.4"
          />
          {/* Gióng a, b, M, m */}
          <line x1="80" y1="112" x2="80" y2="150" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="236" y1="68" x2="236" y2="150" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="48" y1="38" x2="140" y2="38" stroke="#dc2626" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="48" y1="128" x2="200" y2="128" stroke="#059669" strokeWidth="1.2" strokeDasharray="4 3" />

          <circle cx="80" cy="112" r="3" fill="#004d95" />
          <circle cx="236" cy="68" r="3" fill="#004d95" />
          <circle cx="140" cy="38" r="3.8" fill="#dc2626" />
          <circle cx="200" cy="128" r="3.8" fill="#059669" />

          <text x="80" y="165" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">a</text>
          <text x="236" y="165" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">b</text>
          <text x="38" y="42" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626" textAnchor="end">M</text>
          <text x="38" y="132" fontSize="12" fontStyle="italic" fontWeight="800" fill="#059669" textAnchor="end">m</text>
          <text x="140" y="28" fontSize="11" fontWeight="800" fill="#dc2626" textAnchor="middle">GTLN = M</text>
          <text x="200" y="143" fontSize="11" fontWeight="800" fill="#059669" textAnchor="middle">GTNN = m</text>
        </svg>
      );

    case "t12-c1-b2-1-14-prompt":
      return (
        <svg
          viewBox="0 0 240 165"
          className="w-full max-w-[225px] h-auto mx-auto"
          role="img"
          aria-label="Hình 1.17: Chiếc hộp hình hộp chữ nhật không nắp đáy vuông cạnh x và chiều cao h"
        >
          {/* Hộp chữ nhật không nắp 3D */}
          <polygon points="34,58 76,22 204,22 162,58" fill="#bae6fd" fillOpacity="0.65" stroke="#0f172a" strokeWidth="1.7" />
          <polygon points="34,58 162,58 162,132 34,132" fill="#e0f2fe" fillOpacity="0.8" stroke="#0f172a" strokeWidth="1.7" />
          <polygon points="162,58 204,22 204,96 162,132" fill="#7dd3fc" fillOpacity="0.55" stroke="#0f172a" strokeWidth="1.7" />
          {/* Cạnh đáy khuất bên trong hộp */}
          <line x1="76" y1="22" x2="76" y2="96" stroke="#334155" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="34" y1="132" x2="76" y2="96" stroke="#334155" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="76" y1="96" x2="204" y2="96" stroke="#334155" strokeWidth="1.3" strokeDasharray="4 3" />

          <text x="98" y="150" fontSize="13.5" fontStyle="italic" fontWeight="800" fill="#004d95" textAnchor="middle">x</text>
          <text x="192" y="122" fontSize="13.5" fontStyle="italic" fontWeight="800" fill="#004d95">x</text>
          <text x="212" y="64" fontSize="13.5" fontStyle="italic" fontWeight="800" fill="#004d95">h</text>
        </svg>
      );

    case "t12-c1-b3-theory":
      return (
        <svg
          viewBox="0 0 280 185"
          className="w-full max-w-[265px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa đường tiệm cận đứng x = x0 và đường tiệm cận ngang y = y0 của đồ thị hàm số"
        >
          <line x1="16" y1="115" x2="264" y2="115" stroke="#334155" strokeWidth="1.4" />
          <polygon points="267,115 260,111.5 260,118.5" fill="#334155" />
          <line x1="86" y1="172" x2="86" y2="14" stroke="#334155" strokeWidth="1.4" />
          <polygon points="86,11 82.5,18 89.5,18" fill="#334155" />
          <text x="258" y="129" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="74" y="21" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="74" y="128" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">O</text>

          {/* Tiệm cận đứng x = x0 (x=148) và Tiệm cận ngang y = y0 (y=72) */}
          <line x1="148" y1="14" x2="148" y2="172" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="5 3" />
          <line x1="16" y1="72" x2="264" y2="72" stroke="#059669" strokeWidth="1.6" strokeDasharray="5 3" />

          {/* Hai nhánh hypebol */}
          <path d="M 22,78 C 96,82 134,94 142,168" fill="none" stroke="#004d95" strokeWidth="2.2" />
          <path d="M 154,18 C 162,54 196,65 260,67" fill="none" stroke="#004d95" strokeWidth="2.2" />

          <text x="154" y="164" fontSize="11" fontWeight="800" fill="#dc2626">TCĐ: x = x₀</text>
          <text x="206" y="59" fontSize="11" fontWeight="800" fill="#059669">TCN: y = y₀</text>
        </svg>
      );

    case "t12-c1-b3-1-16-prompt":
      return (
        <svg
          viewBox="0 0 320 205"
          className="w-full max-w-[305px] h-auto mx-auto"
          role="img"
          aria-label="Hình 1.26: Đồ thị hàm số y = 2x^2/(x^2 - 1) có tiệm cận ngang y = 2 và hai tiệm cận đứng x = -1, x = 1"
        >
          {/* O(160, 126), scale x=34px/unit, y=28px/unit => x=-1(126), x=1(194), y=2(70) */}
          <line x1="20" y1="126" x2="300" y2="126" stroke="#334155" strokeWidth="1.4" />
          <polygon points="303,126 296,122.5 296,129.5" fill="#334155" />
          <line x1="160" y1="194" x2="160" y2="14" stroke="#334155" strokeWidth="1.4" />
          <polygon points="160,11 156.5,18 163.5,18" fill="#334155" />
          <text x="296" y="139" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="148" y="21" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="148" y="122" fontSize="11" fontStyle="italic" fontWeight="700" fill="#004d95">O</text>

          {/* 3 đường tiệm cận */}
          <line x1="20" y1="70" x2="300" y2="70" stroke="#0284c7" strokeWidth="1.6" />
          <line x1="126" y1="14" x2="126" y2="194" stroke="#0284c7" strokeWidth="1.6" />
          <line x1="194" y1="14" x2="194" y2="194" stroke="#0284c7" strokeWidth="1.6" />

          {/* 3 nhánh đồ thị y = 2x^2/(x^2 - 1) */}
          <path d="M 24,67 C 82,64 110,58 119,16" fill="none" stroke="#d97706" strokeWidth="2.2" />
          <path d="M 201,16 C 210,58 238,64 296,67" fill="none" stroke="#d97706" strokeWidth="2.2" />
          <path d="M 133,192 C 141,148 150,126 160,126 C 170,126 179,148 187,192" fill="none" stroke="#d97706" strokeWidth="2.2" />

          <text x="28" y="84" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">y = 2</text>
          <text x="86" y="186" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">x = -1</text>
          <text x="200" y="186" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">x = 1</text>
          <text x="153" y="65" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="end">2</text>
          <text x="153" y="102" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="end">1</text>
          <text x="119" y="139" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="end">-1</text>
          <text x="199" y="139" fontSize="11" fontWeight="700" fill="#004d95">1</text>
        </svg>
      );

    case "t12-c1-b4-theory":
      return (
        <svg
          viewBox="0 0 360 165"
          className="w-full max-w-[350px] h-auto mx-auto"
          role="img"
          aria-label="Ba dạng đồ thị khảo sát cơ bản: bậc ba, phân thức bậc nhất trên bậc nhất, phân thức bậc hai trên bậc nhất"
        >
          {/* 1. Bậc ba */}
          <line x1="12" y1="86" x2="108" y2="86" stroke="#64748b" strokeWidth="1.2" />
          <line x1="60" y1="138" x2="60" y2="18" stroke="#64748b" strokeWidth="1.2" />
          <path d="M 22,126 C 34,54 46,44 54,56 C 64,70 72,112 82,112 C 92,112 98,66 104,26" fill="none" stroke="#004d95" strokeWidth="2.1" />
          <text x="60" y="154" fontSize="11" fontWeight="800" fill="#0f172a" textAnchor="middle">Hàm bậc ba</text>

          {/* 2. Bậc nhất / bậc nhất */}
          <line x1="132" y1="86" x2="228" y2="86" stroke="#64748b" strokeWidth="1.2" />
          <line x1="180" y1="138" x2="180" y2="18" stroke="#64748b" strokeWidth="1.2" />
          <line x1="194" y1="18" x2="194" y2="138" stroke="#dc2626" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="132" y1="68" x2="228" y2="68" stroke="#059669" strokeWidth="1.2" strokeDasharray="3 3" />
          <path d="M 136,72 C 170,74 184,84 190,134" fill="none" stroke="#004d95" strokeWidth="2.1" />
          <path d="M 198,22 C 202,52 210,62 224,64" fill="none" stroke="#004d95" strokeWidth="2.1" />
          <text x="180" y="154" fontSize="11" fontWeight="800" fill="#0f172a" textAnchor="middle">Phân thức (1/1)</text>

          {/* 3. Bậc hai / bậc nhất có tiệm cận xiên */}
          <line x1="252" y1="86" x2="348" y2="86" stroke="#64748b" strokeWidth="1.2" />
          <line x1="300" y1="138" x2="300" y2="18" stroke="#64748b" strokeWidth="1.2" />
          <line x1="306" y1="18" x2="306" y2="138" stroke="#dc2626" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="256" y1="126" x2="344" y2="30" stroke="#059669" strokeWidth="1.2" strokeDasharray="4 3" />
          <path d="M 260,126 C 280,104 294,104 301,134" fill="none" stroke="#004d95" strokeWidth="2.1" />
          <path d="M 311,22 C 316,54 326,56 344,34" fill="none" stroke="#004d95" strokeWidth="2.1" />
          <text x="300" y="154" fontSize="11" fontWeight="800" fill="#0f172a" textAnchor="middle">Phân thức (2/1)</text>
        </svg>
      );

    case "t12-c1-b4-1-25-prompt":
      return (
        <svg
          viewBox="0 0 260 130"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Hình 1.33: Mạch điện gồm điện trở 8 ôm mắc song song với biến trở x"
        >
          {/* Hai nhánh song song */}
          <line x1="20" y1="65" x2="54" y2="65" stroke="#dc2626" strokeWidth="2" />
          <line x1="206" y1="65" x2="240" y2="65" stroke="#dc2626" strokeWidth="2" />
          <line x1="54" y1="34" x2="54" y2="96" stroke="#dc2626" strokeWidth="2" />
          <line x1="206" y1="34" x2="206" y2="96" stroke="#dc2626" strokeWidth="2" />
          {/* Nhánh trên: điện trở 8 Ω */}
          <line x1="54" y1="34" x2="90" y2="34" stroke="#dc2626" strokeWidth="2" />
          <polyline
            points="90,34 96,24 106,44 116,24 126,44 136,24 146,44 156,24 166,34"
            fill="none"
            stroke="#0f172a"
            strokeWidth="2"
          />
          <line x1="166" y1="34" x2="206" y2="34" stroke="#dc2626" strokeWidth="2" />
          <text x="128" y="18" fontSize="13" fontWeight="800" fill="#059669" textAnchor="middle">8 Ω</text>

          {/* Nhánh dưới: biến trở x */}
          <line x1="54" y1="96" x2="90" y2="96" stroke="#dc2626" strokeWidth="2" />
          <polyline
            points="90,96 96,86 106,106 116,86 126,106 136,86 146,106 156,86 166,96"
            fill="none"
            stroke="#0f172a"
            strokeWidth="2"
          />
          <line x1="166" y1="96" x2="206" y2="96" stroke="#dc2626" strokeWidth="2" />
          {/* Con chạy biến trở */}
          <line x1="128" y1="120" x2="128" y2="108" stroke="#0f172a" strokeWidth="1.8" />
          <polygon points="128,104 124,111 132,111" fill="#0f172a" />
          <text x="128" y="79" fontSize="13.5" fontStyle="italic" fontWeight="800" fill="#0284c7" textAnchor="middle">x</text>
        </svg>
      );

    case "t12-c1-b4-1-25-sol":
      return (
        <svg
          viewBox="0 0 280 175"
          className="w-full max-w-[265px] h-auto mx-auto"
          role="img"
          aria-label="Đồ thị hàm điện trở tương đương R(x) = 8x/(x + 8) với x > 0 tăng dần và tiệm cận ngang y = 8"
        >
          <line x1="24" y1="146" x2="262" y2="146" stroke="#334155" strokeWidth="1.4" />
          <polygon points="265,146 258,142.5 258,149.5" fill="#334155" />
          <line x1="48" y1="164" x2="48" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="48,13 44.5,20 51.5,20" fill="#334155" />
          <text x="258" y="160" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="36" y="23" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">R</text>
          <text x="37" y="159" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">O</text>

          {/* Tiệm cận ngang R = 8 (y = 46) */}
          <line x1="48" y1="46" x2="256" y2="46" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="5 3" />
          <text x="41" y="50" fontSize="11.5" fontWeight="800" fill="#dc2626" textAnchor="end">8</text>
          <text x="206" y="38" fontSize="11" fontWeight="700" fill="#dc2626">TCN: R = 8</text>

          {/* Đường cong R(x) = 8x/(x+8): (0,0)->(48,146), (8,4)->(108,96), (24,6)->(228,71) */}
          <path d="M 48,146 C 68,118 86,105 108,96 C 146,80 192,70 252,61" fill="none" stroke="#004d95" strokeWidth="2.3" />
          <line x1="108" y1="96" x2="108" y2="146" stroke="#64748b" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="48" y1="96" x2="108" y2="96" stroke="#64748b" strokeWidth="1.1" strokeDasharray="3 3" />
          <circle cx="108" cy="96" r="2.8" fill="#004d95" />
          <text x="108" y="160" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="middle">8</text>
          <text x="41" y="100" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="end">4</text>
        </svg>
      );

    case "t12-c1-b5-theory":
      return (
        <svg
          viewBox="0 0 280 175"
          className="w-full max-w-[265px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa ứng dụng đạo hàm tìm điểm cực đại tối ưu trong bài toán thực tiễn"
        >
          <line x1="22" y1="146" x2="262" y2="146" stroke="#334155" strokeWidth="1.4" />
          <polygon points="265,146 258,142.5 258,149.5" fill="#334155" />
          <line x1="50" y1="164" x2="50" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="50,13 46.5,20 53.5,20" fill="#334155" />
          <text x="256" y="160" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="34" y="23" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">P(x)</text>

          {/* Đường cong lợi nhuận tối ưu */}
          <path d="M 50,158 C 92,102 126,38 158,38 C 192,38 220,96 244,158" fill="none" stroke="#d97706" strokeWidth="2.4" />
          <line x1="158" y1="38" x2="158" y2="146" stroke="#dc2626" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="50" y1="38" x2="158" y2="38" stroke="#dc2626" strokeWidth="1.3" strokeDasharray="4 3" />
          <circle cx="158" cy="38" r="4" fill="#dc2626" />

          <text x="158" y="27" fontSize="11.5" fontWeight="800" fill="#dc2626" textAnchor="middle">P&apos;(x₀) = 0 (Tối ưu)</text>
          <text x="158" y="160" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#dc2626" textAnchor="middle">x₀</text>
          <text x="44" y="42" fontSize="11" fontWeight="700" fill="#dc2626" textAnchor="end">Pmax</text>
        </svg>
      );

    case "t12-c1-end-1-37-prompt":
      return (
        <svg
          viewBox="0 0 430 135"
          className="w-full max-w-[420px] h-auto mx-auto"
          role="img"
          aria-label="Bảng biến thiên của hàm số y = f(x) xác định trên R trừ {1; 3}"
        >
          {/* Khung bảng */}
          <line x1="12" y1="30" x2="418" y2="30" stroke="#334155" strokeWidth="1.4" />
          <line x1="12" y1="58" x2="418" y2="58" stroke="#334155" strokeWidth="1.4" />
          <line x1="64" y1="6" x2="64" y2="126" stroke="#334155" strokeWidth="1.4" />
          {/* Hai vạch đôi tại x = 1 (x=154) và x = 3 (x=320) */}
          <line x1="152" y1="30" x2="152" y2="126" stroke="#334155" strokeWidth="1.2" />
          <line x1="156" y1="30" x2="156" y2="126" stroke="#334155" strokeWidth="1.2" />
          <line x1="318" y1="30" x2="318" y2="126" stroke="#334155" strokeWidth="1.2" />
          <line x1="322" y1="30" x2="322" y2="126" stroke="#334155" strokeWidth="1.2" />

          {/* Hàng x */}
          <text x="38" y="22" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">x</text>
          <text x="82" y="22" fontSize="11.5" fontWeight="700" fill="#0f172a" textAnchor="middle">-∞</text>
          <text x="154" y="22" fontSize="11.5" fontWeight="700" fill="#0f172a" textAnchor="middle">1</text>
          <text x="237" y="22" fontSize="11.5" fontWeight="700" fill="#0f172a" textAnchor="middle">2</text>
          <text x="320" y="22" fontSize="11.5" fontWeight="700" fill="#0f172a" textAnchor="middle">3</text>
          <text x="402" y="22" fontSize="11.5" fontWeight="700" fill="#0f172a" textAnchor="middle">+∞</text>

          {/* Hàng f'(x) */}
          <text x="38" y="48" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">f&apos;(x)</text>
          <text x="108" y="48" fontSize="13" fontWeight="700" fill="#dc2626" textAnchor="middle">−</text>
          <text x="196" y="48" fontSize="13" fontWeight="700" fill="#dc2626" textAnchor="middle">−</text>
          <text x="237" y="48" fontSize="11.5" fontWeight="700" fill="#0f172a" textAnchor="middle">0</text>
          <text x="278" y="48" fontSize="13" fontWeight="700" fill="#059669" textAnchor="middle">+</text>
          <text x="364" y="48" fontSize="13" fontWeight="700" fill="#059669" textAnchor="middle">+</text>

          {/* Hàng f(x) */}
          <text x="38" y="96" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">f(x)</text>
          {/* Nhánh 1: 1 -> -1 */}
          <text x="80" y="76" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">1</text>
          <line x1="88" y1="78" x2="134" y2="112" stroke="#0f172a" strokeWidth="1.5" />
          <polygon points="136,114 128,112 132,106" fill="#0f172a" />
          <text x="142" y="122" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">-1</text>

          {/* Nhánh 2: 7 -> 5 -> +∞ */}
          <text x="168" y="76" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">7</text>
          <line x1="176" y1="78" x2="226" y2="112" stroke="#0f172a" strokeWidth="1.5" />
          <polygon points="228,114 220,112 224,106" fill="#0f172a" />
          <text x="237" y="122" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">5</text>
          <line x1="248" y1="112" x2="294" y2="78" stroke="#0f172a" strokeWidth="1.5" />
          <polygon points="296,76 288,78 292,84" fill="#0f172a" />
          <text x="306" y="76" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">+∞</text>

          {/* Nhánh 3: -4 -> -1 */}
          <text x="336" y="122" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">-4</text>
          <line x1="346" y1="112" x2="390" y2="78" stroke="#0f172a" strokeWidth="1.5" />
          <polygon points="392,76 384,78 388,84" fill="#0f172a" />
          <text x="404" y="76" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">-1</text>
        </svg>
      );

    case "t12-c1-end-1-38-prompt":
      return (
        <svg
          viewBox="0 0 240 185"
          className="w-full max-w-[225px] h-auto mx-auto"
          role="img"
          aria-label="Hình 1.37: Đồ thị hàm số có tiệm cận đứng x = -1, tiệm cận ngang y = 2 và cắt trục tung tại (0; 1)"
        >
          {/* O(136, 134), scale = 30px/unit => x=-1(106), y=2(74), y=1(104) */}
          <line x1="18" y1="134" x2="222" y2="134" stroke="#334155" strokeWidth="1.4" />
          <polygon points="225,134 218,130.5 218,137.5" fill="#334155" />
          <line x1="136" y1="172" x2="136" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="136,13 132.5,20 139.5,20" fill="#334155" />
          <text x="218" y="147" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="143" y="23" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="142" y="147" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#004d95">O</text>

          {/* Tiệm cận x = -1 và y = 2 */}
          <line x1="106" y1="16" x2="106" y2="172" stroke="#0284c7" strokeWidth="1.5" />
          <line x1="18" y1="74" x2="222" y2="74" stroke="#0284c7" strokeWidth="1.5" />

          {/* Hai nhánh đồ thị y = (2x+1)/(x+1) */}
          <path d="M 22,67 C 74,64 96,56 101,18" fill="none" stroke="#d97706" strokeWidth="2.1" />
          <path d="M 111,170 C 117,124 126,108 136,104 C 154,96 184,86 218,82" fill="none" stroke="#d97706" strokeWidth="2.1" />

          <text x="99" y="147" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="end">-1</text>
          <text x="143" y="69" fontSize="10.5" fontWeight="700" fill="#004d95">2</text>
          <text x="143" y="114" fontSize="10.5" fontWeight="700" fill="#004d95">1</text>
        </svg>
      );

    case "t12-c1-end-1-39-prompt":
      return (
        <svg
          viewBox="0 0 240 195"
          className="w-full max-w-[225px] h-auto mx-auto"
          role="img"
          aria-label="Hình 1.38: Đồ thị hàm số có tiệm cận đứng x = -1, tiệm cận xiên y = x, cực tiểu (0; 1) và cực đại (-2; -3)"
        >
          {/* O(130, 96), scale = 22px/unit => x=-1(108), x=-2(86), y=1(74), y=-3(162) */}
          <line x1="20" y1="96" x2="222" y2="96" stroke="#334155" strokeWidth="1.4" />
          <polygon points="225,96 218,92.5 218,99.5" fill="#334155" />
          <line x1="130" y1="184" x2="130" y2="14" stroke="#334155" strokeWidth="1.4" />
          <polygon points="130,11 126.5,18 133.5,18" fill="#334155" />
          <text x="218" y="109" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="137" y="21" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="135" y="109" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#004d95">O</text>

          {/* Tiệm cận đứng x = -1 và tiệm cận xiên y = x */}
          <line x1="108" y1="14" x2="108" y2="184" stroke="#0284c7" strokeWidth="1.5" />
          <line x1="42" y1="184" x2="212" y2="14" stroke="#0284c7" strokeWidth="1.5" />

          {/* Hai nhánh đồ thị y = x + 1/(x+1) */}
          <path d="M 114,18 C 118,62 123,74 130,74 C 142,74 164,54 206,16" fill="none" stroke="#d97706" strokeWidth="2.1" />
          <path d="M 48,184 C 66,166 78,162 86,162 C 96,162 101,170 103,184" fill="none" stroke="#d97706" strokeWidth="2.1" />

          {/* Gióng (-2; -3) */}
          <line x1="86" y1="96" x2="86" y2="162" stroke="#64748b" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="86" y1="162" x2="130" y2="162" stroke="#64748b" strokeWidth="1.1" strokeDasharray="3 3" />
          <text x="86" y="90" fontSize="10" fontWeight="700" fill="#004d95" textAnchor="middle">-2</text>
          <text x="103" y="109" fontSize="10" fontWeight="700" fill="#004d95" textAnchor="end">-1</text>
          <text x="137" y="78" fontSize="10" fontWeight="700" fill="#004d95">1</text>
          <text x="136" y="166" fontSize="10" fontWeight="700" fill="#004d95">-3</text>
        </svg>
      );

    case "t12-c1-end-1-44-prompt":
      return (
        <svg
          viewBox="0 0 360 155"
          className="w-full max-w-[345px] h-auto mx-auto"
          role="img"
          aria-label="Hình 1.39: Thấu kính hội tụ tiêu cự f, khoảng cách vật p và khoảng cách ảnh q"
        >
          {/* Trục chính */}
          <line x1="20" y1="78" x2="340" y2="78" stroke="#334155" strokeWidth="1.4" strokeDasharray="6 3" />
          {/* Thấu kính hội tụ ở x = 180 */}
          <path d="M 180,32 Q 198,78 180,124 Q 162,78 180,32 Z" fill="#7dd3fc" fillOpacity="0.65" stroke="#0284c7" strokeWidth="1.9" />
          {/* Điểm M(38,78), F(116,78), F'(244,78), M'(322,78) */}
          <circle cx="38" cy="78" r="3" fill="#004d95" />
          <circle cx="116" cy="78" r="2.8" fill="#0f172a" />
          <circle cx="244" cy="78" r="2.8" fill="#0f172a" />
          <circle cx="322" cy="78" r="3" fill="#004d95" />

          {/* Các tia sáng qua thấu kính */}
          <polyline points="38,78 180,44 322,78" fill="none" stroke="#0f172a" strokeWidth="1.4" />
          <polyline points="38,78 180,62 322,78" fill="none" stroke="#0f172a" strokeWidth="1.4" />
          <polyline points="38,78 180,94 322,78" fill="none" stroke="#0f172a" strokeWidth="1.4" />
          <polyline points="38,78 180,112 322,78" fill="none" stroke="#0f172a" strokeWidth="1.4" />

          {/* Kích thước f, f phía trên */}
          <line x1="116" y1="22" x2="180" y2="22" stroke="#004d95" strokeWidth="1.4" />
          <line x1="180" y1="22" x2="244" y2="22" stroke="#004d95" strokeWidth="1.4" />
          <line x1="116" y1="22" x2="116" y2="78" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="244" y1="22" x2="244" y2="78" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
          <text x="148" y="16" fontSize="12" fontStyle="italic" fontWeight="700" fill="#004d95" textAnchor="middle">f</text>
          <text x="212" y="16" fontSize="12" fontStyle="italic" fontWeight="700" fill="#004d95" textAnchor="middle">f</text>

          {/* Kích thước p, q phía dưới */}
          <line x1="38" y1="138" x2="180" y2="138" stroke="#004d95" strokeWidth="1.4" />
          <line x1="180" y1="138" x2="322" y2="138" stroke="#004d95" strokeWidth="1.4" />
          <line x1="38" y1="78" x2="38" y2="138" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="180" y1="124" x2="180" y2="138" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="322" y1="78" x2="322" y2="138" stroke="#64748b" strokeWidth="1" strokeDasharray="3 3" />
          <text x="109" y="132" fontSize="12" fontStyle="italic" fontWeight="700" fill="#004d95" textAnchor="middle">p</text>
          <text x="251" y="132" fontSize="12" fontStyle="italic" fontWeight="700" fill="#004d95" textAnchor="middle">q</text>

          <text x="24" y="82" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">M</text>
          <text x="116" y="72" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95" textAnchor="middle">F</text>
          <text x="244" y="72" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95" textAnchor="middle">F&apos;</text>
          <text x="328" y="82" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">M&apos;</text>
        </svg>
      );

    case "t12-c1-end-1-46-prompt":
      return (
        <svg
          viewBox="0 0 280 150"
          className="w-full max-w-[265px] h-auto mx-auto"
          role="img"
          aria-label="Hình 1.40: Đường dây điện từ A đến M trên bờ biển AB = 10 km rồi ra đảo C cách B 4 km"
        >
          {/* B(62, 122), C(62, 26) [4km=96px], A(252, 122) [10km=190px], M(119, 122) [x=3km=57px] */}
          <line x1="62" y1="26" x2="62" y2="122" stroke="#0f172a" strokeWidth="2" />
          <line x1="62" y1="122" x2="252" y2="122" stroke="#0f172a" strokeWidth="2" />
          <line x1="62" y1="26" x2="119" y2="122" stroke="#004d95" strokeWidth="2.1" />
          <line x1="119" y1="122" x2="252" y2="122" stroke="#004d95" strokeWidth="2.4" />
          {/* Đoạn BM = x cần tìm (nét liền đỏ) */}
          <line x1="62" y1="122" x2="119" y2="122" stroke="#dc2626" strokeWidth="2.4" />
          <polyline points="62,110 74,110 74,122" fill="none" stroke="#334155" strokeWidth="1.3" />

          <circle cx="119" cy="122" r="3" fill="#dc2626" />
          <text x="48" y="28" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">C</text>
          <text x="48" y="130" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">B</text>
          <text x="122" y="114" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">M</text>
          <text x="252" y="114" fontSize="13" fontStyle="italic" fontWeight="800" fill="#004d95">A</text>
          <text x="54" y="78" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="end">4 km</text>
          <text x="90" y="140" fontSize="12.5" fontWeight="800" fill="#dc2626" textAnchor="middle">x = ?</text>
        </svg>
      );

    /* =====================================================================
       TOÁN 12 KNTT — CHƯƠNG 2: VECTƠ & HỆ TRỤC TOẠ ĐỘ Oxyz
    ===================================================================== */
    case "t12-c2-b6-theory":
      return (
        <svg
          viewBox="0 0 260 190"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa quy tắc hình hộp trong không gian: AB + AD + AA' = AC'"
        >
          {/* Hình hộp: A(68,142), B(176,142), C(216,108), D(108,108); A'(52,58), B'(160,58), C'(200,24), D'(92,24) */}
          <polygon points="52,58 160,58 200,24 92,24" fill="#f0f9ff" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="52" y1="58" x2="68" y2="142" stroke="#004d95" strokeWidth="2.1" />
          <line x1="160" y1="58" x2="176" y2="142" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="200" y1="24" x2="216" y2="108" stroke="#0f172a" strokeWidth="1.6" />
          <line x1="68" y1="142" x2="176" y2="142" stroke="#004d95" strokeWidth="2.1" />
          <line x1="176" y1="142" x2="216" y2="108" stroke="#0f172a" strokeWidth="1.6" />
          {/* Cạnh khuất */}
          <line x1="92" y1="24" x2="108" y2="108" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="68" y1="142" x2="108" y2="108" stroke="#004d95" strokeWidth="1.9" strokeDasharray="4 3" />
          <line x1="108" y1="108" x2="216" y2="108" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          {/* Đường chéo vectơ AC' nổi bật màu đỏ */}
          <line x1="68" y1="142" x2="196" y2="27" stroke="#dc2626" strokeWidth="2.3" />
          <polygon points="200,24 191,26 196,33" fill="#dc2626" />
          {/* Mũi tên AB, AD, AA' */}
          <polygon points="176,142 168,138 168,146" fill="#004d95" />
          <polygon points="52,58 50,67 57,65" fill="#004d95" />
          <polygon points="108,108 100,111 105,116" fill="#004d95" />

          <text x="54" y="152" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0f172a">A</text>
          <text x="180" y="152" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0f172a">B</text>
          <text x="220" y="114" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0f172a">C</text>
          <text x="112" y="104" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">D</text>
          <text x="36" y="60" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0f172a">A&apos;</text>
          <text x="163" y="72" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">B&apos;</text>
          <text x="205" y="24" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#dc2626">C&apos;</text>
          <text x="84" y="18" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">D&apos;</text>
        </svg>
      );

    case "t12-c2-b6-2-8-prompt":
      return (
        <svg
          viewBox="0 0 240 190"
          className="w-full max-w-[225px] h-auto mx-auto"
          role="img"
          aria-label="Hình 2.30: Khối rubik hình tứ diện đều ABCD chiều cao AG = 8 cm, trọng tâm I, khoảng cách IG cần tìm"
        >
          {/* A(128, 22), B(56, 152), C(196, 158), D(154, 114) */}
          <polygon points="128,22 56,152 196,158" fill="#e0f2fe" fillOpacity="0.45" stroke="#0f172a" strokeWidth="2" />
          <line x1="128" y1="22" x2="154" y2="114" stroke="#64748b" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="56" y1="152" x2="154" y2="114" stroke="#64748b" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="196" y1="158" x2="154" y2="114" stroke="#64748b" strokeWidth="1.3" strokeDasharray="4 3" />
          {/* Đường cao AG (G = (128, 141)), trọng tâm I = (128, 111) */}
          <line x1="128" y1="22" x2="128" y2="111" stroke="#004d95" strokeWidth="1.8" strokeDasharray="4 3" />
          {/* Khoảng cách IG cần tìm: nét liền đỏ */}
          <line x1="128" y1="111" x2="128" y2="141" stroke="#dc2626" strokeWidth="2.6" />
          <circle cx="128" cy="111" r="3.4" fill="#dc2626" />
          <circle cx="128" cy="141" r="2.6" fill="#0f172a" />

          {/* Thước chiều cao 8 cm bên trái */}
          <line x1="34" y1="22" x2="34" y2="141" stroke="#004d95" strokeWidth="1.4" />
          <line x1="28" y1="22" x2="128" y2="22" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="28" y1="141" x2="128" y2="141" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
          <text x="27" y="86" fontSize="12" fontWeight="700" fill="#004d95" textAnchor="end">8 cm</text>

          <text x="124" y="15" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0f172a">A</text>
          <text x="42" y="160" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0f172a">B</text>
          <text x="202" y="164" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0f172a">C</text>
          <text x="160" y="114" fontSize="12" fontStyle="italic" fontWeight="800" fill="#64748b">D</text>
          <text x="135" y="112" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">I</text>
          <text x="135" y="146" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">G</text>
          <text x="136" y="131" fontSize="12" fontWeight="800" fill="#dc2626">?</text>
        </svg>
      );

    case "t12-c2-b7-theory":
      return (
        <svg
          viewBox="0 0 260 190"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Hệ trục toạ độ Oxyz trong không gian với các vectơ đơn vị i, j, k và điểm M(x; y; z)"
        >
          {/* O(92, 126), Ox -> (32, 174), Oy -> (236, 126), Oz -> (92, 18) */}
          <line x1="92" y1="126" x2="32" y2="174" stroke="#334155" strokeWidth="1.6" />
          <polygon points="29,176 37,174 33,168" fill="#334155" />
          <line x1="92" y1="126" x2="238" y2="126" stroke="#334155" strokeWidth="1.6" />
          <polygon points="242,126 234,122.5 234,129.5" fill="#334155" />
          <line x1="92" y1="126" x2="92" y2="18" stroke="#334155" strokeWidth="1.6" />
          <polygon points="92,14 88.5,22 95.5,22" fill="#334155" />

          {/* 3 vectơ đơn vị i, j, k màu đỏ */}
          <line x1="92" y1="126" x2="68" y2="145" stroke="#dc2626" strokeWidth="2.4" />
          <line x1="92" y1="126" x2="132" y2="126" stroke="#dc2626" strokeWidth="2.4" />
          <line x1="92" y1="126" x2="92" y2="88" stroke="#dc2626" strokeWidth="2.4" />

          {/* Điểm M(x; y; z) = (176, 62) */}
          <line x1="92" y1="126" x2="176" y2="62" stroke="#004d95" strokeWidth="2.1" />
          <line x1="176" y1="62" x2="176" y2="150" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="62" y1="150" x2="176" y2="150" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="206" y1="126" x2="176" y2="150" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="92" y1="38" x2="176" y2="62" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <circle cx="176" cy="62" r="3.4" fill="#004d95" />

          <text x="20" y="180" fontSize="12" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="244" y="130" fontSize="12" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="98" y="20" fontSize="12" fontStyle="italic" fontWeight="700" fill="#334155">z</text>
          <text x="80" y="122" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0f172a">O</text>
          <text x="64" y="138" fontSize="11" fontStyle="italic" fontWeight="800" fill="#dc2626">i</text>
          <text x="122" y="120" fontSize="11" fontStyle="italic" fontWeight="800" fill="#dc2626">j</text>
          <text x="82" y="102" fontSize="11" fontStyle="italic" fontWeight="800" fill="#dc2626">k</text>
          <text x="182" y="58" fontSize="12" fontWeight="800" fill="#004d95">M(x; y; z)</text>
        </svg>
      );

    case "t12-c2-b7-2-17-prompt":
      return (
        <svg
          viewBox="0 0 260 190"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Hình 2.45: Hình hộp chữ nhật ABCD.A'B'C'D' gắn hệ trục Oxyz với A trùng O, D(2;0;0), B(0;4;0), A'(0;0;3)"
        >
          {/* A=O(86, 118), D(44, 152), B(204, 118), C(162, 152); A'(86, 42), D'(44, 76), B'(204, 42), C'(162, 76) */}
          <line x1="86" y1="118" x2="20" y2="172" stroke="#0284c7" strokeWidth="1.5" />
          <polygon points="17,174 25,172 21,166" fill="#0284c7" />
          <line x1="86" y1="118" x2="240" y2="118" stroke="#0284c7" strokeWidth="1.5" />
          <polygon points="244,118 236,114.5 236,121.5" fill="#0284c7" />
          <line x1="86" y1="118" x2="86" y2="16" stroke="#0284c7" strokeWidth="1.5" />
          <polygon points="86,12 82.5,20 89.5,20" fill="#0284c7" />

          {/* Hình hộp */}
          <polygon points="86,42 204,42 162,76 44,76" fill="#f0f9ff" fillOpacity="0.6" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="44" y1="76" x2="44" y2="152" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="162" y1="76" x2="162" y2="152" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="204" y1="42" x2="204" y2="118" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="44" y1="152" x2="162" y2="152" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="162" y1="152" x2="204" y2="118" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="86" y1="118" x2="162" y2="76" stroke="#0284c7" strokeWidth="1.2" strokeDasharray="4 3" />

          <text x="12" y="176" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">x</text>
          <text x="242" y="132" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">y</text>
          <text x="92" y="20" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">z</text>
          <text x="92" y="133" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0f172a">A ≡ O</text>
          <text x="30" y="150" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">D</text>
          <text x="208" y="113" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">B</text>
          <text x="166" y="164" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">C</text>
          <text x="68" y="42" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">A&apos;</text>
          <text x="28" y="76" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">D&apos;</text>
          <text x="209" y="42" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">B&apos;</text>
          <text x="168" y="84" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">C&apos;</text>
        </svg>
      );

    case "t12-c2-b8-theory":
      return (
        <svg
          viewBox="0 0 250 175"
          className="w-full max-w-[235px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa góc giữa hai vectơ a và b và quy tắc hình bình hành trong không gian Oxyz"
        >
          <line x1="68" y1="120" x2="22" y2="158" stroke="#64748b" strokeWidth="1.3" />
          <line x1="68" y1="120" x2="228" y2="120" stroke="#64748b" strokeWidth="1.3" />
          <line x1="68" y1="120" x2="68" y2="18" stroke="#64748b" strokeWidth="1.3" />
          {/* Vectơ a và b */}
          <line x1="68" y1="120" x2="156" y2="48" stroke="#004d95" strokeWidth="2.3" />
          <polygon points="160,45 151,47 156,54" fill="#004d95" />
          <line x1="68" y1="120" x2="206" y2="96" stroke="#059669" strokeWidth="2.3" />
          <polygon points="210,95 201,92 203,100" fill="#059669" />
          {/* Cung góc (a, b) */}
          <path d="M 96,97 A 36,36 0 0,1 103,114" fill="none" stroke="#dc2626" strokeWidth="2" />
          <text x="108" y="102" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">φ</text>
          <text x="164" y="46" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#004d95">a</text>
          <text x="213" y="96" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#059669">b</text>
          <text x="55" y="124" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">O</text>
        </svg>
      );

    case "t12-c2-b8-2-23-prompt":
      return (
        <svg
          viewBox="0 0 265 180"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Hình 2.51: Phòng học hình hộp chữ nhật dài 8 m, rộng 6 m, cao 3 m gắn hệ trục Oxyz và điểm treo đèn giữa trần nhà"
        >
          {/* O(88, 114), cạnh Ox = 6 m -> (42, 148), cạnh Oy = 8 m -> (210, 114), cạnh Oz = 3 m -> (88, 56) */}
          <line x1="88" y1="114" x2="20" y2="164" stroke="#0284c7" strokeWidth="1.5" />
          <polygon points="17,166 25,164 21,158" fill="#0284c7" />
          <line x1="88" y1="114" x2="246" y2="114" stroke="#0284c7" strokeWidth="1.5" />
          <polygon points="250,114 242,110.5 242,117.5" fill="#0284c7" />
          <line x1="88" y1="114" x2="88" y2="16" stroke="#0284c7" strokeWidth="1.5" />
          <polygon points="88,12 84.5,20 91.5,20" fill="#0284c7" />

          {/* Phòng học hình hộp */}
          <polygon points="88,56 210,56 164,90 42,90" fill="#f0f9ff" fillOpacity="0.65" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="42" y1="90" x2="42" y2="148" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="164" y1="90" x2="164" y2="148" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="210" y1="56" x2="210" y2="114" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="42" y1="148" x2="164" y2="148" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="164" y1="148" x2="210" y2="114" stroke="#0f172a" strokeWidth="1.7" />
          {/* Đường chéo trần nhà tìm điểm treo đèn tâm (126, 73) */}
          <line x1="88" y1="56" x2="164" y2="90" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="210" y1="56" x2="42" y2="90" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx="126" cy="73" r="4" fill="#dc2626" />
          <text x="135" y="70" fontSize="11.5" fontWeight="800" fill="#dc2626">?</text>

          <text x="12" y="168" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">x</text>
          <text x="248" y="106" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">y</text>
          <text x="95" y="20" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">z</text>
          <text x="74" y="112" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0f172a">O</text>
          <text x="34" y="122" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="end">3 m</text>
          <text x="104" y="164" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">8 m</text>
          <text x="198" y="140" fontSize="11.5" fontWeight="700" fill="#004d95">6 m</text>
        </svg>
      );

    /* =====================================================================
       TOÁN 12 KNTT — CHƯƠNG 3: MẪU SỐ LIỆU GHÉP NHÓM
    ===================================================================== */
    case "t12-c3-b9-theory":
      return (
        <svg
          viewBox="0 0 300 155"
          className="w-full max-w-[285px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa khoảng biến thiên R và khoảng tứ phân vị Delta_Q = Q3 - Q1 trên trục số liệu"
        >
          {/* Trục số liệu */}
          <line x1="22" y1="86" x2="278" y2="86" stroke="#334155" strokeWidth="1.6" />
          {/* 4 phần 25% */}
          <rect x="86" y="66" width="128" height="40" rx="4" fill="#dbeafe" stroke="#004d95" strokeWidth="2" />
          <line x1="150" y1="66" x2="150" y2="106" stroke="#004d95" strokeWidth="2" />
          <line x1="34" y1="74" x2="34" y2="98" stroke="#0f172a" strokeWidth="2" />
          <line x1="266" y1="74" x2="266" y2="98" stroke="#0f172a" strokeWidth="2" />

          {/* Khoảng tứ phân vị ΔQ = Q3 - Q1 ở trên */}
          <line x1="86" y1="42" x2="214" y2="42" stroke="#dc2626" strokeWidth="2" />
          <line x1="86" y1="36" x2="86" y2="48" stroke="#dc2626" strokeWidth="2" />
          <line x1="214" y1="36" x2="214" y2="48" stroke="#dc2626" strokeWidth="2" />
          <text x="150" y="32" fontSize="12" fontWeight="800" fill="#dc2626" textAnchor="middle">ΔQ = Q₃ − Q₁ (50% ở giữa)</text>

          {/* Khoảng biến thiên R ở dưới */}
          <line x1="34" y1="132" x2="266" y2="132" stroke="#059669" strokeWidth="2" />
          <line x1="34" y1="126" x2="34" y2="138" stroke="#059669" strokeWidth="2" />
          <line x1="266" y1="126" x2="266" y2="138" stroke="#059669" strokeWidth="2" />
          <text x="150" y="149" fontSize="11.5" fontWeight="800" fill="#059669" textAnchor="middle">Khoảng biến thiên R = u_(k+1) − u₁</text>

          <text x="34" y="64" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle">u₁</text>
          <text x="86" y="120" fontSize="11.5" fontWeight="800" fill="#004d95" textAnchor="middle">Q₁</text>
          <text x="150" y="120" fontSize="11.5" fontWeight="800" fill="#004d95" textAnchor="middle">Q₂</text>
          <text x="214" y="120" fontSize="11.5" fontWeight="800" fill="#004d95" textAnchor="middle">Q₃</text>
          <text x="266" y="64" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="middle">u_(k+1)</text>
        </svg>
      );

    case "t12-c3-b10-theory":
      return (
        <svg
          viewBox="0 0 300 165"
          className="w-full max-w-[285px] h-auto mx-auto"
          role="img"
          aria-label="So sánh độ lệch chuẩn nhỏ (tập trung ổn định) và độ lệch chuẩn lớn (phân tán rộng)"
        >
          {/* Trục ngang */}
          <line x1="18" y1="132" x2="282" y2="132" stroke="#334155" strokeWidth="1.4" />
          {/* Đường cong tập trung (s nhỏ - xanh dương) */}
          <path d="M 54,132 C 102,130 124,26 150,26 C 176,26 198,130 246,132" fill="#dbeafe" fillOpacity="0.45" stroke="#004d95" strokeWidth="2.3" />
          {/* Đường cong phân tán rộng (s lớn - cam đỏ) */}
          <path d="M 24,132 C 66,126 106,82 150,82 C 194,82 234,126 276,132" fill="#fee2e2" fillOpacity="0.35" stroke="#dc2626" strokeWidth="2.2" />
          {/* Đường trung bình */}
          <line x1="150" y1="20" x2="150" y2="132" stroke="#334155" strokeWidth="1.3" strokeDasharray="4 3" />
          <text x="150" y="148" fontSize="11.5" fontWeight="800" fill="#0f172a" textAnchor="middle">Giá trị trung bình x̄</text>
          <text x="218" y="42" fontSize="11" fontWeight="800" fill="#004d95">s nhỏ (ổn định)</text>
          <text x="234" y="96" fontSize="11" fontWeight="800" fill="#dc2626">s lớn (phân tán)</text>
        </svg>
      );

    /* =====================================================================
       TOÁN 12 KNTT (TẬP 2) — CHƯƠNG 4: NGUYÊN HÀM VÀ TÍCH PHÂN
    ===================================================================== */
    case "t12-c4-b11-theory":
      return (
        <svg
          viewBox="0 0 280 180"
          className="w-full max-w-[265px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa họ đường cong nguyên hàm F(x) + C tịnh tiến theo trục tung Oy"
        >
          <line x1="20" y1="138" x2="262" y2="138" stroke="#334155" strokeWidth="1.4" />
          <polygon points="265,138 258,134.5 258,141.5" fill="#334155" />
          <line x1="120" y1="168" x2="120" y2="14" stroke="#334155" strokeWidth="1.4" />
          <polygon points="120,11 116.5,18 123.5,18" fill="#334155" />
          <text x="256" y="152" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="108" y="21" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="108" y="152" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">O</text>

          {/* 3 đường parabol F(x) + C tịnh tiến lên xuống */}
          <path d="M 48,54 Q 120,152 192,54" fill="none" stroke="#93c5fd" strokeWidth="2" />
          <path d="M 48,34 Q 120,132 192,34" fill="none" stroke="#004d95" strokeWidth="2.4" />
          <path d="M 48,14 Q 120,112 192,14" fill="none" stroke="#dc2626" strokeWidth="2" />

          <text x="196" y="24" fontSize="10.5" fontWeight="800" fill="#dc2626">F(x) + C₂</text>
          <text x="196" y="44" fontSize="10.5" fontWeight="800" fill="#004d95">F(x)</text>
          <text x="196" y="64" fontSize="10.5" fontWeight="800" fill="#3b82f6">F(x) + C₁</text>
        </svg>
      );

    case "t12-c4-b12-theory":
      return (
        <svg
          viewBox="0 0 280 175"
          className="w-full max-w-[265px] h-auto mx-auto"
          role="img"
          aria-label="Ý nghĩa hình học của tích phân: diện tích hình thang cong giới hạn bởi y = f(x) >= 0, trục Ox, x = a và x = b"
        >
          <line x1="20" y1="142" x2="262" y2="142" stroke="#334155" strokeWidth="1.4" />
          <polygon points="265,142 258,138.5 258,145.5" fill="#334155" />
          <line x1="48" y1="162" x2="48" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="48,13 44.5,20 51.5,20" fill="#334155" />
          <text x="256" y="156" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="36" y="23" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="36" y="155" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">O</text>

          {/* Miền hình thang cong tô xanh nhạt */}
          <path
            d="M 86,142 L 86,86 C 122,42 174,98 220,54 L 220,142 Z"
            fill="#93c5fd"
            fillOpacity="0.45"
            stroke="none"
          />
          <path
            d="M 62,108 C 98,52 162,102 242,38"
            fill="none"
            stroke="#004d95"
            strokeWidth="2.3"
          />
          <line x1="86" y1="86" x2="86" y2="142" stroke="#004d95" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="220" y1="54" x2="220" y2="142" stroke="#004d95" strokeWidth="1.5" strokeDasharray="4 3" />

          <text x="86" y="158" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a" textAnchor="middle">a</text>
          <text x="220" y="158" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a" textAnchor="middle">b</text>
          <text x="152" y="114" fontSize="12.5" fontWeight="800" fill="#004d95" textAnchor="middle">S = ∫ f(x)dx</text>
          <text x="224" y="34" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#004d95">y = f(x)</text>
        </svg>
      );

    case "t12-c4-b13-theory":
      return (
        <svg
          viewBox="0 0 320 165"
          className="w-full max-w-[305px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa diện tích hình phẳng giới hạn bởi hai đồ thị và thể tích khối tròn xoay quanh trục Ox"
        >
          {/* Trái: Diện tích giữa 2 đường cong f(x) và g(x) */}
          <line x1="12" y1="132" x2="152" y2="132" stroke="#334155" strokeWidth="1.3" />
          <line x1="30" y1="148" x2="30" y2="18" stroke="#334155" strokeWidth="1.3" />
          <path d="M 52,92 C 74,34 106,36 128,74 L 128,110 C 102,118 76,104 52,116 Z" fill="#93c5fd" fillOpacity="0.45" />
          <path d="M 42,102 C 70,32 108,34 138,82" fill="none" stroke="#004d95" strokeWidth="2.1" />
          <path d="M 42,120 C 74,100 104,120 138,104" fill="none" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="52" y1="92" x2="52" y2="132" stroke="#64748b" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="128" y1="74" x2="128" y2="132" stroke="#64748b" strokeWidth="1.1" strokeDasharray="3 3" />
          <text x="52" y="144" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">a</text>
          <text x="128" y="144" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">b</text>
          <text x="90" y="88" fontSize="11.5" fontWeight="800" fill="#004d95" textAnchor="middle">S</text>
          <text x="82" y="159" fontSize="10.5" fontWeight="800" fill="#0f172a" textAnchor="middle">Diện tích hình phẳng</text>

          {/* Phải: Khối tròn xoay quanh Ox */}
          <line x1="172" y1="84" x2="308" y2="84" stroke="#334155" strokeWidth="1.3" strokeDasharray="4 3" />
          <ellipse cx="198" cy="84" rx="10" ry="28" fill="#dbeafe" fillOpacity="0.5" stroke="#004d95" strokeWidth="1.7" />
          <ellipse cx="284" cy="84" rx="12" ry="42" fill="#dbeafe" fillOpacity="0.4" stroke="#004d95" strokeWidth="1.7" />
          <path d="M 198,56 C 228,48 256,42 284,42" fill="none" stroke="#004d95" strokeWidth="2.1" />
          <path d="M 198,112 C 228,120 256,126 284,126" fill="none" stroke="#004d95" strokeWidth="2.1" />
          <text x="242" y="159" fontSize="10.5" fontWeight="800" fill="#0f172a" textAnchor="middle">Khối tròn xoay (Ox)</text>
        </svg>
      );

    case "t12-c4-b13-4-14-prompt":
      return (
        <svg
          viewBox="0 0 250 185"
          className="w-full max-w-[235px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.29: Hình phẳng tô màu giới hạn bởi parabol y = 5x - x^2 và đường thẳng y = x"
        >
          {/* O(42, 152), scale x=34px/unit, y=19px/unit => (4;4) = (178, 76), đỉnh (2.5; 6.25) = (127, 33.25), (5;0) = (212, 152) */}
          <line x1="16" y1="152" x2="234" y2="152" stroke="#334155" strokeWidth="1.4" />
          <polygon points="237,152 230,148.5 230,155.5" fill="#334155" />
          <line x1="42" y1="172" x2="42" y2="14" stroke="#334155" strokeWidth="1.4" />
          <polygon points="42,11 38.5,18 45.5,18" fill="#334155" />

          {/* Miền tô màu hồng nhạt giữa y = 5x - x^2 và y = x trên [0; 4] */}
          <path d="M 42,152 Q 110,-6 178,76 Z" fill="#fda4af" fillOpacity="0.45" />
          {/* Parabol y = 5x - x^2 */}
          <path d="M 35,169 Q 127,-85 215,162" fill="none" stroke="#dc2626" strokeWidth="2" />
          {/* Đường thẳng y = x */}
          <line x1="22" y1="172" x2="218" y2="36" stroke="#0284c7" strokeWidth="2" />
          <circle cx="178" cy="76" r="3" fill="#0f172a" />

          <text x="230" y="166" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="30" y="21" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="29" y="146" fontSize="11" fontStyle="italic" fontWeight="700" fill="#004d95">O</text>
          <text x="184" y="84" fontSize="11.5" fontWeight="700" fill="#004d95">(4; 4)</text>
          <text x="128" y="22" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#dc2626" textAnchor="middle">y = 5x − x²</text>
          <text x="206" y="34" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">y = x</text>
        </svg>
      );

    case "t12-c4-b13-4-18-prompt":
      return (
        <svg
          viewBox="0 0 340 175"
          className="w-full max-w-[325px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.30: Khối chỏm cầu bán kính R và chiều cao h quay quanh trục Ox"
        >
          {/* Trái: Mặt cắt quay quanh Ox */}
          <line x1="56" y1="92" x2="162" y2="92" stroke="#334155" strokeWidth="1.4" />
          <polygon points="165,92 158,88.5 158,95.5" fill="#334155" />
          <line x1="56" y1="158" x2="56" y2="18" stroke="#334155" strokeWidth="1.4" />
          <polygon points="56,15 52.5,22 59.5,22" fill="#334155" />
          <line x1="56" y1="92" x2="18" y2="128" stroke="#334155" strokeWidth="1.3" />

          {/* Cung tròn R = 74 từ x = 56 đến x = 130, chỏm từ x = 86 (R-h) đến x = 130 (R) */}
          <path d="M 86,92 L 86,24.4 A 74,74 0 0,1 130,92 Z" fill="#fef08a" stroke="#dc2626" strokeWidth="1.9" />
          <ellipse cx="86" cy="92" rx="14" ry="67.6" fill="none" stroke="#dc2626" strokeWidth="1.5" />
          <path d="M 86,159.6 A 74,74 0 0,0 130,92" fill="none" stroke="#dc2626" strokeWidth="1.8" />
          <text x="158" y="106" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="44" y="24" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="43" y="88" fontSize="11" fontStyle="italic" fontWeight="700" fill="#004d95">O</text>
          <text x="134" y="106" fontSize="11" fontStyle="italic" fontWeight="700" fill="#004d95">R</text>
          <text x="108" y="87" fontSize="11" fontStyle="italic" fontWeight="700" fill="#d97706" textAnchor="middle">h</text>
          <text x="64" y="148" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#004d95">R − h</text>

          {/* Phải: Hình cầu minh họa chỏm cầu màu xanh dương */}
          <circle cx="262" cy="94" r="62" fill="#ffffff" stroke="#dc2626" strokeWidth="1.8" />
          <path d="M 212,56 A 62,62 0 0,1 312,56 A 50,14 0 0,1 212,56 Z" fill="#38bdf8" fillOpacity="0.7" stroke="#004d95" strokeWidth="1.5" />
          <path d="M 200,94 A 62,16 0 0,0 324,94" fill="none" stroke="#0f172a" strokeWidth="1.4" />
          <path d="M 200,94 A 62,16 0 0,1 324,94" fill="none" stroke="#0f172a" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="262" y1="94" x2="324" y2="94" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="3 3" />
          <circle cx="262" cy="94" r="2.5" fill="#dc2626" />
          <text x="292" y="89" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#004d95">R</text>
          <line x1="330" y1="32" x2="330" y2="56" stroke="#d97706" strokeWidth="1.5" />
          <text x="334" y="48" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#d97706">h</text>
        </svg>
      );

    case "t12-c4-b13-4-19-prompt":
      return (
        <svg
          viewBox="0 0 240 180"
          className="w-full max-w-[225px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.31: Khối nón sinh ra khi quay tam giác vuông OAB quanh trục Ox với OA = a và góc AOB = alpha"
        >
          {/* O(68, 92), A(176, 92), B(176, 28) */}
          <line x1="68" y1="92" x2="224" y2="92" stroke="#334155" strokeWidth="1.4" />
          <polygon points="227,92 220,88.5 220,95.5" fill="#334155" />
          <line x1="68" y1="164" x2="68" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="68,13 64.5,20 71.5,20" fill="#334155" />
          <line x1="68" y1="92" x2="26" y2="138" stroke="#334155" strokeWidth="1.3" />

          {/* Miền tam giác vuông OAB tô vàng */}
          <polygon points="68,92 176,92 176,28" fill="#fef08a" stroke="#0f172a" strokeWidth="1.7" />
          {/* Khối nón quay quanh Ox */}
          <ellipse cx="176" cy="92" rx="16" ry="64" fill="none" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="68" y1="92" x2="176" y2="156" stroke="#0f172a" strokeWidth="1.7" />
          {/* Góc alpha */}
          <path d="M 94,92 A 26,26 0 0,0 90.4,78.7" fill="none" stroke="#0284c7" strokeWidth="1.8" />
          <text x="98" y="88" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">α</text>

          <text x="220" y="106" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="56" y="23" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="56" y="87" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">O</text>
          <text x="172" y="108" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">A</text>
          <text x="176" y="21" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">B</text>
        </svg>
      );

    case "t12-c4-end-4-25-prompt":
      return (
        <svg
          viewBox="0 0 240 185"
          className="w-full max-w-[225px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.32: Đồ thị hàm số y = f(x) trên đoạn [-2; 2] cắt trục hoành tại -2, -1, 1, 2"
        >
          {/* O(120, 118), scale x = 36px/unit => -2(48), -1(84), 1(156), 2(192) */}
          <line x1="18" y1="118" x2="224" y2="118" stroke="#334155" strokeWidth="1.4" />
          <polygon points="227,118 220,114.5 220,121.5" fill="#334155" />
          <line x1="120" y1="172" x2="120" y2="14" stroke="#334155" strokeWidth="1.4" />
          <polygon points="120,11 116.5,18 123.5,18" fill="#334155" />

          {/* 3 miền tô màu: [-2;-1] dưới Ox, [-1;1] trên Ox, [1;2] dưới Ox */}
          <path d="M 48,118 C 56,164 76,164 84,118 Z" fill="#fda4af" fillOpacity="0.55" />
          <path d="M 84,118 C 96,42 144,42 156,118 Z" fill="#fda4af" fillOpacity="0.55" />
          <path d="M 156,118 C 164,164 184,164 192,118 Z" fill="#fda4af" fillOpacity="0.55" />

          {/* Đồ thị y = f(x) */}
          <path
            d="M 38,24 C 42,68 45,100 48,118 C 56,164 76,164 84,118 C 96,42 144,42 156,118 C 164,164 184,164 192,118 C 195,100 198,68 202,24"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2"
          />

          <text x="220" y="132" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="108" y="21" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="108" y="131" fontSize="11" fontStyle="italic" fontWeight="700" fill="#004d95">O</text>
          <text x="35" y="132" fontSize="10.5" fontWeight="700" fill="#004d95">-2</text>
          <text x="72" y="112" fontSize="10.5" fontWeight="700" fill="#004d95">-1</text>
          <text x="160" y="112" fontSize="10.5" fontWeight="700" fill="#004d95">1</text>
          <text x="197" y="132" fontSize="10.5" fontWeight="700" fill="#004d95">2</text>
          <text x="206" y="34" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">y = f(x)</text>
        </svg>
      );

    /* =====================================================================
       TOÁN 12 KNTT (TẬP 2) — CHƯƠNG 5: PHƯƠNG PHÁP TOẠ ĐỘ TRONG KHÔNG GIAN
    ===================================================================== */
    case "t12-c5-b14-theory":
      return (
        <svg
          viewBox="0 0 260 175"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa mặt phẳng (P) đi qua điểm M0 và nhận vectơ pháp tuyến n vuông góc với (P)"
        >
          {/* Mặt phẳng (P) dạng hình bình hành */}
          <polygon points="24,132 184,132 238,76 78,76" fill="#dbeafe" fillOpacity="0.55" stroke="#004d95" strokeWidth="2" />
          {/* Điểm M0(128, 106) và điểm M(176, 106) thuộc (P) */}
          <line x1="128" y1="106" x2="128" y2="26" stroke="#dc2626" strokeWidth="2.4" />
          <polygon points="128,22 124,31 132,31" fill="#dc2626" />
          <line x1="128" y1="106" x2="178" y2="106" stroke="#059669" strokeWidth="2" />
          <polygon points="182,106 174,102.5 174,109.5" fill="#059669" />
          <polyline points="128,94 140,94 140,106" fill="none" stroke="#334155" strokeWidth="1.3" />
          <circle cx="128" cy="106" r="3" fill="#0f172a" />

          <text x="136" y="42" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#dc2626">n(A; B; C)</text>
          <text x="112" y="118" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">M₀</text>
          <text x="184" y="118" fontSize="12" fontStyle="italic" fontWeight="800" fill="#059669">M</text>
          <text x="42" y="122" fontSize="12.5" fontWeight="800" fill="#004d95">(P)</text>
        </svg>
      );

    case "t12-c5-b15-theory":
      return (
        <svg
          viewBox="0 0 260 150"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa đường thẳng Delta đi qua điểm A và nhận vectơ chỉ phương u"
        >
          {/* Đường thẳng Delta */}
          <line x1="22" y1="122" x2="238" y2="34" stroke="#004d95" strokeWidth="2.3" />
          <circle cx="96" cy="92" r="3.5" fill="#0f172a" />
          {/* Vectơ chỉ phương u song song Delta */}
          <line x1="82" y1="64" x2="174" y2="26" stroke="#dc2626" strokeWidth="2.4" />
          <polygon points="178,24 168,24 172,31" fill="#dc2626" />

          <text x="98" y="110" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">A(x₀; y₀; z₀)</text>
          <text x="128" y="34" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">u(a; b; c)</text>
          <text x="226" y="54" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#004d95">Δ</text>
        </svg>
      );

    case "t12-c5-b15-5-19-prompt":
      return (
        <svg
          viewBox="0 0 230 185"
          className="w-full max-w-[215px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.32: Cây cột OA cao 6 m trên trục Oz và bóng OA' dài 3 m theo hướng S60°E"
        >
          {/* O(92, 108), Oz lên (92, 22), Ox xuống-trái (42, 156), Oy sang phải (206, 108) */}
          <line x1="92" y1="108" x2="40" y2="158" stroke="#0f172a" strokeWidth="1.5" />
          <polygon points="37,161 45,158 40,153" fill="#0f172a" />
          <line x1="92" y1="108" x2="206" y2="108" stroke="#0f172a" strokeWidth="1.5" />
          <polygon points="210,108 202,104.5 202,111.5" fill="#0f172a" />
          <line x1="92" y1="108" x2="92" y2="22" stroke="#0f172a" strokeWidth="1.5" />
          <polygon points="92,18 88.5,26 95.5,26" fill="#0f172a" />

          {/* Cột OA màu xanh đậm và bóng OA' hướng S60°E */}
          <line x1="92" y1="108" x2="92" y2="54" stroke="#004d95" strokeWidth="3.2" />
          <line x1="92" y1="108" x2="152" y2="150" stroke="#0284c7" strokeWidth="2.4" />
          {/* Tia nắng AA' màu cam */}
          <line x1="92" y1="54" x2="152" y2="150" stroke="#f59e0b" strokeWidth="1.8" strokeDasharray="4 3" />

          <text x="98" y="25" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">z</text>
          <text x="34" y="174" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">x (S)</text>
          <text x="202" y="124" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">y (E)</text>
          <text x="77" y="106" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">O</text>
          <text x="98" y="58" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">A (6 m)</text>
          <text x="156" y="158" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0284c7">A&apos;</text>
          <text x="88" y="138" fontSize="10.5" fontWeight="700" fill="#0284c7">60°</text>
          <text x="128" y="124" fontSize="10.5" fontWeight="700" fill="#0284c7">30°</text>
        </svg>
      );

    case "t12-c5-b16-5-24-prompt":
      return (
        <svg
          viewBox="0 0 240 180"
          className="w-full max-w-[225px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.39: Bể hình lập phương cạnh 1 m đặt nghiêng có mặt nước hình bình hành ABCD"
        >
          {/* Khối lập phương đặt nghiêng nhẹ 12° */}
          <g transform="rotate(11 120 95)">
            <rect x="64" y="42" width="102" height="102" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
            <polygon points="64,42 94,20 196,20 166,42" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.6" />
            <polygon points="166,42 196,20 196,122 166,144" fill="#e2e8f0" fillOpacity="0.5" stroke="#0f172a" strokeWidth="1.6" />
            {/* Mặt nước nằm ngang cắt thành hình bình hành ABCD */}
            <polygon points="64,96 94,74 196,60 166,82" fill="#38bdf8" fillOpacity="0.65" stroke="#0284c7" strokeWidth="1.8" />
            <polygon points="64,96 166,82 166,144 64,144" fill="#38bdf8" fillOpacity="0.45" stroke="#0284c7" strokeWidth="1.4" />
            <polygon points="166,82 196,60 196,122 166,144" fill="#0ea5e9" fillOpacity="0.45" stroke="#0284c7" strokeWidth="1.4" />
          </g>
          <text x="50" y="94" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">A</text>
          <text x="84" y="68" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">B</text>
          <text x="204" y="76" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">C</text>
          <text x="170" y="96" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">D</text>
          <text x="108" y="168" fontSize="11.5" fontWeight="700" fill="#004d95" textAnchor="middle">1 m</text>
        </svg>
      );

    case "t12-c5-b17-theory":
      return (
        <svg
          viewBox="0 0 240 185"
          className="w-full max-w-[225px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa mặt cầu tâm I(a; b; c) bán kính R và điểm M(x; y; z) nằm trên mặt cầu"
        >
          <circle cx="120" cy="94" r="68" fill="#e0f2fe" fillOpacity="0.45" stroke="#004d95" strokeWidth="2.1" />
          <path d="M 52,94 A 68,20 0 0,0 188,94" fill="none" stroke="#004d95" strokeWidth="1.7" />
          <path d="M 52,94 A 68,20 0 0,1 188,94" fill="none" stroke="#004d95" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="120" y1="94" x2="168" y2="46" stroke="#dc2626" strokeWidth="2.1" />
          <circle cx="120" cy="94" r="3" fill="#0f172a" />
          <circle cx="168" cy="46" r="3" fill="#dc2626" />
          <text x="86" y="109" fontSize="11.5" fontWeight="800" fill="#0f172a">I(a; b; c)</text>
          <text x="172" y="42" fontSize="11.5" fontWeight="800" fill="#dc2626">M(x; y; z)</text>
          <text x="136" y="68" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#dc2626">R</text>
        </svg>
      );

    case "t12-c5-end-5-52-prompt":
      return (
        <svg
          viewBox="0 0 220 205"
          className="w-full max-w-[205px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.45c: Mô hình hình học đường chân trời với mặt cầu tâm O, người quan sát B và tiếp tuyến BA vuông góc OA"
        >
          {/* Mặt cầu tâm O(110, 134), R = 56; người quan sát B(110, 22) => OB = 112 (tỉ lệ 2:1)
              Điểm tiếp xúc A nằm ở y = 134 - 56^2/112 = 106, x = 110 - sqrt(56^2 - 28^2) = 61.5 */}
          <circle cx="110" cy="134" r="56" fill="#f0f9ff" stroke="#0f172a" strokeWidth="1.9" />
          {/* Đường chân trời (đường tròn tiếp xúc) */}
          <path d="M 61.5,106 A 48.5,12 0 0,0 158.5,106" fill="none" stroke="#dc2626" strokeWidth="1.8" />
          <path d="M 61.5,106 A 48.5,12 0 0,1 158.5,106" fill="none" stroke="#dc2626" strokeWidth="1.2" strokeDasharray="3 3" />
          {/* Hình nón tiếp tuyến từ B */}
          <line x1="110" y1="22" x2="61.5" y2="106" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="110" y1="22" x2="158.5" y2="106" stroke="#0f172a" strokeWidth="1.7" />
          {/* Bán kính OA và đoạn OB */}
          <line x1="110" y1="134" x2="61.5" y2="106" stroke="#004d95" strokeWidth="1.8" />
          <line x1="110" y1="22" x2="110" y2="134" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <circle cx="110" cy="134" r="2.8" fill="#0f172a" />
          <circle cx="110" cy="22" r="2.8" fill="#dc2626" />
          <circle cx="61.5" cy="106" r="2.8" fill="#004d95" />

          <text x="106" y="15" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#dc2626">B</text>
          <text x="45" y="108" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#004d95">A</text>
          <text x="116" y="144" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0f172a">O</text>
          <text x="68" y="62" fontSize="12" fontWeight="800" fill="#dc2626">?</text>
        </svg>
      );

    case "t12-c6-b18-theory":
      return (
        <svg
          viewBox="0 0 280 205"
          className="w-full max-w-[270px] h-auto mx-auto"
          role="img"
          aria-label="Sơ đồ hình cây minh họa công thức nhân xác suất"
        >
          {/* Nhánh cấp 1 từ O(140, 26) */}
          <line x1="140" y1="26" x2="76" y2="92" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="140" y1="26" x2="204" y2="92" stroke="#0f172a" strokeWidth="1.8" />
          {/* Nhánh cấp 2 từ A(76, 92) */}
          <line x1="76" y1="92" x2="40" y2="160" stroke="#004d95" strokeWidth="1.8" />
          <line x1="76" y1="92" x2="112" y2="160" stroke="#0284c7" strokeWidth="1.8" />
          {/* Nhánh cấp 2 từ A ngang (204, 92) */}
          <line x1="204" y1="92" x2="168" y2="160" stroke="#004d95" strokeWidth="1.8" />
          <line x1="204" y1="92" x2="240" y2="160" stroke="#0284c7" strokeWidth="1.8" />

          {/* Các nút tròn */}
          <circle cx="140" cy="26" r="4.2" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="76" cy="92" r="4.2" fill="#0f172a" />
          <circle cx="204" cy="92" r="4.2" fill="#0284c7" />
          <circle cx="40" cy="160" r="3.8" fill="#004d95" />
          <circle cx="112" cy="160" r="3.8" fill="#0284c7" />
          <circle cx="168" cy="160" r="3.8" fill="#004d95" />
          <circle cx="240" cy="160" r="3.8" fill="#0284c7" />

          {/* Nhãn đỉnh */}
          <text x="140" y="16" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">O</text>
          <text x="61" y="95" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0f172a">A</text>
          <text x="215" y="95" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#0284c7">Ā</text>

          {/* Xác suất nhánh cấp 1 */}
          <text x="98" y="54" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="end">P(A)</text>
          <text x="182" y="54" fontSize="10.5" fontWeight="700" fill="#0284c7" textAnchor="start">P(Ā)</text>

          {/* Xác suất nhánh cấp 2 */}
          <text x="48" y="128" fontSize="9.8" fontWeight="700" fill="#004d95" textAnchor="end">P(B|A)</text>
          <text x="103" y="128" fontSize="9.8" fontWeight="700" fill="#0284c7" textAnchor="start">P(B̄|A)</text>
          <text x="176" y="128" fontSize="9.8" fontWeight="700" fill="#004d95" textAnchor="end">P(B|Ā)</text>
          <text x="230" y="128" fontSize="9.8" fontWeight="700" fill="#0284c7" textAnchor="start">P(B̄|Ā)</text>

          {/* Kết quả lá */}
          <text x="40" y="177" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#004d95" textAnchor="middle">B</text>
          <text x="112" y="177" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7" textAnchor="middle">B̄</text>
          <text x="168" y="177" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#004d95" textAnchor="middle">B</text>
          <text x="240" y="177" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7" textAnchor="middle">B̄</text>

          <text x="40" y="194" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">AB</text>
          <text x="112" y="194" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">AB̄</text>
          <text x="168" y="194" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">ĀB</text>
          <text x="240" y="194" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">ĀB̄</text>
        </svg>
      );

    case "t12-c6-b18-6-5-sol":
      return (
        <svg
          viewBox="0 0 320 210"
          className="w-full max-w-[310px] h-auto mx-auto"
          role="img"
          aria-label="Sơ đồ hình cây minh họa Bài 6.5: hai thí nghiệm liên tiếp của bạn An"
        >
          {/* Nhánh cấp 1 */}
          <line x1="160" y1="24" x2="86" y2="88" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="160" y1="24" x2="234" y2="88" stroke="#0f172a" strokeWidth="1.8" />
          {/* Nhánh cấp 2 */}
          <line x1="86" y1="88" x2="46" y2="154" stroke="#004d95" strokeWidth="1.9" />
          <line x1="86" y1="88" x2="126" y2="154" stroke="#dc2626" strokeWidth="1.9" />
          <line x1="234" y1="88" x2="194" y2="154" stroke="#004d95" strokeWidth="1.8" />
          <line x1="234" y1="88" x2="274" y2="154" stroke="#dc2626" strokeWidth="1.9" />

          {/* Các nút */}
          <circle cx="160" cy="24" r="4" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="86" cy="88" r="4" fill="#0f172a" />
          <circle cx="234" cy="88" r="4" fill="#64748b" />
          <circle cx="46" cy="154" r="3.8" fill="#004d95" />
          <circle cx="126" cy="154" r="3.8" fill="#dc2626" />
          <circle cx="194" cy="154" r="3.8" fill="#004d95" />
          <circle cx="274" cy="154" r="3.8" fill="#dc2626" />

          {/* Nhãn nút & xác suất */}
          <text x="160" y="15" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">O</text>
          <text x="115" y="50" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="end">0,7</text>
          <text x="205" y="50" fontSize="11" fontWeight="700" fill="#64748b" textAnchor="start">0,3</text>
          <text x="72" y="92" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">A</text>
          <text x="244" y="92" fontSize="12" fontStyle="italic" fontWeight="800" fill="#64748b">Ā</text>

          <text x="58" y="122" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="end">0,9</text>
          <text x="114" y="122" fontSize="11" fontWeight="700" fill="#dc2626" textAnchor="start">0,1</text>
          <text x="206" y="122" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="end">0,4</text>
          <text x="262" y="122" fontSize="11" fontWeight="700" fill="#dc2626" textAnchor="start">0,6</text>

          {/* Lá */}
          <text x="46" y="172" fontSize="11" fontWeight="700" fill="#004d95" textAnchor="middle">AB</text>
          <text x="46" y="190" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="middle">0,63</text>

          <text x="126" y="172" fontSize="11" fontWeight="700" fill="#dc2626" textAnchor="middle">AB̄</text>
          <text x="126" y="190" fontSize="10.5" fontWeight="700" fill="#dc2626" textAnchor="middle">0,07</text>

          <text x="194" y="172" fontSize="11" fontWeight="700" fill="#334155" textAnchor="middle">ĀB</text>
          <text x="194" y="190" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">0,12</text>

          <text x="274" y="172" fontSize="11" fontWeight="700" fill="#dc2626" textAnchor="middle">ĀB̄</text>
          <text x="274" y="190" fontSize="10.5" fontWeight="700" fill="#dc2626" textAnchor="middle">0,18</text>
        </svg>
      );

    case "t12-c6-b19-theory":
      return (
        <svg
          viewBox="0 0 280 205"
          className="w-full max-w-[270px] h-auto mx-auto"
          role="img"
          aria-label="Sơ đồ hình cây minh họa công thức xác suất toàn phần và công thức Bayes"
        >
          {/* Nhánh cấp 1 từ O(140, 24) */}
          <line x1="140" y1="24" x2="76" y2="88" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="140" y1="24" x2="204" y2="88" stroke="#004d95" strokeWidth="2.1" />
          {/* Nhánh cấp 2 dẫn đến B (nổi bật) và B ngang (mờ hơn) */}
          <line x1="76" y1="88" x2="40" y2="154" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="76" y1="88" x2="112" y2="154" stroke="#94a3b8" strokeWidth="1.5" />
          <line x1="204" y1="88" x2="168" y2="154" stroke="#004d95" strokeWidth="2.2" />
          <line x1="204" y1="88" x2="240" y2="154" stroke="#94a3b8" strokeWidth="1.5" />

          {/* Các nút */}
          <circle cx="140" cy="24" r="4.2" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="76" cy="88" r="4.2" fill="#dc2626" />
          <circle cx="204" cy="88" r="4.2" fill="#004d95" />
          <circle cx="40" cy="154" r="4" fill="#dc2626" />
          <circle cx="112" cy="154" r="3.5" fill="#94a3b8" />
          <circle cx="168" cy="154" r="4" fill="#004d95" />
          <circle cx="240" cy="154" r="3.5" fill="#94a3b8" />

          {/* Nhãn */}
          <text x="140" y="15" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">O</text>
          <text x="98" y="52" fontSize="10.5" fontWeight="700" fill="#dc2626" textAnchor="end">P(A)</text>
          <text x="182" y="52" fontSize="10.5" fontWeight="700" fill="#004d95" textAnchor="start">P(Ā)</text>
          <text x="61" y="92" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">A</text>
          <text x="215" y="92" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">Ā</text>

          <text x="48" y="124" fontSize="9.8" fontWeight="700" fill="#dc2626" textAnchor="end">P(B|A)</text>
          <text x="103" y="124" fontSize="9.5" fontWeight="600" fill="#64748b" textAnchor="start">P(B̄|A)</text>
          <text x="176" y="124" fontSize="9.8" fontWeight="700" fill="#004d95" textAnchor="end">P(B|Ā)</text>
          <text x="230" y="124" fontSize="9.5" fontWeight="600" fill="#64748b" textAnchor="start">P(B̄|Ā)</text>

          <text x="40" y="172" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626" textAnchor="middle">B</text>
          <text x="112" y="172" fontSize="11" fontStyle="italic" fontWeight="600" fill="#64748b" textAnchor="middle">B̄</text>
          <text x="168" y="172" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95" textAnchor="middle">B</text>
          <text x="240" y="172" fontSize="11" fontStyle="italic" fontWeight="600" fill="#64748b" textAnchor="middle">B̄</text>

          <text x="40" y="191" fontSize="10.5" fontWeight="800" fill="#dc2626" textAnchor="middle">AB</text>
          <text x="168" y="191" fontSize="10.5" fontWeight="800" fill="#004d95" textAnchor="middle">ĀB</text>
        </svg>
      );

    case "t12-c6-b19-6-9-sol":
      return (
        <svg
          viewBox="0 0 320 212"
          className="w-full max-w-[310px] h-auto mx-auto"
          role="img"
          aria-label="Sơ đồ hình cây minh họa Bài 6.9: xác suất linh kiện điện tử không được đóng dấu OTK"
        >
          {/* Nhánh cấp 1 */}
          <line x1="160" y1="24" x2="86" y2="88" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="160" y1="24" x2="234" y2="88" stroke="#0f172a" strokeWidth="1.8" />
          {/* Nhánh cấp 2 (tô đỏ 2 nhánh dẫn đến B ngang: không đóng dấu OTK) */}
          <line x1="86" y1="88" x2="46" y2="154" stroke="#94a3b8" strokeWidth="1.6" />
          <line x1="86" y1="88" x2="126" y2="154" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="234" y1="88" x2="194" y2="154" stroke="#94a3b8" strokeWidth="1.6" />
          <line x1="234" y1="88" x2="274" y2="154" stroke="#dc2626" strokeWidth="2.2" />

          {/* Các nút */}
          <circle cx="160" cy="24" r="4" fill="#f59e0b" stroke="#0f172a" strokeWidth="1.2" />
          <circle cx="86" cy="88" r="4" fill="#0f172a" />
          <circle cx="234" cy="88" r="4" fill="#0f172a" />
          <circle cx="46" cy="154" r="3.6" fill="#64748b" />
          <circle cx="126" cy="154" r="4" fill="#dc2626" />
          <circle cx="194" cy="154" r="3.6" fill="#64748b" />
          <circle cx="274" cy="154" r="4" fill="#dc2626" />

          {/* Nhãn & xác suất */}
          <text x="160" y="15" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">O</text>
          <text x="115" y="50" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="end">0,8</text>
          <text x="205" y="50" fontSize="11" fontWeight="700" fill="#0f172a" textAnchor="start">0,2</text>
          <text x="72" y="92" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">A</text>
          <text x="244" y="92" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">Ā</text>

          <text x="58" y="122" fontSize="11" fontWeight="600" fill="#64748b" textAnchor="end">0,99</text>
          <text x="114" y="122" fontSize="11" fontWeight="800" fill="#dc2626" textAnchor="start">0,01</text>
          <text x="206" y="122" fontSize="11" fontWeight="600" fill="#64748b" textAnchor="end">0,05</text>
          <text x="262" y="122" fontSize="11" fontWeight="800" fill="#dc2626" textAnchor="start">0,95</text>

          {/* Lá */}
          <text x="46" y="172" fontSize="11" fontWeight="600" fill="#64748b" textAnchor="middle">AB</text>
          <text x="46" y="191" fontSize="10.5" fontWeight="600" fill="#64748b" textAnchor="middle">0,792</text>

          <text x="126" y="172" fontSize="11" fontWeight="800" fill="#dc2626" textAnchor="middle">AB̄</text>
          <text x="126" y="191" fontSize="10.5" fontWeight="800" fill="#dc2626" textAnchor="middle">0,008</text>

          <text x="194" y="172" fontSize="11" fontWeight="600" fill="#64748b" textAnchor="middle">ĀB</text>
          <text x="194" y="191" fontSize="10.5" fontWeight="600" fill="#64748b" textAnchor="middle">0,01</text>

          <text x="274" y="172" fontSize="11" fontWeight="800" fill="#dc2626" textAnchor="middle">ĀB̄</text>
          <text x="274" y="191" fontSize="10.5" fontWeight="800" fill="#dc2626" textAnchor="middle">0,19</text>
        </svg>
      );

    case "t11-c1-b1-theory":
      return (
        <svg
          viewBox="0 0 240 220"
          className="w-full max-w-[230px] h-auto mx-auto"
          role="img"
          aria-label="Đường tròn lượng giác biểu diễn cos alpha và sin alpha"
        >
          {/* Trục Ox, Oy */}
          <line x1="20" y1="112" x2="222" y2="112" stroke="#334155" strokeWidth="1.5" />
          <polygon points="222,112 214,108 214,116" fill="#334155" />
          <line x1="120" y1="206" x2="120" y2="14" stroke="#334155" strokeWidth="1.5" />
          <polygon points="120,14 116,22 124,22" fill="#334155" />

          {/* Đường tròn đơn vị R = 74 */}
          <circle cx="120" cy="112" r="74" fill="#fffbeb" fillOpacity="0.45" stroke="#d97706" strokeWidth="2" />

          {/* Điểm M ứng với góc alpha = 52°: x = 120 + 74*cos52 = 165.6, y = 112 - 74*sin52 = 53.7 */}
          <line x1="120" y1="112" x2="165.6" y2="53.7" stroke="#004d95" strokeWidth="2.1" />
          <line x1="165.6" y1="53.7" x2="165.6" y2="112" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="165.6" y1="53.7" x2="120" y2="53.7" stroke="#dc2626" strokeWidth="1.4" strokeDasharray="4 3" />

          {/* Cung góc alpha */}
          <path d="M 146,112 A 26,26 0 0,0 136,91.5" fill="none" stroke="#dc2626" strokeWidth="1.8" />
          <text x="150" y="99" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#dc2626">α</text>

          {/* Các điểm */}
          <circle cx="120" cy="112" r="2.8" fill="#0f172a" />
          <circle cx="194" cy="112" r="3" fill="#0f172a" />
          <circle cx="165.6" cy="53.7" r="3.6" fill="#004d95" />

          {/* Nhãn */}
          <text x="218" y="127" fontSize="12" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="128" y="23" fontSize="12" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="107" y="126" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">O</text>
          <text x="197" y="126" fontSize="11.5" fontWeight="700" fill="#0f172a">A(1;0)</text>
          <text x="171" y="49" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">M</text>
          <text x="165.6" y="126" fontSize="10.5" fontWeight="700" fill="#0284c7" textAnchor="middle">cos α</text>
          <text x="114" y="57" fontSize="10.5" fontWeight="700" fill="#dc2626" textAnchor="end">sin α</text>
        </svg>
      );

    case "t11-c1-b1-1-3-sol":
      return (
        <svg
          viewBox="0 0 260 230"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 1.3: Điểm biểu diễn các góc lượng giác trên đường tròn lượng giác"
        >
          {/* Trục Ox, Oy */}
          <line x1="22" y1="115" x2="238" y2="115" stroke="#334155" strokeWidth="1.5" />
          <polygon points="238,115 230,111 230,119" fill="#334155" />
          <line x1="130" y1="216" x2="130" y2="14" stroke="#334155" strokeWidth="1.5" />
          <polygon points="130,14 126,22 134,22" fill="#334155" />

          {/* Đường tròn đơn vị tâm O(130, 115), R = 78 */}
          <circle cx="130" cy="115" r="78" fill="#f8fafc" stroke="#d97706" strokeWidth="2" />

          {/* M1 (120° = 2pi/3): (130 - 39, 115 - 67.5) = (91, 47.5) */}
          <line x1="130" y1="115" x2="91" y2="47.5" stroke="#004d95" strokeWidth="1.8" />
          <circle cx="91" cy="47.5" r="3.6" fill="#004d95" />
          <text x="84" y="40" fontSize="11.5" fontWeight="800" fill="#004d95" textAnchor="end">M₁ (2π/3)</text>

          {/* M4 (135° = -225°): (130 - 55.2, 115 - 55.2) = (74.8, 59.8) */}
          <line x1="130" y1="115" x2="74.8" y2="59.8" stroke="#7c3aed" strokeWidth="1.8" />
          <circle cx="74.8" cy="59.8" r="3.6" fill="#7c3aed" />
          <text x="68" y="61" fontSize="11" fontWeight="800" fill="#7c3aed" textAnchor="end">M₄ (-225°)</text>

          {/* M3 (150°): (130 - 67.5, 115 - 39) = (62.5, 76) */}
          <line x1="130" y1="115" x2="62.5" y2="76" stroke="#059669" strokeWidth="1.8" />
          <circle cx="62.5" cy="76" r="3.6" fill="#059669" />
          <text x="56" y="81" fontSize="11" fontWeight="800" fill="#059669" textAnchor="end">M₃ (150°)</text>

          {/* M2 (225° = -11pi/4): (130 - 55.2, 115 + 55.2) = (74.8, 170.2) */}
          <line x1="130" y1="115" x2="74.8" y2="170.2" stroke="#dc2626" strokeWidth="1.8" />
          <circle cx="74.8" cy="170.2" r="3.6" fill="#dc2626" />
          <text x="68" y="180" fontSize="11" fontWeight="800" fill="#dc2626" textAnchor="end">M₂ (-11π/4)</text>

          {/* Điểm gốc A và tâm O */}
          <circle cx="130" cy="115" r="2.8" fill="#0f172a" />
          <circle cx="208" cy="115" r="3" fill="#0f172a" />
          <text x="136" y="128" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">O</text>
          <text x="213" y="129" fontSize="11.5" fontWeight="700" fill="#0f172a">A</text>
          <text x="234" y="108" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="137" y="23" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
        </svg>
      );

    case "t11-c1-b3-sin-cos":
      return (
        <svg
          viewBox="0 0 320 175"
          className="w-full max-w-[310px] h-auto mx-auto"
          role="img"
          aria-label="Đồ thị hàm số y = sin x và y = cos x"
        >
          {/* Dải giới hạn y = 1 và y = -1 (Ox ở y = 90, biên độ A = 45) */}
          <line x1="22" y1="45" x2="298" y2="45" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 3" />
          <line x1="22" y1="135" x2="298" y2="135" stroke="#cbd5e1" strokeWidth="1" strokeDasharray="4 3" />

          {/* Trục Ox, Oy (O ở x=160, y=90; 1 đơn vị pi/2 = 30px) */}
          <line x1="18" y1="90" x2="304" y2="90" stroke="#334155" strokeWidth="1.5" />
          <polygon points="304,90 296,86 296,94" fill="#334155" />
          <line x1="160" y1="162" x2="160" y2="14" stroke="#334155" strokeWidth="1.5" />
          <polygon points="160,14 156,22 164,22" fill="#334155" />

          {/* Đồ thị y = sin x (đỏ) trên [-2pi, 2pi] */}
          <path
            d="M 40,90 C 52,90 58,45 70,45 C 82,45 88,90 100,90 C 112,90 118,135 130,135 C 142,135 148,90 160,90 C 172,90 178,45 190,45 C 202,45 208,90 220,90 C 232,90 238,135 250,135 C 262,135 268,90 280,90"
            fill="none"
            stroke="#dc2626"
            strokeWidth="2.2"
          />

          {/* Đồ thị y = cos x (xanh dương) trên [-2pi, 2pi] */}
          <path
            d="M 40,45 C 52,45 58,90 70,90 C 82,90 88,135 100,135 C 112,135 118,90 130,90 C 142,90 148,45 160,45 C 172,45 178,90 190,90 C 202,90 208,135 220,135 C 232,135 238,90 250,90 C 262,90 268,45 280,45"
            fill="none"
            stroke="#004d95"
            strokeWidth="2"
            strokeDasharray="5 2.5"
          />

          {/* Nhãn trục & chú thích */}
          <text x="152" y="48" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="end">1</text>
          <text x="152" y="140" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="end">-1</text>
          <text x="152" y="102" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">O</text>
          <text x="100" y="104" fontSize="10" fontWeight="700" fill="#334155" textAnchor="middle">-π</text>
          <text x="220" y="104" fontSize="10" fontWeight="700" fill="#334155" textAnchor="middle">π</text>
          <text x="280" y="104" fontSize="10" fontWeight="700" fill="#334155" textAnchor="middle">2π</text>
          <text x="300" y="103" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="167" y="23" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">y</text>

          {/* Chú giải nhỏ gọn */}
          <line x1="36" y1="22" x2="54" y2="22" stroke="#dc2626" strokeWidth="2.2" />
          <text x="58" y="26" fontSize="10.5" fontWeight="700" fill="#dc2626">y = sin x</text>
          <line x1="210" y1="22" x2="228" y2="22" stroke="#004d95" strokeWidth="2" strokeDasharray="5 2.5" />
          <text x="232" y="26" fontSize="10.5" fontWeight="700" fill="#004d95">y = cos x</text>
        </svg>
      );

    case "t11-c1-b3-tan-graph":
      return (
        <svg
          viewBox="0 0 300 185"
          className="w-full max-w-[290px] h-auto mx-auto"
          role="img"
          aria-label="Đồ thị hàm số y = tan x với các tiệm cận đứng và giao điểm trục hoành"
        >
          {/* Trục Ox, Oy (O ở x=150, y=95; 1 đơn vị pi/2 = 42px) */}
          <line x1="14" y1="95" x2="288" y2="95" stroke="#334155" strokeWidth="1.5" />
          <polygon points="288,95 280,91 280,99" fill="#334155" />
          <line x1="150" y1="175" x2="150" y2="12" stroke="#334155" strokeWidth="1.5" />
          <polygon points="150,12 146,20 154,20" fill="#334155" />

          {/* Các đường tiệm cận đứng x = -3pi/2 (24), -pi/2 (108), pi/2 (192), 3pi/2 (276) */}
          {[24, 108, 192, 276].map((x) => (
            <line key={x} x1={x} y1="18" x2={x} y2="172" stroke="#10b981" strokeWidth="1.3" strokeDasharray="4 3" />
          ))}

          {/* 3 nhánh chính của y = tan x tại tâm x = 66 (-pi), 150 (0), 234 (pi) */}
          {[66, 150, 234].map((cx) => (
            <path
              key={cx}
              d={`M ${cx - 34},170 C ${cx - 28},125 ${cx - 12},105 ${cx},95 C ${cx + 12},85 ${cx + 28},65 ${cx + 34},20`}
              fill="none"
              stroke="#004d95"
              strokeWidth="2.1"
            />
          ))}

          {/* Giao điểm trục hoành x = -pi, 0, pi */}
          <circle cx="66" cy="95" r="3.4" fill="#dc2626" />
          <circle cx="150" cy="95" r="3.4" fill="#dc2626" />
          <circle cx="234" cy="95" r="3.4" fill="#dc2626" />

          {/* Nhãn */}
          <text x="66" y="111" fontSize="10.5" fontWeight="800" fill="#dc2626" textAnchor="middle">-π</text>
          <text x="142" y="109" fontSize="10.5" fontStyle="italic" fontWeight="800" fill="#dc2626" textAnchor="end">O</text>
          <text x="234" y="111" fontSize="10.5" fontWeight="800" fill="#dc2626" textAnchor="middle">π</text>
          <text x="108" y="111" fontSize="9.5" fontWeight="700" fill="#059669" textAnchor="middle">-π/2</text>
          <text x="192" y="111" fontSize="9.5" fontWeight="700" fill="#059669" textAnchor="middle">π/2</text>
          <text x="284" y="88" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="157" y="21" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
        </svg>
      );

    case "t11-c1-end-1-36-prompt":
      return (
        <svg
          viewBox="0 0 240 205"
          className="w-full max-w-[230px] h-auto mx-auto"
          role="img"
          aria-label="Hình 1.26: Tia sáng khúc xạ và phản xạ tại mặt phân cách không khí và nước"
        >
          {/* Môi trường 2 (nước) màu xanh nhạt */}
          <rect x="20" y="96" width="200" height="88" fill="#e0f2fe" />
          {/* Mặt phân cách */}
          <line x1="20" y1="96" x2="220" y2="96" stroke="#0f172a" strokeWidth="1.6" />
          {/* Pháp tuyến N - N' nét đứt */}
          <line x1="120" y1="16" x2="120" y2="186" stroke="#334155" strokeWidth="1.4" strokeDasharray="4 3" />

          {/* Tia tới SI (góc i = 50° so với pháp tuyến) */}
          <line x1="42" y1="30" x2="120" y2="96" stroke="#dc2626" strokeWidth="2.1" />
          <polygon points="81,63 72,61 77,55" fill="#dc2626" />

          {/* Tia phản xạ IS' */}
          <line x1="120" y1="96" x2="198" y2="30" stroke="#f59e0b" strokeWidth="2" />
          <polygon points="163,60 154,62 159,68" fill="#f59e0b" />

          {/* Tia khúc xạ IR (góc r = 35° so với pháp tuyến) */}
          <line x1="120" y1="96" x2="180" y2="182" stroke="#0284c7" strokeWidth="2.1" />
          <polygon points="154,145 146,140 152,135" fill="#0284c7" />

          {/* Cung góc i, i', r */}
          <path d="M 102,81 A 23,23 0 0,1 120,73" fill="none" stroke="#dc2626" strokeWidth="1.5" />
          <path d="M 120,73 A 23,23 0 0,1 138,81" fill="none" stroke="#f59e0b" strokeWidth="1.5" />
          <path d="M 120,122 A 26,26 0 0,0 135,117" fill="none" stroke="#dc2626" strokeWidth="1.8" />

          {/* Nhãn */}
          <text x="34" y="29" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0284c7">S</text>
          <text x="198" y="26" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0284c7">S′</text>
          <text x="184" y="182" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0284c7">R</text>
          <text x="108" y="24" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">N</text>
          <text x="104" y="180" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">N′</text>
          <text x="111" y="109" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">I</text>
          <text x="106" y="72" fontSize="11" fontStyle="italic" fontWeight="700" fill="#dc2626">i</text>
          <text x="129" y="72" fontSize="11" fontStyle="italic" fontWeight="700" fill="#d97706">i′</text>
          <text x="127" y="133" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">r</text>

          {/* Kí hiệu môi trường 1, 2 */}
          <circle cx="32" cy="82" r="9" fill="#ffffff" stroke="#0284c7" strokeWidth="1.2" />
          <text x="32" y="86" fontSize="10.5" fontWeight="700" fill="#0284c7" textAnchor="middle">1</text>
          <circle cx="32" cy="112" r="9" fill="#ffffff" stroke="#0284c7" strokeWidth="1.2" />
          <text x="32" y="116" fontSize="10.5" fontWeight="700" fill="#0284c7" textAnchor="middle">2</text>
        </svg>
      );

    case "t11-c2-end-2-32-prompt":
      return (
        <svg
          viewBox="0 0 330 116"
          className="w-full max-w-[330px] h-auto mx-auto"
          role="img"
          aria-label="Hình 2.1: Quá trình chia hình vuông thành 9 phần và tô màu xanh ô chính giữa"
        >
          {/* Bước 1 (x = 12..102, size = 90) */}
          <rect x="12" y="12" width="90" height="90" fill="#fde68a" stroke="#0284c7" strokeWidth="1.2" />
          <rect x="42" y="42" width="30" height="30" fill="#0284c7" />
          {[42, 72].map((p) => (
            <g key={`b1-${p}`}>
              <line x1={p} y1="12" x2={p} y2="102" stroke="#0284c7" strokeWidth="0.9" />
              <line x1="12" y1={p} x2="102" y2={p} stroke="#0284c7" strokeWidth="0.9" />
            </g>
          ))}

          {/* Bước 2 (x = 120..210, size = 90) */}
          <rect x="120" y="12" width="90" height="90" fill="#fde68a" stroke="#0284c7" strokeWidth="1.2" />
          <rect x="150" y="42" width="30" height="30" fill="#0284c7" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) =>
              r === 1 && c === 1 ? null : (
                <rect
                  key={`b2-${r}-${c}`}
                  x={120 + c * 30 + 10}
                  y={12 + r * 30 + 10}
                  width="10"
                  height="10"
                  fill="#0284c7"
                />
              )
            )
          )}
          {[150, 180].map((p) => (
            <line key={`b2v-${p}`} x1={p} y1="12" x2={p} y2="102" stroke="#0284c7" strokeWidth="0.8" />
          ))}
          {[42, 72].map((p) => (
            <line key={`b2h-${p}`} x1="120" y1={p} x2="210" y2={p} stroke="#0284c7" strokeWidth="0.8" />
          ))}

          {/* Bước 3 (x = 228..318, size = 90) */}
          <rect x="228" y="12" width="90" height="90" fill="#fde68a" stroke="#0284c7" strokeWidth="1.2" />
          <rect x="258" y="42" width="30" height="30" fill="#0284c7" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) =>
              r === 1 && c === 1 ? null : (
                <g key={`b3-${r}-${c}`}>
                  <rect
                    x={228 + c * 30 + 10}
                    y={12 + r * 30 + 10}
                    width="10"
                    height="10"
                    fill="#0284c7"
                  />
                  {[0, 1, 2].map((sr) =>
                    [0, 1, 2].map((sc) =>
                      sr === 1 && sc === 1 ? null : (
                        <rect
                          key={`b3s-${r}-${c}-${sr}-${sc}`}
                          x={228 + c * 30 + sc * 10 + 3.3}
                          y={12 + r * 30 + sr * 10 + 3.3}
                          width="3.4"
                          height="3.4"
                          fill="#0284c7"
                        />
                      )
                    )
                  )}
                </g>
              )
            )
          )}
        </svg>
      );

    case "t11-c4-b10-theory":
      return (
        <svg
          viewBox="0 0 260 185"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Hình chóp tứ giác S.ABCD chuẩn hình học không gian"
        >
          {/* Đáy ABCD: A(42,126), B(84,166), C(172,166), D(224,116); Đỉnh S(120,24) */}
          {/* Cạnh khuất AD nét đứt */}
          <line x1="42" y1="126" x2="224" y2="116" stroke="#334155" strokeWidth="1.5" strokeDasharray="5 4" />
          {/* Cạnh thấy đáy AB, BC, CD */}
          <line x1="42" y1="126" x2="84" y2="166" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="84" y1="166" x2="172" y2="166" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="172" y1="166" x2="224" y2="116" stroke="#0f172a" strokeWidth="1.8" />
          {/* Các cạnh bên SA, SB, SC, SD */}
          <line x1="120" y1="24" x2="42" y2="126" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="120" y1="24" x2="84" y2="166" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="120" y1="24" x2="172" y2="166" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="120" y1="24" x2="224" y2="116" stroke="#0f172a" strokeWidth="1.8" />

          {/* Các đỉnh */}
          <circle cx="120" cy="24" r="2.8" fill="#004d95" />
          <text x="116" y="16" fontSize="12.5" fontStyle="italic" fontWeight="800" fill="#004d95">S</text>
          <text x="27" y="130" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="73" y="180" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="176" y="180" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="229" y="118" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
        </svg>
      );

    case "t11-c4-b10-4-4-sol":
      return (
        <svg
          viewBox="0 0 290 215"
          className="w-full max-w-[280px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.4: Hình chóp S.ABCD, N là giao điểm AB và CD, giao tuyến MN của (ABM) và (SCD)"
        >
          {/* Đáy ABCD: A(34,122), B(84,154), C(164,154), D(204,116); N = AB ∩ CD = (146,194); S(112,24); M trên SC = (138,89) */}
          <line x1="34" y1="122" x2="204" y2="116" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="34" y1="122" x2="84" y2="154" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="84" y1="154" x2="164" y2="154" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="164" y1="154" x2="204" y2="116" stroke="#0f172a" strokeWidth="1.8" />
          {/* Kéo dài AB và CD cắt nhau tại N(146,194) */}
          <line x1="84" y1="154" x2="146" y2="194" stroke="#0284c7" strokeWidth="1.6" />
          <line x1="164" y1="154" x2="146" y2="194" stroke="#0284c7" strokeWidth="1.6" />

          {/* Các cạnh bên */}
          <line x1="112" y1="24" x2="34" y2="122" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="112" y1="24" x2="84" y2="154" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="112" y1="24" x2="164" y2="154" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="112" y1="24" x2="204" y2="116" stroke="#0f172a" strokeWidth="1.8" />

          {/* Mặt phẳng (ABM): AM nét đứt, BM nét liền */}
          <line x1="34" y1="122" x2="138" y2="89" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="84" y1="154" x2="138" y2="89" stroke="#0284c7" strokeWidth="1.6" />

          {/* Giao tuyến MN nét liền màu đỏ */}
          <line x1="138" y1="89" x2="146" y2="194" stroke="#dc2626" strokeWidth="2.3" />

          <circle cx="138" cy="89" r="3.4" fill="#dc2626" />
          <circle cx="146" cy="194" r="3.4" fill="#dc2626" />
          <text x="108" y="17" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">S</text>
          <text x="20" y="126" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="69" y="164" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="171" y="164" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="209" y="119" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="145" y="87" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">M</text>
          <text x="152" y="204" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">N</text>
        </svg>
      );

    case "t11-c4-b10-4-6-sol":
      return (
        <svg
          viewBox="0 0 290 210"
          className="w-full max-w-[280px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.6: Tứ diện ABCD, giao điểm E của CD với (MNP) và giao tuyến ME của (ACD) với (MNP)"
        >
          {/* Tứ diện ABCD: A(110,22), B(36,128), C(124,180), D(204,124) */}
          {/* M trung điểm AC = (117,101), N trung điểm BC = (80,154), P trên BD với BP = 2DP = (148,125.3) */}
          {/* E = NP ∩ CD: NP qua (80,154) và (148,125.3), CD qua (124,180) và (204,124) => cắt ngoài D tại E(256,88) */}
          <line x1="36" y1="128" x2="204" y2="124" stroke="#334155" strokeWidth="1.5" strokeDasharray="5 4" />
          <line x1="36" y1="128" x2="124" y2="180" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="124" y1="180" x2="204" y2="124" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="110" y1="22" x2="36" y2="128" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="110" y1="22" x2="124" y2="180" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="110" y1="22" x2="204" y2="124" stroke="#0f172a" strokeWidth="1.8" />

          {/* Kéo dài CD đến E(256,88) */}
          <line x1="204" y1="124" x2="256" y2="88" stroke="#0284c7" strokeWidth="1.6" />
          {/* Đường NP kéo dài cắt CD tại E */}
          <line x1="80" y1="154" x2="148" y2="125.3" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="148" y1="125.3" x2="256" y2="88" stroke="#0284c7" strokeWidth="1.6" />
          {/* Cạnh MN, MP của (MNP) */}
          <line x1="117" y1="101" x2="80" y2="154" stroke="#0284c7" strokeWidth="1.7" />
          <line x1="117" y1="101" x2="148" y2="125.3" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="4 3" />

          {/* Giao tuyến ME màu đỏ */}
          <line x1="117" y1="101" x2="256" y2="88" stroke="#dc2626" strokeWidth="2.3" />

          <circle cx="117" cy="101" r="3.4" fill="#dc2626" />
          <circle cx="80" cy="154" r="3.2" fill="#0284c7" />
          <circle cx="148" cy="125.3" r="3.2" fill="#0284c7" />
          <circle cx="256" cy="88" r="3.6" fill="#dc2626" />

          <text x="106" y="15" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">A</text>
          <text x="21" y="132" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="120" y="196" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="208" y="137" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="102" y="99" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">M</text>
          <text x="65" y="166" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">N</text>
          <text x="148" y="118" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0284c7">P</text>
          <text x="262" y="91" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">E</text>
        </svg>
      );

    case "t11-c4-b11-theory":
      return (
        <svg
          viewBox="0 0 270 175"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.25: Giao tuyến m của hai mặt phẳng (SAB) và (SCD) qua S song song với AB và CD"
        >
          {/* Đáy hình bình hành ABCD: D(24,104), C(172,104), B(236,154), A(88,154); S(114,32) */}
          <line x1="24" y1="104" x2="172" y2="104" stroke="#334155" strokeWidth="1.5" strokeDasharray="5 4" />
          <line x1="24" y1="104" x2="88" y2="154" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="88" y1="154" x2="236" y2="154" stroke="#004d95" strokeWidth="2.1" />
          <line x1="172" y1="104" x2="236" y2="154" stroke="#0f172a" strokeWidth="1.8" />
          {/* Cạnh bên */}
          <line x1="114" y1="32" x2="24" y2="104" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="114" y1="32" x2="88" y2="154" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="114" y1="32" x2="172" y2="104" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="114" y1="32" x2="236" y2="154" stroke="#0f172a" strokeWidth="1.8" />
          {/* Giao tuyến m qua S song song AB, CD */}
          <line x1="26" y1="32" x2="248" y2="32" stroke="#dc2626" strokeWidth="2.2" />
          <circle cx="114" cy="32" r="3.2" fill="#dc2626" />

          <text x="110" y="23" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">S</text>
          <text x="234" y="24" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">m</text>
          <text x="11" y="108" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="177" y="106" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="74" y="166" fontSize="12" fontStyle="italic" fontWeight="700" fill="#004d95">A</text>
          <text x="240" y="166" fontSize="12" fontStyle="italic" fontWeight="700" fill="#004d95">B</text>
        </svg>
      );

    case "t11-c4-b11-4-11-prompt":
      return (
        <svg
          viewBox="0 0 250 195"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.27: Hình chóp S.ABCD đáy hình bình hành và thiết diện MNPQ qua trung điểm các cạnh bên"
        >
          {/* S(104,22), D(30,130), A(114,174), B(216,174), C(132,130) */}
          {/* Trung điểm: Q(67,76) trên SD, M(109,98) trên SA, N(160,98) trên SB, P(118,76) trên SC */}
          <polygon points="67,76 109,98 160,98 118,76" fill="#fbcfe8" fillOpacity="0.65" />
          {/* Đáy ABCD: DC, CB khuất */}
          <line x1="30" y1="130" x2="132" y2="130" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="132" y1="130" x2="216" y2="174" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="30" y1="130" x2="114" y2="174" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="114" y1="174" x2="216" y2="174" stroke="#0f172a" strokeWidth="1.8" />
          {/* Cạnh bên: SC khuất */}
          <line x1="104" y1="22" x2="132" y2="130" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="104" y1="22" x2="30" y2="130" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="104" y1="22" x2="114" y2="174" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="104" y1="22" x2="216" y2="174" stroke="#0f172a" strokeWidth="1.8" />
          {/* Tứ giác MNPQ */}
          <line x1="67" y1="76" x2="109" y2="98" stroke="#db2777" strokeWidth="2" />
          <line x1="109" y1="98" x2="160" y2="98" stroke="#db2777" strokeWidth="2" />
          <line x1="67" y1="76" x2="118" y2="76" stroke="#db2777" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="118" y1="76" x2="160" y2="98" stroke="#db2777" strokeWidth="1.6" strokeDasharray="4 3" />

          <text x="100" y="15" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">S</text>
          <text x="17" y="134" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="110" y="188" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="220" y="182" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="137" y="135" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="52" y="79" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#db2777">Q</text>
          <text x="95" y="110" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#db2777">M</text>
          <text x="166" y="102" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#db2777">N</text>
          <text x="121" y="71" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#db2777">P</text>
        </svg>
      );

    case "t11-c4-b11-4-13-prompt":
      return (
        <svg
          viewBox="0 0 250 195"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.28: Hình chóp S.ABCD đáy hình thang AB song song CD, M trung điểm SD"
        >
          {/* S(100,20), D(30,132), C(212,132), A(108,176), B(196,176); M trung điểm SD = (65,76); N trung điểm SC = (156,76) */}
          <polygon points="65,76 108,176 196,176" fill="#bae6fd" fillOpacity="0.55" />
          {/* Đáy hình thang ABCD (DC nét đứt) */}
          <line x1="30" y1="132" x2="212" y2="132" stroke="#334155" strokeWidth="1.5" strokeDasharray="5 4" />
          <line x1="30" y1="132" x2="108" y2="176" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="108" y1="176" x2="196" y2="176" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="196" y1="176" x2="212" y2="132" stroke="#0f172a" strokeWidth="1.8" />
          {/* Cạnh bên */}
          <line x1="100" y1="20" x2="30" y2="132" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="100" y1="20" x2="108" y2="176" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="100" y1="20" x2="196" y2="176" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="100" y1="20" x2="212" y2="132" stroke="#0f172a" strokeWidth="1.8" />
          {/* MA, MB, và giao tuyến MN màu đỏ */}
          <line x1="65" y1="76" x2="108" y2="176" stroke="#0284c7" strokeWidth="1.7" />
          <line x1="65" y1="76" x2="196" y2="176" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="65" y1="76" x2="156" y2="76" stroke="#dc2626" strokeWidth="2.1" strokeDasharray="4 3" />

          <circle cx="65" cy="76" r="3.2" fill="#dc2626" />
          <circle cx="156" cy="76" r="3.2" fill="#dc2626" />
          <text x="96" y="14" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">S</text>
          <text x="16" y="136" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="217" y="136" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="103" y="190" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="200" y="188" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="48" y="78" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">M</text>
          <text x="163" y="74" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">N</text>
        </svg>
      );

    case "t11-c4-b12-theory":
      return (
        <svg
          viewBox="0 0 260 155"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa đường thẳng a song song với mặt phẳng (P) khi a song song đường thẳng b nằm trong (P)"
        >
          {/* Mặt phẳng (P) hình bình hành */}
          <polygon points="18,128 72,72 242,72 188,128" fill="#e0f2fe" fillOpacity="0.6" stroke="#0284c7" strokeWidth="1.7" />
          {/* Đường thẳng b nằm trong (P) */}
          <line x1="68" y1="104" x2="206" y2="104" stroke="#004d95" strokeWidth="2.1" />
          {/* Đường thẳng a song song với b phía trên (P) */}
          <line x1="62" y1="36" x2="210" y2="36" stroke="#dc2626" strokeWidth="2.3" />

          <text x="34" y="120" fontSize="11.5" fontWeight="700" fill="#0284c7">(P)</text>
          <text x="212" y="108" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">b</text>
          <text x="215" y="40" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">a</text>
        </svg>
      );

    case "t11-c4-b12-4-19-sol":
      return (
        <svg
          viewBox="0 0 260 198"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.19: Thiết diện hình thang EFGH cắt hình chóp S.ABCD bởi mặt phẳng (P) qua E song song AB, AD"
        >
          {/* S(104,20), D(30,132), C(222,132), A(108,178), B(198,178) */}
          {/* E trên SA (t=0.45): (105.8,91.1); F trên SB: (146.3,91.1); G trên SC: (157.1,70.4); H trên SD: (70.7,70.4) */}
          <polygon points="105.8,91.1 146.3,91.1 157.1,70.4 70.7,70.4" fill="#bae6fd" fillOpacity="0.65" />
          {/* Đáy hình thang (DC nét đứt) */}
          <line x1="30" y1="132" x2="222" y2="132" stroke="#334155" strokeWidth="1.5" strokeDasharray="5 4" />
          <line x1="30" y1="132" x2="108" y2="178" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="108" y1="178" x2="198" y2="178" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="198" y1="178" x2="222" y2="132" stroke="#0f172a" strokeWidth="1.8" />
          {/* Cạnh bên */}
          <line x1="104" y1="20" x2="30" y2="132" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="104" y1="20" x2="108" y2="178" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="104" y1="20" x2="198" y2="178" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="104" y1="20" x2="222" y2="132" stroke="#0f172a" strokeWidth="1.8" />
          {/* Thiết diện EFGH màu đỏ (HG nét đứt) */}
          <line x1="70.7" y1="70.4" x2="105.8" y2="91.1" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="105.8" y1="91.1" x2="146.3" y2="91.1" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="146.3" y1="91.1" x2="157.1" y2="70.4" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="70.7" y1="70.4" x2="157.1" y2="70.4" stroke="#dc2626" strokeWidth="1.7" strokeDasharray="4 3" />

          <text x="100" y="14" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">S</text>
          <text x="16" y="136" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="227" y="136" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="102" y="192" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="202" y="190" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="92" y="103" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">E</text>
          <text x="148" y="104" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">F</text>
          <text x="163" y="72" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">G</text>
          <text x="55" y="72" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">H</text>
        </svg>
      );

    case "t11-c4-b13-theory":
      return (
        <svg
          viewBox="0 0 260 175"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa hai mặt phẳng song song (P) và (Q) qua hai đường thẳng cắt nhau a, b"
        >
          {/* Mặt phẳng (Q) phía dưới */}
          <polygon points="18,158 68,108 242,108 192,158" fill="#e0f2fe" fillOpacity="0.65" stroke="#0284c7" strokeWidth="1.7" />
          {/* Mặt phẳng (P) phía trên */}
          <polygon points="18,86 68,36 242,36 192,86" fill="#fef3c7" fillOpacity="0.65" stroke="#d97706" strokeWidth="1.7" />
          {/* Hai đường thẳng cắt nhau a, b nằm trong (P) */}
          <line x1="68" y1="74" x2="196" y2="52" stroke="#dc2626" strokeWidth="2" />
          <line x1="88" y1="46" x2="176" y2="78" stroke="#004d95" strokeWidth="2" />
          <circle cx="132" cy="63" r="3" fill="#0f172a" />

          <text x="32" y="78" fontSize="11.5" fontWeight="700" fill="#b45309">(P)</text>
          <text x="32" y="150" fontSize="11.5" fontWeight="700" fill="#0284c7">(Q)</text>
          <text x="200" y="55" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">a</text>
          <text x="180" y="81" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">b</text>
        </svg>
      );

    case "t11-c4-b13-4-27-prompt":
      return (
        <svg
          viewBox="0 0 260 198"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.54: Hình hộp ABCD.A'B'C'D' bị cắt bởi mặt phẳng song song với (ABB'A') tạo hình hộp ABNM.A'B'N'M'"
        >
          {/* Đáy trên ABCD: A(42,52), B(94,26), C(222,26), D(170,52) */}
          {/* Đáy dưới A'B'C'D': A'(18,166), B'(70,140), C'(198,140), D'(146,166) */}
          {/* M trên AD (t=0.62): (121.4,52), N trên BC: (173.4,26), M' trên A'D': (97.4,166), N' trên B'C': (149.4,140) */}
          <polygon points="121.4,52 173.4,26 149.4,140 97.4,166" fill="#bae6fd" fillOpacity="0.65" />

          {/* Các cạnh khuất (nét đứt) */}
          <line x1="94" y1="26" x2="70" y2="140" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="18" y1="166" x2="70" y2="140" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="70" y1="140" x2="198" y2="140" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="173.4" y1="26" x2="149.4" y2="140" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="97.4" y1="166" x2="149.4" y2="140" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="4 3" />

          {/* Các cạnh thấy (nét liền) */}
          <polygon points="42,52 94,26 222,26 170,52" fill="none" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="42" y1="52" x2="18" y2="166" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="170" y1="52" x2="146" y2="166" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="222" y1="26" x2="198" y2="140" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="18" y1="166" x2="146" y2="166" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="146" y1="166" x2="198" y2="140" stroke="#0f172a" strokeWidth="1.8" />

          {/* Cạnh thấy của thiết diện MN, MM' */}
          <line x1="121.4" y1="52" x2="173.4" y2="26" stroke="#0284c7" strokeWidth="2.1" />
          <line x1="121.4" y1="52" x2="97.4" y2="166" stroke="#0284c7" strokeWidth="2.1" />

          <text x="27" y="55" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="90" y="19" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="226" y="28" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="174" y="61" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="4" y="175" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A′</text>
          <text x="54" y="137" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">B′</text>
          <text x="203" y="144" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C′</text>
          <text x="148" y="180" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">D′</text>
          <text x="116" y="45" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0284c7">M</text>
          <text x="171" y="19" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0284c7">N</text>
          <text x="89" y="180" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0284c7">M′</text>
          <text x="153" y="136" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0284c7">N′</text>
        </svg>
      );

    case "t11-c4-b14-theory":
      return (
        <svg
          viewBox="0 0 265 185"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa phép chiếu song song lên mặt phẳng (P) theo phương l"
        >
          {/* Mặt phẳng chiếu (P) */}
          <polygon points="18,168 62,110 248,110 204,168" fill="#e0f2fe" fillOpacity="0.6" stroke="#0284c7" strokeWidth="1.7" />
          {/* Đường thẳng phương chiếu l */}
          <line x1="214" y1="16" x2="188" y2="96" stroke="#dc2626" strokeWidth="2" />
          <text x="220" y="34" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">l</text>

          {/* Tam giác ABC phía trên: A(84,32), B(156,28), C(128,74) */}
          <polygon points="84,32 156,28 128,74" fill="#fef3c7" fillOpacity="0.7" stroke="#b45309" strokeWidth="1.7" />
          {/* Tam giác hình chiếu A'B'C' trên (P) dịch theo vector (-26, 80): A'(58,136), B'(130,132), C'(102,154) */}
          <polygon points="58,136 130,132 102,154" fill="#bae6fd" fillOpacity="0.75" stroke="#004d95" strokeWidth="1.9" />

          {/* Các tia chiếu song song */}
          <line x1="84" y1="32" x2="58" y2="136" stroke="#64748b" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="156" y1="28" x2="130" y2="132" stroke="#64748b" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="128" y1="74" x2="102" y2="154" stroke="#64748b" strokeWidth="1.3" strokeDasharray="4 3" />

          <text x="72" y="29" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#b45309">A</text>
          <text x="160" y="27" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#b45309">B</text>
          <text x="134" y="79" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#b45309">C</text>
          <text x="41" y="142" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">A′</text>
          <text x="136" y="137" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">B′</text>
          <text x="106" y="164" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">C′</text>
          <text x="200" y="159" fontSize="11.5" fontWeight="700" fill="#0284c7">(P)</text>
        </svg>
      );

    case "t11-c4-b14-4-31-sol":
      return (
        <svg
          viewBox="0 0 270 190"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.31: Phép chiếu song song biến trọng tâm G của tam giác ABC thành trọng tâm G' của tam giác A'B'C'"
        >
          {/* Mặt phẳng chiếu (P) */}
          <polygon points="16,174 60,114 254,114 210,174" fill="#e0f2fe" fillOpacity="0.55" stroke="#0284c7" strokeWidth="1.6" />
          {/* Tam giác ABC: A(96,22), B(58,76), C(196,64); M(127,70); G(116.7,54) */}
          <polygon points="96,22 58,76 196,64" fill="#fef3c7" fillOpacity="0.55" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="96" y1="22" x2="127" y2="70" stroke="#dc2626" strokeWidth="1.7" />

          {/* Ảnh A'B'C' trên (P): A'(80,126), B'(46,160), C'(184,152); M'(115,156); G'(103.3,146) */}
          <polygon points="80,126 46,160 184,152" fill="#bae6fd" fillOpacity="0.7" stroke="#004d95" strokeWidth="1.8" />
          <line x1="80" y1="126" x2="115" y2="156" stroke="#dc2626" strokeWidth="1.9" />

          {/* Tia chiếu song song */}
          <line x1="96" y1="22" x2="80" y2="126" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="58" y1="76" x2="46" y2="160" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="196" y1="64" x2="184" y2="152" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="116.7" y1="54" x2="103.3" y2="146" stroke="#dc2626" strokeWidth="1.3" strokeDasharray="3 3" />
          <line x1="127" y1="70" x2="115" y2="156" stroke="#0284c7" strokeWidth="1.2" strokeDasharray="3 3" />

          <circle cx="116.7" cy="54" r="3.2" fill="#dc2626" />
          <circle cx="127" cy="70" r="2.8" fill="#0284c7" />
          <circle cx="103.3" cy="146" r="3.4" fill="#dc2626" />
          <circle cx="115" cy="156" r="2.8" fill="#0284c7" />

          <text x="92" y="16" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="44" y="79" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="201" y="67" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="122" y="52" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">G</text>
          <text x="132" y="81" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0284c7">M</text>

          <text x="64" y="129" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">A′</text>
          <text x="31" y="166" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">B′</text>
          <text x="189" y="156" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#004d95">C′</text>
          <text x="90" y="149" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">G′</text>
          <text x="119" y="167" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0284c7">M′</text>
        </svg>
      );

    case "t11-c4-b14-4-32-prompt":
      return (
        <svg
          viewBox="0 0 280 148"
          className="w-full max-w-[270px] h-auto mx-auto"
          role="img"
          aria-label="Hình 4.65: Lục giác ABCDEF có ba đường chéo chính cắt nhau tại trung điểm mỗi đường"
        >
          {/* Tâm O(140,74); F(30,74), C(250,74); A(104,24), D(176,124); B(156,24), E(124,124) */}
          <polygon points="104,24 156,24 250,74 176,124 124,124 30,74" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="30" y1="74" x2="250" y2="74" stroke="#0f172a" strokeWidth="1.5" />
          <line x1="104" y1="24" x2="176" y2="124" stroke="#0f172a" strokeWidth="1.5" />
          <line x1="156" y1="24" x2="124" y2="124" stroke="#0f172a" strokeWidth="1.5" />

          {/* Vạch kí hiệu bằng nhau giống Hình 4.65 */}
          <line x1="82" y1="70" x2="88" y2="78" stroke="#0f172a" strokeWidth="1.4" />
          <line x1="192" y1="70" x2="198" y2="78" stroke="#0f172a" strokeWidth="1.4" />
          <line x1="118" y1="46" x2="125" y2="41" stroke="#0f172a" strokeWidth="1.3" />
          <line x1="120" y1="49" x2="127" y2="44" stroke="#0f172a" strokeWidth="1.3" />
          <line x1="154" y1="98" x2="161" y2="93" stroke="#0f172a" strokeWidth="1.3" />
          <line x1="156" y1="101" x2="163" y2="96" stroke="#0f172a" strokeWidth="1.3" />

          <text x="98" y="17" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0284c7">A</text>
          <text x="155" y="17" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0284c7">B</text>
          <text x="255" y="78" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0284c7">C</text>
          <text x="176" y="139" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0284c7">D</text>
          <text x="114" y="139" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0284c7">E</text>
          <text x="15" y="78" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0284c7">F</text>
        </svg>
      );

    case "t11-c4-b14-4-33-sol":
      return (
        <svg
          viewBox="0 0 265 185"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.33: Hình biểu diễn của hình chóp S.ABCD có đáy hình thang AB song song CD và CD = 3AB"
        >
          {/* S(116,22); Đáy hình thang CD = 3AB: D(24,138), C(240,138) [dài 216]; A(78,168), B(150,168) [dài 72 = 1/3 của 216] */}
          {/* Cạnh đáy khuất DC nét đứt */}
          <line x1="24" y1="138" x2="240" y2="138" stroke="#334155" strokeWidth="1.5" strokeDasharray="5 4" />
          {/* Cạnh đáy thấy DA, AB, BC */}
          <line x1="24" y1="138" x2="78" y2="168" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="78" y1="168" x2="150" y2="168" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="150" y1="168" x2="240" y2="138" stroke="#0f172a" strokeWidth="1.8" />
          {/* Các cạnh bên */}
          <line x1="116" y1="22" x2="24" y2="138" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="116" y1="22" x2="78" y2="168" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="116" y1="22" x2="150" y2="168" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="116" y1="22" x2="240" y2="138" stroke="#0f172a" strokeWidth="1.8" />

          <circle cx="116" cy="22" r="2.8" fill="#004d95" />
          <text x="112" y="15" fontSize="12" fontStyle="italic" fontWeight="800" fill="#004d95">S</text>
          <text x="11" y="142" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="245" y="142" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="66" y="180" fontSize="12" fontStyle="italic" fontWeight="700" fill="#dc2626">A</text>
          <text x="154" y="180" fontSize="12" fontStyle="italic" fontWeight="700" fill="#dc2626">B</text>
          <text x="114" y="181" fontSize="10.5" fontWeight="700" fill="#dc2626" textAnchor="middle">2 cm</text>
          <text x="168" y="132" fontSize="10.5" fontWeight="700" fill="#334155" textAnchor="middle">6 cm</text>
        </svg>
      );

    case "t11-c4-b14-4-34-prompt":
      return (
        <svg
          viewBox="0 0 220 205"
          className="w-full max-w-[205px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.34: Chiếc thang dựa tường và bóng hai thanh chắn AB, CD song song dưới ánh nắng"
        >
          {/* Nền bóng mờ trên tường */}
          <polygon points="104,24 144,24 176,184 128,184" fill="#e2e8f0" fillOpacity="0.65" />
          {/* Hai thanh dọc của thang */}
          <line x1="78" y1="22" x2="48" y2="188" stroke="#b45309" strokeWidth="4.2" strokeLinecap="round" />
          <line x1="118" y1="22" x2="88" y2="188" stroke="#b45309" strokeWidth="4.2" strokeLinecap="round" />
          {/* 6 bậc thang song song */}
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const y = 44 + i * 25;
            const dx = i * 4.5;
            return (
              <line
                key={i}
                x1={74 - dx}
                y1={y}
                x2={114 - dx}
                y2={y + 10}
                stroke="#d97706"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            );
          })}

          {/* Bóng AB và CD song song nhau trên tường */}
          <line x1="112" y1="98" x2="152" y2="108" stroke="#dc2626" strokeWidth="2.3" />
          <line x1="117" y1="132" x2="157" y2="142" stroke="#dc2626" strokeWidth="2.3" />
          <circle cx="112" cy="98" r="2.8" fill="#0f172a" />
          <circle cx="152" cy="108" r="2.8" fill="#0f172a" />
          <circle cx="117" cy="132" r="2.8" fill="#0f172a" />
          <circle cx="157" cy="142" r="2.8" fill="#0f172a" />

          <text x="115" y="92" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0284c7">A</text>
          <text x="155" y="103" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0284c7">B</text>
          <text x="120" y="126" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0284c7">C</text>
          <text x="160" y="137" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0284c7">D</text>
        </svg>
      );

    case "t11-c4-end-4-41-sol":
      return (
        <svg
          viewBox="0 0 285 215"
          className="w-full max-w-[275px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.41: Hình chóp S.ABCD đáy hình thang AB song song CD, giao tuyến SI, SO và Sx"
        >
          {/* S(116,26), D(24,126), C(224,126), A(76,162), B(156,162); I = DA ∩ CB = (114.6, 188.8); O = AC ∩ BD = (120, 146) */}
          <line x1="24" y1="126" x2="224" y2="126" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="24" y1="126" x2="156" y2="162" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="76" y1="162" x2="224" y2="126" stroke="#64748b" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="24" y1="126" x2="76" y2="162" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="76" y1="162" x2="156" y2="162" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="156" y1="162" x2="224" y2="126" stroke="#0f172a" strokeWidth="1.8" />
          {/* Kéo dài DA, CB cắt tại I(115,189) */}
          <line x1="76" y1="162" x2="115" y2="189" stroke="#0284c7" strokeWidth="1.5" />
          <line x1="156" y1="162" x2="115" y2="189" stroke="#0284c7" strokeWidth="1.5" />
          {/* Cạnh bên */}
          <line x1="116" y1="26" x2="24" y2="126" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="116" y1="26" x2="76" y2="162" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="116" y1="26" x2="156" y2="162" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="116" y1="26" x2="224" y2="126" stroke="#0f172a" strokeWidth="1.8" />
          {/* Giao tuyến Sx, SO, SI màu đỏ */}
          <line x1="36" y1="26" x2="236" y2="26" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="116" y1="26" x2="120" y2="146" stroke="#dc2626" strokeWidth="1.8" strokeDasharray="4 3" />
          <line x1="116" y1="26" x2="115" y2="189" stroke="#dc2626" strokeWidth="2" />

          <circle cx="116" cy="26" r="3.2" fill="#dc2626" />
          <circle cx="120" cy="146" r="3" fill="#dc2626" />
          <circle cx="115" cy="189" r="3.2" fill="#dc2626" />
          <text x="112" y="18" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">S</text>
          <text x="240" y="30" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">x</text>
          <text x="11" y="130" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="229" y="130" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="61" y="168" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="163" y="168" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="125" y="144" fontSize="11" fontStyle="italic" fontWeight="800" fill="#dc2626">O</text>
          <text x="121" y="200" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">I</text>
        </svg>
      );

    case "t11-c4-end-4-42-sol":
      return (
        <svg
          viewBox="0 0 265 225"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.42: Lăng trụ ABC.A'B'C', giao điểm K của B'C với (MNP) và tỉ số KB'/KC = 3"
        >
          {/* Đáy trên A'B'C': A'(42,42), B'(114,68), C'(216,36); Đáy dưới ABC: A(42,142), B(114,168), C(216,136) */}
          {/* P trung điểm AA'(42,92), M trung điểm AB(78,155), N trung điểm BC(165,152) */}
          {/* Q trên tia đối BB' với BQ = 50 => Q(114,218); B'C từ (114,68) đến (216,136); QN cắt B'C tại K(190.5,119) */}
          <line x1="42" y1="142" x2="216" y2="136" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <polygon points="42,42 114,68 216,36" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="42" y1="142" x2="114" y2="168" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="114" y1="168" x2="216" y2="136" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="42" y1="42" x2="42" y2="142" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="114" y1="68" x2="114" y2="168" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="216" y1="36" x2="216" y2="136" stroke="#0f172a" strokeWidth="1.8" />

          {/* Kéo dài BB' xuống Q(114,218) và kéo dài PM đến Q */}
          <line x1="114" y1="168" x2="114" y2="218" stroke="#0284c7" strokeWidth="1.5" />
          <line x1="42" y1="92" x2="114" y2="218" stroke="#0284c7" strokeWidth="1.6" />
          {/* Đường chéo B'C và đường QNK */}
          <line x1="114" y1="68" x2="216" y2="136" stroke="#0f172a" strokeWidth="1.7" />
          <line x1="114" y1="218" x2="190.5" y2="119" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="42" y1="92" x2="165" y2="152" stroke="#0284c7" strokeWidth="1.3" strokeDasharray="4 3" />

          <circle cx="42" cy="92" r="3" fill="#0284c7" />
          <circle cx="78" cy="155" r="3" fill="#0284c7" />
          <circle cx="165" cy="152" r="3" fill="#0284c7" />
          <circle cx="114" cy="218" r="3" fill="#0284c7" />
          <circle cx="190.5" cy="119" r="3.6" fill="#dc2626" />

          <text x="24" y="45" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A′</text>
          <text x="118" y="64" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B′</text>
          <text x="220" y="38" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C′</text>
          <text x="26" y="146" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="100" y="177" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="221" y="140" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="28" y="96" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0284c7">P</text>
          <text x="64" y="168" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0284c7">M</text>
          <text x="171" y="164" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0284c7">N</text>
          <text x="120" y="220" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#0284c7">Q</text>
          <text x="196" y="116" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">K</text>
        </svg>
      );

    case "t11-c4-end-4-43-sol":
      return (
        <svg
          viewBox="0 0 265 198"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.43: Hình chóp S.ABCD đáy hình bình hành, giao điểm K thuộc SD và MN song song AK"
        >
          {/* S(104,20), D(30,130), C(166,130), A(88,176), B(224,176) */}
          {/* M trên SC (1/3 từ S): (124.7,56.7); K trên SD (1/3 từ S): (79.3,56.7); N trên AB (1/3 từ A): (133.3,176) */}
          <line x1="30" y1="130" x2="166" y2="130" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="166" y1="130" x2="224" y2="176" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="30" y1="130" x2="88" y2="176" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="88" y1="176" x2="224" y2="176" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="104" y1="20" x2="166" y2="130" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="104" y1="20" x2="30" y2="130" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="104" y1="20" x2="88" y2="176" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="104" y1="20" x2="224" y2="176" stroke="#0f172a" strokeWidth="1.8" />

          {/* MK // CD, AK và MN // AK */}
          <line x1="79.3" y1="56.7" x2="124.7" y2="56.7" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 3" />
          <line x1="88" y1="176" x2="79.3" y2="56.7" stroke="#0284c7" strokeWidth="1.9" />
          <line x1="133.3" y1="176" x2="124.7" y2="56.7" stroke="#dc2626" strokeWidth="2.1" />

          <circle cx="79.3" cy="56.7" r="3.2" fill="#dc2626" />
          <circle cx="124.7" cy="56.7" r="3.2" fill="#dc2626" />
          <circle cx="133.3" cy="176" r="3.2" fill="#dc2626" />

          <text x="100" y="14" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">S</text>
          <text x="16" y="134" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="171" y="133" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">C</text>
          <text x="79" y="190" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="228" y="184" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="64" y="59" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">K</text>
          <text x="131" y="59" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">M</text>
          <text x="132" y="191" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">N</text>
        </svg>
      );

    case "t11-c4-end-4-44-sol":
      return (
        <svg
          viewBox="0 0 265 198"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.44: Thiết diện hình bình hành MNEF qua hai trọng tâm G, K song song đáy ABCD"
        >
          {/* S(112,20), D(30,130), C(164,130), A(88,176), B(222,176) */}
          {/* t = 2/3 trên các cạnh bên: F(57.3,93.3), E(146.7,93.3), M(96,124), N(185.3,124) */}
          <polygon points="57.3,93.3 146.7,93.3 185.3,124 96,124" fill="#bae6fd" fillOpacity="0.65" />
          <line x1="30" y1="130" x2="164" y2="130" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="164" y1="130" x2="222" y2="176" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="30" y1="130" x2="88" y2="176" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="88" y1="176" x2="222" y2="176" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="112" y1="20" x2="164" y2="130" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="112" y1="20" x2="30" y2="130" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="112" y1="20" x2="88" y2="176" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="112" y1="20" x2="222" y2="176" stroke="#0f172a" strokeWidth="1.8" />

          {/* Thiết diện MNEF màu đỏ */}
          <line x1="57.3" y1="93.3" x2="96" y2="124" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="96" y1="124" x2="185.3" y2="124" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="57.3" y1="93.3" x2="146.7" y2="93.3" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="146.7" y1="93.3" x2="185.3" y2="124" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="4 3" />

          {/* Trọng tâm G trên FM (76.7, 108.7) và K trên FE (102, 93.3) */}
          <line x1="76.7" y1="108.7" x2="102" y2="93.3" stroke="#004d95" strokeWidth="1.9" />
          <circle cx="76.7" cy="108.7" r="3" fill="#004d95" />
          <circle cx="102" cy="93.3" r="3" fill="#004d95" />

          <text x="108" y="14" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">S</text>
          <text x="16" y="134" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="169" y="133" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">C</text>
          <text x="80" y="190" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="226" y="184" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="44" y="94" fontSize="11" fontStyle="italic" fontWeight="800" fill="#dc2626">F</text>
          <text x="149" y="89" fontSize="11" fontStyle="italic" fontWeight="800" fill="#dc2626">E</text>
          <text x="83" y="135" fontSize="11" fontStyle="italic" fontWeight="800" fill="#dc2626">M</text>
          <text x="190" y="128" fontSize="11" fontStyle="italic" fontWeight="800" fill="#dc2626">N</text>
          <text x="64" y="116" fontSize="10.5" fontStyle="italic" fontWeight="800" fill="#004d95">G</text>
          <text x="102" y="87" fontSize="10.5" fontStyle="italic" fontWeight="800" fill="#004d95">K</text>
        </svg>
      );

    case "t11-c4-end-4-45-sol":
      return (
        <svg
          viewBox="0 0 265 198"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.45: Hình hộp ABCD.A'B'C'D', mặt phẳng (A'BD) song song (CB'D') và đường chéo AC' qua trọng tâm G"
        >
          {/* Đáy trên A'B'C'D': A'(44,50), B'(96,24), C'(224,24), D'(172,50) */}
          {/* Đáy dưới ABCD: A(18,164), B(70,138), C(198,138), D(146,164) */}
          <polygon points="44,50 70,138 146,164" fill="#fef3c7" fillOpacity="0.65" />
          <polygon points="198,138 96,24 172,50" fill="#bae6fd" fillOpacity="0.55" />

          {/* Cạnh khuất hình hộp */}
          <line x1="96" y1="24" x2="70" y2="138" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="18" y1="164" x2="70" y2="138" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="70" y1="138" x2="198" y2="138" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          {/* Cạnh thấy hình hộp */}
          <polygon points="44,50 96,24 224,24 172,50" fill="none" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="44" y1="50" x2="18" y2="164" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="172" y1="50" x2="146" y2="164" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="224" y1="24" x2="198" y2="138" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="18" y1="164" x2="146" y2="164" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="146" y1="164" x2="198" y2="138" stroke="#0f172a" strokeWidth="1.8" />

          {/* (A'BD) màu cam, (CB'D') màu xanh, đường chéo AC' màu đỏ qua trọng tâm G(86.7, 117.3) */}
          <line x1="44" y1="50" x2="146" y2="164" stroke="#d97706" strokeWidth="1.8" />
          <line x1="44" y1="50" x2="70" y2="138" stroke="#d97706" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="70" y1="138" x2="146" y2="164" stroke="#d97706" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="198" y1="138" x2="172" y2="50" stroke="#0284c7" strokeWidth="1.8" />
          <line x1="96" y1="24" x2="172" y2="50" stroke="#0284c7" strokeWidth="1.8" />
          <line x1="96" y1="24" x2="198" y2="138" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="18" y1="164" x2="224" y2="24" stroke="#dc2626" strokeWidth="2.1" strokeDasharray="5 3" />

          <circle cx="86.7" cy="117.3" r="3.5" fill="#dc2626" />
          <text x="27" y="52" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">A′</text>
          <text x="92" y="18" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">B′</text>
          <text x="228" y="26" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">C′</text>
          <text x="176" y="58" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">D′</text>
          <text x="6" y="172" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="56" y="136" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">B</text>
          <text x="203" y="142" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="148" y="178" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="92" y="114" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">G</text>
        </svg>
      );

    case "t11-c4-end-4-46-sol":
      return (
        <svg
          viewBox="0 0 265 198"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa Bài 4.46: Tứ diện ABCD, mặt phẳng (P) qua M song song AD, BC cắt CD tại K với KC/CD = 3/4"
        >
          {/* A(114,20), B(32,130), C(128,180), D(224,124) */}
          {/* M trên AB (1/4 từ A): (93.5,47.5); N trên BD (3/4 từ B): (176,125.5); K trên CD (3/4 từ C): (200,138); P trên AC (1/4 từ A): (117.5,60) */}
          <polygon points="93.5,47.5 176,125.5 200,138 117.5,60" fill="#bae6fd" fillOpacity="0.65" />
          <line x1="32" y1="130" x2="224" y2="124" stroke="#334155" strokeWidth="1.4" strokeDasharray="5 4" />
          <line x1="32" y1="130" x2="128" y2="180" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="128" y1="180" x2="224" y2="124" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="114" y1="20" x2="32" y2="130" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="114" y1="20" x2="128" y2="180" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="114" y1="20" x2="224" y2="124" stroke="#0f172a" strokeWidth="1.8" />

          {/* Thiết diện MNPK màu đỏ */}
          <line x1="93.5" y1="47.5" x2="117.5" y2="60" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="117.5" y1="60" x2="200" y2="138" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="93.5" y1="47.5" x2="176" y2="125.5" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="176" y1="125.5" x2="200" y2="138" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="4 3" />

          <circle cx="93.5" cy="47.5" r="3.2" fill="#dc2626" />
          <circle cx="176" cy="125.5" r="3" fill="#dc2626" />
          <circle cx="200" cy="138" r="3.5" fill="#dc2626" />

          <text x="110" y="14" fontSize="12" fontStyle="italic" fontWeight="800" fill="#0f172a">A</text>
          <text x="18" y="134" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="124" y="194" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="229" y="128" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="77" y="47" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">M</text>
          <text x="171" y="118" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">N</text>
          <text x="206" y="149" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626">K</text>
        </svg>
      );

    case "t11-c5-b15-5-6-prompt":
      return (
        <svg
          viewBox="0 0 265 168"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.3: Tam giác ABC vuông tại A, AB = h, góc B = alpha và đường gấp khúc vô hạn AA1A2A3..."
        >
          {/* A(36,144), B(36,24) [h = 120], C(236,144) [AC = 200] => sin(B) = 200/sqrt(54400) ≈ 0.8575, cos(B) ≈ 0.5145 */}
          {/* Hình chiếu chính xác theo phép chiếu vuông góc liên tiếp:
              A1 trên BC: (89, 55.8); A2 trên AC: (89, 144);
              A3 trên BC: (128, 79.2); A4 trên AC: (128, 144);
              A5 trên BC: (156.7, 96.4); A6 trên AC: (156.7, 144);
              A7 trên BC: (177.7, 109); A8 trên AC: (177.7, 144) */}
          <polygon points="36,144 36,24 236,144" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.9" />
          {/* Kí hiệu góc vuông tại A */}
          <polyline points="36,133 47,133 47,144" fill="none" stroke="#334155" strokeWidth="1.2" />
          {/* Cung góc alpha tại B */}
          <path d="M 36,48 A 24,24 0 0,0 56.6,36.4" fill="none" stroke="#dc2626" strokeWidth="1.7" />
          <text x="43" y="59" fontSize="11.5" fontStyle="italic" fontWeight="800" fill="#dc2626">α</text>

          {/* Đường gấp khúc vô hạn AA1A2A3A4A5A6A7A8 màu đỏ */}
          <polyline
            points="36,144 89,55.8 89,144 128,79.2 128,144 156.7,96.4 156.7,144 177.7,109 177.7,144 193.2,118.3 193.2,144"
            fill="none"
            stroke="#dc2626"
            strokeWidth="1.8"
          />
          {/* Kí hiệu góc vuông tại A2, A4 */}
          <polyline points="89,136 97,136 97,144" fill="none" stroke="#334155" strokeWidth="1" />
          <polyline points="128,137 135,137 135,144" fill="none" stroke="#334155" strokeWidth="1" />

          <text x="23" y="150" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0284c7">A</text>
          <text x="24" y="25" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0284c7">B</text>
          <text x="240" y="150" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0284c7">C</text>
          <text x="22" y="88" fontSize="12" fontStyle="italic" fontWeight="700" fill="#0f172a">h</text>
          <text x="87" y="48" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">A₁</text>
          <text x="84" y="157" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">A₂</text>
          <text x="126" y="72" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">A₃</text>
          <text x="123" y="157" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">A₄</text>
          <text x="155" y="90" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">A₅</text>
          <text x="152" y="157" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">A₆</text>
        </svg>
      );

    case "t11-c5-b16-theory":
      return (
        <svg
          viewBox="0 0 250 165"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Minh họa giới hạn một bên trái và phải của hàm số tại x0"
        >
          {/* Trục Ox, Oy */}
          <line x1="20" y1="138" x2="235" y2="138" stroke="#334155" strokeWidth="1.5" />
          <polygon points="235,138 227,134 227,142" fill="#334155" />
          <line x1="46" y1="152" x2="46" y2="14" stroke="#334155" strokeWidth="1.5" />
          <polygon points="46,14 42,22 50,22" fill="#334155" />

          {/* Đường gióng x0 = 132, L1 = 96, L2 = 52 */}
          <line x1="132" y1="138" x2="132" y2="30" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="46" y1="96" x2="132" y2="96" stroke="#0284c7" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="46" y1="52" x2="132" y2="52" stroke="#dc2626" strokeWidth="1.2" strokeDasharray="4 3" />

          {/* Nhánh trái x < x0 tiến tới L1 */}
          <path d="M 58,122 Q 96,102 132,96" fill="none" stroke="#0284c7" strokeWidth="2.2" />
          <circle cx="132" cy="96" r="3.6" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />

          {/* Nhánh phải x >= x0 tiến tới L2 */}
          <path d="M 132,52 Q 176,42 216,32" fill="none" stroke="#dc2626" strokeWidth="2.2" />
          <circle cx="132" cy="52" r="3.6" fill="#dc2626" />

          <text x="132" y="153" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">x₀</text>
          <text x="38" y="100" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0284c7" textAnchor="end">L₁</text>
          <text x="38" y="56" fontSize="11" fontStyle="italic" fontWeight="700" fill="#dc2626" textAnchor="end">L₂</text>
          <text x="36" y="151" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">O</text>
          <text x="230" y="131" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="53" y="23" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
        </svg>
      );

    case "t11-c5-b16-5-9-sol":
      return (
        <svg
          viewBox="0 0 250 150"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Đồ thị hàm bước nhảy Heaviside H(t) cho Bài 5.9"
        >
          {/* Trục Ot (y=110), OH (x=125) */}
          <line x1="20" y1="110" x2="234" y2="110" stroke="#334155" strokeWidth="1.5" />
          <polygon points="234,110 226,106 226,114" fill="#334155" />
          <line x1="125" y1="138" x2="125" y2="16" stroke="#334155" strokeWidth="1.5" />
          <polygon points="125,16 121,24 129,24" fill="#334155" />

          {/* Nhánh t < 0: H(t) = 0 (xanh dương) */}
          <line x1="26" y1="110" x2="121" y2="110" stroke="#0284c7" strokeWidth="2.8" />
          <circle cx="125" cy="110" r="3.8" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />

          {/* Nhánh t >= 0: H(t) = 1 (đỏ, y = 52) */}
          <line x1="125" y1="52" x2="222" y2="52" stroke="#dc2626" strokeWidth="2.8" />
          <circle cx="125" cy="52" r="3.8" fill="#dc2626" />

          <text x="115" y="56" fontSize="11.5" fontWeight="800" fill="#dc2626" textAnchor="end">1</text>
          <text x="114" y="124" fontSize="11.5" fontWeight="700" fill="#0f172a" textAnchor="end">0</text>
          <text x="229" y="125" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">t</text>
          <text x="133" y="25" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#334155">H(t)</text>
        </svg>
      );

    case "t11-c5-b17-theory":
      return (
        <svg
          viewBox="0 0 255 170"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Hình 5.8: Hàm số liên tục trên [a; b] có f(a).f(b) < 0 thì cắt trục hoành tại ít nhất một điểm c trong (a; b)"
        >
          {/* Trục Ox (y=92), Oy (x=42) */}
          <line x1="18" y1="92" x2="240" y2="92" stroke="#334155" strokeWidth="1.5" />
          <polygon points="240,92 232,88 232,96" fill="#334155" />
          <line x1="42" y1="158" x2="42" y2="14" stroke="#334155" strokeWidth="1.5" />
          <polygon points="42,14 38,22 46,22" fill="#334155" />

          {/* Đường gióng a=86 (f(a) ở y=138), b=200 (f(b) ở y=38) */}
          <line x1="86" y1="92" x2="86" y2="138" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="42" y1="138" x2="86" y2="138" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="200" y1="92" x2="200" y2="38" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />
          <line x1="42" y1="38" x2="200" y2="38" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="4 3" />

          {/* Đường cong liên tục đi từ (86,138) cắt Ox tại c=144 đến (200,38) */}
          <path d="M 86,138 C 118,134 126,106 144,92 C 162,78 172,46 200,38" fill="none" stroke="#004d95" strokeWidth="2.3" />
          <circle cx="86" cy="138" r="3.2" fill="#004d95" />
          <circle cx="200" cy="38" r="3.2" fill="#004d95" />
          <circle cx="144" cy="92" r="3.8" fill="#dc2626" />

          <text x="86" y="84" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">a</text>
          <text x="144" y="109" fontSize="12" fontStyle="italic" fontWeight="800" fill="#dc2626" textAnchor="middle">c</text>
          <text x="200" y="107" fontSize="11.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">b</text>
          <text x="36" y="142" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#004d95" textAnchor="end">f(a)</text>
          <text x="36" y="42" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#004d95" textAnchor="end">f(b)</text>
          <text x="33" y="105" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">O</text>
          <text x="235" y="84" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="50" y="23" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
        </svg>
      );

    case "t11-c6-b20-exp-graph":
      return (
        <svg
          viewBox="0 0 320 155"
          className="w-full max-w-[310px] h-auto mx-auto"
          role="img"
          aria-label="Đồ thị hàm số mũ y = a^x với a > 1 và 0 < a < 1"
        >
          {/* Hình trái: a > 1 */}
          <line x1="16" y1="122" x2="144" y2="122" stroke="#334155" strokeWidth="1.4" />
          <polygon points="144,122 137,118.5 137,125.5" fill="#334155" />
          <line x1="78" y1="142" x2="78" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="78,16 74.5,23 81.5,23" fill="#334155" />
          <path d="M 24,119 C 46,117 64,110 78,100 C 92,90 108,68 124,26" fill="none" stroke="#004d95" strokeWidth="2.2" />
          <circle cx="78" cy="100" r="3" fill="#dc2626" />
          <text x="72" y="103" fontSize="10.5" fontWeight="700" fill="#dc2626" textAnchor="end">1</text>
          <text x="72" y="134" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">O</text>
          <text x="140" y="115" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="85" y="24" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="112" y="42" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#004d95">y = a<tspan dy="-4" fontSize="8">x</tspan></text>
          <text x="78" y="151" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">a &gt; 1 (đồng biến)</text>

          {/* Hình phải: 0 < a < 1 */}
          <line x1="178" y1="122" x2="306" y2="122" stroke="#334155" strokeWidth="1.4" />
          <polygon points="306,122 299,118.5 299,125.5" fill="#334155" />
          <line x1="242" y1="142" x2="242" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="242,16 238.5,23 245.5,23" fill="#334155" />
          <path d="M 196,26 C 212,68 228,90 242,100 C 256,110 274,117 296,119" fill="none" stroke="#d97706" strokeWidth="2.2" />
          <circle cx="242" cy="100" r="3" fill="#dc2626" />
          <text x="248" y="103" fontSize="10.5" fontWeight="700" fill="#dc2626">1</text>
          <text x="236" y="134" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">O</text>
          <text x="302" y="115" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="249" y="24" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="184" y="42" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#d97706">y = a<tspan dy="-4" fontSize="8">x</tspan></text>
          <text x="242" y="151" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">0 &lt; a &lt; 1 (nghịch biến)</text>
        </svg>
      );

    case "t11-c6-b20-log-graph":
      return (
        <svg
          viewBox="0 0 320 155"
          className="w-full max-w-[310px] h-auto mx-auto"
          role="img"
          aria-label="Đồ thị hàm số lôgarit y = log_a x với a > 1 và 0 < a < 1"
        >
          {/* Hình trái: a > 1 */}
          <line x1="20" y1="82" x2="146" y2="82" stroke="#334155" strokeWidth="1.4" />
          <polygon points="146,82 139,78.5 139,85.5" fill="#334155" />
          <line x1="44" y1="140" x2="44" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="44,16 40.5,23 47.5,23" fill="#334155" />
          <path d="M 49,136 C 52,106 58,91 68,82 C 82,69 108,52 138,38" fill="none" stroke="#004d95" strokeWidth="2.2" />
          <circle cx="68" cy="82" r="3" fill="#dc2626" />
          <text x="68" y="95" fontSize="10.5" fontWeight="700" fill="#dc2626" textAnchor="middle">1</text>
          <text x="38" y="94" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">O</text>
          <text x="142" y="75" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="51" y="24" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="88" y="45" fontSize="10" fontStyle="italic" fontWeight="700" fill="#004d95">y = log<tspan dy="3" fontSize="7.5">a</tspan><tspan dy="-3"> x</tspan></text>
          <text x="82" y="151" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">a &gt; 1 (đồng biến)</text>

          {/* Hình phải: 0 < a < 1 */}
          <line x1="182" y1="82" x2="308" y2="82" stroke="#334155" strokeWidth="1.4" />
          <polygon points="308,82 301,78.5 301,85.5" fill="#334155" />
          <line x1="206" y1="140" x2="206" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="206,16 202.5,23 209.5,23" fill="#334155" />
          <path d="M 211,28 C 214,58 220,73 230,82 C 244,95 270,112 300,126" fill="none" stroke="#d97706" strokeWidth="2.2" />
          <circle cx="230" cy="82" r="3" fill="#dc2626" />
          <text x="230" y="74" fontSize="10.5" fontWeight="700" fill="#dc2626" textAnchor="middle">1</text>
          <text x="200" y="94" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">O</text>
          <text x="304" y="75" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="213" y="24" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="244" y="128" fontSize="10" fontStyle="italic" fontWeight="700" fill="#d97706">y = log<tspan dy="3" fontSize="7.5">a</tspan><tspan dy="-3"> x</tspan></text>
          <text x="244" y="151" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">0 &lt; a &lt; 1 (nghịch biến)</text>
        </svg>
      );

    case "t11-c6-b20-6-15":
      return (
        <svg
          viewBox="0 0 380 185"
          className="w-full max-w-[370px] h-auto mx-auto"
          role="img"
          aria-label="Đồ thị hàm số y = 3^x và y = (1/3)^x"
        >
          {/* Câu a: y = 3^x | O(90,142), dx=28, dy=30 */}
          <line x1="20" y1="142" x2="168" y2="142" stroke="#334155" strokeWidth="1.4" />
          <polygon points="168,142 161,138.5 161,145.5" fill="#334155" />
          <line x1="90" y1="160" x2="90" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="90,16 86.5,23 93.5,23" fill="#334155" />

          {/* Đường gióng (-1, 1/3) -> (62, 132) và (1, 3) -> (118, 52) */}
          <line x1="62" y1="142" x2="62" y2="132" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="62" y1="132" x2="90" y2="132" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="118" y1="142" x2="118" y2="52" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="90" y1="52" x2="118" y2="52" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />

          <path d="M 32,140 C 48,138 56,135 62,132 C 74,126 83,120 90,112 C 102,95 111,72 118,52 C 122,40 125,28 127,20" fill="none" stroke="#004d95" strokeWidth="2.2" />
          <circle cx="62" cy="132" r="2.6" fill="#004d95" />
          <circle cx="90" cy="112" r="3" fill="#dc2626" />
          <circle cx="118" cy="52" r="2.6" fill="#004d95" />

          <text x="62" y="154" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="middle">-1</text>
          <text x="118" y="154" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="middle">1</text>
          <text x="84" y="153" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">O</text>
          <text x="84" y="115" fontSize="9.5" fontWeight="700" fill="#dc2626" textAnchor="end">1</text>
          <text x="84" y="55" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="end">3</text>
          <text x="103" y="135" fontSize="8.5" fontWeight="700" fill="#64748b">1/3</text>
          <text x="163" y="136" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="97" y="24" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="130" y="34" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#004d95">y = 3<tspan dy="-4" fontSize="8">x</tspan></text>
          <text x="90" y="176" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">a) y = 3<tspan dy="-3" fontSize="8">x</tspan></text>

          {/* Câu b: y = (1/3)^x | O(290,142), dx=28, dy=30 */}
          <line x1="212" y1="142" x2="362" y2="142" stroke="#334155" strokeWidth="1.4" />
          <polygon points="362,142 355,138.5 355,145.5" fill="#334155" />
          <line x1="290" y1="160" x2="290" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="290,16 286.5,23 293.5,23" fill="#334155" />

          {/* Đường gióng (-1, 3) -> (262, 52) và (1, 1/3) -> (318, 132) */}
          <line x1="262" y1="142" x2="262" y2="52" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="262" y1="52" x2="290" y2="52" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="318" y1="142" x2="318" y2="132" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="290" y1="132" x2="318" y2="132" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />

          <path d="M 253,20 C 255,28 258,40 262,52 C 269,72 278,95 290,112 C 297,120 306,126 318,132 C 324,135 332,138 348,140" fill="none" stroke="#d97706" strokeWidth="2.2" />
          <circle cx="262" cy="52" r="2.6" fill="#d97706" />
          <circle cx="290" cy="112" r="3" fill="#dc2626" />
          <circle cx="318" cy="132" r="2.6" fill="#d97706" />

          <text x="262" y="154" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="middle">-1</text>
          <text x="318" y="154" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="middle">1</text>
          <text x="284" y="153" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">O</text>
          <text x="296" y="115" fontSize="9.5" fontWeight="700" fill="#dc2626">1</text>
          <text x="296" y="55" fontSize="9.5" fontWeight="700" fill="#0f172a">3</text>
          <text x="275" y="135" fontSize="8.5" fontWeight="700" fill="#64748b" textAnchor="end">1/3</text>
          <text x="357" y="136" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="297" y="24" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="218" y="34" fontSize="10" fontStyle="italic" fontWeight="700" fill="#d97706">y = (1/3)<tspan dy="-4" fontSize="7.5">x</tspan></text>
          <text x="290" y="176" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">b) y = (1/3)<tspan dy="-3" fontSize="8">x</tspan></text>
        </svg>
      );

    case "t11-c6-b20-6-16":
      return (
        <svg
          viewBox="0 0 380 185"
          className="w-full max-w-[370px] h-auto mx-auto"
          role="img"
          aria-label="Đồ thị hàm số y = log x và y = log cơ số 1/3 của x"
        >
          {/* Câu a: y = log x | O(42,92), x=1->53, x=10->152, y=1->58, y=-1->126 */}
          <line x1="20" y1="92" x2="174" y2="92" stroke="#334155" strokeWidth="1.4" />
          <polygon points="174,92 167,88.5 167,95.5" fill="#334155" />
          <line x1="42" y1="160" x2="42" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="42,16 38.5,23 45.5,23" fill="#334155" />

          {/* Đường gióng (10, 1) -> (152, 58) */}
          <line x1="152" y1="92" x2="152" y2="58" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="42" y1="58" x2="152" y2="58" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />

          <path d="M 43.2,152 C 44.5,124 47.5,104 53,92 C 66,74 102,65 152,58 C 160,57 166,56 170,55.5" fill="none" stroke="#004d95" strokeWidth="2.2" />
          <circle cx="53" cy="92" r="3" fill="#dc2626" />
          <circle cx="152" cy="58" r="2.6" fill="#004d95" />

          <text x="53" y="105" fontSize="9.5" fontWeight="700" fill="#dc2626" textAnchor="middle">1</text>
          <text x="152" y="105" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="middle">10</text>
          <text x="36" y="104" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">O</text>
          <text x="36" y="61" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="end">1</text>
          <text x="36" y="129" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="end">-1</text>
          <text x="170" y="85" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="49" y="24" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="102" y="49" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#004d95">y = log x</text>
          <text x="96" y="176" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">a) y = log x</text>

          {/* Câu b: y = log_{1/3} x | O(224,72), x=1/3->228.7, x=1->238, x=3->266, x=9->350 */}
          <line x1="202" y1="72" x2="368" y2="72" stroke="#334155" strokeWidth="1.4" />
          <polygon points="368,72 361,68.5 361,75.5" fill="#334155" />
          <line x1="224" y1="160" x2="224" y2="16" stroke="#334155" strokeWidth="1.4" />
          <polygon points="224,16 220.5,23 227.5,23" fill="#334155" />

          {/* Đường gióng (3, -1) -> (266, 106) và (9, -2) -> (350, 140) */}
          <line x1="266" y1="72" x2="266" y2="106" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="224" y1="106" x2="266" y2="106" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="350" y1="72" x2="350" y2="140" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="224" y1="140" x2="350" y2="140" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />

          <path d="M 225.8,20 C 226.8,29 227.8,35 228.7,38 C 231,52 234,63 238,72 C 246,88 255,98 266,106 C 288,122 318,132 350,140 C 356,141 360,142 364,143" fill="none" stroke="#d97706" strokeWidth="2.2" />
          <circle cx="228.7" cy="38" r="2.4" fill="#d97706" />
          <circle cx="238" cy="72" r="3" fill="#dc2626" />
          <circle cx="266" cy="106" r="2.6" fill="#d97706" />
          <circle cx="350" cy="140" r="2.6" fill="#d97706" />

          <text x="238" y="64" fontSize="9.5" fontWeight="700" fill="#dc2626" textAnchor="middle">1</text>
          <text x="266" y="64" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="middle">3</text>
          <text x="350" y="64" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="middle">9</text>
          <text x="218" y="84" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">O</text>
          <text x="218" y="41" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="end">1</text>
          <text x="218" y="109" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="end">-1</text>
          <text x="218" y="143" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="end">-2</text>
          <text x="364" y="65" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="231" y="24" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155">y</text>
          <text x="282" y="114" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#d97706">y = log<tspan dy="3" fontSize="7">1/3</tspan><tspan dy="-3"> x</tspan></text>
          <text x="286" y="176" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">b) y = log<tspan dy="3" fontSize="7.5">1/3</tspan><tspan dy="-3"> x</tspan></text>
        </svg>
      );

    case "t11-c6-cc6-6-34":
      return (
        <svg
          viewBox="0 0 260 185"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Đồ thị ba hàm số y = log_a x, y = log_b x và y = log_c x"
        >
          {/* Trục tọa độ O(48, 108) */}
          <line x1="18" y1="108" x2="242" y2="108" stroke="#334155" strokeWidth="1.5" />
          <polygon points="242,108 234,104.5 234,111.5" fill="#334155" />
          <line x1="48" y1="172" x2="48" y2="14" stroke="#334155" strokeWidth="1.5" />
          <polygon points="48,14 44.5,22 51.5,22" fill="#334155" />

          {/* y = log_a x (xanh dương, đồng biến mạnh hơn: a nhỏ hơn b, nằm trên khi x > 1) */}
          <path d="M 55,168 C 58,136 63,118 74,108 C 96,86 138,54 198,24" fill="none" stroke="#0284c7" strokeWidth="2.1" />
          {/* y = log_b x (đỏ, đồng biến chậm hơn: b > a > 1, nằm dưới log_a x khi x > 1) */}
          <path d="M 50.5,168 C 53,138 60,118 74,108 C 102,94 152,82 222,74" fill="none" stroke="#dc2626" strokeWidth="2.1" />
          {/* y = log_c x (xanh lá, nghịch biến: 0 < c < 1) */}
          <path d="M 52,22 C 55,66 62,94 74,108 C 96,128 142,148 210,162" fill="none" stroke="#15803d" strokeWidth="2.1" />

          {/* Điểm chung (1; 0) tại (74, 108) */}
          <circle cx="74" cy="108" r="3" fill="#0f172a" />

          <text x="74" y="123" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">1</text>
          <text x="41" y="121" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">O</text>
          <text x="236" y="122" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">x</text>
          <text x="38" y="23" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">y</text>

          <text x="196" y="34" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">y = log<tspan dy="3" fontSize="7.5">a</tspan><tspan dy="-3"> x</tspan></text>
          <text x="172" y="70" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#dc2626">y = log<tspan dy="3" fontSize="7.5">b</tspan><tspan dy="-3"> x</tspan></text>
          <text x="184" y="175" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#15803d">y = log<tspan dy="3" fontSize="7.5">c</tspan><tspan dy="-3"> x</tspan></text>
        </svg>
      );

    case "t11-c7-b22-angle-3d":
      return (
        <svg
          viewBox="0 0 260 155"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Góc giữa hai đường thẳng a và b trong không gian qua điểm O"
        >
          {/* Hai đường thẳng a, b chéo nhau ở trên */}
          <line x1="22" y1="36" x2="128" y2="20" stroke="#004d95" strokeWidth="2" />
          <text x="26" y="29" fontSize="11" fontStyle="italic" fontWeight="700" fill="#004d95">a</text>
          <line x1="146" y1="16" x2="238" y2="56" stroke="#d97706" strokeWidth="2" />
          <text x="226" y="45" fontSize="11" fontStyle="italic" fontWeight="700" fill="#d97706">b</text>

          {/* Mặt phẳng chứa a', b' cắt nhau tại O */}
          <polygon points="38,142 198,142 238,80 78,80" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
          {/* Đường a' // a đi qua O(134, 112) */}
          <line x1="60" y1="123" x2="210" y2="100" stroke="#004d95" strokeWidth="1.9" />
          <text x="64" y="116" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#004d95">a&apos;</text>
          {/* Đường b' // b đi qua O(134, 112) */}
          <line x1="88" y1="92" x2="186" y2="135" stroke="#d97706" strokeWidth="1.9" />
          <text x="184" y="128" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#d97706">b&apos;</text>

          {/* Cung góc nhọn tại O */}
          <path d="M 155,109 A 22,22 0 0 1 153,121" fill="none" stroke="#dc2626" strokeWidth="1.8" />
          <circle cx="134" cy="112" r="2.8" fill="#0f172a" />
          <text x="128" y="127" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">O</text>
          <text x="163" y="117" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#dc2626">α</text>
        </svg>
      );

    case "t11-c7-b22-perp-3d":
      return (
        <svg
          viewBox="0 0 250 145"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Hai đường thẳng vuông góc trong không gian qua a' // a và b' // b"
        >
          {/* Đường a, b */}
          <line x1="20" y1="30" x2="118" y2="30" stroke="#004d95" strokeWidth="2" />
          <text x="24" y="23" fontSize="11" fontStyle="italic" fontWeight="700" fill="#004d95">a</text>
          <line x1="176" y1="12" x2="176" y2="62" stroke="#dc2626" strokeWidth="2" />
          <text x="184" y="26" fontSize="11" fontStyle="italic" fontWeight="700" fill="#dc2626">b</text>

          {/* Mặt phẳng chứa a', b' vuông góc tại O(126, 108) */}
          <polygon points="36,136 202,136 232,76 66,76" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="56" y1="108" x2="206" y2="108" stroke="#004d95" strokeWidth="1.9" />
          <line x1="126" y1="68" x2="126" y2="132" stroke="#dc2626" strokeWidth="1.9" />

          {/* Ký hiệu góc vuông tại O */}
          <polyline points="126,97 137,97 137,108" fill="none" stroke="#dc2626" strokeWidth="1.5" />
          <circle cx="126" cy="108" r="2.6" fill="#0f172a" />

          <text x="62" y="102" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#004d95">a&apos;</text>
          <text x="133" y="75" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#dc2626">b&apos;</text>
          <text x="120" y="121" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">O</text>
          <text x="148" y="96" fontSize="10" fontWeight="700" fill="#dc2626">90°</text>
        </svg>
      );

    case "t11-c7-b22-7-1":
      return (
        <svg
          viewBox="0 0 250 185"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Hình lăng trụ ABC.A'B'C' có đáy tam giác đều, tính góc (AB, B'C')"
        >
          {/* Đáy dưới ABC: A(42,150), B(112,172), C(198,144) */}
          {/* Đáy trên A'B'C': dịch (+20, -108) -> A'(62,42), B'(132,64), C'(218,36) */}
          {/* Cạnh khuất AC */}
          <line x1="42" y1="150" x2="198" y2="144" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          {/* Cạnh bên */}
          <line x1="42" y1="150" x2="62" y2="42" stroke="#334155" strokeWidth="1.6" />
          <line x1="112" y1="172" x2="132" y2="64" stroke="#334155" strokeWidth="1.6" />
          <line x1="198" y1="144" x2="218" y2="36" stroke="#334155" strokeWidth="1.6" />
          {/* Đáy trên */}
          <line x1="62" y1="42" x2="132" y2="64" stroke="#334155" strokeWidth="1.6" />
          <line x1="62" y1="42" x2="218" y2="36" stroke="#334155" strokeWidth="1.6" />
          {/* Nổi bật AB (đỏ), B'C' (xanh dương) và BC // B'C' (xanh dương) */}
          <line x1="42" y1="150" x2="112" y2="172" stroke="#dc2626" strokeWidth="2.3" />
          <line x1="132" y1="64" x2="218" y2="36" stroke="#0284c7" strokeWidth="2.3" />
          <line x1="112" y1="172" x2="198" y2="144" stroke="#0284c7" strokeWidth="2.1" />

          {/* Cung góc cần tìm tại B */}
          <path d="M 94,166 A 20,20 0 0 1 130,166" fill="none" stroke="#dc2626" strokeWidth="1.8" />
          <text x="113" y="156" fontSize="11" fontWeight="800" fill="#dc2626" textAnchor="middle">?</text>

          <text x="32" y="154" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="112" y="184" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">B</text>
          <text x="204" y="148" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="52" y="38" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">A&apos;</text>
          <text x="128" y="80" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">B&apos;</text>
          <text x="222" y="38" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">C&apos;</text>
        </svg>
      );

    case "t11-c7-b22-7-2":
      return (
        <svg
          viewBox="0 0 265 188"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Hình hộp ABCD.A'B'C'D' và tứ diện ACB'D'"
        >
          {/* Đáy dưới ABCD: A(82,126), B(202,126), C(162,168), D(42,168) */}
          {/* Đáy trên A'B'C'D': dịch (+16, -88) -> A'(98,38), B'(218,38), C'(178,80), D'(58,80) */}
          {/* Cạnh khuất hình hộp: AA', AB, AD */}
          <line x1="82" y1="126" x2="98" y2="38" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="82" y1="126" x2="202" y2="126" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="82" y1="126" x2="42" y2="168" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          {/* Cạnh thấy hình hộp */}
          <line x1="42" y1="168" x2="162" y2="168" stroke="#334155" strokeWidth="1.5" />
          <line x1="162" y1="168" x2="202" y2="126" stroke="#334155" strokeWidth="1.5" />
          <line x1="42" y1="168" x2="58" y2="80" stroke="#334155" strokeWidth="1.5" />
          <line x1="162" y1="168" x2="178" y2="80" stroke="#334155" strokeWidth="1.5" />
          <line x1="202" y1="126" x2="218" y2="38" stroke="#334155" strokeWidth="1.5" />
          <polygon points="98,38 218,38 178,80 58,80" fill="none" stroke="#334155" strokeWidth="1.5" />

          {/* Đường chéo BD nét đứt để thấy AC ⊥ BD // B'D' */}
          <line x1="202" y1="126" x2="42" y2="168" stroke="#15803d" strokeWidth="1.3" strokeDasharray="3 3" />

          {/* Tứ diện ACB'D': AC (khuất), AB' (khuất), AD' (khuất), CB' (thấy), CD' (thấy), B'D' (thấy) */}
          <line x1="82" y1="126" x2="162" y2="168" stroke="#dc2626" strokeWidth="1.9" strokeDasharray="5 3" />
          <line x1="82" y1="126" x2="218" y2="38" stroke="#0284c7" strokeWidth="1.7" strokeDasharray="5 3" />
          <line x1="82" y1="126" x2="58" y2="80" stroke="#0284c7" strokeWidth="1.7" strokeDasharray="5 3" />
          <line x1="58" y1="80" x2="218" y2="38" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="162" y1="168" x2="218" y2="38" stroke="#0284c7" strokeWidth="1.9" />
          <line x1="162" y1="168" x2="58" y2="80" stroke="#0284c7" strokeWidth="1.9" />

          <text x="72" y="123" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#dc2626">A</text>
          <text x="208" y="130" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="166" y="181" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#dc2626">C</text>
          <text x="30" y="176" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="94" y="30" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A&apos;</text>
          <text x="223" y="36" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#dc2626">B&apos;</text>
          <text x="183" y="88" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C&apos;</text>
          <text x="42" y="80" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#dc2626">D&apos;</text>
        </svg>
      );

    case "t11-c7-b22-7-3":
      return (
        <svg
          viewBox="0 0 265 182"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Tứ diện ABCD có góc CBD = 90 độ, trung điểm M, N và trọng tâm G, K"
        >
          {/* Đỉnh A(122,22), B(36,128), C(110,166), D(228,128) */}
          {/* Cạnh khuất BD */}
          <line x1="36" y1="128" x2="228" y2="128" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
          {/* Cạnh thấy */}
          <polygon points="122,22 36,128 110,166 228,128" fill="none" stroke="#334155" strokeWidth="1.6" />
          <line x1="122" y1="22" x2="110" y2="166" stroke="#334155" strokeWidth="1.6" />

          {/* Ký hiệu góc vuông tại B (CBD = 90°) */}
          <polyline points="50,128 57,134 45,135" fill="none" stroke="#15803d" strokeWidth="1.5" />

          {/* Trung điểm M của AB: (79,75), N của AD: (175,75) -> MN // BD */}
          <line x1="79" y1="75" x2="175" y2="75" stroke="#0284c7" strokeWidth="2.1" />
          <circle cx="79" cy="75" r="2.6" fill="#0284c7" />
          <circle cx="175" cy="75" r="2.6" fill="#0284c7" />

          {/* Trung điểm I của AC: (116,94), trọng tâm G của ABC: (89.3,105.3), K của ACD: (153.3,105.3) */}
          <line x1="116" y1="94" x2="36" y2="128" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="116" y1="94" x2="228" y2="128" stroke="#94a3b8" strokeWidth="1.1" strokeDasharray="3 3" />
          <line x1="89.3" y1="105.3" x2="153.3" y2="105.3" stroke="#dc2626" strokeWidth="2.1" />
          <circle cx="116" cy="94" r="2.2" fill="#475569" />
          <circle cx="89.3" cy="105.3" r="2.8" fill="#dc2626" />
          <circle cx="153.3" cy="105.3" r="2.8" fill="#dc2626" />

          <text x="122" y="15" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">A</text>
          <text x="24" y="132" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="110" y="179" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">C</text>
          <text x="234" y="132" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="66" y="72" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">M</text>
          <text x="182" y="72" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">N</text>
          <text x="121" y="91" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#475569">I</text>
          <text x="80" y="118" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#dc2626">G</text>
          <text x="157" y="118" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#dc2626">K</text>
        </svg>
      );

    case "t11-c7-b22-7-4":
      return (
        <svg
          viewBox="0 0 280 180"
          className="w-full max-w-[270px] h-auto mx-auto"
          role="img"
          aria-label="Sơ đồ 3D các cấu kiện nhà gỗ truyền thống: 1 hoành, 2 quá giang, 3 xà cái, 4 rui, 5 cột"
        >
          {/* 5: Cột thẳng đứng (nâu đậm) */}
          <line x1="120" y1="86" x2="120" y2="170" stroke="#92400e" strokeWidth="6" strokeLinecap="round" />
          <line x1="226" y1="54" x2="226" y2="132" stroke="#b45309" strokeWidth="4" strokeOpacity="0.65" strokeLinecap="round" />

          {/* 3: Xà cái nằm ngang dọc gian nhà (xanh dương) */}
          <line x1="42" y1="110" x2="246" y2="48" stroke="#0284c7" strokeWidth="4.5" strokeLinecap="round" />

          {/* 2: Quá giang nằm ngang vuông góc xà cái và cột (đỏ cam) */}
          <line x1="120" y1="86" x2="36" y2="56" stroke="#dc2626" strokeWidth="4.5" strokeLinecap="round" />

          {/* 1: Hoành nằm ngang trên mái, song song xà cái (xanh lá) */}
          <line x1="60" y1="58" x2="240" y2="14" stroke="#15803d" strokeWidth="4" strokeLinecap="round" />

          {/* 4: Rui nằm nghiêng theo dốc mái, gác vuông góc lên hoành (tím) */}
          <line x1="158" y1="34" x2="222" y2="86" stroke="#7c3aed" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="194" y1="25" x2="256" y2="75" stroke="#7c3aed" strokeWidth="2.6" strokeOpacity="0.7" strokeLinecap="round" />

          {/* Số hiệu cấu kiện giống Hình 7.8 */}
          <circle cx="100" cy="48" r="8.5" fill="#15803d" />
          <text x="100" y="51.5" fontSize="9.5" fontWeight="800" fill="#ffffff" textAnchor="middle">1</text>

          <circle cx="72" cy="68" r="8.5" fill="#dc2626" />
          <text x="72" y="71.5" fontSize="9.5" fontWeight="800" fill="#ffffff" textAnchor="middle">2</text>

          <circle cx="176" cy="70" r="8.5" fill="#0284c7" />
          <text x="176" y="73.5" fontSize="9.5" fontWeight="800" fill="#ffffff" textAnchor="middle">3</text>

          <circle cx="204" cy="70" r="8.5" fill="#7c3aed" />
          <text x="204" y="73.5" fontSize="9.5" fontWeight="800" fill="#ffffff" textAnchor="middle">4</text>

          <circle cx="120" cy="134" r="8.5" fill="#92400e" />
          <text x="120" y="137.5" fontSize="9.5" fontWeight="800" fill="#ffffff" textAnchor="middle">5</text>

          {/* Chú thích ngắn gọn */}
          <text x="140" y="175" fontSize="9" fontWeight="600" fill="#334155" textAnchor="middle">1: Hoành · 2: Quá giang · 3: Xà cái · 4: Rui · 5: Cột</text>
        </svg>
      );

    case "t11-c7-b23-theory":
      return (
        <svg
          viewBox="0 0 250 155"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Đường thẳng d vuông góc với mặt phẳng (P) khi d vuông góc với hai đường thẳng cắt nhau a, b trong (P)"
        >
          <polygon points="22,138 196,138 234,76 60,76" fill="#f8fafc" stroke="#64748b" strokeWidth="1.4" />
          <line x1="68" y1="122" x2="194" y2="94" stroke="#0284c7" strokeWidth="1.8" />
          <line x1="76" y1="90" x2="180" y2="128" stroke="#15803d" strokeWidth="1.8" />
          <line x1="126" y1="16" x2="126" y2="109" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="126" y1="138" x2="126" y2="150" stroke="#dc2626" strokeWidth="1.8" />
          <line x1="126" y1="109" x2="126" y2="138" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="3 3" />
          <polyline points="126,97 137,94.5 137,106.5" fill="none" stroke="#0284c7" strokeWidth="1.4" />
          <polyline points="126,97 116,93.5 116,105.5" fill="none" stroke="#15803d" strokeWidth="1.4" />
          <circle cx="126" cy="109" r="2.6" fill="#0f172a" />
          <text x="134" y="28" fontSize="11" fontStyle="italic" fontWeight="700" fill="#dc2626">d</text>
          <text x="192" y="90" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">a</text>
          <text x="182" y="132" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#15803d">b</text>
          <text x="42" y="130" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">P</text>
        </svg>
      );

    case "t11-c7-b23-7-5":
      return (
        <svg
          viewBox="0 0 250 185"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Hình chóp S.ABC có đáy tam giác cân tại A, SA vuông góc (ABC), M là trung điểm BC"
        >
          <line x1="56" y1="132" x2="218" y2="132" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="56" y1="22" x2="56" y2="132" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="56" y1="22" x2="114" y2="170" stroke="#334155" strokeWidth="1.6" />
          <line x1="56" y1="22" x2="218" y2="132" stroke="#334155" strokeWidth="1.6" />
          <line x1="56" y1="132" x2="114" y2="170" stroke="#334155" strokeWidth="1.6" />
          <line x1="114" y1="170" x2="218" y2="132" stroke="#0284c7" strokeWidth="2" />
          {/* M trung điểm BC: (166, 151) */}
          <line x1="56" y1="132" x2="166" y2="151" stroke="#15803d" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="56" y1="22" x2="166" y2="151" stroke="#15803d" strokeWidth="1.8" />
          <polyline points="56,120 67,120 67,132" fill="none" stroke="#dc2626" strokeWidth="1.4" />
          <circle cx="166" cy="151" r="2.8" fill="#15803d" />
          <text x="56" y="14" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="44" y="136" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="112" y="182" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">B</text>
          <text x="224" y="136" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="172" y="164" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#15803d">M</text>
        </svg>
      );

    case "t11-c7-b23-7-6":
      return (
        <svg
          viewBox="0 0 265 188"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Hình chóp S.ABCD có đáy hình chữ nhật và SA vuông góc với đáy (ABCD)"
        >
          {/* S(78,20), A(78,124), B(206,124), C(166,170), D(38,170) */}
          <line x1="78" y1="20" x2="78" y2="124" stroke="#dc2626" strokeWidth="2.1" strokeDasharray="4 3" />
          <line x1="78" y1="124" x2="206" y2="124" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="78" y1="124" x2="38" y2="170" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="78" y1="20" x2="38" y2="170" stroke="#334155" strokeWidth="1.7" />
          <line x1="78" y1="20" x2="166" y2="170" stroke="#334155" strokeWidth="1.7" />
          <line x1="78" y1="20" x2="206" y2="124" stroke="#334155" strokeWidth="1.7" />
          <line x1="38" y1="170" x2="166" y2="170" stroke="#0284c7" strokeWidth="1.8" />
          <line x1="166" y1="170" x2="206" y2="124" stroke="#0284c7" strokeWidth="1.8" />
          <polyline points="78,112 90,112 90,124" fill="none" stroke="#dc2626" strokeWidth="1.4" />
          <polyline points="46,161 56,161 48,170" fill="none" stroke="#15803d" strokeWidth="1.3" />
          <text x="78" y="13" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="67" y="122" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="212" y="128" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="170" y="182" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="27" y="176" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
        </svg>
      );

    case "t11-c7-b23-7-7":
      return (
        <svg
          viewBox="0 0 265 188"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Hình chóp S.ABCD có SA vuông góc (ABCD), AM vuông góc SB, AN vuông góc SD"
        >
          {/* S(78,20), A(78,124), B(208,124), C(168,170), D(38,170) */}
          <line x1="78" y1="20" x2="78" y2="124" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="78" y1="124" x2="208" y2="124" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="78" y1="124" x2="38" y2="170" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="78" y1="20" x2="38" y2="170" stroke="#334155" strokeWidth="1.6" />
          <line x1="78" y1="20" x2="168" y2="170" stroke="#dc2626" strokeWidth="1.9" />
          <line x1="78" y1="20" x2="208" y2="124" stroke="#334155" strokeWidth="1.6" />
          <line x1="38" y1="170" x2="168" y2="170" stroke="#334155" strokeWidth="1.6" />
          <line x1="168" y1="170" x2="208" y2="124" stroke="#334155" strokeWidth="1.6" />
          {/* M trên SB: (138, 68), N trên SD: (58, 95) */}
          <line x1="78" y1="124" x2="138" y2="68" stroke="#0284c7" strokeWidth="1.8" strokeDasharray="4 2" />
          <line x1="78" y1="124" x2="58" y2="95" stroke="#0284c7" strokeWidth="1.8" strokeDasharray="4 2" />
          <line x1="58" y1="95" x2="138" y2="68" stroke="#0284c7" strokeWidth="2.1" />
          <circle cx="138" cy="68" r="2.7" fill="#0284c7" />
          <circle cx="58" cy="95" r="2.7" fill="#0284c7" />
          <text x="78" y="13" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="67" y="122" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="214" y="128" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="172" y="182" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="27" y="176" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="145" y="64" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">M</text>
          <text x="44" y="95" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">N</text>
        </svg>
      );

    case "t11-c7-b23-7-9":
      return (
        <svg
          viewBox="0 0 245 170"
          className="w-full max-w-[235px] h-auto mx-auto"
          role="img"
          aria-label="Sơ đồ cột bóng rổ với khoảng cách đo 1m, 1m và 1,5m"
        >
          {/* Mặt sân phẳng */}
          <line x1="20" y1="146" x2="225" y2="146" stroke="#334155" strokeWidth="1.8" />
          {/* Cột bóng rổ nghiêng nhẹ sang phải để thấy góc tù > 90° */}
          <line x1="126" y1="146" x2="146" y2="26" stroke="#15803d" strokeWidth="4.2" strokeLinecap="round" />
          <rect x="116" y="18" width="58" height="30" rx="2" fill="#fef3c7" stroke="#b45309" strokeWidth="1.5" />
          <line x1="134" y1="48" x2="156" y2="48" stroke="#dc2626" strokeWidth="2.4" />
          {/* Tam giác đo O(126,146), A(56,146), B(138,74) */}
          <line x1="56" y1="146" x2="126" y2="146" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="126" y1="146" x2="138" y2="74" stroke="#dc2626" strokeWidth="2.2" />
          <line x1="56" y1="146" x2="138" y2="74" stroke="#0284c7" strokeWidth="2" strokeDasharray="4 3" />
          <circle cx="56" cy="146" r="2.8" fill="#0f172a" />
          <circle cx="126" cy="146" r="2.8" fill="#0f172a" />
          <circle cx="138" cy="74" r="2.8" fill="#0f172a" />
          <text x="50" y="160" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="126" y="161" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">O</text>
          <text x="147" y="78" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="90" y="160" fontSize="10" fontWeight="700" fill="#dc2626" textAnchor="middle">1 m</text>
          <text x="148" y="116" fontSize="10" fontWeight="700" fill="#dc2626">1 m</text>
          <text x="86" y="104" fontSize="10" fontWeight="700" fill="#0284c7" textAnchor="end">1,5 m</text>
        </svg>
      );

    case "t11-c7-b24-theory":
      return (
        <svg
          viewBox="0 0 260 155"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Góc giữa đường thẳng d và mặt phẳng (P) là góc giữa d và hình chiếu d' của nó trên (P)"
        >
          <polygon points="18,140 198,140 242,78 62,78" fill="#f8fafc" stroke="#64748b" strokeWidth="1.4" />
          {/* Điểm A(104, 24), hình chiếu H(104, 112), giao điểm O(182, 112) */}
          <line x1="104" y1="24" x2="104" y2="112" stroke="#15803d" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="76" y1="112" x2="210" y2="112" stroke="#0284c7" strokeWidth="1.9" />
          <line x1="88" y1="6" x2="182" y2="112" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="182" y1="112" x2="206" y2="139" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="3 3" />
          <polyline points="104,100 116,100 116,112" fill="none" stroke="#15803d" strokeWidth="1.4" />
          {/* Cung góc φ tại O */}
          <path d="M 158,112 A 24,24 0 0 1 166,94" fill="none" stroke="#dc2626" strokeWidth="1.8" />
          <circle cx="104" cy="24" r="2.6" fill="#0f172a" />
          <circle cx="104" cy="112" r="2.6" fill="#0f172a" />
          <circle cx="182" cy="112" r="2.6" fill="#0f172a" />
          <text x="95" y="25" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">A</text>
          <text x="98" y="126" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">H</text>
          <text x="190" y="106" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">O</text>
          <text x="132" y="42" fontSize="11" fontStyle="italic" fontWeight="700" fill="#dc2626">d</text>
          <text x="134" y="127" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">d&apos;</text>
          <text x="148" y="104" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#dc2626">φ</text>
          <text x="42" y="132" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">P</text>
        </svg>
      );

    case "t11-c7-b24-7-10":
      return (
        <svg
          viewBox="0 0 250 182"
          className="w-full max-w-[240px] h-auto mx-auto"
          role="img"
          aria-label="Hình chóp S.ABC có SA vuông góc (ABC) và tam giác ABC vuông tại B"
        >
          <line x1="56" y1="130" x2="218" y2="130" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="56" y1="22" x2="56" y2="130" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="56" y1="22" x2="112" y2="168" stroke="#0284c7" strokeWidth="2.2" />
          <line x1="56" y1="22" x2="218" y2="130" stroke="#334155" strokeWidth="1.6" />
          <line x1="56" y1="130" x2="112" y2="168" stroke="#334155" strokeWidth="1.7" />
          <line x1="112" y1="168" x2="218" y2="130" stroke="#15803d" strokeWidth="1.9" />
          <polyline points="56,118 67,118 67,130" fill="none" stroke="#dc2626" strokeWidth="1.4" />
          <polyline points="103,162 115,158 124,164" fill="none" stroke="#15803d" strokeWidth="1.4" />
          <text x="56" y="14" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="44" y="134" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="112" y="180" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">B</text>
          <text x="224" y="134" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
        </svg>
      );

    case "t11-c7-b24-7-11":
      return (
        <svg
          viewBox="0 0 275 190"
          className="w-full max-w-[265px] h-auto mx-auto"
          role="img"
          aria-label="Hình chóp S.ABCD có đáy hình vuông cạnh a, SA vuông góc đáy, SA = a căn 2"
        >
          {/* S(78,22), A(78,126), B(210,126), C(170,172), D(38,172), O(124,149) */}
          <line x1="78" y1="22" x2="78" y2="126" stroke="#334155" strokeWidth="1.8" strokeDasharray="4 3" />
          <line x1="78" y1="126" x2="210" y2="126" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="78" y1="126" x2="38" y2="172" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          {/* Đường chéo AC, BD và SO */}
          <line x1="78" y1="126" x2="170" y2="172" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="210" y1="126" x2="38" y2="172" stroke="#15803d" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="78" y1="22" x2="124" y2="149" stroke="#15803d" strokeWidth="1.6" strokeDasharray="4 2" />
          {/* Cạnh thấy */}
          <line x1="78" y1="22" x2="38" y2="172" stroke="#334155" strokeWidth="1.6" />
          <line x1="78" y1="22" x2="170" y2="172" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="78" y1="22" x2="210" y2="126" stroke="#334155" strokeWidth="1.6" />
          <line x1="38" y1="172" x2="170" y2="172" stroke="#334155" strokeWidth="1.6" />
          <line x1="170" y1="172" x2="210" y2="126" stroke="#334155" strokeWidth="1.6" />
          {/* Cung góc cần tìm SCA */}
          <path d="M 150,162 A 22,22 0 0 1 159,154" fill="none" stroke="#dc2626" strokeWidth="1.8" />
          <text x="148" y="152" fontSize="10.5" fontWeight="800" fill="#dc2626">?</text>
          <circle cx="124" cy="149" r="2.5" fill="#15803d" />
          {/* Nhãn SA = a√2 bằng SvgSqrt */}
          <SvgSqrt x={48} y={76} prefix="a" radicand="2" fontSize={10} color="#0f172a" />
          <text x="78" y="15" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="67" y="124" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="216" y="130" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="174" y="184" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="27" y="178" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="122" y="164" fontSize="10" fontStyle="italic" fontWeight="700" fill="#15803d">O</text>
          <text x="104" y="184" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155" textAnchor="middle">a</text>
        </svg>
      );

    case "t11-c7-b24-7-12":
      return (
        <svg
          viewBox="0 0 255 186"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Hình chóp S.ABC có SA vuông góc (ABC), tam giác ABC vuông tại B, SA = AB = BC = a, H là trung điểm SB"
        >
          <line x1="56" y1="130" x2="218" y2="130" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="56" y1="22" x2="56" y2="130" stroke="#334155" strokeWidth="1.9" />
          <line x1="56" y1="22" x2="112" y2="168" stroke="#334155" strokeWidth="1.7" />
          <line x1="56" y1="22" x2="218" y2="130" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="56" y1="130" x2="112" y2="168" stroke="#334155" strokeWidth="1.7" />
          <line x1="112" y1="168" x2="218" y2="130" stroke="#334155" strokeWidth="1.7" />
          {/* Trung điểm H của SB: (84, 95) */}
          <line x1="56" y1="130" x2="84" y2="95" stroke="#15803d" strokeWidth="2" />
          <circle cx="84" cy="95" r="2.7" fill="#15803d" />
          {/* Cung góc cần tìm SCA */}
          <path d="M 192,130 A 26,26 0 0 1 196,115" fill="none" stroke="#dc2626" strokeWidth="1.8" />
          <text x="184" y="122" fontSize="10.5" fontWeight="800" fill="#dc2626">?</text>
          <text x="56" y="14" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="44" y="134" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="112" y="180" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">B</text>
          <text x="224" y="134" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="92" y="96" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#15803d">H</text>
          <text x="46" y="78" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155">a</text>
          <text x="76" y="158" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155">a</text>
          <text x="170" y="158" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155">a</text>
        </svg>
      );

    case "t11-c7-b24-7-13":
      return (
        <svg
          viewBox="0 0 260 155"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Đường xiên SM, SM' và hình chiếu HM, HM' của chúng trên mặt phẳng (P)"
        >
          <polygon points="18,140 198,140 242,78 62,78" fill="#f8fafc" stroke="#64748b" strokeWidth="1.4" />
          {/* S(100, 20), H(100, 114), M(196, 104), M'(146, 126) */}
          <line x1="100" y1="20" x2="100" y2="114" stroke="#15803d" strokeWidth="1.9" />
          <line x1="100" y1="114" x2="196" y2="104" stroke="#0284c7" strokeWidth="1.8" />
          <line x1="100" y1="114" x2="146" y2="126" stroke="#d97706" strokeWidth="1.8" />
          <line x1="100" y1="20" x2="196" y2="104" stroke="#0284c7" strokeWidth="2" />
          <line x1="100" y1="20" x2="146" y2="126" stroke="#d97706" strokeWidth="2" />
          <polyline points="100,102 111,101 111,113" fill="none" stroke="#15803d" strokeWidth="1.4" />
          <circle cx="100" cy="20" r="2.6" fill="#0f172a" />
          <circle cx="100" cy="114" r="2.6" fill="#0f172a" />
          <circle cx="196" cy="104" r="2.6" fill="#0284c7" />
          <circle cx="146" cy="126" r="2.6" fill="#d97706" />
          <text x="100" y="13" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="90" y="122" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">H</text>
          <text x="202" y="106" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">M</text>
          <text x="152" y="134" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#d97706">M&apos;</text>
          <text x="42" y="132" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">P</text>
        </svg>
      );

    case "t11-c7-b24-7-14":
      return (
        <svg
          viewBox="0 0 265 145"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="So sánh độ cao hai máy bay cất cánh cùng vận tốc với góc 10 độ và 15 độ"
        >
          {/* Mặt đất nằm ngang */}
          <line x1="18" y1="126" x2="248" y2="126" stroke="#334155" strokeWidth="1.8" />
          {/* Đường bay 1 (10°): O(32,126) -> A1(216, 90) */}
          <line x1="32" y1="126" x2="216" y2="90" stroke="#0284c7" strokeWidth="2.1" />
          <line x1="216" y1="90" x2="216" y2="126" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="3 3" />
          {/* Đường bay 2 (15°): O(32,126) -> A2(206, 52) */}
          <line x1="32" y1="126" x2="206" y2="52" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="206" y1="52" x2="206" y2="126" stroke="#dc2626" strokeWidth="1.5" strokeDasharray="3 3" />
          <circle cx="32" cy="126" r="2.8" fill="#0f172a" />
          <circle cx="216" cy="90" r="2.8" fill="#0284c7" />
          <circle cx="206" cy="52" r="2.8" fill="#dc2626" />
          <text x="26" y="138" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">O</text>
          <text x="112" y="119" fontSize="9.5" fontWeight="700" fill="#0284c7">10°</text>
          <text x="108" y="88" fontSize="9.5" fontWeight="700" fill="#dc2626">15°</text>
          <text x="223" y="112" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#0284c7">h<tspan dy="3" fontSize="7">1</tspan></text>
          <text x="193" y="84" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#dc2626">h<tspan dy="3" fontSize="7">2</tspan></text>
          <text x="194" y="44" fontSize="9.5" fontWeight="700" fill="#dc2626">h₂ &gt; h₁</text>
        </svg>
      );

    case "t11-c7-b25-theory":
      return (
        <svg
          viewBox="0 0 260 155"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Hai mặt phẳng (P) và (Q) vuông góc nhau cắt theo giao tuyến d"
        >
          {/* Mặt phẳng nằm ngang (Q) */}
          <polygon points="20,138 202,138 242,84 60,84" fill="#f8fafc" stroke="#64748b" strokeWidth="1.4" />
          {/* Mặt phẳng thẳng đứng (P) giao tuyến d: (76,138)-(116,84) */}
          <polygon points="76,138 116,84 116,18 76,72" fill="#eff6ff" fillOpacity="0.82" stroke="#0284c7" strokeWidth="1.5" />
          <line x1="76" y1="138" x2="116" y2="84" stroke="#0f172a" strokeWidth="1.9" />
          {/* Hai tia vuông góc với giao tuyến tại O(96, 111) */}
          <line x1="96" y1="111" x2="96" y2="54" stroke="#dc2626" strokeWidth="2" />
          <line x1="96" y1="111" x2="178" y2="111" stroke="#15803d" strokeWidth="2" />
          <polyline points="96,99 108,99 108,111" fill="none" stroke="#dc2626" strokeWidth="1.5" />
          <circle cx="96" cy="111" r="2.6" fill="#0f172a" />
          <text x="86" y="42" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0284c7">P</text>
          <text x="196" y="130" fontSize="11" fontStyle="italic" fontWeight="700" fill="#334155">Q</text>
          <text x="121" y="92" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">d</text>
          <text x="84" y="122" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">O</text>
          <text x="103" y="64" fontSize="10" fontStyle="italic" fontWeight="700" fill="#dc2626">a</text>
          <text x="166" y="105" fontSize="10" fontStyle="italic" fontWeight="700" fill="#15803d">b</text>
        </svg>
      );

    case "t11-c7-b25-7-16":
      return (
        <svg
          viewBox="0 0 255 186"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Hình chóp S.ABC có SA vuông góc (ABC), AH vuông góc BC, góc nhị diện [S, BC, A] là góc SHA"
        >
          <line x1="56" y1="130" x2="218" y2="130" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="56" y1="22" x2="56" y2="130" stroke="#334155" strokeWidth="1.9" />
          <line x1="56" y1="22" x2="112" y2="168" stroke="#334155" strokeWidth="1.6" />
          <line x1="56" y1="22" x2="218" y2="130" stroke="#334155" strokeWidth="1.6" />
          <line x1="56" y1="130" x2="112" y2="168" stroke="#334155" strokeWidth="1.6" />
          <line x1="112" y1="168" x2="218" y2="130" stroke="#0284c7" strokeWidth="2" />
          {/* H trên BC: (162, 150) */}
          <line x1="56" y1="130" x2="162" y2="150" stroke="#15803d" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="56" y1="22" x2="162" y2="150" stroke="#dc2626" strokeWidth="2.1" />
          <polyline points="56,118 67,118 67,130" fill="none" stroke="#334155" strokeWidth="1.3" />
          {/* Cung góc phẳng nhị diện SHA tại H */}
          <path d="M 138,145 A 24,24 0 0 1 146,131" fill="none" stroke="#dc2626" strokeWidth="1.8" />
          <text x="132" y="138" fontSize="10.5" fontWeight="800" fill="#dc2626">?</text>
          <circle cx="162" cy="150" r="2.7" fill="#15803d" />
          <text x="56" y="14" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="44" y="134" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="112" y="180" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">B</text>
          <text x="224" y="134" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="168" y="163" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#15803d">H</text>
        </svg>
      );

    case "t11-c7-b25-7-17":
      return (
        <svg
          viewBox="0 0 260 190"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Hình lập phương ABCD.A'B'C'D' với tâm đáy O và góc phẳng nhị diện COC'"
        >
          {/* Đáy dưới: A(80,126), B(198,126), C(160,168), D(42,168), O(120,147) */}
          {/* Đáy trên: dịch (0, -88) -> A'(80,38), B'(198,38), C'(160,80), D'(42,80) */}
          <line x1="80" y1="126" x2="80" y2="38" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="80" y1="126" x2="198" y2="126" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="80" y1="126" x2="42" y2="168" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="42" y1="168" x2="160" y2="168" stroke="#334155" strokeWidth="1.5" />
          <line x1="160" y1="168" x2="198" y2="126" stroke="#334155" strokeWidth="1.5" />
          <line x1="42" y1="168" x2="42" y2="80" stroke="#334155" strokeWidth="1.5" />
          <line x1="160" y1="168" x2="160" y2="80" stroke="#0284c7" strokeWidth="1.9" />
          <line x1="198" y1="126" x2="198" y2="38" stroke="#334155" strokeWidth="1.5" />
          <polygon points="80,38 198,38 160,80 42,80" fill="none" stroke="#334155" strokeWidth="1.5" />
          {/* AC, BD và OC' */}
          <line x1="80" y1="126" x2="160" y2="168" stroke="#0284c7" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="198" y1="126" x2="42" y2="168" stroke="#15803d" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="120" y1="147" x2="160" y2="80" stroke="#dc2626" strokeWidth="2.1" strokeDasharray="4 2" />
          {/* Cung góc COC' */}
          <path d="M 134,154 A 18,18 0 0 0 130,131" fill="none" stroke="#dc2626" strokeWidth="1.7" />
          <text x="142" y="142" fontSize="10" fontWeight="800" fill="#dc2626">?</text>
          <circle cx="120" cy="147" r="2.6" fill="#0f172a" />
          <text x="70" y="123" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="204" y="130" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="164" y="180" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="31" y="175" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="76" y="30" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">A&apos;</text>
          <text x="203" y="38" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">B&apos;</text>
          <text x="166" y="84" fontSize="10" fontStyle="italic" fontWeight="700" fill="#dc2626">C&apos;</text>
          <text x="28" y="80" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">D&apos;</text>
          <text x="114" y="160" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">O</text>
        </svg>
      );

    case "t11-c7-b25-7-18":
      return (
        <svg
          viewBox="0 0 270 185"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Hình hộp chữ nhật ABCD.A'B'C'D' với đường chéo AC' và hình chiếu AC"
        >
          {/* A(76,126), B(216,126), C(178,166), D(38,166), h=82 */}
          <line x1="76" y1="126" x2="76" y2="44" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="76" y1="126" x2="216" y2="126" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="76" y1="126" x2="38" y2="166" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="38" y1="166" x2="178" y2="166" stroke="#334155" strokeWidth="1.5" />
          <line x1="178" y1="166" x2="216" y2="126" stroke="#334155" strokeWidth="1.5" />
          <line x1="38" y1="166" x2="38" y2="84" stroke="#334155" strokeWidth="1.5" />
          <line x1="178" y1="166" x2="178" y2="84" stroke="#15803d" strokeWidth="1.9" />
          <line x1="216" y1="126" x2="216" y2="44" stroke="#334155" strokeWidth="1.5" />
          <polygon points="76,44 216,44 178,84 38,84" fill="none" stroke="#334155" strokeWidth="1.5" />
          {/* Đường chéo AC' (đỏ) và hình chiếu AC (xanh dương) */}
          <line x1="76" y1="126" x2="178" y2="166" stroke="#0284c7" strokeWidth="1.8" strokeDasharray="4 3" />
          <line x1="76" y1="126" x2="178" y2="84" stroke="#dc2626" strokeWidth="2.1" strokeDasharray="5 3" />
          <text x="66" y="123" fontSize="10" fontStyle="italic" fontWeight="700" fill="#dc2626">A</text>
          <text x="222" y="130" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="182" y="178" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0284c7">C</text>
          <text x="27" y="173" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="72" y="36" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">A&apos;</text>
          <text x="222" y="44" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">B&apos;</text>
          <text x="184" y="88" fontSize="10" fontStyle="italic" fontWeight="700" fill="#dc2626">C&apos;</text>
          <text x="24" y="84" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">D&apos;</text>
          <text x="108" y="178" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#334155">a</text>
          <text x="204" y="152" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#334155">b</text>
          <text x="185" y="128" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#15803d">c</text>
        </svg>
      );

    case "t11-c7-b25-7-19":
      return (
        <svg
          viewBox="0 0 255 186"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Hình chóp đều S.ABC đáy cạnh a, cạnh bên b, trọng tâm O và trung điểm M"
        >
          {/* Đáy A(36,134), B(112,170), C(220,134), trọng tâm O(122.7, 146), trung điểm M của BC(166, 152), S(122.7, 22) */}
          <line x1="36" y1="134" x2="220" y2="134" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="36" y1="134" x2="166" y2="152" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="123" y1="22" x2="123" y2="146" stroke="#15803d" strokeWidth="1.7" strokeDasharray="4 3" />
          <line x1="123" y1="22" x2="36" y2="134" stroke="#dc2626" strokeWidth="2" />
          <line x1="123" y1="22" x2="112" y2="170" stroke="#334155" strokeWidth="1.6" />
          <line x1="123" y1="22" x2="220" y2="134" stroke="#334155" strokeWidth="1.6" />
          <line x1="123" y1="22" x2="166" y2="152" stroke="#0284c7" strokeWidth="1.8" />
          <line x1="36" y1="134" x2="112" y2="170" stroke="#334155" strokeWidth="1.6" />
          <line x1="112" y1="170" x2="220" y2="134" stroke="#334155" strokeWidth="1.6" />
          <circle cx="123" cy="146" r="2.6" fill="#15803d" />
          <circle cx="166" cy="152" r="2.6" fill="#0284c7" />
          <text x="123" y="14" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="24" y="138" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="112" y="182" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">B</text>
          <text x="225" y="138" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="115" y="159" fontSize="10" fontStyle="italic" fontWeight="700" fill="#15803d">O</text>
          <text x="172" y="164" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0284c7">M</text>
          <text x="68" y="74" fontSize="10" fontStyle="italic" fontWeight="700" fill="#dc2626">b</text>
          <text x="68" y="160" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155">a</text>
        </svg>
      );

    case "t11-c7-b25-7-20":
      return (
        <svg
          viewBox="0 0 265 155"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Mặt cắt mái nhà OAB với OA = 2,8m, OB = 4m, AB = 4,8m và độ chênh cao AH = 0,5m"
        >
          {/* Đường ngang qua B: B(226, 124), H(40, 124) */}
          <line x1="22" y1="124" x2="246" y2="124" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          {/* Tam giác OAB: A(40, 102), B(226, 124), O(108, 22) */}
          <line x1="40" y1="102" x2="40" y2="124" stroke="#15803d" strokeWidth="1.8" />
          <line x1="40" y1="102" x2="226" y2="124" stroke="#334155" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="108" y1="22" x2="40" y2="102" stroke="#0284c7" strokeWidth="2.2" />
          <line x1="108" y1="22" x2="226" y2="124" stroke="#dc2626" strokeWidth="2.2" />
          {/* Cung góc AOB và góc OBH */}
          <path d="M 96,36 A 20,20 0 0 0 123,35" fill="none" stroke="#0284c7" strokeWidth="1.6" />
          <path d="M 198,124 A 28,28 0 0 1 205,106" fill="none" stroke="#dc2626" strokeWidth="1.7" />
          <circle cx="108" cy="22" r="2.6" fill="#0f172a" />
          <circle cx="40" cy="102" r="2.6" fill="#0f172a" />
          <circle cx="226" cy="124" r="2.6" fill="#0f172a" />
          <text x="108" y="15" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">O</text>
          <text x="28" y="104" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="232" y="128" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="28" y="134" fontSize="10" fontStyle="italic" fontWeight="700" fill="#15803d">H</text>
          <text x="64" y="58" fontSize="9.5" fontWeight="700" fill="#0284c7" textAnchor="end">2,8 m</text>
          <text x="176" y="68" fontSize="9.5" fontWeight="700" fill="#dc2626">4 m</text>
          <text x="128" y="110" fontSize="9.5" fontWeight="700" fill="#334155">4,8 m</text>
          <text x="45" y="117" fontSize="8.5" fontWeight="700" fill="#15803d">0,5 m</text>
          <text x="188" y="115" fontSize="9.5" fontWeight="800" fill="#dc2626">?</text>
        </svg>
      );

    case "t11-c7-b26-theory":
      return (
        <svg
          viewBox="0 0 280 150"
          className="w-full max-w-[270px] h-auto mx-auto"
          role="img"
          aria-label="Khoảng cách từ điểm M đến mặt phẳng (P) và đoạn vuông góc chung MN của hai đường thẳng chéo nhau"
        >
          {/* Hình trái: d(M, (P)) = MH */}
          <polygon points="12,136 120,136 144,88 36,88" fill="#f8fafc" stroke="#64748b" strokeWidth="1.3" />
          <line x1="76" y1="24" x2="76" y2="112" stroke="#dc2626" strokeWidth="2.1" />
          <polyline points="76,101 87,101 87,112" fill="none" stroke="#dc2626" strokeWidth="1.4" />
          <circle cx="76" cy="24" r="2.7" fill="#0f172a" />
          <circle cx="76" cy="112" r="2.7" fill="#0f172a" />
          <text x="84" y="28" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">M</text>
          <text x="84" y="124" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">H</text>
          <text x="28" y="128" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#334155">P</text>

          {/* Hình phải: đoạn vuông góc chung MN giữa a và b */}
          <line x1="160" y1="36" x2="268" y2="24" stroke="#0284c7" strokeWidth="2" />
          <line x1="164" y1="128" x2="264" y2="96" stroke="#15803d" strokeWidth="2" />
          <line x1="214" y1="30" x2="214" y2="112" stroke="#dc2626" strokeWidth="2.1" />
          <polyline points="214,41 224,40 224,29" fill="none" stroke="#dc2626" strokeWidth="1.3" />
          <polyline points="214,101 224,98 224,109" fill="none" stroke="#dc2626" strokeWidth="1.3" />
          <circle cx="214" cy="30" r="2.6" fill="#0f172a" />
          <circle cx="214" cy="112" r="2.6" fill="#0f172a" />
          <text x="166" y="28" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0284c7">a</text>
          <text x="258" y="90" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#15803d">b</text>
          <text x="204" y="26" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">M</text>
          <text x="204" y="122" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="end">N</text>
        </svg>
      );

    case "t11-c7-b26-7-22":
      return (
        <svg
          viewBox="0 0 268 190"
          className="w-full max-w-[258px] h-auto mx-auto"
          role="img"
          aria-label="Hình chóp S.ABCD đáy hình vuông cạnh a, tam giác SAD đều vuông góc đáy, đường cao SH và đoạn vuông góc chung AK"
        >
          {/* Đáy A(78,128), B(210,128), C(170,172), D(38,172); H trung điểm AD=(58,150), S(58,24), K trung điểm SD=(48,98) */}
          <line x1="78" y1="128" x2="210" y2="128" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="78" y1="128" x2="38" y2="172" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="58" y1="24" x2="78" y2="128" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          {/* Đường cao SH (đỏ) và AK vuông góc SD (xanh dương) */}
          <line x1="58" y1="24" x2="58" y2="150" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 2" />
          <line x1="78" y1="128" x2="48" y2="98" stroke="#0284c7" strokeWidth="2" strokeDasharray="4 2" />
          {/* Cạnh thấy */}
          <line x1="58" y1="24" x2="38" y2="172" stroke="#334155" strokeWidth="1.7" />
          <line x1="58" y1="24" x2="170" y2="172" stroke="#334155" strokeWidth="1.6" />
          <line x1="58" y1="24" x2="210" y2="128" stroke="#334155" strokeWidth="1.6" />
          <line x1="38" y1="172" x2="170" y2="172" stroke="#334155" strokeWidth="1.6" />
          <line x1="170" y1="172" x2="210" y2="128" stroke="#15803d" strokeWidth="1.9" />
          <circle cx="58" cy="150" r="2.6" fill="#dc2626" />
          <circle cx="48" cy="98" r="2.6" fill="#0284c7" />
          <text x="58" y="16" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="84" y="122" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="216" y="132" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="174" y="184" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="27" y="178" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="64" y="162" fontSize="10" fontStyle="italic" fontWeight="700" fill="#dc2626">H</text>
          <text x="34" y="100" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0284c7">K</text>
        </svg>
      );

    case "t11-c7-b26-7-23":
      return (
        <svg
          viewBox="0 0 270 188"
          className="w-full max-w-[260px] h-auto mx-auto"
          role="img"
          aria-label="Hình hộp chữ nhật ABCD.A'B'C'D' với CH vuông góc BD và đoạn vuông góc chung OO'"
        >
          {/* A(76,126), B(216,126), C(178,166), D(38,166), h=82; O(127,146), O'(127,64) */}
          <line x1="76" y1="126" x2="76" y2="44" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="76" y1="126" x2="216" y2="126" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="76" y1="126" x2="38" y2="166" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="38" y1="166" x2="178" y2="166" stroke="#334155" strokeWidth="1.5" />
          <line x1="178" y1="166" x2="216" y2="126" stroke="#334155" strokeWidth="1.5" />
          <line x1="38" y1="166" x2="38" y2="84" stroke="#334155" strokeWidth="1.5" />
          <line x1="178" y1="166" x2="178" y2="84" stroke="#334155" strokeWidth="1.6" />
          <line x1="216" y1="126" x2="216" y2="44" stroke="#334155" strokeWidth="1.5" />
          <polygon points="76,44 216,44 178,84 38,84" fill="none" stroke="#334155" strokeWidth="1.5" />
          {/* Đường chéo AC, BD, B'D' và OO' (đỏ) + CH (xanh dương) */}
          <line x1="76" y1="126" x2="178" y2="166" stroke="#15803d" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="216" y1="126" x2="38" y2="166" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="216" y1="44" x2="38" y2="84" stroke="#15803d" strokeWidth="1.7" />
          <line x1="127" y1="146" x2="127" y2="64" stroke="#dc2626" strokeWidth="2.1" strokeDasharray="4 2" />
          <line x1="178" y1="166" x2="152" y2="140" stroke="#0284c7" strokeWidth="1.8" strokeDasharray="3 2" />
          <circle cx="127" cy="146" r="2.5" fill="#dc2626" />
          <circle cx="127" cy="64" r="2.5" fill="#dc2626" />
          <circle cx="152" cy="140" r="2.3" fill="#0284c7" />
          <text x="66" y="123" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="222" y="130" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="182" y="178" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="27" y="173" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="72" y="36" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">A&apos;</text>
          <text x="222" y="44" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">B&apos;</text>
          <text x="184" y="88" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">C&apos;</text>
          <text x="24" y="84" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">D&apos;</text>
          <text x="115" y="156" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#dc2626">O</text>
          <text x="114" y="62" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#dc2626">O&apos;</text>
          <text x="155" y="134" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#0284c7">H</text>
        </svg>
      );

    case "t11-c7-b26-7-24":
      return (
        <svg
          viewBox="0 0 255 182"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Tứ diện đều ABCD cạnh a có đoạn vuông góc chung MN nối trung điểm AB và CD"
        >
          {/* A(122,20), B(36,128), C(110,168), D(224,128); M(79,74), N(167,148) */}
          <line x1="36" y1="128" x2="224" y2="128" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <polygon points="122,20 36,128 110,168 224,128" fill="none" stroke="#334155" strokeWidth="1.6" />
          <line x1="122" y1="20" x2="110" y2="168" stroke="#334155" strokeWidth="1.6" />
          {/* Đường trung tuyến AN, BN nét đứt và đoạn vuông góc chung MN (đỏ) */}
          <line x1="122" y1="20" x2="167" y2="148" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="3 3" />
          <line x1="36" y1="128" x2="167" y2="148" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="3 3" />
          <line x1="79" y1="74" x2="167" y2="148" stroke="#dc2626" strokeWidth="2.2" />
          <circle cx="79" cy="74" r="2.8" fill="#dc2626" />
          <circle cx="167" cy="148" r="2.8" fill="#dc2626" />
          <text x="122" y="14" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">A</text>
          <text x="24" y="132" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="110" y="180" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">C</text>
          <text x="230" y="132" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="66" y="72" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#dc2626">M</text>
          <text x="174" y="160" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#dc2626">N</text>
        </svg>
      );

    case "t11-c7-b26-7-25":
      return (
        <svg
          viewBox="0 0 260 190"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Hình lập phương ABCD.A'B'C'D' với hai mặt phẳng song song (D'AC), (BC'A') và đường chéo DB' cắt tại E, F"
        >
          {/* A(80,126), B(198,126), C(160,168), D(42,168); A'(80,38), B'(198,38), C'(160,80), D'(42,80) */}
          <line x1="80" y1="126" x2="80" y2="38" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="80" y1="126" x2="198" y2="126" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="80" y1="126" x2="42" y2="168" stroke="#94a3b8" strokeWidth="1.3" strokeDasharray="4 3" />
          <line x1="42" y1="168" x2="160" y2="168" stroke="#334155" strokeWidth="1.5" />
          <line x1="160" y1="168" x2="198" y2="126" stroke="#334155" strokeWidth="1.5" />
          <line x1="42" y1="168" x2="42" y2="80" stroke="#334155" strokeWidth="1.5" />
          <line x1="160" y1="168" x2="160" y2="80" stroke="#334155" strokeWidth="1.5" />
          <line x1="198" y1="126" x2="198" y2="38" stroke="#334155" strokeWidth="1.5" />
          <polygon points="80,38 198,38 160,80 42,80" fill="none" stroke="#334155" strokeWidth="1.5" />
          {/* Mặt phẳng (D'AC) xanh dương */}
          <polygon points="42,80 80,126 160,168" fill="#dbeafe" fillOpacity="0.4" stroke="#0284c7" strokeWidth="1.6" />
          {/* Mặt phẳng (BC'A') xanh lá */}
          <polygon points="198,126 160,80 80,38" fill="#dcfce7" fillOpacity="0.4" stroke="#15803d" strokeWidth="1.6" />
          {/* Đường chéo DB': D(42,168) -> B'(198,38), E = 1/3 -> (94, 124.7), F = 2/3 -> (146, 81.3) */}
          <line x1="42" y1="168" x2="198" y2="38" stroke="#dc2626" strokeWidth="2.1" strokeDasharray="5 3" />
          <circle cx="94" cy="124.7" r="3" fill="#dc2626" />
          <circle cx="146" cy="81.3" r="3" fill="#dc2626" />
          <text x="69" y="123" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0284c7">A</text>
          <text x="204" y="130" fontSize="10" fontStyle="italic" fontWeight="700" fill="#15803d">B</text>
          <text x="164" y="180" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0284c7">C</text>
          <text x="30" y="175" fontSize="10" fontStyle="italic" fontWeight="700" fill="#dc2626">D</text>
          <text x="76" y="30" fontSize="10" fontStyle="italic" fontWeight="700" fill="#15803d">A&apos;</text>
          <text x="204" y="38" fontSize="10" fontStyle="italic" fontWeight="700" fill="#dc2626">B&apos;</text>
          <text x="166" y="84" fontSize="10" fontStyle="italic" fontWeight="700" fill="#15803d">C&apos;</text>
          <text x="28" y="80" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0284c7">D&apos;</text>
          <text x="97" y="138" fontSize="10" fontStyle="italic" fontWeight="800" fill="#dc2626">E</text>
          <text x="148" y="75" fontSize="10" fontStyle="italic" fontWeight="800" fill="#dc2626">F</text>
        </svg>
      );

    case "t11-c7-b26-7-26":
      return (
        <svg
          viewBox="0 0 245 182"
          className="w-full max-w-[235px] h-auto mx-auto"
          role="img"
          aria-label="Giá đỡ ba chân hình chóp đều S.ABC cạnh bên 129 cm, cạnh đáy 110 cm, tìm chiều cao SO"
        >
          {/* S(122,22), A(38,140), B(112,168), C(208,140), O(119,149) */}
          <line x1="38" y1="140" x2="208" y2="140" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="38" y1="140" x2="112" y2="168" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 3" />
          <line x1="112" y1="168" x2="208" y2="140" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 3" />
          {/* 3 chân giá đỡ */}
          <line x1="122" y1="22" x2="38" y2="140" stroke="#7f1d1d" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="122" y1="22" x2="112" y2="168" stroke="#991b1b" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="122" y1="22" x2="208" y2="140" stroke="#7f1d1d" strokeWidth="2.6" strokeLinecap="round" />
          {/* Chiều cao cần tính SO (đỏ, nét liền + ?) */}
          <line x1="122" y1="22" x2="122" y2="149" stroke="#dc2626" strokeWidth="2.1" />
          <circle cx="122" cy="149" r="2.6" fill="#dc2626" />
          <text x="122" y="14" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="26" y="144" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="112" y="179" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">B</text>
          <text x="214" y="144" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="131" y="155" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#dc2626">O</text>
          <text x="132" y="92" fontSize="11" fontWeight="800" fill="#dc2626">?</text>
          <text x="58" y="80" fontSize="9.5" fontWeight="700" fill="#7f1d1d" textAnchor="end">129 cm</text>
          <text x="64" y="165" fontSize="9" fontWeight="700" fill="#0284c7">110 cm</text>
          <text x="172" y="165" fontSize="9" fontWeight="700" fill="#0284c7">110 cm</text>
        </svg>
      );

    case "t11-c7-b27-theory":
      return (
        <svg
          viewBox="0 0 330 140"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Ba khối đa diện cơ bản: khối lăng trụ, khối chóp và khối chóp cụt đều"
        >
          {/* 1. Khối lăng trụ */}
          <polygon points="18,108 54,122 92,104" fill="#eff6ff" stroke="#0284c7" strokeWidth="1.4" />
          <polygon points="28,28 64,42 102,24" fill="#dbeafe" fillOpacity="0.65" stroke="#0284c7" strokeWidth="1.4" />
          <line x1="18" y1="108" x2="28" y2="28" stroke="#334155" strokeWidth="1.4" />
          <line x1="54" y1="122" x2="64" y2="42" stroke="#334155" strokeWidth="1.4" />
          <line x1="92" y1="104" x2="102" y2="24" stroke="#334155" strokeWidth="1.4" />
          <line x1="60" y1="36" x2="60" y2="112" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="3 2" />
          <text x="66" y="80" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#dc2626">h</text>
          <text x="56" y="135" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="middle">Lăng trụ (V = Sh)</text>

          {/* 2. Khối chóp */}
          <polygon points="128,108 164,122 204,104" fill="#fef2f2" stroke="#dc2626" strokeWidth="1.4" />
          <line x1="164" y1="22" x2="128" y2="108" stroke="#334155" strokeWidth="1.4" />
          <line x1="164" y1="22" x2="164" y2="122" stroke="#334155" strokeWidth="1.4" />
          <line x1="164" y1="22" x2="204" y2="104" stroke="#334155" strokeWidth="1.4" />
          <line x1="164" y1="22" x2="164" y2="108" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="3 2" />
          <text x="171" y="76" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#dc2626">h</text>
          <text x="166" y="135" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="middle">Khối chóp (V = ⅓Sh)</text>

          {/* 3. Khối chóp cụt đều */}
          <polygon points="234,116 296,116 312,96 250,96" fill="#f0fdf4" stroke="#15803d" strokeWidth="1.4" />
          <polygon points="254,44 290,44 298,32 262,32" fill="#dcfce7" stroke="#15803d" strokeWidth="1.4" />
          <line x1="234" y1="116" x2="254" y2="44" stroke="#334155" strokeWidth="1.4" />
          <line x1="296" y1="116" x2="290" y2="44" stroke="#334155" strokeWidth="1.4" />
          <line x1="312" y1="96" x2="298" y2="32" stroke="#334155" strokeWidth="1.4" />
          <line x1="250" y1="96" x2="262" y2="32" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 2" />
          <line x1="274" y1="38" x2="274" y2="106" stroke="#dc2626" strokeWidth="1.6" strokeDasharray="3 2" />
          <text x="280" y="76" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#dc2626">h</text>
          <text x="274" y="135" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="middle">Chóp cụt đều</text>
        </svg>
      );

    case "t11-c7-b27-7-29":
      return (
        <svg
          viewBox="0 0 255 182"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Khối lăng trụ đứng ABC.A'B'C' có AA' = 5 cm, AB = 6 cm, BC = 2 cm, góc ABC = 150 độ"
        >
          {/* Đáy dưới A(38,142), B(148,166), C(216,138) | Đáy trên dịch (0, -100) */}
          <line x1="38" y1="142" x2="216" y2="138" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="38" y1="142" x2="148" y2="166" stroke="#0284c7" strokeWidth="1.9" />
          <line x1="148" y1="166" x2="216" y2="138" stroke="#0284c7" strokeWidth="1.9" />
          <line x1="38" y1="142" x2="38" y2="42" stroke="#dc2626" strokeWidth="2" />
          <line x1="148" y1="166" x2="148" y2="66" stroke="#334155" strokeWidth="1.6" />
          <line x1="216" y1="138" x2="216" y2="38" stroke="#334155" strokeWidth="1.6" />
          <polygon points="38,42 148,66 216,38" fill="#eff6ff" fillOpacity="0.45" stroke="#334155" strokeWidth="1.6" />
          {/* Cung góc 150° tại B */}
          <path d="M 130,162 A 20,20 0 0 1 166,158" fill="none" stroke="#15803d" strokeWidth="1.6" />
          <text x="148" y="152" fontSize="9" fontWeight="700" fill="#15803d" textAnchor="middle">150°</text>
          <text x="26" y="146" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="148" y="178" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">B</text>
          <text x="222" y="142" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="26" y="40" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A&apos;</text>
          <text x="154" y="68" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B&apos;</text>
          <text x="222" y="38" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C&apos;</text>
          <text x="32" y="96" fontSize="9.5" fontWeight="700" fill="#dc2626" textAnchor="end">5 cm</text>
          <text x="86" y="168" fontSize="9.5" fontWeight="700" fill="#0284c7" textAnchor="middle">6 cm</text>
          <text x="192" y="164" fontSize="9.5" fontWeight="700" fill="#0284c7">2 cm</text>
        </svg>
      );

    case "t11-c7-b27-7-30":
      return (
        <svg
          viewBox="0 0 260 188"
          className="w-full max-w-[250px] h-auto mx-auto"
          role="img"
          aria-label="Khối chóp đều S.ABCD đáy cạnh 6 cm, tâm O và trung điểm M của BC"
        >
          {/* A(76,128), B(208,128), C(168,172), D(36,172); O(122,150), M(188,150), S(122,22) */}
          <line x1="76" y1="128" x2="208" y2="128" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="76" y1="128" x2="36" y2="172" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="76" y1="128" x2="168" y2="172" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="208" y1="128" x2="36" y2="172" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="122" y1="22" x2="76" y2="128" stroke="#dc2626" strokeWidth="1.7" strokeDasharray="4 3" />
          <line x1="122" y1="22" x2="122" y2="150" stroke="#15803d" strokeWidth="1.9" strokeDasharray="4 2" />
          <line x1="122" y1="150" x2="188" y2="150" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="3 2" />
          <line x1="122" y1="22" x2="188" y2="150" stroke="#0284c7" strokeWidth="1.8" />
          <line x1="122" y1="22" x2="36" y2="172" stroke="#334155" strokeWidth="1.6" />
          <line x1="122" y1="22" x2="168" y2="172" stroke="#334155" strokeWidth="1.6" />
          <line x1="122" y1="22" x2="208" y2="128" stroke="#334155" strokeWidth="1.6" />
          <line x1="36" y1="172" x2="168" y2="172" stroke="#334155" strokeWidth="1.6" />
          <line x1="168" y1="172" x2="208" y2="128" stroke="#334155" strokeWidth="1.6" />
          <circle cx="122" cy="150" r="2.5" fill="#15803d" />
          <circle cx="188" cy="150" r="2.5" fill="#0284c7" />
          <text x="122" y="15" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="65" y="126" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="214" y="132" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="172" y="184" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="25" y="178" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="115" y="162" fontSize="10" fontStyle="italic" fontWeight="700" fill="#15803d">O</text>
          <text x="195" y="156" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0284c7">M</text>
          <text x="102" y="184" fontSize="9.5" fontWeight="700" fill="#334155" textAnchor="middle">6 cm</text>
        </svg>
      );

    case "t11-c7-b27-7-31":
      return (
        <svg
          viewBox="0 0 265 186"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Khối lăng trụ xiên ABC.A'B'C' có A'A = A'B = A'C = b và đường cao A'O vuông góc đáy"
        >
          {/* Đáy dưới A(30,144), B(106,172), C(192,140); trọng tâm O(109, 152) */}
          {/* A'(109, 44) -> dịch (+79, -100) -> B'(185, 72), C'(254, 40) */}
          <line x1="30" y1="144" x2="192" y2="140" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="109" y1="44" x2="109" y2="152" stroke="#dc2626" strokeWidth="2" strokeDasharray="4 2" />
          <line x1="109" y1="44" x2="106" y2="172" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 2" />
          <line x1="109" y1="44" x2="192" y2="140" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 2" />
          {/* Cạnh lăng trụ */}
          <line x1="30" y1="144" x2="106" y2="172" stroke="#334155" strokeWidth="1.6" />
          <line x1="106" y1="172" x2="192" y2="140" stroke="#334155" strokeWidth="1.6" />
          <line x1="30" y1="144" x2="109" y2="44" stroke="#0284c7" strokeWidth="1.9" />
          <line x1="106" y1="172" x2="185" y2="72" stroke="#334155" strokeWidth="1.6" />
          <line x1="192" y1="140" x2="254" y2="40" stroke="#334155" strokeWidth="1.6" />
          <polygon points="109,44 185,72 254,40" fill="#eff6ff" fillOpacity="0.45" stroke="#334155" strokeWidth="1.6" />
          <circle cx="109" cy="152" r="2.6" fill="#dc2626" />
          <text x="19" y="148" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="106" y="183" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">B</text>
          <text x="198" y="146" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="104" y="36" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">A&apos;</text>
          <text x="188" y="84" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">B&apos;</text>
          <text x="255" y="36" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C&apos;</text>
          <text x="115" y="160" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#dc2626">O</text>
          <text x="58" y="90" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0284c7">b</text>
          <text x="64" y="168" fontSize="10" fontStyle="italic" fontWeight="700" fill="#334155">a</text>
        </svg>
      );

    case "t11-c7-b27-7-32":
      return (
        <svg
          viewBox="0 0 330 160"
          className="w-full max-w-[320px] h-auto mx-auto"
          role="img"
          aria-label="Tấm tôn hình vuông 8 dm cắt gấp thành thùng hình chóp cụt đều đáy 3 dm và miệng 6 dm"
        >
          {/* Hình trái: bản trải tấm tôn 8x8 dm (112x112px tại x=24..136, y=20..132) */}
          <rect x="24" y="20" width="112" height="112" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 2" />
          {/* 4 cánh hình thang cân + đáy vuông 3 dm ở giữa (42x42px tại x=59..101, y=55..97) */}
          <polygon points="38,20 122,20 101,55 59,55" fill="#cbd5e1" stroke="#334155" strokeWidth="1.3" />
          <polygon points="38,132 122,132 101,97 59,97" fill="#cbd5e1" stroke="#334155" strokeWidth="1.3" />
          <polygon points="24,34 24,118 59,97 59,55" fill="#cbd5e1" stroke="#334155" strokeWidth="1.3" />
          <polygon points="136,34 136,118 101,97 101,55" fill="#cbd5e1" stroke="#334155" strokeWidth="1.3" />
          <rect x="59" y="55" width="42" height="42" fill="#c7d2fe" stroke="#0284c7" strokeWidth="1.5" />
          <text x="80" y="79" fontSize="9" fontWeight="700" fill="#0284c7" textAnchor="middle">3 dm</text>
          <text x="142" y="79" fontSize="9" fontWeight="700" fill="#334155">8 dm</text>
          <text x="31" y="15" fontSize="8.5" fontWeight="700" fill="#dc2626" textAnchor="middle">1 dm</text>
          <text x="80" y="150" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="middle">Cắt từ tấm tôn 8×8 dm</text>

          {/* Mũi tên chuyển sang thùng 3D */}
          <line x1="168" y1="76" x2="194" y2="76" stroke="#64748b" strokeWidth="1.6" />
          <polygon points="194,76 187,72.5 187,79.5" fill="#64748b" />

          {/* Hình phải: Thùng chóp cụt đều (miệng trên 6 dm, đáy dưới 3 dm) */}
          <polygon points="212,48 292,48 312,26 232,26" fill="#e0f2fe" fillOpacity="0.65" stroke="#0284c7" strokeWidth="1.5" />
          <polygon points="236,126 276,126 286,114 246,114" fill="#c7d2fe" stroke="#334155" strokeWidth="1.3" />
          <line x1="212" y1="48" x2="236" y2="126" stroke="#334155" strokeWidth="1.6" />
          <line x1="292" y1="48" x2="276" y2="126" stroke="#334155" strokeWidth="1.6" />
          <line x1="312" y1="26" x2="286" y2="114" stroke="#334155" strokeWidth="1.6" />
          <line x1="232" y1="26" x2="246" y2="114" stroke="#94a3b8" strokeWidth="1.2" strokeDasharray="3 2" />
          {/* Đường cao h = 2 dm */}
          <line x1="261" y1="37" x2="261" y2="120" stroke="#dc2626" strokeWidth="1.8" strokeDasharray="3 2" />
          <text x="268" y="84" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#dc2626">h</text>
          <text x="272" y="21" fontSize="9" fontWeight="700" fill="#0284c7" textAnchor="middle">6 dm</text>
          <text x="256" y="138" fontSize="9" fontWeight="700" fill="#334155" textAnchor="middle">3 dm</text>
          <text x="262" y="152" fontSize="9.5" fontWeight="700" fill="#0f172a" textAnchor="middle">Thùng chóp cụt đều</text>
        </svg>
      );

    case "t11-c7-cc7-7-38":
      return (
        <svg
          viewBox="0 0 255 182"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Tứ diện vuông OABC có OA, OB, OC đôi một vuông góc và khoảng cách OK từ O đến (ABC)"
        >
          {/* O(62,130), A(62,24), B(116,170), C(222,130) */}
          <line x1="62" y1="130" x2="222" y2="130" stroke="#334155" strokeWidth="1.6" strokeDasharray="4 3" />
          <line x1="62" y1="24" x2="62" y2="130" stroke="#334155" strokeWidth="1.8" />
          <line x1="62" y1="130" x2="116" y2="170" stroke="#334155" strokeWidth="1.7" />
          <line x1="62" y1="24" x2="116" y2="170" stroke="#0284c7" strokeWidth="1.7" />
          <line x1="62" y1="24" x2="222" y2="130" stroke="#0284c7" strokeWidth="1.7" />
          <line x1="116" y1="170" x2="222" y2="130" stroke="#0284c7" strokeWidth="1.8" />
          {/* OH ⊥ BC tại H(156, 155), AH và OK ⊥ AH tại K(116, 98) */}
          <line x1="62" y1="130" x2="156" y2="155" stroke="#15803d" strokeWidth="1.4" strokeDasharray="3 3" />
          <line x1="62" y1="24" x2="156" y2="155" stroke="#15803d" strokeWidth="1.5" />
          <line x1="62" y1="130" x2="116" y2="98" stroke="#dc2626" strokeWidth="2.1" />
          <circle cx="156" cy="155" r="2.3" fill="#15803d" />
          <circle cx="116" cy="98" r="2.7" fill="#dc2626" />
          <text x="62" y="16" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">A</text>
          <text x="50" y="134" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">O</text>
          <text x="114" y="181" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">B</text>
          <text x="228" y="134" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="162" y="166" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#15803d">H</text>
          <text x="122" y="96" fontSize="10" fontStyle="italic" fontWeight="700" fill="#dc2626">K</text>
          <text x="50" y="78" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#334155">a</text>
          <text x="166" y="124" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#334155">2a</text>
          <SvgSqrt x={54} y={162} prefix="a" radicand="2" fontSize={9.5} color="#334155" />
        </svg>
      );

    case "t11-c7-cc7-7-39":
      return (
        <svg
          viewBox="0 0 255 182"
          className="w-full max-w-[245px] h-auto mx-auto"
          role="img"
          aria-label="Tứ diện ABCD có I là trung điểm BC, đường cao AH và đoạn vuông góc chung IJ"
        >
          {/* A(118,20), B(36,128), C(112,168), D(224,128); I trung điểm BC(74,148), H trên ID(130,141), J trên AD(174,77) */}
          <line x1="36" y1="128" x2="224" y2="128" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <polygon points="118,20 36,128 112,168 224,128" fill="none" stroke="#334155" strokeWidth="1.6" />
          <line x1="118" y1="20" x2="112" y2="168" stroke="#334155" strokeWidth="1.6" />
          {/* Mặt (AID): AI, ID */}
          <line x1="118" y1="20" x2="74" y2="148" stroke="#0284c7" strokeWidth="1.7" />
          <line x1="74" y1="148" x2="224" y2="128" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 3" />
          {/* AH ⊥ ID (xanh lá) và IJ ⊥ AD (đỏ) */}
          <line x1="118" y1="20" x2="130" y2="141" stroke="#15803d" strokeWidth="1.8" strokeDasharray="4 2" />
          <line x1="74" y1="148" x2="174" y2="77" stroke="#dc2626" strokeWidth="2" />
          <circle cx="74" cy="148" r="2.6" fill="#0284c7" />
          <circle cx="130" cy="141" r="2.5" fill="#15803d" />
          <circle cx="174" cy="77" r="2.6" fill="#dc2626" />
          <text x="118" y="14" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">A</text>
          <text x="24" y="132" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="112" y="180" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">C</text>
          <text x="230" y="132" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="64" y="160" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0284c7">I</text>
          <text x="136" y="153" fontSize="10" fontStyle="italic" fontWeight="700" fill="#15803d">H</text>
          <text x="182" y="75" fontSize="10" fontStyle="italic" fontWeight="700" fill="#dc2626">J</text>
        </svg>
      );

    case "t11-c7-cc7-7-41":
      return (
        <svg
          viewBox="0 0 265 188"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Hình chóp S.ABCD đáy hình vuông cạnh a, tam giác SAD vuông cân tại S, đường cao SH và HK vuông góc SM"
        >
          {/* A(78,128), B(208,128), C(168,172), D(38,172); H(58,150), M(188,150), S(58,42), K trên SM(102, 79) */}
          <line x1="78" y1="128" x2="208" y2="128" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="78" y1="128" x2="38" y2="172" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="58" y1="42" x2="78" y2="128" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="58" y1="42" x2="58" y2="150" stroke="#15803d" strokeWidth="1.9" strokeDasharray="4 2" />
          <line x1="58" y1="150" x2="188" y2="150" stroke="#0284c7" strokeWidth="1.5" strokeDasharray="4 2" />
          <line x1="58" y1="42" x2="188" y2="150" stroke="#0284c7" strokeWidth="1.7" />
          <line x1="58" y1="150" x2="102" y2="79" stroke="#dc2626" strokeWidth="2.1" />
          <line x1="58" y1="42" x2="38" y2="172" stroke="#334155" strokeWidth="1.6" />
          <line x1="58" y1="42" x2="168" y2="172" stroke="#334155" strokeWidth="1.6" />
          <line x1="58" y1="42" x2="208" y2="128" stroke="#334155" strokeWidth="1.6" />
          <line x1="38" y1="172" x2="168" y2="172" stroke="#334155" strokeWidth="1.6" />
          <line x1="168" y1="172" x2="208" y2="128" stroke="#334155" strokeWidth="1.6" />
          <circle cx="58" cy="150" r="2.5" fill="#15803d" />
          <circle cx="188" cy="150" r="2.5" fill="#0284c7" />
          <circle cx="102" cy="79" r="2.6" fill="#dc2626" />
          <text x="58" y="34" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="84" y="122" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="214" y="132" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="172" y="184" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="27" y="178" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="64" y="162" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#15803d">H</text>
          <text x="195" y="156" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#0284c7">M</text>
          <text x="108" y="76" fontSize="10" fontStyle="italic" fontWeight="700" fill="#dc2626">K</text>
        </svg>
      );

    case "t11-c7-cc7-7-44":
      return (
        <svg
          viewBox="0 0 268 188"
          className="w-full max-w-[258px] h-auto mx-auto"
          role="img"
          aria-label="Hình chóp S.ABCD có đáy hình thang cân AB = a, CD = 2a và đường cao SO với O = AC giao BD"
        >
          {/* Hình thang cân: C(222,158), D(30,158) (CD=192), A(84,118), B(168,118); O = AC ∩ BD -> 1/3 từ AB: (126, 131.3), S(126, 22) */}
          <line x1="84" y1="118" x2="168" y2="118" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="84" y1="118" x2="30" y2="158" stroke="#334155" strokeWidth="1.6" />
          <line x1="168" y1="118" x2="222" y2="158" stroke="#334155" strokeWidth="1.6" />
          <line x1="30" y1="158" x2="222" y2="158" stroke="#334155" strokeWidth="1.7" />
          {/* Đường chéo AC, BD và SO */}
          <line x1="84" y1="118" x2="222" y2="158" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="168" y1="118" x2="30" y2="158" stroke="#0284c7" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="126" y1="22" x2="126" y2="131" stroke="#dc2626" strokeWidth="2.1" strokeDasharray="4 2" />
          {/* Cạnh bên */}
          <line x1="126" y1="22" x2="84" y2="118" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="126" y1="22" x2="168" y2="118" stroke="#64748b" strokeWidth="1.4" strokeDasharray="4 3" />
          <line x1="126" y1="22" x2="30" y2="158" stroke="#334155" strokeWidth="1.6" />
          <line x1="126" y1="22" x2="222" y2="158" stroke="#334155" strokeWidth="1.6" />
          <circle cx="126" cy="131" r="2.7" fill="#dc2626" />
          <text x="126" y="15" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">S</text>
          <text x="74" y="116" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">A</text>
          <text x="174" y="116" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">B</text>
          <text x="228" y="162" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="18" y="162" fontSize="10" fontStyle="italic" fontWeight="700" fill="#0f172a">D</text>
          <text x="133" y="142" fontSize="10" fontStyle="italic" fontWeight="700" fill="#dc2626">O</text>
          <text x="126" y="172" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#334155" textAnchor="middle">2a</text>
          <text x="126" y="113" fontSize="9" fontStyle="italic" fontWeight="700" fill="#64748b" textAnchor="middle">a</text>
        </svg>
      );

    case "t11-c7-cc7-7-45":
      return (
        <svg
          viewBox="0 0 265 162"
          className="w-full max-w-[255px] h-auto mx-auto"
          role="img"
          aria-label="Cây cột AB = 10 m nghiêng 80 độ, bóng BC = 12 m tạo góc 120 độ với cột, tìm góc tia nắng AC với mặt đất"
        >
          {/* Mặt đất phẳng */}
          <polygon points="18,144 206,144 248,96 60,96" fill="#f8fafc" stroke="#64748b" strokeWidth="1.3" />
          {/* H(74, 122), A(74, 24), B(94, 126), C(214, 126) */}
          <line x1="74" y1="24" x2="74" y2="122" stroke="#15803d" strokeWidth="1.6" strokeDasharray="4 2" />
          <line x1="74" y1="122" x2="214" y2="126" stroke="#15803d" strokeWidth="1.4" strokeDasharray="4 3" />
          {/* Cột AB = 10m (xanh dương), bóng BC = 12m (đen), tia sáng AC (đỏ) */}
          <line x1="74" y1="24" x2="94" y2="126" stroke="#0284c7" strokeWidth="2.4" />
          <line x1="94" y1="126" x2="214" y2="126" stroke="#334155" strokeWidth="2" />
          <line x1="74" y1="24" x2="214" y2="126" stroke="#dc2626" strokeWidth="2.1" />
          {/* Cung góc cần tìm ACH tại C */}
          <path d="M 188,126 A 26,26 0 0 1 193,111" fill="none" stroke="#dc2626" strokeWidth="1.7" />
          <text x="180" y="119" fontSize="10.5" fontWeight="800" fill="#dc2626">?</text>
          <circle cx="74" cy="24" r="2.6" fill="#0f172a" />
          <circle cx="74" cy="122" r="2.4" fill="#15803d" />
          <circle cx="94" cy="126" r="2.6" fill="#0f172a" />
          <circle cx="214" cy="126" r="2.6" fill="#0f172a" />
          <text x="74" y="16" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">A</text>
          <text x="64" y="132" fontSize="9.5" fontStyle="italic" fontWeight="700" fill="#15803d">H</text>
          <text x="94" y="139" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a" textAnchor="middle">B</text>
          <text x="220" y="130" fontSize="10.5" fontStyle="italic" fontWeight="700" fill="#0f172a">C</text>
          <text x="58" y="76" fontSize="9" fontWeight="700" fill="#0284c7" textAnchor="end">10 m</text>
          <text x="150" y="139" fontSize="9" fontWeight="700" fill="#334155" textAnchor="middle">12 m</text>
        </svg>
      );

    case "t11-c8-b28-venn":
      return (
        <svg
          viewBox="0 0 300 125"
          className="w-full max-w-[290px] h-auto mx-auto"
          role="img"
          aria-label="Biểu đồ Venn minh họa biến cố hợp A hợp B và biến cố giao AB"
        >
          {/* Hình trái: A ∪ B */}
          <rect x="8" y="8" width="132" height="90" rx="8" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.2" />
          <circle cx="58" cy="53" r="30" fill="#bae6fd" fillOpacity="0.7" stroke="#0284c7" strokeWidth="1.6" />
          <circle cx="90" cy="53" r="30" fill="#bae6fd" fillOpacity="0.7" stroke="#0284c7" strokeWidth="1.6" />
          <text x="44" y="57" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0369a1">A</text>
          <text x="102" y="57" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0369a1">B</text>
          <text x="128" y="22" fontSize="10" fontWeight="700" fill="#475569">Ω</text>
          <text x="74" y="115" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">Biến cố hợp A ∪ B</text>

          {/* Hình phải: AB (A ∩ B) */}
          <rect x="160" y="8" width="132" height="90" rx="8" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.2" />
          <circle cx="210" cy="53" r="30" fill="#ffffff" stroke="#0284c7" strokeWidth="1.5" />
          <circle cx="242" cy="53" r="30" fill="#ffffff" stroke="#15803d" strokeWidth="1.5" />
          {/* Miền giao AB */}
          <path d="M 226,27.5 A 30,30 0 0 1 226,78.5 A 30,30 0 0 1 226,27.5 Z" fill="#fca5a5" fillOpacity="0.85" stroke="#dc2626" strokeWidth="1.4" />
          <text x="195" y="57" fontSize="11" fontStyle="italic" fontWeight="700" fill="#0284c7">A</text>
          <text x="253" y="57" fontSize="11" fontStyle="italic" fontWeight="700" fill="#15803d">B</text>
          <text x="280" y="22" fontSize="10" fontWeight="700" fill="#475569">Ω</text>
          <text x="226" y="115" fontSize="10.5" fontWeight="700" fill="#0f172a" textAnchor="middle">Biến cố giao AB</text>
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
