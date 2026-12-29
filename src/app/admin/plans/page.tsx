"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Plus,
  Pencil,
  Trash2,
  Copy,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Layers,
  Eye,
  EyeOff,
  ExternalLink,
  X,
  Save,
  PackageCheck,
  Search,
  Flame,
  Download,
  Sparkles,
  Megaphone,
  Briefcase,
  Building2,
  MousePointerClick,
  Link2,
  Tag,
} from "lucide-react";
import { AuthGuard } from "@/components/auth-guard";
import {
  AdminStyleFullScreenShell,
  type SidebarNavGroup,
} from "@/components/creator-studio/admin-layout-shell";
import { UnifiedPlanCard } from "@/components/role-plans-panel";
import {
  ALL_PLAN_CATEGORIES,
  PLAN_CATEGORY_META,
  getPlanDiscountPercent,
  isPlanOfferActive,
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

type StatusFilter = "ALL" | "ACTIVE" | "HIDDEN" | "OFFER";
type EditorTab = "general" | "pricing" | "limits" | "features";

interface DraftPlan {
  id?: string;
  slug: string;
  category: PlanCategory;
  name: string;
  tagline: string;
  badge: string;
  priceUsdDollars: string;
  priceInrRupees: string;
  offerEnabled: boolean;
  offerPriceUsdDollars: string;
  offerPriceInrRupees: string;
  offerLabel: string;
  offerEndsAt: string;
  billingInterval: PlanBillingInterval;
  recommended: boolean;
  isActive: boolean;
  sortOrder: string;
  featuresText: string;
  ctaLabel: string;
  limits: PlanLimits;
}

function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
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
    offerEnabled: Boolean(plan.offerEnabled),
    offerPriceUsdDollars:
      typeof plan.offerPriceUsdCents === "number" ? String(plan.offerPriceUsdCents / 100) : "",
    offerPriceInrRupees:
      typeof plan.offerPriceInrPaise === "number" ? String(plan.offerPriceInrPaise / 100) : "",
    offerLabel: plan.offerLabel || "Special Offer",
    offerEndsAt: toDatetimeLocalValue(plan.offerEndsAt),
    billingInterval: plan.billingInterval,
    recommended: plan.recommended,
    isActive: plan.isActive,
    sortOrder: String(plan.sortOrder),
    featuresText: plan.features.join("\n"),
    ctaLabel: plan.ctaLabel || "",
    limits: { ...plan.limits },
  };
}

function draftToPlanObject(draft: DraftPlan): UnifiedPlanDef {
  return {
    id: draft.id || "preview-plan",
    slug:
      draft.slug.trim() ||
      draft.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") ||
      "plan",
    category: draft.category,
    name: draft.name.trim() || "New Plan",
    tagline: draft.tagline.trim() || "Plan description preview.",
    badge: draft.badge.trim() || undefined,
    priceUsdCents: Math.max(0, Math.round(Number(draft.priceUsdDollars || 0) * 100)),
    priceInrPaise: Math.max(0, Math.round(Number(draft.priceInrRupees || 0) * 100)),
    offerEnabled: draft.offerEnabled,
    offerPriceUsdCents:
      draft.offerPriceUsdDollars.trim() === ""
        ? null
        : Math.max(0, Math.round(Number(draft.offerPriceUsdDollars) * 100)),
    offerPriceInrPaise:
      draft.offerPriceInrRupees.trim() === ""
        ? null
        : Math.max(0, Math.round(Number(draft.offerPriceInrRupees) * 100)),
    offerLabel: draft.offerLabel.trim() || undefined,
    offerEndsAt: draft.offerEndsAt.trim() ? new Date(draft.offerEndsAt).toISOString() : null,
    billingInterval: draft.billingInterval,
    recommended: draft.recommended,
    isActive: draft.isActive,
    sortOrder: Math.max(0, Math.round(Number(draft.sortOrder || 1))),
    features: draft.featuresText
      .split("\n")
      .map((f) => f.trim())
      .filter(Boolean),
    ctaLabel: draft.ctaLabel.trim() || undefined,
    limits: draft.limits,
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
    offerEnabled: false,
    offerPriceUsdDollars: "",
    offerPriceInrRupees: "",
    offerLabel: "Launch Offer",
    offerEndsAt: "",
    billingInterval: category === "CPC" ? "ONE_TIME" : "MONTHLY",
    recommended: false,
    isActive: true,
    sortOrder: String(nextOrder),
    featuresText: "Feature one\nFeature two\nFeature three",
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

const CATEGORY_ICON_MAP: Record<PlanCategory, typeof Layers> = {
  BIO: Link2,
  CPC: MousePointerClick,
  PROMOTION: Sparkles,
  BRAND: Briefcase,
  AGENCY: Building2,
  ADVERTISER: Megaphone,
};

function AdminPlansInner() {
  const [plans, setPlans] = useState<UnifiedPlanDef[]>([]);
  const [source, setSource] = useState<"database" | "defaults">("defaults");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<PlanCategory | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [currencyView, setCurrencyView] = useState<"INR" | "USD">("INR");
  const [notice, setNotice] = useState<{ ok: boolean; msg: string } | null>(null);
  const [editing, setEditing] = useState<DraftPlan | null>(null);
  const [editorTab, setEditorTab] = useState<EditorTab>("general");

  function showNotice(ok: boolean, msg: string) {
    setNotice({ ok, msg });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.msg === msg ? null : prev));
    }, 4000);
  }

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
        showNotice(false, data.error || "Could not load plans.");
        return;
      }
      setPlans(data.plans || []);
      setSource(data.source || "defaults");
    } catch {
      showNotice(false, "Network error loading plans.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadPlans();
  }, []);

  const countsByCat = useMemo(() => {
    const map: Record<string, number> = { ALL: plans.length };
    for (const c of ALL_PLAN_CATEGORIES) {
      map[c] = plans.filter((p) => p.category === c).length;
    }
    return map;
  }, [plans]);

  const activeOfferCount = useMemo(
    () => plans.filter((p) => isPlanOfferActive(p)).length,
    [plans]
  );

  const filteredPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...plans]
      .filter((p) => (categoryFilter === "ALL" ? true : p.category === categoryFilter))
      .filter((p) => {
        if (statusFilter === "ACTIVE") return p.isActive;
        if (statusFilter === "HIDDEN") return !p.isActive;
        if (statusFilter === "OFFER") return isPlanOfferActive(p);
        return true;
      })
      .filter((p) => {
        if (!q) return true;
        return (
          p.name.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q) ||
          (p.offerLabel || "").toLowerCase().includes(q) ||
          p.features.some((f) => f.toLowerCase().includes(q))
        );
      })
      .sort((a, b) =>
        a.category === b.category
          ? a.sortOrder - b.sortOrder
          : ALL_PLAN_CATEGORIES.indexOf(a.category) - ALL_PLAN_CATEGORIES.indexOf(b.category)
      );
  }, [plans, categoryFilter, statusFilter, search]);

  async function savePlanRequest(plan: UnifiedPlanDef, isUpdate: boolean): Promise<boolean> {
    setSaving(true);
    try {
      const res = await fetch("/api/v1/admin/plans", {
        method: isUpdate ? "PUT" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(plan),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        plans?: UnifiedPlanDef[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        showNotice(false, data.error || "Failed to save plan.");
        return false;
      }
      setPlans(data.plans || []);
      setSource("database");
      notifyUnifiedPlansUpdated();
      return true;
    } catch {
      showNotice(false, "Network error saving plan.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveModal(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const isUpdate = Boolean(editing.id);
    const obj = draftToPlanObject(editing);
    if (!isUpdate) {
      delete (obj as { id?: string }).id;
    }
    const ok = await savePlanRequest(obj, isUpdate);
    if (ok) {
      setEditing(null);
      showNotice(
        true,
        isUpdate ? `Updated "${obj.name}" live across panels!` : `Created "${obj.name}" live across panels!`
      );
    }
  }

  async function handleToggleActive(plan: UnifiedPlanDef) {
    const ok = await savePlanRequest({ ...plan, isActive: !plan.isActive }, true);
    if (ok) {
      showNotice(true, `"${plan.name}" is now ${!plan.isActive ? "Active" : "Hidden"}.`);
    }
  }

  async function handleQuickDuplicate(plan: UnifiedPlanDef) {
    const copy: UnifiedPlanDef = {
      ...plan,
      slug: `${plan.slug}-copy-${Date.now().toString(36).slice(-3)}`,
      name: `${plan.name} (Copy)`,
      recommended: false,
      sortOrder: plan.sortOrder + 1,
    };
    delete (copy as { id?: string }).id;
    const ok = await savePlanRequest(copy, false);
    if (ok) {
      showNotice(true, `Duplicated "${plan.name}".`);
    }
  }

  async function handleReorder(plan: UnifiedPlanDef, delta: number) {
    const nextOrder = Math.max(0, plan.sortOrder + delta);
    const ok = await savePlanRequest({ ...plan, sortOrder: nextOrder }, true);
    if (ok) {
      showNotice(true, `Moved "${plan.name}" to order ${nextOrder}.`);
    }
  }

  async function handleDeletePlan(plan: UnifiedPlanDef) {
    if (
      !window.confirm(
        `Delete plan "${plan.name}" (${PLAN_CATEGORY_META[plan.category].shortLabel})?`
      )
    ) {
      return;
    }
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
        showNotice(false, data.error || "Failed to delete plan.");
        return;
      }
      setPlans(data.plans || []);
      setSource("database");
      notifyUnifiedPlansUpdated();
      showNotice(true, `Deleted "${plan.name}".`);
    } catch {
      showNotice(false, "Network error deleting plan.");
    }
  }

  async function handleResetDefaults() {
    if (!window.confirm("Reset ALL 6 categories of plans back to recommended defaults?")) return;
    setSaving(true);
    try {
      const res = await fetch("/api/v1/admin/plans", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_defaults" }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        plans?: UnifiedPlanDef[];
        error?: string;
      };
      if (!res.ok || !data.ok) {
        showNotice(false, data.error || "Could not reset plans.");
        return;
      }
      setPlans(data.plans || []);
      setSource("database");
      notifyUnifiedPlansUpdated();
      showNotice(true, "All plans reset to defaults and saved to MySQL!");
    } catch {
      showNotice(false, "Network error resetting plans.");
    } finally {
      setSaving(false);
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(plans, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `degepe-plans-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function updateLimit<K extends keyof PlanLimits>(key: K, value: PlanLimits[K]) {
    setEditing((prev) => (prev ? { ...prev, limits: { ...prev.limits, [key]: value } } : prev));
  }

  const sidebarGroups: SidebarNavGroup[] = [
    {
      label: "All Categories",
      items: [
        { id: "ALL", label: "All Plans", icon: Layers, badge: String(countsByCat.ALL || 0) },
      ],
    },
    {
      label: "Role & Growth Plans",
      items: ALL_PLAN_CATEGORIES.map((cat) => ({
        id: cat,
        label: PLAN_CATEGORY_META[cat].shortLabel,
        icon: CATEGORY_ICON_MAP[cat],
        badge: String(countsByCat[cat] || 0),
      })),
    },
  ];

  const previewPlan = useMemo(() => (editing ? draftToPlanObject(editing) : null), [editing]);
  const previewInrDiscount = previewPlan ? getPlanDiscountPercent(previewPlan, "INR") : 0;
  const previewUsdDiscount = previewPlan ? getPlanDiscountPercent(previewPlan, "USD") : 0;

  return (
    <AdminStyleFullScreenShell
      eyebrow="Unified Plans & Offers Manager"
      title="All Plans Manager"
      subtitle="Same live cards as Creator, Business (Brand & Ads) & Agency panels — edit pricing, special offers, and selling limits in real time."
      groups={sidebarGroups}
      activeId={categoryFilter}
      onSelect={(id) => setCategoryFilter(id as PlanCategory | "ALL")}
      headerActions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" /> Export JSON
          </button>
          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={saving}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
          </button>
          <button
            type="button"
            onClick={() => {
              const cat = categoryFilter === "ALL" ? "BIO" : categoryFilter;
              setEditing(emptyDraft(cat, (countsByCat[cat] || 0) + 1));
              setEditorTab("general");
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--accent)] px-4 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> New Plan
          </button>
        </div>
      }
      sidebarFooter={
        <Link
          href="/admin"
          className="flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Admin Panel
        </Link>
      }
    >
      <div className="space-y-5">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Total Plans</p>
            <p className="mt-1 text-2xl font-black text-[var(--fg)] tabular-nums">{plans.length}</p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Active in Panels</p>
            <p className="mt-1 text-2xl font-black text-emerald-600 tabular-nums">
              {plans.filter((p) => p.isActive).length}
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Live Special Offers</p>
            <p className="mt-1 text-2xl font-black text-rose-500 tabular-nums">{activeOfferCount}</p>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
            <p className="text-[11px] font-semibold text-[var(--fg-muted)]">Storage Status</p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-emerald-600">
              <PackageCheck className="h-4 w-4" />
              {source === "database" ? "Live (MySQL)" : "Defaults"}
            </p>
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

        {/* Toolbar: Search, Status Filter, Currency Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
          <div className="relative flex-1 min-w-[210px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--fg-muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search plans, slugs, features, or offer labels..."
              className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-9 pr-3 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: "ALL", label: "All" },
                { id: "ACTIVE", label: "Active" },
                { id: "HIDDEN", label: "Hidden" },
                { id: "OFFER", label: `On Offer (${activeOfferCount})` },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setStatusFilter(s.id)}
                className={cn(
                  "h-8 rounded-lg px-3 text-xs font-bold cursor-pointer transition",
                  statusFilter === s.id
                    ? "bg-[var(--fg)] text-[var(--bg)]"
                    : "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                )}
              >
                {s.label}
              </button>
            ))}

            <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--bg)] p-0.5 text-xs font-bold">
              {(["INR", "USD"] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setCurrencyView(cur)}
                  className={cn(
                    "rounded-md px-2.5 py-1 cursor-pointer transition",
                    currencyView === cur
                      ? "bg-[var(--accent)] text-white"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  )}
                >
                  {cur}
                </button>
              ))}
            </div>
          </div>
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
              Open {PLAN_CATEGORY_META[categoryFilter].panelLabel} <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
        )}

        {/* Live Plan Cards Grid (Identical UI to User Panels!) */}
        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-16 text-sm text-[var(--fg-muted)]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading plans catalog...
          </div>
        ) : filteredPlans.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-3">
            <p className="text-sm font-semibold text-[var(--fg)]">No matching plans found.</p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
              }}
              className="inline-flex h-9 items-center rounded-xl border border-[var(--border)] px-4 text-xs font-semibold text-[var(--fg)] cursor-pointer"
            >
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredPlans.map((plan) => (
              <UnifiedPlanCard
                key={plan.id}
                plan={plan}
                currency={currencyView}
                footerSlot={
                  <div className="space-y-2 border-t border-[var(--border)] pt-3">
                    <div className="flex items-center justify-between text-[10px] font-mono text-[var(--fg-muted)]">
                      <span>{plan.category} · {plan.slug}</span>
                      <span>order #{plan.sortOrder}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(planToDraft(plan));
                          setEditorTab("general");
                        }}
                        className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg bg-[var(--accent)] px-3 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                      >
                        <Pencil className="h-3 w-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(planToDraft(plan));
                          setEditorTab("pricing");
                        }}
                        className="inline-flex h-8 items-center justify-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 text-[11px] font-bold text-rose-600 hover:bg-rose-500/20 cursor-pointer"
                        title="Set Special Offer Price"
                      >
                        <Flame className="h-3 w-3" /> Offer
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickDuplicate(plan)}
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                        title="Duplicate plan"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReorder(plan, -1)}
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                        title="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleReorder(plan, 1)}
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                        title="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(plan)}
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2 text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                        title={plan.isActive ? "Hide plan" : "Show plan"}
                      >
                        {plan.isActive ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePlan(plan)}
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 text-rose-600 hover:bg-rose-500/20 cursor-pointer"
                        title="Delete plan"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                }
              />
            ))}
          </div>
        )}
      </div>

      {/* FULL ADVANCED PLAN EDITOR WITH LIVE PANEL PREVIEW */}
      {editing && previewPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-5 backdrop-blur-xs"
          onClick={() => setEditing(null)}
        >
          <form
            onSubmit={handleSaveModal}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 shadow-2xl space-y-5"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
              <div>
                <h2 className="text-lg font-extrabold text-[var(--fg)]">
                  {editing.id ? `Edit Plan: ${editing.name}` : "Create New Plan"}
                </h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  Left: edit details, special offer price &amp; limits. Right: exact live preview as shown in the user panel.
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

            <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
              {/* LEFT: Tabbed Editor Form */}
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
                  {(
                    [
                      { id: "general", label: "General" },
                      { id: "pricing", label: "Pricing & Offer" },
                      { id: "limits", label: "Limits & Quotas" },
                      { id: "features", label: "Features" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setEditorTab(t.id)}
                      className={cn(
                        "flex-1 min-w-[95px] rounded-lg px-3 py-2 text-xs font-bold cursor-pointer transition",
                        editorTab === t.id
                          ? "bg-[var(--accent)] text-white"
                          : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {editorTab === "general" && (
                  <div className="space-y-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                        Category
                        <select
                          value={editing.category}
                          onChange={(e) =>
                            setEditing((p) =>
                              p ? { ...p, category: e.target.value as PlanCategory } : p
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
                            setEditing((p) =>
                              p
                                ? { ...p, billingInterval: e.target.value as PlanBillingInterval }
                                : p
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
                            setEditing((p) => (p ? { ...p, name: e.target.value } : p))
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
                            setEditing((p) => (p ? { ...p, slug: e.target.value } : p))
                          }
                          placeholder="e.g. PRO"
                          className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm font-mono"
                        />
                      </label>

                      <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                        Top Badge (Optional)
                        <input
                          value={editing.badge}
                          onChange={(e) =>
                            setEditing((p) => (p ? { ...p, badge: e.target.value } : p))
                          }
                          placeholder="Most Popular"
                          className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                        />
                      </label>

                      <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                        Button CTA Label
                        <input
                          value={editing.ctaLabel}
                          onChange={(e) =>
                            setEditing((p) => (p ? { ...p, ctaLabel: e.target.value } : p))
                          }
                          placeholder="Upgrade to Pro"
                          className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                        />
                      </label>
                    </div>

                    <label className="block space-y-1 text-xs font-semibold text-[var(--fg)]">
                      Tagline
                      <input
                        value={editing.tagline}
                        onChange={(e) =>
                          setEditing((p) => (p ? { ...p, tagline: e.target.value } : p))
                        }
                        placeholder="Short summary shown under the plan title..."
                        className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                      />
                    </label>

                    <div className="grid gap-3 sm:grid-cols-3 pt-1 text-xs font-semibold">
                      <label className="space-y-1">
                        Sort Order
                        <input
                          type="number"
                          min="0"
                          value={editing.sortOrder}
                          onChange={(e) =>
                            setEditing((p) => (p ? { ...p, sortOrder: e.target.value } : p))
                          }
                          className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs"
                        />
                      </label>
                      <label className="flex items-center gap-2 pt-5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editing.isActive}
                          onChange={(e) =>
                            setEditing((p) => (p ? { ...p, isActive: e.target.checked } : p))
                          }
                        />
                        Active in Panels
                      </label>
                      <label className="flex items-center gap-2 pt-5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={editing.recommended}
                          onChange={(e) =>
                            setEditing((p) => (p ? { ...p, recommended: e.target.checked } : p))
                          }
                        />
                        Recommended Border
                      </label>
                    </div>
                  </div>
                )}

                {editorTab === "pricing" && (
                  <div className="space-y-4">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                        Regular Price (INR ₹)
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={editing.priceInrRupees}
                          onChange={(e) =>
                            setEditing((p) => (p ? { ...p, priceInrRupees: e.target.value } : p))
                          }
                          className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                        />
                      </label>
                      <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                        Regular Price (USD $)
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={editing.priceUsdDollars}
                          onChange={(e) =>
                            setEditing((p) => (p ? { ...p, priceUsdDollars: e.target.value } : p))
                          }
                          className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-sm"
                        />
                      </label>
                    </div>

                    {/* SPECIAL OFFER PRICE PANEL */}
                    <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Flame className="h-4 w-4 text-rose-500" />
                          <div>
                            <p className="text-xs font-extrabold text-[var(--fg)]">
                              Special Offer Price
                            </p>
                            <p className="text-[11px] text-[var(--fg-muted)]">
                              Shows strikethrough regular price, discount %, and automatically charges the offer price in Razorpay!
                            </p>
                          </div>
                        </div>
                        <label className="relative inline-flex cursor-pointer items-center">
                          <input
                            type="checkbox"
                            className="peer sr-only"
                            checked={editing.offerEnabled}
                            onChange={(e) =>
                              setEditing((p) =>
                                p ? { ...p, offerEnabled: e.target.checked } : p
                              )
                            }
                          />
                          <div className="h-6 w-11 rounded-full bg-[var(--border)] transition peer-checked:bg-rose-500 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5" />
                        </label>
                      </div>

                      {editing.offerEnabled && (
                        <div className="grid gap-3 sm:grid-cols-2 pt-2">
                          <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                            Offer Price (INR ₹)
                            <input
                              type="number"
                              min="0"
                              step="1"
                              value={editing.offerPriceInrRupees}
                              onChange={(e) =>
                                setEditing((p) =>
                                  p ? { ...p, offerPriceInrRupees: e.target.value } : p
                                )
                              }
                              placeholder="e.g. 199"
                              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                            />
                            {previewInrDiscount > 0 && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                                <Tag className="h-2.5 w-2.5" /> {previewInrDiscount}% OFF on INR
                              </span>
                            )}
                          </label>

                          <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                            Offer Price (USD $)
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={editing.offerPriceUsdDollars}
                              onChange={(e) =>
                                setEditing((p) =>
                                  p ? { ...p, offerPriceUsdDollars: e.target.value } : p
                                )
                              }
                              placeholder="e.g. 1.99"
                              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                            />
                            {previewUsdDiscount > 0 && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600">
                                <Tag className="h-2.5 w-2.5" /> {previewUsdDiscount}% OFF on USD
                              </span>
                            )}
                          </label>

                          <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                            Offer Badge Label
                            <input
                              value={editing.offerLabel}
                              onChange={(e) =>
                                setEditing((p) => (p ? { ...p, offerLabel: e.target.value } : p))
                              }
                              placeholder="Launch Offer / New Year Sale"
                              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-sm"
                            />
                          </label>

                          <label className="space-y-1 text-xs font-semibold text-[var(--fg)]">
                            Offer Ends At (Optional)
                            <input
                              type="datetime-local"
                              value={editing.offerEndsAt}
                              onChange={(e) =>
                                setEditing((p) => (p ? { ...p, offerEndsAt: e.target.value } : p))
                              }
                              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {editorTab === "limits" && (
                  <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3">
                    <p className="text-xs font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                      {PLAN_CATEGORY_META[editing.category].shortLabel} Limitations (blank = Unlimited)
                    </p>
                    <div className="grid gap-3 sm:grid-cols-3">
                      {editing.category === "BIO" && (
                        <>
                          <LimitNumberInput label="Max Digital Products" value={editing.limits.maxDigitalProducts} onChange={(v) => updateLimit("maxDigitalProducts", v)} />
                          <LimitNumberInput label="Max Courses" value={editing.limits.maxCourses} onChange={(v) => updateLimit("maxCourses", v)} />
                          <LimitNumberInput label="Max Total Offers" value={editing.limits.maxTotalOffers} onChange={(v) => updateLimit("maxTotalOffers", v)} />
                          <LimitNumberInput label="Max Social Accounts" value={editing.limits.maxSocialAccounts} onChange={(v) => updateLimit("maxSocialAccounts", v)} />
                          <LimitNumberInput label="Max File Size (MB)" value={editing.limits.maxFileSizeMb} onChange={(v) => updateLimit("maxFileSizeMb", v)} />
                          <LimitNumberInput label="Platform Fee (%)" value={editing.limits.platformFeePercent} onChange={(v) => updateLimit("platformFeePercent", v)} />
                        </>
                      )}
                      {editing.category === "CPC" && (
                        <>
                          <LimitNumberInput label="Click Credits" value={editing.limits.clickCredits} onChange={(v) => updateLimit("clickCredits", v)} />
                          <LimitNumberInput label="Max Active Campaigns" value={editing.limits.maxActiveCampaigns} onChange={(v) => updateLimit("maxActiveCampaigns", v)} />
                        </>
                      )}
                      {editing.category === "PROMOTION" && (
                        <>
                          <LimitNumberInput label="Duration (Days)" value={editing.limits.durationDays} onChange={(v) => updateLimit("durationDays", v)} />
                          <LimitNumberInput label="Max Active Slots" value={editing.limits.maxActiveCampaigns} onChange={(v) => updateLimit("maxActiveCampaigns", v)} />
                        </>
                      )}
                      {editing.category === "BRAND" && (
                        <>
                          <LimitNumberInput label="Max Active Campaigns" value={editing.limits.maxActiveCampaigns} onChange={(v) => updateLimit("maxActiveCampaigns", v)} />
                          <LimitNumberInput label="Monthly Outreach" value={editing.limits.maxMonthlyOutreach} onChange={(v) => updateLimit("maxMonthlyOutreach", v)} />
                          <LimitNumberInput label="Escrow Fee (%)" value={editing.limits.platformFeePercent} onChange={(v) => updateLimit("platformFeePercent", v)} />
                          <LimitNumberInput label="Team Seats" value={editing.limits.maxTeamSeats} onChange={(v) => updateLimit("maxTeamSeats", v)} />
                        </>
                      )}
                      {editing.category === "AGENCY" && (
                        <>
                          <LimitNumberInput label="Max Managed Creators" value={editing.limits.maxManagedCreators} onChange={(v) => updateLimit("maxManagedCreators", v)} />
                          <LimitNumberInput label="Team Seats" value={editing.limits.maxTeamSeats} onChange={(v) => updateLimit("maxTeamSeats", v)} />
                          <LimitNumberInput label="Agency Fee (%)" value={editing.limits.platformFeePercent} onChange={(v) => updateLimit("platformFeePercent", v)} />
                          <LimitNumberInput label="Max Active Deals" value={editing.limits.maxActiveCampaigns} onChange={(v) => updateLimit("maxActiveCampaigns", v)} />
                        </>
                      )}
                      {editing.category === "ADVERTISER" && (
                        <>
                          <LimitNumberInput label="Max Active Campaigns" value={editing.limits.maxActiveCampaigns} onChange={(v) => updateLimit("maxActiveCampaigns", v)} />
                          <LimitNumberInput label="Monthly Impressions" value={editing.limits.maxImpressions} onChange={(v) => updateLimit("maxImpressions", v)} />
                          <LimitNumberInput label="Included Click Credits" value={editing.limits.clickCredits} onChange={(v) => updateLimit("clickCredits", v)} />
                        </>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-4 pt-2 text-xs">
                      {editing.category === "BIO" && (
                        <>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input type="checkbox" checked={Boolean(editing.limits.allowsPaidSelling ?? true)} onChange={(e) => updateLimit("allowsPaidSelling", e.target.checked)} />
                            Paid Selling
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input type="checkbox" checked={Boolean(editing.limits.allowsCustomDomain)} onChange={(e) => updateLimit("allowsCustomDomain", e.target.checked)} />
                            Custom Domain
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input type="checkbox" checked={Boolean(editing.limits.allowsRemoveBranding)} onChange={(e) => updateLimit("allowsRemoveBranding", e.target.checked)} />
                            Remove Branding
                          </label>
                          <label className="inline-flex items-center gap-1.5 cursor-pointer">
                            <input type="checkbox" checked={Boolean(editing.limits.allowsAutomation)} onChange={(e) => updateLimit("allowsAutomation", e.target.checked)} />
                            AutoDM Automation
                          </label>
                        </>
                      )}
                      {(editing.category === "BRAND" || editing.category === "AGENCY") && (
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input type="checkbox" checked={Boolean(editing.limits.verifiedBadgeIncluded)} onChange={(e) => updateLimit("verifiedBadgeIncluded", e.target.checked)} />
                          Verified Badge Included
                        </label>
                      )}
                      <label className="inline-flex items-center gap-1.5 cursor-pointer">
                        <input type="checkbox" checked={Boolean(editing.limits.prioritySupport)} onChange={(e) => updateLimit("prioritySupport", e.target.checked)} />
                        Priority Support
                      </label>
                    </div>
                  </div>
                )}

                {editorTab === "features" && (
                  <label className="block space-y-1.5 text-xs font-semibold text-[var(--fg)]">
                    Features List (one bullet per line)
                    <textarea
                      rows={9}
                      value={editing.featuresText}
                      onChange={(e) =>
                        setEditing((p) => (p ? { ...p, featuresText: e.target.value } : p))
                      }
                      placeholder={"Max 5 digital products\nMax 2 courses\n5% platform fee"}
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs leading-relaxed"
                    />
                  </label>
                )}
              </div>

              {/* RIGHT: Live Panel Card Preview */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  <span>Live Panel Preview</span>
                  <span>{currencyView}</span>
                </div>
                <UnifiedPlanCard plan={previewPlan} currency={currencyView} previewOnly />
              </div>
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
                {saving ? "Saving..." : editing.id ? "Save & Publish Live" : "Create Plan"}
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminStyleFullScreenShell>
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
