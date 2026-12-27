"use client";

import Link from "next/link";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { AppDownloadButtons } from "@/components/app-download-buttons";

const ECOSYSTEM_LINKS = [
  { label: "Ecosystem Hub", href: "/ecosystem" },
  { label: "Challenges", href: "/challenges" },
  { label: "Launchpad", href: "/launchpad" },
  { label: "Marketplace", href: "/marketplace" },
  { label: "Collaborations", href: "/collaborations" },
  { label: "Jobs", href: "/jobs" },
  { label: "Academy", href: "/academy" },
  { label: "Events", href: "/events" },
  { label: "Community", href: "/community" },
  { label: "AI Tools", href: "/ai-assistant" },
  { label: "Compare", href: "/compare" },
  { label: "Awards", href: "/awards" },
];

const LEGAL_ITEMS = [
  { label: "Rules", href: "/rules" },
  { label: "FAQ", href: "/faq" },
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
  { label: "Cookies", href: "/cookies" },
  { label: "Refund Policy", href: "/refund-policy" },
  { label: "Winners", href: "/winners" },
  { label: "Report Abuse", href: "/report-abuse" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export function SiteFooter() {
  const { ecosystem } = useEcosystemStore();
  const b = ecosystem.branding;

  function openCookiePreferences() {
    window.dispatchEvent(new CustomEvent("crestrank-open-cookies"));
  }

  return (
    <footer className="mt-16 w-full border-t border-[var(--border)] bg-[var(--bg)] py-10">
      <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 text-center space-y-4">
        {/* Desktop App Download Buttons (mobile shows inside menu toggle) */}
        <div className="hidden md:flex justify-center pb-2">
          <div className="w-full max-w-md">
            <AppDownloadButtons variant="drawer" />
          </div>
        </div>
        {/* Ecosystem Quick Links */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-xs font-bold text-[var(--fg)]">
          {ECOSYSTEM_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="hover:underline transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <p className="text-xs font-medium text-[var(--fg-muted)]">
          {b.platformName} · {b.tagline} · Developed by {b.companyName} ({b.operatorCountry}) · Base currency {b.baseCurrency}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-xs text-[var(--fg-muted)]">
          {LEGAL_ITEMS.map((item) => (
            <span key={item.href} className="inline-flex items-center gap-2.5">
              <Link href={item.href} className="hover:text-[var(--fg)] transition-colors">
                {item.label}
              </Link>
              <span aria-hidden="true">·</span>
            </span>
          ))}
          <button
            type="button"
            onClick={openCookiePreferences}
            className="hover:text-[var(--fg)] underline-offset-2 hover:underline transition-colors cursor-pointer"
          >
            Cookie Settings
          </button>
        </div>

        <p className="mx-auto max-w-4xl text-[11px] text-[var(--fg-muted)]/85 leading-relaxed">
          Sponsored Disclosure: Leaderboard positions, display banners, and CPC Featured cards reflect paid promotional spend — never independent endorsements, guarantees of followers/earnings, or bias in free People&apos;s Choice votes, Growth Score, Creator Battles, Challenges, or Organic Discovery.
        </p>
        <p className="text-[11px] text-[var(--fg-muted)]/75">{b.copyrightText}</p>
      </div>
    </footer>
  );
}
