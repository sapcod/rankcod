import Link from "next/link";
import { BRAND } from "@/config/brand";
import {
  AEO_LAST_UPDATED,
  DEGEPE_ARENA_COMPARISON,
  DEGEPE_HOME_FAQS,
  DEGEPE_ROLE_SOLUTIONS_TABLE,
  buildFaqJsonLd,
} from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";
import { EcosystemPainPoints } from "@/components/ecosystem-pain-points";

export function HomeAeoSection() {
  return (
    <section
      aria-label={`About ${BRAND.name}, Real-World Solutions & Frequently Asked Questions`}
      className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 pb-14 pt-4 space-y-8"
    >
      <JsonLd data={buildFaqJsonLd(DEGEPE_HOME_FAQS)} />

      {/* Interactive Real-World Pain Points Solved (Creators · Businesses · Agencies) */}
      <EcosystemPainPoints />

      {/* Direct Answer / Inverted-Pyramid Block for Google AI Overviews, ChatGPT & Perplexity */}
      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[var(--fg)]">
            What is {BRAND.name}? — Practical Overview &amp; Arena Guide
          </h2>
          <span className="text-[11px] font-medium text-[var(--fg-muted)]">
            Last verified <time dateTime={AEO_LAST_UPDATED}>{AEO_LAST_UPDATED}</time>
          </span>
        </div>

        <p className="text-sm text-[var(--fg-muted)] leading-relaxed max-w-4xl">
          <strong className="text-[var(--fg)]">{BRAND.name}</strong> ({BRAND.domain}) is a global creator discovery platform, free voting arena, digital storefront ecosystem, and escrow-backed collaboration hub. Creators, startups, and websites can claim transparent <strong className="text-[var(--fg)]">Sponsored</strong> leaderboard positions starting at <strong className="text-[var(--fg)]">$1.00 USD</strong> — strictly separated from 100% free <strong className="text-[var(--fg)]">People&apos;s Choice</strong> rankings and anti-bot <strong className="text-[var(--fg)]">1v1 Creator Battles</strong>. Creators sell digital products and courses directly from{" "}
          <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-xs">/bio/handle</code> and{" "}
          <code className="rounded bg-[var(--surface-muted)] px-1.5 py-0.5 text-xs">/store/handle</code> while keeping <strong className="text-[var(--fg)]">95%–99%</strong> of eligible sales.
        </p>

        {/* Creator / Business / Agency Problem→Solution Semantic Table */}
        <div className="space-y-2">
          <h3 className="text-sm font-extrabold text-[var(--fg)]">
            Who {BRAND.name} Helps &amp; What It Fixes
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-[var(--border)]">
            <table className="w-full min-w-[620px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60 text-[var(--fg)]">
                  <th className="px-4 py-2.5 font-bold">Audience</th>
                  <th className="px-4 py-2.5 font-bold">Core Problems Solved</th>
                  <th className="px-4 py-2.5 font-bold">Degepe Feature</th>
                  <th className="px-4 py-2.5 font-bold">Explore</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-[var(--fg-muted)]">
                {DEGEPE_ROLE_SOLUTIONS_TABLE.map((row) => (
                  <tr key={row.audience} className="hover:bg-[var(--surface-muted)]/30">
                    <td className="px-4 py-2.5 font-bold text-[var(--fg)] whitespace-nowrap">
                      {row.audience}
                    </td>
                    <td className="px-4 py-2.5">{row.topProblems}</td>
                    <td className="px-4 py-2.5 text-[var(--fg)]">{row.degepeSolution}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <Link
                        href={row.keyPage}
                        className="font-bold hover:underline"
                        style={{ color: "var(--accent)" }}
                      >
                        {row.keyPage} →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Structured Arena Comparison Table for Google Featured Snippets & AI Engines */}
        <div className="space-y-2">
          <h3 className="text-sm font-extrabold text-[var(--fg)]">
            Leaderboard Arenas &amp; Separation Rules
          </h3>
          <div className="overflow-x-auto rounded-2xl border border-[var(--border)]">
            <table className="w-full min-w-[600px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-muted)]/60 text-[var(--fg)]">
                  <th className="px-4 py-2.5 font-bold">Leaderboard Arena</th>
                  <th className="px-4 py-2.5 font-bold">Cycle Duration</th>
                  <th className="px-4 py-2.5 font-bold">Minimum Entry</th>
                  <th className="px-4 py-2.5 font-bold">Max #1 Hold</th>
                  <th className="px-4 py-2.5 font-bold">Separation Rule</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)] text-[var(--fg-muted)]">
                {DEGEPE_ARENA_COMPARISON.map((row) => (
                  <tr key={row.arena} className="hover:bg-[var(--surface-muted)]/30">
                    <td className="px-4 py-2.5 font-semibold text-[var(--fg)]">{row.arena}</td>
                    <td className="px-4 py-2.5">{row.duration}</td>
                    <td className="px-4 py-2.5 font-medium text-[var(--fg)]">{row.minBid}</td>
                    <td className="px-4 py-2.5">{row.maxHold}</td>
                    <td className="px-4 py-2.5">{row.separation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Hub Links for Crawl Depth */}
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          {[
            { href: "/leaderboard", label: "Global Leaderboard" },
            { href: "/sell", label: "Sell Digital Products" },
            { href: "/battles", label: "Free Creator Battles" },
            { href: "/brands", label: "For Businesses" },
            { href: "/agencies", label: "For Agencies" },
            { href: "/creators", label: "Discover Creators" },
            { href: "/categories", label: "All 32+ Categories" },
            { href: "/platforms", label: "Supported Platforms" },
            { href: "/methodology", label: "Ranking Formula" },
            { href: "/how-it-works", label: "How It Works" },
            { href: "/faq", label: "Full FAQ" },
          ].map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1.5 text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Visible FAQ Accordion Matching FAQPage JSON-LD */}
      <div className="space-y-3">
        <h2 className="text-lg font-extrabold tracking-tight text-[var(--fg)] px-0.5">
          Frequently Asked Questions
        </h2>
        <div className="grid gap-3 md:grid-cols-2">
          {DEGEPE_HOME_FAQS.map((item) => (
            <details
              key={item.q}
              className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 open:border-[var(--accent)]/50"
            >
              <summary className="cursor-pointer list-none flex items-center justify-between gap-2 text-sm font-bold text-[var(--fg)]">
                <span>{item.q}</span>
                <span className="text-[var(--fg-muted)] group-open:rotate-45 transition-transform text-base leading-none">
                  +
                </span>
              </summary>
              <p className="mt-2.5 text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
