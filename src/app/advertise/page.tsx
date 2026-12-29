"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Megaphone,
  MousePointerClick,
  LayoutGrid,
  ShieldCheck,
  ArrowUpRight,
  Trophy,
  Sparkles,
  CheckCircle2,
  Eye,
  Ban,
  Search,
  BadgeCheck,
  Zap,
  X,
} from "lucide-react";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { useAuthModal } from "@/components/auth-modal";
import { useLocalAuth } from "@/lib/client-auth";
import {
  useEcosystemStore,
  formatCampaignMoney,
  type AdvertiserCampaign,
  type AdvertiserFormat,
} from "@/lib/ecosystem-store";
import { DEFAULT_CPC_PACKAGES, computeEffectiveCpcCents } from "@/services/cpc";
import { RelatedPagesStrip } from "@/components/related-pages-strip";
import { AdDetailModal } from "@/components/ad-detail-modal";

const FORMAT_LABELS: Record<AdvertiserFormat, string> = {
  DISPLAY_BANNER: "Display Banner",
  CPC_FEATURED: "Featured CPC",
  SPONSORED_LEADERBOARD: "Sponsored Arena",
  INLINE_FEED: "Inline Feed",
};

export default function AdvertiseLandingPage() {
  const { openAuthModal } = useAuthModal();
  const { user } = useLocalAuth();
  const { ecosystem, addAdCampaign } = useEcosystemStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [formatFilter, setFormatFilter] = useState<"ALL" | AdvertiserFormat>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "EXHAUSTED">("ALL");
  const [sortBy, setSortBy] = useState<"DEFAULT" | "IMPRESSIONS_DESC" | "CLICKS_DESC">("DEFAULT");

  // Interactive CPC Reach Simulator
  const [simBudgetUsd, setSimBudgetUsd] = useState(20);
  const [simCtrPct, setSimCtrPct] = useState(2.8);

  const [detailCampaign, setDetailCampaign] = useState<AdvertiserCampaign | null>(null);
  const [bookingOpen, setBookingOpen] = useState(false);
  const [bookTitle, setBookTitle] = useState("");
  const [bookCompany, setBookCompany] = useState("");
  const [bookFormat, setBookFormat] = useState<AdvertiserFormat>("CPC_FEATURED");
  const [bookPlacement, setBookPlacement] = useState("Creators Directory (Top Row)");
  const [bookTargetUrl, setBookTargetUrl] = useState("https://");
  const [bookPackageId, setBookPackageId] = useState(DEFAULT_CPC_PACKAGES[2].id);
  const [toast, setToast] = useState<string | null>(null);

  const adCampaigns = ecosystem.adCampaigns ?? [];

  const visibleCampaigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = adCampaigns.filter((c) => {
      if (formatFilter !== "ALL" && c.format !== formatFilter) return false;
      if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
      if (
        q &&
        !`${c.advertiserName} ${c.title} ${c.placement} ${FORMAT_LABELS[c.format]}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
    if (sortBy === "IMPRESSIONS_DESC") return [...list].sort((a, b) => b.impressions - a.impressions);
    if (sortBy === "CLICKS_DESC") return [...list].sort((a, b) => b.validClicks - a.validClicks);
    return list;
  }, [adCampaigns, searchQuery, formatFilter, statusFilter, sortBy]);

  const estClicks = Math.round(simBudgetUsd * (simBudgetUsd >= 50 ? 400 : simBudgetUsd >= 20 ? 300 : simBudgetUsd >= 10 ? 250 : 200));
  const estImpressions = Math.round(estClicks / Math.max(0.5, simCtrPct / 100));
  const estBotsShielded = Math.round(estClicks * 0.11);
  const estCpc = estClicks > 0 ? (simBudgetUsd / estClicks).toFixed(4) : "0.0050";

  function openAdvertiserPanel() {
    if (!user) {
      openAuthModal("login", "/brand?tab=ads");
      return;
    }
    window.location.assign("/brand?tab=ads");
  }

  function openBookingModal(preset?: Partial<{ title: string; format: AdvertiserFormat; placement: string; pkgId: string }>) {
    setBookTitle(preset?.title ?? "");
    setBookCompany(user?.displayName ?? "");
    setBookFormat(preset?.format ?? "CPC_FEATURED");
    setBookPlacement(preset?.placement ?? "Creators Directory (Top Row)");
    setBookPackageId(preset?.pkgId ?? DEFAULT_CPC_PACKAGES[2].id);
    setBookingOpen(true);
  }

  function handleBookSubmit(e: React.FormEvent) {
    e.preventDefault();
    const pkg = DEFAULT_CPC_PACKAGES.find((p) => p.id === bookPackageId) ?? DEFAULT_CPC_PACKAGES[0];
    addAdCampaign({
      advertiserName: bookCompany.trim() || "Advertiser Partner",
      title: bookTitle.trim() || `${pkg.name} — ${FORMAT_LABELS[bookFormat]}`,
      format: bookFormat,
      placement: bookPlacement,
      targetUrl: bookTargetUrl.trim().startsWith("http") ? bookTargetUrl.trim() : "https://degepe.com",
      bannerImage:
        bookFormat === "INLINE_FEED"
          ? "/campaigns/nike-air-run.jpg"
          : bookFormat === "DISPLAY_BANNER"
            ? "/campaigns/filmmaker-reels.jpg"
            : "/campaigns/audio-upgrade.jpg",
      currency: "USD",
      budgetCents: pkg.priceUsdCents,
      totalCredits: pkg.clickCredits,
      deadlineLabel: "Mar 30, 2027",
      status: "ACTIVE",
      notes: `Launched via /advertise using ${pkg.name} (${pkg.clickCredits.toLocaleString()} verified clicks).`,
    });
    setBookingOpen(false);
    setToast(`Ad slot booked! "${bookTitle.trim() || pkg.name}" is now active inside your Business Panel (/brand?tab=ads).`);
    setTimeout(() => setToast(null), 5000);
  }

  const totalImpressions = adCampaigns.reduce((s, c) => s + c.impressions, 0);
  const totalBotsBlocked = adCampaigns.reduce((s, c) => s + c.invalidClicksBlocked, 0);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 space-y-10">
      {/* Unified Centered Animated Hero */}
      <section className="relative w-full overflow-hidden py-10 sm:py-14 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={24} />
        <div className="relative z-10 space-y-4">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Megaphone className="h-3.5 w-3.5" /> Advertise on Degepe
          </span>
          <h1 className="text-[clamp(1.9rem,4vw,2.9rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            Reach Creators &amp; Audiences Transparently
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[var(--fg-muted)] leading-relaxed">
            Promote your creator profile, brand, or agency with CPC Featured placements, responsive display banners, and independent Sponsored Leaderboards — backed by real-time click-fraud protection.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={openAdvertiserPanel}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Open Business Ads Panel <ArrowUpRight className="h-4 w-4" />
            </button>
            <Link
              href="/promote"
              className="inline-flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Sponsor Leaderboard
            </Link>
          </div>
        </div>
      </section>

      {/* LIVE AD CAMPAIGNS & PLACEMENT SHOWCASE (Matches /brands & /agencies) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider mb-1.5"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Sparkles className="h-3 w-3" /> Live Inventory &amp; Benchmarks
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--fg)]">
              Active Sponsored Placements ({visibleCampaigns.length})
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              {totalImpressions.toLocaleString()} verified impressions · {totalBotsBlocked.toLocaleString()} bot clicks blocked automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openBookingModal()}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            <Zap className="h-3.5 w-3.5" /> Book Ad Slot
          </button>
        </div>

        {/* Advanced 4-column Filter Bar */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search advertiser, slot, title..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>
          <select
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value as "ALL" | AdvertiserFormat)}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="ALL">All Ad Formats</option>
            <option value="CPC_FEATURED">Featured CPC</option>
            <option value="DISPLAY_BANNER">Display Banner</option>
            <option value="INLINE_FEED">Inline Feed Slot</option>
            <option value="SPONSORED_LEADERBOARD">Sponsored Leaderboard</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "ALL" | "ACTIVE" | "EXHAUSTED")}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Now</option>
            <option value="EXHAUSTED">Completed / Exhausted</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "DEFAULT" | "IMPRESSIONS_DESC" | "CLICKS_DESC")}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="DEFAULT">Sort: Featured</option>
            <option value="IMPRESSIONS_DESC">Impressions: High to Low</option>
            <option value="CLICKS_DESC">Valid Clicks: High to Low</option>
          </select>
        </div>

        {/* Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleCampaigns.map((c, idx) => {
            const ctr = c.impressions > 0 ? ((c.validClicks / c.impressions) * 100).toFixed(2) : "0.00";
            const pctLeft = c.totalCredits > 0 ? Math.max(0, Math.round(((c.totalCredits - c.usedCredits) / c.totalCredits) * 100)) : 100;
            const barColor = pctLeft > 40 ? "#10B981" : pctLeft > 15 ? "#F59E0B" : "#F43F5E";
            const bannerImg =
              c.bannerImage ||
              (idx % 2 === 0 ? "/campaigns/audio-upgrade.jpg" : "/campaigns/filmmaker-reels.jpg");

            return (
              <article
                key={c.id}
                className="group overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] flex flex-col shadow-xs transition-all hover:-translate-y-0.5 hover:border-[var(--accent)]/60 hover:shadow-md"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--border)] bg-[#0B1221]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={bannerImg}
                    alt={c.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                <div className="p-4 space-y-3 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-xs font-extrabold text-[var(--fg)] flex items-center gap-1">
                      {c.advertiserName}
                      <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        c.status === "ACTIVE"
                          ? "bg-emerald-500/15 text-[#10B981]"
                          : "bg-slate-500/15 text-[var(--fg-muted)]"
                      }`}
                    >
                      ● {c.status}
                    </span>
                  </div>

                  <div>
                    <span className="inline-block rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold mb-1" style={{ color: "var(--accent)" }}>
                      {FORMAT_LABELS[c.format]}
                    </span>
                    <h3 className="text-sm font-extrabold text-[var(--fg)] leading-snug line-clamp-2">
                      {c.title}
                    </h3>
                  </div>

                  <div className="mt-auto space-y-2.5 pt-1">
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 space-y-1.5 text-[10.5px]">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[var(--fg-muted)]">Credits Left</span>
                        <span className="font-extrabold tabular-nums text-[var(--fg)]">{pctLeft}%</span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                        <div className="h-full rounded-full" style={{ width: `${pctLeft}%`, backgroundColor: barColor }} />
                      </div>
                      <div className="flex items-center justify-between pt-0.5 tabular-nums text-[10px]">
                        <span className="text-[var(--fg-muted)]">{c.impressions.toLocaleString()} imp</span>
                        <span className="font-bold text-emerald-600">{ctr}% CTR</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] border-t border-[var(--border)] pt-2.5">
                      <span className="font-bold text-[var(--fg-muted)]">Budget</span>
                      <span className="font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                        {formatCampaignMoney(c.budgetCents, c.currency)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailCampaign(c)}
                        className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openBookingModal({
                            title: `${FORMAT_LABELS[c.format]} Campaign`,
                            format: c.format,
                            placement: c.placement,
                          })
                        }
                        className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-xl px-3 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                        style={{ backgroundColor: "var(--accent)" }}
                      >
                        Book Slot <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* INTERACTIVE CPC REACH & ROI SIMULATOR + CLICK-FRAUD SHIELD */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <span
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider"
                style={{ color: "var(--accent)" }}
              >
                <MousePointerClick className="h-3 w-3" /> Reach &amp; CPC Simulator
              </span>
              <h2 className="mt-2 text-xl font-extrabold text-[var(--fg)]">
                Estimate Your Verified Click Volume
              </h2>
            </div>
            <span className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-sm font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
              ${simBudgetUsd} Budget
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[var(--fg-muted)]">Ad Budget ($5 – $200)</label>
              <input
                type="range"
                min={5}
                max={200}
                step={5}
                value={simBudgetUsd}
                onChange={(e) => setSimBudgetUsd(Number(e.target.value))}
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[var(--fg-muted)]">Expected CTR ({simCtrPct.toFixed(1)}%)</label>
              <input
                type="range"
                min={1}
                max={6}
                step={0.2}
                value={simCtrPct}
                onChange={(e) => setSimCtrPct(Number(e.target.value))}
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)]">Est. Impressions</p>
              <p className="text-lg font-extrabold tabular-nums text-[var(--fg)]">{estImpressions.toLocaleString()}</p>
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3">
              <p className="text-[10.5px] font-bold text-[#10B981]">Valid Clicks</p>
              <p className="text-lg font-extrabold tabular-nums text-[var(--fg)]">{estClicks.toLocaleString()}</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3">
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)]">Effective CPC</p>
              <p className="text-lg font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>${estCpc}</p>
            </div>
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-3">
              <p className="text-[10.5px] font-bold text-rose-600">Bots Shielded</p>
              <p className="text-lg font-extrabold tabular-nums text-[var(--fg)]">~{estBotsShielded.toLocaleString()}</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3.5 flex flex-col justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-[#10B981]">
              <ShieldCheck className="h-3 w-3" /> Click-Fraud Shield
            </span>
            <h2 className="mt-2 text-xl font-extrabold text-[var(--fg)]">Pay Only for Real Visitors</h2>
          </div>
          <ul className="space-y-2.5 text-xs text-[var(--fg)]">
            <li className="flex items-start gap-2"><CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981] mt-0.5" /> Signed impression tokens &amp; self-click exclusion</li>
            <li className="flex items-start gap-2"><Eye className="h-4 w-4 shrink-0 mt-0.5" style={{ color: "var(--accent)" }} /> Real-time impressions, valid clicks &amp; CTR tracking</li>
            <li className="flex items-start gap-2"><Ban className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" /> Bot bursts &amp; duplicate clicks auto-refunded</li>
          </ul>
          <button
            type="button"
            onClick={openAdvertiserPanel}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold text-white cursor-pointer hover:opacity-90"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Open Business Panel (Paid Ads) <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {/* EXACT BANNER PLACEMENTS & SIZES */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { ratio: "2 : 1", aspect: "aspect-[2/1]", title: "Featured Banner", size: "1200 × 600 px · Bottom Slot", accent: "var(--accent)", border: "border-[var(--accent)]/60 bg-[var(--accent-soft)]/50" },
          { ratio: "6 : 5", aspect: "aspect-[6/5] max-w-[110px]", title: "Right Sidebar", size: "600 × 500 px · Sticky Slot", accent: "#7C3AED", border: "border-violet-500/60 bg-violet-500/10" },
          { ratio: "4 : 1", aspect: "aspect-[4/1]", title: "Inline Feed", size: "1200 × 300 px · Every 10 Items", accent: "#10B981", border: "border-emerald-500/60 bg-emerald-500/10" },
        ].map((spec) => (
          <div key={spec.title} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center space-y-2.5 flex flex-col justify-between">
            <div className="flex items-center justify-center min-h-[96px]">
              <div className={`mx-auto ${spec.aspect} w-full rounded-xl border border-dashed ${spec.border} flex items-center justify-center text-xs font-extrabold`} style={{ color: spec.accent }}>
                {spec.ratio}
              </div>
            </div>
            <div>
              <p className="text-sm font-extrabold text-[var(--fg)]">{spec.title}</p>
              <p className="text-[11px] text-[var(--fg-muted)]">{spec.size}</p>
            </div>
          </div>
        ))}
      </section>

      {/* CPC PACKAGES */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-extrabold text-[var(--fg)]">Featured Creator CPC Packages</h2>
            <p className="text-xs text-[var(--fg-muted)]">Valid clicks only · Zero bot billing · Instant activation</p>
          </div>
          <Link href="/promote" className="text-xs font-bold hover:underline inline-flex items-center gap-1" style={{ color: "var(--accent)" }}>
            <Trophy className="h-3.5 w-3.5" /> Sponsor Leaderboard →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {DEFAULT_CPC_PACKAGES.map((pkg) => {
            const effCpc = (computeEffectiveCpcCents(pkg.priceUsdCents, pkg.clickCredits) / 100).toFixed(4);
            return (
              <div key={pkg.id} className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3 flex flex-col">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[var(--fg-muted)]">{pkg.name}</p>
                  {pkg.badge && (
                    <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                      {pkg.badge}
                    </span>
                  )}
                </div>
                <p className="text-3xl font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                  ${Math.round(pkg.priceUsdCents / 100)}
                </p>
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-emerald-600">{pkg.clickCredits.toLocaleString()} valid clicks</p>
                  <p className="text-[10.5px] font-semibold text-[var(--fg-muted)]">≈ ${effCpc} per verified click</p>
                </div>
                <p className="text-[11px] text-[var(--fg-muted)] flex-1">{pkg.description}</p>
                <button
                  type="button"
                  onClick={() => openBookingModal({ title: `${pkg.name} Campaign`, pkgId: pkg.id })}
                  className="mt-1 w-full rounded-xl py-2.5 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  Launch {pkg.name}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA Strip */}
      <div
        className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-3xl border border-[var(--border)] p-6 sm:p-7"
        style={{ background: "linear-gradient(100deg, var(--accent-soft) 0%, var(--surface) 72%)" }}
      >
        <div className="space-y-1 text-center sm:text-left">
          <h3 className="text-lg font-extrabold text-[var(--fg)]">
            Ready to Scale Your Reach with Zero Bot Waste?
          </h3>
          <p className="text-xs text-[var(--fg-muted)] max-w-xl">
            Manage display banners, CPC credit balances, real-time CTR analytics, and Click-Fraud Shield logs inside your unified Business Panel alongside creator campaigns.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdvertiserPanel}
          className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-6 text-xs font-bold text-white shadow-xs hover:opacity-90 cursor-pointer"
          style={{ backgroundColor: "var(--accent)" }}
        >
          Open Business Ads Panel <ArrowUpRight className="h-4 w-4" />
        </button>
      </div>

      <RelatedPagesStrip currentHref="/advertise" />

      <AdDetailModal
        campaign={detailCampaign}
        onClose={() => setDetailCampaign(null)}
        onLaunchSimilar={(camp) =>
          openBookingModal({ title: `Similar: ${camp.title}`, format: camp.format, placement: camp.placement })
        }
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Book Ad Slot Modal */}
      {bookingOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <form
            onSubmit={handleBookSubmit}
            className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-[var(--fg)]">Book Ad Placement</h3>
                <p className="text-xs text-[var(--fg-muted)]">Protected by signed tokens &amp; click-fraud filtering.</p>
              </div>
              <button
                type="button"
                onClick={() => setBookingOpen(false)}
                className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <input
                required
                value={bookCompany}
                onChange={(e) => setBookCompany(e.target.value)}
                placeholder="Brand / Advertiser name"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
              />
              <input
                required
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                placeholder="Campaign title"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={bookFormat}
                  onChange={(e) => setBookFormat(e.target.value as AdvertiserFormat)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-bold text-[var(--fg)]"
                >
                  <option value="CPC_FEATURED">Featured CPC</option>
                  <option value="DISPLAY_BANNER">Display Banner</option>
                  <option value="INLINE_FEED">Inline Feed</option>
                  <option value="SPONSORED_LEADERBOARD">Sponsored Arena</option>
                </select>
                <select
                  value={bookPackageId}
                  onChange={(e) => setBookPackageId(e.target.value)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 font-bold text-[var(--fg)]"
                >
                  {DEFAULT_CPC_PACKAGES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (${Math.round(p.priceUsdCents / 100)})
                    </option>
                  ))}
                </select>
              </div>
              <input
                value={bookPlacement}
                onChange={(e) => setBookPlacement(e.target.value)}
                placeholder="Placement slot"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
              />
              <input
                required
                value={bookTargetUrl}
                onChange={(e) => setBookTargetUrl(e.target.value)}
                placeholder="Destination URL (https://...)"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-[var(--fg)]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBookingOpen(false)}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl px-5 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Launch Ad Now
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
