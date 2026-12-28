export const BRAND = {
  name: process.env.NEXT_PUBLIC_APP_NAME || "Degepe",
  domain: process.env.NEXT_PUBLIC_APP_DOMAIN || "www.degepe.com",
  url: process.env.NEXT_PUBLIC_APP_URL || "https://www.degepe.com",
  tagline: "Global Paid Promotional Discovery & Competitive Leaderboards",
  description:
    "Promote your social media profiles, channels, startups, apps, and websites through transparent, bid-based competitive leaderboards across Daily, Weekly, Monthly, Half-Yearly, and Yearly arenas. Minimum 6-month sponsored listing ($1+) or 1-year layout ($2+), auto-shifting to People's Choice — Free upon expiry.",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@degepe.com",
  operatorCountry: "India",
  baseCurrency: "USD",
  minInitialBidUsdCents: 100, // $1.00 (6 Months Half-Yearly)
  minYearlyBidUsdCents: 200, // $2.00 (1 Year Sponsored Layout)
  minBidIncrementUsdCents: 100, // $1.00
  maxNumberOneHoldDays: 1, // Maximum 1 day guaranteed cycle hold
  colors: {
    navy: "#0B1221",
    electricBlue: "#1818F5",
    violet: "#7C3AED",
    emerald: "#10B981",
    charcoal: "#111827",
    white: "#FFFFFF",
  },
  navLinks: [
    { label: "Leaderboards", href: "/leaderboard" },
    { label: "Daily", href: "/leaderboard/daily" },
    { label: "Weekly", href: "/leaderboard/weekly" },
    { label: "Monthly", href: "/leaderboard/monthly" },
    { label: "Half-Yearly", href: "/leaderboard/half-yearly" },
    { label: "Yearly", href: "/leaderboard/yearly" },
    { label: "Categories", href: "/categories" },
    { label: "Trending", href: "/trending" },
  ],
  footerLinks: {
    platform: [
      { label: "Global Leaderboard", href: "/leaderboard" },
      { label: "Categories", href: "/categories" },
      { label: "Winners Archive", href: "/winners" },
      { label: "Live Activity", href: "/activity" },
      { label: "How It Works", href: "/how-it-works" },
    ],
    company: [
      { label: "About", href: "/about" },
      { label: "Rules", href: "/rules" },
      { label: "FAQ", href: "/faq" },
      { label: "Contact", href: "/contact" },
      { label: "Report Abuse", href: "/report-abuse" },
    ],
    legal: [
      { label: "Terms of Service", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Cookie Policy", href: "/cookies" },
      { label: "Refund Policy", href: "/refund-policy" },
    ],
  },
} as const;
