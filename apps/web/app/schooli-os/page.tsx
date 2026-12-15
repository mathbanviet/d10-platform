"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "./schooli-os.module.css";
import BuiltinApps from "./BuiltinApps";
import InstallCenter from "./InstallCenter";
import { d10GameStore, getArenaRankInfo } from "./games/gameStore";
import {
  DEVICE_MODELS,
  DeviceModel,
  DeviceModelId,
  FolderShortcut,
  OS_APPS,
  OS_FOLDERS,
  OSAppItem,
  OSFolderItem,
  ROLE_META,
  SHELL_FINISHES,
  ShellFinish,
  SchooliRole,
} from "./osData";

const FALLBACK_MODEL: DeviceModel = {
  id: "19-hp",
  shortName: "19 HP",
  fullName: "iFun 19 Huy Pro",
  borderRadius: 54,
  bezelWidth: 5,
  islandStyle: "nano-pill",
};

const FALLBACK_FINISH: ShellFinish = {
  id: "emerald-pro",
  name: "Emerald Schooli",
  frameGradient:
    "linear-gradient(145deg, #bbf7d0 0%, #34d399 45%, #065f46 84%, #a7f3d0 100%)",
  frameShadow: "0 28px 70px rgba(6, 78, 59, 0.52)",
  wallpaper:
    "radial-gradient(circle at 24% 20%, rgba(52, 211, 153, 0.65) 0%, transparent 46%), radial-gradient(circle at 82% 76%, rgba(14, 165, 233, 0.55) 0%, transparent 46%), linear-gradient(160deg, #041d17 0%, #09342c 50%, #041117 100%)",
  accent: "#34d399",
  swatch: "linear-gradient(135deg, #6ee7b7, #047857)",
};

// Tính biểu thức số học đơn giản an toàn (không dùng eval)
function safeEvaluateMath(raw: string): number | null {
  const expr = raw.replace(/\s+/g, "").replace(/×/g, "*").replace(/÷/g, "/");
  if (!expr || !/^[0-9+\-*/().]+$/.test(expr) || !/[+\-*/]/.test(expr)) {
    return null;
  }
  let pos = 0;

  const parseExpression = (): number => {
    let val = parseTerm();
    while (
      pos < expr.length &&
      (expr.charAt(pos) === "+" || expr.charAt(pos) === "-")
    ) {
      const op = expr.charAt(pos++);
      const right = parseTerm();
      val = op === "+" ? val + right : val - right;
    }
    return val;
  };

  const parseTerm = (): number => {
    let val = parseFactor();
    while (
      pos < expr.length &&
      (expr.charAt(pos) === "*" || expr.charAt(pos) === "/")
    ) {
      const op = expr.charAt(pos++);
      const right = parseFactor();
      val = op === "*" ? val * right : val / right;
    }
    return val;
  };

  const parseFactor = (): number => {
    if (expr.charAt(pos) === "+") {
      pos++;
      return parseFactor();
    }
    if (expr.charAt(pos) === "-") {
      pos++;
      return -parseFactor();
    }
    if (expr.charAt(pos) === "(") {
      pos++;
      const val = parseExpression();
      if (expr.charAt(pos) === ")") pos++;
      return val;
    }
    const start = pos;
    while (pos < expr.length && /[0-9.]/.test(expr.charAt(pos))) pos++;
    if (start === pos) return NaN;
    return parseFloat(expr.slice(start, pos));
  };

  const result = parseExpression();
  if (pos !== expr.length || !Number.isFinite(result)) return null;
  return Math.round(result * 100000) / 100000;
}

export default function SchooliOSPage() {
  const [role, setRole] = useState<SchooliRole>("student");
  const [homePage, setHomePage] = useState<1 | 2>(1);
  const [showAddOnRoles, setShowAddOnRoles] = useState<boolean>(true);
  const [modelId, setModelId] = useState<DeviceModelId>("19-hp");
  const [finishId, setFinishId] = useState<string>("emerald-pro");
  const [isLocked, setIsLocked] = useState<boolean>(false);
  const [isFullOverlay, setIsFullOverlay] = useState<boolean>(false);
  const [isExpandedShell, setIsExpandedShell] = useState<boolean>(false);
  const [activeApp, setActiveApp] = useState<OSAppItem | null>(null);
  const [openFolder, setOpenFolder] = useState<OSFolderItem | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showQrModal, setShowQrModal] = useState<boolean>(false);

  // Vuốt ngang giữa Trang 1 và Trang 2
  const touchStartX = useRef<number | null>(null);

  // Dynamic Island Pomodoro
  const [islandOpen, setIslandOpen] = useState<boolean>(false);
  const [pomoRunning, setPomoRunning] = useState<boolean>(false);
  const [pomoSeconds, setPomoSeconds] = useState<number>(25 * 60);
  const [gameSummary, setGameSummary] = useState<{
    rankLabel: string;
    lp: number;
    coins: number;
  }>({ rankLabel: "🥈 Bạc", lp: 140, coins: 280 });

  useEffect(() => {
    const syncGame = () => {
      const p = d10GameStore.getProfile();
      const rk = getArenaRankInfo(p.stats.arenaPoints);
      setGameSummary({
        rankLabel: `${rk.badge} ${rk.tierName}`,
        lp: p.stats.arenaPoints,
        coins: p.coins,
      });
    };
    syncGame();
    return d10GameStore.subscribe(syncGame);
  }, []);

  // Mở thẳng ứng dụng con khi truy cập qua ?app=d10-games (hoặc bất kỳ app id nào trong Schooli OS)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const appParam = params.get("app")?.trim();
      if (!appParam) return;
      const targetApp = OS_APPS.find(
        (a) => a.id === appParam || a.builtinId === appParam
      );
      if (targetApp) {
        setIsLocked(false);
        setOpenFolder(null);
        setActiveApp(targetApp);
        if (targetApp.builtinId === "d10-games") {
          setIsExpandedShell(true);
        }
      }
    } catch {
      // Bỏ qua nếu URL không hợp lệ
    }
  }, []);

  // Đồng hồ
  const [timeText, setTimeText] = useState<string>("09:41");
  const [dateText, setDateText] = useState<string>("Thứ Năm, 10 tháng 12");

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setTimeText(
        now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
      );
      setDateText(
        now.toLocaleDateString("vi-VN", {
          weekday: "long",
          day: "numeric",
          month: "long",
        })
      );
    };
    updateClock();
    const t = setInterval(updateClock, 15000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!pomoRunning) return;
    const t = setInterval(() => {
      setPomoSeconds((prev) => {
        if (prev <= 1) {
          setPomoRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [pomoRunning]);

  const currentModel = useMemo<DeviceModel>(
    () => DEVICE_MODELS.find((m) => m.id === modelId) ?? FALLBACK_MODEL,
    [modelId]
  );

  const currentFinish = useMemo<ShellFinish>(
    () => SHELL_FINISHES.find((f) => f.id === finishId) ?? FALLBACK_FINISH,
    [finishId]
  );

  const page1Apps = useMemo(
    () => OS_APPS.filter((app) => app.page === 1 && app.roles.includes(role)),
    [role]
  );

  const page2Apps = useMemo(
    () => OS_APPS.filter((app) => app.page === 2 && app.roles.includes(role)),
    [role]
  );

  const dockApps = useMemo(() => {
    const ids = ROLE_META[role].dockIds;
    return ids
      .map((id) => OS_APPS.find((a) => a.id === id))
      .filter((a): a is OSAppItem => Boolean(a));
  }, [role]);

  const spotlightMath = useMemo(
    () => safeEvaluateMath(searchQuery),
    [searchQuery]
  );

  const spotlightApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return OS_APPS.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.shortName.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q)
    ).slice(0, 5);
  }, [searchQuery]);

  const spotlightExternal = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: FolderShortcut[] = [];
    for (const folder of OS_FOLDERS) {
      for (const item of folder.items) {
        if (
          item.name.toLowerCase().includes(q) ||
          folder.name.toLowerCase().includes(q)
        ) {
          results.push(item);
        }
      }
    }
    return results.slice(0, 4);
  }, [searchQuery]);

  const formattedPomo = `${String(Math.floor(pomoSeconds / 60)).padStart(
    2,
    "0"
  )}:${String(pomoSeconds % 60).padStart(2, "0")}`;

  const openAppById = (id: string) => {
    const found = OS_APPS.find((a) => a.id === id);
    if (found) {
      setIsLocked(false);
      setOpenFolder(null);
      setActiveApp(found);
    }
  };

  const cycleCoreRole = () => {
    const order: SchooliRole[] = ["student", "teacher", "parent", "manager"];
    const idx = order.indexOf(role);
    const nextRole = order[(idx + 1) % order.length] ?? "student";
    setRole(nextRole);
    setActiveApp(null);
    setOpenFolder(null);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touch) touchStartX.current = touch.clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const touch = e.changedTouches[0];
    if (!touch) {
      touchStartX.current = null;
      return;
    }
    const diff = touch.clientX - touchStartX.current;
    if (diff < -50) setHomePage(2);
    if (diff > 50) setHomePage(1);
    touchStartX.current = null;
  };

  const renderRoleWidgets = () => {
    if (role === "student") {
      return (
        <>
          <div className={styles.widgetCard}>
            <span className={styles.widgetLabel}>📅 Lịch học hôm nay</span>
            <div className={styles.widgetBig}>Toán 12</div>
            <span className={styles.widgetSub}>18:00 · Schooli Meet · Phòng A2</span>
          </div>
          <div
            className={styles.widgetCard}
            onClick={() => openAppById("d10-games")}
            style={{ cursor: "pointer" }}
            title="Mở D10 Game Center"
          >
            <span className={styles.widgetLabel}>🎮 Top Thách Đấu · Games</span>
            <div className={styles.widgetBig}>{gameSummary.rankLabel}</div>
            <span className={styles.widgetSub}>
              {gameSummary.lp} LP · 🪙 {gameSummary.coins} Xu chung
            </span>
          </div>
        </>
      );
    }
    if (role === "teacher") {
      return (
        <>
          <div className={styles.widgetCard}>
            <span className={styles.widgetLabel}>👩‍🏫 Lịch dạy hôm nay</span>
            <div className={styles.widgetBig}>3 Ca</div>
            <span className={styles.widgetSub}>Toán 9 · Toán 12 · Tin học 8</span>
          </div>
          <div className={styles.widgetCard}>
            <span className={styles.widgetLabel}>✅ Điểm danh Core</span>
            <div className={styles.widgetBig}>28 / 30</div>
            <span className={styles.widgetSub}>2 HS xin phép · Đã đồng bộ PH</span>
          </div>
        </>
      );
    }
    if (role === "parent") {
      return (
        <>
          <div className={styles.widgetCard}>
            <span className={styles.widgetLabel}>💙 Chuyên cần tháng</span>
            <div className={styles.widgetBig}>96%</div>
            <span className={styles.widgetSub}>Đã vào lớp đúng giờ hôm nay</span>
          </div>
          <div className={styles.widgetCard}>
            <span className={styles.widgetLabel}>📈 Báo cáo Schooli AI</span>
            <div className={styles.widgetBig}>8.8 / 10</div>
            <span className={styles.widgetSub}>Vững Hàm số · Cần ôn Hình 3D</span>
          </div>
        </>
      );
    }
    if (role === "manager") {
      return (
        <>
          <div className={styles.widgetCard}>
            <span className={styles.widgetLabel}>🏛️ D10 Core · Sĩ số</span>
            <div className={styles.widgetBig}>1.240</div>
            <span className={styles.widgetSub}>Đang học 42 lớp · Chuyên cần 94%</span>
          </div>
          <div className={styles.widgetCard}>
            <span className={styles.widgetLabel}>📊 CRM &amp; Chất lượng</span>
            <div className={styles.widgetBig}>+18%</div>
            <span className={styles.widgetSub}>Tỷ lệ tái ghi danh tháng này</span>
          </div>
        </>
      );
    }
    if (role === "pharma") {
      return (
        <>
          <div className={styles.widgetCard}>
            <span className={styles.widgetLabel}>🏥 Liên thông HIS ↔ POS</span>
            <div className={styles.widgetBig}>FEFO · BHYT</div>
            <span className={styles.widgetSub}>Kê đơn ICD-10, trừ lô &amp; chốt ca</span>
          </div>
          <div className={styles.widgetCard}>
            <span className={styles.widgetLabel}>⚗️ Ẩn danh Zero-PII</span>
            <div className={styles.widgetBig}>Calc · Phiếu</div>
            <span className={styles.widgetSub}>CrCl, chỉnh liều &amp; thẻ uống thuốc</span>
          </div>
        </>
      );
    }
    return (
      <>
        <div className={styles.widgetCard}>
          <span className={styles.widgetLabel}>☀️ TP. Hồ Chí Minh</span>
          <div className={styles.widgetBig}>30°C</div>
          <span className={styles.widgetSub}>Có nắng · C: 34° T: 26°</span>
        </div>
        <div className={styles.widgetCard}>
          <span className={styles.widgetLabel}>✨ Schooli OS</span>
          <div className={styles.widgetBig}>{currentModel.shortName}</div>
          <span className={styles.widgetSub}>{currentFinish.name}</span>
        </div>
      </>
    );
  };

  const rolesToDisplay: SchooliRole[] = showAddOnRoles
    ? ["student", "teacher", "parent", "manager", "general", "pharma"]
    : ["student", "teacher", "parent", "manager"];

  return (
    <div className={`${styles.stage} ${isFullOverlay ? styles.stageOverlay : ""}`}>
      {/* Thanh điều khiển nhanh phía trên */}
      <header className={styles.topBar}>
        <div className={styles.brandCluster}>
          <div className={styles.brandLogo}>S</div>
          <div>
            <div className={styles.brandTitle}>Schooli OS</div>
            <div className={styles.brandSub}>
              {currentModel.fullName} · {ROLE_META[role].tagline}
            </div>
          </div>
        </div>

        <div className={styles.rolePills}>
          {rolesToDisplay.map((r) => (
            <button
              key={r}
              className={`${styles.rolePill} ${role === r ? styles.rolePillActive : ""}`}
              onClick={() => {
                setRole(r);
                setActiveApp(null);
                setOpenFolder(null);
                if (r === "general") setHomePage(2);
                else setHomePage(1);
              }}
            >
              {ROLE_META[r].icon} {ROLE_META[r].shortLabel}
            </button>
          ))}
        </div>

        <div className={styles.topActions}>
          <button
            className={styles.actionBtn}
            onClick={() => setShowQrModal(true)}
          >
            📲 Mã QR Cài App
          </button>
          <button
            className={styles.actionBtn}
            onClick={() => setIsExpandedShell((prev) => !prev)}
          >
            {isExpandedShell ? "📱 Khung iFun 19 HP" : "🖥️ Bung Desktop OS"}
          </button>
          <button
            className={styles.actionBtn}
            onClick={() => setIsFullOverlay((prev) => !prev)}
          >
            {isFullOverlay ? "✕ Thoát toàn màn hình" : "⛶ Ẩn Header Web"}
          </button>
        </div>
      </header>

      <div
        className={`${styles.workspace} ${
          isExpandedShell ? styles.workspaceFullscreen : ""
        }`}
      >
        {/* KHUNG THIẾT BỊ iFUN 19 HP */}
        <section
          className={`${styles.phoneWrap} ${
            isExpandedShell ? styles.phoneWrapExpanded : ""
          }`}
        >
          <div
            className={styles.hardwareBody}
            style={
              isExpandedShell
                ? undefined
                : {
                    background: currentFinish.frameGradient,
                    borderRadius: currentModel.borderRadius + 6,
                    padding: currentModel.bezelWidth,
                    boxShadow: currentFinish.frameShadow,
                  }
            }
          >
            {!isExpandedShell && (
              <>
                <button
                  className={styles.sideBtnLeft1}
                  title="Nút Action: Chuyển nhanh 4 vai trò Schooli"
                  onClick={cycleCoreRole}
                />
                <button
                  className={styles.sideBtnLeft2}
                  title="Mở Dynamic Island / Đồng hồ tập trung"
                  onClick={() => setIslandOpen((prev) => !prev)}
                />
                <button
                  className={styles.sideBtnLeft3}
                  title="Đổi nhanh màu vỏ Liquid Glass"
                  onClick={() => {
                    const idx = SHELL_FINISHES.findIndex((f) => f.id === finishId);
                    const nextFinish =
                      SHELL_FINISHES[(idx + 1) % SHELL_FINISHES.length];
                    if (nextFinish) setFinishId(nextFinish.id);
                  }}
                />
                <button
                  className={styles.sideBtnRight}
                  title="Nút Nguồn: Khóa / Mở màn hình"
                  onClick={() => setIsLocked((prev) => !prev)}
                />
              </>
            )}

            <div
              className={`${styles.screen} ${
                isExpandedShell ? styles.screenExpanded : ""
              }`}
              style={{
                borderRadius: isExpandedShell ? 24 : currentModel.borderRadius,
                background: currentFinish.wallpaper,
              }}
            >
              {/* Status Bar & Dynamic Island */}
              <div className={styles.statusBar}>
                <span>{timeText}</span>

                <button
                  className={`${styles.dynamicIsland} ${
                    currentModel.islandStyle === "notch" ? styles.dynamicIslandNotch : ""
                  } ${islandOpen ? styles.dynamicIslandExpanded : ""}`}
                  onClick={() => setIslandOpen((prev) => !prev)}
                >
                  <span className={styles.islandDot} />
                  <span>{pomoRunning ? `⏱ ${formattedPomo}` : "Schooli OS"}</span>
                  {islandOpen && (
                    <span
                      className={styles.islandMiniBtn}
                      onClick={(e) => {
                        e.stopPropagation();
                        setPomoRunning((prev) => {
                          if (!prev && pomoSeconds === 0) {
                            setPomoSeconds(25 * 60);
                          }
                          return !prev;
                        });
                      }}
                    >
                      {pomoRunning ? "Tạm dừng" : "Tập trung 25'"}
                    </span>
                  )}
                </button>

                <div className={styles.statusRight}>
                  <span>5G</span>
                  <span className={styles.batteryPill}>98%</span>
                </div>
              </div>

              {/* LOCK SCREEN hoặc HOME SCREEN */}
              {isLocked ? (
                <div className={styles.lockScreen}>
                  <div>
                    <div className={styles.lockDate}>{dateText}</div>
                    <div className={styles.lockTime}>{timeText}</div>
                  </div>
                  <div className={styles.lockNotifCard}>
                    <strong>Schooli OS · {ROLE_META[role].label}</strong>
                    <div style={{ color: "#cbd5e1", marginTop: 4 }}>
                      {ROLE_META[role].tagline}. Chạm nút bên dưới hoặc nút nguồn để mở khóa.
                    </div>
                  </div>
                  <button
                    className={styles.unlockBtn}
                    onClick={() => setIsLocked(false)}
                  >
                    🔓 Vuốt / Chạm để mở Schooli OS
                  </button>
                </div>
              ) : (
                <>
                  <div
                    className={styles.homeContent}
                    onTouchStart={handleTouchStart}
                    onTouchEnd={handleTouchEnd}
                  >
                    {homePage === 1 ? (
                      <>
                        <div className={styles.widgetRow}>{renderRoleWidgets()}</div>

                        <div
                          className={`${styles.appGrid} ${
                            isExpandedShell ? styles.appGridExpanded : ""
                          }`}
                        >
                          {page1Apps.map((app) => (
                            <button
                              key={app.id}
                              className={styles.appTile}
                              onClick={() => setActiveApp(app)}
                              title={app.subtitle}
                            >
                              <div
                                className={styles.appIconBox}
                                style={{ background: app.gradient }}
                              >
                                <span>{app.icon}</span>
                                {app.badge && (
                                  <span className={styles.appBadge}>{app.badge}</span>
                                )}
                              </div>
                              <span className={styles.appLabel}>{app.shortName}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className={styles.sectionHeading}>
                          Ứng dụng chạy trực tiếp trên Schooli OS
                        </div>
                        <div
                          className={`${styles.appGrid} ${
                            isExpandedShell ? styles.appGridExpanded : ""
                          }`}
                        >
                          {page2Apps.map((app) => (
                            <button
                              key={app.id}
                              className={styles.appTile}
                              onClick={() => setActiveApp(app)}
                              title={app.subtitle}
                            >
                              <div
                                className={styles.appIconBox}
                                style={{ background: app.gradient }}
                              >
                                <span>{app.icon}</span>
                                {app.badge && (
                                  <span className={styles.appBadge}>{app.badge}</span>
                                )}
                              </div>
                              <span className={styles.appLabel}>{app.shortName}</span>
                            </button>
                          ))}
                        </div>

                        <div className={styles.sectionHeading}>
                          Thư mục Mở Nhanh (App &amp; Cổng chính chủ)
                        </div>
                        <div
                          className={`${styles.appGrid} ${
                            isExpandedShell ? styles.appGridExpanded : ""
                          }`}
                        >
                          {OS_FOLDERS.map((folder) => (
                            <button
                              key={folder.id}
                              className={styles.appTile}
                              onClick={() => setOpenFolder(folder)}
                              title={folder.subtitle}
                            >
                              <div className={styles.folderIconBox}>
                                {folder.items.slice(0, 4).map((sub) => (
                                  <span
                                    key={sub.id}
                                    className={styles.folderMiniIcon}
                                    style={{ background: sub.gradient }}
                                  >
                                    {sub.icon}
                                  </span>
                                ))}
                              </div>
                              <span className={styles.appLabel}>{folder.shortName}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Thanh chuyển trang, Spotlight & Dock */}
                  <div className={styles.bottomArea}>
                    <div className={styles.pageSwitcher}>
                      <button
                        className={`${styles.pageDotBtn} ${
                          homePage === 1 ? styles.pageDotBtnActive : ""
                        }`}
                        onClick={() => setHomePage(1)}
                      >
                        • Trang 1: Schooli
                      </button>
                      <button
                        className={`${styles.pageDotBtn} ${
                          homePage === 2 ? styles.pageDotBtnActive : ""
                        }`}
                        onClick={() => setHomePage(2)}
                      >
                        • Trang 2: Đời sống
                      </button>
                    </div>

                    <div className={styles.spotlightWrap}>
                      {(spotlightApps.length > 0 ||
                        spotlightExternal.length > 0 ||
                        spotlightMath !== null) && (
                        <div className={styles.spotlightResult}>
                          {spotlightMath !== null && (
                            <div className={styles.spotlightItem}>
                              <span>🧮 Kết quả nhanh</span>
                              <strong style={{ color: "#38bdf8" }}>
                                = {spotlightMath}
                              </strong>
                            </div>
                          )}
                          {spotlightApps.map((app) => (
                            <button
                              key={app.id}
                              className={styles.spotlightItem}
                              onClick={() => {
                                setActiveApp(app);
                                setSearchQuery("");
                              }}
                            >
                              <span>
                                {app.icon} {app.name}
                              </span>
                              <span style={{ fontSize: 10.5, color: "#94a3b8" }}>
                                Mở →
                              </span>
                            </button>
                          ))}
                          {spotlightExternal.map((ext) => (
                            <a
                              key={ext.id}
                              href={ext.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className={styles.spotlightItem}
                              onClick={() => setSearchQuery("")}
                            >
                              <span>
                                {ext.icon} {ext.name}
                              </span>
                              <span style={{ fontSize: 10.5, color: "#38bdf8" }}>
                                Chính chủ ↗
                              </span>
                            </a>
                          ))}
                        </div>
                      )}
                      <input
                        className={styles.spotlightInput}
                        placeholder="🔍 Tìm app (Zalo, Shopee, Maps...) hoặc tính..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                    </div>

                    <div className={styles.dock}>
                      {dockApps.map((app) => (
                        <button
                          key={app.id}
                          className={styles.appTile}
                          onClick={() => setActiveApp(app)}
                          title={app.name}
                        >
                          <div
                            className={styles.appIconBox}
                            style={{ background: app.gradient, width: 52, height: 52 }}
                          >
                            <span>{app.icon}</span>
                          </div>
                        </button>
                      ))}
                    </div>

                    <button
                      className={styles.homeIndicator}
                      title="Quay về màn hình chính"
                      onClick={() => {
                        setActiveApp(null);
                        setOpenFolder(null);
                      }}
                    />
                  </div>
                </>
              )}

              {/* POPUP THƯ MỤC KÍNH MỜ */}
              {openFolder && (
                <div
                  className={styles.folderOverlay}
                  onClick={() => setOpenFolder(null)}
                >
                  <div
                    className={styles.folderModal}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 800, fontSize: 16 }}>
                          {openFolder.name}
                        </div>
                        <div style={{ fontSize: 11.5, color: "#94a3b8" }}>
                          {openFolder.subtitle}
                        </div>
                      </div>
                      <button
                        className={styles.appHeaderBtn}
                        onClick={() => setOpenFolder(null)}
                      >
                        ✕
                      </button>
                    </div>

                    <div className={styles.folderGrid}>
                      {openFolder.items.map((item) => (
                        <a
                          key={item.id}
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.folderAppLink}
                        >
                          <div
                            className={styles.appIconBox}
                            style={{ background: item.gradient, width: 56, height: 56 }}
                          >
                            <span>{item.icon}</span>
                          </div>
                          <span className={styles.appLabel}>{item.name}</span>
                        </a>
                      ))}
                    </div>

                    {openFolder.securityNote && (
                      <div className={styles.folderNotice}>
                        🔒 {openFolder.securityNote}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* CỬA SỔ ỨNG DỤNG CON ĐANG MỞ */}
              {activeApp && (
                <div className={styles.appWindow}>
                  <div className={styles.appHeader}>
                    <button
                      className={styles.appHeaderBtn}
                      onClick={() => setActiveApp(null)}
                    >
                      ← Home
                    </button>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 800,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {activeApp.icon} {activeApp.name}
                    </div>
                    {activeApp.type === "route" && activeApp.route ? (
                      <a
                        href={activeApp.route}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.appHeaderBtn}
                      >
                        Mở rộng ↗
                      </a>
                    ) : (
                      <button
                        className={styles.appHeaderBtn}
                        onClick={() => setActiveApp(null)}
                      >
                        Đóng
                      </button>
                    )}
                  </div>

                  <div className={styles.appBody}>
                    {activeApp.type === "route" && activeApp.route ? (
                      <iframe
                        src={
                          activeApp.route.includes("?")
                            ? `${activeApp.route}&embed=1`
                            : `${activeApp.route}?embed=1`
                        }
                        title={activeApp.name}
                        className={styles.appIframe}
                      />
                    ) : activeApp.builtinId ? (
                      <BuiltinApps
                        builtinId={activeApp.builtinId}
                        role={role}
                        modelId={modelId}
                        setModelId={setModelId}
                        finishId={finishId}
                        setFinishId={setFinishId}
                        showAddOnRoles={showAddOnRoles}
                        setShowAddOnRoles={setShowAddOnRoles}
                        onOpenAppById={openAppById}
                      />
                    ) : null}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* BẢNG ĐIỀU KHIỂN NHANH BÊN PHẢI */}
        {!isExpandedShell && (
          <aside className={styles.sidePanel}>
            <div className={styles.panelCard}>
              <div className={styles.panelTitle}>
                <span>📱 Studio Phần Cứng · {currentModel.fullName}</span>
              </div>
              <div className={styles.chipRow}>
                {DEVICE_MODELS.map((m) => (
                  <button
                    key={m.id}
                    className={`${styles.chip} ${modelId === m.id ? styles.chipActive : ""}`}
                    onClick={() => setModelId(m.id)}
                  >
                    {m.shortName}
                  </button>
                ))}
              </div>
              <div className={styles.swatchRow}>
                {SHELL_FINISHES.map((f) => (
                  <button
                    key={f.id}
                    className={styles.swatchBtn}
                    style={{ borderColor: finishId === f.id ? "#38bdf8" : undefined }}
                    onClick={() => setFinishId(f.id)}
                  >
                    <span className={styles.swatchDot} style={{ background: f.swatch }} />
                    {f.name}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.panelCard}>
              <div className={styles.panelTitle}>
                <span>🏛️ Hệ sinh thái Schooli All-in-One</span>
                <span style={{ fontSize: 11, color: "#38bdf8" }}>
                  1 Tài khoản · 1 Dữ liệu
                </span>
              </div>
              <div className={styles.moduleGrid}>
                {OS_APPS.filter(
                  (a) => a.category === "schooli" || a.category === "core"
                ).map((m) => (
                  <button
                    key={m.id}
                    className={styles.moduleBtn}
                    onClick={() => openAppById(m.id)}
                  >
                    <div style={{ fontWeight: 800, fontSize: 13 }}>
                      {m.icon} {m.shortName}
                    </div>
                    <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 3 }}>
                      {m.subtitle}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.panelCard}>
              <div className={styles.panelTitle}>
                <span>⚡ Mở nhanh Trang 2 (Đời sống &amp; Siêu ứng dụng)</span>
              </div>
              <div className={styles.chipRow}>
                <button className={styles.chip} onClick={() => setHomePage(2)}>
                  📄 Chuyển sang Trang 2
                </button>
                <button className={styles.chip} onClick={() => openAppById("phone")}>
                  📞 Điện thoại
                </button>
                <button className={styles.chip} onClick={() => openAppById("social")}>
                  💬 Schooli Social
                </button>
                <button className={styles.chip} onClick={() => openAppById("youtube")}>
                  ▶️ YouTube
                </button>
                <button className={styles.chip} onClick={() => openAppById("maps")}>
                  🗺️ Google Maps
                </button>
                <button className={styles.chip} onClick={() => openAppById("vietqr")}>
                  💳 Ví VietQR
                </button>
                <button
                  className={styles.chip}
                  onClick={() => {
                    setHomePage(2);
                    setActiveApp(null);
                    const bankFolder = OS_FOLDERS.find(
                      (f) => f.id === "folder-banking"
                    );
                    setOpenFolder(bankFolder ?? null);
                  }}
                >
                  🏦 Thư mục Ngân hàng &amp; Ví
                </button>
              </div>
            </div>

            <div className={styles.panelCard}>
              <div className={styles.panelTitle}>
                <span>🎯 Trình diễn nhanh</span>
              </div>
              <div className={styles.chipRow}>
                <button
                  className={styles.chip}
                  onClick={() => setShowQrModal(true)}
                >
                  📲 Chiếu Mã QR Cài App
                </button>
                <button
                  className={styles.chip}
                  onClick={() => setIsLocked((prev) => !prev)}
                >
                  {isLocked ? "🔓 Mở khóa máy" : "🔒 Xem Màn hình khóa"}
                </button>
                <button
                  className={styles.chip}
                  onClick={() => setShowAddOnRoles((prev) => !prev)}
                >
                  {showAddOnRoles
                    ? "🎯 Chỉ hiện 4 vai trò Sếp giao"
                    : "➕ Hiện thêm Phổ thông & Dược sĩ"}
                </button>
                <button
                  className={styles.chip}
                  onClick={() => openAppById("huy-990-pro")}
                >
                  🧮 Mở huy-990 PRO
                </button>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Popup Mã QR & Thanh Cài Đặt 1 Chạm trên di động */}
      <InstallCenter
        showQrModal={showQrModal}
        onCloseQr={() => setShowQrModal(false)}
      />
    </div>
  );
}