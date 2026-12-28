
export type ArenaKey = "YEARLY" | "HALF_YEARLY" | "MONTHLY" | "WEEKLY" | "DAILY";
export type PaymentGateway = "RAZORPAY" | "CASHFREE" | "STRIPE" | "PAYPAL" | "SKRILL";
export type TxStatus = "SUCCEEDED" | "PENDING" | "FAILED" | "REFUNDED";
export type AdPlacement = "BOTTOM_BANNER" | "SIDEBAR" | "INLINE_FEED";
export type ListingSponsorshipTier = "HALF_YEARLY" | "YEARLY";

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
  sponsoredTier?: ListingSponsorshipTier;
  sponsoredStartedAt?: string;
  sponsoredExpiresAt?: string;
  listingMode?: "SPONSORED" | "FREE_ONLY";
  autoShiftedToFreeAt?: string;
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
  sponsorshipTier?: ListingSponsorshipTier;
  durationDays?: number;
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
  paymentRef?: string;
  payerName?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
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
  requirePaymentApproval?: boolean;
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
  currentUserEmail: "",
  listings: [],
  ads: [
    // 3 Bottom Responsive Display Banners
    {
      id: "ad-b1",
      placement: "BOTTOM_BANNER",
      slotIndex: 1,
      title: "Launch Your Brand on #1 Spotlight",
      subtitle: "Reach creators, founders & global buyers across categories with verified bids starting at $1.",
      ctaLabel: "Promote Now",
      targetUrl: "/checkout?arena=daily",
      badge: "Sponsored Banner 1",
      gradient: "from-[#0B1221] via-[#172554] to-[#2563EB]",
      isActive: false,
      impressions: 0,
      clicks: 0,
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
      isActive: false,
      impressions: 0,
      clicks: 0,
    },
    {
      id: "ad-b3",
      placement: "BOTTOM_BANNER",
      slotIndex: 3,
      title: "Manage Every Social Account in One Panel",
      subtitle: "Promote YouTube, Instagram, X, Spotify, GitHub, TikTok & Website profiles together from one dashboard.",
      ctaLabel: "Open Dashboard",
      targetUrl: "/dashboard",
      badge: "Sponsored Banner 3",
      gradient: "from-[#064E3B] via-[#065F46] to-[#10B981]",
      isActive: false,
      impressions: 0,
      clicks: 0,
    },
    // 3 Right Sidebar Responsive Ads
    {
      id: "ad-s1",
      placement: "SIDEBAR",
      slotIndex: 1,
      title: "Advertise Here — Slot #1",
      subtitle: "High-visibility sidebar placement next to live Daily, Half-Yearly & Yearly rankings.",
      ctaLabel: "Book Slot",
      targetUrl: "/advertise",
      badge: "Ad · 1/3",
      gradient: "from-blue-600 to-indigo-600",
      isActive: false,
      impressions: 0,
      clicks: 0,
    },
    {
      id: "ad-s2",
      placement: "SIDEBAR",
      slotIndex: 2,
      title: "Advertise Here — Slot #2",
      subtitle: "Feature your channel, SaaS product, or website directly beside live rankings.",
      ctaLabel: "Book Slot",
      targetUrl: "/advertise",
      badge: "Ad · 2/3",
      gradient: "from-violet-600 to-purple-700",
      isActive: false,
      impressions: 0,
      clicks: 0,
    },
    {
      id: "ad-s3",
      placement: "SIDEBAR",
      slotIndex: 3,
      title: "Advertise Here — Slot #3",
      subtitle: "Promote your brand to creators and founders worldwide.",
      ctaLabel: "Book Slot",
      targetUrl: "/advertise",
      badge: "Ad · 3/3",
      gradient: "from-emerald-600 to-teal-700",
      isActive: false,
      impressions: 0,
      clicks: 0,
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
  transactions: [],
  gateways: [
    {
      id: "RAZORPAY",
      name: "Razorpay",
      enabled: true,
      mode: "SANDBOX",
      supportedCurrencies: ["INR", "USD", "EUR", "GBP", "CAD", "AUD"],
      feePercent: "2.0% + GST (Domestic)",
      webhookStatus: "PENDING",
      description: "Primary India & global gateway — UPI, Cards, NetBanking, Wallets & International Cards via Razorpay.",
    },
    {
      id: "CASHFREE",
      name: "Cashfree Payments",
      enabled: true,
      mode: "SANDBOX",
      supportedCurrencies: ["INR", "USD", "EUR", "GBP", "CAD", "AUD"],
      feePercent: "1.95% + GST (Domestic)",
      webhookStatus: "PENDING",
      description: "India & global checkout — UPI, Cards, NetBanking, PayLater & International Cards via Cashfree PG.",
    },
    {
      id: "STRIPE",
      name: "Stripe",
      enabled: true,
      mode: "SANDBOX",
      supportedCurrencies: ["USD", "EUR", "GBP", "CAD", "AUD", "INR"],
      feePercent: "2.9% + $0.30",
      webhookStatus: "PENDING",
      description: "Global cards, Apple Pay, Google Pay & multi-currency checkout via Stripe.",
    },
    {
      id: "PAYPAL",
      name: "PayPal",
      enabled: true,
      mode: "SANDBOX",
      supportedCurrencies: ["USD", "EUR", "GBP", "CAD", "AUD"],
      feePercent: "3.49% + $0.49",
      webhookStatus: "PENDING",
      description: "PayPal balance, cards & cross-border buyer protection via PayPal Checkout.",
    },
    {
      id: "SKRILL",
      name: "Skrill",
      enabled: false,
      mode: "SANDBOX",
      supportedCurrencies: ["USD", "EUR", "GBP", "INR", "CAD", "AUD"],
      feePercent: "2.99% + $0.25",
      webhookStatus: "PENDING",
      description: "Skrill digital wallet, rapid bank transfer & global card checkout via Merchant API.",
    },
  ],
  auditLogs: [],
  activities: [],
};
