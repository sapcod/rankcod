"use client";

import { use } from "react";
import Link from "next/link";
import {
  ExternalLink,
  ShieldCheck,
  ArrowLeft,
  Link2,
  MousePointerClick,
  QrCode,
} from "lucide-react";
import { usePlatformStore } from "@/lib/platform-store";
import { useDemoStore } from "@/lib/demo-store";
import { ShareButton } from "@/components/share-modal";
import { CreatorAvatar } from "@/components/creator-media";
import { resolveBioAvatar } from "@/services/media";
import { cn } from "@/lib/utils";

export default function BioPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = use(params);
  const { platform, recordBioLinkClick } = usePlatformStore();
  const { state } = useDemoStore();

  const bio = platform.bioPages[username];
  const listing = state.listings.find((l) => l.slug === username);

  if (!bio || !bio.published) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center space-y-4">
        <div
          className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
          style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
        >
          <Link2 className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-[var(--fg)]">Bio Page Not Published Yet</h1>
        <p className="text-sm text-[var(--fg-muted)]">
          This creator hasn&apos;t published a unified multi-account Bio Page yet.
        </p>
        <div className="flex flex-wrap justify-center gap-2">
          {listing && (
            <Link
              href={`/creator/${listing.slug}`}
              className="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--fg)]"
            >
              View Free Profile
            </Link>
          )}
          <Link
            href="/pricing"
            className="inline-flex h-10 items-center rounded-xl px-4 text-xs font-semibold text-white"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Create Your Bio Page
          </Link>
        </div>
      </div>
    );
  }

  const visibleLinks = [...bio.links]
    .filter((l) => l.isVisible)
    .sort((a, b) => a.order - b.order);

  const resolvedAvatar = resolveBioAvatar(bio, platform.creatorMedia);
  const bannerFit = bio.bannerFit ?? "cover";

  const isGrid = bio.template === "GRID";
  const isAccent = bio.template === "ACCENT";
  const isEditorial = bio.template === "EDITORIAL";

  return (
    <div className="mx-auto max-w-xl px-4 py-8 sm:px-6 space-y-5">
      <div className="flex items-center justify-between text-xs">
        <Link
          href={`/creator/${bio.username}`}
          className="inline-flex items-center gap-1.5 font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Full Profile
        </Link>
        <ShareButton
          title={`${bio.displayName} Bio`}
          url={`/bio/${bio.username}`}
          label="Share Bio"
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-semibold text-[var(--fg)]"
        />
      </div>

      <section
        className={cn(
          "overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)]",
          isAccent && "border-[var(--accent)]/40"
        )}
      >
        {/* Header Banner */}
        <div className={cn("relative aspect-[3/1] w-full overflow-hidden bg-gradient-to-r", bio.coverGradient)}>
          {bio.bannerUrl && (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={bio.bannerUrl}
              alt={`${bio.displayName} banner`}
              className={cn(
                "absolute inset-0 h-full w-full",
                bannerFit === "contain" ? "object-contain p-2" : "object-cover"
              )}
            />
          )}
        </div>

        <div className="px-5 pb-7 sm:px-8 text-center">
          <div className="relative z-10 -mt-12 mx-auto w-fit rounded-2xl border-4 border-[var(--surface)] shadow-sm">
            <CreatorAvatar
              name={bio.displayName}
              initials={bio.initials}
              src={resolvedAvatar.src}
              imageType={resolvedAvatar.imageType}
              accentGradient={bio.accentColor}
              sizePx={88}
              roundedClass="rounded-xl"
              cropZoom={resolvedAvatar.cropZoom}
              cropX={resolvedAvatar.cropX}
              cropY={resolvedAvatar.cropY}
              rotation={resolvedAvatar.rotation}
            />
          </div>

          <div className="mt-3 flex items-center justify-center gap-1.5">
            <h1 className={cn("text-xl font-bold text-[var(--fg)]", isEditorial && "tracking-tight text-2xl")}>
              {bio.displayName}
            </h1>
            {listing?.isVerified && (
              <ShieldCheck className="h-4 w-4 text-[#10B981]" />
            )}
          </div>

          <p className="mt-1 text-xs font-medium" style={{ color: "var(--accent)" }}>
            @{bio.username} · {bio.countryCode}
          </p>
          <p className="mt-2 text-sm text-[var(--fg)] font-medium">{bio.headline}</p>
          <p className="mt-1.5 text-xs text-[var(--fg-muted)] leading-relaxed max-w-md mx-auto">
            {bio.bio}
          </p>

          {/* Links */}
          <div
            className={cn(
              "mt-6",
              isGrid ? "grid grid-cols-1 sm:grid-cols-2 gap-2.5" : "space-y-2.5"
            )}
          >
            {visibleLinks.map((link) => (
              <a
                key={link.id}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => recordBioLinkClick(bio.username, link.id)}
                className={cn(
                  "group flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-all hover:scale-[1.01]",
                  isAccent
                    ? "border-transparent text-white"
                    : isEditorial
                      ? "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]"
                      : "border-[var(--border)] bg-[var(--surface-muted)]/55 hover:border-[var(--accent)] hover:bg-[var(--surface)]"
                )}
                style={isAccent ? { backgroundColor: "var(--accent)" } : undefined}
              >
                <div className="min-w-0">
                  <p className={cn("text-sm font-bold truncate", isAccent ? "text-white" : "text-[var(--fg)]")}>
                    {link.label}
                  </p>
                  <p className={cn("text-[11px] flex items-center gap-2", isAccent ? "text-white/80" : "text-[var(--fg-muted)]")}>
                    <span>{link.platform}</span>
                    <span className="inline-flex items-center gap-0.5 tabular-nums">
                      <MousePointerClick className="h-3 w-3" /> {link.clicks}
                    </span>
                  </p>
                </div>
                <ExternalLink
                  className={cn(
                    "h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5",
                    isAccent ? "text-white/90" : "text-[var(--fg-muted)]"
                  )}
                />
              </a>
            ))}
          </div>

          {/* QR Info Row */}
          <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-[var(--fg-muted)]">
            <QrCode className="h-3.5 w-3.5" />
            <span>{visibleLinks.length} connected destination{visibleLinks.length === 1 ? "" : "s"}</span>
            {!bio.hideBranding && (
              <>
                <span>·</span>
                <Link href="/pricing" className="hover:underline" style={{ color: "var(--accent)" }}>
                  Powered by Degepe
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
