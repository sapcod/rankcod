import { LegalPageShell } from "@/components/legal-page-shell";

export const metadata = { title: "Free Voting Policy" };

export default function VotingPolicyPage() {
  return (
    <LegalPageShell
      title="People's Choice Free Voting Policy"
      subtitle="Transparent rules protecting the integrity of our free community voting leaderboard."
      badge="Free Voting Policy"
      showLegalNotice
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">1. Completely Free &amp; Independent</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Voting is 100% free — users can never buy votes or receive extra voting power by paying for promotions.</li>
          <li>Paid Sponsored Leaderboard spend never increases People&apos;s Choice votes or organic scores.</li>
          <li>Votes carry no monetary value and confer no cash prizes or financial returns.</li>
        </ul>
      </section>
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">2. Fair Voting Rules</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>1 free vote per primary category per verified user per UTC day.</li>
          <li>Unused daily votes do not roll over or accumulate.</li>
          <li>No self-voting for profiles you own or manage.</li>
          <li>Suspicious, duplicate, automated, or bot votes are filtered and invalidated with audit logging.</li>
        </ul>
      </section>
    </LegalPageShell>
  );
}
