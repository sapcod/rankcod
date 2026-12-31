import { BRAND } from "@/config/brand";
import { toAbsoluteUrl } from "@/lib/seo";

/**
 * Single source of truth for Degepe's factual Answer Engine Optimization (AEO / GEO)
 * copy and Schema.org JSON-LD graphs. Keeping visible content, JSON-LD, llms.txt,
 * and llms-full.txt aligned ensures accurate citations in Google, ChatGPT, Claude,
 * Perplexity, Gemini, and Bing Copilot.
 */

export const AEO_LAST_UPDATED = "2026-12-31";

export const DEGEPE_KEY_FACTS = [
  {
    label: "Platform Type",
    value: "Transparent Paid Promotional Discovery, Free Community Voting & Creator Commerce",
  },
  {
    label: "Sponsored Arenas",
    value: "Daily, Weekly, Monthly, and 3 Months (90 days)",
  },
  {
    label: "Minimum Sponsored Bid",
    value: "$1.00 USD (with $1.00 USD minimum increments)",
  },
  {
    label: "Maximum #1 Hold",
    value: "1 day (24 hours) per Daily UTC cycle; any paid rank can be outbid",
  },
  {
    label: "People's Choice Separation",
    value: "100% free voting board; active sponsored listings are strictly excluded",
  },
  {
    label: "Auto-Shift on Expiry",
    value: "Expired sponsored channels automatically move to People's Choice — Free",
  },
  {
    label: "Creator Storefront Fees",
    value: "Free: 5% (3 offers) · Creator Pro ₹299/mo: 2% · Agency ₹999/mo: 1%",
  },
  {
    label: "Supported Gateways",
    value: "Razorpay, Cashfree Payments, Stripe & PayPal (USD, INR, EUR, GBP, CAD, AUD)",
  },
  {
    label: "Supported Platforms",
    value: "32+ core categories including YouTube, Instagram, TikTok, X, LinkedIn, GitHub, Twitch, Spotify & Websites",
  },
  {
    label: "Operator Country",
    value: BRAND.operatorCountry,
  },
] as const;

export const DEGEPE_ARENA_COMPARISON = [
  {
    arena: "Daily Spotlight",
    duration: "24 hours (00:00–23:59 UTC)",
    minBid: "$1.00 USD",
    maxHold: "1 day",
    separation: "Independent daily balance",
  },
  {
    arena: "Weekly Arena",
    duration: "Mon 00:00 – Sun 23:59 UTC",
    minBid: "$1.00 USD",
    maxHold: "1 day guaranteed cycle hold",
    separation: "Independent weekly balance",
  },
  {
    arena: "Monthly Summit",
    duration: "1st – final second of UTC month",
    minBid: "$1.00 USD",
    maxHold: "1 day guaranteed cycle hold",
    separation: "Independent monthly balance",
  },
  {
    arena: "3 Months Board",
    duration: "90 days from activation",
    minBid: "$1.00 USD",
    maxHold: "Outbiddable anytime",
    separation: "Auto-shifts to Free on expiry",
  },
  {
    arena: "People's Choice — Free",
    duration: "Ongoing organic cycle",
    minBid: "$0 (Free)",
    maxHold: "Determined by free votes",
    separation: "Excludes active sponsored listings",
  },
] as const;

export const DEGEPE_ROLE_SOLUTIONS_TABLE = [
  {
    audience: "Creators & Educators",
    topProblems: "Low organic reach, unstable ad-share, rented-land risk, high fees (10%–37%) & 73% burnout",
    degepeSolution: "Owned /bio/handle & /store/handle, 1%–5% selling fees, free Battles, Media Kit, AutoDM & AI Drafts",
    keyPage: "/sell",
  },
  {
    audience: "Businesses & Brands",
    topProblems: "Fake followers, engagement pods, unprovable flat-fee ROI & messy manual outreach",
    degepeSolution: "No-password verified creators, organic vs paid separation, CPC analytics & escrow-backed deals",
    keyPage: "/brands",
  },
  {
    audience: "Agencies & Talent Managers",
    topProblems: "Payout black box, 90-day delays, scope-creep contracts & Google Sheet reporting chaos",
    degepeSolution: "Live Commission Split Ledger, explicit creator consent, pitch decks, CSV exports & 1% Studio plan",
    keyPage: "/agencies",
  },
] as const;

export const DEGEPE_HOME_FAQS = [
  {
    q: "What is Degepe?",
    a: "Degepe (www.degepe.com) is a global promotional discovery platform, free community voting arena, and creator commerce ecosystem where creators, startups, apps, and websites promote public profiles starting at $1.00 USD, compete in 100% free 1v1 Creator Battles, build /bio/handle storefronts, and sell digital products or online courses while keeping 95%–99% of eligible sales.",
  },
  {
    q: "What real creator, business, and agency problems does Degepe solve?",
    a: "Degepe eliminates the creator visibility squeeze and rented-land risk via free People's Choice voting, zero-bias 1v1 Battles, and owned /bio/handle storefronts with 1%–5% fees. For businesses, it stops fake-follower waste with verified creators and escrow-backed deals. For agencies, it replaces messy spreadsheets with live commission split ledgers, consent-first rosters, and one-click pitch decks.",
  },
  {
    q: "How do Degepe's sponsored leaderboards differ from People's Choice — Free?",
    a: "Degepe runs four independent paid arenas (Daily, Weekly, Monthly, and 3 Months starting at $1.00 USD) that are clearly labeled Sponsored. Active sponsored channels are strictly excluded from the free People's Choice leaderboard. Once a 3-month sponsorship expires, the channel automatically shifts to People's Choice — Free with all profile data and votes preserved.",
  },
  {
    q: "How much does it cost to promote a channel or sell digital products on Degepe?",
    a: "Sponsored leaderboard entries start at $1.00 USD with $1.00 USD minimum increments across independent periods. Selling digital products and courses in Creator Studio (/sell) starts free (₹0/mo, up to 3 offers, 5% fee), with Creator Pro at ₹299/mo (2% fee, unlimited offers) and Agency at ₹999/mo (1% fee, up to 10 consenting creators).",
  },
  {
    q: "Are Degepe Creator Battles free and protected against fake votes?",
    a: "Yes. Every 1v1 Creator Battle on /battles is 100% free to vote with zero paid boost option. Authenticated single-vote enforcement and layered anti-bot rate limiting keep matchups fair and credible.",
  },
  {
    q: "Which platforms and payment methods does Degepe support?",
    a: "Degepe supports 32+ creator categories including YouTube, Instagram, TikTok, X/Twitter, Facebook, WhatsApp Channels, LinkedIn, Telegram, Twitch, Spotify, GitHub, Substack, and custom websites — without ever asking for social media passwords. Checkout supports Razorpay, Cashfree Payments, Stripe, and PayPal with transparent USD/INR totals.",
  },
] as const;

export function buildOrganizationAndSiteGraph(): Record<string, unknown> {
  const base = BRAND.url.replace(/\/+$/, "");
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${base}/#organization`,
        name: BRAND.name,
        alternateName: ["Degepe Social Marketplace", "degepe.com"],
        url: base,
        slogan: BRAND.tagline,
        description: BRAND.description,
        logo: {
          "@type": "ImageObject",
          url: `${base}/icon-512.png`,
          width: 512,
          height: 512,
        },
        image: `${base}/icon-512.png`,
        email: BRAND.supportEmail,
        address: {
          "@type": "PostalAddress",
          addressCountry: "IN",
        },
        areaServed: "Worldwide",
        knowsAbout: [
          "Creator Discovery",
          "Sponsored Leaderboards",
          "Creator Battles",
          "People's Choice Community Voting",
          "Digital Product Storefronts",
          "Online Course Selling",
          "Link-in-Bio Pages",
          "Brand Collaborations",
          "Influencer Marketing",
          "Media Kits",
        ],
        contactPoint: [
          {
            "@type": "ContactPoint",
            email: BRAND.supportEmail,
            contactType: "customer support",
            availableLanguage: ["English", "Hindi"],
            areaServed: "Worldwide",
          },
          {
            "@type": "ContactPoint",
            email: BRAND.supportEmail,
            contactType: "grievance officer",
            url: `${base}/grievance`,
            areaServed: "Worldwide",
          },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${base}/#website`,
        url: base,
        name: BRAND.name,
        description: BRAND.description,
        inLanguage: "en",
        publisher: { "@id": `${base}/#organization` },
        potentialAction: {
          "@type": "SearchAction",
          target: {
            "@type": "EntryPoint",
            urlTemplate: `${base}/creators?q={search_term_string}`,
          },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "WebApplication",
        "@id": `${base}/#webapp`,
        name: BRAND.name,
        url: base,
        applicationCategory: "SocialNetworkingApplication",
        operatingSystem: "All",
        browserRequirements: "Requires JavaScript. Modern browsers supported.",
        description: BRAND.description,
        publisher: { "@id": `${base}/#organization` },
        featureList: [
          "Daily, Weekly, Monthly & 3-Month Sponsored Leaderboards ($1+ USD min)",
          "Separate 100% Free People's Choice Community Voting Leaderboard",
          "1v1 Creator Battles & Bracket Tournaments (Zero Paid Bias)",
          "Creator Studio for Selling Digital Products, Courses & 1:1 Bookings",
          "Branded Link-in-Bio Pages (/bio/handle) & Dedicated Stores (/store/handle)",
          "Auto-Generated Verified Media Kits (/media-kit/handle)",
          "Brand Collaborations, Creator Marketplace, Jobs & Agency Roster Tools",
          "AI Creator Assistant & Growth Score Calculator",
        ],
        offers: {
          "@type": "AggregateOffer",
          lowPrice: "0",
          highPrice: "999",
          priceCurrency: "USD",
          offerCount: "4",
        },
      },
    ],
  };
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: toAbsoluteUrl(item.path),
    })),
  };
}

export function buildFaqJsonLd(
  items: ReadonlyArray<{ q: string; a: string }>
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };
}

export function buildHowToJsonLd({
  name,
  description,
  path,
  steps,
}: {
  name: string;
  description: string;
  path: string;
  steps: ReadonlyArray<{ name: string; text: string }>;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name,
    description,
    url: toAbsoluteUrl(path),
    step: steps.map((s, idx) => ({
      "@type": "HowToStep",
      position: idx + 1,
      name: s.name,
      text: s.text,
    })),
  };
}

export function buildItemListJsonLd({
  name,
  description,
  path,
  items,
}: {
  name: string;
  description: string;
  path: string;
  items: ReadonlyArray<{ name: string; url: string; description?: string }>;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    description,
    url: toAbsoluteUrl(path),
    numberOfItems: items.length,
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      url: toAbsoluteUrl(item.url),
      ...(item.description ? { description: item.description } : {}),
    })),
  };
}

export function buildCollectionPageJsonLd({
  name,
  description,
  path,
}: {
  name: string;
  description: string;
  path: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: toAbsoluteUrl(path),
    isPartOf: { "@id": `${BRAND.url.replace(/\/+$/, "")}/#website` },
    publisher: { "@id": `${BRAND.url.replace(/\/+$/, "")}/#organization` },
  };
}

export function buildProfilePageJsonLd({
  handle,
  name,
  description,
  path,
  image,
  isVerified,
  platforms,
  sameAs,
}: {
  handle: string;
  name: string;
  description: string;
  path: string;
  image?: string;
  isVerified?: boolean;
  platforms?: string[];
  sameAs?: string[];
}): Record<string, unknown> {
  const url = toAbsoluteUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    name: `${name} (@${handle})`,
    description,
    url,
    mainEntity: {
      "@type": "Person",
      name,
      alternateName: `@${handle}`,
      description,
      url,
      ...(image && /^https?:\/\//i.test(image) ? { image } : {}),
      ...(platforms && platforms.length > 0 ? { knowsAbout: platforms } : {}),
      ...(sameAs && sameAs.length > 0 ? { sameAs } : {}),
      ...(isVerified
        ? {
            identifier: {
              "@type": "PropertyValue",
              name: "Degepe Verification",
              value: "Verified",
            },
          }
        : {}),
    },
  };
}

export function buildProductOrCourseJsonLd({
  handle,
  creatorName,
  title,
  description,
  path,
  priceMinor,
  currency = "INR",
  isCourse = false,
  coverUrl,
}: {
  handle: string;
  creatorName: string;
  title: string;
  description: string;
  path: string;
  priceMinor?: number;
  currency?: string;
  isCourse?: boolean;
  coverUrl?: string;
}): Record<string, unknown> {
  const url = toAbsoluteUrl(path);
  const hasPrice = typeof priceMinor === "number" && Number.isFinite(priceMinor);
  const priceValue = hasPrice ? (priceMinor / 100).toFixed(2) : undefined;
  const seller = {
    "@type": "Person",
    name: creatorName,
    alternateName: `@${handle}`,
    url: toAbsoluteUrl(`/bio/${encodeURIComponent(handle)}`),
  };

  const offer = hasPrice
    ? {
        "@type": "Offer",
        url,
        price: priceValue,
        priceCurrency: currency.toUpperCase(),
        availability: "https://schema.org/InStock",
        seller,
      }
    : undefined;

  if (isCourse) {
    return {
      "@context": "https://schema.org",
      "@type": "Course",
      name: title,
      description,
      url,
      provider: {
        "@type": "Organization",
        name: `${creatorName} via ${BRAND.name}`,
        url: toAbsoluteUrl(`/store/${encodeURIComponent(handle)}`),
      },
      ...(coverUrl && /^https?:\/\//i.test(coverUrl) ? { image: coverUrl } : {}),
      ...(offer ? { offers: offer } : {}),
    };
  }

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: title,
    description,
    url,
    category: "Digital Product",
    brand: { "@type": "Brand", name: creatorName },
    ...(coverUrl && /^https?:\/\//i.test(coverUrl) ? { image: coverUrl } : {}),
    ...(offer ? { offers: offer } : {}),
  };
}

export function buildServiceJsonLd({
  name,
  description,
  path,
  offers,
}: {
  name: string;
  description: string;
  path: string;
  offers?: Array<{ name: string; price: string; priceCurrency: string; description?: string }>;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description,
    url: toAbsoluteUrl(path),
    provider: { "@id": `${BRAND.url.replace(/\/+$/, "")}/#organization` },
    areaServed: "Worldwide",
    ...(offers && offers.length > 0
      ? {
          hasOfferCatalog: {
            "@type": "OfferCatalog",
            name: `${name} Plans`,
            itemListElement: offers.map((o) => ({
              "@type": "Offer",
              name: o.name,
              price: o.price,
              priceCurrency: o.priceCurrency,
              ...(o.description ? { description: o.description } : {}),
            })),
          },
        }
      : {}),
  };
}

export function buildTechArticleJsonLd({
  title,
  description,
  path,
  dateModified = AEO_LAST_UPDATED,
}: {
  title: string;
  description: string;
  path: string;
  dateModified?: string;
}): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    headline: title,
    description,
    url: toAbsoluteUrl(path),
    datePublished: "2026-01-01",
    dateModified,
    author: { "@id": `${BRAND.url.replace(/\/+$/, "")}/#organization` },
    publisher: { "@id": `${BRAND.url.replace(/\/+$/, "")}/#organization` },
    inLanguage: "en",
  };
}

export function buildAboutPageJsonLd(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    name: `About ${BRAND.name}`,
    description: BRAND.description,
    url: toAbsoluteUrl("/about"),
    dateModified: AEO_LAST_UPDATED,
    mainEntity: { "@id": `${BRAND.url.replace(/\/+$/, "")}/#organization` },
  };
}
