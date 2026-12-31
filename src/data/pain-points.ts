/**
 * Real-world Creator, Business/Brand, and Agency pain points synthesized from
 * 2025–2026 creator economy surveys, Reddit communities (r/CreatorEconomy,
 * r/marketing, r/influencermarketing, r/Entrepreneur), and marketplace reports.
 * Used consistently across public landing pages, dashboards, and AEO/GEO schemas.
 */

export type AudienceSegment = "CREATOR" | "BUSINESS" | "AGENCY";

export interface PainPointSolution {
  id: string;
  segment: AudienceSegment;
  problemTitle: string;
  realDataSignal: string;
  impactSummary: string;
  degepeSolution: string;
  featureRoute: string;
  featureCta: string;
  metricBadge: string;
}

export const ECOSYSTEM_PAIN_POINTS: PainPointSolution[] = [
  // CREATORS
  {
    id: "cr-visibility-squeeze",
    segment: "CREATOR",
    problemTitle: "Visibility Squeeze & AI Content Fatigue",
    realDataSignal: "Large share of organic posts fail to pass 1,000 views",
    impactSummary:
      "Algorithms reward noisy volume while audiences grow skeptical of generic AI-generated feeds, burying genuine creators.",
    degepeSolution:
      "Human-verified badges, strict separation between paid Sponsored spots and free People's Choice voting, plus zero-bias 1v1 Creator Battles.",
    featureRoute: "/battles",
    featureCta: "Enter Free Battles",
    metricBadge: "0% Paid Bias",
  },
  {
    id: "cr-monetization-volatility",
    segment: "CREATOR",
    problemTitle: "Unstable Ad Revenue & Middle-Tier Squeeze",
    realDataSignal: "Mid-tier creators (50K–500K) report peak cash-flow stress",
    impactSummary:
      "Platform ad-share payouts fluctuate wildly and net-60/90 sponsorship invoices make predictable monthly income hard.",
    degepeSolution:
      "Sell eBooks, templates, courses & 1:1 bookings directly on Degepe and keep 95%–99% of eligible sales — plus escrow-backed brand deals.",
    featureRoute: "/sell",
    featureCta: "Start Selling Free",
    metricBadge: "95%–99% Net Share",
  },
  {
    id: "cr-rented-land",
    segment: "CREATOR",
    problemTitle: "Rented Land & Sudden Account Risk",
    realDataSignal: "Rising migration to owned storefronts & email lists",
    impactSummary:
      "One algorithm change, shadowban, or marketplace fee hike can cut off access to your audience and buyers overnight.",
    degepeSolution:
      "Own your permanent /bio/handle & /store/handle hub with custom domains, CSV buyer/lead export, and time-limited protected downloads.",
    featureRoute: "/studio",
    featureCta: "Build Owned Store",
    metricBadge: "100% Owned Hub",
  },
  {
    id: "cr-conversion-friction",
    segment: "CREATOR",
    problemTitle: "Digital Product Traffic & Generic Course Fatigue",
    realDataSignal: "Buyers reject generic high-ticket courses for niche tools",
    impactSummary:
      "Creating a product is easy; converting cold followers without messy funnels, discount codes, or trust signals is the real bottleneck.",
    degepeSolution:
      "Built-in free lead magnets, coupons, live product previews, readiness scorer, fee savings calculator, and leaderboard cross-promotion.",
    featureRoute: "/sell#toolkit",
    featureCta: "Open Seller Toolkit",
    metricBadge: "Instant Delivery",
  },
  {
    id: "cr-burnout",
    segment: "CREATOR",
    problemTitle: "Admin Overhead & Creator Burnout",
    realDataSignal: "73%–78% of creators report burnout symptoms",
    impactSummary:
      "Chasing invoices, answering repetitive DMs, and updating spreadsheets steals time from actual creative output.",
    degepeSolution:
      "Unified Creator Command Center combining AutoDM, one-click Media Kits, invoice receipts, readiness focus checklist & AI draft tools.",
    featureRoute: "/dashboard",
    featureCta: "Open Creator Panel",
    metricBadge: "All-in-One OS",
  },

  // BUSINESSES / BRANDS
  {
    id: "br-roi-crisis",
    segment: "BUSINESS",
    problemTitle: "ROI Crisis: Vibes vs. Verified Sales",
    realDataSignal: "CMOs & CFOs cut flat-fee deals lacking attribution",
    impactSummary:
      "Brands spend thousands based on follower vanity metrics and struggle to prove tangible clicks, leads, or sales.",
    degepeSolution:
      "Performance-ready CPC campaigns, milestone escrow brand deals, transparent click logs, and micro-creator budget splitting.",
    featureRoute: "/brands",
    featureCta: "Explore Campaigns",
    metricBadge: "Escrow Protected",
  },
  {
    id: "br-fake-followers",
    segment: "BUSINESS",
    problemTitle: "Fake Followers, Bots & Engagement Pods",
    realDataSignal: "Hidden pod inflation wastes creator marketing spend",
    impactSummary:
      "Polished profiles mask fake audiences and pod likes, causing zero real-world conversions on sponsored posts.",
    degepeSolution:
      "No-password public ownership verification, organic vs paid ranking separation, and anti-bot rate limits on every free vote & click.",
    featureRoute: "/creators",
    featureCta: "Browse Verified Creators",
    metricBadge: "Verified Only",
  },
  {
    id: "br-macro-vs-micro",
    segment: "BUSINESS",
    problemTitle: "Overpriced Macro Slots vs. High-Trust Micros",
    realDataSignal: "Splitting budget across 10–20 micro-creators wins ROI",
    impactSummary:
      "Single macro sponsorships dilute reach and feel scripted; managing 15–20 micro-creators manually is chaotic.",
    degepeSolution:
      "Filter by category, platform & Growth Score, launch one brief to receive pitches, and approve direct-join or curated creators fast.",
    featureRoute: "/brand",
    featureCta: "Open Business Panel",
    metricBadge: "Niche Targeting",
  },
  {
    id: "br-manual-ops",
    segment: "BUSINESS",
    problemTitle: "Manual Outreach, Approvals & Rights Friction",
    realDataSignal: "Teams lose weeks juggling emails, briefs & contracts",
    impactSummary:
      "Scattered spreadsheets cause missed deadlines, unclear #sponsored disclosures, and unapproved creative revisions.",
    degepeSolution:
      "Centralized brief builder, instant vs manual approval workflows, proof-of-work tracking, and CSV analytics exports.",
    featureRoute: "/brands",
    featureCta: "Launch a Brief",
    metricBadge: "60s Setup",
  },

  // AGENCIES & TALENT MANAGERS
  {
    id: "ag-payout-blackbox",
    segment: "AGENCY",
    problemTitle: "Payout Black Box & 90-Day Cash-Flow Delays",
    realDataSignal: "Creators demand real-time split visibility & proof",
    impactSummary:
      "Manual reconciliation hides what brands paid, what the agency earned, and when creators get settled — eroding talent trust.",
    degepeSolution:
      "Live Commission Split Ledger showing Gross Deal → Agency % → Creator Net → Payout Status with transparent receipts.",
    featureRoute: "/agency",
    featureCta: "Open Agency OS",
    metricBadge: "Live Split Ledger",
  },
  {
    id: "ag-contract-chaos",
    segment: "AGENCY",
    problemTitle: "Scope Creep & Trap Exclusivity Contracts",
    realDataSignal: "Talent pushes back on all-inclusive revenue grabs",
    impactSummary:
      "Ambiguous carve-outs and undocumented edits create legal friction over pre-existing deals and digital product income.",
    degepeSolution:
      "Explicit creator consent toggles, roster-scoped deal tracking, and clear 1% Agency Studio plan for up to 10 consenting creators.",
    featureRoute: "/agencies",
    featureCta: "See Agency Model",
    metricBadge: "Consent-First",
  },
  {
    id: "ag-reporting-burden",
    segment: "AGENCY",
    problemTitle: "Spreadsheet Chaos & Client ROI Reporting",
    realDataSignal: "Boutique agencies still juggle Gmail + color-coded Sheets",
    impactSummary:
      "Stitching deliverables, 50/50 split invoices, and multi-platform analytics into client decks breaks down past 10 creators.",
    degepeSolution:
      "Built-in Pitch Deck Builder, campaign margin overview, cross-panel roster analytics, and one-click CSV reporting exports.",
    featureRoute: "/agency",
    featureCta: "Build Pitch Deck",
    metricBadge: "1-Click Export",
  },
];

export const PLATFORM_FEE_COMPARISON = [
  {
    platform: "Degepe Studio — Free",
    monthly: "₹0 / mo",
    feePct: 5,
    highlights: "3 offers · Instant downloads · /bio/handle + free leaderboard",
    isDegepe: true,
  },
  {
    platform: "Degepe Studio — Creator Pro",
    monthly: "₹299 / mo",
    feePct: 2,
    highlights: "Unlimited offers, courses, coupons, custom domain & AutoDM",
    isDegepe: true,
  },
  {
    platform: "Degepe Studio — Agency",
    monthly: "₹999 / mo",
    feePct: 1,
    highlights: "Up to 10 consenting creators · Lowest 1% fee · Pitch decks",
    isDegepe: true,
  },
  {
    platform: "Typical Digital Storefront",
    monthly: "$0 / mo",
    feePct: 10,
    highlights: "Often 10%+ flat transaction fee, zero built-in discovery",
    isDegepe: false,
  },
  {
    platform: "Typical Course Marketplace",
    monthly: "$0 / mo",
    feePct: 37,
    highlights: "Heavy revenue share on organic/marketplace sales & strict price caps",
    isDegepe: false,
  },
] as const;

export const SEGMENT_META: Record<
  AudienceSegment,
  { label: string; shortLabel: string; tagline: string; color: string; panelHref: string; panelLabel: string }
> = {
  CREATOR: {
    label: "For Creators & Educators",
    shortLabel: "Creators",
    tagline: "Own your audience, beat the visibility squeeze, and keep 95%–99% of digital sales.",
    color: "#143df5",
    panelHref: "/dashboard",
    panelLabel: "Open Creator Panel",
  },
  BUSINESS: {
    label: "For Businesses & Brands",
    shortLabel: "Businesses",
    tagline: "Stop paying for vanity metrics — run verified, escrow-backed creator campaigns.",
    color: "#059669",
    panelHref: "/brand",
    panelLabel: "Open Business Panel",
  },
  AGENCY: {
    label: "For Agencies & Talent Managers",
    shortLabel: "Agencies",
    tagline: "Replace messy spreadsheets with consent-first rosters, split ledgers & client decks.",
    color: "#7c3aed",
    panelHref: "/agency",
    panelLabel: "Open Agency Panel",
  },
};
