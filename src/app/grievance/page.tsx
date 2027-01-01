import { LegalPageShell } from "@/components/legal-page-shell";
import { GrievanceAppealForm } from "@/components/grievance-form";
import { BRAND } from "@/config/brand";

export const metadata = { title: "Grievance Redressal Policy" };

export default function GrievancePage() {
  return (
    <LegalPageShell
      title="Grievance Redressal Policy"
      subtitle="Structured grievance intake aligned with India's IT Rules, Consumer Protection Act, and DPDP Act 2023 principles."
      badge="India IT Rules · DPDP"
      showLegalNotice
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">Grievance Officer Contact</h2>
        <p><strong>Email:</strong> {BRAND.supportEmail} (Subject: &ldquo;Grievance Redressal&rdquo;)</p>
        <p><strong>Officer Name &amp; Registered Office Address:</strong> To be published upon final legal registration prior to live production launch (we never invent placeholder registration numbers or officer identities).</p>
      </section>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-2">
        <h2 className="text-lg font-bold text-[var(--fg)]">Response Workflow</h2>
        <p>Grievances receive an acknowledgement target within 24 hours and substantive resolution within statutory timelines applicable to the nature of the complaint (content takedown, billing dispute, or privacy request).</p>
      </section>
      <GrievanceAppealForm />
    </LegalPageShell>
  );
}
