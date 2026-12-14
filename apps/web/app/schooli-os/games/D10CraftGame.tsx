"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { d10GameStore } from "./gameStore";
import { gameSfx } from "./soundFx";

// 0: không khí, 1: cỏ/đất, 2: đá, 3: gỗ cây, 4: quặng sắt, 5: kim cương, 6: tường đá xây
const COLS = 17;
const ROWS = 11;
const TILE = 20;

interface NightMob {
  id: number;
  x: number;
  y: number;
  hp: number;
}

function generateWorld(): number[][] {
  const g: number[][] = [];
  for (let r = 0; r < ROWS; r++) {
    const row: number[] = [];
    for (let c = 0; c < COLS; c++) {
      if (r < 5) row.push(0);
      else if (r === 5) row.push(1);
      else if (r <= 7) row.push(Math.random() < 0.25 ? 2 : 1);
      else {
        const roll = Math.random();
        row.push(roll < 0.12 ? 5 : roll < 0.35 ? 4 : 2);
      }
    }
    g.push(row);
  }
  // Thêm vài cây gỗ trên mặt đất
  for (const tc of [2, 6, 12, 15]) {
    if (g[4]) g[4]![tc] = 3;
    if (g[3]) g[3]![tc] = 3;
  }
  return g;
}

export default function D10CraftGame() {
  const [profile, setProfile] = useState(() => d10GameStore.getProfile());
  const [tool, setTool] = useState<"mine" | "build_wood" | "build_stone">("mine");
  const [inv, setInv] = useState({ wood: 4, stone: 4, iron: 0, diamond: 0, swordLv: 1 });
  const [hud, setHud] = useState({ hp: 100, isNight: false, nights: 0, mined: 0 });
  const [notice, setNotice] = useState("Chạm vào khối để đào/xây · Chống quái vào ban đêm!");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldRef = useRef<number[][]>(generateWorld());
  const mobsRef = useRef<NightMob[]>([]);
  const keysRef = useRef<Record<string, boolean>>({});
  const touchRef = useRef({ left: false, right: false, jump: false });
  const stateRef = useRef({
    px: 160,
    py: 70,
    vy: 0,
    hp: 100,
    timeSec: 0,
    nights: 0,
    mined: 0,
    swordLv: 1,
    wasNight: false,
  });

  useEffect(() => {
    return d10GameStore.subscribe(() => {
      setProfile({ ...d10GameStore.getProfile() });
    });
  }, []);

  useEffect(() => {
    stateRef.current.swordLv = inv.swordLv;
  }, [inv.swordLv]);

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

  const buildBlueprintHouse = useCallback(() => {
    const owned = d10GameStore.getProfile().ownedCosmetics.includes("unlock-blueprint");
    if (!owned) {
      setNotice("🔒 Mở khóa 'Bản vẽ Biệt Thự D10 Craft' trong tab Kho đồ & Shop (150 Xu)!");
      return;
    }
    const w = worldRef.current;
    const baseC = Math.min(COLS - 5, Math.max(1, Math.floor(stateRef.current.px / TILE) - 2));
    for (let c = baseC; c <= baseC + 4; c++) {
      if (w[2]) w[2]![c] = 6;
    }
    if (w[3]) {
      w[3]![baseC] = 6;
      w[3]![baseC + 4] = 6;
    }
    if (w[4]) {
      w[4]![baseC] = 6;
      w[4]![baseC + 4] = 6;
    }
    gameSfx.playVictory();
    setNotice("🏰 Đã dựng nhanh Biệt Thự Đá trú ẩn theo Blueprint!");
  }, []);

  const attackNearbyMobs = useCallback(() => {
    const st = stateRef.current;
    const dmg = st.swordLv >= 2 ? 42 : 24;
    let hit = false;
    mobsRef.current = mobsRef.current.filter((m) => {
      if (Math.hypot(m.x - st.px, m.y - st.py) < 56) {
        m.hp -= dmg;
        hit = true;
        if (m.hp <= 0) {
          gameSfx.playCoin();
          d10GameStore.addRewards(12, 15);
          return false;
        }
      }
      return true;
    });
    if (hit) {
      gameSfx.playShoot(true);
      setNotice("⚔️ Đã chém trúng quái đêm!");
    }
  }, []);

  useEffect(() => {
    let rafId = 0;
    let last = performance.now();
    let syncAt = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;
      const w = worldRef.current;

      // Chu kỳ Ngày (18s) / Đêm (14s)
      st.timeSec += dt;
      const cycle = st.timeSec % 32;
      const isNight = cycle >= 18;
      if (st.wasNight && !isNight) {
        st.nights += 1;
        mobsRef.current = [];
        const rew = d10GameStore.recordCraftProgress(st.mined, st.nights);
        setNotice(`☀️ Bình minh ngày ${st.nights + 1}! Sống sót qua đêm (+${rew.coins} Xu)`);
        gameSfx.playVictory();
      }
      st.wasNight = isNight;

      // Sinh quái đêm
      if (isNight && mobsRef.current.length < 3 && Math.random() < dt * 0.45) {
        mobsRef.current.push({
          id: Date.now() + Math.random(),
          x: Math.random() < 0.5 ? 12 : COLS * TILE - 22,
          y: 78,
          hp: 45,
        });
      }

      // Di chuyển nhân vật
      const left = keysRef.current["a"] || keysRef.current["arrowleft"] || touchRef.current.left;
      const right = keysRef.current["d"] || keysRef.current["arrowright"] || touchRef.current.right;
      const jump = keysRef.current["w"] || keysRef.current[" "] || touchRef.current.jump;
      if (left) st.px = Math.max(4, st.px - 105 * dt);
      if (right) st.px = Math.min(COLS * TILE - 18, st.px + 105 * dt);

      const footC = Math.min(COLS - 1, Math.max(0, Math.floor((st.px + 7) / TILE)));
      const footR = Math.min(ROWS - 1, Math.max(0, Math.floor((st.py + 16) / TILE)));
      const grounded = (w[footR]?.[footC] ?? 0) !== 0;

      if (jump && grounded) {
        st.vy = -5.4;
        gameSfx.playJump();
      }
      st.vy = Math.min(7, st.vy + 0.28);
      const nextY = st.py + st.vy;
      const nextR = Math.min(ROWS - 1, Math.max(0, Math.floor((nextY + 15) / TILE)));
      if (st.vy >= 0 && (w[nextR]?.[footC] ?? 0) !== 0) {
        st.py = nextR * TILE - 15;
        st.vy = 0;
      } else {
        st.py = Math.max(4, nextY);
      }

      // Quái đêm tiến lại gần
      for (const m of mobsRef.current) {
        const dir = st.px > m.x ? 1 : -1;
        const nextMx = m.x + dir * 42 * dt;
        const mc = Math.min(COLS - 1, Math.max(0, Math.floor((nextMx + 7) / TILE)));
        const mr = Math.min(ROWS - 1, Math.max(0, Math.floor((m.y + 8) / TILE)));
        if ((w[mr]?.[mc] ?? 0) === 0) {
          m.x = nextMx;
        }
        if (Math.hypot(m.x - st.px, m.y - st.py) < 18) {
          st.hp = Math.max(0, st.hp - dt * 16);
          if (st.hp <= 0) {
            st.hp = 100;
            st.px = 160;
            st.py = 60;
            mobsRef.current = [];
            setNotice("💀 Bị quái đánh ngất — đã hồi sinh tại trại!");
            gameSfx.playHit();
          }
        }
      }

      // Vẽ Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = isNight ? "#0f172a" : "#38bdf8";
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Mặt trời / Mặt trăng
          ctx.fillStyle = isNight ? "#e2e8f0" : "#fde047";
          ctx.beginPath();
          ctx.arc(isNight ? 285 : 55, 32, 14, 0, Math.PI * 2);
          ctx.fill();

          for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
              const t = w[r]?.[c] ?? 0;
              if (t === 0) continue;
              const x = c * TILE;
              const y = r * TILE;
              if (t === 1) {
                ctx.fillStyle = "#854d0e";
                ctx.fillRect(x, y, TILE, TILE);
                if (r === 5) {
                  ctx.fillStyle = "#22c55e";
                  ctx.fillRect(x, y, TILE, 5);
                }
              } else if (t === 2) {
                ctx.fillStyle = "#64748b";
                ctx.fillRect(x, y, TILE, TILE);
              } else if (t === 3) {
                ctx.fillStyle = "#92400e";
                ctx.fillRect(x + 4, y, TILE - 8, TILE);
                ctx.fillStyle = "#16a34a";
                ctx.fillRect(x, y - 6, TILE, 10);
              } else if (t === 4) {
                ctx.fillStyle = "#475569";
                ctx.fillRect(x, y, TILE, TILE);
                ctx.fillStyle = "#fb923c";
                ctx.fillRect(x + 5, y + 5, 5, 5);
                ctx.fillRect(x + 11, y + 11, 4, 4);
              } else if (t === 5) {
                ctx.fillStyle = "#334155";
                ctx.fillRect(x, y, TILE, TILE);
                ctx.fillStyle = "#22d3ee";
                ctx.fillRect(x + 6, y + 6, 8, 8);
              } else if (t === 6) {
                ctx.fillStyle = "#cbd5e1";
                ctx.fillRect(x, y, TILE, TILE);
                ctx.strokeStyle = "#475569";
                ctx.strokeRect(x, y, TILE, TILE);
              }
            }
          }

          // Nhân vật
          const p = d10GameStore.getProfile();
          const skin = d10GameStore.getCosmeticById(p.equipped.skin);
          const pet = d10GameStore.getCosmeticById(p.equipped.pet);
          ctx.fillStyle = skin?.color ?? "#38bdf8";
          ctx.fillRect(st.px, st.py, 13, 15);

          // Thú cưng đi theo nếu đã trang bị
          if (pet && pet.id !== "pet-none") {
            ctx.font = "13px sans-serif";
            ctx.fillText(pet.icon, Math.max(2, st.px - 16), st.py + 12);
          }

          // Quái đêm
          for (const m of mobsRef.current) {
            ctx.fillStyle = "#22c55e";
            ctx.beginPath();
            ctx.roundRect(m.x, m.y, 15, 15, 4);
            ctx.fill();
            ctx.fillStyle = "#dc2626";
            ctx.fillRect(m.x + 3, m.y + 4, 3, 3);
            ctx.fillRect(m.x + 9, m.y + 4, 3, 3);
          }
        }
      }

      if (now - syncAt > 200) {
        syncAt = now;
        setHud({
          hp: Math.round(st.hp),
          isNight,
          nights: st.nights,
          mined: st.mined,
        });
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * (COLS * TILE);
    const y = ((e.clientY - rect.top) / rect.height) * (ROWS * TILE);
    const c = Math.floor(x / TILE);
    const r = Math.floor(y / TILE);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;

    const w = worldRef.current;
    const current = w[r]?.[c] ?? 0;

    if (tool === "mine") {
      if (current === 0) return;
      w[r]![c] = 0;
      stateRef.current.mined += 1;
      gameSfx.playPop(1);
      setInv((prev) => ({
        ...prev,
        wood: prev.wood + (current === 3 ? 2 : 0),
        stone: prev.stone + (current === 2 || current === 6 ? 1 : 0),
        iron: prev.iron + (current === 4 ? 1 : 0),
        diamond: prev.diamond + (current === 5 ? 1 : 0),
      }));
      if (stateRef.current.mined % 10 === 0) {
        d10GameStore.recordCraftProgress(10, stateRef.current.nights);
      }
    } else if (tool === "build_wood" && current === 0 && inv.wood > 0) {
      w[r]![c] = 3;
      setInv((prev) => ({ ...prev, wood: prev.wood - 1 }));
      gameSfx.playJump();
    } else if (tool === "build_stone" && current === 0 && inv.stone > 0) {
      w[r]![c] = 6;
      setInv((prev) => ({ ...prev, stone: prev.stone - 1 }));
      gameSfx.playJump();
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          background: "rgba(15,23,42,0.8)",
          borderRadius: 11,
          padding: "7px 10px",
          fontSize: 11,
          fontWeight: 700,
        }}
      >
        <span>❤️ {hud.hp} · {hud.isNight ? "🌙 Ban đêm (Quái!)" : "☀️ Ban ngày"}</span>
        <span>🪵{inv.wood} 🪨{inv.stone} ⚙️{inv.iron} 💎{inv.diamond}</span>
      </div>

      <div style={{ fontSize: 11, color: "#fde047", fontWeight: 700 }}>{notice}</div>

      <canvas
        ref={canvasRef}
        width={COLS * TILE}
        height={ROWS * TILE}
        onClick={handleCanvasClick}
        style={{
          width: "100%",
          maxWidth: 360,
          margin: "0 auto",
          borderRadius: 12,
          border: "2px solid rgba(34, 197, 94, 0.45)",
          display: "block",
          cursor: "pointer",
        }}
      />

      {/* Thanh công cụ & Chế tạo */}
      <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
        <button onClick={() => setTool("mine")} style={toolBtn(tool === "mine")}>
          ⛏️ Đào khối
        </button>
        <button onClick={() => setTool("build_wood")} style={toolBtn(tool === "build_wood")}>
          🪵 Xây Gỗ ({inv.wood})
        </button>
        <button onClick={() => setTool("build_stone")} style={toolBtn(tool === "build_stone")}>
          🧱 Tường Đá ({inv.stone})
        </button>
        <button
          onClick={() => {
            if (inv.iron >= 2 && inv.swordLv < 2) {
              setInv((p) => ({ ...p, iron: p.iron - 2, swordLv: 2 }));
              setNotice("⚔️ Đã chế tạo Kiếm Sắt (sát thương x2)!");
              gameSfx.playVictory();
            } else {
              setNotice(inv.swordLv >= 2 ? "Đã có Kiếm Sắt!" : "Cần 2 Quặng Sắt (⚙️) để rèn Kiếm Sắt.");
            }
          }}
          style={toolBtn(false)}
        >
          ⚒️ Rèn Kiếm Sắt (Lv{inv.swordLv})
        </button>
        <button onClick={buildBlueprintHouse} style={toolBtn(false)}>
          🏰 Xây Blueprint {profile.ownedCosmetics.includes("unlock-blueprint") ? "✓" : "🔒"}
        </button>
      </div>

      {/* Điều khiển di chuyển & Chém quái */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          background: "rgba(15,23,42,0.7)",
          borderRadius: 12,
          padding: "7px 10px",
        }}
      >
        <div style={{ display: "flex", gap: 6 }}>
          <button
            onPointerDown={() => (touchRef.current.left = true)}
            onPointerUp={() => (touchRef.current.left = false)}
            onPointerLeave={() => (touchRef.current.left = false)}
            style={padStyle}
          >
            ◀
          </button>
          <button
            onPointerDown={() => (touchRef.current.right = true)}
            onPointerUp={() => (touchRef.current.right = false)}
            onPointerLeave={() => (touchRef.current.right = false)}
            style={padStyle}
          >
            ▶
          </button>
          <button
            onPointerDown={() => (touchRef.current.jump = true)}
            onPointerUp={() => (touchRef.current.jump = false)}
            onPointerLeave={() => (touchRef.current.jump = false)}
            style={padStyle}
          >
            ⬆
          </button>
        </div>
        <button
          onClick={attackNearbyMobs}
          style={{
            ...padStyle,
            background: "linear-gradient(135deg, #ef4444, #f97316)",
            padding: "7px 14px",
          }}
        >
          ⚔️ Chém Quái
        </button>
      </div>
    </div>
  );
}

const toolBtn = (active: boolean): React.CSSProperties => ({
  border: active ? "1.5px solid #fde047" : "1px solid rgba(148,163,184,0.3)",
  background: active ? "rgba(34,197,94,0.28)" : "rgba(30,41,59,0.8)",
  color: "#fff",
  borderRadius: 8,
  padding: "5px 8px",
  fontSize: 10.5,
  fontWeight: 700,
  cursor: "pointer",
});

const padStyle: React.CSSProperties = {
  border: "1px solid rgba(148,163,184,0.35)",
  background: "rgba(30,41,59,0.9)",
  color: "#fff",
  borderRadius: 9,
  padding: "7px 12px",
  fontSize: 12,
  fontWeight: 800,
  cursor: "pointer",
  userSelect: "none",
};
