import type { Metadata } from "next";
import Link from "next/link";
import {
  ShoppingBag,
  GraduationCap,
  FileDown,
  CalendarClock,
  Sparkles,
  Store,
  ShieldCheck,
  CreditCard,
  ArrowRight,
  Check,
  TrendingUp,
  Globe2,
  Percent,
  Lock,
  Mail,
  Zap,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { buildPageMetadata } from "@/lib/seo";
import {
  buildBreadcrumbJsonLd,
  buildFaqJsonLd,
  buildHowToJsonLd,
  buildServiceJsonLd,
} from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";
import { DEFAULT_STUDIO_PLANS, formatStudioMoney } from "@/services/creator-studio/pricing";
import { HeroFloatingIcons } from "@/components/hero-floating-icons";
import { SellShowcaseClient } from "@/components/sell-showcase-client";
import { EcosystemPainPoints } from "@/components/ecosystem-pain-points";

export const metadata: Metadata = buildPageMetadata({
  title: "Sell Digital Products & Online Courses",
  description:
    "Launch your digital storefront on Degepe. Sell eBooks, PDFs, templates, presets, online courses, and 1:1 coaching calls globally. Keep 95%–99% of every eligible sale.",
  path: "/sell",
  badge: "CREATOR COMMERCE",
  variant: "sell",
  price: "5%–1%",
  meta: ["PDFs & Templates", "Online Courses", "Instant Protected Delivery"],
  keywords: [
    "sell digital products",
    "sell online courses",
    "creator storefront",
    "sell ebooks India",
    "link in bio store",
    "Degepe Creator Studio",
  ],
});

const PRODUCT_TYPES = [
  {
    icon: FileDown,
    title: "Digital Downloads & Templates",
    desc: "Sell eBooks, PDFs, Notion/Figma/Canva templates, LUTs, presets, code kits, checklists, and audio packs with instant token-protected delivery.",
    badge: "Instant Delivery",
  },
  {
    icon: GraduationCap,
    title: "Online Courses & Workshops",
    desc: "Structure modules, lessons, downloadable resources, and cohorts directly inside Creator Studio. Charge one-time or bundle with coupons.",
    badge: "High Margin",
  },
  {
    icon: CalendarClock,
    title: "1:1 Bookings & Coaching",
    desc: "Monetize paid strategy calls, portfolio reviews, audits, and mentoring sessions with automated slot holds and instant confirmation emails.",
    badge: "Paid Calls",
  },
  {
    icon: Store,
    title: "Branded Bio Storefront",
    desc: "Get a fast, mobile-first storefront at /bio/yourhandle alongside your social links, verified ownership badge, and free leaderboard exposure.",
    badge: "All-in-One Hub",
  },
  {
    icon: Zap,
    title: "Coupons, Bundles & AutoDM",
    desc: "Boost conversion with percentage or flat discount codes, expiry dates, usage caps, custom domains, and automated fan reply workflows.",
    badge: "Growth Tools",
  },
  {
    icon: Globe2,
    title: "Global Checkout & Compliance",
    desc: "Ready for Razorpay, Cashfree, Stripe & PayPal with transparent INR/USD pricing, tax-excluded fee math, digital invoices, and refund handling.",
    badge: "Global Ready",
  },
];

const STEPS = [
  {
    num: "01",
    title: "Create Your Free Storefront",
    desc: "Sign in, open Creator Studio (/studio), claim your /bio/handle link, and verify your social profile or domain — zero passwords required.",
  },
  {
    num: "02",
    title: "Upload Digital Products or Courses",
    desc: "Add eBooks, templates, presets, full online courses, or 1:1 bookings. Set prices, preview media, coupons, and refund notes clearly.",
  },
  {
    num: "03",
    title: "Share & Promote Globally",
    desc: "Pin your store in your bio, get discovered free on Organic Creators & People's Choice, or sponsor your channel (3 months · $1+ USD min).",
  },
  {
    num: "04",
    title: "Collect Revenue & Keep Up to 99%",
    desc: "Buyers receive instant electronic access & invoices. Degepe charges only 5% (Free), 2% (Creator Pro), or 1% (Agency) on eligible sales.",
  },
];

const FAQS = [
  {
    q: "What can I sell on Degepe?",
    a: "Lawful digital goods and online services including eBooks, PDF guides, design/video templates, presets, code/SaaS kits, recorded or live online courses, workshops, and 1:1 coaching calls. Illegal, pirated, adult, gambling, malware, or fake-engagement products are strictly prohibited.",
  },
  {
    q: "How much does Degepe charge per sale?",
    a: "On the Free Studio plan (₹0/mo), you can publish up to 3 offers with a 5% platform fee on eligible sales. Creator Pro (₹299/mo or ₹2,990/yr) lowers the fee to 2% with unlimited offers, courses, coupons & custom domains. Agency (₹999/mo) drops the fee to 1% for up to 10 consenting creators.",
  },
  {
    q: "Is there any platform fee on my own freebies or sponsorships?",
    a: "No. Zero platform fee is charged on free ($0 / ₹0) lead-magnet downloads, Studio plan subscriptions, or leaderboard sponsorships.",
  },
  {
    q: "How do buyers receive their purchased product or course?",
    a: "Immediately upon verified payment confirmation, buyers get a secure electronic download link or course/booking access in their receipt and Purchases dashboard (/me/purchases). No physical shipping is involved.",
  },
  {
    q: "How are refunds and disputes handled?",
    a: "Clear refund, cancellation, and digital delivery terms are displayed before checkout. Duplicate charges, failed deliveries, or non-compliant listings qualify for full refunds within 5–7 business days. Contact support@degepe.com anytime.",
  },
];

export default function SellPage() {
  return (
    <div className="w-full pb-16">
      <JsonLd
        data={buildServiceJsonLd({
          name: `${BRAND.name} Creator Commerce — Sell Digital Products & Courses`,
          description:
            "Launch your digital storefront on Degepe to sell eBooks, PDFs, templates, presets, online courses, and 1:1 bookings with 1%–5% platform fees.",
          path: "/sell",
          offers: DEFAULT_STUDIO_PLANS.map((plan) => ({
            name: plan.name,
            price: String(Math.round(plan.priceMonthlyMinor / 100)),
            priceCurrency: "INR",
            description: `${(plan.platformFeeBps / 100).toFixed(0)}% platform fee — ${plan.tagline}`,
          })),
        })}
      />
      <JsonLd
        data={buildHowToJsonLd({
          name: `How to Sell Digital Products & Online Courses on ${BRAND.name}`,
          description: "Go live with your digital product or course storefront in 4 simple steps.",
          path: "/sell",
          steps: STEPS.map((s) => ({ name: s.title, text: s.desc })),
        })}
      />
      <JsonLd data={buildFaqJsonLd(FAQS)} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Sell Digital Products & Courses", path: "/sell" },
        ])}
      />
      {/* Hero Section */}
      <section className="relative mx-auto w-full max-w-[1200px] overflow-hidden px-4 py-12 sm:px-6 sm:py-16 text-center">
        <HeroFloatingIcons density="HIGH" opacityPercent={20} />
        <div className="relative z-10 mx-auto max-w-3xl space-y-5">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider"
            style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <ShoppingBag className="h-3.5 w-3.5" /> Creator Commerce · Digital Products &amp; Courses
          </span>

          <h1 className="text-[clamp(2rem,4.5vw,3.2rem)] font-extrabold tracking-tight text-[var(--fg)] leading-[1.1]">
            Sell Digital Products &amp; Courses Directly to Your Audience
          </h1>

          <p className="mx-auto max-w-2xl text-sm sm:text-base text-[var(--fg-muted)] leading-relaxed">
            Turn your followers into revenue without juggling five tools. Launch eBooks, templates, presets, online courses, and 1:1 bookings on your own{" "}
            <strong className="text-[var(--fg)]">/bio/handle</strong> storefront — start <strong className="text-[var(--fg)]">100% free</strong> and keep up to{" "}
            <strong className="text-[var(--fg)]">95%–99%</strong> of every eligible sale.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/studio"
              className="inline-flex h-12 items-center gap-2 rounded-xl px-6 text-sm font-bold text-white shadow-sm transition hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              <Sparkles className="h-4 w-4" />
              Open Creator Studio (Free)
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/dashboard?tab=studio"
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors"
            >
              Manage My Store
            </Link>
            <Link
              href="/me/purchases"
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-5 text-sm font-semibold text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
            >
              My Purchases
            </Link>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-3 text-xs font-semibold text-[var(--fg-muted)]">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-500" /> ₹0 to start selling (3 free offers)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Percent className="h-4 w-4" style={{ color: "var(--accent)" }} /> Low 5% / 2% / 1% platform fee
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-4 w-4 text-violet-500" /> Instant protected delivery
            </span>
          </div>
        </div>
      </section>

      {/* Revenue Highlight Strip (Creator + Platform Value) */}
      <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 mb-12">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {[
            { label: "Creator Net Share", value: "95%–99%", sub: "Before gateway charges" },
            { label: "Start Selling Free", value: "3 Offers", sub: "Unlimited on Creator Pro" },
            { label: "Digital Delivery", value: "Instant", sub: "Signed secure links & receipts" },
            { label: "Global Gateways", value: "4+ Ready", sub: "Razorpay · Cashfree · Stripe · PayPal" },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center space-y-1"
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                {stat.label}
              </p>
              <p className="text-2xl sm:text-3xl font-black tabular-nums" style={{ color: "var(--accent)" }}>
                {stat.value}
              </p>
              <p className="text-[11px] text-[var(--fg-muted)]">{stat.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Digital Product Showcase & Earnings Calculator */}
      <div className="mb-14">
        <SellShowcaseClient />
      </div>

      {/* Real-World Creator Pain Points & Solutions */}
      <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 mb-14">
        <EcosystemPainPoints
          lockedSegment="CREATOR"
          title="Why Creators Switch to Degepe Studio"
          subtitle="Built to solve the 5 biggest problems reported by creators in 2025–2026: visibility squeeze, income volatility, rented platforms, conversion friction & burnout."
        />
      </section>

      {/* What You Can Sell Grid */}
      <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 mb-14 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--fg)]">
              Everything You Can Sell on {BRAND.name}
            </h2>
            <p className="mt-1 text-sm text-[var(--fg-muted)]">
              Built for creators, educators, designers, developers, coaches, and agencies worldwide.
            </p>
          </div>
          <Link href="/studio" className="text-xs font-bold hover:underline" style={{ color: "var(--accent)" }}>
            Launch Your First Offer →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PRODUCT_TYPES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 space-y-3 transition-colors hover:border-[var(--accent)]/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
                    style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--fg-muted)]">
                    {item.badge}
                  </span>
                </div>
                <h3 className="text-base font-bold text-[var(--fg)]">{item.title}</h3>
                <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Transparent Creator Studio Plans & Revenue Model */}
      <section id="pricing" className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 mb-14 space-y-6">
        <div className="text-center space-y-2 max-w-2xl mx-auto">
          <span className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
            Transparent Revenue Sharing
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            Simple Plans. Lower Fees as You Grow.
          </h2>
          <p className="text-sm text-[var(--fg-muted)]">
            Platform fees apply only to paid merchandise subtotals (excluding separately charged taxes). Free products, Studio subscriptions, and sponsorships carry 0% platform fee.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {DEFAULT_STUDIO_PLANS.map((plan) => {
            const isPro = plan.code === "PRO";
            const feePercent = (plan.platformFeeBps / 100).toFixed(0);
            return (
              <div
                key={plan.code}
                className={`relative flex flex-col justify-between rounded-3xl border p-6 sm:p-7 space-y-6 ${
                  isPro
                    ? "border-[var(--accent)] bg-[var(--surface)] ring-2 ring-[var(--accent)]/15 shadow-sm"
                    : "border-[var(--border)] bg-[var(--surface)]"
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-extrabold text-[var(--fg)]">{plan.name}</h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                        isPro
                          ? "text-white"
                          : "border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--fg-muted)]"
                      }`}
                      style={isPro ? { backgroundColor: "var(--accent)" } : undefined}
                    >
                      {feePercent}% Fee
                    </span>
                  </div>

                  <div>
                    <p className="text-3xl font-black text-[var(--fg)] tabular-nums">
                      {plan.priceMonthlyMinor === 0
                        ? "Free"
                        : `${formatStudioMoney(plan.priceMonthlyMinor, "INR", { compact: true })}/mo`}
                    </p>
                    <p className="text-xs text-[var(--fg-muted)] mt-1">
                      {plan.priceAnnualMinor > 0
                        ? `Or ${formatStudioMoney(plan.priceAnnualMinor, "INR", { compact: true })}/year (2 months free)`
                        : "Start selling today with no upfront cost"}
                    </p>
                  </div>

                  <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{plan.tagline}</p>

                  <ul className="space-y-2 border-t border-[var(--border)] pt-4 text-xs text-[var(--fg)]">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2">
                        <Check className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/studio"
                  className={`inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-bold transition hover:opacity-90 ${
                    isPro
                      ? "text-white"
                      : "border border-[var(--border)] bg-[var(--bg)] text-[var(--fg)] hover:bg-[var(--surface-muted)]"
                  }`}
                  style={isPro ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  {plan.code === "FREE"
                    ? "Start Selling Free"
                    : plan.code === "PRO"
                      ? "Launch Creator Pro"
                      : "Launch Agency Studio"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>

        <p className="text-center text-[11px] text-[var(--fg-muted)]">
          Example: Sell a ₹499 eBook on the Free plan → Degepe fee is ₹24.95 (5%), leaving ₹474.05 before applicable gateway fees/taxes.
        </p>
      </section>

      {/* 4-Step How Selling Works */}
      <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 mb-14 space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-extrabold tracking-tight text-[var(--fg)]">
            Go Live in 4 Simple Steps
          </h2>
          <p className="text-sm text-[var(--fg-muted)]">
            Combine free discovery, paid leaderboard visibility, and digital product sales in one ecosystem.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STEPS.map((s) => (
            <div
              key={s.num}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-2"
            >
              <span className="text-xs font-black tracking-wider" style={{ color: "var(--accent)" }}>
                STEP {s.num}
              </span>
              <h3 className="text-sm font-bold text-[var(--fg)]">{s.title}</h3>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Compliance & Trust Notice (Razorpay / Cashfree / Global) */}
      <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 mb-14">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface-muted)]/55 p-6 sm:p-8 grid gap-6 md:grid-cols-2 md:items-center">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" /> Gateway &amp; Global Compliance Ready
            </span>
            <h2 className="text-xl font-extrabold text-[var(--fg)]">
              Transparent Digital Commerce You &amp; Your Buyers Can Trust
            </h2>
            <p className="text-xs sm:text-sm text-[var(--fg-muted)] leading-relaxed">
              Every digital product and course sold through {BRAND.name} operates under clear electronic delivery rules, KYC/seller safety review, transparent pricing &amp; tax separation, and documented refund/cancellation policies built for Razorpay, Cashfree, Stripe, PayPal, DPDP, GDPR, and CCPA compliance.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-xs">
              <Link href="/terms" className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-semibold hover:underline">
                Terms of Service
              </Link>
              <Link href="/refund-policy" className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-semibold hover:underline">
                Refund &amp; Delivery Policy
              </Link>
              <Link href="/acceptable-use" className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-semibold hover:underline">
                Acceptable Use
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <CreditCard className="h-4 w-4" style={{ color: "var(--accent)" }} />
              <p className="font-bold text-[var(--fg)]">Secure Payments</p>
              <p className="text-[11px] text-[var(--fg-muted)]">No card/UPI PIN data stored on our servers.</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <TrendingUp className="h-4 w-4 text-emerald-500" />
              <p className="font-bold text-[var(--fg)]">Promote Your Store</p>
              <p className="text-[11px] text-[var(--fg-muted)]">Pair with 3-month ($1+ USD) sponsored leaderboard spots.</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <Lock className="h-4 w-4 text-violet-500" />
              <p className="font-bold text-[var(--fg)]">Protected Downloads</p>
              <p className="text-[11px] text-[var(--fg-muted)]">Time-limited signed download tokens for buyers.</p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-1">
              <Mail className="h-4 w-4 text-amber-500" />
              <p className="font-bold text-[var(--fg)]">Seller &amp; Buyer Desk</p>
              <a href="mailto:support@degepe.com" className="text-[11px] underline text-[var(--fg-muted)] hover:text-[var(--fg)]">
                support@degepe.com
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 mb-14 space-y-4">
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--fg)]">
          Selling FAQs
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {FAQS.map((item) => (
            <div
              key={item.q}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-1.5"
            >
              <h3 className="text-sm font-bold text-[var(--fg)]">{item.q}</h3>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <div
          className="rounded-3xl border border-[var(--accent)]/30 p-8 sm:p-10 text-center space-y-4"
          style={{
            background: "linear-gradient(135deg, var(--accent-soft) 0%, var(--surface) 60%)",
          }}
        >
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--fg)]">
            Ready to Launch Your Digital Product or Course?
          </h2>
          <p className="mx-auto max-w-xl text-sm text-[var(--fg-muted)]">
            Publish your first 3 offers free inside Creator Studio and reach global buyers directly from your Degepe profile.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <Link
              href="/studio"
              className="inline-flex h-12 items-center gap-2 rounded-xl px-7 text-sm font-bold text-white shadow-sm hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Start Selling Now <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/promote"
              className="inline-flex h-12 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-6 text-sm font-bold text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            >
              Promote on Leaderboard
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
