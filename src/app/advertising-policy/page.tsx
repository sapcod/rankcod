import { LegalPageShell } from "@/components/legal-page-shell";

export const metadata = { title: "Advertising Policy" };

export default function AdvertisingPolicyPage() {
  return (
    <LegalPageShell
      title="Advertising Policy"
      subtitle="All paid leaderboard placements and display banners must follow truthful, lawful advertising standards."
      badge="Advertising Standards"
      showLegalNotice
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">Core Requirements</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Every paid listing and banner must carry a clear &ldquo;Sponsored&rdquo; label.</li>
          <li>Advertised URLs must resolve to the disclosed public destination with no deceptive redirects.</li>
          <li>Claims must be honest and verifiable — no misleading financial returns or false medical cures.</li>
          <li>Outbound paid links carry <code>rel=&quot;sponsored&quot;</code> and are never marketed as SEO backlinks.</li>
        </ul>
      </section>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-2">
        <h2 className="text-lg font-bold text-[var(--fg)]">Restricted &amp; Disabled-by-Default Categories</h2>
        <p>Political advertising, real-money gambling, adult content, speculative crypto/token promotions, and high-risk financial products are disabled by default and require explicit jurisdiction-specific compliance approval before any paid campaign may run.</p>
      </section>
    </LegalPageShell>
  );
}
