"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { d10GameStore } from "./gameStore";
import { gameSfx } from "./soundFx";
import { loadChromaSprite } from "./spriteUtils";

// 0: không khí, 1: đất/cỏ, 2: đá, 3: gỗ, 4: quặng sắt, 5: kim cương, 6: tường lâu đài
const COLS = 28;
const ROWS = 14;
const TILE = 34;

interface NightMob {
  id: number;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
}

interface Debris {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  life: number;
}

function generateWorld(): number[][] {
  const g: number[][] = [];
  for (let r = 0; r < ROWS; r++) {
    const row: number[] = [];
    for (let c = 0; c < COLS; c++) {
      const surface = 6 + Math.round(Math.sin(c * 0.45) * 1);
      if (r < surface) row.push(0);
      else if (r === surface) row.push(1);
      else if (r <= surface + 2) row.push(Math.random() < 0.25 ? 2 : 1);
      else {
        const roll = Math.random();
        row.push(roll < 0.1 ? 5 : roll < 0.34 ? 4 : 2);
      }
    }
    g.push(row);
  }
  for (const tc of [3, 8, 15, 21, 25]) {
    const surf = 6 + Math.round(Math.sin(tc * 0.45) * 1);
    if (g[surf - 1]) g[surf - 1]![tc] = 3;
    if (g[surf - 2]) g[surf - 2]![tc] = 3;
    if (g[surf - 3]) g[surf - 3]![tc] = 3;
  }
  return g;
}

export default function D10CraftGame() {
  const [profile, setProfile] = useState(() => d10GameStore.getProfile());
  const [started, setStarted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [tool, setTool] = useState<"mine" | "build_wood" | "build_stone">("mine");
  const [inv, setInv] = useState({ wood: 6, stone: 6, iron: 0, diamond: 0, swordLv: 1 });
  const [hud, setHud] = useState({ hp: 100, isNight: false, nights: 0, mined: 0 });
  const [notice, setNotice] = useState("Chạm khối để đào/xây · Chế tạo Kiếm Sắt & chống Quái Bóng Đêm!");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spritesRef = useRef<{ hero: HTMLCanvasElement | null; monster: HTMLCanvasElement | null }>({
    hero: null,
    monster: null,
  });
  const worldRef = useRef<number[][]>(generateWorld());
  const mobsRef = useRef<NightMob[]>([]);
  const debrisRef = useRef<Debris[]>([]);
  const keysRef = useRef<Record<string, boolean>>({});
  const touchRef = useRef({ left: false, right: false, jump: false });
  const stRef = useRef({
    px: 260,
    py: 120,
    vy: 0,
    facingLeft: false,
    swingTimer: 0,
    hp: 100,
    timeSec: 0,
    nights: 0,
    mined: 0,
    swordLv: 1,
    wasNight: false,
    camX: 0,
  });

  useEffect(() => {
    let mounted = true;
    void Promise.all([
      loadChromaSprite("/games/craft/hero.jpg", 220),
      loadChromaSprite("/games/craft/monster.jpg", 220),
    ]).then(([hero, monster]) => {
      if (mounted) spritesRef.current = { hero, monster };
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    return d10GameStore.subscribe(() => setProfile({ ...d10GameStore.getProfile() }));
  }, []);

  useEffect(() => {
    stRef.current.swordLv = inv.swordLv;
  }, [inv.swordLv]);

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

  const buildBlueprintHouse = useCallback(() => {
    const owned = d10GameStore.getProfile().ownedCosmetics.includes("unlock-blueprint");
    if (!owned) {
      setNotice("🔒 Mở khóa 'Bản vẽ Biệt Thự D10 Craft' ở tab Kho đồ (150 Xu)!");
      return;
    }
    const w = worldRef.current;
    const bc = Math.min(COLS - 6, Math.max(1, Math.floor(stRef.current.px / TILE) - 2));
    for (let c = bc; c <= bc + 4; c++) {
      if (w[2]) w[2]![c] = 6;
    }
    for (const r of [3, 4, 5]) {
      if (w[r]) {
        w[r]![bc] = 6;
        w[r]![bc + 4] = 6;
      }
    }
    gameSfx.playVictory();
    setNotice("🏰 Đã dựng nhanh Lâu Đài Đá trú ẩn từ Blueprint!");
  }, []);

  const attackNearbyMobs = useCallback(() => {
    const st = stRef.current;
    st.swingTimer = 0.25;
    const dmg = st.swordLv >= 2 ? 50 : 28;
    let hit = false;
    mobsRef.current = mobsRef.current.filter((m) => {
      if (Math.hypot(m.x - st.px, m.y - st.py) < 95) {
        m.hp -= dmg;
        hit = true;
        for (let k = 0; k < 8; k++) {
          debrisRef.current.push({
            x: m.x,
            y: m.y - 24,
            vx: (Math.random() - 0.5) * 180,
            vy: -60 - Math.random() * 100,
            color: "#c084fc",
            life: 1,
          });
        }
        if (m.hp <= 0) {
          gameSfx.playCoin();
          d10GameStore.addRewards(18, 20);
          return false;
        }
      }
      return true;
    });
    if (hit) {
      gameSfx.playShoot(true);
      setNotice("⚔️ Đã chém trúng Quái Bóng Đêm!");
    }
  }, []);

  useEffect(() => {
    if (!started) return;
    let rafId = 0;
    let last = performance.now();
    let syncAt = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stRef.current;
      const w = worldRef.current;
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const cw = Math.max(320, Math.round(rect.width));
      const ch = Math.max(240, Math.round(rect.height));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }

      st.timeSec += dt;
      st.swingTimer = Math.max(0, st.swingTimer - dt);
      const cycle = st.timeSec % 34;
      const isSunset = cycle >= 15 && cycle < 19;
      const isNight = cycle >= 19;
      if (st.wasNight && !isNight) {
        st.nights += 1;
        mobsRef.current = [];
        const rew = d10GameStore.recordCraftProgress(st.mined, st.nights);
        setNotice(`☀️ Bình minh ngày ${st.nights + 1}! Sống sót qua đêm (+${rew.coins} Xu)`);
        gameSfx.playVictory();
      }
      st.wasNight = isNight;

      if (isNight && mobsRef.current.length < 3 && Math.random() < dt * 0.45) {
        const spawnX = Math.random() < 0.5 ? Math.max(40, st.px - 320) : Math.min(COLS * TILE - 40, st.px + 320);
        mobsRef.current.push({ id: Date.now() + Math.random(), x: spawnX, y: 150, hp: 70, maxHp: 70 });
      }

      const left = keysRef.current["a"] || keysRef.current["arrowleft"] || touchRef.current.left;
      const right = keysRef.current["d"] || keysRef.current["arrowright"] || touchRef.current.right;
      const jump = keysRef.current["w"] || keysRef.current[" "] || touchRef.current.jump;
      if (left) {
        st.px = Math.max(24, st.px - 175 * dt);
        st.facingLeft = true;
      }
      if (right) {
        st.px = Math.min(COLS * TILE - 24, st.px + 175 * dt);
        st.facingLeft = false;
      }

      const footC = Math.min(COLS - 1, Math.max(0, Math.floor(st.px / TILE)));
      const footR = Math.min(ROWS - 1, Math.max(0, Math.floor((st.py + 4) / TILE)));
      const grounded = (w[footR]?.[footC] ?? 0) !== 0;

      if (jump && grounded) {
        st.vy = -340;
        gameSfx.playJump();
      }
      st.vy = Math.min(520, st.vy + 900 * dt);
      const nextY = st.py + st.vy * dt;
      const nextR = Math.min(ROWS - 1, Math.max(0, Math.floor((nextY + 2) / TILE)));
      if (st.vy >= 0 && (w[nextR]?.[footC] ?? 0) !== 0) {
        st.py = nextR * TILE - 2;
        st.vy = 0;
      } else {
        st.py = Math.max(20, nextY);
      }

      for (const m of mobsRef.current) {
        const dir = st.px > m.x ? 1 : -1;
        const nmx = m.x + dir * 75 * dt;
        const mc = Math.min(COLS - 1, Math.max(0, Math.floor(nmx / TILE)));
        const mr = Math.min(ROWS - 1, Math.max(0, Math.floor((m.y - 10) / TILE)));
        if ((w[mr]?.[mc] ?? 0) === 0) m.x = nmx;
        // Rơi xuống mặt đất
        const gr = Math.min(ROWS - 1, Math.max(0, Math.floor((m.y + 4) / TILE)));
        if ((w[gr]?.[mc] ?? 0) === 0) m.y += 140 * dt;
        if (Math.hypot(m.x - st.px, m.y - st.py) < 34) {
          st.hp = Math.max(0, st.hp - dt * 16);
          if (st.hp <= 0) {
            st.hp = 100;
            st.px = 260;
            st.py = 120;
            mobsRef.current = [];
            setNotice("💀 Bị Quái Bóng Đêm đánh ngất — đã hồi sinh!");
            gameSfx.playHit();
          }
        }
      }

      const desiredCamX = Math.min(Math.max(0, COLS * TILE - cw), Math.max(0, st.px - cw / 2));
      st.camX += (desiredCamX - st.camX) * Math.min(1, dt * 8);

      const ctx = canvas.getContext("2d");
      if (ctx) {
        // Bầu trời Ngày / Hoàng hôn / Đêm sao
        const sky = ctx.createLinearGradient(0, 0, 0, ch);
        if (isNight) {
          sky.addColorStop(0, "#05091a");
          sky.addColorStop(1, "#1e1b4b");
        } else if (isSunset) {
          sky.addColorStop(0, "#4c1d95");
          sky.addColorStop(0.55, "#ea580c");
          sky.addColorStop(1, "#fde047");
        } else {
          sky.addColorStop(0, "#0284c7");
          sky.addColorStop(0.65, "#38bdf8");
          sky.addColorStop(1, "#bae6fd");
        }
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, cw, ch);

        // Mặt trời / Mặt trăng & Sao đêm
        if (isNight) {
          ctx.fillStyle = "rgba(255,255,255,0.75)";
          for (let i = 0; i < 28; i++) {
            const sx = (i * 137) % cw;
            const sy = (i * 73) % (ch * 0.45);
            ctx.fillRect(sx, sy, 2, 2);
          }
        }
        ctx.fillStyle = isNight ? "#e2e8f0" : "#fef08a";
        ctx.beginPath();
        ctx.arc(isNight ? cw * 0.8 : cw * 0.22, 68, 24, 0, Math.PI * 2);
        ctx.fill();

        const worldOffsetY = Math.max(0, ch - ROWS * TILE);
        ctx.save();
        ctx.translate(-st.camX, worldOffsetY);

        // Vẽ khối địa hình có vân & viền 2.5D
        for (let r = 0; r < ROWS; r++) {
          for (let c = 0; c < COLS; c++) {
            const t = w[r]?.[c] ?? 0;
            if (t === 0) continue;
            const x = c * TILE;
            const y = r * TILE;
            if (t === 1) {
              ctx.fillStyle = "#784421";
              ctx.fillRect(x, y, TILE, TILE);
              ctx.fillStyle = "#5c3317";
              ctx.fillRect(x + 4, y + 14, 8, 6);
              if (r === 0 || (w[r - 1]?.[c] ?? 0) === 0) {
                ctx.fillStyle = "#22c55e";
                ctx.fillRect(x, y, TILE, 9);
                ctx.fillStyle = "#4ade80";
                ctx.fillRect(x, y, TILE, 3);
              }
            } else if (t === 2) {
              ctx.fillStyle = "#64748b";
              ctx.fillRect(x, y, TILE, TILE);
              ctx.fillStyle = "#475569";
              ctx.fillRect(x + 3, y + 4, 14, 10);
              ctx.fillRect(x + 18, y + 18, 12, 10);
            } else if (t === 3) {
              ctx.fillStyle = "#92400e";
              ctx.fillRect(x + 6, y, TILE - 12, TILE);
              ctx.fillStyle = "#15803d";
              ctx.beginPath();
              ctx.arc(x + TILE / 2, y + 2, 18, 0, Math.PI * 2);
              ctx.fill();
            } else if (t === 4) {
              ctx.fillStyle = "#475569";
              ctx.fillRect(x, y, TILE, TILE);
              ctx.fillStyle = "#fb923c";
              ctx.fillRect(x + 6, y + 8, 8, 8);
              ctx.fillRect(x + 19, y + 18, 7, 7);
            } else if (t === 5) {
              ctx.fillStyle = "#334155";
              ctx.fillRect(x, y, TILE, TILE);
              ctx.fillStyle = "#22d3ee";
              ctx.beginPath();
              ctx.moveTo(x + 17, y + 5);
              ctx.lineTo(x + 28, y + 17);
              ctx.lineTo(x + 17, y + 29);
              ctx.lineTo(x + 6, y + 17);
              ctx.closePath();
              ctx.fill();
            } else if (t === 6) {
              ctx.fillStyle = "#cbd5e1";
              ctx.fillRect(x, y, TILE, TILE);
              ctx.strokeStyle = "#475569";
              ctx.lineWidth = 2;
              ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
            }
            ctx.strokeStyle = "rgba(0,0,0,0.22)";
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, TILE, TILE);
          }
        }

        // Ánh đuốc ấm quanh nhân vật vào ban đêm
        if (isNight) {
          const torch = ctx.createRadialGradient(st.px, st.py - 30, 12, st.px, st.py - 30, 145);
          torch.addColorStop(0, "rgba(251, 191, 36, 0.34)");
          torch.addColorStop(1, "transparent");
          ctx.fillStyle = torch;
          ctx.beginPath();
          ctx.arc(st.px, st.py - 30, 145, 0, Math.PI * 2);
          ctx.fill();
        }

        // Sprite Thám hiểm viên + Pet
        const sp = spritesRef.current;
        if (sp.hero && sp.hero.width > 0) {
          const h = 68;
          const wPx = h * (sp.hero.width / sp.hero.height);
          ctx.save();
          ctx.translate(st.px, st.py + 2);
          if (st.facingLeft) ctx.scale(-1, 1);
          if (st.swingTimer > 0) ctx.rotate(0.2);
          ctx.drawImage(sp.hero, -wPx / 2, -h, wPx, h);
          ctx.restore();
        }

        const pet = d10GameStore.getCosmeticById(d10GameStore.getProfile().equipped.pet);
        if (pet && pet.id !== "pet-none") {
          ctx.font = "22px sans-serif";
          ctx.fillText(pet.icon, st.px + (st.facingLeft ? 28 : -44), st.py - 8);
        }

        // Sprite Quái Bóng Đêm
        for (const m of mobsRef.current) {
          if (sp.monster && sp.monster.width > 0) {
            const h = 64;
            const wPx = h * (sp.monster.width / sp.monster.height);
            ctx.drawImage(sp.monster, m.x - wPx / 2, m.y - h + 4, wPx, h);
          }
          ctx.fillStyle = "rgba(0,0,0,0.7)";
          ctx.fillRect(m.x - 22, m.y - 70, 44, 6);
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(m.x - 21, m.y - 69, 42 * Math.max(0, m.hp / m.maxHp), 4);
        }

        // Mảnh vụn đào khối
        debrisRef.current = debrisRef.current.filter((d) => d.life > 0);
        for (const d of debrisRef.current) {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.vy += 320 * dt;
          d.life -= dt * 2;
          ctx.globalAlpha = Math.max(0, d.life);
          ctx.fillStyle = d.color;
          ctx.fillRect(d.x, d.y, 5, 5);
        }
        ctx.globalAlpha = 1;
        ctx.restore();
      }

      if (now - syncAt > 180) {
        syncAt = now;
        setHud({ hp: Math.round(st.hp), isNight, nights: st.nights, mined: st.mined });
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [started]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const worldOffsetY = Math.max(0, canvas.height - ROWS * TILE);
    const wx = e.clientX - rect.left + stRef.current.camX;
    const wy = e.clientY - rect.top - worldOffsetY;
    const c = Math.floor(wx / TILE);
    const r = Math.floor(wy / TILE);
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return;

    const w = worldRef.current;
    const current = w[r]?.[c] ?? 0;
    stRef.current.swingTimer = 0.2;

    if (tool === "mine" && current !== 0) {
      w[r]![c] = 0;
      stRef.current.mined += 1;
      gameSfx.playPop(1);
      for (let k = 0; k < 6; k++) {
        debrisRef.current.push({
          x: c * TILE + TILE / 2,
          y: r * TILE + TILE / 2,
          vx: (Math.random() - 0.5) * 160,
          vy: -50 - Math.random() * 90,
          color: current === 5 ? "#22d3ee" : current === 4 ? "#fb923c" : "#a8a29e",
          life: 1,
        });
      }
      setInv((prev) => ({
        ...prev,
        wood: prev.wood + (current === 3 ? 2 : 0),
        stone: prev.stone + (current === 2 || current === 6 ? 1 : 0),
        iron: prev.iron + (current === 4 ? 1 : 0),
        diamond: prev.diamond + (current === 5 ? 1 : 0),
      }));
      if (stRef.current.mined % 10 === 0) {
        d10GameStore.recordCraftProgress(10, stRef.current.nights);
      }
    } else if (tool === "build_wood" && current === 0 && inv.wood > 0) {
      w[r]![c] = 3;
      setInv((p) => ({ ...p, wood: p.wood - 1 }));
      gameSfx.playJump();
    } else if (tool === "build_stone" && current === 0 && inv.stone > 0) {
      w[r]![c] = 6;
      setInv((p) => ({ ...p, stone: p.stone - 1 }));
      gameSfx.playJump();
    }
  };

  if (!started) {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ borderRadius: 16, padding: 14, background: "linear-gradient(135deg, #065f46, #0f172a)", border: "2px solid #22c55e" }}>
          <div style={{ fontSize: 17, fontWeight: 900 }}>⛏️ D10 CRAFT · SINH TỒN 2.5D</div>
          <div style={{ fontSize: 11.5, color: "#bbf7d0", marginTop: 4 }}>
            Đào quặng sắt/kim cương · Rèn Kiếm Sắt · Xây Lâu Đài Blueprint · Sống sót qua đêm chống Quái Bóng Đêm!
          </div>
        </div>
        <button
          onClick={() => { setIsFullscreen(true); setStarted(true); }}
          style={{ border: "none", borderRadius: 13, padding: "12px 16px", background: "linear-gradient(135deg, #10b981, #0ea5e9)", color: "#fff", fontWeight: 900, fontSize: 14, cursor: "pointer" }}
        >
          ⛏️ KHÁM PHÁ THẾ GIỚI (TOÀN MÀN HÌNH)
        </button>
      </div>
    );
  }

  const craftView = (
    <div
      style={
        isFullscreen
          ? { position: "fixed", inset: 0, zIndex: 999999, background: "#05091a", display: "flex", flexDirection: "column", overflow: "hidden", userSelect: "none" }
          : { position: "relative", height: 450, borderRadius: 14, overflow: "hidden", background: "#05091a", userSelect: "none" }
      }
    >
      <canvas ref={canvasRef} onClick={handleCanvasClick} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", cursor: "pointer" }} />

      {/* Top HUD */}
      <div style={{ position: "relative", zIndex: 15, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: "rgba(2,6,23,0.78)", fontSize: 12, fontWeight: 800, color: "#fff" }}>
        <span>❤️ {hud.hp} · {hud.isNight ? "🌙 ĐÊM TỐI (QUÁI!)" : "☀️ BAN NGÀY"} · Đêm {hud.nights + 1}</span>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span>🪵{inv.wood} 🪨{inv.stone} ⚙️{inv.iron} 💎{inv.diamond}</span>
          <button onClick={() => setIsFullscreen((f) => !f)} style={cBtn("#0ea5e9")}>{isFullscreen ? "⤡" : "⤢"}</button>
          <button onClick={() => { setIsFullscreen(false); setStarted(false); }} style={cBtn("#ef4444")}>✕</button>
        </div>
      </div>

      <div style={{ position: "relative", zIndex: 15, alignSelf: "center", marginTop: 6, background: "rgba(2,6,23,0.75)", color: "#fde047", padding: "3px 12px", borderRadius: 999, fontSize: 11, fontWeight: 700, pointerEvents: "none" }}>
        {notice}
      </div>

      {/* Thanh công cụ & điều khiển phía dưới */}
      <div style={{ position: "absolute", left: 12, right: 12, bottom: 14, zIndex: 15, display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: 6 }}>
          <button onPointerDown={() => (touchRef.current.left = true)} onPointerUp={() => (touchRef.current.left = false)} onPointerLeave={() => (touchRef.current.left = false)} style={padC}>◀</button>
          <button onPointerDown={() => (touchRef.current.right = true)} onPointerUp={() => (touchRef.current.right = false)} onPointerLeave={() => (touchRef.current.right = false)} style={padC}>▶</button>
          <button onPointerDown={() => (touchRef.current.jump = true)} onPointerUp={() => (touchRef.current.jump = false)} onPointerLeave={() => (touchRef.current.jump = false)} style={padC}>⬆</button>
        </div>

        <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
          <button onClick={() => setTool("mine")} style={toolC(tool === "mine")}>⛏️ Đào</button>
          <button onClick={() => setTool("build_wood")} style={toolC(tool === "build_wood")}>🪵 Gỗ ({inv.wood})</button>
          <button onClick={() => setTool("build_stone")} style={toolC(tool === "build_stone")}>🧱 Đá ({inv.stone})</button>
          <button
            onClick={() => {
              if (inv.iron >= 2 && inv.swordLv < 2) {
                setInv((p) => ({ ...p, iron: p.iron - 2, swordLv: 2 }));
                setNotice("⚔️ Đã rèn Kiếm Sắt sát thương x2!");
                gameSfx.playVictory();
              } else {
                setNotice(inv.swordLv >= 2 ? "Đã trang bị Kiếm Sắt!" : "Cần 2 Quặng Sắt (⚙️) để rèn Kiếm.");
              }
            }}
            style={toolC(false)}
          >
            ⚒️ Kiếm Lv{inv.swordLv}
          </button>
          <button onClick={buildBlueprintHouse} style={toolC(false)}>
            🏰 Blueprint {profile.ownedCosmetics.includes("unlock-blueprint") ? "✓" : "🔒"}
          </button>
          <button onClick={attackNearbyMobs} style={{ ...padC, background: "linear-gradient(135deg, #ef4444, #f97316)" }}>
            ⚔️ Chém Quái
          </button>
        </div>
      </div>
    </div>
  );

  if (isFullscreen && typeof document !== "undefined") {
    return createPortal(craftView, document.body);
  }
  return craftView;
}

const cBtn = (bg: string): React.CSSProperties => ({ border: "none", borderRadius: 7, background: bg, color: "#fff", padding: "4px 8px", fontSize: 11, fontWeight: 800, cursor: "pointer" });
const toolC = (active: boolean): React.CSSProperties => ({ border: active ? "2px solid #fde047" : "1px solid rgba(148,163,184,0.35)", background: active ? "rgba(34,197,94,0.45)" : "rgba(15,23,42,0.85)", color: "#fff", borderRadius: 9, padding: "6px 9px", fontSize: 11, fontWeight: 800, cursor: "pointer" });
const padC: React.CSSProperties = { border: "1px solid rgba(255,255,255,0.35)", background: "rgba(15,23,42,0.85)", color: "#fff", borderRadius: 10, padding: "8px 13px", fontSize: 13, fontWeight: 900, cursor: "pointer", touchAction: "none" };
