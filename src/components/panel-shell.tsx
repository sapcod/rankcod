"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Briefcase,
  Building2,
  ChevronDown,
  Crown,
  ExternalLink,
  Globe,
  LogOut,
  Megaphone,
  Menu,
  MoreHorizontal,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { CreatorAvatar } from "@/components/creator-media";
import { ThemeToggle } from "@/components/theme-toggle";
import { useLocalAuth } from "@/lib/client-auth";
import { usePlatformStore } from "@/lib/platform-store";
import { normalizeUsername } from "@/services/username";
import { cn } from "@/lib/utils";

export interface PanelNavItem<T extends string = string> {
  id: T;
  label: string;
  icon: LucideIcon;
  badge?: number | string;
}

interface RoleSwitchOption {
  label: string;
  href: string;
  icon: LucideIcon;
  match: string[];
}

export const BACK_PANEL_ROLE_OPTIONS: RoleSwitchOption[] = [
  { label: "Super Admin", href: "/admin", icon: Crown, match: ["super admin", "super"] },
  { label: "Admin", href: "/admin", icon: Shield, match: ["admin"] },
  { label: "Staff", href: "/staff", icon: ShieldCheck, match: ["staff", "moderator"] },
  { label: "Creator", href: "/dashboard", icon: Sparkles, match: ["creator", "fan"] },
  { label: "Business", href: "/brand", icon: Briefcase, match: ["brand", "business", "advertiser"] },
  { label: "Agency", href: "/agency", icon: Building2, match: ["agency"] },
];

export function PanelRoleSwitcher({ currentRole }: { currentRole: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [open]);

  const lower = currentRole.toLowerCase();
  const matched =
    BACK_PANEL_ROLE_OPTIONS.find((opt) => opt.match.some((m) => lower.includes(m))) ??
    BACK_PANEL_ROLE_OPTIONS[3];
  const ActiveIcon = matched.icon;

  return (
    <div ref={ref} className="relative">
      <p className="mb-1 px-1 text-[10.5px] font-semibold text-slate-400 dark:text-[var(--fg-muted)]">
        Role
      </p>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--bg)] px-3 text-xs font-bold text-slate-900 dark:text-[var(--fg)] shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-[#143df5]/50 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2 truncate">
          <ActiveIcon className="h-4 w-4 shrink-0 text-[#4f46e5] dark:text-[#7da0ff]" />
          <span className="truncate">{currentRole}</span>
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-50 rounded-2xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-1.5 shadow-xl space-y-0.5">
          {BACK_PANEL_ROLE_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isCurrent = opt.label.toLowerCase() === matched.label.toLowerCase();
            return (
              <Link
                key={opt.label}
                href={opt.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors",
                  isCurrent
                    ? "bg-[#e9efff] dark:bg-[#143df5]/20 text-[#143df5] dark:text-[#86a8ff]"
                    : "text-slate-700 dark:text-[var(--fg-secondary)] hover:bg-[#f4f6fc] dark:hover:bg-[var(--surface-muted)]"
                )}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{opt.label}</span>
              </Link>
            );
          })}
          <div className="my-1 border-t border-[#edf1f9] dark:border-[var(--border)]" />
          <Link
            href="/"
            onClick={() => setOpen(false)}
            className="flex items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-[var(--fg-muted)] hover:bg-[#f4f6fc] dark:hover:bg-[var(--surface-muted)]"
          >
            <span className="flex items-center gap-2">
              <Globe className="h-3.5 w-3.5" /> Live Site
            </span>
            <ExternalLink className="h-3 w-3 opacity-60" />
          </Link>
        </div>
      )}
    </div>
  );
}

interface PanelShellProps<T extends string> {
  roleLabel: string;
  roleAccentClass?: string;
  title: string;
  subtitle: string;
  navItems: PanelNavItem<T>[];
  activeTab: T;
  onTabChange: (tab: T) => void;
  primaryAction?: React.ReactNode;
  headerActions?: React.ReactNode;
  hideUtilityLinks?: boolean;
  avatarSrc?: string;
  searchPlaceholder?: string;
  onProfileClick?: () => void;
  onSecurityClick?: () => void;
  onSearchSubmit?: (query: string) => void;
  children: React.ReactNode;
}

export function PanelShell<T extends string>({
  roleLabel,
  title,
  subtitle,
  navItems,
  activeTab,
  onTabChange,
  primaryAction,
  headerActions,
  avatarSrc,
  searchPlaceholder,
  onProfileClick,
  onSecurityClick,
  onSearchSubmit,
  children,
}: PanelShellProps<T>) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout } = useLocalAuth();
  const { platform } = usePlatformStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setProfileMenuOpen(false);
    }
    if (profileMenuOpen) {
      document.addEventListener("mousedown", handleOutside);
      document.addEventListener("keydown", handleKey);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [profileMenuOpen]);

  const panelHomeHref = pathname || "/dashboard";
  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>, onItemClick?: () => void) => {
    e.preventDefault();
    if (navItems[0]) onTabChange(navItems[0].id);
    onItemClick?.();
  };

  const accountSlug = user?.email
    ? `acct-${normalizeUsername(user.email.replace("@", "-"))}`
    : "";
  const fallbackSlug =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN"
      ? "admin-profile"
      : user?.role === "CREATOR"
        ? "creator-demo"
        : "user-profile";
  const media =
    (accountSlug ? platform.creatorMedia[accountSlug] : undefined) ??
    platform.creatorMedia[fallbackSlug];

  const resolvedAvatarSrc = avatarSrc ?? media?.src;
  const resolvedImageType = resolvedAvatarSrc
    ? avatarSrc
      ? "PHOTO"
      : (media?.imageType ?? "PHOTO")
    : "INITIALS";

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    if (!q) return;
    if (onSearchSubmit) {
      onSearchSubmit(q);
      return;
    }
    router.push(`/creators?q=${encodeURIComponent(q)}`);
  };

  const renderBadge = (badge: number | string, active: boolean) => {
    const str = String(badge);
    const isAlert = str.endsWith("!");
    const display = isAlert ? str.slice(0, -1) : str;
    return (
      <span
        className={cn(
          "ml-auto inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none shrink-0",
          isAlert
            ? "bg-rose-500 text-white"
            : active
              ? "bg-[#143df5]/15 text-[#143df5] dark:bg-white/20 dark:text-white"
              : "bg-[#f0eaff] text-[#6d28d9] dark:bg-[#6d28d9]/25 dark:text-[#c4b5fd]"
        )}
      >
        {display}
      </span>
    );
  };

  const renderSidebarBody = (onItemClick?: () => void) => (
    <div className="flex h-full flex-col bg-white dark:bg-[var(--surface)]">
      <div className="flex min-h-0 flex-1 flex-col p-4">
        {/* Brand Logo */}
        <div className="mb-5 flex items-center justify-between px-1">
          <div className="inline-flex items-center">
            <BrandLogo
              heightClass="h-8"
              href={panelHomeHref}
              ariaLabel={`${roleLabel} Panel`}
              onClick={(e) => handleLogoClick(e, onItemClick)}
            />
          </div>
          {onItemClick && (
            <button
              type="button"
              onClick={onItemClick}
              aria-label="Close navigation"
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] text-slate-500 lg:hidden cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Optional Primary CTA */}
        {primaryAction && <div className="mb-4">{primaryAction}</div>}

        {/* Vertical Nav Items (Clean workspace navigation — profile, security & logout live in top-right avatar menu) */}
        <nav
          aria-label={`${roleLabel} navigation`}
          className="flex-1 space-y-1 overflow-y-auto overscroll-contain pr-0.5"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onTabChange(item.id);
                  onItemClick?.();
                }}
                className={cn(
                  "flex h-10 w-full items-center gap-2.5 rounded-xl px-3 text-[13px] font-semibold transition-all cursor-pointer text-left",
                  active
                    ? "bg-[#e9efff] text-[#143df5] dark:bg-[#143df5]/20 dark:text-[#86a8ff] font-bold"
                    : "text-slate-600 dark:text-[var(--fg-secondary)] hover:bg-[#f4f6fc] dark:hover:bg-[var(--surface-muted)] hover:text-slate-950 dark:hover:text-[var(--fg)]"
                )}
              >
                <Icon
                  className={cn(
                    "h-[18px] w-[18px] shrink-0",
                    active
                      ? "text-[#143df5] dark:text-[#86a8ff]"
                      : "text-slate-500 dark:text-[var(--fg-muted)]"
                  )}
                  strokeWidth={active ? 2.2 : 1.9}
                />
                <span className="truncate">{item.label}</span>
                {item.badge !== undefined && renderBadge(item.badge, active)}
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );

  const mobileQuickItems = navItems.slice(0, 4);

  return (
    <div className="min-h-screen w-full bg-[#f4f6fc] dark:bg-[var(--bg)] flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-[248px] shrink-0 flex-col border-r border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] lg:sticky lg:top-0 lg:h-screen">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-slate-950/45 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="h-full w-[276px] max-w-[85vw] border-r border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarBody(() => setMobileOpen(false))}
          </aside>
        </div>
      )}

      {/* Right Column: Top Header + Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Utility Header Bar */}
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#e6ebf5] dark:border-[var(--border)] bg-white/95 dark:bg-[var(--surface)]/95 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] text-slate-700 dark:text-[var(--fg)] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="inline-flex lg:hidden items-center shrink-0">
              <BrandLogo
                heightClass="h-7"
                href={panelHomeHref}
                ariaLabel={`${roleLabel} Panel`}
                onClick={(e) => handleLogoClick(e)}
              />
            </div>

            <form
              onSubmit={handleSearchSubmit}
              className="relative hidden sm:flex w-full max-w-md items-center"
            >
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  searchPlaceholder ?? `Search creators, campaigns, or ${roleLabel.toLowerCase()} items...`
                }
                aria-label="Global workspace search"
                className="h-10 w-full rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] pl-10 pr-4 text-xs sm:text-[13px] font-medium text-slate-900 dark:text-[var(--fg)] placeholder:text-slate-400 focus:border-[#143df5] focus:bg-white dark:focus:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-[#143df5]/12 transition-all"
              />
            </form>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <span className="hidden md:inline-flex h-9 items-center gap-1 rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--bg)] px-2.5 text-xs font-bold text-slate-700 dark:text-[var(--fg)]">
              EN
              <ChevronDown className="h-3 w-3 text-slate-400" />
            </span>
            <ThemeToggle />
            <Link
              href="/activity"
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--bg)] text-slate-600 dark:text-[var(--fg)] hover:border-[#143df5]/45 transition-colors"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-violet-500 ring-2 ring-white dark:ring-[var(--bg)]" />
            </Link>
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={profileMenuOpen}
                aria-label="Open account menu"
                className="relative inline-flex shrink-0 items-center gap-1.5 rounded-full p-0.5 ring-2 ring-[#e6ebf5] dark:ring-[var(--border)] hover:ring-[#143df5]/60 transition-all cursor-pointer"
              >
                <CreatorAvatar
                  name={user?.displayName ?? roleLabel}
                  src={resolvedAvatarSrc}
                  imageType={resolvedImageType}
                  cropZoom={avatarSrc ? 1 : media?.cropZoom}
                  cropX={avatarSrc ? 50 : media?.cropX}
                  cropY={avatarSrc ? 50 : media?.cropY}
                  rotation={avatarSrc ? 0 : media?.rotation}
                  sizePx={34}
                  roundedClass="rounded-full"
                />
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[var(--surface)]" />
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-2xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-2 shadow-2xl space-y-1"
                >
                  <div className="flex items-center gap-3 rounded-xl bg-[#f4f6fc] dark:bg-[var(--bg)] p-2.5">
                    <CreatorAvatar
                      name={user?.displayName ?? roleLabel}
                      src={resolvedAvatarSrc}
                      imageType={resolvedImageType}
                      cropZoom={avatarSrc ? 1 : media?.cropZoom}
                      cropX={avatarSrc ? 50 : media?.cropX}
                      cropY={avatarSrc ? 50 : media?.cropY}
                      rotation={avatarSrc ? 0 : media?.rotation}
                      sizePx={40}
                      roundedClass="rounded-full"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-slate-900 dark:text-[var(--fg)]">
                        {user?.displayName ?? roleLabel}
                      </p>
                      <p className="truncate text-[10.5px] font-medium text-slate-500 dark:text-[var(--fg-muted)]">
                        {user?.email ?? ""}
                      </p>
                      <span className="mt-1 inline-flex items-center rounded-md bg-[#e9efff] dark:bg-[#143df5]/20 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-[#143df5] dark:text-[#86a8ff]">
                        {roleLabel}
                      </span>
                    </div>
                  </div>

                  <div className="pt-1 space-y-0.5">
                    {onProfileClick ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onProfileClick();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-[var(--fg-secondary)] hover:bg-[#f4f6fc] dark:hover:bg-[var(--surface-muted)] cursor-pointer text-left"
                      >
                        <User className="h-4 w-4 text-slate-500" /> Profile &amp; Password
                      </button>
                    ) : (
                      <Link
                        href="/account/profile"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-[var(--fg-secondary)] hover:bg-[#f4f6fc] dark:hover:bg-[var(--surface-muted)]"
                      >
                        <User className="h-4 w-4 text-slate-500" /> Profile &amp; Password
                      </Link>
                    )}

                    {onSecurityClick ? (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onSecurityClick();
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-[var(--fg-secondary)] hover:bg-[#f4f6fc] dark:hover:bg-[var(--surface-muted)] cursor-pointer text-left"
                      >
                        <ShieldCheck className="h-4 w-4 text-emerald-500" /> Security &amp; 2FA
                      </button>
                    ) : (
                      <Link
                        href="/account/security"
                        role="menuitem"
                        onClick={() => setProfileMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-[var(--fg-secondary)] hover:bg-[#f4f6fc] dark:hover:bg-[var(--surface-muted)]"
                      >
                        <ShieldCheck className="h-4 w-4 text-emerald-500" /> Security &amp; 2FA
                      </Link>
                    )}
                  </div>

                  <div className="my-1 border-t border-[#edf1f9] dark:border-[var(--border)]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      logout();
                      router.push("/");
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer text-left"
                  >
                    <LogOut className="h-4 w-4" /> Logout / Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-5 pb-24 sm:px-6 sm:py-6 lg:px-8 lg:pb-8 space-y-5">
          {/* Page Heading Row */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-slate-950 dark:text-[var(--fg)] leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-xs sm:text-[13px] text-slate-500 dark:text-[var(--fg-muted)] max-w-2xl">
                  {subtitle}
                </p>
              )}
            </div>
            {headerActions && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">{headerActions}</div>
            )}
          </div>

          <div className="min-w-0 space-y-5">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Quick-Nav Bar (Inspired by Creator Mobile App Mockup) */}
      <nav
        aria-label={`${roleLabel} mobile navigation`}
        className="fixed bottom-0 inset-x-0 z-40 flex lg:hidden items-center justify-around border-t border-[#e6ebf5] dark:border-[var(--border)] bg-white/95 dark:bg-[var(--surface)]/95 px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] backdrop-blur-md"
      >
        {mobileQuickItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={cn(
                "flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition-colors cursor-pointer",
                active
                  ? "text-[#143df5] dark:text-[#86a8ff]"
                  : "text-slate-500 dark:text-[var(--fg-muted)]"
              )}
            >
              <Icon className="h-[19px] w-[19px]" strokeWidth={active ? 2.3 : 1.9} />
              <span className="truncate max-w-full px-0.5">{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          className="flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-bold text-slate-500 dark:text-[var(--fg-muted)] cursor-pointer"
        >
          <MoreHorizontal className="h-[19px] w-[19px]" />
          <span>More</span>
        </button>
      </nav>
    </div>
  );
}
