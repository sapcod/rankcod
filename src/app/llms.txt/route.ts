import { NextResponse } from "next/server";
import { BRAND } from "@/config/brand";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { AEO_LAST_UPDATED } from "@/lib/aeo";

export const revalidate = 3600;

export async function GET() {
  const base = BRAND.url.replace(/\/+$/, "");
  const topCategories = INITIAL_CATEGORIES.slice(0, 16)
    .map((c) => `- [${c.name} Creators](${base}/categories/${c.slug}): ${c.description}`)
    .join("\n");

  const body = `# ${BRAND.name}

> ${BRAND.tagline}. ${BRAND.description}

Last updated: ${AEO_LAST_UPDATED}
Canonical URL: ${base}
Full Reference for AI/LLMs: ${base}/llms-full.txt
Sitemap: ${base}/sitemap.xml
RSS Feed: ${base}/feed.xml
Support: ${BRAND.supportEmail}

## Key Facts (Canonical · 2026)
- **What it is**: Transparent paid promotional discovery platform, 100% free People's Choice community voting arena, anti-bot 1v1 Creator Battles, owned link-in-bio builder, digital product/course storefront, and escrow-backed Brand & Agency collaboration OS.
- **Core Problems Solved**:
  - *Creators*: Beats visibility squeeze (free Battles & People's Choice), cuts fees to 1%–5% (keep 95%–99%), eliminates rented-land risk (/bio/handle + /store/handle + CSV exports), and reduces burnout (Media Kit, AutoDM, AI drafts).
  - *Businesses*: Stops fake-follower waste (no-password verified profiles & organic vs paid separation) and unprovable flat-fee ROI (escrow brand deals, CPC click logs & micro-creator discovery).
  - *Agencies*: Eliminates payout black boxes (live Commission Split Ledger), scope-creep contracts (explicit creator consent), and spreadsheet chaos (pitch decks & 1-click CSV exports).
- **Sponsored Arenas**: Daily (24h UTC), Weekly (Mon–Sun UTC), Monthly (UTC month), and 3 Months (90 days). Minimum bid: $1.00 USD ($1.00 increments). Max #1 hold per Daily cycle: 1 day.
- **Strict Separation**: Active sponsored listings never appear in People's Choice — Free. Expired sponsored channels automatically shift to People's Choice — Free with profile data and votes preserved.
- **Creator Commerce Fees (/sell)**: Free plan ₹0/mo (3 offers, 5% fee), Creator Pro ₹299/mo or ₹2,990/yr (unlimited offers, 2% fee), Agency ₹999/mo (up to 10 consenting creators, 1% fee). Includes live fee comparison calculator & product conversion readiness scorer.
- **Passwords**: Degepe never asks for third-party social media passwords.
- **Gateways**: Razorpay, Cashfree Payments, Stripe, and PayPal (USD, INR, EUR, GBP, CAD, AUD).
- **Operator Country**: ${BRAND.operatorCountry}.

## Core Pages & Leaderboards
- [Home & Live Leaderboard](${base}/): Dual switcher for Sponsored vs People's Choice — Free leaderboards.
- [Global Leaderboard](${base}/leaderboard): Daily, Weekly, Monthly, and 3 Months independent arenas.
- [Daily Spotlight](${base}/leaderboard/daily): 24-hour UTC sponsored ranking.
- [Weekly Arena](${base}/leaderboard/weekly): Mon–Sun UTC sponsored ranking.
- [Monthly Summit](${base}/leaderboard/monthly): Monthly UTC sponsored ranking.
- [3 Months Board](${base}/leaderboard/3-months): 90-day sponsored board ($1.00+ USD min).
- [Promote Your Profile or Website](${base}/promote): Submit any public social profile or website starting at $1.00 USD.
- [Discover Verified Creators](${base}/creators): Browse and search verified creators across 32+ categories.
- [Trending Creators](${base}/trending): Organic rising creators separate from paid spend.
- [Categories](${base}/categories): Browse all 32 creator & platform categories.
- [Supported Platforms](${base}/platforms): Complete platform directory (social, streaming, audio, developer, publishing, websites).

## Creator Commerce & Ecosystem
- [Sell Digital Products & Online Courses](${base}/sell): Launch eBooks, templates, presets, online courses & 1:1 bookings with fee comparison calculator, launch readiness scorer & live creator store listings.
- [Creator Battles (100% Free Voting)](${base}/battles): Search, filter & sort live 1v1 matchups, photo-finish alerts, anti-bot single-vote fair play shield, matchup stats modal & share links.
- [Creator Marketplace](${base}/marketplace): Hire creators for Reels, integrations, threads & sponsorships.
- [Brand Collaborations](${base}/collaborations): Connect creators and brands for #sponsored campaigns.
- [Creator Launchpad](${base}/launchpad): Rising stars, new apps & startup spotlights.
- [Jobs & Freelance Gigs](${base}/jobs): Creator-economy roles and freelance gigs.
- [Creator Academy](${base}/academy): Step-by-step creator growth lessons.
- [Events](${base}/events): Community meetups, workshops & webinars.
- [Community](${base}/community): Creator stories and fan clubs.
- [AI Creator Assistant](${base}/ai-assistant): 6 structured creator growth tools.
- [Awards & Hall of Fame](${base}/awards): Separated Organic vs Sponsored recognition.
- [Pricing & Plans](${base}/pricing): Full transparent pricing across sponsorships, ads & Studio plans.
- [Ecosystem Overview](${base}/ecosystem): All 18 connected modules on Degepe.

## Methodology, Trust & Legal
- [How It Works](${base}/how-it-works): 7-step guide to Sponsored, Free & Digital Selling.
- [Ranking Methodology](${base}/methodology): Exact deterministic integer-cent ranking formula and tie-breakers.
- [FAQ](${base}/faq): Direct answers on leaderboards, payments, selling, refunds & privacy.
- [About Degepe](${base}/about): Company overview and operations.
- [Rules](${base}/rules) · [Battle Rules](${base}/battle-rules) · [Voting Policy](${base}/voting-policy)
- [Refund Policy](${base}/refund-policy) · [Terms](${base}/terms) · [Privacy](${base}/privacy) · [Disclosure](${base}/disclosure)
- [Contact Support](${base}/contact) · [Grievance Desk](${base}/grievance)

## Top Categories
${topCategories}
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
