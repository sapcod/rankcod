"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Shield,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useLocalAuth } from "@/lib/client-auth";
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
 * /admin, /admin/studio, /admin/ecosystem, /admin/plans, and /studio.
 * On /admin/* routes, renders a dedicated compact Admin Top Bar with NO public header or footer.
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
  const { user, logout } = useLocalAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [navQuery, setNavQuery] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  const isAdminChrome = pathname === "/admin" || pathname?.startsWith("/admin/");

  const activeMeta = useMemo(() => {
    for (const group of groups) {
      const found = group.items.find((item) => item.id === activeId);
      if (found) return { groupLabel: group.label, item: found };
    }
    return null;
  }, [groups, activeId]);

  const totalItems = useMemo(
    () => groups.reduce((acc, g) => acc + g.items.length, 0),
    [groups]
  );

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

  function renderBadge(badge: string, active: boolean, compact = false) {
    const isAlert = badge.endsWith("!");
    const display = isAlert ? badge.slice(0, -1) : badge;
    return (
      <span
        className={cn(
          "shrink-0 inline-flex items-center justify-center rounded-full font-bold tabular-nums leading-none",
          compact ? "px-1 py-0.5 text-[9px]" : "px-2 py-0.5 text-[10px]",
          isAlert
            ? active
              ? "bg-white text-rose-600 shadow-xs"
              : "bg-rose-500 text-white shadow-xs"
            : active
              ? "bg-white/20 text-white"
              : "bg-[var(--bg)] text-[var(--fg-muted)] border border-[var(--border)]/70"
        )}
      >
        {isAlert ? `${display}!` : display}
      </span>
    );
  }

  function renderNavContent(isRail: boolean) {
    if (filteredGroups.length === 0) {
      return (
        <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--bg)]/60 px-3 py-5 text-center space-y-1.5">
          <p className="text-xs font-semibold text-[var(--fg-secondary)]">No matching menu</p>
          <button
            type="button"
            onClick={() => setNavQuery("")}
            className="text-[11px] font-bold hover:underline cursor-pointer"
            style={{ color: "var(--accent)" }}
          >
            Clear search
          </button>
        </div>
      );
    }

    return (
      <nav aria-label={`${title} navigation`} className={cn(isRail ? "space-y-3" : "space-y-2.5")}>
        {filteredGroups.map((group) => {
          const isGroupCollapsed = !navQuery.trim() && !isRail && Boolean(collapsedGroups[group.label]);
          const hasActiveChild = group.items.some((i) => i.id === activeId);
          const groupAlertCount = group.items.filter((i) => i.badge?.endsWith("!")).length;

          return (
            <div key={group.label} className={cn(!isRail && "rounded-2xl transition-colors")}>
              {isRail ? (
                <div className="mb-1.5 border-b border-[var(--border)]/60 pb-1 text-center">
                  <span className="inline-block h-1 w-4 rounded-full bg-[var(--border)]" title={group.label} />
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.label)}
                  className={cn(
                    "group flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-left transition-colors cursor-pointer",
                    hasActiveChild
                      ? "text-[var(--fg)]"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  )}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full shrink-0 transition-colors",
                        hasActiveChild ? "" : "bg-[var(--border)] group-hover:bg-[var(--fg-muted)]"
                      )}
                      style={hasActiveChild ? { backgroundColor: "var(--accent)" } : undefined}
                    />
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.07em] truncate">
                      {group.label}
                    </span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {groupAlertCount > 0 && isGroupCollapsed && (
                      <span className="h-2 w-2 rounded-full bg-rose-500" title="Pending actions" />
                    )}
                    <span className="text-[10px] font-semibold text-[var(--fg-muted)]/75 tabular-nums">
                      {group.items.length}
                    </span>
                    {isGroupCollapsed ? (
                      <ChevronRight className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
                    )}
                  </span>
                </button>
              )}

              {!isGroupCollapsed && (
                <div className={cn("space-y-0.5", !isRail && "mt-0.5")}>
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
                            ? "justify-center rounded-xl p-2"
                            : "justify-between gap-2 rounded-xl px-2 py-1.5 text-left",
                          active
                            ? "text-white shadow-sm"
                            : "text-[var(--fg-secondary)] hover:bg-[var(--bg)] hover:text-[var(--fg)]"
                        )}
                        style={
                          active
                            ? {
                                backgroundColor: "var(--accent)",
                                boxShadow: "0 4px 12px -4px color-mix(in srgb, var(--accent) 55%, transparent)",
                              }
                            : undefined
                        }
                      >
                        {active && !isRail && (
                          <span
                            aria-hidden="true"
                            className="absolute -left-1 top-2 bottom-2 w-[3px] rounded-full bg-white/85"
                          />
                        )}
                        <span className={cn("flex items-center min-w-0", !isRail && "gap-2.5")}>
                          <span
                            className={cn(
                              "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors",
                              active
                                ? "bg-white/20 text-white"
                                : "bg-[var(--bg)] text-[var(--fg-muted)] border border-[var(--border)]/60 group-hover:border-[var(--border)] group-hover:text-[var(--fg)]"
                            )}
                          >
                            <Icon className="h-3.5 w-3.5" />
                          </span>
                          {!isRail && (
                            <span className="truncate text-[12.5px] font-semibold tracking-[-0.01em]">
                              {item.label}
                            </span>
                          )}
                        </span>
                        {!isRail && item.badge && renderBadge(item.badge, active)}
                        {isRail && item.badge?.endsWith("!") && (
                          <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[var(--surface)]" />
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
    <div className={cn("w-full bg-[var(--bg)]", isAdminChrome ? "min-h-screen" : "min-h-[calc(100vh-4rem)]")}>
      {/* Dedicated compact Admin Top Bar (replaces public marketing header & footer on /admin/*) */}
      {isAdminChrome && (
        <header className="sticky top-0 z-40 flex h-[60px] w-full items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
            >
              <Menu className="h-4 w-4" />
            </button>
            <BrandLogo heightClass="h-8" />
            <span className="hidden sm:block h-5 w-px bg-[var(--border)]" />
            <span
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-bold"
              style={{ color: "var(--accent)" }}
            >
              <Shield className="h-3 w-3" /> Admin Console
            </span>
            <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Synced
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)] transition-colors"
            >
              Live Site <ExternalLink className="h-3 w-3" />
            </Link>
            <ThemeToggle />
            {user && (
              <Link
                href="/account/profile"
                className="hidden md:inline-flex h-8 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] pl-1 pr-3 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)] transition-colors"
              >
                <span
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-extrabold text-white"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  {getInitials(user.displayName)}
                </span>
                <span className="max-w-[140px] truncate">{user.displayName}</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => {
                logout();
                router.push("/");
              }}
              title="Sign out"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500 hover:text-white transition-colors cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>
      )}

      <div className="flex w-full items-stretch">
        {/* Desktop Sticky Left Sidebar */}
        <aside
          className={cn(
            "hidden lg:flex shrink-0 flex-col justify-between border-r border-[var(--border)] bg-[var(--surface)] transition-[width] duration-200 ease-out lg:sticky",
            collapsed ? "w-[74px]" : "w-[276px]",
            isAdminChrome
              ? "lg:top-[60px] lg:h-[calc(100vh-60px)]"
              : "lg:top-[64px] lg:h-[calc(100vh-64px)]"
          )}
        >
          {/* Sidebar Header + Search */}
          <div className={cn("shrink-0 border-b border-[var(--border)]", collapsed ? "p-2.5" : "p-3.5 space-y-3")}>
            <div
              className={cn(
                "flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)]/80 bg-[var(--bg)]/75",
                collapsed ? "justify-center p-2" : "px-3 py-2.5"
              )}
              style={{
                backgroundImage:
                  "linear-gradient(135deg, color-mix(in srgb, var(--accent) 8%, transparent) 0%, transparent 65%)",
              }}
            >
              {!collapsed && (
                <div className="min-w-0">
                  {eyebrow && (
                    <p className="text-[9.5px] font-bold uppercase tracking-[0.09em] text-[var(--fg-muted)] truncate">
                      {eyebrow}
                    </p>
                  )}
                  <h2 className="text-sm font-extrabold tracking-tight text-[var(--fg)] truncate">
                    {title}
                  </h2>
                  <p className="mt-0.5 flex items-center gap-1.5 text-[10px] font-medium text-[var(--fg-muted)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    <span>{totalItems} sections · {groups.length} groups</span>
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() => setCollapsed((v) => !v)}
                aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                title={collapsed ? "Expand menu" : "Collapse menu"}
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--accent)] hover:text-[var(--fg)] transition-colors cursor-pointer"
              >
                {collapsed ? (
                  <PanelLeftOpen className="h-3.5 w-3.5" />
                ) : (
                  <PanelLeftClose className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            {!collapsed && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
                <input
                  type="text"
                  value={navQuery}
                  onChange={(e) => setNavQuery(e.target.value)}
                  placeholder="Quick jump menu..."
                  aria-label="Filter navigation menu"
                  className="h-8 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-7 text-xs font-medium text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/15"
                />
                {navQuery && (
                  <button
                    type="button"
                    onClick={() => setNavQuery("")}
                    aria-label="Clear menu search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Scrollable Nav List */}
          <div className={cn("flex-1 overflow-y-auto overscroll-contain", collapsed ? "p-2" : "px-3 py-3")}>
            {renderNavContent(collapsed)}
          </div>

          {/* Sidebar Footer */}
          {!collapsed && (user || sidebarFooter) && (
            <div className="shrink-0 border-t border-[var(--border)] bg-[var(--bg)]/45 p-3 space-y-2">
              {user && (
                <div className="flex items-center gap-2.5 rounded-xl border border-[var(--border)]/80 bg-[var(--surface)] px-2.5 py-2">
                  <span
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[11px] font-extrabold text-white"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    {getInitials(user.displayName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-[var(--fg)] leading-tight">
                      {user.displayName}
                    </p>
                    <p className="truncate text-[10px] font-medium text-[var(--fg-muted)]">
                      {user.role?.replace(/_/g, " ") || "Admin"}
                    </p>
                  </div>
                </div>
              )}
              {sidebarFooter && <div className="space-y-1.5">{sidebarFooter}</div>}
            </div>
          )}
        </aside>

        {/* Mobile Slide-Over Sidebar Drawer */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden bg-black/55 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          >
            <div
              className="w-[290px] max-w-[88vw] h-full bg-[var(--surface)] border-r border-[var(--border)] flex flex-col justify-between shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="shrink-0 border-b border-[var(--border)] p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    {eyebrow && (
                      <p className="text-[9.5px] font-bold uppercase tracking-[0.09em] text-[var(--fg-muted)] truncate">
                        {eyebrow}
                      </p>
                    )}
                    <h2 className="text-sm font-extrabold text-[var(--fg)] truncate">{title}</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close menu"
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
                  <input
                    type="text"
                    value={navQuery}
                    onChange={(e) => setNavQuery(e.target.value)}
                    placeholder="Quick jump menu..."
                    aria-label="Filter navigation menu"
                    className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-7 text-xs font-medium text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  {navQuery && (
                    <button
                      type="button"
                      onClick={() => setNavQuery("")}
                      aria-label="Clear menu search"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--fg-muted)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex-1 overflow-y-auto px-3 py-3">{renderNavContent(false)}</div>
              {(user || sidebarFooter) && (
                <div className="shrink-0 border-t border-[var(--border)] bg-[var(--bg)]/45 p-3 space-y-2">
                  {sidebarFooter && <div className="space-y-1.5">{sidebarFooter}</div>}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Full-Width Right Content Area */}
        <div className="min-w-0 flex-1 flex flex-col">
          <div className="flex-1 px-4 py-5 sm:px-6 lg:px-8 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div className="flex items-start gap-3 min-w-0">
                {!isAdminChrome && (
                  <button
                    type="button"
                    onClick={() => setMobileOpen(true)}
                    aria-label="Open navigation menu"
                    className="inline-flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] cursor-pointer"
                  >
                    <Menu className="h-4 w-4" />
                  </button>
                )}
                <div className="min-w-0 space-y-0.5">
                  {activeMeta && (
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--fg-muted)]">
                      <span>{activeMeta.groupLabel}</span>
                      <ChevronRight className="h-3 w-3 opacity-60" />
                      <span className="font-bold" style={{ color: "var(--accent)" }}>
                        {activeMeta.item.label}
                      </span>
                    </div>
                  )}
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--fg)] truncate">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="text-xs text-[var(--fg-muted)] truncate">{subtitle}</p>
                  )}
                </div>
              </div>
              {headerActions && <div className="flex flex-wrap items-center gap-2">{headerActions}</div>}
            </div>

            <div className="min-w-0 space-y-5">{children}</div>
          </div>

          {/* Slim Admin-only status strip (replaces heavy marketing footer on /admin/*) */}
          {isAdminChrome && (
            <footer className="border-t border-[var(--border)] bg-[var(--surface)] px-6 py-2.5 text-[11px] text-[var(--fg-muted)] flex flex-wrap items-center justify-between gap-2">
              <span>Degepe Master Admin Console</span>
              <span>All controls synced across Web &amp; Creator Studio</span>
            </footer>
          )}
        </div>
      </div>
    </div>
  );
}
