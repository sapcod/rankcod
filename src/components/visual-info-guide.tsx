"use client";

import { useState } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  Trophy,
  ThumbsUp,
  Handshake,
  Swords,
  Rocket,
  Briefcase,
  Sparkles,
  Users,
  Building2,
  Globe,
  Megaphone,
  FileBadge2,
  CheckCircle2,
  HeartHandshake,
  Link2,
  ShieldCheck,
  TrendingUp,
  Palette,
  CreditCard,
  ClipboardCheck,
  Settings,
  BarChart3,
  Eye,
  MousePointerClick,
  Package,
  DollarSign,
  AlertTriangle,
  FileCheck,
  ToggleRight,
  Sliders,
  Activity,
  KeyRound,
  ChevronDown,
  ChevronUp,
  Info,
  ArrowRight,
  RefreshCw,
  Clock,
  Crown,
} from "lucide-react";

export interface VisualGuideStep {
  label: string;
  desc: string;
  icon: LucideIcon;
  color?: string;
  bg?: string;
  href?: string;
}

export interface VisualGuideConfig {
  badge: string;
  title: string;
  subtitle: string;
  steps: VisualGuideStep[];
  highlights?: string[];
  ctaLabel?: string;
  ctaHref?: string;
}

const AUDIENCE_LIST: VisualGuideStep[] = [
  {
    label: "Creators & Influencers",
    desc: "Rank, battle & land paid sponsors",
    icon: Users,
    color: "var(--accent)",
    bg: "var(--accent-soft)",
  },
  {
    label: "Brands & Sponsors",
    desc: "Hire verified creators & track ROI",
    icon: Building2,
    color: "#7C3AED",
    bg: "rgba(124,58,237,0.12)",
  },
  {
    label: "Agencies & Managers",
    desc: "Manage creator rosters & splits",
    icon: HeartHandshake,
    color: "#059669",
    bg: "rgba(16,185,129,0.12)",
  },
  {
    label: "Websites, Apps & SaaS",
    desc: "Get global traffic from $1+",
    icon: Globe,
    color: "#D97706",
    bg: "rgba(245,158,11,0.14)",
  },
  {
    label: "Fans & Voters",
    desc: "Vote 100% free & fair every day",
    icon: ThumbsUp,
    color: "#E11D48",
    bg: "rgba(225,29,72,0.12)",
  },
  {
    label: "Founders & Freelancers",
    desc: "Launch products & find gigs",
    icon: Rocket,
    color: "#0284C7",
    bg: "rgba(2,132,199,0.12)",
  },
];

const PLATFORM_FEATURES: VisualGuideStep[] = [
  {
    label: "Rank $1+",
    desc: "Sponsored top leaderboard spots",
    icon: Trophy,
    href: "/promote",
    color: "var(--accent)",
    bg: "var(--accent-soft)",
  },
  {
    label: "Free Voting",
    desc: "100% fair community choice",
    icon: ThumbsUp,
    href: "/leaderboard",
    color: "#059669",
    bg: "rgba(16,185,129,0.12)",
  },
  {
    label: "Battles",
    desc: "1v1 crowns & daily matchups",
    icon: Swords,
    href: "/battles",
    color: "#E11D48",
    bg: "rgba(225,29,72,0.12)",
  },
  {
    label: "Brand Collabs",
    desc: "Deals & direct sponsorships",
    icon: Handshake,
    href: "/collaborations",
    color: "#7C3AED",
    bg: "rgba(124,58,237,0.12)",
  },
  {
    label: "Launchpad",
    desc: "Showcase new apps & stars",
    icon: Rocket,
    href: "/launchpad",
    color: "#D97706",
    bg: "rgba(245,158,11,0.14)",
  },
  {
    label: "Jobs & Gigs",
    desc: "Hire talent or get hired",
    icon: Briefcase,
    href: "/jobs",
    color: "#0284C7",
    bg: "rgba(2,132,199,0.12)",
  },
  {
    label: "Media Kits",
    desc: "Live bio links & stats",
    icon: FileBadge2,
    href: "/creators",
    color: "#0D9488",
    bg: "rgba(13,148,136,0.12)",
  },
  {
    label: "AI Tools",
    desc: "Bio, growth & campaign helper",
    icon: Sparkles,
    href: "/ai-assistant",
    color: "#9333EA",
    bg: "rgba(147,51,234,0.12)",
  },
];

export const PANEL_GUIDE_CONFIGS: Record<string, VisualGuideConfig> = {
  admin: {
    badge: "Admin Guide",
    title: "How Your Master Admin Panel Works",
    subtitle: "Control platform themes (auto-updates logo & favicon), approve listings, manage battles, ads, and payment gateways in one place.",
    steps: [
      { label: "Themes & Brand", desc: "Changes logo & favicon live", icon: Palette, color: "var(--accent)", bg: "var(--accent-soft)" },
      { label: "Review Listings", desc: "Approve, reject or suspend", icon: ClipboardCheck, color: "#059669", bg: "rgba(16,185,129,0.12)" },
      { label: "Battles & Ads", desc: "Moderate duels & promo slots", icon: Swords, color: "#E11D48", bg: "rgba(225,29,72,0.12)" },
      { label: "Payments & Logs", desc: "Gateways, invoices & audit", icon: CreditCard, color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
    ],
    highlights: ["Live Theme Sync", "Full Audit Trail", "Zero-Downtime Controls"],
    ctaLabel: "Ecosystem Controls",
    ctaHref: "/admin",
  },
  "super-admin": {
    badge: "Super Admin Guide",
    title: "White-Label Ecosystem & Revenue Control",
    subtitle: "Toggle platform modules on or off, tune Growth Score ranking weights, and manage all monetization streams.",
    steps: [
      { label: "Branding", desc: "Name, tagline & identity", icon: Palette, color: "var(--accent)", bg: "var(--accent-soft)" },
      { label: "Feature Flags", desc: "Instant module switches", icon: ToggleRight, color: "#059669", bg: "rgba(16,185,129,0.12)" },
      { label: "Growth Weights", desc: "Balance scoring algorithm", icon: Sliders, color: "#D97706", bg: "rgba(245,158,11,0.14)" },
      { label: "Health & Revenue", desc: "Monitor streams & uptime", icon: Activity, color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
    ],
    highlights: ["18 Toggleable Modules", "15 Revenue Streams", "Real-Time Health"],
  },
  "payments-admin": {
    badge: "Payments Guide",
    title: "Multi-Gateway Checkout & Settlement",
    subtitle: "Configure Razorpay, Cashfree, PayPal, and Stripe independently in Sandbox or Live mode with webhook verification.",
    steps: [
      { label: "1. Pick Gateway", desc: "India or global coverage", icon: Globe, color: "var(--accent)", bg: "var(--accent-soft)" },
      { label: "2. Add API Keys", desc: "Test in Sandbox first", icon: KeyRound, color: "#D97706", bg: "rgba(245,158,11,0.14)" },
      { label: "3. Verify Webhook", desc: "Secure payment events", icon: ShieldCheck, color: "#059669", bg: "rgba(16,185,129,0.12)" },
      { label: "4. Switch Live", desc: "Accept real payments", icon: CreditCard, color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
    ],
    highlights: ["Sandbox/Live Isolation", "Webhook Signing", "Multi-Currency Support"],
  },
  creator: {
    badge: "Creator Quick Guide",
    title: "Everything You Can Do in Your Workspace",
    subtitle: "Connect your social channels or websites, verify ownership, climb leaderboards, battle creators, and track growth.",
    steps: [
      { label: "1. Connect Link", desc: "Add social profile or site", icon: Link2, color: "var(--accent)", bg: "var(--accent-soft)" },
      { label: "2. Verify Owner", desc: "Unlock trusted badge", icon: ShieldCheck, color: "#059669", bg: "rgba(16,185,129,0.12)" },
      { label: "3. Promote $1+", desc: "Bid for top spot or battle", icon: Trophy, color: "#D97706", bg: "rgba(245,158,11,0.14)" },
      { label: "4. Track & Earn", desc: "Clicks, collabs & invoices", icon: BarChart3, color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
    ],
    highlights: ["Free Organic Discovery", "Transparent Invoices", "Direct Brand Deals"],
    ctaLabel: "Promote Profile",
    ctaHref: "/promote",
  },
  brand: {
    badge: "Business Guide",
    title: "Unified Business Panel: Brand Campaigns + Paid Ads",
    subtitle: "Publish creator briefs, manage escrow deals, and run CPC/banner ads with Fraud Shield — all from one unified Business Wallet.",
    steps: [
      { label: "1. Create Brief", desc: "Hire creators safely", icon: Briefcase, color: "var(--accent)", bg: "var(--accent-soft)" },
      { label: "2. Run Paid Ads", desc: "CPC, banners & slots", icon: BarChart3, color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
      { label: "3. Shortlist", desc: "Verified creator discovery", icon: Users, color: "#059669", bg: "rgba(16,185,129,0.12)" },
      { label: "4. Escrow & ROI", desc: "Track clicks & payouts", icon: Handshake, color: "#D97706", bg: "rgba(245,158,11,0.14)" },
    ],
    highlights: ["Unified Business Wallet", "Escrow + Fraud Shield", "Creator Campaigns + CPC Ads"],
    ctaLabel: "Compare Creators",
    ctaHref: "/compare",
  },
  agency: {
    badge: "Agency Guide",
    title: "Manage Multi-Creator Rosters with Consent",
    subtitle: "Invite talent with explicit authorization, assign custom commission splits, and coordinate brand sponsorships from one hub.",
    steps: [
      { label: "1. Invite Talent", desc: "Add handle & platform", icon: Users, color: "var(--accent)", bg: "var(--accent-soft)" },
      { label: "2. Get Consent", desc: "Explicit creator opt-in", icon: ShieldCheck, color: "#059669", bg: "rgba(16,185,129,0.12)" },
      { label: "3. Run Campaigns", desc: "Pitch roster to brands", icon: Briefcase, color: "#D97706", bg: "rgba(245,158,11,0.14)" },
      { label: "4. Track Splits", desc: "Clear agency commissions", icon: DollarSign, color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
    ],
    highlights: ["Consent-First Roster", "Automated Split Math", "Campaign Oversight"],
  },
  advertiser: {
    badge: "Advertiser Guide",
    title: "Run Display Banners & CPC Campaigns",
    subtitle: "Reach high-intent creators, brands, and visitors across Degepe leaderboard slots with built-in click-fraud protection.",
    steps: [
      { label: "1. Choose Slot", desc: "Header, inline or footer", icon: Megaphone, color: "var(--accent)", bg: "var(--accent-soft)" },
      { label: "2. Pick CPC Pack", desc: "Predictable click pricing", icon: Package, color: "#D97706", bg: "rgba(245,158,11,0.14)" },
      { label: "3. Track CTR", desc: "Live views & valid clicks", icon: MousePointerClick, color: "#059669", bg: "rgba(16,185,129,0.12)" },
      { label: "4. Fraud Shield", desc: "Blocks bot & dup clicks", icon: Eye, color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
    ],
    highlights: ["Bot-Filtered Clicks", "Clear Sponsored Labels", "Live Slot Metrics"],
  },
  staff: {
    badge: "Moderator Guide",
    title: "Keep Rankings Fair, Safe & Trusted",
    subtitle: "Review incoming profile submissions, resolve user support tickets promptly, and escalate policy or abuse reports.",
    steps: [
      { label: "1. Check Queue", desc: "Review pending listings", icon: FileCheck, color: "var(--accent)", bg: "var(--accent-soft)" },
      { label: "2. Verify Safety", desc: "Confirm real public links", icon: ShieldCheck, color: "#059669", bg: "rgba(16,185,129,0.12)" },
      { label: "3. Solve Tickets", desc: "Track open user requests", icon: Settings, color: "#D97706", bg: "rgba(245,158,11,0.14)" },
      { label: "4. Escalate", desc: "Flag high-risk abuse", icon: AlertTriangle, color: "#E11D48", bg: "rgba(225,29,72,0.12)" },
    ],
    highlights: ["Fair Voting Protection", "Audit-Logged Actions", "SLA Queue View"],
  },
  battles: {
    badge: "How Battles Work",
    title: "100% Free Community Creator Battles",
    subtitle: "Zero paid advantage. Every logged-in member gets 1 fair vote per matchup to crown daily champions.",
    steps: [
      { label: "1. Pick Match", desc: "Browse active 1v1 duels", icon: Swords, color: "#E11D48", bg: "rgba(225,29,72,0.12)" },
      { label: "2. Sign In", desc: "One account, fair vote", icon: ShieldCheck, color: "var(--accent)", bg: "var(--accent-soft)" },
      { label: "3. Vote Free", desc: "No money buys votes", icon: ThumbsUp, color: "#059669", bg: "rgba(16,185,129,0.12)" },
      { label: "4. Win Crown", desc: "Climb Hall of Fame", icon: Crown, color: "#D97706", bg: "rgba(245,158,11,0.14)" },
    ],
    highlights: ["Zero Paid Advantage", "1 Vote Per Matchup", "Daily Crown History"],
  },
  promote: {
    badge: "Promotion Guide",
    title: "Promote Profiles or Websites from $1.00",
    subtitle: "List your YouTube, Instagram, X, TikTok, or any website URL for transparent sponsored visibility plus free organic discovery.",
    steps: [
      { label: "1. Paste URL", desc: "Auto-detects platform", icon: Link2, color: "var(--accent)", bg: "var(--accent-soft)" },
      { label: "2. Safe Check", desc: "Quick policy & ownership", icon: ShieldCheck, color: "#059669", bg: "rgba(16,185,129,0.12)" },
      { label: "3. Bid $1+", desc: "$1 minimum increment", icon: Trophy, color: "#D97706", bg: "rgba(245,158,11,0.14)" },
      { label: "4. Go Live", desc: "Global clicks & growth", icon: TrendingUp, color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
    ],
    highlights: ["Starts at $1.00 USD", "Free Organic Slot Included", "Instant Leaderboard"],
  },
  marketplace: {
    badge: "Marketplace Guide",
    title: "Book Creator Services with Full Clarity",
    subtitle: "Browse transparent pricing, exact deliverables, delivery timelines, and revision counts before sending an inquiry.",
    steps: [
      { label: "1. Browse Gigs", desc: "Compare creator packages", icon: Package, color: "var(--accent)", bg: "var(--accent-soft)" },
      { label: "2. Check Terms", desc: "Clear price & deliverables", icon: Clock, color: "#D97706", bg: "rgba(245,158,11,0.14)" },
      { label: "3. Send Inquiry", desc: "Align goals & revisions", icon: RefreshCw, color: "#059669", bg: "rgba(16,185,129,0.12)" },
      { label: "4. Track Status", desc: "Transparent order log", icon: CheckCircle2, color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
    ],
    highlights: ["Clear 10% Platform Fee", "Fixed Deliverables", "Verified Sellers"],
  },
  ecosystem: {
    badge: "Ecosystem Guide",
    title: "One Connected Hub for Creators, Brands & Fans",
    subtitle: "Every module works together — from free discovery and daily battles to brand deals, launchpad features, and AI tools.",
    steps: [
      { label: "Discover", desc: "Free organic & top lists", icon: Globe, color: "var(--accent)", bg: "var(--accent-soft)", href: "/creators" },
      { label: "Compete", desc: "Battles & challenges", icon: Swords, color: "#E11D48", bg: "rgba(225,29,72,0.12)", href: "/battles" },
      { label: "Monetize", desc: "Collabs, jobs & gigs", icon: Handshake, color: "#059669", bg: "rgba(16,185,129,0.12)", href: "/collaborations" },
      { label: "Scale", desc: "Analytics & AI tools", icon: Sparkles, color: "#7C3AED", bg: "rgba(124,58,237,0.12)", href: "/ai-assistant" },
    ],
    highlights: ["18 Connected Modules", "Built for Global Growth", "Role-Based Panels"],
  },
};

export function VisualInfoGuide({
  config,
  defaultCollapsed = false,
  className = "",
}: {
  config: VisualGuideConfig;
  defaultCollapsed?: boolean;
  className?: string;
}) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);

  return (
    <section
      className={`overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-xs ${className}`}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5"
        style={{
          background:
            "linear-gradient(90deg, var(--accent-soft) 0%, transparent 72%), var(--surface)",
        }}
      >
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <span
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
            style={{ backgroundColor: "var(--accent)", color: "#FFFFFF" }}
          >
            <Info className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider"
                style={{ backgroundColor: "var(--surface)", color: "var(--accent)" }}
              >
                {config.badge}
              </span>
              <h2 className="text-sm sm:text-[15px] font-extrabold text-[var(--fg)] leading-tight">
                {config.title}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-[var(--fg-muted)] leading-snug">
              {config.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {config.ctaLabel && config.ctaHref && (
            <Link
              href={config.ctaHref}
              className="hidden sm:inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {config.ctaLabel} <ArrowRight className="h-3 w-3" />
            </Link>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "Expand visual guide" : "Collapse visual guide"}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
          >
            {collapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="border-t border-[var(--border)] px-4 py-3.5 sm:px-5 space-y-3">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            {config.steps.map((step) => {
              const Icon = step.icon;
              const inner = (
                <>
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: step.bg ?? "var(--accent-soft)",
                      color: step.color ?? "var(--accent)",
                    }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[var(--fg)] leading-tight">
                      {step.label}
                    </p>
                    <p className="text-[10.5px] text-[var(--fg-muted)] leading-snug mt-0.5">
                      {step.desc}
                    </p>
                  </div>
                </>
              );

              if (step.href) {
                return (
                  <Link
                    key={step.label}
                    href={step.href}
                    className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5 transition hover:border-[var(--accent)] hover:shadow-xs"
                  >
                    {inner}
                  </Link>
                );
              }
              return (
                <div
                  key={step.label}
                  className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-2.5"
                >
                  {inner}
                </div>
              );
            })}
          </div>

          {config.highlights && config.highlights.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-0.5 text-[11px] font-semibold text-[var(--fg-muted)]">
              {config.highlights.map((item) => (
                <span key={item} className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                  {item}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function HomepageVisualOverview() {
  return (
    <section
      aria-label="How Degepe Works & Who It Is For"
      className="mx-auto w-full max-w-[1360px] px-4 sm:px-6 py-8 space-y-6"
    >
      <div className="overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm">
        {/* Header */}
        <div
          className="border-b border-[var(--border)] px-5 py-6 sm:px-8 text-center space-y-2"
          style={{
            background:
              "radial-gradient(circle at 50% 0%, var(--accent-soft) 0%, transparent 72%), var(--surface-muted)",
          }}
        >
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider"
            style={{ backgroundColor: "var(--surface)", color: "var(--accent)" }}
          >
            <Sparkles className="h-3.5 w-3.5" /> Complete Visual Guide
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            What You Can Do &amp; Who Degepe Is For
          </h2>
          <p className="mx-auto max-w-2xl text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
            One connected global growth ecosystem — promote profiles or websites from{" "}
            <strong className="text-[var(--fg)]">$1+</strong>, vote 100% free &amp; fair, compete in live creator battles, launch products, and connect with brands.
          </p>
        </div>

        <div className="p-5 sm:p-8 space-y-7">
          {/* 1. What You Can Do Here */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                <Megaphone className="h-4 w-4" style={{ color: "var(--accent)" }} />
                Everything You Can Do on Degepe
              </h3>
              <span className="text-[11px] font-semibold text-[var(--fg-muted)]">
                Click any card to explore
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {PLATFORM_FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <Link
                    key={feat.label}
                    href={feat.href ?? "/"}
                    className="group rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 text-center transition hover:border-[var(--accent)] hover:shadow-sm"
                  >
                    <span
                      className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl transition-transform group-hover:scale-105"
                      style={{ backgroundColor: feat.bg, color: feat.color }}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <p className="text-xs sm:text-sm font-extrabold text-[var(--fg)] leading-tight">
                      {feat.label}
                    </p>
                    <p className="text-[11px] text-[var(--fg-muted)] leading-snug mt-0.5">
                      {feat.desc}
                    </p>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* 2. Who Is This Website For? */}
          <div className="space-y-3">
            <h3 className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
              <Users className="h-4 w-4" style={{ color: "var(--accent)" }} />
              Who Is This Website For?
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {AUDIENCE_LIST.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.label}
                    className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5"
                  >
                    <span
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                      style={{ backgroundColor: item.bg, color: item.color }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-extrabold text-[var(--fg)] leading-tight">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-[var(--fg-muted)] leading-snug mt-0.5">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. How It Works Flow */}
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 p-4 sm:p-5 space-y-3">
            <h3 className="text-center text-xs font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
              How It Works in 4 Simple Steps
            </h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-center">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <Link2 className="mx-auto h-5 w-5 mb-1.5" style={{ color: "var(--accent)" }} />
                <p className="text-xs font-extrabold text-[var(--fg)]">1. Add Your Link</p>
                <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">Social profile or website</p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <ShieldCheck className="mx-auto h-5 w-5 mb-1.5 text-emerald-500" />
                <p className="text-xs font-extrabold text-[var(--fg)]">2. Verify Ownership</p>
                <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">Unlock trusted creator badge</p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <Swords className="mx-auto h-5 w-5 mb-1.5 text-rose-500" />
                <p className="text-xs font-extrabold text-[var(--fg)]">3. Rank or Battle</p>
                <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">Free voting or bid from $1+</p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
                <TrendingUp className="mx-auto h-5 w-5 mb-1.5 text-violet-500" />
                <p className="text-xs font-extrabold text-[var(--fg)]">4. Grow Globally</p>
                <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">Traffic, fans &amp; brand deals</p>
              </div>
            </div>
          </div>

          {/* 4. Trust Guarantees & CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-[var(--border)] pt-5">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1.5 text-xs font-semibold text-[var(--fg-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" /> 100% Fair Free Voting
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" style={{ color: "var(--accent)" }} /> Transparent Sponsored Tags
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-violet-500" /> Verified Ownership
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                href="/promote"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-5 text-xs font-bold text-white hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                Promote Now <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/ecosystem"
                className="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
              >
                All Modules
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
