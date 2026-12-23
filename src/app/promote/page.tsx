"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  ArrowLeft,
  Sparkles,
  Globe2,
  Lock,
  ExternalLink,
  ChevronDown,
  Trophy,
  ThumbsUp,
} from "lucide-react";
import { INITIAL_CATEGORIES, PLATFORM_GROUPS } from "@/data/catalog";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { validateExternalLinkSafety } from "@/services/trust-safety";
import { findDuplicateListingByUrl } from "@/services/ownership";
import { useDemoStore } from "@/lib/demo-store";

const ALL_PLATFORMS = PLATFORM_GROUPS.flatMap((g) =>
  g.items.map((name) => ({ name, group: g.group }))
);

function PromoteFormContent() {
  const searchParams = useSearchParams();
  const initialUrl = searchParams.get("url") ?? "";
  const initialCategory = searchParams.get("category") ?? INITIAL_CATEGORIES[0].slug;
  const initialBid = searchParams.get("bid") ?? "1";
  const initialArena = searchParams.get("arena") ?? "all-time";

  const { state } = useDemoStore();
  const [submitted, setSubmitted] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [form, setForm] = useState({
    platform: "YouTube",
    publicUrl: initialUrl,
    displayName: "",
    title: "",
    description: "",
    category: INITIAL_CATEGORIES.some((c) => c.slug === initialCategory)
      ? initialCategory
      : INITIAL_CATEGORIES[0].slug,
    arena: initialArena,
    bidUsd: initialBid,
    countryCode: "IN",
    privateContactEmail: "",
    ownershipConfirmed: false,
  });

  const selectedCategoryName =
    INITIAL_CATEGORIES.find((c) => c.slug === form.category)?.name ?? "Social Media";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const safety = validateExternalLinkSafety(form.publicUrl);
    if (!safety.safe) {
      setUrlError(safety.reason ?? "Enter a valid safe public URL starting with https://");
      return;
    }
    const dup = findDuplicateListingByUrl(state.listings, form.publicUrl);
    if (dup) {
      setUrlError(`This profile URL is already claimed by "${dup.displayName}". Use /report-abuse if you own it.`);
      return;
    }
    setUrlError(null);
    setSubmitted(true);
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Leaderboard
          </Link>
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Sparkles className="h-3.5 w-3.5" /> Promote Your Profile
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--fg)]">
            Get Discovered Worldwide
          </h1>
          <p className="max-w-2xl text-sm text-[var(--fg-muted)]">
            List your social profile, channel, startup, store, or website. Sponsored rankings start at{" "}
            <strong className="text-[var(--fg)]">$1.00 USD</strong>, and every approved creator also gets equal free Organic Discovery.
          </p>
        </div>

        <Link
          href="/checkout"
          className="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)] whitespace-nowrap"
        >
          Already listed? Go to Checkout →
        </Link>
      </div>

      {submitted ? (
        <div className="mx-auto max-w-xl rounded-3xl border border-emerald-500/30 bg-[var(--surface)] p-10 text-center space-y-5 shadow-xs">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-[#10B981]">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-2xl font-bold text-[var(--fg)]">Draft Ready for Review!</h2>
            <p className="text-sm text-[var(--fg-muted)]">
              <strong className="text-[var(--fg)]">{form.displayName || form.publicUrl}</strong> ({form.platform}) targeting{" "}
              <strong className="capitalize">{form.arena.replace("-", " ")}</strong> at{" "}
              <strong style={{ color: "var(--accent)" }}>${form.bidUsd} USD</strong>.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href={`/checkout?arena=${form.arena}&bid=${form.bidUsd}`}
              className="inline-flex h-11 items-center rounded-xl px-6 text-sm font-bold text-white"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Proceed to Checkout →
            </Link>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="h-11 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-6 text-sm font-semibold text-[var(--fg)] cursor-pointer"
            >
              Edit Details
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
          {/* Left 2/3 Structured Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7 space-y-6"
          >
            {/* Group 1 */}
            <div className="space-y-4">
              <h2 className="flex items-center gap-2.5 text-sm font-bold text-[var(--fg)]">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>1</span>
                Platform, Category &amp; Target Arena
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="promote-platform" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">Platform</label>
                  <div className="relative">
                    <select
                      id="promote-platform"
                      name="platform"
                      value={form.platform}
                      onChange={(e) => setForm({ ...form, platform: e.target.value })}
                      className="h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3.5 pr-9 text-sm font-medium text-[var(--fg)] cursor-pointer"
                    >
                      {ALL_PLATFORMS.map((p) => (
                        <option key={p.name} value={p.name}>{p.name} ({p.group})</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                  </div>
                </div>
                <div>
                  <label htmlFor="promote-category" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">Primary Category</label>
                  <div className="relative">
                    <select
                      id="promote-category"
                      name="category"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3.5 pr-9 text-sm font-medium text-[var(--fg)] cursor-pointer"
                    >
                      {INITIAL_CATEGORIES.map((c) => (
                        <option key={c.slug} value={c.slug}>{c.name}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                  </div>
                </div>
                <div>
                  <label htmlFor="promote-arena" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">Target Arena</label>
                  <div className="relative">
                    <select
                      id="promote-arena"
                      name="arena"
                      value={form.arena}
                      onChange={(e) => setForm({ ...form, arena: e.target.value })}
                      className="h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3.5 pr-9 text-sm font-medium text-[var(--fg)] cursor-pointer"
                    >
                      <option value="all-time">All-Time (Permanent)</option>
                      <option value="monthly">Monthly (UTC)</option>
                      <option value="weekly">Weekly (Mon–Sun UTC)</option>
                      <option value="daily">Daily (00:00–23:59 UTC)</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                  </div>
                </div>
                <div>
                  <label htmlFor="promote-bid" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">Initial Bid (USD)</label>
                  <input
                    id="promote-bid"
                    name="bidUsd"
                    type="number"
                    min={1}
                    step={1}
                    value={form.bidUsd}
                    onChange={(e) => setForm({ ...form, bidUsd: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm font-bold tabular-nums text-[var(--fg)]"
                  />
                </div>
              </div>
            </div>

            {/* Group 2 */}
            <div className="space-y-4 border-t border-[var(--border)] pt-5">
              <h2 className="flex items-center gap-2.5 text-sm font-bold text-[var(--fg)]">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg text-xs font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>2</span>
                Profile Details
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label htmlFor="promote-name" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">Display Name</label>
                  <input
                    id="promote-name"
                    required
                    value={form.displayName}
                    onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                    placeholder="e.g. NovaPulse AI"
                    className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
                  />
                </div>
                <div>
                  <label htmlFor="promote-country" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">Country Code</label>
                  <input
                    id="promote-country"
                    maxLength={2}
                    value={form.countryCode}
                    onChange={(e) => setForm({ ...form, countryCode: e.target.value.toUpperCase() })}
                    placeholder="IN"
                    className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm uppercase text-[var(--fg)]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="promote-url" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">Public Profile URL</label>
                <div className="relative">
                  <Globe2 className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                  <input
                    id="promote-url"
                    type="url"
                    required
                    value={form.publicUrl}
                    onChange={(e) => {
                      setForm({ ...form, publicUrl: e.target.value });
                      setUrlError(null);
                    }}
                    placeholder="https://youtube.com/@yourchannel"
                    className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-10 pr-3.5 text-sm text-[var(--fg)]"
                  />
                </div>
                {urlError && <p className="mt-1 text-xs font-semibold text-rose-500">{urlError}</p>}
              </div>

              <div>
                <label htmlFor="promote-title" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">Tagline / Headline</label>
                <input
                  id="promote-title"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="Short punchy description shown on the leaderboard"
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
                />
              </div>

              <div>
                <label htmlFor="promote-email" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">Private Contact Email (never shown publicly)</label>
                <input
                  id="promote-email"
                  type="email"
                  required
                  value={form.privateContactEmail}
                  onChange={(e) => setForm({ ...form, privateContactEmail: e.target.value })}
                  placeholder="you@domain.com"
                  className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm text-[var(--fg)]"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[var(--fg-muted)] cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={form.ownershipConfirmed}
                  onChange={(e) => setForm({ ...form, ownershipConfirmed: e.target.checked })}
                  className="mt-0.5 accent-[var(--accent)]"
                />
                <span>
                  I confirm I own or am authorized to promote this public profile, and I understand no third-party passwords are ever collected.
                </span>
              </label>
            </div>

            <button
              type="submit"
              className="h-12 w-full rounded-xl text-sm font-bold text-white hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Submit &amp; Continue to Checkout →
            </button>
          </form>

          {/* Right: Live Leaderboard Preview Card */}
          <aside className="lg:sticky lg:top-6 space-y-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-[var(--fg-muted)]">Live Preview</span>
                <span className="rounded-md px-2 py-0.5 text-[10px] font-bold" style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}>
                  Sponsored
                </span>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
                <div className="relative shrink-0">
                  <CreatorAvatar name={form.displayName || form.platform} sizePx={48} />
                  <span className="absolute -bottom-1 -right-1 ring-2 ring-[var(--bg)] rounded-md">
                    <PlatformIcon platform={form.platform} sizePx={16} />
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-[var(--fg)]">
                    {form.displayName || "Your Brand Name"}
                  </p>
                  <p className="truncate text-xs text-[var(--fg-muted)]">
                    {form.title || "Your tagline appears here"}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[var(--fg-muted)]">
                    {selectedCategoryName} · {form.countryCode || "GL"}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                    ${Math.max(1, Number(form.bidUsd) || 1)}
                  </p>
                  <ExternalLink className="ml-auto h-3 w-3 text-[var(--fg-muted)] mt-0.5" />
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-[var(--border)] text-xs text-[var(--fg-muted)]">
                <p className="flex items-center gap-2"><Trophy className="h-3.5 w-3.5 text-amber-500" /> Compete across 4 independent arenas</p>
                <p className="flex items-center gap-2"><ThumbsUp className="h-3.5 w-3.5 text-[#10B981]" /> Free People&apos;s Choice &amp; Battle eligible</p>
                <p className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" /> Anti-spam &amp; safe URL verified</p>
                <p className="flex items-center gap-2"><Lock className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} /> Never requires social passwords</p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

export default function PromotePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-[1200px] px-4 py-12 text-sm text-[var(--fg-muted)]">
          Loading submission form…
        </div>
      }
    >
      <PromoteFormContent />
    </Suspense>
  );
}
