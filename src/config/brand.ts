export const BRAND = {
  name: process.env.NEXT_PUBLIC_APP_NAME || "CrestRank",
  domain: process.env.NEXT_PUBLIC_APP_DOMAIN || "crestrank.com",
  url: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  tagline: "Global Paid Promotional Discovery & Competitive Leaderboards",
  description:
    "Promote your social media profiles, channels, startups, apps, and websites through transparent, bid-based competitive leaderboards across Daily, Weekly, Monthly, and All-Time arenas.",
  supportEmail: process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@crestrank.com",
  operatorCountry: "India",
  baseCurrency: "USD",
  minInitialBidUsdCents: 100, // $1.00
  minBidIncrementUsdCents: 100, // $1.00
  colors: {
    navy: "#0B1221",
    electricBlue: "#2563EB",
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
    { label: "All-Time", href: "/leaderboard/all-time" },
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
