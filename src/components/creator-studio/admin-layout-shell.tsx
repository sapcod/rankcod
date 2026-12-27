"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ExternalLink, LogOut, Menu, Shield, X } from "lucide-react";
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

/**
 * Full-screen Left-Sidebar / Right-Content layout shared identically across
 * /admin, /admin/studio, /admin/ecosystem, and /studio.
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

  const isAdminChrome = pathname === "/admin" || pathname?.startsWith("/admin/");

  const navContent = (
    <nav aria-label={`${title} navigation`} className="space-y-4">
      {groups.map((group) => (
        <div key={group.label} className="space-y-1">
          <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
            {group.label}
          </p>
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item.id);
                    setMobileOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-all cursor-pointer",
                    active
                      ? "text-white shadow-xs"
                      : "text-[var(--fg-secondary)] hover:bg-[var(--bg)] hover:text-[var(--fg)]"
                  )}
                  style={active ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                        active ? "bg-white/20 text-white" : "bg-[var(--bg)] text-[var(--fg-muted)]"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className={cn("w-full bg-[var(--bg)]", isAdminChrome ? "min-h-screen" : "min-h-[calc(100vh-4rem)]")}>
      {/* Dedicated compact Admin Top Bar (replaces public marketing header & footer on /admin/*) */}
      {isAdminChrome && (
        <header className="sticky top-0 z-40 flex h-[58px] w-full items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex lg:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <BrandLogo heightClass="h-8" />
            <span className="hidden sm:block h-4 w-px bg-[var(--border)]" />
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-bold" style={{ color: "var(--accent)" }}>
              <Shield className="h-3 w-3" /> Admin Console
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)]"
            >
              Live Site <ExternalLink className="h-3 w-3" />
            </Link>
            <ThemeToggle />
            {user && (
              <span className="hidden md:inline-flex h-8 items-center rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-semibold text-[var(--fg-secondary)]">
                {user.displayName}
              </span>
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
            "hidden lg:flex w-[264px] shrink-0 flex-col justify-between border-r border-[var(--border)] bg-[var(--surface)] p-4 lg:sticky lg:overflow-y-auto",
            isAdminChrome ? "lg:top-[58px] lg:h-[calc(100vh-58px)]" : "lg:top-[64px] lg:h-[calc(100vh-64px)]"
          )}
        >
          <div className="space-y-4">
            <div className="px-2 pb-3 border-b border-[var(--border)]">
              {eyebrow && (
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  {eyebrow}
                </p>
              )}
              <h2 className="text-base font-extrabold tracking-tight text-[var(--fg)] truncate">
                {title}
              </h2>
            </div>
            {navContent}
          </div>
          {sidebarFooter && (
            <div className="pt-4 mt-4 border-t border-[var(--border)] space-y-1.5">
              {sidebarFooter}
            </div>
          )}
        </aside>

        {/* Mobile Slide-Over Sidebar Drawer */}
        {mobileOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          >
            <div
              className="w-[272px] max-w-[85vw] h-full overflow-y-auto bg-[var(--surface)] border-r border-[var(--border)] p-4 flex flex-col justify-between shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between px-2 pb-3 border-b border-[var(--border)]">
                  <h2 className="text-sm font-extrabold text-[var(--fg)]">{title}</h2>
                  <button
                    type="button"
                    onClick={() => setMobileOpen(false)}
                    aria-label="Close menu"
                    className="p-1 text-[var(--fg-muted)] cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                {navContent}
              </div>
              {sidebarFooter && (
                <div className="pt-4 mt-4 border-t border-[var(--border)] space-y-1.5">
                  {sidebarFooter}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Full-Width Right Content Area */}
        <div className="min-w-0 flex-1 flex flex-col">
          <div className="flex-1 px-4 py-5 sm:px-6 lg:px-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div className="flex items-center gap-3 min-w-0">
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
                <div className="min-w-0">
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
              <span>Degepe Master Admin Console · SapCod Innovation Lab</span>
              <span>All controls synced across Web &amp; Creator Studio</span>
            </footer>
          )}
        </div>
      </div>
    </div>
  );
}
