"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { d10GameStore, HEART_REGEN_MS } from "./gameStore";
import { gameSfx } from "./soundFx";

const GRID_SIZE = 8;
const GEM_TYPES = 6;

const GEM_PALETTE = [
  { main: "#ef4444", deep: "#991b1b", light: "#fecaca", glow: "#f87171", shape: "ruby" as const },
  { main: "#2563eb", deep: "#1e3a8a", light: "#bfdbfe", glow: "#60a5fa", shape: "sapphire" as const },
  { main: "#10b981", deep: "#065f46", light: "#a7f3d0", glow: "#34d399", shape: "emerald" as const },
  { main: "#f59e0b", deep: "#92400e", light: "#fef08a", glow: "#fbbf24", shape: "sun" as const },
  { main: "#9333ea", deep: "#581c87", light: "#e9d5ff", glow: "#c084fc", shape: "amethyst" as const },
  { main: "#ec4899", deep: "#9d174d", light: "#fbcfe8", glow: "#f472b6", shape: "heart" as const },
];

type SpecialKind = "none" | "line" | "bomb";

interface GemCell {
  type: number;
  special: SpecialKind;
  yOffset: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
  size: number;
}

interface ShockRing {
  x: number;
  y: number;
  maxR: number;
  color: string;
  life: number;
}

interface FloatingLabel {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  scale: number;
}

const MINI_LMS_CHALLENGES = [
  { q: "Giá trị của sin(30°) + cos(60°) bằng bao nhiêu?", options: ["0.5", "1", "√3", "2"], ans: 1 },
  { q: "Công thức hóa học của axit sunfuric là gì?", options: ["HCl", "HNO3", "H2SO4", "H3PO4"], ans: 2 },
  { q: "Định luật Ôm cho đoạn mạch chỉ có điện trở R là:", options: ["I = U · R", "I = U / R", "U = I / R", "R = I · U"], ans: 1 },
  { q: "Nghiệm của phương trình 2x - 10 = 0 là:", options: ["x = 4", "x = 5", "x = -5", "x = 8"], ans: 1 },
  { q: "Quá khứ phân từ (V3) của động từ 'go' là:", options: ["went", "going", "gone", "goes"], ans: 2 },
];

function createInitialBoard(): GemCell[][] {
  const board: GemCell[][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const row: GemCell[] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      let type = Math.floor(Math.random() * GEM_TYPES);
      while (
        (c >= 2 && row[c - 1]?.type === type && row[c - 2]?.type === type) ||
        (r >= 2 && board[r - 1]?.[c]?.type === type && board[r - 2]?.[c]?.type === type)
      ) {
        type = (type + 1) % GEM_TYPES;
      }
      row.push({ type, special: "none", yOffset: 0 });
    }
    board.push(row);
  }
  return board;
}

interface MatchGroup {
  cells: { r: number; c: number }[];
  type: number;
}

function findMatches(board: GemCell[][]): MatchGroup[] {
  const groups: MatchGroup[] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    let c = 0;
    while (c < GRID_SIZE) {
      const start = board[r]?.[c];
      if (!start) { c++; continue; }
      let end = c + 1;
      while (end < GRID_SIZE && board[r]?.[end]?.type === start.type) end++;
      if (end - c >= 3) {
        const cells: { r: number; c: number }[] = [];
        for (let k = c; k < end; k++) cells.push({ r, c: k });
        groups.push({ cells, type: start.type });
      }
      c = end;
    }
  }
  for (let c = 0; c < GRID_SIZE; c++) {
    let r = 0;
    while (r < GRID_SIZE) {
      const start = board[r]?.[c];
      if (!start) { r++; continue; }
      let end = r + 1;
      while (end < GRID_SIZE && board[end]?.[c]?.type === start.type) end++;
      if (end - r >= 3) {
        const cells: { r: number; c: number }[] = [];
        for (let k = r; k < end; k++) cells.push({ r: k, c });
        groups.push({ cells, type: start.type });
      }
      r = end;
    }
  }
  return groups;
}

function hasPossibleMove(board: GemCell[][]): boolean {
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      for (const [dr, dc] of [[0, 1], [1, 0]] as [number, number][]) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= GRID_SIZE || nc >= GRID_SIZE) continue;
        const a = board[r]?.[c];
        const b = board[nr]?.[nc];
        if (!a || !b || a.type === b.type) continue;
        board[r]![c] = b;
        board[nr]![nc] = a;
        const matched = findMatches(board).length > 0;
        board[r]![c] = a;
        board[nr]![nc] = b;
        if (matched) return true;
      }
    }
  }
  return false;
}

export default function D10CrushGame() {
  const [profile, setProfile] = useState(() => d10GameStore.getProfile());
  const level = profile.stats.crushLevel;
  const targetScore = 750 + (level - 1) * 320;
  const maxMoves = Math.max(14, 20 - Math.floor((level - 1) / 3));

  const [inBattle, setInBattle] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(maxMoves);
  const [comboBanner, setComboBanner] = useState("");
  const [phase, setPhase] = useState<"playing" | "won" | "lost" | "no_hearts">(() =>
    d10GameStore.getProfile().hearts > 0 ? "playing" : "no_hearts"
  );
  const [rewardBanner, setRewardBanner] = useState("");
  const [showQuizModal, setShowQuizModal] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState("");
  const [regenText, setRegenText] = useState("");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const boardRef = useRef<GemCell[][]>(createInitialBoard());
  const selectedRef = useRef<{ r: number; c: number } | null>(null);
  const dragStartRef = useRef<{ r: number; c: number; x: number; y: number } | null>(null);
  const particlesRef = useRef<BurstParticle[]>([]);
  const ringsRef = useRef<ShockRing[]>([]);
  const labelsRef = useRef<FloatingLabel[]>([]);
  const shakeRef = useRef(0);
  const busyRef = useRef(false);
  const matchedCountRef = useRef(0);
  const scoreRef = useRef(0);
  const movesRef = useRef(maxMoves);
  const phaseRef = useRef(phase);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    return d10GameStore.subscribe(() => {
      setProfile({ ...d10GameStore.getProfile() });
    });
  }, []);

  useEffect(() => {
    const tick = () => {
      const p = d10GameStore.getProfile();
      setProfile({ ...p });
      if (p.hearts < p.maxHearts && p.lastHeartLostAt) {
        const remainMs = Math.max(0, HEART_REGEN_MS - ((Date.now() - p.lastHeartLostAt) % HEART_REGEN_MS));
        const m = Math.floor(remainMs / 60000);
        const s = Math.floor((remainMs % 60000) / 1000);
        setRegenText(`${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`);
      } else {
        setRegenText("");
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const resetBoardForCurrentLevel = useCallback(() => {
    const p = d10GameStore.getProfile();
    if (p.hearts <= 0) {
      setPhase("no_hearts");
      return;
    }
    const nextMoves = Math.max(14, 20 - Math.floor((p.stats.crushLevel - 1) / 3));
    boardRef.current = createInitialBoard();
    selectedRef.current = null;
    particlesRef.current = [];
    ringsRef.current = [];
    labelsRef.current = [];
    busyRef.current = false;
    matchedCountRef.current = 0;
    scoreRef.current = 0;
    movesRef.current = nextMoves;
    setScore(0);
    setMovesLeft(nextMoves);
    setComboBanner("");
    setRewardBanner("");
    setPhase("playing");
  }, []);

  const spawnBurst = (r: number, c: number, color: string, count = 11) => {
    const cellPx = 440 / GRID_SIZE;
    const cx = c * cellPx + cellPx / 2;
    const cy = r * cellPx + cellPx / 2;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 2.2 + Math.random() * 4.2;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        color,
        life: 1,
        size: 3.5 + Math.random() * 3.5,
      });
    }
  };

  const resolveCascade = useCallback((comboDepth: number) => {
    const board = boardRef.current;
    const groups = findMatches(board);
    if (groups.length === 0) {
      if (!hasPossibleMove(board)) {
        boardRef.current = createInitialBoard();
        setComboBanner("🔀 Tự động trộn bàn pha lê!");
      }
      busyRef.current = false;

      const currentTarget = 750 + (d10GameStore.getProfile().stats.crushLevel - 1) * 320;
      if (scoreRef.current >= currentTarget && phaseRef.current === "playing") {
        gameSfx.playVictory();
        const bonus = movesRef.current * 45;
        scoreRef.current += bonus;
        setScore(scoreRef.current);
        const rew = d10GameStore.recordCrushResult(scoreRef.current, true, matchedCountRef.current);
        setRewardBanner(`+${rew.coins} Xu chung · +${rew.xp} XP Season Pass`);
        setPhase("won");
      } else if (movesRef.current <= 0 && phaseRef.current === "playing") {
        gameSfx.playHit();
        d10GameStore.consumeHeart();
        const rew = d10GameStore.recordCrushResult(scoreRef.current, false, matchedCountRef.current);
        setRewardBanner(`Hết lượt (-1 Tim) · +${rew.coins} Xu · +${rew.xp} XP`);
        setPhase(d10GameStore.getProfile().hearts <= 0 ? "no_hearts" : "lost");
      }
      return;
    }

    const toClear = new Set<string>();
    const spawnSpecials: { r: number; c: number; type: number; special: SpecialKind }[] = [];
    const cellPx = 440 / GRID_SIZE;

    for (const g of groups) {
      if (g.cells.length >= 5) {
        const mid = g.cells[Math.floor(g.cells.length / 2)];
        if (mid) spawnSpecials.push({ r: mid.r, c: mid.c, type: g.type, special: "bomb" });
      } else if (g.cells.length === 4) {
        const mid = g.cells[1];
        if (mid) spawnSpecials.push({ r: mid.r, c: mid.c, type: g.type, special: "line" });
      }
      for (const cell of g.cells) {
        toClear.add(`${cell.r},${cell.c}`);
        const gem = board[cell.r]?.[cell.c];
        if (gem?.special === "line") {
          gameSfx.playBoom();
          shakeRef.current = 8;
          ringsRef.current.push({ x: cell.c * cellPx + cellPx / 2, y: cell.r * cellPx + cellPx / 2, maxR: 220, color: "#38bdf8", life: 1 });
          for (let k = 0; k < GRID_SIZE; k++) {
            toClear.add(`${cell.r},${k}`);
            toClear.add(`${k},${cell.c}`);
          }
        } else if (gem?.special === "bomb") {
          gameSfx.playBoom();
          shakeRef.current = 12;
          ringsRef.current.push({ x: cell.c * cellPx + cellPx / 2, y: cell.r * cellPx + cellPx / 2, maxR: 155, color: "#fde047", life: 1 });
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = cell.r + dr;
              const nc = cell.c + dc;
              if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) toClear.add(`${nr},${nc}`);
            }
          }
        }
      }
    }

    const clearedCount = toClear.size;
    matchedCountRef.current += clearedCount;
    const gained = clearedCount * 38 * comboDepth;
    scoreRef.current += gained;
    setScore(scoreRef.current);
    gameSfx.playPop(comboDepth);
    if (comboDepth >= 2) shakeRef.current = Math.max(shakeRef.current, 5);

    let sumR = 0;
    let sumC = 0;
    toClear.forEach((key) => {
      const [rs, cs] = key.split(",");
      const r = Number(rs);
      const c = Number(cs);
      sumR += r;
      sumC += c;
      const gem = board[r]?.[c];
      const pal = GEM_PALETTE[gem?.type ?? 0] ?? GEM_PALETTE[0]!;
      spawnBurst(r, c, pal.glow, 10);
      if (board[r]) board[r]![c] = null as unknown as GemCell;
    });

    const avgX = (sumC / Math.max(1, clearedCount)) * cellPx + cellPx / 2;
    const avgY = (sumR / Math.max(1, clearedCount)) * cellPx + cellPx / 2;
    labelsRef.current.push({
      x: Math.min(390, Math.max(55, avgX)),
      y: Math.max(32, avgY),
      text: comboDepth >= 3 ? `BÙNG NỔ x${comboDepth}! +${gained}` : comboDepth === 2 ? `NGỌT NGÀO x2! +${gained}` : `+${gained}`,
      color: comboDepth >= 2 ? "#fde047" : "#ffffff",
      life: 1,
      scale: comboDepth >= 2 ? 1.25 : 1,
    });

    setComboBanner(
      comboDepth >= 3 ? `🔥 SIÊU COMBO x${comboDepth}!!` : comboDepth === 2 ? "✨ NGỌT NGÀO x2!" : ""
    );

    for (const sp of spawnSpecials) {
      if (board[sp.r]) board[sp.r]![sp.c] = { type: sp.type, special: sp.special, yOffset: 0 };
    }

    for (let c = 0; c < GRID_SIZE; c++) {
      let writeRow = GRID_SIZE - 1;
      for (let r = GRID_SIZE - 1; r >= 0; r--) {
        const cell = board[r]?.[c];
        if (cell) {
          if (writeRow !== r) {
            board[writeRow]![c] = { ...cell, yOffset: (r - writeRow) * cellPx };
            board[r]![c] = null as unknown as GemCell;
          }
          writeRow--;
        }
      }
      let dropIdx = 1;
      for (let r = writeRow; r >= 0; r--) {
        board[r]![c] = { type: Math.floor(Math.random() * GEM_TYPES), special: "none", yOffset: -(dropIdx * cellPx) };
        dropIdx++;
      }
    }

    setTimeout(() => resolveCascade(comboDepth + 1), 240);
  }, []);

  const attemptSwap = useCallback(
    (r1: number, c1: number, r2: number, c2: number) => {
      if (busyRef.current || phaseRef.current !== "playing") return;
      if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
      const board = boardRef.current;
      const a = board[r1]?.[c1];
      const b = board[r2]?.[c2];
      if (!a || !b) return;

      busyRef.current = true;
      board[r1]![c1] = b;
      board[r2]![c2] = a;

      if (findMatches(board).length === 0) {
        setTimeout(() => {
          board[r1]![c1] = a;
          board[r2]![c2] = b;
          gameSfx.playHit();
          busyRef.current = false;
        }, 120);
        return;
      }

      movesRef.current = Math.max(0, movesRef.current - 1);
      setMovesLeft(movesRef.current);
      selectedRef.current = null;
      resolveCascade(1);
    },
    [resolveCascade]
  );

  // Render đá quý pha lê 3D giả 60fps
  useEffect(() => {
    if (!inBattle) return;
    let rafId = 0;
    const render = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const size = canvas.width;
          const cellPx = size / GRID_SIZE;
          ctx.clearRect(0, 0, size, size);

          if (shakeRef.current > 0) shakeRef.current = Math.max(0, shakeRef.current - 0.6);
          const sx = shakeRef.current > 0 ? (Math.random() - 0.5) * shakeRef.current : 0;
          const sy = shakeRef.current > 0 ? (Math.random() - 0.5) * shakeRef.current : 0;

          ctx.save();
          ctx.translate(sx, sy);

          // Nền ô kính pha lê trong suốt
          for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
              ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(30, 18, 62, 0.72)" : "rgba(49, 28, 96, 0.6)";
              ctx.beginPath();
              ctx.roundRect(c * cellPx + 2, r * cellPx + 2, cellPx - 4, cellPx - 4, 9);
              ctx.fill();
              ctx.strokeStyle = "rgba(255,255,255,0.08)";
              ctx.lineWidth = 1;
              ctx.stroke();
            }
          }

          // Vẽ từng viên đá quý pha lê đa giác có ánh kim
          const board = boardRef.current;
          for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
              const cell = board[r]?.[c];
              if (!cell) continue;
              if (cell.yOffset < 0) cell.yOffset = Math.min(0, cell.yOffset + 12);

              const pal = GEM_PALETTE[cell.type] ?? GEM_PALETTE[0]!;
              const cx = c * cellPx + cellPx / 2;
              const cy = r * cellPx + cellPx / 2 + cell.yOffset;
              const isSel = selectedRef.current?.r === r && selectedRef.current?.c === c;
              const pulse = isSel ? 1.12 + Math.sin(now / 120) * 0.06 : 1;
              const rad = cellPx * 0.37 * pulse;

              ctx.save();
              ctx.translate(cx, cy);

              // Bóng mềm dưới viên đá
              ctx.fillStyle = "rgba(0,0,0,0.35)";
              ctx.beginPath();
              ctx.ellipse(0, rad * 0.85, rad * 0.75, rad * 0.28, 0, 0, Math.PI * 2);
              ctx.fill();

              const grad = ctx.createRadialGradient(-rad * 0.3, -rad * 0.35, rad * 0.1, 0, 0, rad * 1.1);
              grad.addColorStop(0, pal.light);
              grad.addColorStop(0.45, pal.main);
              grad.addColorStop(1, pal.deep);
              ctx.fillStyle = grad;

              ctx.beginPath();
              if (pal.shape === "ruby") {
                ctx.arc(0, 0, rad, 0, Math.PI * 2);
              } else if (pal.shape === "sapphire") {
                ctx.moveTo(0, -rad * 1.05);
                ctx.lineTo(rad * 0.95, 0);
                ctx.lineTo(0, rad * 1.05);
                ctx.lineTo(-rad * 0.95, 0);
                ctx.closePath();
              } else if (pal.shape === "emerald") {
                for (let k = 0; k < 6; k++) {
                  const a = (Math.PI / 3) * k - Math.PI / 6;
                  const px = Math.cos(a) * rad;
                  const py = Math.sin(a) * rad;
                  if (k === 0) ctx.moveTo(px, py);
                  else ctx.lineTo(px, py);
                }
                ctx.closePath();
              } else if (pal.shape === "sun") {
                for (let k = 0; k < 10; k++) {
                  const a = (Math.PI / 5) * k - Math.PI / 2;
                  const rr = k % 2 === 0 ? rad * 1.06 : rad * 0.52;
                  const px = Math.cos(a) * rr;
                  const py = Math.sin(a) * rr;
                  if (k === 0) ctx.moveTo(px, py);
                  else ctx.lineTo(px, py);
                }
                ctx.closePath();
              } else if (pal.shape === "amethyst") {
                ctx.roundRect(-rad * 0.84, -rad * 0.84, rad * 1.68, rad * 1.68, 8);
              } else {
                ctx.arc(-rad * 0.36, -rad * 0.18, rad * 0.52, 0, Math.PI * 2);
                ctx.arc(rad * 0.36, -rad * 0.18, rad * 0.52, 0, Math.PI * 2);
                ctx.moveTo(-rad * 0.84, 0);
                ctx.lineTo(0, rad * 0.96);
                ctx.lineTo(rad * 0.84, 0);
              }
              ctx.fill();
              ctx.strokeStyle = pal.light;
              ctx.lineWidth = 1.6;
              ctx.stroke();

              // Mặt cắt phản chiếu sáng lấp lánh bên trong pha lê
              ctx.fillStyle = "rgba(255,255,255,0.55)";
              ctx.beginPath();
              ctx.ellipse(-rad * 0.28, -rad * 0.32, rad * 0.28, rad * 0.16, -0.5, 0, Math.PI * 2);
              ctx.fill();

              // Hiệu ứng đặc biệt
              if (cell.special === "line") {
                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(-rad, 0);
                ctx.lineTo(rad, 0);
                ctx.moveTo(0, -rad);
                ctx.lineTo(0, rad);
                ctx.stroke();
              } else if (cell.special === "bomb") {
                ctx.strokeStyle = "#fde047";
                ctx.lineWidth = 3.5;
                ctx.setLineDash([5, 4]);
                ctx.rotate(now / 300);
                ctx.beginPath();
                ctx.arc(0, 0, rad + 4, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
              }

              ctx.restore();
            }
          }

          if (selectedRef.current) {
            const { r, c } = selectedRef.current;
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 3.5;
            ctx.beginPath();
            ctx.roundRect(c * cellPx + 2, r * cellPx + 2, cellPx - 4, cellPx - 4, 10);
            ctx.stroke();
          }

          // Sóng nổ ShockRing
          ringsRef.current = ringsRef.current.filter((rg) => rg.life > 0);
          for (const rg of ringsRef.current) {
            rg.life -= 0.05;
            ctx.save();
            ctx.globalAlpha = Math.max(0, rg.life);
            ctx.strokeStyle = rg.color;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(rg.x, rg.y, rg.maxR * (1 - rg.life * 0.7), 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Hạt pha lê văng
          particlesRef.current = particlesRef.current.filter((p) => p.life > 0);
          for (const p of particlesRef.current) {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.15;
            p.life -= 0.035;
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // Chữ combo bay lên
          labelsRef.current = labelsRef.current.filter((l) => l.life > 0);
          for (const l of labelsRef.current) {
            l.y -= 1.2;
            l.life -= 0.022;
            ctx.globalAlpha = Math.max(0, l.life);
            ctx.font = `900 ${Math.round(16 * l.scale)}px sans-serif`;
            ctx.textAlign = "center";
            ctx.strokeStyle = "#1e1b4b";
            ctx.lineWidth = 4;
            ctx.strokeText(l.text, l.x, l.y);
            ctx.fillStyle = l.color;
            ctx.fillText(l.text, l.x, l.y);
          }
          ctx.globalAlpha = 1;
          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [inBattle]);

  const getCell = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const c = Math.floor(x / (canvas.width / GRID_SIZE));
    const r = Math.floor(y / (canvas.height / GRID_SIZE));
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return null;
    return { r, c, x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== "playing" || busyRef.current) return;
    const pos = getCell(e.clientX, e.clientY);
    if (!pos) return;
    dragStartRef.current = pos;
    const prev = selectedRef.current;
    if (prev && Math.abs(prev.r - pos.r) + Math.abs(prev.c - pos.c) === 1) {
      attemptSwap(prev.r, prev.c, pos.r, pos.c);
      dragStartRef.current = null;
    } else {
      selectedRef.current = { r: pos.r, c: pos.c };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const start = dragStartRef.current;
    if (!start || phase !== "playing" || busyRef.current) return;
    const pos = getCell(e.clientX, e.clientY);
    if (!pos) return;
    const dx = pos.x - start.x;
    const dy = pos.y - start.y;
    if (Math.hypot(dx, dy) >= 20) {
      let tr = start.r;
      let tc = start.c;
      if (Math.abs(dx) > Math.abs(dy)) tc += dx > 0 ? 1 : -1;
      else tr += dy > 0 ? 1 : -1;
      dragStartRef.current = null;
      if (tr >= 0 && tr < GRID_SIZE && tc >= 0 && tc < GRID_SIZE) {
        attemptSwap(start.r, start.c, tr, tc);
      }
    }
  };

  const handleAnswerQuiz = (idx: number) => {
    const current = MINI_LMS_CHALLENGES[quizIndex % MINI_LMS_CHALLENGES.length]!;
    if (idx === current.ans) {
      gameSfx.playVictory();
      d10GameStore.refillHeartsByStudyChallenge();
      setQuizFeedback("🎉 Chính xác! Đã hồi đầy 5 Tim + thưởng tiến độ Streak học tập!");
      setTimeout(() => {
        setShowQuizModal(false);
        setQuizFeedback("");
        setQuizIndex((q) => (q + 1) % MINI_LMS_CHALLENGES.length);
        resetBoardForCurrentLevel();
      }, 900);
    } else {
      gameSfx.playHit();
      setQuizFeedback("Chưa đúng rồi, thử chọn đáp án khác nhé!");
    }
  };

  const pct = Math.min(100, Math.round((score / targetScore) * 100));
  const currentQuiz = MINI_LMS_CHALLENGES[quizIndex % MINI_LMS_CHALLENGES.length]!;

  const leaderboard = [
    { name: "Minh Anh 9A", score: 2450 },
    { name: "Gia Huy 11A2", score: 1890 },
    { name: profile.playerName, score: Math.max(score, profile.stats.crushBestScore), isMe: true },
    { name: "Bảo Ngọc 8C", score: 1120 },
  ].sort((a, b) => b.score - a.score);

  if (!inBattle) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", border: "2px solid #ec4899", boxShadow: "0 12px 28px rgba(236,72,153,0.3)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/games/crush/backdrop.jpg" alt="D10 Crush" style={{ width: "100%", height: 175, objectFit: "cover", display: "block" }} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(24,10,48,0.2), rgba(24,10,48,0.92))", padding: 12, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ background: "#ec4899", color: "#fff", fontSize: 10, fontWeight: 900, padding: "3px 8px", borderRadius: 999 }}>
                🍬 MÀN {level} · VƯƠNG QUỐC PHA LÊ
              </span>
              <span style={{ background: "rgba(2,6,23,0.75)", color: "#fda4af", fontSize: 11, fontWeight: 800, padding: "3px 8px", borderRadius: 999 }}>
                {"❤️".repeat(profile.hearts)}
              </span>
            </div>
            <div>
              <div style={{ fontSize: 18, fontWeight: 900 }}>D10 CRUSH · GHÉP ĐÁ QUÝ 3D</div>
              <div style={{ fontSize: 11, color: "#f5d0fe" }}>
                Combo sọc nổ hàng/cột · Bom 3×3 · Hết 5 tim làm 1 thử thách LMS hồi đầy ngay!
              </div>
            </div>
          </div>
        </div>
        <button
          onClick={() => {
            setIsFullscreen(true);
            setInBattle(true);
            resetBoardForCurrentLevel();
          }}
          style={{
            border: "none",
            borderRadius: 13,
            padding: "12px 16px",
            background: "linear-gradient(135deg, #ec4899, #8b5cf6)",
            color: "#fff",
            fontWeight: 900,
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          💎 VÀO MÀN {level} (TOÀN MÀN HÌNH)
        </button>
      </div>
    );
  }

  const crushView = (
    <div
      style={
        isFullscreen
          ? {
              position: "fixed",
              inset: 0,
              zIndex: 999999,
              backgroundImage: "linear-gradient(rgba(15, 7, 36, 0.72), rgba(15, 7, 36, 0.85)), url('/games/crush/backdrop.jpg')",
              backgroundSize: "cover",
              backgroundPosition: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "12px 16px 18px",
              overflowY: "auto",
              color: "#fff",
              userSelect: "none",
            }
          : {
              position: "relative",
              borderRadius: 14,
              padding: 10,
              backgroundImage: "linear-gradient(rgba(15, 7, 36, 0.75), rgba(15, 7, 36, 0.9)), url('/games/crush/backdrop.jpg')",
              backgroundSize: "cover",
              display: "flex",
              flexDirection: "column",
              gap: 10,
              color: "#fff",
            }
      }
    >
      {/* Thanh trên */}
      <div style={{ width: "100%", maxWidth: 880, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, background: "rgba(30,15,65,0.82)", border: "1px solid rgba(244,114,182,0.45)", borderRadius: 14, padding: "8px 12px" }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center", fontSize: 12, fontWeight: 800 }}>
          <span>🍬 Màn {level}</span>
          <span style={{ color: movesLeft <= 4 ? "#fb7185" : "#fde047" }}>Lượt: {movesLeft}</span>
          <span>{"❤️".repeat(profile.hearts)}{"🖤".repeat(Math.max(0, profile.maxHearts - profile.hearts))} {regenText && `(${regenText})`}</span>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={() => setIsFullscreen((f) => !f)} style={topBtn("#8b5cf6")}>
            {isFullscreen ? "⤡ Thu nhỏ" : "⤢ Toàn MH"}
          </button>
          <button onClick={() => { setIsFullscreen(false); setInBattle(false); }} style={topBtn("#ef4444")}>
            ✕
          </button>
        </div>
      </div>

      {/* Khu chơi chính (Bàn pha lê + Panel BXH bên phải trên màn rộng) */}
      <div style={{ width: "100%", maxWidth: 880, display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: 18, my: "auto" } as React.CSSProperties}>
        <div style={{ position: "relative", width: "min(90vw, 440px)" }}>
          {/* Thanh mục tiêu */}
          <div style={{ background: "rgba(15, 10, 38, 0.85)", border: "1px solid rgba(250,204,21,0.45)", borderRadius: 12, padding: "7px 12px", marginBottom: 8 }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 800, marginBottom: 4 }}>
              <span>Điểm: {score.toLocaleString("vi-VN")} / {targetScore.toLocaleString("vi-VN")}</span>
              <span style={{ color: "#fde047" }}>{comboBanner || "Vuốt / Chạm 2 viên"}</span>
            </div>
            <div style={{ height: 8, borderRadius: 999, background: "#1e1b4b", overflow: "hidden" }}>
              <div style={{ width: `${pct}%`, height: "100%", background: "linear-gradient(90deg, #ec4899, #f59e0b, #22c55e)", transition: "width 0.2s" }} />
            </div>
          </div>

          <canvas
            ref={canvasRef}
            width={440}
            height={440}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={() => { dragStartRef.current = null; }}
            style={{
              width: "100%",
              height: "auto",
              borderRadius: 18,
              border: "3px solid rgba(250, 204, 21, 0.65)",
              boxShadow: "0 18px 42px rgba(0,0,0,0.55), 0 0 28px rgba(236,72,153,0.35)",
              touchAction: "none",
              display: "block",
              cursor: "pointer",
            }}
          />

          {phase !== "playing" && (
            <div style={{ position: "absolute", inset: 0, borderRadius: 18, background: "rgba(15, 7, 36, 0.9)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, padding: 18, textAlign: "center" }}>
              <div style={{ fontSize: 42 }}>{phase === "won" ? "🎉" : phase === "no_hearts" ? "💔" : "💎"}</div>
              <div style={{ fontSize: 20, fontWeight: 900 }}>
                {phase === "won" ? `QUA MÀN ${level - 1} XUẤT SẮC!` : phase === "no_hearts" ? "ĐÃ HẾT 5 TIM!" : "CHƯA ĐỦ ĐIỂM QUA MÀN"}
              </div>
              {rewardBanner && <div style={{ fontSize: 13, color: "#fde047", fontWeight: 800 }}>{rewardBanner}</div>}
              {phase === "no_hearts" ? (
                <button onClick={() => setShowQuizModal(true)} style={{ border: "none", borderRadius: 12, padding: "11px 18px", background: "linear-gradient(135deg, #22c55e, #0ea5e9)", color: "#fff", fontWeight: 900, cursor: "pointer" }}>
                  ⚡ Làm 1 thử thách LMS hồi đầy 5 Tim
                </button>
              ) : (
                <button onClick={resetBoardForCurrentLevel} style={{ border: "none", borderRadius: 12, padding: "11px 22px", background: "linear-gradient(135deg, #ec4899, #8b5cf6)", color: "#fff", fontWeight: 900, cursor: "pointer" }}>
                  {phase === "won" ? `▶ Chơi Màn ${level}` : "🔄 Chơi lại màn này"}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Cột phụ BXH & Hồi tim */}
        <div style={{ width: 250, display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ background: "rgba(24, 14, 54, 0.85)", border: "1px solid rgba(192,132,252,0.4)", borderRadius: 14, padding: 12 }}>
            <div style={{ fontSize: 12.5, fontWeight: 900, color: "#fde047", marginBottom: 8 }}>
              🏆 Bảng Xếp Hạng Bạn Bè
            </div>
            {leaderboard.map((row, idx) => (
              <div key={row.name} style={{ display: "flex", justifyContent: "space-between", padding: "5px 7px", borderRadius: 8, background: row.isMe ? "rgba(236,72,153,0.28)" : "transparent", fontSize: 12, fontWeight: row.isMe ? 800 : 500 }}>
                <span>#{idx + 1} {row.name}</span>
                <span style={{ color: "#fde047" }}>{row.score.toLocaleString("vi-VN")}</span>
              </div>
            ))}
          </div>

          {profile.hearts < profile.maxHearts && (
            <button onClick={() => setShowQuizModal(true)} style={{ border: "1px solid #34d399", background: "rgba(16,185,129,0.25)", color: "#a7f3d0", borderRadius: 12, padding: "9px 12px", fontSize: 12, fontWeight: 800, cursor: "pointer" }}>
              ⚡ Làm 1 câu LMS hồi đầy 5 Tim
            </button>
          )}

          {showQuizModal && (
            <div style={{ background: "#1e1b4b", border: "2px solid #a855f7", borderRadius: 14, padding: 12, display: "flex", flexDirection: "column", gap: 8 }}>
              <strong style={{ fontSize: 12, color: "#fde047" }}>⚡ Thử thách LMS (Hồi 5 Tim)</strong>
              <div style={{ fontSize: 12, fontWeight: 700 }}>{currentQuiz.q}</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                {currentQuiz.options.map((opt, idx) => (
                  <button key={idx} onClick={() => handleAnswerQuiz(idx)} style={{ border: "1px solid #818cf8", background: "#0f172a", color: "#fff", borderRadius: 8, padding: "6px", fontSize: 11.5, fontWeight: 700, cursor: "pointer" }}>
                    {opt}
                  </button>
                ))}
              </div>
              {quizFeedback && <div style={{ fontSize: 11.5, color: "#6ee7b7", fontWeight: 700 }}>{quizFeedback}</div>}
            </div>
          )}
        </div>
      </div>

      <div style={{ fontSize: 11, color: "#d8b4fe" }}>
        Ghép 4 viên tạo Đá Sọc nổ chữ thập · Ghép 5 viên tạo Bom pha lê nổ 3×3
      </div>
    </div>
  );

  if (isFullscreen && typeof document !== "undefined") {
    return createPortal(crushView, document.body);
  }
  return crushView;
}

const topBtn = (bg: string): React.CSSProperties => ({
  border: "none",
  borderRadius: 8,
  background: bg,
  color: "#fff",
  padding: "5px 10px",
  fontSize: 11,
  fontWeight: 800,
  cursor: "pointer",
});
