"use client";

import Link from "next/link";
import {
  Trophy,
  LayoutTemplate,
  Swords,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { RolePlansPanel } from "@/components/role-plans-panel";
import { useLocalAuth } from "@/lib/client-auth";
import { usePlatformStore } from "@/lib/platform-store";
import { BANNER_RATIO_PRESETS } from "@/services/media";
import { getPlanByTier, type SubscriptionTier } from "@/services/subscriptions";

export default function DashboardPlansPage() {
  return (
    <AuthGuard allowedRoles={["CREATOR", "USER"]}>
      <PlansCenterInner />
    </AuthGuard>
  );
}

function PlansCenterInner() {
  const { user } = useLocalAuth();
  const { getSubscription, changeSubscriptionPlan } = usePlatformStore();
  const ownerEmail = user?.email ?? "creator@degepe.com";
  const sub = getSubscription(ownerEmail);
  const currentPlan = getPlanByTier(sub.tier);

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-8 sm:px-6 space-y-10">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--fg)]">
            Plans &amp; Promotions Center
          </h1>
          <p className="text-sm text-[var(--fg-muted)]">
            Live admin-managed Bio plans (with Digital Product &amp; Course limits), CPC credit packs, and promotion boosts in one place.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs">
          Active Bio Plan:{" "}
          <strong style={{ color: "var(--accent)" }}>{currentPlan.name}</strong> ({sub.status})
        </div>
      </div>

      {/* Live Admin-Managed Bio, CPC & Promotion Plans */}
      <div className="space-y-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <RolePlansPanel
          category="BIO"
          ownerEmail={ownerEmail}
          ownerName={user?.displayName}
          activePlanSlug={sub.status === "ACTIVE" ? sub.tier : "FREE"}
          heading="Bio & Creator Studio Plans"
          subheading="Enforced limits for Digital Products, Courses, Social Links, File Upload Size, and Platform Fee %. Managed live by Admin."
          onPlanSelected={(plan) => {
            const tierUpper = plan.slug.toUpperCase();
            if (
              tierUpper === "FREE" ||
              tierUpper === "STARTER" ||
              tierUpper === "PRO" ||
              tierUpper === "UNLIMITED"
            ) {
              changeSubscriptionPlan(ownerEmail, tierUpper as SubscriptionTier);
            }
          }}
        />

        <div className="border-t border-[var(--border)] pt-8">
          <div className="mb-3 flex justify-end">
            <Link
              href="/dashboard?tab=cpc"
              className="text-xs font-semibold hover:underline"
              style={{ color: "var(--accent)" }}
            >
              Manage my CPC campaigns →
            </Link>
          </div>
          <RolePlansPanel
            category="CPC"
            ownerEmail={ownerEmail}
            ownerName={user?.displayName}
          />
        </div>

        <div className="border-t border-[var(--border)] pt-8">
          <RolePlansPanel
            category="PROMOTION"
            ownerEmail={ownerEmail}
            ownerName={user?.displayName}
          />
        </div>
      </div>

      {/* Sponsored Leaderboard & Banner Advertising + Battle Sponsorships */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <Trophy className="h-5 w-5" style={{ color: "var(--accent)" }} />
          <h3 className="text-base font-bold text-[var(--fg)]">Sponsored Leaderboard</h3>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            Daily (max 1 day #1), Weekly, Monthly, and 3 Months (90 days · $1+ min) independent arenas. Active sponsored listings are excluded from People&apos;s Choice — Free and auto-shift to Free after expiry.
          </p>
          <Link
            href="/promote"
            className="inline-flex h-9 items-center rounded-xl px-4 text-xs font-bold text-white"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Promote Profile →
          </Link>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <LayoutTemplate className="h-5 w-5" style={{ color: "var(--accent)" }} />
          <h3 className="text-base font-bold text-[var(--fg)]">Homepage Banner Ads</h3>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            Responsive display banners, sidebar slots, and inline feed slots after every 10 ranks. Supports Smart Fit auto-scaling across {BANNER_RATIO_PRESETS.map((b) => b.id).join(", ")}.
          </p>
          <Link
            href="/contact?topic=banner-ads"
            className="inline-flex h-9 items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-semibold text-[var(--fg)]"
          >
            Request Slot →
          </Link>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <Swords className="h-5 w-5" style={{ color: "var(--accent)" }} />
          <h3 className="text-base font-bold text-[var(--fg)]">Battle Sponsorships</h3>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            Sponsor free community tournaments &amp; events with transparent sponsor labels. Sponsorships never affect battle votes or matchmaking fairness.
          </p>
          <Link
            href="/contact?topic=battle-sponsorship"
            className="inline-flex h-9 items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-semibold text-[var(--fg)]"
          >
            Inquire →
          </Link>
        </div>
      </div>

      {/* Policy Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs text-[var(--fg-muted)]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" />
        <p>
          All monthly subscriptions and one-time ad packs are strictly separate from organic discovery and free voting. Excess Bio links, products, and courses are preserved (never deleted) if you downgrade.
        </p>
      </div>
    </div>
  );
}
