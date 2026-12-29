"use client";

import { usePathname } from "next/navigation";

export function isStudioStandaloneRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  // Hide public marketing Header, Footer, MobileBottomNav & popups on:
  // 1) Public creator bio pages (/bio/*)
  // 2) All dedicated back-panel workspaces (/admin, /dashboard, /brand, /agency, /advertiser, /staff)
  // Home page (/) and every other public frontend page remain 100% untouched.
  return (
    pathname.startsWith("/bio/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/dashboard" ||
    pathname.startsWith("/dashboard/") ||
    pathname === "/brand" ||
    pathname.startsWith("/brand/") ||
    pathname === "/agency" ||
    pathname.startsWith("/agency/") ||
    pathname === "/advertiser" ||
    pathname.startsWith("/advertiser/") ||
    pathname === "/staff" ||
    pathname.startsWith("/staff/")
  );
}

/**
 * Hides Degepe's global public marketing header/footer/bottom-nav on /bio/* and all back panels
 * so each workspace renders the crisp mockup sidebar + top search bar chrome.
 */
export function HideOnStudioChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isStudioStandaloneRoute(pathname)) return null;
  return <>{children}</>;
}
