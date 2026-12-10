"use client";

import React, { useEffect, useRef, useState } from "react";
import styles from "./schooli-os.module.css";
import {
  BuiltinAppId,
  DEVICE_MODELS,
  DeviceModelId,
  ROLE_META,
  SHELL_FINISHES,
  SchooliRole,
} from "./osData";

interface BuiltinAppsProps {
  builtinId: BuiltinAppId;
  role: SchooliRole;
  modelId: DeviceModelId;
  setModelId: (id: DeviceModelId) => void;
  finishId: string;
  setFinishId: (id: string) => void;
  showAddOnRoles: boolean;
  setShowAddOnRoles: React.Dispatch<React.SetStateAction<boolean>>;
  onOpenAppById: (id: string) => void;
}

interface SocialPost {
  id: string;
  author: string;
  mood: string;
  content: string;
  time: string;
  likes: number;
  liked: boolean;
}

interface ChatMessage {
  id: string;
  sender: "me" | "other";
  name: string;
  text: string;
  time: string;
}

const VIETQR_BANKS = [
  { code: "VCB", name: "Vietcombank" },
  { code: "MB", name: "MB Bank" },
  { code: "TCB", name: "Techcombank" },
  { code: "ACB", name: "ACB" },
  { code: "BIDV", name: "BIDV" },
  { code: "ICB", name: "VietinBank" },
  { code: "VPB", name: "VPBank" },
  { code: "TPB", name: "TPBank" },
  { code: "STB", name: "Sacombank" },
];

function extractYoutubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match?.[1] ?? null;
}

export default function BuiltinApps({
  builtinId,
  role,
  modelId,
  setModelId,
  finishId,
  setFinishId,
  showAddOnRoles,
  setShowAddOnRoles,
  onOpenAppById,
}: BuiltinAppsProps) {
  // Notes
  const [noteText, setNoteText] = useState<string>(
    "• Kiểm tra giáo án Toán 12 Chương 3\n• Demo Schooli OS (iFun 19 HP) báo cáo Sếp\n• Kiểm tra phòng học Schooli Meet"
  );

  // Schooli Board
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef<boolean>(false);
  const [penColor, setPenColor] = useState<string>("#0f172a");

  // Schooli Lab
  const [voltage, setVoltage] = useState<number>(12);
  const [resistance, setResistance] = useState<number>(6);

  // Pharma Calc
  const [pAge, setPAge] = useState<string>("45");
  const [pWeight, setPWeight] = useState<string>("60");
  const [pHeight, setPHeight] = useState<string>("165");
  const [pScr, setPScr] = useState<string>("1.0");
  const [pSex, setPSex] = useState<"M" | "F">("M");
  const [pedDosePerKg, setPedDosePerKg] = useState<string>("15");

  // Med Card
  const [medName, setMedName] = useState<string>("Thuốc hỗ trợ dạ dày (mẫu)");
  const [medSlots, setMedSlots] = useState<Record<string, boolean>>({
    Sáng: true,
    Trưa: false,
    Chiều: false,
    Tối: true,
  });
  const [medMeal, setMedMeal] = useState<string>("Trước ăn 30 phút");

  // Phone Dialer
  const [dialNumber, setDialNumber] = useState<string>("");

  // Schooli Social (Feed & Chat)
  const [socialTab, setSocialTab] = useState<"feed" | "chat">("feed");
  const [postDraft, setPostDraft] = useState<string>("");
  const [postMood, setPostMood] = useState<string>("🔥 Đang học");
  const [posts, setPosts] = useState<SocialPost[]>([
    {
      id: "p1",
      author: "Thầy Huy · Tổ Toán",
      mood: "🚀 Ra mắt",
      content:
        "Chào mừng mọi người trải nghiệm Schooli OS phiên bản iFun 19 HP! Thử ngay huy-990 PRO và Schooli Board nhé.",
      time: "Vừa xong",
      likes: 18,
      liked: false,
    },
    {
      id: "p2",
      author: "Lớp Toán 12A1",
      mood: "📚 Ôn thi",
      content:
        "Tối nay 19:30 cả lớp vào phòng Schooli Meet chữa đề ôn tập cuối kỳ nha các bạn!",
      time: "15 phút trước",
      likes: 12,
      liked: true,
    },
  ]);

  const [chatInput, setChatInput] = useState<string>("");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "m1",
      sender: "other",
      name: "Nhóm Lớp Toán 12",
      text: "Chào bạn! Cần vào lớp Live hoặc hỏi bài thì nhắn ngay ở đây nhé.",
      time: "09:15",
    },
    {
      id: "m2",
      sender: "me",
      name: "Bạn",
      text: "Ok, mình đang mở huy-990 PRO để làm bài tập rồi!",
      time: "09:16",
    },
  ]);

  // YouTube
  const [ytInput, setYtInput] = useState<string>("");
  const [ytVideoId, setYtVideoId] = useState<string>("jfKfPfyJRdk");
  const [ytSearch, setYtSearch] = useState<string>("");

  // Maps
  const [mapInput, setMapInput] = useState<string>("TP. Hồ Chí Minh");
  const [mapQuery, setMapQuery] = useState<string>("TP. Hồ Chí Minh");

  // Google Search
  const [googleQuery, setGoogleQuery] = useState<string>("");

  // VietQR
  const [qrBank, setQrBank] = useState<string>("VCB");
  const [qrAccount, setQrAccount] = useState<string>("");
  const [qrName, setQrName] = useState<string>("");
  const [qrAmount, setQrAmount] = useState<string>("");
  const [qrMemo, setQrMemo] = useState<string>("Chuyen khoan");

  useEffect(() => {
    try {
      const savedNote = localStorage.getItem("schooli_os_quick_notes");
      if (savedNote) setNoteText(savedNote);
      const savedPosts = localStorage.getItem("schooli_os_social_posts");
      if (savedPosts) setPosts(JSON.parse(savedPosts));
      const savedQr = localStorage.getItem("schooli_os_vietqr");
      if (savedQr) {
        const parsed = JSON.parse(savedQr);
        if (parsed.bank) setQrBank(parsed.bank);
        if (parsed.account) setQrAccount(parsed.account);
        if (parsed.name) setQrName(parsed.name);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("schooli_os_quick_notes", noteText);
    } catch {
      // ignore
    }
  }, [noteText]);

  useEffect(() => {
    try {
      localStorage.setItem("schooli_os_social_posts", JSON.stringify(posts));
    } catch {
      // ignore
    }
  }, [posts]);

  useEffect(() => {
    try {
      localStorage.setItem(
        "schooli_os_vietqr",
        JSON.stringify({ bank: qrBank, account: qrAccount, name: qrName })
      );
    } catch {
      // ignore
    }
  }, [qrBank, qrAccount, qrName]);

  // Canvas handlers (đã kiểm tra an toàn touch[0] cho strict TS)
  const getPoint = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e) {
      const touch = e.touches[0];
      if (!touch) return { x: 0, y: 0 };
      return {
        x: ((touch.clientX - rect.left) / rect.width) * canvas.width,
        y: ((touch.clientY - rect.top) / rect.height) * canvas.height,
      };
    }
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDraw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    drawingRef.current = true;
    const { x, y } = getPoint(e);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const moveDraw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    drawingRef.current = false;
  };

  const clearBoard = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  // ==================== 1. PHONE DIALER ====================
  if (builtinId === "phone") {
    const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
    return (
      <div className={styles.builtinWrap}>
        <div className={styles.dialDisplay}>{dialNumber || "Nhập số điện thoại"}</div>

        <div className={styles.chipRow} style={{ justifyContent: "center" }}>
          {[
            { label: "Cấp cứu 115", num: "115" },
            { label: "Cảnh sát 113", num: "113" },
            { label: "Cứu hỏa 114", num: "114" },
          ].map((c) => (
            <button
              key={c.num}
              className={styles.chip}
              onClick={() => setDialNumber(c.num)}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className={styles.dialGrid}>
          {keys.map((k) => (
            <button
              key={k}
              className={styles.dialKey}
              onClick={() => setDialNumber((prev) => (prev + k).slice(0, 15))}
            >
              {k}
            </button>
          ))}
        </div>

        <div className={styles.dialActions}>
          {dialNumber ? (
            <a href={`tel:${dialNumber}`} className={styles.callBtn}>
              📞 Gọi SIM ngay
            </a>
          ) : (
            <button
              className={styles.callBtn}
              style={{ opacity: 0.55 }}
              onClick={() => setDialNumber("09")}
            >
              📞 Gọi SIM
            </button>
          )}
          <button
            className={styles.actionBtn}
            onClick={() => setDialNumber((prev) => prev.slice(0, -1))}
          >
            ⌫ Xóa
          </button>
          <button
            className={styles.primaryBtn}
            onClick={() => onOpenAppById("schooli-meet")}
          >
            🎥 Gọi Video (Meet)
          </button>
        </div>

        <div style={{ fontSize: 11.5, color: "#94a3b8", textAlign: "center" }}>
          Trên điện thoại, bấm <strong>Gọi SIM</strong> sẽ mở cuộc gọi trực tiếp; cần gọi miễn phí qua mạng thì dùng <strong>Schooli Meet</strong>.
        </div>
      </div>
    );
  }

  // ==================== 2. SCHOOLI SOCIAL (ZALO / FB) ====================
  if (builtinId === "social") {
    const handleAddPost = () => {
      if (!postDraft.trim()) return;
      const newPost: SocialPost = {
        id: String(Date.now()),
        author: `Bạn (${ROLE_META[role].shortLabel})`,
        mood: postMood,
        content: postDraft.trim(),
        time: "Vừa xong",
        likes: 0,
        liked: false,
      };
      setPosts((prev) => [newPost, ...prev]);
      setPostDraft("");
    };

    const handleSendChat = () => {
      if (!chatInput.trim()) return;
      const now = new Date().toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
      });
      setMessages((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          sender: "me",
          name: "Bạn",
          text: chatInput.trim(),
          time: now,
        },
      ]);
      setChatInput("");
    };

    return (
      <div className={styles.builtinWrap}>
        <div className={styles.tabRow}>
          <button
            className={`${styles.tabBtn} ${socialTab === "feed" ? styles.tabBtnActive : ""}`}
            onClick={() => setSocialTab("feed")}
          >
            📰 Bảng tin (Feed)
          </button>
          <button
            className={`${styles.tabBtn} ${socialTab === "chat" ? styles.tabBtnActive : ""}`}
            onClick={() => setSocialTab("chat")}
          >
            💬 Tin nhắn (Chat)
          </button>
        </div>

        {socialTab === "feed" ? (
          <>
            <div className={styles.cardBox} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <textarea
                rows={2}
                className={styles.inputField}
                placeholder="Chia sẻ cảm xúc, lịch học hoặc bài hay hôm nay..."
                value={postDraft}
                onChange={(e) => setPostDraft(e.target.value)}
              />
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div className={styles.chipRow}>
                  {["🔥 Đang học", "😊 Vui vẻ", "📚 Soạn bài"].map((m) => (
                    <button
                      key={m}
                      className={`${styles.chip} ${postMood === m ? styles.chipActive : ""}`}
                      onClick={() => setPostMood(m)}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <button className={styles.primaryBtn} onClick={handleAddPost}>
                  Đăng bài
                </button>
              </div>
            </div>

            {posts.map((p) => (
              <div key={p.id} className={styles.postCard}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                  <strong>{p.author}</strong>
                  <span style={{ color: "#38bdf8" }}>{p.mood}</span>
                </div>
                <div style={{ fontSize: 13, lineHeight: 1.5, color: "#e2e8f0" }}>
                  {p.content}
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 11.5, color: "#94a3b8" }}>
                  <span>{p.time}</span>
                  <button
                    className={styles.chip}
                    onClick={() =>
                      setPosts((prev) =>
                        prev.map((item) =>
                          item.id === p.id
                            ? {
                                ...item,
                                liked: !item.liked,
                                likes: item.liked ? item.likes - 1 : item.likes + 1,
                              }
                            : item
                        )
                      )
                    }
                  >
                    {p.liked ? "❤️" : "🤍"} {p.likes}
                  </button>
                </div>
              </div>
            ))}
          </>
        ) : (
          <>
            <div className={styles.cardBox} style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 13 }}>💬 Nhóm Lớp Toán 12</div>
                <div style={{ fontSize: 11, color: "#34d399" }}>● Đang hoạt động (Demo cục bộ)</div>
              </div>
              <button
                className={styles.primaryBtn}
                onClick={() => onOpenAppById("schooli-meet")}
              >
                🎥 Gọi Video
              </button>
            </div>

            <div className={styles.cardBox} style={{ display: "flex", flexDirection: "column", gap: 8, minHeight: 260 }}>
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={m.sender === "me" ? styles.chatBubbleMe : styles.chatBubbleOther}
                >
                  <div>{m.text}</div>
                  <div style={{ fontSize: 10, opacity: 0.72, marginTop: 3, textAlign: "right" }}>
                    {m.time}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <input
                className={styles.inputField}
                placeholder="Nhập tin nhắn..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSendChat()}
              />
              <button className={styles.primaryBtn} onClick={handleSendChat}>
                Gửi
              </button>
            </div>
          </>
        )}
      </div>
    );
  }

  // ==================== 3. YOUTUBE ====================
  if (builtinId === "youtube") {
    const handleLoadVideo = () => {
      const id = extractYoutubeId(ytInput);
      if (id) setYtVideoId(id);
    };

    return (
      <div className={styles.builtinWrap}>
        <iframe
          className={styles.embedFrame}
          src={`https://www.youtube.com/embed/${ytVideoId}`}
          title="YouTube Player"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />

        <div className={styles.cardBox} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontWeight: 700, fontSize: 12.5 }}>▶️ Phát video bất kỳ ngay trong máy</div>
          <div style={{ display: "flex", gap: 6 }}>
            <input
              className={styles.inputField}
              placeholder="Dán link YouTube hoặc Video ID..."
              value={ytInput}
              onChange={(e) => setYtInput(e.target.value)}
            />
            <button className={styles.primaryBtn} onClick={handleLoadVideo}>
              Phát
            </button>
          </div>
          <div className={styles.chipRow}>
            <button className={styles.chip} onClick={() => setYtVideoId("jfKfPfyJRdk")}>
              🎧 Nhạc Lofi học bài
            </button>
          </div>
        </div>

        <div className={styles.cardBox} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ fontWeight: 700, fontSize: 12.5 }}>🔍 Tìm video trên YouTube</div>
          <div style={{ display: "flex", gap: 6 }}>
            <input
              className={styles.inputField}
              placeholder="VD: Ôn thi Toán 12, Casio fx-880BTG..."
              value={ytSearch}
              onChange={(e) => setYtSearch(e.target.value)}
            />
            <a
              href={`https://www.youtube.com/results?search_query=${encodeURIComponent(
                ytSearch || "Toán 12 ôn thi"
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.primaryBtn}
            >
              Tìm ↗
            </a>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 4. GOOGLE MAPS ====================
  if (builtinId === "maps") {
    return (
      <div className={styles.builtinWrap}>
        <div style={{ display: "flex", gap: 6 }}>
          <input
            className={styles.inputField}
            placeholder="Nhập địa chỉ, quán ăn, trường học..."
            value={mapInput}
            onChange={(e) => setMapInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && setMapQuery(mapInput)}
          />
          <button className={styles.primaryBtn} onClick={() => setMapQuery(mapInput)}>
            Xem
          </button>
        </div>

        <div className={styles.chipRow}>
          {["TP. Hồ Chí Minh", "Bình Thạnh, TP.HCM", "Gò Vấp, TP.HCM", "Quận 7, TP.HCM"].map(
            (loc) => (
              <button
                key={loc}
                className={styles.chip}
                onClick={() => {
                  setMapInput(loc);
                  setMapQuery(loc);
                }}
              >
                📍 {loc}
              </button>
            )
          )}
        </div>

        <iframe
          className={styles.embedFrame}
          style={{ height: 320 }}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          title="Google Maps"
          src={`https://maps.google.com/maps?q=${encodeURIComponent(
            mapQuery
          )}&t=&z=14&ie=UTF8&iwloc=&output=embed`}
        />

        <a
          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}`}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.primaryBtn}
        >
          🧭 Mở dẫn đường bằng ứng dụng Google Maps ↗
        </a>
      </div>
    );
  }

  // ==================== 5. GOOGLE SEARCH ====================
  if (builtinId === "google") {
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(
      googleQuery || "Schooli học trực tuyến"
    )}`;
    return (
      <div className={styles.builtinWrap}>
        <div className={styles.cardBox} style={{ textAlign: "center", padding: "22px 14px" }}>
          <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: "-0.03em", marginBottom: 12 }}>
            <span style={{ color: "#4285f4" }}>G</span>
            <span style={{ color: "#ea4335" }}>o</span>
            <span style={{ color: "#fbbc05" }}>o</span>
            <span style={{ color: "#4285f4" }}>g</span>
            <span style={{ color: "#34a853" }}>l</span>
            <span style={{ color: "#ea4335" }}>e</span>
          </div>
          <input
            className={styles.inputField}
            placeholder="Nhập từ khóa cần tìm kiếm..."
            value={googleQuery}
            onChange={(e) => setGoogleQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && googleQuery.trim()) {
                window.open(searchUrl, "_blank", "noopener,noreferrer");
              }
            }}
          />
          <div style={{ marginTop: 10 }}>
            <a
              href={searchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.primaryBtn}
            >
              🔍 Tìm trên Google ↗
            </a>
          </div>
        </div>

        <div className={styles.cardBox}>
          <div style={{ fontWeight: 700, fontSize: 12.5, marginBottom: 8 }}>
            Lối tắt hệ sinh thái Google
          </div>
          <div className={styles.chipRow}>
            {[
              { label: "🌐 Google Dịch", url: "https://translate.google.com/" },
              { label: "📁 Google Drive", url: "https://drive.google.com/" },
              { label: "✉️ Gmail", url: "https://mail.google.com/" },
              { label: "🎓 Google Scholar", url: "https://scholar.google.com/" },
            ].map((item) => (
              <a
                key={item.label}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.chip}
              >
                {item.label} ↗
              </a>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ==================== 6. VÍ VIETQR CÁ NHÂN ====================
  if (builtinId === "vietqr") {
    const cleanAcc = qrAccount.replace(/\s+/g, "");
    const qrUrl = cleanAcc
      ? `https://img.vietqr.io/image/${qrBank}-${encodeURIComponent(
          cleanAcc
        )}-compact2.png?amount=${encodeURIComponent(
          qrAmount.replace(/[^0-9]/g, "")
        )}&addInfo=${encodeURIComponent(qrMemo)}&accountName=${encodeURIComponent(
          qrName
        )}`
      : "";

    return (
      <div className={styles.builtinWrap}>
        <div
          className={styles.cardBox}
          style={{ borderColor: "rgba(56, 189, 248, 0.45)", fontSize: 11.5, color: "#bae6fd" }}
        >
          🔒 Thông tin tài khoản nhận tiền chỉ lưu cục bộ trên trình duyệt của bạn để tạo mã VietQR nhanh—không đăng nhập và không liên kết mật khẩu ngân hàng.
        </div>

        <div className={styles.cardBox} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <label style={{ fontSize: 11.5 }}>
            Ngân hàng
            <select
              className={styles.inputField}
              value={qrBank}
              onChange={(e) => setQrBank(e.target.value)}
            >
              {VIETQR_BANKS.map((b) => (
                <option key={b.code} value={b.code}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
          <label style={{ fontSize: 11.5 }}>
            Số tài khoản
            <input
              className={styles.inputField}
              placeholder="VD: 0123456789"
              value={qrAccount}
              onChange={(e) => setQrAccount(e.target.value)}
            />
          </label>
          <label style={{ fontSize: 11.5 }}>
            Tên chủ TK (không dấu)
            <input
              className={styles.inputField}
              placeholder="NGUYEN VAN A"
              value={qrName}
              onChange={(e) => setQrName(e.target.value)}
            />
          </label>
          <label style={{ fontSize: 11.5 }}>
            Số tiền (tuỳ chọn)
            <input
              className={styles.inputField}
              placeholder="VD: 50000"
              value={qrAmount}
              onChange={(e) => setQrAmount(e.target.value)}
            />
          </label>
          <label style={{ fontSize: 11.5, gridColumn: "1 / -1" }}>
            Nội dung chuyển khoản
            <input
              className={styles.inputField}
              value={qrMemo}
              onChange={(e) => setQrMemo(e.target.value)}
            />
          </label>
        </div>

        {qrUrl ? (
          <div className={styles.qrCard}>
            <div style={{ fontWeight: 800, fontSize: 13, color: "#0284c7" }}>
              Mã VietQR Nhận Chuyển Khoản
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrUrl} alt="VietQR Code" className={styles.qrImage} />
            <div style={{ fontSize: 12, color: "#475569" }}>
              {qrBank} · {cleanAcc}
            </div>
          </div>
        ) : (
          <div className={styles.cardBox} style={{ textAlign: "center", fontSize: 12, color: "#94a3b8" }}>
            Nhập <strong>Số tài khoản</strong> ở trên để hiển thị ngay mã VietQR quét 1 chạm.
          </div>
        )}
      </div>
    );
  }

  // ==================== 7. SCHOOLI BOARD ====================
  if (builtinId === "board") {
    return (
      <div className={styles.builtinWrap}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
          <div style={{ display: "flex", gap: 6 }}>
            {["#0f172a", "#2563eb", "#dc2626", "#16a34a"].map((c) => (
              <button
                key={c}
                onClick={() => setPenColor(c)}
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: "50%",
                  background: c,
                  border: penColor === c ? "2px solid #38bdf8" : "1px solid #cbd5e1",
                  cursor: "pointer",
                }}
                aria-label={`Chọn màu ${c}`}
              />
            ))}
          </div>
          <button className={styles.actionBtn} onClick={clearBoard}>
            Xóa bảng
          </button>
        </div>
        <canvas
          ref={canvasRef}
          width={640}
          height={520}
          className={styles.boardCanvas}
          onMouseDown={startDraw}
          onMouseMove={moveDraw}
          onMouseUp={endDraw}
          onMouseLeave={endDraw}
          onTouchStart={startDraw}
          onTouchMove={moveDraw}
          onTouchEnd={endDraw}
        />
        <div style={{ fontSize: 12, color: "#94a3b8" }}>
          Schooli Board v1 · Vẽ trực tiếp bằng chuột hoặc cảm ứng.
        </div>
      </div>
    );
  }

  // ==================== 8. SCHOOLI LAB ====================
  if (builtinId === "lab") {
    const currentAmp = voltage / resistance;
    const powerWatt = voltage * currentAmp;
    return (
      <div className={styles.builtinWrap}>
        <div className={styles.cardBox}>
          <div style={{ fontWeight: 800, marginBottom: 6 }}>
            🧪 Mô phỏng Vật lý: Định luật Ôm (I = U / R)
          </div>
          <div style={{ textAlign: "center", padding: "14px 0" }}>
            <div
              style={{
                width: 68,
                height: 68,
                margin: "0 auto 10px",
                borderRadius: "50%",
                background: `rgba(250, 204, 21, ${Math.min(1, 0.15 + currentAmp / 6)})`,
                boxShadow: `0 0 ${Math.min(50, currentAmp * 10)}px rgba(250, 204, 21, 0.85)`,
                display: "grid",
                placeItems: "center",
                fontSize: 28,
              }}
            >
              💡
            </div>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#38bdf8" }}>
              I = {currentAmp.toFixed(2)} A · P = {powerWatt.toFixed(1)} W
            </div>
          </div>
          <label style={{ display: "block", fontSize: 12, marginTop: 8 }}>
            Hiệu điện thế U = <strong>{voltage} V</strong>
            <input
              type="range"
              min={1}
              max={24}
              value={voltage}
              onChange={(e) => setVoltage(Number(e.target.value))}
              style={{ width: "100%" }}
            />
          </label>
          <label style={{ display: "block", fontSize: 12, marginTop: 10 }}>
            Điện trở R = <strong>{resistance} Ω</strong>
            <input
              type="range"
              min={1}
              max={30}
              value={resistance}
              onChange={(e) => setResistance(Number(e.target.value))}
              style={{ width: "100%" }}
            />
          </label>
        </div>
      </div>
    );
  }

  // ==================== 9. D10 CORE + CRM ====================
  if (builtinId === "core") {
    return (
      <div className={styles.builtinWrap}>
        <div className={styles.cardBox}>
          <div style={{ fontWeight: 800, marginBottom: 4 }}>
            🏛️ D10 Academic Core + CRM ({ROLE_META[role].label})
          </div>
          <div style={{ fontSize: 12, color: "#94a3b8" }}>
            Dữ liệu minh họa kiến trúc 1 tài khoản – 1 hệ thống dữ liệu.
          </div>
        </div>
        <div className={styles.moduleGrid}>
          <div className={styles.cardBox}>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>Lịch học tuần</div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>42 Lớp</div>
          </div>
          <div className={styles.cardBox}>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>Chuyên cần</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#34d399" }}>94.5%</div>
          </div>
          <div className={styles.cardBox}>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>Giáo viên</div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>24 GV</div>
          </div>
          <div className={styles.cardBox}>
            <div style={{ fontSize: 11, color: "#94a3b8" }}>Chất lượng TB</div>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#38bdf8" }}>8.6 / 10</div>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 10. NOTES ====================
  if (builtinId === "notes") {
    return (
      <div className={styles.builtinWrap}>
        <div style={{ fontSize: 12, color: "#94a3b8" }}>
          Tự động lưu cục bộ trên trình duyệt — dùng được cả khi mất mạng.
        </div>
        <textarea
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          rows={14}
          className={styles.inputField}
          style={{ lineHeight: 1.55, resize: "vertical" }}
        />
      </div>
    );
  }

  // ==================== 11. PHARMA CALC ====================
  if (builtinId === "pharma-calc") {
    const age = parseFloat(pAge) || 0;
    const wt = parseFloat(pWeight) || 0;
    const ht = (parseFloat(pHeight) || 0) / 100;
    const scr = parseFloat(pScr) || 0;
    const pedMgKg = parseFloat(pedDosePerKg) || 0;
    const bmi = ht > 0 ? wt / (ht * ht) : 0;
    const crclRaw = scr > 0 ? ((140 - age) * wt) / (72 * scr) : 0;
    const crcl = pSex === "F" ? crclRaw * 0.85 : crclRaw;
    const pedTotal = wt * pedMgKg;

    return (
      <div className={styles.builtinWrap}>
        <div
          className={styles.cardBox}
          style={{ borderColor: "rgba(250, 204, 21, 0.45)", fontSize: 11.5, color: "#fde68a" }}
        >
          ⚠️ Công cụ tính toán ẩn danh chỉ dùng tham khảo hỗ trợ chuyên môn, không lưu thông tin bệnh nhân và không thay thế chỉ định y khoa.
        </div>
        <div className={styles.cardBox} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          <label style={{ fontSize: 11.5 }}>
            Tuổi
            <input className={styles.inputField} value={pAge} onChange={(e) => setPAge(e.target.value)} />
          </label>
          <label style={{ fontSize: 11.5 }}>
            Cân nặng (kg)
            <input className={styles.inputField} value={pWeight} onChange={(e) => setPWeight(e.target.value)} />
          </label>
          <label style={{ fontSize: 11.5 }}>
            Chiều cao (cm)
            <input className={styles.inputField} value={pHeight} onChange={(e) => setPHeight(e.target.value)} />
          </label>
          <label style={{ fontSize: 11.5 }}>
            Creatinine (mg/dL)
            <input className={styles.inputField} value={pScr} onChange={(e) => setPScr(e.target.value)} />
          </label>
          <label style={{ fontSize: 11.5 }}>
            Giới tính
            <select
              className={styles.inputField}
              value={pSex}
              onChange={(e) => setPSex(e.target.value as "M" | "F")}
            >
              <option value="M">Nam</option>
              <option value="F">Nữ (× 0.85)</option>
            </select>
          </label>
          <label style={{ fontSize: 11.5 }}>
            Liều tham khảo (mg/kg)
            <input className={styles.inputField} value={pedDosePerKg} onChange={(e) => setPedDosePerKg(e.target.value)} />
          </label>
        </div>
        <div className={styles.cardBox}>
          <div>BMI: <strong>{bmi.toFixed(1)} kg/m²</strong></div>
          <div style={{ marginTop: 6 }}>
            CrCl (Cockcroft-Gault): <strong style={{ color: "#34d399" }}>{crcl.toFixed(1)} mL/phút</strong>
          </div>
          <div style={{ marginTop: 6 }}>
            Tổng liều theo cân nặng: <strong style={{ color: "#38bdf8" }}>{pedTotal.toFixed(0)} mg</strong>
          </div>
        </div>
      </div>
    );
  }

  // ==================== 12. MED CARD ====================
  if (builtinId === "med-card") {
    return (
      <div className={styles.builtinWrap}>
        <div className={styles.cardBox} style={{ display: "flex", flexDirection: "column", gap: 8 }}>
          <label style={{ fontSize: 12 }}>
            Tên thuốc / Nhóm công dụng
            <input className={styles.inputField} value={medName} onChange={(e) => setMedName(e.target.value)} />
          </label>
          <div className={styles.chipRow}>
            {Object.keys(medSlots).map((slot) => (
              <button
                key={slot}
                className={`${styles.chip} ${medSlots[slot] ? styles.chipActive : ""}`}
                onClick={() =>
                  setMedSlots((prev) => ({ ...prev, [slot]: !prev[slot] }))
                }
              >
                {slot}
              </button>
            ))}
          </div>
          <label style={{ fontSize: 12 }}>
            Thời điểm uống
            <input className={styles.inputField} value={medMeal} onChange={(e) => setMedMeal(e.target.value)} />
          </label>
        </div>
        <div
          style={{
            background: "#fff",
            color: "#0f172a",
            borderRadius: 16,
            padding: 16,
            border: "2px solid #0ea5e9",
          }}
        >
          <div style={{ fontSize: 11, fontWeight: 800, color: "#0284c7", textTransform: "uppercase" }}>
            Phiếu Hướng Dẫn Uống Thuốc (Ẩn danh)
          </div>
          <div style={{ fontSize: 18, fontWeight: 800, margin: "6px 0" }}>{medName}</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 6, margin: "10px 0" }}>
            {Object.entries(medSlots).map(([slot, on]) => (
              <div
                key={slot}
                style={{
                  textAlign: "center",
                  padding: "8px 4px",
                  borderRadius: 10,
                  background: on ? "#dcfce7" : "#f1f5f9",
                  color: on ? "#166534" : "#94a3b8",
                  fontWeight: 800,
                  fontSize: 12,
                }}
              >
                {slot}
                <div>{on ? "✓" : "–"}</div>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#b45309" }}>
            Lưu ý: {medMeal}
          </div>
        </div>
      </div>
    );
  }

  // ==================== 13. SETTINGS ====================
  return (
    <div className={styles.builtinWrap}>
      <div className={styles.cardBox}>
        <div style={{ fontWeight: 800, marginBottom: 8 }}>
          📱 Dòng vỏ máy ảo (13 HP – 19 HP)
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
      </div>

      <div className={styles.cardBox}>
        <div style={{ fontWeight: 800, marginBottom: 8 }}>
          🎨 Màu vỏ Titanium &amp; Liquid Glass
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

      <div className={styles.cardBox}>
        <div style={{ fontWeight: 800, marginBottom: 8 }}>
          🧩 Hồ sơ mở rộng (Phổ thông &amp; Dược sĩ Pro)
        </div>
        <button
          className={styles.primaryBtn}
          onClick={() => setShowAddOnRoles((prev) => !prev)}
        >
          {showAddOnRoles ? "Đang bật (Bấm để ẩn khi họp Sếp)" : "Đang ẩn (Bấm để hiện)"}
        </button>
      </div>
    </div>
  );
}