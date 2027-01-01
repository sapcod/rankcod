"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { CreatorAvatar } from "@/components/creator-media";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  PanelAccountDrawer,
  PanelNotificationsDrawer,
  usePanelNotificationCount,
} from "@/components/panel-inline-drawers";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { usePlatformStore } from "@/lib/platform-store";
import { normalizeUsername } from "@/services/username";
import { cn } from "@/lib/utils";

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export interface SidebarNavGroup {
  label: string;
  items: SidebarNavItem[];
}

function getInitials(name?: string | null): string {
  if (!name) return "AD";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Full-screen Left-Sidebar / Right-Content layout shared across
 * /admin, /admin/studio, /admin/ecosystem, /admin/plans, /admin/payments, and /studio.
 * Redesigned to match the clean Degepe Admin & Super Admin mockups on desktop & mobile.
 */
export function AdminStyleFullScreenShell({
  title,
  subtitle,
  eyebrow,
  headerActions,
  groups,
  activeId,
  onSelect,
  sidebarFooter,
  children,
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  headerActions?: React.ReactNode;
  groups: SidebarNavGroup[];
  activeId: string;
  onSelect: (id: string) => void;
  sidebarFooter?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useLocalAuth();
  const { requestLogout } = useAuthModal();
  const { platform } = usePlatformStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [navQuery, setNavQuery] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountDrawerOpen, setAccountDrawerOpen] = useState(false);
  const [accountDrawerTab, setAccountDrawerTab] = useState<"profile" | "security">("profile");
  const { unreadCount, markAllRead } = usePanelNotificationCount();
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setProfileOpen(false);
    }
    if (profileOpen) {
      document.addEventListener("mousedown", handleOutside);
      document.addEventListener("keydown", handleKey);
    }
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [profileOpen]);

  const accountSlug = user?.email
    ? `acct-${normalizeUsername(user.email.replace("@", "-"))}`
    : "";
  const media =
    (accountSlug ? platform.creatorMedia[accountSlug] : undefined) ??
    platform.creatorMedia["admin-profile"];

  const isAdminChrome = pathname === "/admin" || pathname?.startsWith("/admin/");
  const roleLabel =
    user?.role === "SUPER_ADMIN" || eyebrow?.toLowerCase().includes("master")
      ? "Super Admin"
      : "Admin";
  const panelHomeHref = pathname || (isAdminChrome ? "/admin" : "/studio");
  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>, closeMobile?: boolean) => {
    e.preventDefault();
    const firstItem = groups[0]?.items[0];
    if (firstItem) onSelect(firstItem.id);
    if (closeMobile) setMobileOpen(false);
  };

  const activeMeta = useMemo(() => {
    for (const group of groups) {
      const found = group.items.find((item) => item.id === activeId);
      if (found) return { groupLabel: group.label, item: found };
    }
    return null;
  }, [groups, activeId]);

  // Auto-expand the group containing the currently active item
  useEffect(() => {
    if (!activeMeta) return;
    setCollapsedGroups((prev) => {
      if (!prev[activeMeta.groupLabel]) return prev;
      return { ...prev, [activeMeta.groupLabel]: false };
    });
  }, [activeMeta]);

  const filteredGroups = useMemo(() => {
    const q = navQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((group) => {
        const groupMatch = group.label.toLowerCase().includes(q);
        const items = groupMatch
          ? group.items
          : group.items.filter((item) => item.label.toLowerCase().includes(q));
        return { ...group, items };
      })
      .filter((group) => group.items.length > 0);
  }, [groups, navQuery]);

  function toggleGroup(label: string) {
    setCollapsedGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  }

  function renderBadge(badge: string, active: boolean) {
    const isAlert = badge.endsWith("!");
    const display = isAlert ? badge.slice(0, -1) : badge;
    return (
      <span
        className={cn(
          "shrink-0 inline-flex min-w-[20px] items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums leading-none",
          isAlert
            ? "bg-rose-500 text-white"
            : active
              ? "bg-[#143df5]/15 text-[#143df5] dark:bg-white/20 dark:text-white"
              : "bg-[#f0eaff] text-[#6d28d9] dark:bg-[#6d28d9]/25 dark:text-[#c4b5fd]"
        )}
      >
        {isAlert ? `${display}!` : display}
      </span>
    );
  }

  function renderNavContent(isRail: boolean) {
    if (filteredGroups.length === 0) {
      return (
        <div className="rounded-xl border border-dashed border-[#dce3f2] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] px-3 py-5 text-center space-y-1.5">
          <p className="text-xs font-semibold text-slate-600 dark:text-[var(--fg-secondary)]">
            No matching menu
          </p>
          <button
            type="button"
            onClick={() => setNavQuery("")}
            className="text-[11px] font-bold text-[#143df5] hover:underline cursor-pointer"
          >
            Clear search
          </button>
        </div>
      );
    }

    return (
      <nav aria-label={`${title} navigation`} className={cn(isRail ? "space-y-2.5" : "space-y-3")}>
        {filteredGroups.map((group) => {
          const isGroupCollapsed =
            !navQuery.trim() && !isRail && Boolean(collapsedGroups[group.label]);
          const hasActiveChild = group.items.some((i) => i.id === activeId);
          const groupAlertCount = group.items.filter((i) => i.badge?.endsWith("!")).length;

          return (
            <div key={group.label}>
              {isRail ? (
                <div className="mb-1.5 border-b border-[#edf1f9] dark:border-[var(--border)] pb-1 text-center">
                  <span
                    className="inline-block h-1 w-4 rounded-full bg-slate-200 dark:bg-[var(--border)]"
                    title={group.label}
                  />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.label)}
                  className={cn(
                    "group flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-left transition-colors cursor-pointer",
                    hasActiveChild
                      ? "text-slate-900 dark:text-[var(--fg)]"
                      : "text-slate-400 dark:text-[var(--fg-muted)] hover:text-slate-700 dark:hover:text-[var(--fg)]"
                  )}
                >
                  <span className="truncate text-[10px] font-bold uppercase tracking-[0.08em]">
                    {group.label}
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    {groupAlertCount > 0 && isGroupCollapsed && (
                      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" title="Pending actions" />
                    )}
                    {isGroupCollapsed ? (
                      <ChevronRight className="h-3 w-3 opacity-60" />
                    ) : (
                      <ChevronDown className="h-3 w-3 opacity-60" />
                    )}
                  </span>
                </button>
              )}

              {!isGroupCollapsed && (
                <div className={cn("space-y-0.5", !isRail && "mt-1")}>
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={isRail ? item.label : undefined}
                        onClick={() => {
                          onSelect(item.id);
                          setMobileOpen(false);
                        }}
                        className={cn(
                          "group relative flex w-full items-center transition-all cursor-pointer",
                          isRail
                            ? "justify-center rounded-xl h-10"
                            : "justify-between gap-2 rounded-xl h-9.5 px-2.5 text-left",
                          active
                            ? "bg-[#e9efff] text-[#143df5] dark:bg-[#143df5]/20 dark:text-[#86a8ff] font-bold"
                            : "text-slate-600 dark:text-[var(--fg-secondary)] hover:bg-[#f4f6fc] dark:hover:bg-[var(--surface-muted)] hover:text-slate-950 dark:hover:text-[var(--fg)] font-semibold"
                        )}
                      >
                        <span className={cn("flex items-center min-w-0", !isRail && "gap-2.5")}>
                          <Icon
                            className={cn(
                              "h-[17px] w-[17px] shrink-0",
                              active
                                ? "text-[#143df5] dark:text-[#86a8ff]"
                                : "text-slate-500 dark:text-[var(--fg-muted)] group-hover:text-slate-900 dark:group-hover:text-[var(--fg)]"
                            )}
                          />
                          {!isRail && (
                            <span className="truncate text-[12.5px] tracking-[-0.01em]">
                              {item.label}
                            </span>
                          )}
                        </span>
                        {!isRail && item.badge && renderBadge(item.badge, active)}
                        {isRail && item.badge?.endsWith("!") && (
                          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[var(--surface)]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    );
  }

  return (
    <div className="flex min-h-screen w-full bg-[#f4f6fc] dark:bg-[var(--bg)]">
      {/* Desktop Sticky Left Sidebar */}
      <aside
        className={cn(
          "hidden lg:flex shrink-0 flex-col justify-between border-r border-[#e6ebf5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] transition-[width] duration-200 ease-out lg:sticky lg:top-0 lg:h-screen",
          collapsed ? "w-[72px]" : "w-[258px]"
        )}
      >
        <div className={cn("shrink-0 p-4 pb-3 space-y-4", collapsed && "px-2.5")}>
          <div className={cn("flex items-center", collapsed ? "justify-center" : "justify-between gap-2")}>
            {!collapsed && (
              <div className="inline-flex items-center">
                <BrandLogo
                  heightClass="h-8"
                  href={panelHomeHref}
                  ariaLabel={`${roleLabel} Panel`}
                  onClick={(e) => handleLogoClick(e)}
                />
              </div>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Expand menu" : "Collapse menu"}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-[#f8faff] dark:bg-[var(--bg)] text-slate-500 hover:border-[#143df5]/50 hover:text-[#143df5] transition-colors cursor-pointer"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" />
              ) : (
                <PanelLeftClose className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Scrollable Nav List (Clean workspace navigation — profile, security & logout live in top-right avatar menu) */}
        <div className={cn("flex-1 overflow-y-auto overscroll-contain", collapsed ? "px-2 py-2" : "px-3 py-1 pb-4")}>
          {renderNavContent(collapsed)}
        </div>
      </aside>

      {/* Mobile Slide-Over Sidebar Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-slate-950/45 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="w-[286px] max-w-[86vw] h-full bg-white dark:bg-[var(--surface)] border-r border-[#e6ebf5] dark:border-[var(--border)] flex flex-col justify-between shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="shrink-0 p-4 pb-3 space-y-3 border-b border-[#edf1f9] dark:border-[var(--border)]">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center">
                  <BrandLogo
                    heightClass="h-8"
                    href={panelHomeHref}
                    ariaLabel={`${roleLabel} Panel`}
                    onClick={(e) => handleLogoClick(e, true)}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={navQuery}
                  onChange={(e) => setNavQuery(e.target.value)}
                  placeholder="Quick jump menu..."
                  aria-label="Filter navigation menu"
                  className="h-9 w-full rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] pl-9 pr-7 text-xs font-medium text-slate-900 dark:text-[var(--fg)] placeholder:text-slate-400 focus:border-[#143df5] focus:outline-none"
                />
                {navQuery && (
                  <button
                    type="button"
                    onClick={() => setNavQuery("")}
                    aria-label="Clear menu search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-3 py-3">{renderNavContent(false)}</div>
          </div>
        </div>
      )}

      {/* Right Column: Top Search Bar + Main Content */}
      <div className="min-w-0 flex-1 flex flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#e6ebf5] dark:border-[var(--border)] bg-white/95 dark:bg-[var(--surface)]/95 px-4 sm:px-6 backdrop-blur-md">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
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

            <div className="relative hidden sm:flex w-full max-w-md items-center">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={navQuery}
                onChange={(e) => setNavQuery(e.target.value)}
                placeholder="Search creators, brands, bids, orders, menus..."
                aria-label="Filter admin menu"
                className="h-10 w-full rounded-xl border border-[#e6ebf5] dark:border-[var(--border)] bg-[#f4f6fc] dark:bg-[var(--bg)] pl-10 pr-8 text-xs sm:text-[13px] font-medium text-slate-900 dark:text-[var(--fg)] placeholder:text-slate-400 focus:border-[#143df5] focus:bg-white dark:focus:bg-[var(--surface)] focus:outline-none focus:ring-2 focus:ring-[#143df5]/12 transition-all"
              />
              {navQuery && (
                <button
                  type="button"
                  onClick={() => setNavQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/"
              target="_blank"
              className="hidden xl:inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--bg)] px-3 text-xs font-bold text-slate-700 dark:text-[var(--fg)] hover:border-[#143df5]/50 transition-colors"
            >
              Live Site <ExternalLink className="h-3 w-3" />
            </Link>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--bg)] text-slate-600 dark:text-[var(--fg)] hover:border-[#143df5]/45 transition-colors cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-violet-500 ring-2 ring-white dark:ring-[var(--bg)]" />
              )}
            </button>
            <div ref={profileRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                aria-label="Open account menu"
                title={user?.displayName ?? "Admin"}
                className="relative inline-flex shrink-0 items-center rounded-full p-0.5 ring-2 ring-[#e6ebf5] dark:ring-[var(--border)] hover:ring-[#143df5]/60 transition-all cursor-pointer"
              >
                {media?.src ? (
                  <CreatorAvatar
                    name={user?.displayName ?? roleLabel}
                    src={media.src}
                    imageType={media.imageType ?? "PHOTO"}
                    cropZoom={media.cropZoom}
                    cropX={media.cropX}
                    cropY={media.cropY}
                    rotation={media.rotation}
                    sizePx={34}
                    roundedClass="rounded-full"
                  />
                ) : (
                  <span className="inline-flex h-8.5 w-8.5 items-center justify-center rounded-full bg-[#143df5] text-[11px] font-extrabold text-white">
                    {getInitials(user?.displayName)}
                  </span>
                )}
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[var(--surface)]" />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 rounded-2xl border border-[#e3e9f5] dark:border-[var(--border)] bg-white dark:bg-[var(--surface)] p-2 shadow-2xl space-y-1"
                >
                  <div className="flex items-center gap-3 rounded-xl bg-[#f4f6fc] dark:bg-[var(--bg)] p-2.5">
                    {media?.src ? (
                      <CreatorAvatar
                        name={user?.displayName ?? roleLabel}
                        src={media.src}
                        imageType={media.imageType ?? "PHOTO"}
                        cropZoom={media.cropZoom}
                        cropX={media.cropX}
                        cropY={media.cropY}
                        rotation={media.rotation}
                        sizePx={40}
                        roundedClass="rounded-full"
                      />
                    ) : (
                      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#143df5] text-xs font-extrabold text-white">
                        {getInitials(user?.displayName)}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-extrabold text-slate-900 dark:text-[var(--fg)]">
                        {user?.displayName ?? "Administrator"}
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
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        setAccountDrawerTab("profile");
                        setAccountDrawerOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-[var(--fg-secondary)] hover:bg-[#f4f6fc] dark:hover:bg-[var(--surface-muted)] cursor-pointer text-left"
                    >
                      <User className="h-4 w-4 text-slate-500" /> Profile &amp; Password
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        setAccountDrawerTab("security");
                        setAccountDrawerOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 dark:text-[var(--fg-secondary)] hover:bg-[#f4f6fc] dark:hover:bg-[var(--surface-muted)] cursor-pointer text-left"
                    >
                      <ShieldCheck className="h-4 w-4 text-emerald-500" /> Security &amp; 2FA
                    </button>
                    {sidebarFooter}
                  </div>

                  <div className="my-1 border-t border-[#edf1f9] dark:border-[var(--border)]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileOpen(false);
                      requestLogout(user);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 cursor-pointer text-left"
                  >
                    <LogOut className="h-4 w-4" /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 space-y-5">
          {/* Page Header Row */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-0.5">
              {activeMeta && (
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-[var(--fg-muted)]">
                  <span>{activeMeta.groupLabel}</span>
                  <ChevronRight className="h-3 w-3 opacity-60" />
                  <span className="font-bold text-[#143df5] dark:text-[#86a8ff]">
                    {activeMeta.item.label}
                  </span>
                </div>
              )}
              <h1 className="text-2xl sm:text-[28px] font-extrabold tracking-tight text-slate-950 dark:text-[var(--fg)] leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs sm:text-[13px] text-slate-500 dark:text-[var(--fg-muted)]">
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

        {isAdminChrome && (
          <footer className="border-t border-[#e6ebf5] dark:border-[var(--border)] bg-white/80 dark:bg-[var(--surface)] px-6 py-2.5 text-[11px] text-slate-500 dark:text-[var(--fg-muted)] flex flex-wrap items-center justify-between gap-2">
            <span>Degepe Master Admin Console</span>
            <span>All controls synced across Web &amp; Creator Studio</span>
          </footer>
        )}
      </div>

      {/* In-Panel Notifications & Account Drawers */}
      <PanelNotificationsDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        roleLabel={roleLabel}
        onMarkedRead={markAllRead}
      />
      <PanelAccountDrawer
        open={accountDrawerOpen}
        initialTab={accountDrawerTab}
        onClose={() => setAccountDrawerOpen(false)}
        roleLabel={roleLabel}
      />
    </div>
  );
}
