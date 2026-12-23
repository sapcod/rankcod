import { LegalPageShell } from "@/components/legal-page-shell";

export const metadata = { title: "Transparency & Ranking Methodology" };

export default function MethodologyPage() {
  return (
    <LegalPageShell
      title="Transparency & Ranking Methodology"
      subtitle="Exact, deterministic formula explaining how paid leaderboard positions and organic discovery signals work."
      badge="Ranking Transparency"
    >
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
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-2">
        <h2 className="text-lg font-bold text-[var(--fg)]">Organic Discovery Separation</h2>
        <p>Organic trending discovery is strictly separate from paid spend. Paid bids never boost organic trending scores, and the highest-paying profile is never described as objectively &ldquo;best&rdquo; or &ldquo;most popular.&rdquo;</p>
      </section>
    </LegalPageShell>
  );
}
