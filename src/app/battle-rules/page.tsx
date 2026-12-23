import { LegalPageShell } from "@/components/legal-page-shell";

export const metadata = { title: "Creator Battle Rules" };

export default function BattleRulesPage() {
  return (
    <LegalPageShell
      title="Creator Battle Rules"
      subtitle="Fair, free, community-driven head-to-head matchups with zero financial stakes."
      badge="Battle Rules"
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Battle votes are completely free and remain separate from People&apos;s Choice leaderboard votes.</li>
          <li>1 free vote per verified user per battle.</li>
          <li>No paid voting, no cash prizes, no betting, and no financial rewards.</li>
          <li>No self-voting or defamatory/misleading comparisons.</li>
          <li>All battle participants must be approved profiles adhering to our Community Guidelines.</li>
        </ul>
      </section>
    </LegalPageShell>
  );
}
