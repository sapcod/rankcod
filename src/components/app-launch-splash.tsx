"use client";

import { useEffect, useState } from "react";

/**
 * Animated launch splash screen when opened as an installed Android/iOS app
 * (standalone / homescreen mode), once per session.
 */
export function AppLaunchSplash() {
  const [visible, setVisible] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);

    if (!isStandalone) return;
    if (window.sessionStorage.getItem("degepe_splash_shown")) return;

    window.sessionStorage.setItem("degepe_splash_shown", "1");
    setVisible(true);

    const fadeTimer = window.setTimeout(() => setFading(true), 850);
    const hideTimer = window.setTimeout(() => setVisible(false), 1200);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[var(--bg,#0b1221)] transition-opacity duration-350 ${
        fading ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <div className="flex flex-col items-center gap-5 animate-in fade-in zoom-in-95 duration-500">
        <div className="relative">
          <div className="absolute -inset-3 rounded-3xl bg-[var(--accent,#2563eb)] opacity-25 blur-xl animate-pulse" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icon-192.png"
            alt=""
            className="relative h-20 w-20 rounded-2xl shadow-2xl animate-bounce"
            style={{ animationDuration: "1.4s" }}
          />
        </div>

        <span className="relative inline-flex items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/degepe-logo-uploaded.png"
            alt="DEGEPE"
            className="h-9 w-auto object-contain opacity-0 select-none"
          />
          <span
            className="absolute inset-0 bg-[var(--accent,#2563eb)]"
            style={{
              WebkitMaskImage: "url(/degepe-logo-uploaded.png)",
              maskImage: "url(/degepe-logo-uploaded.png)",
              WebkitMaskSize: "contain",
              maskSize: "contain",
              WebkitMaskRepeat: "no-repeat",
              maskRepeat: "no-repeat",
              WebkitMaskPosition: "center",
              maskPosition: "center",
            }}
          />
        </span>

        <div className="h-1 w-28 overflow-hidden rounded-full bg-[var(--border,rgba(255,255,255,0.12))]">
          <div className="h-full w-full origin-left animate-pulse rounded-full bg-[var(--accent,#2563eb)]" />
        </div>
      </div>
    </div>
  );
}
