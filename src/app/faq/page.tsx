import { LegalPageShell } from "@/components/legal-page-shell";
import { JsonLd } from "@/components/json-ld";
import { BRAND } from "@/config/brand";
import { buildPageMetadata } from "@/lib/seo";
import { AEO_LAST_UPDATED, buildBreadcrumbJsonLd, buildFaqJsonLd } from "@/lib/aeo";

export const metadata = buildPageMetadata({
  title: "Frequently Asked Questions (FAQ)",
  description: `Answers covering digital product & course selling, 3 Months, Monthly, Weekly & Daily leaderboards, sponsorships, refunds, and privacy on ${BRAND.name}.`,
  path: "/faq",
  badge: "HELP CENTER · FAQ",
  variant: "legal",
  keywords: ["Degepe FAQ", "creator leaderboard FAQ", "digital product selling FAQ", "sponsored ranking rules"],
});

const FAQ_GROUPS = [
  {
    heading: "Leaderboards, Sponsorship Duration & Auto-Shift Rules",
    items: [
      {
        q: "What happened to the All-Time leaderboard?",
        a: "We run four bounded leaderboard cycles: 3 Months (90 days), Monthly, Weekly, and Daily. No listing holds #1 permanently — the maximum spotlight hold per Daily cycle is 1 day (24 hours), and any paid rank can be outbid at any time.",
      },
      {
        q: "How long does a sponsored channel stay listed?",
        a: "Every sponsored channel stays listed on the sponsored leaderboard for 3 months (90 days) starting at $1.00 USD.",
      },
      {
        q: "Do sponsored channels appear in People's Choice — Free?",
        a: "No. Active sponsored channels are strictly excluded from the People's Choice — Free leaderboard so organic community voting stays 100% separate from paid promotions.",
      },
      {
        q: "What happens when my sponsorship expires?",
        a: "As soon as your 3-month sponsored term ends, your channel automatically shifts to the People's Choice — Free leaderboard with all of your profile details, verified badge, and votes preserved.",
      },
      {
        q: "Does a bid in one arena count for other arenas?",
        a: "No. Daily, Weekly, Monthly, and 3 Months are four strictly independent competitions with separate balances.",
      },
    ],
  },
  {
    heading: "Payments, Gateways & Global Checkout",
    items: [
      {
        q: "Which payment gateways do you support?",
        a: "We support Razorpay and Cashfree Payments (UPI, Cards, NetBanking, Wallets, and international cards) as well as Stripe and PayPal where eligible, with clear USD and INR (plus EUR, GBP, CAD, AUD) totals before payment.",
      },
      {
        q: "How are digital services delivered?",
        a: "This is a 100% digital promotional listing service — no physical goods are shipped. Once payment settles (and passes any required safety review), your listing activates electronically and an invoice is issued immediately.",
      },
      {
        q: "Do you guarantee followers, views, or income?",
        a: "No. Sponsored placements buy transparent promotional visibility on our leaderboards. We never guarantee followers, traffic, sales, or earnings, and we strictly ban fake engagement.",
      },
      {
        q: "How do refunds and cancellations work?",
        a: "Duplicate charges, failed activations, or listings rejected before going live qualify for a full refund to the original payment method within 5–7 business days. See our Refund Policy for complete details.",
      },
    ],
  },
  {
    heading: "Selling Digital Products & Online Courses",
    items: [
      {
        q: "Can I sell digital products and online courses on Degepe?",
        a: "Yes. Visit /sell or open Creator Studio (/studio) to publish eBooks, PDFs, templates, presets, online courses, paid workshops, and 1:1 coaching calls directly on your /bio/handle storefront.",
      },
      {
        q: "What are the platform fees for selling digital products?",
        a: "Free plan (₹0/mo): up to 3 published offers with a 5% platform fee on eligible sales. Creator Pro (₹299/mo or ₹2,990/yr): unlimited offers and 2% fee. Agency (₹999/mo): up to 10 consenting creators and 1% fee. Free downloads and sponsorships carry 0% fee.",
      },
    ],
  },
  {
    heading: "Security, Privacy & Support",
    items: [
      {
        q: "Do you ever ask for my YouTube, Instagram, or X password?",
        a: "Never. We only use public profile URLs and safe ownership checks (such as bio codes or domain verification). We never collect third-party passwords.",
      },
      {
        q: "How can I contact support, export data, or delete my account?",
        a: `Email our global support & grievance desk anytime at ${BRAND.supportEmail}. Privacy, data portability, and deletion requests are processed under India DPDP, GDPR, and CCPA/CPRA timelines.`,
      },
    ],
  },
];

export default function FaqPage() {
  const allFaqs = FAQ_GROUPS.flatMap((g) => g.items);

  return (
    <LegalPageShell
      title="Frequently Asked Questions"
      subtitle="Clear answers about 3 Months, Monthly, Weekly & Daily arenas, 3-month ($1+) sponsorships, auto-shift to Free, Razorpay/Cashfree checkout, refunds, and privacy."
      badge="Help Center"
    >
      <JsonLd data={buildFaqJsonLd(allFaqs)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "FAQ", path: "/faq" },
        ])}
      />
      <p className="text-xs text-[var(--fg-muted)]">
        Last updated: <time dateTime={AEO_LAST_UPDATED}>{AEO_LAST_UPDATED}</time>
      </p>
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
