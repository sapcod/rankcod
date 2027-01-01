import Link from "next/link";
import { BRAND } from "@/config/brand";
import { buildPageMetadata } from "@/lib/seo";
import { AEO_LAST_UPDATED, buildBreadcrumbJsonLd, buildHowToJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";
import { Clock, ShieldCheck, Layers, ArrowRightLeft, CreditCard, Mail } from "lucide-react";

export const metadata = buildPageMetadata({
  title: "How It Works — Sponsored, Free & Digital Selling",
  description: `Learn how ${BRAND.name} operates transparent 3-month ($1+) sponsored leaderboards separated from People's Choice — Free, plus selling digital products & courses.`,
  path: "/how-it-works",
  badge: "HOW DEGEPE WORKS",
  variant: "default",
  meta: ["Sell Products & Courses", "3 Mo · $1+ Min", "Auto-Shift to Free"],
  keywords: ["how Degepe works", "sponsored leaderboard guide", "sell digital products", "People's Choice voting"],
});

export default function HowItWorksPage() {
  const steps = [
    {
      step: "1",
      title: "Submit Your Public Property",
      desc: "Enter your public profile, channel, website, app, or store URL. We never request social passwords and screen every link for safety and ownership.",
    },
    {
      step: "2",
      title: "Moderation & Verification",
      desc: "Every new listing is reviewed against our Acceptable Use Policy before public activation. Optional ownership verification unlocks your verified trust badge.",
    },
    {
      step: "3",
      title: "Choose One of 4 Independent Sponsored Arenas",
      desc: "Select 3 Months (90 days · $1+ min), Monthly, Weekly, or Daily (max 1 day #1 hold). There is no permanent All-Time leaderboard.",
    },
    {
      step: "4",
      title: "Sponsorship Duration & Pricing",
      desc: "Every sponsored channel stays listed on the sponsored leaderboard for 3 months (90 days) starting at $1.00 USD.",
    },
    {
      step: "5",
      title: "Strict Separation & Automatic Free Shift",
      desc: "Active sponsored channels are strictly excluded from the People's Choice — Free leaderboard. Once your 3-month sponsorship expires, your listing automatically moves to Free with zero loss of profile data or votes.",
    },
    {
      step: "6",
      title: "Sell Digital Products & Online Courses",
      desc: "Open Creator Studio (/sell or /studio) to sell eBooks, templates, presets, online courses, and 1:1 bookings on your /bio/handle store. Start free (3 offers, 5% fee), Creator Pro (₹299/mo, 2% fee), or Agency (₹999/mo, 1% fee) with instant protected delivery.",
    },
    {
      step: "7",
      title: "Verified Gateway Settlement",
      desc: "Payments are processed securely via Razorpay, Cashfree, Stripe, or PayPal with transparent USD/INR totals, digital invoices, and clear Sponsored disclosures.",
    },
  ];

  return (
    <div className="mx-auto max-w-[1360px] px-4 py-12 sm:px-6 space-y-10">
      <JsonLd
        data={buildHowToJsonLd({
          name: `How ${BRAND.name} Works`,
          description: `Step-by-step guide to promoting a profile, participating in free People's Choice voting, and selling digital products on ${BRAND.name}.`,
          path: "/how-it-works",
          steps: steps.map((s) => ({ name: s.title, text: s.desc })),
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "How It Works", path: "/how-it-works" },
        ])}
      />
      <div className="space-y-2">
        <h1 className="text-3xl font-extrabold tracking-tight">How {BRAND.name} Works</h1>
        <p className="text-sm text-[var(--fg-muted)] max-w-3xl">
          A transparent, paid promotional discovery and community voting platform — not gambling, betting, or fake engagement.
        </p>
        <p className="text-xs text-[var(--fg-muted)]">
          Last updated: <time dateTime={AEO_LAST_UPDATED}>{AEO_LAST_UPDATED}</time>
        </p>
      </div>

      {/* Pricing & Policy Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { icon: Layers, title: "3 Months · $1+ Min", text: "Standard 90-day sponsored duration across the sponsored leaderboard." },
          { icon: CreditCard, title: "Monthly / Weekly / Daily", text: "Independent fast-moving cycles with max 1-day #1 spotlight hold." },
          { icon: Clock, title: "Max #1 Hold: 1 Day", text: "Daily spotlight resets at 00:00 UTC. Any paid rank can be outbid at any time." },
          { icon: ArrowRightLeft, title: "Auto-Shift to Free", text: "Excluded from Free while active; moves to People's Choice — Free after expiry." },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2">
              <Icon className="h-5 w-5" style={{ color: "var(--accent)" }} />
              <h2 className="text-sm font-extrabold text-[var(--fg)]">{item.title}</h2>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{item.text}</p>
            </div>
          );
        })}
      </div>

      <div className="space-y-3">
        {steps.map((s) => (
          <div key={s.step} className="flex gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <span
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold text-white"
              style={{ backgroundColor: "var(--accent)" }}
            >
              {s.step}
            </span>
            <div>
              <h2 className="font-bold text-[var(--fg)]">{s.title}</h2>
              <p className="mt-1 text-sm text-[var(--fg-muted)] leading-relaxed">{s.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface-muted)]/50 p-5 text-xs text-[var(--fg-muted)]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
          <span>Questions or billing support? Reach our global desk at <a href="mailto:support@degepe.com" className="font-bold text-[var(--fg)] underline">support@degepe.com</a>.</span>
        </div>
        <div className="flex gap-2">
          <Link href="/promote" className="inline-flex h-10 items-center rounded-xl px-5 text-xs font-bold text-white" style={{ backgroundColor: "var(--accent)" }}>
            Sponsor Your Profile →
          </Link>
          <Link href="/contact" className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-xs font-bold text-[var(--fg)]">
            <Mail className="h-3.5 w-3.5" /> Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
}
