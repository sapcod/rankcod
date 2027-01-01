import Link from "next/link";
import { LegalPageShell } from "@/components/legal-page-shell";

export const metadata = { title: "Community Guidelines & Safety Charter" };

export default function CommunityGuidelinesPage() {
  return (
    <LegalPageShell
      title="Community Guidelines & Safety Charter"
      subtitle="Standards keeping Degepe's creator community, gallery, and discovery ecosystem safe, transparent, respectful, and globally compliant."
      badge="Compliance Charter v2027.1"
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">1. Expected Conduct &amp; Respect</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--fg-secondary)]">
          <li>Treat every creator, brand, agency, and fan with respect. Zero tolerance for harassment, bullying, hate speech, threats, or doxxing.</li>
          <li>Represent your brand, channel, or website accurately using honest titles, descriptions, and metrics.</li>
          <li>Only submit properties, photos, and media you own or are explicitly authorized to share.</li>
        </ul>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">2. Anti-Spam, Fraud &amp; Vote Integrity</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--fg-secondary)]">
          <li>No spam, mass self-promotion, duplicate threads, engagement pods, or vote manipulation.</li>
          <li>No phishing links, shortened/masked redirect scams, malware, or unsolicited requests for passwords/OTPs.</li>
          <li>Automated filters, rate limits, and moderator reviews protect all community discussions and battles.</li>
        </ul>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">3. Advertising, Sponsorship &amp; AI Disclosures (FTC / ASCI)</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--fg-secondary)]">
          <li>All paid promotions, affiliate links, or brand partnerships must be clearly disclosed using the <strong>#ad / Sponsored Disclosure</strong> toggle.</li>
          <li>AI-generated or heavily AI-assisted visuals and content should be marked using the <strong>AI-Assisted Content</strong> disclosure label.</li>
          <li>Respect copyright, trademarks, and creator intellectual property across community threads and gallery submissions.</li>
        </ul>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">4. Privacy, Safety Controls &amp; Member Rights</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--fg-secondary)]">
          <li>Never post private phone numbers, home addresses, bank details, or personal contact info publicly.</li>
          <li>Members can <strong>mute</strong> or <strong>block</strong> other users, <strong>report</strong> content directly to moderators, and <strong>export their community data (JSON)</strong> anytime inside the Community Hub.</li>
          <li>Participation requires confirming you meet the minimum digital age in your region (13+ or higher as locally required) and accepting the current Guidelines version.</li>
        </ul>
      </section>

      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">5. Enforcement Ladder &amp; Grievance Appeals</h2>
        <p className="text-sm text-[var(--fg-secondary)]">
          All moderation actions are recorded in an internal audit log. Content receiving multiple unique member reports may be temporarily auto-hidden pending review. Violations follow a graduated ladder:
        </p>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-[var(--fg-secondary)]">
          <li><strong>Warning</strong> — Logged notice explaining the guideline violated.</li>
          <li><strong>Temporary Mute</strong> — Short pause from posting/replying (e.g., 24 hours).</li>
          <li><strong>Temporary Suspension</strong> — Extended restriction (e.g., 7 days) for repeat or serious issues.</li>
          <li><strong>Permanent Ban</strong> — Reserved for severe abuse, fraud, hate speech, or repeated violations.</li>
        </ol>
        <p className="text-sm text-[var(--fg-secondary)] pt-1">
          To appeal a decision or file a grievance, visit our{" "}
          <Link href="/grievance" className="font-bold text-[var(--accent)] hover:underline">
            Grievance &amp; Appeals page
          </Link>{" "}
          or email{" "}
          <a href="mailto:support@degepe.com" className="font-bold text-[var(--accent)] hover:underline">
            support@degepe.com
          </a>
          .
        </p>
      </section>
    </LegalPageShell>
  );
}
