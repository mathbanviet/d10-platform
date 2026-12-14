"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { d10GameStore } from "./gameStore";
import { gameSfx } from "./soundFx";

// 0: trống, 1: gạch, 2: dung nham, 3: lò xo, 4: xu, 5: checkpoint, 6: cờ đích
const COLS = 17;
const ROWS = 10;
const TILE = 20;

const PRESET_MAPS: { name: string; grid: string[] }[] = [
  {
    name: "Tháp Nhảy Cơ Bản",
    grid: [
      ".................",
      "..............6..",
      ".............111.",
      ".........4.......",
      "........111......",
      "....4........3...",
      "...111..5...11...",
      ".......111.......",
      ".111..22222..111.",
      "11111122222111111",
    ],
  },
  {
    name: "Cầu Dung Nham",
    grid: [
      ".................",
      "...............6.",
      ".............1111",
      "..........4......",
      "........11.11....",
      ".....3...........",
      "..4.11....5......",
      ".11......111.....",
      "11..222222222222.",
      "11112222222222222",
    ],
  },
  {
    name: "Đường Đua Lò Xo",
    grid: [
      ".................",
      ".............4.6.",
      "............11111",
      "......4..........",
      ".....111....3....",
      "...........11....",
      "..3....5.........",
      ".11...111........",
      "11122222222222222",
      "11122222222222222",
    ],
  },
];

function parseGrid(rows: string[]): number[][] {
  const out: number[][] = [];
  for (let r = 0; r < ROWS; r++) {
    const line = rows[r] ?? "";
    const row: number[] = [];
    for (let c = 0; c < COLS; c++) {
      const ch = line[c] ?? ".";
      row.push(ch === "." ? 0 : Math.min(6, Math.max(0, Number(ch) || 0)));
    }
    out.push(row);
  }
  return out;
}

function encodeMap(grid: number[][]): string {
  return grid.map((row) => row.map((v) => (v === 0 ? "." : String(v))).join("")).join("|");
}

function decodeMap(raw: string): number[][] | null {
  const parts = raw.trim().split("|");
  if (parts.length !== ROWS) return null;
  if (parts.some((p) => p.length !== COLS)) return null;
  return parseGrid(parts);
}

const PALETTE_TOOLS = [
  { id: 1, label: "🧱 Gạch", color: "#64748b" },
  { id: 2, label: "🌋 Dung nham", color: "#ef4444" },
  { id: 3, label: "🌀 Lò xo", color: "#38bdf8" },
  { id: 4, label: "🪙 Xu", color: "#facc15" },
  { id: 5, label: "🚩 Checkpoint", color: "#a855f7" },
  { id: 6, label: "🏁 Đích", color: "#22c55e" },
  { id: 0, label: "🧹 Xóa", color: "#1e293b" },
];

export default function D10StudioGame() {
  const [mode, setMode] = useState<"play" | "edit">("play");
  const [presetIdx, setPresetIdx] = useState(0);
  const [brush, setBrush] = useState(1);
  const [shareCode, setShareCode] = useState("");
  const [statusMsg, setStatusMsg] = useState("Nhảy vượt dung nham & chạm 🏁 Cờ đích!");
  const [cleared, setCleared] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const gridRef = useRef<number[][]>(parseGrid(PRESET_MAPS[0]!.grid));
  const collectedCoinsRef = useRef<Set<string>>(new Set());
  const keysRef = useRef<Record<string, boolean>>({});
  const touchRef = useRef({ left: false, right: false, jump: false });
  const playerRef = useRef({
    x: 24,
    y: 120,
    vx: 0,
    vy: 0,
    onGround: false,
    spawnX: 24,
    spawnY: 120,
  });

  const resetRun = useCallback(() => {
    playerRef.current = {
      x: 24,
      y: 120,
      vx: 0,
      vy: 0,
      onGround: false,
      spawnX: 24,
      spawnY: 120,
    };
    collectedCoinsRef.current.clear();
    setCleared(false);
    setStatusMsg("Đang chạy Obby — vượt qua mọi bẫy tới 🏁 Đích!");
  }, []);

  const loadPreset = (idx: number) => {
    const preset = PRESET_MAPS[idx];
    if (!preset) return;
    setPresetIdx(idx);
    gridRef.current = parseGrid(preset.grid);
    resetRun();
  };

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = true;
    };
    const onUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    const isSolid = (c: number, r: number) => {
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
      const v = gridRef.current[r]?.[c] ?? 0;
      return v === 1;
    };

    const loop = () => {
      const p = playerRef.current;
      const grid = gridRef.current;

      if (mode === "play" && !cleared) {
        const moveLeft = keysRef.current["a"] || keysRef.current["arrowleft"] || touchRef.current.left;
        const moveRight = keysRef.current["d"] || keysRef.current["arrowright"] || touchRef.current.right;
        const jumpKey =
          keysRef.current["w"] ||
          keysRef.current["arrowup"] ||
          keysRef.current[" "] ||
          touchRef.current.jump;

        p.vx = moveLeft ? -2.7 : moveRight ? 2.7 : p.vx * 0.72;
        if (jumpKey && p.onGround) {
          p.vy = -6.1;
          p.onGround = false;
          gameSfx.playJump();
        }
        p.vy = Math.min(8, p.vy + 0.32);

        // Trục X
        const nextX = p.x + p.vx;
        const pw = 13;
        const ph = 15;
        const cLeft = Math.floor(nextX / TILE);
        const cRight = Math.floor((nextX + pw) / TILE);
        const rTop = Math.floor((p.y + 1) / TILE);
        const rBot = Math.floor((p.y + ph - 1) / TILE);

        if (!isSolid(cLeft, rTop) && !isSolid(cLeft, rBot) && !isSolid(cRight, rTop) && !isSolid(cRight, rBot)) {
          p.x = nextX;
        } else {
          p.vx = 0;
        }

        // Trục Y
        const nextY = p.y + p.vy;
        const cL2 = Math.floor((p.x + 1) / TILE);
        const cR2 = Math.floor((p.x + pw - 1) / TILE);
        const rTop2 = Math.floor(nextY / TILE);
        const rBot2 = Math.floor((nextY + ph) / TILE);

        if (p.vy >= 0) {
          if (isSolid(cL2, rBot2) || isSolid(cR2, rBot2)) {
            p.y = rBot2 * TILE - ph - 0.1;
            p.vy = 0;
            p.onGround = true;
          } else {
            p.y = nextY;
            p.onGround = false;
          }
        } else {
          if (isSolid(cL2, rTop2) || isSolid(cR2, rTop2)) {
            p.y = (rTop2 + 1) * TILE + 0.1;
            p.vy = 0;
          } else {
            p.y = nextY;
          }
        }

        // Ô tương tác tại tâm nhân vật
        const cr = Math.floor((p.y + ph / 2) / TILE);
        const cc = Math.floor((p.x + pw / 2) / TILE);
        const cell = grid[cr]?.[cc] ?? 0;

        if (cell === 2 || p.y > ROWS * TILE) {
          gameSfx.playHit();
          p.x = p.spawnX;
          p.y = p.spawnY;
          p.vx = 0;
          p.vy = 0;
          setStatusMsg("🌋 Chạm dung nham! Hồi sinh tại Checkpoint.");
        } else if (cell === 3) {
          p.vy = -8.6;
          p.onGround = false;
          gameSfx.playJump();
        } else if (cell === 4) {
          const key = `${cr},${cc}`;
          if (!collectedCoinsRef.current.has(key)) {
            collectedCoinsRef.current.add(key);
            gameSfx.playCoin();
          }
        } else if (cell === 5) {
          p.spawnX = cc * TILE + 3;
          p.spawnY = cr * TILE - 4;
          setStatusMsg("🚩 Đã lưu Checkpoint!");
        } else if (cell === 6) {
          gameSfx.playVictory();
          const rew = d10GameStore.recordStudioClear(collectedCoinsRef.current.size);
          setCleared(true);
          setStatusMsg(`🏁 Về đích thành công! +${rew.coins} Xu · +${rew.xp} XP Pass`);
        }
      }

      // Render Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#0b132b";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
              const v = grid[r]?.[c] ?? 0;
              const x = c * TILE;
              const y = r * TILE;
              if (mode === "edit") {
                ctx.strokeStyle = "rgba(148,163,184,0.16)";
                ctx.strokeRect(x, y, TILE, TILE);
              }
              if (v === 1) {
                ctx.fillStyle = "#475569";
                ctx.fillRect(x, y, TILE, TILE);
                ctx.fillStyle = "#94a3b8";
                ctx.fillRect(x, y, TILE, 4);
              } else if (v === 2) {
                ctx.fillStyle = "#ef4444";
                ctx.fillRect(x, y + 4, TILE, TILE - 4);
                ctx.fillStyle = "#fb923c";
                ctx.fillRect(x, y + 4, TILE, 3);
              } else if (v === 3) {
                ctx.fillStyle = "#38bdf8";
                ctx.fillRect(x + 2, y + 12, TILE - 4, 8);
              } else if (v === 4 && !collectedCoinsRef.current.has(`${r},${c}`)) {
                ctx.fillStyle = "#facc15";
                ctx.beginPath();
                ctx.arc(x + TILE / 2, y + TILE / 2, 5, 0, Math.PI * 2);
                ctx.fill();
              } else if (v === 5) {
                ctx.fillStyle = "#a855f7";
                ctx.fillRect(x + 8, y + 3, 3, TILE - 3);
                ctx.fillRect(x + 11, y + 3, 7, 6);
              } else if (v === 6) {
                ctx.fillStyle = "#22c55e";
                ctx.fillRect(x + 8, y + 2, 3, TILE - 2);
                ctx.fillRect(x + 11, y + 2, 8, 8);
              }
            }
          }

          // Nhân vật
          const profile = d10GameStore.getProfile();
          const skin = d10GameStore.getCosmeticById(profile.equipped.skin);
          ctx.fillStyle = skin?.color ?? "#38bdf8";
          ctx.beginPath();
          ctx.roundRect(p.x, p.y, 13, 15, 4);
          ctx.fill();
          ctx.fillStyle = "#0f172a";
          ctx.fillRect(p.x + 3, p.y + 4, 2, 2);
          ctx.fillRect(p.x + 8, p.y + 4, 2, 2);
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [mode, cleared]);

  const paintCell = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== "edit") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * (COLS * TILE);
    const y = ((e.clientY - rect.top) / rect.height) * (ROWS * TILE);
    const c = Math.floor(x / TILE);
    const r = Math.floor(y / TILE);
    if (r >= 0 && r < ROWS && c >= 0 && c < COLS && gridRef.current[r]) {
      gridRef.current[r]![c] = brush;
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        <button
          onClick={() => {
            setMode("play");
            resetRun();
          }}
          style={tabStyle(mode === "play")}
        >
          ▶ Chơi Obby
        </button>
        <button
          onClick={() => setMode("edit")}
          style={tabStyle(mode === "edit")}
        >
          🛠️ Kéo-thả Tạo Map
        </button>
        <button
          onClick={() => {
            const code = encodeMap(gridRef.current);
            setShareCode(code);
            if (navigator.clipboard) void navigator.clipboard.writeText(code);
            setStatusMsg("📤 Đã xuất & chép mã Map để gửi bạn bè!");
            gameSfx.playCoin();
          }}
          style={tabStyle(false)}
        >
          📤 Chia sẻ Map
        </button>
      </div>

      {/* Chọn map cộng đồng */}
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
        {PRESET_MAPS.map((m, idx) => (
          <button
            key={m.name}
            onClick={() => loadPreset(idx)}
            style={{
              border: presetIdx === idx ? "1.5px solid #38bdf8" : "1px solid rgba(148,163,184,0.3)",
              background: presetIdx === idx ? "rgba(56,189,248,0.22)" : "rgba(30,41,59,0.7)",
              color: "#fff",
              borderRadius: 999,
              padding: "4px 9px",
              fontSize: 10.5,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            {m.name}
          </button>
        ))}
      </div>

      <div style={{ fontSize: 11.5, color: "#fde047", fontWeight: 700 }}>
        {statusMsg}
      </div>

      <canvas
        ref={canvasRef}
        width={COLS * TILE}
        height={ROWS * TILE}
        onPointerDown={paintCell}
        onPointerMove={(e) => {
          if (e.buttons === 1) paintCell(e);
        }}
        style={{
          width: "100%",
          maxWidth: 360,
          margin: "0 auto",
          borderRadius: 12,
          border: "2px solid rgba(168, 85, 247, 0.45)",
          display: "block",
          touchAction: "none",
          cursor: mode === "edit" ? "cell" : "default",
        }}
      />

      {mode === "edit" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
            {PALETTE_TOOLS.map((t) => (
              <button
                key={t.id}
                onClick={() => setBrush(t.id)}
                style={{
                  border: brush === t.id ? "2px solid #fde047" : "1px solid rgba(148,163,184,0.3)",
                  background: "rgba(30,41,59,0.85)",
                  color: "#fff",
                  borderRadius: 8,
                  padding: "5px 8px",
                  fontSize: 11,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <input
              value={shareCode}
              onChange={(e) => setShareCode(e.target.value)}
              placeholder="Dán mã Map từ bạn bè để nạp..."
              style={{
                flex: 1,
                borderRadius: 8,
                border: "1px solid rgba(148,163,184,0.3)",
                background: "rgba(15,23,42,0.8)",
                color: "#fff",
                padding: "6px 8px",
                fontSize: 11,
              }}
            />
            <button
              onClick={() => {
                const parsed = decodeMap(shareCode);
                if (parsed) {
                  gridRef.current = parsed;
                  setMode("play");
                  resetRun();
                  setStatusMsg("✅ Đã nạp Map từ bạn bè — bắt đầu nhảy!");
                } else {
                  setStatusMsg("⚠️ Mã Map chưa đúng định dạng.");
                }
              }}
              style={tabStyle(true)}
            >
              Nạp Map
            </button>
          </div>
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            background: "rgba(15,23,42,0.7)",
            borderRadius: 12,
            padding: "8px 12px",
          }}
        >
          <div style={{ display: "flex", gap: 8 }}>
            <button
              onPointerDown={() => (touchRef.current.left = true)}
              onPointerUp={() => (touchRef.current.left = false)}
              onPointerLeave={() => (touchRef.current.left = false)}
              style={ctrlBtn}
            >
              ◀
            </button>
            <button
              onPointerDown={() => (touchRef.current.right = true)}
              onPointerUp={() => (touchRef.current.right = false)}
              onPointerLeave={() => (touchRef.current.right = false)}
              style={ctrlBtn}
            >
              ▶
            </button>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <button onClick={resetRun} style={ctrlBtn}>
              🔄
            </button>
            <button
              onPointerDown={() => (touchRef.current.jump = true)}
              onPointerUp={() => (touchRef.current.jump = false)}
              onPointerLeave={() => (touchRef.current.jump = false)}
              style={{
                ...ctrlBtn,
                padding: "8px 18px",
                background: "linear-gradient(135deg, #22c55e, #0ea5e9)",
              }}
            >
              ⬆ NHẢY
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const tabStyle = (active: boolean): React.CSSProperties => ({
  border: "none",
  borderRadius: 9,
  padding: "6px 10px",
  fontSize: 11.5,
  fontWeight: 800,
  cursor: "pointer",
  background: active ? "linear-gradient(135deg, #8b5cf6, #3b82f6)" : "rgba(30,41,59,0.8)",
  color: "#fff",
});

const ctrlBtn: React.CSSProperties = {
  border: "1px solid rgba(148,163,184,0.35)",
  background: "rgba(30,41,59,0.9)",
  color: "#fff",
  borderRadius: 10,
  padding: "8px 14px",
  fontSize: 13,
  fontWeight: 800,
  cursor: "pointer",
  userSelect: "none",
  touchAction: "none",
};
