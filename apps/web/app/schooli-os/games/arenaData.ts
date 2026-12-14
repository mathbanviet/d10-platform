export type HeroRole = "fighter" | "mage" | "marksman";

export interface HeroSkillMeta {
  key: "Q" | "W" | "R";
  name: string;
  icon: string;
  cooldownSec: number;
  manaCost: number;
  desc: string;
  color: string;
}

export interface ArenaHeroConfig {
  id: HeroRole;
  name: string;
  title: string;
  roleLabel: string;
  splashUrl: string;
  icon: string;
  primaryColor: string;
  cloakColor: string;
  weaponColor: string;
  glowColor: string;
  weaponKind: "sword" | "staff" | "bow";
  baseHp: number;
  hpPerLevel: number;
  baseMana: number;
  baseAtk: number;
  atkPerLevel: number;
  baseRange: number;
  baseSpeed: number;
  atkCooldownMs: number;
  ratings: { atk: number; def: number; magic: number; mobility: number };
  skills: [HeroSkillMeta, HeroSkillMeta, HeroSkillMeta];
}

export interface ArenaShopItem {
  id: string;
  name: string;
  icon: string;
  cost: number;
  tagline: string;
  bonusAtk?: number;
  bonusAp?: number;
  bonusHp?: number;
  bonusSpeed?: number;
  bonusCrit?: number; // 0..1
  lifesteal?: number; // 0..1
}

export interface BushZone {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export const WORLD_W = 2200;
export const WORLD_H = 1100;
export const LANE_Y_TOP = 395;
export const LANE_Y_BOT = 705;
export const LANE_CENTER_Y = 550;
export const RIVER_X_LEFT = 1035;
export const RIVER_X_RIGHT = 1165;

export const DRAGON_POS = { x: 1100, y: 925 };
export const BUFF_GOLEM_POS = { x: 1100, y: 175 };

export const STEALTH_BUSHES: BushZone[] = [
  { id: "bush-tl", x: 830, y: 310, w: 125, h: 72 },
  { id: "bush-tr", x: 1245, y: 310, w: 125, h: 72 },
  { id: "bush-bl", x: 830, y: 720, w: 125, h: 72 },
  { id: "bush-br", x: 1245, y: 720, w: 125, h: 72 },
];

export const HERO_CATALOG: Record<HeroRole, ArenaHeroConfig> = {
  fighter: {
    id: "fighter",
    name: "Hoàng Kim Kiếm Thánh",
    title: "Chiến Thần Bình Minh",
    roleLabel: "ĐẤU SĨ",
    splashUrl: "/games/arena/hero-fighter.jpg",
    icon: "⚔️",
    primaryColor: "#f59e0b",
    cloakColor: "#dc2626",
    weaponColor: "#fef08a",
    glowColor: "#fb923c",
    weaponKind: "sword",
    baseHp: 620,
    hpPerLevel: 72,
    baseMana: 240,
    baseAtk: 56,
    atkPerLevel: 8,
    baseRange: 88,
    baseSpeed: 215,
    atkCooldownMs: 620,
    ratings: { atk: 86, def: 84, magic: 45, mobility: 78 },
    skills: [
      {
        key: "Q",
        name: "Bão Kiếm Xoáy",
        icon: "🌪️",
        cooldownSec: 4.5,
        manaCost: 35,
        desc: "Chém vòng cung 360° gây sát thương diện rộng xung quanh.",
        color: "#f59e0b",
      },
      {
        key: "W",
        name: "Xung Phong Giáp Vàng",
        icon: "🛡️",
        cooldownSec: 7,
        manaCost: 45,
        desc: "Lướt nhanh theo hướng di chuyển, tạo Khiên chặn 160 sát thương.",
        color: "#38bdf8",
      },
      {
        key: "R",
        name: "Thiên Kiếm Giáng Lâm",
        icon: "☄️",
        cooldownSec: 14,
        manaCost: 80,
        desc: "Triệu hồi thanh cự kiếm nổ chấn động, gây sát thương cực lớn & choáng.",
        color: "#ef4444",
      },
    ],
  },
  mage: {
    id: "mage",
    name: "Tinh Linh Ánh Trăng",
    title: "Nữ Thần Ngân Hà",
    roleLabel: "PHÁP SƯ",
    splashUrl: "/games/arena/hero-mage.jpg",
    icon: "🔮",
    primaryColor: "#a855f7",
    cloakColor: "#4f46e5",
    weaponColor: "#67e8f9",
    glowColor: "#c084fc",
    weaponKind: "staff",
    baseHp: 470,
    hpPerLevel: 54,
    baseMana: 360,
    baseAtk: 46,
    atkPerLevel: 7,
    baseRange: 255,
    baseSpeed: 205,
    atkCooldownMs: 680,
    ratings: { atk: 60, def: 46, magic: 98, mobility: 68 },
    skills: [
      {
        key: "Q",
        name: "Cầu Tinh Tú",
        icon: "✨",
        cooldownSec: 3.8,
        manaCost: 40,
        desc: "Phóng cầu năng lượng bay xa phát nổ khi chạm mục tiêu.",
        color: "#c084fc",
      },
      {
        key: "W",
        name: "Vòng Ánh Sáng",
        icon: "💫",
        cooldownSec: 8,
        manaCost: 50,
        desc: "Hồi 150 HP tức thì & tăng tốc chạy trong 2,5 giây.",
        color: "#34d399",
      },
      {
        key: "R",
        name: "Mưa Thiên Thạch",
        icon: "🌌",
        cooldownSec: 13.5,
        manaCost: 90,
        desc: "Giáng 5 đợt sao băng hủy diệt toàn bộ kẻ địch trong vùng chỉ định.",
        color: "#ec4899",
      },
    ],
  },
  marksman: {
    id: "marksman",
    name: "Thần Tiễn Băng Hỏa",
    title: "Xạ Thủ Siêu Thanh",
    roleLabel: "XẠ THỦ",
    splashUrl: "/games/arena/hero-marksman.jpg",
    icon: "🏹",
    primaryColor: "#06b6d4",
    cloakColor: "#0284c7",
    weaponColor: "#fde047",
    glowColor: "#38bdf8",
    weaponKind: "bow",
    baseHp: 500,
    hpPerLevel: 58,
    baseMana: 260,
    baseAtk: 54,
    atkPerLevel: 9,
    baseRange: 295,
    baseSpeed: 222,
    atkCooldownMs: 500,
    ratings: { atk: 96, def: 48, magic: 52, mobility: 85 },
    skills: [
      {
        key: "Q",
        name: "Tam Tiễn Băng",
        icon: "❄️",
        cooldownSec: 4,
        manaCost: 35,
        desc: "Bắn 3 mũi tên hình quạt gây sát thương xuyên mục tiêu.",
        color: "#38bdf8",
      },
      {
        key: "W",
        name: "Lộn Nhào Thần Tốc",
        icon: "💨",
        cooldownSec: 6.5,
        manaCost: 35,
        desc: "Lướt né đòn cực nhanh & tăng chí mạng phát bắn kế tiếp.",
        color: "#fde047",
      },
      {
        key: "R",
        name: "Đại Tiễn Hủy Diệt",
        icon: "⚡",
        cooldownSec: 13,
        manaCost: 75,
        desc: "Bắn tia năng lượng siêu đại xuyên bản đồ gây sát thương khổng lồ.",
        color: "#f97316",
      },
    ],
  },
};

export const ARENA_SHOP_ITEMS: ArenaShopItem[] = [
  {
    id: "boots",
    name: "Giày Kiên Cường",
    icon: "👟",
    cost: 280,
    tagline: "+36 Tốc chạy · +60 HP",
    bonusSpeed: 36,
    bonusHp: 60,
  },
  {
    id: "sword",
    name: "Thương Xuyên Phá",
    icon: "⚔️",
    cost: 420,
    tagline: "+28 Công · +15% Chí mạng",
    bonusAtk: 28,
    bonusCrit: 0.15,
  },
  {
    id: "staff",
    name: "Vương Miện Hecate",
    icon: "🔮",
    cost: 480,
    tagline: "+45 Sát thương Chiêu",
    bonusAp: 45,
  },
  {
    id: "armor",
    name: "Khiên Huyền Thoại",
    icon: "🛡️",
    cost: 440,
    tagline: "+240 Máu tối đa",
    bonusHp: 240,
  },
  {
    id: "vamp",
    name: "Quỷ Kiếm Hút Máu",
    icon: "🩸",
    cost: 560,
    tagline: "+24 Công · 22% Hút máu",
    bonusAtk: 24,
    lifesteal: 0.22,
  },
  {
    id: "fenrir",
    name: "Nanh Fenrir Tối Thượng",
    icon: "👑",
    cost: 820,
    tagline: "+52 Công · +200 HP · +25% Chí mạng",
    bonusAtk: 52,
    bonusHp: 200,
    bonusCrit: 0.25,
  },
];
