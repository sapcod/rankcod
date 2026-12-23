import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export const metadata = { title: "Security Disclosure Policy" };

export default function SecurityPage() {
  return (
    <LegalPageShell
      title="Security Disclosure Policy"
      subtitle={`How security researchers can responsibly report vulnerabilities affecting ${BRAND.name}.`}
      badge="Responsible Disclosure"
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">Key Security Controls</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Password hashing (`bcryptjs`), HTTP-only secure cookies, and role-based access control (RBAC).</li>
          <li>Strict Zod schema validation, SSRF-safe URL checking, and blocked-domain screening.</li>
          <li>HMAC-SHA256 webhook verification, replay protection, idempotency keys, and PostgreSQL row-level locking.</li>
          <li>No raw card numbers or CVV data are ever processed or stored on our servers.</li>
        </ul>
      </section>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-2">
        <h2 className="text-lg font-bold text-[var(--fg)]">Reporting a Vulnerability</h2>
        <p>Email <strong>{BRAND.supportEmail}</strong> (Subject: &ldquo;Security Report&rdquo;) with reproduction steps and impact summary. Do not access, modify, or exfiltrate other users&rsquo; data or run destructive denial-of-service tests.</p>
      </section>
    </LegalPageShell>
  );
}
