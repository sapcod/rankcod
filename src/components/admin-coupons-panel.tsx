"use client";

import { useMemo, useState } from "react";
import {
  Tag,
  Plus,
  Trash2,
  Search,
  Sparkles,
  CheckCircle2,
  PauseCircle,
  Pencil,
  X,
  Save,
} from "lucide-react";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import type { StudioCoupon } from "@/services/creator-studio/types";
import { useUnifiedPlans } from "@/lib/use-unified-plans";
import { PLAN_CATEGORY_META } from "@/lib/unified-plans";
import { cn } from "@/lib/utils";

const COUPON_SCOPES = [
  { id: "ALL", label: "All Plans & Store", color: "#0B1221" },
  { id: "BIO", label: "Bio Plans", color: PLAN_CATEGORY_META.BIO.accent },
  { id: "CPC", label: "CPC Campaigns", color: PLAN_CATEGORY_META.CPC.accent },
  { id: "PROMOTION", label: "Promotions", color: PLAN_CATEGORY_META.PROMOTION.accent },
  { id: "BRAND", label: "Brand Deals", color: PLAN_CATEGORY_META.BRAND.accent },
  { id: "AGENCY", label: "Agency Plans", color: PLAN_CATEGORY_META.AGENCY.accent },
  { id: "ADVERTISER", label: "Paid Ads Add-ons (Business)", color: PLAN_CATEGORY_META.ADVERTISER.accent },
  { id: "STORE", label: "Bio Store (Products/Courses)", color: "#EB5000" },
] as const;

const SCOPE_META: Record<string, { label: string; color: string }> = Object.fromEntries(
  COUPON_SCOPES.map((s) => [s.id, { label: s.label, color: s.color }])
);

export function AdminCouponsPanel() {
  const { studio, upsertCoupon, toggleCouponActive, deleteCoupon } = useCreatorStudioStore();
  const { plans: unifiedPlans } = useUnifiedPlans();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingStoreId, setEditingStoreId] = useState<string>("GLOBAL");
  const [editingRedeemedCount, setEditingRedeemedCount] = useState<number>(0);
  const [editingIsActive, setEditingIsActive] = useState<boolean>(true);

  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED_MINOR">("PERCENT");
  const [value, setValue] = useState("20");
  const [maxRedemptions, setMaxRedemptions] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["ALL"]);
  const [selectedPlanIds, setSelectedPlanIds] = useState<string[]>([]);

  const [q, setQ] = useState("");
  const [scopeFilter, setScopeFilter] = useState<string>("ALL_FILTER");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const planById = useMemo(
    () => new Map(unifiedPlans.map((p) => [p.id, p])),
    [unifiedPlans]
  );

  // Plans matching the currently selected categories (for optional specific-plan restriction)
  const selectableSpecificPlans = useMemo(() => {
    if (selectedCategories.includes("ALL")) return unifiedPlans;
    return unifiedPlans.filter((p) => selectedCategories.includes(p.category));
  }, [unifiedPlans, selectedCategories]);

  const filteredCoupons = useMemo(() => {
    const query = q.trim().toLowerCase();
    return studio.coupons.filter((c) => {
      const cats = c.applicableCategories?.length ? c.applicableCategories : ["ALL"];
      if (scopeFilter !== "ALL_FILTER" && !cats.includes("ALL") && !cats.includes(scopeFilter)) {
        return false;
      }
      if (!query) return true;
      const st = studio.stores[c.storeId];
      const catText = cats.map((x) => SCOPE_META[x]?.label || x).join(" ").toLowerCase();
      const planText = (c.applicablePlanIds || [])
        .map((id) => planById.get(id)?.name || id)
        .join(" ")
        .toLowerCase();
      return (
        c.code.toLowerCase().includes(query) ||
        (c.description || "").toLowerCase().includes(query) ||
        catText.includes(query) ||
        planText.includes(query) ||
        (st?.handle || "").toLowerCase().includes(query) ||
        (st?.displayName || "").toLowerCase().includes(query)
      );
    });
  }, [studio.coupons, studio.stores, q, scopeFilter, planById]);

  function resetForm() {
    setEditingId(null);
    setEditingStoreId("GLOBAL");
    setEditingRedeemedCount(0);
    setEditingIsActive(true);
    setCode("");
    setDescription("");
    setDiscountType("PERCENT");
    setValue("20");
    setMaxRedemptions("");
    setExpiresAt("");
    setSelectedCategories(["ALL"]);
    setSelectedPlanIds([]);
  }

  function startEdit(c: StudioCoupon) {
    setError(null);
    setNotice(null);
    setEditingId(c.id);
    setEditingStoreId(c.storeId || "GLOBAL");
    setEditingRedeemedCount(c.redeemedCount || 0);
    setEditingIsActive(Boolean(c.isActive));
    setCode(c.code);
    setDescription(c.description || "");
    setDiscountType(c.discountType);
    setValue(
      c.discountType === "PERCENT"
        ? String(c.discountValue)
        : String(c.discountValue / 100)
    );
    setMaxRedemptions(c.maxRedemptions ? String(c.maxRedemptions) : "");
    setExpiresAt(c.expiresAt ? c.expiresAt.slice(0, 10) : "");
    setSelectedCategories(
      c.applicableCategories && c.applicableCategories.length > 0
        ? c.applicableCategories
        : ["ALL"]
    );
    setSelectedPlanIds(c.applicablePlanIds || []);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function toggleCategory(catId: string) {
    if (catId === "ALL") {
      setSelectedCategories(["ALL"]);
      setSelectedPlanIds([]);
      return;
    }
    setSelectedCategories((prev) => {
      const withoutAll = prev.filter((x) => x !== "ALL");
      const next = withoutAll.includes(catId)
        ? withoutAll.filter((x) => x !== catId)
        : [...withoutAll, catId];
      return next.length === 0 ? ["ALL"] : next;
    });
  }

  function togglePlanId(planId: string) {
    setSelectedPlanIds((prev) =>
      prev.includes(planId) ? prev.filter((x) => x !== planId) : [...prev, planId]
    );
  }

  function handleRandomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "DGP";
    for (let i = 0; i < 5; i++) out += chars[Math.floor(Math.random() * chars.length)];
    setCode(out);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const cleanCode = code.trim().toUpperCase();
    if (cleanCode.length < 3) {
      setError("Coupon code must be at least 3 characters.");
      return;
    }
    const numVal = Number(value);
    if (!Number.isFinite(numVal) || numVal <= 0) {
      setError("Enter a valid discount value greater than 0.");
      return;
    }
    if (discountType === "PERCENT" && numVal > 100) {
      setError("Percentage discount cannot exceed 100%.");
      return;
    }

    const categories = selectedCategories.length > 0 ? selectedCategories : ["ALL"];
    const validPlanIds = selectedPlanIds.filter((id) => {
      if (categories.includes("ALL")) return true;
      const p = planById.get(id);
      return p ? categories.includes(p.category) : false;
    });

    upsertCoupon({
      id:
        editingId ||
        `cpn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      storeId: editingId ? editingStoreId : "GLOBAL",
      code: cleanCode,
      description: description.trim() || undefined,
      discountType,
      discountValue:
        discountType === "PERCENT" ? Math.round(numVal) : Math.round(numVal * 100),
      maxRedemptions: maxRedemptions.trim()
        ? Math.max(1, Math.round(Number(maxRedemptions)))
        : null,
      perCustomerLimit: 1,
      redeemedCount: editingId ? editingRedeemedCount : 0,
      expiresAt: expiresAt ? new Date(`${expiresAt}T23:59:59.000Z`).toISOString() : undefined,
      isActive: editingId ? editingIsActive : true,
      applicableCategories: categories,
      applicablePlanIds: validPlanIds.length > 0 ? validPlanIds : undefined,
      updatedAt: new Date().toISOString(),
    });

    setNotice(
      editingId
        ? `Coupon ${cleanCode} updated successfully!`
        : `Coupon ${cleanCode} created and active!`
    );
    resetForm();
  }

  const activeCount = studio.coupons.filter((c) => c.isActive).length;
  const totalUses = studio.coupons.reduce((s, c) => s + (c.redeemedCount || 0), 0);
  const restrictedCount = studio.coupons.filter(
    (c) =>
      (c.applicableCategories && !c.applicableCategories.includes("ALL")) ||
      (c.applicablePlanIds && c.applicablePlanIds.length > 0)
  ).length;

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[var(--fg-muted)]">Total Coupons</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums">{studio.coupons.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[var(--fg-muted)]">Active Coupons</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600 tabular-nums">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[var(--fg-muted)]">Plan-Targeted</p>
          <p className="mt-1 text-2xl font-extrabold text-[#2563EB] tabular-nums">{restrictedCount}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[var(--fg-muted)]">Total Redemptions</p>
          <p className="mt-1 text-2xl font-extrabold text-[#EB5000] tabular-nums">{totalUses}</p>
        </div>
      </div>

      {/* Create / Edit Coupon Form */}
      <form
        onSubmit={handleSubmit}
        className={cn(
          "rounded-2xl border bg-[var(--surface)] p-5 sm:p-6 space-y-5",
          editingId ? "border-[#EB5000] ring-1 ring-[#EB5000]/30" : "border-[var(--border)]"
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#EB5000] text-white">
              {editingId ? <Pencil className="h-4 w-4" /> : <Tag className="h-4 w-4" />}
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[var(--fg)]">
                {editingId ? `Edit Coupon: ${code}` : "Create New Coupon"}
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Choose exact plan categories or specific plans where this coupon code will work at checkout.
              </p>
            </div>
          </div>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border)] px-3 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" /> Cancel Edit
            </button>
          )}
        </div>

        {notice && (
          <p className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
            {notice}
          </p>
        )}
        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-600">
            {error}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 text-xs">
          <div>
            <label className="block font-semibold text-[var(--fg-muted)]">Coupon Code</label>
            <div className="mt-1 flex gap-1.5">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. SAVE20"
                className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-mono font-bold uppercase"
              />
              <button
                type="button"
                onClick={handleRandomCode}
                title="Generate random code"
                className="inline-flex h-10 items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold hover:border-[#EB5000] cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block font-semibold text-[var(--fg-muted)]">Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as "PERCENT" | "FIXED_MINOR")}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-2.5 font-semibold"
              >
                <option value="PERCENT">% Off</option>
                <option value="FIXED_MINOR">Flat Off</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[var(--fg-muted)]">
                {discountType === "PERCENT" ? "Percent (%)" : "Amount (₹/$)"}
              </label>
              <input
                type="number"
                min={1}
                max={discountType === "PERCENT" ? 100 : undefined}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-bold tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-[var(--fg-muted)]">Max Uses (Optional)</label>
            <input
              type="number"
              min={1}
              value={maxRedemptions}
              onChange={(e) => setMaxRedemptions(e.target.value)}
              placeholder="Unlimited"
              className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 tabular-nums"
            />
          </div>

          <div>
            <label className="block font-semibold text-[var(--fg-muted)]">Expiry Date (Optional)</label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
            />
          </div>
        </div>

        <div className="text-xs">
          <label className="block font-semibold text-[var(--fg-muted)]">
            Note / Campaign Label (Optional)
          </label>
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. New Year special discount for Bio Pro & Brand Growth plans"
            className="mt-1 h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3"
          />
        </div>

        {/* APPLICABLE PLAN CATEGORIES */}
        <div className="space-y-2 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
          <p className="text-xs font-bold text-[var(--fg)]">
            Kis-Kis Plan Ke Liye Kaam Karega (Applicable Categories)
          </p>
          <div className="flex flex-wrap gap-2">
            {COUPON_SCOPES.map((scope) => {
              const active = selectedCategories.includes(scope.id);
              return (
                <button
                  key={scope.id}
                  type="button"
                  onClick={() => toggleCategory(scope.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold transition cursor-pointer",
                    active
                      ? "border-transparent text-white shadow-xs"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  )}
                  style={active ? { backgroundColor: scope.color } : undefined}
                >
                  {scope.label}
                </button>
              );
            })}
          </div>

          {/* OPTIONAL SPECIFIC PLAN PICKER */}
          {selectableSpecificPlans.length > 0 && (
            <div className="border-t border-[var(--border)] pt-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-semibold text-[var(--fg-muted)]">
                  Specific Plans (Optional — agar kuch select na karo to upar wali category ke sabhi plans pe kaam karega)
                </p>
                {selectedPlanIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedPlanIds([])}
                    className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
                  >
                    Clear ({selectedPlanIds.length})
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {selectableSpecificPlans.map((p) => {
                  const picked = selectedPlanIds.includes(p.id);
                  const accent = PLAN_CATEGORY_META[p.category]?.accent || "#2563EB";
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => togglePlanId(p.id)}
                      className={cn(
                        "rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition",
                        picked
                          ? "border-transparent text-white"
                          : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--accent)]"
                      )}
                      style={picked ? { backgroundColor: accent } : undefined}
                    >
                      {p.name}
                      <span className="ml-1 opacity-75">({p.category})</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex h-10 items-center justify-center rounded-xl border border-[var(--border)] px-4 text-xs font-semibold text-[var(--fg)] cursor-pointer"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#EB5000] px-5 text-xs font-extrabold text-white cursor-pointer hover:opacity-95"
          >
            {editingId ? (
              <>
                <Save className="h-4 w-4" /> Save Coupon Changes
              </>
            ) : (
              <>
                <Plus className="h-4 w-4" /> Create Coupon
              </>
            )}
          </button>
        </div>
      </form>

      {/* Coupons List */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search code, plan, or category..."
              className="h-9 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-8 pr-4 text-xs"
            />
          </div>

          <select
            value={scopeFilter}
            onChange={(e) => setScopeFilter(e.target.value)}
            className="h-9 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold"
          >
            <option value="ALL_FILTER">Filter: All Scopes</option>
            {COUPON_SCOPES.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[var(--surface-muted)]/70 text-left uppercase tracking-wider text-[var(--fg-muted)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Works For (Plans / Scope)</th>
                  <th className="px-4 py-3 font-semibold">Discount</th>
                  <th className="px-4 py-3 font-semibold">Uses / Expiry</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {filteredCoupons.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-[var(--fg-muted)]">
                      No coupons found. Create your first coupon above!
                    </td>
                  </tr>
                ) : (
                  filteredCoupons.map((c) => {
                    const st = studio.stores[c.storeId];
                    const cats =
                      c.applicableCategories && c.applicableCategories.length > 0
                        ? c.applicableCategories
                        : ["ALL"];
                    const isExpired =
                      c.expiresAt ? Date.parse(c.expiresAt) < Date.now() : false;

                    return (
                      <tr key={c.id} className={editingId === c.id ? "bg-[#EB5000]/5" : undefined}>
                        <td className="px-4 py-3 align-top">
                          <p className="font-mono font-extrabold text-[var(--fg)]">{c.code}</p>
                          {c.description && (
                            <p className="mt-0.5 text-[10px] text-[var(--fg-muted)] max-w-[180px]">
                              {c.description}
                            </p>
                          )}
                          {c.storeId !== "GLOBAL" && c.storeId !== "ALL" && (
                            <p className="mt-0.5 text-[10px] text-[var(--fg-muted)]">
                              Store: {st ? `@${st.handle}` : c.storeId}
                            </p>
                          )}
                        </td>

                        <td className="px-4 py-3 align-top">
                          <div className="flex flex-wrap gap-1 max-w-[280px]">
                            {cats.map((cat) => {
                              const meta = SCOPE_META[cat];
                              return (
                                <span
                                  key={cat}
                                  className="rounded-full px-2 py-0.5 text-[10px] font-bold text-white"
                                  style={{ backgroundColor: meta?.color || "#475569" }}
                                >
                                  {meta?.label || cat}
                                </span>
                              );
                            })}
                          </div>
                          {c.applicablePlanIds && c.applicablePlanIds.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1 max-w-[280px]">
                              {c.applicablePlanIds.map((pid) => (
                                <span
                                  key={pid}
                                  className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--fg)]"
                                >
                                  {planById.get(pid)?.name || pid}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3 align-top font-bold text-[#EB5000] whitespace-nowrap">
                          {c.discountType === "PERCENT"
                            ? `${c.discountValue}% OFF`
                            : `₹/${(c.discountValue / 100).toFixed(2)} OFF`}
                        </td>

                        <td className="px-4 py-3 align-top tabular-nums whitespace-nowrap">
                          <p>
                            {c.redeemedCount} / {c.maxRedemptions ?? "∞"}
                          </p>
                          <p className="text-[10px] text-[var(--fg-muted)]">
                            {c.expiresAt
                              ? `Exp: ${new Date(c.expiresAt).toLocaleDateString("en-IN")}`
                              : "No expiry"}
                          </p>
                        </td>

                        <td className="px-4 py-3 align-top whitespace-nowrap">
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                              isExpired
                                ? "bg-rose-500/15 text-rose-600"
                                : c.isActive
                                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                  : "bg-amber-500/15 text-amber-700"
                            )}
                          >
                            {isExpired ? "EXPIRED" : c.isActive ? "ACTIVE" : "PAUSED"}
                          </span>
                        </td>

                        <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEdit(c)}
                              className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[10px] font-bold text-[var(--fg)] cursor-pointer hover:border-[#EB5000]"
                            >
                              <Pencil className="h-3 w-3" /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleCouponActive(c.id)}
                              className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-1 text-[10px] font-bold cursor-pointer hover:border-[#EB5000]"
                            >
                              {c.isActive ? (
                                <PauseCircle className="h-3 w-3" />
                              ) : (
                                <CheckCircle2 className="h-3 w-3" />
                              )}
                              {c.isActive ? "Pause" : "Activate"}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (editingId === c.id) resetForm();
                                deleteCoupon(c.id);
                              }}
                              className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 px-2.5 py-1 text-[10px] font-bold text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="h-3 w-3" /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
