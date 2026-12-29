"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Search,
  ShieldCheck,
  Sparkles,
  Swords,
  Users,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { formatUsdCents, cn } from "@/lib/utils";

type FeedFilter = "ALL" | "PAYMENTS" | "LISTINGS" | "BATTLES" | "AUDIT";

interface FeedItem {
  id: string;
  type: Exclude<FeedFilter, "ALL">;
  title: string;
  subtitle: string;
  badge: string;
  badgeCls: string;
  timestamp: string;
  href?: string;
}

function formatRelative(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return iso;
  const diffSec = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.round(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(ms).toLocaleDateString();
}

export default function ActivityPage() {
  const { state } = useDemoStore();
  const { engagement } = useEngagementStore();
  const [filter, setFilter] = useState<FeedFilter>("ALL");
  const [query, setQuery] = useState("");

  const items = useMemo<FeedItem[]>(() => {
    const out: FeedItem[] = [];

    // 1. Recent Transactions / Sponsored Bidding
    for (const tx of state.transactions.slice(0, 20)) {
      const ok = tx.status === "SUCCEEDED";
      out.push({
        id: `tx-${tx.id}`,
        type: "PAYMENTS",
        title: tx.note || `${tx.listingName} (${tx.arena})`,
        subtitle: `${formatUsdCents(tx.amountUsdCents)} · ${tx.gateway} · ${tx.invoiceNumber || tx.id}`,
        badge: tx.status,
        badgeCls: ok
          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
          : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
        timestamp: tx.createdAt,
        href: "/leaderboard",
      });
    }

    // 2. Active / Approved Listings
    for (const l of state.listings.slice(0, 20)) {
      out.push({
        id: `listing-${l.id}`,
        type: "LISTINGS",
        title: `${l.displayName} (${l.platform})`,
        subtitle: `${l.handle} · ${l.category} · ${l.countryCode}`,
        badge: l.status === "PENDING_REVIEW" ? "PENDING" : l.status,
        badgeCls:
          l.status === "ACTIVE" || l.status === "APPROVED"
            ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
            : l.status === "PENDING_REVIEW"
              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
              : "bg-rose-500/15 text-rose-700 dark:text-rose-300",
        timestamp: l.createdAt,
        href: `/creator/${l.slug || l.id}`,
      });
    }

    // 3. Creator Battles
    for (const b of engagement.battles.slice(0, 12)) {
      out.push({
        id: `battle-${b.id}`,
        type: "BATTLES",
        title: `Battle: ${b.title}`,
        subtitle: `${b.creatorAName} (${b.votesA.toLocaleString("en-US")}) vs ${b.creatorBName} (${b.votesB.toLocaleString("en-US")}) · ${b.typeLabel}`,
        badge: b.status || "LIVE",
        badgeCls: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
        timestamp: b.endsAtIso || new Date().toISOString(),
        href: "/battles",
      });
    }

    // 4. Recent Audit Logs
    for (const log of state.auditLogs.slice(0, 12)) {
      out.push({
        id: `audit-${log.id}`,
        type: "AUDIT",
        title: log.action.replace(/_/g, " "),
        subtitle: `${log.actor} · ${log.target}`,
        badge: "VERIFIED",
        badgeCls: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
        timestamp: log.createdAt,
      });
    }

    return out.sort((a, b) => {
      const ta = Date.parse(a.timestamp) || 0;
      const tb = Date.parse(b.timestamp) || 0;
      return tb - ta;
    });
  }, [state.transactions, state.listings, state.auditLogs, engagement.battles]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== "ALL" && item.type !== filter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.badge.toLowerCase().includes(q)
      );
    });
  }, [items, filter, query]);

  const counts = useMemo(
    () => ({
      ALL: items.length,
      PAYMENTS: items.filter((i) => i.type === "PAYMENTS").length,
      LISTINGS: items.filter((i) => i.type === "LISTINGS").length,
      BATTLES: items.filter((i) => i.type === "BATTLES").length,
      AUDIT: items.filter((i) => i.type === "AUDIT").length,
    }),
    [items]
  );

  const iconFor = (type: FeedItem["type"]) => {
    switch (type) {
      case "PAYMENTS":
        return <CreditCard className="h-4 w-4 text-emerald-600" />;
      case "LISTINGS":
        return <Users className="h-4 w-4 text-blue-600" />;
      case "BATTLES":
        return <Swords className="h-4 w-4 text-violet-600" />;
      default:
        return <ShieldCheck className="h-4 w-4 text-slate-600 dark:text-slate-300" />;
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-10 sm:px-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Live Synced Feed
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2 text-[var(--fg)]">
            <Activity className="h-7 w-7 text-[#10B981]" /> Live Activity Feed
          </h1>
          <p className="text-sm text-[var(--fg-muted)] max-w-2xl">
            Real-time verified transactions, creator listing milestones, live battle activity, and platform audit events.
          </p>
        </div>

        <Link
          href="/promote"
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#143df5] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#0f31d1] transition-colors"
        >
          <Sparkles className="h-4 w-4" /> Promote Profile
        </Link>
      </div>

      {/* Quick KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Total Events", value: counts.ALL, tone: "text-[var(--fg)]" },
          { label: "Payments & Bids", value: counts.PAYMENTS, tone: "text-emerald-600" },
          { label: "Creator Listings", value: counts.LISTINGS, tone: "text-blue-600" },
          { label: "Active Battles", value: counts.BATTLES, tone: "text-violet-600" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <p className="text-xs font-medium text-[var(--fg-muted)]">{stat.label}</p>
            <p className={cn("mt-1 text-2xl font-black tabular-nums", stat.tone)}>
              {stat.value.toLocaleString("en-US")}
            </p>
          </div>
        ))}
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "ALL", label: "All" },
              { id: "PAYMENTS", label: "Payments & Bids" },
              { id: "LISTINGS", label: "Listings" },
              { id: "BATTLES", label: "Battles" },
              { id: "AUDIT", label: "Audit Log" },
            ] as const
          ).map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors cursor-pointer",
                  active
                    ? "bg-[#143df5] text-white shadow-xs"
                    : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                )}
              >
                <span>{f.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                    active ? "bg-white/20 text-white" : "bg-[var(--surface-muted)]"
                  )}
                >
                  {counts[f.id]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search activity..."
            aria-label="Search activity feed"
            className="h-9 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-xs font-medium text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:border-[#143df5] focus:outline-none"
          />
        </div>
      </div>

      {/* Feed List */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-3">
          <CheckCircle2 className="mx-auto h-7 w-7 text-[var(--fg-muted)] opacity-60" />
          <p className="text-sm font-medium text-[var(--fg-muted)]">
            No matching activity events found.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {filter !== "ALL" || query ? (
              <button
                type="button"
                onClick={() => {
                  setFilter("ALL");
                  setQuery("");
                }}
                className="text-sm font-semibold text-[#143df5] hover:underline cursor-pointer"
              >
                Reset filters
              </button>
            ) : (
              <Link
                href="/promote"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#143df5] hover:underline"
              >
                Submit your profile to get started <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border)] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between hover:bg-[var(--bg)]/60 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-muted)]">
                  {iconFor(item.type)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-bold text-[var(--fg)]">
                      {item.title}
                    </p>
                    <span
                      className={cn(
                        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide",
                        item.badgeCls
                      )}
                    >
                      {item.badge}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-[var(--fg-muted)]">
                    {item.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0 pl-13 sm:pl-0">
                <span className="text-[11px] font-semibold text-[var(--fg-muted)] tabular-nums">
                  {formatRelative(item.timestamp)}
                </span>
                {item.href && (
                  <Link
                    href={item.href}
                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[11px] font-bold text-[var(--fg)] hover:border-[#143df5] hover:text-[#143df5] transition-colors"
                  >
                    View <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
