import { PDFDocument } from "pdf-lib";

// ============================================================================
// D10π MATH–PHYSICS–CHEMISTRY BOARD ENGINE (60FPS Vector & Multi-Page)
// Hỗ trợ Toán 2D/3D xoay 360° trực tiếp, Đồ thị, Bảng biến thiên, Vật lý,
// Hóa học, Nhãn dán chấm bài, Đọc đề -> Tự vẽ 2D/3D offline, Chữa PDF & Xuất PDF.
// ============================================================================

export const BOARD_W = 1400;
export const BOARD_H = 840;

export type PaperStyle = "ruled" | "grid" | "blank";

export type BoardTool =
  | "pen"
  | "highlighter"
  | "eraser"
  | "line"
  | "dashed"
  | "arrow"
  | "rect"
  | "circle"
  | "select"
  | "text"
  | "laser"
  | "pan";

export type Solid3DPreset =
  | "pyramid-sabcd"
  | "pyramid-sabc"
  | "prism-abc"
  | "cube"
  | "tetrahedron"
  | "cylinder"
  | "cone"
  | "sphere"
  | "oxyz";

export interface Solid3DMeta {
  preset: Solid3DPreset;
  yawDeg: number;
  pitchDeg: number;
  showCrossSection: boolean;
}

export interface StrokeElement {
  id: string;
  kind: "stroke";
  color: string;
  width: number;
  opacity: number;
  dashed?: boolean;
  /** Danh sách tọa độ phẳng [x0, y0, x1, y1, ...] */
  points: number[];
}

export interface ShapeElement {
  id: string;
  kind: "shape";
  shape: "line" | "dashed" | "arrow" | "rect" | "circle";
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  color: string;
  width: number;
}

export interface TextElement {
  id: string;
  kind: "text";
  x: number;
  y: number;
  w: number;
  text: string;
  color: string;
  fontSize: number;
  bold?: boolean;
  boxed?: boolean;
}

export interface GraphicElement {
  id: string;
  kind: "graphic";
  x: number;
  y: number;
  w: number;
  h: number;
  /** data:image/svg+xml;charset=utf-8,... hoặc data:image/png;base64,... */
  src: string;
  label?: string;
  /** Nếu là hình 3D, giữ metadata để xoay 360° trực tiếp ngay trên bảng */
  solid3D?: Solid3DMeta;
  /** Không đảo màu khi bật nền tối (dùng cho nhãn dán màu / ảnh chụp) */
  preserveColorInDark?: boolean;
}

export type BoardElement =
  | StrokeElement
  | ShapeElement
  | TextElement
  | GraphicElement;

export interface BoardPage {
  id: string;
  title: string;
  paper: PaperStyle;
  /** Ảnh nền trang PDF để thầy chữa bài trực tiếp lên trên */
  backgroundImage?: string;
  elements: BoardElement[];
}

export interface MathBoardDoc {
  pages: BoardPage[];
  activePageIndex: number;
  darkMode: boolean;
  rev: number;
}

export function createBoardId(prefix = "el"): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function createEmptyPage(
  index: number,
  paper: PaperStyle = "ruled"
): BoardPage {
  return {
    id: createBoardId("pg"),
    title: `Trang ${index + 1}`,
    paper,
    elements: [],
  };
}

export function createInitialBoardDoc(): MathBoardDoc {
  return {
    pages: [createSampleSabcdPage(), createEmptyPage(1, "ruled")],
    activePageIndex: 0,
    darkMode: false,
    rev: 1,
  };
}

export function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// ============================================================================
// 1. BỘ DỰNG HÌNH 3D KHÔNG GIAN XOAY 360° (9 KHỐI CHUẨN SGK)
// ============================================================================

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

function project3D(
  p: Vec3,
  yawDeg: number,
  pitchDeg: number,
  cx: number,
  cy: number,
  scale: number
): { x: number; y: number; depth: number } {
  const yaw = (yawDeg * Math.PI) / 180;
  const pitch = (pitchDeg * Math.PI) / 180;

  const x1 = p.x * Math.cos(yaw) - p.y * Math.sin(yaw);
  const y1 = p.x * Math.sin(yaw) + p.y * Math.cos(yaw);
  const z1 = p.z;

  const y2 = y1 * Math.cos(pitch) - z1 * Math.sin(pitch);
  const z2 = y1 * Math.sin(pitch) + z1 * Math.cos(pitch);

  return {
    x: cx + x1 * scale,
    y: cy - z2 * scale,
    depth: y2,
  };
}

export function build3DSolidSvg(
  preset: Solid3DPreset,
  yawDeg = 28,
  pitchDeg = 18,
  showCrossSection = true
): string {
  const W = 420;
  const H = 340;
  const cx = 210;
  const cy = 225;
  const scale = 86;
  const ink = "#0f172a";

  const pt = (v: Vec3) => project3D(v, yawDeg, pitchDeg, cx, cy, scale);
  const seg = (
    a: { x: number; y: number },
    b: { x: number; y: number },
    dashed = false,
    color = ink,
    w = 1.9
  ) =>
    `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${color}" stroke-width="${w}" ${
      dashed ? 'stroke-dasharray="6 4"' : ""
    } stroke-linecap="round"/>`;
  const dot = (p: { x: number; y: number }, r = 2.8, color = ink) =>
    `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="${color}"/>`;
  const lbl = (
    p: { x: number; y: number },
    text: string,
    dx = 0,
    dy = 0,
    color = ink
  ) =>
    `<text x="${(p.x + dx).toFixed(1)}" y="${(p.y + dy).toFixed(1)}" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-weight="700" font-size="16" fill="${color}">${text}</text>`;

  const parts: string[] = [];

  const render3DLoop = (
    pts: { x: number; y: number; depth: number }[],
    opts: {
      color?: string;
      width?: number;
      dashWidth?: number;
      refDepth?: number;
      allSolid?: boolean;
      fill?: string;
    } = {}
  ) => {
    const {
      color = ink,
      width = 1.9,
      dashWidth = 1.5,
      refDepth = 0,
      allSolid = false,
      fill,
    } = opts;
    if (pts.length < 3) return;

    if (fill) {
      const poly = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
      parts.push(`<polygon points="${poly}" fill="${fill}" stroke="none"/>`);
    }

    if (allSolid) {
      const first = pts[0];
      if (!first) return;
      let d = `M ${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i];
        if (!p) continue;
        d += ` L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      }
      d += " Z";
      parts.push(
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`
      );
      return;
    }

    // Gom các đoạn liên tiếp cùng trạng thái (trước/sau) vào 1 chuỗi path để nét đứt đều đẹp
    let solidD = "";
    let dashedD = "";
    let prevSolid = false;
    let prevDashed = false;

    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[i];
      const p1 = pts[(i + 1) % pts.length];
      if (!p0 || !p1) continue;
      const isFront = (p0.depth + p1.depth) * 0.5 <= refDepth;
      if (isFront) {
        if (!prevSolid) {
          solidD += ` M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)}`;
        }
        solidD += ` L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
        prevSolid = true;
        prevDashed = false;
      } else {
        if (!prevDashed) {
          dashedD += ` M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)}`;
        }
        dashedD += ` L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
        prevDashed = true;
        prevSolid = false;
      }
    }

    if (dashedD) {
      parts.push(
        `<path d="${dashedD.trim()}" fill="none" stroke="${color}" stroke-width="${dashWidth}" stroke-dasharray="6 4" stroke-linejoin="round" stroke-linecap="round"/>`
      );
    }
    if (solidD) {
      parts.push(
        `<path d="${solidD.trim()}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`
      );
    }
  };

  if (preset === "pyramid-sabcd") {
    const A = pt({ x: -0.9, y: 0.7, z: 0 });
    const B = pt({ x: -1.25, y: -0.65, z: 0 });
    const C = pt({ x: 0.95, y: -0.85, z: 0 });
    const D = pt({ x: 1.3, y: 0.5, z: 0 });
    const S = pt({ x: -0.9, y: 0.7, z: 2.05 });
    const O = pt({ x: 0.025, y: -0.075, z: 0 });
    const Hpt = {
      x: S.x * 0.42 + B.x * 0.58,
      y: S.y * 0.42 + B.y * 0.58,
    };
    const Kpt = {
      x: S.x * 0.52 + D.x * 0.48,
      y: S.y * 0.52 + D.y * 0.48,
    };

    if (showCrossSection) {
      parts.push(
        `<polygon points="${A.x.toFixed(1)},${A.y.toFixed(1)} ${Hpt.x.toFixed(1)},${Hpt.y.toFixed(1)} ${Kpt.x.toFixed(1)},${Kpt.y.toFixed(1)}" fill="rgba(59,130,246,0.20)" stroke="#2563eb" stroke-width="1.5" stroke-dasharray="4 3"/>`
      );
    }

    parts.push(seg(S, A, true));
    parts.push(seg(A, B, true));
    parts.push(seg(A, D, true));
    parts.push(seg(A, C, true, "#64748b", 1.25));
    parts.push(seg(B, D, true, "#64748b", 1.25));
    parts.push(seg(S, O, true, "#64748b", 1.15));

    parts.push(seg(B, C, false));
    parts.push(seg(C, D, false));
    parts.push(seg(S, B, false));
    parts.push(seg(S, C, false));
    parts.push(seg(S, D, false));

    parts.push(
      `<polyline points="${A.x.toFixed(1)},${(A.y - 12).toFixed(1)} ${(A.x + 12).toFixed(1)},${(A.y - 12).toFixed(1)} ${(A.x + 12).toFixed(1)},${A.y.toFixed(1)}" fill="none" stroke="${ink}" stroke-width="1.3"/>`
    );

    if (showCrossSection) {
      parts.push(seg(A, Hpt, true, "#1d4ed8", 1.7));
      parts.push(seg(A, Kpt, true, "#1d4ed8", 1.7));
      parts.push(seg(Hpt, Kpt, false, "#1d4ed8", 1.7));
      parts.push(dot(Hpt, 3.2, "#1d4ed8"));
      parts.push(dot(Kpt, 3.2, "#1d4ed8"));
      parts.push(lbl(Hpt, "H", -20, 4, "#1d4ed8"));
      parts.push(lbl(Kpt, "K", 8, -6, "#1d4ed8"));
    }

    [S, A, B, C, D, O].forEach((p) => parts.push(dot(p)));
    parts.push(lbl(S, "S", -4, -10));
    parts.push(lbl(A, "A", -18, 12));
    parts.push(lbl(B, "B", -20, 12));
    parts.push(lbl(C, "C", 6, 16));
    parts.push(lbl(D, "D", 10, 6));
    parts.push(lbl(O, "O", -4, 18, "#475569"));
  } else if (preset === "pyramid-sabc" || preset === "tetrahedron") {
    const A = pt({ x: -1.1, y: 0.45, z: 0 });
    const B = pt({ x: 0.1, y: -1.0, z: 0 });
    const C = pt({ x: 1.2, y: 0.35, z: 0 });
    const S = pt({
      x: preset === "tetrahedron" ? 0.05 : -0.25,
      y: preset === "tetrahedron" ? -0.05 : 0.15,
      z: 2.05,
    });
    const M = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
    const G = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };

    if (showCrossSection) {
      parts.push(
        `<polygon points="${S.x.toFixed(1)},${S.y.toFixed(1)} ${A.x.toFixed(1)},${A.y.toFixed(1)} ${M.x.toFixed(1)},${M.y.toFixed(1)}" fill="rgba(16,185,129,0.14)"/>`
      );
      parts.push(seg(A, M, true, "#059669", 1.5));
      parts.push(seg(S, M, false, "#059669", 1.5));
      if (preset === "tetrahedron") {
        parts.push(seg(S, G, true, "#dc2626", 1.4));
        parts.push(dot(G, 3, "#dc2626"));
        parts.push(lbl(G, "G", -16, 14, "#dc2626"));
      }
    }

    parts.push(seg(A, C, true));
    parts.push(seg(A, B, false));
    parts.push(seg(B, C, false));
    parts.push(seg(S, A, false));
    parts.push(seg(S, B, false));
    parts.push(seg(S, C, false));

    [S, A, B, C, M].forEach((p) => parts.push(dot(p)));
    parts.push(lbl(S, "S", -4, -10));
    parts.push(lbl(A, "A", -20, 8));
    parts.push(lbl(B, "B", -6, 20));
    parts.push(lbl(C, "C", 10, 8));
    parts.push(lbl(M, "M", 10, 14, "#059669"));
  } else if (preset === "cube") {
    const A = pt({ x: -0.85, y: 0.85, z: -0.1 });
    const B = pt({ x: -0.85, y: -0.85, z: -0.1 });
    const C = pt({ x: 0.85, y: -0.85, z: -0.1 });
    const D = pt({ x: 0.85, y: 0.85, z: -0.1 });
    const A1 = pt({ x: -0.85, y: 0.85, z: 1.6 });
    const B1 = pt({ x: -0.85, y: -0.85, z: 1.6 });
    const C1 = pt({ x: 0.85, y: -0.85, z: 1.6 });
    const D1 = pt({ x: 0.85, y: 0.85, z: 1.6 });

    if (showCrossSection) {
      parts.push(
        `<polygon points="${A.x.toFixed(1)},${A.y.toFixed(1)} ${C.x.toFixed(1)},${C.y.toFixed(1)} ${C1.x.toFixed(1)},${C1.y.toFixed(1)} ${A1.x.toFixed(1)},${A1.y.toFixed(1)}" fill="rgba(124,58,237,0.14)" stroke="#7c3aed" stroke-width="1.4" stroke-dasharray="5 3"/>`
      );
      parts.push(seg(A, C1, true, "#7c3aed", 1.7));
    }

    parts.push(seg(A, B, true));
    parts.push(seg(A, D, true));
    parts.push(seg(A, A1, true));
    parts.push(seg(B, C, false));
    parts.push(seg(C, D, false));
    parts.push(seg(B, B1, false));
    parts.push(seg(C, C1, false));
    parts.push(seg(D, D1, false));
    parts.push(seg(A1, B1, false));
    parts.push(seg(B1, C1, false));
    parts.push(seg(C1, D1, false));
    parts.push(seg(D1, A1, false));

    [A, B, C, D, A1, B1, C1, D1].forEach((p) => parts.push(dot(p)));
    parts.push(lbl(A, "A", -18, 12));
    parts.push(lbl(B, "B", -18, 14));
    parts.push(lbl(C, "C", 6, 16));
    parts.push(lbl(D, "D", 10, 6));
    parts.push(lbl(A1, "A'", -22, -6));
    parts.push(lbl(B1, "B'", -22, 6));
    parts.push(lbl(C1, "C'", 6, 10));
    parts.push(lbl(D1, "D'", 10, -6));
  } else if (preset === "prism-abc") {
    const A = pt({ x: -1.0, y: 0.5, z: -0.2 });
    const B = pt({ x: 0.0, y: -0.85, z: -0.2 });
    const C = pt({ x: 1.1, y: 0.4, z: -0.2 });
    const A1 = pt({ x: -1.0, y: 0.5, z: 1.7 });
    const B1 = pt({ x: 0.0, y: -0.85, z: 1.7 });
    const C1 = pt({ x: 1.1, y: 0.4, z: 1.7 });

    parts.push(seg(A, C, true));
    parts.push(seg(A, B, false));
    parts.push(seg(B, C, false));
    parts.push(seg(A1, B1, false));
    parts.push(seg(B1, C1, false));
    parts.push(seg(C1, A1, false));
    parts.push(seg(A, A1, false));
    parts.push(seg(B, B1, false));
    parts.push(seg(C, C1, false));

    [A, B, C, A1, B1, C1].forEach((p) => parts.push(dot(p)));
    parts.push(lbl(A, "A", -20, 8));
    parts.push(lbl(B, "B", -6, 20));
    parts.push(lbl(C, "C", 10, 8));
    parts.push(lbl(A1, "A'", -22, -6));
    parts.push(lbl(B1, "B'", -8, -10));
    parts.push(lbl(C1, "C'", 10, -6));
  } else if (preset === "cylinder") {
    const cyCyl = 172;
    const ptC = (v: Vec3) => project3D(v, yawDeg, pitchDeg, cx, cyCyl, scale);
    const R = 0.94;
    const zTop = 0.96;
    const zBot = -0.96;
    const N = 72;

    const OTop = ptC({ x: 0, y: 0, z: zTop });
    const OBot = ptC({ x: 0, y: 0, z: zBot });
    const topPts: { x: number; y: number; depth: number }[] = [];
    const botPts: { x: number; y: number; depth: number }[] = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      topPts.push(ptC({ x: R * Math.cos(t), y: R * Math.sin(t), z: zTop }));
      botPts.push(ptC({ x: R * Math.cos(t), y: R * Math.sin(t), z: zBot }));
    }

    const yawRad = (yawDeg * Math.PI) / 180;
    const pitchRad = (pitchDeg * Math.PI) / 180;
    const lookingFromAbove = Math.sin(pitchRad) >= 0;

    // 2 đường sinh biên luôn đạt cực trị theo x1 = R cos(t + yaw) tại t = -yaw và t = π - yaw
    const tRight = -yawRad;
    const tLeft = Math.PI - yawRad;
    const topL = ptC({ x: R * Math.cos(tLeft), y: R * Math.sin(tLeft), z: zTop });
    const topR = ptC({ x: R * Math.cos(tRight), y: R * Math.sin(tRight), z: zTop });
    const botL = ptC({ x: R * Math.cos(tLeft), y: R * Math.sin(tLeft), z: zBot });
    const botR = ptC({ x: R * Math.cos(tRight), y: R * Math.sin(tRight), z: zBot });

    // Thiết diện qua trục ABB'A' xoay 3D theo yawDeg
    const A = ptC({ x: R, y: 0, z: zBot });
    const B = ptC({ x: -R, y: 0, z: zBot });
    const A1 = ptC({ x: R, y: 0, z: zTop });
    const B1 = ptC({ x: -R, y: 0, z: zTop });

    if (showCrossSection) {
      parts.push(
        `<polygon points="${A.x.toFixed(1)},${A.y.toFixed(1)} ${B.x.toFixed(1)},${B.y.toFixed(1)} ${B1.x.toFixed(1)},${B1.y.toFixed(1)} ${A1.x.toFixed(1)},${A1.y.toFixed(1)}" fill="rgba(59,130,246,0.14)" stroke="#2563eb" stroke-width="1.35" stroke-dasharray="5 3"/>`
      );
    }

    render3DLoop(botPts, {
      color: ink,
      width: 1.9,
      dashWidth: 1.5,
      refDepth: OBot.depth,
      allSolid: !lookingFromAbove,
      fill: !lookingFromAbove ? "rgba(59,130,246,0.06)" : undefined,
    });
    render3DLoop(topPts, {
      color: ink,
      width: 1.9,
      dashWidth: 1.5,
      refDepth: OTop.depth,
      allSolid: lookingFromAbove,
      fill: lookingFromAbove ? "rgba(59,130,246,0.07)" : undefined,
    });

    parts.push(seg(topL, botL, false, ink, 1.9));
    parts.push(seg(topR, botR, false, ink, 1.9));
    parts.push(seg(OTop, OBot, true, "#2563eb", 1.55));
    parts.push(seg(OBot, A, true, "#2563eb", 1.6));

    [OTop, OBot].forEach((p) => parts.push(dot(p, 3, "#1d4ed8")));
    parts.push(dot(A, 3, "#1d4ed8"));
    if (showCrossSection) {
      [B, A1, B1].forEach((p) => parts.push(dot(p, 2.5, "#2563eb")));
      parts.push(lbl(A, "A", 7, 10, "#1d4ed8"));
      parts.push(lbl(B, "B", -18, 10, "#1d4ed8"));
    }
    parts.push(lbl(OTop, "O'", -20, 4));
    parts.push(lbl(OBot, "O", -20, 14));
    parts.push(
      lbl({ x: (OTop.x + OBot.x) / 2, y: (OTop.y + OBot.y) / 2 }, "h", 8, 4, "#1d4ed8")
    );
    parts.push(
      lbl({ x: (OBot.x + A.x) / 2, y: (OBot.y + A.y) / 2 }, "R", -4, -7, "#1d4ed8")
    );
  } else if (preset === "cone") {
    const cyCone = 196;
    const ptN = (v: Vec3) => project3D(v, yawDeg, pitchDeg, cx, cyCone, scale);
    const R = 1.04;
    const zBot = -0.68;
    const zTop = 1.48;
    const N = 120;

    const S = ptN({ x: 0, y: 0, z: zTop });
    const O = ptN({ x: 0, y: 0, z: zBot });
    const botPts: { x: number; y: number; depth: number }[] = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      botPts.push(ptN({ x: R * Math.cos(t), y: R * Math.sin(t), z: zBot }));
    }

    const pitchRad = (pitchDeg * Math.PI) / 180;
    const lookingFromAbove = Math.sin(pitchRad) >= 0;

    // Tìm 2 điểm tiếp tuyến biên thực sự từ đỉnh S tới elip đáy ở mọi góc xoay 3D
    const baseAngle = Math.atan2(O.y - S.y, O.x - S.x);
    let minRel = Infinity;
    let maxRel = -Infinity;
    let tanA = botPts[0]!;
    let tanB = botPts[Math.floor(N / 2)]!;
    for (const p of botPts) {
      let rel = Math.atan2(p.y - S.y, p.x - S.x) - baseAngle;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      if (rel < minRel) {
        minRel = rel;
        tanA = p;
      }
      if (rel > maxRel) {
        maxRel = rel;
        tanB = p;
      }
    }

    const A = ptN({ x: R, y: 0, z: zBot });
    const B = ptN({ x: -R, y: 0, z: zBot });

    if (showCrossSection) {
      parts.push(
        `<polygon points="${S.x.toFixed(1)},${S.y.toFixed(1)} ${A.x.toFixed(1)},${A.y.toFixed(1)} ${B.x.toFixed(1)},${B.y.toFixed(1)}" fill="rgba(59,130,246,0.15)" stroke="#2563eb" stroke-width="1.35" stroke-dasharray="5 3"/>`
      );
    }

    render3DLoop(botPts, {
      color: ink,
      width: 1.9,
      dashWidth: 1.5,
      refDepth: O.depth,
      allSolid: !lookingFromAbove,
      fill: !lookingFromAbove ? "rgba(59,130,246,0.07)" : "rgba(59,130,246,0.04)",
    });

    parts.push(seg(S, tanA, false, ink, 1.95));
    parts.push(seg(S, tanB, false, ink, 1.95));
    parts.push(seg(S, O, true, "#2563eb", 1.55));
    parts.push(seg(O, A, true, "#2563eb", 1.6));

    parts.push(dot(S, 3, ink));
    parts.push(dot(O, 3, "#1d4ed8"));
    parts.push(dot(A, 3, "#1d4ed8"));
    if (showCrossSection) {
      parts.push(dot(B, 2.5, "#2563eb"));
      parts.push(lbl(A, "A", 8, 10, "#1d4ed8"));
      parts.push(lbl(B, "B", -18, 10, "#1d4ed8"));
    }
    parts.push(lbl(S, "S", -5, -10));
    parts.push(lbl(O, "O", -20, 14));
    parts.push(
      lbl({ x: (S.x + O.x) / 2, y: (S.y + O.y) / 2 }, "h", 8, 4, "#1d4ed8")
    );
    parts.push(
      lbl({ x: (O.x + A.x) / 2, y: (O.y + A.y) / 2 }, "R", -4, -6, "#1d4ed8")
    );
    parts.push(
      lbl(
        { x: (S.x + tanA.x) / 2, y: (S.y + tanA.y) / 2 },
        "l",
        tanA.x >= cx ? 10 : -16,
        -2,
        ink
      )
    );
  } else if (preset === "sphere") {
    const scy = 170;
    const ptS = (v: Vec3) => project3D(v, yawDeg, pitchDeg, cx, scy, scale);
    const R = 1.28;
    const rPx = R * scale;
    const N = 84;

    // Gradient tạo cảm giác khối cầu 3D mềm mại
    parts.push(
      `<defs><radialGradient id="d10SphereShade" cx="35%" cy="30%" r="70%"><stop offset="0%" stop-color="#eff6ff" stop-opacity="0.72"/><stop offset="65%" stop-color="#dbeafe" stop-opacity="0.28"/><stop offset="100%" stop-color="#93c5fd" stop-opacity="0.22"/></radialGradient></defs>`
    );
    parts.push(
      `<circle cx="${cx}" cy="${scy}" r="${rPx.toFixed(1)}" fill="url(#d10SphereShade)" stroke="${ink}" stroke-width="2"/>`
    );

    // 1. Đường tròn lớn Xích đạo (z = 0) — xoay nghiêng theo pitchDeg & yawDeg
    const equatorPts: { x: number; y: number; depth: number }[] = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      equatorPts.push(ptS({ x: R * Math.cos(t), y: R * Math.sin(t), z: 0 }));
    }
    render3DLoop(equatorPts, {
      color: ink,
      width: 1.75,
      dashWidth: 1.45,
      refDepth: 0,
    });

    // 2. Đường tròn Kinh tuyến chính (y = 0) — xoay ngang rõ rệt theo yawDeg
    const meridian1Pts: { x: number; y: number; depth: number }[] = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2;
      meridian1Pts.push(ptS({ x: R * Math.cos(t), y: 0, z: R * Math.sin(t) }));
    }
    render3DLoop(meridian1Pts, {
      color: "#64748b",
      width: 1.25,
      dashWidth: 1.05,
      refDepth: 0,
    });

    // 3. Thiết diện mặt phẳng (P) cắt mặt cầu theo đường tròn (C) tâm H bán kính r
    const I = ptS({ x: 0, y: 0, z: 0 });
    if (showCrossSection) {
      const zCut = 0.56 * R;
      const rCut = Math.sqrt(Math.max(0.01, R * R - zCut * zCut));
      const cutPts: { x: number; y: number; depth: number }[] = [];
      for (let i = 0; i < N; i++) {
        const t = (i / N) * Math.PI * 2;
        cutPts.push(
          ptS({ x: rCut * Math.cos(t), y: rCut * Math.sin(t), z: zCut })
        );
      }
      render3DLoop(cutPts, {
        color: "#2563eb",
        width: 1.7,
        dashWidth: 1.35,
        refDepth: 0,
        fill: "rgba(59,130,246,0.16)",
      });

      const Hpt = ptS({ x: 0, y: 0, z: zCut });
      const Apt = ptS({ x: rCut, y: 0, z: zCut });
      parts.push(seg(I, Hpt, true, "#0284c7", 1.5));
      parts.push(seg(Hpt, Apt, true, "#0284c7", 1.4));
      parts.push(dot(Hpt, 3, "#0284c7"));
      parts.push(dot(Apt, 2.8, "#0284c7"));
      parts.push(lbl(Hpt, "H", -18, 4, "#0284c7"));
      parts.push(
        lbl({ x: (Hpt.x + Apt.x) / 2, y: (Hpt.y + Apt.y) / 2 }, "r", -2, -6, "#0284c7")
      );
    }

    // 4. Điểm M nằm đúng trên mặt cầu & bán kính R = IM xoay mượt theo 3D
    const mDir = { x: 0.78, y: -0.32, z: 0.54 };
    const mLen = Math.hypot(mDir.x, mDir.y, mDir.z);
    const M = ptS({
      x: (mDir.x / mLen) * R,
      y: (mDir.y / mLen) * R,
      z: (mDir.z / mLen) * R,
    });
    const northPole = ptS({ x: 0, y: 0, z: R });
    const southPole = ptS({ x: 0, y: 0, z: -R });

    parts.push(seg(northPole, southPole, true, "#94a3b8", 1.1));
    parts.push(seg(I, M, true, "#2563eb", 1.85));
    parts.push(dot(I, 3.4, "#1d4ed8"));
    parts.push(dot(M, 3.4, M.depth <= 0 ? "#1d4ed8" : "#60a5fa"));
    parts.push(dot(northPole, 2.2, "#64748b"));
    parts.push(dot(southPole, 2.2, "#64748b"));
    parts.push(lbl(I, "I", -16, 16, "#1d4ed8"));
    parts.push(
      lbl({ x: (I.x + M.x) / 2, y: (I.y + M.y) / 2 }, "R", -6, -6, "#1d4ed8")
    );
    parts.push(lbl(M, "M", M.x >= I.x ? 7 : -18, M.y <= I.y ? -4 : 14, "#1d4ed8"));
  } else {
    // Hệ trục không gian Oxyz xoay 3D
    const O = pt({ x: 0, y: 0, z: 0 });
    const X = pt({ x: 1.75, y: 0, z: 0 });
    const Y = pt({ x: 0, y: 1.75, z: 0 });
    const Z = pt({ x: 0, y: 0, z: 1.75 });
    const M = pt({ x: 1.0, y: 1.0, z: 1.15 });
    const Mx = pt({ x: 1.0, y: 0, z: 0 });
    const My = pt({ x: 0, y: 1.0, z: 0 });
    const Mxy = pt({ x: 1.0, y: 1.0, z: 0 });
    const Mz = pt({ x: 0, y: 0, z: 1.15 });

    parts.push(seg(O, X, false, "#dc2626", 2.1));
    parts.push(seg(O, Y, false, "#16a34a", 2.1));
    parts.push(seg(O, Z, false, "#2563eb", 2.1));

    if (showCrossSection) {
      parts.push(seg(Mx, Mxy, true, "#64748b", 1.3));
      parts.push(seg(My, Mxy, true, "#64748b", 1.3));
      parts.push(seg(Mxy, M, true, "#64748b", 1.3));
      parts.push(seg(Mz, M, true, "#64748b", 1.3));
      parts.push(seg(O, M, false, "#7c3aed", 1.9));
      parts.push(dot(M, 3.6, "#7c3aed"));
      parts.push(lbl(M, "M(x; y; z)", 8, -6, "#7c3aed"));
    }

    parts.push(dot(O));
    parts.push(lbl(O, "O", -18, 12));
    parts.push(lbl(X, "x", 8, 6, "#dc2626"));
    parts.push(lbl(Y, "y", 8, 6, "#16a34a"));
    parts.push(lbl(Z, "z", 6, -8, "#2563eb"));
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="transparent"/>
    ${parts.join("\n    ")}
  </svg>`;
}

// ============================================================================
// 2. BỘ DỰNG HÌNH 2D, VẬT LÝ, HÓA HỌC & BẢNG TÙY CHỈNH
// ============================================================================

export type Diagram2DPreset =
  | "right-triangle"
  | "isosceles-triangle"
  | "circle-inscribed"
  | "parallelogram"
  | "trapezoid"
  | "oxy-grid"
  | "physics-circuit"
  | "physics-incline"
  | "physics-lens"
  | "physics-pendulum"
  | "physics-wave"
  | "chem-benzene"
  | "chem-ethanol"
  | "chem-lab"
  | "chem-ph"
  | "chem-reactivity";

export function build2DDiagramSvg(preset: Diagram2DPreset): string {
  const ink = "#0f172a";

  if (preset === "right-triangle") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 250" width="360" height="250">
      <polygon points="55,205 55,40 315,205" fill="rgba(59,130,246,0.06)" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
      <polyline points="55,187 73,187 73,205" fill="none" stroke="${ink}" stroke-width="1.6"/>
      <line x1="55" y1="205" x2="128" y2="87" stroke="#2563eb" stroke-width="1.8" stroke-dasharray="5 3"/>
      <circle cx="55" cy="205" r="3" fill="${ink}"/><circle cx="55" cy="40" r="3" fill="${ink}"/><circle cx="315" cy="205" r="3" fill="${ink}"/><circle cx="128" cy="87" r="3" fill="#2563eb"/>
      <text x="36" y="218" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="17" fill="${ink}">A</text>
      <text x="38" y="38" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="17" fill="${ink}">B</text>
      <text x="322" y="216" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="17" fill="${ink}">C</text>
      <text x="134" y="80" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="#2563eb">H</text>
    </svg>`;
  }

  if (preset === "isosceles-triangle") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 250" width="340" height="250">
      <polygon points="170,34 52,208 288,208" fill="rgba(16,185,129,0.06)" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>
      <line x1="170" y1="34" x2="170" y2="208" stroke="#059669" stroke-width="1.7" stroke-dasharray="5 4"/>
      <polyline points="170,192 186,192 186,208" fill="none" stroke="#059669" stroke-width="1.4"/>
      <text x="164" y="25" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="17" fill="${ink}">A</text>
      <text x="34" y="218" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="17" fill="${ink}">B</text>
      <text x="294" y="218" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="17" fill="${ink}">C</text>
      <text x="165" y="228" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="#059669">H</text>
    </svg>`;
  }

  if (preset === "circle-inscribed") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 280" width="320" height="280">
      <circle cx="160" cy="145" r="102" fill="rgba(59,130,246,0.04)" stroke="${ink}" stroke-width="2.2"/>
      <polygon points="160,43 72,195 256,178 212,57" fill="rgba(59,130,246,0.08)" stroke="#0072bc" stroke-width="1.9"/>
      <line x1="58" y1="145" x2="262" y2="145" stroke="#64748b" stroke-width="1.4" stroke-dasharray="5 4"/>
      <circle cx="160" cy="145" r="3" fill="${ink}"/>
      <text x="164" y="138" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="15" fill="${ink}">O</text>
      <text x="154" y="34" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="#0072bc">A</text>
      <text x="54" y="206" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="#0072bc">B</text>
      <text x="262" y="188" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="#0072bc">C</text>
      <text x="218" y="52" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="#0072bc">D</text>
    </svg>`;
  }

  if (preset === "parallelogram") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220" width="360" height="220">
      <polygon points="88,45 315,45 268,180 41,180" fill="rgba(16,185,129,0.06)" stroke="${ink}" stroke-width="2.2"/>
      <line x1="88" y1="45" x2="268" y2="180" stroke="#64748b" stroke-width="1.4" stroke-dasharray="5 4"/>
      <line x1="315" y1="45" x2="41" y2="180" stroke="#64748b" stroke-width="1.4" stroke-dasharray="5 4"/>
      <circle cx="178" cy="112.5" r="3" fill="#059669"/>
      <text x="72" y="38" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="${ink}">A</text>
      <text x="320" y="42" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="${ink}">B</text>
      <text x="274" y="196" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="${ink}">C</text>
      <text x="22" y="196" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="${ink}">D</text>
      <text x="174" y="102" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="15" fill="#059669">O</text>
    </svg>`;
  }

  if (preset === "trapezoid") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 220" width="360" height="220">
      <polygon points="105,45 255,45 318,180 42,180" fill="rgba(245,158,11,0.07)" stroke="${ink}" stroke-width="2.2"/>
      <line x1="105" y1="45" x2="105" y2="180" stroke="#d97706" stroke-width="1.6" stroke-dasharray="5 4"/>
      <text x="90" y="38" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="${ink}">A</text>
      <text x="260" y="38" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="${ink}">B</text>
      <text x="324" y="192" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="${ink}">C</text>
      <text x="24" y="192" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="${ink}">D</text>
      <text x="98" y="198" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="15" fill="#d97706">H</text>
    </svg>`;
  }

  if (preset === "oxy-grid") {
    return buildFunctionGraphSvg("", -5, 5, -4, 4);
  }

  if (preset === "physics-circuit") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 200" width="420" height="200">
      <rect x="45" y="45" width="330" height="115" fill="none" stroke="${ink}" stroke-width="2"/>
      <rect x="105" y="32" width="60" height="26" fill="#fff" stroke="#2563eb" stroke-width="2"/>
      <text x="128" y="50" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="15" fill="#2563eb">R</text>
      <rect x="215" y="32" width="60" height="26" fill="#fff" stroke="#059669" stroke-width="2"/>
      <text x="240" y="50" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="15" fill="#059669">L</text>
      <rect x="305" y="36" width="16" height="18" fill="#fff"/>
      <line x1="308" y1="30" x2="308" y2="60" stroke="#dc2626" stroke-width="2.4"/>
      <line x1="318" y1="30" x2="318" y2="60" stroke="#dc2626" stroke-width="2.4"/>
      <text x="307" y="24" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="15" fill="#dc2626">C</text>
      <circle cx="210" cy="160" r="18" fill="#fff" stroke="${ink}" stroke-width="2"/>
      <text x="204" y="165" font-size="16" font-weight="700" fill="${ink}">~</text>
      <text x="155" y="192" font-size="12" font-weight="700" fill="#475569">u = U₀ cos(ωt + φ)</text>
    </svg>`;
  }

  if (preset === "physics-incline") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 230" width="380" height="230">
      <polygon points="45,195 335,195 335,65" fill="rgba(148,163,184,0.16)" stroke="${ink}" stroke-width="2.2"/>
      <g transform="translate(185,126) rotate(-24)">
        <rect x="-26" y="-26" width="52" height="26" fill="#fef3c7" stroke="#d97706" stroke-width="2"/>
        <text x="-8" y="-9" font-size="13" font-weight="700" fill="#92400e">m</text>
        <line x1="0" y1="-13" x2="0" y2="-68" stroke="#2563eb" stroke-width="2.2"/>
        <text x="6" y="-58" font-size="14" font-weight="700" fill="#2563eb">N</text>
        <line x1="0" y1="-13" x2="55" y2="-13" stroke="#059669" stroke-width="2.2"/>
        <text x="48" y="-22" font-size="13" font-weight="700" fill="#059669">Fms</text>
      </g>
      <line x1="185" y1="120" x2="185" y2="186" stroke="#dc2626" stroke-width="2.2"/>
      <text x="192" y="182" font-size="14" font-weight="700" fill="#dc2626">P = mg</text>
      <text x="86" y="187" font-family="Georgia,serif" font-style="italic" font-size="15" fill="${ink}">α</text>
    </svg>`;
  }

  if (preset === "physics-lens") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 220" width="420" height="220">
      <line x1="20" y1="115" x2="400" y2="115" stroke="${ink}" stroke-width="1.6" stroke-dasharray="6 4"/>
      <line x1="210" y1="25" x2="210" y2="205" stroke="#0072bc" stroke-width="2.6"/>
      <polyline points="202,37 210,25 218,37" fill="none" stroke="#0072bc" stroke-width="2.2"/>
      <polyline points="202,193 210,205 218,193" fill="none" stroke="#0072bc" stroke-width="2.2"/>
      <line x1="100" y1="115" x2="100" y2="62" stroke="#dc2626" stroke-width="2.4"/>
      <line x1="100" y1="62" x2="210" y2="62" stroke="#2563eb" stroke-width="1.6"/>
      <line x1="210" y1="62" x2="345" y2="178" stroke="#2563eb" stroke-width="1.6"/>
      <line x1="100" y1="62" x2="345" y2="178" stroke="#059669" stroke-width="1.6"/>
      <circle cx="150" cy="115" r="3" fill="${ink}"/><circle cx="270" cy="115" r="3" fill="${ink}"/>
      <text x="145" y="134" font-size="13" font-weight="700" fill="${ink}">F</text>
      <text x="266" y="134" font-size="13" font-weight="700" fill="${ink}">F'</text>
      <text x="215" y="132" font-size="13" font-weight="700" fill="#0072bc">O</text>
      <text x="86" y="58" font-size="14" font-weight="700" fill="#dc2626">B</text>
      <text x="86" y="134" font-size="14" font-weight="700" fill="#dc2626">A</text>
    </svg>`;
  }

  if (preset === "physics-pendulum") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 260" width="320" height="260">
      <line x1="90" y1="24" x2="230" y2="24" stroke="${ink}" stroke-width="3"/>
      <line x1="160" y1="24" x2="160" y2="220" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="5 4"/>
      <line x1="160" y1="24" x2="235" y2="176" stroke="${ink}" stroke-width="2.2"/>
      <circle cx="235" cy="176" r="14" fill="#dbeafe" stroke="#2563eb" stroke-width="2.2"/>
      <text x="229" y="180" font-size="12" font-weight="700" fill="#1e40af">m</text>
      <line x1="235" y1="190" x2="235" y2="245" stroke="#dc2626" stroke-width="2.2"/>
      <text x="242" y="242" font-size="13" font-weight="700" fill="#dc2626">P = mg</text>
      <text x="172" y="88" font-family="Georgia,serif" font-style="italic" font-size="15" fill="#2563eb">α</text>
      <text x="206" y="102" font-family="Georgia,serif" font-style="italic" font-size="15" fill="${ink}">l</text>
    </svg>`;
  }

  if (preset === "physics-wave") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 200" width="420" height="200">
      <line x1="25" y1="105" x2="395" y2="105" stroke="${ink}" stroke-width="1.6"/>
      <line x1="45" y1="25" x2="45" y2="185" stroke="${ink}" stroke-width="1.6"/>
      <path d="M 45 105 Q 85 20, 125 105 T 205 105 T 285 105 T 365 105" fill="none" stroke="#2563eb" stroke-width="2.6"/>
      <line x1="85" y1="62" x2="245" y2="62" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="4 3"/>
      <text x="158" y="55" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="15" fill="#dc2626">λ (bước sóng)</text>
      <text x="52" y="34" font-size="13" font-weight="700" fill="${ink}">u (cm)</text>
      <text x="380" y="122" font-size="13" font-weight="700" fill="${ink}">x / t</text>
      <text x="24" y="64" font-size="12" font-weight="700" fill="#059669">+A</text>
      <text x="24" y="152" font-size="12" font-weight="700" fill="#059669">-A</text>
    </svg>`;
  }

  // ==================== HÓA HỌC ====================
  if (preset === "chem-benzene") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 260" width="300" height="260">
      <polygon points="150,36 226,80 226,168 150,212 74,168 74,80" fill="rgba(124,58,237,0.06)" stroke="${ink}" stroke-width="2.6"/>
      <circle cx="150" cy="124" r="46" fill="none" stroke="#7c3aed" stroke-width="2.2"/>
      <text x="115" y="242" font-size="15" font-weight="800" fill="#5b21b6">Benzen (C₆H₆)</text>
    </svg>`;
  }

  if (preset === "chem-ethanol") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 190" width="420" height="190">
      <rect width="420" height="190" rx="10" fill="#ffffff" stroke="#e2e8f0"/>
      <text x="34" y="102" font-size="18" font-weight="800" fill="${ink}">H</text>
      <line x1="54" y1="95" x2="88" y2="95" stroke="${ink}" stroke-width="2.2"/>
      <text x="94" y="102" font-size="19" font-weight="800" fill="#0f172a">C</text>
      <line x1="101" y1="76" x2="101" y2="46" stroke="${ink}" stroke-width="2.2"/>
      <text x="95" y="39" font-size="17" font-weight="700" fill="${ink}">H</text>
      <line x1="101" y1="112" x2="101" y2="142" stroke="${ink}" stroke-width="2.2"/>
      <text x="95" y="160" font-size="17" font-weight="700" fill="${ink}">H</text>
      <line x1="116" y1="95" x2="162" y2="95" stroke="${ink}" stroke-width="2.2"/>
      <text x="168" y="102" font-size="19" font-weight="800" fill="#0f172a">C</text>
      <line x1="175" y1="76" x2="175" y2="46" stroke="${ink}" stroke-width="2.2"/>
      <text x="169" y="39" font-size="17" font-weight="700" fill="${ink}">H</text>
      <line x1="175" y1="112" x2="175" y2="142" stroke="${ink}" stroke-width="2.2"/>
      <text x="169" y="160" font-size="17" font-weight="700" fill="${ink}">H</text>
      <line x1="190" y1="95" x2="236" y2="95" stroke="#dc2626" stroke-width="2.4"/>
      <text x="242" y="102" font-size="19" font-weight="800" fill="#dc2626">O</text>
      <line x1="264" y1="95" x2="300" y2="95" stroke="#dc2626" stroke-width="2.4"/>
      <text x="306" y="102" font-size="19" font-weight="800" fill="#dc2626">H</text>
      <text x="244" y="164" font-size="13" font-weight="700" fill="#0072bc">Etanol: C₂H₅OH</text>
    </svg>`;
  }

  if (preset === "chem-lab") {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 250" width="360" height="250">
      <rect width="360" height="250" rx="10" fill="#ffffff" stroke="#e2e8f0"/>
      <path d="M 110 42 L 110 105 L 62 198 Q 56 212 72 212 L 188 212 Q 204 212 198 198 L 150 105 L 150 42 Z" fill="rgba(14,165,233,0.08)" stroke="${ink}" stroke-width="2.4"/>
      <path d="M 80 164 L 180 164 L 195 198 Q 200 208 188 208 L 72 208 Q 60 208 65 198 Z" fill="rgba(14,165,233,0.35)"/>
      <circle cx="118" cy="182" r="4" fill="#ffffff"/><circle cx="138" cy="174" r="3" fill="#ffffff"/>
      <rect x="242" y="55" width="34" height="145" rx="17" fill="rgba(236,72,153,0.08)" stroke="${ink}" stroke-width="2.2"/>
      <path d="M 244 135 L 274 135 L 274 183 A 15 15 0 0 1 244 183 Z" fill="rgba(236,72,153,0.35)"/>
      <text x="72" y="236" font-size="12" font-weight="700" fill="#0369a1">Bình tam giác</text>
      <text x="225" y="236" font-size="12" font-weight="700" fill="#be185d">Ống nghiệm</text>
    </svg>`;
  }

  if (preset === "chem-ph") {
    const colors = [
      "#dc2626", "#ea580c", "#f97316", "#f59e0b", "#eab308", "#84cc16", "#22c55e",
      "#10b981", "#14b8a6", "#06b6d4", "#0284c7", "#2563eb", "#4f46e5", "#7c3aed", "#6d28d9",
    ];
    const bars = colors
      .map(
        (c, i) =>
          `<rect x="${16 + i * 28}" y="44" width="26" height="44" rx="4" fill="${c}"/><text x="${29 + i * 28}" y="106" text-anchor="middle" font-size="11" font-weight="700" fill="${ink}">${i}</text>`
      )
      .join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 452 145" width="452" height="145">
      <rect width="452" height="145" rx="10" fill="#ffffff" stroke="#cbd5e1"/>
      <text x="226" y="26" text-anchor="middle" font-size="14" font-weight="800" fill="${ink}">THANG ĐO pH (0 → 14)</text>
      ${bars}
      <text x="85" y="130" text-anchor="middle" font-size="12" font-weight="800" fill="#dc2626">Môi trường AXIT (pH &lt; 7)</text>
      <text x="226" y="130" text-anchor="middle" font-size="11" font-weight="800" fill="#16a34a">Trung tính</text>
      <text x="366" y="130" text-anchor="middle" font-size="12" font-weight="800" fill="#4f46e5">Môi trường BASE (pH &gt; 7)</text>
    </svg>`;
  }

  // Dãy hoạt động hóa học của kim loại
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 115" width="560" height="115">
    <rect width="560" height="115" rx="10" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
    <text x="280" y="28" text-anchor="middle" font-size="13" font-weight="800" fill="#005896">DÃY HOẠT ĐỘNG HÓA HỌC CỦA KIM LOẠI (MẠNH → YẾU)</text>
    <text x="280" y="64" text-anchor="middle" font-size="16" font-weight="800" fill="${ink}">K · Na · Ba · Ca · Mg · Al · Zn · Fe · Ni · Sn · Pb · <tspan fill="#dc2626">(H)</tspan> · Cu · Hg · Ag · Pt · Au</text>
    <text x="280" y="94" text-anchor="middle" font-size="11" font-weight="600" fill="#64748b">Khi Nào Bạn Cần May Áo Giáp Sắt Nhớ Sang Phố (Hỏi) Cửa Hàng Á Phi Âu</text>
  </svg>`;
}

// ============================================================================
// 3. BẢNG BIẾN THIÊN & BẢNG GIÁ TRỊ TÙY CHỈNH
// ============================================================================

export function buildCustomVariationTableSvg(
  xPoints: string[],
  signs: string[],
  yValues: string[]
): string {
  const ink = "#0f172a";
  const W = 500;
  const H = 200;
  const xCols = xPoints.length >= 2 ? xPoints : ["-∞", "x₀", "+∞"];
  const n = xCols.length;
  const startX = 96;
  const endX = 468;
  const step = n > 1 ? (endX - startX) / (n - 1) : 100;

  const parts: string[] = [
    `<rect x="8" y="8" width="484" height="184" rx="8" fill="#ffffff" stroke="${ink}" stroke-width="1.8"/>`,
    `<line x1="74" y1="8" x2="74" y2="192" stroke="${ink}" stroke-width="1.6"/>`,
    `<line x1="8" y1="54" x2="492" y2="54" stroke="${ink}" stroke-width="1.6"/>`,
    `<line x1="8" y1="100" x2="492" y2="100" stroke="${ink}" stroke-width="1.6"/>`,
    `<text x="36" y="36" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="${ink}">x</text>`,
    `<text x="32" y="82" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="${ink}">y'</text>`,
    `<text x="36" y="152" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="${ink}">y</text>`,
  ];

  xCols.forEach((val, i) => {
    const cx = startX + i * step;
    parts.push(
      `<text x="${cx.toFixed(1)}" y="36" text-anchor="middle" font-size="14" font-weight="700" fill="${ink}">${val}</text>`
    );
    if (i > 0 && i < n - 1) {
      parts.push(
        `<text x="${cx.toFixed(1)}" y="82" text-anchor="middle" font-size="14" font-weight="700" fill="${ink}">0</text>`
      );
    }
    const yText = yValues[i] ?? "";
    const isUp = signs[i] === "+" || (i > 0 && signs[i - 1] === "-");
    const yPos = isUp ? 176 : 122;
    if (yText) {
      parts.push(
        `<text x="${cx.toFixed(1)}" y="${yPos}" text-anchor="middle" font-size="13" font-weight="700" fill="#1d4ed8">${yText}</text>`
      );
    }
  });

  for (let i = 0; i < n - 1; i++) {
    const s = signs[i] ?? "+";
    const midX = startX + (i + 0.5) * step;
    parts.push(
      `<text x="${midX.toFixed(1)}" y="83" text-anchor="middle" font-size="18" font-weight="800" fill="${
        s === "+" ? "#059669" : "#dc2626"
      }">${s}</text>`
    );
    const x1 = startX + i * step + 18;
    const x2 = startX + (i + 1) * step - 18;
    const y1 = s === "+" ? 168 : 122;
    const y2 = s === "+" ? 122 : 168;
    parts.push(
      `<line x1="${x1.toFixed(1)}" y1="${y1}" x2="${x2.toFixed(1)}" y2="${y2}" stroke="#2563eb" stroke-width="2"/>`
    );
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${parts.join("")}</svg>`;
}

export function buildValueTableSvg(xRow: string[], yRow: string[]): string {
  const ink = "#0f172a";
  const cols = Math.max(2, xRow.length);
  const colW = 68;
  const W = 70 + cols * colW + 16;
  const H = 104;
  const parts: string[] = [
    `<rect x="6" y="6" width="${W - 12}" height="${H - 12}" rx="8" fill="#ffffff" stroke="${ink}" stroke-width="1.8"/>`,
    `<line x1="6" y1="52" x2="${W - 6}" y2="52" stroke="${ink}" stroke-width="1.5"/>`,
    `<line x1="66" y1="6" x2="66" y2="${H - 6}" stroke="${ink}" stroke-width="1.5"/>`,
    `<text x="36" y="34" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="${ink}">x</text>`,
    `<text x="36" y="80" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="16" fill="#2563eb">y</text>`,
  ];
  for (let i = 0; i < cols; i++) {
    const x = 66 + i * colW;
    if (i > 0) {
      parts.push(
        `<line x1="${x}" y1="6" x2="${x}" y2="${H - 6}" stroke="#cbd5e1" stroke-width="1.2"/>`
      );
    }
    parts.push(
      `<text x="${x + colW / 2}" y="34" text-anchor="middle" font-size="14" font-weight="700" fill="${ink}">${xRow[i] ?? ""}</text>`
    );
    parts.push(
      `<text x="${x + colW / 2}" y="80" text-anchor="middle" font-size="14" font-weight="700" fill="#1d4ed8">${yRow[i] ?? ""}</text>`
    );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${parts.join("")}</svg>`;
}

// ============================================================================
// 4. NHÃN DÁN CHẤM BÀI & NHẤN MẠNH BÀI GIẢNG (STICKERS)
// ============================================================================

export interface BoardSticker {
  id: string;
  label: string;
  bg: string;
  border: string;
  text: string;
  icon: string;
}

export const BOARD_STICKERS: BoardSticker[] = [
  { id: "ok", label: "CHÍNH XÁC!", bg: "#ecfdf5", border: "#10b981", text: "#047857", icon: "✓" },
  { id: "d10", label: "ĐIỂM 10⁺", bg: "#fef3c7", border: "#f59e0b", text: "#b45309", icon: "★" },
  { id: "trap", label: "BẪY HAY SAI!", bg: "#fef2f2", border: "#ef4444", text: "#b91c1c", icon: "!" },
  { id: "key", label: "CÔNG THỨC TRỌNG TÂM", bg: "#eff6ff", border: "#2563eb", text: "#1d4ed8", icon: "◆" },
  { id: "tip", label: "MẸO GIẢI NHANH", bg: "#f5f3ff", border: "#7c3aed", text: "#5b21b6", icon: "⚡" },
  { id: "ts10", label: "CHẮC CHẮN THI VÀO 10", bg: "#fff7ed", border: "#ea580c", text: "#c2410c", icon: "▲" },
];

export function buildStickerSvg(sticker: BoardSticker): string {
  const W = 250;
  const H = 62;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <rect x="3" y="3" width="${W - 6}" height="${H - 6}" rx="14" fill="${sticker.bg}" stroke="${sticker.border}" stroke-width="3"/>
    <text x="26" y="39" font-size="22" font-weight="900" fill="${sticker.text}">${sticker.icon}</text>
    <text x="52" y="37" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="900" fill="${sticker.text}">${sticker.label}</text>
  </svg>`;
}

// ============================================================================
// 5. ĐỌC ĐỀ -> TỰ VẼ 2D / 3D / ĐỒ THỊ / LÝ / HÓA (CHẠY TỨC THÌ OFFLINE)
// ============================================================================

export interface AutoDrawSuggestion {
  title: string;
  src: string;
  w: number;
  h: number;
  solid3D?: Solid3DMeta;
}

export function detectAutoDrawFromPrompt(prompt: string): AutoDrawSuggestion {
  const lower = prompt.toLowerCase();

  // 1. Đồ thị hàm số y = ...
  const fnMatches = prompt.match(/y\s*=\s*([0-9a-zA-Z^+\-*/().,\s]+)/g);
  if (fnMatches && fnMatches.length > 0 && /đồ thị|parabol|giao điểm|hàm số|y\s*=/.test(lower)) {
    const exprs = fnMatches
      .slice(0, 3)
      .map((m) => m.replace(/^y\s*=\s*/i, "").replace(/²/g, "^2").replace(/³/g, "^3").trim())
      .join("; ");
    return {
      title: `Đồ thị ${exprs}`,
      src: svgToDataUri(buildFunctionGraphSvg(exprs, -5, 5, -4, 4)),
      w: 440,
      h: 345,
    };
  }

  // 2. Hình không gian 3D
  if (/s\.abcd|chóp tứ giác|đáy hình vuông|đáy hình chữ nhật/.test(lower)) {
    const solid3D: Solid3DMeta = { preset: "pyramid-sabcd", yawDeg: 26, pitchDeg: 18, showCrossSection: true };
    return { title: "Hình chóp S.ABCD", src: svgToDataUri(build3DSolidSvg(solid3D.preset, solid3D.yawDeg, solid3D.pitchDeg, solid3D.showCrossSection)), w: 430, h: 350, solid3D };
  }
  if (/tứ diện/.test(lower)) {
    const solid3D: Solid3DMeta = { preset: "tetrahedron", yawDeg: 28, pitchDeg: 18, showCrossSection: true };
    return { title: "Tứ diện S.ABC", src: svgToDataUri(build3DSolidSvg(solid3D.preset, solid3D.yawDeg, solid3D.pitchDeg, solid3D.showCrossSection)), w: 420, h: 340, solid3D };
  }
  if (/s\.abc|chóp tam giác/.test(lower)) {
    const solid3D: Solid3DMeta = { preset: "pyramid-sabc", yawDeg: 28, pitchDeg: 18, showCrossSection: true };
    return { title: "Hình chóp S.ABC", src: svgToDataUri(build3DSolidSvg(solid3D.preset, solid3D.yawDeg, solid3D.pitchDeg, solid3D.showCrossSection)), w: 420, h: 340, solid3D };
  }
  if (/lập phương|hình hộp/.test(lower)) {
    const solid3D: Solid3DMeta = { preset: "cube", yawDeg: 28, pitchDeg: 18, showCrossSection: true };
    return { title: "Hình lập phương ABCD.A'B'C'D'", src: svgToDataUri(build3DSolidSvg(solid3D.preset, solid3D.yawDeg, solid3D.pitchDeg, solid3D.showCrossSection)), w: 420, h: 340, solid3D };
  }
  if (/lăng trụ/.test(lower)) {
    const solid3D: Solid3DMeta = { preset: "prism-abc", yawDeg: 28, pitchDeg: 18, showCrossSection: true };
    return { title: "Lăng trụ đứng ABC.A'B'C'", src: svgToDataUri(build3DSolidSvg(solid3D.preset, solid3D.yawDeg, solid3D.pitchDeg, solid3D.showCrossSection)), w: 420, h: 340, solid3D };
  }
  if (/hình trụ/.test(lower)) {
    const solid3D: Solid3DMeta = { preset: "cylinder", yawDeg: 26, pitchDeg: 18, showCrossSection: true };
    return { title: "Hình trụ", src: svgToDataUri(build3DSolidSvg("cylinder", 26, 18, true)), w: 390, h: 320, solid3D };
  }
  if (/hình nón/.test(lower)) {
    const solid3D: Solid3DMeta = { preset: "cone", yawDeg: 26, pitchDeg: 18, showCrossSection: true };
    return { title: "Hình nón", src: svgToDataUri(build3DSolidSvg("cone", 26, 18, true)), w: 390, h: 320, solid3D };
  }
  if (/mặt cầu|hình cầu/.test(lower)) {
    const solid3D: Solid3DMeta = { preset: "sphere", yawDeg: 26, pitchDeg: 18, showCrossSection: true };
    return { title: "Mặt cầu tâm I bán kính R", src: svgToDataUri(build3DSolidSvg("sphere", 26, 18, true)), w: 390, h: 320, solid3D };
  }
  if (/oxyz|không gian tọa độ|vectơ pháp tuyến|mặt phẳng \(p\)/.test(lower)) {
    const solid3D: Solid3DMeta = { preset: "oxyz", yawDeg: 30, pitchDeg: 20, showCrossSection: true };
    return { title: "Hệ trục không gian Oxyz", src: svgToDataUri(build3DSolidSvg("oxyz", 30, 20, true)), w: 420, h: 340, solid3D };
  }

  // 3. Vật lý & Hóa học
  if (/mạch điện|rlc|điện trở|tụ điện|cuộn cảm/.test(lower)) {
    return { title: "Mạch điện RLC", src: svgToDataUri(build2DDiagramSvg("physics-circuit")), w: 420, h: 200 };
  }
  if (/mặt phẳng nghiêng|ma sát|trượt/.test(lower)) {
    return { title: "Mặt phẳng nghiêng", src: svgToDataUri(build2DDiagramSvg("physics-incline")), w: 390, h: 235 };
  }
  if (/thấu kính|tiêu cự|ảnh thật/.test(lower)) {
    return { title: "Thấu kính hội tụ", src: svgToDataUri(build2DDiagramSvg("physics-lens")), w: 420, h: 220 };
  }
  if (/con lắc|chu kì dao động/.test(lower)) {
    return { title: "Con lắc đơn", src: svgToDataUri(build2DDiagramSvg("physics-pendulum")), w: 320, h: 260 };
  }
  if (/sóng cơ|bước sóng|dao động điều hòa/.test(lower)) {
    return { title: "Đồ thị sóng hình sin", src: svgToDataUri(build2DDiagramSvg("physics-wave")), w: 420, h: 200 };
  }
  if (/benzen|c6h6|vòng thơm/.test(lower)) {
    return { title: "Vòng Benzen C6H6", src: svgToDataUri(build2DDiagramSvg("chem-benzene")), w: 300, h: 260 };
  }
  if (/etanol|ancol|c2h5oh|rượu/.test(lower)) {
    return { title: "Cấu tạo Etanol", src: svgToDataUri(build2DDiagramSvg("chem-ethanol")), w: 420, h: 190 };
  }
  if (/ph|axit|bazơ|base|trung hòa/.test(lower)) {
    return { title: "Thang đo pH", src: svgToDataUri(build2DDiagramSvg("chem-ph")), w: 452, h: 145 };
  }

  // 4. Hình 2D mặc định theo từ khóa
  if (/đường tròn|tứ giác nội tiếp|tiếp tuyến|cung/.test(lower)) {
    return { title: "Đường tròn & Tứ giác nội tiếp", src: svgToDataUri(build2DDiagramSvg("circle-inscribed")), w: 340, h: 295 };
  }
  if (/hình bình hành/.test(lower)) {
    return { title: "Hình bình hành ABCD", src: svgToDataUri(build2DDiagramSvg("parallelogram")), w: 370, h: 225 };
  }
  if (/hình thang/.test(lower)) {
    return { title: "Hình thang ABCD", src: svgToDataUri(build2DDiagramSvg("trapezoid")), w: 370, h: 225 };
  }
  if (/tam giác cân|tam giác đều/.test(lower)) {
    return { title: "Tam giác cân ABC", src: svgToDataUri(build2DDiagramSvg("isosceles-triangle")), w: 350, h: 260 };
  }

  return {
    title: "Tam giác vuông ABC (đường cao AH)",
    src: svgToDataUri(build2DDiagramSvg("right-triangle")),
    w: 380,
    h: 265,
  };
}

// ============================================================================
// 6. BỘ VẼ ĐỒ THỊ HÀM SỐ y = f(x) AN TOÀN
// ============================================================================

function evalMathExpr(rawExpr: string, xVal: number): number {
  const clean = rawExpr
    .trim()
    .toLowerCase()
    .replace(/^y\s*=\s*/i, "")
    .replace(/,/g, ".")
    .replace(/\s+/g, "");

  if (!clean) return Number.NaN;
  if (!/^[0-9x+\-*/^().a-z]+$/.test(clean)) return Number.NaN;

  const jsExpr = clean
    .replace(/(\d)(x|\()/g, "$1*$2")
    .replace(/(x|\))(\d|\()/g, "$1*$2")
    .replace(/\^/g, "**")
    .replace(/\b(sin|cos|tan|sqrt|abs|log|exp)\b/g, "Math.$1")
    .replace(/\bpi\b/g, "Math.PI");

  const stripped = jsExpr.replace(
    /\bMath\.(sin|cos|tan|sqrt|abs|log|exp|PI)\b/g,
    ""
  );
  if (/[a-wyz]/i.test(stripped)) return Number.NaN;

  try {
    const fn = new Function("x", `"use strict"; return (${jsExpr});`) as (
      x: number
    ) => number;
    const y = fn(xVal);
    return Number.isFinite(y) ? y : Number.NaN;
  } catch {
    return Number.NaN;
  }
}

export function buildFunctionGraphSvg(
  expr: string,
  xMin = -5,
  xMax = 5,
  yMin = -4,
  yMax = 4
): string {
  const W = 420;
  const H = 330;
  const pad = 28;
  const toX = (x: number) =>
    pad + ((x - xMin) / Math.max(0.1, xMax - xMin)) * (W - pad * 2);
  const toY = (y: number) =>
    H - pad - ((y - yMin) / Math.max(0.1, yMax - yMin)) * (H - pad * 2);

  const lines: string[] = [];

  for (let gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx++) {
    const sx = toX(gx);
    lines.push(
      `<line x1="${sx.toFixed(1)}" y1="${pad}" x2="${sx.toFixed(1)}" y2="${H - pad}" stroke="#e2e8f0" stroke-width="1"/>`
    );
  }
  for (let gy = Math.ceil(yMin); gy <= Math.floor(yMax); gy++) {
    const sy = toY(gy);
    lines.push(
      `<line x1="${pad}" y1="${sy.toFixed(1)}" x2="${W - pad}" y2="${sy.toFixed(1)}" stroke="#e2e8f0" stroke-width="1"/>`
    );
  }

  const oxY = toY(0);
  const oyX = toX(0);
  if (oxY >= pad && oxY <= H - pad) {
    lines.push(
      `<line x1="${pad - 6}" y1="${oxY.toFixed(1)}" x2="${W - pad + 10}" y2="${oxY.toFixed(1)}" stroke="#0f172a" stroke-width="1.8"/>`
    );
    lines.push(
      `<text x="${W - pad + 12}" y="${(oxY + 5).toFixed(1)}" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="14" fill="#0f172a">x</text>`
    );
  }
  if (oyX >= pad && oyX <= W - pad) {
    lines.push(
      `<line x1="${oyX.toFixed(1)}" y1="${H - pad + 6}" x2="${oyX.toFixed(1)}" y2="${pad - 10}" stroke="#0f172a" stroke-width="1.8"/>`
    );
    lines.push(
      `<text x="${(oyX + 7).toFixed(1)}" y="${pad - 8}" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="14" fill="#0f172a">y</text>`
    );
  }

  for (let gx = Math.ceil(xMin); gx <= Math.floor(xMax); gx++) {
    if (gx === 0) continue;
    lines.push(
      `<text x="${(toX(gx) - 4).toFixed(1)}" y="${(oxY + 14).toFixed(1)}" font-size="10" fill="#64748b">${gx}</text>`
    );
  }
  for (let gy = Math.ceil(yMin); gy <= Math.floor(yMax); gy++) {
    if (gy === 0) continue;
    lines.push(
      `<text x="${(oyX - 16).toFixed(1)}" y="${(toY(gy) + 3).toFixed(1)}" font-size="10" fill="#64748b">${gy}</text>`
    );
  }
  lines.push(
    `<text x="${(oyX - 14).toFixed(1)}" y="${(oxY + 14).toFixed(1)}" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="12" fill="#0f172a">O</text>`
  );

  const palette = ["#2563eb", "#dc2626", "#059669"];
  const exprList = expr
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

  exprList.forEach((fnStr, idx) => {
    const color = palette[idx % palette.length]!;
    const steps = 260;
    let d = "";
    let penDown = false;
    let prevSy = 0;

    for (let i = 0; i <= steps; i++) {
      const xv = xMin + (i / steps) * (xMax - xMin);
      const yv = evalMathExpr(fnStr, xv);
      if (!Number.isFinite(yv) || yv < yMin - 2 || yv > yMax + 2) {
        penDown = false;
        continue;
      }
      const sx = toX(xv);
      const sy = toY(yv);
      if (penDown && Math.abs(sy - prevSy) > H * 0.45) {
        penDown = false;
      }
      d += `${penDown ? "L" : "M"} ${sx.toFixed(1)} ${sy.toFixed(1)} `;
      penDown = true;
      prevSy = sy;
    }

    if (d) {
      lines.push(
        `<path d="${d.trim()}" fill="none" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>`
      );
      lines.push(
        `<text x="${pad + 6}" y="${pad + 16 + idx * 16}" font-size="12" font-weight="700" fill="${color}">y = ${fnStr.replace(/^y\s*=\s*/i, "")}</text>`
      );
    }
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="#ffffff" rx="8" stroke="#cbd5e1" stroke-width="1"/>
    ${lines.join("\n    ")}
  </svg>`;
}

// ============================================================================
// 7. TRANG MẪU BÀI GIẢNG HÌNH CHÓP S.ABCD (ĐẸP CHUẨN Qπote + XOAY 3D ĐƯỢC!)
// ============================================================================

export function createSampleSabcdPage(): BoardPage {
  const solid3D: Solid3DMeta = {
    preset: "pyramid-sabcd",
    yawDeg: 26,
    pitchDeg: 18,
    showCrossSection: true,
  };
  const pyramidSvg = svgToDataUri(
    build3DSolidSvg(
      solid3D.preset,
      solid3D.yawDeg,
      solid3D.pitchDeg,
      solid3D.showCrossSection
    )
  );
  return {
    id: createBoardId("pg"),
    title: "Bài 1: Hình chóp S.ABCD",
    paper: "ruled",
    elements: [
      {
        id: createBoardId("txt"),
        kind: "text",
        x: 68,
        y: 26,
        w: 1020,
        text: "Bài 1. Khoảng cách & Thiết diện (Hình chóp S.ABCD)",
        color: "#0f172a",
        fontSize: 25,
        bold: true,
      },
      {
        id: createBoardId("txt"),
        kind: "text",
        x: 68,
        y: 80,
        w: 1240,
        text: "Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình vuông cạnh $a$, $SA \\perp (ABCD)$, $SA = a\\sqrt{2}$. Gọi $H, K$ là hình chiếu vuông góc của $A$ lên $SB, SD$. Tính khoảng cách $d(A, (SBC))$.",
        color: "#1e293b",
        fontSize: 16,
      },
      {
        id: createBoardId("gfx"),
        kind: "graphic",
        x: 92,
        y: 162,
        w: 448,
        h: 362,
        src: pyramidSvg,
        label: "Hình chóp S.ABCD thiết diện (AHK)",
        solid3D,
      },
      {
        id: createBoardId("txt"),
        kind: "text",
        x: 605,
        y: 168,
        w: 690,
        text: "Lời giải chi tiết:",
        color: "#0f172a",
        fontSize: 18,
        bold: true,
      },
      {
        id: createBoardId("txt"),
        kind: "text",
        x: 605,
        y: 208,
        w: 710,
        text: "• Ta có: $BC \\perp AB$ ($ABCD$ là hình vuông) và $BC \\perp SA$ (vì $SA \\perp (ABCD)$) $\\Rightarrow BC \\perp (SAB) \\Rightarrow BC \\perp AH$.",
        color: "#1e293b",
        fontSize: 16,
      },
      {
        id: createBoardId("txt"),
        kind: "text",
        x: 605,
        y: 278,
        w: 710,
        text: "• Lại có: $AH \\perp SB$ (giả thiết) $\\Rightarrow AH \\perp (SBC) \\Rightarrow d(A, (SBC)) = AH$.",
        color: "#1e293b",
        fontSize: 16,
      },
      {
        id: createBoardId("txt"),
        kind: "text",
        x: 605,
        y: 342,
        w: 710,
        text: "• Trong $\\triangle SAB$ vuông tại $A$, đường cao $AH$: $\\dfrac{1}{AH^2} = \\dfrac{1}{SA^2} + \\dfrac{1}{AB^2} = \\dfrac{1}{2a^2} + \\dfrac{1}{a^2} = \\dfrac{3}{2a^2}$.",
        color: "#1e293b",
        fontSize: 16,
      },
      {
        id: createBoardId("txt"),
        kind: "text",
        x: 605,
        y: 438,
        w: 520,
        text: "$\\Rightarrow d(A, (SBC)) = AH = \\dfrac{a\\sqrt{6}}{3}$",
        color: "#b91c1c",
        fontSize: 19,
        bold: true,
        boxed: true,
      },
      {
        id: createBoardId("txt"),
        kind: "text",
        x: 68,
        y: 566,
        w: 1200,
        text: "b) Thiết diện $(AHK)$ & góc giữa $SC$ với đáy $(ABCD)$:",
        color: "#0f172a",
        fontSize: 18,
        bold: true,
      },
      {
        id: createBoardId("txt"),
        kind: "text",
        x: 68,
        y: 612,
        w: 1220,
        text: "• Do $AH \\perp (SBC) \\Rightarrow AH \\perp SC$; tương tự $AK \\perp SC \\Rightarrow SC \\perp (AHK)$.\n• Hình chiếu của $SC$ lên $(ABCD)$ là $AC \\Rightarrow \\widehat{(SC, (ABCD))} = \\widehat{SCA}$.\n• Tam giác $SAC$ vuông tại $A$ có $SA = AC = a\\sqrt{2} \\Rightarrow \\widehat{SCA} = 45^\\circ$.",
        color: "#1e293b",
        fontSize: 16,
      },
    ],
  };
}

// ============================================================================
// 8. VẼ TRANG LÊN CANVAS & ĐỌC TRANG PDF LÀM NỀN CHỮA BÀI & XUẤT PDF
// ============================================================================

export function drawPaperBackground(
  ctx: CanvasRenderingContext2D,
  paper: PaperStyle,
  darkMode: boolean
): void {
  ctx.fillStyle = darkMode ? "#0f172a" : "#ffffff";
  ctx.fillRect(0, 0, BOARD_W, BOARD_H);

  if (paper === "ruled") {
    ctx.strokeStyle = darkMode
      ? "rgba(148,163,184,0.14)"
      : "rgba(148,163,184,0.28)";
    ctx.lineWidth = 1;
    for (let y = 56; y < BOARD_H; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(BOARD_W, y);
      ctx.stroke();
    }
    ctx.strokeStyle = darkMode
      ? "rgba(248,113,113,0.22)"
      : "rgba(239,68,68,0.26)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(46, 0);
    ctx.lineTo(46, BOARD_H);
    ctx.stroke();
  } else if (paper === "grid") {
    ctx.strokeStyle = darkMode
      ? "rgba(148,163,184,0.14)"
      : "rgba(148,163,184,0.26)";
    ctx.lineWidth = 1;
    for (let x = 35; x < BOARD_W; x += 35) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, BOARD_H);
      ctx.stroke();
    }
    for (let y = 35; y < BOARD_H; y += 35) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(BOARD_W, y);
      ctx.stroke();
    }
  }
}

export function drawSmoothStroke(
  ctx: CanvasRenderingContext2D,
  el: StrokeElement,
  darkMode: boolean
): void {
  const pts = el.points;
  if (pts.length < 2) return;

  ctx.save();
  ctx.globalAlpha = el.opacity;
  const strokeColor =
    darkMode && el.color === "#0f172a" ? "#f8fafc" : el.color;
  ctx.strokeStyle = strokeColor;
  ctx.fillStyle = strokeColor;
  ctx.lineWidth = el.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (el.dashed) {
    ctx.setLineDash([10, 7]);
  }

  if (pts.length === 2) {
    ctx.beginPath();
    ctx.arc(pts[0]!, pts[1]!, el.width / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0]!, pts[1]!);
  for (let i = 2; i < pts.length - 2; i += 2) {
    const mx = (pts[i]! + pts[i + 2]!) / 2;
    const my = (pts[i + 1]! + pts[i + 3]!) / 2;
    ctx.quadraticCurveTo(pts[i]!, pts[i + 1]!, mx, my);
  }
  ctx.lineTo(pts[pts.length - 2]!, pts[pts.length - 1]!);
  ctx.stroke();
  ctx.restore();
}

export function drawShapeElement(
  ctx: CanvasRenderingContext2D,
  el: ShapeElement,
  darkMode: boolean
): void {
  ctx.save();
  ctx.strokeStyle = darkMode && el.color === "#0f172a" ? "#f8fafc" : el.color;
  ctx.lineWidth = el.width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (el.shape === "dashed") {
    ctx.setLineDash([10, 7]);
  }

  if (el.shape === "line" || el.shape === "dashed") {
    ctx.beginPath();
    ctx.moveTo(el.x1, el.y1);
    ctx.lineTo(el.x2, el.y2);
    ctx.stroke();
  } else if (el.shape === "arrow") {
    ctx.beginPath();
    ctx.moveTo(el.x1, el.y1);
    ctx.lineTo(el.x2, el.y2);
    ctx.stroke();

    const angle = Math.atan2(el.y2 - el.y1, el.x2 - el.x1);
    const head = Math.max(12, el.width * 4);
    ctx.beginPath();
    ctx.moveTo(el.x2, el.y2);
    ctx.lineTo(
      el.x2 - head * Math.cos(angle - Math.PI / 6),
      el.y2 - head * Math.sin(angle - Math.PI / 6)
    );
    ctx.moveTo(el.x2, el.y2);
    ctx.lineTo(
      el.x2 - head * Math.cos(angle + Math.PI / 6),
      el.y2 - head * Math.sin(angle + Math.PI / 6)
    );
    ctx.stroke();
  } else if (el.shape === "rect") {
    ctx.strokeRect(
      Math.min(el.x1, el.x2),
      Math.min(el.y1, el.y2),
      Math.abs(el.x2 - el.x1),
      Math.abs(el.y2 - el.y1)
    );
  } else if (el.shape === "circle") {
    const rx = Math.abs(el.x2 - el.x1) / 2;
    const ry = Math.abs(el.y2 - el.y1) / 2;
    const cx = (el.x1 + el.x2) / 2;
    const cy = (el.y1 + el.y2) / 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function wrapTextCanvas(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
): void {
  const paragraphs = text.replace(/\$/g, "").split("\n");
  let curY = y;
  for (const para of paragraphs) {
    const words = para.split(" ");
    let line = "";
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, curY);
        line = word;
        curY += lineHeight;
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, curY);
      curY += lineHeight;
    }
  }
}

/** Tải PDF.js lười (chỉ tải khi giáo viên bấm mở file .pdf chữa bài) và render tối đa 6 trang thành PNG chất lượng cao */
export async function renderPdfPagesToDataUrls(
  file: File,
  fromPage = 1,
  toPage = 4
): Promise<{ pageNo: number; dataUrl: string }[]> {
  type PdfJsLib = {
    GlobalWorkerOptions: { workerSrc: string };
    getDocument: (src: { data: ArrayBuffer }) => {
      promise: Promise<{
        numPages: number;
        getPage: (n: number) => Promise<{
          getViewport: (opts: { scale: number }) => {
            width: number;
            height: number;
          };
          render: (opts: {
            canvasContext: CanvasRenderingContext2D;
            viewport: { width: number; height: number };
          }) => { promise: Promise<void> };
        }>;
      }>;
    };
  };

  const win = window as unknown as { pdfjsLib?: PdfJsLib };
  if (!win.pdfjsLib) {
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
      script.onload = () => resolve();
      script.onerror = () =>
        reject(new Error("Không tải được bộ đọc PDF.js từ CDN."));
      document.head.appendChild(script);
    });
  }

  const pdfjs = win.pdfjsLib;
  if (!pdfjs) throw new Error("PDF.js chưa sẵn sàng.");
  pdfjs.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  const data = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data }).promise;
  const start = Math.max(1, Math.min(pdf.numPages, fromPage));
  const end = Math.max(start, Math.min(pdf.numPages, toPage, start + 5));

  const results: { pageNo: number; dataUrl: string }[] = [];
  for (let p = start; p <= end; p++) {
    const page = await pdf.getPage(p);
    const baseVp = page.getViewport({ scale: 1 });
    const scale = Math.min(1.8, (BOARD_W - 80) / Math.max(1, baseVp.width));
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    await page.render({ canvasContext: ctx, viewport }).promise;
    results.push({ pageNo: p, dataUrl: canvas.toDataURL("image/png") });
  }
  return results;
}

export async function exportBoardToPdf(
  doc: MathBoardDoc,
  fileName = "bai-giang-d10-board.pdf"
): Promise<void> {
  const pdf = await PDFDocument.create();

  for (const page of doc.pages) {
    const canvas = document.createElement("canvas");
    canvas.width = BOARD_W;
    canvas.height = BOARD_H;
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;

    drawPaperBackground(ctx, page.paper, doc.darkMode);

    // 0. Trang nền PDF chữa bài (nếu có)
    if (page.backgroundImage) {
      try {
        const bgImg = await loadImage(page.backgroundImage);
        const ratio = Math.min(
          (BOARD_W - 40) / bgImg.width,
          (BOARD_H - 30) / bgImg.height
        );
        const dw = bgImg.width * ratio;
        const dh = bgImg.height * ratio;
        ctx.drawImage(bgImg, (BOARD_W - dw) / 2, (BOARD_H - dh) / 2, dw, dh);
      } catch {
        // bỏ qua
      }
    }

    // 1. Hình ảnh & SVG
    for (const el of page.elements) {
      if (el.kind === "graphic") {
        try {
          const img = await loadImage(el.src);
          ctx.drawImage(img, el.x, el.y, el.w, el.h);
        } catch {
          // bỏ qua ảnh lỗi
        }
      }
    }

    // 2. Chữ & Công thức
    for (const el of page.elements) {
      if (el.kind === "text") {
        ctx.save();
        if (el.boxed) {
          ctx.strokeStyle = "#dc2626";
          ctx.lineWidth = 2.5;
          ctx.fillStyle = doc.darkMode
            ? "rgba(239,68,68,0.12)"
            : "rgba(254,242,242,0.85)";
          ctx.beginPath();
          ctx.roundRect(el.x - 10, el.y - 8, el.w + 20, el.fontSize * 2.1, 10);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle =
          doc.darkMode && el.color === "#0f172a" ? "#f8fafc" : el.color;
        ctx.font = `${el.bold ? "700" : "500"} ${el.fontSize}px system-ui, -apple-system, sans-serif`;
        wrapTextCanvas(
          ctx,
          el.text,
          el.x,
          el.y + el.fontSize,
          el.w,
          el.fontSize * 1.45
        );
        ctx.restore();
      }
    }

    // 3. Hình cơ bản & Nét bút
    for (const el of page.elements) {
      if (el.kind === "shape") drawShapeElement(ctx, el, doc.darkMode);
      if (el.kind === "stroke") drawSmoothStroke(ctx, el, doc.darkMode);
    }

    const pngDataUrl = canvas.toDataURL("image/png");
    const pngBytes = await fetch(pngDataUrl).then((r) => r.arrayBuffer());
    const pngImg = await pdf.embedPng(pngBytes);

    const pdfPage = pdf.addPage([BOARD_W * 0.6, BOARD_H * 0.6]);
    pdfPage.drawImage(pngImg, {
      x: 0,
      y: 0,
      width: BOARD_W * 0.6,
      height: BOARD_H * 0.6,
    });
  }

  const pdfBytes = await pdf.save();
  const blob = new Blob([new Uint8Array(pdfBytes)], {
    type: "application/pdf",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}
