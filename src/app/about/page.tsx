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
          <h3 className="font-bold text-[var(--fg)]">Multi-Account Ready</h3>
          <p className="text-xs">Creators, agencies, and brands can manage and promote multiple social profiles, channels, stores, and SaaS websites from one unified Client Panel.</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link href="/dashboard" className="rounded-full bg-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white">
          Open Client Panel
        </Link>
        <Link href="/rules" className="rounded-full border border-[var(--border)] px-5 py-2.5 text-xs font-semibold text-[var(--fg)]">
          Read Competition Rules
        </Link>
      </div>
    </LegalPageShell>
  );
}
