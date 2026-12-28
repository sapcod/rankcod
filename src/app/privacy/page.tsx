import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Privacy Policy",
  description: `How ${BRAND.name} collects, protects, retains, and processes personal data globally under India DPDP Act, EU/UK GDPR, and US CCPA/CPRA.`,
  path: "/privacy",
  badge: "PRIVACY POLICY",
  variant: "legal",
});

const PRIVACY_SECTIONS = [
  {
    title: "1. Data We Collect",
    items: [
      "Account Data: Email address, securely hashed password, display name, country code, and currency/language preference.",
      "Public Listing & Media Data: Public profile URL, platform, category, title, description, optional Bio Page links, and optimized WebP avatars/banners (EXIF & GPS metadata stripped automatically).",
      "Billing & Transaction Metadata: Payment gateway (Razorpay, Cashfree, Stripe, or PayPal), invoice number, USD base amount, sponsorship tier (6-month or 1-year), local currency charge, FX rate snapshot, fee/tax breakdown, and order status. We NEVER store raw card numbers, CVVs, or UPI PINs.",
      "Security, Consent & Anti-Fraud Logs: Cookie consent preferences, terms acceptance records, rate-limit counters, anonymized click fingerprints, abuse reports, and moderation audit logs.",
    ],
  },
  {
    title: "2. Legal Basis & Purpose of Processing",
    items: [
      "Contract Performance: Account login, listing moderation, sponsorship duration tracking, automatic shift to Free upon expiry, invoicing, and support.",
      "Legitimate Interests: Anti-fraud, bot/DDoS protection, payment webhook verification, and platform security.",
      "Legal Obligation: Tax/GST invoicing, accounting retention, and lawful regulatory compliance.",
      "Consent: Optional analytics, marketing digests, and non-essential cookies managed via Cookie Settings.",
    ],
  },
  {
    title: "3. Global Privacy Rights (India DPDP, EU/UK GDPR, CCPA/CPRA)",
    items: [
      "Right to Access & Data Portability: Request a machine-readable copy of your personal data.",
      "Right to Correction: Update account and listing details directly inside your dashboard.",
      "Right to Erasure / Deletion: Request permanent deletion of your account and non-mandatory personal data (excluding statutory financial/tax ledgers).",
      "Right to Opt Out / Withdraw Consent: Manage optional cookies anytime from Cookie Settings in the footer. We never sell or share personal data for cross-context behavioral advertising.",
      "Right to Grievance Redressal: Contact our Grievance & Data Protection Officer or your local supervisory authority (e.g., Data Protection Board of India, EU DPA, UK ICO, or California Privacy Protection Agency).",
    ],
  },
  {
    title: "4. Security Measures & International Data Transfers",
    body: "All traffic is encrypted over HTTPS/TLS. Passwords are stored using adaptive hashing (bcrypt). Access to admin moderation and payment verification is protected by role-based access control. Because Degepe serves global users from India, data may be processed on secure cloud infrastructure with strict contractual safeguards.",
  },
  {
    title: "5. Data Retention & Children's Privacy",
    body: "Account data is retained while your account stays active. Financial invoices and tax records are kept solely for legally mandated audit periods. Our services are NOT directed to individuals under 18 years of age (or under 13/16 where higher parental consent applies).",
  },
  {
    title: "6. Contact Privacy & Grievance Officer",
    body: `Email: ${BRAND.supportEmail} (Subject: "Privacy / Data Request" or "Grievance"). We acknowledge requests within 24–48 hours and complete statutory requests within required legal timelines.`,
  },
];

export default function PrivacyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      subtitle={`Comprehensive global privacy notice explaining how ${BRAND.name} handles personal data across India (DPDP Act 2023), EU/UK (GDPR), and the US (CCPA/CPRA).`}
      badge="DPDP · GDPR · CCPA"
      showLegalNotice
    >
      {PRIVACY_SECTIONS.map((s) => (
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
