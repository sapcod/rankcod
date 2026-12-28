"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Trophy,
  LayoutDashboard,
  Sparkles,
  Download,
  ShieldCheck,
  Receipt,
} from "lucide-react";

function PaymentSuccessContent() {
  const sp = useSearchParams();
  const isPending = sp.get("pending") === "1";
  const invoice = sp.get("invoice") || "CR-2026-DEMO";
  const listing = sp.get("listing") || "Your Listing";
  const platform = sp.get("platform") || "Social Profile";
  const arena = (sp.get("arena") || "HALF_YEARLY").replace("_", "-");
  const bid = sp.get("bid") || "1";
  const paidUsd = sp.get("paidUsd") || "1.00";
  const local = sp.get("local") || `$${paidUsd}`;
  const gateway = sp.get("gateway") || "STRIPE";

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-14 sm:px-6">
      <div className="mx-auto max-w-2xl rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-sm">
        {/* Top Accent Banner */}
        <div
          className={
            isPending
              ? "bg-amber-500/10 border-b border-amber-500/25 px-6 py-8 text-center space-y-3"
              : "bg-emerald-500/10 border-b border-emerald-500/20 px-6 py-8 text-center space-y-3"
          }
        >
          <div
            className={
              isPending
                ? "mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500 text-white shadow-md"
                : "mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#10B981] text-white shadow-md"
            }
          >
            {isPending ? <Clock className="h-9 w-9" /> : <CheckCircle2 className="h-9 w-9" />}
          </div>
          <span
            className={
              isPending
                ? "inline-block rounded-full bg-amber-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300"
                : "inline-block rounded-full bg-emerald-500/15 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#10B981]"
            }
          >
            {isPending ? "Pending Admin Approval · Not Live Yet" : "Payment Confirmed · Verified Ledger Credit"}
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            {isPending ? "Payment Request Submitted!" : "You're Live on the Leaderboard!"}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--fg-muted)] max-w-md mx-auto">
            {isPending ? (
              <>
                Our admin team will verify your payment before activating your{" "}
                <strong className="text-[var(--fg)]">{arena}</strong> leaderboard rank. You&apos;ll receive an email confirmation once approved.
              </>
            ) : (
              <>
                Your promotional contribution has been recorded in integer USD cents for the independent{" "}
                <strong className="text-[var(--fg)]">{arena}</strong> arena.
              </>
            )}
          </p>
        </div>

        {/* Receipt Card */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
              <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                <Receipt className="h-3.5 w-3.5" /> Digital Receipt
              </span>
              <span className="font-mono font-bold text-[var(--fg)]">{invoice}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--fg-muted)]">Listing / Profile</span>
              <strong className="text-[var(--fg)]">{listing} ({platform})</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--fg-muted)]">Competition Arena</span>
              <strong className="text-[var(--fg)]">{arena}</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--fg-muted)]">New Confirmed Total Bid</span>
              <strong className="tabular-nums" style={{ color: "var(--accent)" }}>${bid}.00 USD</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--fg-muted)]">Payment Gateway</span>
              <strong className="text-[var(--fg)]">{gateway}</strong>
            </div>
            <div className="flex justify-between pt-2.5 border-t border-[var(--border)]">
              <span className="font-semibold text-[var(--fg)]">
                {isPending ? "Total Submitted (Pending)" : "Total Settled"}
              </span>
              <strong
                className={
                  isPending
                    ? "text-base tabular-nums text-amber-600"
                    : "text-base tabular-nums text-[#10B981]"
                }
              >
                {local} <span className="text-xs font-normal text-[var(--fg-muted)]">(≈ ${paidUsd} USD)</span>
              </strong>
            </div>
          </div>

          {/* Primary Actions */}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <Link
              href="/"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl text-sm font-bold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Trophy className="h-4 w-4" /> View Live Leaderboard
            </Link>
            <Link
              href="/dashboard?tab=transactions"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              <LayoutDashboard className="h-4 w-4" /> Dashboard &amp; History
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[var(--fg-muted)]">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg)] hover:underline cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Print / Save Receipt PDF
              </button>
              <Link
                href={`/invoice/${encodeURIComponent(invoice)}`}
                className="inline-flex items-center gap-1.5 font-semibold text-[#EB5000] hover:underline"
              >
                <Receipt className="h-3.5 w-3.5" /> Open Tax Invoice →
              </Link>
            </div>
            <Link href="/dashboard/plans" className="inline-flex items-center gap-1 font-semibold hover:underline" style={{ color: "var(--accent)" }}>
              <Sparkles className="h-3.5 w-3.5" /> Explore Bio &amp; CPC Plans →
            </Link>
          </div>

          <p className="flex items-start gap-2 rounded-xl bg-[var(--surface-muted)]/60 p-3 text-[11px] text-[var(--fg-muted)]">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" />
            In production, balances update atomically only after signed webhook reconciliation. Positions remain open to higher qualifying bids.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-[1200px] px-4 py-20 text-center text-sm text-[var(--fg-muted)]">Loading receipt…</div>}>
      <PaymentSuccessContent />
    </Suspense>
  );
}
