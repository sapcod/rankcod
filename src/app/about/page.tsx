import Link from "next/link";
import { ShieldCheck, Globe2, Layers, Scale, Mail } from "lucide-react";
import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: `About ${BRAND.name}`,
  description: `Learn about ${BRAND.name}, our transparent digital promotional discovery platform, creator digital product & course storefronts, and global operations.`,
  path: "/about",
  badge: "ABOUT DEGEPE",
  variant: "legal",
});

export default function AboutPage() {
  return (
    <LegalPageShell
      title={`About ${BRAND.name}`}
      subtitle={`${BRAND.name} (${BRAND.domain}) is a global digital promotional discovery & creator ecosystem operated from ${BRAND.operatorCountry}, serving creators, startups, agencies, and brands worldwide.`}
      badge="Company Overview"
    >
      <section className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3">
        <h2 className="text-lg font-bold text-[var(--fg)]">What We Build &amp; Sell</h2>
        <p>
          {BRAND.name} provides transparent digital advertising slots across five independent competitive leaderboards: <strong>Daily</strong> (max 1 day #1 hold), <strong>Weekly</strong>, <strong>Monthly</strong>, <strong>Half-Yearly (6 months · $1.00 USD min)</strong>, and <strong>Yearly (1 year · $2.00 USD min)</strong>. Alongside paid sponsorships, we operate a completely separate, 100% free <strong>People&apos;s Choice</strong> community voting board, creator battles, link-in-bio pages, collaborations, jobs, and discovery tools.
        </p>
        <p>
          Active sponsored channels are strictly excluded from People&apos;s Choice — Free. The moment a sponsorship term expires, the channel automatically shifts to the Free leaderboard so every creator retains ongoing community visibility.
        </p>
        <p>
          <strong>Online Selling (Digital Products &amp; Courses):</strong> Creators can also launch branded storefronts at <code>/bio/handle</code> via Creator Studio (<Link href="/sell" className="font-semibold underline">degepe.com/sell</Link>) to sell eBooks, templates, presets, online courses, and 1:1 bookings with transparent platform fees of 5% (Free), 2% (Creator Pro · ₹299/mo), or 1% (Agency · ₹999/mo).
        </p>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <ShieldCheck className="h-5 w-5 text-[#10B981]" />
          <h3 className="font-bold text-[var(--fg)]">Safety &amp; Moderation First</h3>
          <p className="text-xs">Every listing is screened against phishing, malware, fake engagement, gambling, and impersonation. We never request third-party passwords.</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <Scale className="h-5 w-5 text-[#2563EB]" />
          <h3 className="font-bold text-[var(--fg)]">Clear Sponsored Separation</h3>
          <p className="text-xs">Paid promotional placements are clearly labeled Sponsored and kept completely separate from free People&apos;s Choice votes and Organic Discovery.</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <Globe2 className="h-5 w-5 text-[#7C3AED]" />
          <h3 className="font-bold text-[var(--fg)]">Global Payments &amp; Compliance</h3>
          <p className="text-xs">Designed for global operation with Razorpay, Cashfree Payments, Stripe, and PayPal support, transparent INR/USD FX quotes, DPDP/GDPR/CCPA compliance, and electronic invoicing.</p>
        </div>
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
          <Layers className="h-5 w-5 text-amber-500" />
          <h3 className="font-bold text-[var(--fg)]">Contact &amp; Support Desk</h3>
          <p className="text-xs">
            Operating Country: {BRAND.operatorCountry}<br />
            Official Support &amp; Grievance Email: <a href={`mailto:${BRAND.supportEmail}`} className="font-bold underline">{BRAND.supportEmail}</a><br />
            Typical Response Time: 24–48 business hours.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link href="/promote" className="rounded-xl px-5 py-2.5 text-xs font-semibold text-white" style={{ backgroundColor: "var(--accent)" }}>
          Sponsor a Channel
        </Link>
        <Link href="/how-it-works" className="rounded-xl border border-[var(--border)] px-5 py-2.5 text-xs font-semibold text-[var(--fg)]">
          How It Works
        </Link>
        <Link href="/contact" className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] px-5 py-2.5 text-xs font-semibold text-[var(--fg)]">
          <Mail className="h-3.5 w-3.5" /> Contact Support
        </Link>
      </div>
    </LegalPageShell>
  );
}
