"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { d10GameStore } from "./gameStore";
import { gameSfx } from "./soundFx";
import { loadChromaSprite } from "./spriteUtils";

// 0: trống, 1: gạch neon, 2: dung nham, 3: đệm lò xo, 4: xu vàng, 5: checkpoint, 6: cờ đích
const COLS = 20;
const ROWS = 11;
const TILE = 34;

const PRESET_MAPS: { name: string; grid: string[] }[] = [
  {
    name: "Tháp Neon Cơ Bản",
    grid: [
      "....................",
      ".................6..",
      "................111.",
      "...........4........",
      "..........111.......",
      ".....4.........3....",
      "....111..5....11....",
      "........111.........",
      ".111..222222..111...",
      "11111122222211111111",
      "11111122222211111111",
    ],
  },
  {
    name: "Cầu Dung Nham",
    grid: [
      "....................",
      "..................6.",
      "................1111",
      "............4.......",
      "..........11.11.....",
      "......3.............",
      "...4.11.....5.......",
      "..11.......111......",
      ".11..2222222222222..",
      "11112222222222222222",
      "11112222222222222222",
    ],
  },
  {
    name: "Đường Đua Lò Xo",
    grid: [
      "....................",
      "................4.6.",
      "...............11111",
      ".......4............",
      "......111.....3.....",
      ".............11.....",
      "...3.....5..........",
      "..11....111.........",
      ".111222222222222222.",
      "11112222222222222222",
      "11112222222222222222",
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
  if (parts.length !== ROWS || parts.some((p) => p.length !== COLS)) return null;
  return parseGrid(parts);
}

const PALETTE_TOOLS = [
  { id: 1, label: "🧱 Gạch" },
  { id: 2, label: "🌋 Dung nham" },
  { id: 3, label: "🌀 Lò xo" },
  { id: 4, label: "🪙 Xu" },
  { id: 5, label: "🚩 Checkpoint" },
  { id: 6, label: "🏁 Đích" },
  { id: 0, label: "🧹 Xóa" },
];

export default function D10StudioGame() {
  const [started, setStarted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [mode, setMode] = useState<"play" | "edit">("play");
  const [presetIdx, setPresetIdx] = useState(0);
  const [brush, setBrush] = useState(1);
  const [shareCode, setShareCode] = useState("");
  const [statusMsg, setStatusMsg] = useState("Nhảy vượt dung nham & chạm 🏁 Cờ đích!");
  const [cleared, setCleared] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runnerSpriteRef = useRef<HTMLCanvasElement | null>(null);
  const gridRef = useRef<number[][]>(parseGrid(PRESET_MAPS[0]!.grid));
  const collectedRef = useRef<Set<string>>(new Set());
  const keysRef = useRef<Record<string, boolean>>({});
  const touchRef = useRef({ left: false, right: false, jump: false });
  const pRef = useRef({ x: 40, y: 200, vx: 0, vy: 0, onGround: false, facingLeft: false, sx: 40, sy: 200 });

  useEffect(() => {
    let mounted = true;
    void loadChromaSprite("/games/studio/runner.jpg", 220).then((sp) => {
      if (mounted) runnerSpriteRef.current = sp;
    });
    return () => {
      mounted = false;
    };
  }, []);

  const resetRun = useCallback(() => {
    pRef.current = { x: 40, y: 200, vx: 0, vy: 0, onGround: false, facingLeft: false, sx: 40, sy: 200 };
    collectedRef.current.clear();
    setCleared(false);
    setStatusMsg("Vượt chướng ngại vật tới 🏁 Đích!");
  }, []);

  const loadPreset = (idx: number) => {
    const preset = PRESET_MAPS[idx];
    if (!preset) return;
    setPresetIdx(idx);
    gridRef.current = parseGrid(preset.grid);
    resetRun();
  };

  useEffect(() => {
    if (!started) return;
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
  }, [started]);

  useEffect(() => {
    if (!started) return;
    let rafId = 0;
    const isSolid = (c: number, r: number) => {
      if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return true;
      return (gridRef.current[r]?.[c] ?? 0) === 1;
    };

    const loop = (now: number) => {
      const p = pRef.current;
      const grid = gridRef.current;

      if (mode === "play" && !cleared) {
        const left = keysRef.current["a"] || keysRef.current["arrowleft"] || touchRef.current.left;
        const right = keysRef.current["d"] || keysRef.current["arrowright"] || touchRef.current.right;
        const jump = keysRef.current["w"] || keysRef.current["arrowup"] || keysRef.current[" "] || touchRef.current.jump;

        if (left) { p.vx = -4.2; p.facingLeft = true; }
        else if (right) { p.vx = 4.2; p.facingLeft = false; }
        else p.vx *= 0.72;

        if (jump && p.onGround) {
          p.vy = -9.6;
          p.onGround = false;
          gameSfx.playJump();
        }
        p.vy = Math.min(12, p.vy + 0.5);

        const pw = 22;
        const ph = 28;
        const nx = p.x + p.vx;
        if (
          !isSolid(Math.floor(nx / TILE), Math.floor((p.y + 2) / TILE)) &&
          !isSolid(Math.floor(nx / TILE), Math.floor((p.y + ph - 2) / TILE)) &&
          !isSolid(Math.floor((nx + pw) / TILE), Math.floor((p.y + 2) / TILE)) &&
          !isSolid(Math.floor((nx + pw) / TILE), Math.floor((p.y + ph - 2) / TILE))
        ) {
          p.x = nx;
        } else p.vx = 0;

        const ny = p.y + p.vy;
        const cL = Math.floor((p.x + 2) / TILE);
        const cR = Math.floor((p.x + pw - 2) / TILE);
        if (p.vy >= 0) {
          const rb = Math.floor((ny + ph) / TILE);
          if (isSolid(cL, rb) || isSolid(cR, rb)) {
            p.y = rb * TILE - ph - 0.1;
            p.vy = 0;
            p.onGround = true;
          } else {
            p.y = ny;
            p.onGround = false;
          }
        } else {
          const rt = Math.floor(ny / TILE);
          if (isSolid(cL, rt) || isSolid(cR, rt)) {
            p.y = (rt + 1) * TILE + 0.1;
            p.vy = 0;
          } else p.y = ny;
        }

        const cr = Math.floor((p.y + ph / 2) / TILE);
        const cc = Math.floor((p.x + pw / 2) / TILE);
        const cell = grid[cr]?.[cc] ?? 0;

        if (cell === 2 || p.y > ROWS * TILE) {
          gameSfx.playHit();
          p.x = p.sx;
          p.y = p.sy;
          p.vx = 0;
          p.vy = 0;
          setStatusMsg("🌋 Chạm dung nham! Hồi sinh tại Checkpoint.");
        } else if (cell === 3) {
          p.vy = -13.6;
          p.onGround = false;
          gameSfx.playJump();
        } else if (cell === 4) {
          const k = `${cr},${cc}`;
          if (!collectedRef.current.has(k)) {
            collectedRef.current.add(k);
            gameSfx.playCoin();
          }
        } else if (cell === 5) {
          p.sx = cc * TILE + 4;
          p.sy = cr * TILE - 6;
          setStatusMsg("🚩 Đã lưu Checkpoint!");
        } else if (cell === 6) {
          gameSfx.playVictory();
          const rew = d10GameStore.recordStudioClear(collectedRef.current.size);
          setCleared(true);
          setStatusMsg(`🏁 Về đích thành công! +${rew.coins} Xu · +${rew.xp} XP Pass`);
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          const cw = canvas.width;
          const ch = canvas.height;
          // Nền bầu trời Cyber-Obby gradient
          const sky = ctx.createLinearGradient(0, 0, 0, ch);
          sky.addColorStop(0, "#1e1b4b");
          sky.addColorStop(0.55, "#312e81");
          sky.addColorStop(1, "#0f172a");
          ctx.fillStyle = sky;
          ctx.fillRect(0, 0, cw, ch);

          // Ngôi sao nền
          ctx.fillStyle = "rgba(255,255,255,0.45)";
          for (let i = 0; i < 30; i++) {
            ctx.fillRect((i * 173) % cw, (i * 89) % (ch * 0.6), 2, 2);
          }

          for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
              const v = grid[r]?.[c] ?? 0;
              const x = c * TILE;
              const y = r * TILE;
              if (mode === "edit") {
                ctx.strokeStyle = "rgba(148,163,184,0.18)";
                ctx.strokeRect(x, y, TILE, TILE);
              }
              if (v === 1) {
                ctx.fillStyle = "#334155";
                ctx.fillRect(x, y, TILE, TILE);
                ctx.fillStyle = "#38bdf8";
                ctx.fillRect(x, y, TILE, 6);
                ctx.strokeStyle = "rgba(255,255,255,0.12)";
                ctx.strokeRect(x, y, TILE, TILE);
              } else if (v === 2) {
                const wave = Math.sin(now / 180 + c) * 3;
                ctx.fillStyle = "#dc2626";
                ctx.fillRect(x, y + 6, TILE, TILE - 6);
                ctx.fillStyle = "#fb923c";
                ctx.fillRect(x, y + 6 + wave * 0.5, TILE, 6);
              } else if (v === 3) {
                ctx.fillStyle = "#0ea5e9";
                ctx.beginPath();
                ctx.roundRect(x + 3, y + 18, TILE - 6, 14, 5);
                ctx.fill();
                ctx.fillStyle = "#fde047";
                ctx.fillRect(x + 6, y + 16, TILE - 12, 4);
              } else if (v === 4 && !collectedRef.current.has(`${r},${c}`)) {
                const spin = Math.abs(Math.cos(now / 260 + c));
                ctx.fillStyle = "#facc15";
                ctx.beginPath();
                ctx.ellipse(x + TILE / 2, y + TILE / 2, 9 * Math.max(0.25, spin), 9, 0, 0, Math.PI * 2);
                ctx.fill();
              } else if (v === 5) {
                ctx.fillStyle = "#c084fc";
                ctx.fillRect(x + 13, y + 4, 4, TILE - 4);
                ctx.fillRect(x + 17, y + 4, 14, 10);
              } else if (v === 6) {
                ctx.fillStyle = "#22c55e";
                ctx.fillRect(x + 13, y + 2, 4, TILE - 2);
                ctx.fillRect(x + 17, y + 2, 15, 13);
              }
            }
          }

          // Nhân vật Parkour Sprite 2.5D
          const sp = runnerSpriteRef.current;
          if (sp && sp.width > 0) {
            const h = 54;
            const wPx = h * (sp.width / sp.height);
            ctx.save();
            ctx.translate(p.x + 11, p.y + 28);
            if (p.facingLeft) ctx.scale(-1, 1);
            ctx.drawImage(sp, -wPx / 2, -h, wPx, h);
            ctx.restore();
          } else {
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.roundRect(p.x, p.y, 22, 28, 6);
            ctx.fill();
          }
        }
      }
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [started, mode, cleared]);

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

  if (!started) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ borderRadius: 16, padding: 14, background: "linear-gradient(135deg, #4338ca, #0f172a)", border: "2px solid #818cf8" }}>
          <div style={{ fontSize: 17, fontWeight: 900 }}>🧱 D10 STUDIO · OBBY MAKER</div>
          <div style={{ fontSize: 11.5, color: "#c7d2fe", marginTop: 4 }}>
            Nhảy vượt dung nham, đệm lò xo, kéo-thả tự thiết kế Map Obby và chia sẻ mã Map cho bạn bè!
          </div>
        </div>
        <button
          onClick={() => { setIsFullscreen(true); setStarted(true); resetRun(); }}
          style={{ border: "none", borderRadius: 13, padding: "12px 16px", background: "linear-gradient(135deg, #6366f1, #ec4899)", color: "#fff", fontWeight: 900, fontSize: 14, cursor: "pointer" }}
        >
          🧱 VÀO PHÒNG OBBY (TOÀN MÀN HÌNH)
        </button>
      </div>
    );
  }

  const studioView = (
    <div
      style={
        isFullscreen
          ? { position: "fixed", inset: 0, zIndex: 999999, background: "#090d1f", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", padding: 12, color: "#fff", userSelect: "none", overflowY: "auto" }
          : { position: "relative", borderRadius: 14, padding: 10, background: "#090d1f", display: "flex", flexDirection: "column", gap: 8, color: "#fff" }
      }
    >
      {/* Top Controls */}
      <div style={{ width: "100%", maxWidth: 820, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 6 }}>
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
          <button onClick={() => { setMode("play"); resetRun(); }} style={sTab(mode === "play")}>▶ Chơi Obby</button>
          <button onClick={() => setMode("edit")} style={sTab(mode === "edit")}>🛠️ Kéo-thả Tạo Map</button>
          {PRESET_MAPS.map((m, i) => (
            <button key={m.name} onClick={() => loadPreset(i)} style={sTab(presetIdx === i)}>{m.name}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={() => setIsFullscreen((f) => !f)} style={sTab(false)}>{isFullscreen ? "⤡" : "⤢"}</button>
          <button onClick={() => { setIsFullscreen(false); setStarted(false); }} style={{ ...sTab(false), background: "#ef4444" }}>✕</button>
        </div>
      </div>

      <div style={{ fontSize: 12, color: "#fde047", fontWeight: 800 }}>{statusMsg}</div>

      <canvas
        ref={canvasRef}
        width={COLS * TILE}
        height={ROWS * TILE}
        onPointerDown={paintCell}
        onPointerMove={(e) => { if (e.buttons === 1) paintCell(e); }}
        style={{
          width: "min(96vw, 760px)",
          height: "auto",
          borderRadius: 14,
          border: "2px solid #818cf8",
          boxShadow: "0 16px 36px rgba(0,0,0,0.5)",
          touchAction: "none",
          cursor: mode === "edit" ? "cell" : "default",
        }}
      />

      {mode === "edit" ? (
        <div style={{ width: "100%", maxWidth: 760, display: "flex", flexDirection: "column", gap: 7 }}>
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap", justifyContent: "center" }}>
            {PALETTE_TOOLS.map((t) => (
              <button key={t.id} onClick={() => setBrush(t.id)} style={{ ...sTab(brush === t.id), border: brush === t.id ? "2px solid #fde047" : "1px solid rgba(148,163,184,0.3)" }}>
                {t.label}
              </button>
            ))}
            <button
              onClick={() => {
                const code = encodeMap(gridRef.current);
                setShareCode(code);
                if (navigator.clipboard) void navigator.clipboard.writeText(code);
                setStatusMsg("📤 Đã sao chép mã Map để gửi cho bạn bè!");
              }}
              style={sTab(true)}
            >
              📤 Chép mã Map
            </button>
          </div>
          <div style={{ display: "flex", gap: 6 }}>
            <input
              value={shareCode}
              onChange={(e) => setShareCode(e.target.value)}
              placeholder="Dán mã Map từ bạn bè để nạp..."
              style={{ flex: 1, borderRadius: 8, border: "1px solid #475569", background: "#0f172a", color: "#fff", padding: "6px 10px", fontSize: 11.5 }}
            />
            <button
              onClick={() => {
                const parsed = decodeMap(shareCode);
                if (parsed) {
                  gridRef.current = parsed;
                  setMode("play");
                  resetRun();
                  setStatusMsg("✅ Đã nạp Map thành công!");
                } else setStatusMsg("⚠️ Mã Map chưa đúng định dạng.");
              }}
              style={sTab(true)}
            >
              Nạp Map
            </button>
          </div>
        </div>
      ) : (
        <div style={{ width: "100%", maxWidth: 760, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", gap: 8 }}>
            <button onPointerDown={() => (touchRef.current.left = true)} onPointerUp={() => (touchRef.current.left = false)} onPointerLeave={() => (touchRef.current.left = false)} style={ctrlS}>◀</button>
            <button onPointerDown={() => (touchRef.current.right = true)} onPointerUp={() => (touchRef.current.right = false)} onPointerLeave={() => (touchRef.current.right = false)} style={ctrlS}>▶</button>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button onClick={resetRun} style={ctrlS}>🔄</button>
            <button
              onPointerDown={() => (touchRef.current.jump = true)}
              onPointerUp={() => (touchRef.current.jump = false)}
              onPointerLeave={() => (touchRef.current.jump = false)}
              style={{ ...ctrlS, padding: "10px 24px", background: "linear-gradient(135deg, #22c55e, #0ea5e9)" }}
            >
              ⬆ NHẢY
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (isFullscreen && typeof document !== "undefined") {
    return createPortal(studioView, document.body);
  }
  return studioView;
}

const sTab = (active: boolean): React.CSSProperties => ({
  border: "none",
  borderRadius: 9,
  padding: "6px 10px",
  fontSize: 11,
  fontWeight: 800,
  cursor: "pointer",
  background: active ? "linear-gradient(135deg, #6366f1, #ec4899)" : "rgba(30,41,59,0.85)",
  color: "#fff",
});

const ctrlS: React.CSSProperties = {
  border: "1px solid rgba(255,255,255,0.3)",
  background: "rgba(30,41,59,0.9)",
  color: "#fff",
  borderRadius: 11,
  padding: "10px 18px",
  fontSize: 14,
  fontWeight: 900,
  cursor: "pointer",
  touchAction: "none",
};
