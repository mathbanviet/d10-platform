"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

interface AppChromeGuardProps {
  children: React.ReactNode;
}

function detectEmbedOrPwa(): boolean {
  if (typeof window === "undefined") return false;

  // 1. Kiểm tra tham số ?embed=1 trên URL
  const params = new URLSearchParams(window.location.search);
  if (params.get("embed") === "1") return true;

  // 2. Tự phát hiện khi mở từ biểu tượng ứng dụng PWA đã cài ra màn hình chính
  const isStandaloneDisplay = window.matchMedia(
    "(display-mode: standalone)"
  ).matches;
  const isNavigatorStandalone =
    "standalone" in window.navigator &&
    Boolean(
      (window.navigator as Navigator & { standalone?: boolean }).standalone
    );
  if (isStandaloneDisplay || isNavigatorStandalone) return true;

  // 3. Tự phát hiện trang đang chạy bên trong iframe của Schooli OS
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export default function AppChromeGuard({ children }: AppChromeGuardProps) {
  const pathname = usePathname();
  const [hideChrome, setHideChrome] = useState<boolean>(false);

  // WordDocs 365 (/worddocs) và phòng học trực tuyến (/live-class) &
  // huy-Photosop (/design-studio) luôn tràn toàn màn hình (ẩn Header & Footer web)
  const isImmersiveRoute =
    (pathname?.startsWith("/worddocs") ?? false) ||
    (pathname?.startsWith("/excelsheets") ?? false) ||
    (pathname?.startsWith("/live-class") ?? false) ||
    (pathname?.startsWith("/design-studio") ?? false);

  useEffect(() => {
    const shouldHide = detectEmbedOrPwa();
    setHideChrome(shouldHide);

    if (shouldHide) {
      document.documentElement.setAttribute("data-schooli-embed", "true");
    }
  }, []);

  if (hideChrome || isImmersiveRoute) return null;

  return <>{children}</>;
}