import { LegalPageShell } from "@/components/legal-page-shell";

export const metadata = { title: "Community Guidelines" };

export default function CommunityGuidelinesPage() {
  return (
    <LegalPageShell
      title="Community Guidelines"
      subtitle="Keeping discovery helpful, honest, and safe for creators, brands, and visitors worldwide."
      badge="Community"
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">Expected Conduct</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Represent your brand, channel, or website accurately using honest titles and descriptions.</li>
          <li>Only submit properties you own or are explicitly authorized to manage.</li>
          <li>Do not spam duplicate listings or abuse reporting tools against competitors.</li>
          <li>Respect copyright, trademarks, and other creators&rsquo; intellectual property.</li>
        </ul>
      </section>
    </LegalPageShell>
  );
}
