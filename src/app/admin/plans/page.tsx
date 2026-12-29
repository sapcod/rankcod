"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Layers,
  Eye,
  EyeOff,
  Star,
  ExternalLink,
  X,
  Save,
  PackageCheck,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import {
  ALL_PLAN_CATEGORIES,
  BILLING_INTERVAL_LABELS,
  PLAN_CATEGORY_META,
  formatPlanPrice,
  type PlanBillingInterval,
  type PlanCategory,
  type PlanLimits,
  type UnifiedPlanDef,
} from "@/lib/unified-plans";
import { notifyUnifiedPlansUpdated } from "@/lib/use-unified-plans";
import { cn } from "@/lib/utils";

export default function AdminPlansPage() {
  return (
    <AuthGuard allowedRoles={["SUPER_ADMIN", "ADMIN"]}>
      <AdminPlansInner />
    </AuthGuard>
  );
}

interface DraftPlan {
  id?: string;
  slug: string;
  category: PlanCategory;
  name: string;
  tagline: string;
  badge: string;
  priceUsdDollars: string;
  priceInrRupees: string;
  billingInterval: PlanBillingInterval;
  recommended: boolean;
  isActive: boolean;
  sortOrder: string;
  featuresText: string;
  ctaLabel: string;
  limits: PlanLimits;
}

function planToDraft(plan: UnifiedPlanDef): DraftPlan {
  return {
    id: plan.id,
    slug: plan.slug,
    category: plan.category,
    name: plan.name,
    tagline: plan.tagline,
    badge: plan.badge || "",
    priceUsdDollars: String(plan.priceUsdCents / 100),
    priceInrRupees: String(plan.priceInrPaise / 100),
    billingInterval: plan.billingInterval,
    recommended: plan.recommended,
    isActive: plan.isActive,
    sortOrder: String(plan.sortOrder),
    featuresText: plan.features.join("\n"),
    ctaLabel: plan.ctaLabel || "",
    limits: { ...plan.limits },
  };
}

function emptyDraft(category: PlanCategory, nextOrder: number): DraftPlan {
  return {
    slug: "",
    category,
    name: "",
    tagline: "",
    badge: "",
    priceUsdDollars: "0",
    priceInrRupees: "0",
    billingInterval: category === "CPC" ? "ONE_TIME" : "MONTHLY",
    recommended: false,
    isActive: true,
    sortOrder: String(nextOrder),
    featuresText: "",
    ctaLabel: "Choose Plan",
    limits:
      category === "BIO"
        ? {
            maxSocialAccounts: 5,
            maxDigitalProducts: 5,
            maxCourses: 2,
            maxTotalOffers: 7,
            maxFileSizeMb: 50,
            platformFeePercent: 5,
            allowsPaidSelling: true,
            allowsCustomDomain: false,
            allowsRemoveBranding: false,
            allowsAutomation: false,
          }
        : category === "CPC"
          ? { clickCredits: 250, maxActiveCampaigns: 2 }
          : category === "PROMOTION"
            ? { durationDays: 7, maxActiveCampaigns: 1 }
            : category === "BRAND"
              ? {
                  maxActiveCampaigns: 5,
                  maxMonthlyOutreach: 25,
                  maxTeamSeats: 2,
                  platformFeePercent: 5,
                  verifiedBadgeIncluded: false,
                }
              : category === "AGENCY"
                ? {
                    maxManagedCreators: 10,
                    maxTeamSeats: 5,
                    maxActiveCampaigns: 10,
                    platformFeePercent: 3,
                    verifiedBadgeIncluded: false,
                  }
                : {
                    maxActiveCampaigns: 3,
                    maxImpressions: 50000,
                    clickCredits: 500,
                  },
  };
}

function formatLimitVal(val: number | null | undefined, suffix = ""): string {
  if (val === null || val === undefined) return "Unlimited";
  return `${val.toLocaleString()}${suffix}`;
}

function AdminPlansInner() {
  const [plans, setPlans] = useState<UnifiedPlanDef[]>([]);
  const [source, setSource] = useState<"database" | "defaults">("defaults");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<PlanCategory | "ALL">("ALL");
  const [currencyView, setCurrencyView] = useState<"INR" | "USD">("INR");
  const [notice, setNotice] = useState<{ ok: boolean; msg: string } | null>(null);
  const [editing, setEditing] = useState<DraftPlan | null>(null);

  async function loadPlans() {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/admin/plans", {
        credentials: "include",
        cache: "no-store",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        source?: "database" | "defaults";
        plans?: UnifiedPlanDef[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, msg: data.error || "Could not load plans." });
        return;
      }
      setPlans(data.plans || []);
      setSource(data.source || "defaults");
    } catch {
      setNotice({ ok: false, msg: "Network error loading plans." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPlans();
  }, []);

  const filteredPlans = useMemo(() => {
    const list =
      categoryFilter === "ALL"
        ? plans
        : plans.filter((p) => p.category === categoryFilter);
    return [...list].sort((a, b) =>
      a.category === b.category
        ? a.sortOrder - b.sortOrder
        : ALL_PLAN_CATEGORIES.indexOf(a.category) - ALL_PLAN_CATEGORIES.indexOf(b.category)
    );
  }, [plans, categoryFilter]);

  const countsByCat = useMemo(() => {
    const map: Record<string, number> = { ALL: plans.length };
    for (const c of ALL_PLAN_CATEGORIES) {
      map[c] = plans.filter((p) => p.category === c).length;
    }
    return map;
  }, [plans]);

  async function handleSavePlan(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setNotice(null);

    try {
      const payload = {
        id: editing.id,
        slug:
          editing.slug.trim() ||
          editing.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""),
        category: editing.category,
        name: editing.name.trim(),
        tagline: editing.tagline.trim(),
        badge: editing.badge.trim() || undefined,
        priceUsdCents: Math.max(0, Math.round(Number(editing.priceUsdDollars || 0) * 100)),
        priceInrPaise: Math.max(0, Math.round(Number(editing.priceInrRupees || 0) * 100)),
        billingInterval: editing.billingInterval,
        recommended: editing.recommended,
        isActive: editing.isActive,
        sortOrder: Math.max(0, Math.round(Number(editing.sortOrder || 1))),
        features: editing.featuresText
          .split("\n")
          .map((f) => f.trim())
          .filter(Boolean),
        ctaLabel: editing.ctaLabel.trim() || undefined,
        limits: editing.limits,
      };

      const isUpdate = Boolean(editing.id);
      const res = await fetch("/api/v1/admin/plans", {
        method: isUpdate ? "PUT" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        plans?: UnifiedPlanDef[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, msg: data.error || "Failed to save plan." });
        return;
      }

      setPlans(data.plans || []);
      setSource("database");
      setEditing(null);
      notifyUnifiedPlansUpdated();
      setNotice({
        ok: true,
        msg: isUpdate ? `Updated "${payload.name}" successfully!` : `Created "${payload.name}" successfully!`,
      });
    } catch {
      setNotice({ ok: false, msg: "Network error while saving plan." });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleActive(plan: UnifiedPlanDef) {
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/plans", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...plan, isActive: !plan.isActive }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        plans?: UnifiedPlanDef[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, msg: data.error || "Failed to toggle plan status." });
        return;
      }
      setPlans(data.plans || []);
      setSource("database");
      notifyUnifiedPlansUpdated();
      setNotice({
        ok: true,
        msg: `"${plan.name}" is now ${!plan.isActive ? "Active" : "Hidden"}.`,
      });
    } catch {
      setNotice({ ok: false, msg: "Network error toggling plan." });
    }
  }

  async function handleDeletePlan(plan: UnifiedPlanDef) {
    if (!window.confirm(`Delete plan "${plan.name}" (${PLAN_CATEGORY_META[plan.category].shortLabel})?`)) {
      return;
    }
    setNotice(null);
    try {
      const res = await fetch(`/api/v1/admin/plans?id=${encodeURIComponent(plan.id)}`, {
        method: "DELETE",
        credentials: "include",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        plans?: UnifiedPlanDef[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, msg: data.error || "Failed to delete plan." });
        return;
      }
      setPlans(data.plans || []);
      setSource("database");
      notifyUnifiedPlansUpdated();
      setNotice({ ok: true, msg: `Deleted "${plan.name}".` });
    } catch {
      setNotice({ ok: false, msg: "Network error deleting plan." });
    }
  }

  async function handleResetDefaults() {
    if (
      !window.confirm(
        "Reset ALL plans (Bio, CPC, Promotion, Brand, Agency, Advertiser) back to recommended defaults?"
      )
    ) {
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/v1/admin/plans", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_defaults" }),
      });
      const data = (await res.json()) as { ok?: boolean; plans?: UnifiedPlanDef[]; error?: string };
      if (!res.ok || !data.ok) {
        setNotice({ ok: false, msg: data.error || "Could not reset plans." });
        return;
      }
      setPlans(data.plans || []);
      setSource("database");
      notifyUnifiedPlansUpdated();
      setNotice({ ok: true, msg: "All plans reset to default catalog and saved to database!" });
    } catch {
      setNotice({ ok: false, msg: "Network error resetting plans." });
    } finally {
      setSaving(false);
    }
  }

  function updateLimit<K extends keyof PlanLimits>(key: K, value: PlanLimits[K]) {
    setEditing((prev) => (prev ? { ...prev, limits: { ...prev.limits, [key]: value } } : prev));
  }

  const activeCount = plans.filter((p) => p.isActive).length;

  return (
    <div className="mx-auto w-full max-w-[1380px] px-4 py-7 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Panel
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
              All Plans &amp; Limits Manager
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              <PackageCheck className="h-3.5 w-3.5" />
              {source === "database" ? "Live (Database)" : "Defaults (Save to persist)"}
            </span>
          </div>
          <p className="text-sm text-[var(--fg-muted)] max-w-2xl">
            Manage Bio Plans (with Digital Product &amp; Course limits), CPC Campaigns, Promotions, Brand Deals, Agency Plans, and Advertiser Plans from one dedicated admin page.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1 text-xs font-bold">
            {(["INR", "USD"] as const).map((cur) => (
              <button
                key={cur}
                type="button"
                onClick={() => setCurrencyView(cur)}
                className={cn(
                  "rounded-lg px-3 py-1.5 cursor-pointer transition",
                  currencyView === cur
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                )}
              >
                {cur}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={saving}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
          </button>

          <button
            type="button"
            onClick={() => {
              const cat = categoryFilter === "ALL" ? "BIO" : categoryFilter;
              setEditing(emptyDraft(cat, (countsByCat[cat] || 0) + 1));
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> New Plan
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Total Plans</p>
          <p className="mt-1 text-2xl font-extrabold text-[var(--fg)] tabular-nums">{plans.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Active Plans</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600 tabular-nums">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Bio Plans (Prod/Course Caps)</p>
          <p className="mt-1 text-2xl font-extrabold text-[#2563EB] tabular-nums">{countsByCat.BIO || 0}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Categories Covered</p>
          <p className="mt-1 text-2xl font-extrabold text-[var(--fg)] tabular-nums">6 / 6</p>
        </div>
      </div>

      {notice && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-sm",
            notice.ok
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300"
          )}
        >
          {notice.ok ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{notice.msg}</span>
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setCategoryFilter("ALL")}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold cursor-pointer transition",
            categoryFilter === "ALL"
              ? "border-transparent bg-[var(--fg)] text-[var(--bg)]"
              : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
          )}
        >
          <Layers className="h-3.5 w-3.5" /> All ({countsByCat.ALL || 0})
        </button>
        {ALL_PLAN_CATEGORIES.map((cat) => {
          const meta = PLAN_CATEGORY_META[cat];
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-bold cursor-pointer transition",
                active
                  ? "border-transparent text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              )}
              style={active ? { backgroundColor: meta.accent } : undefined}
            >
              {meta.shortLabel} ({countsByCat[cat] || 0})
            </button>
          );
        })}
      </div>

      {/* Category Context Banner */}
      {categoryFilter !== "ALL" && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-5 py-3.5 text-xs">
          <div>
            <p className="font-bold text-[var(--fg)]">{PLAN_CATEGORY_META[categoryFilter].label}</p>
            <p className="text-[var(--fg-muted)]">{PLAN_CATEGORY_META[categoryFilter].description}</p>
          </div>
          <Link
            href={PLAN_CATEGORY_META[categoryFilter].panelHref}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-semibold text-[var(--fg)] hover:border-[var(--accent)]"
          >
            Preview in {PLAN_CATEGORY_META[categoryFilter].panelLabel} <ExternalLink className="h-3 w-3" />
          </Link>
        </div>
      )}

      {/* Plans Grid */}
      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-16 text-sm text-[var(--fg-muted)]">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading plans catalog...
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-3">
          <p className="text-sm font-semibold text-[var(--fg)]">No plans in this category yet.</p>
          <button
            type="button"
            onClick={() => {
              const cat = categoryFilter === "ALL" ? "BIO" : categoryFilter;
              setEditing(emptyDraft(cat, 1));
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 text-xs font-bold text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Create First Plan
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredPlans.map((plan) => {
            const meta = PLAN_CATEGORY_META[plan.category];
            return (
              <div
                key={plan.id}
                className={cn(
                  "flex flex-col justify-between rounded-2xl border bg-[var(--surface)] p-5 space-y-4 transition",
                  plan.isActive ? "border-[var(--border)]" : "border-dashed border-[var(--border)] opacity-65"
                )}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="rounded-md px-2 py-0.5 text-[10px] font-bold text-white"
                          style={{ backgroundColor: meta.accent }}
                        >
                          {meta.shortLabel}
                        </span>
                        {plan.recommended && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600">
                            <Star className="h-2.5 w-2.5" /> Recommended
                          </span>
                        )}
                        {!plan.isActive && (
                          <span className="rounded-md bg-zinc-500/20 px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
                            Hidden
                          </span>
                        )}
                      </div>
                      <h3 className="text-base font-extrabold text-[var(--fg)]">{plan.name}</h3>
                      <p className="text-[11px] font-mono text-[var(--fg-muted)]">slug: {plan.slug}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xl font-black text-[var(--fg)] tabular-nums">
                        {formatPlanPrice(plan, currencyView)}
                      </p>
                      <p className="text-[10px] text-[var(--fg-muted)]">
                        {BILLING_INTERVAL_LABELS[plan.billingInterval]}
                      </p>
                      <p className="text-[10px] text-[var(--fg-muted)]">
                        {currencyView === "INR"
                          ? `USD: ${formatPlanPrice(plan, "USD")}`
                          : `INR: ${formatPlanPrice(plan, "INR")}`}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{plan.tagline}</p>

                  {/* Category-specific limits summary */}
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[var(--bg)] p-3 text-[11px]">
                    {plan.category === "BIO" && (
                      <>
                        <div>
                          <span className="text-[var(--fg-muted)]">Digital Products: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.maxDigitalProducts)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Courses: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.maxCourses)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Social Links: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.maxSocialAccounts)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Platform Fee: </span>
                          <strong className="text-[var(--fg)]">{plan.limits.platformFeePercent ?? 0}%</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Max Upload: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.maxFileSizeMb, " MB")}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Custom Domain: </span>
                          <strong className="text-[var(--fg)]">{plan.limits.allowsCustomDomain ? "Yes" : "No"}</strong>
                        </div>
                      </>
                    )}
                    {plan.category === "CPC" && (
                      <>
                        <div>
                          <span className="text-[var(--fg-muted)]">Click Credits: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.clickCredits)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Max Campaigns: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.maxActiveCampaigns)}</strong>
                        </div>
                      </>
                    )}
                    {plan.category === "PROMOTION" && (
                      <>
                        <div>
                          <span className="text-[var(--fg-muted)]">Duration: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.durationDays, " days")}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Active Slots: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.maxActiveCampaigns)}</strong>
                        </div>
                      </>
                    )}
                    {plan.category === "BRAND" && (
                      <>
                        <div>
                          <span className="text-[var(--fg-muted)]">Campaigns: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.maxActiveCampaigns)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Escrow Fee: </span>
                          <strong className="text-[var(--fg)]">{plan.limits.platformFeePercent ?? 0}%</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Outreach/mo: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.maxMonthlyOutreach)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Verified Badge: </span>
                          <strong className="text-[var(--fg)]">{plan.limits.verifiedBadgeIncluded ? "Yes" : "No"}</strong>
                        </div>
                      </>
                    )}
                    {plan.category === "AGENCY" && (
                      <>
                        <div>
                          <span className="text-[var(--fg-muted)]">Roster Size: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.maxManagedCreators)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Agency Fee: </span>
                          <strong className="text-[var(--fg)]">{plan.limits.platformFeePercent ?? 0}%</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Team Seats: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.maxTeamSeats)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Verified Badge: </span>
                          <strong className="text-[var(--fg)]">{plan.limits.verifiedBadgeIncluded ? "Yes" : "No"}</strong>
                        </div>
                      </>
                    )}
                    {plan.category === "ADVERTISER" && (
                      <>
                        <div>
                          <span className="text-[var(--fg-muted)]">Ad Campaigns: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.maxActiveCampaigns)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Impressions: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.maxImpressions)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Click Credits: </span>
                          <strong className="text-[var(--fg)]">{formatLimitVal(plan.limits.clickCredits)}</strong>
                        </div>
                        <div>
                          <span className="text-[var(--fg-muted)]">Formats: </span>
                          <strong className="text-[var(--fg)]">{plan.limits.allowedAdFormats?.length || "All"}</strong>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Action buttons */}
                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
                  <button
                    type="button"
                    onClick={() => setEditing(planToDraft(plan))}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToggleActive(plan)}
                    className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                    title={plan.isActive ? "Hide plan" : "Activate plan"}
                  >
                    {plan.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePlan(plan)}
                    className="inline-flex h-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/20 cursor-pointer"
                    title="Delete plan"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE / EDIT PLAN MODAL */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSavePlan}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
              <div>
                <h2 className="text-lg font-extrabold text-[var(--fg)]">
                  {editing.id ? `Edit Plan: ${editing.name}` : "Create New Plan"}
                </h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  Changes sync immediately to MySQL and appear inside the corresponding user panel.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-xl p-1.5 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                Category
                <select
                  value={editing.category}
                  onChange={(e) =>
                    setEditing((prev) =>
                      prev ? { ...prev, category: e.target.value as PlanCategory } : prev
                    )
                  }
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                >
                  {ALL_PLAN_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {PLAN_CATEGORY_META[c].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                Billing Interval
                <select
                  value={editing.billingInterval}
                  onChange={(e) =>
                    setEditing((prev) =>
                      prev
                        ? { ...prev, billingInterval: e.target.value as PlanBillingInterval }
                        : prev
                    )
                  }
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                >
                  <option value="MONTHLY">Monthly</option>
                  <option value="QUARTERLY">Quarterly (3 Months)</option>
                  <option value="ANNUAL">Annual</option>
                  <option value="ONE_TIME">One-Time</option>
                </select>
              </label>

              <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                Plan Name
                <input
                  required
                  value={editing.name}
                  onChange={(e) =>
                    setEditing((prev) => (prev ? { ...prev, name: e.target.value } : prev))
                  }
                  placeholder="e.g. Bio Pro"
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                Slug / Tier Key
                <input
                  required
                  value={editing.slug}
                  onChange={(e) =>
                    setEditing((prev) => (prev ? { ...prev, slug: e.target.value } : prev))
                  }
                  placeholder="e.g. PRO"
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-mono"
                />
              </label>

              <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                Price (INR ₹)
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={editing.priceInrRupees}
                  onChange={(e) =>
                    setEditing((prev) =>
                      prev ? { ...prev, priceInrRupees: e.target.value } : prev
                    )
                  }
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                Price (USD $)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={editing.priceUsdDollars}
                  onChange={(e) =>
                    setEditing((prev) =>
                      prev ? { ...prev, priceUsdDollars: e.target.value } : prev
                    )
                  }
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                Badge (Optional)
                <input
                  value={editing.badge}
                  onChange={(e) =>
                    setEditing((prev) => (prev ? { ...prev, badge: e.target.value } : prev))
                  }
                  placeholder="Most Popular"
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                />
              </label>

              <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                Sort Order
                <input
                  type="number"
                  min="0"
                  value={editing.sortOrder}
                  onChange={(e) =>
                    setEditing((prev) => (prev ? { ...prev, sortOrder: e.target.value } : prev))
                  }
                  className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs font-semibold text-[var(--fg)]">
              Tagline
              <input
                value={editing.tagline}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, tagline: e.target.value } : prev))
                }
                placeholder="Short description shown under the plan name..."
                className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
              />
            </label>

            {/* Category-Specific Limitations */}
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                Plan Limitations &amp; Quotas (leave blank = Unlimited)
              </p>

              <div className="grid gap-3 sm:grid-cols-3">
                {editing.category === "BIO" && (
                  <>
                    <LimitNumberInput
                      label="Max Digital Products"
                      value={editing.limits.maxDigitalProducts}
                      onChange={(v) => updateLimit("maxDigitalProducts", v)}
                    />
                    <LimitNumberInput
                      label="Max Courses"
                      value={editing.limits.maxCourses}
                      onChange={(v) => updateLimit("maxCourses", v)}
                    />
                    <LimitNumberInput
                      label="Max Total Offers"
                      value={editing.limits.maxTotalOffers}
                      onChange={(v) => updateLimit("maxTotalOffers", v)}
                    />
                    <LimitNumberInput
                      label="Max Social Accounts"
                      value={editing.limits.maxSocialAccounts}
                      onChange={(v) => updateLimit("maxSocialAccounts", v)}
                    />
                    <LimitNumberInput
                      label="Max File Size (MB)"
                      value={editing.limits.maxFileSizeMb}
                      onChange={(v) => updateLimit("maxFileSizeMb", v)}
                    />
                    <LimitNumberInput
                      label="Platform Fee (%)"
                      value={editing.limits.platformFeePercent}
                      onChange={(v) => updateLimit("platformFeePercent", v)}
                    />
                  </>
                )}

                {editing.category === "CPC" && (
                  <>
                    <LimitNumberInput
                      label="Click Credits"
                      value={editing.limits.clickCredits}
                      onChange={(v) => updateLimit("clickCredits", v)}
                    />
                    <LimitNumberInput
                      label="Max Active Campaigns"
                      value={editing.limits.maxActiveCampaigns}
                      onChange={(v) => updateLimit("maxActiveCampaigns", v)}
                    />
                  </>
                )}

                {editing.category === "PROMOTION" && (
                  <>
                    <LimitNumberInput
                      label="Duration (Days)"
                      value={editing.limits.durationDays}
                      onChange={(v) => updateLimit("durationDays", v)}
                    />
                    <LimitNumberInput
                      label="Max Active Slots"
                      value={editing.limits.maxActiveCampaigns}
                      onChange={(v) => updateLimit("maxActiveCampaigns", v)}
                    />
                  </>
                )}

                {editing.category === "BRAND" && (
                  <>
                    <LimitNumberInput
                      label="Max Active Campaigns"
                      value={editing.limits.maxActiveCampaigns}
                      onChange={(v) => updateLimit("maxActiveCampaigns", v)}
                    />
                    <LimitNumberInput
                      label="Monthly Outreach Limit"
                      value={editing.limits.maxMonthlyOutreach}
                      onChange={(v) => updateLimit("maxMonthlyOutreach", v)}
                    />
                    <LimitNumberInput
                      label="Escrow Fee (%)"
                      value={editing.limits.platformFeePercent}
                      onChange={(v) => updateLimit("platformFeePercent", v)}
                    />
                    <LimitNumberInput
                      label="Team Seats"
                      value={editing.limits.maxTeamSeats}
                      onChange={(v) => updateLimit("maxTeamSeats", v)}
                    />
                  </>
                )}

                {editing.category === "AGENCY" && (
                  <>
                    <LimitNumberInput
                      label="Max Managed Creators"
                      value={editing.limits.maxManagedCreators}
                      onChange={(v) => updateLimit("maxManagedCreators", v)}
                    />
                    <LimitNumberInput
                      label="Team Seats"
                      value={editing.limits.maxTeamSeats}
                      onChange={(v) => updateLimit("maxTeamSeats", v)}
                    />
                    <LimitNumberInput
                      label="Agency Fee (%)"
                      value={editing.limits.platformFeePercent}
                      onChange={(v) => updateLimit("platformFeePercent", v)}
                    />
                    <LimitNumberInput
                      label="Max Active Deals"
                      value={editing.limits.maxActiveCampaigns}
                      onChange={(v) => updateLimit("maxActiveCampaigns", v)}
                    />
                  </>
                )}

                {editing.category === "ADVERTISER" && (
                  <>
                    <LimitNumberInput
                      label="Max Active Campaigns"
                      value={editing.limits.maxActiveCampaigns}
                      onChange={(v) => updateLimit("maxActiveCampaigns", v)}
                    />
                    <LimitNumberInput
                      label="Monthly Impressions"
                      value={editing.limits.maxImpressions}
                      onChange={(v) => updateLimit("maxImpressions", v)}
                    />
                    <LimitNumberInput
                      label="Included Click Credits"
                      value={editing.limits.clickCredits}
                      onChange={(v) => updateLimit("clickCredits", v)}
                    />
                  </>
                )}
              </div>

              <div className="flex flex-wrap gap-4 pt-1 text-xs">
                {editing.category === "BIO" && (
                  <>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.limits.allowsPaidSelling ?? true)}
                        onChange={(e) => updateLimit("allowsPaidSelling", e.target.checked)}
                      />
                      Allow Paid Selling
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.limits.allowsCustomDomain)}
                        onChange={(e) => updateLimit("allowsCustomDomain", e.target.checked)}
                      />
                      Custom Domain
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.limits.allowsRemoveBranding)}
                        onChange={(e) => updateLimit("allowsRemoveBranding", e.target.checked)}
                      />
                      Remove Branding
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(editing.limits.allowsAutomation)}
                        onChange={(e) => updateLimit("allowsAutomation", e.target.checked)}
                      />
                      AutoDM Automation
                    </label>
                  </>
                )}
                {(editing.category === "BRAND" || editing.category === "AGENCY") && (
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(editing.limits.verifiedBadgeIncluded)}
                      onChange={(e) => updateLimit("verifiedBadgeIncluded", e.target.checked)}
                    />
                    Verified Badge Included
                  </label>
                )}
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editing.limits.prioritySupport)}
                    onChange={(e) => updateLimit("prioritySupport", e.target.checked)}
                  />
                  Priority Support
                </label>
              </div>
            </div>

            <label className="block space-y-1 text-xs font-semibold text-[var(--fg)]">
              Features List (one per line)
              <textarea
                rows={5}
                value={editing.featuresText}
                onChange={(e) =>
                  setEditing((prev) => (prev ? { ...prev, featuresText: e.target.value } : prev))
                }
                placeholder={"Max 5 digital products\nMax 2 courses\n5% platform fee"}
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs leading-relaxed"
              />
            </label>

            <div className="flex flex-wrap items-center gap-5 text-xs font-semibold">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.isActive}
                  onChange={(e) =>
                    setEditing((prev) => (prev ? { ...prev, isActive: e.target.checked } : prev))
                  }
                />
                Active (visible in user panel)
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.recommended}
                  onChange={(e) =>
                    setEditing((prev) =>
                      prev ? { ...prev, recommended: e.target.checked } : prev
                    )
                  }
                />
                Highlight as Recommended
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-[var(--border)] pt-4">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-10 rounded-xl border border-[var(--border)] px-4 text-xs font-semibold text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 text-xs font-bold text-white cursor-pointer disabled:opacity-60"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                {saving ? "Saving..." : editing.id ? "Save Changes" : "Create Plan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function LimitNumberInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | null | undefined;
  onChange: (val: number | null) => void;
}) {
  return (
    <label className="space-y-1 text-[11px] font-semibold text-[var(--fg)]">
      {label}
      <input
        type="number"
        min="0"
        value={value === null || value === undefined ? "" : value}
        placeholder="Unlimited"
        onChange={(e) => {
          const raw = e.target.value.trim();
          onChange(raw === "" ? null : Math.max(0, Number(raw)));
        }}
        className="h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs"
      />
    </label>
  );
}
