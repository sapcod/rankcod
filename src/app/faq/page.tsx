import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { FaqExplorer } from "@/components/faq-explorer";
import { JsonLd } from "@/components/json-ld";
import { BRAND } from "@/config/brand";
import {
  ALL_FAQ_ITEMS,
  FAQ_SEGMENTS,
  TOTAL_FAQ_COUNT,
  TOTAL_FAQ_SEGMENTS,
} from "@/data/faq-data";
import {
  AEO_LAST_UPDATED,
  buildBreadcrumbJsonLd,
  buildCollectionPageJsonLd,
  buildFaqJsonLd,
} from "@/lib/aeo";
import { buildPageMetadata } from "@/lib/seo";

const FAQ_TITLE = "Frequently Asked Questions (FAQ)";
const FAQ_DESCRIPTION = `Direct, short answers across all ${TOTAL_FAQ_SEGMENTS} ${BRAND.name} segments (${TOTAL_FAQ_COUNT} FAQs): leaderboards, bidding, People's Choice voting, Creator Battles, digital product selling, Bio plans, CPC ads, brands, agencies, payments, refunds, security, and privacy.`;

export const metadata = buildPageMetadata({
  title: FAQ_TITLE,
  description: FAQ_DESCRIPTION,
  path: "/faq",
  badge: "HELP CENTER · FAQ",
  variant: "legal",
  meta: [`${TOTAL_FAQ_SEGMENTS} Segments`, `${TOTAL_FAQ_COUNT} Short Answers`, "SEO & AEO Ready"],
  keywords: [
    "Degepe FAQ",
    "Degepe help center",
    "sponsored leaderboard FAQ",
    "People's Choice voting rules",
    "Creator Battles FAQ",
    "sell digital products Degepe",
    "Creator Studio fees",
    "Degepe Bio plans",
    "Degepe CPC ads FAQ",
    "Degepe agency plans",
    "Degepe refund policy",
    "Degepe privacy and security",
  ],
});

const HELP_LINKS = [
  { label: "Rules", href: "/rules" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "Methodology", href: "/methodology" },
  { label: "Battle Rules", href: "/battle-rules" },
  { label: "Voting Policy", href: "/voting-policy" },
  { label: "Refund Policy", href: "/refund-policy" },
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
  { label: "Security", href: "/security" },
  { label: "Grievance", href: "/grievance" },
  { label: "Report Abuse", href: "/report-abuse" },
  { label: "Contact", href: "/contact" },
];

export default function FaqPage() {
  return (
    <main className="mx-auto w-full max-w-[1200px] px-4 py-10 sm:px-6 sm:py-14 space-y-10">
      <JsonLd data={buildFaqJsonLd(ALL_FAQ_ITEMS)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "FAQ", path: "/faq" },
        ])}
      />
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: `${BRAND.name} — ${FAQ_TITLE}`,
          description: FAQ_DESCRIPTION,
          path: "/faq",
        })}
      />

      {/* Minimal Premium Header */}
      <header className="space-y-4 border-b border-[var(--border)] pb-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to {BRAND.name}
        </Link>

        <div className="space-y-2.5">
          <p
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--accent)" }}
          >
            Help Center
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--fg)] sm:text-4xl">
            Frequently Asked Questions
          </h1>
          <p className="max-w-2xl text-sm sm:text-base text-[var(--fg-muted)] leading-relaxed">
            Short, direct answers for every feature, plan, rule, and policy on {BRAND.name}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--fg-muted)] pt-1">
          <span>
            <strong className="font-semibold text-[var(--fg)]">{TOTAL_FAQ_SEGMENTS}</strong> segments
          </span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span>
            <strong className="font-semibold text-[var(--fg)]">{TOTAL_FAQ_COUNT}</strong> concise answers
          </span>
          <span aria-hidden="true" className="opacity-40">
            ·
          </span>
          <span>
            Updated{" "}
            <time dateTime={AEO_LAST_UPDATED} className="font-medium text-[var(--fg)]">
              {AEO_LAST_UPDATED}
            </time>
          </span>
        </div>
      </header>

      {/* Interactive Segment Filter + Search + SSR-Complete Accordions */}
      <FaqExplorer segments={FAQ_SEGMENTS} />

      {/* Calm Support Callout */}
      <section
        aria-label="Need more help"
        className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-6 py-6 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="space-y-1">
          <h2 className="text-base font-bold text-[var(--fg)]">Still have a question?</h2>
          <p className="text-xs sm:text-sm text-[var(--fg-muted)]">
            Reach our support, billing, privacy, or grievance desk directly.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={`mailto:${BRAND.supportEmail}`}
            className="inline-flex h-10 items-center gap-2 rounded-xl px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--fg)" }}
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            {BRAND.supportEmail}
          </a>
          <Link
            href="/contact"
            className="inline-flex h-10 items-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-4 text-xs font-semibold text-[var(--fg)] hover:border-[var(--accent)] transition-colors"
          >
            Contact Page
          </Link>
        </div>
      </section>

      {/* Compact Related Policy Links */}
      <footer className="border-t border-[var(--border)] pt-6">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--fg-muted)]">
          Policies &amp; Guides
        </p>
        <div className="flex flex-wrap gap-2">
          {HELP_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--fg-muted)] hover:border-[var(--accent)]/60 hover:text-[var(--fg)] transition-colors"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </footer>
    </main>
  );
}
