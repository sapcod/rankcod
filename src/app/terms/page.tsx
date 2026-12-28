import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Terms of Service",
  description: `Terms governing your use of ${BRAND.name}, digital product & course sales, sponsorship durations, Razorpay/Cashfree/global payments, and dispute resolution.`,
  path: "/terms",
  badge: "TERMS OF SERVICE",
  variant: "legal",
});

const TERMS_SECTIONS = [
  {
    title: "1. Agreement & Eligibility",
    body: `By accessing or using ${BRAND.name} (${BRAND.domain}), operated from ${BRAND.operatorCountry}, you agree to these Terms of Service, Rules, Privacy Policy, Cookie Policy, and Refund & Cancellation Policy. You must be at least 18 years old (or the age of digital majority in your country) to purchase paid promotional services.`,
  },
  {
    title: "2. Nature of Digital Services & Sponsored Disclosure",
    body: `${BRAND.name} sells digital promotional placement services and operates a separate, free community voting board ("People's Choice — Free"). Paid leaderboard placement reflects confirmed promotional spend only — NEVER editorial endorsement, investment advice, gambling/betting, or guaranteed followers, traffic, leads, or revenue.`,
  },
  {
    title: "3. Sponsorship Terms, Durations & Automatic Free Shift",
    items: [
      "Half-Yearly (6 Months) Sponsored Plan: Minimum $1.00 USD. Keeps a listing on the sponsored leaderboard for 180 days.",
      "Yearly (1 Year) Sponsored Layout Plan: Minimum $2.00 USD. Keeps a listing on the sponsored layout for 365 days.",
      "Maximum #1 Hold: No rank is permanent. Daily spotlight resets every 24 hours at 00:00 UTC, and any paid position can be outbid at any time.",
      "Exclusion & Auto-Shift: Active sponsored channels are excluded from People's Choice — Free. Immediately upon term expiry, the channel automatically shifts to the Free leaderboard.",
    ],
  },
  {
    title: "4. Digital Products, Online Courses & Electronic Delivery",
    body: "Degepe enables creators to sell lawful digital products (eBooks, templates, presets, downloads), online courses, and 1:1 bookings through Creator Studio (/sell & /studio). All offerings are strictly intangible digital goods/services delivered electronically with no physical shipping. Platform fees apply only to paid merchandise subtotals excluding separately charged taxes: 5% (Free plan, up to 3 offers), 2% (Creator Pro ₹299/mo), or 1% (Agency ₹999/mo). Sellers must own the intellectual property to every file they distribute and are prohibited from selling pirated, illegal, adult, gambling, malware, or deceptive products.",
  },
  {
    title: "5. Payments, Gateways, FX & Taxes",
    body: "Authoritative balances are recorded in integer USD cents. Payments may be processed via Razorpay, Cashfree Payments, Stripe, or PayPal depending on region and availability. Checkout screens clearly show the base price, processing fees, FX rate snapshot (INR/USD/EUR/GBP/CAD/AUD), and applicable taxes (including GST where required). Cross-border payments comply with applicable RBI/FEMA and card-network rules.",
  },
  {
    title: "6. Acceptable Use, Ownership & Moderation",
    body: "You warrant that you own or have written authorization to promote every submitted URL, logo, and brand name. Prohibited listings (phishing, malware, gambling, adult content, scams, fake engagement, trademark infringement, or hate speech) will be rejected or suspended immediately. We never request third-party social account passwords.",
  },
  {
    title: "7. Disclaimers & Limitation of Liability",
    body: `To the fullest extent permitted by applicable law, ${BRAND.name} is provided "as is" and "as available." We are not liable for external third-party websites linked by users, indirect losses, or fluctuations in rank due to competitive bidding. Our maximum aggregate liability shall not exceed the amount paid by you for the specific order giving rise to the claim.`,
  },
  {
    title: "8. Governing Law, Jurisdiction & Grievance Redressal",
    body: `These Terms are governed by the laws of ${BRAND.operatorCountry} (subject to mandatory consumer rights in your home jurisdiction). For support, billing disputes, or legal/grievance notices under India's IT Rules, contact our Grievance & Support Officer at ${BRAND.supportEmail}. We acknowledge grievances within 24–48 hours and aim to resolve them within 15 days (or faster as required by law).`,
  },
];

export default function TermsPage() {
  return (
    <LegalPageShell
      title="Terms of Service"
      subtitle={`Clear, gateway-ready terms covering digital promotional services, 6-month ($1+) & 1-year ($2+) sponsorship durations, delivery, billing, and global legal compliance on ${BRAND.name}.`}
      badge="Legal Agreement"
      showLegalNotice
    >
      {TERMS_SECTIONS.map((s) => (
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
