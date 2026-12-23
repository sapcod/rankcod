import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export const metadata = { title: "Legal Notice & Imprint" };

export default function ImprintPage() {
  return (
    <LegalPageShell
      title="Legal Notice / Imprint"
      subtitle="Operator transparency details. Unverified registration fields are intentionally omitted until officially issued."
      badge="Imprint"
      showLegalNotice
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-2">
        <p><strong>Platform Name:</strong> {BRAND.name}</p>
        <p><strong>Operator Country:</strong> {BRAND.operatorCountry}</p>
        <p><strong>Contact Email:</strong> {BRAND.supportEmail}</p>
        <p><strong>Base Accounting Currency:</strong> {BRAND.baseCurrency}</p>
        <p><strong>Entity Registration / GSTIN / Registered Address:</strong> Pending final corporate &amp; tax verification before live commercial launch. We never display fabricated registration numbers or placeholder legal addresses.</p>
      </section>
    </LegalPageShell>
  );
}
