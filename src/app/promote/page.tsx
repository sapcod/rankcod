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
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { getEnabledAdapters, getEnabledPlatformCount, detectAndValidateDestination } from "@/services/destination-registry";
import { CreatorAvatar, PlatformIcon } from "@/components/creator-media";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { VisualInfoGuide, PANEL_GUIDE_CONFIGS } from "@/components/visual-info-guide";
import { validateExternalLinkSafety } from "@/services/trust-safety";
import { findDuplicateListingByUrl } from "@/services/ownership";
import { useDemoStore } from "@/lib/demo-store";

const ALL_PLATFORMS = getEnabledAdapters().map((a) => ({ name: a.name, group: a.categoryGroup }));
const ENABLED_PLATFORM_COUNT = getEnabledPlatformCount();

function PromoteFormContent() {
  const searchParams = useSearchParams();
  const initialUrl = searchParams.get("url") ?? "";
  const initialCategory = searchParams.get("category") ?? INITIAL_CATEGORIES[0].slug;
  const initialBid = searchParams.get("bid") ?? "1";
  const initialArena = searchParams.get("arena") ?? "half-yearly";
  const initialPlan = initialArena === "yearly" ? "YEARLY" : "HALF_YEARLY";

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
    arena: initialArena === "all-time" ? "yearly" : initialArena,
    plan: initialPlan as "HALF_YEARLY" | "YEARLY",
    bidUsd: initialArena === "yearly" || initialArena === "all-time" ? String(Math.max(2, Number(initialBid) || 2)) : initialBid,
    countryCode: "IN",
    privateContactEmail: "",
    ownershipConfirmed: false,
  });

  const selectedCategoryName =
    INITIAL_CATEGORIES.find((c) => c.slug === form.category)?.name ?? "Social Media";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const detected = detectAndValidateDestination(form.publicUrl, form.platform);
    if (!detected.ok) {
      setUrlError(detected.message);
      if (detected.suggestedPlatform) {
        setForm((prev) => ({ ...prev, platform: detected.suggestedPlatform! }));
      }
      return;
    }
    const safety = validateExternalLinkSafety(detected.canonicalUrl ?? form.publicUrl);
    if (!safety.safe) {
      setUrlError(safety.reason ?? "Enter a valid safe public URL starting with https://");
      return;
    }
    const dup = findDuplicateListingByUrl(state.listings, detected.canonicalUrl ?? form.publicUrl);
    if (dup) {
      setUrlError(`This profile URL is already claimed by "${dup.displayName}". Use /report-abuse if you own it.`);
      return;
    }
    setUrlError(null);
    setSubmitted(true);
  }

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 space-y-8">
      {/* Centered Transparent Hero with Animated Social Icons */}
      <section className="relative w-full overflow-hidden py-10 sm:py-12 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={24} />
        <div className="relative z-10 space-y-4">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold uppercase tracking-wider"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Sparkles className="h-3.5 w-3.5" /> Promote Your Profile
          </span>
          <h1 className="text-[clamp(1.9rem,4vw,2.9rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            Get Discovered Worldwide
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[var(--fg-muted)] leading-relaxed">
            List your social media profile, public channel, or website across {ENABLED_PLATFORM_COUNT} enabled adapters. Choose{" "}
            <strong className="text-[var(--fg)]">6 Months Sponsored ($1.00 min)</strong> or{" "}
            <strong className="text-[var(--fg)]">1 Year Sponsored Layout ($2.00 min)</strong>. Active sponsored channels are excluded from People&apos;s Choice — Free and automatically shift to Free once expired. Maximum #1 hold per cycle is 1 day (24h).
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <a
              href="#promote-form"
              className="inline-flex h-11 items-center rounded-xl px-5 text-sm font-bold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Submit Your Profile
            </a>
            <Link
              href="/checkout"
              className="inline-flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Already Listed? Checkout →
            </Link>
          </div>
        </div>
      </section>

      <VisualInfoGuide config={PANEL_GUIDE_CONFIGS.promote} />

      {/* 3-Step How It Works Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            step: "Step 1",
            title: "Submit & Verify Ownership",
            desc: "Paste your public URL (no password ever needed). Verify ownership safely with a CR-XXXXX bio code.",
          },
          {
            step: "Step 2",
            title: "Choose Arena & Sponsorship Term",
            desc: "Pick Daily, Weekly, Monthly, Half-Yearly (6 mo · $1+), or Yearly (1 yr · $2+). Each arena has an independent balance; max #1 hold is 1 day (24h).",
          },
          {
            step: "Step 3",
            title: "Confirm, Stay Listed & Auto-Shift",
            desc: "Pay via Razorpay, Cashfree, Stripe, or PayPal. Active sponsored channels stay excluded from People's Choice — Free and automatically move to Free after expiry.",
          },
        ].map((item) => (
          <div key={item.step} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
              {item.step}
            </span>
            <h2 className="text-base font-bold text-[var(--fg)]">{item.title}</h2>
            <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </section>

      <div id="promote-form" />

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
              href={`/checkout?arena=${form.arena}&plan=${form.plan}&bid=${form.bidUsd}`}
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
                      onChange={(e) => {
                        const nextArena = e.target.value;
                        const nextPlan = nextArena === "yearly" ? "YEARLY" : "HALF_YEARLY";
                        const minBid = nextPlan === "YEARLY" ? 2 : 1;
                        setForm({
                          ...form,
                          arena: nextArena,
                          plan: nextPlan,
                          bidUsd: String(Math.max(minBid, Number(form.bidUsd) || minBid)),
                        });
                      }}
                      className="h-11 w-full appearance-none rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-3.5 pr-9 text-sm font-medium text-[var(--fg)] cursor-pointer"
                    >
                      <option value="half-yearly">Half-Yearly (6 Months · $1+ min)</option>
                      <option value="yearly">Yearly (1 Year · $2+ min)</option>
                      <option value="monthly">Monthly (UTC · 6 mo listing)</option>
                      <option value="weekly">Weekly (Mon–Sun UTC · 6 mo listing)</option>
                      <option value="daily">Daily (Max 1 Day #1 · 00:00 UTC)</option>
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fg-muted)]" />
                  </div>
                </div>
                <div>
                  <label htmlFor="promote-bid" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)] mb-1.5">
                    Initial Bid (USD · Min ${form.plan === "YEARLY" ? "2" : "1"})
                  </label>
                  <input
                    id="promote-bid"
                    name="bidUsd"
                    type="number"
                    min={form.plan === "YEARLY" ? 2 : 1}
                    step={1}
                    value={form.bidUsd}
                    onChange={(e) => setForm({ ...form, bidUsd: e.target.value })}
                    className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 text-sm font-bold tabular-nums text-[var(--fg)]"
                  />
                </div>
              </div>

              {/* Sponsorship Plan Disclosure Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {[
                  {
                    tier: "HALF_YEARLY" as const,
                    title: "6 Months Sponsored",
                    price: "$1.00 min",
                    desc: "Minimum 6-month (180-day) sponsored listing. Excluded from Free People's Choice while active; auto-shifts to Free after 6 months.",
                  },
                  {
                    tier: "YEARLY" as const,
                    title: "1 Year Sponsored Layout",
                    price: "$2.00 min",
                    desc: "Full 12-month (365-day) sponsored layout visibility. Excluded from Free People's Choice while active; auto-shifts to Free after 1 year.",
                  },
                ].map((plan) => {
                  const active = form.plan === plan.tier;
                  return (
                    <button
                      key={plan.tier}
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          plan: plan.tier,
                          arena: plan.tier === "YEARLY" ? "yearly" : form.arena === "yearly" ? "half-yearly" : form.arena,
                          bidUsd: String(Math.max(plan.tier === "YEARLY" ? 2 : 1, Number(form.bidUsd) || 1)),
                        })
                      }
                      className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]/55"
                          : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]/40"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-extrabold text-[var(--fg)]">{plan.title}</span>
                        <span className="rounded-md px-2 py-0.5 text-[10px] font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>
                          {plan.price}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-[var(--fg-muted)] leading-snug">{plan.desc}</p>
                    </button>
                  );
                })}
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
                <p className="flex items-center gap-2"><Trophy className="h-3.5 w-3.5 text-amber-500" /> 5 independent arenas (Daily to Yearly)</p>
                <p className="flex items-center gap-2"><ThumbsUp className="h-3.5 w-3.5 text-[#10B981]" /> Auto-shifts to Free when term expires</p>
                <p className="flex items-center gap-2"><ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" /> Max #1 hold: 1 day (24h, outbiddable)</p>
                <p className="flex items-center gap-2"><Lock className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} /> Never requires social passwords</p>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* 5 Independent Arenas Explained */}
      <section className="space-y-4 pt-2">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold text-[var(--fg)]">Five Independent Competition Arenas</h2>
            <p className="text-xs text-[var(--fg-muted)]">
              A bid in one arena never copies or transfers to another. Maximum #1 hold is 1 day per cycle (outbiddable anytime).
            </p>
          </div>
          <Link href="/rules" className="text-xs font-bold hover:underline" style={{ color: "var(--accent)" }}>
            Read Full Rules →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {[
            { name: "Daily", reset: "Max 1 Day (UTC)", desc: "Fast 24-hour spotlight ideal for launches, drops, and new videos." },
            { name: "Weekly", reset: "Mon–Sun UTC", desc: "7-day sustained visibility across creator feeds and category lists." },
            { name: "Monthly", reset: "1st–Last UTC", desc: "Month-long presence for established creators and active brands." },
            { name: "Half-Yearly", reset: "6 Mo · $1+ min", desc: "Standard 180-day sponsored listing. Shifts to Free automatically at expiry." },
            { name: "Yearly", reset: "1 Yr · $2+ min", desc: "Full 365-day sponsored layout. Shifts to Free automatically at expiry." },
          ].map((a) => (
            <div key={a.name} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1.5">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[var(--fg)]">{a.name}</h3>
                <span className="rounded-full bg-[var(--surface-muted)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">{a.reset}</span>
              </div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{a.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Transparency & Quick FAQ */}
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4">
        <h2 className="text-lg font-extrabold text-[var(--fg)]">Transparency &amp; Key Rules</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[var(--fg-muted)]">
          <div className="space-y-1">
            <p className="font-bold text-[var(--fg)]">Incremental Bidding Only</p>
            <p>Already ranked at $40? To reach $50 you only pay the $10 difference — never the full $50 again.</p>
          </div>
          <div className="space-y-1">
            <p className="font-bold text-[var(--fg)]">Zero Impact on Free Voting</p>
            <p>Paid bids never influence People&apos;s Choice votes, Creator Battles, Growth Scores, or Organic Discovery.</p>
          </div>
          <div className="space-y-1">
            <p className="font-bold text-[var(--fg)]">No Passwords or Fake Metrics</p>
            <p>We never ask for social logins/passwords and never sell followers, likes, views, or guaranteed earnings.</p>
          </div>
        </div>
      </section>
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
