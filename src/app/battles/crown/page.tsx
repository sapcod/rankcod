"use client";

import Link from "next/link";
import { Crown, ShieldCheck, Swords, Trophy } from "lucide-react";
import { BattleArenaNav } from "@/components/battle-arena-nav";

export default function CrownPage() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">
          Defend the Crown
        </h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Current title holder faces eligible challengers. Verified wins extend the streak; a challenger victory transfers the digital crown.
        </p>
      </div>

      <BattleArenaNav />

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-amber-400/40 bg-[var(--surface-tint-1)] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-600 dark:text-amber-300">
              <Crown className="h-4 w-4" /> Current Crown Holder
            </span>
            <span className="text-xs font-semibold text-[var(--fg-muted)]">3 Successful Defenses</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-500 to-orange-500 text-lg font-extrabold text-white">
              PC
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                PixelCraft Studio <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">YouTube · Longest Streak: 3 defenses</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Link
              href="/battles/challenge"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Swords className="h-3.5 w-3.5" /> Challenge Crown Holder
            </Link>
            <Link
              href="/battles"
              className="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--fg)]"
            >
              View Live Battles →
            </Link>
          </div>
        </div>

        {/* Title Defense History & Rules */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
          <h2 className="text-sm font-bold text-[var(--fg)] flex items-center gap-2">
            <Trophy className="h-4 w-4" style={{ color: "var(--accent)" }} />
            Recent Title Defenses
          </h2>
          <div className="divide-y divide-[var(--border)] text-xs">
            {[
              { opp: "CloudKit CLI", score: "57% – 43%", date: "Defense #3 · Verified" },
              { opp: "DesignTokens IO", score: "61% – 39%", date: "Defense #2 · Verified" },
              { opp: "VectorForge", score: "54% – 46%", date: "Defense #1 · Verified" },
            ].map((row) => (
              <div key={row.opp} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-bold text-[var(--fg)]">vs {row.opp}</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">{row.date}</p>
                </div>
                <span className="font-bold tabular-nums text-[#10B981]">{row.score}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
