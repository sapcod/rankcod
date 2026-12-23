import { LegalPageShell } from "@/components/legal-page-shell";

export const metadata = { title: "Supported Countries & Payment Availability" };

export default function SupportedCountriesPage() {
  return (
    <LegalPageShell
      title="Supported Countries & Payment Eligibility"
      subtitle="Global availability depends on applicable sanctions, local advertising laws, and payment provider eligibility for India-domiciled merchants."
      badge="Global Availability"
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">Checkout Currencies (Configurable)</h2>
        <p>Authoritative leaderboard records are always stored in USD integer cents. Supported local checkout currencies in sandbox mode include:</p>
        <div className="flex flex-wrap gap-2 pt-1">
          {["USD (Base)", "INR", "EUR", "GBP", "CAD", "AUD"].map((c) => (
            <span key={c} className="rounded-full bg-[var(--surface-muted)] px-3 py-1 text-xs font-semibold text-[var(--fg)]">
              {c}
            </span>
          ))}
        </div>
      </section>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-2">
        <h2 className="text-lg font-bold text-[var(--fg)]">Restricted Jurisdictions</h2>
        <p>Regions subject to applicable international sanctions, export restrictions, or payment gateway prohibitions are automatically disabled via the database-driven <code>restricted_countries</code> configuration.</p>
      </section>
    </LegalPageShell>
  );
}
