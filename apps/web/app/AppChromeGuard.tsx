"use client";

import React, { useEffect, useState } from "react";

interface AppChromeGuardProps {
  children: React.ReactNode;
}

function detectEmbedMode(): boolean {
  if (typeof window === "undefined") return false;

  // 1. Kiểm tra tham số ?embed=1 trên URL
  const params = new URLSearchParams(window.location.search);
  if (params.get("embed") === "1") return true;

  // 2. Tự phát hiện trang đang chạy bên trong iframe của Schooli OS
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export default function AppChromeGuard({ children }: AppChromeGuardProps) {
  const [isEmbedded, setIsEmbedded] = useState<boolean>(false);

  useEffect(() => {
    const embedded = detectEmbedMode();
    setIsEmbedded(embedded);

    if (embedded) {
      document.documentElement.setAttribute("data-schooli-embed", "true");
    }
  }, []);

  if (isEmbedded) return null;

  return <>{children}</>;
}