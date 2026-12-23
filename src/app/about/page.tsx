import Link from "next/link";
import { ShieldCheck, Globe2, Layers, Scale } from "lucide-react";
import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export const metadata = {
  title: `About ${BRAND.name}`,
  description: `Learn about ${BRAND.name}, our mission for transparent paid promotional discovery, and how we operate globally from ${BRAND.operatorCountry}.`,
};

export default function AboutPage() {
  return (
    <LegalPageShell
      title={`About ${BRAND.name}`}
      subtitle={`${BRAND.name} is an independent global paid promotional discovery platform operated from ${BRAND.operatorCountry}, built for creators, startups, businesses, and digital brands.`}
      badge="Company Overview"
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">Our Mission</h2>
        <p>
          Traditional social algorithms and crowded directories are hard to predict and often flooded with low-signal bots. {BRAND.name} offers a simpler, completely transparent alternative: human-reviewed public listings compete for promotional visibility using clear, incremental USD bids across four independent arenas.
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <ShieldCheck className="h-5 w-5 text-[#10B981]" />
          <h3 className="font-bold text-[var(--fg)]">Safety First</h3>
          <p className="text-xs">Every listing is reviewed before going live. We never ask for third-party passwords and strictly ban phishing, impersonation, and fake engagement.</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <Scale className="h-5 w-5 text-[#2563EB]" />
          <h3 className="font-bold text-[var(--fg)]">Total Transparency</h3>
          <p className="text-xs">All placements are clearly disclosed as Sponsored. Paid bids determine rank — not secret editorial rules or hidden boosts.</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <Globe2 className="h-5 w-5 text-[#7C3AED]" />
          <h3 className="font-bold text-[var(--fg)]">Global From Day One</h3>
          <p className="text-xs">USD base accounting in integer cents with multi-currency checkout quotes via Stripe and PayPal, built with global privacy workflows.</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <Layers className="h-5 w-5 text-amber-500" />
          <h3 className="font-bold text-[var(--fg)]">Multi-Account Hub &amp; Fair Discovery</h3>
          <p className="text-xs">Manage multiple social profiles, free public profiles (<code>/creator/[username]</code>), unified Bio Pages (<code>/bio/[username]</code>), CPC campaigns, and sharp-optimized images from one dashboard — while keeping Organic Discovery (<code>/creators</code>) and Battles 100% free and fair.</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link href="/dashboard/plans" className="rounded-xl px-5 py-2.5 text-xs font-semibold text-white" style={{ backgroundColor: "var(--accent)" }}>
          Plans &amp; Promotions Center
        </Link>
        <Link href="/creators" className="rounded-xl border border-[var(--border)] px-5 py-2.5 text-xs font-semibold text-[var(--fg)]">
          Explore Organic Creators
        </Link>
        <Link href="/rules" className="rounded-xl border border-[var(--border)] px-5 py-2.5 text-xs font-semibold text-[var(--fg)]">
          Read Competition Rules
        </Link>
      </div>
    </LegalPageShell>
  );
}
