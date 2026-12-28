import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Platform & Competition Rules",
  description: `Clear rules governing paid promotional discovery, 6-month ($1+) & 1-year ($2+) sponsorship durations, People's Choice separation, and fair ranking on ${BRAND.name}.`,
  path: "/rules",
  badge: "PLATFORM RULES",
  variant: "legal",
});

const SECTIONS = [
  {
    title: "1. Nature of the Platform (Paid Digital Promotion, Not Gambling)",
    body: `${BRAND.name} (${BRAND.domain}) is a transparent paid digital promotional discovery and community voting platform operated from ${BRAND.operatorCountry}. Rankings on sponsored leaderboards reflect confirmed promotional payments made to advertise a public digital property (social media channel, creator profile, website, app, store, or brand). It is NOT gambling, betting, a lottery, sweepstakes, investment scheme, or artificial-engagement service.`,
  },
  {
    title: "2. Sponsorship Duration, Pricing & Minimums",
    items: [
      "6 Months Sponsored (Half-Yearly — Minimum Plan): $1.00 USD minimum (100 integer cents). Every sponsored channel stays listed on the sponsored leaderboard for a minimum of 6 full months (180 days).",
      "1 Year Sponsored Layout (Yearly Plan): $2.00 USD minimum (200 integer cents). Keeps your channel featured on the sponsored layout for a full 12 months (365 days).",
      "Minimum bid increment above your own existing balance: $1.00 USD (100 cents).",
      "Incremental billing: You only pay the difference needed to raise your confirmed bid (plus clearly disclosed gateway fees and applicable GST/taxes before payment).",
      "Maximum #1 spotlight hold: 1 day (24 hours) per Daily cycle. Daily rankings reset at 00:00 UTC, and any paid position on any arena can be outbid at any time — there is NO permanent #1 spot.",
      "Deterministic tie-breaker: (1) Highest confirmed USD bid amount, (2) Earliest confirmed payment timestamp (UTC), (3) Stable entry ID.",
    ],
  },
  {
    title: "3. Five Strictly Independent Competitions (UTC)",
    items: [
      "Daily: 00:00:00 UTC to 23:59:59 UTC (maximum #1 hold is 1 day).",
      "Weekly: Monday 00:00:00 UTC to Sunday 23:59:59 UTC.",
      "Monthly: First day 00:00:00 UTC through the final second of that UTC calendar month.",
      "Half-Yearly: 6-month (180-day) sponsored board — minimum $1.00 USD.",
      "Yearly: 12-month (365-day) sponsored board — minimum $2.00 USD (replaces the former All-Time leaderboard).",
      "No cross-counting: A bid placed in one arena never copies or transfers to another.",
    ],
  },
  {
    title: "4. Strict Separation & Automatic Shift to People's Choice — Free",
    items: [
      "Active sponsored channels are strictly EXCLUDED from the People's Choice — Free leaderboard.",
      "When a channel's 6-month or 1-year sponsorship duration expires, the listing AUTOMATICALLY transitions into the People's Choice — Free leaderboard with zero loss of profile info, verified badge, or community vote history.",
      "Paid bids never influence People's Choice votes, Creator Battles, Growth Scores, or Organic Discovery (/creators).",
    ],
  },
  {
    title: "5. Currency, Gateways & Digital Delivery Compliance",
    body: "USD is the authoritative accounting currency stored in integer cents. Eligible payments are processed via Razorpay, Cashfree, Stripe, or PayPal with live FX conversion snapshots (including INR, USD, EUR, GBP, CAD, AUD), transparent fee/tax disclosures, and digital invoices. Because placements are delivered electronically, service activation begins immediately upon payment confirmation/admin verification.",
  },
  {
    title: "6. Listing Approval & Ownership Rules",
    items: [
      "Every new listing is moderated against our Acceptable Use Policy before public activation.",
      "You must own or hold explicit authorization to promote the submitted public URL or social handle.",
      "We never ask for third-party social media account passwords.",
      "Rejected listings include a written reason and can be updated and resubmitted.",
      "Suspended listings are immediately hidden from public rankings and blocked from receiving new payments.",
    ],
  },
  {
    title: "7. Strictly Prohibited Content & Conduct",
    items: [
      "Phishing, malware, spyware, deceptive redirects, or obfuscated URLs.",
      "Impersonation of individuals, creators, public figures, or registered brands.",
      "Fake engagement services (selling artificial followers, likes, views, comments, or bots).",
      "Illegal products or services, unlicensed gambling/betting, adult/explicit content, crypto/Ponzi scams, weapons, or hate/harassment content.",
      "Copyright, trademark, or intellectual property infringement.",
      "Click fraud, automated bots, vote manipulation, payment replay attempts, or fraudulent chargebacks.",
    ],
  },
  {
    title: "8. Sponsored Disclosure & Global Support",
    body: `All paid rows, display banners, and CPC Featured cards are clearly labeled "Sponsored" in line with FTC, ASA, ASCI, and EU Unfair Commercial Practices guidelines. For rule questions, compliance notices, or takedown requests, email ${BRAND.supportEmail}.`,
  },
];

export default function RulesPage() {
  return (
    <LegalPageShell
      title="Platform & Competition Rules"
      subtitle={`Plain-English rules covering 6-month ($1+) & 1-year ($2+) sponsorships, max 1-day #1 hold, auto-shift to People's Choice — Free, and global compliance on ${BRAND.name}.`}
      badge="Rules & Fair Play"
      showLegalNotice
    >
      {SECTIONS.map((s) => (
        <section
          key={s.title}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3"
        >
          <h2 className="text-lg font-bold text-[var(--fg)]">{s.title}</h2>
          {s.body && <p>{s.body}</p>}
          {s.items && (
            <ul className="list-disc space-y-1.5 pl-5">
              {s.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </LegalPageShell>
  );
}
