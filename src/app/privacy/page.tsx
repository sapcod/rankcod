import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Privacy Policy",
  description: `How ${BRAND.name} collects, uses, protects, and lets you control your personal data under global privacy standards.`,
};

const PRIVACY_SECTIONS = [
  {
    title: "1. Data We Collect",
    items: [
      "Account Data: Email address, hashed password (never stored in plaintext), display name, country code, and currency/language preference.",
      "Public Listing & Media Data: Public profile URL, platform, category, title, description, optional Bio Page links, and optimized WebP profile photo/logo/banner you choose to publish. All EXIF and GPS metadata are automatically stripped during server-side image processing.",
      "Private Contact & Verification: Private contact email (never shown publicly), email verification status, and ownership confirmation records.",
      "Billing & Transaction Metadata: Payment gateway (Razorpay, Cashfree, PayPal, or Stripe), invoice ID, USD base amount, Bio subscription tier, CPC credit balance, local currency charge, FX rate snapshot, tax/fee breakdown, and status. We never store raw credit card numbers on our servers.",
      "Consent, Anti-Spam & Security Logs: Cookie consent preferences, terms acceptance records, abuse reports, anonymized CPC click fingerprints for fraud prevention, rate-limit counters, spam risk signals, and audit logs.",
    ],
  },
  {
    title: "2. Why We Process Your Data",
    items: [
      "To authenticate your account, verify email ownership, and operate multi-account dashboards.",
      "To review, moderate, and publish approved public listings on independent leaderboards.",
      "To process payments, generate invoices, reconcile webhooks, handle refunds/disputes, and comply with tax/accounting laws.",
      "To prevent fraud, bots, phishing, click abuse, and unauthorized access.",
      "To send essential transactional alerts (approval/rejection, payment confirmation, overtaken alerts when enabled).",
    ],
  },
  {
    title: "3. Global Privacy Rights (India DPDP, EU/UK GDPR, US States)",
    body: "Depending on your location, you have the right to:",
    items: [
      "Access & Portability: Request a copy of the personal data we hold about you.",
      "Correction: Update inaccurate profile or listing details directly in your dashboard.",
      "Erasure / Account Deletion: Request deletion of your account and non-mandatory personal data (subject to statutory financial/tax record retention).",
      "Withdraw Consent: Change optional analytics, marketing, or email digest preferences anytime using Cookie Settings in the footer.",
      "Grievance / Complaints: Contact our Privacy & Grievance Officer at any time, or lodge a complaint with your local data protection authority (e.g., Data Protection Board of India under the DPDP Act 2023 once notified, EU supervisory authority, or UK ICO).",
    ],
  },
  {
    title: "4. Data Retention & International Transfers",
    body: "Account and listing data are retained while your account remains active. Immutable financial ledger records, invoices, and tax data are retained strictly for statutory audit periods required under applicable tax and accounting laws. Because our platform serves global customers from India, data may be processed in secure cloud infrastructure regions with standard encryption in transit (TLS) and at rest.",
  },
  {
    title: "5. We Never Sell Personal Data",
    body: `${BRAND.name} does not sell your private contact email, account credentials, or personal billing records to data brokers or third-party marketers.`,
  },
  {
    title: "6. Contact Our Privacy & Grievance Desk",
    body: `Email: ${BRAND.supportEmail} (Subject: "Privacy / Data Request"). We aim to acknowledge requests promptly and respond within timelines required by applicable law.`,
  },
];

export default function PrivacyPage() {
  return (
    <LegalPageShell
      title="Privacy Policy"
      subtitle={`Transparent explanation of what data ${BRAND.name} collects, how we protect it, and how you exercise your privacy rights globally.`}
      badge="DPDP · GDPR · UK GDPR"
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
