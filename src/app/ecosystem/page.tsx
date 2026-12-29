"use client";

import Link from "next/link";
import { VisualInfoGuide, PANEL_GUIDE_CONFIGS } from "@/components/visual-info-guide";
import {
  Compass,
  Trophy,
  Vote,
  Swords,
  Flame,
  ShoppingBag,
  Briefcase,
  Building2,
  Handshake,
  Link2,
  BarChart3,
  GraduationCap,
  CalendarDays,
  Users,
  Megaphone,
  Sparkles,
  Award,
  ArrowUpRight,
  GitCompare,
  Rocket,
  ShieldCheck,
} from "lucide-react";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import type { EcosystemModuleKey } from "@/services/ecosystem";

const MODULE_LINKS: Array<{
  key: EcosystemModuleKey;
  href: string;
  icon: typeof Compass;
}> = [
  { key: "discovery", href: "/creators", icon: Compass },
  { key: "sponsored_ranking", href: "/", icon: Trophy },
  { key: "peoples_choice", href: "/?tab=community", icon: Vote },
  { key: "battles", href: "/battles", icon: Swords },
  { key: "challenges", href: "/challenges", icon: Flame },
  { key: "marketplace", href: "/marketplace", icon: ShoppingBag },
  { key: "brand_campaigns", href: "/brand", icon: Briefcase },
  { key: "agency_panel", href: "/agency", icon: Building2 },
  { key: "collaborations", href: "/collaborations", icon: Handshake },
  { key: "bio_pages", href: "/bio/novapulse-ai", icon: Link2 },
  { key: "analytics", href: "/dashboard", icon: BarChart3 },
  { key: "academy", href: "/academy", icon: GraduationCap },
  { key: "jobs", href: "/jobs", icon: Briefcase },
  { key: "community", href: "/community", icon: Users },
  { key: "advertising", href: "/brand?tab=ads", icon: Megaphone },
  { key: "events", href: "/events", icon: CalendarDays },
  { key: "ai_assistant", href: "/ai-assistant", icon: Sparkles },
  { key: "awards", href: "/awards", icon: Award },
];

export default function EcosystemHubPage() {
  const { ecosystem } = useEcosystemStore();

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-8">
      <div className="space-y-2">
        <p
          className="text-xs font-extrabold uppercase tracking-wider"
          style={{ color: "var(--accent)" }}
        >
          {ecosystem.branding.vision}
        </p>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">
          {ecosystem.branding.platformName} Ecosystem
        </h1>
        <p className="max-w-3xl text-sm text-[var(--fg-muted)]">
          {ecosystem.branding.mission}
        </p>
      </div>

      <VisualInfoGuide config={PANEL_GUIDE_CONFIGS.ecosystem} />

      {/* Quick Growth Utilities */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Link
          href="/launchpad"
          className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:bg-[var(--surface-muted)] transition-colors"
        >
          <div className="flex items-center gap-3">
            <Rocket className="h-5 w-5" style={{ color: "var(--accent)" }} />
            <div>
              <p className="text-sm font-bold text-[var(--fg)]">Creator Launchpad</p>
              <p className="text-xs text-[var(--fg-muted)]">Free Creator of the Day &amp; Rising Stars</p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-[var(--fg-muted)]" />
        </Link>
        <Link
          href="/compare"
          className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:bg-[var(--surface-muted)] transition-colors"
        >
          <div className="flex items-center gap-3">
            <GitCompare className="h-5 w-5 text-emerald-500" />
            <div>
              <p className="text-sm font-bold text-[var(--fg)]">Creator Comparison</p>
              <p className="text-xs text-[var(--fg-muted)]">Compare 2–4 creators side by side</p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-[var(--fg-muted)]" />
        </Link>
        <Link
          href="/media-kit/novapulse-ai"
          className="flex items-center justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:bg-[var(--surface-muted)] transition-colors"
        >
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-violet-500" />
            <div>
              <p className="text-sm font-bold text-[var(--fg)]">Dynamic Media Kit</p>
              <p className="text-xs text-[var(--fg-muted)]">Shareable, printable &amp; transparent</p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-[var(--fg-muted)]" />
        </Link>
      </div>

      {/* All 18 Ecosystem Modules */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {MODULE_LINKS.map((m) => {
          const flag = ecosystem.featureFlags.find((f) => f.key === m.key);
          const Icon = m.icon;
          const enabled = flag?.enabled ?? true;
          return (
            <Link
              key={m.key}
              href={enabled ? m.href : "#"}
              aria-disabled={!enabled}
              className={`group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 transition-colors ${
                enabled ? "hover:bg-[var(--surface-muted)]" : "opacity-55 pointer-events-none"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent-soft)]"
                  style={{ color: "var(--accent)" }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                    !enabled
                      ? "bg-rose-500/10 text-rose-600"
                      : flag?.requiresExternalConfig
                        ? "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                        : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                  }`}
                >
                  {!enabled
                    ? "Disabled"
                    : flag?.requiresExternalConfig
                      ? "Local / Config Req."
                      : "Active"}
                </span>
              </div>
              <h2 className="mt-3 text-base font-bold text-[var(--fg)] flex items-center justify-between">
                <span>{flag?.label ?? m.key}</span>
                <ArrowUpRight className="h-4 w-4 text-[var(--fg-muted)] group-hover:text-[var(--fg)]" />
              </h2>
              <p className="mt-1 text-xs text-[var(--fg-muted)] leading-relaxed">
                {flag?.description}
              </p>
              {flag?.externalNote && (
                <p className="mt-2 text-[11px] font-medium text-amber-700 dark:text-amber-300">
                  Note: {flag.externalNote}
                </p>
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
