import { LegalPageShell } from "@/components/legal-page-shell";
import { JsonLd } from "@/components/json-ld";
import { BRAND } from "@/config/brand";
import { buildPageMetadata } from "@/lib/seo";
import {
  AEO_LAST_UPDATED,
  DEGEPE_ARENA_COMPARISON,
  buildBreadcrumbJsonLd,
  buildTechArticleJsonLd,
} from "@/lib/aeo";

const title = "Transparency & Ranking Methodology";
const description = `Exact deterministic formula explaining how ${BRAND.name}'s paid Sponsored leaderboard positions, tie-breakers, and organic People's Choice discovery stay separate.`;

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/methodology",
  badge: "RANKING TRANSPARENCY",
  variant: "legal",
  keywords: ["ranking methodology", "Degepe formula", "sponsored ranking transparency", "tie breaker rules"],
});

export default function MethodologyPage() {
  return (
    <LegalPageShell
      title={title}
      subtitle="Exact, deterministic formula explaining how paid leaderboard positions and organic discovery signals work."
      badge="Ranking Transparency"
    >
      <JsonLd data={buildTechArticleJsonLd({ title, description, path: "/methodology" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Methodology", path: "/methodology" },
        ])}
      />
      <p className="text-xs text-[var(--fg-muted)]">
        Last updated: <time dateTime={AEO_LAST_UPDATED}>{AEO_LAST_UPDATED}</time>
      </p>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">Paid Leaderboard Ranking Formula</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li><strong>Required Target Balance</strong> = Target profile&rsquo;s eligible promotional balance + $1.00 USD.</li>
          <li><strong>Required Additional Payment</strong> = Required Target Balance − your existing eligible balance in the same competition and period.</li>
          <li><strong>Primary Sort:</strong> Confirmed USD promotional balance (integer cents), descending.</li>
          <li><strong>Tie-Breaker 1:</strong> Earliest confirmed payment timestamp (UTC), ascending.</li>
          <li><strong>Tie-Breaker 2:</strong> Stable database entry UUID, ascending.</li>
          <li><strong>Exclusions:</strong> Failed, unconfirmed, refunded, or suspended entries are excluded. Taxes and gateway fees never increase ranking balance.</li>
        </ul>
      </section>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">Arena Comparison &amp; Separation</h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--fg)]">
                <th className="py-2 pr-3 font-bold">Arena</th>
                <th className="py-2 pr-3 font-bold">Duration</th>
                <th className="py-2 pr-3 font-bold">Min Entry</th>
                <th className="py-2 pr-3 font-bold">Max #1 Hold</th>
                <th className="py-2 font-bold">Separation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] text-[var(--fg-muted)]">
              {DEGEPE_ARENA_COMPARISON.map((row) => (
                <tr key={row.arena}>
                  <td className="py-2 pr-3 font-semibold text-[var(--fg)]">{row.arena}</td>
                  <td className="py-2 pr-3">{row.duration}</td>
                  <td className="py-2 pr-3">{row.minBid}</td>
                  <td className="py-2 pr-3">{row.maxHold}</td>
                  <td className="py-2">{row.separation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-2">
        <h2 className="text-lg font-bold text-[var(--fg)]">Organic Discovery Separation</h2>
        <p>Organic trending discovery, People&rsquo;s Choice free votes, 1v1 Creator Battles, and Creator Growth Score are strictly separate from paid spend. Paid bids never boost organic rankings, and the highest-paying profile is never described as objectively &ldquo;best&rdquo; or &ldquo;most popular.&rdquo;</p>
      </section>
    </LegalPageShell>
  );
}
