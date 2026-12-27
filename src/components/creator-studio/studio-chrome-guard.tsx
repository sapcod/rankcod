"use client";

import { usePathname } from "next/navigation";

export function isStudioStandaloneRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  // Hide public marketing Header, Footer, MobileBottomNav & popups on:
  // 1) Public creator bio pages (/bio/*)
  // 2) Dedicated Admin workspace (/admin and /admin/*)
  return (
    pathname.startsWith("/bio/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  );
}

/**
 * Hides Degepe's global public marketing header/footer/bottom-nav on /bio/* and /admin/*
 * so both have clean, purpose-built chrome.
 */
export function HideOnStudioChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isStudioStandaloneRoute(pathname)) return null;
  return <>{children}</>;
}
