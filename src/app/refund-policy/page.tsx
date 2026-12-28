import { LegalPageShell } from "@/components/legal-page-shell";
import { BRAND } from "@/config/brand";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Refund, Cancellation & Delivery Policy",
  description: `Clear billing, cancellation, refund eligibility, digital service delivery, and chargeback policy for ${BRAND.name}.`,
  path: "/refund-policy",
  badge: "REFUND & DELIVERY",
  variant: "legal",
});

const REFUND_SECTIONS = [
  {
    title: "1. Digital Service Delivery Policy (No Physical Shipping)",
    body: `${BRAND.name} provides 100% digital promotional listing services delivered electronically on ${BRAND.domain}. There is no physical shipping. Once payment is verified (via Razorpay, Cashfree, Stripe, or PayPal), sponsored listings activate electronically — immediately in auto-confirm mode or within 24 hours when manual verification is enabled — for the selected 6-month (180-day) or 1-year (365-day) term.`,
  },
  {
    title: "2. Cancellation Policy",
    items: [
      "Before Activation: You may request cancellation before your listing is published or activated by emailing support@degepe.com with your invoice number.",
      "Recurring Subscriptions (Bio Plans): Cancel or downgrade anytime inside your Creator Panel (/dashboard/plans). Access continues until the end of the current billing cycle, and excess bio links remain safely hidden rather than deleted.",
      "After Sponsored Listing Expiry: No cancellation is needed — sponsored channels do NOT auto-charge or auto-renew; they automatically shift to People's Choice — Free when the 6-month or 1-year term ends.",
    ],
  },
  {
    title: "3. When You Are Eligible for a Refund",
    items: [
      "Duplicate or accidental double charge verified via payment gateway records.",
      "Verified unauthorized transaction reported promptly.",
      "Payment succeeded for a listing that was rejected during moderation prior to receiving public placement.",
      "Digital products, templates, or online courses that fail to deliver electronic access or are materially misrepresented / prohibited.",
      "Technical error where payment settled but promotional placement or click credits were not delivered.",
      "Any refund expressly mandated by applicable consumer protection law in your jurisdiction.",
    ],
  },
  {
    title: "4. Non-Refundable Situations",
    items: [
      "Being outbid by another advertiser after verified placement began (maximum #1 spotlight hold per Daily cycle is 1 day, and any rank can be outbid at any time).",
      "Subjective dissatisfaction with followers, likes, sales, or clicks (no traffic or revenue outcomes are guaranteed).",
      "Suspension or removal resulting from violating our Rules (phishing, impersonation, illegal content, or fake engagement).",
      "Selecting the wrong independent arena (Daily / Weekly / Monthly / Half-Yearly / Yearly) after clearly reviewing and confirming checkout.",
    ],
  },
  {
    title: "5. How to Request a Refund & Timeline",
    body: `Email ${BRAND.supportEmail} with your Invoice Number (e.g., DG-2026-1006), payment gateway used (Razorpay, Cashfree, Stripe, or PayPal), and reason. Refund requests are reviewed within 2 business days. Approved refunds are credited back to the original payment method within 5–7 business days (bank/card settlement times vary by issuer).`,
  },
  {
    title: "6. Currency & FX Rounding",
    body: "All authoritative ledger calculations use integer USD cents. Refunds on payments made in INR, EUR, GBP, CAD, or AUD are processed via the original gateway using the bank or provider's prevailing conversion rate.",
  },
];

export default function RefundPolicyPage() {
  return (
    <LegalPageShell
      title="Refund, Cancellation & Delivery Policy"
      subtitle="Transparent refund eligibility, cancellation rules, 5–7 business day refund timeline, and electronic digital delivery policy — compliant with Razorpay, Cashfree, Stripe, PayPal, and global consumer laws."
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
