"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Sparkles, X } from "lucide-react";
import { useEcosystemStore } from "@/lib/ecosystem-store";
import { AppDownloadButtons } from "@/components/app-download-buttons";
import { HomepageVisualOverview } from "@/components/visual-info-guide";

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
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    if (!guideOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setGuideOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [guideOpen]);

  function openCookiePreferences() {
    window.dispatchEvent(new CustomEvent("crestrank-open-cookies"));
  }

  return (
    <>
      <footer className="mt-16 w-full border-t border-[var(--border)] bg-[var(--bg)] py-10">
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 text-center space-y-4">
          {/* Desktop App Download Buttons (mobile shows inside menu toggle) */}
          <div className="hidden md:flex justify-center pb-1">
            <div className="w-full max-w-md">
              <AppDownloadButtons variant="drawer" />
            </div>
          </div>

          {/* Animated "How it works" Button — Opens Bottom Visual Guide Sheet */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setGuideOpen(true)}
              className="group relative inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/40 bg-[var(--surface)] px-5 py-2 text-xs font-extrabold text-[var(--fg)] shadow-xs transition-all hover:scale-105 hover:border-[var(--accent)] hover:shadow-md cursor-pointer"
            >
              <span
                aria-hidden="true"
                className="relative flex h-2 w-2"
              >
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

      {/* Bottom-Sheet Visual Guide Drawer (Desktop & Mobile Responsive) */}
      {guideOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="How Degepe Works — Complete Visual Guide"
          onClick={() => setGuideOpen(false)}
          className="fixed inset-0 z-[140] flex items-end justify-center bg-[#0B1221]/65 dark:bg-black/80 backdrop-blur-sm cr-backdrop-in"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[88vh] w-full max-w-[1160px] flex-col overflow-hidden rounded-t-3xl border border-b-0 border-[var(--border)] bg-[var(--bg)] shadow-2xl animate-in slide-in-from-bottom duration-300"
          >
            {/* Top Handle + Sticky Close Header */}
            <div className="shrink-0 flex items-center justify-between gap-3 border-b border-[var(--border)] bg-[var(--surface)] px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4" style={{ color: "var(--accent)" }} />
                <span className="text-xs sm:text-sm font-extrabold text-[var(--fg)]">
                  How Degepe Works — Complete Visual Guide
                </span>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Close visual guide"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Scrollable Guide Body */}
            <div className="overflow-y-auto pb-6">
              <HomepageVisualOverview />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
