"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import styles from "./calculator.module.css";
import {
  AngleMode,
  ExactFormat,
  VarMap,
  evaluateExpression,
  factorizeInteger,
  formatDMS,
  formatDecimal,
  solveEquationNumeric,
} from "./mathEngine";
import {
  CursorPos,
  MathSlot,
  NaturalMathView,
  TemplateKind,
  createEmptyRoot,
  deleteBeforeCursor,
  insertCharNode,
  insertTemplateNode,
  moveCursor,
  serializeToEval,
  serializeToLatex,
} from "./NaturalEditor";
import AdvancedModes, { CalcMode } from "./AdvancedModes";
import { CALC_THEMES, getThemeById, themeToCssStyle } from "./themes";
import {
  IFUN_MODELS,
  IfunModelId,
  getIfunColorway,
  getIfunModel,
  ifunToCssStyle,
} from "./ifunSkins";
import { evaluateComplexExpression, hasComplexUnit } from "./complexEngine";

const GUIDE_FILE_ID = "1VdH_DI3JjLqaeNhy6BUaC0azy92Zf6Qk";
const GUIDE_PREVIEW_URL = `https://drive.google.com/file/d/${GUIDE_FILE_ID}/preview`;
const GUIDE_VIEW_URL = `https://drive.google.com/file/d/${GUIDE_FILE_ID}/view`;
const GUIDE_DOWNLOAD_URL = `https://drive.google.com/uc?export=download&id=${GUIDE_FILE_ID}`;

const GRAPHIC_MODES: CalcMode[] = [
  "INEQ2D", "CONIC", "GEO", "GRAPH",
  "BAYES", "SHEET", "CHEM", "PHYSICS", "BIO",
  "MENSURATION", "CAS", "SURVEY3D", "CALC_APP", "OXYZ_PRO", "SEQ_EXP",
];

interface KeyDef {
  label: string;
  shiftLabel?: string;
  alphaLabel?: string;
  insert?: string;
  template?: TemplateKind;
  shiftInsert?: string;
  shiftTemplate?: TemplateKind;
  alphaInsert?: string;
  alphaTemplate?: TemplateKind;
  modeJump?: CalcMode;
  shiftModeJump?: CalcMode;
  alphaModeJump?: CalcMode;
  action?: "CALC_MODE" | "SOLVE" | "STO" | "SD" | "DMS" | "MPLUS" | "OPTN";
}

const MENU_ITEMS: Array<{ id: CalcMode; code: string; name: string }> = [
  { id: "CALC", code: "1", name: "Tính 2D" },
  { id: "COMPLEX", code: "2", name: "Số phức" },
  { id: "POLY", code: "3", name: "PT Bậc 2–10" },
  { id: "SYS", code: "4", name: "Hệ PT 2–4" },
  { id: "INEQ1D", code: "5", name: "BPT 1 ẩn" },
  { id: "INEQ2D", code: "6", name: "Hệ BPT 2D" },
  { id: "TABLE", code: "7", name: "Bảng f(x)" },
  { id: "MATRIX", code: "8", name: "Ma trận" },
  { id: "VECTOR", code: "9", name: "Vectơ 2/3D" },
  { id: "STATS", code: "10", name: "TK ghép nhóm" },
  { id: "LOGIC", code: "11", name: "Mệnh đề ∀∃" },
  { id: "CONIC", code: "12", name: "3 Conic" },
  { id: "TRIG", code: "13", name: "PT L.giác" },
  { id: "LIMIT", code: "14", name: "Giới hạn" },
  { id: "ANTIDERIV", code: "15", name: "Ng.hàm +C" },
  { id: "GEO", code: "16", name: "Hình 2D/3D" },
  { id: "GRAPH", code: "17", name: "Đồ thị f(x)" },
  { id: "BAYES", code: "18", name: "XS & Bayes" },
  { id: "TRIANGLE", code: "19", name: "Tam giác/Oxyz" },
  { id: "BASEN", code: "20", name: "Base-N & Tỉ lệ" },
  { id: "SHEET", code: "21", name: "Bảng tính" },
  { id: "CHEM", code: "22", name: "Hóa KNTT" },
  { id: "PHYSICS", code: "23", name: "Vật lý/ĐV" },
  { id: "BIO", code: "24", name: "Sinh ADN" },
  { id: "DERIV", code: "25", name: "Đạo hàm" },
  { id: "MENSURATION", code: "26", name: "S & V Hình" },
  { id: "CAS", code: "27", name: "Xưởng CAS" },
  { id: "SURVEY3D", code: "28", name: "Khảo sát & 3D" },
  { id: "CALC_APP", code: "29", name: "S & V Tích phân" },
  { id: "OXYZ_PRO", code: "30", name: "Oxyz Pro" },
  { id: "SEQ_EXP", code: "31", name: "CSC–CSN & Mũ" },
];

const SCI_KEYS: KeyDef[] = [
  // Hàng 1
  { label: "OPTN", shiftLabel: "MENU", alphaLabel: "VAR", action: "OPTN" },
  { label: "CALC", shiftLabel: "SOLVE", alphaLabel: "=", alphaInsert: "=", action: "CALC_MODE" },
  { label: "∫□", shiftLabel: "d/dx", alphaLabel: "∫+C", template: "int", shiftTemplate: "deriv", alphaModeJump: "ANTIDERIV" },
  { label: "x", shiftLabel: "Σ□", alphaLabel: "lim", insert: "x", shiftTemplate: "sum", alphaModeJump: "LIMIT" },
  { label: "a/b", shiftLabel: "ⁿ√□", alphaLabel: "y", template: "frac", shiftTemplate: "nroot", alphaInsert: "y" },
  { label: "√□", shiftLabel: "ⁿ√□", alphaLabel: "Abs", template: "sqrt", shiftTemplate: "nroot", alphaTemplate: "abs" },
  // Hàng 2
  { label: "x²", shiftLabel: "x³", alphaLabel: "A", insert: "²", shiftInsert: "³", alphaInsert: "A" },
  { label: "x^□", shiftLabel: "ⁿ√□", alphaLabel: "B", template: "pow", shiftTemplate: "nroot", alphaInsert: "B" },
  { label: "log□", shiftLabel: "10ˣ", alphaLabel: "C", template: "logb", shiftInsert: "pow10(", alphaInsert: "C" },
  { label: "ln", shiftLabel: "eˣ", alphaLabel: "D", insert: "ln(", shiftInsert: "exp(", alphaInsert: "D" },
  { label: "(−)", shiftLabel: "log", alphaLabel: "E", insert: "-", shiftInsert: "log(", alphaInsert: "E" },
  { label: "°'\"", shiftLabel: "FACT", alphaLabel: "F", alphaInsert: "F", action: "DMS" },
  // Hàng 3
  { label: "sin", shiftLabel: "sin⁻¹", alphaLabel: "nPr", insert: "sin(", shiftInsert: "asin(", alphaInsert: "nPr(" },
  { label: "cos", shiftLabel: "cos⁻¹", alphaLabel: "nCr", insert: "cos(", shiftInsert: "acos(", alphaInsert: "nCr(" },
  { label: "tan", shiftLabel: "tan⁻¹", alphaLabel: "GCD", insert: "tan(", shiftInsert: "atan(", alphaInsert: "GCD(" },
  { label: "cot", shiftLabel: "cot⁻¹", alphaLabel: "LCM", insert: "cot(", shiftInsert: "acot(", alphaInsert: "LCM(" },
  { label: "(", shiftLabel: "i", alphaLabel: "x", insert: "(", shiftInsert: "i", alphaInsert: "x" },
  { label: ")", shiftLabel: "%", alphaLabel: "y", insert: ")", shiftInsert: "%", alphaInsert: "y" },
  // Hàng 4
  { label: "STO", shiftLabel: "VAR", alphaLabel: "M", action: "STO" },
  { label: "x⁻¹", shiftLabel: "x!", alphaLabel: "SYS", insert: "⁻¹", shiftInsert: "!", alphaModeJump: "SYS" },
  { label: "GEO", shiftLabel: "GRAPH", alphaLabel: "CONIC", modeJump: "GEO", shiftModeJump: "GRAPH", alphaModeJump: "CONIC" },
  { label: "S⇔D", shiftLabel: "TRIG", alphaLabel: "∀∃", action: "SD", shiftModeJump: "TRIG", alphaModeJump: "LOGIC" },
  { label: "M+", shiftLabel: "M−", alphaLabel: "M", alphaInsert: "M", action: "MPLUS" },
  { label: "SOLVE", shiftLabel: "≈", alphaLabel: "=", action: "SOLVE" },
];

type LcdPromptState =
  | null
  | { kind: "SOLVE"; raw: string; value: string; fresh: boolean }
  | {
      kind: "CALC";
      raw: string;
      varList: string[];
      step: number;
      collected: VarMap;
      value: string;
      fresh: boolean;
    };

function setNativeInputValue(input: HTMLInputElement, nextVal: string) {
  const setter = Object.getOwnPropertyDescriptor(
    window.HTMLInputElement.prototype,
    "value"
  )?.set;
  if (setter) {
    setter.call(input, nextVal);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

function renderPrettyRadical(text: string) {
  const m = text.match(/^(-?\d*)√(\d+)$/);
  if (!m) return <span>{text}</span>;
  const coef = m[1] ?? "";
  const rad = m[2] ?? "";
  return (
    <span style={{ display: "inline-flex", alignItems: "center" }}>
      {coef && <span>{coef}</span>}
      <span className={styles.mRadical}>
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
        <span className={styles.mRadicalBody}>{rad}</span>
      </span>
    </span>
  );
}

function renderKeyVisual(label: string, isLegend = false) {
  if (label === "√□") {
    return (
      <svg
        width={isLegend ? 16 : 20}
        height={isLegend ? 11 : 14}
        viewBox="0 0 22 15"
        style={{ display: "inline-block", verticalAlign: "middle" }}
        aria-label="Căn bậc hai"
      >
        <path
          d="M1 8.5 L3.4 7.3 L5.8 13.2 L9.8 1.5 L20.5 1.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="11.5" y="4.5" width="7.2" height="7.2" rx="0.8" fill="currentColor" />
      </svg>
    );
  }
  if (label === "ⁿ√□") {
    return (
      <svg
        width="17"
        height="11"
        viewBox="0 0 22 14"
        style={{ display: "inline-block", verticalAlign: "-1px" }}
        aria-label="Căn bậc n"
      >
        <rect
          x="0.8"
          y="1.2"
          width="4.2"
          height="4.2"
          rx="0.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M3.2 8.5 L5.2 7.5 L7.4 12.6 L11.2 1.8 L21 1.8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect
          x="12.8"
          y="4.5"
          width="6.5"
          height="6.5"
          rx="0.6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
        />
      </svg>
    );
  }
  return label;
}

export default function CalculatorPage() {
  const [mode, setMode] = useState<CalcMode>("CALC");
  const [skin, setSkin] = useState<"580" | "880" | "glass">("580");
  const [themeId, setThemeId] = useState<string>("classic");
  const [lcdTheme, setLcdTheme] = useState<"CLASSIC" | "HD">("CLASSIC");
  const [zoomLarge, setZoomLarge] = useState(false);

  const [ifunModelId, setIfunModelId] = useState<IfunModelId>("19hp");
  const [ifunColorId, setIfunColorId] = useState<string>("19hp-liquid-sky");
  const [clockStr, setClockStr] = useState("16:20");

  const isGraphicMode = GRAPHIC_MODES.includes(mode);
  const isInlineLcdMode = mode !== "CALC" && mode !== "MENU" && !isGraphicMode;

  const lcdRef = useRef<HTMLDivElement | null>(null);
  const activeLcdInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem("huy990_theme");
    if (saved) setThemeId(saved);
    const savedSkin = window.localStorage.getItem("huy990_skin");
    if (savedSkin === "580" || savedSkin === "880" || savedSkin === "glass") {
      setSkin(savedSkin);
    }
    const savedIfunModel = window.localStorage.getItem("huy990_ifun_model") as IfunModelId | null;
    if (savedIfunModel && IFUN_MODELS.some((m) => m.id === savedIfunModel)) {
      setIfunModelId(savedIfunModel);
    }
    const savedIfunColor = window.localStorage.getItem("huy990_ifun_color");
    if (savedIfunColor) setIfunColorId(savedIfunColor);

    const updateClock = () => {
      const now = new Date();
      setClockStr(
        `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`
      );
    };
    updateClock();
    const timer = window.setInterval(updateClock, 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!isInlineLcdMode) {
      activeLcdInputRef.current = null;
      return;
    }
    const timer = window.setTimeout(() => {
      const firstInput = lcdRef.current?.querySelector<HTMLInputElement>("input:not([type='checkbox'])");
      if (firstInput) {
        firstInput.focus();
        activeLcdInputRef.current = firstInput;
      }
    }, 30);
    return () => window.clearTimeout(timer);
  }, [mode, isInlineLcdMode]);

  const handleSelectSkin = (next: "580" | "880" | "glass") => {
    setSkin(next);
    window.localStorage.setItem("huy990_skin", next);
  };

  const handleSelectTheme = (id: string) => {
    setThemeId(id);
    window.localStorage.setItem("huy990_theme", id);
    if (skin === "glass") handleSelectSkin("580");
  };

  const handleSelectIfunModel = (nextModelId: IfunModelId) => {
    const spec = getIfunModel(nextModelId);
    const firstColor = spec.colors[0]!.id;
    setIfunModelId(nextModelId);
    setIfunColorId(firstColor);
    window.localStorage.setItem("huy990_ifun_model", nextModelId);
    window.localStorage.setItem("huy990_ifun_color", firstColor);
    if (skin !== "glass") handleSelectSkin("glass");
  };

  const handleSelectIfunColor = (colorId: string) => {
    setIfunColorId(colorId);
    window.localStorage.setItem("huy990_ifun_color", colorId);
    if (skin !== "glass") handleSelectSkin("glass");
  };

  const activeTheme = getThemeById(themeId);
  const activeIfunModel = getIfunModel(ifunModelId);
  const activeIfunColor = getIfunColorway(activeIfunModel, ifunColorId);

  const [rootSlot, setRootSlot] = useState<MathSlot>(() => createEmptyRoot());
  const [cursor, setCursor] = useState<CursorPos>({ slotId: "root", index: 0 });
  const [resultVal, setResultVal] = useState<number>(0);
  const [resultDecimal, setResultDecimal] = useState("0");
  const [resultExact, setResultExact] = useState<ExactFormat | undefined>(undefined);
  const [displayMode, setDisplayMode] = useState<"EXACT" | "DEC" | "EXTRA">("EXACT");
  const [extraOutput, setExtraOutput] = useState("");
  const [isError, setIsError] = useState(false);
  const [justEvaluated, setJustEvaluated] = useState(false);

  const [angleMode, setAngleMode] = useState<AngleMode>("DEG");
  const [isShift, setIsShift] = useState(false);
  const [isAlpha, setIsAlpha] = useState(false);
  const [pendingSto, setPendingSto] = useState(false);
  const [lcdPrompt, setLcdPrompt] = useState<LcdPromptState>(null);
  const [initialPhyTab, setInitialPhyTab] = useState<"UNIT" | "CONST" | "SOLVER">("SOLVER");

  const [vars, setVars] = useState<VarMap>({
    Ans: 0, PreAns: 0, A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, x: 0, y: 0, M: 0,
  });

  const [showKeyLog, setShowKeyLog] = useState(false);
  const [showVars, setShowVars] = useState(false);
  const [showLatex, setShowLatex] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [keyLogs, setKeyLogs] = useState<string[]>([]);
  const popupRef = useRef<Window | null>(null);

  const pushLog = useCallback((label: string) => {
    setKeyLogs((prev) => [...prev.slice(-79), label]);
  }, []);

  const exprPlain = serializeToEval(rootSlot);
  const exprLatex = serializeToLatex(rootSlot);

  const displayedPlainResult = (() => {
    if (isError) return resultDecimal;
    if (displayMode === "EXTRA") return extraOutput || resultDecimal;
    if (displayMode === "EXACT" && resultExact) return resultExact.plain;
    return resultDecimal;
  })();

  const fullLatex = (() => {
    const left = exprLatex || "0";
    if (isError) return left;
    const right = displayMode === "EXACT" && resultExact ? resultExact.latex : resultDecimal;
    return `${left} = ${right}`;
  })();

  useEffect(() => {
    const win = popupRef.current;
    if (!win || win.closed) return;
    const eEl = win.document.getElementById("popup-expr");
    const rEl = win.document.getElementById("popup-res");
    const mEl = win.document.getElementById("popup-mode");
    if (eEl) eEl.textContent = exprPlain || " ";
    if (rEl) rEl.textContent = displayedPlainResult;
    if (mEl) mEl.textContent = `huy-990 PRO | ${angleMode} | ${mode}`;
  }, [exprPlain, displayedPlainResult, angleMode, mode]);

  const getTargetLcdInput = useCallback((): HTMLInputElement | null => {
    const current = activeLcdInputRef.current;
    if (current && lcdRef.current?.contains(current)) return current;
    const first = lcdRef.current?.querySelector<HTMLInputElement>("input:not([type='checkbox'])") ?? null;
    activeLcdInputRef.current = first;
    return first;
  }, []);

  const confirmLcdPrompt = useCallback(() => {
    if (!lcdPrompt) return;

    if (lcdPrompt.kind === "SOLVE") {
      const evalX0 = evaluateExpression(lcdPrompt.value || "0", angleMode, vars);
      const x0 = evalX0.ok && evalX0.value !== undefined ? evalX0.value : Number(lcdPrompt.value) || 0;
      const solved = solveEquationNumeric(lcdPrompt.raw, x0, angleMode, vars);
      if (solved.ok && solved.root !== undefined) {
        const val = solved.root;
        setResultVal(val);
        setResultDecimal(formatDecimal(val));
        setResultExact(undefined);
        setExtraOutput(`x = ${formatDecimal(val)}\nL − R = 0`);
        setDisplayMode("EXTRA");
        setVars((prev) => ({ ...prev, x: val, Ans: val }));
        setIsError(false);
        setJustEvaluated(true);
      } else {
        setResultDecimal(solved.error || "Can't Solve");
        setIsError(true);
      }
      setLcdPrompt(null);
      return;
    }

    const currentVar = lcdPrompt.varList[lcdPrompt.step];
    const nextVars: VarMap = { ...lcdPrompt.collected };
    if (currentVar) {
      const evalV = evaluateExpression(lcdPrompt.value || "0", angleMode, nextVars);
      nextVars[currentVar] = evalV.ok && evalV.value !== undefined ? evalV.value : Number(lcdPrompt.value) || 0;
    }

    if (lcdPrompt.step + 1 < lcdPrompt.varList.length) {
      const nextVar = lcdPrompt.varList[lcdPrompt.step + 1]!;
      setLcdPrompt({
        ...lcdPrompt,
        step: lcdPrompt.step + 1,
        collected: nextVars,
        value: String(nextVars[nextVar] ?? 0),
        fresh: true,
      });
      return;
    }

    setVars(nextVars);
    const res = evaluateExpression(lcdPrompt.raw, angleMode, nextVars);
    if (res.ok && res.value !== undefined) {
      setResultVal(res.value);
      setResultDecimal(res.decimalText);
      setResultExact(res.exact);
      setDisplayMode(res.exact ? "EXACT" : "DEC");
      setExtraOutput("");
      setIsError(false);
      setJustEvaluated(true);
    } else {
      setResultDecimal(res.error || "Syntax ERROR");
      setIsError(true);
    }
    setLcdPrompt(null);
  }, [angleMode, lcdPrompt, vars]);

  const handleInsertChar = useCallback(
    (token: string, logLabel?: string) => {
      pushLog(logLabel || token);

      if (lcdPrompt) {
        const clean = token
          .replace(/×/g, "*")
          .replace(/÷/g, "/")
          .replace(/−/g, "-")
          .replace(/²/g, "^2")
          .replace(/³/g, "^3")
          .replace(/⁻¹/g, "^(-1)");
        setLcdPrompt((prev) =>
          prev
            ? {
                ...prev,
                value: prev.fresh ? clean : prev.value + clean,
                fresh: false,
              }
            : null
        );
        setIsShift(false);
        setIsAlpha(false);
        return;
      }

      if (isInlineLcdMode) {
        const input = getTargetLcdInput();
        if (input) {
          const cleanToken = token
            .replace(/×/g, "*")
            .replace(/÷/g, "/")
            .replace(/−/g, "-")
            .replace(/²/g, "^2")
            .replace(/³/g, "^3")
            .replace(/⁻¹/g, "^(-1)");
          const start = input.selectionStart ?? input.value.length;
          const end = input.selectionEnd ?? input.value.length;
          const nextVal = input.value.slice(0, start) + cleanToken + input.value.slice(end);
          setNativeInputValue(input, nextVal);
          input.focus();
          const nextPos = start + cleanToken.length;
          input.setSelectionRange(nextPos, nextPos);
        }
        setIsShift(false);
        setIsAlpha(false);
        return;
      }

      if (mode !== "CALC") setMode("CALC");

      if (pendingSto && token.length === 1 && "ABCDEFxyM".includes(token)) {
        setVars((prev) => ({ ...prev, [token]: resultVal }));
        setExtraOutput(`Đã lưu ${formatDecimal(resultVal)} → ${token}`);
        setDisplayMode("EXTRA");
        setPendingSto(false);
        setIsShift(false);
        setIsAlpha(false);
        return;
      }

      setPendingSto(false);
      setIsError(false);
      setExtraOutput("");

      const isOp = ["+", "-", "×", "÷", "^", "²", "³", "⁻¹", "!", "%"].includes(token);
      if (justEvaluated) {
        const fresh = createEmptyRoot();
        let nextState = { root: fresh, cursor: { slotId: fresh.id, index: 0 } };
        if (isOp) {
          nextState = insertCharNode(nextState.root, nextState.cursor, "Ans");
        }
        nextState = insertCharNode(nextState.root, nextState.cursor, token);
        setRootSlot(nextState.root);
        setCursor(nextState.cursor);
      } else {
        const res = insertCharNode(rootSlot, cursor, token);
        setRootSlot(res.root);
        setCursor(res.cursor);
      }
      setJustEvaluated(false);
      setIsShift(false);
      setIsAlpha(false);
    },
    [cursor, getTargetLcdInput, isInlineLcdMode, justEvaluated, lcdPrompt, mode, pendingSto, pushLog, resultVal, rootSlot]
  );

  const handleInsertTemplate = useCallback(
    (kind: TemplateKind, logLabel?: string) => {
      pushLog(logLabel || kind);

      if (lcdPrompt || isInlineLcdMode) {
        const map: Record<TemplateKind, string> = {
          frac: "/",
          sqrt: "√(",
          nroot: "nroot(",
          logb: "logb(",
          pow: "^",
          int: "∫(",
          deriv: "d/dx(",
          sum: "Σ(",
          abs: "abs(",
        };
        handleInsertChar(map[kind], logLabel);
        return;
      }

      if (mode !== "CALC") setMode("CALC");
      setPendingSto(false);
      setIsError(false);
      setExtraOutput("");

      if (justEvaluated && kind !== "pow" && kind !== "frac") {
        const fresh = createEmptyRoot();
        const res = insertTemplateNode(fresh, { slotId: fresh.id, index: 0 }, kind);
        setRootSlot(res.root);
        setCursor(res.cursor);
      } else {
        const res = insertTemplateNode(rootSlot, cursor, kind);
        setRootSlot(res.root);
        setCursor(res.cursor);
      }
      setJustEvaluated(false);
      setIsShift(false);
      setIsAlpha(false);
    },
    [cursor, handleInsertChar, isInlineLcdMode, justEvaluated, lcdPrompt, mode, pushLog, rootSlot]
  );

  const handleClear = useCallback(() => {
    pushLog("AC");
    if (lcdPrompt) {
      setLcdPrompt(null);
      return;
    }

    if (isInlineLcdMode) {
      const input = getTargetLcdInput();
      if (input) {
        setNativeInputValue(input, "");
        input.focus();
      }
      setIsShift(false);
      setIsAlpha(false);
      return;
    }

    const fresh = createEmptyRoot();
    setRootSlot(fresh);
    setCursor({ slotId: fresh.id, index: 0 });
    setResultDecimal("0");
    setResultExact(undefined);
    setExtraOutput("");
    setDisplayMode("EXACT");
    setIsError(false);
    setJustEvaluated(false);
    setIsShift(false);
    setIsAlpha(false);
    setPendingSto(false);
  }, [getTargetLcdInput, isInlineLcdMode, lcdPrompt, pushLog]);

  const handleDelete = useCallback(() => {
    pushLog("DEL");
    if (lcdPrompt) {
      setLcdPrompt((prev) =>
        prev ? { ...prev, value: prev.value.slice(0, -1), fresh: false } : null
      );
      return;
    }
    if (isInlineLcdMode) {
      const input = getTargetLcdInput();
      if (input) {
        const start = input.selectionStart ?? input.value.length;
        const end = input.selectionEnd ?? input.value.length;
        if (start !== end) {
          setNativeInputValue(input, input.value.slice(0, start) + input.value.slice(end));
          input.setSelectionRange(start, start);
        } else if (start > 0) {
          setNativeInputValue(input, input.value.slice(0, start - 1) + input.value.slice(start));
          input.setSelectionRange(start - 1, start - 1);
        }
        input.focus();
      }
      return;
    }

    setIsError(false);
    setJustEvaluated(false);
    const res = deleteBeforeCursor(rootSlot, cursor);
    setRootSlot(res.root);
    setCursor(res.cursor);
  }, [cursor, getTargetLcdInput, isInlineLcdMode, lcdPrompt, pushLog, rootSlot]);

  const handleEvaluate = useCallback(() => {
    pushLog("EXE");
    if (lcdPrompt) {
      confirmLcdPrompt();
      return;
    }

    if (isInlineLcdMode) {
      const buttons = Array.from(lcdRef.current?.querySelectorAll<HTMLButtonElement>("button") ?? []);
      const execBtn = buttons.find((b) =>
        /(Giải|Tính|Lập bảng|Kiểm tra|Tìm nguyên hàm)/.test(b.textContent ?? "")
      );
      if (execBtn) execBtn.click();
      return;
    }

    if (mode !== "CALC") return;
    const raw = serializeToEval(rootSlot).trim();
    if (!raw) return;

    if (raw.includes("=")) {
      const solved = solveEquationNumeric(raw, vars.x ?? 0, angleMode, vars);
      if (solved.ok && solved.root !== undefined) {
        const val = solved.root;
        setResultVal(val);
        setResultDecimal(formatDecimal(val));
        setResultExact(undefined);
        setExtraOutput(`x = ${formatDecimal(val)}`);
        setDisplayMode("EXTRA");
        setVars((prev) => ({ ...prev, PreAns: prev.Ans ?? 0, Ans: val, x: val }));
        setIsError(false);
        setJustEvaluated(true);
      } else {
        setResultDecimal(solved.error || "Can't Solve");
        setIsError(true);
      }
      setIsShift(false);
      setIsAlpha(false);
      return;
    }

    if (hasComplexUnit(raw)) {
      const cres = evaluateComplexExpression(raw, angleMode, vars);
      if (cres.ok) {
        setResultDecimal(cres.polar);
        setResultExact({ plain: cres.algebraic, latex: cres.latex });
        setDisplayMode("EXACT");
        setExtraOutput("");
        setIsError(false);
        setJustEvaluated(true);
      } else {
        setResultDecimal(cres.error || "Syntax ERROR");
        setResultExact(undefined);
        setIsError(true);
      }
      setIsShift(false);
      setIsAlpha(false);
      return;
    }

    const res = evaluateExpression(raw, angleMode, vars);
    if (res.ok && res.value !== undefined) {
      const val = res.value;
      setResultVal(val);
      setResultDecimal(res.decimalText);
      setResultExact(res.exact);
      setDisplayMode(res.exact ? "EXACT" : "DEC");
      setExtraOutput("");
      setVars((prev) => ({ ...prev, PreAns: prev.Ans ?? 0, Ans: val }));
      setIsError(false);
      setJustEvaluated(true);
    } else {
      setResultDecimal(res.error || "Syntax ERROR");
      setResultExact(undefined);
      setIsError(true);
      setJustEvaluated(false);
    }
    setIsShift(false);
    setIsAlpha(false);
  }, [angleMode, confirmLcdPrompt, isInlineLcdMode, lcdPrompt, mode, pushLog, rootSlot, vars]);

  const handleToggleSD = useCallback(() => {
    pushLog("S⇔D");
    if (isError) return;
    setDisplayMode((prev) => (prev === "EXACT" ? "DEC" : resultExact ? "EXACT" : "DEC"));
  }, [isError, pushLog, resultExact]);

  const handleRunSolve = useCallback(() => {
    pushLog("SOLVE");
    const raw = serializeToEval(rootSlot).trim();
    if (!raw) return;
    setIsError(false);
    setLcdPrompt({ kind: "SOLVE", raw, value: String(vars.x ?? 0), fresh: true });
    setIsShift(false);
    setIsAlpha(false);
  }, [pushLog, rootSlot, vars.x]);

  const handleRunCalc = useCallback(() => {
    pushLog("CALC");
    const raw = serializeToEval(rootSlot).trim();
    if (!raw) return;
    const stripped = raw.replace(
      /(PreAns|Ans|GCD|LCM|nPr|nCr|Int|Rnd|pow10|nroot|asin|acos|atan|acot|sqrt|logb|sin|cos|tan|cot|abs|exp|log|ln|pi)/g,
      ""
    );
    const usedVars = ["x", "y", "A", "B", "C", "D", "E", "F"].filter((v) =>
      stripped.includes(v)
    );
    if (usedVars.length === 0) {
      const res = evaluateExpression(raw, angleMode, vars);
      if (res.ok && res.value !== undefined) {
        setResultVal(res.value);
        setResultDecimal(res.decimalText);
        setResultExact(res.exact);
        setDisplayMode(res.exact ? "EXACT" : "DEC");
        setIsError(false);
        setJustEvaluated(true);
      }
      return;
    }
    const firstVar = usedVars[0]!;
    setIsError(false);
    setLcdPrompt({
      kind: "CALC",
      raw,
      varList: usedVars,
      step: 0,
      collected: { ...vars },
      value: String(vars[firstVar] ?? 0),
      fresh: true,
    });
    setIsShift(false);
    setIsAlpha(false);
  }, [angleMode, pushLog, rootSlot, vars]);

  const handleSciClick = (k: KeyDef) => {
    if (isAlpha) {
      if (k.alphaModeJump) {
        pushLog(`ALPHA+${k.alphaLabel}`);
        setMode(k.alphaModeJump);
        setIsAlpha(false);
        return;
      }
      if (k.alphaTemplate) {
        handleInsertTemplate(k.alphaTemplate, `ALPHA+${k.alphaLabel || k.alphaTemplate}`);
        return;
      }
      if (k.alphaInsert) {
        handleInsertChar(k.alphaInsert, `ALPHA+${k.alphaLabel || k.alphaInsert}`);
        return;
      }
    }

    if (isShift) {
      if (k.shiftModeJump) {
        pushLog(`SHIFT+${k.shiftLabel}`);
        setMode(k.shiftModeJump);
        setIsShift(false);
        return;
      }
      if (k.shiftTemplate) {
        handleInsertTemplate(k.shiftTemplate, `SHIFT+${k.shiftLabel}`);
        return;
      }
      if (k.action === "CALC_MODE") { handleRunSolve(); return; }
      if (k.action === "DMS") {
        pushLog("SHIFT+FACT");
        setExtraOutput(factorizeInteger(resultVal));
        setDisplayMode("EXTRA");
        setIsShift(false);
        return;
      }
      if (k.action === "STO") { setShowVars((v) => !v); setIsShift(false); return; }
      if (k.action === "MPLUS") {
        pushLog("M−");
        const nextM = (vars.M ?? 0) - resultVal;
        setVars((prev) => ({ ...prev, M: nextM }));
        setExtraOutput(`M = ${formatDecimal(nextM)}`);
        setDisplayMode("EXTRA");
        setIsShift(false);
        return;
      }
      if (k.shiftInsert) {
        handleInsertChar(k.shiftInsert, `SHIFT+${k.shiftLabel}`);
        return;
      }
    }

    if (k.modeJump) { pushLog(k.label); setMode(k.modeJump); return; }
    if (k.template) { handleInsertTemplate(k.template, k.label); return; }
    if (k.action === "CALC_MODE") { handleRunCalc(); return; }
    if (k.action === "SOLVE") { handleRunSolve(); return; }
    if (k.action === "SD") { handleToggleSD(); return; }
    if (k.action === "OPTN") { pushLog("OPTN"); setMode("MENU"); return; }
    if (k.action === "STO") {
      pushLog("STO");
      setPendingSto(true);
      setIsAlpha(true);
      setExtraOutput("Bấm phím biến (A–F, x, y, M) để lưu...");
      setDisplayMode("EXTRA");
      return;
    }
    if (k.action === "DMS") {
      pushLog("°'\"");
      setExtraOutput(formatDMS(resultVal));
      setDisplayMode("EXTRA");
      return;
    }
    if (k.action === "MPLUS") {
      pushLog("M+");
      const nextM = (vars.M ?? 0) + resultVal;
      setVars((prev) => ({ ...prev, M: nextM }));
      setExtraOutput(`M = ${formatDecimal(nextM)}`);
      setDisplayMode("EXTRA");
      return;
    }
    if (k.insert) handleInsertChar(k.insert, k.label);
  };

  const handleMove = useCallback(
    (dir: "LEFT" | "RIGHT" | "UP" | "DOWN") => {
      if (isInlineLcdMode) {
        const inputs = Array.from(
          lcdRef.current?.querySelectorAll<HTMLInputElement>("input:not([type='checkbox'])") ?? []
        );
        if (inputs.length === 0) return;
        const curr = getTargetLcdInput();
        const currIdx = curr ? inputs.indexOf(curr) : -1;
        const step = dir === "RIGHT" || dir === "DOWN" ? 1 : -1;
        const nextIdx = currIdx === -1 ? 0 : (currIdx + step + inputs.length) % inputs.length;
        const target = inputs[nextIdx];
        if (target) {
          target.focus();
          target.select();
          activeLcdInputRef.current = target;
        }
        return;
      }
      setCursor((prev) => moveCursor(rootSlot, prev, dir));
    },
    [getTargetLcdInput, isInlineLcdMode, rootSlot]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (mode !== "CALC") return;

      if (e.key >= "0" && e.key <= "9") { e.preventDefault(); handleInsertChar(e.key); }
      else if (e.key === ".") { e.preventDefault(); handleInsertChar("."); }
      else if (e.key === "+") { e.preventDefault(); handleInsertChar("+"); }
      else if (e.key === "-") { e.preventDefault(); handleInsertChar("-"); }
      else if (e.key === "*") { e.preventDefault(); handleInsertChar("×"); }
      else if (e.key === "/") { e.preventDefault(); handleInsertTemplate("frac", "a/b"); }
      else if (e.key === "^") { e.preventDefault(); handleInsertTemplate("pow", "x^□"); }
      else if (e.key === "|") { e.preventDefault(); handleInsertTemplate("abs", "Abs"); }
      else if (e.key === "(" || e.key === ")" || e.key === ",") { e.preventDefault(); handleInsertChar(e.key); }
      else if (e.key === "x" || e.key === "X") { e.preventDefault(); handleInsertChar("x"); }
      else if (e.key === "i" || e.key === "I") { e.preventDefault(); handleInsertChar("i"); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); handleMove("LEFT"); }
      else if (e.key === "ArrowRight") { e.preventDefault(); handleMove("RIGHT"); }
      else if (e.key === "ArrowUp") { e.preventDefault(); handleMove("UP"); }
      else if (e.key === "ArrowDown") { e.preventDefault(); handleMove("DOWN"); }
      else if (e.key === "Enter" || e.key === "=") { e.preventDefault(); handleEvaluate(); }
      else if (e.key === "Backspace") { e.preventDefault(); handleDelete(); }
      else if (e.key === "Escape") { e.preventDefault(); handleClear(); }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mode, handleInsertChar, handleInsertTemplate, handleMove, handleEvaluate, handleDelete, handleClear]);

  const openPopupDisplay = () => {
    const win = window.open("", "Huy990Popup", "width=600,height=250,resizable=yes");
    if (!win) return;
    popupRef.current = win;
    win.document.open();
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <title>huy-990 PRO Display</title>
          <style>
            body { margin:0; background:#0f172a; font-family:Consolas,monospace; display:flex; height:100vh; }
            .scr { flex:1; margin:12px; background:#d2dec7; border-radius:8px; padding:14px 18px; display:flex; flex-direction:column; justify-content:space-between; }
            #popup-mode { font-size:13px; font-weight:700; color:#004d95; border-bottom:1px solid rgba(0,0,0,0.18); padding-bottom:4px; }
            #popup-expr { font-size:26px; color:#111827; word-break:break-all; }
            #popup-res { font-size:42px; font-weight:800; text-align:right; color:#0f172a; }
          </style>
        </head>
        <body>
          <div class="scr">
            <div id="popup-mode"></div>
            <div id="popup-expr"></div>
            <div id="popup-res"></div>
          </div>
        </body>
      </html>
    `);
    win.document.close();
    const mEl = win.document.getElementById("popup-mode");
    const eEl = win.document.getElementById("popup-expr");
    const rEl = win.document.getElementById("popup-res");
    if (mEl) mEl.textContent = `huy-990 PRO | ${angleMode} | ${mode}`;
    if (eEl) eEl.textContent = exprPlain || " ";
    if (rEl) rEl.textContent = displayedPlainResult;
  };

  const captureLcdPng = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 680;
    canvas.height = 240;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = lcdTheme === "CLASSIC" ? "#d2dec7" : "#eef4ed";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = "#004d95";
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);

    ctx.fillStyle = "#004d95";
    ctx.font = "bold 18px Consolas, monospace";
    ctx.fillText(`huy-990 PRO  |  ${angleMode}  |  ${mode}`, 22, 34);

    ctx.fillStyle = "#111827";
    ctx.font = "26px Consolas, monospace";
    ctx.fillText(exprPlain || "0", 22, 96);

    ctx.font = "bold 44px Consolas, monospace";
    ctx.textAlign = "right";
    ctx.fillText(displayedPlainResult, canvas.width - 24, 172);

    ctx.textAlign = "left";
    ctx.fillStyle = "#004d95";
    ctx.font = "bold 15px Segoe UI, sans-serif";
    ctx.fillText("TENPLUS • lms.d10hub.io.vn", 22, 218);

    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = `huy-990-pro-${Date.now()}.png`;
    a.click();
  };

  const activeMenuName = MENU_ITEMS.find((m) => m.id === mode)?.name ?? mode;

  return (
    <main className={styles.pageWrapper}>
      <div className={styles.layoutRow}>
        {/* CỘT TRÁI: THÂN MÁY HUY-990 PRO */}
        <section
          className={`${styles.emulatorWindow} ${zoomLarge ? styles.zoomLarge : ""} ${
            skin === "880"
              ? styles.skin880
              : skin === "glass"
              ? `${styles.skinGlass} ${activeIfunColor.isDark ? styles.skinGlassDark : ""}`
              : ""
          }`}
        >
          <div className={styles.titleBar}>
            <span>🧮 huy-990 PRO</span>
            <Link href="/apps-new" style={{ color: "#e0f2fe", fontSize: "11px", textDecoration: "none" }}>
              ← Apps Hub
            </Link>
          </div>

          <div className={styles.menuBar}>
            <button
              type="button"
              className={`${styles.menuBtn} ${zoomLarge ? styles.menuBtnActive : ""}`}
              onClick={() => setZoomLarge((z) => !z)}
            >
              Zoom {zoomLarge ? "108%" : "100%"}
            </button>
            <button
              type="button"
              className={`${styles.menuBtn} ${showKeyLog ? styles.menuBtnActive : ""}`}
              onClick={() => setShowKeyLog((v) => !v)}
            >
              KeyLog
            </button>
            <button
              type="button"
              className={`${styles.menuBtn} ${showVars ? styles.menuBtnActive : ""}`}
              onClick={() => setShowVars((v) => !v)}
            >
              Biến nhớ
            </button>
            <button
              type="button"
              className={`${styles.menuBtn} ${showLatex ? styles.menuBtnActive : ""}`}
              onClick={() => setShowLatex((v) => !v)}
            >
              LaTeX
            </button>
            <button
              type="button"
              className={`${styles.menuBtn} ${showGuide ? styles.menuBtnActive : ""}`}
              onClick={() => setShowGuide((v) => !v)}
            >
              HDSD
            </button>
          </div>

          <div className={styles.toolBar}>
            <button
              type="button"
              className={`${styles.toolIconBtn} ${showThemePicker ? styles.toolIconBtnOn : ""}`}
              onClick={() => setShowThemePicker((v) => !v)}
              title="Đổi kiểu máy & màu vỏ"
            >
              <span
                className={styles.miniSwatchDot}
                style={{
                  background: skin === "glass" ? activeIfunColor.swatch : activeTheme.swatch,
                }}
              />
              <span>
                {skin === "580"
                  ? "Classic"
                  : skin === "880"
                  ? "Modern"
                  : `iFun ${activeIfunModel.shortName}`}
              </span>
              <span style={{ fontSize: "8.5px", opacity: 0.7 }}>
                {showThemePicker ? "▲" : "▼"}
              </span>
            </button>
            <button
              type="button"
              className={styles.toolIconBtn}
              onClick={() => setAngleMode((m) => (m === "DEG" ? "RAD" : "DEG"))}
            >
              ∠ {angleMode}
            </button>
            <button
              type="button"
              className={styles.toolIconBtn}
              onClick={() => setLcdTheme((t) => (t === "CLASSIC" ? "HD" : "CLASSIC"))}
            >
              🖥 {lcdTheme === "CLASSIC" ? "LCD Xanh" : "LCD Sáng"}
            </button>
            <button type="button" className={styles.toolIconBtn} onClick={openPopupDisplay}>
              ⧉ Pop-up
            </button>
            <button type="button" className={styles.toolIconBtn} onClick={captureLcdPng}>
              📷 Chụp
            </button>
          </div>

          {/* BẢNG CHỌN KIỂU MÁY & MÀU VỎ THU GỌN (MẶC ĐỊNH ẨN) */}
          {showThemePicker && (
            <div className={styles.themeDrawer}>
              <div className={styles.skinSegRow}>
                <div className={styles.skinSegGroup}>
                  <button
                    type="button"
                    className={`${styles.skinSegBtn} ${skin === "580" ? styles.skinSegBtnOn : ""}`}
                    onClick={() => handleSelectSkin("580")}
                  >
                    Classic
                  </button>
                  <button
                    type="button"
                    className={`${styles.skinSegBtn} ${skin === "880" ? styles.skinSegBtnOn : ""}`}
                    onClick={() => handleSelectSkin("880")}
                  >
                    Modern
                  </button>
                  <button
                    type="button"
                    className={`${styles.skinSegBtn} ${skin === "glass" ? styles.skinSegBtnOn : ""}`}
                    onClick={() => handleSelectSkin("glass")}
                  >
                    ✨ iFun Huy Pro
                  </button>
                </div>
                <button
                  type="button"
                  className={styles.themeCloseBtn}
                  onClick={() => setShowThemePicker(false)}
                  title="Thu gọn"
                >
                  ✕
                </button>
              </div>

              {skin !== "glass" ? (
                <div className={styles.swatchCompactRow}>
                  <div className={styles.swatchCompactList}>
                    {CALC_THEMES.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        title={t.name}
                        className={`${styles.swatchCompact} ${
                          t.id === activeTheme.id ? styles.swatchCompactActive : ""
                        }`}
                        style={{
                          background: t.swatch,
                          borderColor: t.swatchBorder || "rgba(15,23,42,0.22)",
                        }}
                        onClick={() => handleSelectTheme(t.id)}
                      />
                    ))}
                  </div>
                  <span className={styles.themeActiveLabel} title={activeTheme.name}>
                    {activeTheme.name}
                  </span>
                </div>
              ) : (
                <>
                  <div className={styles.ifunGenGrid}>
                    {IFUN_MODELS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`${styles.ifunGenBtn} ${
                          m.id === activeIfunModel.id ? styles.ifunGenBtnActive : ""
                        }`}
                        onClick={() => handleSelectIfunModel(m.id)}
                      >
                        {m.shortName}
                      </button>
                    ))}
                  </div>
                  <div className={styles.swatchCompactRow}>
                    <div className={styles.swatchCompactList}>
                      {activeIfunModel.colors.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          title={`${activeIfunModel.fullName} — ${c.name}`}
                          className={`${styles.swatchCompact} ${
                            c.id === activeIfunColor.id ? styles.swatchCompactActive : ""
                          }`}
                          style={{ background: c.swatch }}
                          onClick={() => handleSelectIfunColor(c.id)}
                        />
                      ))}
                    </div>
                    <span
                      className={styles.themeActiveLabel}
                      title={`${activeIfunColor.name} • ${activeIfunModel.frameMaterial}`}
                    >
                      {activeIfunColor.name}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}

          <div
            className={`${styles.shellOuter} ${
              skin === "glass" ? styles.shellOuterGlass : styles.themedShell
            } ${skin === "880" ? styles.shellOuter880 : ""}`}
            style={
              skin === "glass"
                ? ifunToCssStyle(activeIfunModel, activeIfunColor)
                : themeToCssStyle(activeTheme)
            }
          >
            {/* Vạch ăng-ten & các nút cứng vật lý bên hông khung kim loại iFun */}
            {skin === "glass" && (
              <>
                <span className={`${styles.ifunAntenna} ${styles.ifunAntTL}`} />
                <span className={`${styles.ifunAntenna} ${styles.ifunAntTR}`} />
                <span className={`${styles.ifunAntenna} ${styles.ifunAntBL}`} />
                <span className={`${styles.ifunAntenna} ${styles.ifunAntBR}`} />
                <span className={`${styles.ifunSideBtn} ${styles.ifunBtnAction}`} />
                <span className={`${styles.ifunSideBtn} ${styles.ifunBtnVolUp}`} />
                <span className={`${styles.ifunSideBtn} ${styles.ifunBtnVolDown}`} />
                <span className={`${styles.ifunSideBtn} ${styles.ifunBtnPower}`} />
                {activeIfunModel.hasCameraControl && (
                  <span className={`${styles.ifunSideBtn} ${styles.ifunBtnCamCtrl}`} />
                )}
              </>
            )}

            <div className={skin === "glass" ? styles.ifunOledRim : undefined}>
              <div
                className={`${styles.calcBody} ${
                  skin === "880"
                    ? styles.calcBody880
                    : skin === "glass"
                    ? styles.calcBodyGlass
                    : ""
                }`}
              >
                {/* Thanh trạng thái + Tai thỏ (13 HP) / Dynamic Island (14–19 HP) */}
                {skin === "glass" && (
                  <div
                    className={`${styles.ifunStatusBar} ${
                      activeIfunColor.statusLight
                        ? styles.ifunStatusLight
                        : styles.ifunStatusDark
                    }`}
                  >
                    <span>{clockStr}</span>
                    {activeIfunModel.cutout === "notch" ? (
                      <div className={styles.ifunCutoutNotch}>
                        <span className={styles.ifunSpeaker} />
                        <span className={styles.ifunCamLens} />
                      </div>
                    ) : (
                      <div
                        className={
                          activeIfunModel.cutout === "island"
                            ? styles.ifunCutoutIsland
                            : activeIfunModel.cutout === "compact-island"
                            ? styles.ifunCutoutCompact
                            : styles.ifunCutoutPillGlass
                        }
                      >
                        <span className={styles.ifunCamLens} />
                      </div>
                    )}
                    <span className={styles.ifunStatusIcons}>
                      <svg width="13" height="10" viewBox="0 0 14 10" aria-hidden="true">
                        <rect x="0.5" y="6.5" width="2.2" height="3" rx="0.6" fill="currentColor" />
                        <rect x="3.8" y="4.8" width="2.2" height="4.7" rx="0.6" fill="currentColor" />
                        <rect x="7.1" y="2.8" width="2.2" height="6.7" rx="0.6" fill="currentColor" />
                        <rect x="10.4" y="0.8" width="2.2" height="8.7" rx="0.6" fill="currentColor" />
                      </svg>
                      <span className={styles.ifunBattery}>87</span>
                    </span>
                  </div>
                )}

                <div className={styles.brandHeader}>
                  <div className={styles.brandLeft}>
                    <span className={styles.brandName}>TENPLUS</span>
                    <span className={styles.brandSub}>PRO EDITION</span>
                  </div>
                  <div className={styles.holoBadge}>
                    huy-990
                    <br />
                    PRO ENGINE
                  </div>
                  <div className={styles.brandModel}>huy-990 PRO</div>
                </div>

                {/* MÀN HÌNH LCD */}
                <div className={styles.lcdBezel}>
                  <div
                    ref={lcdRef}
                    className={`${styles.lcdScreen} ${lcdTheme === "HD" ? styles.lcdScreenHD : ""} ${
                      isInlineLcdMode ? styles.lcdScreenExpanded : ""
                    }`}
                    onFocusCapture={(e) => {
                      if (e.target instanceof HTMLInputElement && e.target.type !== "checkbox") {
                        activeLcdInputRef.current = e.target;
                      }
                    }}
                  >
                    <div className={styles.lcdStatus}>
                      <div className={styles.lcdBadges}>
                        <span className={styles.badgeDark}>{angleMode}</span>
                        <span className={styles.badgeDark}>2D-MATH</span>
                        {isShift && <span className={styles.badgeShift}>S</span>}
                        {isAlpha && <span className={styles.badgeAlpha}>A</span>}
                        {vars.M !== 0 && <span className={styles.badgeDark}>M</span>}
                      </div>
                      <span className={styles.badgeMode}>{activeMenuName}</span>
                    </div>

                    {mode === "MENU" ? (
                      <div className={styles.lcdMenuGrid}>
                        {MENU_ITEMS.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            className={styles.lcdMenuTile}
                            onClick={() => {
                              pushLog(`MENU:${item.code}`);
                              if (item.id === "PHYSICS") setInitialPhyTab("SOLVER");
                              setMode(item.id);
                            }}
                          >
                            {item.code}. {item.name}
                          </button>
                        ))}
                      </div>
                    ) : mode === "CALC" ? (
                      <>
                        <div
                          className={styles.lcdExpr}
                          onClick={() => {
                            if (lcdPrompt) setLcdPrompt(null);
                            setCursor({ slotId: rootSlot.id, index: rootSlot.nodes.length });
                          }}
                        >
                          <NaturalMathView
                            slot={rootSlot}
                            cursor={lcdPrompt ? { slotId: "__hidden__", index: -1 } : cursor}
                            onSelectSlot={(pos) => {
                              if (lcdPrompt) setLcdPrompt(null);
                              setCursor(pos);
                            }}
                            isRoot
                          />
                        </div>
                        {lcdPrompt ? (
                          <div
                            style={{
                              marginTop: "auto",
                              background: "#1e293b",
                              color: "#f8fafc",
                              padding: "5px 8px",
                              borderRadius: "4px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: "6px",
                              fontFamily: "Consolas, monospace",
                              fontSize: "15px",
                              fontWeight: 700,
                            }}
                          >
                            <span>
                              {lcdPrompt.kind === "SOLVE"
                                ? "Solve for x ="
                                : `${lcdPrompt.varList[lcdPrompt.step]} =`}
                            </span>
                            <input
                              key={lcdPrompt.kind === "CALC" ? `calc-${lcdPrompt.step}` : "solve"}
                              autoFocus
                              value={lcdPrompt.value}
                              onFocus={(e) => e.currentTarget.select()}
                              onChange={(e) =>
                                setLcdPrompt((prev) =>
                                  prev ? { ...prev, value: e.target.value, fresh: false } : null
                                )
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === "=") {
                                  e.preventDefault();
                                  confirmLcdPrompt();
                                } else if (e.key === "Escape") {
                                  setLcdPrompt(null);
                                }
                              }}
                              style={{
                                flex: 1,
                                background: "transparent",
                                border: "none",
                                outline: "none",
                                color: "#ffffff",
                                fontSize: "15px",
                                fontWeight: 700,
                                textAlign: "right",
                                fontFamily: "Consolas, monospace",
                              }}
                            />
                          </div>
                        ) : (
                          <div className={styles.lcdResultWrap} style={{ whiteSpace: "pre-line" }}>
                            {isError ? (
                              <span className={styles.lcdError}>{resultDecimal}</span>
                            ) : displayMode === "EXACT" && resultExact?.fracNum && resultExact?.fracDen ? (
                              <span className={styles.fracStack}>
                                <span className={styles.fracNum}>
                                  {renderPrettyRadical(resultExact.fracNum)}
                                </span>
                                <span className={styles.fracDen}>{resultExact.fracDen}</span>
                              </span>
                            ) : (
                              <span className={styles.lcdResult}>
                                {displayMode === "EXACT" && resultExact
                                  ? renderPrettyRadical(resultExact.plain)
                                  : displayedPlainResult}
                              </span>
                            )}
                          </div>
                        )}
                      </>
                    ) : isInlineLcdMode ? (
                      <div className={styles.lcdInlineWrap}>
                        <AdvancedModes mode={mode} angleMode={angleMode} vars={vars} />
                      </div>
                    ) : (
                      <div className={styles.lcdModeBanner}>
                        Đang mở chế độ đồ họa <strong>{activeMenuName}</strong> ở khung bên phải →
                        <br />
                        <button
                          type="button"
                          className={styles.modeBtn}
                          style={{ marginTop: 6 }}
                          onClick={() => setMode("CALC")}
                        >
                          Quay về Tính 2D
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* KHU VỰC PHÍM BẤM (giữ focus ô nhập trong LCD khi bấm phím) */}
                <div
                  onMouseDown={(e) => {
                    if (isInlineLcdMode || lcdPrompt) e.preventDefault();
                  }}
                >
                  {/* CỤM PHÍM TRÊN: SHIFT, ALPHA | D-PAD 2D | MENU, ON */}
                  <div className={styles.upperCluster}>
                    <div className={styles.roundPair}>
                      <div className={styles.roundKeyWrap}>
                        <span className={styles.legShift}>SHIFT</span>
                        <button
                          type="button"
                          className={`${styles.roundBtn} ${isShift ? styles.roundShiftOn : ""}`}
                          onClick={() => {
                            pushLog("SHIFT");
                            setIsShift((s) => !s);
                            setIsAlpha(false);
                          }}
                        >
                          S
                        </button>
                      </div>
                      <div className={styles.roundKeyWrap}>
                        <span className={styles.legAlpha}>ALPHA</span>
                        <button
                          type="button"
                          className={`${styles.roundBtn} ${isAlpha ? styles.roundAlphaOn : ""}`}
                          onClick={() => {
                            pushLog("ALPHA");
                            setIsAlpha((a) => !a);
                            setIsShift(false);
                          }}
                        >
                          A
                        </button>
                      </div>
                    </div>

                    <div className={styles.dpad}>
                      <div />
                      <button type="button" className={styles.dpadBtn} onClick={() => handleMove("UP")} title="Lên / Ô trước">
                        ▲
                      </button>
                      <div />
                      <button type="button" className={styles.dpadBtn} onClick={() => handleMove("LEFT")} title="Sang trái / Ô trước">
                        ◀
                      </button>
                      <button type="button" className={`${styles.dpadBtn} ${styles.dpadOk}`} onClick={handleEvaluate}>
                        OK
                      </button>
                      <button type="button" className={styles.dpadBtn} onClick={() => handleMove("RIGHT")} title="Sang phải / Ô kế tiếp">
                        ▶
                      </button>
                      <div />
                      <button type="button" className={styles.dpadBtn} onClick={() => handleMove("DOWN")} title="Xuống / Ô kế tiếp">
                        ▼
                      </button>
                      <div />
                    </div>

                    <div className={styles.roundPair}>
                      <div className={styles.roundKeyWrap}>
                        <span className={styles.legShift}>MENU</span>
                        <button
                          type="button"
                          className={styles.roundBtn}
                          onClick={() => {
                            pushLog("MENU");
                            setMode((m) => (m === "MENU" ? "CALC" : "MENU"));
                          }}
                        >
                          ⌂
                        </button>
                      </div>
                      <div className={styles.roundKeyWrap}>
                        <span className={styles.onLabel}>ON</span>
                        <button
                          type="button"
                          className={styles.roundBtn}
                          onClick={() => {
                            setMode("CALC");
                            handleClear();
                          }}
                        >
                          ON
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 24 PHÍM KHOA HỌC */}
                  <div className={styles.sciGrid}>
                    {SCI_KEYS.map((k) => (
                      <div key={k.label} className={styles.keyWrap}>
                        <div className={styles.legendRow}>
                          <span className={styles.legShift}>
                            {k.shiftLabel ? renderKeyVisual(k.shiftLabel, true) : ""}
                          </span>
                          <span className={styles.legAlpha}>{k.alphaLabel || ""}</span>
                        </div>
                        <button
                          type="button"
                          className={`${styles.btn} ${styles.btnSci}`}
                          onClick={() => handleSciClick(k)}
                        >
                          {renderKeyVisual(k.label, false)}
                        </button>
                      </div>
                    ))}
                  </div>

                  {/* 20 PHÍM SỐ & PHÉP TOÁN */}
                  <div className={styles.numGrid}>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>CONST</span></div>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnNum}`}
                        onClick={() => {
                          if (isShift) {
                            pushLog("SHIFT+CONST");
                            setInitialPhyTab("CONST");
                            setMode("PHYSICS");
                            setIsShift(false);
                          } else {
                            handleInsertChar("7");
                          }
                        }}
                      >
                        7
                      </button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>DEG/RAD</span></div>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnNum}`}
                        onClick={() => {
                          if (isShift) {
                            setAngleMode((m) => (m === "DEG" ? "RAD" : "DEG"));
                            setIsShift(false);
                          } else handleInsertChar("8");
                        }}
                      >
                        8
                      </button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>RESET</span></div>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnNum}`}
                        onClick={() => {
                          if (isShift) {
                            handleClear();
                            setVars({ Ans: 0, PreAns: 0, A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, x: 0, y: 0, M: 0 });
                            setIsShift(false);
                          } else handleInsertChar("9");
                        }}
                      >
                        9
                      </button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>INS</span></div>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnDel}`}
                        onClick={() => {
                          if (isShift) {
                            pushLog("SHIFT+INS");
                            setExtraOutput("Chế độ chèn (INS) đang bật — chạm vị trí trên LCD để chèn");
                            setDisplayMode("EXTRA");
                            setIsShift(false);
                          } else {
                            handleDelete();
                          }
                        }}
                      >
                        DEL
                      </button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>OFF</span></div>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnAc}`}
                        onClick={() => {
                          if (isShift) {
                            pushLog("SHIFT+OFF");
                            const fresh = createEmptyRoot();
                            setMode("CALC");
                            setLcdPrompt(null);
                            setRootSlot(fresh);
                            setCursor({ slotId: fresh.id, index: 0 });
                            setResultDecimal("0");
                            setResultExact(undefined);
                            setExtraOutput("TENPLUS huy-990 PRO • Tạm tắt (Bấm ON)");
                            setDisplayMode("EXTRA");
                            setIsError(false);
                            setJustEvaluated(false);
                            setIsShift(false);
                            setIsAlpha(false);
                            setPendingSto(false);
                          } else {
                            handleClear();
                          }
                        }}
                      >
                        AC
                      </button>
                    </div>

                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow} />
                      <button type="button" className={`${styles.btn} ${styles.btnNum}`} onClick={() => handleInsertChar("4")}>4</button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow} />
                      <button type="button" className={`${styles.btn} ${styles.btnNum}`} onClick={() => handleInsertChar("5")}>5</button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow} />
                      <button type="button" className={`${styles.btn} ${styles.btnNum}`} onClick={() => handleInsertChar("6")}>6</button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>nPr</span><span className={styles.legAlpha}>GCD</span></div>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnNum}`}
                        onClick={() =>
                          isShift ? handleInsertChar("nPr(", "nPr") : isAlpha ? handleInsertChar("GCD(", "GCD") : handleInsertChar("×")
                        }
                      >
                        ×
                      </button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>nCr</span><span className={styles.legAlpha}>LCM</span></div>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnNum}`}
                        onClick={() =>
                          isShift ? handleInsertChar("nCr(", "nCr") : isAlpha ? handleInsertChar("LCM(", "LCM") : handleInsertChar("÷")
                        }
                      >
                        ÷
                      </button>
                    </div>

                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow} />
                      <button type="button" className={`${styles.btn} ${styles.btnNum}`} onClick={() => handleInsertChar("1")}>1</button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow} />
                      <button type="button" className={`${styles.btn} ${styles.btnNum}`} onClick={() => handleInsertChar("2")}>2</button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow} />
                      <button type="button" className={`${styles.btn} ${styles.btnNum}`} onClick={() => handleInsertChar("3")}>3</button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>Int</span></div>
                      <button type="button" className={`${styles.btn} ${styles.btnNum}`} onClick={() => (isShift ? handleInsertChar("Int(") : handleInsertChar("+"))}>+</button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>Rnd</span></div>
                      <button type="button" className={`${styles.btn} ${styles.btnNum}`} onClick={() => (isShift ? handleInsertChar("Rnd(") : handleInsertChar("-"))}>−</button>
                    </div>

                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>Ran#</span></div>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnNum}`}
                        onClick={() =>
                          isShift
                            ? handleInsertChar(String(Number(Math.random().toFixed(3))), "Ran#")
                            : handleInsertChar("0")
                        }
                      >
                        0
                      </button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>,</span></div>
                      <button type="button" className={`${styles.btn} ${styles.btnNum}`} onClick={() => (isShift ? handleInsertChar(",") : handleInsertChar("."))}>.</button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>π</span><span className={styles.legAlpha}>e</span></div>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnNum}`}
                        style={{ fontSize: "12px" }}
                        onClick={() =>
                          isShift ? handleInsertChar("π", "π") : isAlpha ? handleInsertChar("e", "e") : handleInsertChar("×10^", "×10ˣ")
                        }
                      >
                        ×10ˣ
                      </button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>%</span><span className={styles.legAlpha}>PreAns</span></div>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnNum}`}
                        style={{ fontSize: "13px" }}
                        onClick={() =>
                          isShift ? handleInsertChar("%", "%") : isAlpha ? handleInsertChar("PreAns") : handleInsertChar("Ans")
                        }
                      >
                        Ans
                      </button>
                    </div>
                    <div className={styles.keyWrap}>
                      <div className={styles.legendRow}><span className={styles.legShift}>≈</span></div>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.btnExe}`}
                        onClick={() => {
                          const forceDec = isShift;
                          handleEvaluate();
                          if (forceDec) setDisplayMode("DEC");
                        }}
                      >
                        {skin === "880" ? "EXE" : "="}
                      </button>
                    </div>
                  </div>
                </div>

                {skin === "glass" && <div className={styles.ifunHomeBar} />}
              </div>
            </div>
          </div>

          <div className={styles.footerBar}>huy-990 PRO • lms.d10hub.io.vn</div>
        </section>

        {/* CỘT PHẢI: CHUYỂN NHANH 31 CHỨC NĂNG + KHUNG ĐỒ HỌA */}
        <div className={styles.sideColumn}>
          <section className={styles.sidePanel}>
            <div className={styles.sideHeader}>
              <span>⚡ Chuyển nhanh 31 chức năng huy-990 PRO</span>
              <button
                type="button"
                className={styles.toolIconBtn}
                onClick={() => setShowGuide((v) => !v)}
              >
                📖 {showGuide ? "Ẩn HDSD PDF" : "Xem HDSD (PDF)"}
              </button>
            </div>
            <div className={styles.sideBody}>
              <div className={styles.quickModeBar}>
                {MENU_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`${styles.modeBtn} ${mode === item.id ? styles.modeBtnOn : ""}`}
                    onClick={() => {
                      if (item.id === "PHYSICS") setInitialPhyTab("SOLVER");
                      setMode(item.id);
                    }}
                  >
                    {item.code}. {item.name}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {isGraphicMode && (
            <AdvancedModes
              mode={mode}
              angleMode={angleMode}
              vars={vars}
              initialPhyTab={initialPhyTab}
            />
          )}

          {showKeyLog && (
            <aside className={styles.sidePanel}>
              <div className={styles.sideHeader}>
                <span>KeyLog (Lịch sử phím)</span>
                <button type="button" className={styles.toolIconBtn} onClick={() => setKeyLogs([])}>
                  Xóa
                </button>
              </div>
              <div className={styles.sideBody}>
                {keyLogs.length === 0 ? (
                  <span style={{ color: "#64748b" }}>Bấm phím để ghi lịch sử giảng dạy...</span>
                ) : (
                  <div className={styles.keyLogList}>
                    {keyLogs.map((k, idx) => (
                      <span key={`${k}-${idx}`} className={styles.keyChip}>
                        {k}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          )}

          {showVars && (
            <aside className={styles.sidePanel}>
              <div className={styles.sideHeader}>
                <span>Biến nhớ (STO / VAR)</span>
              </div>
              <div className={styles.sideBody}>
                <div className={styles.varGrid}>
                  {["A", "B", "C", "D", "E", "F", "x", "y", "M", "Ans", "PreAns"].map((k) => (
                    <div key={k} className={styles.varCard}>
                      <strong>{k}</strong>
                      <span>{formatDecimal(vars[k] ?? 0)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </aside>
          )}

          {showLatex && (
            <aside className={styles.sidePanel}>
              <div className={styles.sideHeader}>
                <span>Mã LaTeX (Chép vào đề thi)</span>
                <button
                  type="button"
                  className={styles.toolIconBtn}
                  onClick={() => navigator.clipboard?.writeText(`$${fullLatex}$`)}
                >
                  Copy
                </button>
              </div>
              <div className={styles.sideBody}>
                <div className={styles.latexBox}>${fullLatex}$</div>
              </div>
            </aside>
          )}

          {showGuide && (
            <aside className={styles.sidePanel}>
              <div className={styles.sideHeader}>
                <span>📖 Hướng dẫn sử dụng huy-990 PRO (PDF)</span>
                <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                  <a
                    href={GUIDE_VIEW_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.toolIconBtn}
                    style={{ textDecoration: "none" }}
                  >
                    ↗ Mở tab mới
                  </a>
                  <a
                    href={GUIDE_DOWNLOAD_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.toolIconBtn}
                    style={{ textDecoration: "none" }}
                  >
                    ⬇ Tải PDF
                  </a>
                  <button
                    type="button"
                    className={styles.toolIconBtn}
                    onClick={() => setShowGuide(false)}
                  >
                    Đóng
                  </button>
                </div>
              </div>
              <div
                className={styles.sideBody}
                style={{
                  maxHeight: "none",
                  padding: "10px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                <iframe
                  src={GUIDE_PREVIEW_URL}
                  title="Hướng dẫn sử dụng Máy tính huy-990 PRO"
                  allow="autoplay"
                  style={{
                    width: "100%",
                    height: "560px",
                    border: "1px solid #cbd5e1",
                    borderRadius: "6px",
                    background: "#f8fafc",
                  }}
                />
                <div style={{ fontSize: "11.5px", color: "#475569", textAlign: "center" }}>
                  Nếu muốn xem toàn màn hình trên điện thoại, hãy bấm{" "}
                  <a
                    href={GUIDE_VIEW_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "#004d95", fontWeight: 700 }}
                  >
                    Mở tab mới
                  </a>{" "}
                  hoặc <strong>Tải PDF</strong> ở góc trên.
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    </main>
  );
}