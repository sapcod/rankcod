"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  ExternalLink,
  Trophy,
  ThumbsUp,
  Swords,
  Heart,
  Flag,
  Link2,
  ArrowLeft,
  Check,
  Globe,
  Sparkles,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { ShareButton } from "@/components/share-modal";
import { formatUsdCents, cn } from "@/lib/utils";

export default function CreatorProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = use(params);
  const router = useRouter();
  const { state } = useDemoStore();
  const { engagement, hasVotedCategoryToday, castDailyVote, toggleFollow } = useEngagementStore();
  const { platform } = usePlatformStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();
  const [toast, setToast] = useState<string | null>(null);

  const creator = state.listings.find(
    (l) => l.slug === username || l.id === username
  );
  const bioPage = platform.bioPages[username];

  if (!creator) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[var(--fg)]">Creator Not Found</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          This public profile could not be found or is pending moderation approval.
        </p>
        <Link
          href="/creators"
          className="inline-flex h-10 items-center gap-2 rounded-xl px-5 text-sm font-semibold text-white"
          style={{ backgroundColor: "var(--accent)" }}
        >
          Browse Creators
        </Link>
      </div>
    );
  }

  const votes = engagement.listingVotes[creator.id] ?? 0;
  const votedId = hasVotedCategoryToday(creator.categorySlug);
  const votedThis = votedId === creator.id;
  const isFollowed = engagement.followedListingIds.includes(creator.id);
  const battles = engagement.battles.filter(
    (b) =>
      b.creatorAName.toLowerCase() === creator.displayName.toLowerCase() ||
      b.creatorBName.toLowerCase() === creator.displayName.toLowerCase()
  );

  function handleVote() {
    if (!creator) return;
    if (!user) {
      openAuthModal("login", `/creator/${creator.slug}`);
      return;
    }
    const res = castDailyVote(creator.id, creator.categorySlug);
    setToast(res.message);
    setTimeout(() => setToast(null), 2400);
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      <Link
        href="/creators"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Creators
      </Link>

      {/* Main Free Profile Card */}
      <article className="overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
        {/* Cover */}
        <div
          className={cn(
            "h-32 sm:h-40 w-full bg-gradient-to-r",
            bioPage?.coverGradient ?? creator.accentColor
          )}
        />

        <div className="px-5 pb-6 sm:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-4">
              <div
                className={cn(
                  "-mt-10 flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-4 border-[var(--surface)] bg-gradient-to-br text-xl font-extrabold text-white shadow-sm",
                  creator.accentColor
                )}
              >
                {creator.initials}
              </div>
              <div className="pt-1 sm:pt-3 pb-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-[var(--fg)]">
                    {creator.displayName}
                  </h1>
                  {creator.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#10B981]">
                      <ShieldCheck className="h-3.5 w-3.5" /> Verified
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-[var(--fg-muted)]">
                  @{creator.slug} · {creator.platform} · {creator.countryCode}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleFollow(creator.id)}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors cursor-pointer",
                  isFollowed
                    ? "border-rose-400/50 bg-rose-500/10 text-rose-500"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-muted)]"
                )}
              >
                <Heart className={cn("h-3.5 w-3.5", isFollowed && "fill-rose-500")} />
                {isFollowed ? "Following" : "Follow"}
              </button>

              <ShareButton
                title={creator.displayName}
                url={`/creator/${creator.slug}`}
                label="Share"
                className="h-10 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
              />

              <a
                href={creator.publicUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold text-white hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Visit {creator.platform} <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Bio & Metadata */}
          <div className="mt-6 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-[var(--fg)]">{creator.title}</h2>
              <p className="mt-1.5 text-sm text-[var(--fg-muted)] leading-relaxed">
                {creator.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Link
                href={`/categories/${creator.categorySlug}`}
                className="rounded-lg px-2.5 py-1 font-semibold"
                style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
              >
                {creator.category}
              </Link>
              <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[var(--fg-muted)]">
                <Globe className="h-3 w-3" /> {creator.countryCode} · English
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[var(--fg-muted)]">
                <Sparkles className="h-3 w-3" /> Free Public Profile
              </span>
            </div>

            {/* Unified Multi-Account Bio Page CTA (if published) */}
            {bioPage?.published && (
              <Link
                href={`/bio/${bioPage.username}`}
                className="flex items-center justify-between gap-4 rounded-xl border border-[var(--accent)]/35 bg-[var(--surface-tint-1)] p-4 transition-colors hover:border-[var(--accent)]"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    <Link2 className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[var(--fg)]">
                      Unified Creator Bio Page
                    </p>
                    <p className="text-xs text-[var(--fg-muted)]">
                      View all {bioPage.links.filter((l) => l.isVisible).length} connected social accounts &amp; links
                    </p>
                  </div>
                </div>
                <span className="text-xs font-semibold" style={{ color: "var(--accent)" }}>
                  Open /bio/{bioPage.username} →
                </span>
              </Link>
            )}
          </div>
        </div>
      </article>

      {/* Independent Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fg-muted)]">
            <Trophy className="h-4 w-4" style={{ color: "var(--accent)" }} />
            Sponsored Balance (All-Time)
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">
            {formatUsdCents(creator.bids.ALL_TIME)}
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">
            Daily: {formatUsdCents(creator.bids.DAILY)} · Weekly: {formatUsdCents(creator.bids.WEEKLY)}
          </p>
          <Link
            href={`/checkout?listing=${creator.id}&arena=all-time&bid=${Math.floor(creator.bids.ALL_TIME / 100) + 1}`}
            className="inline-block text-xs font-semibold hover:underline"
            style={{ color: "var(--accent)" }}
          >
            Sponsor or Outbid →
          </Link>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fg-muted)]">
            <ThumbsUp className="h-4 w-4 text-[#10B981]" />
            People&apos;s Choice (Free Votes)
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">
            {votes} <span className="text-sm font-normal text-[var(--fg-muted)]">votes</span>
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">
            100% independent from paid bids.
          </p>
          <button
            type="button"
            onClick={handleVote}
            disabled={Boolean(votedId)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold cursor-pointer disabled:cursor-default",
              votedThis
                ? "bg-emerald-500/15 text-[#10B981]"
                : votedId
                  ? "border border-[var(--border)] text-[var(--fg-muted)] opacity-60"
                  : "text-white hover:opacity-90"
            )}
            style={!votedId ? { backgroundColor: "var(--accent)" } : undefined}
          >
            {votedThis ? (
              <>
                <Check className="h-3.5 w-3.5" /> Voted Today
              </>
            ) : !user ? (
              "Login to Vote Free"
            ) : (
              "Vote Free Today"
            )}
          </button>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--fg-muted)]">
            <Swords className="h-4 w-4" style={{ color: "var(--accent)" }} />
            Creator Battles
          </div>
          <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">
            {battles.length}
          </p>
          <p className="text-[11px] text-[var(--fg-muted)]">
            Active &amp; recent arena matchups
          </p>
          <Link
            href="/battles"
            className="inline-block text-xs font-semibold hover:underline"
            style={{ color: "var(--accent)" }}
          >
            Open Battle Arena →
          </Link>
        </div>
      </div>

      {/* Transparency & Report Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--fg-muted)]">
        <p>
          This free Degepe profile enjoys equal organic discovery. Paid sponsorship never grants verification or extra votes.
        </p>
        <Link
          href={`/report-abuse?listing=${creator.slug}`}
          className="inline-flex items-center gap-1 font-medium hover:text-rose-500"
        >
          <Flag className="h-3.5 w-3.5" /> Report profile
        </Link>
      </div>
    </div>
  );
}
