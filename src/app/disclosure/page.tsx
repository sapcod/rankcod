import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export const metadata = { title: "Sponsored Content Disclosure" };

export default function DisclosurePage() {
  return (
    <LegalPageShell
      title="Sponsored Content Disclosure"
      subtitle={`Clear disclosure required by FTC, EU DSA, UK ASA, and India ASCI advertising transparency principles.`}
      badge="Ad Disclosure"
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">What &ldquo;Sponsored&rdquo; Means on {BRAND.name}</h2>
        <p>Every ranked profile inside paid Daily, Weekly, Monthly, Half-Yearly (6 mo · $1+ min), and Yearly (1 yr · $2+ min) leaderboards, as well as the Featured Display Banners and Sidebar Ads, is a <strong>paid promotional placement</strong>. Active sponsored channels are excluded from People&apos;s Choice — Free and automatically shift to Free after their term expires. Maximum #1 hold per Daily cycle is 1 day (24 hours).</p>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>Position reflects confirmed promotional bid amount only — not independent editorial endorsement.</li>
          <li>A verified checkmark confirms account/domain ownership review, never product quality or profitability.</li>
          <li>Paid outbound links include <code>rel=&quot;sponsored&quot;</code> attributes.</li>
          <li><strong>Featured · Paid Promotion (CPC)</strong> cards appearing on the organic <code>/creators</code> discovery page are paid click-credit campaigns and never remove or replace organic creator slots.</li>
          <li>Monthly <strong>Creator Bio Page</strong> subscriptions unlock multi-account linking, custom templates, and analytics only — they never affect leaderboard rankings, People&apos;s Choice votes, Creator Battles, or organic discovery randomization.</li>
        </ul>
      </section>
    </LegalPageShell>
  );
}
