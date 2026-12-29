"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Check,
  Sparkles,
  Trophy,
  Megaphone,
  LayoutTemplate,
  Swords,
  ArrowLeft,
  ShieldCheck,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import { PackageCheckoutModal, type CheckoutPackageItem } from "@/components/package-checkout-modal";
import { RolePlansPanel } from "@/components/role-plans-panel";
import { useLocalAuth } from "@/lib/client-auth";
import { usePlatformStore } from "@/lib/platform-store";
import { SUBSCRIPTION_PLANS, getPlanByTier, type SubscriptionTier } from "@/services/subscriptions";
import { computeEffectiveCpcCents } from "@/services/cpc";
import { BANNER_RATIO_PRESETS } from "@/services/media";
import { formatUsdCents, cn } from "@/lib/utils";

export default function DashboardPlansPage() {
  return (
    <AuthGuard allowedRoles={["CREATOR", "USER"]}>
      <PlansCenterInner />
    </AuthGuard>
  );
}

function PlansCenterInner() {
  const { user } = useLocalAuth();
  const { platform, getSubscription, changeSubscriptionPlan } = usePlatformStore();
  const ownerEmail = user?.email ?? "creator@degepe.com";
  const sub = getSubscription(ownerEmail);
  const currentPlan = getPlanByTier(sub.tier);
  const [toast, setToast] = useState<string | null>(null);
  const [checkoutItem, setCheckoutItem] = useState<CheckoutPackageItem | null>(null);

  function selectBioTier(tier: SubscriptionTier) {
    const plan = getPlanByTier(tier);
    if (tier === "FREE" || plan.priceMonthlyUsdCents === 0) {
      changeSubscriptionPlan(ownerEmail, tier);
      setToast(`Switched Creator Bio plan to ${plan.name}.`);
      setTimeout(() => setToast(null), 2600);
      return;
    }
    setCheckoutItem({
      kind: "BIO_PLAN",
      id: `bio-${tier.toLowerCase()}`,
      tier,
      name: plan.name,
      priceUsdCents: plan.priceMonthlyUsdCents,
      billingLabel: "Monthly",
      description: plan.tagline,
      features: plan.features,
    });
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-10">
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}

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
            Every commercial plan, monthly Bio subscription, CPC credit pack, and display banner slot in one place.
          </p>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-xs">
          Active Bio Plan: <strong style={{ color: "var(--accent)" }}>{currentPlan.name}</strong> ({sub.status})
        </div>
      </div>

      {/* Admin-Managed Live Plans (Bio with Product/Course Limits, CPC & Promotions) */}
      <div className="space-y-8 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
        <RolePlansPanel
          category="BIO"
          ownerEmail={ownerEmail}
          ownerName={user?.displayName}
          heading="Live Bio & Creator Studio Plans"
          subheading="Includes enforced limits for Digital Products, Courses, Social Links, File Upload Size, and Platform Fee %. Managed live by Admin."
          onPlanSelected={(plan) => {
            const tierUpper = plan.slug.toUpperCase();
            if (tierUpper === "FREE" || tierUpper === "STARTER" || tierUpper === "PRO" || tierUpper === "UNLIMITED") {
              changeSubscriptionPlan(ownerEmail, tierUpper);
            }
          }}
        />
        <div className="border-t border-[var(--border)] pt-8">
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

      {/* 1. Creator Bio Subscriptions */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4" style={{ color: "var(--accent)" }} />
          <h2 className="text-lg font-bold text-[var(--fg)]">Creator Bio Subscriptions (Monthly)</h2>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {SUBSCRIPTION_PLANS.map((plan) => {
            const isCurrent = sub.tier === plan.id && sub.status === "ACTIVE";
            return (
              <div
                key={plan.id}
                className={cn(
                  "relative flex flex-col justify-between rounded-2xl border p-5 space-y-5",
                  plan.recommended
                    ? "border-[var(--accent)] bg-[var(--surface-tint-1)]"
                    : "border-[var(--border)] bg-[var(--surface)]"
                )}
              >
                {plan.recommended && (
                  <span
                    className="absolute -top-2.5 left-5 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    Recommended
                  </span>
                )}
                <div className="space-y-3">
                  <div className="min-h-[3.5rem]">
                    <h3 className="text-base font-bold text-[var(--fg)]">{plan.name}</h3>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">{plan.tagline}</p>
                  </div>
                  <p className="text-3xl font-extrabold tabular-nums text-[var(--fg)]">
                    {formatUsdCents(plan.priceMonthlyUsdCents, { compact: true })}
                    <span className="text-xs font-normal text-[var(--fg-muted)]"> / month</span>
                  </p>
                  <div className="rounded-xl bg-[var(--surface-muted)] px-3 py-1.5 text-xs font-semibold text-[var(--fg)]">
                    {plan.maxSocialAccounts === null
                      ? "Unlimited social accounts (fair usage)"
                      : `Up to ${plan.maxSocialAccounts} social account${plan.maxSocialAccounts === 1 ? "" : "s"}`}
                  </div>
                  <ul className="space-y-1.5 text-xs text-[var(--fg-muted)]">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 shrink-0 text-[#10B981] mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => selectBioTier(plan.id)}
                  className={cn(
                    "h-10 w-full rounded-xl text-xs font-bold cursor-pointer disabled:cursor-default",
                    isCurrent
                      ? "bg-[var(--surface-muted)] text-[var(--fg-muted)]"
                      : "text-white hover:opacity-90"
                  )}
                  style={!isCurrent ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  {isCurrent ? "Current Plan" : `Switch to ${plan.name}`}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Featured Creator CPC Packs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Megaphone className="h-4 w-4" style={{ color: "var(--accent)" }} />
            <h2 className="text-lg font-bold text-[var(--fg)]">Featured Creator CPC Campaigns (One-Time Credits)</h2>
          </div>
          <Link href="/dashboard?tab=cpc" className="text-xs font-semibold hover:underline" style={{ color: "var(--accent)" }}>
            Manage my campaigns →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {platform.cpcPackages.filter((p) => p.isActive).map((pkg) => (
            <div key={pkg.id} className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[var(--fg)]">{pkg.name}</h3>
                  {pkg.badge && (
                    <span className="rounded-md px-2 py-0.5 text-[10px] font-bold" style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}>
                      {pkg.badge}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-2xl font-extrabold tabular-nums text-[var(--fg)]">
                  {formatUsdCents(pkg.priceUsdCents, { compact: true })}
                </p>
                <p className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
                  {pkg.clickCredits.toLocaleString()} valid click credits
                </p>
                <p className="mt-1 text-[11px] text-[var(--fg-muted)]">
                  ~{computeEffectiveCpcCents(pkg.priceUsdCents, pkg.clickCredits)}¢ effective CPC · {pkg.description}
                </p>
              </div>
              <Link
                href="/dashboard?tab=cpc"
                className="inline-flex h-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)]"
              >
                Launch Campaign →
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Sponsored Leaderboard & Banner Advertising + Battle Sponsorships */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <Trophy className="h-5 w-5" style={{ color: "var(--accent)" }} />
          <h3 className="text-base font-bold text-[var(--fg)]">Sponsored Leaderboard</h3>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            Daily (max 1 day #1), Weekly, Monthly, and 3 Months (90 days · $1+ min) independent arenas. Active sponsored listings are excluded from People&apos;s Choice — Free and auto-shift to Free after expiry.
          </p>
          <Link href="/promote" className="inline-flex h-9 items-center rounded-xl px-4 text-xs font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>
            Promote Profile →
          </Link>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <LayoutTemplate className="h-5 w-5" style={{ color: "var(--accent)" }} />
          <h3 className="text-base font-bold text-[var(--fg)]">Homepage Banner Ads</h3>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            Responsive display banners, sidebar slots, and inline feed slots after every 10 ranks. Supports Smart Fit auto-scaling across {BANNER_RATIO_PRESETS.map((b) => b.id).join(", ")}.
          </p>
          <Link href="/contact?topic=banner-ads" className="inline-flex h-9 items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-semibold text-[var(--fg)]">
            Request Slot →
          </Link>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <Swords className="h-5 w-5" style={{ color: "var(--accent)" }} />
          <h3 className="text-base font-bold text-[var(--fg)]">Battle Sponsorships</h3>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            Sponsor free community tournaments &amp; events with transparent sponsor labels. Sponsorships never affect battle votes or matchmaking fairness.
          </p>
          <Link href="/contact?topic=battle-sponsorship" className="inline-flex h-9 items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-semibold text-[var(--fg)]">
            Inquire →
          </Link>
        </div>
      </div>

      {/* Policy Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 text-xs text-[var(--fg-muted)]">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" />
        <p>
          All monthly subscriptions and one-time ad packs are strictly separate from organic discovery and free voting. Excess Bio links are preserved (never deleted) if you downgrade. Live recurring billing activates once merchant credentials are configured in production.
        </p>
      </div>

      {checkoutItem && (
        <PackageCheckoutModal
          item={checkoutItem}
          onClose={() => setCheckoutItem(null)}
          onCompleted={({ pendingApproval }) => {
            setToast(
              pendingApproval
                ? "Payment submitted! Your Bio Plan will activate after Admin approval."
                : "Bio Plan activated successfully!"
            );
            setTimeout(() => setToast(null), 4000);
          }}
        />
      )}
    </div>
  );
}
