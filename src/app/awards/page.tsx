"use client";

import { Award, Trophy, ShieldCheck, Vote } from "lucide-react";
import Link from "next/link";

const ORGANIC_AWARDS = [
  { title: "Creator of the Month — December 2026", winner: "PixelCraft Studio", type: "Organic Community Vote", badge: "Hall of Fame" },
  { title: "Battle Champion — Winter Arena", winner: "NovaPulse AI", type: "Free 1v1 Bracket", badge: "Crown Holder" },
  { title: "Rising Star Breakthrough", winner: "LensCraft Co", type: "Zero-Spend Discovery", badge: "Rising Star" },
];

const SPONSORED_RECORDS = [
  { title: "3 Months #1 Sponsored Leader", winner: "NovaPulse AI", type: "Paid Promotional Spend (3 Mo · $1+)", badge: "Sponsored" },
  { title: "Monthly Summit #1 Sponsored", winner: "NovaPulse AI", type: "Paid Promotional Spend", badge: "Sponsored" },
];

export default function AwardsPage() {
  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-8">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-700 dark:text-amber-300">
          <Award className="h-3.5 w-3.5" /> Global Recognition Archive
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">Global Creator Awards &amp; Milestones</h1>
        <p className="max-w-2xl text-sm text-[var(--fg-muted)]">
          Organic awards and sponsored promotional records are permanently separated. Payment can never guarantee an organic award.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)] flex items-center gap-2">
          <Vote className="h-5 w-5 text-emerald-500" /> Organic &amp; Community Awards
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ORGANIC_AWARDS.map((a) => (
            <div key={a.title} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="h-3 w-3" /> {a.badge}
              </span>
              <h3 className="text-sm font-bold text-[var(--fg)]">{a.title}</h3>
              <p className="text-base font-extrabold" style={{ color: "var(--accent)" }}>{a.winner}</p>
              <p className="text-xs text-[var(--fg-muted)]">{a.type}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)] flex items-center gap-2">
          <Trophy className="h-5 w-5" style={{ color: "var(--accent)" }} /> Sponsored Promotional Records
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SPONSORED_RECORDS.map((s) => (
            <div key={s.title} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 flex items-center justify-between gap-4">
              <div>
                <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>{s.badge}</span>
                <h3 className="mt-2 text-sm font-bold text-[var(--fg)]">{s.title}</h3>
                <p className="text-xs text-[var(--fg-muted)]">{s.type}</p>
              </div>
              <p className="text-base font-extrabold text-[var(--fg)]">{s.winner}</p>
            </div>
          ))}
        </div>
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/hall-of-fame" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--fg)]">
          View Hall of Fame →
        </Link>
        <Link href="/winners" className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--fg)]">
          View Period Winners Archive →
        </Link>
      </div>
    </div>
  );
}
