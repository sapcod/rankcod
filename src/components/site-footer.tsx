"use client";

import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Sparkles,
  X,
  Trophy,
  ThumbsUp,
  Swords,
  Rocket,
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
  ArrowUp,
  ArrowUpRight,
  ShoppingBag,
  Copy,
  Check,
  Mail,
  Images,
  MessageSquareHeart,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { APP_VERSION_CONFIG } from "@/config/app-version";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { BrandLogo } from "@/components/brand-logo";
import { AppDownloadButtons } from "@/components/app-download-buttons";
import { useStackRecede } from "@/components/ui/interaction-engine";

const FOOTER_COLUMNS = [
  {
    index: "01",
    title: "Platform",
    links: [
      { label: "Leaderboards", href: "/leaderboard" },
      { label: "Creators", href: "/creators" },
      { label: "Battles", href: "/battles" },
      { label: "Gallery", href: "/gallery" },
      { label: "Community", href: "/community" },
      { label: "Store", href: "/sell" },
      { label: "Winners", href: "/winners" },
    ],
  },
  {
    index: "02",
    title: "Business",
    links: [
      { label: "Brands & Ads", href: "/brands" },
      { label: "Paid Ads & CPC", href: "/advertise" },
      { label: "Agencies", href: "/agencies" },
      { label: "Collaborations", href: "/collaborations" },
      { label: "Marketplace", href: "/marketplace" },
      { label: "Launchpad", href: "/launchpad" },
    ],
  },
  {
    index: "03",
    title: "Explore",
    links: [
      { label: "Challenges", href: "/challenges" },
      { label: "Jobs & Gigs", href: "/jobs" },
      { label: "Academy", href: "/academy" },
      { label: "Events", href: "/events" },
      { label: "AI Tools", href: "/ai-assistant" },
      { label: "Awards", href: "/awards" },
    ],
  },
  {
    index: "04",
    title: "Support",
    links: [
      { label: "About", href: "/about" },
      { label: "Contact", href: "/contact" },
      { label: "FAQ", href: "/faq" },
      { label: "Rules", href: "/rules" },
      { label: "Guidelines", href: "/community-guidelines" },
    ],
  },
] as const;

const LEGAL_ITEMS = [
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
  { label: "Cookies", href: "/cookies" },
  { label: "Refund Policy", href: "/refund-policy" },
  { label: "Report Abuse", href: "/report-abuse" },
  { label: "Grievance", href: "/grievance" },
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

function FooterBrandMark() {
  return (
    <div className="inline-flex items-center gap-2.5">
      <BrandLogo heightClass="h-8 sm:h-9" className="dark:brightness-0 dark:invert" />
      <span className="rounded-md border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-tight text-[var(--fg-muted)]">
        v{APP_VERSION_CONFIG.version}
      </span>
    </div>
  );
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
  useStackRecede(guideOpen);
  const [hideFabForever, setHideFabForever] = useState(false);
  const [dontShowFabChecked, setDontShowFabChecked] = useState(false);
  const [copiedHandle, setCopiedHandle] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [footerInView, setFooterInView] = useState(false);
  const [portalMounted, setPortalMounted] = useState(false);
  const footerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    setPortalMounted(true);
  }, []);

  useEffect(() => {
    const el = footerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setFooterInView(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
      await navigator.clipboard.writeText(`@${BRAND.socialHandle}`);
      setCopiedHandle(true);
      setTimeout(() => setCopiedHandle(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  async function copySupportEmail() {
    try {
      await navigator.clipboard.writeText(BRAND.supportEmail);
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <>
      <footer
        ref={footerRef}
        className="relative mt-12 md:mt-20 w-full overflow-hidden border-t border-[var(--border)] bg-[var(--surface)] text-[var(--fg)]"
      >
        {/* Subtle sculptural top spotlight tinted by the active admin theme */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[400px]"
          style={{
            background:
              "radial-gradient(62% 85% at 50% 0%, color-mix(in srgb, var(--accent) 13%, transparent) 0%, color-mix(in srgb, var(--accent) 4%, transparent) 42%, transparent 74%)",
          }}
        />

        {/* Quiet architectural dot matrix masked softly toward edges */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.45] dark:opacity-[0.35]"
          style={{
            backgroundImage:
              "radial-gradient(color-mix(in srgb, var(--fg) 15%, transparent) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
            maskImage: "radial-gradient(ellipse 85% 65% at 50% 0%, black 18%, transparent 78%)",
            WebkitMaskImage: "radial-gradient(ellipse 85% 65% at 50% 0%, black 18%, transparent 78%)",
          }}
        />

        <div className="relative z-10 mx-auto w-full max-w-[1360px] px-4 sm:px-6 lg:px-8 pt-12 sm:pt-16 pb-[84px] md:pb-8">
          {/* ── Band 1: Editorial Closing Masthead CTA ── */}
          <div className="grid grid-cols-1 gap-8 border-b border-[var(--border)] pb-12 lg:grid-cols-12 lg:items-end lg:gap-10">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[var(--fg-secondary)]">
                <span aria-hidden="true" className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-500" />
                </span>
                <span>Live across 32+ creator categories</span>
              </div>

              <h2 className="font-display-hero text-[clamp(2rem,4vw,3.15rem)] font-extrabold leading-[1.04] tracking-[-0.035em] text-[var(--fg)]">
                Claim your spot.
                <br />
                <span className="text-[var(--fg-muted)]/75">Grow in public.</span>
              </h2>

              <p className="max-w-lg text-[13.5px] sm:text-[14.5px] leading-relaxed text-[var(--fg-muted)]">
                Transparent paid leaderboards from $1, free People&apos;s Choice voting, 1v1 creator battles, and a storefront where you keep 95–99% of every sale.
              </p>
            </div>

            <div className="lg:col-span-5 flex flex-col items-stretch sm:items-start lg:items-end gap-3.5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 w-full sm:w-auto">
                <Link
                  href="/promote"
                  className="group inline-flex h-11 sm:h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 sm:px-6 text-[13.5px] font-bold text-white transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 active:scale-[0.98]"
                  style={{
                    backgroundColor: "var(--accent)",
                    boxShadow:
                      "inset 0 1px 0 rgba(255,255,255,0.22), 0 12px 26px -12px var(--accent)",
                  }}
                >
                  <span>Promote · from $1</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
                <Link
                  href="/sell"
                  className="group inline-flex h-11 sm:h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--bg)] px-5 text-[13.5px] font-semibold text-[var(--fg)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--accent)]/45 hover:bg-[var(--surface-muted)] active:scale-[0.98]"
                >
                  <span>Open Free Store</span>
                </Link>
              </div>
              <p className="text-[11.5px] text-[var(--fg-muted)] sm:text-left lg:text-right">
                Paid &amp; free rankings stay strictly separate ·{" "}
                <button
                  type="button"
                  onClick={() => setGuideOpen(true)}
                  className="font-semibold text-[var(--fg)] underline decoration-[var(--border)] underline-offset-4 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)] cursor-pointer"
                >
                  How it works
                </button>
              </p>
            </div>
          </div>

          {/* ── Band 2: Brand Anchor & 4-Column Architectural Directory ── */}
          <div className="grid grid-cols-2 gap-x-8 gap-y-10 py-12 sm:py-14 lg:grid-cols-12">
            {/* Brand & Utility Column */}
            <div className="col-span-2 lg:col-span-4 flex flex-col justify-between gap-6 lg:pr-8">
              <div className="space-y-4">
                <FooterBrandMark />
                <p className="max-w-[300px] text-[13px] leading-relaxed text-[var(--fg-muted)]">
                  The global discovery leaderboard, free voting arena, gallery, community hub, and digital storefront built for creators and brands.
                </p>

                {/* Dual-action direct contact pill */}
                <div className="inline-flex items-center overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)]">
                  <a
                    href={`mailto:${BRAND.supportEmail}`}
                    className="inline-flex items-center gap-2 px-3.5 py-2 text-[12px] font-medium text-[var(--fg)] transition-colors hover:bg-[var(--surface-muted)]"
                  >
                    <Mail className="h-3.5 w-3.5 text-[var(--accent)] dark:text-[color-mix(in_srgb,var(--accent)_50%,white)]" />
                    <span>{BRAND.supportEmail}</span>
                  </a>
                  <button
                    type="button"
                    onClick={copySupportEmail}
                    aria-label={copiedEmail ? "Email copied" : "Copy support email"}
                    title={copiedEmail ? "Copied!" : "Copy email"}
                    className="inline-flex h-full items-center justify-center border-l border-[var(--border)] px-2.5 py-2 text-[var(--fg-muted)] transition-colors hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    {copiedEmail ? (
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="space-y-2.5">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[var(--fg-muted)]">
                  Mobile Apps
                </p>
                <AppDownloadButtons variant="footer" />
              </div>
            </div>

            {/* 4 Balanced Architectural Directory Columns */}
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title} className="col-span-1 lg:col-span-2 space-y-4">
                <div className="flex items-center gap-2 border-b border-[var(--border)] pb-2.5">
                  <span className="font-mono text-[10.5px] font-semibold tabular-nums text-[var(--accent)] opacity-85 dark:text-[color-mix(in_srgb,var(--accent)_48%,white)]">
                    {col.index}
                  </span>
                  <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--fg)]">
                    {col.title}
                  </h3>
                </div>
                <ul className="space-y-2.5">
                  {col.links.map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="group inline-flex items-center gap-1 text-[13px] font-medium text-[var(--fg-muted)] transition-colors duration-150 hover:text-[var(--accent)]"
                      >
                        <span>{item.label}</span>
                        <ArrowUpRight className="h-3 w-3 -translate-x-1 opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-75" />
                      </Link>
                    </li>
                  ))}
                  {col.title === "Support" && (
                    <li>
                      <button
                        type="button"
                        onClick={() => setGuideOpen(true)}
                        className="group inline-flex items-center gap-1 text-[13px] font-medium text-[var(--fg-muted)] transition-colors duration-150 hover:text-[var(--accent)] cursor-pointer"
                      >
                        <span>How It Works</span>
                        <ArrowUpRight className="h-3 w-3 -translate-x-1 opacity-0 transition-all duration-150 group-hover:translate-x-0 group-hover:opacity-75" />
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>

          {/* ── Band 3: Status, Handle & Social Grid ── */}
          <div className="flex flex-col gap-5 border-t border-[var(--border)] py-6 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>All systems operational</span>
              </span>
              <button
                type="button"
                onClick={copySocialHandle}
                title={`Copy @${BRAND.socialHandle}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 font-mono text-[11px] font-semibold text-[var(--fg-secondary)] transition-colors hover:border-[var(--accent)]/50 hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <span>{copiedHandle ? "Copied!" : `@${BRAND.socialHandle}`}</span>
                {copiedHandle ? (
                  <Check className="h-3 w-3 text-emerald-500" />
                ) : (
                  <Copy className="h-3 w-3 opacity-60" />
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {BRAND.socialLinks.map((social) => (
                <a
                  key={social.id}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`${social.label} · ${social.handle}`}
                  aria-label={`Degepe on ${social.label} (${social.handle})`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] transition-all duration-200 hover:-translate-y-0.5 hover:border-transparent hover:text-white hover:shadow-md"
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = social.color;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = "";
                  }}
                >
                  <SocialBrandIcon id={social.id} className="h-[15px] w-[15px]" />
                </a>
              ))}
            </div>
          </div>

          {/* ── Band 4: Signature Monumental Logo Wordmark ── */}
          <div
            aria-hidden="true"
            className="group relative flex items-center justify-center select-none overflow-hidden pt-6 pb-3 sm:pt-8 sm:pb-4"
          >
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-24 opacity-55 transition-opacity duration-500 group-hover:opacity-90"
              style={{
                background:
                  "radial-gradient(50% 100% at 50% 100%, color-mix(in srgb, var(--accent) 18%, transparent) 0%, transparent 75%)",
              }}
            />
            <div
              className="relative w-full max-w-[1040px] aspect-[2000/598] transition-all duration-500"
              style={{
                backgroundImage:
                  "linear-gradient(180deg, color-mix(in srgb, var(--accent) 24%, color-mix(in srgb, var(--fg) 14%, transparent)) 0%, color-mix(in srgb, var(--fg) 6%, transparent) 78%, transparent 100%)",
                WebkitMaskImage: "url(/degepe-logo-uploaded.png)",
                maskImage: "url(/degepe-logo-uploaded.png)",
                WebkitMaskSize: "contain",
                maskSize: "contain",
                WebkitMaskRepeat: "no-repeat",
                maskRepeat: "no-repeat",
                WebkitMaskPosition: "center",
                maskPosition: "center",
              }}
            />
          </div>

          {/* ── Band 5: Legal Rail, Sponsored Disclosure & Colophon ── */}
          <div className="space-y-4 border-t border-[var(--border)] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <nav aria-label="Legal and policies" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px]">
                {LEGAL_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="font-medium text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)]"
                  >
                    {item.label}
                  </Link>
                ))}
                <button
                  type="button"
                  onClick={openCookiePreferences}
                  className="font-medium text-[var(--fg-muted)] transition-colors hover:text-[var(--fg)] cursor-pointer"
                >
                  Cookie Settings
                </button>
              </nav>

              <button
                type="button"
                onClick={scrollToTop}
                className="group inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-[11px] font-semibold text-[var(--fg-secondary)] transition-all hover:border-[var(--accent)]/45 hover:bg-[var(--surface-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <span>Back to top</span>
                <ArrowUp className="h-3 w-3 transition-transform duration-200 group-hover:-translate-y-0.5" />
              </button>
            </div>

            <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 px-3.5 py-2.5 text-[10.5px] sm:text-[11px] leading-relaxed text-[var(--fg-muted)]">
              <strong className="font-semibold text-[var(--fg)]">Sponsored Disclosure:</strong> Leaderboard positions across Daily, Weekly, Monthly, and 3 Months (90 days · $1+ min) arenas reflect confirmed paid promotional spend — never independent endorsements or guarantees of followers/earnings. Active sponsored channels are excluded from People&apos;s Choice — Free and auto-shift to Free on expiry.
            </div>

            <div className="flex flex-col items-center justify-between gap-2 pt-1 text-[11.5px] text-[var(--fg-muted)] sm:flex-row">
              <span>
                {b.copyrightText && !/sapcod/i.test(b.copyrightText)
                  ? b.copyrightText
                  : "© 2027 Degepe. All rights reserved."}
              </span>
              <span className="font-mono text-[10.5px] tracking-wide text-[var(--fg-muted)]">
                {BRAND.domain} · {BRAND.operatorCountry} · {BRAND.baseCurrency}
              </span>
            </div>
          </div>
        </div>
      </footer>

      {/* Floating "How it works" Tab Docked Flush to Bottom (portaled outside #cr-app-shell so fixed positioning is never trapped) */}
      {portalMounted && !hideFabForever && createPortal(
        <button
          type="button"
          onClick={() => setGuideOpen(true)}
          aria-label="Open How it works visual guide"
          aria-hidden={footerInView}
          tabIndex={footerInView ? -1 : 0}
          className={`group fixed bottom-[60px] md:bottom-0 right-2 md:right-6 z-[95] inline-flex items-center gap-1.5 rounded-t-xl rounded-b-none border border-b-0 border-[var(--accent)]/45 bg-[var(--surface)]/95 backdrop-blur-md px-3 py-1.5 md:px-4 md:py-2 text-[11px] md:text-xs font-extrabold text-[var(--fg)] shadow-[0_-4px_18px_rgba(0,0,0,0.14)] transition-all duration-300 hover:border-[var(--accent)] hover:bg-[var(--surface)] cursor-pointer ${
            footerInView ? "translate-y-full opacity-0 pointer-events-none" : "translate-y-0 opacity-100"
          }`}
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
        </button>,
        document.body
      )}

      {/* Single-Screen Zero-Scroll "How it works" Overlay (portaled to document.body above Stack Recede shell) */}
      {portalMounted && guideOpen && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label="How Degepe Works — Visual Guide"
          onClick={() => closeGuide(false)}
          className="fixed inset-0 z-[140] flex items-center justify-center bg-[#0B1221]/70 dark:bg-black/85 backdrop-blur-sm p-2 md:p-4 cr-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[calc(var(--vvh,100dvh)-16px)] md:h-auto max-h-[calc(var(--vvh,100dvh)-16px)] md:max-h-[92dvh] w-full max-w-[1060px] flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl cr-modal-pop"
          >
            <div
              className="shrink-0 flex items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] px-3.5 py-2.5 md:px-5 md:py-3"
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
        </div>,
        document.body
      )}
    </>
  );
}
