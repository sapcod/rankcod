"use client";

import { use, useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Clock,
  Calendar,
  CalendarDays,
  Trophy,
  ShieldCheck,
  ExternalLink,
  Heart,
  ThumbsUp,
  Check,
  Link2,
} from "lucide-react";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { CategoryIcon } from "@/components/category-icon";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { ShareButton } from "@/components/share-modal";
import type { ArenaKey } from "@/data/demo-data";
import { formatUsdCents, cn } from "@/lib/utils";

const ARENAS: Array<{ key: ArenaKey; slug: string; label: string; icon: typeof Trophy }> = [
  { key: "YEARLY", slug: "yearly", label: "Yearly", icon: Trophy },
  { key: "HALF_YEARLY", slug: "half-yearly", label: "Half-Yearly", icon: Trophy },
  { key: "MONTHLY", slug: "monthly", label: "Monthly", icon: Calendar },
  { key: "WEEKLY", slug: "weekly", label: "Weekly", icon: CalendarDays },
  { key: "DAILY", slug: "daily", label: "Daily", icon: Clock },
];

export default function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const { state } = useDemoStore();
  const { engagement, hasVotedCategoryToday, castDailyVote, toggleFollow } = useEngagementStore();
  const { platform } = usePlatformStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();

  const [arena, setArena] = useState<ArenaKey>("HALF_YEARLY");
  const [toast, setToast] = useState<string | null>(null);

  const category = INITIAL_CATEGORIES.find((c) => c.slug === slug);
  const activeArenaMeta = ARENAS.find((a) => a.key === arena) ?? ARENAS[0];

  const creators = useMemo(() => {
    const key = slug === "x-twitter" ? "twitter" : slug.split("-")[0];
    return [...state.listings]
      .filter((l) => {
        if (l.status !== "ACTIVE" && l.status !== "APPROVED") return false;
        const p = l.platform.toLowerCase();
        return (
          l.categorySlug === slug ||
          l.platformSlug === slug ||
          (slug === "x-twitter" ? p === "x" || p.includes("twitter") : p.includes(key))
        );
      })
      .sort((a, b) => {
        if (b.bids[arena] !== a.bids[arena]) return b.bids[arena] - a.bids[arena];
        return (engagement.listingVotes[b.id] ?? 0) - (engagement.listingVotes[a.id] ?? 0);
      });
  }, [state.listings, slug, arena, engagement.listingVotes]);

  if (!category) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[var(--fg)]">Category Not Found</h1>
        <Link
          href="/categories"
          className="inline-flex h-10 items-center rounded-xl px-5 text-xs font-bold text-white"
          style={{ backgroundColor: "var(--accent)" }}
        >
          Back to All Categories
        </Link>
      </div>
    );
  }

  const iconName = platform.categoryIconOverrides[category.slug] ?? category.icon;
  const votedId = hasVotedCategoryToday(category.slug);

  function handleVote(listingId: string) {
    if (!user) {
      openAuthModal("login", `/categories/${slug}`);
      return;
    }
    const res = castDailyVote(listingId, slug);
    setToast(res.message);
    setTimeout(() => setToast(null), 2400);
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Link
            href="/categories"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to categories
          </Link>

          <div className="flex items-center gap-3">
            <div
              className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <CategoryIcon name={iconName} slug={category.slug} className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
                {category.group} · {creators.length} creator{creators.length === 1 ? "" : "s"}
              </p>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
                {category.name} Leaderboard
              </h1>
            </div>
          </div>

          <p className="text-sm text-[var(--fg-muted)] max-w-2xl">{category.description}</p>
        </div>

        <Link
          href={`/promote?category=${category.slug}`}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-4 text-xs font-bold text-white hover:opacity-90 whitespace-nowrap"
          style={{ backgroundColor: "var(--accent)" }}
        >
          Claim Your Rank (From $1) <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Arena Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {ARENAS.map((a) => {
            const Icon = a.icon;
            const active = a.key === arena;
            return (
              <button
                key={a.key}
                type="button"
                onClick={() => setArena(a.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "border-transparent text-white"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)]"
                )}
                style={active ? { backgroundColor: "var(--accent)" } : undefined}
              >
                <Icon className="h-3.5 w-3.5" />
                {a.label}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[var(--fg-muted)]">
          Independent {activeArenaMeta.label} bids · Paid promotional placement
        </p>
      </div>

      {/* Creators List */}
      {creators.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center space-y-3">
          <p className="text-base font-bold text-[var(--fg)]">No listings in {category.name} yet</p>
          <p className="text-xs text-[var(--fg-muted)] max-w-md mx-auto">
            Be the first approved creator or brand to claim the #1 spot in {category.name} starting at $1.00 USD.
          </p>
          <Link
            href={`/promote?category=${category.slug}`}
            className="inline-flex h-10 items-center rounded-xl px-5 text-xs font-bold text-white"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Submit &amp; Bid From $1
          </Link>
        </div>
      ) : (
        <div className="space-y-2.5">
          {creators.map((entry, idx) => {
            const isTop3 = idx < 3;
            const nextBidDollars = Math.floor(entry.bids[arena] / 100) + 1;
            const isFollowed = engagement.followedListingIds.includes(entry.id);
            const voteCount = engagement.listingVotes[entry.id] ?? 0;
            const votedThis = votedId === entry.id;
            const hasBio = Boolean(platform.bioPages[entry.slug]?.published);
            const media = platform.creatorMedia[entry.slug];

            return (
              <div
                key={entry.id}
                className={cn(
                  "flex items-center gap-3.5 sm:gap-4 rounded-2xl border px-4 py-3.5 sm:px-5 transition-colors",
                  isTop3
                    ? "border-[var(--accent)]/30 bg-[var(--surface-tint-1)]"
                    : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--accent)]/40"
                )}
              >
                <span
                  className="w-7 text-center text-sm font-bold tabular-nums shrink-0"
                  style={{ color: isTop3 ? "var(--accent)" : "var(--fg-muted)" }}
                >
                  #{idx + 1}
                </span>

                <Link href={`/creator/${entry.slug}`} className="relative shrink-0">
                  <CreatorAvatar
                    name={entry.displayName}
                    initials={entry.initials}
                    src={media?.src}
                    imageType={media?.imageType ?? "INITIALS"}
                    accentGradient={entry.accentColor}
                    sizePx={46}
                  />
                  <span className="absolute -bottom-1 -right-1 ring-2 ring-[var(--surface)] rounded-md">
                    <PlatformIcon platform={entry.platform} sizePx={17} />
                  </span>
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      href={`/creator/${entry.slug}`}
                      className="truncate text-sm font-bold text-[var(--fg)] hover:underline"
                    >
                      {entry.displayName}
                    </Link>
                    {entry.isVerified && <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />}
                    <span className="hidden sm:inline rounded-md border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--fg-muted)]">
                      {entry.platform}
                    </span>
                  </div>
                  <p className="truncate text-xs text-[var(--fg-muted)]">{entry.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 text-[11px] text-[var(--fg-muted)]">
                    <span>{entry.countryCode}</span>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => toggleFollow(entry.id)}
                      className="inline-flex items-center gap-0.5 hover:text-[var(--fg)] cursor-pointer"
                    >
                      <Heart className={cn("h-3 w-3", isFollowed && "fill-rose-500 text-rose-500")} />
                      {isFollowed ? "Following" : "Follow"}
                    </button>
                    <span>·</span>
                    <a
                      href={entry.publicUrl}
                      target="_blank"
                      rel="noopener noreferrer sponsored"
                      className="inline-flex items-center gap-0.5 hover:underline"
                      style={{ color: "var(--accent)" }}
                    >
                      Social <ExternalLink className="h-2.5 w-2.5" />
                    </a>
                    {hasBio && (
                      <>
                        <span>·</span>
                        <Link
                          href={`/bio/${entry.slug}`}
                          className="inline-flex items-center gap-0.5 hover:underline"
                          style={{ color: "var(--accent)" }}
                        >
                          <Link2 className="h-2.5 w-2.5" /> Bio
                        </Link>
                      </>
                    )}
                    <span>·</span>
                    <ShareButton title={entry.displayName} url={`/creator/${entry.slug}`} />
                  </div>
                </div>

                <div className="shrink-0 text-right flex flex-col items-end gap-1.5">
                  <p className="text-base font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                    {formatUsdCents(entry.bids[arena], { compact: true })}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={Boolean(votedId)}
                      onClick={() => handleVote(entry.id)}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer disabled:cursor-default",
                        votedThis
                          ? "bg-emerald-500/15 text-[#10B981]"
                          : "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--accent)]"
                      )}
                    >
                      {votedThis ? <Check className="h-3 w-3" /> : <ThumbsUp className="h-3 w-3" />}
                      {voteCount}
                    </button>
                    <Link
                      href={`/checkout?listing=${entry.id}&arena=${activeArenaMeta.slug}&bid=${nextBidDollars}`}
                      className="text-[11px] font-semibold text-[var(--fg-muted)] hover:underline"
                    >
                      Outbid →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
