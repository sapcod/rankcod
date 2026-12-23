"use client";

import Link from "next/link";
import { BRAND } from "@/config/brand";

const FOOTER_ITEMS = [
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
  function openCookiePreferences() {
    window.dispatchEvent(new CustomEvent("crestrank-open-cookies"));
  }

  return (
    <footer className="mt-16 border-t border-[var(--border)] bg-[var(--bg)] py-10">
      <div className="mx-auto max-w-4xl px-4 text-center space-y-3 sm:px-6">
        <p className="text-xs font-medium text-[var(--fg-muted)]">
          {BRAND.name} · Paid promotional discovery platform · Operated from {BRAND.operatorCountry} · Base currency {BRAND.baseCurrency}
        </p>

        <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1.5 text-xs text-[var(--fg-muted)]">
          {FOOTER_ITEMS.map((item) => (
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

        <p className="text-[11px] text-[var(--fg-muted)]/80">
          Sponsored Disclosure: Leaderboard positions reflect confirmed paid promotional bids, not independent quality endorsements or guarantees of followers/conversions.
        </p>
      </div>
    </footer>
  );
}
