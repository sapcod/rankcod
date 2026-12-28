"use client";

import Link from "next/link";
import { Rocket, Sparkles, TrendingUp, BadgeCheck, ArrowUpRight } from "lucide-react";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { calculateGrowthScore } from "@/services/ecosystem";

export default function LaunchpadPage() {
  const { state } = useDemoStore();
  const { platform } = usePlatformStore();
  const { ecosystem } = useEcosystemStore();

  const eligible = state.listings.filter((l) => l.status === "ACTIVE" || l.status === "APPROVED");
  const spotlight = eligible[0];
  // Prioritize lower-spend / emerging creators for fair organic exposure
  const emerging = [...eligible]
    .sort((a, b) => (a.bids.YEARLY ?? 0) - (b.bids.YEARLY ?? 0))
    .slice(0, 6);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-8">
      <div className="space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          <Rocket className="h-3.5 w-3.5" /> Free Organic Program · Zero Paid Advantage
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">
          Creator Launchpad &amp; Creator of the Day
        </h1>
        <p className="max-w-2xl text-sm text-[var(--fg-muted)]">
          Money doesn&apos;t define talent. Small and emerging creators get free homepage exposure, transparent Growth Scores, and community recognition.
        </p>
      </div>

      {/* Creator of the Day Spotlight */}
      {spotlight && (() => {
        const media = platform.creatorMedia[spotlight.slug];
        const gs = calculateGrowthScore(
          {
            audienceGrowthPct: 78,
            genuineEngagementPct: 84,
            contentConsistencyPct: 88,
            communityParticipationPct: 80,
            profileCompletenessPct: spotlight.isVerified ? 95 : 70,
            organicPerformancePct: 82,
            achievementsPct: 76,
            paidSpendCents: spotlight.bids.YEARLY ?? 0, // Strictly ignored inside calculateGrowthScore
          },
          ecosystem.growthWeights
        );
        return (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="relative">
                <CreatorAvatar
                  name={spotlight.displayName}
                  initials={spotlight.initials}
                  src={media?.src}
                  imageType={media?.imageType ?? "INITIALS"}
                  accentGradient={spotlight.accentColor}
                  sizePx={76}
                  roundedClass="rounded-full"
                />
                <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-[var(--surface)] p-[2px]">
                  <PlatformIcon platform={spotlight.platform} sizePx={20} className="rounded-full" />
                </span>
              </div>
              <div className="space-y-1">
                <p className="inline-flex items-center gap-1 text-xs font-extrabold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                  <Sparkles className="h-3.5 w-3.5" /> Creator of the Day
                </p>
                <h2 className="text-2xl font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                  {spotlight.displayName}
                  {spotlight.isVerified && <BadgeCheck className="h-5 w-5 text-emerald-500" />}
                </h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  {spotlight.platform} · {spotlight.handle} · {spotlight.countryCode} — {spotlight.description}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">Growth Score</p>
                <p className="text-2xl font-extrabold text-emerald-600 tabular-nums">{gs.score}<span className="text-xs text-[var(--fg-muted)]">/100</span></p>
              </div>
              <Link
                href={`/creator/${spotlight.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
                style={{ backgroundColor: "var(--accent)" }}
              >
                View Profile <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        );
      })()}

      {/* Undiscovered & Rising Creators */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[var(--fg)] flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-emerald-500" />
            Undiscovered &amp; Rising Talent
          </h2>
          <Link href="/creators" className="text-xs font-bold hover:underline" style={{ color: "var(--accent)" }}>
            Full Fair Directory →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {emerging.map((c) => {
            const media = platform.creatorMedia[c.slug];
            return (
              <Link
                key={c.id}
                href={`/creator/${c.slug}`}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 hover:bg-[var(--surface-muted)] transition-colors space-y-3"
              >
                <div className="flex items-center gap-3">
                  <CreatorAvatar
                    name={c.displayName}
                    initials={c.initials}
                    src={media?.src}
                    imageType={media?.imageType ?? "INITIALS"}
                    accentGradient={c.accentColor}
                    sizePx={48}
                    roundedClass="rounded-full"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[var(--fg)]">{c.displayName}</p>
                    <p className="truncate text-xs text-[var(--fg-muted)] flex items-center gap-1">
                      <PlatformIcon platform={c.platform} sizePx={13} className="rounded-full" />
                      {c.platform} · {c.countryCode}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[var(--fg-muted)] line-clamp-2">{c.description}</p>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
