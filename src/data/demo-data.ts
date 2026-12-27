import { EXTRA_DEMO_LISTINGS } from "@/data/demo-extra";

export type ArenaKey = "ALL_TIME" | "MONTHLY" | "WEEKLY" | "DAILY";
export type PaymentGateway = "STRIPE" | "PAYPAL" | "SKRILL";
export type TxStatus = "SUCCEEDED" | "PENDING" | "FAILED" | "REFUNDED";
export type AdPlacement = "BOTTOM_BANNER" | "SIDEBAR" | "INLINE_FEED";

export interface DemoListing {
  id: string;
  slug: string;
  ownerEmail: string;
  displayName: string;
  title: string;
  description: string;
  platform: string;
  platformSlug: string;
  handle: string;
  category: string;
  categorySlug: string;
  countryCode: string;
  publicUrl: string;
  accentColor: string;
  initials: string;
  isVerified: boolean;
  verificationMethod?: string;
  verifiedAt?: string;
  verifiedHost?: string;
  detectedType?: "SOCIAL" | "WEBSITE";
  status: "ACTIVE" | "APPROVED" | "PENDING_REVIEW" | "REJECTED" | "SUSPENDED";
  rejectionReason?: string;
  outboundClicks: number;
  bids: Record<ArenaKey, number>; // USD cents, independent per arena
  firstPaidAt: string;
  createdAt: string;
}

export interface DemoAdBanner {
  id: string;
  placement: AdPlacement;
  slotIndex: number; // 1, 2, 3
  title: string;
  subtitle: string;
  ctaLabel: string;
  targetUrl: string;
  badge: string;
  gradient: string; // Tailwind gradient classes
  imageUrl?: string; // Optional uploaded promotional banner image (Data URL or HTTPS)
  isActive: boolean;
  impressions: number;
  clicks: number;
}

export interface DemoTransaction {
  id: string;
  invoiceNumber: string;
  userEmail: string;
  listingId: string;
  listingName: string;
  platform: string;
  arena: ArenaKey;
  gateway: PaymentGateway;
  status: TxStatus;
  previousBidCents: number;
  newBidCents: number;
  amountUsdCents: number;
  checkoutCurrency: string;
  checkoutAmountMinor: number;
  exchangeRate: string;
  feeUsdCents: number;
  taxUsdCents: number;
  createdAt: string;
  note?: string;
}

export interface DemoGatewayConfig {
  id: PaymentGateway;
  name: string;
  enabled: boolean;
  mode: "SANDBOX" | "LIVE";
  supportedCurrencies: string[];
  feePercent: string;
  webhookStatus: "CONNECTED" | "PENDING";
  description: string;
  publishableKey?: string;
  secretKey?: string;
  webhookSecret?: string;
  merchantEmail?: string;
}

export interface DemoAuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  details: string;
  createdAt: string;
}

export interface DemoActivityItem {
  id: string;
  label: string;
  arena: ArenaKey;
  amountCents: number;
  rank: number;
  timeAgo: string;
  gateway: PaymentGateway;
}

export interface DemoAppState {
  listings: DemoListing[];
  ads: DemoAdBanner[];
  transactions: DemoTransaction[];
  gateways: DemoGatewayConfig[];
  auditLogs: DemoAuditLog[];
  activities: DemoActivityItem[];
  currentUserEmail: string;
}

export const EXCHANGE_RATES: Record<string, number> = {
  USD: 1,
  INR: 84.5,
  EUR: 0.92,
  GBP: 0.79,
  CAD: 1.39,
  AUD: 1.52,
};

export const INITIAL_DEMO_STATE: DemoAppState = {
  currentUserEmail: "alex@creatorstudio.io",
  listings: [
    {
      id: "lst-1",
      slug: "novapulse-ai",
      ownerEmail: "alex@creatorstudio.io",
      displayName: "NovaPulse AI",
      title: "AI workflow copilot for modern product teams and indie builders",
      description: "Automate release notes, customer feedback clustering, and sprint planning in minutes.",
      platform: "YouTube",
      platformSlug: "youtube",
      handle: "novapulse.ai",
      category: "YouTube",
      categorySlug: "youtube",
      countryCode: "US",
      publicUrl: "https://example.com/novapulse",
      accentColor: "from-blue-600 to-indigo-600",
      initials: "NP",
      isVerified: true,
      status: "ACTIVE",
      outboundClicks: 1482,
      bids: { ALL_TIME: 125000, MONTHLY: 42000, WEEKLY: 18500, DAILY: 6500 },
      firstPaidAt: "2026-11-10T09:15:00Z",
      createdAt: "2026-11-10T08:00:00Z",
    },
    {
      id: "lst-2",
      slug: "pixelcraft-youtube",
      ownerEmail: "alex@creatorstudio.io",
      displayName: "PixelCraft Studio",
      title: "Weekly UI/UX breakdowns, Figma systems & Next.js design tutorials",
      description: "Helping 180K+ creators design crisp SaaS interfaces and ship faster.",
      platform: "YouTube",
      platformSlug: "youtube",
      handle: "@pixelcraftstudio",
      category: "YouTube",
      categorySlug: "youtube",
      countryCode: "IN",
      publicUrl: "https://youtube.com/@pixelcraftstudio",
      accentColor: "from-rose-500 to-orange-500",
      initials: "PC",
      isVerified: true,
      status: "ACTIVE",
      outboundClicks: 1120,
      bids: { ALL_TIME: 98000, MONTHLY: 36000, WEEKLY: 14000, DAILY: 4800 },
      firstPaidAt: "2026-11-15T11:30:00Z",
      createdAt: "2026-11-15T10:00:00Z",
    },
    {
      id: "lst-3",
      slug: "rankforge-seo",
      ownerEmail: "maya@rankforge.co",
      displayName: "RankForge Labs",
      title: "Technical SEO audits & content briefs for high-growth startups",
      description: "Turn search console data into actionable traffic roadmaps every week.",
      platform: "LinkedIn",
      platformSlug: "linkedin",
      handle: "rankforge.co",
      category: "LinkedIn",
      categorySlug: "linkedin",
      countryCode: "GB",
      publicUrl: "https://example.com/rankforge",
      accentColor: "from-emerald-500 to-teal-600",
      initials: "RF",
      isVerified: true,
      status: "ACTIVE",
      outboundClicks: 940,
      bids: { ALL_TIME: 82000, MONTHLY: 29500, WEEKLY: 12000, DAILY: 3500 },
      firstPaidAt: "2026-11-22T14:20:00Z",
      createdAt: "2026-11-22T12:00:00Z",
    },
    {
      id: "lst-4",
      slug: "devstream-ig",
      ownerEmail: "alex@creatorstudio.io",
      displayName: "CodeByAlex",
      title: "Short daily TypeScript, system design & startup build-in-public reels",
      description: "Practical software engineering tips in 60 seconds every day.",
      platform: "Instagram",
      platformSlug: "instagram",
      handle: "@codebyalex",
      category: "Instagram",
      categorySlug: "instagram",
      countryCode: "IN",
      publicUrl: "https://instagram.com/codebyalex",
      accentColor: "from-violet-600 to-fuchsia-500",
      initials: "CA",
      isVerified: true,
      status: "ACTIVE",
      outboundClicks: 764,
      bids: { ALL_TIME: 64000, MONTHLY: 22000, WEEKLY: 9500, DAILY: 2900 },
      firstPaidAt: "2026-11-28T07:45:00Z",
      createdAt: "2026-11-28T06:10:00Z",
    },
    {
      id: "lst-5",
      slug: "synthwave-fm",
      ownerEmail: "elena@synthwave.fm",
      displayName: "Synthwave FM",
      title: "Curated focus beats, electronic releases & late-night coding playlists",
      description: "Independent music collective streaming 24/7 on Spotify and SoundCloud.",
      platform: "Spotify",
      platformSlug: "spotify",
      handle: "synthwavefm",
      category: "Spotify",
      categorySlug: "spotify",
      countryCode: "DE",
      publicUrl: "https://open.spotify.com",
      accentColor: "from-cyan-500 to-blue-600",
      initials: "SF",
      isVerified: true,
      status: "ACTIVE",
      outboundClicks: 615,
      bids: { ALL_TIME: 51000, MONTHLY: 17500, WEEKLY: 7200, DAILY: 2100 },
      firstPaidAt: "2026-12-01T16:10:00Z",
      createdAt: "2026-12-01T15:00:00Z",
    },
    {
      id: "lst-6",
      slug: "cloudkit-oss",
      ownerEmail: "sam@cloudkit.dev",
      displayName: "CloudKit CLI",
      title: "Zero-config preview environments for Docker & Next.js monorepos",
      description: "Open-source developer tool trusted by thousands of engineering teams.",
      platform: "GitHub",
      platformSlug: "github",
      handle: "github.com/cloudkit",
      category: "GitHub",
      categorySlug: "github",
      countryCode: "CA",
      publicUrl: "https://github.com",
      accentColor: "from-slate-700 to-slate-900",
      initials: "CK",
      isVerified: true,
      status: "ACTIVE",
      outboundClicks: 508,
      bids: { ALL_TIME: 42000, MONTHLY: 14000, WEEKLY: 5400, DAILY: 1600 },
      firstPaidAt: "2026-12-04T10:00:00Z",
      createdAt: "2026-12-04T09:00:00Z",
    },
    {
      id: "lst-7",
      slug: "growthnotes-x",
      ownerEmail: "alex@creatorstudio.io",
      displayName: "GrowthNotes Daily",
      title: "Threads on SaaS pricing, distribution experiments & indie revenue",
      description: "Actionable go-to-market case studies shared every morning on X.",
      platform: "X",
      platformSlug: "x",
      handle: "@growthnotes",
      category: "X / Twitter",
      categorySlug: "x-twitter",
      countryCode: "US",
      publicUrl: "https://x.com",
      accentColor: "from-sky-500 to-blue-700",
      initials: "GN",
      isVerified: false,
      status: "ACTIVE",
      outboundClicks: 389,
      bids: { ALL_TIME: 33000, MONTHLY: 11200, WEEKLY: 4200, DAILY: 1100 },
      firstPaidAt: "2026-12-08T08:15:00Z",
      createdAt: "2026-12-08T07:00:00Z",
    },
    {
      id: "lst-8",
      slug: "nordic-craft-store",
      ownerEmail: "lars@nordiccraft.shop",
      displayName: "NordicDesk Co",
      title: "Minimalist oak monitor risers & desk accessories shipped worldwide",
      description: "Handcrafted ergonomic workspace essentials for creators and remote devs.",
      platform: "Instagram",
      platformSlug: "shopify",
      handle: "nordicdesk.shop",
      category: "Instagram",
      categorySlug: "instagram",
      countryCode: "SE",
      publicUrl: "https://example.com/nordicdesk",
      accentColor: "from-amber-500 to-orange-600",
      initials: "ND",
      isVerified: true,
      status: "ACTIVE",
      outboundClicks: 312,
      bids: { ALL_TIME: 24000, MONTHLY: 8500, WEEKLY: 3100, DAILY: 900 },
      firstPaidAt: "2026-12-12T12:00:00Z",
      createdAt: "2026-12-12T11:00:00Z",
    },
    {
      id: "lst-9",
      slug: "velox-gaming",
      ownerEmail: "ravi@velox.gg",
      displayName: "Velox Esports",
      title: "Daily competitive FPS highlights, live scrims & tournament recaps",
      description: "Fast-growing community gaming channel with weekly creator cups.",
      platform: "Twitch",
      platformSlug: "twitch",
      handle: "twitch.tv/veloxgg",
      category: "Twitch",
      categorySlug: "twitch",
      countryCode: "IN",
      publicUrl: "https://twitch.tv",
      accentColor: "from-purple-600 to-indigo-700",
      initials: "VE",
      isVerified: false,
      status: "PENDING_REVIEW",
      outboundClicks: 0,
      bids: { ALL_TIME: 0, MONTHLY: 0, WEEKLY: 0, DAILY: 0 },
      firstPaidAt: "2026-12-22T18:00:00Z",
      createdAt: "2026-12-22T18:00:00Z",
    },
    {
      id: "lst-10",
      slug: "finwise-podcast",
      ownerEmail: "nina@finwise.fm",
      displayName: "FinWise Talks",
      title: "Weekly founder interviews on bootstrapping, unit economics & taxes",
      description: "Clear educational finance podcast for modern digital entrepreneurs.",
      platform: "Apple Podcasts",
      platformSlug: "apple-podcasts",
      handle: "finwisetalks",
      category: "Podcasts",
      categorySlug: "apple-podcasts",
      countryCode: "AU",
      publicUrl: "https://podcasts.apple.com",
      accentColor: "from-teal-500 to-emerald-600",
      initials: "FW",
      isVerified: false,
      status: "PENDING_REVIEW",
      outboundClicks: 0,
      bids: { ALL_TIME: 0, MONTHLY: 0, WEEKLY: 0, DAILY: 0 },
      firstPaidAt: "2026-12-22T19:15:00Z",
      createdAt: "2026-12-22T19:15:00Z",
    },
    ...EXTRA_DEMO_LISTINGS,
  ],
  ads: [
    // 3 Bottom Responsive Display Banners (replacing the old stats section)
    {
      id: "ad-b1",
      placement: "BOTTOM_BANNER",
      slotIndex: 1,
      title: "Launch Your Brand on #1 Spotlight",
      subtitle: "Reach creators, founders & global buyers across 36 categories with verified bids starting at $1.",
      ctaLabel: "Promote Now",
      targetUrl: "/checkout?arena=daily",
      badge: "Sponsored Banner 1",
      gradient: "from-[#0B1221] via-[#172554] to-[#2563EB]",
      isActive: true,
      impressions: 12450,
      clicks: 412,
    },
    {
      id: "ad-b2",
      placement: "BOTTOM_BANNER",
      slotIndex: 2,
      title: "Global Checkout via Stripe & PayPal",
      subtitle: "Pay securely in USD, INR, EUR, GBP, CAD, or AUD with transparent FX snapshots & instant invoices.",
      ctaLabel: "Start Bidding",
      targetUrl: "/checkout",
      badge: "Sponsored Banner 2",
      gradient: "from-[#2E1065] via-[#4C1D95] to-[#7C3AED]",
      isActive: true,
      impressions: 9820,
      clicks: 318,
    },
    {
      id: "ad-b3",
      placement: "BOTTOM_BANNER",
      slotIndex: 3,
      title: "Manage Every Social Account in One Panel",
      subtitle: "Promote YouTube, Instagram, X, Spotify, GitHub & TikTok profiles together from one unified dashboard.",
      ctaLabel: "Open Client Panel",
      targetUrl: "/dashboard",
      badge: "Sponsored Banner 3",
      gradient: "from-[#064E3B] via-[#065F46] to-[#10B981]",
      isActive: true,
      impressions: 8410,
      clicks: 289,
    },
    // 3 Right Sidebar Responsive Ads (below Today's ranking)
    {
      id: "ad-s1",
      placement: "SIDEBAR",
      slotIndex: 1,
      title: "Advertise Here — Slot #1",
      subtitle: "High-visibility sidebar placement next to live Daily & All-Time rankings.",
      ctaLabel: "Book Slot",
      targetUrl: "/advertise",
      badge: "Ad · 1/3",
      gradient: "from-blue-600 to-indigo-600",
      isActive: true,
      impressions: 6320,
      clicks: 184,
    },
    {
      id: "ad-s2",
      placement: "SIDEBAR",
      slotIndex: 2,
      title: "NovaPulse AI — Free Trial",
      subtitle: "Ship faster with automated product feedback & release notes.",
      ctaLabel: "Try Free",
      targetUrl: "/listings/novapulse-ai",
      badge: "Ad · 2/3",
      gradient: "from-violet-600 to-purple-700",
      isActive: true,
      impressions: 5190,
      clicks: 142,
    },
    {
      id: "ad-s3",
      placement: "SIDEBAR",
      slotIndex: 3,
      title: "NordicDesk Workspace Gear",
      subtitle: "Minimalist oak stands & creator desk setups shipped worldwide.",
      ctaLabel: "Shop Now",
      targetUrl: "/listings/nordic-craft-store",
      badge: "Ad · 3/3",
      gradient: "from-emerald-600 to-teal-700",
      isActive: true,
      impressions: 4780,
      clicks: 119,
    },
    // 5 Inline Feed Promo Spaces (after #10, #20, #30, #40, #50)
    ...([1, 2, 3, 4, 5] as const).map((slotNum) => ({
      id: `ad-inline-${slotNum}`,
      placement: "INLINE_FEED" as const,
      slotIndex: slotNum,
      title: "Do you want to be here?",
      subtitle: `High-visibility inline ad space right after Rank #${slotNum * 10}. Click to learn how to book this slot.`,
      ctaLabel: "Learn How to Book",
      targetUrl: "/contact",
      badge: `Inline Slot #${slotNum} · After #${slotNum * 10}`,
      gradient: "from-[#0B1221] via-[#172554] to-[#2563EB]",
      isActive: true,
      impressions: 0,
      clicks: 0,
    })),
  ],
  transactions: [
    {
      id: "tx-1001",
      invoiceNumber: "CR-2026-1001",
      userEmail: "alex@creatorstudio.io",
      listingId: "lst-1",
      listingName: "NovaPulse AI",
      platform: "YouTube",
      arena: "ALL_TIME",
      gateway: "STRIPE",
      status: "SUCCEEDED",
      previousBidCents: 100000,
      newBidCents: 125000,
      amountUsdCents: 25000,
      checkoutCurrency: "USD",
      checkoutAmountMinor: 25000,
      exchangeRate: "1.0000",
      feeUsdCents: 755,
      taxUsdCents: 0,
      createdAt: "2026-12-22T14:20:00Z",
    },
    {
      id: "tx-1002",
      invoiceNumber: "CR-2026-1002",
      userEmail: "alex@creatorstudio.io",
      listingId: "lst-2",
      listingName: "PixelCraft Studio",
      platform: "YouTube",
      arena: "DAILY",
      gateway: "PAYPAL",
      status: "SUCCEEDED",
      previousBidCents: 2000,
      newBidCents: 4800,
      amountUsdCents: 2800,
      checkoutCurrency: "INR",
      checkoutAmountMinor: 236600,
      exchangeRate: "84.5000",
      feeUsdCents: 129,
      taxUsdCents: 0,
      createdAt: "2026-12-22T16:45:00Z",
    },
    {
      id: "tx-1003",
      invoiceNumber: "CR-2026-1003",
      userEmail: "alex@creatorstudio.io",
      listingId: "lst-4",
      listingName: "CodeByAlex",
      platform: "Instagram",
      arena: "WEEKLY",
      gateway: "STRIPE",
      status: "SUCCEEDED",
      previousBidCents: 5000,
      newBidCents: 9500,
      amountUsdCents: 4500,
      checkoutCurrency: "USD",
      checkoutAmountMinor: 4500,
      exchangeRate: "1.0000",
      feeUsdCents: 161,
      taxUsdCents: 0,
      createdAt: "2026-12-21T09:10:00Z",
    },
    {
      id: "tx-1004",
      invoiceNumber: "CR-2026-1004",
      userEmail: "maya@rankforge.co",
      listingId: "lst-3",
      listingName: "RankForge Labs",
      platform: "LinkedIn",
      arena: "MONTHLY",
      gateway: "PAYPAL",
      status: "SUCCEEDED",
      previousBidCents: 20000,
      newBidCents: 29500,
      amountUsdCents: 9500,
      checkoutCurrency: "GBP",
      checkoutAmountMinor: 7505,
      exchangeRate: "0.7900",
      feeUsdCents: 361,
      taxUsdCents: 0,
      createdAt: "2026-12-20T18:30:00Z",
    },
    {
      id: "tx-1005",
      invoiceNumber: "CR-2026-1005",
      userEmail: "alex@creatorstudio.io",
      listingId: "lst-7",
      listingName: "GrowthNotes Daily",
      platform: "X",
      arena: "DAILY",
      gateway: "PAYPAL",
      status: "REFUNDED",
      previousBidCents: 0,
      newBidCents: 1500,
      amountUsdCents: 1500,
      checkoutCurrency: "USD",
      checkoutAmountMinor: 1500,
      exchangeRate: "1.0000",
      feeUsdCents: 0,
      taxUsdCents: 0,
      createdAt: "2026-12-19T12:00:00Z",
      note: "Duplicate payment refunded by admin",
    },
  ],
  gateways: [
    {
      id: "STRIPE",
      name: "Stripe",
      enabled: true,
      mode: "SANDBOX",
      supportedCurrencies: ["USD", "EUR", "GBP", "CAD", "AUD", "INR"],
      feePercent: "2.9% + $0.30",
      webhookStatus: "CONNECTED",
      description: "Global cards, Apple Pay, Google Pay & multi-currency checkout via Stripe.",
    },
    {
      id: "PAYPAL",
      name: "PayPal",
      enabled: true,
      mode: "SANDBOX",
      supportedCurrencies: ["USD", "EUR", "GBP", "CAD", "AUD"],
      feePercent: "3.49% + $0.49",
      webhookStatus: "CONNECTED",
      description: "PayPal balance, cards & cross-border buyer protection via PayPal Checkout.",
    },
    {
      id: "SKRILL",
      name: "Skrill",
      enabled: true,
      mode: "SANDBOX",
      supportedCurrencies: ["USD", "EUR", "GBP", "INR", "CAD", "AUD"],
      feePercent: "2.99% + $0.25",
      webhookStatus: "PENDING",
      description: "Skrill digital wallet, rapid bank transfer & global card checkout via Merchant API.",
    },
  ],
  auditLogs: [
    {
      id: "aud-1",
      actor: "admin@degepe.com",
      action: "LISTING_APPROVED",
      target: "NovaPulse AI",
      details: "Verified domain ownership and approved for all 4 competitions.",
      createdAt: "2026-12-22T12:15:00Z",
    },
    {
      id: "aud-2",
      actor: "admin@degepe.com",
      action: "AD_BANNER_UPDATED",
      target: "BOTTOM_BANNER #1",
      details: "Updated headline and target CTA link.",
      createdAt: "2026-12-22T13:05:00Z",
    },
    {
      id: "aud-3",
      actor: "admin@degepe.com",
      action: "PAYMENT_REFUNDED",
      target: "CR-2026-1005",
      details: "Duplicate PayPal payment refunded ($15.00 USD).",
      createdAt: "2026-12-19T12:30:00Z",
    },
  ],
  activities: [
    { id: "act-1", label: "NovaPulse AI", arena: "ALL_TIME", amountCents: 125000, rank: 1, timeAgo: "2m ago", gateway: "STRIPE" },
    { id: "act-2", label: "PixelCraft Studio", arena: "DAILY", amountCents: 4800, rank: 2, timeAgo: "11m ago", gateway: "PAYPAL" },
    { id: "act-3", label: "RankForge Labs", arena: "MONTHLY", amountCents: 29500, rank: 3, timeAgo: "28m ago", gateway: "PAYPAL" },
    { id: "act-4", label: "CodeByAlex", arena: "WEEKLY", amountCents: 9500, rank: 4, timeAgo: "1h ago", gateway: "STRIPE" },
    { id: "act-5", label: "Synthwave FM", arena: "ALL_TIME", amountCents: 51000, rank: 5, timeAgo: "2h ago", gateway: "STRIPE" },
  ],
};
