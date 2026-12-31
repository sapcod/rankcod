"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Briefcase,
  Users,
  GitCompare,
  ShieldCheck,
  ShoppingBag,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  Sparkles,
  Globe2,
  BarChart3,
  CalendarDays,
  BadgeCheck,
  DollarSign,
  Zap,
  Search,
  X,
} from "lucide-react";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { PlatformIcon } from "@/components/creator-media";
import { useAuthModal } from "@/components/auth-modal";
import { useLocalAuth } from "@/lib/client-auth";
import { useEcosystemStore, type BrandCampaign } from "@/lib/ecosystem-store";
import { RelatedPagesStrip } from "@/components/related-pages-strip";
import { EcosystemPainPoints } from "@/components/ecosystem-pain-points";
import { BrandDetailModal } from "@/components/brand-detail-modal";
import { getEnabledSocialPlatformCount } from "@/services/destination-registry";

const SOCIAL_PLATFORM_COUNT = getEnabledSocialPlatformCount();

export default function BrandsLandingPage() {
  const { openAuthModal } = useAuthModal();
  const { user } = useLocalAuth();
  const { ecosystem, applyToBrandCampaign } = useEcosystemStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [approvalFilter, setApprovalFilter] = useState<"ALL" | "DIRECT_APPROVED" | "MANUAL">("ALL");
  const [sortBy, setSortBy] = useState<"DEFAULT" | "BUDGET_DESC" | "BUDGET_ASC">("DEFAULT");
  const [detailCampaign, setDetailCampaign] = useState<BrandCampaign | null>(null);
  const [selectedCampaign, setSelectedCampaign] = useState<BrandCampaign | null>(null);
  const [creatorHandle, setCreatorHandle] = useState("");
  const [creatorPlatform, setCreatorPlatform] = useState("YouTube");
  const [followersCount, setFollowersCount] = useState("");
  const [pitch, setPitch] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [applyToast, setApplyToast] = useState<string | null>(null);

  const visibleCampaigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = ecosystem.campaigns.filter((c) => {
      if (c.status === "CLOSED") return false;
      if (platformFilter !== "ALL" && c.platform.toLowerCase() !== platformFilter.toLowerCase()) {
        return false;
      }
      // Auto-hide campaigns whose budget is fully exhausted
      const spentCents = (ecosystem.brandDeals ?? [])
        .filter((d) => d.campaignId === c.id && d.status !== "REFUNDED")
        .reduce((s, d) => s + d.amountCents, 0);
      if (c.budgetCents - spentCents <= 0) return false;

      const isDirect = c.approvalMode === "DIRECT_APPROVED";
      if (approvalFilter === "DIRECT_APPROVED" && !isDirect) return false;
      if (approvalFilter === "MANUAL" && isDirect) return false;
      if (
        q &&
        !`${c.brandName} ${c.title} ${c.objective} ${c.platform} ${c.category}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
    if (sortBy === "BUDGET_DESC") return [...list].sort((a, b) => b.budgetCents - a.budgetCents);
    if (sortBy === "BUDGET_ASC") return [...list].sort((a, b) => a.budgetCents - b.budgetCents);
    return list;
  }, [ecosystem.campaigns, ecosystem.brandDeals, searchQuery, platformFilter, approvalFilter, sortBy]);

  function openApplyModal(campaign: BrandCampaign) {
    if (!user) {
      openAuthModal("login", "/brands");
      return;
    }
    setSelectedCampaign(campaign);
    setCreatorPlatform(campaign.platform || "YouTube");
    setPitch("");
  }

  function handleApplySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCampaign || !user) return;
    const created = applyToBrandCampaign(selectedCampaign.id, {
      creatorName: user.displayName,
      creatorEmail: user.email,
      creatorHandle: creatorHandle.trim() || `@${user.displayName.toLowerCase().replace(/\s+/g, "")}`,
      platform: creatorPlatform,
      followersCount: followersCount.trim() || undefined,
      pitch: pitch.trim() || "Interested in collaborating on this brand campaign.",
      portfolioUrl: portfolioUrl.trim() || undefined,
    });
    const isDirect = selectedCampaign.approvalMode === "DIRECT_APPROVED";
    setSelectedCampaign(null);
    setPitch("");
    setApplyToast(
      isDirect && created?.status === "APPROVED"
        ? `Directly Approved! You are now approved for "${selectedCampaign.title}".`
        : `Application sent to ${selectedCampaign.brandName} for review.`
    );
    setTimeout(() => setApplyToast(null), 5000);
  }

  function openBrandPanel() {
    if (!user) {
      openAuthModal("login", "/brand");
      return;
    }
    window.location.assign("/brand");
  }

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
            <Briefcase className="h-3.5 w-3.5" /> For Brands &amp; Businesses
          </span>
          <h1 className="text-[clamp(1.9rem,4vw,2.9rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            Launch Transparent Creator Campaigns
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[var(--fg-muted)] leading-relaxed">
            Discover verified creators across {SOCIAL_PLATFORM_COUNT} enabled social platforms and websites, compare Growth Scores side by side, launch CPC/banner ads, and manage deliverables from one unified Business Panel.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={openBrandPanel}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Open Business Panel <ArrowUpRight className="h-4 w-4" />
            </button>
            <Link
              href="/creators"
              className="inline-flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Discover Creators
            </Link>
          </div>
        </div>
      </section>

      {/* PROFESSIONAL ACTIVE BRAND CAMPAIGNS */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider mb-1.5"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Sparkles className="h-3 w-3" /> Live Opportunities
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--fg)]">
              Active Brand Campaigns ({visibleCampaigns.length})
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Verified creator briefs with clear budgets, deadlines, and transparent #sponsored disclosures.
            </p>
          </div>
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold hover:border-[var(--accent)] transition"
            style={{ color: "var(--accent)" }}
          >
            Browse Marketplace <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Advanced Filter Bar */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search brands, niche, title..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="ALL">All Platforms</option>
            <option value="YouTube">YouTube</option>
            <option value="Instagram">Instagram</option>
            <option value="TikTok">TikTok</option>
            <option value="X">X</option>
            <option value="LinkedIn">LinkedIn</option>
          </select>
          <select
            value={approvalFilter}
            onChange={(e) => setApprovalFilter(e.target.value as "ALL" | "DIRECT_APPROVED" | "MANUAL")}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="ALL">All Approval Types</option>
            <option value="DIRECT_APPROVED">Direct Approved (Instant)</option>
            <option value="MANUAL">Manual Review</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "DEFAULT" | "BUDGET_DESC" | "BUDGET_ASC")}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="DEFAULT">Sort: Featured</option>
            <option value="BUDGET_DESC">Budget: High to Low</option>
            <option value="BUDGET_ASC">Budget: Low to High</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleCampaigns.map((c, idx) => {
            const bannerImg =
              c.bannerImage ||
              (c.title.toLowerCase().includes("audio") || idx % 2 === 0
                ? "/campaigns/audio-upgrade.jpg"
                : "/campaigns/filmmaker-reels.jpg");
            const initials = c.brandName
              .split(/\s+/)
              .map((w) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();

            return (
              <article
                key={c.id}
                className="group overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] flex flex-col shadow-xs transition-all hover:-translate-y-0.5 hover:border-[var(--accent)]/60 hover:shadow-md"
              >
                {/* Bespoke 16:9 Campaign Banner Image (clean, uncropped, no text covering photo) */}
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--border)] bg-[#0B1221]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={bannerImg}
                    alt={c.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-3 flex-1 flex flex-col">
                  {/* Brand Row + Status */}
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black text-white shadow-xs"
                        style={{ backgroundColor: "var(--accent)" }}
                      >
                        {initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-[var(--fg)] flex items-center gap-1">
                          {c.brandName}
                          <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                        </p>
                        <p className="flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-muted)]">
                          <PlatformIcon platform={c.platform} sizePx={13} className="rounded-sm" />
                          <span>{c.platform} Campaign</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wide text-[#10B981]">
                        ● {c.status}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--fg-muted)] whitespace-nowrap">
                        <CalendarDays className="h-3 w-3 shrink-0" /> Due {c.deadlineLabel}
                      </span>
                    </div>
                  </div>

                  {/* Campaign Title (description & compliance tags shown in Details popup) */}
                  <h3 className="text-base font-extrabold text-[var(--fg)] leading-snug">
                    {c.title}
                  </h3>

                  {/* Bottom Aligned Footer: Remaining Budget + Budget Pill + Equal CTAs */}
                  <div className="mt-auto space-y-2.5 pt-1">
                    {/* Remaining Budget Horizontal Bar */}
                    {(() => {
                      const cur = (c as { currency?: string }).currency === "INR" ? "INR" : "USD";
                      const sym = cur === "INR" ? "₹" : "$";
                      const loc = cur === "INR" ? "en-IN" : "en-US";
                      const rawSpent = (ecosystem.brandDeals ?? [])
                        .filter((d) => d.campaignId === c.id && d.status !== "REFUNDED")
                        .reduce((s, d) => s + d.amountCents, 0);
                      const total = Math.max(1, c.budgetCents);
                      const remaining = Math.max(0, c.budgetCents - rawSpent);
                      const pctLeft = Math.round((remaining / total) * 100);
                      const barColor =
                        pctLeft > 40 ? "#10B981" : pctLeft > 15 ? "#F59E0B" : "#F43F5E";
                      return (
                        <div className="space-y-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5">
                          <div className="flex items-center justify-between gap-2 text-[10.5px]">
                            <span className="font-bold text-[var(--fg-muted)]">Remaining Budget</span>
                            <span className="font-extrabold tabular-nums text-[var(--fg)] whitespace-nowrap">
                              {sym}
                              {Math.round(remaining / 100).toLocaleString(loc)}{" "}
                              <span className="font-semibold text-[var(--fg-muted)]">({pctLeft}% left)</span>
                            </span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                            <div
                              className="h-full rounded-full transition-all duration-500"
                              style={{ width: `${pctLeft}%`, backgroundColor: barColor }}
                            />
                          </div>
                        </div>
                      );
                    })()}

                    <div className="space-y-2 border-t border-[var(--border)] pt-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[var(--fg-muted)]">
                          Total Budget
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-xs font-extrabold tabular-nums shrink-0"
                          style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                        >
                          {(c as { currency?: string }).currency === "INR" ? "₹" : "$"}
                          {Math.round(c.budgetCents / 100).toLocaleString(
                            (c as { currency?: string }).currency === "INR" ? "en-IN" : "en-US"
                          )}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailCampaign(c)}
                          className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer transition-colors"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => openApplyModal(c)}
                          className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-xl px-3 text-xs font-bold text-white hover:opacity-90 cursor-pointer whitespace-nowrap transition-opacity"
                          style={{
                            backgroundColor:
                              c.approvalMode === "DIRECT_APPROVED" ? "#059669" : "var(--accent)",
                          }}
                        >
                          {c.approvalMode === "DIRECT_APPROVED" ? (
                            <>
                            <Zap className="h-3 w-3" /> Instant Join
                          </>
                        ) : (
                          <>
                            Apply <ArrowUpRight className="h-3 w-3" />
                          </>
                        )}
                      </button>
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Launch Your Campaign Strip */}
        <div
          className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-3xl border border-[var(--border)] p-6 sm:p-7"
          style={{
            background:
              "linear-gradient(100deg, var(--accent-soft) 0%, var(--surface) 72%)",
          }}
        >
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-lg font-extrabold text-[var(--fg)]">
              Want to Launch Your Own Brand Campaign?
            </h3>
            <p className="text-xs text-[var(--fg-muted)] max-w-xl">
              Publish a verified brief in 60 seconds, shortlist creators across {SOCIAL_PLATFORM_COUNT}+ platforms, and manage deliverables from one dashboard.
            </p>
          </div>
          <button
            type="button"
            onClick={openBrandPanel}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-6 text-xs font-bold text-white shadow-xs hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Launch Campaign Now <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* Real-World Business / Brand Pain Points & Solutions */}
      <EcosystemPainPoints
        lockedSegment="BUSINESS"
        title="Solving the 4 Biggest Brand & Influencer Marketing Problems"
        subtitle="Based on 2025–2026 marketer surveys & Reddit feedback — stop paying for fake followers, vanity metrics & messy spreadsheets."
      />

      <RelatedPagesStrip currentHref="/brands" />

      <BrandDetailModal
        campaign={detailCampaign}
        onClose={() => setDetailCampaign(null)}
        onApply={openApplyModal}
        userEmail={user?.email}
      />

      {/* Toast */}
      {applyToast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{applyToast}</span>
        </div>
      )}

      {/* Creator Apply Modal */}
      {selectedCampaign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  {selectedCampaign.brandName} · {selectedCampaign.platform}
                </span>
                <h3 className="text-base font-extrabold text-[var(--fg)]">
                  {selectedCampaign.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCampaign(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selectedCampaign.approvalMode === "DIRECT_APPROVED" && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-2 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <Zap className="h-3.5 w-3.5 shrink-0" />
                Direct Approved Campaign — your application is approved immediately!
              </div>
            )}

            <form onSubmit={handleApplySubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  value={creatorHandle}
                  onChange={(e) => setCreatorHandle(e.target.value)}
                  placeholder="Your @handle"
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
                <input
                  value={followersCount}
                  onChange={(e) => setFollowersCount(e.target.value)}
                  placeholder="Followers (e.g. 25K)"
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
              </div>
              <input
                value={portfolioUrl}
                onChange={(e) => setPortfolioUrl(e.target.value)}
                placeholder="Portfolio / Channel URL (optional)"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <textarea
                value={pitch}
                onChange={(e) => setPitch(e.target.value)}
                required
                rows={3}
                placeholder="Why are you a great fit for this brand? Mention your audience & content idea..."
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedCampaign(null)}
                  className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl px-5 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                  style={{
                    backgroundColor:
                      selectedCampaign.approvalMode === "DIRECT_APPROVED"
                        ? "#059669"
                        : "var(--accent)",
                  }}
                >
                  {selectedCampaign.approvalMode === "DIRECT_APPROVED"
                    ? "Join Now (Direct Approved)"
                    : "Submit Application"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
