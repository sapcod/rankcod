"use client";

import { usePathname } from "next/navigation";

export function isStudioStandaloneRoute(pathname: string | null): boolean {
  if (!pathname) return false;
  // Only public creator bio pages (/bio/*) hide global site chrome.
  // /studio, /dashboard, /admin, /admin/studio, and /me/purchases live inside the primary Degepe shell.
  return pathname.startsWith("/bio/");
}

/**
 * Hides Degepe's global marketing header/footer/bottom-nav ONLY on public /bio/* storefronts
 * so creators' shared bio links stay distraction-free for visitors.
 */
export function HideOnStudioChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isStudioStandaloneRoute(pathname)) return null;
  return <>{children}</>;
}
