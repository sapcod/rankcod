"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  ChevronRight,
  Layers,
  LogIn,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { SearchModal } from "@/components/search-modal";
import { useLocalAuth } from "@/lib/client-auth";
import { usePlatformStore } from "@/lib/platform-store";
import { useAuthModal } from "@/components/auth-modal";
import { ROLE_META } from "@/services/ecosystem";
import { cn } from "@/lib/utils";

const QUICK_CATEGORIES = [
  { label: "All", slug: "", icon: null },
  { label: "YouTube", slug: "youtube", icon: null },
  { label: "Instagram", slug: "instagram", icon: null },
  { label: "Facebook", slug: "facebook", icon: null },
  { label: "TikTok", slug: "tiktok", icon: null },
  { label: "X", slug: "x-twitter", icon: null },
  { label: "WhatsApp", slug: "whatsapp", icon: null },
  { label: "LinkedIn", slug: "linkedin", icon: null },
  { label: "Telegram", slug: "telegram", icon: null },
  { label: "Snapchat", slug: "snapchat", icon: null },
  { label: "Reddit", slug: "reddit", icon: null },
  { label: "Pinterest", slug: "pinterest", icon: null },
  { label: "Discord", slug: "discord", icon: null },
  { label: "Threads", slug: "threads", icon: null },
  { label: "Twitch", slug: "twitch", icon: null },
  { label: "Spotify", slug: "spotify", icon: null },
];

const NAV_ITEMS = [
  { label: "Home", href: "/", match: (p: string) => p === "/" },
  {
    label: "Creators",
    href: "/creators",
    match: (p: string) => p.startsWith("/creators") || p.startsWith("/creator/"),
  },
  {
    label: "Battles",
    href: "/battles",
    match: (p: string) => p.startsWith("/battles"),
  },
  {
    label: "Collaboration",
    href: "/collaborations",
    match: (p: string) => p.startsWith("/collaborations"),
  },
  {
    label: "Brands",
    href: "/brands",
    match: (p: string) => p.startsWith("/brands"),
  },
  {
    label: "Agencies",
    href: "/agencies",
    match: (p: string) => p.startsWith("/agencies"),
  },
  {
    label: "Advertise",
    href: "/advertise",
    match: (p: string) => p.startsWith("/advertise"),
  },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useLocalAuth();
  const { platform } = usePlatformStore();
  const { openAuthModal } = useAuthModal();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  // Global Cmd/Ctrl + K shortcut for live search popup
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const showCategoryStrip =
    pathname === "/" ||
    pathname.startsWith("/leaderboard") ||
    pathname.startsWith("/categories") ||
    pathname.startsWith("/creators") ||
    pathname.startsWith("/battles") ||
    pathname.startsWith("/brands") ||
    pathname.startsWith("/agencies") ||
    pathname.startsWith("/advertise") ||
    pathname.startsWith("/collaborations") ||
    pathname.startsWith("/promote");

  function handleLogout() {
    logout();
    setMobileMenuOpen(false);
    if (typeof window !== "undefined") {
      window.location.assign("/");
    } else {
      router.push("/");
    }
  }

  return (
    <>
      <header className="w-full bg-[var(--bg)] border-b border-[var(--border)]/60">
        {/* Top Tier — Centered Bold Menu with Responsive Mobile Drawer */}
        <div className="mx-auto flex h-[74px] w-full max-w-[1200px] items-center justify-between gap-2 px-4 sm:px-6 md:grid md:grid-cols-[auto_1fr_auto] md:gap-4">
          {/* Left: Brand Logo */}
          <div className="flex items-center min-w-0">
            <BrandLogo />
          </div>

          {/* Center: Bold Navigation Links (Desktop) */}
          <nav
            className="hidden md:flex items-center justify-center gap-1 lg:gap-2"
            aria-label="Primary Navigation"
          >
            {NAV_ITEMS.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center rounded-xl px-2.5 lg:px-3 py-2 text-[14px] font-bold transition-colors whitespace-nowrap",
                    active
                      ? "bg-[var(--surface-muted)] text-[var(--fg)]"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-muted)]"
                  )}
                >
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Search Popup, Theme, Auth Chip, Promote, Mobile Toggle */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open live search"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
            <ThemeToggle />

            {user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  href={ROLE_META[user.role]?.dashboardHref ?? "/dashboard"}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] p-1 sm:pl-1.5 sm:pr-3.5 sm:py-1 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap"
                >
                  {(() => {
                    const mediaSlug =
                      user.role === "ADMIN" || user.role === "SUPER_ADMIN"
                        ? "admin-profile"
                        : user.role === "CREATOR"
                          ? "creator-demo"
                          : "user-profile";
                    const media = platform.creatorMedia[mediaSlug];
                    return (
                      <CreatorAvatar
                        name={user.displayName}
                        src={media?.src}
                        imageType={media?.imageType ?? "INITIALS"}
                        cropZoom={media?.cropZoom}
                        cropX={media?.cropX}
                        cropY={media?.cropY}
                        rotation={media?.rotation}
                        sizePx={28}
                        roundedClass="rounded-full"
                      />
                    );
                  })()}
                  <span className="hidden lg:flex flex-col leading-tight text-left">
                    <span className="truncate max-w-[100px] font-bold text-[var(--fg)]">
                      {user.displayName}
                    </span>
                    <span
                      className="text-[10px] font-bold"
                      style={{ color: "var(--accent)" }}
                    >
                      {ROLE_META[user.role]?.shortLabel ?? "My Panel"}
                    </span>
                  </span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Logout"
                  className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-rose-500 transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuthModal("login")}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs sm:text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Login</span>
              </button>
            )}

            <Link
              href="/promote"
              className="hidden sm:inline-flex rounded-xl px-4 py-2 text-xs sm:text-sm font-bold text-white hover:opacity-90 transition-opacity whitespace-nowrap"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Promote
            </Link>

            {/* Mobile Hamburger Menu Button */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Friendly Slide-Down Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[var(--border)] bg-[var(--surface)]">
            <div className="mx-auto w-full max-w-[1200px] px-4 py-3 space-y-1.5">
              {NAV_ITEMS.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-sm font-bold transition-colors",
                      active
                        ? "text-white"
                        : "text-[var(--fg)] hover:bg-[var(--surface-muted)]"
                    )}
                    style={
                      active ? { backgroundColor: "var(--accent)" } : undefined
                    }
                  >
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="pt-2 mt-2 border-t border-[var(--border)] flex flex-col gap-2">
                <Link
                  href="/promote"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-bold text-white"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  Promote Your Profile
                </Link>
                {user ? (
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm font-bold text-rose-500 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    <span>Logout</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      openAuthModal("login");
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2.5 text-sm font-bold text-[var(--fg)] cursor-pointer"
                  >
                    <LogIn className="h-4 w-4" />
                    <span>Login / Sign Up</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

      </header>

      {/* Second Tier: Sticky Full-Width Scrollable Category Strip (stays fixed on scroll) */}
      {showCategoryStrip && (
        <div className="sticky top-0 z-40 w-full border-b border-[var(--border)]/70 bg-[var(--bg)]/90 backdrop-blur-md">
          <div className="mx-auto w-full max-w-[1200px] px-4 py-2 sm:px-6">
            <div className="flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]/85 p-1">
              <div className="flex flex-1 items-center gap-1 overflow-x-auto no-scrollbar">
                {QUICK_CATEGORIES.map((cat) => {
                  const isAll = cat.slug === "";
                  const active = isAll
                    ? pathname === "/" || pathname === "/leaderboard"
                    : pathname === `/categories/${cat.slug}`;
                  return (
                    <Link
                      key={cat.label}
                      href={isAll ? "/" : `/categories/${cat.slug}`}
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11.5px] font-bold transition-colors whitespace-nowrap",
                        active
                          ? "text-white shadow-xs"
                          : "text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
                      )}
                      style={
                        active ? { backgroundColor: "var(--accent)" } : undefined
                      }
                    >
                      {!isAll && (
                        <PlatformIcon
                          platform={cat.label}
                          sizePx={15}
                          className="rounded-[4px]"
                        />
                      )}
                      <span>{cat.label}</span>
                    </Link>
                  );
                })}
              </div>
              <Link
                href="/categories"
                className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors"
              >
                <Layers
                  className="h-3.5 w-3.5"
                  style={{ color: "var(--accent)" }}
                />
                More
                <ChevronRight className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
              </Link>
            </div>
          </div>
        </div>
      )}

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
