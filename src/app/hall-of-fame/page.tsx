"use client";

import Link from "next/link";
import { Trophy, Award, ShieldCheck, Share2 } from "lucide-react";
import { LegalPageShell } from "@/components/legal-page-shell";
import { useDemoStore } from "@/lib/demo-store";
import { formatUsdCents } from "@/lib/utils";
import type { ArenaKey } from "@/data/demo-data";

const ARENAS: Array<{ key: ArenaKey; label: string }> = [
  { key: "YEARLY", label: "Yearly Sponsored Leaders (1 Year)" },
  { key: "HALF_YEARLY", label: "Half-Yearly Sponsored Leaders (6 Months)" },
  { key: "MONTHLY", label: "Monthly Top 3" },
  { key: "WEEKLY", label: "Weekly Top 3" },
  { key: "DAILY", label: "Daily Top 3" },
];

export default function HallOfFamePage() {
  const { state } = useDemoStore();

  return (
    <LegalPageShell
      title="Hall of Fame"
      subtitle="Historical and current top-ranked promotional achievements across Daily (max 1 day #1), Weekly, Monthly, Half-Yearly (6 mo · $1+), and Yearly (1 yr · $2+) arenas. Achievements represent sponsored bid rankings — no cash prizes or financial returns."
      badge="Achievements Archive"
    >
      <div className="grid gap-4 md:grid-cols-2">
        {ARENAS.map((arena) => {
          const leaders = [...state.listings]
            .filter((l) => l.bids[arena.key] > 0 && (l.status === "ACTIVE" || l.status === "APPROVED"))
            .sort((a, b) => b.bids[arena.key] - a.bids[arena.key])
            .slice(0, 3);

          return (
            <section
              key={arena.key}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-[var(--fg)]">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  {arena.label}
                </h2>
                <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[10px] font-medium text-[var(--fg-muted)]">
                  Sponsored
                </span>
              </div>

              <div className="space-y-2">
                {leaders.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between rounded-xl bg-[var(--surface-muted)]/60 px-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Award className={`h-4 w-4 shrink-0 ${idx === 0 ? "text-amber-500" : "text-[#2563EB]"}`} />
                      <span className="truncate font-semibold text-[var(--fg)]">{entry.displayName}</span>
                      {entry.isVerified && <ShieldCheck className="h-3.5 w-3.5 text-[#10B981] shrink-0" />}
                    </div>
                    <span className="font-bold text-[#2563EB] tabular-nums shrink-0">
                      {formatUsdCents(entry.bids[arena.key], { compact: true })}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-xs">
        <div className="flex items-center gap-2">
          <Share2 className="h-4 w-4 text-[#2563EB]" />
          <span>Shareable achievement badges carry the period date, category, and sponsored disclosure.</span>
        </div>
        <Link href="/winners" className="font-semibold text-[#2563EB] hover:underline">
          View Winners Archive →
        </Link>
      </section>
    </LegalPageShell>
  );
}
