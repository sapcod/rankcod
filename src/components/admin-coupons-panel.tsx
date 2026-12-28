"use client";

import { useMemo, useState } from "react";
import { Tag, Plus, Trash2, Search, Sparkles, CheckCircle2, PauseCircle } from "lucide-react";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import { cn } from "@/lib/utils";

export function AdminCouponsPanel() {
  const { studio, upsertCoupon, toggleCouponActive, deleteCoupon } = useCreatorStudioStore();
  const stores = useMemo(() => Object.values(studio.stores), [studio.stores]);

  const [storeId, setStoreId] = useState<string>(() => stores[0]?.id ?? "");
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState<"PERCENT" | "FIXED_MINOR">("PERCENT");
  const [value, setValue] = useState("20");
  const [maxRedemptions, setMaxRedemptions] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [q, setQ] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeStoreId = storeId || stores[0]?.id || "";

  const filteredCoupons = useMemo(() => {
    const query = q.trim().toLowerCase();
    return studio.coupons.filter((c) => {
      if (!query) return true;
      const st = studio.stores[c.storeId];
      return (
        c.code.toLowerCase().includes(query) ||
        (st?.handle || "").toLowerCase().includes(query) ||
        (st?.displayName || "").toLowerCase().includes(query)
      );
    });
  }, [studio.coupons, studio.stores, q]);

  function handleRandomCode() {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let out = "DGP";
    for (let i = 0; i < 5; i++) out += chars[Math.floor(Math.random() * chars.length)];
    setCode(out);
  }

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (!activeStoreId) {
      setError("No creator store found. Create a store in Studio first.");
      return;
    }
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

    upsertCoupon({
      id: `cpn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      storeId: activeStoreId,
      code: cleanCode,
      discountType,
      discountValue: discountType === "PERCENT" ? Math.round(numVal) : Math.round(numVal * 100),
      maxRedemptions: maxRedemptions.trim() ? Math.max(1, Math.round(Number(maxRedemptions))) : null,
      perCustomerLimit: 1,
      redeemedCount: 0,
      expiresAt: expiresAt ? new Date(expiresAt).toISOString() : undefined,
      isActive: true,
    });

    setNotice(`Coupon ${cleanCode} created and active!`);
    setCode("");
    setMaxRedemptions("");
    setExpiresAt("");
  }

  const activeCount = studio.coupons.filter((c) => c.isActive).length;
  const totalUses = studio.coupons.reduce((s, c) => s + (c.redeemedCount || 0), 0);

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-3 gap-3 text-xs">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[var(--fg-muted)]">Total Coupons</p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums">{studio.coupons.length}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[var(--fg-muted)]">Active Coupons</p>
          <p className="mt-1 text-2xl font-extrabold text-emerald-600 tabular-nums">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <p className="text-[var(--fg-muted)]">Total Redemptions</p>
          <p className="mt-1 text-2xl font-extrabold text-[#EB5000] tabular-nums">{totalUses}</p>
        </div>
      </div>

      {/* Create Coupon Form */}
      <form
        onSubmit={handleCreate}
        className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EB5000] text-white">
            <Tag className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-[var(--fg)]">Create New Coupon</h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Buyers can apply this coupon code directly at checkout on Bio Store digital products &amp; courses.
            </p>
          </div>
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

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          <div>
            <label className="block font-semibold text-[var(--fg-muted)]">Creator Store</label>
            <select
              value={activeStoreId}
              onChange={(e) => setStoreId(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 font-semibold"
            >
              {stores.length === 0 ? (
                <option value="">No stores available</option>
              ) : (
                stores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.displayName} (@{s.handle})
                  </option>
                ))
              )}
            </select>
          </div>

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

          <div className="flex items-end">
            <button
              type="submit"
              className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#EB5000] px-4 text-xs font-extrabold text-white cursor-pointer hover:opacity-95"
            >
              <Plus className="h-4 w-4" /> Create Coupon
            </button>
          </div>
        </div>
      </form>

      {/* Coupons List */}
      <div className="space-y-3">
        <div className="relative max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--fg-muted)]" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search coupon code or store..."
            className="h-9 w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-8 pr-4 text-xs"
          />
        </div>

        <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[var(--surface-muted)]/70 text-left uppercase tracking-wider text-[var(--fg-muted)]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Code</th>
                  <th className="px-4 py-3 font-semibold">Store</th>
                  <th className="px-4 py-3 font-semibold">Discount</th>
                  <th className="px-4 py-3 font-semibold">Uses</th>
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
                    return (
                      <tr key={c.id}>
                        <td className="px-4 py-3 font-mono font-extrabold text-[var(--fg)]">{c.code}</td>
                        <td className="px-4 py-3 text-[var(--fg-muted)]">
                          {st ? `${st.displayName} (@${st.handle})` : c.storeId}
                        </td>
                        <td className="px-4 py-3 font-bold text-[#EB5000]">
                          {c.discountType === "PERCENT"
                            ? `${c.discountValue}% OFF`
                            : `₹/${(c.discountValue / 100).toFixed(2)} OFF`}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          {c.redeemedCount} / {c.maxRedemptions ?? "∞"}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[10px] font-bold",
                              c.isActive
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                : "bg-amber-500/15 text-amber-700"
                            )}
                          >
                            {c.isActive ? "ACTIVE" : "PAUSED"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => toggleCouponActive(c.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-1 text-[10px] font-bold cursor-pointer hover:border-[#EB5000]"
                          >
                            {c.isActive ? <PauseCircle className="h-3 w-3" /> : <CheckCircle2 className="h-3 w-3" />}
                            {c.isActive ? "Pause" : "Activate"}
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteCoupon(c.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 px-2.5 py-1 text-[10px] font-bold text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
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
