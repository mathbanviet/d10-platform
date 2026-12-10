"use client";

import React, { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface InstallCenterProps {
  showQrModal: boolean;
  onCloseQr: () => void;
}

const PUBLIC_APP_URL = "https://lms.d10hub.io.vn/schooli-os";
const ANDROID_APK_URL = "https://lms.d10hub.io.vn/downloads/schooli-os.apk";
const IOS_PROFILE_URL = "https://lms.d10hub.io.vn/api/ios-profile";

type QrTab = "android" | "ios-profile" | "ios-safari";

export default function InstallCenter({
  showQrModal,
  onCloseQr,
}: InstallCenterProps) {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [isInAppBrowser, setIsInAppBrowser] = useState<boolean>(false);
  const [isIosBrowser, setIsIosBrowser] = useState<boolean>(false);
  const [isAndroidBrowser, setIsAndroidBrowser] = useState<boolean>(false);
  const [dismissBanner, setDismissBanner] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [qrTab, setQrTab] = useState<QrTab>("android");

  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. Đăng ký Service Worker cho chế độ PWA
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Bỏ qua nếu môi trường không hỗ trợ
      });
    }

    // 2. Kiểm tra đã mở dưới dạng ứng dụng cài đặt chưa
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean(
        (window.navigator as Navigator & { standalone?: boolean }).standalone
      );
    setIsInstalled(standalone);

    // 3. Nhận diện trình duyệt trong Zalo/Facebook và hệ điều hành di động
    const ua = window.navigator.userAgent;
    const inApp = /Zalo|FBAN|FBAV|Instagram|Line/i.test(ua);
    const androidMobile = /Android/i.test(ua);
    const iosMobile =
      /Mobile/i.test(ua) && /AppleWebKit/i.test(ua) && !androidMobile;

    setIsInAppBrowser(inApp);
    setIsAndroidBrowser(androidMobile);
    setIsIosBrowser(iosMobile);

    // 4. Bắt sự kiện cài đặt 1 chạm trên Chrome / Edge
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  const activeTargetUrl =
    qrTab === "android"
      ? ANDROID_APK_URL
      : qrTab === "ios-profile"
        ? IOS_PROFILE_URL
        : PUBLIC_APP_URL;

  const activeDisplayPath =
    qrTab === "android"
      ? "lms.d10hub.io.vn/downloads/schooli-os.apk"
      : qrTab === "ios-profile"
        ? "lms.d10hub.io.vn/api/ios-profile"
        : "lms.d10hub.io.vn/schooli-os";

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(activeTargetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Bỏ qua nếu trình duyệt chặn clipboard
    }
  };

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&margin=12&data=${encodeURIComponent(
    activeTargetUrl
  )}`;

  const showSmartBanner =
    !isInstalled &&
    !dismissBanner &&
    (Boolean(deferredPrompt) ||
      isInAppBrowser ||
      isIosBrowser ||
      isAndroidBrowser);

  return (
    <>
      {/* THANH CÀI ĐẶT THÔNG MINH */}
      {showSmartBanner && (
        <div
          style={{
            position: "fixed",
            left: 12,
            right: 12,
            bottom: 14,
            zIndex: 10050,
            maxWidth: 480,
            margin: "0 auto",
            padding: "12px 14px",
            borderRadius: 18,
            background: "rgba(15, 23, 42, 0.96)",
            border: "1px solid rgba(56, 189, 248, 0.55)",
            boxShadow: "0 16px 40px rgba(0, 0, 0, 0.55)",
            color: "#f8fafc",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
          }}
        >
          <div style={{ fontSize: 12.5, lineHeight: 1.45 }}>
            {isInAppBrowser ? (
              <>
                <strong>📲 Để cài Schooli OS:</strong> Bấm dấu{" "}
                <strong>⋯</strong> góc trên → chọn{" "}
                <strong>Mở bằng trình duyệt</strong> (Chrome / Safari).
              </>
            ) : isAndroidBrowser ? (
              <>
                <strong>📲 Tải App Schooli OS (Android)</strong>
                <div style={{ fontSize: 11.5, color: "#94a3b8" }}>
                  Cài trực tiếp tệp .apk để mở tràn màn hình.
                </div>
              </>
            ) : deferredPrompt ? (
              <>
                <strong>📲 Cài Schooli OS vào máy</strong>
                <div style={{ fontSize: 11.5, color: "#94a3b8" }}>
                  Mở tràn viền 1 chạm, không cần vào trình duyệt.
                </div>
              </>
            ) : (
              <>
                <strong>📲 Cài Schooli OS trên iOS:</strong> Tải hồ sơ bên cạnh,
                hoặc bấm <strong>•••</strong> (<strong>Chia sẻ ↑</strong>) →{" "}
                <strong>Thêm vào MH chính</strong>.
              </>
            )}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              flexShrink: 0,
            }}
          >
            {isAndroidBrowser && !isInAppBrowser ? (
              <a
                href={ANDROID_APK_URL}
                download="schooli-os.apk"
                style={{
                  border: "none",
                  borderRadius: 10,
                  background: "linear-gradient(135deg, #16a34a, #0ea5e9)",
                  color: "#fff",
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 800,
                  textDecoration: "none",
                  whiteSpace: "nowrap",
                }}
              >
                ⬇️ Tải .APK
              </a>
            ) : isIosBrowser && !isInAppBrowser ? (
              <a
                href={IOS_PROFILE_URL}
                style={{
                  border: "none",
                  borderRadius: 10,
                  background: "linear-gradient(135deg, #2563eb, #0ea5e9)",
                  color: "#fff",
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 800,
                  textDecoration: "none",
                  whiteSpace: "nowrap",
                }}
              >
                ⬇️ Tải hồ sơ
              </a>
            ) : deferredPrompt && !isInAppBrowser ? (
              <button
                onClick={handleInstallClick}
                style={{
                  border: "none",
                  borderRadius: 10,
                  background: "linear-gradient(135deg, #2563eb, #0ea5e9)",
                  color: "#fff",
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                  whiteSpace: "nowrap",
                }}
              >
                ⬇️ Cài ngay
              </button>
            ) : null}
            <button
              onClick={() => setDismissBanner(true)}
              aria-label="Đóng"
              style={{
                border: "1px solid rgba(148, 163, 184, 0.35)",
                background: "transparent",
                color: "#cbd5e1",
                borderRadius: 8,
                padding: "6px 8px",
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* POPUP MÃ QR CHIA SẺ & TẢI APP */}
      {showQrModal && (
        <div
          onClick={onCloseQr}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 10060,
            background: "rgba(2, 6, 23, 0.78)",
            backdropFilter: "blur(10px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: 410,
              borderRadius: 24,
              background: "#0f172a",
              border: "1px solid rgba(148, 163, 184, 0.28)",
              padding: 20,
              color: "#f8fafc",
              textAlign: "center",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.6)",
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 800 }}>
              📲 Quét QR Cài Schooli OS
            </div>

            {/* Thanh chọn chế độ cài đặt */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: 5,
                marginTop: 12,
                padding: 4,
                borderRadius: 12,
                background: "rgba(30, 41, 59, 0.9)",
              }}
            >
              <button
                onClick={() => {
                  setQrTab("android");
                  setCopied(false);
                }}
                style={{
                  border: "none",
                  borderRadius: 9,
                  padding: "8px 6px",
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: "pointer",
                  background:
                    qrTab === "android"
                      ? "linear-gradient(135deg, #16a34a, #0ea5e9)"
                      : "transparent",
                  color: qrTab === "android" ? "#ffffff" : "#94a3b8",
                }}
              >
                🤖 Android
              </button>
              <button
                onClick={() => {
                  setQrTab("ios-profile");
                  setCopied(false);
                }}
                style={{
                  border: "none",
                  borderRadius: 9,
                  padding: "8px 6px",
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: "pointer",
                  background:
                    qrTab === "ios-profile"
                      ? "linear-gradient(135deg, #2563eb, #0ea5e9)"
                      : "transparent",
                  color: qrTab === "ios-profile" ? "#ffffff" : "#94a3b8",
                }}
              >
                📲 iOS (Cách 1)
              </button>
              <button
                onClick={() => {
                  setQrTab("ios-safari");
                  setCopied(false);
                }}
                style={{
                  border: "none",
                  borderRadius: 9,
                  padding: "8px 6px",
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: "pointer",
                  background:
                    qrTab === "ios-safari"
                      ? "linear-gradient(135deg, #6366f1, #0ea5e9)"
                      : "transparent",
                  color: qrTab === "ios-safari" ? "#ffffff" : "#94a3b8",
                }}
              >
                🌐 iOS (Cách 2)
              </button>
            </div>

            <div
              style={{
                background: "#ffffff",
                borderRadius: 18,
                padding: 12,
                margin: "14px auto",
                width: 240,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrImageUrl}
                alt="QR Code Schooli OS"
                style={{ width: "100%", height: "auto", display: "block" }}
              />
              <div
                style={{
                  color: "#0f172a",
                  fontSize: 10.5,
                  fontWeight: 800,
                  marginTop: 6,
                  wordBreak: "break-all",
                }}
              >
                {activeDisplayPath}
              </div>
            </div>

            <div
              style={{
                fontSize: 11.5,
                color: "#cbd5e1",
                textAlign: "left",
                background: "rgba(30, 41, 59, 0.7)",
                padding: "10px 12px",
                borderRadius: 12,
                lineHeight: 1.5,
                marginBottom: 14,
              }}
            >
              {qrTab === "android" ? (
                <>
                  • Quét bằng Camera Android → bấm <strong>Tải xuống</strong>{" "}
                  tệp <code>schooli-os.apk</code>.
                  <br />• Mở tệp vừa tải → chọn <strong>Cài đặt</strong> (bật{" "}
                  <em>Cho phép nguồn này</em> nếu máy hỏi).
                </>
              ) : qrTab === "ios-profile" ? (
                <>
                  • <strong>Cách 1 (Tải hồ sơ):</strong> Quét bằng Camera mở
                  trong <strong>Safari</strong> → bấm <strong>Cho phép</strong>.
                  <br />• Mở <strong>Cài đặt</strong> → chọn{" "}
                  <strong>Đã tải về hồ sơ</strong> → bấm{" "}
                  <strong>Cài đặt</strong> để gắn biểu tượng ra màn hình chính.
                </>
              ) : (
                <>
                  • <strong>Cách 2 (Qua Safari):</strong> Quét bằng Camera để mở
                  bằng <strong>Safari</strong>.
                  <br />• Bấm <strong>•••</strong> (hoặc{" "}
                  <strong>Chia sẻ ↑</strong>) ở cạnh dưới → chọn{" "}
                  <strong>Thêm vào MH chính</strong> → bấm <strong>Thêm</strong>
                  .
                </>
              )}
            </div>

            <div
              style={{
                display: "flex",
                gap: 8,
                justifyContent: "center",
                flexWrap: "wrap",
              }}
            >
              {qrTab === "android" && (
                <a
                  href={ANDROID_APK_URL}
                  download="schooli-os.apk"
                  style={{
                    borderRadius: 10,
                    background: "linear-gradient(135deg, #16a34a, #0ea5e9)",
                    color: "#fff",
                    padding: "8px 12px",
                    fontSize: 12,
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                >
                  ⬇️ Tải .APK
                </a>
              )}
              {qrTab === "ios-profile" && (
                <a
                  href={IOS_PROFILE_URL}
                  style={{
                    borderRadius: 10,
                    background: "linear-gradient(135deg, #2563eb, #0ea5e9)",
                    color: "#fff",
                    padding: "8px 12px",
                    fontSize: 12,
                    fontWeight: 700,
                    textDecoration: "none",
                  }}
                >
                  ⬇️ Tải hồ sơ
                </a>
              )}
              <a
                href={qrImageUrl}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  borderRadius: 10,
                  background: "linear-gradient(135deg, #0284c7, #38bdf8)",
                  color: "#fff",
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                  textDecoration: "none",
                }}
              >
                🖼️ Lưu ảnh QR
              </a>
              <button
                onClick={handleCopyLink}
                style={{
                  border: "1px solid rgba(148, 163, 184, 0.35)",
                  background: "rgba(30, 41, 59, 0.85)",
                  color: "#f8fafc",
                  borderRadius: 10,
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {copied ? "✓ Đã chép" : "🔗 Chép link"}
              </button>
              <button
                onClick={onCloseQr}
                style={{
                  border: "1px solid rgba(148, 163, 184, 0.3)",
                  background: "transparent",
                  color: "#cbd5e1",
                  borderRadius: 10,
                  padding: "8px 12px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}