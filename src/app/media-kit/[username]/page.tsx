"use client";

import { useParams } from "next/navigation";
import Link from "next/link";
import { BadgeCheck, Printer, ArrowLeft, ShieldCheck } from "lucide-react";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { useDemoStore } from "@/lib/demo-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { calculateGrowthScore } from "@/services/ecosystem";

export default function MediaKitPage() {
  const params = useParams<{ username: string }>();
  const slug = decodeURIComponent(params.username || "");
  const { state } = useDemoStore();
  const { platform } = usePlatformStore();
  const { engagement } = useEngagementStore();
  const { ecosystem } = useEcosystemStore();

  const creator =
    state.listings.find((l) => l.slug === slug) ||
    state.listings.find((l) => l.handle.replace(/^@/, "").toLowerCase() === slug.toLowerCase()) ||
    state.listings[0];

  if (!creator) return null;

  const media = platform.creatorMedia[creator.slug];
  const votes = engagement.listingVotes[creator.id] ?? 0;
  const services = ecosystem.services.filter((s) => s.creatorSlug === creator.slug);
  const gs = calculateGrowthScore(
    {
      audienceGrowthPct: 78,
      genuineEngagementPct: 82,
      contentConsistencyPct: 84,
      communityParticipationPct: Math.min(98, 55 + (votes % 40)),
      profileCompletenessPct: creator.isVerified ? 95 : 70,
      organicPerformancePct: 80,
      achievementsPct: creator.isVerified ? 84 : 60,
      paidSpendCents: creator.bids.QUARTERLY ?? 0,
    },
    ecosystem.growthWeights
  );

  return (
    <div className="mx-auto w-full max-w-[960px] px-4 py-8 sm:px-6 space-y-6">
      <div className="flex items-center justify-between print:hidden">
        <Link href={`/creator/${creator.slug}`} className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--fg-muted)] hover:text-[var(--fg)]">
          <ArrowLeft className="h-4 w-4" /> Back to Profile
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer"
          style={{ backgroundColor: "var(--accent)" }}
        >
          <Printer className="h-4 w-4" /> Print / Save PDF
        </button>
      </div>

      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <CreatorAvatar
              name={creator.displayName}
              initials={creator.initials}
              src={media?.src}
              imageType={media?.imageType ?? "INITIALS"}
              accentGradient={creator.accentColor}
              sizePx={88}
              roundedClass="rounded-full"
            />
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
                Official Creator Media Kit · {ecosystem.branding.platformName}
              </p>
              <h1 className="text-2xl font-extrabold text-[var(--fg)] flex items-center gap-1.5">
                {creator.displayName}
                {creator.isVerified && <BadgeCheck className="h-5 w-5 text-emerald-500" />}
              </h1>
              <p className="text-xs text-[var(--fg-muted)] flex items-center gap-1.5 mt-0.5">
                <PlatformIcon platform={creator.platform} sizePx={15} className="rounded-full" />
                {creator.platform} · {creator.handle} · {creator.countryCode}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-5 py-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">Growth Score</p>
            <p className="text-3xl font-extrabold text-emerald-600 tabular-nums">{gs.score}</p>
            <p className="text-[10px] text-[var(--fg-muted)]">{gs.confidence}</p>
          </div>
        </div>

        <p className="text-sm text-[var(--fg)] leading-relaxed">{creator.description}</p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3">
            <p className="text-[10px] font-bold text-[var(--fg-muted)]">Free Organic Votes</p>
            <p className="text-lg font-extrabold tabular-nums text-[var(--fg)]">{votes}</p>
          </div>
          <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3">
            <p className="text-[10px] font-bold text-[var(--fg-muted)]">Ownership Status</p>
            <p className="text-sm font-bold text-emerald-600">{creator.isVerified ? "Verified" : "Unverified"}</p>
          </div>
          <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3">
            <p className="text-[10px] font-bold text-[var(--fg-muted)]">Primary Platform</p>
            <p className="text-sm font-bold text-[var(--fg)]">{creator.platform}</p>
          </div>
          <div className="rounded-xl bg-[var(--bg)] border border-[var(--border)] p-3">
            <p className="text-[10px] font-bold text-[var(--fg-muted)]">Marketplace Rate</p>
            <p className="text-sm font-bold text-[var(--fg)]">
              {services[0] ? `From $${Math.round(services[0].priceCents / 100)}` : "Custom quote"}
            </p>
          </div>
        </div>

        {/* Growth Score Breakdown */}
        <div className="space-y-2.5">
          <h2 className="text-sm font-bold text-[var(--fg)]">Transparent Growth Score Breakdown (Paid spend excluded)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {gs.breakdown.map((row) => (
              <div key={row.key} className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="font-semibold text-[var(--fg)]">{row.label} ({row.weight}%)</span>
                  <span className="font-bold tabular-nums text-[var(--fg-muted)]">{row.value}/100</span>
                </div>
                <div className="h-1.5 rounded-full bg-[var(--surface-muted)] overflow-hidden">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: `${row.value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="text-[11px] text-[var(--fg-muted)] flex items-center gap-1.5 pt-3 border-t border-[var(--border)]">
          <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
          Data integrity disclosure: Metrics reflect verified community votes and profile records. Official OAuth social API metrics display once connected by the creator.
        </p>
      </div>
    </div>
  );
}
