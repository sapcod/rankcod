"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Sparkles,
  X,
  Trophy,
  ThumbsUp,
  Swords,
  Handshake,
  Rocket,
  Briefcase,
  FileBadge2,
  Users,
  Building2,
  HeartHandshake,
  Globe,
  Link2,
  ShieldCheck,
  TrendingUp,
  CheckCircle2,
  ArrowRight,
  ShoppingBag,
  Copy,
  Check,
  Mail,
  ArrowUpRight,
  Images,
  MessageSquareHeart,
  BadgeCheck,
  Lock,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { BrandLogo } from "@/components/brand-logo";
import { AppDownloadButtons } from "@/components/app-download-buttons";

const PLATFORM_LINKS = [
  { label: "Leaderboards", href: "/leaderboard" },
  { label: "Creators Directory", href: "/creators" },
  { label: "Creator Battles", href: "/battles" },
  { label: "Gallery", href: "/gallery" },
  { label: "Community Hub", href: "/community" },
  { label: "Store & Studio", href: "/sell" },
  { label: "Winners Archive", href: "/winners" },
];

const ECOSYSTEM_LINKS = [
  { label: "Business (Brand & Ads)", href: "/brands" },
  { label: "Paid Ads & CPC", href: "/advertise" },
  { label: "Agencies", href: "/agencies" },
  { label: "Collaborations", href: "/collaborations" },
  { label: "Marketplace", href: "/marketplace" },
  { label: "Challenges", href: "/challenges" },
  { label: "Launchpad", href: "/launchpad" },
  { label: "Jobs & Gigs", href: "/jobs" },
  { label: "Academy & Events", href: "/academy" },
  { label: "AI Tools", href: "/ai-assistant" },
  { label: "Compare Creators", href: "/compare" },
  { label: "Awards", href: "/awards" },
];

const LEGAL_ITEMS = [
  { label: "Community Guidelines", href: "/community-guidelines" },
  { label: "Rules", href: "/rules" },
  { label: "FAQ", href: "/faq" },
  { label: "Terms of Service", href: "/terms" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Cookie Policy", href: "/cookies" },
  { label: "Refund Policy", href: "/refund-policy" },
  { label: "Report Abuse", href: "/report-abuse" },
  { label: "Grievance", href: "/grievance" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

const FEATURES = [
  { label: "Sell Online", desc: "Products & courses", icon: ShoppingBag, href: "/sell", color: "#EA580C", bg: "rgba(234,88,12,0.14)" },
  { label: "3 Mo · $1+", desc: "3 Months sponsored", icon: Trophy, href: "/promote?arena=3-months&plan=QUARTERLY", color: "var(--accent)", bg: "var(--accent-soft)" },
  { label: "Monthly", desc: "Monthly leaderboard", icon: Rocket, href: "/promote?arena=monthly&plan=QUARTERLY", color: "#D97706", bg: "rgba(245,158,11,0.14)" },
  { label: "Free Votes", desc: "Separate free board", icon: ThumbsUp, href: "/leaderboard", color: "#059669", bg: "rgba(16,185,129,0.12)" },
  { label: "Battles", desc: "1v1 crowns & votes", icon: Swords, href: "/battles", color: "#E11D48", bg: "rgba(225,29,72,0.12)" },
  { label: "Gallery", desc: "Visual showcase", icon: Images, href: "/gallery", color: "#7C3AED", bg: "rgba(124,58,237,0.12)" },
  { label: "Community", desc: "Talk & collaborate", icon: MessageSquareHeart, href: "/community", color: "#0284C7", bg: "rgba(2,132,199,0.12)" },
  { label: "Media Kits", desc: "Bio links & stats", icon: FileBadge2, href: "/creators", color: "#0D9488", bg: "rgba(13,148,136,0.12)" },
];

const AUDIENCES = [
  { label: "Creators & Influencers", icon: Users, color: "var(--accent)" },
  { label: "Businesses & Advertisers", icon: Building2, color: "#7C3AED" },
  { label: "Agencies & Managers", icon: HeartHandshake, color: "#059669" },
  { label: "Websites, Apps & SaaS", icon: Globe, color: "#D97706" },
  { label: "Fans & Voters", icon: ThumbsUp, color: "#E11D48" },
  { label: "Founders & Freelancers", icon: Rocket, color: "#0284C7" },
];

function SocialBrandIcon({ id, className = "h-4 w-4" }: { id: string; className?: string }) {
  switch (id) {
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      );
    case "threads":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.84c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z" />
        </svg>
      );
    case "pinterest":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12.017 0C5.396 0 .029 5.367.029 11.987c0 5.079 3.158 9.417 7.618 11.162-.105-.949-.199-2.403.041-3.439.219-.937 1.406-5.957 1.406-5.957s-.359-.72-.359-1.781c0-1.663.967-2.911 2.168-2.911 1.024 0 1.518.769 1.518 1.688 0 1.029-.653 2.567-.992 3.992-.285 1.193.6 2.165 1.775 2.165 2.128 0 3.768-2.245 3.768-5.487 0-2.861-2.063-4.869-5.008-4.869-3.41 0-5.409 2.562-5.409 5.199 0 1.033.394 2.143.889 2.741.099.12.112.225.085.345-.09.375-.293 1.199-.334 1.363-.053.225-.172.271-.401.165-1.495-.69-2.433-2.878-2.433-4.646 0-3.776 2.748-7.252 7.92-7.252 4.158 0 7.392 2.967 7.392 6.923 0 4.135-2.607 7.462-6.233 7.462-1.214 0-2.354-.629-2.758-1.379l-.749 2.848c-.269 1.045-1.004 2.352-1.498 3.146 1.123.345 2.306.535 3.55.535 6.607 0 11.985-5.365 11.985-11.987C23.97 5.39 18.592.026 11.985.026L12.017 0z" />
        </svg>
      );
    case "telegram":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z" />
        </svg>
      );
    default:
      return <Globe className={className} />;
  }
}

const HIDE_HIW_FAB_KEY = "degepe_hide_hiw_fab_v1";
const HIDE_HIW_FAB_COOKIE = "degepe_hide_hiw_fab";

function readCookieFlag(name: string): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split(";").some((c) => c.trim().startsWith(`${name}=1`));
}

function writeCookieFlag(name: string, days = 365) {
  if (typeof document === "undefined") return;
  const maxAge = days * 24 * 60 * 60;
  document.cookie = `${name}=1; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function SiteFooter() {
  const { ecosystem } = useEcosystemStore();
  const b = ecosystem.branding;
  const [guideOpen, setGuideOpen] = useState(false);
  const [hideFabForever, setHideFabForever] = useState(false);
  const [dontShowFabChecked, setDontShowFabChecked] = useState(false);
  const [copiedHandle, setCopiedHandle] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const hiddenByCookie = readCookieFlag(HIDE_HIW_FAB_COOKIE);
      const hiddenByStorage = window.localStorage.getItem(HIDE_HIW_FAB_KEY) === "true";
      if (hiddenByCookie || hiddenByStorage) setHideFabForever(true);
    } catch {
      // ignore storage errors
    }
  }, []);

  useEffect(() => {
    if (!guideOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeGuide(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  });

  function persistHideFab() {
    try {
      window.localStorage.setItem(HIDE_HIW_FAB_KEY, "true");
    } catch {
      // ignore storage errors
    }
    writeCookieFlag(HIDE_HIW_FAB_COOKIE, 365);
    setHideFabForever(true);
  }

  function closeGuide(forceHideForever?: boolean) {
    if (forceHideForever || dontShowFabChecked) {
      persistHideFab();
    }
    setGuideOpen(false);
  }

  function openCookiePreferences() {
    window.dispatchEvent(new CustomEvent("crestrank-open-cookies"));
  }

  async function copySocialHandle() {
    try {
      await navigator.clipboard.writeText(BRAND.socialHandle);
      setCopiedHandle(true);
      setTimeout(() => setCopiedHandle(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <>
      <footer className="relative mt-20 w-full overflow-hidden border-t border-[var(--border)] bg-[var(--surface)]">
        {/* Decorative Premium Gradient Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/4 h-72 w-72 rounded-full opacity-20 blur-3xl"
          style={{ backgroundColor: "var(--accent)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 right-10 h-64 w-64 rounded-full bg-violet-600 opacity-15 blur-3xl"
        />
        {/* Top Accent Hairline */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full"
          style={{
            background:
              "linear-gradient(90deg, transparent 0%, var(--accent) 30%, #7C3AED 70%, transparent 100%)",
          }}
        />

        <div className="relative mx-auto w-full max-w-[1200px] px-4 pt-12 pb-8 sm:px-6 space-y-10">
          {/* Top Featured Social Banner Card — @degepe_com */}
          <div className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-gradient-to-br from-[#0B1221] via-[#131C36] to-[#1A1542] p-6 sm:p-8 text-white shadow-[0_20px_50px_-20px_rgba(11,18,33,0.45)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full opacity-35 blur-3xl"
              style={{ backgroundColor: "var(--accent)" }}
            />
            <div className="pointer-events-none absolute -left-16 -bottom-16 h-48 w-48 rounded-full bg-fuchsia-500/25 blur-3xl" />

            <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2.5 max-w-md">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-bold tracking-wide text-white/95 backdrop-blur-sm">
                  <Sparkles className="h-3 w-3 text-amber-300" />
                  Official Social Channels
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
                  Follow Degepe Everywhere
                </h2>
                <p className="text-xs sm:text-sm text-white/75 leading-relaxed">
                  Daily creator spotlights, battle winners, gallery drops, and live community updates — all under one handle.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={copySocialHandle}
                    className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20 cursor-pointer"
                  >
                    <span className="font-mono">@{BRAND.socialHandle}</span>
                    {copiedHandle ? (
                      <Check className="h-3.5 w-3.5 text-emerald-300" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 text-white/70" />
                    )}
                  </button>
                  {copiedHandle && (
                    <span className="text-[11px] font-semibold text-emerald-300">
                      Handle copied!
                    </span>
                  )}
                </div>
              </div>

              {/* Social Links Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 lg:max-w-[540px] w-full">
                {BRAND.socialLinks.map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Follow Degepe on ${social.label} (${social.handle})`}
                    className="group relative flex items-center gap-2.5 overflow-hidden rounded-2xl border border-white/12 bg-white/[0.06] px-3 py-2.5 backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-white/30 hover:bg-white/[0.12]"
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${social.gradient} text-white shadow-md transition-transform duration-300 group-hover:scale-110`}
                    >
                      <SocialBrandIcon id={social.id} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1 leading-tight">
                      <span className="flex items-center gap-1 text-[12px] font-bold text-white truncate">
                        {social.label.replace(" (Twitter)", "")}
                        <ArrowUpRight className="h-3 w-3 opacity-0 -translate-x-0.5 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                      </span>
                      <span className="block text-[10px] font-mono text-white/60 truncate">
                        {social.handle}
                      </span>
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Main Multi-Column Navigation Grid */}
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-12">
            {/* Brand Column */}
            <div className="lg:col-span-4 space-y-4">
              <BrandLogo heightClass="h-10 sm:h-11" />
              <p className="text-xs sm:text-[13px] text-[var(--fg-muted)] leading-relaxed max-w-sm">
                Global promotional discovery, fair People&apos;s Choice voting, 1v1 creator battles, curated gallery, creator community &amp; digital commerce — built for creators, brands, and agencies.
              </p>

              {/* Trust Pillars */}
              <div className="flex flex-wrap gap-2">
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--fg)]">
                  <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" />
                  Verified Creators
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--fg)]">
                  <ShieldCheck className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
                  Fair Separate Boards
                </span>
                <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--fg)]">
                  <Lock className="h-3.5 w-3.5 text-violet-500" />
                  Secure Checkout
                </span>
              </div>

              {/* Support Contact Card */}
              <div className="inline-flex items-center gap-2.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-xs">
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-white shrink-0"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <Mail className="h-4 w-4" />
                </span>
                <div className="leading-tight">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                    Support &amp; Partnerships
                  </p>
                  <a
                    href={`mailto:${BRAND.supportEmail}`}
                    className="font-bold text-[var(--fg)] hover:underline"
                  >
                    {BRAND.supportEmail}
                  </a>
                </div>
              </div>

              {/* Desktop App Download Buttons */}
              <div className="hidden md:block pt-1 max-w-sm">
                <AppDownloadButtons variant="drawer" />
              </div>
            </div>

            {/* Column 2: Platform */}
            <div className="lg:col-span-2 space-y-3">
              <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-[var(--fg)]">
                Platform
              </h3>
              <ul className="space-y-2 text-xs">
                {PLATFORM_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="inline-flex items-center gap-1 text-[var(--fg-muted)] hover:text-[var(--accent)] font-medium transition-colors"
                    >
                      <span>{item.label}</span>
                    </Link>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => setGuideOpen(true)}
                    className="inline-flex items-center gap-1 text-[var(--fg-muted)] hover:text-[var(--accent)] font-medium transition-colors cursor-pointer"
                  >
                    How It Works
                  </button>
                </li>
              </ul>
            </div>

            {/* Column 3: Ecosystem */}
            <div className="lg:col-span-3 space-y-3">
              <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-[var(--fg)]">
                Ecosystem
              </h3>
              <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                {ECOSYSTEM_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-[var(--fg-muted)] hover:text-[var(--accent)] font-medium transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 4: Legal & Compliance */}
            <div className="lg:col-span-3 space-y-3">
              <h3 className="text-[11px] font-extrabold uppercase tracking-widest text-[var(--fg)]">
                Compliance &amp; Legal
              </h3>
              <ul className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                {LEGAL_ITEMS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-[var(--fg-muted)] hover:text-[var(--accent)] font-medium transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={openCookiePreferences}
                    className="text-[var(--fg-muted)] hover:text-[var(--accent)] font-medium transition-colors cursor-pointer text-left"
                  >
                    Cookie Settings
                  </button>
                </li>
              </ul>

              {/* Compact Quick CTA */}
              <Link
                href="/promote"
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-92"
                style={{ backgroundColor: "var(--accent)" }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Promote Your Profile ($1+)</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Sponsored Disclosure + Copyright Bottom Bar */}
          <div className="border-t border-[var(--border)]/80 pt-6 space-y-3">
            <p className="text-[11px] text-[var(--fg-muted)]/85 leading-relaxed max-w-5xl">
              <strong className="text-[var(--fg)]">Sponsored Disclosure:</strong> Leaderboard positions across Daily, Weekly, Monthly, and 3 Months (90 days · $1+ min) arenas reflect confirmed paid promotional spend — never independent endorsements or guarantees of followers/earnings. Maximum #1 hold per cycle is 1 day (24h). Active sponsored channels are excluded from People&apos;s Choice — Free and automatically shift to Free once their term expires.
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[11px] text-[var(--fg-muted)]">
              <p>
                {b.copyrightText && !/sapcod/i.test(b.copyrightText)
                  ? b.copyrightText
                  : "© 2027 Degepe. All rights reserved."}
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <Link href="/gallery" className="hover:text-[var(--fg)] transition-colors">
                  Gallery
                </Link>
                <span aria-hidden="true">·</span>
                <Link href="/community" className="hover:text-[var(--fg)] transition-colors">
                  Community
                </Link>
                <span aria-hidden="true">·</span>
                <a
                  href={`https://www.instagram.com/${BRAND.socialHandle}/`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono font-bold hover:text-[var(--accent)] transition-colors"
                >
                  @{BRAND.socialHandle}
                </a>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  All Systems Live
                </span>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Always-Visible Floating "How it works" Tab Docked Flush to Bottom (Hidden permanently if user opts out via cookie) */}
      {!hideFabForever && (
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          aria-label="Open How it works visual guide"
          className="group fixed bottom-[56px] md:bottom-0 right-2 md:right-6 z-[95] inline-flex items-center gap-1.5 rounded-t-xl rounded-b-none border border-b-0 border-[var(--accent)]/45 bg-[var(--surface)]/95 backdrop-blur-md px-3 py-1.5 md:px-4 md:py-2 text-[11px] md:text-xs font-extrabold text-[var(--fg)] shadow-[0_-4px_18px_rgba(0,0,0,0.14)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--surface)] cursor-pointer"
        >
          <span aria-hidden="true" className="relative flex h-2 w-2">
            <span
              className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-75"
              style={{ backgroundColor: "var(--accent)" }}
            />
            <span
              className="relative inline-flex h-2 w-2 rounded-full"
              style={{ backgroundColor: "var(--accent)" }}
            />
          </span>
          <Sparkles className="h-3.5 w-3.5 transition-transform group-hover:rotate-12" style={{ color: "var(--accent)" }} />
          <span>How it works</span>
        </button>
      )}

      {/* Single-Screen Zero-Scroll "How it works" Overlay */}
      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="How Degepe Works — Visual Guide"
          onClick={() => closeGuide(false)}
          className="fixed inset-0 z-[140] flex items-center justify-center bg-[#0B1221]/70 dark:bg-black/85 backdrop-blur-sm p-2 md:p-4 cr-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[calc(100dvh-16px)] md:h-auto max-h-[calc(100dvh-16px)] md:max-h-[92vh] w-full max-w-[1060px] flex-col justify-between overflow-hidden rounded-2xl md:rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
          >
            {/* Compact Header */}
            <div
              className="shrink-0 flex items-center justify-between gap-2 border-b border-[var(--border)] px-3.5 py-2 md:px-5 md:py-3"
              style={{
                background:
                  "linear-gradient(90deg, var(--accent-soft) 0%, var(--surface) 70%)",
              }}
            >
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="inline-flex h-6 w-6 md:h-7 md:w-7 shrink-0 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: "var(--accent)" }}
                >
                  <Sparkles className="h-3 w-3 md:h-3.5 md:w-3.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-[12.5px] md:text-sm font-extrabold text-[var(--fg)] leading-tight truncate">
                    How Degepe Works
                  </p>
                  <p className="text-[9.5px] md:text-[11px] text-[var(--fg-muted)] leading-none mt-0.5 truncate">
                    Sell Digital Products &amp; Courses · 3 Months ($1+) · Gallery · Community · Free Board
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => closeGuide(false)}
                aria-label="Close guide"
                className="inline-flex h-7 w-7 md:h-8 md:w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-3.5 w-3.5 md:h-4 md:w-4" />
              </button>
            </div>

            {/* Single-Screen Body */}
            <div className="flex-1 flex flex-col justify-between gap-1.5 md:gap-3 px-3 py-2 md:p-5 overflow-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 md:gap-2.5">
                <Link
                  href="/sell"
                  onClick={() => closeGuide(false)}
                  className="rounded-xl border border-[#EA580C]/45 bg-[#EA580C]/10 p-2 md:p-3 transition hover:border-[#EA580C]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] md:text-xs font-extrabold text-[var(--fg)]">Sell Products &amp; Courses</span>
                    <span className="rounded bg-[#EA580C] px-1.5 py-0.5 text-[9px] md:text-[10px] font-extrabold text-white">5%–1%</span>
                  </div>
                  <p className="mt-0.5 text-[9px] md:text-[10.5px] text-[var(--fg-muted)] leading-tight">
                    Upload PDFs, images &amp; ZIPs, build courses, coupons &amp; sell via <strong>/bio/handle</strong>. Start free (3 offers).
                  </p>
                </Link>
                <Link
                  href="/promote?arena=3-months&plan=QUARTERLY"
                  onClick={() => closeGuide(false)}
                  className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/45 p-2 md:p-3 transition hover:border-[var(--accent)]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] md:text-xs font-extrabold text-[var(--fg)]">3 Months (Default)</span>
                    <span className="rounded px-1.5 py-0.5 text-[9px] md:text-[10px] font-extrabold text-white" style={{ backgroundColor: "var(--accent)" }}>$1+</span>
                  </div>
                  <p className="mt-0.5 text-[9px] md:text-[10.5px] text-[var(--fg-muted)] leading-tight">
                    3-month (90-day) sponsored listing. Excluded from Free board while active; <strong>auto-shifts to Free</strong> after 3 mo.
                  </p>
                </Link>
                <Link
                  href="/promote?arena=monthly&plan=QUARTERLY"
                  onClick={() => closeGuide(false)}
                  className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-2 md:p-3 transition hover:border-amber-500"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[10.5px] md:text-xs font-extrabold text-[var(--fg)]">Monthly / Weekly / Daily</span>
                    <span className="rounded bg-amber-600 px-1.5 py-0.5 text-[9px] md:text-[10px] font-extrabold text-white">$1+</span>
                  </div>
                  <p className="mt-0.5 text-[9px] md:text-[10.5px] text-[var(--fg-muted)] leading-tight">
                    Fast cycles with max <strong>#1 hold of 1 day (24h)</strong> — outbiddable anytime; auto-shifts to Free at expiry.
                  </p>
                </Link>
              </div>

              <div className="space-y-1">
                <p className="text-[9px] md:text-[10px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                  Everything on Degepe
                </p>
                <div className="grid grid-cols-4 lg:grid-cols-8 gap-1.5 md:gap-2">
                  {FEATURES.map((feat) => {
                    const Icon = feat.icon;
                    return (
                      <Link
                        key={feat.label}
                        href={feat.href}
                        onClick={() => closeGuide(false)}
                        className="group rounded-lg md:rounded-xl border border-[var(--border)] bg-[var(--bg)] px-1 py-1.5 md:p-2 text-center transition hover:border-[var(--accent)]"
                      >
                        <span
                          className="mx-auto mb-0.5 md:mb-1 flex h-6 w-6 md:h-7 md:w-7 items-center justify-center rounded-md md:rounded-lg"
                          style={{ backgroundColor: feat.bg, color: feat.color }}
                        >
                          <Icon className="h-3 w-3 md:h-3.5 md:w-3.5" />
                        </span>
                        <p className="text-[9px] md:text-[10.5px] font-extrabold text-[var(--fg)] leading-tight truncate">{feat.label}</p>
                        <p className="text-[9px] text-[var(--fg-muted)] leading-tight mt-0.5 hidden md:block">{feat.desc}</p>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-1.5 md:gap-3 lg:grid-cols-12">
                <div className="lg:col-span-7 rounded-xl md:rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-2 md:p-3 space-y-1">
                  <p className="text-[9px] md:text-[10px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                    How It Works in 4 Steps
                  </p>
                  <div className="grid grid-cols-4 gap-1.5 md:gap-2 text-center">
                    {[
                      { icon: Link2, n: "1. Add/Upload", d: "URL or PDF/Course", c: "var(--accent)" },
                      { icon: ShieldCheck, n: "2. Verify", d: "Trusted badge", c: "#059669" },
                      { icon: ShoppingBag, n: "3. Sell/Bid", d: "95–99% or $1+", c: "#EA580C" },
                      { icon: TrendingUp, n: "4. Auto-Free", d: "Shifts on expiry", c: "#7C3AED" },
                    ].map((s) => {
                      const Icon = s.icon;
                      return (
                        <div key={s.n} className="rounded-lg md:rounded-xl border border-[var(--border)] bg-[var(--surface)] px-1 py-1.5 md:p-2 space-y-0.5">
                          <Icon className="mx-auto h-3.5 w-3.5 md:h-4 md:w-4" style={{ color: s.c }} />
                          <p className="text-[9px] md:text-[10.5px] font-extrabold text-[var(--fg)] leading-tight">{s.n}</p>
                          <p className="text-[8px] md:text-[9px] text-[var(--fg-muted)] leading-tight">{s.d}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 rounded-xl md:rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-2 md:p-3 space-y-1">
                  <p className="text-[9px] md:text-[10px] font-extrabold uppercase tracking-wider text-[var(--fg-muted)]">
                    Who Is It For?
                  </p>
                  <div className="grid grid-cols-2 gap-1 md:gap-1.5">
                    {AUDIENCES.map((aud) => {
                      const Icon = aud.icon;
                      return (
                        <div
                          key={aud.label}
                          className="flex items-center gap-1.5 rounded-lg md:rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2 py-1 md:px-2.5 md:py-1.5 text-[9px] md:text-[10px] font-bold text-[var(--fg)]"
                        >
                          <Icon className="h-3 w-3 shrink-0" style={{ color: aud.color }} />
                          <span className="truncate">{aud.label}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="rounded-xl md:rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/60 px-3 py-2 md:px-4 md:py-2.5 space-y-2">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-0.5 text-[9px] md:text-[10.5px] font-semibold text-[var(--fg-muted)]">
                    <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-emerald-500" /> Free &amp; Sponsored Separate</span>
                    <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3" style={{ color: "var(--accent)" }} /> Razorpay / Cashfree Ready</span>
                    <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-violet-500" /> {BRAND.supportEmail}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 w-full sm:w-auto">
                    <Link
                      href="/sell"
                      onClick={() => closeGuide(false)}
                      className="flex-1 sm:flex-none inline-flex h-8 md:h-9 items-center justify-center gap-1 rounded-xl bg-[#EA580C] px-2.5 md:px-3.5 text-[10.5px] md:text-xs font-bold text-white hover:opacity-90"
                    >
                      Sell Online
                    </Link>
                    <Link
                      href="/promote"
                      onClick={() => closeGuide(false)}
                      className="flex-1 sm:flex-none inline-flex h-8 md:h-9 items-center justify-center gap-1 rounded-xl px-2.5 md:px-3.5 text-[10.5px] md:text-xs font-bold text-white hover:opacity-90"
                      style={{ backgroundColor: "var(--accent)" }}
                    >
                      Sponsor <ArrowRight className="h-3 w-3 md:h-3.5 md:w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => closeGuide(false)}
                      className="inline-flex h-8 md:h-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-[10.5px] md:text-xs font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] cursor-pointer"
                    >
                      Got It
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-[var(--border)]/70 pt-1.5">
                  <label className="inline-flex items-center gap-1.5 text-[9.5px] md:text-[11px] font-medium text-[var(--fg-muted)] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={dontShowFabChecked}
                      onChange={(e) => setDontShowFabChecked(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-[var(--border)] accent-[var(--accent)] cursor-pointer"
                    />
                    <span>Don&apos;t show floating button again (until cookies cleared)</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => closeGuide(true)}
                    className="text-[9.5px] md:text-[11px] font-bold hover:underline cursor-pointer whitespace-nowrap"
                    style={{ color: "var(--accent)" }}
                  >
                    Hide forever
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
