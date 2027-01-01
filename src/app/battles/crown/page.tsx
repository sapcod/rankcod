"use client";

import Link from "next/link";
import { Crown, ShieldCheck, Swords, Trophy } from "lucide-react";
import { BattleArenaNav } from "@/components/battle-arena-nav";
import { BattleMatchCard } from "@/components/battle-match-card";
import { CreatorAvatar } from "@/components/creator-media";
import { useEngagementStore } from "@/lib/engagement-store";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";

export default function CrownPage() {
  const { engagement } = useEngagementStore();
  const { state: demoState } = useDemoStore();
  const { platform } = usePlatformStore();

  const crownBattles = engagement.battles.filter((b) => b.arenaSection === "CROWN");
  const featured = crownBattles[0] ?? [...engagement.battles].sort((a, b) => (b.votesA + b.votesB) - (a.votesA + a.votesB))[0];
  const holderName = featured ? (featured.votesA >= featured.votesB ? featured.creatorAName : featured.creatorBName) : "PixelCraft Studio";
  const holderId = featured ? (featured.votesA >= featured.votesB ? featured.creatorAId : featured.creatorBId) : "lst-2";

  function getAvatar(listingId: string) {
    const l = demoState.listings.find((x) => x.id === listingId);
    return l ? platform.creatorMedia[l.slug]?.src : undefined;
  }

  return (
    <div className="mx-auto w-full max-w-[1360px] px-4 py-10 sm:px-6 space-y-6">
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
            <span className="text-xs font-semibold text-[var(--fg-muted)]">Live Leader</span>
          </div>
          <div className="flex items-center gap-4">
            <CreatorAvatar
              name={holderName}
              src={getAvatar(holderId)}
              imageType={getAvatar(holderId) ? "SOCIAL_IMAGE" : "INITIALS"}
              sizePx={64}
              roundedClass="rounded-2xl ring-2 ring-amber-400/60"
            />
            <div>
              <h2 className="text-xl font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                {holderName} <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Top-voted Battle Champion · Managed in Admin Battles
              </p>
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

      {crownBattles.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-extrabold text-[var(--fg)]">Active Crown Defense Battles</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {crownBattles.map((b) => (
              <BattleMatchCard
                key={b.id}
                battle={b}
                avatarASrc={getAvatar(b.creatorAId)}
                avatarBSrc={getAvatar(b.creatorBId)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
