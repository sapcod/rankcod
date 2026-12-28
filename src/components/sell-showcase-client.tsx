"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  Sparkles,
  BadgeCheck,
  Star,
  ArrowUpRight,
  Percent,
  CheckCircle2,
  X,
  ShoppingBag,
  GraduationCap,
  FileDown,
  CalendarClock,
  Lock,
  Maximize2,
} from "lucide-react";
import { DEFAULT_STUDIO_PLANS } from "@/services/creator-studio/pricing";
import { useEcosystemStore, formatCampaignMoney, type BrandCurrency } from "@/lib/ecosystem-store";

interface ShowcaseProduct {
  id: string;
  title: string;
  seller: string;
  type: "EBOOK" | "COURSE" | "TEMPLATE" | "COACHING";
  category: string;
  currency: BrandCurrency;
  priceCents: number;
  sales: number;
  rating: number;
  banner: string;
  desc: string;
  deliverables: string;
}

const SHOWCASE_PRODUCTS: ShowcaseProduct[] = [
  {
    id: "prod-sell-1",
    title: "Ultimate Next.js & AI SaaS Starter Kit",
    seller: "Vikram Builds",
    type: "TEMPLATE",
    category: "Code & SaaS",
    currency: "USD",
    priceCents: 4900,
    sales: 412,
    rating: 4.9,
    banner: "/products/saas-starter-kit.jpg",
    desc: "Production-ready Next.js App Router boilerplate with auth, billing, SEO, and AI prompt templates.",
    deliverables: "Instant ZIP download + GitHub repo invite + lifetime updates",
  },
  {
    id: "prod-sell-2",
    title: "30-Day Reels Growth & Editing Playbook",
    seller: "Ananya Glow",
    type: "COURSE",
    category: "Content Creation",
    currency: "INR",
    priceCents: 149900,
    sales: 890,
    rating: 4.8,
    banner: "/products/reels-course.jpg",
    desc: "Step-by-step video course covering hooks, lighting, pacing, and brand deal pitching for Instagram & Shorts.",
    deliverables: "18 HD video lessons + LUT pack + Notion content calendar",
  },
  {
    id: "prod-sell-3",
    title: "Creator Media Kit & Pitch Deck Bundle",
    seller: "Meera Studio",
    type: "EBOOK",
    category: "Design & Templates",
    currency: "INR",
    priceCents: 49900,
    sales: 628,
    rating: 4.9,
    banner: "/products/media-kit-bundle.jpg",
    desc: "Convert more brand sponsorships with editable Canva & Figma media kits plus proven outreach email scripts.",
    deliverables: "Figma + Canva source links + 12 cold-email pitch templates",
  },
  {
    id: "prod-sell-4",
    title: "1:1 Brand Sponsorship & Rate Audit (45m)",
    seller: "Rohan Tech",
    type: "COACHING",
    category: "Coaching & Calls",
    currency: "USD",
    priceCents: 7500,
    sales: 184,
    rating: 5.0,
    banner: "/products/coaching-call.jpg",
    desc: "Personalized strategy session reviewing your channel metrics, pricing tiers, and direct brand pitch angle.",
    deliverables: "45-min video call + custom rate card PDF + recording",
  },
];

const TYPE_META: Record<ShowcaseProduct["type"], { label: string; icon: typeof FileDown }> = {
  EBOOK: { label: "eBook / PDF", icon: FileDown },
  COURSE: { label: "Course", icon: GraduationCap },
  TEMPLATE: { label: "Template", icon: ShoppingBag },
  COACHING: { label: "1:1 Call", icon: CalendarClock },
};

export function SellShowcaseClient() {
  const { createMarketplaceOrder } = useEcosystemStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | ShowcaseProduct["type"]>("ALL");
  const [currencyFilter, setCurrencyFilter] = useState<"ALL" | BrandCurrency>("ALL");
  const [sortBy, setSortBy] = useState<"DEFAULT" | "SALES_DESC" | "PRICE_ASC">("DEFAULT");

  // Interactive Seller Earnings Calculator
  const [calcCurrency, setCalcCurrency] = useState<BrandCurrency>("INR");
  const [calcPrice, setCalcPrice] = useState(499);
  const [calcSales, setCalcSales] = useState(100);
  const [calcPlanCode, setCalcPlanCode] = useState<"FREE" | "PRO" | "AGENCY">("PRO");

  const [detailItem, setDetailItem] = useState<ShowcaseProduct | null>(null);
  const [lightboxItem, setLightboxItem] = useState<ShowcaseProduct | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = SHOWCASE_PRODUCTS.filter((p) => {
      if (typeFilter !== "ALL" && p.type !== typeFilter) return false;
      if (currencyFilter !== "ALL" && p.currency !== currencyFilter) return false;
      if (q && !`${p.title} ${p.seller} ${p.category} ${p.desc}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortBy === "SALES_DESC") return [...list].sort((a, b) => b.sales - a.sales);
    if (sortBy === "PRICE_ASC") return [...list].sort((a, b) => a.priceCents - b.priceCents);
    return list;
  }, [searchQuery, typeFilter, currencyFilter, sortBy]);

  const activePlan = DEFAULT_STUDIO_PLANS.find((p) => p.code === calcPlanCode) ?? DEFAULT_STUDIO_PLANS[0];
  const feePct = activePlan.platformFeeBps / 100;
  const grossRevenue = calcPrice * calcSales;
  const platformFee = Math.round((grossRevenue * feePct) / 100);
  const netProfit = Math.max(0, grossRevenue - platformFee);
  const sym = calcCurrency === "INR" ? "₹" : "$";
  const loc = calcCurrency === "INR" ? "en-IN" : "en-US";

  function handleQuickOrder(item: ShowcaseProduct) {
    createMarketplaceOrder(
      {
        id: item.id,
        creatorName: item.seller,
        creatorSlug: item.seller.toLowerCase().replace(/\s+/g, "-"),
        title: item.title,
        description: item.desc,
        platform: "Website",
        category: item.category,
        currency: item.currency,
        priceCents: item.priceCents,
        deliveryDays: 1,
        revisions: 1,
        deliverables: item.deliverables,
      },
      "Guest Buyer",
      `Instant digital order from /sell showcase (${TYPE_META[item.type].label})`
    );
    setDetailItem(null);
    setToast(`Order initiated for "${item.title}"! Track it inside Marketplace Orders & Admin Payments.`);
    setTimeout(() => setToast(null), 5000);
  }

  return (
    <div className="space-y-12">
      {/* Live Digital Products Showcase */}
      <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider mb-1.5"
              style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Sparkles className="h-3 w-3" /> Live Creator Storefronts
            </span>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--fg)]">
              Trending Digital Products &amp; Courses ({visibleProducts.length})
            </h2>
            <p className="text-xs text-[var(--fg-muted)] mt-0.5">
              Verified creators selling globally with instant signed delivery &amp; transparent fees.
            </p>
          </div>
          <Link
            href="/marketplace"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold hover:border-[var(--accent)]"
            style={{ color: "var(--accent)" }}
          >
            Browse Full Marketplace <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* 4-column Filter Bar */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-[var(--fg-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses, kits, creators..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] pl-8 pr-3 py-2 text-xs text-[var(--fg)]"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as "ALL" | ShowcaseProduct["type"])}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="ALL">All Product Types</option>
            <option value="TEMPLATE">Templates &amp; Code Kits</option>
            <option value="COURSE">Online Courses</option>
            <option value="EBOOK">eBooks &amp; PDFs</option>
            <option value="COACHING">1:1 Coaching Calls</option>
          </select>
          <select
            value={currencyFilter}
            onChange={(e) => setCurrencyFilter(e.target.value as "ALL" | BrandCurrency)}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="ALL">All Currencies</option>
            <option value="INR">₹ INR</option>
            <option value="USD">$ USD</option>
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "DEFAULT" | "SALES_DESC" | "PRICE_ASC")}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="DEFAULT">Sort: Featured</option>
            <option value="SALES_DESC">Most Sold</option>
            <option value="PRICE_ASC">Price: Low to High</option>
          </select>
        </div>

        {/* Quick Category Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "ALL", label: "All Formats" },
              { id: "TEMPLATE", label: "Templates & Kits" },
              { id: "COURSE", label: "Online Courses" },
              { id: "EBOOK", label: "eBooks & PDFs" },
              { id: "COACHING", label: "1:1 Coaching" },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setTypeFilter(pill.id)}
              className={`rounded-full px-3.5 py-1.5 text-[11px] font-extrabold cursor-pointer transition-all ${
                typeFilter === pill.id
                  ? "bg-[var(--accent)] text-white shadow-xs"
                  : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-[var(--accent)] hover:text-[var(--fg)]"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        {/* Product Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {visibleProducts.map((item) => {
            const Icon = TYPE_META[item.type].icon;
            return (
              <article
                key={item.id}
                className="group overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] flex flex-col shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[var(--accent)]/70 hover:shadow-xl"
              >
                <button
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  aria-label={`Zoom preview for ${item.title}`}
                  className="relative aspect-[16/9] w-full overflow-hidden border-b border-[var(--border)] bg-[#0B1221] cursor-zoom-in text-left"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.banner}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
                  />
                  <span className="pointer-events-none absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold text-white opacity-0 backdrop-blur-xs transition-opacity duration-200 group-hover:opacity-100">
                    <Maximize2 className="h-3 w-3" /> Preview
                  </span>
                </button>
                <div className="p-4 space-y-3 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                      <Icon className="h-3 w-3" /> {TYPE_META[item.type].label}
                    </span>
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                      <Star className="h-2.5 w-2.5 fill-current" /> {item.rating.toFixed(1)}
                    </span>
                  </div>
                  <h3 className="text-sm font-extrabold text-[var(--fg)] leading-snug line-clamp-2">
                    {item.title}
                  </h3>
                  <p className="text-[11px] font-semibold text-[var(--fg-muted)] flex items-center gap-1">
                    {item.seller} <BadgeCheck className="h-3.5 w-3.5 text-[#10B981]" /> · {item.sales} sales
                  </p>
                  <div className="mt-auto space-y-2.5 pt-2 border-t border-[var(--border)]">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-[var(--fg-muted)]">Price</span>
                      <span className="text-sm font-black tabular-nums" style={{ color: "var(--accent)" }}>
                        {formatCampaignMoney(item.priceCents, item.currency)}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailItem(item)}
                        className="inline-flex h-9 w-full items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 text-xs font-bold text-[var(--fg)] hover:border-[var(--accent)] cursor-pointer"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => handleQuickOrder(item)}
                        className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-xl px-3 text-xs font-bold text-white hover:opacity-90 cursor-pointer"
                        style={{ backgroundColor: "var(--accent)" }}
                      >
                        Buy <ArrowUpRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Interactive Seller Earnings & Fee Calculator */}
      <section className="mx-auto w-full max-w-[1200px] px-4 sm:px-6">
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-[#10B981]"
              >
                <Percent className="h-3 w-3" /> Creator Earnings Calculator
              </span>
              <h2 className="mt-2 text-xl font-extrabold text-[var(--fg)]">
                Estimate How Much You Keep Every Month
              </h2>
              <p className="text-xs text-[var(--fg-muted)]">
                Compare Free (5%), Creator Pro (2%), and Agency (1%) platform fee tiers.
              </p>
            </div>
            <div className="flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
              {(["INR", "USD"] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => {
                    setCalcCurrency(cur);
                    setCalcPrice(cur === "INR" ? 499 : 29);
                  }}
                  className={`rounded-lg px-3 py-1 text-xs font-extrabold cursor-pointer ${
                    calcCurrency === cur ? "bg-[var(--accent)] text-white" : "text-[var(--fg-muted)]"
                  }`}
                >
                  {cur === "INR" ? "₹ INR" : "$ USD"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[var(--fg-muted)]">
                Product Price: <strong className="text-[var(--fg)]">{sym}{calcPrice.toLocaleString(loc)}</strong>
              </label>
              <input
                type="range"
                min={calcCurrency === "INR" ? 99 : 5}
                max={calcCurrency === "INR" ? 4999 : 200}
                step={calcCurrency === "INR" ? 50 : 5}
                value={calcPrice}
                onChange={(e) => setCalcPrice(Number(e.target.value))}
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[var(--fg-muted)]">
                Monthly Sales: <strong className="text-[var(--fg)]">{calcSales} buyers</strong>
              </label>
              <input
                type="range"
                min={10}
                max={1000}
                step={10}
                value={calcSales}
                onChange={(e) => setCalcSales(Number(e.target.value))}
                className="w-full accent-[var(--accent)] cursor-pointer"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-[var(--fg-muted)]">Studio Plan Tier</label>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1">
                {DEFAULT_STUDIO_PLANS.map((p) => (
                  <button
                    key={p.code}
                    type="button"
                    onClick={() => setCalcPlanCode(p.code as "FREE" | "PRO" | "AGENCY")}
                    className={`rounded-lg py-1.5 text-[11px] font-extrabold cursor-pointer ${
                      calcPlanCode === p.code ? "bg-[var(--accent)] text-white" : "text-[var(--fg-muted)]"
                    }`}
                  >
                    {p.code} ({p.platformFeeBps / 100}%)
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Visual Revenue Split Bar */}
          <div className="space-y-1.5">
            <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
              <div
                className="h-full bg-[#10B981] transition-all duration-300"
                style={{ width: `${100 - feePct}%` }}
              />
              <div
                className="h-full transition-all duration-300"
                style={{ width: `${feePct}%`, backgroundColor: "var(--accent)" }}
              />
            </div>
            <div className="flex items-center justify-between text-[10.5px] font-bold">
              <span className="text-[#10B981]">Creator Share ({100 - feePct}%)</span>
              <span style={{ color: "var(--accent)" }}>Platform Fee ({feePct}%)</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4">
              <p className="text-[11px] font-bold text-[var(--fg-muted)]">Monthly Gross Sales</p>
              <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">
                {sym}{grossRevenue.toLocaleString(loc)}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--accent)]/30 bg-[var(--accent-soft)]/30 p-4">
              <p className="text-[11px] font-bold" style={{ color: "var(--accent)" }}>
                Degepe Fee ({feePct}%)
              </p>
              <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">
                {sym}{platformFee.toLocaleString(loc)}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/5 p-4">
              <p className="text-[11px] font-bold text-[#10B981]">You Keep / Month</p>
              <p className="text-2xl font-extrabold tabular-nums text-emerald-600">
                {sym}{netProfit.toLocaleString(loc)}
              </p>
            </div>
            <div className="rounded-2xl border border-violet-500/30 bg-violet-500/5 p-4">
              <p className="text-[11px] font-bold text-violet-600 dark:text-violet-300">Annual Net Estimate</p>
              <p className="text-2xl font-extrabold tabular-nums text-[var(--fg)]">
                {sym}{(netProfit * 12).toLocaleString(loc)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Detail Modal */}
      {detailItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setDetailItem(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-[16/8] w-full bg-[#0B1221]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={detailItem.banner} alt={detailItem.title} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="absolute right-3 top-3 rounded-xl bg-black/65 p-1.5 text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <p className="text-xs font-bold text-[var(--fg-muted)]">{detailItem.seller} · {detailItem.category}</p>
                <h3 className="text-lg font-extrabold text-[var(--fg)] mt-0.5">{detailItem.title}</h3>
              </div>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">{detailItem.desc}</p>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-3 text-xs">
                <p className="font-bold text-[var(--fg)]">What&apos;s Included:</p>
                <p className="text-[var(--fg-muted)] mt-0.5">{detailItem.deliverables}</p>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-emerald-600 font-bold">
                <Lock className="h-3.5 w-3.5" /> Instant signed digital delivery + receipt in /me/purchases
              </div>
              <div className="flex items-center justify-between border-t border-[var(--border)] pt-4">
                <span className="text-xl font-black tabular-nums" style={{ color: "var(--accent)" }}>
                  {formatCampaignMoney(detailItem.priceCents, detailItem.currency)}
                </span>
                <div className="flex gap-2">
                  <Link href="/studio" className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-bold text-[var(--fg)]">
                    Sell Similar
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleQuickOrder(detailItem)}
                    className="rounded-xl px-5 py-2 text-xs font-bold text-white cursor-pointer"
                    style={{ backgroundColor: "var(--accent)" }}
                  >
                    Buy Now
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-2xl border border-emerald-500/40 bg-emerald-600 px-4 py-3 text-xs font-bold text-white shadow-lg">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Full-Screen Image Preview Lightbox */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => setLightboxItem(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-3xl border border-white/15 bg-[#0B1221] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxItem.banner}
              alt={lightboxItem.title}
              className="w-full max-h-[75vh] object-contain bg-[#0B1221]"
            />
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Close preview"
              className="absolute right-3.5 top-3.5 rounded-full bg-black/65 p-2 text-white hover:bg-black/90 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-3.5 text-white">
              <div>
                <p className="text-sm font-extrabold">{lightboxItem.title}</p>
                <p className="text-xs text-white/70">
                  {lightboxItem.seller} · {TYPE_META[lightboxItem.type].label} · {formatCampaignMoney(lightboxItem.priceCents, lightboxItem.currency)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const chosen = lightboxItem;
                  setLightboxItem(null);
                  setDetailItem(chosen);
                }}
                className="rounded-xl px-4 py-2 text-xs font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: "var(--accent)" }}
              >
                View Product Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
