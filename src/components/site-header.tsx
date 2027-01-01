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
  Users,
  Swords,
  Handshake,
  Briefcase,
  Building2,
  Sparkles,
  ShoppingBag,
  Images,
  MessageSquareHeart,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { AppDownloadButtons } from "@/components/app-download-buttons";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { SearchModal } from "@/components/search-modal";
import { useLocalAuth } from "@/lib/client-auth";
import { usePlatformStore } from "@/lib/platform-store";
import { useAuthModal } from "@/components/auth-modal";
import { ROLE_META } from "@/services/ecosystem";
import { normalizeUsername } from "@/services/username";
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
  { label: "Website", slug: "website", icon: null },
];

const NAV_ITEMS = [
  {
    label: "Creators",
    subtitle: "Discover verified profiles",
    icon: Users,
    href: "/creators",
    match: (p: string) => p.startsWith("/creators") || p.startsWith("/creator/"),
  },
  {
    label: "Battles",
    subtitle: "Live 1v1 & tournaments",
    icon: Swords,
    href: "/battles",
    match: (p: string) => p.startsWith("/battles"),
  },
  {
    label: "Collaboration",
    subtitle: "Collabs, UGC & deals",
    icon: Handshake,
    href: "/collaborations",
    match: (p: string) => p.startsWith("/collaborations"),
  },
  {
    label: "Business",
    subtitle: "Brand deals & paid ads",
    icon: Briefcase,
    href: "/brands",
    match: (p: string) =>
      p.startsWith("/brands") ||
      p.startsWith("/advertise") ||
      p.startsWith("/business") ||
      p.startsWith("/brand"),
  },
  {
    label: "Agencies",
    subtitle: "Rosters & commissions",
    icon: Building2,
    href: "/agencies",
    match: (p: string) => p.startsWith("/agencies"),
  },
  {
    label: "Gallery",
    subtitle: "Visual showcase wall",
    icon: Images,
    href: "/gallery",
    match: (p: string) => p.startsWith("/gallery"),
  },
  {
    label: "Community",
    subtitle: "Creator discussions",
    icon: MessageSquareHeart,
    href: "/community",
    match: (p: string) => p.startsWith("/community"),
  },
  {
    label: "Store",
    subtitle: "Digital products & courses",
    icon: ShoppingBag,
    href: "/sell",
    match: (p: string) => p.startsWith("/sell") || p.startsWith("/studio"),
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

  // Escape-to-close + lock background scroll while mobile drawer is open
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onEsc);
    };
  }, [mobileMenuOpen]);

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
    pathname.startsWith("/promote") ||
    pathname.startsWith("/sell");

  function handleLogout() {
    logout();
    setMobileMenuOpen(false);
    if (typeof window !== "undefined") {
      window.location.assign("/");
    } else {
      router.push("/");
    }
  }

  function renderUserAvatar(sizePx: number) {
    if (!user) return null;
    const accountSlug = user.email
      ? `acct-${normalizeUsername(user.email.replace("@", "-"))}`
      : "";
    const fallbackSlug =
      user.role === "ADMIN" || user.role === "SUPER_ADMIN"
        ? "admin-profile"
        : user.role === "CREATOR"
          ? "creator-demo"
          : "user-profile";
    const media =
      (accountSlug ? platform.creatorMedia[accountSlug] : undefined) ??
      platform.creatorMedia[fallbackSlug];
    return (
      <CreatorAvatar
        name={user.displayName}
        src={media?.src}
        imageType={media?.imageType ?? "INITIALS"}
        cropZoom={media?.cropZoom}
        cropX={media?.cropX}
        cropY={media?.cropY}
        rotation={media?.rotation}
        sizePx={sizePx}
        roundedClass="rounded-full"
      />
    );
  }

  return (
    <>
      <header className="relative z-50 w-full bg-[var(--bg)] border-b border-[var(--border)]/60">
        {/* Top Tier — Centered Bold Menu with Responsive Mobile Drawer */}
        <div className="mx-auto flex h-[62px] md:h-[74px] w-full max-w-[1200px] items-center justify-between gap-2 px-3.5 sm:px-6 md:grid md:grid-cols-[auto_1fr_auto] md:gap-4">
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
                  aria-label={item.label}
                  title={item.label}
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
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] shadow-2xs hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>
            <ThemeToggle />

            {user ? (
              <div className="flex items-center gap-1.5">
                <Link
                  href={ROLE_META[user.role]?.dashboardHref ?? "/dashboard"}
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] p-0.5 sm:pl-1.5 sm:pr-3.5 sm:py-1 text-xs font-bold text-[var(--fg)] shadow-2xs hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap"
                >
                  {renderUserAvatar(30)}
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

            {/* Animated Morphing Hamburger ↔ X Button (Mobile) */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-nav-drawer"
              className={cn(
                "relative inline-flex md:hidden h-9 w-9 items-center justify-center rounded-xl border transition-all duration-300 active:scale-90 cursor-pointer",
                mobileMenuOpen
                  ? "border-[var(--accent)]/50 bg-[var(--accent-soft)] text-[var(--accent)] shadow-xs"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] shadow-2xs hover:bg-[var(--surface-muted)]"
              )}
            >
              <span className="sr-only">{mobileMenuOpen ? "Close menu" : "Open menu"}</span>
              <span className="relative h-4 w-[18px]">
                <span
                  className={cn(
                    "absolute left-0 block h-[2px] w-full rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                    mobileMenuOpen ? "top-[7px] rotate-45" : "top-[1px] rotate-0"
                  )}
                />
                <span
                  className={cn(
                    "absolute left-0 top-[7px] block h-[2px] rounded-full bg-current transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                    mobileMenuOpen ? "w-0 opacity-0 translate-x-2" : "w-[75%] opacity-100"
                  )}
                />
                <span
                  className={cn(
                    "absolute left-0 block h-[2px] w-full rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                    mobileMenuOpen ? "top-[7px] -rotate-45" : "top-[13px] rotate-0"
                  )}
                />
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Frosted Backdrop Overlay */}
        <div
          aria-hidden="true"
          onClick={() => setMobileMenuOpen(false)}
          className={cn(
            "fixed inset-x-0 top-[62px] bottom-0 z-40 md:hidden bg-[#0B1221]/45 dark:bg-black/65 backdrop-blur-[4px] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
          )}
        />

        {/* Redesigned Mobile Navigation Drawer — App-style Profile + 2-Col Grid + Clean Actions */}
        <div
          id="mobile-nav-drawer"
          aria-hidden={!mobileMenuOpen}
          className={cn(
            "fixed inset-x-0 top-[62px] z-50 md:hidden origin-top max-h-[calc(100dvh-62px)] overflow-y-auto overscroll-contain rounded-b-[28px] border-b border-[var(--border)] bg-[var(--surface)]/97 backdrop-blur-2xl shadow-[0_28px_64px_-16px_rgba(11,18,33,0.3)] dark:shadow-[0_28px_64px_-16px_rgba(0,0,0,0.72)] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
            mobileMenuOpen
              ? "opacity-100 translate-y-0 scale-y-100 pointer-events-auto"
              : "opacity-0 -translate-y-4 scale-y-[0.96] pointer-events-none"
          )}
        >
          <div className="mx-auto w-full max-w-[1200px] px-4 pt-3.5 pb-5 space-y-4">
            {/* Compact User Profile Card inside drawer when signed in */}
            {user && (
              <Link
                href={ROLE_META[user.role]?.dashboardHref ?? "/dashboard"}
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 rounded-2xl border border-[var(--accent)]/20 bg-gradient-to-r from-[var(--accent-soft)] via-[var(--surface)] to-[var(--surface)] p-3 transition-all active:scale-[0.99]"
              >
                <span className="shrink-0 ring-2 ring-[var(--surface)] rounded-full shadow-xs">
                  {renderUserAvatar(42)}
                </span>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[14.5px] font-extrabold text-[var(--fg)]">
                    {user.displayName}
                  </span>
                  <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-bold" style={{ color: "var(--accent)" }}>
                    {ROLE_META[user.role]?.shortLabel ?? "My Panel"}
                    <span className="text-[var(--fg-muted)] font-medium">· Open Dashboard</span>
                  </span>
                </span>
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-xs"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <ChevronRight className="h-4 w-4" />
                </span>
              </Link>
            )}

            {/* Explore & Grow 2-Column Compact Grid */}
            <nav aria-label="Mobile Navigation" className="grid grid-cols-2 gap-2">
              {NAV_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    tabIndex={mobileMenuOpen ? 0 : -1}
                    onClick={() => setMobileMenuOpen(false)}
                    style={{
                      transitionDelay: mobileMenuOpen ? `${idx * 25}ms` : "0ms",
                    }}
                    className={cn(
                      "group flex items-center gap-2.5 rounded-2xl border p-2.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.97] motion-reduce:transition-none",
                      mobileMenuOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2",
                      active
                        ? "border-[var(--accent)]/35 bg-[var(--accent-soft)] text-[var(--accent)] shadow-2xs"
                        : "border-[var(--border)]/80 bg-[var(--bg)]/55 text-[var(--fg)] hover:bg-[var(--surface-muted)]"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105",
                        active
                          ? "text-white shadow-xs"
                          : "bg-[var(--surface)] text-[var(--fg-muted)] border border-[var(--border)]/70 group-hover:text-[var(--fg)]"
                      )}
                      style={active ? { backgroundColor: "var(--accent)" } : undefined}
                    >
                      <Icon className="h-[17px] w-[17px]" />
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="block truncate text-[13px] font-bold">{item.label}</span>
                      <span
                        className={cn(
                          "block truncate text-[10px] font-medium mt-0.5",
                          active ? "text-[var(--accent)]/80" : "text-[var(--fg-muted)]"
                        )}
                      >
                        {item.subtitle}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </nav>

            {/* Primary Actions Footer */}
            <div
              style={{
                transitionDelay: mobileMenuOpen ? `${NAV_ITEMS.length * 25 + 20}ms` : "0ms",
              }}
              className={cn(
                "pt-3 border-t border-[var(--border)]/80 flex flex-col gap-2.5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                mobileMenuOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-3"
              )}
            >
              <Link
                href="/promote"
                tabIndex={mobileMenuOpen ? 0 : -1}
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold text-white shadow-[0_8px_20px_-8px_var(--accent)] transition-all active:scale-[0.985] hover:opacity-95"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Sparkles className="h-4 w-4" />
                <span>Promote Your Profile</span>
              </Link>
              <AppDownloadButtons variant="drawer" onAction={() => setMobileMenuOpen(false)} />
              {user ? (
                <button
                  type="button"
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  onClick={handleLogout}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-rose-500/25 bg-rose-500/8 px-4 text-[13px] font-bold text-rose-600 dark:text-rose-400 transition-all active:scale-[0.985] cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
              ) : (
                <button
                  type="button"
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openAuthModal("login");
                  }}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-4 text-[13px] font-bold text-[var(--fg)] transition-all hover:bg-[var(--surface-muted)] active:scale-[0.985] cursor-pointer"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Login / Sign Up</span>
                </button>
              )}
            </div>
          </div>
        </div>

      </header>

      {/* Second Tier: Sticky Full-Width Scrollable Category Strip (stays fixed on scroll) */}
      {showCategoryStrip && (
        <div className="sticky top-0 z-40 w-full border-b border-[var(--border)]/70 bg-[var(--bg)]/92 backdrop-blur-lg">
          <div className="mx-auto w-full max-w-[1200px] px-3.5 py-2 sm:px-6">
            <div className="relative flex items-center gap-1 rounded-2xl border border-[var(--border)]/90 bg-[var(--surface)]/80 p-1 shadow-2xs">
              <div className="flex flex-1 items-center gap-1 overflow-x-auto no-scrollbar pr-6 sm:pr-0">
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
                        "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-[12px] font-bold transition-all whitespace-nowrap active:scale-95",
                        active
                          ? "text-white shadow-xs"
                          : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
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
              {/* Subtle scroll fade cue on mobile right edge */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-1 top-1 bottom-1 w-10 rounded-r-xl bg-gradient-to-l from-[var(--surface)] via-[var(--surface)]/80 to-transparent sm:hidden"
              />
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
