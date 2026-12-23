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
} from "lucide-react";
import { INITIAL_CATEGORIES, PLATFORM_GROUPS } from "@/data/catalog";

const ALL_PLATFORMS = PLATFORM_GROUPS.flatMap((g) =>
  g.items.map((name) => ({ name, group: g.group }))
);

function PromoteFormContent() {
  const searchParams = useSearchParams();
  const initialUrl = searchParams.get("url") ?? "";
  const initialCategory = searchParams.get("category") ?? INITIAL_CATEGORIES[0].slug;
  const initialBid = searchParams.get("bid") ?? "1";
  const initialArena = searchParams.get("arena") ?? "all-time";

  const [submitted, setSubmitted] = useState(false);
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
    languageCode: "en",
    privateContactEmail: "",
    ownershipConfirmed: false,
  });

  const selectedCategoryName =
    INITIAL_CATEGORIES.find((c) => c.slug === form.category)?.name ?? "Social Media";
  const initials = (form.displayName.trim() || form.platform)
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 space-y-7">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Leaderboard
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Promote Your Profile
            </span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-[var(--fg)]">
            Get Discovered Globally
          </h1>
          <p className="max-w-2xl text-sm text-[var(--fg-muted)]">
            Submit your social profile, channel, startup, store, or website. Approved listings compete starting at <strong className="text-[var(--fg)]">$1.00 USD</strong> and qualify for free People&apos;s Choice voting.
          </p>
        </div>

        <Link
          href="/checkout"
          className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)] whitespace-nowrap"
        >
          Already approved? Go to Checkout →
        </Link>
      </div>

      {submitted ? (
        <div className="mx-auto max-w-2xl rounded-3xl border border-emerald-500/30 bg-emerald-500/10 p-10 text-center space-y-4">
          <CheckCircle2 className="mx-auto h-12 w-12 text-[#10B981]" />
          <h2 className="text-2xl font-bold text-[var(--fg)]">Listing Ready for Review!</h2>
          <p className="text-sm text-[var(--fg-muted)]">
            Draft created for <strong className="text-[var(--fg)]">{form.displayName || form.publicUrl}</strong> on{" "}
            <strong>{form.platform}</strong> targeting <strong className="capitalize">{form.arena}</strong> at{" "}
            <strong style={{ color: "var(--accent)" }}>${form.bidUsd} USD</strong>.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href={`/checkout?arena=${form.arena}&bid=${form.bidUsd}`}
              className="rounded-full px-6 py-2.5 text-sm font-semibold text-white"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Proceed to Checkout
            </Link>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-6 py-2.5 text-sm font-medium cursor-pointer"
            >
              Edit Submission
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
          {/* Left 2/3: Clean Structured Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-2 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6"
          >
            {/* Group 1 */}
            <div className="space-y-4">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--fg)]">
                <span className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>1</span>
                Platform, Category &amp; Target Arena
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="promote-platform" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1.5">Platform</label>
                  <div className="relative">
                    <select
                      id="promote-platform"
                      name="platform"
                      value={form.platform}
                      onChange={(e) => setForm({ ...form, platform: e.target.value })}
                      className="w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3.5 pr-9 py-2.5 text-sm cursor-pointer"
                    >
                      {ALL_PLATFORMS.map((p) => (
                        <option key={p.name} value={p.name}>{p.name} ({p.group})</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                  </div>
                </div>
                <div>
                  <label htmlFor="promote-category" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1.5">Primary Category</label>
                  <div className="relative">
                    <select
                      id="promote-category"
                      name="category"
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3.5 pr-9 py-2.5 text-sm cursor-pointer"
                    >
                      {INITIAL_CATEGORIES.map((c) => (
                        <option key={c.slug} value={c.slug}>{c.name}</option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                  </div>
                </div>
                <div>
                  <label htmlFor="promote-arena" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1.5">Target Competition</label>
                  <div className="relative">
                    <select
                      id="promote-arena"
                      name="arena"
                      value={form.arena}
                      onChange={(e) => setForm({ ...form, arena: e.target.value })}
                      className="w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3.5 pr-9 py-2.5 text-sm cursor-pointer"
                    >
                      <option value="all-time">All-Time (Permanent)</option>
                      <option value="monthly">Monthly (UTC Month)</option>
                      <option value="weekly">Weekly (Mon–Sun UTC)</option>
                      <option value="daily">Daily (00:00–23:59 UTC)</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                  </div>
                </div>
                <div>
                  <label htmlFor="promote-bid" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1.5">Planned Bid (USD)</label>
                  <input
                    id="promote-bid"
                    name="bidUsd"
                    type="number"
                    min={1}
                    step={1}
                    required
                    value={form.bidUsd}
                    onChange={(e) => setForm({ ...form, bidUsd: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm font-bold"
                    style={{ color: "var(--accent)" }}
                  />
                </div>
              </div>
            </div>

            {/* Group 2 */}
            <div className="space-y-4 border-t border-[var(--border)] pt-5">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--fg)]">
                <span className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>2</span>
                Profile Details
              </h2>
              <div>
                <label htmlFor="promote-url" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1.5">Public Profile / Website URL</label>
                <input
                  id="promote-url"
                  name="publicUrl"
                  type="url"
                  required
                  placeholder="https://youtube.com/@yourchannel"
                  value={form.publicUrl}
                  onChange={(e) => setForm({ ...form, publicUrl: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="promote-display-name" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1.5">Display Name</label>
                  <input
                    id="promote-display-name"
                    name="displayName"
                    type="text"
                    required
                    placeholder="Your Brand or Channel"
                    value={form.displayName}
                    onChange={(e) => setForm({ ...form, displayName: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="promote-title" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1.5">Short Tagline</label>
                  <input
                    id="promote-title"
                    name="title"
                    type="text"
                    required
                    placeholder="What visitors will discover"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="promote-description" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1.5">Description</label>
                <textarea
                  id="promote-description"
                  name="description"
                  required
                  minLength={15}
                  rows={3}
                  placeholder="Describe your profile, product, or channel in a couple of clear sentences..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                />
              </div>
            </div>

            {/* Group 3 */}
            <div className="space-y-4 border-t border-[var(--border)] pt-5">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--fg)]">
                <span className="flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>3</span>
                Region, Private Contact &amp; Confirmation
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="promote-country" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1.5">Country (ISO)</label>
                  <input
                    id="promote-country"
                    name="countryCode"
                    type="text"
                    maxLength={2}
                    required
                    value={form.countryCode}
                    onChange={(e) => setForm({ ...form, countryCode: e.target.value.toUpperCase() })}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="promote-language" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1.5">Language</label>
                  <input
                    id="promote-language"
                    name="languageCode"
                    type="text"
                    required
                    value={form.languageCode}
                    onChange={(e) => setForm({ ...form, languageCode: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="promote-email" className="block text-xs font-semibold text-[var(--fg-muted)] mb-1.5">Private Email</label>
                  <input
                    id="promote-email"
                    name="privateContactEmail"
                    type="email"
                    required
                    placeholder="you@domain.com"
                    value={form.privateContactEmail}
                    onChange={(e) => setForm({ ...form, privateContactEmail: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <label htmlFor="promote-ownership" className="flex items-start gap-2.5 text-xs text-[var(--fg-muted)] cursor-pointer">
                <input
                  id="promote-ownership"
                  name="ownershipConfirmed"
                  type="checkbox"
                  required
                  checked={form.ownershipConfirmed}
                  onChange={(e) => setForm({ ...form, ownershipConfirmed: e.target.checked })}
                  className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
                />
                <span>
                  I confirm that I own or am authorized to promote this property, and I agree to the{" "}
                  <Link href="/rules" className="font-semibold hover:underline" style={{ color: "var(--accent)" }}>Listing Rules</Link>{" "}
                  and{" "}
                  <Link href="/terms" className="font-semibold hover:underline" style={{ color: "var(--accent)" }}>Terms of Service</Link>.
                </span>
              </label>

              <button
                type="submit"
                className="w-full rounded-full py-3 text-sm font-bold text-white transition-opacity hover:opacity-95 cursor-pointer"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Submit Listing for Review
              </button>
            </div>
          </form>

          {/* Right 1/3 Sticky: Live Card Preview + Trust */}
          <aside className="space-y-4 lg:sticky lg:top-6">
            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  Live Card Preview
                </span>
                <span className="rounded-full bg-[var(--surface-muted)] px-2.5 py-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">
                  Sponsored
                </span>
              </div>

              <div className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--surface-tint-1)] p-4 space-y-3">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[var(--fg)]">
                      {form.displayName || "Your Brand Name"}
                    </p>
                    <p className="truncate text-xs text-[var(--fg-muted)]">
                      {form.platform} · {form.countryCode || "US"}
                    </p>
                  </div>
                  <span className="text-base font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                    ${Math.max(1, Number(form.bidUsd) || 1)}
                  </span>
                </div>
                <p className="text-xs text-[var(--fg-muted)] line-clamp-2">
                  {form.title || "Your concise tagline will appear right here on the leaderboard."}
                </p>
                <div className="flex items-center justify-between text-[11px] text-[var(--fg-muted)] pt-1 border-t border-[var(--border)]">
                  <span>{selectedCategoryName}</span>
                  <span className="inline-flex items-center gap-1" style={{ color: "var(--accent)" }}>
                    visit <ExternalLink className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 text-xs text-[var(--fg-muted)]">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" />
                <span><strong className="text-[var(--fg)]">Human-Reviewed:</strong> Every listing is screened for safety before publishing.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Lock className="h-4 w-4 shrink-0 text-[#2563EB] mt-0.5" />
                <span><strong className="text-[var(--fg)]">No Passwords Ever:</strong> We only ask for your public URL and metadata.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <Globe2 className="h-4 w-4 shrink-0 text-violet-500 mt-0.5" />
                <span><strong className="text-[var(--fg)]">Global Gateways:</strong> Pay safely via Razorpay, Cashfree, PayPal, or Stripe.</span>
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
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-12 text-sm text-[var(--fg-muted)]">Loading form…</div>}>
      <PromoteFormContent />
    </Suspense>
  );
}
