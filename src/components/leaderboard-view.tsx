import Link from "next/link";
import { Award, Clock, ExternalLink, Info, ShieldCheck, ArrowUpRight, Search } from "lucide-react";
import { formatUsdCents, formatUtcCountdown } from "@/lib/utils";
import { COMPETITION_META } from "@/data/catalog";

export interface LeaderboardEntryRow {
  rank: number;
  id: string;
  currentBidUsdCents: number;
  listing: {
    id: string;
    slug: string;
    displayName: string;
    title: string;
    logoUrl?: string | null;
    publicUrl: string;
    countryCode: string;
    isVerified: boolean;
    outboundClicks: number;
    platform: { name: string; slug: string };
    primaryCategory?: { name: string; slug: string };
  };
}

interface LeaderboardViewProps {
  competitionType: "DAILY" | "WEEKLY" | "MONTHLY" | "QUARTERLY";
  periodKey: string;
  endsAt: Date | null;
  entries: LeaderboardEntryRow[];
  title?: string;
  subtitle?: string;
}

export function LeaderboardView({
  competitionType,
  periodKey,
  endsAt,
  entries,
  title,
  subtitle,
}: LeaderboardViewProps) {
  const meta = COMPETITION_META.find((c) => c.type === competitionType) ?? COMPETITION_META[0];
  const top3 = entries.slice(0, 3);
  const rest = entries.slice(3, 50);

  return (
    <div className="space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--fg-muted)]">
            <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>UTC Period: {periodKey}</span>
            <span>·</span>
            <span className="text-[var(--fg)] font-semibold">
              {endsAt ? `Resets in ${formatUtcCountdown(endsAt)}` : "Never resets"}
            </span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {title ?? `${meta.title} Leaderboard`}
          </h1>
          <p className="max-w-2xl text-sm text-[var(--fg-muted)]">
            {subtitle ?? meta.description}
          </p>
        </div>

        <Link
          href="/promote"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[var(--accent-hover)] active:scale-[0.98] transition-all"
        >
          Claim Rank (From $1)
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Independent Competition Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {COMPETITION_META.map((c) => {
          const active = c.type === competitionType;
          return (
            <Link
              key={c.slug}
              href={`/leaderboard/${c.slug}`}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                active
                  ? "bg-[#0B1221] text-white dark:bg-white dark:text-[#0B1221] shadow-sm"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
              }`}
            >
              {c.shortTitle}
            </Link>
          );
        })}
        <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
          <Info className="h-3.5 w-3.5" />
          Independent bids per arena · Paid Promotional Placement
        </span>
      </div>

      {/* Sponsored Disclosure Banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-[var(--accent)]/20 bg-[var(--accent-soft)]/60 px-4 py-3 text-xs text-[var(--fg-secondary)]">
        <Info className="h-4 w-4 mt-0.5 shrink-0 text-[var(--accent)]" />
        <p>
          <strong>Sponsored Disclosure:</strong> Positions on this leaderboard are ordered strictly by confirmed paid promotional bid amount (DESC), then earliest confirmed payment (ASC). Every sponsored channel stays listed for <strong>3 months ($1+ USD)</strong>, is excluded from People&apos;s Choice — Free while active, and automatically shifts to Free once expired. Maximum #1 hold per cycle is <strong>1 day (24 hours)</strong>; rankings are never permanent or independent quality endorsements.
        </p>
      </div>

      {entries.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center">
          <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Award className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-semibold">No bids yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--fg-muted)]">
            We never fabricate listings or bid totals. Be the first approved brand to claim #1 in this {meta.shortTitle} competition starting at $1.00 USD.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/promote"
              className="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] active:scale-[0.98] transition-all"
            >
              Submit & Bid From $1
            </Link>
            <Link
              href="/how-it-works"
              className="rounded-xl border border-[var(--border)] px-5 py-2.5 text-sm font-medium hover:bg-[var(--surface-muted)] active:scale-[0.98] transition-all"
            >
              How Bidding Works
            </Link>
          </div>
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          <div className="grid gap-4 md:grid-cols-3">
            {top3.map((entry, i) => (
              <div
                key={entry.id}
                className={`relative rounded-2xl border p-5 sm:p-6 bg-[var(--surface)] shadow-sm transition-shadow hover:shadow-md ${
                  i === 0
                    ? "border-[var(--accent)]/60 ring-2 ring-[var(--accent)]/15"
                    : "border-[var(--border)]"
                }`}
              >
                <div className="flex items-center justify-between mb-4">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      i === 0
                        ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                        : "bg-[var(--surface-muted)] text-[var(--fg-muted)]"
                    }`}
                  >
                    #{entry.rank}
                  </span>
                  <span className="rounded-full border border-[var(--border)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[var(--fg-muted)]">
                    Sponsored
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 shrink-0 rounded-xl bg-[var(--accent-soft)] flex items-center justify-center font-bold text-[var(--accent)]">
                    {entry.listing.displayName.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Link
                        href={`/listings/${entry.listing.slug}`}
                        className="truncate font-semibold hover:text-[var(--accent)] transition-colors"
                      >
                        {entry.listing.displayName}
                      </Link>
                      {entry.listing.isVerified && (
                        <ShieldCheck className="h-4 w-4 text-[#10B981] shrink-0" />
                      )}
                    </div>
                    <p className="truncate text-xs text-[var(--fg-muted)]">
                      {entry.listing.platform.name} · {entry.listing.countryCode}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex items-end justify-between border-t border-[var(--border)] pt-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
                      Confirmed Bid
                    </p>
                    <p className="text-2xl font-bold tracking-tight text-[var(--fg)]">
                      {formatUsdCents(entry.currentBidUsdCents, { compact: true })}
                    </p>
                  </div>
                  <a
                    href={entry.listing.publicUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--surface-muted)]"
                  >
                    Visit
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>

          {/* Ranks 4 - 50 Table */}
          {rest.length > 0 && (
            <div className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
              <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-3.5">
                <h2 className="text-sm font-semibold">Ranks 4–50</h2>
                <div className="flex items-center gap-1.5 text-xs text-[var(--fg-muted)]">
                  <Search className="h-3.5 w-3.5" />
                  <span>{entries.length} active entries</span>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--surface-muted)]/60 text-left text-xs uppercase tracking-wider text-[var(--fg-muted)]">
                    <tr>
                      <th className="px-5 py-3 font-semibold">Rank</th>
                      <th className="px-5 py-3 font-semibold">Brand / Profile</th>
                      <th className="px-5 py-3 font-semibold">Platform</th>
                      <th className="px-5 py-3 font-semibold">Country</th>
                      <th className="px-5 py-3 font-semibold text-right">Bid (USD)</th>
                      <th className="px-5 py-3 font-semibold text-right">Clicks</th>
                      <th className="px-5 py-3 font-semibold text-right">Link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {rest.map((entry) => (
                      <tr key={entry.id} className="hover:bg-[var(--surface-muted)]/40 transition-colors">
                        <td className="px-5 py-3.5 font-semibold text-[var(--fg-muted)]">#{entry.rank}</td>
                        <td className="px-5 py-3.5">
                          <Link href={`/listings/${entry.listing.slug}`} className="font-semibold hover:text-[var(--accent)] transition-colors">
                            {entry.listing.displayName}
                          </Link>
                          <span className="ml-2 rounded border border-[var(--border)] px-1.5 py-0.5 text-[10px] text-[var(--fg-muted)]">
                            Sponsored
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-[var(--fg-muted)]">{entry.listing.platform.name}</td>
                        <td className="px-5 py-3.5 text-[var(--fg-muted)]">{entry.listing.countryCode}</td>
                        <td className="px-5 py-3.5 text-right font-bold">
                          {formatUsdCents(entry.currentBidUsdCents)}
                        </td>
                        <td className="px-5 py-3.5 text-right text-[var(--fg-muted)]">{entry.listing.outboundClicks}</td>
                        <td className="px-5 py-3.5 text-right">
                          <a
                            href={entry.listing.publicUrl}
                            target="_blank"
                            rel="noopener noreferrer sponsored"
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline"
                          >
                            Visit <ExternalLink className="h-3 w-3" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
