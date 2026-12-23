import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export const metadata = { title: "Intellectual Property & Takedown Policy" };

export default function IpPolicyPage() {
  return (
    <LegalPageShell
      title="Intellectual Property & Takedown Policy"
      subtitle="How we handle copyright, trademark, and impersonation takedown requests."
      badge="Copyright & IP"
      showLegalNotice
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">Submitting a Takedown Notice</h2>
        <p>If you believe a listing infringes your copyright or trademark, email <strong>{BRAND.supportEmail}</strong> (Subject: &ldquo;IP / Takedown Notice&rdquo;) with:</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Your full name, organization, and verifiable contact email.</li>
          <li>Proof of ownership or authorization to act on behalf of the rights holder.</li>
          <li>The exact listing URL on {BRAND.domain}.</li>
          <li>A clear statement of the alleged infringement.</li>
        </ul>
        <p>Verified infringing listings are suspended promptly and blocked from receiving further bids.</p>
      </section>
    </LegalPageShell>
  );
}
