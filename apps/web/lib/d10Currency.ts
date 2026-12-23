/**
 * Hệ thống đơn vị thưởng thống nhất Điểm 10+ Online (5 bậc, bội số 10 liên tiếp):
 * 1 CP = 10 KC (Kim Cương) = 100 Vàng = 1.000 Bạc = 10.000 Xu
 *
 * Lưu trữ nội bộ bằng số nguyên `xu` (đơn vị cơ sở nhỏ nhất) để tính toán chính xác tuyệt đối.
 */

export const XU_PER_BAC = 10;
export const XU_PER_VANG = 100;
export const XU_PER_KC = 1_000;
export const XU_PER_CP = 10_000;

export const D10_CURRENCY_RATE_TEXT =
  "1 CP = 10 KC (Kim Cương) = 100 Vàng = 1.000 Bạc = 10.000 Xu";

export interface D10WalletBreakdown {
  cp: number;
  kc: number;
  vang: number;
  bac: number;
  xu: number;
  totalXu: number;
}

export interface D10CurrencyTierMeta {
  key: "cp" | "kc" | "vang" | "bac" | "xu";
  shortLabel: string;
  fullLabel: string;
  xuValue: number;
  badgeClass: string;
}

export const D10_CURRENCY_TIERS: D10CurrencyTierMeta[] = [
  {
    key: "cp",
    shortLabel: "CP",
    fullLabel: "CP",
    xuValue: XU_PER_CP,
    badgeClass: "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300",
  },
  {
    key: "kc",
    shortLabel: "KC",
    fullLabel: "Kim Cương",
    xuValue: XU_PER_KC,
    badgeClass: "bg-sky-100 text-sky-800 border-sky-300",
  },
  {
    key: "vang",
    shortLabel: "Vàng",
    fullLabel: "Vàng",
    xuValue: XU_PER_VANG,
    badgeClass: "bg-amber-100 text-amber-800 border-amber-300",
  },
  {
    key: "bac",
    shortLabel: "Bạc",
    fullLabel: "Bạc",
    xuValue: XU_PER_BAC,
    badgeClass: "bg-slate-200 text-slate-700 border-slate-300",
  },
  {
    key: "xu",
    shortLabel: "Xu",
    fullLabel: "Xu",
    xuValue: 1,
    badgeClass: "bg-orange-100 text-orange-800 border-orange-300",
  },
];

/** Tách tổng số Xu thành 5 bậc CP – KC – Vàng – Bạc – Xu. */
export function splitXuToWallet(rawTotalXu: number): D10WalletBreakdown {
  const totalXu = Math.max(0, Math.floor(rawTotalXu));
  let rem = totalXu;

  const cp = Math.floor(rem / XU_PER_CP);
  rem %= XU_PER_CP;

  const kc = Math.floor(rem / XU_PER_KC);
  rem %= XU_PER_KC;

  const vang = Math.floor(rem / XU_PER_VANG);
  rem %= XU_PER_VANG;

  const bac = Math.floor(rem / XU_PER_BAC);
  const xu = rem % XU_PER_BAC;

  return { cp, kc, vang, bac, xu, totalXu };
}

/** Định dạng gọn chuỗi tiền tệ 5 bậc (ví dụ: "1 CP 2 KC", "5 Vàng", "0 Xu"). */
export function formatD10Wallet(rawTotalXu: number): string {
  const w = splitXuToWallet(rawTotalXu);
  const parts: string[] = [];
  if (w.cp > 0) parts.push(`${w.cp} CP`);
  if (w.kc > 0) parts.push(`${w.kc} KC`);
  if (w.vang > 0) parts.push(`${w.vang} Vàng`);
  if (w.bac > 0) parts.push(`${w.bac} Bạc`);
  if (w.xu > 0 || parts.length === 0) parts.push(`${w.xu} Xu`);
  return parts.join(" ");
}
