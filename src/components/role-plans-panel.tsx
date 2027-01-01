"use client";

import { useState, useEffect } from "react";
import { Check, Clock, Flame, Loader2, ShieldCheck, Sparkles, Tag } from "lucide-react";
import {
  BILLING_INTERVAL_LABELS,
  PLAN_CATEGORY_META,
  formatPlanPrice,
  formatRegularPlanPrice,
  getEffectivePlanPriceMinor,
  getPlanDiscountPercent,
  isPlanOfferActive,
  type PlanCategory,
  type UnifiedPlanDef,
} from "@/lib/unified-plans";
import {
  useUnifiedPlans,
  readActiveRolePlanId,
  saveActiveRolePlanId,
  resolvePlanIdFromSlugOrId,
  ACTIVE_PLAN_UPDATED_EVENT,
} from "@/lib/use-unified-plans";
import {
  PackageCheckoutModal,
  type CheckoutPackageItem,
} from "@/components/package-checkout-modal";
import { showGlobalNotice } from "@/lib/global-notice";
import { cn } from "@/lib/utils";

function fmtLimit(val: number | null | undefined, suffix = ""): string {
  if (val === null || val === undefined) return "Unlimited";
  return `${val.toLocaleString()}${suffix}`;
}

function formatOfferExpiry(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  try {
    return new Intl.DateTimeFormat("en-IN", {
      day: "numeric",
      month: "short",
      year: d.getFullYear() !== new Date().getFullYear() ? "numeric" : undefined,
    }).format(d);
  } catch {
    return null;
  }
}

/**
 * Shared plan card rendered identically across Creator, Business (Brand & Ads) & Agency panels
 * Promote panels, and the Admin Plans live preview.
 */
export function UnifiedPlanCard({
  plan,
  currency = "INR",
  isCurrent = false,
  busy = false,
  onSelect,
  previewOnly = false,
  footerSlot,
}: {
  plan: UnifiedPlanDef;
  currency?: "INR" | "USD";
  isCurrent?: boolean;
  busy?: boolean;
  onSelect?: (plan: UnifiedPlanDef) => void;
  previewOnly?: boolean;
  footerSlot?: React.ReactNode;
}) {
  const meta = PLAN_CATEGORY_META[plan.category];
  const offerActive = isPlanOfferActive(plan);
  const discountPct = getPlanDiscountPercent(plan, currency);
  const expiryLabel = offerActive ? formatOfferExpiry(plan.offerEndsAt) : null;

  return (
    <div
      className={cn(
        "relative flex flex-col justify-between rounded-2xl border p-5 space-y-4 transition-all",
        isCurrent
          ? "border-emerald-500 bg-emerald-500/[0.04] ring-1 ring-emerald-500/40 shadow-md"
          : plan.recommended
            ? "bg-[var(--surface-tint-1)] shadow-md"
            : "border-[var(--border)] bg-[var(--surface)] shadow-xs",
        !plan.isActive && "opacity-65 border-dashed"
      )}
      style={!isCurrent && plan.recommended ? { borderColor: meta.accent } : undefined}
    >
      {/* Top badges */}
      <div className="flex flex-wrap items-center gap-1.5 -mt-1">
        {isCurrent && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
            <Check className="h-2.5 w-2.5" /> Active Plan
          </span>
        )}
        {plan.badge && (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white"
            style={{ backgroundColor: meta.accent }}
          >
            {plan.badge}
          </span>
        )}
        {offerActive && (
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-2.5 py-0.5 text-[10px] font-bold text-white">
            <Flame className="h-2.5 w-2.5" />
            {plan.offerLabel || "Special Offer"}
            {discountPct > 0 ? ` · ${discountPct}% OFF` : ""}
          </span>
        )}
        {!plan.isActive && (
          <span className="rounded-full bg-zinc-500/20 px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
            Hidden
          </span>
        )}
      </div>

      <div className="space-y-3.5">
        <div>
          <h3 className="text-lg font-extrabold text-[var(--fg)] leading-tight">{plan.name}</h3>
          <p className="mt-1 text-xs text-[var(--fg-muted)] leading-relaxed">{plan.tagline}</p>
        </div>

        {/* Price Block (with strikethrough regular price when offer active) */}
        <div className="space-y-1">
          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-3xl font-black text-[var(--fg)] tabular-nums">
              {formatPlanPrice(plan, currency)}
            </span>
            {offerActive && discountPct > 0 && (
              <span className="text-sm font-semibold text-[var(--fg-muted)] line-through tabular-nums">
                {formatRegularPlanPrice(plan, currency)}
              </span>
            )}
            <span className="text-xs text-[var(--fg-muted)]">
              {BILLING_INTERVAL_LABELS[plan.billingInterval]}
            </span>
          </div>

          {offerActive && (discountPct > 0 || expiryLabel) && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              {discountPct > 0 && (
                <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                  <Tag className="h-3 w-3" /> Save {discountPct}%
                </span>
              )}
              {expiryLabel && (
                <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                  <Clock className="h-3 w-3" /> Offer ends {expiryLabel}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Category-specific limits summary */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3 text-[11px]">
          {plan.category === "BIO" && (
            <>
              <div>
                <span className="text-[var(--fg-muted)]">Products: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxDigitalProducts)}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Courses: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxCourses)}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Social Links: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxSocialAccounts)}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Platform Fee: </span>
                <strong className="text-[var(--fg)]">{plan.limits.platformFeePercent ?? 0}%</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Max Upload: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxFileSizeMb, " MB")}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Domain: </span>
                <strong className="text-[var(--fg)]">{plan.limits.allowsCustomDomain ? "Custom" : "Subpath"}</strong>
              </div>
            </>
          )}
          {plan.category === "CPC" && (
            <>
              <div>
                <span className="text-[var(--fg-muted)]">Click Credits: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.clickCredits)}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Campaigns: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxActiveCampaigns)}</strong>
              </div>
            </>
          )}
          {plan.category === "PROMOTION" && (
            <>
              <div>
                <span className="text-[var(--fg-muted)]">Duration: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.durationDays, " days")}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Active Slots: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxActiveCampaigns)}</strong>
              </div>
            </>
          )}
          {plan.category === "BRAND" && (
            <>
              <div>
                <span className="text-[var(--fg-muted)]">Campaigns: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxActiveCampaigns)}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Escrow Fee: </span>
                <strong className="text-[var(--fg)]">{plan.limits.platformFeePercent ?? 0}%</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Outreach/mo: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxMonthlyOutreach)}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Badge: </span>
                <strong className="text-[var(--fg)]">{plan.limits.verifiedBadgeIncluded ? "Verified" : "Standard"}</strong>
              </div>
            </>
          )}
          {plan.category === "AGENCY" && (
            <>
              <div>
                <span className="text-[var(--fg-muted)]">Roster: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxManagedCreators)}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Agency Fee: </span>
                <strong className="text-[var(--fg)]">{plan.limits.platformFeePercent ?? 0}%</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Team Seats: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxTeamSeats)}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Badge: </span>
                <strong className="text-[var(--fg)]">{plan.limits.verifiedBadgeIncluded ? "Verified" : "Standard"}</strong>
              </div>
            </>
          )}
          {plan.category === "ADVERTISER" && (
            <>
              <div>
                <span className="text-[var(--fg-muted)]">Campaigns: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxActiveCampaigns)}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Impressions: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxImpressions)}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Click Credits: </span>
                <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.clickCredits)}</strong>
              </div>
              <div>
                <span className="text-[var(--fg-muted)]">Formats: </span>
                <strong className="text-[var(--fg)]">{plan.limits.allowedAdFormats?.length || "All"}</strong>
              </div>
            </>
          )}
        </div>

        <ul className="space-y-1.5 text-xs text-[var(--fg-muted)]">
          {plan.features.map((f, idx) => (
            <li key={`${idx}-${f}`} className="flex items-start gap-2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </div>

      {footerSlot ? (
        footerSlot
      ) : (
        <button
          type="button"
          disabled={previewOnly || isCurrent || busy}
          onClick={() => onSelect?.(plan)}
          className={cn(
            "inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition cursor-pointer disabled:cursor-default",
            isCurrent
              ? "bg-[var(--surface-muted)] text-[var(--fg-muted)]"
              : "text-white hover:opacity-90"
          )}
          style={!isCurrent ? { backgroundColor: meta.accent } : undefined}
        >
          {busy ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" /> Opening Checkout...
            </>
          ) : isCurrent ? (
            "Current Active Plan"
          ) : (
            plan.ctaLabel || `Choose ${plan.name}`
          )}
        </button>
      )}
    </div>
  );
}

export function RolePlansPanel({
  category,
  ownerEmail,
  ownerName,
  heading,
  subheading,
  activePlanSlug,
  activePlanId: activePlanIdProp,
  onPlanSelected,
}: {
  category: PlanCategory;
  ownerEmail: string;
  ownerName?: string;
  heading?: string;
  subheading?: string;
  activePlanSlug?: string | null;
  activePlanId?: string | null;
  onPlanSelected?: (plan: UnifiedPlanDef) => void;
}) {
  const { plans, loading } = useUnifiedPlans(category);
  const meta = PLAN_CATEGORY_META[category];
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [storedActivePlanId, setStoredActivePlanId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; msg: string } | null>(null);
  const [pendingCheckout, setPendingCheckout] = useState<{
    plan: UnifiedPlanDef;
    item: CheckoutPackageItem;
  } | null>(null);

  useEffect(() => {
    const syncStored = () => {
      setStoredActivePlanId(readActiveRolePlanId(category, ownerEmail));
    };
    syncStored();
    window.addEventListener(ACTIVE_PLAN_UPDATED_EVENT, syncStored);
    window.addEventListener("storage", syncStored);
    return () => {
      window.removeEventListener(ACTIVE_PLAN_UPDATED_EVENT, syncStored);
      window.removeEventListener("storage", syncStored);
    };
  }, [category, ownerEmail]);

  const resolvedPropPlanId =
    resolvePlanIdFromSlugOrId(plans, category, activePlanIdProp) ||
    resolvePlanIdFromSlugOrId(plans, category, activePlanSlug);

  const resolvedStoredPlanId = resolvePlanIdFromSlugOrId(plans, category, storedActivePlanId);

  // Keep localStorage aligned whenever an authoritative prop (e.g. Bio subscription tier) specifies the active plan
  useEffect(() => {
    if (!ownerEmail || !resolvedPropPlanId) return;
    if (storedActivePlanId !== resolvedPropPlanId) {
      saveActiveRolePlanId(category, ownerEmail, resolvedPropPlanId);
      setStoredActivePlanId(resolvedPropPlanId);
    }
  }, [category, ownerEmail, resolvedPropPlanId, storedActivePlanId]);

  const currentPlanId =
    resolvedPropPlanId ||
    resolvedStoredPlanId ||
    plans.find((p) => getEffectivePlanPriceMinor(p, "INR") === 0 && getEffectivePlanPriceMinor(p, "USD") === 0)?.id ||
    plans[0]?.id ||
    null;

  function setActivePlanId(nextId: string | null) {
    setStoredActivePlanId(nextId);
  }

  function resolveTierFromSlug(slug: string): "FREE" | "STARTER" | "PRO" | "UNLIMITED" {
    const up = slug.toUpperCase();
    if (up === "FREE" || up === "STARTER" || up === "PRO" || up === "UNLIMITED") {
      return up;
    }
    return "PRO";
  }

  function handleSelectPlan(plan: UnifiedPlanDef) {
    setNotice(null);
    const effectiveInrPaise = getEffectivePlanPriceMinor(plan, "INR");
    const effectiveUsdCents = getEffectivePlanPriceMinor(plan, "USD");
    const isFree = effectiveInrPaise <= 0 && effectiveUsdCents <= 0;

    if (isFree) {
      saveActiveRolePlanId(category, ownerEmail, plan.id);
      setActivePlanId(plan.id);
      onPlanSelected?.(plan);
      const msg = `Switched to ${plan.name}.`;
      setNotice({ ok: true, msg });
      showGlobalNotice("success", msg, "Plan Updated");
      return;
    }

    const priceUsdCents =
      effectiveUsdCents > 0
        ? effectiveUsdCents
        : Math.max(100, Math.round((effectiveInrPaise / 100 / 84.5) * 100));
    const offerTag = isPlanOfferActive(plan) && plan.offerLabel ? ` · ${plan.offerLabel}` : "";
    const billingLabel = `${BILLING_INTERVAL_LABELS[plan.billingInterval] || "One-time"}${offerTag}`;

    const item: CheckoutPackageItem =
      category === "CPC"
        ? {
            kind: "CPC_CAMPAIGN",
            planCategory: category,
            id: plan.id,
            name: `${plan.name} (${meta.shortLabel})`,
            priceUsdCents,
            clickCredits: plan.limits.clickCredits ?? 100,
            billingLabel,
            description: plan.tagline,
            features: plan.features,
          }
        : {
            kind: "BIO_PLAN",
            planCategory: category,
            id: plan.id,
            tier: resolveTierFromSlug(plan.slug),
            name: `${plan.name} (${meta.shortLabel})`,
            priceUsdCents,
            billingLabel,
            description: plan.tagline,
            features: plan.features,
          };

    // Route through the full checkout modal (summary, coupon, currency, gateway, tax, invoice)
    // instead of popping open Razorpay directly.
    setBusyId(plan.id);
    setPendingCheckout({ plan, item });
    setBusyId(null);
  }

  return (
    <section className="space-y-4">
      {pendingCheckout && (
        <PackageCheckoutModal
          item={pendingCheckout.item}
          onClose={() => setPendingCheckout(null)}
          onCompleted={({ tx, pendingApproval }) => {
            const paidPlan = pendingCheckout.plan;
            saveActiveRolePlanId(category, ownerEmail, paidPlan.id);
            setActivePlanId(paidPlan.id);
            onPlanSelected?.(paidPlan);
            const msg = pendingApproval
              ? `Order submitted for ${paidPlan.name} (Invoice ${tx.invoiceNumber}). Pending verification.`
              : `${paidPlan.name} activated! Invoice ${tx.invoiceNumber} is ready to download.`;
            setNotice({ ok: true, msg });
            showGlobalNotice(
              "success",
              msg,
              pendingApproval ? "Checkout Submitted" : "Plan Activated!"
            );
          }}
        />
      )}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: meta.accent }}>
            <Sparkles className="h-3.5 w-3.5" /> {meta.shortLabel}
          </p>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[var(--fg)]">
            {heading || meta.label}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--fg-muted)] max-w-2xl">
            {subheading || meta.description}
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-xs font-bold">
          {(["INR", "USD"] as const).map((cur) => (
            <button
              key={cur}
              type="button"
              onClick={() => setCurrency(cur)}
              className={cn(
                "rounded-lg px-3 py-1 cursor-pointer transition",
                currency === cur
                  ? "text-white"
                  : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
              )}
              style={currency === cur ? { backgroundColor: meta.accent } : undefined}
            >
              {cur}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div
          className={cn(
            "rounded-xl border px-4 py-2.5 text-xs font-semibold",
            notice.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          )}
        >
          {notice.msg}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-10 text-xs text-[var(--fg-muted)]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading live plans...
        </div>
      ) : (
        <div
          className={cn(
            "grid gap-4",
            plans.length >= 4
              ? "md:grid-cols-2 xl:grid-cols-4"
              : plans.length === 3
                ? "md:grid-cols-3"
                : "md:grid-cols-2"
          )}
        >
          {plans.map((plan) => (
            <UnifiedPlanCard
              key={plan.id}
              plan={plan}
              currency={currency}
              isCurrent={currentPlanId === plan.id && category !== "CPC" && category !== "PROMOTION"}
              busy={busyId === plan.id}
              onSelect={handleSelectPlan}
            />
          ))}
        </div>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
        Plans, special offer prices, and limits are managed live by Degepe Admin.
      </p>
    </section>
  );
}
