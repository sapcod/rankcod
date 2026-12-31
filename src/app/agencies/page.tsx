"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Building2,
  UserCheck,
  BarChart3,
  DollarSign,
  ShieldCheck,
  ArrowUpRight,
  CheckCircle2,
  Sparkles,
  FileBadge2,
  BadgeCheck,
  Search,
  Star,
  Users,
  Clock,
  Zap,
  X,
  MapPin,
} from "lucide-react";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { PlatformIcon } from "@/components/creator-media";
import { useAuthModal } from "@/components/auth-modal";
import { useLocalAuth } from "@/lib/client-auth";
import {
  useEcosystemStore,
  formatCampaignMoney,
  type AgencyProfile,
  type BrandCurrency,
} from "@/lib/ecosystem-store";
import { RelatedPagesStrip } from "@/components/related-pages-strip";
import { EcosystemPainPoints } from "@/components/ecosystem-pain-points";
import { AgencyDetailModal } from "@/components/agency-detail-modal";
import { AGENCY_PROBLEM_SOLUTIONS } from "@/components/agency-panel-modules";

export default function AgenciesLandingPage() {
  const { openAuthModal } = useAuthModal();
  const { user } = useLocalAuth();
  const { ecosystem, submitAgencyInquiry } = useEcosystemStore();

  const [agencyCut, setAgencyCut] = useState(15);
  const [searchQuery, setSearchQuery] = useState("");
  const [platformFilter, setPlatformFilter] = useState("ALL");
  const [approvalFilter, setApprovalFilter] = useState<"ALL" | "DIRECT_PARTNER" | "MANUAL">("ALL");
  const [sortBy, setSortBy] = useState<"DEFAULT" | "ROSTER_DESC" | "RETAINER_ASC" | "RATING_DESC">("DEFAULT");

  const [detailAgency, setDetailAgency] = useState<AgencyProfile | null>(null);
  const [inquiryAgency, setInquiryAgency] = useState<AgencyProfile | null>(null);

  // Inquiry form state
  const [senderType, setSenderType] = useState<"BRAND" | "CREATOR">("BRAND");
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [companyOrHandle, setCompanyOrHandle] = useState("");
  const [inquiryPlatform, setInquiryPlatform] = useState("YouTube");
  const [inquiryCurrency, setInquiryCurrency] = useState<BrandCurrency>("USD");
  const [inquiryBudget, setInquiryBudget] = useState(2500);
  const [inquiryMessage, setInquiryMessage] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const sampleDeal = 2000;
  const agencyEarnings = Math.round((sampleDeal * agencyCut) / 100);
  const creatorEarnings = sampleDeal - agencyEarnings;

  const agencyProfiles = ecosystem.agencyProfiles ?? [];

  const visibleAgencies = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = agencyProfiles.filter((a) => {
      if (a.status === "PAUSED") return false;
      if (platformFilter !== "ALL" && a.primaryPlatform.toLowerCase() !== platformFilter.toLowerCase()) {
        return false;
      }
      if (approvalFilter !== "ALL" && a.approvalMode !== approvalFilter) {
        return false;
      }
      if (
        q &&
        !`${a.name} ${a.tagline} ${a.description} ${a.location} ${a.specialties.join(" ")} ${a.primaryPlatform}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
    if (sortBy === "ROSTER_DESC") return [...list].sort((a, b) => b.rosterSize - a.rosterSize);
    if (sortBy === "RETAINER_ASC") return [...list].sort((a, b) => a.startingRetainerCents - b.startingRetainerCents);
    if (sortBy === "RATING_DESC") return [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [agencyProfiles, searchQuery, platformFilter, approvalFilter, sortBy]);

  function openAgencyPanel() {
    if (!user) {
      openAuthModal("login", "/agency");
      return;
    }
    window.location.assign("/agency");
  }

  function openInquiryModal(agency: AgencyProfile) {
    setInquiryAgency(agency);
    setInquiryPlatform(agency.primaryPlatform || "YouTube");
    setInquiryCurrency(agency.currency || "USD");
    setSenderName(user?.displayName ?? "");
    setSenderEmail(user?.email ?? "");
    setInquiryMessage("");
  }

  function handleInquirySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!inquiryAgency) return;
    submitAgencyInquiry({
      agencyId: inquiryAgency.id,
      agencyName: inquiryAgency.name,
      senderName: senderName.trim() || user?.displayName || "Guest Partner",
      senderEmail: senderEmail.trim() || user?.email || "partner@example.com",
      senderType,
      companyOrHandle: companyOrHandle.trim() || undefined,
      platform: inquiryPlatform,
      currency: inquiryCurrency,
      budgetCents: Math.max(100, inquiryBudget) * 100,
      message: inquiryMessage.trim() || "Interested in collaborating with your creator roster.",
    });
    setToast(`Inquiry sent to ${inquiryAgency.name}! They will respond in ${inquiryAgency.responseSla}.`);
    setInquiryAgency(null);
    setInquiryMessage("");
    setTimeout(() => setToast(null), 5000);
  }

  const totalRosterCount = agencyProfiles.reduce((s, a) => s + a.rosterSize, 0);
  const totalCampaignsDone = agencyProfiles.reduce((s, a) => s + a.completedCampaigns, 0);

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
            <Building2 className="h-3.5 w-3.5" /> For Talent &amp; Marketing Agencies
          </span>
          <h1 className="text-[clamp(1.9rem,4vw,2.9rem)] font-extrabold tracking-tight text-[var(--fg)] leading-tight">
            Manage Every Creator Roster in One Hub
          </h1>
          <p className="mx-auto max-w-2xl text-sm text-[var(--fg-muted)] leading-relaxed">
            Discover verified talent agencies, invite creators with explicit consent controls, coordinate client brand campaigns, and track transparent commission splits inside the Agency Control Center.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={openAgencyPanel}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm font-bold text-white hover:opacity-90 cursor-pointer"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Open Agency Panel <ArrowUpRight className="h-4 w-4" />
            </button>
            <Link
              href="/compare"
              className="inline-flex h-11 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Compare Roster
            </Link>
          </div>
        </div>
      </section>

      {/* Live Agencies Showcase (Matches /brands layout) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider mb-1.5"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Sparkles className="h-3 w-3" /> Verified Partners
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--fg)]">
              Active Talent Agencies ({visibleAgencies.length})
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              {totalRosterCount}+ represented creators · {totalCampaignsDone}+ completed brand campaigns with transparent splits.
            </p>
          </div>
          <Link
            href="/brands"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold hover:border-[var(--accent)] transition"
            style={{ color: "var(--accent)" }}
          >
            Browse Brand Briefs <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Advanced 4-column Filter Bar */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search agency, niche, city..."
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
            onChange={(e) => setApprovalFilter(e.target.value as "ALL" | "DIRECT_PARTNER" | "MANUAL")}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="ALL">All Onboarding Modes</option>
            <option value="DIRECT_PARTNER">Fast-Track Partner</option>
            <option value="MANUAL">Curated Review</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as "DEFAULT" | "ROSTER_DESC" | "RETAINER_ASC" | "RATING_DESC")
            }
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="DEFAULT">Sort: Featured</option>
            <option value="ROSTER_DESC">Roster Size: High to Low</option>
            <option value="RETAINER_ASC">Starting Retainer: Low to High</option>
            <option value="RATING_DESC">Rating: Highest First</option>
          </select>
        </div>

        {/* Agency Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleAgencies.map((a, idx) => {
            const bannerImg =
              a.bannerImage ||
              (idx % 2 === 0 ? "/campaigns/audio-upgrade.jpg" : "/campaigns/filmmaker-reels.jpg");
            const initials = a.name
              .split(/\s+/)
              .map((w) => w[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();

            return (
              <article
                key={a.id}
                className="group overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] flex flex-col shadow-xs transition-all hover:-translate-y-0.5 hover:border-[var(--accent)]/60 hover:shadow-md"
              >
                {/* Clean 16:9 Banner */}
                <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--border)] bg-[#0B1221]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={bannerImg}
                    alt={a.name}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-3 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      {a.logoUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={a.logoUrl}
                          alt={a.name}
                          className="h-9 w-9 shrink-0 rounded-xl border border-[var(--border)] object-cover"
                        />
                      ) : (
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-black text-white shadow-xs"
                          style={{ backgroundColor: "var(--accent)" }}
                        >
                          {initials}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-extrabold text-[var(--fg)] flex items-center gap-1">
                          {a.name}
                          {a.verified && <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#10B981]" />}
                        </p>
                        <p className="flex items-center gap-1 text-[10.5px] font-semibold text-[var(--fg-muted)]">
                          <PlatformIcon platform={a.primaryPlatform} sizePx={12} className="rounded-sm" />
                          <span>{a.primaryPlatform}</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-0.5 shrink-0">
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                        <Star className="h-2.5 w-2.5 fill-current" /> {a.rating.toFixed(1)}
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[var(--fg-muted)]">
                        <Clock className="h-2.5 w-2.5" /> {a.responseSla}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs font-bold text-[var(--fg)] leading-snug line-clamp-2">
                    {a.tagline}
                  </p>

                  <div className="flex items-center gap-1 text-[10.5px] text-[var(--fg-muted)] truncate">
                    <MapPin className="h-3 w-3 shrink-0" /> {a.location}
                  </div>

                  {/* Specialty Pills */}
                  <div className="flex flex-wrap gap-1">
                    {a.specialties.slice(0, 2).map((spec) => (
                      <span
                        key={spec}
                        className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]"
                      >
                        {spec}
                      </span>
                    ))}
                  </div>

                  {/* Bottom Footer */}
                  <div className="mt-auto space-y-2.5 pt-1">
                    <div className="grid grid-cols-2 gap-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[10.5px]">
                      <div>
                        <p className="font-bold text-[var(--fg-muted)] flex items-center gap-1">
                          <Users className="h-3 w-3" /> Roster
                        </p>
                        <p className="font-extrabold tabular-nums text-[var(--fg)]">
                          {a.rosterSize}+ Creators
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-[var(--fg-muted)]">Avg Split</p>
                        <p className="font-extrabold tabular-nums" style={{ color: "var(--accent)" }}>
                          {a.avgCommissionPct}% Fee
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-[var(--border)] pt-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[var(--fg-muted)]">
                          From Retainer
                        </span>
                        <span
                          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-xs font-extrabold tabular-nums shrink-0"
                          style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                        >
                          {formatCampaignMoney(a.startingRetainerCents, a.currency)}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setDetailAgency(a)}
                          className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer transition-colors"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => openInquiryModal(a)}
                          className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-xl px-3 text-xs font-bold text-white hover:opacity-90 cursor-pointer whitespace-nowrap transition-opacity"
                          style={{
                            backgroundColor:
                              a.approvalMode === "DIRECT_PARTNER" ? "#059669" : "var(--accent)",
                          }}
                        >
                          {a.approvalMode === "DIRECT_PARTNER" ? (
                            <>
                              <Zap className="h-3 w-3" /> Inquire
                            </>
                          ) : (
                            <>
                              Pitch <ArrowUpRight className="h-3 w-3" />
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

        {/* Empty filter state */}
        {visibleAgencies.length === 0 && (
          <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-10 text-center space-y-2">
            <p className="text-sm font-extrabold text-[var(--fg)]">No agencies match your filters</p>
            <p className="text-xs text-[var(--fg-muted)]">Try clearing your search or choosing another platform.</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setPlatformFilter("ALL");
                setApprovalFilter("ALL");
              }}
              className="mt-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer hover:border-[var(--accent)]"
            >
              Reset Filters
            </button>
          </div>
        )}

        {/* Register / Open Agency CTA Strip */}
        <div
          className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-3xl border border-[var(--border)] p-6 sm:p-7"
          style={{
            background: "linear-gradient(100deg, var(--accent-soft) 0%, var(--surface) 72%)",
          }}
        >
          <div className="space-y-1 text-center sm:text-left">
            <h3 className="text-lg font-extrabold text-[var(--fg)]">
              Run a Talent or Marketing Agency?
            </h3>
            <p className="text-xs text-[var(--fg-muted)] max-w-xl">
              Launch your verified Agency Profile, manage consent-first creator rosters, handle brand inquiries, and automate transparent commission splits from one workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={openAgencyPanel}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-xl px-6 text-xs font-bold text-white shadow-xs hover:opacity-90 cursor-pointer"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Open Agency Panel <ArrowUpRight className="h-4 w-4" />
          </button>
        </div>
      </section>

      {/* UNIQUE BENTO VISUAL: Interactive Commission Split Simulator + Consent Flow */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-fuchsia-500/15 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-fuchsia-600 dark:text-fuchsia-300">
                <DollarSign className="h-3 w-3" /> Transparent Split Simulator
              </span>
              <h2 className="mt-2 text-xl font-extrabold text-[var(--fg)]">
                Preview Agency vs Creator Share
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Example based on a <strong className="text-[var(--fg)]">$2,000</strong> brand campaign deal.
              </p>
            </div>
            <span
              className="rounded-xl bg-[var(--bg)] border border-[var(--border)] px-3 py-1.5 text-sm font-extrabold tabular-nums"
              style={{ color: "var(--accent)" }}
            >
              {agencyCut}% Fee
            </span>
          </div>

          <input
            type="range"
            min={5}
            max={35}
            value={agencyCut}
            onChange={(e) => setAgencyCut(Number(e.target.value))}
            aria-label="Agency commission percentage"
            className="w-full accent-[var(--accent)] cursor-pointer"
          />

          <div className="space-y-2">
            <div className="flex h-4 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
              <div className="h-full bg-[#10B981] transition-all" style={{ width: `${100 - agencyCut}%` }} />
              <div className="h-full transition-all" style={{ width: `${agencyCut}%`, backgroundColor: "var(--accent)" }} />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
                <p className="text-[10.5px] font-bold text-[#10B981]">Creator Share ({100 - agencyCut}%)</p>
                <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">${creatorEarnings.toLocaleString()}</p>
              </div>
              <div className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/35 p-3.5">
                <p className="text-[10.5px] font-bold" style={{ color: "var(--accent)" }}>Agency Share ({agencyCut}%)</p>
                <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">${agencyEarnings.toLocaleString()}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-5 flex flex-col justify-between">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--accent-soft)] px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider"
              style={{ color: "var(--accent)" }}
            >
              <Sparkles className="h-3 w-3" /> Consent-First Onboarding
            </span>
            <h2 className="mt-2 text-xl font-extrabold text-[var(--fg)]">
              Zero Unauthorized Account Takeovers
            </h2>
            <p className="text-xs text-[var(--fg-muted)]">
              Every creator stays pending until they explicitly authorize your agency.
            </p>
          </div>

          <svg viewBox="0 0 460 130" className="w-full rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3" aria-label="Consent-First Roster Flow">
            <line x1="60" y1="54" x2="400" y2="54" stroke="var(--border)" strokeWidth="3.5" strokeDasharray="5 5" />
            {[
              { x: 60, n: "1", title: "Invite", sub: "By handle", color: "#1818F5" },
              { x: 175, n: "2", title: "Pending", sub: "Safe hold", color: "#D97706" },
              { x: 290, n: "3", title: "Opt-In", sub: "Creator OK", color: "#7C3AED" },
              { x: 400, n: "4", title: "Active", sub: "Pitch deals", color: "#10B981" },
            ].map((s) => (
              <g key={s.n}>
                <circle cx={s.x} cy="54" r="22" fill={s.color} />
                <text x={s.x} y="59" textAnchor="middle" fontSize="12" fontWeight="900" fill="#FFFFFF">{s.n}</text>
                <text x={s.x} y="96" textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor">{s.title}</text>
                <text x={s.x} y="112" textAnchor="middle" fontSize="9" fill="#64748B">{s.sub}</text>
              </g>
            ))}
          </svg>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--fg-muted)]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg)]">
              <FileBadge2 className="h-4 w-4" style={{ color: "var(--accent)" }} />
              {ecosystem.agencyRoster.length} active roster slots ready
            </span>
            <Link href="/media-kit/novapulse-ai" className="font-bold hover:underline" style={{ color: "var(--accent)" }}>
              Preview Media Kit →
            </Link>
          </div>
        </div>
      </section>

      {/* Feature Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { icon: UserCheck, title: "Consent-First Rosters", desc: "Agencies never take control of creator accounts without explicit approval." },
          { icon: BarChart3, title: "Consolidated Metrics", desc: "Track Growth Scores, votes, and battle performance across your roster." },
          { icon: DollarSign, title: "Clear Commission Splits", desc: "Configure per-creator agency & creator revenue shares transparently." },
          { icon: ShieldCheck, title: "Brand-Ready Media Kits", desc: "Share clean, printable media kits directly with brand decision makers." },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-[var(--fg)]">{item.title}</h2>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </section>

      {/* 5 Big Agency Problems → Unique Degepe Solutions */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider mb-1.5"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Sparkles className="h-3 w-3" /> Built for Enterprise Scale
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--fg)]">
              Real Agency Problems. Unique Degepe Solutions.
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Why growing talent &amp; creator marketing agencies migrate from spreadsheets to Degepe Agency OS.
            </p>
          </div>
          <button
            type="button"
            onClick={openAgencyPanel}
            className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold cursor-pointer hover:border-[var(--accent)]"
            style={{ color: "var(--accent)" }}
          >
            Launch Agency OS <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {AGENCY_PROBLEM_SOLUTIONS.map((item) => (
            <div
              key={item.id}
              className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2.5 flex flex-col"
            >
              <span
                className="self-start rounded-full px-2.5 py-0.5 text-[10px] font-extrabold text-white"
                style={{ backgroundColor: item.accent }}
              >
                {item.tag}
              </span>
              <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                Problem: {item.problemTitle}
              </p>
              <h3 className="text-sm font-extrabold text-[var(--fg)]">{item.solutionTitle}</h3>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed flex-1">{item.solutionDetail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Real-World Agency Pain Points & Solutions */}
      <EcosystemPainPoints
        lockedSegment="AGENCY"
        title="Real Agency & Talent Management Problems — Solved"
        subtitle="Eliminate payout black boxes, 90-day delays, scope creep contracts & manual Google Sheet reporting."
      />

      <RelatedPagesStrip currentHref="/agencies" />

      <AgencyDetailModal
        agency={detailAgency}
        onClose={() => setDetailAgency(null)}
        onInquire={openInquiryModal}
      />

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Agency Inquiry / Pitch Modal */}
      {inquiryAgency && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  {inquiryAgency.primaryPlatform} · {inquiryAgency.responseSla} Reply
                </span>
                <h3 className="text-base font-extrabold text-[var(--fg)]">
                  Contact {inquiryAgency.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInquiryAgency(null)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
              {(["BRAND", "CREATOR"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSenderType(type)}
                  className={`rounded-lg py-1.5 text-[11px] font-extrabold cursor-pointer transition-colors ${
                    senderType === type
                      ? "bg-[var(--accent)] text-white"
                      : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                  }`}
                >
                  {type === "BRAND" ? "I'm a Brand Hiring" : "I'm a Creator Joining"}
                </button>
              ))}
            </div>

            <form onSubmit={handleInquirySubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  required
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Your full name"
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
                <input
                  required
                  type="email"
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="Work email"
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  value={companyOrHandle}
                  onChange={(e) => setCompanyOrHandle(e.target.value)}
                  placeholder={senderType === "BRAND" ? "Company / Brand" : "Your @handle"}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
                <select
                  value={inquiryPlatform}
                  onChange={(e) => setInquiryPlatform(e.target.value)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
                >
                  <option>YouTube</option>
                  <option>Instagram</option>
                  <option>TikTok</option>
                  <option>X</option>
                  <option>LinkedIn</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <select
                  value={inquiryCurrency}
                  onChange={(e) => setInquiryCurrency(e.target.value as BrandCurrency)}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-bold text-[var(--fg)]"
                >
                  <option value="USD">$ USD</option>
                  <option value="INR">₹ INR</option>
                </select>
                <input
                  type="number"
                  min={100}
                  value={inquiryBudget}
                  onChange={(e) => setInquiryBudget(Number(e.target.value))}
                  placeholder="Budget"
                  className="col-span-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
                />
              </div>
              <textarea
                required
                rows={3}
                value={inquiryMessage}
                onChange={(e) => setInquiryMessage(e.target.value)}
                placeholder={
                  senderType === "BRAND"
                    ? "Tell the agency about your campaign goal, target creators, and launch timeline..."
                    : "Share your niche, follower count, average views, and why you'd like representation..."
                }
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs text-[var(--fg)]"
              />
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setInquiryAgency(null)}
                  className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl px-5 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  Send Inquiry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
