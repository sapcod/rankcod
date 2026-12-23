import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Terms of Service",
  description: `Terms governing your use of ${BRAND.name}, paid promotional listings, billing, moderation, and liability.`,
};

const TERMS_SECTIONS = [
  {
    title: "1. Agreement & Eligibility",
    body: `By accessing or using ${BRAND.name} (${BRAND.domain}), operated from ${BRAND.operatorCountry}, you agree to these Terms of Service, our Rules, Privacy Policy, Cookie Policy, and Refund Policy. You must be at least 18 years old (or the age of digital majority in your jurisdiction) and legally able to enter binding contracts.`,
  },
  {
    title: "2. Nature of Services & Sponsored Disclosure",
    body: `${BRAND.name} provides paid promotional discovery slots and competitive bid-based leaderboards. You acknowledge that leaderboard order reflects confirmed promotional bids and is NOT an editorial endorsement, quality rating, certification, or guarantee of followers, subscribers, traffic, revenue, or conversions.`,
  },
  {
    title: "3. Account Security & Multi-Account Management",
    body: "You may manage multiple authorized digital properties under one account. You are responsible for keeping your login credentials confidential, verifying your email address, and promptly notifying us of any unauthorized access.",
  },
  {
    title: "4. Listing Submissions & Intellectual Property",
    body: "You represent and warrant that you own or hold valid permission to promote every URL, logo, brand name, and description you submit. You grant us a non-exclusive, worldwide, royalty-free license to display your submitted public listing content on our leaderboards, category pages, archives, and promotional feeds while your listing remains active.",
  },
  {
    title: "5. Payments, Subscriptions, CPC Credits, FX Quotes & Taxes",
    body: "All authoritative bid balances, Creator Bio subscriptions ($0 Free, $1 Starter, $3 Pro, $10 Unlimited/fair-usage), and Featured Creator CPC packs are denominated in USD integer cents and managed in the authenticated Plans & Promotions Center (/dashboard/plans). Payments are processed by eligible third-party providers (Razorpay, Cashfree, PayPal, or Stripe). Displayed FX snapshots, fees, and applicable taxes (including GST where required) are shown before checkout. Cross-border payments are subject to applicable RBI/FEMA and provider compliance requirements.",
  },
  {
    title: "6. Media Uploads, Moderation, Anti-Spam & Suspension",
    body: "All uploaded images (JPEG, PNG, WebP, AVIF) are automatically validated, stripped of EXIF/GPS metadata, resized, and converted to WebP; SVG scripts are blocked. We enforce layered anti-spam rate limits, domain blocklists, duplicate checks, and spam risk scoring. We reserve the right to reject, remove, or suspend any listing, Bio Page, ad banner, or account violating our Rules or engaging in click/vote fraud. Every status change is audited.",
  },
  {
    title: "7. Disclaimers & Limitation of Liability",
    body: `To the fullest extent permitted by law, ${BRAND.name} is provided "as is" and "as available" without warranties of uninterrupted availability, specific traffic outcomes, or error-free third-party links. We are not responsible for external websites linked from user-submitted listings.`,
  },
  {
    title: "8. Governing Law & Dispute Resolution",
    body: `These Terms are intended to be governed by applicable laws of ${BRAND.operatorCountry}, subject to mandatory consumer protection rights applicable in your country of residence. Please contact ${BRAND.supportEmail} first to resolve any billing or account dispute amicably.`,
  },
];

export default function TermsPage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      subtitle={`Clear terms covering account usage, paid promotional placements, billing, moderation, and legal responsibilities on ${BRAND.name}.`}
      badge="Legal Agreement"
      showLegalNotice
    >
      {TERMS_SECTIONS.map((s) => (
        <section
          key={s.title}
          className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-2"
        >
          <h2 className="text-lg font-bold text-[var(--fg)]">{s.title}</h2>
          <p>{s.body}</p>
        </section>
      ))}
    </LegalPageShell>
  );
}
