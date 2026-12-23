"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Sparkles, ArrowRight } from "lucide-react";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";

/**
 * Compatibility route after moving Pricing from the public header
 * into the authenticated `/dashboard/plans` Plans & Promotions Center.
 */
export default function PricingCompatibilityPage() {
  const router = useRouter();
  const { user, ready } = useLocalAuth();
  const { openAuthModal } = useAuthModal();

  useEffect(() => {
    if (ready && user) {
      router.replace("/dashboard/plans");
    }
  }, [ready, user, router]);

  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center space-y-5">
      <div
        className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
        style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
      >
        <Sparkles className="h-7 w-7" />
      </div>
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-[var(--fg)]">
          Plans &amp; Promotions Moved Inside Your Dashboard
        </h1>
        <p className="text-sm text-[var(--fg-muted)] leading-relaxed">
          To keep Degepe transparent and personalized, Creator Bio plans, CPC credit packs, sponsored placements, and banner advertising options now live inside your authenticated Plans &amp; Promotions Center.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={() => openAuthModal("login", "/dashboard/plans")}
          className="inline-flex h-11 items-center gap-2 rounded-xl px-6 text-sm font-bold text-white cursor-pointer hover:opacity-90"
          style={{ backgroundColor: "var(--accent)" }}
        >
          <Lock className="h-4 w-4" /> Sign In to View Plans
        </button>
        <Link
          href="/creators"
          className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--fg)]"
        >
          Browse Creators Free <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
