import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Platform & Competition Rules",
  description: `Clear rules governing paid promotional bidding, listing approvals, prohibited content, and fair ranking on ${BRAND.name}.`,
};

const SECTIONS = [
  {
    title: "1. Nature of the Platform (Paid Promotion, Not Gambling)",
    body: `${BRAND.name} is a paid promotional discovery platform. Rankings are determined transparently by confirmed promotional bids paid to showcase a digital property (social media profile, channel, website, app, store, or brand). It is NOT a gambling site, lottery, betting platform, sweepstakes, investment scheme, or artificial-engagement service.`,
  },
  {
    title: "2. Bidding Minimums & Incremental Pricing",
    items: [
      "Minimum initial entry bid: $1.00 USD (100 integer cents).",
      "Minimum bid increment above your own existing bid: $1.00 USD (100 cents).",
      "Pay only the difference: If your listing already holds a $75 confirmed bid and you raise it to $101, you pay only $26 additional (plus applicable gateway fees/taxes shown before payment).",
      "Overtaking a leader: To pass the current #1 listing, your new total bid must exceed the leader's confirmed bid by at least $1.00 USD.",
      "Deterministic tie-breaker: (1) Highest confirmed USD bid amount, (2) Earliest confirmed payment timestamp (UTC), (3) Stable entry ID.",
    ],
  },
  {
    title: "3. Four Strictly Independent Competitions (UTC)",
    items: [
      "Daily: 00:00:00 UTC to 23:59:59 UTC every calendar day.",
      "Weekly: Monday 00:00:00 UTC to Sunday 23:59:59 UTC.",
      "Monthly: First day 00:00:00 UTC through the final second of that UTC calendar month.",
      "All-Time: Permanent cumulative leaderboard that never resets.",
      "No cross-counting: A $50 bid in Daily never counts toward Weekly, Monthly, or All-Time. Each competition requires its own explicit payment and balance.",
    ],
  },
  {
    title: "4. Currency & Conversion Integrity",
    body: "USD is the authoritative accounting currency stored in integer cents. Where local currency checkout (e.g., INR, EUR, GBP, CAD, AUD) is supported, quotes display the live exchange-rate snapshot, processing fees, taxes, and expiry before payment. Currency rounding never lowers the required minimum $1.00 USD increment.",
  },
  {
    title: "5. Listing Approval & Ownership Rules",
    items: [
      "Every new listing requires human/admin approval (PENDING_REVIEW) before appearing in public search or leaderboards.",
      "You must own or hold explicit authorization to promote the submitted public URL or social handle.",
      "We never ask for third-party social media account passwords.",
      "Rejected listings include a written reason and can be updated and resubmitted.",
      "Suspended listings are immediately hidden from public rankings and blocked from receiving new bids.",
    ],
  },
  {
    title: "6. Strictly Prohibited Content & Conduct",
    items: [
      "Phishing, malware, spyware, deceptive redirects, or shortened/obfuscated URLs.",
      "Impersonation of individuals, creators, public figures, or registered brands.",
      "Fake engagement services (selling artificial followers, likes, views, comments, or bots).",
      "Illegal products or services, fraud, pyramid/Ponzi schemes, unlicensed gambling, or hate/harassment content.",
      "Copyright, trademark, or intellectual property infringement.",
      "Click fraud, automated bots, payment replay attempts, or chargeback abuse.",
    ],
  },
  {
    title: "7. Sponsored Placement Disclosure",
    body: "All leaderboard rows, Featured · Paid Promotion (CPC) cards, and display banner ads are clearly labeled as Sponsored or paid promotional placements. Paid rank indicates promotional bid amount only — never independent verification of quality, safety, profitability, or endorsement.",
  },
  {
    title: "8. Free Organic Discovery, Bio Pages & Media Upload Safety",
    items: [
      "Organic Discovery (/creators) uses deterministic seeded randomization with zero influence from paid bids, CPC campaigns, or monthly Creator Bio subscriptions.",
      "People's Choice voting and Creator Battles are 100% free (login & email verification required; no self-voting, no purchased votes, no cash prizes).",
      "Monthly Creator Bio subscriptions ($0 / $1 / $3 / $10) unlock multi-account linking, templates, and analytics only. Downgraded accounts preserve excess links safely hidden rather than deleting them.",
      "Image uploads accept safe raster formats only (JPEG, PNG, WebP, AVIF). Max 5 MB for avatars/logos and 10 MB for covers/banners. SVG uploads with executable script risk are blocked; EXIF/GPS metadata is automatically stripped during WebP optimization.",
      "Layered anti-spam rate limits, disposable-email checks, domain blocklists, and proportionate spam risk scoring protect the platform. Automated risk scores never impose opaque permanent bans without human review.",
    ],
  },
];

export default function RulesPage() {
  return (
    <LegalPageShell
      title="Platform & Competition Rules"
      subtitle={`Plain-English rules covering how bidding, approvals, independent competitions, and moderation work on ${BRAND.name}.`}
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
