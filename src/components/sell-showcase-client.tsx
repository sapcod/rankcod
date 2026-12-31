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
  Bookmark,
  Calculator,
  ClipboardCheck,
  TrendingUp,
  Store,
  ShieldCheck,
  Check,
} from "lucide-react";
import { DEFAULT_STUDIO_PLANS } from "@/services/creator-studio/pricing";
import { useCreatorStudioStore } from "@/services/creator-studio/store";
import { PLATFORM_FEE_COMPARISON } from "@/data/pain-points";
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
  liveHref?: string;
  isLiveStore?: boolean;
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
  const { studio } = useCreatorStudioStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | ShowcaseProduct["type"]>("ALL");
  const [currencyFilter, setCurrencyFilter] = useState<"ALL" | BrandCurrency>("ALL");
  const [sortBy, setSortBy] = useState<"DEFAULT" | "SALES_DESC" | "PRICE_ASC" | "RATING_DESC">("DEFAULT");
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);

  // Interactive Seller Earnings & Competitor Fee Comparison Calculator
  const [calcCurrency, setCalcCurrency] = useState<BrandCurrency>("INR");
  const [calcPrice, setCalcPrice] = useState(499);
  const [calcSales, setCalcSales] = useState(100);
  const [calcPlanCode, setCalcPlanCode] = useState<"FREE" | "PRO" | "AGENCY">("PRO");

  // Interactive Product Launch Readiness Scorer (solves conversion & traffic friction)
  const [readinessChecks, setReadinessChecks] = useState<Record<string, boolean>>({
    niche: true,
    leadMagnet: true,
    preview: false,
    coupon: false,
    refund: true,
    promo: false,
  });

  const [detailItem, setDetailItem] = useState<ShowcaseProduct | null>(null);
  const [lightboxItem, setLightboxItem] = useState<ShowcaseProduct | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const liveCreatorProducts = useMemo<ShowcaseProduct[]>(() => {
    const storesList = Object.values(studio?.stores ?? {});
    const offers = studio?.offers ?? [];
    const orders = studio?.orders ?? [];
    return offers
      .filter((o) => o.status === "LIVE" && o.title && o.priceMinor > 0)
      .slice(0, 8)
      .map((o) => {
        const store = storesList.find((s) => s.id === o.storeId);
        const type: ShowcaseProduct["type"] =
          o.type === "COURSE"
            ? "COURSE"
            : o.type === "BOOKING"
              ? "COACHING"
              : o.type === "DIGITAL_DOWNLOAD"
                ? "TEMPLATE"
                : "EBOOK";
        const cur: BrandCurrency = o.currency === "USD" ? "USD" : "INR";
        const realSales = orders.filter((ord) =>
          (ord.items ?? []).some((it) => it.offerId === o.id)
        ).length;
        return {
          id: `live-${o.id}`,
          title: o.title,
          seller: store?.displayName || store?.handle || "Verified Creator",
          type,
          category: store?.bio?.slice(0, 36) || "Creator Store",
          currency: cur,
          priceCents: o.priceMinor,
          sales: realSales,
          rating: 5.0,
          banner: o.coverUrl || "/products/saas-starter-kit.jpg",
          desc: o.subtitle || o.description || "Direct digital product sold from a verified Degepe creator store.",
          deliverables: "Instant protected delivery via Creator Studio + invoice in /me/purchases",
          liveHref: store?.handle ? `/store/${encodeURIComponent(store.handle)}/p/${encodeURIComponent(o.slug)}` : undefined,
          isLiveStore: true,
        };
      });
  }, [studio?.offers, studio?.orders, studio?.stores]);

  const allProducts = useMemo(
    () => [...liveCreatorProducts, ...SHOWCASE_PRODUCTS],
    [liveCreatorProducts]
  );

  const visibleProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allProducts.filter((p) => {
      if (savedOnly && !savedIds.includes(p.id)) return false;
      if (typeFilter !== "ALL" && p.type !== typeFilter) return false;
      if (currencyFilter !== "ALL" && p.currency !== currencyFilter) return false;
      if (q && !`${p.title} ${p.seller} ${p.category} ${p.desc}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sortBy === "SALES_DESC") return [...list].sort((a, b) => b.sales - a.sales);
    if (sortBy === "PRICE_ASC") return [...list].sort((a, b) => a.priceCents - b.priceCents);
    if (sortBy === "RATING_DESC") return [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [allProducts, savedOnly, savedIds, searchQuery, typeFilter, currencyFilter, sortBy]);

  function toggleSave(id: string) {
    setSavedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  const activePlan = DEFAULT_STUDIO_PLANS.find((p) => p.code === calcPlanCode) ?? DEFAULT_STUDIO_PLANS[0];
  const feePct = activePlan.platformFeeBps / 100;
  const grossRevenue = calcPrice * calcSales;
  const platformFee = Math.round((grossRevenue * feePct) / 100);
  const netProfit = Math.max(0, grossRevenue - platformFee);
  const competitorFee10 = Math.round(grossRevenue * 0.1);
  const annualSavingsVs10 = Math.max(0, (competitorFee10 - platformFee) * 12);
  const sym = calcCurrency === "INR" ? "₹" : "$";
  const loc = calcCurrency === "INR" ? "en-IN" : "en-US";

  const READINESS_ITEMS = [
    { id: "niche", label: "Hyper-niche outcome (not a generic beginner course)", tip: "Buyers prefer actionable templates & specific outcomes." },
    { id: "leadMagnet", label: "Free ₹0/$0 lead magnet to capture buyer emails", tip: "Builds an owned audience list safe from algorithm drops." },
    { id: "preview", label: "Visual preview gallery / sample chapter uploaded", tip: "Increases buyer confidence and cuts refund requests." },
    { id: "coupon", label: "Launch promo code or bundle discount configured", tip: "Boosts first-week conversion momentum cleanly." },
    { id: "refund", label: "Clear delivery & refund note shown before checkout", tip: "Required for high trust & global gateway compliance." },
    { id: "promo", label: "Pinned on /bio/handle + free People's Choice listing", tip: "Pairs owned storefront traffic with free Degepe discovery." },
  ] as const;
  const readinessDone = READINESS_ITEMS.filter((r) => readinessChecks[r.id]).length;
  const readinessScore = Math.round((readinessDone / READINESS_ITEMS.length) * 100);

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
            onChange={(e) => setSortBy(e.target.value as "DEFAULT" | "SALES_DESC" | "PRICE_ASC" | "RATING_DESC")}
            className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-xs font-semibold text-[var(--fg)]"
          >
            <option value="DEFAULT">Sort: Featured</option>
            <option value="SALES_DESC">Most Sold</option>
            <option value="RATING_DESC">Top Rated</option>
            <option value="PRICE_ASC">Price: Low to High</option>
          </select>
        </div>

        {/* Quick Category Pills + Saved Filter */}
        <div className="flex flex-wrap items-center justify-between gap-2">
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

          <button
            type="button"
            onClick={() => setSavedOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-extrabold cursor-pointer transition-all ${
              savedOnly
                ? "bg-amber-500 text-white shadow-xs"
                : "border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:border-amber-500/60 hover:text-[var(--fg)]"
            }`}
          >
            <Bookmark className="h-3 w-3" />
            Saved ({savedIds.length})
          </button>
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
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold" style={{ color: "var(--accent)" }}>
                        <Icon className="h-3 w-3" /> {TYPE_META[item.type].label}
                      </span>
                      {item.isLiveStore && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[9.5px] font-extrabold text-emerald-700 dark:text-emerald-300">
                          <Store className="h-2.5 w-2.5" /> Live
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-extrabold text-amber-700 dark:text-amber-300">
                        <Star className="h-2.5 w-2.5 fill-current" /> {item.rating.toFixed(1)}
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleSave(item.id)}
                        aria-label={savedIds.includes(item.id) ? "Remove from saved" : "Save product"}
                        className={`rounded-lg p-1 cursor-pointer transition-colors ${
                          savedIds.includes(item.id)
                            ? "text-amber-500 bg-amber-500/10"
                            : "text-[var(--fg-muted)] hover:text-[var(--fg)]"
                        }`}
                      >
                        <Bookmark className={`h-3.5 w-3.5 ${savedIds.includes(item.id) ? "fill-current" : ""}`} />
                      </button>
                    </div>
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

      {/* Advanced Seller Toolkit: Profit & Competitor Fee Calculator + Launch Readiness Scorer */}
      <section id="toolkit" className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Calculator */}
        <div className="lg:col-span-7 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider"
                style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <Calculator className="h-3 w-3" /> Profit &amp; Fee Savings Calculator
              </span>
              <h2 className="text-xl font-extrabold tracking-tight text-[var(--fg)]">
                See How Much More You Keep vs. 10%–37% Marketplaces
              </h2>
            </div>
            <div className="inline-flex rounded-xl border border-[var(--border)] bg-[var(--bg)] p-1 text-[11px] font-bold">
              {(["INR", "USD"] as BrandCurrency[]).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => {
                    setCalcCurrency(cur);
                    setCalcPrice(cur === "INR" ? 499 : 29);
                  }}
                  className={`rounded-lg px-3 py-1 cursor-pointer transition-colors ${
                    calcCurrency === cur ? "bg-[var(--accent)] text-white" : "text-[var(--fg-muted)]"
                  }`}
                >
                  {cur === "INR" ? "₹ INR" : "$ USD"}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1.5">
              <span className="text-[11px] font-bold text-[var(--fg-muted)]">Price per Sale ({sym})</span>
              <input
                type="number"
                min={1}
                max={100000}
                value={calcPrice}
                onChange={(e) => setCalcPrice(Math.max(1, Number(e.target.value) || 0))}
                className="w-full bg-transparent text-lg font-black text-[var(--fg)] tabular-nums focus:outline-none"
              />
            </label>
            <label className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1.5">
              <span className="text-[11px] font-bold text-[var(--fg-muted)]">Monthly Sales</span>
              <input
                type="number"
                min={1}
                max={100000}
                value={calcSales}
                onChange={(e) => setCalcSales(Math.max(1, Number(e.target.value) || 0))}
                className="w-full bg-transparent text-lg font-black text-[var(--fg)] tabular-nums focus:outline-none"
              />
            </label>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 space-y-1.5">
              <span className="text-[11px] font-bold text-[var(--fg-muted)]">Studio Plan</span>
              <div className="flex gap-1">
                {(["FREE", "PRO", "AGENCY"] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCalcPlanCode(code)}
                    className={`flex-1 rounded-lg py-1 text-[10px] font-extrabold cursor-pointer ${
                      calcPlanCode === code
                        ? "bg-[var(--accent)] text-white"
                        : "bg-[var(--surface-muted)] text-[var(--fg-muted)]"
                    }`}
                  >
                    {code === "FREE" ? "5%" : code === "PRO" ? "2%" : "1%"}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)]">Monthly Gross</p>
              <p className="mt-1 text-base sm:text-xl font-black text-[var(--fg)] tabular-nums">
                {sym}{grossRevenue.toLocaleString(loc)}
              </p>
            </div>
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5">
              <p className="text-[10.5px] font-bold text-[var(--fg-muted)]">Degepe Fee ({feePct}%)</p>
              <p className="mt-1 text-base sm:text-xl font-black text-rose-500 tabular-nums">
                -{sym}{platformFee.toLocaleString(loc)}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
              <p className="text-[10.5px] font-bold text-emerald-700 dark:text-emerald-300">You Keep</p>
              <p className="mt-1 text-base sm:text-xl font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                {sym}{netProfit.toLocaleString(loc)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--accent)]/25 bg-[var(--accent-soft)]/50 px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-bold text-[var(--fg)]">
              <TrendingUp className="h-4 w-4 shrink-0" style={{ color: "var(--accent)" }} />
              You save <span style={{ color: "var(--accent)" }}>{sym}{annualSavingsVs10.toLocaleString(loc)}/year</span> vs. a 10% platform fee
            </span>
            <Link href="/studio" className="font-extrabold hover:underline" style={{ color: "var(--accent)" }}>
              Start Selling →
            </Link>
          </div>

          {/* Comparison Bars */}
          <div className="space-y-2 pt-1">
            {PLATFORM_FEE_COMPARISON.map((row) => {
              const keepPct = 100 - row.feePct;
              return (
                <div key={row.platform} className="space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-semibold ${row.isDegepe ? "text-[var(--fg)]" : "text-[var(--fg-muted)]"}`}>
                      {row.platform} <span className="text-[10.5px] opacity-75">({row.monthly})</span>
                    </span>
                    <span className={`font-extrabold tabular-nums ${row.isDegepe ? "text-emerald-600 dark:text-emerald-400" : "text-rose-500"}`}>
                      Keep {keepPct}% ({row.feePct}% fee)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${keepPct}%`,
                        backgroundColor: row.isDegepe ? "#10b981" : "#f43f5e",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Product Launch & Conversion Readiness Scorer */}
        <div className="lg:col-span-5 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-7 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <ClipboardCheck className="h-3 w-3" /> Launch Readiness Scorer
              </span>
              <h2 className="text-lg font-extrabold text-[var(--fg)]">
                Will Your Product Convert?
              </h2>
            </div>
            <div className="text-right shrink-0">
              <p className="text-2xl font-black tabular-nums" style={{ color: readinessScore >= 80 ? "#059669" : "var(--accent)" }}>
                {readinessScore}%
              </p>
              <p className="text-[10px] font-bold text-[var(--fg-muted)]">{readinessDone}/{READINESS_ITEMS.length} ready</p>
            </div>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${readinessScore}%`,
                backgroundColor: readinessScore >= 80 ? "#10b981" : "var(--accent)",
              }}
            />
          </div>

          <div className="space-y-2 flex-1">
            {READINESS_ITEMS.map((item) => {
              const checked = Boolean(readinessChecks[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    setReadinessChecks((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                  }
                  className={`flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                    checked
                      ? "border-emerald-500/35 bg-emerald-500/5"
                      : "border-[var(--border)] bg-[var(--bg)] hover:border-[var(--accent)]/50"
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-md border ${
                      checked
                        ? "border-emerald-500 bg-emerald-500 text-white"
                        : "border-[var(--border)] bg-[var(--surface)]"
                    }`}
                  >
                    {checked && <Check className="h-3 w-3" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-bold text-[var(--fg)] leading-snug">
                      {item.label}
                    </span>
                    <span className="block text-[10.5px] text-[var(--fg-muted)] mt-0.5">
                      {item.tip}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--fg-muted)]">
              <ShieldCheck className="h-4 w-4 text-emerald-500 shrink-0" />
              {readinessScore >= 80
                ? "Ready to launch & convert!"
                : "Tick more boxes to maximize sales."}
            </span>
            <Link
              href="/studio"
              className="shrink-0 rounded-xl px-3.5 py-2 text-[11px] font-bold text-white hover:opacity-90"
              style={{ backgroundColor: "var(--accent)" }}
            >
              Launch Now
            </Link>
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
