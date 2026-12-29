"use client";

import { useState, useEffect } from "react";
import { Check, Loader2, ShieldCheck, Sparkles } from "lucide-react";
import {
  BILLING_INTERVAL_LABELS,
  PLAN_CATEGORY_META,
  formatPlanPrice,
  type PlanCategory,
  type UnifiedPlanDef,
} from "@/lib/unified-plans";
import {
  useUnifiedPlans,
  readActiveRolePlanId,
  saveActiveRolePlanId,
} from "@/lib/use-unified-plans";
import { openRazorpayCheckout } from "@/lib/razorpay-client";
import { cn } from "@/lib/utils";

function fmtLimit(val: number | null | undefined, suffix = ""): string {
  if (val === null || val === undefined) return "Unlimited";
  return `${val.toLocaleString()}${suffix}`;
}

export function RolePlansPanel({
  category,
  ownerEmail,
  ownerName,
  heading,
  subheading,
  onPlanSelected,
}: {
  category: PlanCategory;
  ownerEmail: string;
  ownerName?: string;
  heading?: string;
  subheading?: string;
  onPlanSelected?: (plan: UnifiedPlanDef) => void;
}) {
  const { plans, loading } = useUnifiedPlans(category);
  const meta = PLAN_CATEGORY_META[category];
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    setActivePlanId(readActiveRolePlanId(category, ownerEmail));
  }, [category, ownerEmail]);

  const currentPlanId =
    activePlanId ||
    plans.find((p) => p.priceInrPaise === 0 && p.priceUsdCents === 0)?.id ||
    plans[0]?.id ||
    null;

  async function handleSelectPlan(plan: UnifiedPlanDef) {
    setNotice(null);
    const amountInr = plan.priceInrPaise;
    const isFree = amountInr <= 0 && plan.priceUsdCents <= 0;

    if (isFree) {
      saveActiveRolePlanId(category, ownerEmail, plan.id);
      setActivePlanId(plan.id);
      onPlanSelected?.(plan);
      setNotice({ ok: true, msg: `Switched to ${plan.name}.` });
      return;
    }

    setBusyId(plan.id);
    try {
      const purposeMap: Record<
        PlanCategory,
        "BIO_PLAN" | "CPC_CAMPAIGN" | "LEADERBOARD_SPONSORSHIP" | "BIO_PRODUCT" | "BIO_COURSE" | "GENERAL"
      > = {
        BIO: "BIO_PLAN",
        CPC: "CPC_CAMPAIGN",
        PROMOTION: "LEADERBOARD_SPONSORSHIP",
        BRAND: "GENERAL",
        AGENCY: "GENERAL",
        ADVERTISER: "CPC_CAMPAIGN",
      };

      const res = await openRazorpayCheckout({
        amountMinor: amountInr > 0 ? amountInr : Math.round(plan.priceUsdCents * 84.5),
        currency: "INR",
        purpose: purposeMap[category],
        itemTitle: `${plan.name} (${meta.shortLabel})`,
        itemRefId: plan.id,
        usdAmountCents: plan.priceUsdCents,
        payerName: ownerName || ownerEmail.split("@")[0],
        payerEmail: ownerEmail,
        description: plan.tagline,
      });

      if (!res.ok) {
        setNotice({ ok: false, msg: res.error || "Payment cancelled or failed." });
        return;
      }

      saveActiveRolePlanId(category, ownerEmail, plan.id);
      setActivePlanId(plan.id);
      onPlanSelected?.(plan);
      setNotice({
        ok: true,
        msg: `${plan.name} activated! Payment ref: ${res.paymentId || res.orderId || "verified"}`,
      });
    } catch {
      setNotice({ ok: false, msg: "Could not start checkout. Please try again." });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section className="space-y-4">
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
          {plans.map((plan) => {
            const isCurrent = currentPlanId === plan.id && category !== "CPC" && category !== "PROMOTION";
            return (
              <div
                key={plan.id}
                className={cn(
                  "relative flex flex-col justify-between rounded-2xl border p-5 space-y-4 transition",
                  plan.recommended
                    ? "bg-[var(--surface-tint-1)] shadow-sm"
                    : "border-[var(--border)] bg-[var(--surface)]"
                )}
                style={plan.recommended ? { borderColor: meta.accent } : undefined}
              >
                {plan.badge && (
                  <span
                    className="absolute -top-2.5 left-4 rounded-full px-2.5 py-0.5 text-[10px] font-bold text-white"
                    style={{ backgroundColor: meta.accent }}
                  >
                    {plan.badge}
                  </span>
                )}

                <div className="space-y-3">
                  <div>
                    <h3 className="text-base font-extrabold text-[var(--fg)]">{plan.name}</h3>
                    <p className="mt-0.5 text-xs text-[var(--fg-muted)]">{plan.tagline}</p>
                  </div>

                  <div>
                    <span className="text-3xl font-black text-[var(--fg)] tabular-nums">
                      {formatPlanPrice(plan, currency)}
                    </span>
                    <span className="ml-1 text-xs text-[var(--fg-muted)]">
                      {BILLING_INTERVAL_LABELS[plan.billingInterval]}
                    </span>
                  </div>

                  {/* Quick limit pills */}
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--surface-muted)] p-2.5 text-[11px]">
                    {category === "BIO" && (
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
                          <span className="text-[var(--fg-muted)]">Links: </span>
                          <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxSocialAccounts)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Fee: </span>
                          <strong className="text-[var(--fg)]">{plan.limits.platformFeePercent ?? 0}%</strong>
                        </div>
                      </>
                    )}
                    {category === "CPC" && (
                      <>
                        <div>
                          <span className="text-[var(--fg-muted)]">Clicks: </span>
                          <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.clickCredits)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Campaigns: </span>
                          <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxActiveCampaigns)}</strong>
                        </div>
                      </>
                    )}
                    {category === "PROMOTION" && (
                      <>
                        <div>
                          <span className="text-[var(--fg-muted)]">Duration: </span>
                          <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.durationDays, "d")}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Slots: </span>
                          <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxActiveCampaigns)}</strong>
                        </div>
                      </>
                    )}
                    {category === "BRAND" && (
                      <>
                        <div>
                          <span className="text-[var(--fg-muted)]">Campaigns: </span>
                          <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxActiveCampaigns)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Escrow Fee: </span>
                          <strong className="text-[var(--fg)]">{plan.limits.platformFeePercent ?? 0}%</strong>
                        </div>
                      </>
                    )}
                    {category === "AGENCY" && (
                      <>
                        <div>
                          <span className="text-[var(--fg-muted)]">Creators: </span>
                          <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxManagedCreators)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Agency Fee: </span>
                          <strong className="text-[var(--fg)]">{plan.limits.platformFeePercent ?? 0}%</strong>
                        </div>
                      </>
                    )}
                    {category === "ADVERTISER" && (
                      <>
                        <div>
                          <span className="text-[var(--fg-muted)]">Campaigns: </span>
                          <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxActiveCampaigns)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Impr.: </span>
                          <strong className="text-[var(--fg)]">{fmtLimit(plan.limits.maxImpressions)}</strong>
                        </div>
                      </>
                    )}
                  </div>

                  <ul className="space-y-1.5 text-xs text-[var(--fg-muted)]">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent || busyId === plan.id}
                  onClick={() => handleSelectPlan(plan)}
                  className={cn(
                    "inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition cursor-pointer disabled:cursor-default",
                    isCurrent
                      ? "bg-[var(--surface-muted)] text-[var(--fg-muted)]"
                      : "text-white hover:opacity-90"
                  )}
                  style={!isCurrent ? { backgroundColor: meta.accent } : undefined}
                >
                  {busyId === plan.id ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Opening Checkout...
                    </>
                  ) : isCurrent ? (
                    "Current Active Plan"
                  ) : (
                    plan.ctaLabel || `Choose ${plan.name}`
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-[var(--fg-muted)]">
        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
        Plans, pricing, and limits are managed live by Degepe Admin.
      </p>
    </section>
  );
}
