"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ARENA_SHOP_ITEMS,
  ArenaHeroConfig,
  ArenaShopItem,
  BUFF_GOLEM_POS,
  DRAGON_POS,
  HERO_CATALOG,
  HeroRole,
  LANE_CENTER_Y,
  LANE_Y_BOT,
  LANE_Y_TOP,
  RIVER_X_LEFT,
  RIVER_X_RIGHT,
  STEALTH_BUSHES,
  WORLD_H,
  WORLD_W,
} from "./arenaData";
import {
  ArenaSpriteBank,
  createArenaStaticMap,
  loadArenaSprites,
} from "./arenaSprites";
import { d10GameStore, getArenaRankInfo } from "./gameStore";
import { gameSfx } from "./soundFx";

interface ArenaActor {
  id: string;
  name: string;
  team: "blue" | "red" | "neutral";
  kind: "hero" | "minion" | "turret" | "nexus" | "dragon" | "golem";
  heroRole?: HeroRole;
  isPlayer?: boolean;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  shield: number;
  atk: number;
  ap: number;
  critChance: number;
  lifesteal: number;
  range: number;
  speed: number;
  level: number;
  xp: number;
  primaryColor: string;
  cloakColor: string;
  weaponColor: string;
  weaponKind?: "sword" | "staff" | "bow";
  lastAtkAt: number;
  atkAnimTimer: number;
  respawnAt: number;
  stunTimer: number;
  hasteTimer: number;
  inBush: boolean;
  targetId?: string;
}

interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  team: "blue" | "red" | "neutral";
  ownerId: string;
  damage: number;
  radius: number;
  color: string;
  trailColor: string;
  pierce: boolean;
  aoeRadius: number;
  distLeft: number;
  hitIds: Set<string>;
}

interface VfxRing {
  x: number;
  y: number;
  maxR: number;
  color: string;
  life: number;
  kind: "ring" | "slash" | "meteor" | "beam";
  angle?: number;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  color: string;
  scale: number;
  life: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

function isPointInBush(x: number, y: number): boolean {
  return STEALTH_BUSHES.some(
    (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
  );
}

export default function D10ArenaGame() {
  const [selectedHero, setSelectedHero] = useState<HeroRole>("fighter");
  const [phase, setPhase] = useState<"select" | "playing" | "ended">("select");
  const [isFullscreen, setIsFullscreen] = useState<boolean>(true);
  const [shopOpen, setShopOpen] = useState<boolean>(false);
  const [ownedItems, setOwnedItems] = useState<string[]>([]);
  const [announcer, setAnnouncer] = useState<{ text: string; sub: string; color: string } | null>(null);

  const [hud, setHud] = useState({
    hp: 620,
    maxHp: 620,
    mana: 240,
    maxMana: 240,
    shield: 0,
    level: 1,
    gold: 320,
    kills: 0,
    deaths: 0,
    blueKills: 0,
    redKills: 0,
    elapsedSec: 0,
    cdQ: 0,
    cdW: 0,
    cdR: 0,
    cdHeal: 0,
    cdFlash: 0,
    dragonBuffSec: 0,
    respawnSec: 0,
    inBush: false,
  });

  const [endInfo, setEndInfo] = useState<{
    won: boolean;
    kills: number;
    deaths: number;
    coins: number;
    xp: number;
    pointDelta: number;
    rankLabel: string;
  } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spritesRef = useRef<ArenaSpriteBank | null>(null);
  const staticMapRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    void loadArenaSprites().then((bank) => {
      if (active) spritesRef.current = bank;
    });
    if (typeof document !== "undefined" && !staticMapRef.current) {
      staticMapRef.current = createArenaStaticMap();
    }
    return () => {
      active = false;
    };
  }, []);
  const joyRef = useRef<{ active: boolean; dx: number; dy: number; originX: number; originY: number; knobX: number; knobY: number }>({
    active: false,
    dx: 0,
    dy: 0,
    originX: 0,
    originY: 0,
    knobX: 0,
    knobY: 0,
  });
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const attackHoldRef = useRef(false);
  const announceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stateRef = useRef<{
    actors: ArenaActor[];
    projectiles: Projectile[];
    vfx: VfxRing[];
    floats: FloatText[];
    sparks: Spark[];
    heroCfg: ArenaHeroConfig;
    gold: number;
    kills: number;
    deaths: number;
    blueKills: number;
    redKills: number;
    firstBloodDone: boolean;
    multiKillCount: number;
    lastKillAt: number;
    dragonBuffSec: number;
    startTime: number;
    nextWaveAt: number;
    cdQ: number;
    cdW: number;
    cdR: number;
    cdHeal: number;
    cdFlash: number;
    shake: number;
    camX: number;
    camY: number;
    ended: boolean;
  } | null>(null);

  const pushAnnouncement = useCallback((text: string, sub: string, color = "#facc15") => {
    setAnnouncer({ text, sub, color });
    if (announceTimerRef.current) clearTimeout(announceTimerRef.current);
    announceTimerRef.current = setTimeout(() => setAnnouncer(null), 2600);
  }, []);

  const spawnSparks = (x: number, y: number, color: string, count = 10) => {
    const st = stateRef.current;
    if (!st) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 140;
      st.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        color,
        size: 2.5 + Math.random() * 3,
        life: 1,
      });
    }
  };

  const applyHeroDamage = useCallback(
    (attacker: ArenaActor, target: ArenaActor, rawDmg: number, allowCrit = false) => {
      const st = stateRef.current;
      if (!st || target.hp <= 0) return;
      const isCrit = allowCrit && Math.random() < attacker.critChance;
      const dragonMult = attacker.team === "blue" && st.dragonBuffSec > 0 ? 1.25 : 1;
      const total = Math.round(rawDmg * (isCrit ? 1.65 : 1) * dragonMult);

      let rem = total;
      if (target.shield > 0) {
        const blocked = Math.min(target.shield, rem);
        target.shield -= blocked;
        rem -= blocked;
      }
      target.hp -= rem;

      if (attacker.lifesteal > 0 && rem > 0) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + rem * attacker.lifesteal);
      }

      if (attacker.isPlayer || target.isPlayer || target.kind === "hero" || target.kind === "dragon") {
        st.floats.push({
          x: target.x + (Math.random() - 0.5) * 20,
          y: target.y - 26,
          text: isCrit ? `CRIT -${total}!` : `-${total}`,
          color: isCrit ? "#fb923c" : target.isPlayer ? "#f87171" : "#ffffff",
          scale: isCrit ? 1.25 : 1,
          life: 1,
        });
      }
      spawnSparks(target.x, target.y, isCrit ? "#fb923c" : attacker.weaponColor, isCrit ? 10 : 5);

      if (target.hp <= 0) {
        target.hp = 0;
        if (target.kind === "hero") {
          target.respawnAt = performance.now() + 6500;
          if (target.team === "red") {
            st.blueKills += 1;
          } else {
            st.redKills += 1;
          }
          if (target.isPlayer) {
            st.deaths += 1;
            st.shake = 10;
            gameSfx.playHit();
            pushAnnouncement("☠️ BẠN ĐÃ BỊ HẠ GỤC", "Hồi sinh tại Tế Đàn sau 6,5 giây", "#f87171");
          } else if (attacker.isPlayer) {
            st.kills += 1;
            st.gold += 180;
            st.shake = 9;
            attacker.xp += 120;
            gameSfx.playVictory();
            st.floats.push({ x: target.x, y: target.y - 44, text: "+180g", color: "#fde047", scale: 1.2, life: 1.2 });

            const now = performance.now();
            if (now - st.lastKillAt < 10000) st.multiKillCount += 1;
            else st.multiKillCount = 1;
            st.lastKillAt = now;

            if (!st.firstBloodDone) {
              st.firstBloodDone = true;
              pushAnnouncement("🩸 FIRST BLOOD!", `${attacker.name} hạ gục ${target.name} (+180g)`, "#ef4444");
            } else if (st.multiKillCount === 2) {
              pushAnnouncement("⚔️ DOUBLE KILL!", `${attacker.name} đang hủy diệt đấu trường!`, "#f59e0b");
            } else if (st.multiKillCount >= 3) {
              pushAnnouncement("🔥 TRIPLE KILL!", `${attacker.name} BẤT BẠI!`, "#ec4899");
            } else {
              pushAnnouncement("⚔️ HẠ GỤC TƯỚNG ĐỊCH!", `${target.name} đã bị tiêu diệt (+180g)`, "#38bdf8");
            }
          }
        } else if (target.kind === "minion") {
          if (attacker.isPlayer) {
            st.gold += 38;
            attacker.xp += 35;
            st.floats.push({ x: target.x, y: target.y - 18, text: "+38g", color: "#fde047", scale: 0.95, life: 0.9 });
          }
        } else if (target.kind === "turret") {
          st.shake = 14;
          gameSfx.playBoom();
          if (target.team === "red") {
            st.gold += 220;
            pushAnnouncement("🏰 PHÁ HỦY TRỤ ĐỊCH!", "Toàn đội nhận +220 Vàng & mở đường vào Nhà Chính!", "#38bdf8");
          } else {
            pushAnnouncement("⚠️ TRỤ ĐỒNG MINH BỊ PHÁ!", "Quay về phòng thủ Nhà Chính!", "#f87171");
          }
        } else if (target.kind === "dragon") {
          target.respawnAt = performance.now() + 32000;
          st.shake = 16;
          gameSfx.playVictory();
          if (attacker.team === "blue") {
            st.dragonBuffSec = 35;
            st.gold += 250;
            pushAnnouncement("🐉 HẠ GỤC RỒNG NGUYÊN TỐ!", "Toàn đội Xanh nhận +25% Sát thương (35s) & +250 Vàng!", "#f59e0b");
          }
        } else if (target.kind === "golem") {
          target.respawnAt = performance.now() + 26000;
          if (attacker.isPlayer) {
            st.gold += 140;
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + 160);
            attacker.mana = attacker.maxMana;
            pushAnnouncement("🔥 BÙA ĐỎ THUỘC VỀ BẠN!", "+140 Vàng & hồi đầy Năng lượng!", "#fb923c");
            gameSfx.playCoin();
          }
        }
      }
    },
    [pushAnnouncement]
  );

  const startMatch = useCallback(
    (role: HeroRole) => {
      const cfg = HERO_CATALOG[role];
      const allyRoles: HeroRole[] = (["fighter", "mage", "marksman"] as HeroRole[]).filter(
        (r) => r !== role
      );

      const makeHero = (
        id: string,
        r: HeroRole,
        team: "blue" | "red",
        x: number,
        y: number,
        isPlayer = false
      ): ArenaActor => {
        const c = HERO_CATALOG[r];
        return {
          id,
          name: isPlayer ? d10GameStore.getProfile().playerName : `${c.roleLabel} ${team === "blue" ? "Xanh" : "Đỏ"}`,
          team,
          kind: "hero",
          heroRole: r,
          isPlayer,
          x,
          y,
          angle: team === "blue" ? 0 : Math.PI,
          hp: c.baseHp,
          maxHp: c.baseHp,
          mana: c.baseMana,
          maxMana: c.baseMana,
          shield: 0,
          atk: c.baseAtk,
          ap: 0,
          critChance: r === "marksman" ? 0.18 : 0.08,
          lifesteal: 0,
          range: c.baseRange,
          speed: c.baseSpeed,
          level: 1,
          xp: 0,
          primaryColor: c.primaryColor,
          cloakColor: team === "blue" ? c.cloakColor : "#991b1b",
          weaponColor: c.weaponColor,
          weaponKind: c.weaponKind,
          lastAtkAt: 0,
          atkAnimTimer: 0,
          respawnAt: 0,
          stunTimer: 0,
          hasteTimer: 0,
          inBush: false,
        };
      };

      const actors: ArenaActor[] = [
        // Nhà chính & 2 Trụ mỗi phe
        { id: "blue-nexus", name: "Nhà Chính Xanh", team: "blue", kind: "nexus", x: 155, y: LANE_CENTER_Y, angle: 0, hp: 2200, maxHp: 2200, mana: 0, maxMana: 0, shield: 0, atk: 75, ap: 0, critChance: 0, lifesteal: 0, range: 220, speed: 0, level: 1, xp: 0, primaryColor: "#2563eb", cloakColor: "#1d4ed8", weaponColor: "#60a5fa", lastAtkAt: 0, atkAnimTimer: 0, respawnAt: 0, stunTimer: 0, hasteTimer: 0, inBush: false },
        { id: "blue-t2", name: "Trụ Trong Xanh", team: "blue", kind: "turret", x: 430, y: LANE_CENTER_Y, angle: 0, hp: 1100, maxHp: 1100, mana: 0, maxMana: 0, shield: 0, atk: 62, ap: 0, critChance: 0, lifesteal: 0, range: 235, speed: 0, level: 1, xp: 0, primaryColor: "#0ea5e9", cloakColor: "#0284c7", weaponColor: "#7dd3fc", lastAtkAt: 0, atkAnimTimer: 0, respawnAt: 0, stunTimer: 0, hasteTimer: 0, inBush: false },
        { id: "blue-t1", name: "Trụ Ngoài Xanh", team: "blue", kind: "turret", x: 740, y: LANE_CENTER_Y, angle: 0, hp: 950, maxHp: 950, mana: 0, maxMana: 0, shield: 0, atk: 58, ap: 0, critChance: 0, lifesteal: 0, range: 235, speed: 0, level: 1, xp: 0, primaryColor: "#38bdf8", cloakColor: "#0284c7", weaponColor: "#bae6fd", lastAtkAt: 0, atkAnimTimer: 0, respawnAt: 0, stunTimer: 0, hasteTimer: 0, inBush: false },

        { id: "red-t1", name: "Trụ Ngoài Đỏ", team: "red", kind: "turret", x: WORLD_W - 740, y: LANE_CENTER_Y, angle: Math.PI, hp: 950, maxHp: 950, mana: 0, maxMana: 0, shield: 0, atk: 58, ap: 0, critChance: 0, lifesteal: 0, range: 235, speed: 0, level: 1, xp: 0, primaryColor: "#f87171", cloakColor: "#b91c1c", weaponColor: "#fecaca", lastAtkAt: 0, atkAnimTimer: 0, respawnAt: 0, stunTimer: 0, hasteTimer: 0, inBush: false },
        { id: "red-t2", name: "Trụ Trong Đỏ", team: "red", kind: "turret", x: WORLD_W - 430, y: LANE_CENTER_Y, angle: Math.PI, hp: 1100, maxHp: 1100, mana: 0, maxMana: 0, shield: 0, atk: 62, ap: 0, critChance: 0, lifesteal: 0, range: 235, speed: 0, level: 1, xp: 0, primaryColor: "#ef4444", cloakColor: "#991b1b", weaponColor: "#fca5a5", lastAtkAt: 0, atkAnimTimer: 0, respawnAt: 0, stunTimer: 0, hasteTimer: 0, inBush: false },
        { id: "red-nexus", name: "Nhà Chính Đỏ", team: "red", kind: "nexus", x: WORLD_W - 155, y: LANE_CENTER_Y, angle: Math.PI, hp: 2200, maxHp: 2200, mana: 0, maxMana: 0, shield: 0, atk: 75, ap: 0, critChance: 0, lifesteal: 0, range: 220, speed: 0, level: 1, xp: 0, primaryColor: "#dc2626", cloakColor: "#7f1d1d", weaponColor: "#f87171", lastAtkAt: 0, atkAnimTimer: 0, respawnAt: 0, stunTimer: 0, hasteTimer: 0, inBush: false },

        // Boss Rừng: Rồng Nguyên Tố & Bùa Đỏ
        { id: "boss-dragon", name: "Rồng Nguyên Tố", team: "neutral", kind: "dragon", x: DRAGON_POS.x, y: DRAGON_POS.y, angle: -Math.PI / 2, hp: 1200, maxHp: 1200, mana: 0, maxMana: 0, shield: 0, atk: 44, ap: 0, critChance: 0, lifesteal: 0, range: 145, speed: 0, level: 1, xp: 0, primaryColor: "#f59e0b", cloakColor: "#b45309", weaponColor: "#fde047", lastAtkAt: 0, atkAnimTimer: 0, respawnAt: 0, stunTimer: 0, hasteTimer: 0, inBush: false },
        { id: "boss-golem", name: "Khổng Lồ Bùa Đỏ", team: "neutral", kind: "golem", x: BUFF_GOLEM_POS.x, y: BUFF_GOLEM_POS.y, angle: Math.PI / 2, hp: 720, maxHp: 720, mana: 0, maxMana: 0, shield: 0, atk: 32, ap: 0, critChance: 0, lifesteal: 0, range: 110, speed: 0, level: 1, xp: 0, primaryColor: "#fb923c", cloakColor: "#c2410c", weaponColor: "#fed7aa", lastAtkAt: 0, atkAnimTimer: 0, respawnAt: 0, stunTimer: 0, hasteTimer: 0, inBush: false },

        // 3 Tướng Xanh
        makeHero("player", role, "blue", 300, LANE_CENTER_Y, true),
        makeHero("ally-1", allyRoles[0] ?? "mage", "blue", 310, LANE_CENTER_Y - 75),
        makeHero("ally-2", allyRoles[1] ?? "marksman", "blue", 310, LANE_CENTER_Y + 75),

        // 3 Tướng Đỏ
        makeHero("enemy-1", "fighter", "red", WORLD_W - 310, LANE_CENTER_Y),
        makeHero("enemy-2", "mage", "red", WORLD_W - 320, LANE_CENTER_Y - 75),
        makeHero("enemy-3", "marksman", "red", WORLD_W - 320, LANE_CENTER_Y + 75),
      ];

      stateRef.current = {
        actors,
        projectiles: [],
        vfx: [],
        floats: [],
        sparks: [],
        heroCfg: cfg,
        gold: 320,
        kills: 0,
        deaths: 0,
        blueKills: 0,
        redKills: 0,
        firstBloodDone: false,
        multiKillCount: 0,
        lastKillAt: 0,
        dragonBuffSec: 0,
        startTime: performance.now(),
        nextWaveAt: performance.now() + 900,
        cdQ: 0,
        cdW: 0,
        cdR: 0,
        cdHeal: 0,
        cdFlash: 0,
        shake: 0,
        camX: 0,
        camY: 160,
        ended: false,
      };
      setOwnedItems([]);
      setShopOpen(false);
      setEndInfo(null);
      setIsFullscreen(true);
      setPhase("playing");
      gameSfx.playVictory();
      pushAnnouncement("⚔️ CHÀO MỪNG ĐẾN ĐẤU TRƯỜNG D10!", "Đẩy lính · Ăn Rồng · Mua trang bị · Phá Nhà Chính!", "#38bdf8");
    },
    [pushAnnouncement]
  );

  const buyShopItem = useCallback((item: ArenaShopItem) => {
    const st = stateRef.current;
    if (!st || st.ended || st.gold < item.cost) return;
    const player = st.actors.find((a) => a.isPlayer);
    if (!player) return;

    setOwnedItems((prev) => {
      if (prev.length >= 6 || prev.includes(item.id)) return prev;
      st.gold -= item.cost;
      if (item.bonusAtk) player.atk += item.bonusAtk;
      if (item.bonusAp) player.ap += item.bonusAp;
      if (item.bonusHp) {
        player.maxHp += item.bonusHp;
        player.hp += item.bonusHp;
      }
      if (item.bonusSpeed) player.speed += item.bonusSpeed;
      if (item.bonusCrit) player.critChance = Math.min(0.85, player.critChance + item.bonusCrit);
      if (item.lifesteal) player.lifesteal = Math.min(0.5, player.lifesteal + item.lifesteal);
      gameSfx.playCoin();
      st.floats.push({ x: player.x, y: player.y - 38, text: `Đã mua ${item.icon}`, color: "#fde047", scale: 1.1, life: 1.2 });
      return [...prev, item.id];
    });
  }, []);

  const triggerBasicAttack = useCallback(() => {
    const st = stateRef.current;
    if (!st || st.ended) return;
    const player = st.actors.find((a) => a.isPlayer);
    if (!player || player.hp <= 0 || player.stunTimer > 0) return;
    const now = performance.now();
    if (now - player.lastAtkAt < st.heroCfg.atkCooldownMs) return;

    // Tìm mục tiêu trong tầm đánh (ưu tiên tướng địch -> lính/rồng -> trụ)
    let target: ArenaActor | null = null;
    let bestScore = 99999;
    for (const o of st.actors) {
      if (o.team === "blue" || o.hp <= 0) continue;
      if (o.inBush && Math.hypot(o.x - player.x, o.y - player.y) > 130) continue;
      const d = Math.hypot(o.x - player.x, o.y - player.y);
      if (d <= player.range + 45) {
        const prio = o.kind === "hero" ? d : o.kind === "turret" || o.kind === "nexus" ? d + 80 : d + 40;
        if (prio < bestScore) {
          bestScore = prio;
          target = o;
        }
      }
    }

    player.lastAtkAt = now;
    player.atkAnimTimer = 0.24;
    if (target) {
      player.angle = Math.atan2(target.y - player.y, target.x - player.x);
    }

    if (st.heroCfg.weaponKind === "sword") {
      gameSfx.playShoot(true);
      st.vfx.push({ x: player.x, y: player.y, maxR: player.range + 15, color: player.weaponColor, life: 1, kind: "slash", angle: player.angle });
      if (target) {
        applyHeroDamage(player, target, player.atk, true);
      }
    } else {
      gameSfx.playShoot(false);
      st.projectiles.push({
        x: player.x + Math.cos(player.angle) * 20,
        y: player.y + Math.sin(player.angle) * 20,
        vx: Math.cos(player.angle) * 620,
        vy: Math.sin(player.angle) * 620,
        team: "blue",
        ownerId: player.id,
        damage: player.atk,
        radius: st.heroCfg.weaponKind === "staff" ? 8 : 5,
        color: player.weaponColor,
        trailColor: st.heroCfg.glowColor,
        pierce: false,
        aoeRadius: 0,
        distLeft: player.range + 90,
        hitIds: new Set<string>(),
      });
    }
  }, [applyHeroDamage]);

  const castSkill = useCallback(
    (slot: "Q" | "W" | "R" | "HEAL" | "FLASH") => {
      const st = stateRef.current;
      if (!st || st.ended) return;
      const player = st.actors.find((a) => a.isPlayer);
      if (!player || player.hp <= 0 || player.stunTimer > 0) return;

      const [skQ, skW, skR] = st.heroCfg.skills;

      if (slot === "HEAL") {
        if (st.cdHeal > 0) return;
        st.cdHeal = 18;
        const healAmt = Math.round(player.maxHp * 0.28);
        player.hp = Math.min(player.maxHp, player.hp + healAmt);
        player.hasteTimer = 2.2;
        st.vfx.push({ x: player.x, y: player.y, maxR: 64, color: "#4ade80", life: 1, kind: "ring" });
        st.floats.push({ x: player.x, y: player.y - 30, text: `+${healAmt} HP`, color: "#4ade80", scale: 1.1, life: 1.1 });
        gameSfx.playCoin();
        return;
      }

      if (slot === "FLASH") {
        if (st.cdFlash > 0) return;
        st.cdFlash = 16;
        st.vfx.push({ x: player.x, y: player.y, maxR: 48, color: "#fde047", life: 1, kind: "ring" });
        player.x = Math.min(WORLD_W - 60, Math.max(60, player.x + Math.cos(player.angle) * 165));
        player.y = Math.min(WORLD_H - 60, Math.max(60, player.y + Math.sin(player.angle) * 165));
        st.vfx.push({ x: player.x, y: player.y, maxR: 56, color: "#fde047", life: 1, kind: "ring" });
        gameSfx.playJump();
        return;
      }

      // Tự hướng về tướng địch gần nhất khi tung chiêu
      let aimTarget: ArenaActor | null = null;
      let bestD = 420;
      for (const o of st.actors) {
        if (o.team === "blue" || o.hp <= 0) continue;
        const d = Math.hypot(o.x - player.x, o.y - player.y);
        if (d < bestD && o.kind === "hero") {
          bestD = d;
          aimTarget = o;
        }
      }
      if (aimTarget) {
        player.angle = Math.atan2(aimTarget.y - player.y, aimTarget.x - player.x);
      }

      if (slot === "Q" && st.cdQ <= 0 && player.mana >= skQ.manaCost) {
        st.cdQ = skQ.cooldownSec;
        player.mana -= skQ.manaCost;
        gameSfx.playSkill();
        const power = player.atk * 1.45 + player.ap;

        if (st.heroCfg.id === "fighter") {
          st.vfx.push({ x: player.x, y: player.y, maxR: 135, color: skQ.color, life: 1, kind: "ring" });
          for (const e of st.actors) {
            if (e.team !== "blue" && e.hp > 0 && Math.hypot(e.x - player.x, e.y - player.y) <= 145) {
              applyHeroDamage(player, e, power, true);
            }
          }
        } else if (st.heroCfg.id === "mage") {
          st.projectiles.push({
            x: player.x,
            y: player.y,
            vx: Math.cos(player.angle) * 540,
            vy: Math.sin(player.angle) * 540,
            team: "blue",
            ownerId: player.id,
            damage: power * 1.15,
            radius: 13,
            color: "#e879f9",
            trailColor: "#a855f7",
            pierce: false,
            aoeRadius: 85,
            distLeft: 440,
            hitIds: new Set<string>(),
          });
        } else {
          for (const spread of [-0.22, 0, 0.22]) {
            const a = player.angle + spread;
            st.projectiles.push({
              x: player.x,
              y: player.y,
              vx: Math.cos(a) * 680,
              vy: Math.sin(a) * 680,
              team: "blue",
              ownerId: player.id,
              damage: power * 0.85,
              radius: 7,
              color: "#38bdf8",
              trailColor: "#0ea5e9",
              pierce: true,
              aoeRadius: 0,
              distLeft: 380,
              hitIds: new Set<string>(),
            });
          }
        }
      } else if (slot === "W" && st.cdW <= 0 && player.mana >= skW.manaCost) {
        st.cdW = skW.cooldownSec;
        player.mana -= skW.manaCost;
        gameSfx.playJump();

        if (st.heroCfg.id === "fighter") {
          player.x = Math.min(WORLD_W - 60, Math.max(60, player.x + Math.cos(player.angle) * 140));
          player.y = Math.min(WORLD_H - 60, Math.max(60, player.y + Math.sin(player.angle) * 140));
          player.shield += 165 + player.level * 15;
          st.vfx.push({ x: player.x, y: player.y, maxR: 72, color: "#38bdf8", life: 1, kind: "ring" });
        } else if (st.heroCfg.id === "mage") {
          const heal = 155 + player.ap;
          player.hp = Math.min(player.maxHp, player.hp + heal);
          player.hasteTimer = 2.6;
          st.vfx.push({ x: player.x, y: player.y, maxR: 78, color: "#34d399", life: 1, kind: "ring" });
          st.floats.push({ x: player.x, y: player.y - 32, text: `+${heal} HP`, color: "#4ade80", scale: 1.15, life: 1.1 });
        } else {
          player.x = Math.min(WORLD_W - 60, Math.max(60, player.x + Math.cos(player.angle) * 125));
          player.y = Math.min(WORLD_H - 60, Math.max(60, player.y + Math.sin(player.angle) * 125));
          player.hasteTimer = 2.5;
          st.vfx.push({ x: player.x, y: player.y, maxR: 60, color: "#fde047", life: 1, kind: "ring" });
        }
      } else if (slot === "R" && st.cdR <= 0 && player.mana >= skR.manaCost) {
        st.cdR = skR.cooldownSec;
        player.mana -= skR.manaCost;
        st.shake = 12;
        gameSfx.playBoom();
        const ultPower = player.atk * 2.5 + player.ap * 1.8 + player.level * 18;

        if (st.heroCfg.id === "fighter") {
          const cx = player.x + Math.cos(player.angle) * 85;
          const cy = player.y + Math.sin(player.angle) * 85;
          st.vfx.push({ x: cx, y: cy, maxR: 165, color: "#ef4444", life: 1.2, kind: "meteor" });
          for (const e of st.actors) {
            if (e.team !== "blue" && e.hp > 0 && Math.hypot(e.x - cx, e.y - cy) <= 170) {
              applyHeroDamage(player, e, ultPower, true);
              e.stunTimer = Math.max(e.stunTimer, 1.4);
            }
          }
        } else if (st.heroCfg.id === "mage") {
          const cx = aimTarget ? aimTarget.x : player.x + Math.cos(player.angle) * 190;
          const cy = aimTarget ? aimTarget.y : player.y + Math.sin(player.angle) * 190;
          st.vfx.push({ x: cx, y: cy, maxR: 185, color: "#ec4899", life: 1.3, kind: "meteor" });
          for (const e of st.actors) {
            if (e.team !== "blue" && e.hp > 0 && Math.hypot(e.x - cx, e.y - cy) <= 190) {
              applyHeroDamage(player, e, ultPower, false);
              e.stunTimer = Math.max(e.stunTimer, 1.1);
            }
          }
        } else {
          st.projectiles.push({
            x: player.x,
            y: player.y,
            vx: Math.cos(player.angle) * 840,
            vy: Math.sin(player.angle) * 840,
            team: "blue",
            ownerId: player.id,
            damage: ultPower,
            radius: 18,
            color: "#f97316",
            trailColor: "#fde047",
            pierce: true,
            aoeRadius: 65,
            distLeft: 760,
            hitIds: new Set<string>(),
          });
        }
      }
    },
    [applyHeroDamage]
  );

  // Phím tắt PC (WASD di chuyển, Space đánh thường, Q/W/R chiêu, D hồi máu, F tốc biến)
  useEffect(() => {
    if (phase !== "playing") return;
    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;
      if (k === " ") {
        e.preventDefault();
        attackHoldRef.current = true;
      }
      if (k === "q") castSkill("Q");
      if (k === "w" && !keysRef.current["arrowup"]) {
        // Lưu ý: W di chuyển nếu dùng WASD, dùng phím 1/2/3 hoặc J/K/L cho chiêu trên PC cũng hỗ trợ!
      }
      if (k === "1" || k === "j") castSkill("Q");
      if (k === "2" || k === "k") castSkill("W");
      if (k === "3" || k === "l" || k === "r") castSkill("R");
      if (k === "4" || k === "h") castSkill("HEAL");
      if (k === "f") castSkill("FLASH");
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current[k] = false;
      if (k === " ") attackHoldRef.current = false;
    };
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [phase, castSkill]);

  // Vòng lặp MOBA 60fps
  useEffect(() => {
    if (phase !== "playing") return;
    let rafId = 0;
    let last = performance.now();
    let hudSyncAt = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const st = stateRef.current;
      const canvas = canvasRef.current;
      if (!st || !canvas) {
        rafId = requestAnimationFrame(loop);
        return;
      }

      // Tự khớp kích thước canvas theo viewport
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(320, Math.round(rect.width));
      const targetH = Math.max(240, Math.round(rect.height));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      const cw = canvas.width;
      const ch = canvas.height;

      const player = st.actors.find((a) => a.isPlayer)!;

      if (!st.ended) {
        st.cdQ = Math.max(0, st.cdQ - dt);
        st.cdW = Math.max(0, st.cdW - dt);
        st.cdR = Math.max(0, st.cdR - dt);
        st.cdHeal = Math.max(0, st.cdHeal - dt);
        st.cdFlash = Math.max(0, st.cdFlash - dt);
        st.dragonBuffSec = Math.max(0, st.dragonBuffSec - dt);
        st.shake = Math.max(0, st.shake - dt * 28);
        st.gold += dt * 4.5; // Vàng tự tăng chuẩn Liên Quân

        // Lên cấp tự động
        if (player.xp >= player.level * 120 && player.level < 15) {
          player.xp -= player.level * 120;
          player.level += 1;
          player.maxHp += st.heroCfg.hpPerLevel;
          player.hp = Math.min(player.maxHp, player.hp + st.heroCfg.hpPerLevel + 40);
          player.atk += st.heroCfg.atkPerLevel;
          st.vfx.push({ x: player.x, y: player.y, maxR: 70, color: "#fde047", life: 1, kind: "ring" });
          st.floats.push({ x: player.x, y: player.y - 44, text: `LEVEL UP! Lv.${player.level}`, color: "#fde047", scale: 1.2, life: 1.4 });
          gameSfx.playCoin();
        }

        // Sinh đợt lính mỗi 8 giây
        if (now >= st.nextWaveAt) {
          st.nextWaveAt = now + 8000;
          for (let i = 0; i < 3; i++) {
            const oy = (i - 1) * 34;
            st.actors.push({
              id: `bm-${now}-${i}`,
              name: "Lính Xanh",
              team: "blue",
              kind: "minion",
              x: 240,
              y: LANE_CENTER_Y + oy,
              angle: 0,
              hp: 155,
              maxHp: 155,
              mana: 0,
              maxMana: 0,
              shield: 0,
              atk: 16,
              ap: 0,
              critChance: 0,
              lifesteal: 0,
              range: i === 2 ? 120 : 48,
              speed: 98,
              level: 1,
              xp: 0,
              primaryColor: "#60a5fa",
              cloakColor: "#1d4ed8",
              weaponColor: "#bae6fd",
              lastAtkAt: 0,
              atkAnimTimer: 0,
              respawnAt: 0,
              stunTimer: 0,
              hasteTimer: 0,
              inBush: false,
            });
            st.actors.push({
              id: `rm-${now}-${i}`,
              name: "Lính Đỏ",
              team: "red",
              kind: "minion",
              x: WORLD_W - 240,
              y: LANE_CENTER_Y + oy,
              angle: Math.PI,
              hp: 155,
              maxHp: 155,
              mana: 0,
              maxMana: 0,
              shield: 0,
              atk: 16,
              ap: 0,
              critChance: 0,
              lifesteal: 0,
              range: i === 2 ? 120 : 48,
              speed: 98,
              level: 1,
              xp: 0,
              primaryColor: "#f87171",
              cloakColor: "#991b1b",
              weaponColor: "#fecaca",
              lastAtkAt: 0,
              atkAnimTimer: 0,
              respawnAt: 0,
              stunTimer: 0,
              hasteTimer: 0,
              inBush: false,
            });
          }
        }

        // Di chuyển người chơi (Joystick 360° + WASD/Arrows)
        if (player.hp > 0 && player.stunTimer <= 0) {
          let mx = joyRef.current.dx;
          let my = joyRef.current.dy;
          if (keysRef.current["a"] || keysRef.current["arrowleft"]) mx -= 1;
          if (keysRef.current["d"] || keysRef.current["arrowright"]) mx += 1;
          if (keysRef.current["w"] || keysRef.current["arrowup"]) my -= 1;
          if (keysRef.current["s"] || keysRef.current["arrowdown"]) my += 1;
          const mLen = Math.hypot(mx, my);
          if (mLen > 0.06) {
            const spd = player.speed * (player.hasteTimer > 0 ? 1.38 : 1);
            player.x = Math.min(WORLD_W - 45, Math.max(45, player.x + (mx / mLen) * spd * dt));
            player.y = Math.min(WORLD_H - 45, Math.max(45, player.y + (my / mLen) * spd * dt));
            player.angle = Math.atan2(my, mx);
          }
          if (attackHoldRef.current) {
            triggerBasicAttack();
          }
        }

        // Cập nhật toàn bộ thực thể
        for (const a of st.actors) {
          a.atkAnimTimer = Math.max(0, a.atkAnimTimer - dt);
          a.stunTimer = Math.max(0, a.stunTimer - dt);
          a.hasteTimer = Math.max(0, a.hasteTimer - dt);

          if (a.hp <= 0) {
            if (a.respawnAt > 0 && now >= a.respawnAt) {
              a.hp = a.maxHp;
              a.mana = a.maxMana;
              a.respawnAt = 0;
              if (a.kind === "hero") {
                a.x = a.team === "blue" ? 210 : WORLD_W - 210;
                a.y = LANE_CENTER_Y;
              }
            }
            continue;
          }

          a.inBush = a.kind === "hero" && isPointInBush(a.x, a.y);

          if (a.kind === "hero") {
            a.mana = Math.min(a.maxMana, a.mana + dt * 14);
            // Hồi máu nhanh tại Tế Đàn
            if ((a.team === "blue" && a.x < 245) || (a.team === "red" && a.x > WORLD_W - 245)) {
              a.hp = Math.min(a.maxHp, a.hp + dt * 110);
              a.mana = Math.min(a.maxMana, a.mana + dt * 60);
            }
          }

          if (a.isPlayer || a.stunTimer > 0) continue;

          // Boss rừng chỉ phản đòn khi bị tấn công hoặc địch đứng sát
          if (a.team === "neutral") {
            let nearHero: ArenaActor | null = null;
            let nd = a.range;
            for (const o of st.actors) {
              if (o.kind !== "hero" || o.hp <= 0) continue;
              const d = Math.hypot(o.x - a.x, o.y - a.y);
              if (d < nd) {
                nd = d;
                nearHero = o;
              }
            }
            if (nearHero && a.hp < a.maxHp && now - a.lastAtkAt > 1100) {
              a.lastAtkAt = now;
              a.atkAnimTimer = 0.28;
              applyHeroDamage(a, nearHero, a.atk, false);
            }
            continue;
          }

          // AI cho Lính, Trụ, Tướng đồng minh & địch
          let target: ArenaActor | null = null;
          let bestDist = a.kind === "turret" || a.kind === "nexus" ? a.range : 9999;
          for (const o of st.actors) {
            if (o.team === a.team || o.team === "neutral" || o.hp <= 0) continue;
            if (o.inBush && Math.hypot(o.x - a.x, o.y - a.y) > 125) continue;
            const d = Math.hypot(o.x - a.x, o.y - a.y);
            // Trụ ưu tiên lính trước tướng (chuẩn Liên Quân!)
            const effectiveD =
              (a.kind === "turret" || a.kind === "nexus") && o.kind === "hero" ? d + 90 : d;
            if (d <= bestDist && effectiveD < bestDist + 120) {
              bestDist = d;
              target = o;
            }
          }

          a.targetId = target?.id;

          if (a.speed > 0) {
            // Tướng AI lùi về nếu quá thấp máu
            if (a.kind === "hero" && a.hp < a.maxHp * 0.26) {
              const homeX = a.team === "blue" ? 180 : WORLD_W - 180;
              const ang = Math.atan2(LANE_CENTER_Y - a.y, homeX - a.x);
              a.angle = ang;
              a.x += Math.cos(ang) * a.speed * 0.85 * dt;
              a.y += Math.sin(ang) * a.speed * 0.85 * dt;
            } else if (target && bestDist > a.range - 12) {
              const ang = Math.atan2(target.y - a.y, target.x - a.x);
              a.angle = ang;
              a.x += Math.cos(ang) * a.speed * 0.82 * dt;
              a.y += Math.sin(ang) * a.speed * 0.82 * dt;
            } else if (!target) {
              const dir = a.team === "blue" ? 1 : -1;
              a.angle = dir > 0 ? 0 : Math.PI;
              a.x += dir * a.speed * 0.82 * dt;
              a.y += (LANE_CENTER_Y - a.y) * dt * 1.4;
            }
          }

          if (target && bestDist <= a.range && now - a.lastAtkAt > (a.kind === "turret" ? 1050 : 880)) {
            a.lastAtkAt = now;
            a.atkAnimTimer = 0.24;
            a.angle = Math.atan2(target.y - a.y, target.x - a.x);
            if (a.range > 95) {
              st.projectiles.push({
                x: a.x,
                y: a.y,
                vx: Math.cos(a.angle) * 520,
                vy: Math.sin(a.angle) * 520,
                team: a.team,
                ownerId: a.id,
                damage: a.atk,
                radius: a.kind === "turret" ? 8 : 5,
                color: a.weaponColor,
                trailColor: a.primaryColor,
                pierce: false,
                aoeRadius: 0,
                distLeft: a.range + 70,
                hitIds: new Set<string>(),
              });
            } else {
              applyHeroDamage(a, target, a.atk, false);
            }
          }
        }

        // Cập nhật đạn & chiêu bay
        const nextProj: Projectile[] = [];
        for (const p of st.projectiles) {
          const stepX = p.vx * dt;
          const stepY = p.vy * dt;
          p.x += stepX;
          p.y += stepY;
          p.distLeft -= Math.hypot(stepX, stepY);
          if (p.distLeft <= 0) continue;

          const owner = st.actors.find((a) => a.id === p.ownerId);
          let consumed = false;
          for (const target of st.actors) {
            if (target.team === p.team || target.hp <= 0 || p.hitIds.has(target.id)) continue;
            const hitR = target.kind === "nexus" ? 44 : target.kind === "turret" || target.kind === "dragon" ? 32 : target.kind === "hero" ? 22 : 14;
            if (Math.hypot(p.x - target.x, p.y - target.y) <= hitR + p.radius) {
              p.hitIds.add(target.id);
              if (owner) {
                if (p.aoeRadius > 0) {
                  st.vfx.push({ x: p.x, y: p.y, maxR: p.aoeRadius, color: p.color, life: 1, kind: "ring" });
                  for (const splash of st.actors) {
                    if (splash.team !== p.team && splash.hp > 0 && Math.hypot(splash.x - p.x, splash.y - p.y) <= p.aoeRadius) {
                      applyHeroDamage(owner, splash, p.damage, owner.isPlayer);
                    }
                  }
                } else {
                  applyHeroDamage(owner, target, p.damage, owner.isPlayer);
                }
              }
              if (!p.pierce) {
                consumed = true;
                break;
              }
            }
          }
          if (!consumed) nextProj.push(p);
        }
        st.projectiles = nextProj;

        // Dọn lính & trụ nổ
        st.actors = st.actors.filter(
          (a) => a.hp > 0 || a.kind === "hero" || a.kind === "nexus" || a.kind === "dragon" || a.kind === "golem"
        );

        // Kiểm tra kết thúc trận
        const blueNexus = st.actors.find((a) => a.id === "blue-nexus");
        const redNexus = st.actors.find((a) => a.id === "red-nexus");
        if (!blueNexus || !redNexus || blueNexus.hp <= 0 || redNexus.hp <= 0) {
          st.ended = true;
          const won = (redNexus?.hp ?? 0) <= 0;
          if (won) gameSfx.playVictory();
          const rew = d10GameStore.recordArenaResult(won, st.kills);
          const rk = getArenaRankInfo(rew.nextPoints);
          setEndInfo({
            won,
            kills: st.kills,
            deaths: st.deaths,
            coins: rew.coins,
            xp: rew.xp,
            pointDelta: rew.pointDelta,
            rankLabel: `${rk.badge} ${rk.tierName} (${rew.nextPoints} LP)`,
          });
          setPhase("ended");
        }
      }

      // Camera mượt theo tướng
      const desiredCamX = Math.min(WORLD_W - cw, Math.max(0, player.x - cw / 2));
      const desiredCamY = Math.min(WORLD_H - ch, Math.max(0, player.y - ch / 2));
      st.camX += (desiredCamX - st.camX) * Math.min(1, dt * 8);
      st.camY += (desiredCamY - st.camY) * Math.min(1, dt * 8);

      const shakeX = st.shake > 0 ? (Math.random() - 0.5) * st.shake : 0;
      const shakeY = st.shake > 0 ? (Math.random() - 0.5) * st.shake : 0;

      // ==================== RENDER ĐỒ HỌA MOBA 2.5D CHUẨN LIÊN QUÂN ====================
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#14261f";
        ctx.fillRect(0, 0, cw, ch);

        ctx.save();
        ctx.translate(-st.camX + shakeX, -st.camY + shakeY);

        // 1. Nền bản đồ đá cổ chạm khắc 2.5D đã dựng sẵn
        if (staticMapRef.current) {
          ctx.drawImage(staticMapRef.current, 0, 0);
        }

        // 2. Vệt sóng nước sông chuyển động mượt (chỉ hiện phần sông ngoài cầu đá)
        ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
        ctx.lineWidth = 2.5;
        const waveShift = (now * 0.045) % 90;
        for (let wy = 40 + waveShift; wy < WORLD_H - 40; wy += 90) {
          if (wy > LANE_Y_TOP - 22 && wy < LANE_Y_BOT + 22) continue;
          const sway = Math.sin(wy * 0.008) * 14;
          ctx.beginPath();
          ctx.moveTo(RIVER_X_LEFT + 18 + sway, wy);
          ctx.quadraticCurveTo(1100 + sway, wy + 12, RIVER_X_RIGHT - 18 + sway, wy);
          ctx.stroke();
        }

        // 3. Vòng tầm đánh xanh ngọc mờ xung quanh tướng người chơi (giống ảnh 1 Liên Quân!)
        if (player.hp > 0) {
          ctx.save();
          ctx.translate(player.x, player.y + 4);
          ctx.scale(1, 0.78);
          ctx.fillStyle = "rgba(56, 189, 248, 0.06)";
          ctx.beginPath();
          ctx.arc(0, 0, player.range, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(125, 211, 252, 0.34)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, player.range, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // 4. Vòng cảnh báo tầm trụ địch & tia laser khi bị nhắm
        for (const t of st.actors) {
          if (t.kind !== "turret" || t.hp <= 0) continue;
          const distP = Math.hypot(player.x - t.x, player.y - t.y);
          if (t.team === "red" && distP < t.range + 110) {
            const targetingPlayer = t.targetId === player.id;
            ctx.save();
            ctx.translate(t.x, t.y + 6);
            ctx.scale(1, 0.78);
            ctx.strokeStyle = targetingPlayer
              ? "rgba(239, 68, 68, 0.9)"
              : "rgba(251, 191, 36, 0.45)";
            ctx.lineWidth = targetingPlayer ? 3.5 : 2;
            ctx.setLineDash([10, 7]);
            ctx.beginPath();
            ctx.arc(0, 0, t.range, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            ctx.restore();

            if (targetingPlayer) {
              ctx.strokeStyle = "rgba(239, 68, 68, 0.85)";
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.moveTo(t.x, t.y - 62);
              ctx.lineTo(player.x, player.y - 26);
              ctx.stroke();
            }
          }
        }

        // 5. Vẽ nhân vật, lính, trụ, Rồng theo chiều sâu Y-sort (người đứng thấp hơn chồng lên trước)
        const sprites = spritesRef.current;
        const sortedActors = [...st.actors]
          .filter((a) => a.hp > 0)
          .sort((a, b) => a.y - b.y);

        for (const a of sortedActors) {
          if (
            a.team === "red" &&
            a.inBush &&
            Math.hypot(a.x - player.x, a.y - player.y) > 135
          ) {
            continue;
          }

          ctx.save();
          if (a.inBush) ctx.globalAlpha = 0.56;

          // Bóng đổ nghiêng 3/4 dưới chân
          ctx.fillStyle = "rgba(3, 8, 18, 0.52)";
          const shadowW =
            a.kind === "nexus"
              ? 48
              : a.kind === "dragon"
                ? 44
                : a.kind === "turret"
                  ? 34
                  : a.kind === "hero"
                    ? 24
                    : 13;
          ctx.beginPath();
          ctx.ellipse(a.x, a.y + 8, shadowW, shadowW * 0.44, 0, 0, Math.PI * 2);
          ctx.fill();

          // Vòng hào quang chân tướng chuẩn Liên Quân
          if (a.kind === "hero") {
            ctx.save();
            ctx.translate(a.x, a.y + 8);
            ctx.scale(1, 0.52);
            ctx.strokeStyle =
              a.team === "blue" && st.dragonBuffSec > 0
                ? "#f59e0b"
                : a.isPlayer
                  ? "#4ade80"
                  : a.team === "blue"
                    ? "#38bdf8"
                    : "#f87171";
            ctx.lineWidth = a.isPlayer ? 4 : 3;
            ctx.beginPath();
            ctx.arc(0, 0, 28, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }

          // Chọn Sprite 3/4 đứng toàn thân tương ứng
          let spriteCanvas: HTMLCanvasElement | null = null;
          let drawH = 84;
          if (a.kind === "hero") {
            const roleKey = a.heroRole ?? "fighter";
            spriteCanvas = sprites ? sprites[roleKey] : null;
            drawH = a.isPlayer ? 92 : 84;
          } else if (a.kind === "turret") {
            spriteCanvas = sprites
              ? a.team === "blue"
                ? sprites.turretBlue
                : sprites.turretRed
              : null;
            drawH = 112;
          } else if (a.kind === "nexus") {
            spriteCanvas = sprites
              ? a.team === "blue"
                ? sprites.turretBlue
                : sprites.turretRed
              : null;
            drawH = 142;
          } else if (a.kind === "dragon") {
            spriteCanvas = sprites?.dragon ?? null;
            drawH = 128;
          } else if (a.kind === "minion") {
            spriteCanvas = sprites
              ? a.team === "blue"
                ? sprites.minionBlue
                : sprites.minionRed
              : null;
            drawH = 48;
          }

          if (spriteCanvas && spriteCanvas.width > 0 && spriteCanvas.height > 0) {
            const aspect = spriteCanvas.width / spriteCanvas.height;
            const drawW = drawH * aspect;
            const facingLeft = Math.cos(a.angle) < -0.05;
            const isMoving =
              a.kind === "hero" || a.kind === "minion"
                ? a.speed > 0 && a.stunTimer <= 0
                : false;
            const bob =
              a.kind === "dragon"
                ? Math.sin(now / 260) * 8 - 10
                : isMoving
                  ? -Math.abs(Math.sin(now / 120 + a.x * 0.04)) * 4
                  : 0;
            const lungeX = a.atkAnimTimer > 0 ? Math.cos(a.angle) * 10 : 0;
            const lungeY = a.atkAnimTimer > 0 ? Math.sin(a.angle) * 6 : 0;

            ctx.save();
            ctx.translate(a.x + lungeX, a.y + 12 + bob + lungeY);
            if (facingLeft && a.kind !== "turret" && a.kind !== "nexus") {
              ctx.scale(-1, 1);
            }
            if (a.atkAnimTimer > 0 && a.kind === "hero") {
              ctx.rotate(0.14);
            }
            ctx.drawImage(spriteCanvas, -drawW / 2, -drawH, drawW, drawH);
            ctx.restore();

            // Vòng khiên năng lượng khi bật W
            if (a.shield > 0) {
              ctx.strokeStyle = "#7dd3fc";
              ctx.lineWidth = 3;
              ctx.beginPath();
              ctx.arc(a.x, a.y - drawH * 0.42, 34, 0, Math.PI * 2);
              ctx.stroke();
            }
          } else {
            // Dự phòng cho Bùa Đỏ (Golem) hoặc khi sprite đang tải
            ctx.fillStyle = a.primaryColor;
            ctx.beginPath();
            ctx.arc(a.x, a.y - 18, a.kind === "golem" ? 26 : 16, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 3;
            ctx.stroke();
          }

          ctx.globalAlpha = 1;

          // Thanh máu + Khung cấp độ lục giác chuẩn Liên Quân (như 2 ảnh mẫu!)
          const barW =
            a.kind === "nexus"
              ? 104
              : a.kind === "turret" || a.kind === "dragon"
                ? 82
                : a.kind === "hero"
                  ? 76
                  : 32;
          const barH = a.kind === "hero" ? 8 : 5;
          const topOffset =
            a.kind === "nexus"
              ? 144
              : a.kind === "dragon"
                ? 154
                : a.kind === "turret"
                  ? 114
                  : a.kind === "hero"
                    ? 96
                    : 48;
          const barY = a.y - topOffset;

          // Tên tướng trên thanh máu
          if (a.kind === "hero" || a.kind === "dragon") {
            ctx.font = "bold 10.5px sans-serif";
            ctx.textAlign = "center";
            ctx.strokeStyle = "rgba(2,6,23,0.9)";
            ctx.lineWidth = 3;
            ctx.strokeText(a.name, a.x, barY - 5);
            ctx.fillStyle = a.isPlayer ? "#fef08a" : "#f8fafc";
            ctx.fillText(a.name, a.x, barY - 5);
          }

          // Nền khung thanh máu tối
          ctx.fillStyle = "rgba(6, 12, 24, 0.92)";
          ctx.fillRect(a.x - barW / 2 - 2, barY - 2, barW + 4, barH + (a.kind === "hero" ? 7 : 4));

          // Thanh HP
          const hpColor = a.isPlayer
            ? "#22c55e"
            : a.team === "blue"
              ? "#3b82f6"
              : a.team === "neutral"
                ? "#f59e0b"
                : "#ef4444";
          ctx.fillStyle = hpColor;
          ctx.fillRect(a.x - barW / 2, barY, barW * Math.max(0, a.hp / a.maxHp), barH);

          if (a.kind === "hero") {
            // Vạch chia HP đều nhau kiểu Liên Quân
            ctx.fillStyle = "rgba(2, 6, 23, 0.65)";
            const ticks = Math.max(3, Math.floor(a.maxHp / 150));
            for (let k = 1; k < ticks; k++) {
              ctx.fillRect(a.x - barW / 2 + (barW * k) / ticks, barY, 1.2, barH);
            }
            // Thanh Mana xanh dương
            ctx.fillStyle = "#0f172a";
            ctx.fillRect(a.x - barW / 2, barY + barH + 1, barW, 3);
            ctx.fillStyle = "#38bdf8";
            ctx.fillRect(
              a.x - barW / 2,
              barY + barH + 1,
              barW * Math.max(0, a.mana / a.maxMana),
              3
            );

            // Huy hiệu Cấp độ hình Lục giác bên trái (chuẩn Liên Quân!)
            const hx = a.x - barW / 2 - 11;
            const hy = barY + 5;
            const hr = 10;
            ctx.fillStyle = "#1e293b";
            ctx.beginPath();
            for (let k = 0; k < 6; k++) {
              const ang = (Math.PI / 3) * k - Math.PI / 6;
              const px = hx + Math.cos(ang) * hr;
              const py = hy + Math.sin(ang) * hr;
              if (k === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 1.5;
            ctx.stroke();

            ctx.fillStyle = "#ffffff";
            ctx.font = "900 10px sans-serif";
            ctx.textAlign = "center";
            ctx.fillText(String(a.level), hx, hy + 3.5);
          }

          ctx.restore();
        }

        // Đạn & Chiêu thức đang bay (có đuôi ánh sáng)
        for (const p of st.projectiles) {
          ctx.strokeStyle = p.trailColor;
          ctx.lineWidth = p.radius * 1.4;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
          ctx.stroke();

          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
          ctx.fill();
        }

        // Hiệu ứng chiêu thức (Sóng kiếm / Vòng nổ / Thiên thạch)
        st.vfx = st.vfx.filter((v) => v.life > 0);
        for (const v of st.vfx) {
          v.life -= dt * 2.4;
          const prog = Math.min(1, 1 - v.life);
          ctx.save();
          ctx.globalAlpha = Math.max(0, v.life);
          if (v.kind === "slash") {
            ctx.strokeStyle = v.color;
            ctx.lineWidth = 8;
            ctx.beginPath();
            ctx.arc(v.x, v.y, v.maxR * 0.72, (v.angle ?? 0) - 0.9, (v.angle ?? 0) + 0.9);
            ctx.stroke();
          } else if (v.kind === "meteor") {
            ctx.fillStyle = v.color;
            ctx.globalAlpha = Math.max(0, v.life * 0.32);
            ctx.beginPath();
            ctx.arc(v.x, v.y, v.maxR * (0.4 + prog * 0.6), 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = Math.max(0, v.life);
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 5;
            ctx.stroke();
          } else {
            ctx.strokeStyle = v.color;
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(v.x, v.y, v.maxR * (0.25 + prog * 0.75), 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Tia lửa va chạm
        st.sparks = st.sparks.filter((s) => s.life > 0);
        for (const s of st.sparks) {
          s.x += s.vx * dt;
          s.y += s.vy * dt;
          s.life -= dt * 2.6;
          ctx.globalAlpha = Math.max(0, s.life);
          ctx.fillStyle = s.color;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Số sát thương & Vàng bay lên
        st.floats = st.floats.filter((f) => f.life > 0);
        for (const f of st.floats) {
          f.y -= dt * 42;
          f.life -= dt * 1.15;
          ctx.globalAlpha = Math.max(0, f.life);
          ctx.font = `900 ${Math.round(13 * f.scale)}px sans-serif`;
          ctx.textAlign = "center";
          ctx.strokeStyle = "#020617";
          ctx.lineWidth = 3;
          ctx.strokeText(f.text, f.x, f.y);
          ctx.fillStyle = f.color;
          ctx.fillText(f.text, f.x, f.y);
        }
        ctx.globalAlpha = 1;
        ctx.restore();

        // ==================== MINIMAP GÓC TRÁI TRÊN ====================
        const mmW = 114;
        const mmH = 58;
        const mmX = 10;
        const mmY = 46;
        ctx.fillStyle = "rgba(2, 6, 23, 0.78)";
        ctx.fillRect(mmX, mmY, mmW, mmH);
        ctx.strokeStyle = "rgba(148,163,184,0.45)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mmX, mmY, mmW, mmH);

        // Đường giữa & sông trên minimap
        ctx.fillStyle = "rgba(71,85,105,0.6)";
        ctx.fillRect(mmX + 4, mmY + mmH * 0.36, mmW - 8, mmH * 0.28);
        ctx.fillStyle = "rgba(56,189,248,0.45)";
        ctx.fillRect(mmX + mmW * 0.47, mmY + 2, mmW * 0.06, mmH - 4);

        for (const a of st.actors) {
          if (a.hp <= 0) continue;
          const dx = mmX + (a.x / WORLD_W) * mmW;
          const dy = mmY + (a.y / WORLD_H) * mmH;
          ctx.fillStyle =
            a.isPlayer
              ? "#fde047"
              : a.team === "neutral"
                ? "#f59e0b"
                : a.team === "blue"
                  ? "#38bdf8"
                  : "#ef4444";
          ctx.beginPath();
          ctx.arc(dx, dy, a.kind === "hero" || a.kind === "dragon" ? 3.2 : 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (now - hudSyncAt > 120) {
        hudSyncAt = now;
        setHud({
          hp: Math.max(0, Math.round(player.hp)),
          maxHp: Math.round(player.maxHp),
          mana: Math.round(player.mana),
          maxMana: Math.round(player.maxMana),
          shield: Math.round(player.shield),
          level: player.level,
          gold: Math.floor(st.gold),
          kills: st.kills,
          deaths: st.deaths,
          blueKills: st.blueKills,
          redKills: st.redKills,
          elapsedSec: Math.floor((now - st.startTime) / 1000),
          cdQ: Number(st.cdQ.toFixed(1)),
          cdW: Number(st.cdW.toFixed(1)),
          cdR: Number(st.cdR.toFixed(1)),
          cdHeal: Number(st.cdHeal.toFixed(1)),
          cdFlash: Number(st.cdFlash.toFixed(1)),
          dragonBuffSec: Math.ceil(st.dragonBuffSec),
          respawnSec: player.hp <= 0 && player.respawnAt > now ? Math.ceil((player.respawnAt - now) / 1000) : 0,
          inBush: player.inBush,
        });
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [phase, applyHeroDamage, triggerBasicAttack]);

  // Joystick 360° cảm ứng & chuột
  const handleJoyStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    joyRef.current.active = true;
    joyRef.current.originX = cx;
    joyRef.current.originY = cy;
    updateJoyPos(e.clientX, e.clientY);
  };

  const updateJoyPos = (clientX: number, clientY: number) => {
    const dx = clientX - joyRef.current.originX;
    const dy = clientY - joyRef.current.originY;
    const dist = Math.hypot(dx, dy);
    const maxR = 36;
    const clamped = Math.min(maxR, dist);
    const nx = dist > 0 ? (dx / dist) * (clamped / maxR) : 0;
    const ny = dist > 0 ? (dy / dist) * (clamped / maxR) : 0;
    joyRef.current.dx = nx;
    joyRef.current.dy = ny;
    setJoyKnob({ x: nx * maxR, y: ny * maxR });
  };

  const handleJoyEnd = () => {
    joyRef.current.active = false;
    joyRef.current.dx = 0;
    joyRef.current.dy = 0;
    setJoyKnob({ x: 0, y: 0 });
  };

  const profile = d10GameStore.getProfile();
  const rank = getArenaRankInfo(profile.stats.arenaPoints);
  const heroCfg = HERO_CATALOG[selectedHero];
  const recommendedItem = ARENA_SHOP_ITEMS.find(
    (it) => !ownedItems.includes(it.id) && hud.gold >= it.cost && ownedItems.length < 6
  );

  // ==================== MÀN HÌNH CHỌN TƯỚNG SPLASH ART ====================
  if (phase === "select") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {/* Hero Splash Art Card */}
        <div
          style={{
            position: "relative",
            borderRadius: 16,
            overflow: "hidden",
            border: `2px solid ${heroCfg.primaryColor}`,
            boxShadow: `0 12px 32px ${heroCfg.primaryColor}40`,
            background: "#020617",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={heroCfg.splashUrl}
            alt={heroCfg.name}
            style={{
              width: "100%",
              height: 175,
              objectFit: "cover",
              display: "block",
            }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background:
                "linear-gradient(180deg, rgba(2,6,23,0.18) 0%, rgba(2,6,23,0.45) 45%, rgba(2,6,23,0.96) 100%)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: 10,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span
                style={{
                  background: heroCfg.primaryColor,
                  color: "#020617",
                  fontSize: 10,
                  fontWeight: 900,
                  padding: "3px 8px",
                  borderRadius: 999,
                }}
              >
                {heroCfg.icon} {heroCfg.roleLabel}
              </span>
              <span
                style={{
                  background: "rgba(2,6,23,0.72)",
                  border: "1px solid rgba(250,204,21,0.5)",
                  color: "#fde047",
                  fontSize: 10.5,
                  fontWeight: 800,
                  padding: "3px 8px",
                  borderRadius: 999,
                }}
              >
                {rank.badge} {rank.tierName} · {profile.stats.arenaPoints} LP
              </span>
            </div>

            <div>
              <div style={{ fontSize: 17, fontWeight: 900, color: "#fff" }}>{heroCfg.name}</div>
              <div style={{ fontSize: 11, color: "#cbd5e1" }}>{heroCfg.title}</div>
            </div>
          </div>
        </div>

        {/* 3 thẻ chọn tướng */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6 }}>
          {(Object.values(HERO_CATALOG) as ArenaHeroConfig[]).map((h) => {
            const active = selectedHero === h.id;
            return (
              <button
                key={h.id}
                onClick={() => {
                  setSelectedHero(h.id);
                  gameSfx.playPop(2);
                }}
                style={{
                  border: active ? `2px solid ${h.primaryColor}` : "1px solid rgba(148,163,184,0.28)",
                  borderRadius: 12,
                  padding: 0,
                  overflow: "hidden",
                  background: "#0f172a",
                  color: "#fff",
                  cursor: "pointer",
                  position: "relative",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={h.splashUrl}
                  alt={h.name}
                  style={{ width: "100%", height: 54, objectFit: "cover", display: "block", opacity: active ? 1 : 0.65 }}
                />
                <div style={{ padding: "4px 5px", fontSize: 10.5, fontWeight: 800 }}>
                  {h.icon} {h.roleLabel}
                </div>
              </button>
            );
          })}
        </div>

        {/* Bộ 3 chiêu thức */}
        <div
          style={{
            background: "rgba(15,23,42,0.8)",
            border: "1px solid rgba(148,163,184,0.22)",
            borderRadius: 12,
            padding: 9,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          {heroCfg.skills.map((sk) => (
            <div key={sk.key} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 11 }}>
              <span
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 999,
                  background: `${sk.color}33`,
                  border: `1.5px solid ${sk.color}`,
                  display: "grid",
                  placeItems: "center",
                  fontSize: 14,
                  flexShrink: 0,
                }}
              >
                {sk.icon}
              </span>
              <div>
                <strong style={{ color: "#f8fafc" }}>
                  [{sk.key}] {sk.name}
                </strong>{" "}
                <span style={{ color: "#94a3b8", fontSize: 10 }}>({sk.cooldownSec}s)</span>
                <div style={{ color: "#cbd5e1", fontSize: 10.5 }}>{sk.desc}</div>
              </div>
            </div>
          ))}
        </div>

        <button
          onClick={() => startMatch(selectedHero)}
          style={{
            border: "none",
            borderRadius: 13,
            padding: "12px 16px",
            background: `linear-gradient(135deg, ${heroCfg.primaryColor}, #7c3aed)`,
            color: "#fff",
            fontWeight: 900,
            fontSize: 13.5,
            cursor: "pointer",
            boxShadow: "0 10px 24px rgba(124, 58, 237, 0.4)",
          }}
        >
          ⚔️ VÀO TRẬN LIÊN QUÂN 3v3 (TOÀN MÀN HÌNH)
        </button>
      </div>
    );
  }

  const mm = String(Math.floor(hud.elapsedSec / 60)).padStart(2, "0");
  const ss = String(hud.elapsedSec % 60).padStart(2, "0");
  const [skQ, skW, skR] = heroCfg.skills;

  // ==================== ĐẤU TRƯỜNG CHUẨN LIÊN QUÂN (PORTAL TOÀN MÀN HÌNH) ====================
  const arenaView = (
    <div
      style={
        isFullscreen
          ? {
              position: "fixed",
              inset: 0,
              zIndex: 999999,
              background: "#020617",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
              userSelect: "none",
            }
          : {
              position: "relative",
              height: 460,
              borderRadius: 14,
              overflow: "hidden",
              background: "#020617",
              userSelect: "none",
            }
      }
    >
      {/* Canvas chiến trường full-bleed */}
      <canvas
        ref={canvasRef}
        onClick={() => triggerBasicAttack()}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          display: "block",
          touchAction: "none",
        }}
      />

      {/* TOP SCOREBOARD BAR */}
      <div
        style={{
          position: "relative",
          zIndex: 10,
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "7px 10px",
          background: "linear-gradient(180deg, rgba(2,6,23,0.92), rgba(2,6,23,0.25))",
          fontSize: 11.5,
          fontWeight: 800,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ color: "#fde047" }}>🪙 {hud.gold}g</span>
          <span style={{ color: "#93c5fd" }}>Lv.{hud.level}</span>
          {hud.dragonBuffSec > 0 && (
            <span style={{ color: "#fb923c", background: "rgba(249,115,22,0.22)", padding: "2px 6px", borderRadius: 999, fontSize: 10 }}>
              🐉 Buff Rồng {hud.dragonBuffSec}s
            </span>
          )}
          {hud.inBush && (
            <span style={{ color: "#4ade80", fontSize: 10.5 }}>👁️ Ẩn thân</span>
          )}
        </div>

        {/* Tỷ số trung tâm */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            background: "rgba(15,23,42,0.85)",
            border: "1px solid rgba(148,163,184,0.3)",
            borderRadius: 999,
            padding: "3px 12px",
          }}
        >
          <span style={{ color: "#38bdf8", fontSize: 13 }}>{hud.blueKills}</span>
          <span style={{ color: "#cbd5e1", fontSize: 11 }}>{mm}:{ss}</span>
          <span style={{ color: "#f87171", fontSize: 13 }}>{hud.redKills}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ color: "#cbd5e1", fontSize: 11 }}>
            K/D {hud.kills}/{hud.deaths}
          </span>
          <button
            onClick={() => setShopOpen((o) => !o)}
            style={topMiniBtn("#f59e0b")}
          >
            🎒 Đồ ({ownedItems.length}/6)
          </button>
          <button
            onClick={() => setIsFullscreen((f) => !f)}
            style={topMiniBtn("#38bdf8")}
          >
            {isFullscreen ? "⤡ Thu nhỏ" : "⤢ Toàn MH"}
          </button>
          <button
            onClick={() => {
              setIsFullscreen(false);
              setPhase("select");
            }}
            style={topMiniBtn("#ef4444")}
          >
            ✕
          </button>
        </div>
      </div>

      {/* NÚT MUA NHANH TRANG BỊ GIỐNG LIÊN QUÂN */}
      {recommendedItem && !shopOpen && (
        <button
          onClick={() => buyShopItem(recommendedItem)}
          style={{
            position: "absolute",
            left: 10,
            top: 112,
            zIndex: 12,
            border: "1.5px solid #fde047",
            background: "rgba(15, 23, 42, 0.9)",
            color: "#fff",
            borderRadius: 11,
            padding: "6px 10px",
            fontSize: 11,
            fontWeight: 800,
            cursor: "pointer",
            boxShadow: "0 0 18px rgba(250,204,21,0.35)",
          }}
        >
          🛒 Mua nhanh: {recommendedItem.icon} {recommendedItem.name} ({recommendedItem.cost}g)
        </button>
      )}

      {/* THÔNG BÁO FIRST BLOOD / DOUBLE KILL / RỒNG */}
      {announcer && (
        <div
          style={{
            position: "absolute",
            top: 54,
            left: "50%",
            transform: "translateX(-50%)",
            zIndex: 20,
            background: "rgba(2, 6, 23, 0.9)",
            border: `2px solid ${announcer.color}`,
            borderRadius: 14,
            padding: "8px 18px",
            textAlign: "center",
            boxShadow: `0 0 28px ${announcer.color}66`,
            pointerEvents: "none",
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 900, color: announcer.color }}>
            {announcer.text}
          </div>
          <div style={{ fontSize: 11, color: "#e2e8f0" }}>{announcer.sub}</div>
        </div>
      )}

      {/* CỬA HÀNG TRANG BỊ TRONG TRẬN */}
      {shopOpen && (
        <div
          style={{
            position: "absolute",
            top: 48,
            right: 12,
            width: 280,
            maxWidth: "90%",
            zIndex: 25,
            background: "rgba(15, 23, 42, 0.96)",
            border: "1.5px solid #f59e0b",
            borderRadius: 14,
            padding: 10,
            display: "flex",
            flexDirection: "column",
            gap: 6,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong style={{ fontSize: 12.5, color: "#fde047" }}>
              🛒 Cửa hàng Trang bị (🪙 {hud.gold}g)
            </strong>
            <button onClick={() => setShopOpen(false)} style={topMiniBtn("#64748b")}>
              Đóng
            </button>
          </div>
          {ARENA_SHOP_ITEMS.map((item) => {
            const bought = ownedItems.includes(item.id);
            const canBuy = !bought && hud.gold >= item.cost && ownedItems.length < 6;
            return (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 6,
                  padding: "5px 7px",
                  borderRadius: 9,
                  background: bought ? "rgba(34,197,94,0.16)" : "rgba(30,41,59,0.8)",
                  fontSize: 11,
                }}
              >
                <div>
                  <strong>{item.icon} {item.name}</strong>
                  <div style={{ fontSize: 10, color: "#94a3b8" }}>{item.tagline}</div>
                </div>
                {bought ? (
                  <span style={{ color: "#4ade80", fontWeight: 800 }}>✓ Đã có</span>
                ) : (
                  <button
                    disabled={!canBuy}
                    onClick={() => buyShopItem(item)}
                    style={{
                      border: "none",
                      borderRadius: 8,
                      padding: "5px 9px",
                      background: canBuy ? "#f59e0b" : "#334155",
                      color: canBuy ? "#020617" : "#94a3b8",
                      fontWeight: 900,
                      fontSize: 11,
                      cursor: canBuy ? "pointer" : "not-allowed",
                    }}
                  >
                    {item.cost}g
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* BỘ ĐIỀU KHIỂN CHUẨN LIÊN QUÂN (JOYSTICK 360° TRÁI + VÒNG CUNG CHIÊU PHẢI) */}
      <div
        style={{
          position: "absolute",
          left: 18,
          bottom: 18,
          zIndex: 15,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 4,
        }}
      >
        <div
          onPointerDown={handleJoyStart}
          onPointerMove={(e) => {
            if (joyRef.current.active) updateJoyPos(e.clientX, e.clientY);
          }}
          onPointerUp={handleJoyEnd}
          onPointerCancel={handleJoyEnd}
          style={{
            width: 104,
            height: 104,
            borderRadius: 999,
            background: "rgba(15, 23, 42, 0.55)",
            border: "2px solid rgba(148, 163, 184, 0.45)",
            position: "relative",
            touchAction: "none",
            display: "grid",
            placeItems: "center",
          }}
        >
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: 999,
              background: "radial-gradient(circle, #38bdf8, #1d4ed8)",
              border: "2px solid #e0f2fe",
              transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)`,
              boxShadow: "0 0 16px rgba(56,189,248,0.6)",
              pointerEvents: "none",
            }}
          />
        </div>
        <span style={{ fontSize: 9.5, color: "#cbd5e1", fontWeight: 700 }}>
          Joystick 360° / WASD
        </span>
      </div>

      {/* Thanh HP / Mana cá nhân ở giữa dưới */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          bottom: 14,
          transform: "translateX(-50%)",
          zIndex: 14,
          width: 180,
          background: "rgba(2,6,23,0.8)",
          border: "1px solid rgba(148,163,184,0.3)",
          borderRadius: 10,
          padding: "5px 8px",
          fontSize: 10,
          pointerEvents: "none",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800 }}>
          <span style={{ color: "#4ade80" }}>HP {hud.hp}/{hud.maxHp}</span>
          <span style={{ color: "#38bdf8" }}>MP {hud.mana}</span>
        </div>
        <div style={{ height: 6, borderRadius: 999, background: "#1e293b", overflow: "hidden", marginTop: 3 }}>
          <div style={{ width: `${Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100)}%`, height: "100%", background: "#22c55e" }} />
        </div>
        {hud.respawnSec > 0 && (
          <div style={{ textAlign: "center", color: "#f87171", fontWeight: 900, marginTop: 3 }}>
            ⏳ Hồi sinh sau {hud.respawnSec}s...
          </div>
        )}
      </div>

      {/* CỤM NÚT CHIÊU THỨC VÒNG CUNG GÓC PHẢI DƯỚI */}
      <div
        style={{
          position: "absolute",
          right: 14,
          bottom: 14,
          width: 175,
          height: 155,
          zIndex: 15,
        }}
      >
        {/* Hồi máu (D) & Tốc biến (F) */}
        <button
          onClick={() => castSkill("HEAL")}
          disabled={hud.cdHeal > 0}
          style={{ ...arcBtn(38, "#16a34a", hud.cdHeal > 0), left: 0, bottom: 8 }}
          title="Hồi máu (4)"
        >
          {hud.cdHeal > 0 ? `${Math.ceil(hud.cdHeal)}` : "💚"}
        </button>
        <button
          onClick={() => castSkill("FLASH")}
          disabled={hud.cdFlash > 0}
          style={{ ...arcBtn(38, "#eab308", hud.cdFlash > 0), left: 42, bottom: 8 }}
          title="Tốc biến (F)"
        >
          {hud.cdFlash > 0 ? `${Math.ceil(hud.cdFlash)}` : "⚡"}
        </button>

        {/* Chiêu 1 (Q / J) */}
        <button
          onClick={() => castSkill("Q")}
          disabled={hud.cdQ > 0}
          style={{ ...arcBtn(48, skQ.color, hud.cdQ > 0), left: 32, bottom: 58 }}
          title={`${skQ.name} (J / 1)`}
        >
          {hud.cdQ > 0 ? `${hud.cdQ}` : skQ.icon}
        </button>

        {/* Chiêu 2 (W / K) */}
        <button
          onClick={() => castSkill("W")}
          disabled={hud.cdW > 0}
          style={{ ...arcBtn(48, skW.color, hud.cdW > 0), left: 68, bottom: 102 }}
          title={`${skW.name} (K / 2)`}
        >
          {hud.cdW > 0 ? `${hud.cdW}` : skW.icon}
        </button>

        {/* Chiêu Cuối (R / L) */}
        <button
          onClick={() => castSkill("R")}
          disabled={hud.cdR > 0}
          style={{ ...arcBtn(54, skR.color, hud.cdR > 0), right: 4, bottom: 96 }}
          title={`${skR.name} (R / 3)`}
        >
          {hud.cdR > 0 ? `${hud.cdR}` : skR.icon}
        </button>

        {/* Nút Đánh thường siêu to */}
        <button
          onPointerDown={() => {
            attackHoldRef.current = true;
            triggerBasicAttack();
          }}
          onPointerUp={() => {
            attackHoldRef.current = false;
          }}
          onPointerLeave={() => {
            attackHoldRef.current = false;
          }}
          style={{
            ...arcBtn(72, heroCfg.primaryColor, false),
            right: 4,
            bottom: 8,
            fontSize: 24,
            boxShadow: `0 0 24px ${heroCfg.primaryColor}88`,
          }}
          title="Đánh thường (Space)"
        >
          ⚔️
        </button>
      </div>

      {/* MÀN HÌNH TỔNG KẾT VICTORY / DEFEAT */}
      {phase === "ended" && endInfo && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 40,
            background: "rgba(2, 6, 23, 0.9)",
            backdropFilter: "blur(8px)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            padding: 20,
            textAlign: "center",
          }}
        >
          <div style={{ fontSize: 48 }}>{endInfo.won ? "👑" : "💥"}</div>
          <div
            style={{
              fontSize: 28,
              fontWeight: 900,
              color: endInfo.won ? "#fde047" : "#f87171",
              letterSpacing: "0.06em",
            }}
          >
            {endInfo.won ? "VICTORY!" : "DEFEAT"}
          </div>
          <div style={{ fontSize: 13.5, color: "#e2e8f0", fontWeight: 700 }}>
            K/D: {endInfo.kills} / {endInfo.deaths} ·{" "}
            {endInfo.pointDelta >= 0 ? `+${endInfo.pointDelta}` : endInfo.pointDelta} LP →{" "}
            <span style={{ color: "#fde047" }}>{endInfo.rankLabel}</span>
          </div>
          <div style={{ fontSize: 12.5, color: "#7dd3fc", fontWeight: 700 }}>
            +{endInfo.coins} Xu chung · +{endInfo.xp} XP Season Pass
          </div>
          <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
            <button
              onClick={() => startMatch(selectedHero)}
              style={{
                border: "none",
                borderRadius: 12,
                padding: "11px 22px",
                background: "linear-gradient(135deg, #2563eb, #9333ea)",
                color: "#fff",
                fontWeight: 900,
                cursor: "pointer",
              }}
            >
              🔄 Chơi trận mới
            </button>
            <button
              onClick={() => {
                setIsFullscreen(false);
                setPhase("select");
              }}
              style={{
                border: "1px solid rgba(148,163,184,0.4)",
                borderRadius: 12,
                padding: "11px 18px",
                background: "rgba(30,41,59,0.85)",
                color: "#fff",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              Đổi tướng
            </button>
          </div>
        </div>
      )}
    </div>
  );

  if (isFullscreen && typeof document !== "undefined") {
    return createPortal(arenaView, document.body);
  }
  return arenaView;
}

const topMiniBtn = (bg: string): React.CSSProperties => ({
  border: "none",
  borderRadius: 8,
  background: `${bg}cc`,
  color: "#fff",
  padding: "4px 8px",
  fontSize: 10.5,
  fontWeight: 800,
  cursor: "pointer",
});

const arcBtn = (size: number, color: string, cooling: boolean): React.CSSProperties => ({
  position: "absolute",
  width: size,
  height: size,
  borderRadius: 999,
  border: `2px solid ${cooling ? "#475569" : "#ffffff"}`,
  background: cooling ? "rgba(15,23,42,0.85)" : `radial-gradient(circle, ${color}, #0f172a)`,
  color: "#fff",
  fontSize: cooling ? 12 : 18,
  fontWeight: 900,
  display: "grid",
  placeItems: "center",
  cursor: cooling ? "not-allowed" : "pointer",
  userSelect: "none",
  touchAction: "none",
});
