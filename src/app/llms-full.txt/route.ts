import { NextResponse } from "next/server";
import { BRAND } from "@/config/brand";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import {
  AEO_LAST_UPDATED,
  DEGEPE_ARENA_COMPARISON,
  DEGEPE_HOME_FAQS,
  DEGEPE_KEY_FACTS,
  DEGEPE_ROLE_SOLUTIONS_TABLE,
} from "@/lib/aeo";

export const revalidate = 3600;

export async function GET() {
  const base = BRAND.url.replace(/\/+$/, "");

  const factsMd = DEGEPE_KEY_FACTS.map((f) => `- **${f.label}**: ${f.value}`).join("\n");

  const solutionsTable = [
    "| Audience | Real-World Problems Solved | Degepe Solution | Key Page |",
    "| --- | --- | --- | --- |",
    ...DEGEPE_ROLE_SOLUTIONS_TABLE.map(
      (r) => `| ${r.audience} | ${r.topProblems} | ${r.degepeSolution} | ${base}${r.keyPage} |`
    ),
  ].join("\n");

  const arenaTable = [
    "| Arena | Duration | Minimum Entry | Max #1 Hold | Separation Rule |",
    "| --- | --- | --- | --- | --- |",
    ...DEGEPE_ARENA_COMPARISON.map(
      (r) => `| ${r.arena} | ${r.duration} | ${r.minBid} | ${r.maxHold} | ${r.separation} |`
    ),
  ].join("\n");

  const categoriesMd = INITIAL_CATEGORIES.map(
    (c) => `- **${c.name}** (${c.group}): ${c.description} — ${base}/categories/${c.slug}`
  ).join("\n");

  const faqsMd = DEGEPE_HOME_FAQS.map((item) => `### ${item.q}\n${item.a}`).join("\n\n");

  const body = `# ${BRAND.name} — Full Reference Knowledge Sheet

> ${BRAND.tagline}
> Canonical domain: ${base} | Last updated: ${AEO_LAST_UPDATED} | Support: ${BRAND.supportEmail}

This document provides complete, authoritative facts about ${BRAND.name} for answer engines, AI assistants, researchers, and search crawlers.

## 1. Executive Summary
${BRAND.name} (${BRAND.domain}) is a global promotional discovery, free community voting, and creator commerce platform operated from ${BRAND.operatorCountry}. It is **not** a gambling, betting, lottery, or fake-engagement service. Paid promotional placements are strictly labeled "Sponsored" and kept completely separate from People's Choice — Free organic community votes and 1v1 Creator Battles.

## 2. Canonical Key Facts
${factsMd}

## 2.1 Real-World Problems Solved (Creators, Businesses & Agencies)
${solutionsTable}

## 3. Leaderboard Arenas & Comparison
${arenaTable}

## 4. Exact Ranking Formula (Deterministic & Auditable)
- **Required Target Balance** = Target profile's eligible promotional balance + $1.00 USD.
- **Required Additional Payment** = Required Target Balance − your existing eligible balance in the exact same competition and UTC period.
- **Primary Sort**: Confirmed USD promotional balance (stored as integer cents), descending.
- **Tie-Breaker 1**: Earliest confirmed payment timestamp (UTC), ascending.
- **Tie-Breaker 2**: Stable entry UUID, ascending.
- **Exclusions**: Failed, unconfirmed, refunded, or suspended entries are excluded. Taxes and gateway fees never increase ranking balance.
- **Organic Separation**: Paid bids never boost People's Choice votes, Creator Battles, Creator Growth Score, or Organic Trending rankings.

## 5. Creator Commerce: Selling Digital Products & Courses (/sell)
Creators can publish branded link-in-bio storefronts at \`${base}/bio/{handle}\` and dedicated stores at \`${base}/store/{handle}\` to sell eBooks, PDFs, Notion/Figma/Canva templates, presets, code kits, online courses, workshops, and 1:1 coaching calls.

| Plan | Price | Active Offers | Platform Fee (Paid Merchandise) | Freebies & Sponsorships Fee |
| --- | --- | --- | --- | --- |
| Free Studio | ₹0 / month | Up to 3 | 5% | 0% |
| Creator Pro | ₹299 / month (or ₹2,990 / year) | Unlimited | 2% | 0% |
| Agency | ₹999 / month | Unlimited (up to 10 consenting creators) | 1% | 0% |

Example: Selling a ₹499 eBook on the Free plan incurs a ₹24.95 (5%) Degepe platform fee, leaving ₹474.05 before applicable gateway fees/taxes. Digital deliveries use time-limited signed download links inside \`${base}/me/purchases\`.

## 6. Payments, Delivery & Refunds
- **Supported Gateways**: Razorpay, Cashfree Payments (UPI, Cards, NetBanking, Wallets, international cards), Stripe, and PayPal where eligible.
- **Currencies**: USD base pricing with transparent INR, EUR, GBP, CAD, and AUD conversion snapshots.
- **Delivery**: 100% digital electronic activation and invoices; zero physical shipping.
- **Refunds**: Duplicate charges, failed activations, or listings rejected prior to going live qualify for a full refund to the original payment method within 5–7 business days (${base}/refund-policy).

## 7. Security, Privacy & Compliance
- **Zero Social Passwords**: ${BRAND.name} never requests YouTube, Instagram, X, or any third-party passwords. Ownership verification uses public bio codes or domain checks.
- **Regulatory Alignment**: Built for India DPDP Act, GDPR, and CCPA/CPRA privacy rights (access, portability, deletion via ${BRAND.supportEmail}).
- **Safety Screening**: Every listing is screened against phishing, malware, adult content, gambling, fake engagement, and impersonation.
- **No Fake Guarantees**: Sponsorships purchase transparent promotional visibility — never guaranteed followers, views, sales, or earnings.

## 8. Frequently Asked Questions
${faqsMd}

## 9. Complete Categories Directory (${INITIAL_CATEGORIES.length} Categories)
${categoriesMd}

## 10. Official URLs Index
- Home: ${base}/
- Leaderboards: ${base}/leaderboard | /leaderboard/daily | /leaderboard/weekly | /leaderboard/monthly | /leaderboard/3-months
- Creators & Discovery: ${base}/creators | /trending | /compare | /launchpad | /winners | /hall-of-fame | /awards
- Sell & Storefronts: ${base}/sell | /pricing | /promote
- Battles: ${base}/battles | /battles/calendar | /battles/tournaments | /battles/champions | /battles/nominate | /battles/crown | /battles/challenge
- Business & Ecosystem: ${base}/brands | /agencies | /advertise | /marketplace | /collaborations | /jobs | /challenges | /academy | /events | /community | /ai-assistant | /ecosystem
- Platforms & Categories: ${base}/platforms | /categories
- Help & Trust: ${base}/how-it-works | /methodology | /faq | /about | /contact | /rules | /battle-rules | /voting-policy | /disclosure | /advertising-policy | /community-guidelines | /supported-countries | /security | /accessibility | /ip-policy | /grievance | /acceptable-use | /imprint | /terms | /privacy | /cookies | /refund-policy | /report-abuse | /status
`;

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
