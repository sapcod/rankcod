"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { GitCompare, BadgeCheck, ArrowUpRight, ShieldCheck, BarChart3, ThumbsUp, Sparkles } from "lucide-react";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { RelatedPagesStrip } from "@/components/related-pages-strip";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { calculateGrowthScore } from "@/services/ecosystem";

const BAR_COLORS = ["var(--accent)", "#10B981", "#7C3AED", "#F59E0B"];

export default function CompareCreatorsPage() {
  const { state } = useDemoStore();
  const { platform } = usePlatformStore();
  const { engagement } = useEngagementStore();
  const { ecosystem } = useEcosystemStore();

  const publicCreators = useMemo(
    () => state.listings.filter((l) => l.status === "ACTIVE" || l.status === "APPROVED").slice(0, 20),
    [state.listings]
  );

  const [selectedIds, setSelectedIds] = useState<string[]>([
    publicCreators[0]?.id ?? "",
    publicCreators[1]?.id ?? "",
  ]);

  function toggleId(id: string) {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  }

  const chosen = publicCreators.filter((c) => selectedIds.includes(c.id));
  const maxVotes = Math.max(1, ...chosen.map((c) => engagement.listingVotes[c.id] ?? 0));

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-8">
      {/* Unified Centered Animated Hero */}
      <section className="relative w-full overflow-hidden py-10 sm:py-14 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={24} />
        <div className="relative z-10 space-y-4">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <GitCompare className="h-3.5 w-3.5" /> Side-by-Side Comparison
          </span>
          <h1 className="text-[clamp(1.9rem,4vw,2.9rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            Compare Creators Fairly
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[var(--fg-muted)] leading-relaxed">
            Pick 2 to 4 creators to compare platform, country, organic votes, verification, and Growth Score side by side. Paid spend never raises Growth Score.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <Link
              href="/creators"
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Browse All Creators <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href="/brands"
              className="inline-flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              For Brands
            </Link>
          </div>
        </div>
      </section>

      {/* Growth Score Fairness Bento Strip */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#10B981]" />
            <h2 className="text-sm font-extrabold text-[var(--fg)]">What Drives Growth Score?</h2>
          </div>
          <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
            Organic performance and community trust drive rankings — <strong className="text-[var(--fg)]">paid ads contribute 0%</strong> to Growth Score.
          </p>
          <div className="grid grid-cols-2 gap-2 text-[11px] font-bold">
            <div className="rounded-xl bg-emerald-500/10 text-[#10B981] px-3 py-2">✓ Free Organic Votes</div>
            <div className="rounded-xl bg-[var(--accent-soft)] px-3 py-2" style={{ color: "var(--accent)" }}>✓ Verified Ownership</div>
            <div className="rounded-xl bg-violet-500/10 text-violet-600 dark:text-violet-300 px-3 py-2">✓ Battle Activity</div>
            <div className="rounded-xl bg-rose-500/10 text-rose-600 px-3 py-2">✕ Paid Bid Spend (0%)</div>
          </div>
        </div>

        {/* Live Visual Vote Bar Chart */}
        <div className="lg:col-span-7 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[var(--fg)] flex items-center gap-1.5">
              <BarChart3 className="h-4 w-4" style={{ color: "var(--accent)" }} /> Live Free Organic Votes Comparison
            </h2>
            <span className="text-[11px] font-bold text-[var(--fg-muted)]">{chosen.length}/4 selected</span>
          </div>
          <div className="space-y-3 pt-1">
            {chosen.map((c, idx) => {
              const votes = engagement.listingVotes[c.id] ?? 0;
              const pct = Math.round((votes / maxVotes) * 100);
              return (
                <div key={c.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="flex items-center gap-1.5 text-[var(--fg)]">
                      <PlatformIcon platform={c.platform} sizePx={14} className="rounded-full" />
                      {c.displayName}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums text-[var(--fg-muted)]">
                      <ThumbsUp className="h-3 w-3 text-[#10B981]" /> {votes.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: BAR_COLORS[idx % BAR_COLORS.length] }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Creator Picker */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2.5">
        <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)] flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
          Select 2 to 4 Creators to Compare
        </p>
        <div className="flex flex-wrap gap-2">
          {publicCreators.slice(0, 12).map((c) => {
            const active = selectedIds.includes(c.id);
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => toggleId(c.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer transition ${
                  active ? "text-white border-transparent shadow-xs" : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--accent)]"
                }`}
                style={active ? { backgroundColor: "var(--accent)" } : undefined}
              >
                <PlatformIcon platform={c.platform} sizePx={13} className="rounded-full" />
                {c.displayName}
              </button>
            );
          })}
        </div>
      </div>

      {/* Comparison Table */}
      <div className="overflow-x-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60">
              <th className="p-4 font-bold text-[var(--fg-muted)]">Dimension</th>
              {chosen.map((c) => {
                const media = platform.creatorMedia[c.slug];
                return (
                  <th key={c.id} className="p-4">
                    <div className="flex items-center gap-2.5">
                      <CreatorAvatar
                        name={c.displayName}
                        initials={c.initials}
                        src={media?.src}
                        imageType={media?.imageType ?? "INITIALS"}
                        accentGradient={c.accentColor}
                        sizePx={36}
                        roundedClass="rounded-full"
                      />
                      <div>
                        <p className="font-bold text-[var(--fg)] flex items-center gap-1">
                          {c.displayName}
                          {c.isVerified && <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" />}
                        </p>
                        <p className="font-normal text-[var(--fg-muted)]">{c.handle}</p>
                      </div>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Platform</td>
              {chosen.map((c) => <td key={c.id} className="p-4 font-semibold text-[var(--fg)]">{c.platform}</td>)}
            </tr>
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Country</td>
              {chosen.map((c) => <td key={c.id} className="p-4 font-semibold text-[var(--fg)]">{c.countryCode}</td>)}
            </tr>
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Free Organic Votes</td>
              {chosen.map((c) => (
                <td key={c.id} className="p-4 font-extrabold tabular-nums text-[var(--fg)]">
                  {engagement.listingVotes[c.id] ?? 0}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Verified Ownership</td>
              {chosen.map((c) => (
                <td key={c.id} className="p-4 font-semibold">
                  {c.isVerified ? (
                    <span className="text-[#10B981]">Verified</span>
                  ) : (
                    <span className="text-[var(--fg-muted)]">Pending</span>
                  )}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Growth Score</td>
              {chosen.map((c) => {
                const score = calculateGrowthScore(
                  {
                    audienceGrowthPct: 70 + (c.displayName.length % 25),
                    genuineEngagementPct: Math.min(95, 50 + Math.round((engagement.listingVotes[c.id] ?? 0) / 10)),
                    contentConsistencyPct: 78,
                    communityParticipationPct: 74,
                    profileCompletenessPct: c.isVerified ? 95 : 70,
                    organicPerformancePct: 76,
                    achievementsPct: c.isVerified ? 82 : 60,
                  },
                  ecosystem.growthWeights
                );
                return (
                  <td key={c.id} className="p-4 font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                    {score.score}/100
                  </td>
                );
              })}
            </tr>
          </tbody>
        </table>
      </div>

      <RelatedPagesStrip currentHref="/compare" />
    </div>
  );
}
