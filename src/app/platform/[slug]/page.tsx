"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ShieldCheck, ExternalLink } from "lucide-react";
import { LegalPageShell } from "@/components/legal-page-shell";
import { useDemoStore } from "@/lib/demo-store";
import { formatUsdCents } from "@/lib/utils";

export default function PlatformDetailPage() {
  const params = useParams();
  const slug = String(params?.slug ?? "");
  const displayName = slug
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");

  const { state } = useDemoStore();
  const matching = state.listings.filter(
    (l) =>
      (l.status === "ACTIVE" || l.status === "APPROVED") &&
      (l.platformSlug === slug || l.platform.toLowerCase().replace(/[^a-z0-9]+/g, "-") === slug)
  );

  return (
    <LegalPageShell
      title={`${displayName} Leaderboard`}
      subtitle={`Approved public profiles and sponsored promotional placements on ${displayName}. Paid rankings are strictly separated from organic discovery.`}
      badge="Platform Scope"
    >
      {matching.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-3">
          <p className="text-sm text-[var(--fg-muted)]">
            No confirmed {displayName} listings yet in this demo preview. Be the first to claim #1 starting at $1.00 USD.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link
              href="/promote"
              className="rounded-full bg-[#2563EB] px-5 py-2 text-xs font-semibold text-white"
            >
              Submit {displayName} Profile
            </Link>
            <Link
              href="/platforms"
              className="rounded-full border border-[var(--border)] px-5 py-2 text-xs font-semibold text-[var(--fg)]"
            >
              All Platforms
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {matching.map((entry, idx) => (
            <div
              key={entry.id}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 text-center text-sm font-bold text-[#2563EB]">
                  #{idx + 1}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-sm font-bold text-[var(--fg)]">
                      {entry.displayName}
                    </span>
                    {entry.isVerified && <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />}
                  </div>
                  <p className="truncate text-xs text-[var(--fg-muted)]">{entry.title}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-sm font-extrabold text-[#2563EB] tabular-nums">
                  {formatUsdCents(entry.bids.QUARTERLY ?? 0, { compact: true })}
                </span>
                <a
                  href={entry.publicUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-3 py-1 text-xs font-medium hover:bg-[var(--surface-muted)]"
                >
                  Visit <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </LegalPageShell>
  );
}
