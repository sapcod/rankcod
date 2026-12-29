"use client";

import { useEffect, useState } from "react";
import { Tag, Sparkles, X, CheckCircle2 } from "lucide-react";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import { applyCouponDiscount } from "@/services/creator-studio/pricing";

export interface AppliedCouponInfo {
  id: string;
  code: string;
  discountMinor: number;
  discountLabel: string;
}

const CONFETTI_COLORS = [
  "#EB5000",
  "#FF6B1A",
  "#10B981",
  "#F59E0B",
  "#3B82F6",
  "#EC4899",
];

/**
 * Full-screen celebration confetti overlay shown briefly when a coupon is applied.
 */
export function CouponCelebrationOverlay({
  active,
  code,
  savedLabel,
  onDone,
}: {
  active: boolean;
  code: string;
  savedLabel: string;
  onDone: () => void;
}) {
  useEffect(() => {
    if (!active) return;
    const t = setTimeout(onDone, 2300);
    return () => clearTimeout(t);
  }, [active, onDone]);

  if (!active) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-[200] flex items-center justify-center overflow-hidden"
    >
      <style>{`
        @keyframes dgp-confetti-fall {
          0% { transform: translateY(-15vh) rotate(0deg) scale(1); opacity: 1; }
          100% { transform: translateY(105vh) rotate(540deg) scale(0.85); opacity: 0; }
        }
        @keyframes dgp-pop-in {
          0% { transform: scale(0.75); opacity: 0; }
          60% { transform: scale(1.06); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
      `}</style>

      {Array.from({ length: 36 }).map((_, idx) => {
        const left = `${(idx * 2.8 + (idx % 5) * 3) % 98}%`;
        const delay = `${(idx % 9) * 0.06}s`;
        const duration = `${1.4 + (idx % 5) * 0.22}s`;
        const color = CONFETTI_COLORS[idx % CONFETTI_COLORS.length];
        const size = 8 + (idx % 4) * 3;
        return (
          <span
            key={idx}
            style={{
              position: "absolute",
              top: "-20px",
              left,
              width: `${size}px`,
              height: `${Math.round(size * 0.6)}px`,
              backgroundColor: color,
              borderRadius: idx % 2 === 0 ? "999px" : "2px",
              animation: `dgp-confetti-fall ${duration} cubic-bezier(0.2,0.8,0.3,1) ${delay} forwards`,
            }}
          />
        );
      })}

      <div
        style={{ animation: "dgp-pop-in 0.35s ease-out forwards" }}
        className="flex items-center gap-3 rounded-2xl border-2 border-emerald-500 bg-[var(--surface)] px-5 py-3.5 shadow-2xl"
      >
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-white">
          <Sparkles className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-extrabold text-[var(--fg)]">
            Coupon {code} Applied!
          </p>
          <p className="text-xs font-bold text-emerald-600">
            You saved {savedLabel}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Unified Coupon Input + Celebration trigger shared across all checkout modals/pages.
 */
export function CouponInputBox({
  subtotalMinor,
  currencySymbol = "$",
  storeId,
  planCategory,
  planId,
  applied,
  onApply,
  onClear,
}: {
  subtotalMinor: number;
  currencySymbol?: string;
  storeId?: string;
  planCategory?: string;
  planId?: string;
  applied: AppliedCouponInfo | null;
  onApply: (info: AppliedCouponInfo) => void;
  onClear: () => void;
}) {
  const { studio } = useCreatorStudioStore();
  const [input, setInput] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [celebrate, setCelebrate] = useState(false);

  function handleApply() {
    setErr(null);
    const code = input.trim().toUpperCase();
    if (!code) return;

    const match = studio.coupons.find(
      (c) =>
        c.code.toUpperCase() === code &&
        (c.storeId === "GLOBAL" || c.storeId === "ALL" || (storeId && c.storeId === storeId))
    );

    const res = applyCouponDiscount(subtotalMinor, match);
    if (!res.valid || !match) {
      setErr(res.reason || "Invalid or expired coupon code.");
      return;
    }

    // Check plan category / specific plan eligibility
    const cats = (match.applicableCategories || []).map((x) => x.toUpperCase());
    if (cats.length > 0 && !cats.includes("ALL")) {
      const targetCat = (planCategory || (storeId ? "STORE" : "")).toUpperCase();
      if (targetCat && !cats.includes(targetCat)) {
        setErr(`Coupon ${match.code} is not valid for this plan category (${targetCat}).`);
        return;
      }
    }
    if (match.applicablePlanIds && match.applicablePlanIds.length > 0 && planId) {
      if (!match.applicablePlanIds.includes(planId)) {
        setErr(`Coupon ${match.code} is not valid for the selected plan.`);
        return;
      }
    }

    const discountLabel =
      match.discountType === "PERCENT"
        ? `${match.discountValue}% (${currencySymbol}${(res.discountMinor / 100).toFixed(2)})`
        : `${currencySymbol}${(res.discountMinor / 100).toFixed(2)}`;

    onApply({
      id: match.id,
      code: match.code,
      discountMinor: res.discountMinor,
      discountLabel,
    });
    setInput("");
    setCelebrate(true);
  }

  return (
    <>
      <CouponCelebrationOverlay
        active={celebrate}
        code={applied?.code ?? ""}
        savedLabel={applied?.discountLabel ?? ""}
        onDone={() => setCelebrate(false)}
      />

      <div className="space-y-1.5">
        <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--fg-secondary)]">
          <Tag className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} /> Have a Coupon Code?
        </label>

        {applied ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              {applied.code} applied · Saved {applied.discountLabel}
            </span>
            <button
              type="button"
              onClick={onClear}
              aria-label="Remove coupon"
              className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-black/5 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value.toUpperCase())}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleApply();
                }
              }}
              placeholder="Enter coupon code (e.g. SAVE20)"
              className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-mono font-bold uppercase text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 focus:border-[var(--accent)] transition"
            />
            <button
              type="button"
              onClick={handleApply}
              className="h-10 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition cursor-pointer"
            >
              Apply
            </button>
          </div>
        )}

        {err && <p className="text-[11px] font-semibold text-rose-600">{err}</p>}
      </div>
    </>
  );
}
