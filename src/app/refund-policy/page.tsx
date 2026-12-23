import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";

export const metadata = {
  title: "Refund & Chargeback Policy",
  description: `Clear billing, refund eligibility, cancellation, and dispute resolution rules on ${BRAND.name}.`,
};

const REFUND_SECTIONS = [
  {
    title: "1. General Rule (Immediate Promotional Delivery)",
    body: `Because paid leaderboard placement and visibility begin immediately upon verified payment confirmation (Stripe or PayPal webhook reconciliation), confirmed promotional bids are generally non-refundable once published on the selected competition leaderboard.`,
  },
  {
    title: "2. When You ARE Eligible for a Refund",
    items: [
      "Duplicate charge caused by a payment gateway or network retry error.",
      "Verified unauthorized transaction reported promptly.",
      "Payment succeeded for a listing that was subsequently rejected by moderation prior to receiving public placement.",
      "Technical failure where your payment settled but your bid credit was never applied to the selected competition.",
      "Any refund expressly mandated by applicable consumer protection laws in your jurisdiction.",
    ],
  },
  {
    title: "3. Non-Refundable Situations",
    items: [
      "Being outbid by another competitor after your listing received verified placement (your bid remains active at its confirmed dollar amount).",
      "Dissatisfaction with the number of followers, likes, sales, or clicks received (we do not guarantee outcomes).",
      "Account or listing suspension caused by violating our Rules (phishing, impersonation, illegal content, or fake engagement).",
      "Forgetting which independent arena (Daily / Weekly / Monthly / All-Time) you selected when clearly displayed at checkout.",
    ],
  },
  {
    title: "4. How to Request a Refund & Processing Timelines",
    body: `Email ${BRAND.supportEmail} with your Invoice Number (e.g., CR-2026-1001), payment gateway (Stripe or PayPal), and a brief explanation. Approved refunds are returned to the original payment method within 5–10 business days depending on your bank or card issuer. Chargebacks filed fraudulently may result in permanent account suspension.`,
  },
  {
    title: "5. Currency & Exchange Rate Differences",
    body: "All authoritative ledger refunds are calculated in USD integer cents. If you paid in a local currency (e.g., INR, EUR, GBP), your bank or payment provider converts the refunded USD amount at its prevailing exchange rate.",
  },
  {
    title: "6. Creator Bio Subscriptions & CPC Click Credits",
    items: [
      "Monthly Creator Bio subscriptions ($1 Starter, $3 Pro, $10 Unlimited) can be cancelled or downgraded anytime from /dashboard/plans. On downgrade, excess connected social links are safely preserved and hidden rather than deleted.",
      "CPC click credits are consumed only by server-verified valid clicks. If Trust & Safety invalidates a billed click as fraudulent or automated, that click credit is automatically restored to the campaign (reactivating an exhausted campaign if applicable).",
      "Display banner and battle sponsorships that are rejected prior to going live qualify for a full refund or placement credit.",
    ],
  },
];

export default function RefundPolicyPage() {
  return (
    <LegalPageShell
      title="Refund & Chargeback Policy"
      subtitle={`Transparent guidelines explaining when refunds apply, how duplicate charges are handled, and how to contact billing support.`}
      badge="Billing & Refunds"
      showLegalNotice
    >
      {REFUND_SECTIONS.map((s) => (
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
