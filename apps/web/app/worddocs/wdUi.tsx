"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { ChevronDown, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";

const SOON_TIP = "Chưa hỗ trợ trong bản này";

/** Giữ nguyên vùng chọn trong trình soạn thảo khi bấm nút trên Ribbon. */
export const keepSelection = (e: React.MouseEvent) => e.preventDefault();

/* ============================ NHÓM RIBBON ============================ */
export function RGroup({
  label,
  children,
  className = "",
  ariaLabel,
}: {
  label: string;
  children: ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  return (
    <div
      className={"flex flex-col justify-between px-2 border-r border-slate-200 last:border-r-0 shrink-0 " + className}
      role="group"
      aria-label={ariaLabel ?? label}
    >
      <div className="flex flex-1 items-center gap-1 py-0.5">{children}</div>
      <div className="text-[11px] text-slate-500 text-center leading-none pt-1 pb-0.5 whitespace-nowrap select-none">
        {label}
      </div>
    </div>
  );
}

/** Cột xếp các nút nhỏ theo chiều dọc (tối đa 3 hàng như Word). */
export function RCol({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={"flex flex-col justify-center gap-0.5 " + className}>{children}</div>;
}

export function RRow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={"flex items-center gap-0.5 " + className}>{children}</div>;
}

/* ============================ NÚT LỚN (icon trên, chữ dưới) ============================ */
export function RBig({
  icon: Icon,
  label,
  onClick,
  active,
  disabled,
  soon,
  title,
  arrow,
  iconClass = "text-[#2b579a]",
}: {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  soon?: boolean;
  title?: string;
  arrow?: boolean;
  iconClass?: string;
}) {
  const off = disabled || soon;
  return (
    <button
      type="button"
      onMouseDown={keepSelection}
      onClick={off ? undefined : onClick}
      disabled={off}
      title={soon ? `${label} — ${SOON_TIP}` : title || label}
      className={
        "min-w-[54px] max-w-[76px] h-[68px] flex flex-col items-center justify-center gap-1 rounded px-1.5 py-1 text-[11px] leading-[1.15] text-slate-800 transition " +
        (off
          ? "opacity-40 cursor-not-allowed"
          : active
            ? "bg-[#c9dbf2] cursor-pointer"
            : "hover:bg-[#e1e9f4] cursor-pointer")
      }
    >
      <Icon className={"w-[22px] h-[22px] shrink-0 " + iconClass} strokeWidth={1.6} />
      <span className="text-center whitespace-normal line-clamp-2">{label}</span>
      {arrow && <ChevronDown className="w-3 h-3 -mt-0.5 text-slate-500" />}
    </button>
  );
}

/* ============================ NÚT NHỎ (icon + chữ, 1 hàng) ============================ */
export function RSmall({
  icon: Icon,
  label,
  onClick,
  active,
  disabled,
  soon,
  title,
  arrow,
  iconClass = "text-[#2b579a]",
  ariaLabel,
}: {
  icon?: LucideIcon;
  label: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  soon?: boolean;
  title?: string;
  arrow?: boolean;
  iconClass?: string;
  ariaLabel?: string;
}) {
  const off = disabled || soon;
  return (
    <button
      type="button"
      onMouseDown={keepSelection}
      onClick={off ? undefined : onClick}
      disabled={off}
      title={soon ? `${label} — ${SOON_TIP}` : title || label}
      aria-label={ariaLabel ?? label}
      className={
        "flex items-center gap-1.5 rounded px-1.5 py-[3px] text-[12px] text-slate-800 whitespace-nowrap transition " +
        (off
          ? "opacity-40 cursor-not-allowed"
          : active
            ? "bg-[#c9dbf2] cursor-pointer"
            : "hover:bg-[#e1e9f4] cursor-pointer")
      }
    >
      {Icon && <Icon className={"w-4 h-4 shrink-0 " + iconClass} strokeWidth={1.6} />}
      <span>{label}</span>
      {arrow && <ChevronDown className="w-3 h-3 text-slate-500" />}
    </button>
  );
}

/* ============================ NÚT ICON VUÔNG ============================ */
export function RIcon({
  icon: Icon,
  title,
  onClick,
  active,
  disabled,
  soon,
  arrow,
  iconClass = "text-slate-700",
  children,
  ariaLabel,
}: {
  icon?: LucideIcon;
  title: string;
  onClick?: () => void;
  active?: boolean;
  disabled?: boolean;
  soon?: boolean;
  arrow?: boolean;
  iconClass?: string;
  children?: ReactNode;
  ariaLabel?: string;
}) {
  const off = disabled || soon;
  return (
    <button
      type="button"
      onMouseDown={keepSelection}
      onClick={off ? undefined : onClick}
      disabled={off}
      title={soon ? `${title} — ${SOON_TIP}` : title}
      aria-label={ariaLabel ?? title}
      className={
        "h-[26px] min-w-[26px] px-1 flex items-center justify-center gap-0.5 rounded text-[13px] transition " +
        (off
          ? "opacity-40 cursor-not-allowed"
          : active
            ? "bg-[#c9dbf2] cursor-pointer"
            : "hover:bg-[#e1e9f4] cursor-pointer")
      }
    >
      {Icon && <Icon className={"w-[17px] h-[17px] " + iconClass} strokeWidth={1.7} />}
      {children}
      {arrow && <ChevronDown className="w-3 h-3 text-slate-500" />}
    </button>
  );
}

export function RSep() {
  return <div className="w-px self-stretch bg-slate-200 mx-0.5" />;
}

/* ============================ Ô CHỌN (font, cỡ chữ...) ============================ */
export function RSelect({
  value,
  onChange,
  options,
  width,
  title,
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string; style?: React.CSSProperties }[];
  width: number;
  title: string;
  className?: string;
}) {
  return (
    <select
      value={value}
      title={title}
      onChange={(e) => onChange(e.target.value)}
      style={{ width }}
      className={"h-[26px] rounded border border-slate-300 bg-white text-[12px] px-1 focus:outline-none focus:border-[#2b579a] " + className}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value} style={o.style}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/* ============================ POPOVER (menu thả xuống, vẽ ngoài ribbon) ============================ */
export function RPopover({
  trigger,
  children,
  width,
}: {
  trigger: (open: boolean, toggle: () => void) => ReactNode;
  children: (close: () => void) => ReactNode;
  width?: number;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 0, top: 0 });
  const anchorRef = useRef<HTMLSpanElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!open || !anchorRef.current) return;
    const r = anchorRef.current.getBoundingClientRect();
    const w = width ?? 240;
    const left = Math.max(6, Math.min(r.left, window.innerWidth - w - 8));
    setPos({ left, top: r.bottom + 2 });
  }, [open, width]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t) || anchorRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onScroll = () => setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onScroll);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onScroll);
    };
  }, [open]);

  return (
    <>
      <span ref={anchorRef} className="inline-flex">
        {trigger(open, () => setOpen((v) => !v))}
      </span>
      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            onMouseDown={(e) => {
              const tag = (e.target as HTMLElement).tagName;
              if (tag !== "INPUT" && tag !== "SELECT" && tag !== "TEXTAREA") e.preventDefault();
            }}
            style={{ position: "fixed", left: pos.left, top: pos.top, width, zIndex: 9000 }}
            className="rounded-md bg-white border border-slate-300 shadow-xl py-1 text-[12.5px] text-slate-800 max-h-[70vh] overflow-y-auto"
          >
            {children(() => setOpen(false))}
          </div>,
          document.body
        )}
    </>
  );
}

export function RMenuItem({
  icon: Icon,
  label,
  hint,
  onClick,
  disabled,
  soon,
  active,
}: {
  icon?: LucideIcon;
  label: string;
  hint?: string;
  onClick?: () => void;
  disabled?: boolean;
  soon?: boolean;
  active?: boolean;
}) {
  const off = disabled || soon;
  return (
    <button
      type="button"
      onClick={off ? undefined : onClick}
      disabled={off}
      title={soon ? SOON_TIP : undefined}
      className={
        "w-full flex items-center gap-2.5 px-3 py-1.5 text-left transition " +
        (off ? "opacity-40 cursor-not-allowed" : active ? "bg-[#e1e9f4] cursor-pointer" : "hover:bg-[#eef3fa] cursor-pointer")
      }
    >
      {Icon ? <Icon className="w-4 h-4 text-[#2b579a] shrink-0" strokeWidth={1.6} /> : <span className="w-4 shrink-0" />}
      <span className="flex-1 min-w-0">
        <span className="block leading-tight">{label}</span>
        {hint && <span className="block text-[11px] text-slate-500 leading-tight mt-0.5">{hint}</span>}
      </span>
    </button>
  );
}

export function RMenuLabel({ children }: { children: ReactNode }) {
  return <div className="px-3 pt-1.5 pb-0.5 text-[11px] font-semibold text-slate-500">{children}</div>;
}

export function RMenuDivider() {
  return <div className="my-1 border-t border-slate-200" />;
}

/* ============================ BẢNG MÀU ============================ */
const STD_COLORS = [
  ["#000000", "#7f7f7f", "#c00000", "#ff0000", "#ffc000", "#ffff00"],
  ["#92d050", "#00b050", "#00b0f0", "#0070c0", "#002060", "#7030a0"],
];
const THEME_ROWS = [
  ["#ffffff", "#e7e6e6", "#d6dce5", "#d9e2f3", "#fbe5d6", "#e2efd9"],
  ["#f2f2f2", "#d0cece", "#adb9ca", "#b4c6e7", "#f8cbad", "#c5e0b3"],
  ["#bfbfbf", "#aeaaaa", "#8497b0", "#8eaadb", "#f4b183", "#a8d08d"],
  ["#7f7f7f", "#757171", "#323f4f", "#2f5496", "#c55a11", "#538135"],
];

export function ColorMenu({
  onPick,
  onClear,
  clearLabel = "Không màu",
  title,
}: {
  onPick: (color: string) => void;
  onClear?: () => void;
  clearLabel?: string;
  title?: string;
}) {
  const Swatch = ({ c }: { c: string }) => (
    <button
      type="button"
      title={c}
      onClick={() => onPick(c)}
      style={{ background: c }}
      className="w-[22px] h-[22px] border border-slate-300 hover:border-[#2b579a] hover:scale-110 transition cursor-pointer"
    />
  );
  return (
    <div className="px-2 py-1.5">
      {title && <div className="text-[11px] font-semibold text-slate-500 mb-1">{title}</div>}
      <div className="space-y-0.5">
        {THEME_ROWS.map((row, i) => (
          <div key={i} className="flex gap-0.5">{row.map((c) => <Swatch key={c} c={c} />)}</div>
        ))}
      </div>
      <div className="text-[11px] font-semibold text-slate-500 mt-1.5 mb-1">Màu chuẩn</div>
      <div className="space-y-0.5">
        {STD_COLORS.map((row, i) => (
          <div key={i} className="flex gap-0.5">{row.map((c) => <Swatch key={c} c={c} />)}</div>
        ))}
      </div>
      <label className="flex items-center gap-2 mt-2 text-[12px] cursor-pointer">
        <span>Màu tùy chọn:</span>
        <input type="color" onChange={(e) => onPick(e.target.value)} className="w-8 h-6 p-0 border border-slate-300 cursor-pointer" />
      </label>
      {onClear && (
        <button type="button" onClick={onClear} className="mt-1.5 w-full text-left text-[12px] px-1 py-1 hover:bg-[#eef3fa] rounded cursor-pointer">
          {clearLabel}
        </button>
      )}
    </div>
  );
}

/* ============================ HỘP THOẠI ============================ */
export function WdModal({
  title,
  onClose,
  children,
  footer,
  width = 460,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  width?: number;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[9500] bg-black/35 flex items-center justify-center p-3" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{ width }} className="max-w-full max-h-[90vh] flex flex-col bg-white rounded-lg shadow-2xl border border-slate-300 text-slate-800">
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-200 bg-slate-50 rounded-t-lg">
          <h3 className="font-semibold text-[14px]">{title}</h3>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-slate-200 cursor-pointer" title="Đóng">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 overflow-y-auto text-[13px]">{children}</div>
        {footer && <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 rounded-b-lg flex justify-end gap-2">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

export function WdButton({
  children,
  onClick,
  primary,
  disabled,
  type = "button",
}: {
  children: ReactNode;
  onClick?: () => void;
  primary?: boolean;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={
        "px-3.5 py-1.5 rounded text-[13px] font-medium border transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer " +
        (primary
          ? "bg-[#2b579a] border-[#2b579a] text-white hover:bg-[#214478]"
          : "bg-white border-slate-300 text-slate-800 hover:bg-slate-100")
      }
    >
      {children}
    </button>
  );
}

export const inputCls =
  "w-full h-8 rounded border border-slate-300 bg-white px-2 text-[13px] focus:outline-none focus:border-[#2b579a]";
