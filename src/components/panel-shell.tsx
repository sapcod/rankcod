"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { User, ShieldCheck, Compass } from "lucide-react";
import { CreatorAvatar } from "@/components/creator-media";
import { RoleSwitcher } from "@/components/role-switcher";
import { useLocalAuth } from "@/lib/client-auth";
import { usePlatformStore } from "@/lib/platform-store";
import { cn } from "@/lib/utils";

export interface PanelNavItem<T extends string = string> {
  id: T;
  label: string;
  icon: LucideIcon;
  badge?: number | string;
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
  children: React.ReactNode;
}

export function PanelShell<T extends string>({
  roleLabel,
  roleAccentClass = "bg-[var(--accent-soft)] text-[var(--accent)]",
  title,
  subtitle,
  navItems,
  activeTab,
  onTabChange,
  primaryAction,
  headerActions,
  children,
}: PanelShellProps<T>) {
  const { user } = useLocalAuth();
  const { platform } = usePlatformStore();

  const mediaSlug =
    user?.role === "ADMIN" || user?.role === "SUPER_ADMIN"
      ? "admin-profile"
      : user?.role === "CREATOR"
        ? "creator-demo"
        : "user-profile";
  const media = platform.creatorMedia[mediaSlug];

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        {/* Shared Sticky Left Workspace Sidebar */}
        <aside className="w-full lg:w-[248px] shrink-0 space-y-4 lg:sticky lg:top-6">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex items-center gap-3 min-w-0">
              <CreatorAvatar
                name={user?.displayName ?? roleLabel}
                src={media?.src}
                imageType={media?.imageType ?? "INITIALS"}
                cropZoom={media?.cropZoom}
                cropX={media?.cropX}
                cropY={media?.cropY}
                rotation={media?.rotation}
                sizePx={44}
                roundedClass="rounded-full"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[var(--fg)]">
                  {user?.displayName ?? roleLabel}
                </p>
                <span
                  className={cn(
                    "mt-0.5 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold",
                    roleAccentClass
                  )}
                >
                  {roleLabel}
                </span>
              </div>
            </div>

            {primaryAction}

            <div className="pt-1 flex justify-center">
              <RoleSwitcher compact />
            </div>
          </div>

          {/* Section Navigation */}
          <nav
            aria-label={`${roleLabel} navigation`}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 space-y-0.5"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onTabChange(item.id)}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs font-bold transition-colors cursor-pointer",
                    active
                      ? "text-white shadow-xs"
                      : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                  )}
                  style={active ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                        active
                          ? "bg-white/20 text-white"
                          : "bg-[var(--surface-muted)] text-[var(--fg-muted)]"
                      )}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Shared Utility Links */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 space-y-0.5">
            <Link
              href="/account/profile"
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
            >
              <User className="h-3.5 w-3.5" /> Profile &amp; Password
            </Link>
            <Link
              href="/account/security"
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
            >
              <ShieldCheck className="h-3.5 w-3.5" /> Security &amp; 2FA
            </Link>
            <Link
              href="/ecosystem"
              className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
            >
              <Compass className="h-3.5 w-3.5" /> Ecosystem Hub
            </Link>
          </div>
        </aside>

        {/* Main Workspace Content */}
        <div className="min-w-0 flex-1 space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--border)] pb-4">
            <div className="space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
                {roleLabel} Workspace
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
                {title}
              </h1>
              <p className="text-xs sm:text-sm text-[var(--fg-muted)]">{subtitle}</p>
            </div>
            {headerActions && <div className="flex flex-wrap items-center gap-2 shrink-0">{headerActions}</div>}
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
