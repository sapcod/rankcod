import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export const metadata = { title: "Acceptable Use Policy" };

export default function AcceptableUsePage() {
  return (
    <LegalPageShell
      title="Acceptable Use Policy"
      subtitle={`Standards for safe, lawful, and respectful use of ${BRAND.name}.`}
      badge="Acceptable Use"
      showLegalNotice
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">Prohibited Uses</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Scams, phishing, malware, ransomware, or obfuscated/shortened malicious redirects.</li>
          <li>Impersonating creators, public figures, companies, or government bodies.</li>
          <li>Selling or advertising artificial followers, likes, views, subscribers, or bot engagement.</li>
          <li>Child exploitation, adult sexual content, terrorism, hate speech, harassment, or doxxing.</li>
          <li>Illegal gambling, lotteries, unauthorized investment advice, or fraudulent fundraising.</li>
          <li>Scraping private data, bypassing rate limits, click fraud, or automated payment replay attacks.</li>
        </ul>
      </section>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-2">
        <h2 className="text-lg font-bold text-[var(--fg)]">Enforcement</h2>
        <p>Violations may result in immediate listing suspension, content removal, blocking of future submissions from the domain, and permanent account termination. Every enforcement decision is logged in our audit trail with an appeal option via support.</p>
      </section>
    </LegalPageShell>
  );
}
