import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Frequently Asked Questions (FAQ)",
  description: `Answers to common questions about bidding, multi-account management, Stripe/PayPal payments, refunds, and privacy on ${BRAND.name}.`,
};

const FAQ_GROUPS = [
  {
    heading: "Bidding & Leaderboards",
    items: [
      {
        q: "Does a $50 Daily bid also count for Weekly, Monthly, and All-Time?",
        a: "No. All four competitions are completely independent with separate bid balances, payment records, rankings, and historical archives. You choose which competition to fund for each checkout.",
      },
      {
        q: "If I already bid $75 and want to reach $101, how much do I pay?",
        a: "You only pay the difference: $26.00 USD (plus any gateway processing fee or applicable tax displayed clearly before you confirm payment).",
      },
      {
        q: "What happens if two listings bid the exact same USD amount?",
        a: "The listing with the earliest confirmed payment timestamp (UTC) wins the tie and ranks higher. If timestamps are identical, the stable entry UUID is used as the final deterministic tie-breaker.",
      },
      {
        q: "When do the competitions reset?",
        a: "Daily resets at 00:00 UTC every day. Weekly resets every Monday at 00:00 UTC. Monthly resets on the 1st day of each calendar month at 00:00 UTC. All-Time never resets.",
      },
    ],
  },
  {
    heading: "Accounts, Approvals & Multi-Profile Management",
    items: [
      {
        q: "Where do I find Pricing, Bio Subscriptions, and CPC Packages?",
        a: "Pricing and commercial packages are centralized inside your authenticated Plans & Promotions Center (/dashboard/plans). Public visitors can click Login to access the authentication popup and jump directly into their dashboard plans.",
      },
      {
        q: "What happens if I downgrade my monthly Creator Bio plan?",
        a: "Excess connected social links beyond your new plan limit are never deleted. They are safely preserved and hidden from your public /bio page and restored automatically if you upgrade again.",
      },
      {
        q: "How do Featured Creator CPC campaigns charge credits?",
        a: "CPC packs charge only for server-verified valid clicks protected by short-lived signed tokens. Impressions, bots, self-clicks, and duplicate clicks inside the deduplication window are never billed. Campaigns auto-pause when credits reach zero.",
      },
      {
        q: "How are uploaded creator photos, logos, and banners optimized?",
        a: "All uploaded images pass through our server-side Sharp/WebP optimization pipeline (max 5 MB avatar/logo, 10 MB banner/cover), stripping EXIF/GPS metadata, blocking SVG scripts, fitting brand logos cleanly without distortion, and using Smart Fit on Display Banners.",
      },
      {
        q: "Can one user promote multiple social media accounts from a single panel?",
        a: "Yes. From your Client Panel (/dashboard), you can connect and promote multiple accounts (YouTube, Instagram, X, LinkedIn, TikTok, Spotify, GitHub, SaaS websites, Shopify stores, and more) under one login with unified transaction history.",
      },
      {
        q: "Do I ever need to share my Instagram, YouTube, or X password?",
        a: "Never. We only request your public profile URL and basic metadata. We never ask for third-party passwords or scrape private account data.",
      },
      {
        q: "Why does every new listing require admin approval?",
        a: "Human moderation protects visitors and advertisers from phishing, impersonation, malware, trademark abuse, and illegal content before a listing appears publicly.",
      },
    ],
  },
  {
    heading: "Payments, Currencies & Refunds",
    items: [
      {
        q: "Which payment gateways are supported?",
        a: "We support Stripe and PayPal through a provider-agnostic checkout layer. All authoritative financial records are kept in integer USD cents, with local currency checkout quotes (INR, EUR, GBP, CAD, AUD) where supported.",
      },
      {
        q: "Will currency conversion ever make me lose the $1 minimum increment?",
        a: "No. Local currency checkout quotes use ceiling rounding against the captured FX rate snapshot so the underlying USD equivalent is never under-collected.",
      },
      {
        q: "Do you guarantee followers, views, sales, or conversions?",
        a: "No. Paid promotional bids purchase visible ranking placement on our public leaderboards and display slots. We never guarantee followers, clicks, or sales, and we strictly prohibit fake engagement.",
      },
      {
        q: "Are promotional bids refundable?",
        a: "Confirmed bids begin delivering public visibility immediately and are generally non-refundable, except for duplicate charges, verified unauthorized transactions, rejected listings paid in error, or where required by applicable consumer law. See our Refund Policy for details.",
      },
    ],
  },
  {
    heading: "Privacy & Global Compliance",
    items: [
      {
        q: "Is my private contact email displayed publicly?",
        a: "No. Only your public listing title, description, platform, country code, and public URL appear on the leaderboard. Your private contact email is used strictly for moderation, receipts, and account security.",
      },
      {
        q: "How can I export or delete my account data?",
        a: `You can submit a privacy, data export, or account deletion request directly through your dashboard or by emailing ${BRAND.supportEmail}.`,
      },
    ],
  },
];

export default function FaqPage() {
  return (
    <LegalPageShell
      title="Frequently Asked Questions"
      subtitle="Everything you need to know about bidding math, independent competitions, Stripe & PayPal payments, multi-account management, and privacy."
      badge="Help Center"
    >
      {FAQ_GROUPS.map((group) => (
        <section key={group.heading} className="space-y-3">
          <h2 className="text-lg font-bold text-[var(--fg)]">{group.heading}</h2>
          <div className="space-y-3">
            {group.items.map((item) => (
              <div
                key={item.q}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-1.5"
              >
                <h3 className="text-sm font-bold text-[var(--fg)]">{item.q}</h3>
                <p className="text-sm text-[var(--fg-muted)]">{item.a}</p>
              </div>
            ))}
          </div>
        </section>
      ))}
    </LegalPageShell>
  );
}
