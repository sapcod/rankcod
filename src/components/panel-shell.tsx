"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { User, ShieldCheck, Compass } from "lucide-react";
import { CreatorAvatar } from "@/components/creator-media";
import { useLocalAuth } from "@/lib/client-auth";
import { usePlatformStore } from "@/lib/platform-store";
import { VisualInfoGuide, PANEL_GUIDE_CONFIGS } from "@/components/visual-info-guide";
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
  hideUtilityLinks?: boolean;
  avatarSrc?: string;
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
  hideUtilityLinks = false,
  avatarSrc,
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
        {/* Shared Sticky Left Workspace Sidebar — Aligned Across Every Panel */}
        <aside className="w-full lg:w-[252px] shrink-0 space-y-3 lg:sticky lg:top-20">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
            <div className="flex items-center gap-3 min-w-0">
              <CreatorAvatar
                name={user?.displayName ?? roleLabel}
                src={avatarSrc ?? media?.src}
                imageType={avatarSrc ? "PHOTO" : (media?.imageType ?? "INITIALS")}
                cropZoom={avatarSrc ? 1 : media?.cropZoom}
                cropX={avatarSrc ? 50 : media?.cropX}
                cropY={avatarSrc ? 50 : media?.cropY}
                rotation={avatarSrc ? 0 : media?.rotation}
                sizePx={46}
                roundedClass="rounded-full"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-extrabold text-[var(--fg)]">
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
          </div>

          {/* Section Navigation */}
          <nav
            aria-label={`${roleLabel} navigation`}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 flex flex-col gap-1"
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
                    "flex w-full h-10 items-center justify-between gap-2 rounded-xl px-3 text-xs font-bold transition-colors cursor-pointer",
                    active
                      ? "text-white shadow-xs"
                      : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
                  )}
                  style={active ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={cn(
                        "rounded-md px-1.5 py-0.5 text-[10px] font-bold tabular-nums shrink-0",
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
          {!hideUtilityLinks && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 flex flex-col gap-0.5">
              <Link
                href="/account/profile"
                className="flex h-9 items-center gap-2.5 rounded-xl px-3 text-xs font-bold text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
              >
                <User className="h-4 w-4 shrink-0" /> Profile &amp; Password
              </Link>
              <Link
                href="/account/security"
                className="flex h-9 items-center gap-2.5 rounded-xl px-3 text-xs font-bold text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
              >
                <ShieldCheck className="h-4 w-4 shrink-0" /> Security &amp; 2FA
              </Link>
              <Link
                href="/ecosystem"
                className="flex h-9 items-center gap-2.5 rounded-xl px-3 text-xs font-bold text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
              >
                <Compass className="h-4 w-4 shrink-0" /> Ecosystem Hub
              </Link>
            </div>
          )}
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

          {(() => {
            const roleKey = roleLabel.toLowerCase();
            const guideConfig = roleKey.includes("super")
              ? PANEL_GUIDE_CONFIGS["super-admin"]
              : roleKey.includes("brand")
                ? PANEL_GUIDE_CONFIGS.brand
                : roleKey.includes("agency")
                  ? PANEL_GUIDE_CONFIGS.agency
                  : roleKey.includes("advertiser")
                    ? PANEL_GUIDE_CONFIGS.advertiser
                    : roleKey.includes("staff") || roleKey.includes("moderator")
                      ? PANEL_GUIDE_CONFIGS.staff
                      : undefined;
            return guideConfig ? <VisualInfoGuide config={guideConfig} /> : null;
          })()}

          {children}
        </div>
      </div>
    </div>
  );
}
