"use client";

import { Suspense, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Calendar, Download, Mail, Package, ShieldCheck } from "lucide-react";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import { StudioWordmark } from "@/components/creator-studio/studio-brand";
import "@/components/creator-studio/studio.css";

function PurchasesInner() {
  const params = useSearchParams();
  const initialEmail = params.get("email") || "";
  const { studio, hydrated } = useCreatorStudioStore();
  const [email, setEmail] = useState(initialEmail);
  const [lookupEmail, setLookupEmail] = useState(initialEmail.trim().toLowerCase());
  const [recoveryMsg, setRecoveryMsg] = useState<string | null>(null);

  const items = useMemo(() => {
    if (!lookupEmail) return [];
    return studio.entitlements.filter(
      (e) => e.buyerEmail.toLowerCase() === lookupEmail && e.status === "ACTIVE"
    );
  }, [studio.entitlements, lookupEmail]);

  async function handleRecover(e: React.FormEvent) {
    e.preventDefault();
    setLookupEmail(email.trim().toLowerCase());
    const res = await fetch("/api/v1/studio/purchases/recover", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => null) : null;
    setRecoveryMsg(
      data?.message ??
        "If any purchases match that email address, a single-use access link has been queued."
    );
  }

  return (
    <div className="bio-scope min-h-screen w-full px-4 py-8">
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <StudioWordmark href="/" widthPx={120} />
            <span className="h-5 w-px bg-[var(--studio-border-strong)]" />
            <span className="text-sm font-medium text-[var(--studio-fg-secondary)]">My Purchases</span>
          </div>
          <Link href="/" className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--studio-fg-secondary)] hover:text-[var(--studio-fg)]">
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
        </div>

        <form onSubmit={handleRecover} className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-5 space-y-3">
          <h1 className="text-xl font-bold text-[var(--studio-fg)]">Access your purchases</h1>
          <p className="text-xs text-[var(--studio-fg-secondary)]">
            Enter the email used at checkout to view your local sandbox purchases or request a secure single-use recovery link.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="priya.verma@gmail.com"
              className="h-11 flex-1 rounded-xl border border-[var(--studio-border)] bg-[var(--studio-surface)] px-3.5 text-sm outline-none focus:border-[var(--studio-accent)]"
            />
            <button
              type="submit"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--studio-accent)] px-5 text-sm font-semibold text-white hover:bg-[var(--studio-accent-hover)] cursor-pointer"
            >
              <Mail className="h-4 w-4" /> Find orders
            </button>
          </div>
          {recoveryMsg && (
            <p className="flex items-center gap-2 rounded-lg bg-[var(--studio-bg)] p-2.5 text-xs text-[var(--studio-fg-secondary)]">
              <ShieldCheck className="h-4 w-4 shrink-0 text-[#16A34A]" /> {recoveryMsg}
            </p>
          )}
        </form>

        {hydrated && lookupEmail && (
          <div className="space-y-3">
            {items.length === 0 ? (
              <div className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-8 text-center text-sm text-[var(--studio-fg-muted)]">
                No active local purchases found for {lookupEmail}.
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="rounded-2xl border border-[var(--studio-border)] bg-[var(--studio-surface)] p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Package className="h-4 w-4 text-[var(--studio-accent)]" />
                      <h2 className="font-bold text-[var(--studio-fg)]">{item.offerTitle}</h2>
                    </div>
                    <p className="text-xs text-[var(--studio-fg-secondary)]">
                      From {item.sellerName} (@{item.sellerHandle}) · Active entitlement
                    </p>
                    {item.bookingSlot && (
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--studio-accent)]">
                        <Calendar className="h-3.5 w-3.5" />{" "}
                        {new Date(item.bookingSlot.start).toLocaleString("en-IN")} ({item.bookingSlot.timezone})
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      alert("Verified entitlement! Private signed file delivery activates once R2/S3 credentials are configured.")
                    }
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--studio-accent)] px-4 text-xs font-semibold text-white cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" /> Access item
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function MyPurchasesPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm">Loading purchases…</div>}>
      <PurchasesInner />
    </Suspense>
  );
}
