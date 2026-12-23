"use client";

import { useState, useMemo } from "react";
import { GitCompare, BadgeCheck } from "lucide-react";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { calculateGrowthScore } from "@/services/ecosystem";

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

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      <div className="space-y-1.5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-xs font-bold" style={{ color: "var(--accent)" }}>
          <GitCompare className="h-3.5 w-3.5" /> Side-by-Side Comparison
        </span>
        <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)]">Compare Creators</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          Select 2 to 4 creators to compare platform, country, organic votes, verification, and Growth Score. Paid spend does not raise Growth Score.
        </p>
      </div>

      {/* Picker */}
      <div className="flex flex-wrap gap-2">
        {publicCreators.slice(0, 12).map((c) => {
          const active = selectedIds.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => toggleId(c.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold cursor-pointer ${
                active ? "text-white border-transparent" : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg)]"
              }`}
              style={active ? { backgroundColor: "var(--accent)" } : undefined}
            >
              <PlatformIcon platform={c.platform} sizePx={13} className="rounded-full" />
              {c.displayName}
            </button>
          );
        })}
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
              <td className="p-4 font-bold text-[var(--fg-muted)]">Growth Score (0–100)</td>
              {chosen.map((c, idx) => {
                const gs = calculateGrowthScore(
                  {
                    audienceGrowthPct: 68 + (idx * 7) % 24,
                    genuineEngagementPct: 72 + (idx * 5) % 22,
                    contentConsistencyPct: 75 + (idx * 6) % 20,
                    communityParticipationPct: Math.min(98, 55 + ((engagement.listingVotes[c.id] ?? 0) % 40)),
                    profileCompletenessPct: c.isVerified ? 95 : 70,
                    organicPerformancePct: 74,
                    achievementsPct: c.isVerified ? 82 : 58,
                    paidSpendCents: c.bids.ALL_TIME,
                  },
                  ecosystem.growthWeights
                );
                return (
                  <td key={c.id} className="p-4 font-extrabold tabular-nums text-emerald-600">
                    {gs.score} / 100
                  </td>
                );
              })}
            </tr>
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Verified Ownership</td>
              {chosen.map((c) => (
                <td key={c.id} className="p-4 font-bold">
                  {c.isVerified ? <span className="text-emerald-600">Verified</span> : <span className="text-[var(--fg-muted)]">Pending</span>}
                </td>
              ))}
            </tr>
            <tr>
              <td className="p-4 font-bold text-[var(--fg-muted)]">Sponsored All-Time (Paid)</td>
              {chosen.map((c) => (
                <td key={c.id} className="p-4 font-bold tabular-nums" style={{ color: "var(--accent)" }}>
                  ${Math.round(c.bids.ALL_TIME / 100)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
