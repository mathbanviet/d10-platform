"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { d10GameStore } from "./gameStore";
import { gameSfx } from "./soundFx";
import { loadChromaSprite } from "./spriteUtils";

const MAP_W = 1360;
const MAP_H = 840;

interface SquadUnit {
  id: string;
  name: string;
  team: "blue" | "red";
  isPlayer: boolean;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  state: "alive" | "knocked" | "dead";
  bleedTimer: number;
  angle: number;
  lastShotAt: number;
  damageBonus: number;
}

interface OpsBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  team: "blue" | "red";
  ownerIsPlayer: boolean;
  damage: number;
}

interface CoverBox {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

interface BlastVfx {
  x: number;
  y: number;
  r: number;
  life: number;
}

const CONTAINERS: CoverBox[] = [
  { x: 340, y: 200, w: 120, h: 52, color: "#1d4ed8" },
  { x: 900, y: 200, w: 120, h: 52, color: "#b91c1c" },
  { x: 610, y: 380, w: 140, h: 68, color: "#b45309" },
  { x: 310, y: 560, w: 130, h: 54, color: "#3f6212" },
  { x: 920, y: 560, w: 130, h: 54, color: "#475569" },
];

function createTacticalBaseMap(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = MAP_W;
  c.height = MAP_H;
  const ctx = c.getContext("2d");
  if (!ctx) return c;

  // Nền bê tông căn cứ quân sự
  const g = ctx.createLinearGradient(0, 0, MAP_W, MAP_H);
  g.addColorStop(0, "#1e293b");
  g.addColorStop(0.5, "#2b3648");
  g.addColorStop(1, "#25202e");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, MAP_W, MAP_H);

  // Vạch ô bê tông sân bay quân sự
  ctx.strokeStyle = "rgba(148,163,184,0.1)";
  ctx.lineWidth = 2;
  for (let x = 0; x < MAP_W; x += 85) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, MAP_H);
    ctx.stroke();
  }
  for (let y = 0; y < MAP_H; y += 85) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(MAP_W, y);
    ctx.stroke();
  }

  // Vạch vàng cảnh báo khu giao tranh trung tâm
  ctx.strokeStyle = "rgba(250,204,21,0.35)";
  ctx.lineWidth = 4;
  ctx.strokeRect(240, 120, MAP_W - 480, MAP_H - 240);

  // Điểm tập kết 2 đội Xanh / Đỏ
  ctx.fillStyle = "rgba(56,189,248,0.12)";
  ctx.fillRect(30, 160, 170, MAP_H - 320);
  ctx.fillStyle = "rgba(239,68,68,0.12)";
  ctx.fillRect(MAP_W - 200, 160, 170, MAP_H - 320);

  // Container thép 2.5D có đổ bóng
  for (const box of CONTAINERS) {
    ctx.fillStyle = "rgba(2,6,23,0.48)";
    ctx.fillRect(box.x + 10, box.y + 12, box.w, box.h);
    ctx.fillStyle = box.color;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    // Nóc container sáng hơn
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.fillRect(box.x, box.y, box.w, 12);
    // Gân sóng container
    ctx.strokeStyle = "rgba(0,0,0,0.28)";
    ctx.lineWidth = 2;
    for (let sx = box.x + 14; sx < box.x + box.w - 8; sx += 16) {
      ctx.beginPath();
      ctx.moveTo(sx, box.y + 4);
      ctx.lineTo(sx, box.y + box.h - 4);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.3)";
    ctx.strokeRect(box.x, box.y, box.w, box.h);
  }

  return c;
}

export default function SquadOpsGame() {
  const [phase, setPhase] = useState<"ready" | "playing" | "ended">("ready");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(true);
  const [hud, setHud] = useState({
    blueAlive: 4,
    redAlive: 4,
    hp: 100,
    kills: 0,
    revives: 0,
    canRevive: false,
    grenadeCd: 0,
    feed: "Đội hình 4v4 sẵn sàng! Dùng 📍 Ping gọi đồng đội & 🩹 Cứu khi đồng đội gục.",
  });
  const [summary, setSummary] = useState<{
    won: boolean;
    kills: number;
    revives: number;
    coins: number;
    xp: number;
    unlockedFrame: boolean;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mapRef = useRef<HTMLCanvasElement | null>(null);
  const spritesRef = useRef<{
    blue: HTMLCanvasElement | null;
    red: HTMLCanvasElement | null;
    crate: HTMLCanvasElement | null;
  }>({ blue: null, red: null, crate: null });

  const keysRef = useRef<Record<string, boolean>>({});
  const joyRef = useRef({ active: false, dx: 0, dy: 0, ox: 0, oy: 0 });
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const shootRef = useRef(false);

  const stateRef = useRef<{
    units: SquadUnit[];
    bullets: OpsBullet[];
    blasts: BlastVfx[];
    ping: { x: number; y: number; ttl: number } | null;
    cratePos: { x: number; y: number; taken: boolean };
    kills: number;
    revives: number;
    grenadeCd: number;
    shake: number;
    camX: number;
    camY: number;
    feed: string;
    ended: boolean;
  } | null>(null);

  useEffect(() => {
    let mounted = true;
    void Promise.all([
      loadChromaSprite("/games/royale/hero.jpg", 256),
      loadChromaSprite("/games/royale/enemy.jpg", 256),
      loadChromaSprite("/games/royale/crate.jpg", 180),
    ]).then(([blue, red, crate]) => {
      if (mounted) spritesRef.current = { blue, red, crate };
    });
    if (typeof document !== "undefined" && !mapRef.current) {
      mapRef.current = createTacticalBaseMap();
    }
    return () => {
      mounted = false;
    };
  }, []);

  const startMatch = useCallback(() => {
    const profile = d10GameStore.getProfile();
    const units: SquadUnit[] = [
      { id: "p1", name: profile.playerName, team: "blue", isPlayer: true, x: 140, y: 420, hp: 120, maxHp: 120, state: "alive", bleedTimer: 15, angle: 0, lastShotAt: 0, damageBonus: 0 },
      { id: "b2", name: "Minh Assault", team: "blue", isPlayer: false, x: 140, y: 260, hp: 110, maxHp: 110, state: "alive", bleedTimer: 15, angle: 0, lastShotAt: 0, damageBonus: 0 },
      { id: "b3", name: "Lan Medic", team: "blue", isPlayer: false, x: 140, y: 580, hp: 110, maxHp: 110, state: "alive", bleedTimer: 15, angle: 0, lastShotAt: 0, damageBonus: 0 },
      { id: "b4", name: "Khoa Sniper", team: "blue", isPlayer: false, x: 185, y: 420, hp: 110, maxHp: 110, state: "alive", bleedTimer: 15, angle: 0, lastShotAt: 0, damageBonus: 0 },
      { id: "r1", name: "Địch Alpha", team: "red", isPlayer: false, x: MAP_W - 140, y: 260, hp: 105, maxHp: 105, state: "alive", bleedTimer: 10, angle: Math.PI, lastShotAt: 0, damageBonus: 0 },
      { id: "r2", name: "Địch Bravo", team: "red", isPlayer: false, x: MAP_W - 140, y: 420, hp: 105, maxHp: 105, state: "alive", bleedTimer: 10, angle: Math.PI, lastShotAt: 0, damageBonus: 0 },
      { id: "r3", name: "Địch Delta", team: "red", isPlayer: false, x: MAP_W - 140, y: 580, hp: 105, maxHp: 105, state: "alive", bleedTimer: 10, angle: Math.PI, lastShotAt: 0, damageBonus: 0 },
      { id: "r4", name: "Địch Boss", team: "red", isPlayer: false, x: MAP_W - 190, y: 420, hp: 120, maxHp: 120, state: "alive", bleedTimer: 10, angle: Math.PI, lastShotAt: 0, damageBonus: 0 },
    ];
    stateRef.current = {
      units,
      bullets: [],
      blasts: [],
      ping: null,
      cratePos: { x: MAP_W / 2, y: 250, taken: false },
      kills: 0,
      revives: 0,
      grenadeCd: 0,
      shake: 0,
      camX: 0,
      camY: 160,
      feed: "⚔️ Trận 4v4 bắt đầu! Nhặt thùng phụ kiện giữa sân hoặc Ping địch!",
      ended: false,
    };
    setSummary(null);
    setIsFullscreen(true);
    setPhase("playing");
    gameSfx.playSkill();
  }, []);

  const pingNearestEnemy = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.ended) return;
    const p = st.units[0];
    if (!p) return;
    let nearest: SquadUnit | null = null;
    let best = 99999;
    for (const u of st.units) {
      if (u.team !== "red" || u.state === "dead") continue;
      const d = Math.hypot(u.x - p.x, u.y - p.y);
      if (d < best) {
        best = d;
        nearest = u;
      }
    }
    if (nearest) {
      st.ping = { x: nearest.x, y: nearest.y, ttl: 5 };
      st.feed = `📍 Đã Ping ${nearest.name} — 3 đồng đội đang tập trung hỏa lực!`;
      gameSfx.playSkill();
    }
  }, []);

  const reviveAlly = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.ended) return;
    const p = st.units[0];
    if (!p || p.state !== "alive") return;
    const knocked = st.units.find(
      (u) =>
        u.team === "blue" &&
        !u.isPlayer &&
        u.state === "knocked" &&
        Math.hypot(u.x - p.x, u.y - p.y) < 72
    );
    if (!knocked) return;
    knocked.state = "alive";
    knocked.hp = 75;
    knocked.bleedTimer = 15;
    st.revives += 1;
    st.feed = `🩹 Đã cứu sống ${knocked.name}! (+20 Xu thưởng đồng đội)`;
    gameSfx.playVictory();
  }, []);

  const throwGrenade = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.ended || st.grenadeCd > 0) return;
    const p = st.units[0];
    if (!p || p.state !== "alive") return;
    st.grenadeCd = 7;
    const tx = Math.min(MAP_W - 40, Math.max(40, p.x + Math.cos(p.angle) * 210));
    const ty = Math.min(MAP_H - 40, Math.max(40, p.y + Math.sin(p.angle) * 210));
    st.blasts.push({ x: tx, y: ty, r: 105, life: 1 });
    st.shake = 10;
    gameSfx.playBoom();
    for (const u of st.units) {
      if (u.team === "red" && u.state !== "dead" && Math.hypot(u.x - tx, u.y - ty) <= 115) {
        u.hp -= 52;
        if (u.hp <= 0) {
          u.state = "dead";
          st.kills += 1;
          st.feed = `💣 Lựu đạn hạ gục ${u.name}!`;
        }
      }
    }
  }, []);

  useEffect(() => {
    if (phase !== "playing") return;
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === "q") pingNearestEnemy();
      if (k === "f") reviveAlly();
      if (k === "g") throwGrenade();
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
  }, [phase, pingNearestEnemy, reviveAlly, throwGrenade]);

  useEffect(() => {
    if (phase !== "playing") return;
    let rafId = 0;
    let last = performance.now();
    let hudAt = 0;

    const hitsCover = (x: number, y: number, pad = 0) =>
      CONTAINERS.some(
        (b) => x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad
      );

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;
      const canvas = canvasRef.current;
      if (!st || !canvas) {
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

      const player = st.units[0]!;
      if (st.ping) {
        st.ping.ttl -= dt;
        if (st.ping.ttl <= 0) st.ping = null;
      }

      if (!st.ended) {
        st.grenadeCd = Math.max(0, st.grenadeCd - dt);
        st.shake = Math.max(0, st.shake - dt * 24);

        if (player.state === "alive") {
          let mx = joyRef.current.dx;
          let my = joyRef.current.dy;
          if (keysRef.current["w"] || keysRef.current["arrowup"]) my -= 1;
          if (keysRef.current["s"] || keysRef.current["arrowdown"]) my += 1;
          if (keysRef.current["a"] || keysRef.current["arrowleft"]) mx -= 1;
          if (keysRef.current["d"] || keysRef.current["arrowright"]) mx += 1;
          const len = Math.hypot(mx, my);
          if (len > 0.05) {
            const nx = Math.min(MAP_W - 40, Math.max(40, player.x + (mx / len) * 210 * dt));
            const ny = Math.min(MAP_H - 40, Math.max(40, player.y + (my / len) * 210 * dt));
            if (!hitsCover(nx, ny, 16)) {
              player.x = nx;
              player.y = ny;
            }
          }
          // Nhặt thùng phụ kiện x4 giữa sân
          if (!st.cratePos.taken && Math.hypot(player.x - st.cratePos.x, player.y - st.cratePos.y) < 42) {
            st.cratePos.taken = true;
            player.damageBonus = 10;
            player.hp = player.maxHp;
            st.feed = "🔭 Đã nhặt Ống Ngắm x4 + Tay Cầm (+10 Sát thương & Hồi đầy máu)!";
            gameSfx.playVictory();
          }
        }

        for (const u of st.units) {
          if (u.state === "dead") continue;
          if (u.state === "knocked") {
            u.bleedTimer -= dt;
            if (u.bleedTimer <= 0) {
              u.state = "dead";
              st.feed = `☠️ ${u.name} đã bị loại!`;
            }
            continue;
          }

          let target: SquadUnit | null = null;
          let bestD = 99999;
          for (const o of st.units) {
            if (o.team === u.team || o.state === "dead") continue;
            const d = Math.hypot(o.x - u.x, o.y - u.y);
            if (d < bestD) {
              bestD = d;
              target = o;
            }
          }
          if (target) u.angle = Math.atan2(target.y - u.y, target.x - u.x);

          if (u.isPlayer) {
            if ((shootRef.current || keysRef.current[" "]) && now - u.lastShotAt > 210 && target) {
              u.lastShotAt = now;
              gameSfx.playShoot(false);
              st.bullets.push({
                x: u.x + Math.cos(u.angle) * 20,
                y: u.y - 20 + Math.sin(u.angle) * 14,
                vx: Math.cos(u.angle) * 720,
                vy: Math.sin(u.angle) * 720,
                team: "blue",
                ownerIsPlayer: true,
                damage: 22 + u.damageBonus,
              });
            }
          } else {
            const gx = u.team === "blue" && st.ping ? st.ping.x : target?.x ?? MAP_W / 2;
            const gy = u.team === "blue" && st.ping ? st.ping.y : target?.y ?? MAP_H / 2;
            const dg = Math.hypot(gx - u.x, gy - u.y);
            if (dg > 165) {
              const ang = Math.atan2(gy - u.y, gx - u.x);
              const nx = Math.min(MAP_W - 40, Math.max(40, u.x + Math.cos(ang) * 115 * dt));
              const ny = Math.min(MAP_H - 40, Math.max(40, u.y + Math.sin(ang) * 115 * dt));
              if (!hitsCover(nx, ny, 16)) {
                u.x = nx;
                u.y = ny;
              }
            }
            if (target && bestD < 400 && now - u.lastShotAt > 540) {
              u.lastShotAt = now;
              const spread = (Math.random() - 0.5) * 0.18;
              st.bullets.push({
                x: u.x + Math.cos(u.angle) * 18,
                y: u.y - 20 + Math.sin(u.angle) * 14,
                vx: Math.cos(u.angle + spread) * 600,
                vy: Math.sin(u.angle + spread) * 600,
                team: u.team,
                ownerIsPlayer: false,
                damage: 12,
              });
            }
          }
        }

        st.bullets = st.bullets.filter((b) => {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < 0 || b.x > MAP_W || b.y < 0 || b.y > MAP_H || hitsCover(b.x, b.y)) {
            return false;
          }
          for (const u of st.units) {
            if (u.team === b.team || u.state === "dead") continue;
            if (Math.hypot(b.x - u.x, b.y - (u.y - 20)) < 22) {
              u.hp -= b.damage;
              if (u.hp <= 0) {
                if (u.state === "alive" && u.team === "blue" && !u.isPlayer) {
                  u.state = "knocked";
                  u.hp = 35;
                  u.bleedTimer = 15;
                  st.feed = `🆘 ${u.name} bị gục! Lại gần bấm 🩹 Cứu (F)!`;
                  gameSfx.playHit();
                } else {
                  u.state = "dead";
                  if (b.ownerIsPlayer) {
                    st.kills += 1;
                    st.shake = 6;
                    st.feed = `🎯 Bạn hạ gục ${u.name}!`;
                    gameSfx.playCoin();
                  }
                }
              }
              return false;
            }
          }
          return true;
        });

        const blueLeft = st.units.filter((u) => u.team === "blue" && u.state !== "dead").length;
        const redLeft = st.units.filter((u) => u.team === "red" && u.state !== "dead").length;
        if (blueLeft === 0 || redLeft === 0) {
          st.ended = true;
          const won = redLeft === 0;
          if (won) gameSfx.playVictory();
          const rew = d10GameStore.recordSquadOpsResult(won, st.kills, st.revives);
          setSummary({ won, kills: st.kills, revives: st.revives, coins: rew.coins, xp: rew.xp, unlockedFrame: rew.unlockedFrame });
          setPhase("ended");
        }
      }

      const tCamX = Math.min(MAP_W - cw, Math.max(0, player.x - cw / 2));
      const tCamY = Math.min(MAP_H - ch, Math.max(0, player.y - ch / 2));
      st.camX += (tCamX - st.camX) * Math.min(1, dt * 8);
      st.camY += (tCamY - st.camY) * Math.min(1, dt * 8);
      const sx = st.shake > 0 ? (Math.random() - 0.5) * st.shake : 0;
      const sy = st.shake > 0 ? (Math.random() - 0.5) * st.shake : 0;

      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(0, 0, cw, ch);
        ctx.save();
        ctx.translate(-st.camX + sx, -st.camY + sy);

        if (mapRef.current) ctx.drawImage(mapRef.current, 0, 0);

        const sprites = spritesRef.current;
        // Thùng phụ kiện giữa sân
        if (!st.cratePos.taken && sprites.crate) {
          const h = 50;
          const w = h * (sprites.crate.width / sprites.crate.height);
          ctx.strokeStyle = "rgba(250,204,21,0.7)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(st.cratePos.x, st.cratePos.y, 30 + Math.sin(now / 180) * 4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.drawImage(sprites.crate, st.cratePos.x - w / 2, st.cratePos.y - h + 12, w, h);
        }

        // Ping radar vàng
        if (st.ping) {
          ctx.strokeStyle = "#facc15";
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(st.ping.x, st.ping.y, 32 + Math.sin(now / 120) * 6, 0, Math.PI * 2);
          ctx.stroke();
        }

        // 8 chiến binh 4v4 đứng 3/4 (Y-sort)
        const sorted = [...st.units].filter((u) => u.state !== "dead").sort((a, b) => a.y - b.y);
        for (const u of sorted) {
          const sp = u.team === "blue" ? sprites.blue : sprites.red;
          ctx.fillStyle = "rgba(2,6,23,0.48)";
          ctx.beginPath();
          ctx.ellipse(u.x, u.y + 8, 22, 10, 0, 0, Math.PI * 2);
          ctx.fill();

          // Vòng chân phân biệt phe / trạng thái gục
          ctx.save();
          ctx.translate(u.x, u.y + 8);
          ctx.scale(1, 0.5);
          ctx.strokeStyle =
            u.state === "knocked" ? "#f59e0b" : u.isPlayer ? "#4ade80" : u.team === "blue" ? "#38bdf8" : "#ef4444";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, 26, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();

          if (sp && sp.width > 0) {
            const h = u.isPlayer ? 82 : 76;
            const w = h * (sp.width / sp.height);
            const flip = Math.cos(u.angle) < -0.05;
            ctx.save();
            ctx.translate(u.x, u.y + 10);
            if (u.state === "knocked") ctx.rotate(0.65);
            if (flip) ctx.scale(-1, 1);
            ctx.drawImage(sp, -w / 2, -h, w, h);
            ctx.restore();
          }

          const by = u.y - 84;
          ctx.font = "bold 10.5px sans-serif";
          ctx.textAlign = "center";
          ctx.strokeStyle = "#020617";
          ctx.lineWidth = 3;
          const label = u.state === "knocked" ? `🆘 CỨU (${Math.ceil(u.bleedTimer)}s)` : u.name;
          ctx.strokeText(label, u.x, by - 4);
          ctx.fillStyle = u.state === "knocked" ? "#fbbf24" : u.isPlayer ? "#fef08a" : "#fff";
          ctx.fillText(label, u.x, by - 4);

          ctx.fillStyle = "rgba(2,6,23,0.85)";
          ctx.fillRect(u.x - 28, by, 56, 7);
          ctx.fillStyle = u.state === "knocked" ? "#f59e0b" : u.team === "blue" ? "#22c55e" : "#ef4444";
          ctx.fillRect(u.x - 27, by + 1, 54 * Math.max(0, u.hp / u.maxHp), 5);
        }

        // Đạn & Vụ nổ lựu đạn
        for (const b of st.bullets) {
          ctx.strokeStyle = b.team === "blue" ? "#38bdf8" : "#fb7185";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.moveTo(b.x, b.y);
          ctx.lineTo(b.x - b.vx * 0.025, b.y - b.vy * 0.025);
          ctx.stroke();
        }
        st.blasts = st.blasts.filter((bl) => bl.life > 0);
        for (const bl of st.blasts) {
          bl.life -= dt * 2.2;
          ctx.save();
          ctx.globalAlpha = Math.max(0, bl.life * 0.45);
          ctx.fillStyle = "#f97316";
          ctx.beginPath();
          ctx.arc(bl.x, bl.y, bl.r * (1.2 - bl.life * 0.4), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        ctx.restore();
      }

      if (now - hudAt > 140) {
        hudAt = now;
        const canRevive = st.units.some(
          (u) => u.team === "blue" && !u.isPlayer && u.state === "knocked" && Math.hypot(u.x - player.x, u.y - player.y) < 72
        );
        setHud({
          blueAlive: st.units.filter((u) => u.team === "blue" && u.state !== "dead").length,
          redAlive: st.units.filter((u) => u.team === "red" && u.state !== "dead").length,
          hp: Math.max(0, Math.round(player.hp)),
          kills: st.kills,
          revives: st.revives,
          canRevive,
          grenadeCd: Number(st.grenadeCd.toFixed(1)),
          feed: st.feed,
        });
      }

      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [phase]);

  const startJoy = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const r = e.currentTarget.getBoundingClientRect();
    joyRef.current = { active: true, dx: 0, dy: 0, ox: r.left + r.width / 2, oy: r.top + r.height / 2 };
    moveJoy(e.clientX, e.clientY);
  };
  const moveJoy = (cx: number, cy: number) => {
    const dx = cx - joyRef.current.ox;
    const dy = cy - joyRef.current.oy;
    const d = Math.hypot(dx, dy);
    const cl = Math.min(36, d);
    const nx = d > 0 ? (dx / d) * (cl / 36) : 0;
    const ny = d > 0 ? (dy / d) * (cl / 36) : 0;
    joyRef.current.dx = nx;
    joyRef.current.dy = ny;
    setJoyKnob({ x: nx * 36, y: ny * 36 });
  };
  const endJoy = () => {
    joyRef.current.active = false;
    joyRef.current.dx = 0;
    joyRef.current.dy = 0;
    setJoyKnob({ x: 0, y: 0 });
  };

  const profile = d10GameStore.getProfile();

  if (phase === "ready") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ position: "relative", borderRadius: 16, overflow: "hidden", border: "2px solid #38bdf8" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/games/royale/splash.jpg" alt="Squad Ops 4v4" style={{ width: "100%", height: 170, objectFit: "cover", display: "block" }} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(2,6,23,0.2), rgba(2,6,23,0.92))", padding: 12, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span style={{ background: "#0ea5e9", color: "#fff", fontSize: 10, fontWeight: 900, padding: "3px 8px", borderRadius: 999 }}>
                🪖 SQUAD OPS 4v4
              </span>
              <span style={{ background: "rgba(2,6,23,0.75)", color: "#fde047", fontSize: 10.5, fontWeight: 800, padding: "3px 8px", borderRadius: 999 }}>
                🔥 Chuỗi thắng: {profile.stats.squadWinStreak}
              </span>
            </div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 900 }}>CHIẾN THUẬT TỔ ĐỘI 4 NGƯỜI</div>
              <div style={{ fontSize: 11, color: "#cbd5e1" }}>
                Cứu đồng đội bị gục (F) · Ping gọi đội (Q) · Ném lựu đạn (G) · Thắng 2 trận liên tiếp mở Khung Tổ Đội!
              </div>
            </div>
          </div>
        </div>
        <button
          onClick={startMatch}
          style={{
            border: "none",
            borderRadius: 13,
            padding: "12px 16px",
            background: "linear-gradient(135deg, #2563eb, #22c55e)",
            color: "#fff",
            fontWeight: 900,
            fontSize: 14,
            cursor: "pointer",
          }}
        >
          🪖 VÀO TRẬN 4v4 (TOÀN MÀN HÌNH)
        </button>
      </div>
    );
  }

  const view = (
    <div
      style={
        isFullscreen
          ? { position: "fixed", inset: 0, zIndex: 999999, background: "#020617", display: "flex", flexDirection: "column", overflow: "hidden", userSelect: "none" }
          : { position: "relative", height: 450, borderRadius: 14, overflow: "hidden", background: "#020617", userSelect: "none" }
      }
    >
      <canvas ref={canvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", touchAction: "none" }} />

      {/* Scoreboard 4v4 */}
      <div style={{ position: "relative", zIndex: 15, display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", background: "linear-gradient(180deg, rgba(2,6,23,0.92), rgba(2,6,23,0.2))", fontSize: 12, fontWeight: 900 }}>
        <span style={{ color: "#4ade80" }}>ĐỘI XANH: {hud.blueAlive}/4</span>
        <span style={{ color: "#fde047", fontSize: 11 }}>❤️ {hud.hp} · 🎯 {hud.kills} · 🩹 {hud.revives}</span>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <span style={{ color: "#f87171" }}>ĐỘI ĐỎ: {hud.redAlive}/4</span>
          <button onClick={() => setIsFullscreen((f) => !f)} style={btnTop("#0ea5e9")}>
            {isFullscreen ? "⤡" : "⤢"}
          </button>
          <button onClick={() => { setIsFullscreen(false); setPhase("ready"); }} style={btnTop("#ef4444")}>
            ✕
          </button>
        </div>
      </div>

      <div style={{ position: "absolute", top: 46, left: "50%", transform: "translateX(-50%)", zIndex: 15, background: "rgba(2,6,23,0.82)", border: "1px solid rgba(56,189,248,0.45)", color: "#fde047", padding: "4px 12px", borderRadius: 999, fontSize: 11, fontWeight: 800, pointerEvents: "none" }}>
        {hud.feed}
      </div>

      {/* Joystick trái */}
      <div style={{ position: "absolute", left: 18, bottom: 18, zIndex: 15 }}>
        <div
          onPointerDown={startJoy}
          onPointerMove={(e) => { if (joyRef.current.active) moveJoy(e.clientX, e.clientY); }}
          onPointerUp={endJoy}
          onPointerCancel={endJoy}
          style={{ width: 100, height: 100, borderRadius: 999, background: "rgba(15,23,42,0.55)", border: "2px solid rgba(148,163,184,0.45)", display: "grid", placeItems: "center", touchAction: "none" }}
        >
          <div style={{ width: 38, height: 38, borderRadius: 999, background: "radial-gradient(circle, #38bdf8, #1d4ed8)", border: "2px solid #fff", transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`, pointerEvents: "none" }} />
        </div>
      </div>

      {/* Cụm nút chiến thuật phải */}
      <div style={{ position: "absolute", right: 16, bottom: 16, zIndex: 15, display: "flex", gap: 8, alignItems: "flex-end" }}>
        <button onClick={pingNearestEnemy} style={roundAct(48, "#eab308", false)}>📍</button>
        <button onClick={reviveAlly} disabled={!hud.canRevive} style={roundAct(50, "#22c55e", !hud.canRevive)}>🩹</button>
        <button onClick={throwGrenade} disabled={hud.grenadeCd > 0} style={roundAct(50, "#f97316", hud.grenadeCd > 0)}>
          {hud.grenadeCd > 0 ? hud.grenadeCd : "💣"}
        </button>
        <button
          onPointerDown={() => (shootRef.current = true)}
          onPointerUp={() => (shootRef.current = false)}
          onPointerLeave={() => (shootRef.current = false)}
          style={roundAct(72, "#ef4444", false)}
        >
          🔥
        </button>
      </div>

      {phase === "ended" && summary && (
        <div style={{ position: "absolute", inset: 0, zIndex: 40, background: "rgba(2,6,23,0.9)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 10, textAlign: "center", padding: 20 }}>
          <div style={{ fontSize: 48 }}>{summary.won ? "🏆" : "🪖"}</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: summary.won ? "#fde047" : "#f87171" }}>
            {summary.won ? "CHIẾN THẮNG TỔ ĐỘI!" : "TỔ ĐỘI THẤT THỦ"}
          </div>
          <div style={{ fontSize: 13, color: "#93c5fd", fontWeight: 700 }}>
            Kills: {summary.kills} · Cứu đồng đội: {summary.revives} · +{summary.coins} Xu · +{summary.xp} XP
            {summary.unlockedFrame && " · 🛡️ Mở Khung Tổ Đội Bất Bại!"}
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button onClick={startMatch} style={{ border: "none", borderRadius: 12, padding: "10px 20px", background: "linear-gradient(135deg, #2563eb, #22c55e)", color: "#fff", fontWeight: 900, cursor: "pointer" }}>
              🔄 Đấu trận mới
            </button>
            <button onClick={() => { setIsFullscreen(false); setPhase("ready"); }} style={{ border: "none", borderRadius: 12, padding: "10px 18px", background: "#334155", color: "#fff", fontWeight: 800, cursor: "pointer" }}>
              Về Sảnh
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (isFullscreen && typeof document !== "undefined") {
    return createPortal(view, document.body);
  }
  return view;
}

const btnTop = (bg: string): React.CSSProperties => ({
  border: "none",
  borderRadius: 7,
  background: bg,
  color: "#fff",
  padding: "4px 8px",
  fontSize: 11,
  fontWeight: 800,
  cursor: "pointer",
});

const roundAct = (size: number, color: string, disabled: boolean): React.CSSProperties => ({
  width: size,
  height: size,
  borderRadius: 999,
  border: "2px solid #fff",
  background: disabled ? "#334155" : `radial-gradient(circle, ${color}, #0f172a)`,
  color: "#fff",
  fontSize: disabled ? 12 : 20,
  fontWeight: 900,
  cursor: disabled ? "not-allowed" : "pointer",
  touchAction: "none",
});
