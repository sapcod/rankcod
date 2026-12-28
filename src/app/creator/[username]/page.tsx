"use client";

import { use, useEffect, useState, useMemo } from "react";
import Link from "next/link";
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
  FileText,
  GitCompare,
  MousePointerClick,
  CalendarDays,
  ShoppingBag,
  TrendingUp,
  ArrowUpRight,
  ImagePlus,
} from "lucide-react";
import { useDemoStore } from "@/lib/demo-store";
import { useEngagementStore } from "@/lib/engagement-store";
import { usePlatformStore } from "@/lib/platform-store";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { useLocalAuth } from "@/lib/client-auth";
import { useAuthModal } from "@/components/auth-modal";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { resolveBioAvatar, resolveBioBanner } from "@/services/media";
import { ShareButton } from "@/components/share-modal";
import { calculateGrowthScore } from "@/services/ecosystem";
import { getVerificationMethodLabel } from "@/services/ownership";
import { formatUsdCents, cn } from "@/lib/utils";

export default function CreatorProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = use(params);
  const { state, hydrated } = useDemoStore();
  const { engagement, hasVotedCategoryToday, castDailyVote, toggleFollow } = useEngagementStore();
  const { platform } = usePlatformStore();
  const { ecosystem } = useEcosystemStore();
  const { user } = useLocalAuth();
  const { openAuthModal } = useAuthModal();
  const [toast, setToast] = useState<string | null>(null);
  const [bannerFailed, setBannerFailed] = useState(false);
  const [autoAvatars, setAutoAvatars] = useState<Record<string, string>>({});

  const normalizedParam = username.trim().toLowerCase();
  const bioPage =
    platform.bioPages[username] ??
    platform.bioPages[normalizedParam] ??
    Object.values(platform.bioPages).find(
      (b) => b.username.trim().toLowerCase() === normalizedParam
    );

  const directCreator = state.listings.find(
    (l) =>
      l.slug.toLowerCase() === normalizedParam ||
      l.id === username ||
      l.handle.replace(/^@/, "").toLowerCase() === normalizedParam
  );

  // If URL is a Bio Page username (e.g. /creator/sanjeev), resolve to the owner's primary listing
  const ownerListings = useMemo(() => {
    if (!bioPage?.ownerEmail) return [];
    return state.listings
      .filter((l) => l.ownerEmail.toLowerCase() === bioPage.ownerEmail.toLowerCase())
      .sort((a, b) => {
        const aLive = a.status === "ACTIVE" || a.status === "APPROVED" ? 1 : 0;
        const bLive = b.status === "ACTIVE" || b.status === "APPROVED" ? 1 : 0;
        if (bLive !== aLive) return bLive - aLive;
        return (b.bids.YEARLY ?? 0) - (a.bids.YEARLY ?? 0);
      });
  }, [state.listings, bioPage?.ownerEmail]);

  const creator = useMemo(() => {
    if (directCreator) return directCreator;

    // When URL matches a Bio Page username (e.g. /creator/sanjeev), ALWAYS show the
    // creator's own Bio identity (name, headline, bio, @username) — NOT a connected social channel's bio!
    if (bioPage) {
      const primary = ownerListings[0];
      return {
        id: primary?.id ?? `bio-${bioPage.username}`,
        slug: bioPage.username,
        ownerEmail: bioPage.ownerEmail,
        displayName: bioPage.displayName || bioPage.username,
        title: bioPage.headline || `@${bioPage.username}`,
        description:
          bioPage.bio || `Official Degepe creator profile for @${bioPage.username}.`,
        platform: primary?.platform ?? "Website",
        platformSlug: primary?.platformSlug ?? "website",
        handle: `@${bioPage.username}`,
        category: primary?.category ?? "Creator",
        categorySlug: primary?.categorySlug ?? "creator",
        countryCode: primary?.countryCode ?? "US",
        publicUrl: `https://degepe.com/bio/${bioPage.username}`,
        accentColor: primary?.accentColor ?? "from-blue-600 to-indigo-600",
        initials: (bioPage.displayName || bioPage.username).slice(0, 2).toUpperCase(),
        isVerified: primary?.isVerified ?? false,
        verificationMethod: primary?.verificationMethod,
        verifiedAt: primary?.verifiedAt,
        verifiedHost: primary?.verifiedHost,
        detectedType: primary?.detectedType,
        status: (primary?.status ?? "ACTIVE") as
          | "ACTIVE"
          | "APPROVED"
          | "PENDING_REVIEW"
          | "REJECTED"
          | "SUSPENDED",
        outboundClicks: ownerListings.reduce((sum, l) => sum + (l.outboundClicks ?? 0), 0),
        bids: primary?.bids ?? { YEARLY: 0, HALF_YEARLY: 0, MONTHLY: 0, WEEKLY: 0, DAILY: 0 },
        firstPaidAt: primary?.firstPaidAt ?? bioPage.updatedAt ?? new Date().toISOString(),
        createdAt: primary?.createdAt ?? bioPage.updatedAt ?? new Date().toISOString(),
      };
    }

    return undefined;
  }, [directCreator, ownerListings, bioPage]);

  const resolvedBannerUrl = resolveBioBanner(bioPage, platform.bioPages);

  useEffect(() => {
    setBannerFailed(false);
  }, [resolvedBannerUrl]);

  const allTimeRank = useMemo(() => {
    if (!creator) return null;
    const sorted = state.listings
      .filter((l) => l.status === "ACTIVE" || l.status === "APPROVED")
      .sort((a, b) => (b.bids.YEARLY ?? 0) - (a.bids.YEARLY ?? 0));
    const idx = sorted.findIndex((l) => l.id === creator.id);
    return idx >= 0 ? idx + 1 : null;
  }, [state.listings, creator]);

  const similarCreators = useMemo(() => {
    if (!creator) return [];
    return state.listings
      .filter(
        (l) =>
          l.id !== creator.id &&
          (l.status === "ACTIVE" || l.status === "APPROVED") &&
          (l.platform === creator.platform || l.categorySlug === creator.categorySlug)
      )
      .slice(0, 3);
  }, [state.listings, creator]);

  // Auto-fetch social profile pics for this creator & similar creators if missing
  useEffect(() => {
    if (typeof window === "undefined" || !creator) return;
    const targets = [creator, ...similarCreators];
    for (const target of targets) {
      if (platform.creatorMedia[target.slug]?.src || autoAvatars[target.slug]) continue;
      if (!/^https?:\/\//i.test(target.publicUrl)) continue;
      const guardKey = `cr_profile_avatar_${target.slug}`;
      if (window.sessionStorage.getItem(guardKey)) continue;
      window.sessionStorage.setItem(guardKey, "1");

      void fetch(`/api/v1/social/avatar?url=${encodeURIComponent(target.publicUrl)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.ok && data.avatarUrl) {
            setAutoAvatars((prev) => ({ ...prev, [target.slug]: data.avatarUrl }));
          }
        })
        .catch(() => {});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [creator?.slug, similarCreators.length]);

  if (!hydrated && !creator) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center text-sm text-[var(--fg-muted)]">
        Loading creator profile…
      </div>
    );
  }

  if (!creator) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center space-y-4">
        <h1 className="text-2xl font-bold text-[var(--fg)]">Creator Not Found</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          This public profile could not be found or is pending moderation approval.
        </p>
        <Link
          href="/creators"
          className="inline-flex h-11 items-center gap-2 rounded-xl px-5 text-sm font-bold text-white"
          style={{ backgroundColor: "var(--accent)" }}
        >
          Browse Creators
        </Link>
      </div>
    );
  }

  const media = platform.creatorMedia[creator.slug];
  const resolvedBioAvatar = bioPage
    ? resolveBioAvatar(bioPage, platform.creatorMedia)
    : undefined;
  const preferBioAvatar = Boolean(bioPage && !directCreator);
  const heroAvatarSrc = preferBioAvatar
    ? resolvedBioAvatar?.src ?? media?.src ?? autoAvatars[creator.slug]
    : media?.src ?? resolvedBioAvatar?.src ?? autoAvatars[creator.slug];
  const heroAvatarType = preferBioAvatar
    ? resolvedBioAvatar?.src
      ? resolvedBioAvatar.imageType
      : media?.src
        ? media.imageType
        : autoAvatars[creator.slug]
          ? "SOCIAL_IMAGE"
          : "INITIALS"
    : media?.src
      ? media.imageType
      : resolvedBioAvatar?.src
        ? resolvedBioAvatar.imageType
        : autoAvatars[creator.slug]
          ? "SOCIAL_IMAGE"
          : "INITIALS";
  const isOwner =
    Boolean(user?.email) &&
    (user!.email.toLowerCase() === creator.ownerEmail.toLowerCase() ||
      user?.role === "ADMIN" ||
      user?.role === "SUPER_ADMIN");
  const votes = engagement.listingVotes[creator.id] ?? 0;
  const votedId = hasVotedCategoryToday(creator.categorySlug);
  const votedThis = votedId === creator.id;
  const isFollowed = engagement.followedListingIds.includes(creator.id);

  const battles = engagement.battles.filter(
    (b) =>
      b.creatorAName.toLowerCase() === creator.displayName.toLowerCase() ||
      b.creatorBName.toLowerCase() === creator.displayName.toLowerCase()
  );

  const services = ecosystem.services.filter(
    (s) => s.creatorSlug === creator.slug || s.creatorName.toLowerCase() === creator.displayName.toLowerCase()
  );

  const growthScore = calculateGrowthScore(
    {
      audienceGrowthPct: 78,
      genuineEngagementPct: Math.min(96, 70 + (votes % 24)),
      contentConsistencyPct: 84,
      communityParticipationPct: Math.min(98, 55 + (votes % 38)),
      profileCompletenessPct: creator.isVerified ? 95 : 72,
      organicPerformancePct: battles.length > 0 ? 86 : 74,
      achievementsPct: creator.isVerified ? 88 : 62,
      paidSpendCents: creator.bids.YEARLY ?? 0, // Strictly ignored in Growth Score calculation
    },
    ecosystem.growthWeights
  );

  function handleVote() {
    if (!creator) return;
    if (!user) {
      openAuthModal("login", `/creator/${creator.slug}`);
      return;
    }
    const res = castDailyVote(creator.id, creator.categorySlug);
    setToast(res.message);
    setTimeout(() => setToast(null), 2600);
  }

  const nextBidUsd = Math.max(2, Math.floor((creator.bids.YEARLY ?? 0) / 100) + 1);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-6">
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-full bg-[#0B1221] dark:bg-white dark:text-[#0B1221] px-4 py-2.5 text-xs font-bold text-white shadow-xl"
        >
          {toast}
        </div>
      )}

      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--fg-muted)]">
        <Link
          href="/creators"
          className="inline-flex items-center gap-1.5 hover:text-[var(--fg)] transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Creators
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/" className="hover:text-[var(--fg)]">Home</Link>
          <span>/</span>
          <Link href={`/categories/${creator.categorySlug}`} className="hover:text-[var(--fg)]">{creator.category}</Link>
          <span>/</span>
          <span className="text-[var(--fg)]">{creator.displayName}</span>
        </div>
      </div>

      {/* Ultra-Premium Hero Profile Card */}
      <article className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        <div
          className={cn(
            "relative h-36 sm:h-48 w-full overflow-hidden bg-gradient-to-r",
            bioPage?.coverGradient ?? creator.accentColor
          )}
        >
          {resolvedBannerUrl && !bannerFailed && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={resolvedBannerUrl}
              alt={`${creator.displayName} banner`}
              onError={() => setBannerFailed(true)}
              className={cn(
                "absolute inset-0 h-full w-full",
                bioPage?.bannerFit === "contain" ? "object-contain p-2" : "object-cover"
              )}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
          <div className="absolute top-4 left-4 flex items-center gap-2">
            {isOwner && (
              <Link
                href="/dashboard?tab=bio"
                className="inline-flex items-center gap-1.5 rounded-full bg-black/50 backdrop-blur-md px-3 py-1.5 text-xs font-bold text-white border border-white/20 hover:bg-black/65 transition-colors"
              >
                <ImagePlus className="h-3.5 w-3.5" /> Edit Banner
              </Link>
            )}
          </div>
          <div className="absolute top-4 right-4 flex items-center gap-2">
            {allTimeRank && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/50 backdrop-blur-md px-3.5 py-1.5 text-xs font-extrabold text-white border border-white/20">
                <Trophy className="h-3.5 w-3.5 text-amber-400" />
                Rank #{allTimeRank} Yearly
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/90 backdrop-blur-md px-3.5 py-1.5 text-xs font-extrabold text-white border border-white/20">
              <TrendingUp className="h-3.5 w-3.5" />
              Growth {growthScore.score}/100
            </span>
          </div>
        </div>

        <div className="px-5 pb-7 sm:px-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <div className="relative -mt-16 sm:-mt-20 flex w-fit shrink-0 flex-col items-center overflow-visible">
                <span className="relative z-10 -mb-3.5 inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--surface)] p-1 shadow-md ring-1 ring-[var(--border)]">
                  <PlatformIcon platform={creator.platform} sizePx={24} className="rounded-full" />
                </span>
                <CreatorAvatar
                  name={creator.displayName}
                  initials={creator.initials}
                  src={heroAvatarSrc}
                  imageType={heroAvatarType}
                  accentGradient={creator.accentColor}
                  sizePx={112}
                  roundedClass="rounded-full"
                  className="ring-4 ring-[var(--surface)] shadow-md"
                  cropZoom={media?.src ? media.cropZoom : resolvedBioAvatar?.cropZoom}
                  cropX={media?.src ? media.cropX : resolvedBioAvatar?.cropX}
                  cropY={media?.src ? media.cropY : resolvedBioAvatar?.cropY}
                  rotation={media?.src ? media.rotation : resolvedBioAvatar?.rotation}
                />
              </div>

              <div className="pb-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
                    {creator.displayName}
                  </h1>
                  {creator.isVerified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                      <ShieldCheck className="h-4 w-4" />{" "}
                      {creator.verificationMethod
                        ? getVerificationMethodLabel(creator.verificationMethod)
                        : creator.platform === "Website" || creator.categorySlug === "website"
                          ? "Domain Verified"
                          : "Ownership Verified"}
                    </span>
                  )}
                </div>
                <p className="text-sm font-medium text-[var(--fg-muted)]">
                  @{creator.slug} · {creator.platform} · {creator.countryCode} · English
                </p>
                <p className="text-sm font-semibold text-[var(--fg)] pt-0.5">
                  {creator.title}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => toggleFollow(creator.id)}
                className={cn(
                  "inline-flex h-11 items-center gap-1.5 rounded-xl border px-4 text-xs font-bold transition-colors cursor-pointer",
                  isFollowed
                    ? "border-rose-400/50 bg-rose-500/10 text-rose-500"
                    : "border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-muted)]"
                )}
              >
                <Heart className={cn("h-4 w-4", isFollowed && "fill-rose-500")} />
                {isFollowed ? "Following" : "Follow"}
              </button>

              <button
                type="button"
                onClick={handleVote}
                disabled={Boolean(votedId)}
                className={cn(
                  "inline-flex h-11 items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-colors cursor-pointer disabled:cursor-default",
                  votedThis
                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                    : votedId
                      ? "border border-[var(--border)] text-[var(--fg-muted)] opacity-60"
                      : "bg-emerald-600 text-white hover:bg-emerald-700"
                )}
              >
                {votedThis ? (
                  <>
                    <Check className="h-4 w-4" /> Voted Today
                  </>
                ) : (
                  <>
                    <ThumbsUp className="h-4 w-4" /> Vote Free ({votes})
                  </>
                )}
              </button>

              <ShareButton
                title={creator.displayName}
                url={`/creator/${creator.slug}`}
                label="Share"
                className="h-11 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
              />

              <a
                href={creator.publicUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Visit {creator.platform} <ExternalLink className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </article>

      {/* Main 2-Column Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: Deep Informational Sections */}
        <div className="lg:col-span-2 space-y-6">
          {/* About & Badges */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
            <h2 className="text-lg font-extrabold text-[var(--fg)]">About {creator.displayName}</h2>
            <p className="text-[15px] leading-relaxed text-[var(--fg-muted)]">
              {creator.description}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              <Link
                href={`/categories/${creator.categorySlug}`}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5"
                style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <PlatformIcon platform={creator.platform} sizePx={14} className="rounded-full" />
                {creator.category}
              </Link>
              <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-[var(--fg-muted)]">
                <Globe className="h-3.5 w-3.5" /> {creator.countryCode} · Global Reach
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-[var(--fg-muted)]">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" /> Free Organic Discovery
              </span>
            </div>
          </section>

          {/* Independent Arena Balances */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-extrabold text-[var(--fg)] flex items-center gap-2">
                <Trophy className="h-5 w-5" style={{ color: "var(--accent)" }} />
                Independent Arena Breakdown
              </h2>
              <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-1 text-[11px] font-bold text-[var(--fg-muted)]">
                Paid balances never transfer across arenas
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: "Yearly", val: formatUsdCents(creator.bids.YEARLY ?? 0), sub: "1 Year · $2+ min" },
                { label: "Half-Yearly", val: formatUsdCents(creator.bids.HALF_YEARLY ?? 0), sub: "6 Months · $1+ min" },
                { label: "Monthly", val: formatUsdCents(creator.bids.MONTHLY), sub: "UTC calendar month" },
                { label: "Weekly", val: formatUsdCents(creator.bids.WEEKLY), sub: "Mon–Sun UTC" },
                { label: "Daily", val: formatUsdCents(creator.bids.DAILY), sub: "00:00–23:59 UTC" },
              ].map((row) => (
                <div key={row.label} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">{row.label}</p>
                  <p className="text-xl font-extrabold tabular-nums text-[var(--fg)]">{row.val}</p>
                  <p className="text-[11px] text-[var(--fg-muted)]">{row.sub}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Transparent Growth Score Breakdown */}
          <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-extrabold text-[var(--fg)] flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-emerald-500" />
                  Creator Growth Score
                </h2>
                <p className="text-xs text-[var(--fg-muted)]">
                  Transparent 0–100 score · Paid promotional spend has <strong>0% impact</strong>.
                </p>
              </div>
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-center">
                <p className="text-2xl font-extrabold tabular-nums text-emerald-600 leading-none">{growthScore.score}</p>
                <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 mt-0.5">{growthScore.confidence}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {growthScore.breakdown.map((metric) => (
                <div key={metric.key} className="space-y-1.5">
                  <div className="flex justify-between text-xs">
                    <span className="font-bold text-[var(--fg)]">
                      {metric.label} <span className="font-normal text-[var(--fg-muted)]">({metric.weight}%)</span>
                    </span>
                    <span className="font-extrabold tabular-nums text-[var(--fg-muted)]">{metric.value}/100</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[var(--surface-muted)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${metric.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Creator Battles */}
          {battles.length > 0 && (
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[var(--fg)] flex items-center gap-2">
                  <Swords className="h-5 w-5" style={{ color: "var(--accent)" }} />
                  Active &amp; Recent Battles ({battles.length})
                </h2>
                <Link href="/battles" className="text-xs font-bold hover:underline" style={{ color: "var(--accent)" }}>
                  All Battles →
                </Link>
              </div>
              <div className="space-y-3">
                {battles.map((b) => {
                  const total = Math.max(1, b.votesA + b.votesB);
                  const pctA = Math.round((b.votesA / total) * 100);
                  return (
                    <Link
                      key={b.id}
                      href="/battles"
                      className="block rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 hover:border-[var(--accent)] transition-colors space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[var(--fg)]">{b.title}</span>
                        <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600">{b.typeLabel}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>{b.creatorAName} ({b.votesA})</span>
                        <span>{b.creatorBName} ({b.votesB})</span>
                      </div>
                      <div className="flex h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                        <div className="bg-blue-600" style={{ width: `${pctA}%` }} />
                        <div className="bg-violet-500" style={{ width: `${100 - pctA}%` }} />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Marketplace Services */}
          {services.length > 0 && (
            <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[var(--fg)] flex items-center gap-2">
                  <ShoppingBag className="h-5 w-5" style={{ color: "var(--accent)" }} />
                  Services Offered
                </h2>
                <Link href="/marketplace" className="text-xs font-bold hover:underline" style={{ color: "var(--accent)" }}>
                  Open Marketplace →
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {services.map((srv) => (
                  <div key={srv.id} className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[var(--fg)]">{srv.title}</span>
                      <span className="text-base font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                        ${Math.round(srv.priceCents / 100)}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--fg-muted)]">{srv.description}</p>
                    <p className="text-[11px] font-semibold text-[var(--fg-muted)]">{srv.deliveryDays} days delivery · {srv.revisions} revisions</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Bio Page Banner */}
          {bioPage?.published && (
            <Link
              href={`/bio/${bioPage.username}`}
              className="flex items-center justify-between gap-4 rounded-2xl border border-[var(--accent)]/35 bg-[var(--surface-tint-1)] p-5 transition-colors hover:border-[var(--accent)]"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl text-white" style={{ backgroundColor: "var(--accent)" }}>
                  <Link2 className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-[var(--fg)]">Unified Creator Bio Page</p>
                  <p className="text-xs text-[var(--fg-muted)]">
                    Explore all {bioPage.links.filter((l) => l.isVisible).length} connected social accounts &amp; links
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold shrink-0" style={{ color: "var(--accent)" }}>
                Open Bio →
              </span>
            </Link>
          )}
        </div>

        {/* Right: Sticky Snapshot & Actions Rail */}
        <aside className="space-y-4 lg:sticky lg:top-6">
          {/* Quick Profile Snapshot */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <h3 className="text-sm font-extrabold text-[var(--fg)]">Profile Snapshot</h3>
            <dl className="divide-y divide-[var(--border)] text-xs">
              <div className="flex justify-between py-2.5">
                <dt className="text-[var(--fg-muted)]">Primary Platform</dt>
                <dd className="font-bold text-[var(--fg)] flex items-center gap-1.5">
                  <PlatformIcon platform={creator.platform} sizePx={15} className="rounded-full" />
                  {creator.platform}
                </dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[var(--fg-muted)]">Free Votes</dt>
                <dd className="font-extrabold tabular-nums text-emerald-600">{votes.toLocaleString()}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-[var(--fg-muted)] flex items-center gap-1"><MousePointerClick className="h-3.5 w-3.5" /> Outbound Clicks</dt>
                <dd className="font-bold tabular-nums text-[var(--fg)]">{creator.outboundClicks.toLocaleString()}</dd>
              </div>
              <div className="flex justify-between py-2.5 gap-2">
                <dt className="text-[var(--fg-muted)]">Verification</dt>
                <dd className="font-bold text-emerald-600 text-right">
                  {creator.isVerified
                    ? `${creator.verificationMethod ? getVerificationMethodLabel(creator.verificationMethod) : "Verified"} ✓`
                    : "Pending"}
                </dd>
              </div>
              {creator.isVerified && creator.verifiedHost && (
                <div className="flex justify-between py-2.5 gap-2">
                  <dt className="text-[var(--fg-muted)]">Verified Host</dt>
                  <dd className="font-mono font-bold text-[var(--fg)] truncate">{creator.verifiedHost}</dd>
                </div>
              )}
              <div className="flex justify-between py-2.5">
                <dt className="text-[var(--fg-muted)] flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> Joined</dt>
                <dd className="font-bold text-[var(--fg)]">{creator.createdAt.slice(0, 10)}</dd>
              </div>
            </dl>
          </div>

          {/* Sponsor / Outbid Card */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
              Sponsored Promotion
            </p>
            <p className="text-xl font-extrabold tabular-nums text-[var(--fg)]">
              {formatUsdCents(creator.bids.YEARLY ?? 0)}
            </p>
            <p className="text-xs text-[var(--fg-muted)]">
              Boost this profile higher or outbid starting from <strong>${nextBidUsd}</strong> USD (1 Yr · $2+ / 6 Mo · $1+; max #1 hold 1 day).
            </p>
            <Link
              href={`/checkout?listing=${creator.id}&arena=yearly&plan=YEARLY&bid=${nextBidUsd}`}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Sponsor / Outbid (${nextBidUsd}) <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Tools */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-2">
            <Link
              href={`/media-kit/${creator.slug}`}
              className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              <span className="inline-flex items-center gap-2"><FileText className="h-4 w-4 text-violet-500" /> View Media Kit</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
            </Link>
            <Link
              href="/compare"
              className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              <span className="inline-flex items-center gap-2"><GitCompare className="h-4 w-4 text-emerald-500" /> Compare Creator</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
            </Link>
            <Link
              href={`/report-abuse?listing=${creator.slug}`}
              className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs font-bold text-[var(--fg-muted)] hover:text-rose-500"
            >
              <span className="inline-flex items-center gap-2"><Flag className="h-4 w-4" /> Report Profile</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* Similar Creators */}
          {similarCreators.length > 0 && (
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3">
              <h3 className="text-sm font-extrabold text-[var(--fg)]">Similar Creators</h3>
              <div className="space-y-2.5">
                {similarCreators.map((sc) => (
                  <Link
                    key={sc.id}
                    href={`/creator/${sc.slug}`}
                    className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-[var(--surface-muted)] transition-colors"
                  >
                    <CreatorAvatar
                      name={sc.displayName}
                      initials={sc.initials}
                      src={platform.creatorMedia[sc.slug]?.src ?? autoAvatars[sc.slug]}
                      imageType={
                        platform.creatorMedia[sc.slug]?.src
                          ? platform.creatorMedia[sc.slug].imageType
                          : autoAvatars[sc.slug]
                            ? "SOCIAL_IMAGE"
                            : "INITIALS"
                      }
                      accentGradient={sc.accentColor}
                      sizePx={40}
                      roundedClass="rounded-full"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-[var(--fg)]">{sc.displayName}</p>
                      <p className="truncate text-[11px] text-[var(--fg-muted)]">{sc.platform} · {sc.countryCode}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Transparency Footer */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs text-[var(--fg-muted)] text-center">
        Free Degepe profile with equal organic discovery. Paid promotional sponsorship never grants verification, extra votes, or higher Growth Score.
      </div>
    </div>
  );
}
