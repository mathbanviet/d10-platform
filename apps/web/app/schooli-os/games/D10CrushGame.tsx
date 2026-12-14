"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { d10GameStore, HEART_REGEN_MS } from "./gameStore";
import { gameSfx } from "./soundFx";

const GRID_SIZE = 8;
const GEM_TYPES = 6;

const GEM_PALETTE = [
  { fill: "#ef4444", shine: "#fca5a5", shape: "circle" as const }, // Đỏ
  { fill: "#3b82f6", shine: "#93c5fd", shape: "diamond" as const }, // Xanh dương
  { fill: "#10b981", shine: "#6ee7b7", shape: "hex" as const }, // Lục bảo
  { fill: "#f59e0b", shine: "#fde68a", shape: "star" as const }, // Vàng
  { fill: "#a855f7", shine: "#d8b4fe", shape: "square" as const }, // Tím
  { fill: "#ec4899", shine: "#f9a8d4", shape: "heart" as const }, // Hồng
];

type SpecialKind = "none" | "line" | "bomb";

interface GemCell {
  type: number;
  special: SpecialKind;
  yOffset: number; // px rơi mượt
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

interface FloatingLabel {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

const MINI_LMS_CHALLENGES = [
  {
    q: "Giá trị của sin(30°) + cos(60°) bằng bao nhiêu?",
    options: ["0.5", "1", "√3", "2"],
    ans: 1,
  },
  {
    q: "Công thức hóa học của axit sunfuric là gì?",
    options: ["HCl", "HNO3", "H2SO4", "H3PO4"],
    ans: 2,
  },
  {
    q: "Định luật Ôm cho đoạn mạch chỉ có điện trở R là:",
    options: ["I = U · R", "I = U / R", "U = I / R", "R = I · U"],
    ans: 1,
  },
  {
    q: "Nghiệm của phương trình 2x - 10 = 0 là:",
    options: ["x = 4", "x = 5", "x = -5", "x = 8"],
    ans: 1,
  },
  {
    q: "Trong tiếng Anh, quá khứ phân từ (V3) của 'go' là:",
    options: ["went", "going", "gone", "goes"],
    ans: 2,
  },
];

function createInitialBoard(): GemCell[][] {
  const board: GemCell[][] = [];
  for (let r = 0; r < GRID_SIZE; r++) {
    const row: GemCell[] = [];
    for (let c = 0; c < GRID_SIZE; c++) {
      let type = Math.floor(Math.random() * GEM_TYPES);
      while (
        (c >= 2 &&
          row[c - 1]?.type === type &&
          row[c - 2]?.type === type) ||
        (r >= 2 &&
          board[r - 1]?.[c]?.type === type &&
          board[r - 2]?.[c]?.type === type)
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
  // Ngang
  for (let r = 0; r < GRID_SIZE; r++) {
    let c = 0;
    while (c < GRID_SIZE) {
      const start = board[r]?.[c];
      if (!start) {
        c++;
        continue;
      }
      let end = c + 1;
      while (end < GRID_SIZE && board[r]?.[end]?.type === start.type) {
        end++;
      }
      if (end - c >= 3) {
        const cells: { r: number; c: number }[] = [];
        for (let k = c; k < end; k++) cells.push({ r, c: k });
        groups.push({ cells, type: start.type });
      }
      c = end;
    }
  }
  // Dọc
  for (let c = 0; c < GRID_SIZE; c++) {
    let r = 0;
    while (r < GRID_SIZE) {
      const start = board[r]?.[c];
      if (!start) {
        r++;
        continue;
      }
      let end = r + 1;
      while (end < GRID_SIZE && board[end]?.[c]?.type === start.type) {
        end++;
      }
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
      const dirs: [number, number][] = [
        [0, 1],
        [1, 0],
      ];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (nr >= GRID_SIZE || nc >= GRID_SIZE) continue;
        const a = board[r]?.[c];
        const b = board[nr]?.[nc];
        if (!a || !b || a.type === b.type) continue;
        // Hoán đổi thử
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

  const [score, setScore] = useState(0);
  const [movesLeft, setMovesLeft] = useState(maxMoves);
  const [comboText, setComboText] = useState("");
  const [phase, setPhase] = useState<"playing" | "won" | "lost" | "no_hearts">(
    () => (d10GameStore.getProfile().hearts > 0 ? "playing" : "no_hearts")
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
  const labelsRef = useRef<FloatingLabel[]>([]);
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

  // Đếm ngược hồi tim khi < 5 tim
  useEffect(() => {
    const tick = () => {
      const p = d10GameStore.getProfile();
      setProfile({ ...p });
      if (p.hearts < p.maxHearts && p.lastHeartLostAt) {
        const remainMs = Math.max(
          0,
          HEART_REGEN_MS - ((Date.now() - p.lastHeartLostAt) % HEART_REGEN_MS)
        );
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
    labelsRef.current = [];
    busyRef.current = false;
    matchedCountRef.current = 0;
    scoreRef.current = 0;
    movesRef.current = nextMoves;
    setScore(0);
    setMovesLeft(nextMoves);
    setComboText("");
    setRewardBanner("");
    setPhase("playing");
  }, []);

  const spawnBurst = (r: number, c: number, color: string, count = 8) => {
    const cellPx = 320 / GRID_SIZE;
    const cx = c * cellPx + cellPx / 2;
    const cy = r * cellPx + cellPx / 2;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.6 + Math.random() * 2.8;
      particlesRef.current.push({
        x: cx,
        y: cy,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        color,
        life: 1,
        size: 3 + Math.random() * 3,
      });
    }
  };

  const resolveCascade = useCallback(
    (comboDepth: number) => {
      const board = boardRef.current;
      const groups = findMatches(board);
      if (groups.length === 0) {
        if (!hasPossibleMove(board)) {
          boardRef.current = createInitialBoard();
          setComboText("🔀 Tự động trộn lại bàn!");
        }
        busyRef.current = false;

        // Kiểm tra thắng / thua
        const currentTarget =
          750 + (d10GameStore.getProfile().stats.crushLevel - 1) * 320;
        if (scoreRef.current >= currentTarget && phaseRef.current === "playing") {
          gameSfx.playVictory();
          const bonus = movesRef.current * 40;
          scoreRef.current += bonus;
          setScore(scoreRef.current);
          const reward = d10GameStore.recordCrushResult(
            scoreRef.current,
            true,
            matchedCountRef.current
          );
          setRewardBanner(
            `+${reward.coins} Xu chung · +${reward.xp} XP Season Pass`
          );
          setPhase("won");
        } else if (movesRef.current <= 0 && phaseRef.current === "playing") {
          gameSfx.playHit();
          d10GameStore.consumeHeart();
          const reward = d10GameStore.recordCrushResult(
            scoreRef.current,
            false,
            matchedCountRef.current
          );
          setRewardBanner(
            `Hết lượt (-1 Tim) · +${reward.coins} Xu · +${reward.xp} XP`
          );
          setPhase(
            d10GameStore.getProfile().hearts <= 0 ? "no_hearts" : "lost"
          );
        }
        return;
      }

      const toClear = new Set<string>();
      const spawnSpecials: { r: number; c: number; type: number; special: SpecialKind }[] = [];

      for (const g of groups) {
        if (g.cells.length >= 5) {
          const mid = g.cells[Math.floor(g.cells.length / 2)];
          if (mid) {
            spawnSpecials.push({ r: mid.r, c: mid.c, type: g.type, special: "bomb" });
          }
        } else if (g.cells.length === 4) {
          const mid = g.cells[1];
          if (mid) {
            spawnSpecials.push({ r: mid.r, c: mid.c, type: g.type, special: "line" });
          }
        }
        for (const cell of g.cells) {
          toClear.add(`${cell.r},${cell.c}`);
          const gem = board[cell.r]?.[cell.c];
          if (gem?.special === "line") {
            gameSfx.playBoom();
            for (let k = 0; k < GRID_SIZE; k++) {
              toClear.add(`${cell.r},${k}`);
              toClear.add(`${k},${cell.c}`);
            }
          } else if (gem?.special === "bomb") {
            gameSfx.playBoom();
            for (let dr = -1; dr <= 1; dr++) {
              for (let dc = -1; dc <= 1; dc++) {
                const nr = cell.r + dr;
                const nc = cell.c + dc;
                if (nr >= 0 && nr < GRID_SIZE && nc >= 0 && nc < GRID_SIZE) {
                  toClear.add(`${nr},${nc}`);
                }
              }
            }
          }
        }
      }

      const clearedCount = toClear.size;
      matchedCountRef.current += clearedCount;
      const gained = clearedCount * 35 * comboDepth;
      scoreRef.current += gained;
      setScore(scoreRef.current);
      gameSfx.playPop(comboDepth);

      const cellPx = 320 / GRID_SIZE;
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
        spawnBurst(r, c, pal.fill, 7);
        if (board[r]) {
          board[r]![c] = null as unknown as GemCell;
        }
      });

      const avgX = (sumC / Math.max(1, clearedCount)) * cellPx + cellPx / 2;
      const avgY = (sumR / Math.max(1, clearedCount)) * cellPx + cellPx / 2;
      labelsRef.current.push({
        x: Math.min(280, Math.max(40, avgX)),
        y: Math.max(24, avgY),
        text: comboDepth > 1 ? `COMBO x${comboDepth}! +${gained}` : `+${gained}`,
        color: comboDepth > 1 ? "#fde047" : "#ffffff",
        life: 1,
      });

      setComboText(
        comboDepth >= 3
          ? `🔥 SIÊU COMBO x${comboDepth}!`
          : comboDepth === 2
            ? "✨ COMBO x2!"
            : ""
      );

      // Đặt lại viên đặc biệt vừa tạo
      for (const sp of spawnSpecials) {
        if (board[sp.r]) {
          board[sp.r]![sp.c] = {
            type: sp.type,
            special: sp.special,
            yOffset: 0,
          };
        }
      }

      // Trọng lực rơi xuống + sinh kẹo mới từ trên
      for (let c = 0; c < GRID_SIZE; c++) {
        let writeRow = GRID_SIZE - 1;
        for (let r = GRID_SIZE - 1; r >= 0; r--) {
          const cell = board[r]?.[c];
          if (cell) {
            if (writeRow !== r) {
              board[writeRow]![c] = {
                ...cell,
                yOffset: (r - writeRow) * cellPx,
              };
              board[r]![c] = null as unknown as GemCell;
            }
            writeRow--;
          }
        }
        let dropIdx = 1;
        for (let r = writeRow; r >= 0; r--) {
          board[r]![c] = {
            type: Math.floor(Math.random() * GEM_TYPES),
            special: "none",
            yOffset: -(dropIdx * cellPx),
          };
          dropIdx++;
        }
      }

      setTimeout(() => resolveCascade(comboDepth + 1), 240);
    },
    []
  );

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
        // Không khớp → trả lại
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

  // Vòng lặp vẽ Canvas 60fps
  useEffect(() => {
    let rafId = 0;
    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const size = canvas.width;
          const cellPx = size / GRID_SIZE;
          ctx.clearRect(0, 0, size, size);

          // Nền ô bàn cờ
          for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
              ctx.fillStyle =
                (r + c) % 2 === 0
                  ? "rgba(30, 27, 75, 0.78)"
                  : "rgba(49, 46, 129, 0.52)";
              ctx.fillRect(c * cellPx, r * cellPx, cellPx, cellPx);
            }
          }

          // Vẽ từng viên kẹo/đá quý
          const board = boardRef.current;
          for (let r = 0; r < GRID_SIZE; r++) {
            for (let c = 0; c < GRID_SIZE; c++) {
              const cell = board[r]?.[c];
              if (!cell) continue;
              if (cell.yOffset < 0) {
                cell.yOffset = Math.min(0, cell.yOffset + 9);
              }
              const pal = GEM_PALETTE[cell.type] ?? GEM_PALETTE[0]!;
              const cx = c * cellPx + cellPx / 2;
              const cy = r * cellPx + cellPx / 2 + cell.yOffset;
              const rad = cellPx * 0.36;

              ctx.save();
              ctx.fillStyle = pal.fill;
              ctx.beginPath();
              if (pal.shape === "circle") {
                ctx.arc(cx, cy, rad, 0, Math.PI * 2);
              } else if (pal.shape === "diamond") {
                ctx.moveTo(cx, cy - rad);
                ctx.lineTo(cx + rad, cy);
                ctx.lineTo(cx, cy + rad);
                ctx.lineTo(cx - rad, cy);
                ctx.closePath();
              } else if (pal.shape === "square") {
                ctx.roundRect(cx - rad * 0.85, cy - rad * 0.85, rad * 1.7, rad * 1.7, 6);
              } else if (pal.shape === "hex") {
                for (let k = 0; k < 6; k++) {
                  const a = (Math.PI / 3) * k - Math.PI / 6;
                  const px = cx + Math.cos(a) * rad;
                  const py = cy + Math.sin(a) * rad;
                  if (k === 0) ctx.moveTo(px, py);
                  else ctx.lineTo(px, py);
                }
                ctx.closePath();
              } else if (pal.shape === "star") {
                for (let k = 0; k < 10; k++) {
                  const a = (Math.PI / 5) * k - Math.PI / 2;
                  const rr = k % 2 === 0 ? rad : rad * 0.48;
                  const px = cx + Math.cos(a) * rr;
                  const py = cy + Math.sin(a) * rr;
                  if (k === 0) ctx.moveTo(px, py);
                  else ctx.lineTo(px, py);
                }
                ctx.closePath();
              } else {
                // Heart/candy pill
                ctx.arc(cx - rad * 0.35, cy - rad * 0.15, rad * 0.52, 0, Math.PI * 2);
                ctx.arc(cx + rad * 0.35, cy - rad * 0.15, rad * 0.52, 0, Math.PI * 2);
                ctx.moveTo(cx - rad * 0.82, cy);
                ctx.lineTo(cx, cy + rad * 0.92);
                ctx.lineTo(cx + rad * 0.82, cy);
              }
              ctx.fill();

              // Điểm sáng bóng
              ctx.fillStyle = pal.shine;
              ctx.globalAlpha = 0.55;
              ctx.beginPath();
              ctx.arc(cx - rad * 0.28, cy - rad * 0.28, rad * 0.24, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = 1;

              // Viền đặc biệt (sọc nổ / bom)
              if (cell.special === "line") {
                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(cx - rad, cy);
                ctx.lineTo(cx + rad, cy);
                ctx.moveTo(cx, cy - rad);
                ctx.lineTo(cx, cy + rad);
                ctx.stroke();
              } else if (cell.special === "bomb") {
                ctx.strokeStyle = "#fde047";
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(cx, cy, rad + 2, 0, Math.PI * 2);
                ctx.stroke();
              }
              ctx.restore();
            }
          }

          // Ô đang chọn
          if (selectedRef.current) {
            const { r, c } = selectedRef.current;
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 3;
            ctx.strokeRect(
              c * cellPx + 2,
              r * cellPx + 2,
              cellPx - 4,
              cellPx - 4
            );
          }

          // Hạt nổ
          particlesRef.current = particlesRef.current.filter((p) => p.life > 0);
          for (const p of particlesRef.current) {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.12;
            p.life -= 0.04;
            ctx.globalAlpha = Math.max(0, p.life);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;

          // Chữ điểm bay lên
          labelsRef.current = labelsRef.current.filter((l) => l.life > 0);
          for (const l of labelsRef.current) {
            l.y -= 0.9;
            l.life -= 0.025;
            ctx.globalAlpha = Math.max(0, l.life);
            ctx.font = "bold 13px sans-serif";
            ctx.textAlign = "center";
            ctx.fillStyle = l.color;
            ctx.fillText(l.text, l.x, l.y);
          }
          ctx.globalAlpha = 1;
        }
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const getCellFromPointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const cellPx = canvas.width / GRID_SIZE;
    const c = Math.floor(x / cellPx);
    const r = Math.floor(y / cellPx);
    if (r < 0 || r >= GRID_SIZE || c < 0 || c >= GRID_SIZE) return null;
    return { r, c, x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phase !== "playing" || busyRef.current) return;
    const pos = getCellFromPointer(e.clientX, e.clientY);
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
    const pos = getCellFromPointer(e.clientX, e.clientY);
    if (!pos) return;
    const dx = pos.x - start.x;
    const dy = pos.y - start.y;
    if (Math.hypot(dx, dy) >= 16) {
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
      setQuizFeedback("🎉 Chính xác! Đã hồi đầy 5 Tim + cộng tiến độ Streak học tập!");
      setTimeout(() => {
        setShowQuizModal(false);
        setQuizFeedback("");
        setQuizIndex((q) => (q + 1) % MINI_LMS_CHALLENGES.length);
        resetBoardForCurrentLevel();
      }, 900);
    } else {
      gameSfx.playHit();
      setQuizFeedback("Chưa đúng rồi, thử lại nhé!");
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

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {/* HUD trên */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 6,
          background: "rgba(30, 27, 75, 0.72)",
          border: "1px solid rgba(167, 139, 250, 0.3)",
          borderRadius: 14,
          padding: "8px 10px",
          fontSize: 11.5,
        }}
      >
        <div>
          <div style={{ color: "#a5b4fc", fontSize: 10 }}>Màn chơi</div>
          <div style={{ fontWeight: 900, fontSize: 15 }}>Màn {level}</div>
        </div>
        <div style={{ textAlign: "center" }}>
          <div style={{ color: "#fde68a", fontSize: 10 }}>Lượt còn lại</div>
          <div
            style={{
              fontWeight: 900,
              fontSize: 17,
              color: movesLeft <= 4 ? "#fb7185" : "#fff",
            }}
          >
            {movesLeft}
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ color: "#fda4af", fontSize: 10 }}>
            Tim ({profile.hearts}/{profile.maxHearts}) {regenText ? `· ${regenText}` : ""}
          </div>
          <div style={{ fontSize: 13, letterSpacing: 1 }}>
            {"❤️".repeat(profile.hearts)}
            {"🖤".repeat(Math.max(0, profile.maxHearts - profile.hearts))}
          </div>
        </div>
      </div>

      {/* Thanh điểm mục tiêu */}
      <div
        style={{
          background: "rgba(15, 23, 42, 0.75)",
          border: "1px solid rgba(148, 163, 184, 0.25)",
          borderRadius: 12,
          padding: "7px 10px",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: 11.5,
            fontWeight: 700,
            marginBottom: 4,
          }}
        >
          <span>Điểm: {score.toLocaleString("vi-VN")} / {targetScore.toLocaleString("vi-VN")}</span>
          <span style={{ color: "#fde047" }}>{comboText || "Vuốt hoặc chạm 2 viên cạnh nhau"}</span>
        </div>
        <div style={{ height: 7, borderRadius: 999, background: "#1e293b", overflow: "hidden" }}>
          <div
            style={{
              width: `${pct}%`,
              height: "100%",
              background: "linear-gradient(90deg, #ec4899, #f59e0b, #22c55e)",
              transition: "width 0.2s ease",
            }}
          />
        </div>
      </div>

      {/* Bàn chơi Canvas */}
      <div style={{ position: "relative", width: "100%", maxWidth: 336, margin: "0 auto" }}>
        <canvas
          ref={canvasRef}
          width={320}
          height={320}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={() => {
            dragStartRef.current = null;
          }}
          style={{
            width: "100%",
            height: "auto",
            borderRadius: 16,
            border: "2px solid rgba(236, 72, 153, 0.45)",
            boxShadow: "0 12px 28px rgba(0, 0, 0, 0.4)",
            touchAction: "none",
            display: "block",
            cursor: "pointer",
          }}
        />

        {phase !== "playing" && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: 16,
              background: "rgba(15, 23, 42, 0.88)",
              backdropFilter: "blur(6px)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 10,
              padding: 16,
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: 34 }}>
              {phase === "won" ? "🎉" : phase === "no_hearts" ? "💔" : "🍬"}
            </div>
            <div style={{ fontSize: 17, fontWeight: 900 }}>
              {phase === "won"
                ? `Qua Màn ${level - 1} xuất sắc!`
                : phase === "no_hearts"
                  ? "Đã hết 5 Tim!"
                  : "Chưa đủ điểm qua màn"}
            </div>
            {rewardBanner && (
              <div style={{ fontSize: 12, color: "#fde047", fontWeight: 700 }}>
                {rewardBanner}
              </div>
            )}
            {phase === "no_hearts" ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 8, width: "100%" }}>
                <div style={{ fontSize: 11.5, color: "#cbd5e1" }}>
                  Chờ hồi 1 tim sau <strong>{regenText || "03:00"}</strong> hoặc làm nhanh 1 câu thử thách LMS để hồi đầy 5 tim ngay!
                </div>
                <button
                  onClick={() => setShowQuizModal(true)}
                  style={{
                    border: "none",
                    borderRadius: 12,
                    padding: "10px 14px",
                    background: "linear-gradient(135deg, #22c55e, #0ea5e9)",
                    color: "#fff",
                    fontWeight: 800,
                    fontSize: 12.5,
                    cursor: "pointer",
                  }}
                >
                  ⚡ Làm 1 thử thách LMS hồi đầy 5 Tim
                </button>
              </div>
            ) : (
              <button
                onClick={resetBoardForCurrentLevel}
                style={{
                  border: "none",
                  borderRadius: 12,
                  padding: "10px 18px",
                  background: "linear-gradient(135deg, #ec4899, #8b5cf6)",
                  color: "#fff",
                  fontWeight: 800,
                  fontSize: 13,
                  cursor: "pointer",
                }}
              >
                {phase === "won" ? `▶ Chơi Màn ${level}` : "🔄 Chơi lại màn này"}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Nút hồi tim tự nguyện khi < 5 tim */}
      {profile.hearts < profile.maxHearts && phase === "playing" && (
        <button
          onClick={() => setShowQuizModal(true)}
          style={{
            border: "1px solid rgba(52, 211, 153, 0.45)",
            background: "rgba(16, 185, 129, 0.14)",
            color: "#6ee7b7",
            borderRadius: 10,
            padding: "6px 10px",
            fontSize: 11.5,
            fontWeight: 700,
            cursor: "pointer",
          }}
        >
          ⚡ Thiếu tim? Làm 1 câu thử thách LMS hồi đầy 5 Tim (không bắt buộc)
        </button>
      )}

      {/* Modal thử thách LMS hồi tim */}
      {showQuizModal && (
        <div
          style={{
            background: "#1e1b4b",
            border: "1px solid #818cf8",
            borderRadius: 14,
            padding: 12,
            display: "flex",
            flexDirection: "column",
            gap: 8,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 12.5, color: "#fde047" }}>
              ⚡ Thử thách nhanh LMS (Hồi đầy 5 Tim)
            </strong>
            <button
              onClick={() => {
                setShowQuizModal(false);
                setQuizFeedback("");
              }}
              style={{
                border: "none",
                background: "transparent",
                color: "#cbd5e1",
                cursor: "pointer",
                fontWeight: 800,
              }}
            >
              ✕
            </button>
          </div>
          <div style={{ fontSize: 12.5, fontWeight: 700 }}>{currentQuiz.q}</div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
            {currentQuiz.options.map((opt, idx) => (
              <button
                key={idx}
                onClick={() => handleAnswerQuiz(idx)}
                style={{
                  border: "1px solid rgba(165, 180, 252, 0.4)",
                  background: "rgba(30, 41, 59, 0.9)",
                  color: "#fff",
                  borderRadius: 9,
                  padding: "7px 8px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {opt}
              </button>
            ))}
          </div>
          {quizFeedback && (
            <div style={{ fontSize: 11.5, color: "#6ee7b7", fontWeight: 700 }}>
              {quizFeedback}
            </div>
          )}
        </div>
      )}

      {/* Bảng xếp hạng bạn bè */}
      <div
        style={{
          background: "rgba(15, 23, 42, 0.65)",
          border: "1px solid rgba(148, 163, 184, 0.2)",
          borderRadius: 12,
          padding: 9,
        }}
      >
        <div style={{ fontSize: 11.5, fontWeight: 800, marginBottom: 6, color: "#c4b5fd" }}>
          🏆 Bảng xếp hạng D10 Crush cùng bạn bè
        </div>
        {leaderboard.map((row, idx) => (
          <div
            key={row.name}
            style={{
              display: "flex",
              justifyContent: "space-between",
              fontSize: 11.5,
              padding: "3px 6px",
              borderRadius: 7,
              background: row.isMe ? "rgba(139, 92, 246, 0.25)" : "transparent",
              fontWeight: row.isMe ? 800 : 500,
            }}
          >
            <span>
              #{idx + 1} {row.name}
            </span>
            <span style={{ color: "#fde047" }}>{row.score.toLocaleString("vi-VN")} đ</span>
          </div>
        ))}
      </div>
    </div>
  );
}
