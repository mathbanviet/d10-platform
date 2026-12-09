"use client";

import React from "react";
import styles from "./calculator.module.css";

export interface MathSlot {
  id: string;
  nodes: MathNode[];
}

export type MathNode =
  | { id: string; kind: "ch"; ch: string }
  | { id: string; kind: "frac"; num: MathSlot; den: MathSlot }
  | { id: string; kind: "sqrt"; body: MathSlot }
  | { id: string; kind: "abs"; body: MathSlot }
  | { id: string; kind: "nroot"; idx: MathSlot; body: MathSlot }
  | { id: string; kind: "logb"; base: MathSlot; arg: MathSlot }
  | { id: string; kind: "pow"; exp: MathSlot }
  | { id: string; kind: "int"; low: MathSlot; high: MathSlot; body: MathSlot }
  | { id: string; kind: "deriv"; body: MathSlot; at: MathSlot }
  | { id: string; kind: "sum"; low: MathSlot; high: MathSlot; body: MathSlot };

export interface CursorPos {
  slotId: string;
  index: number;
}

export type TemplateKind =
  | "frac"
  | "sqrt"
  | "abs"
  | "nroot"
  | "logb"
  | "pow"
  | "int"
  | "deriv"
  | "sum";

let uidCounter = 1;
const uid = (p: string) => `${p}_${uidCounter++}`;

export function createEmptyRoot(): MathSlot {
  return { id: "root", nodes: [] };
}

function getChildSlots(node: MathNode): MathSlot[] {
  switch (node.kind) {
    case "ch": return [];
    case "frac": return [node.num, node.den];
    case "sqrt": return [node.body];
    case "abs": return [node.body];
    case "nroot": return [node.idx, node.body];
    case "logb": return [node.base, node.arg];
    case "pow": return [node.exp];
    case "int": return [node.low, node.high, node.body];
    case "deriv": return [node.body, node.at];
    case "sum": return [node.low, node.high, node.body];
  }
}

function cloneSlot(slot: MathSlot): MathSlot {
  return {
    id: slot.id,
    nodes: slot.nodes.map((n): MathNode => {
      switch (n.kind) {
        case "ch": return { ...n };
        case "frac": return { ...n, num: cloneSlot(n.num), den: cloneSlot(n.den) };
        case "sqrt": return { ...n, body: cloneSlot(n.body) };
        case "abs": return { ...n, body: cloneSlot(n.body) };
        case "nroot": return { ...n, idx: cloneSlot(n.idx), body: cloneSlot(n.body) };
        case "logb": return { ...n, base: cloneSlot(n.base), arg: cloneSlot(n.arg) };
        case "pow": return { ...n, exp: cloneSlot(n.exp) };
        case "int": return { ...n, low: cloneSlot(n.low), high: cloneSlot(n.high), body: cloneSlot(n.body) };
        case "deriv": return { ...n, body: cloneSlot(n.body), at: cloneSlot(n.at) };
        case "sum": return { ...n, low: cloneSlot(n.low), high: cloneSlot(n.high), body: cloneSlot(n.body) };
      }
    }),
  };
}

function findSlot(root: MathSlot, slotId: string): MathSlot | null {
  if (root.id === slotId) return root;
  for (const n of root.nodes) {
    for (const child of getChildSlots(n)) {
      const f = findSlot(child, slotId);
      if (f) return f;
    }
  }
  return null;
}

interface ParentInfo {
  parentSlot: MathSlot;
  nodeIndex: number;
  node: MathNode;
  childIdx: number;
}

function findParent(root: MathSlot, targetSlotId: string): ParentInfo | null {
  for (let i = 0; i < root.nodes.length; i++) {
    const node = root.nodes[i];
    if (!node) continue;
    const children = getChildSlots(node);
    for (let c = 0; c < children.length; c++) {
      const child = children[c];
      if (!child) continue;
      if (child.id === targetSlotId) {
        return { parentSlot: root, nodeIndex: i, node, childIdx: c };
      }
      const deep = findParent(child, targetSlotId);
      if (deep) return deep;
    }
  }
  return null;
}

export function insertCharNode(
  root: MathSlot,
  cursor: CursorPos,
  ch: string
): { root: MathSlot; cursor: CursorPos } {
  const next = cloneSlot(root);
  const slot = findSlot(next, cursor.slotId) ?? next;
  const idx = Math.max(0, Math.min(cursor.index, slot.nodes.length));
  slot.nodes.splice(idx, 0, { id: uid("c"), kind: "ch", ch });
  return { root: next, cursor: { slotId: slot.id, index: idx + 1 } };
}

export function insertTemplateNode(
  root: MathSlot,
  cursor: CursorPos,
  kind: TemplateKind
): { root: MathSlot; cursor: CursorPos } {
  const next = cloneSlot(root);
  const slot = findSlot(next, cursor.slotId) ?? next;
  const idx = Math.max(0, Math.min(cursor.index, slot.nodes.length));

  let node: MathNode;
  let focusSlotId = slot.id;

  if (kind === "frac") {
    const num: MathSlot = { id: uid("num"), nodes: [] };
    const den: MathSlot = { id: uid("den"), nodes: [] };
    // Nếu trước con trỏ là số/biến liền mạch, tự đưa lên tử số giống 580VNX
    let pull = idx;
    while (pull > 0) {
      const prev = slot.nodes[pull - 1];
      if (prev && prev.kind === "ch" && /^[0-9.xπe]$/.test(prev.ch)) pull--;
      else break;
    }
    if (pull < idx) {
      num.nodes = slot.nodes.splice(pull, idx - pull);
      focusSlotId = den.id;
    } else {
      focusSlotId = num.id;
    }
    node = { id: uid("frac"), kind: "frac", num, den };
    slot.nodes.splice(pull, 0, node);
    return { root: next, cursor: { slotId: focusSlotId, index: 0 } };
  }

  if (kind === "sqrt") {
    const body: MathSlot = { id: uid("sq"), nodes: [] };
    node = { id: uid("sqrt"), kind: "sqrt", body };
    focusSlotId = body.id;
  } else if (kind === "abs") {
    const body: MathSlot = { id: uid("absBody"), nodes: [] };
    node = { id: uid("abs"), kind: "abs", body };
    focusSlotId = body.id;
  } else if (kind === "nroot") {
    const idxSlot: MathSlot = { id: uid("nrIdx"), nodes: [] };
    const body: MathSlot = { id: uid("nrBody"), nodes: [] };
    node = { id: uid("nroot"), kind: "nroot", idx: idxSlot, body };
    focusSlotId = idxSlot.id;
  } else if (kind === "logb") {
    const base: MathSlot = { id: uid("lgBase"), nodes: [] };
    const arg: MathSlot = { id: uid("lgArg"), nodes: [] };
    node = { id: uid("logb"), kind: "logb", base, arg };
    focusSlotId = base.id;
  } else if (kind === "pow") {
    const exp: MathSlot = { id: uid("exp"), nodes: [] };
    node = { id: uid("pow"), kind: "pow", exp };
    focusSlotId = exp.id;
  } else if (kind === "int") {
    const low: MathSlot = { id: uid("iLow"), nodes: [] };
    const high: MathSlot = { id: uid("iHigh"), nodes: [] };
    const body: MathSlot = { id: uid("iBody"), nodes: [] };
    node = { id: uid("int"), kind: "int", low, high, body };
    focusSlotId = low.id;
  } else if (kind === "deriv") {
    const body: MathSlot = { id: uid("dBody"), nodes: [] };
    const at: MathSlot = { id: uid("dAt"), nodes: [] };
    node = { id: uid("deriv"), kind: "deriv", body, at };
    focusSlotId = body.id;
  } else {
    const low: MathSlot = { id: uid("sLow"), nodes: [] };
    const high: MathSlot = { id: uid("sHigh"), nodes: [] };
    const body: MathSlot = { id: uid("sBody"), nodes: [] };
    node = { id: uid("sum"), kind: "sum", low, high, body };
    focusSlotId = low.id;
  }

  slot.nodes.splice(idx, 0, node);
  return { root: next, cursor: { slotId: focusSlotId, index: 0 } };
}

export function deleteBeforeCursor(
  root: MathSlot,
  cursor: CursorPos
): { root: MathSlot; cursor: CursorPos } {
  const next = cloneSlot(root);
  const slot = findSlot(next, cursor.slotId) ?? next;
  if (cursor.index > 0) {
    slot.nodes.splice(cursor.index - 1, 1);
    return { root: next, cursor: { slotId: slot.id, index: cursor.index - 1 } };
  }
  const p = findParent(next, slot.id);
  if (p) {
    // Nếu toàn bộ các ô con rỗng thì xóa hẳn khung 2D
    const allEmpty = getChildSlots(p.node).every((s) => s.nodes.length === 0);
    if (allEmpty) {
      p.parentSlot.nodes.splice(p.nodeIndex, 1);
      return { root: next, cursor: { slotId: p.parentSlot.id, index: p.nodeIndex } };
    }
    return { root: next, cursor: { slotId: p.parentSlot.id, index: p.nodeIndex } };
  }
  return { root: next, cursor };
}

export function moveCursor(
  root: MathSlot,
  cursor: CursorPos,
  dir: "LEFT" | "RIGHT" | "UP" | "DOWN"
): CursorPos {
  const slot = findSlot(root, cursor.slotId);
  if (!slot) return { slotId: root.id, index: root.nodes.length };

  if (dir === "RIGHT") {
    if (cursor.index < slot.nodes.length) {
      const node = slot.nodes[cursor.index];
      if (node) {
        const children = getChildSlots(node);
        const first = children[0];
        if (first) return { slotId: first.id, index: 0 };
      }
      return { slotId: slot.id, index: cursor.index + 1 };
    }
    const p = findParent(root, slot.id);
    if (p) {
      const siblings = getChildSlots(p.node);
      const nextSib = siblings[p.childIdx + 1];
      if (nextSib) return { slotId: nextSib.id, index: 0 };
      return { slotId: p.parentSlot.id, index: p.nodeIndex + 1 };
    }
    return cursor;
  }

  if (dir === "LEFT") {
    if (cursor.index > 0) {
      const prev = slot.nodes[cursor.index - 1];
      if (prev) {
        const children = getChildSlots(prev);
        const last = children[children.length - 1];
        if (last) return { slotId: last.id, index: last.nodes.length };
      }
      return { slotId: slot.id, index: cursor.index - 1 };
    }
    const p = findParent(root, slot.id);
    if (p) {
      const siblings = getChildSlots(p.node);
      const prevSib = siblings[p.childIdx - 1];
      if (prevSib) return { slotId: prevSib.id, index: prevSib.nodes.length };
      return { slotId: p.parentSlot.id, index: p.nodeIndex };
    }
    return cursor;
  }

  // UP / DOWN giữa tử-mẫu hoặc cận trên-dưới
  const p = findParent(root, slot.id);
  if (p) {
    if (p.node.kind === "frac") {
      const target = dir === "UP" ? p.node.num : p.node.den;
      return { slotId: target.id, index: target.nodes.length };
    }
    if (p.node.kind === "int" || p.node.kind === "sum") {
      const target = dir === "UP" ? p.node.high : p.node.low;
      return { slotId: target.id, index: target.nodes.length };
    }
  }
  return cursor;
}

export function serializeToEval(slot: MathSlot): string {
  return slot.nodes
    .map((n) => {
      switch (n.kind) {
        case "ch": return n.ch;
        case "frac": return `((${serializeToEval(n.num)})/(${serializeToEval(n.den)}))`;
        case "sqrt": return `sqrt(${serializeToEval(n.body)})`;
        case "abs": return `abs(${serializeToEval(n.body)})`;
        case "nroot": return `nroot(${serializeToEval(n.idx)},${serializeToEval(n.body)})`;
        case "logb": return `logb(${serializeToEval(n.base)},${serializeToEval(n.arg)})`;
        case "pow": return `^(${serializeToEval(n.exp)})`;
        case "int": return `∫(${serializeToEval(n.body)},${serializeToEval(n.low)},${serializeToEval(n.high)})`;
        case "deriv": return `d/dx(${serializeToEval(n.body)},${serializeToEval(n.at)})`;
        case "sum": return `Σ(${serializeToEval(n.body)},${serializeToEval(n.low)},${serializeToEval(n.high)})`;
      }
    })
    .join("");
}

export function serializeToLatex(slot: MathSlot): string {
  return slot.nodes
    .map((n) => {
      switch (n.kind) {
        case "ch":
          return n.ch
            .replace(/×/g, " \\times ")
            .replace(/÷/g, " \\div ")
            .replace(/π/g, "\\pi ")
            .replace(/²/g, "^{2}")
            .replace(/³/g, "^{3}");
        case "frac": return `\\dfrac{${serializeToLatex(n.num)}}{${serializeToLatex(n.den)}}`;
        case "sqrt": return `\\sqrt{${serializeToLatex(n.body)}}`;
        case "abs": return `\\left|${serializeToLatex(n.body)}\\right|`;
        case "nroot": return `\\sqrt[${serializeToLatex(n.idx)}]{${serializeToLatex(n.body)}}`;
        case "logb": return `\\log_{${serializeToLatex(n.base)}}\\left(${serializeToLatex(n.arg)}\\right)`;
        case "pow": return `^{${serializeToLatex(n.exp)}}`;
        case "int": return `\\int_{${serializeToLatex(n.low)}}^{${serializeToLatex(n.high)}} \\left(${serializeToLatex(n.body)}\\right) dx`;
        case "deriv": return `\\left.\\dfrac{d}{dx}\\left(${serializeToLatex(n.body)}\\right)\\right|_{x=${serializeToLatex(n.at)}}`;
        case "sum": return `\\sum_{x=${serializeToLatex(n.low)}}^{${serializeToLatex(n.high)}} \\left(${serializeToLatex(n.body)}\\right)`;
      }
    })
    .join("");
}

interface NaturalViewProps {
  slot: MathSlot;
  cursor: CursorPos;
  onSelectSlot: (pos: CursorPos) => void;
  isRoot?: boolean;
}

export function NaturalMathView({ slot, cursor, onSelectSlot, isRoot = false }: NaturalViewProps) {
  const isActiveSlot = cursor.slotId === slot.id;
  const isEmpty = slot.nodes.length === 0;

  return (
    <span
      className={`${styles.mathSlot} ${!isRoot && isEmpty ? styles.mathBoxEmpty : ""} ${
        !isRoot && isActiveSlot ? styles.mathBoxActive : ""
      }`}
      onClick={(e) => {
        e.stopPropagation();
        onSelectSlot({ slotId: slot.id, index: slot.nodes.length });
      }}
    >
      {isActiveSlot && cursor.index === 0 && <span className={styles.lcdCursor} />}
      {!isRoot && isEmpty && !isActiveSlot && <span className={styles.placeholderBox}>□</span>}
      {slot.nodes.map((node, idx) => (
        <React.Fragment key={node.id}>
          {renderNode(node, cursor, onSelectSlot)}
          {isActiveSlot && cursor.index === idx + 1 && <span className={styles.lcdCursor} />}
        </React.Fragment>
      ))}
    </span>
  );
}

function RadicalHookSvg() {
  return (
    <svg
      className={styles.mRadicalSvg}
      viewBox="0 0 14 24"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path
        d="M0.6 13.5 L3.3 11.8 L6.3 22 L12.6 0 L14.6 0"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        vectorEffect="non-scaling-stroke"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function renderNode(
  node: MathNode,
  cursor: CursorPos,
  onSelectSlot: (pos: CursorPos) => void
) {
  switch (node.kind) {
    case "ch":
      return <span className={styles.mathChar}>{node.ch}</span>;

    case "frac":
      return (
        <span className={styles.mFrac}>
          <span className={styles.mFracNum}>
            <NaturalMathView slot={node.num} cursor={cursor} onSelectSlot={onSelectSlot} />
          </span>
          <span className={styles.mFracDen}>
            <NaturalMathView slot={node.den} cursor={cursor} onSelectSlot={onSelectSlot} />
          </span>
        </span>
      );

    case "sqrt":
      return (
        <span className={styles.mRadical}>
          <RadicalHookSvg />
          <span className={styles.mRadicalBody}>
            <NaturalMathView slot={node.body} cursor={cursor} onSelectSlot={onSelectSlot} />
          </span>
        </span>
      );

    case "abs":
      return (
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            borderLeft: "1.8px solid currentColor",
            borderRight: "1.8px solid currentColor",
            padding: "0 3px",
            margin: "0 2px",
            lineHeight: 1.15,
          }}
        >
          <NaturalMathView slot={node.body} cursor={cursor} onSelectSlot={onSelectSlot} />
        </span>
      );

    case "nroot":
      return (
        <span className={styles.mRadical}>
          <span className={styles.mRootIdx}>
            <NaturalMathView slot={node.idx} cursor={cursor} onSelectSlot={onSelectSlot} />
          </span>
          <RadicalHookSvg />
          <span className={styles.mRadicalBody}>
            <NaturalMathView slot={node.body} cursor={cursor} onSelectSlot={onSelectSlot} />
          </span>
        </span>
      );

    case "logb":
      return (
        <span className={styles.mLog}>
          <span>log</span>
          <span className={styles.mLogBase}>
            <NaturalMathView slot={node.base} cursor={cursor} onSelectSlot={onSelectSlot} />
          </span>
          <span>(</span>
          <NaturalMathView slot={node.arg} cursor={cursor} onSelectSlot={onSelectSlot} />
          <span>)</span>
        </span>
      );

    case "pow":
      return (
        <span className={styles.mPow}>
          <NaturalMathView slot={node.exp} cursor={cursor} onSelectSlot={onSelectSlot} />
        </span>
      );

    case "int":
      return (
        <span className={styles.mInt}>
          <span className={styles.mIntLimits}>
            <span className={styles.mLimitSmall}>
              <NaturalMathView slot={node.high} cursor={cursor} onSelectSlot={onSelectSlot} />
            </span>
            <span className={styles.mIntSym}>∫</span>
            <span className={styles.mLimitSmall}>
              <NaturalMathView slot={node.low} cursor={cursor} onSelectSlot={onSelectSlot} />
            </span>
          </span>
          <span>(</span>
          <NaturalMathView slot={node.body} cursor={cursor} onSelectSlot={onSelectSlot} />
          <span>)dx</span>
        </span>
      );

    case "deriv":
      return (
        <span className={styles.mDeriv}>
          <span className={styles.mFrac}>
            <span className={styles.mFracNum}>d</span>
            <span className={styles.mFracDen}>dx</span>
          </span>
          <span>(</span>
          <NaturalMathView slot={node.body} cursor={cursor} onSelectSlot={onSelectSlot} />
          <span>)|</span>
          <span className={styles.mLogBase}>
            x=<NaturalMathView slot={node.at} cursor={cursor} onSelectSlot={onSelectSlot} />
          </span>
        </span>
      );

    case "sum":
      return (
        <span className={styles.mInt}>
          <span className={styles.mIntLimits}>
            <span className={styles.mLimitSmall}>
              <NaturalMathView slot={node.high} cursor={cursor} onSelectSlot={onSelectSlot} />
            </span>
            <span className={styles.mSumSym}>Σ</span>
            <span className={styles.mLimitSmall}>
              <NaturalMathView slot={node.low} cursor={cursor} onSelectSlot={onSelectSlot} />
            </span>
          </span>
          <span>(</span>
          <NaturalMathView slot={node.body} cursor={cursor} onSelectSlot={onSelectSlot} />
          <span>)</span>
        </span>
      );
  }
}