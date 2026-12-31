"use client";

import { useEffect, useState } from "react";
import { Tag, Sparkles, X, CheckCircle2, Loader2 } from "lucide-react";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import {
  applyCouponDiscount,
  validateCouponForCheckout,
} from "@/services/creator-studio/pricing";
import type { StudioCoupon } from "@/services/creator-studio/types";

export interface AppliedCouponInfo {
  id: string;
  code: string;
  discountMinor: number;
  discountLabel: string;
  discountType?: "PERCENT" | "FIXED_MINOR";
  discountValue?: number;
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
  const [checking, setChecking] = useState(false);
  const [celebrate, setCelebrate] = useState(false);
  const [serverCoupon, setServerCoupon] = useState<StudioCoupon | null>(null);

  // Keep discount amount & label fresh if user changes bid / subtotal / plan / arena after applying
  useEffect(() => {
    if (!applied) return;
    const localCoupon =
      studio.coupons.find((c) => c.id === applied.id) ||
      (serverCoupon?.id === applied.id ? serverCoupon : undefined);
    if (localCoupon) {
      const check = validateCouponForCheckout(
        subtotalMinor,
        [localCoupon],
        applied.code,
        { storeId, planCategory, planId }
      );
      if (!check.valid) {
        onClear();
        setErr(check.reason || "Coupon is no longer valid for this selection.");
        return;
      }
      const nextLabel =
        localCoupon.discountType === "PERCENT"
          ? `${localCoupon.discountValue}% (${currencySymbol}${(check.discountMinor / 100).toFixed(2)})`
          : `${currencySymbol}${(check.discountMinor / 100).toFixed(2)}`;
      if (
        check.discountMinor !== applied.discountMinor ||
        nextLabel !== applied.discountLabel
      ) {
        onApply({
          ...applied,
          discountMinor: check.discountMinor,
          discountLabel: nextLabel,
          discountType: localCoupon.discountType,
          discountValue: localCoupon.discountValue,
        });
      }
      return;
    }

    if (applied.discountType && typeof applied.discountValue === "number") {
      const recomputed = applyCouponDiscount(subtotalMinor, {
        id: applied.id,
        storeId: storeId || "GLOBAL",
        code: applied.code,
        discountType: applied.discountType,
        discountValue: applied.discountValue,
        maxRedemptions: null,
        perCustomerLimit: 1,
        redeemedCount: 0,
        isActive: true,
      });
      if (recomputed.valid) {
        const nextLabel =
          applied.discountType === "PERCENT"
            ? `${applied.discountValue}% (${currencySymbol}${(recomputed.discountMinor / 100).toFixed(2)})`
            : `${currencySymbol}${(recomputed.discountMinor / 100).toFixed(2)}`;
        if (
          recomputed.discountMinor !== applied.discountMinor ||
          nextLabel !== applied.discountLabel
        ) {
          onApply({
            ...applied,
            discountMinor: recomputed.discountMinor,
            discountLabel: nextLabel,
          });
        }
      }
    }
  }, [applied, subtotalMinor, currencySymbol, storeId, planCategory, planId, studio.coupons, serverCoupon, onApply, onClear]);

  function finishApply(match: StudioCoupon, discountMinor: number) {
    const discountLabel =
      match.discountType === "PERCENT"
        ? `${match.discountValue}% (${currencySymbol}${(discountMinor / 100).toFixed(2)})`
        : `${currencySymbol}${(discountMinor / 100).toFixed(2)}`;

    onApply({
      id: match.id,
      code: match.code,
      discountMinor,
      discountLabel,
      discountType: match.discountType,
      discountValue: match.discountValue,
    });
    setInput("");
    setCelebrate(true);
  }

  async function handleApply() {
    setErr(null);
    const code = input.trim().toUpperCase();
    if (!code) return;

    // 1. Validate against local studio store first for instant response
    const localRes = validateCouponForCheckout(
      subtotalMinor,
      studio.coupons,
      code,
      { storeId, planCategory, planId }
    );

    if (localRes.valid && localRes.coupon) {
      finishApply(localRes.coupon, localRes.discountMinor);
      return;
    }

    // If local store already has this code and rejected it for a specific rule (expired/category/plan/paused),
    // still double-check server once in case Admin just edited/reactivated it on another tab/device.
    setChecking(true);
    try {
      const resp = await fetch("/api/v1/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          code,
          subtotalMinor: Math.max(0, Math.round(subtotalMinor)),
          storeId,
          planCategory,
          planId,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          ok?: boolean;
          valid?: boolean;
          discountMinor?: number;
          coupon?: StudioCoupon;
          reason?: string;
        };
        if (data.valid && data.coupon && typeof data.discountMinor === "number") {
          setServerCoupon(data.coupon);
          finishApply(data.coupon, data.discountMinor);
          return;
        }
        if (data.reason && data.reason !== "Coupon code not found.") {
          setErr(data.reason);
          return;
        }
      }
    } catch {
      // fall back to local reason when offline
    } finally {
      setChecking(false);
    }

    setErr(localRes.reason || "Invalid or expired coupon code.");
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
              onClick={() => {
                setServerCoupon(null);
                onClear();
              }}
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
                  void handleApply();
                }
              }}
              placeholder="Enter coupon code (e.g. SAVE20)"
              className="h-10 flex-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-mono font-bold uppercase text-[var(--fg)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/30 focus:border-[var(--accent)] transition"
            />
            <button
              type="button"
              disabled={checking}
              onClick={() => void handleApply()}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-60 transition cursor-pointer"
            >
              {checking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              {checking ? "Checking" : "Apply"}
            </button>
          </div>
        )}

        {err && <p className="text-[11px] font-semibold text-rose-600">{err}</p>}
      </div>
    </>
  );
}
