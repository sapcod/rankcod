import { BRAND } from "@/config/brand";

export interface FaqItem {
  id: string;
  q: string;
  a: string;
  link?: { label: string; href: string };
}

export interface FaqSegment {
  id: string;
  title: string;
  shortLabel: string;
  description: string;
  relatedHref: string;
  relatedLabel: string;
  items: FaqItem[];
}

export const FAQ_SEGMENTS: FaqSegment[] = [
  {
    id: "overview",
    title: "Getting Started & Platform Overview",
    shortLabel: "Overview",
    description: "Core basics about what Degepe is, who it serves, and how free vs paid areas work.",
    relatedHref: "/how-it-works",
    relatedLabel: "How It Works",
    items: [
      {
        id: "what-is-degepe",
        q: "What is Degepe?",
        a: "Degepe is a global promotional discovery platform, free community voting arena, and creator commerce ecosystem operated from India.",
        link: { label: "About Degepe", href: "/about" },
      },
      {
        id: "is-degepe-gambling",
        q: "Is Degepe a gambling, betting, or lottery site?",
        a: "No. Degepe is strictly paid digital promotion, free community voting, and creator commerce — zero wagering, betting, or cash-prize lotteries.",
      },
      {
        id: "who-can-join",
        q: "Who can use Degepe?",
        a: "Creators, YouTubers, podcasters, startups, app makers, websites, brands, talent agencies, and fans can all join.",
      },
      {
        id: "is-degepe-free",
        q: "Is Degepe free to use?",
        a: "Yes. Browsing, creating a profile, People's Choice voting, 1v1 Creator Battles, and basic Bio/Studio plans are completely free.",
      },
      {
        id: "what-can-i-promote",
        q: "What types of links can I promote?",
        a: "Any lawful public profile, channel, website, mobile app, newsletter, podcast, GitHub repo, or online store you own or manage.",
      },
      {
        id: "how-many-categories",
        q: "How many categories does Degepe support?",
        a: "Degepe organizes discovery across 32+ core categories covering social media, streaming, audio, developer, publishing, and web properties.",
        link: { label: "All Categories", href: "/categories" },
      },
      {
        id: "which-platforms",
        q: "Which platforms are supported?",
        a: "YouTube, Instagram, TikTok, X, Facebook, WhatsApp Channels, LinkedIn, Telegram, Twitch, Spotify, GitHub, Substack, and custom websites.",
        link: { label: "Supported Platforms", href: "/platforms" },
      },
      {
        id: "do-i-need-account",
        q: "Do I need an account to browse leaderboards?",
        a: "No. Public leaderboards, creator profiles, Bio pages, and stores are open to everyone. Sign in to vote, bid, battle, or sell.",
      },
      {
        id: "timezone-used",
        q: "Which timezone do leaderboard cycles use?",
        a: "All leaderboard resets, Daily battles, and voting limits strictly run on UTC (00:00:00–23:59:59 UTC).",
      },
      {
        id: "does-degepe-sell-followers",
        q: "Does Degepe sell followers, likes, or views?",
        a: "No. Fake engagement is strictly banned. You only purchase transparent promotional visibility or run legitimate digital storefronts.",
      },
    ],
  },
  {
    id: "leaderboards",
    title: "Sponsored Leaderboards & Bidding",
    shortLabel: "Leaderboards",
    description: "Cycle durations, $1+ minimum bids, exact ranking formula, tie-breakers, and auto-shift rules.",
    relatedHref: "/methodology",
    relatedLabel: "Ranking Formula",
    items: [
      {
        id: "what-happened-all-time",
        q: "What happened to the All-Time leaderboard?",
        a: "It was retired in favor of four bounded cycles — Daily, Weekly, Monthly, and 3 Months (90 days) — so no profile holds #1 forever.",
      },
      {
        id: "what-are-four-arenas",
        q: "What are the four sponsored arenas?",
        a: "Daily (24 hours), Weekly (Mon–Sun UTC), Monthly (calendar UTC month), and 3 Months (90 days from activation).",
        link: { label: "View Leaderboards", href: "/leaderboard" },
      },
      {
        id: "do-arenas-share-bids",
        q: "Does a bid in one arena count in other arenas?",
        a: "No. Daily, Weekly, Monthly, and 3 Months are completely independent competitions with separate USD balances.",
      },
      {
        id: "minimum-bid",
        q: "What is the minimum sponsored bid?",
        a: "The minimum initial sponsored bid is $1.00 USD (100 integer cents).",
      },
      {
        id: "minimum-increment",
        q: "What is the minimum bid increment?",
        a: "Every rank jump or raise above your current eligible balance requires at least $1.00 USD more.",
      },
      {
        id: "incremental-billing",
        q: "Do I pay the full bid again to move up?",
        a: "No. You only pay the difference between your existing eligible balance and the target rank balance for that exact arena and period.",
      },
      {
        id: "exact-ranking-formula",
        q: "How is the required target balance calculated?",
        a: "Required Target Balance equals the target profile's eligible promotional balance plus $1.00 USD.",
      },
      {
        id: "tie-breaker-rule",
        q: "How are ties broken on sponsored leaderboards?",
        a: "Primary sort is confirmed USD cents (highest first). Ties break by earliest confirmed UTC payment timestamp, then stable entry UUID.",
      },
      {
        id: "max-number-one-hold",
        q: "How long is the #1 spotlight hold?",
        a: "Maximum guaranteed #1 hold per Daily cycle is 1 day (24 hours). Any paid rank can be outbid at any time.",
      },
      {
        id: "can-i-be-outbid",
        q: "Can another creator outbid my position?",
        a: "Yes. Any advertiser can outbid your position by adding at least $1.00 USD more than your eligible balance in that same arena.",
      },
      {
        id: "sponsorship-duration",
        q: "How long does a 3-month sponsored listing stay live?",
        a: "It stays live on the sponsored leaderboard for 90 consecutive days from verified activation.",
      },
      {
        id: "auto-shift-on-expiry",
        q: "What happens when my 3-month sponsorship expires?",
        a: "Your listing automatically shifts to the People's Choice — Free leaderboard with your profile, verified badge, and votes preserved.",
      },
      {
        id: "auto-renewal-sponsored",
        q: "Do sponsored listings auto-renew or auto-charge?",
        a: "No. Sponsored placements never auto-charge or auto-renew after expiry.",
      },
      {
        id: "taxes-affect-rank",
        q: "Do taxes or payment gateway fees increase my rank?",
        a: "No. Only the net confirmed promotional bid in USD cents counts toward your ranking balance.",
      },
      {
        id: "failed-payments-rank",
        q: "Do failed, refunded, or suspended entries appear on rankings?",
        a: "No. Unconfirmed, failed, refunded, and suspended listings are excluded from public leaderboards immediately.",
      },
      {
        id: "sponsored-label",
        q: "Are paid positions labeled as Sponsored?",
        a: "Yes. Every paid row, banner, and CPC card displays a clear Sponsored label and never claims to be objectively 'best'.",
      },
    ],
  },
  {
    id: "peoples-choice",
    title: "People's Choice — Free Voting",
    shortLabel: "Free Voting",
    description: "Strict organic separation, daily vote limits, anti-bot protection, and free discovery rules.",
    relatedHref: "/voting-policy",
    relatedLabel: "Voting Policy",
    items: [
      {
        id: "what-is-peoples-choice",
        q: "What is People's Choice — Free?",
        a: "It is Degepe's 100% free community voting leaderboard where organic creators rank purely by verified fan votes.",
      },
      {
        id: "sponsored-in-free",
        q: "Do active sponsored channels appear in People's Choice?",
        a: "No. Active sponsored channels are strictly excluded from People's Choice so paid promotion never mixes with organic votes.",
      },
      {
        id: "paid-bids-boost-votes",
        q: "Can paid spending boost my free vote count?",
        a: "Never. Paid bids, ads, and subscriptions add zero votes and zero boost to People's Choice or organic rankings.",
      },
      {
        id: "daily-vote-limit",
        q: "How many free votes do I get per day?",
        a: "Each verified logged-in user gets 1 free vote per primary category per UTC day.",
      },
      {
        id: "unused-votes-rollover",
        q: "Do unused daily votes roll over to tomorrow?",
        a: "No. Unused daily votes reset at 00:00 UTC and never accumulate.",
      },
      {
        id: "can-i-vote-myself",
        q: "Can I vote for my own profile?",
        a: "No. Self-voting for profiles you own or manage is strictly prohibited.",
      },
      {
        id: "do-votes-have-cash-value",
        q: "Do People's Choice votes have cash value?",
        a: "No. Votes carry zero monetary value and offer no cash prizes or financial returns.",
      },
      {
        id: "bot-vote-handling",
        q: "What happens to fake or bot votes?",
        a: "Automated, duplicate, or suspicious votes are automatically filtered, invalidated, and logged for moderator audit.",
      },
      {
        id: "expired-keep-votes",
        q: "Do I keep my votes when shifting from Sponsored to Free?",
        a: "Yes. Moving to People's Choice — Free after sponsorship expiry preserves your profile details, badge, and community vote history.",
      },
      {
        id: "organic-trending-separate",
        q: "Are Trending and Growth Score also separate from paid spend?",
        a: "Yes. Organic Trending (/trending) and Creator Growth Score are completely unaffected by paid leaderboard bids.",
        link: { label: "View Trending", href: "/trending" },
      },
    ],
  },
  {
    id: "battles",
    title: "Creator Battles & Tournaments",
    shortLabel: "Battles",
    description: "1v1 duels, knockout brackets, nominations, free voting, consent, and anti-fraud rules.",
    relatedHref: "/battle-rules",
    relatedLabel: "Battle Rules",
    items: [
      {
        id: "what-are-battles",
        q: "What are Creator Battles?",
        a: "Creator Battles are head-to-head community matchups decided purely by 100% free fan votes with zero paid advantage.",
        link: { label: "Live Battles", href: "/battles" },
      },
      {
        id: "battle-formats",
        q: "Which battle formats are available?",
        a: "Four formats: 24-Hour Daily Battle, Weekly Championship (Mon–Sun UTC), Knockout Tournaments, and Defend the Crown.",
      },
      {
        id: "battle-vote-cost",
        q: "Does voting in a Creator Battle cost money?",
        a: "No. Battle voting is always 100% free — nobody can buy or sponsor battle votes.",
      },
      {
        id: "votes-per-battle",
        q: "How many votes can I cast in one battle?",
        a: "Each logged-in member gets exactly 1 verified free vote per matchup.",
      },
      {
        id: "how-to-start-battle",
        q: "How do I challenge another creator?",
        a: "Submit a 1v1 request from the Challenge page (/battles/challenge). Both sides must be approved, compliant profiles with opponent consent.",
        link: { label: "Challenge Creator", href: "/battles/challenge" },
      },
      {
        id: "how-nominations-work",
        q: "How do community battle nominations work?",
        a: "Post a matchup on the Nominate tab and gather 10 community supports to queue it for admin review and scheduling.",
      },
      {
        id: "common-owner-battles",
        q: "Can one person control both sides of a battle?",
        a: "No. Common-owner matchups are strictly prohibited and removed if detected.",
      },
      {
        id: "battle-prizes",
        q: "Are there cash prizes or betting in Creator Battles?",
        a: "No. Winners receive a crown badge, win streak count, and Hall of Fame recognition — zero cash stakes or wagering.",
      },
      {
        id: "knockout-bracket",
        q: "How do Knockout Tournaments advance?",
        a: "Winners advance automatically across rounds from Quarterfinals to Semifinals to the Final Cup.",
        link: { label: "Tournaments", href: "/battles/tournaments" },
      },
      {
        id: "defend-the-crown",
        q: "What is Defend the Crown?",
        a: "It is a title-defense event where the reigning champion defends their verified winning streak against top challengers.",
      },
      {
        id: "battle-prohibited",
        q: "What behavior is banned during battles?",
        a: "Bot voting, duplicate accounts, paid vote farms, giveaway coercion, harassment, defamation, and impersonation are banned.",
      },
      {
        id: "report-battle-fraud",
        q: "How do I report suspicious voting spikes?",
        a: "Submit a report via /report-abuse. Moderators can audit logs, strip invalid votes, pause, or reset matchups.",
        link: { label: "Report Abuse", href: "/report-abuse" },
      },
    ],
  },
  {
    id: "selling",
    title: "Digital Products, Courses & Creator Studio",
    shortLabel: "Selling",
    description: "Selling eBooks, templates, courses, 1:1 bookings, Studio plans, fees, coupons, and delivery.",
    relatedHref: "/sell",
    relatedLabel: "Start Selling",
    items: [
      {
        id: "can-i-sell",
        q: "Can I sell digital products and courses on Degepe?",
        a: "Yes. Use /sell or Creator Studio (/studio) to publish downloads, online courses, workshops, and 1:1 coaching calls.",
      },
      {
        id: "what-can-i-sell",
        q: "Which digital product types are allowed?",
        a: "eBooks, PDFs, Notion/Figma/Canva templates, LUTs, presets, code/SaaS kits, checklists, audio packs, online courses, and 1:1 sessions.",
      },
      {
        id: "prohibited-products",
        q: "What products cannot be sold on Degepe?",
        a: "Pirated files, illegal goods, adult/explicit content, gambling tips/schemes, malware, and fake-engagement services are banned.",
      },
      {
        id: "studio-free-plan",
        q: "What does the Free Studio plan include?",
        a: "₹0/month, one branded /bio/handle page, unlimited safe social links, up to 3 published offers, basic analytics, and a 5% sales fee.",
      },
      {
        id: "studio-pro-plan",
        q: "What does Creator Pro include in Creator Studio?",
        a: "₹299/month (or ₹2,990/year, 2 months free): unlimited offers, courses, bookings, coupons, custom domain, AutoDM, branding removal, and 2% fee.",
      },
      {
        id: "studio-agency-plan",
        q: "What does the Agency Studio plan include?",
        a: "₹999/month (or ₹9,990/year): up to 10 consenting creators, scoped team permissions, consolidated reporting, and a 1% sales fee.",
      },
      {
        id: "fee-on-freebies",
        q: "Is there any fee on free downloads or sponsorships?",
        a: "No. Free ($0 / ₹0) lead magnets, Studio plan subscriptions, and leaderboard sponsorships carry a 0% platform fee.",
      },
      {
        id: "fee-calculation-example",
        q: "How is the platform fee calculated on a sale?",
        a: "Fee applies to discounted product subtotal excluding separately charged tax. On Free (5%), a ₹499 sale has a ₹24.95 fee (₹474.05 before gateway/tax).",
      },
      {
        id: "how-buyers-get-files",
        q: "How do buyers receive purchased digital products?",
        a: "Immediately after verified payment, buyers get secure, time-limited electronic download links in their receipt and /me/purchases dashboard.",
      },
      {
        id: "physical-shipping",
        q: "Do you support physical shipping?",
        a: "No. Degepe Creator Studio is built exclusively for 100% digital products, courses, and online bookings.",
      },
      {
        id: "coupons-discounts",
        q: "Can I create discount coupons for my store?",
        a: "Yes. Creator Pro and Agency plans support percentage or flat discount codes with expiry dates and redemption caps.",
      },
      {
        id: "one-on-one-bookings",
        q: "Can I sell paid 1:1 coaching calls?",
        a: "Yes. Offer strategy calls, audits, or mentoring sessions with slot holds and instant confirmation emails.",
      },
      {
        id: "partial-refund-fee-reversal",
        q: "Is the platform fee reversed if I issue a refund?",
        a: "Yes. Partial or full refunds trigger proportional platform fee reversal with final cumulative rounding accuracy.",
      },
      {
        id: "custom-domain-studio",
        q: "Can I connect my own custom domain?",
        a: "Yes. Custom domain verification is included on Creator Pro, Agency Studio, Bio Pro, and Bio Unlimited plans.",
      },
    ],
  },
  {
    id: "bio-store",
    title: "Bio Pages, Storefronts & Media Kits",
    shortLabel: "Bio & Store",
    description: "Public URLs (/bio, /store, /creator, /media-kit), Bio plan limits, uploads, and downgrades.",
    relatedHref: "/dashboard/plans",
    relatedLabel: "Bio Plans",
    items: [
      {
        id: "url-differences",
        q: "What is the difference between /bio, /store, /creator, and /media-kit?",
        a: "/bio/handle is your link-in-bio hub, /store/handle is your shop, /creator/handle is your ranking profile, and /media-kit/handle is for sponsors.",
      },
      {
        id: "bio-free-limits",
        q: "What are the limits on the Dashboard Bio Free plan?",
        a: "₹0/month: 1 social link, max 1 digital product, 0 courses, 10 MB file upload limit, 10% sales fee, and Degepe footer branding.",
      },
      {
        id: "bio-starter-limits",
        q: "What are the limits on the Bio Starter plan?",
        a: "₹99/month ($1): up to 5 social links, 5 digital products, 2 courses, 50 MB upload cap, 5% sales fee, and QR code download.",
      },
      {
        id: "bio-pro-limits",
        q: "What are the limits on the Bio Pro plan?",
        a: "₹299/month ($3): up to 20 social links, 25 digital products, 10 courses, 250 MB upload cap, 2% fee, custom domain, and AutoDM.",
      },
      {
        id: "bio-unlimited-limits",
        q: "What are the limits on the Bio Unlimited plan?",
        a: "₹999/month ($10): up to 250 social links (fair usage), unlimited products and courses, 1 GB upload cap, 1% fee, API, and priority support.",
      },
      {
        id: "studio-vs-dashboard-bio",
        q: "Why do Studio plans and Dashboard Bio plans look different?",
        a: "Creator Studio (/sell) uses simplified offer-count tiers (Free 5%/3 offers), while Dashboard Bio Plans (/dashboard/plans) enforce granular social/upload limits.",
      },
      {
        id: "downgrade-bio-links",
        q: "What happens to extra links if I downgrade my Bio plan?",
        a: "Nothing is deleted. Excess links and assets remain safely hidden until you upgrade again or adjust your active list.",
      },
      {
        id: "qr-code-bio",
        q: "Can I download a QR code for my Bio page?",
        a: "Yes. Downloadable QR codes for sharing offline or in videos are included starting from Bio Starter and above.",
      },
      {
        id: "auto-media-kit",
        q: "How do I get a verified Media Kit?",
        a: "Degepe auto-generates a shareable media kit at /media-kit/yourhandle from your verified profile, platforms, and public stats.",
      },
      {
        id: "bio-themes",
        q: "Can I customize my Bio page theme and remove branding?",
        a: "Yes. Pro and higher plans unlock premium themes (Minimal, Bold, Storefront) and remove the Degepe footer badge.",
      },
    ],
  },
  {
    id: "ads-cpc",
    title: "CPC Campaigns & Paid Display Ads",
    shortLabel: "CPC & Ads",
    description: "Pay-per-click packs, fraud-shield protection, display banner formats, and impression quotas.",
    relatedHref: "/advertise",
    relatedLabel: "Advertising",
    items: [
      {
        id: "what-is-cpc",
        q: "What is a CPC Featured campaign?",
        a: "CPC (Cost-Per-Click) Featured promotes your profile in high-visibility discovery rows where you only spend credits on valid deduplicated clicks.",
      },
      {
        id: "cpc-starter-pack",
        q: "What is inside the CPC Starter Pack?",
        a: "$5 USD (₹420) one-time: 100 valid click credits, 1 active campaign, fraud shield, and live CTR tracking.",
      },
      {
        id: "cpc-growth-pack",
        q: "What is inside the CPC Growth Pack?",
        a: "$20 USD (₹1,690) one-time: 500 valid click credits, up to 3 campaigns, country/category targeting, and invalid-click auto-refund.",
      },
      {
        id: "cpc-scale-pack",
        q: "What is inside the CPC Scale Pack?",
        a: "$65 USD (₹5,490) one-time: 2,000 valid click credits, up to 10 campaigns, priority rotation, CSV export, and dedicated fraud review.",
      },
      {
        id: "invalid-click-protection",
        q: "Do I pay for bot or repeated duplicate clicks?",
        a: "No. Degepe's fraud shield deduplicates clicks and automatically refunds credits from detected invalid activity.",
      },
      {
        id: "ad-formats",
        q: "Which paid ad formats does Degepe offer?",
        a: "Display Banners, Inline Feed ads, CPC Featured cards, and Sponsored Leaderboard placements — all clearly labeled Sponsored.",
      },
      {
        id: "adv-starter-pack",
        q: "What is included in Advertiser Starter?",
        a: "$19/month (₹1,599): 2 active ad campaigns, 25,000 monthly impressions, 250 click credits, Inline Feed, and CPC Featured.",
      },
      {
        id: "adv-growth-pack",
        q: "What is included in Advertiser Growth?",
        a: "$59/month (₹4,999): 8 active campaigns, 150,000 impressions, 1,000 click credits, Display Banners, fraud shield, and CSV exports.",
      },
      {
        id: "adv-enterprise-pack",
        q: "What is included in Advertiser Enterprise?",
        a: "$199/month (₹16,999): unlimited campaigns, 500,000+ impressions, 4,000 click credits, all formats, and priority ad-ops.",
      },
      {
        id: "promo-quick-plans",
        q: "What are the Promotion Plans on /dashboard/plans?",
        a: "Preset sponsored packs: Daily ($1 / ₹85), Weekly ($5 / ₹420), Monthly ($15 / ₹1,290), and 3 Months ($29 / ₹2,490) for 90-day visibility.",
      },
    ],
  },
  {
    id: "brands",
    title: "Brands, Collaborations & Marketplace",
    shortLabel: "Brands",
    description: "Business panel, escrow-protected brand deals, Creator Marketplace, Launchpad, and jobs.",
    relatedHref: "/brands",
    relatedLabel: "For Brands",
    items: [
      {
        id: "how-brands-hire",
        q: "How can brands hire creators on Degepe?",
        a: "Browse /creators or /marketplace, compare metrics on /compare, or post #sponsored briefs inside the Business Panel (/brand).",
      },
      {
        id: "business-free-plan",
        q: "What does the Business Free plan include?",
        a: "₹0/month: 1 active creator campaign, 1 paid ad slot, up to 10 creator applications/month, 10% escrow fee, and standard protection.",
      },
      {
        id: "business-growth-plan",
        q: "What does Business Growth include?",
        a: "$29/month (₹2,499): 10 active campaigns, 100 monthly outreaches, 1,000 ad credits, 3 team seats, Verified badge, and 5% escrow fee.",
      },
      {
        id: "business-enterprise-plan",
        q: "What does Business Enterprise include?",
        a: "$99/month (₹8,499): unlimited campaigns and outreach, 15 team seats, priority placements, dedicated manager, and 2% escrow fee.",
      },
      {
        id: "escrow-safety",
        q: "Are brand collaboration payments escrow-protected?",
        a: "Yes. Supported creator-brand deals run with escrow tracking and transparent platform fee rates based on your Business plan.",
      },
      {
        id: "compare-creators",
        q: "Can I compare multiple creators side by side?",
        a: "Yes. Use /compare to evaluate 2 to 4 creators side by side on niche, verification status, platforms, and public metrics.",
        link: { label: "Compare Creators", href: "/compare" },
      },
      {
        id: "what-is-marketplace",
        q: "What is the Creator Marketplace?",
        a: "A directory (/marketplace) to discover and book creators for Reels, YouTube integrations, threads, reviews, and sponsorships.",
        link: { label: "Marketplace", href: "/marketplace" },
      },
      {
        id: "what-is-collaborations",
        q: "What is the Collaborations board?",
        a: "A hub (/collaborations) connecting brands and creators for clearly disclosed #sponsored campaigns and co-created content.",
      },
      {
        id: "what-is-jobs",
        q: "Are there freelance gigs or jobs on Degepe?",
        a: "Yes. Visit /jobs for creator-economy roles, editing gigs, thumbnail designers, community managers, and brand ops.",
        link: { label: "Jobs & Gigs", href: "/jobs" },
      },
      {
        id: "what-is-launchpad",
        q: "What is Creator Launchpad?",
        a: "Launchpad (/launchpad) spotlights rising creators, new apps, and startup launches — free from paid leaderboard ranking bias.",
        link: { label: "Launchpad", href: "/launchpad" },
      },
    ],
  },
  {
    id: "agencies",
    title: "Agencies & Multi-Creator Management",
    shortLabel: "Agencies",
    description: "Roster sizes, team RBAC permissions, payout protection, commission tracking, and Agency tiers.",
    relatedHref: "/agencies",
    relatedLabel: "For Agencies",
    items: [
      {
        id: "agency-panel",
        q: "Does Degepe offer a dedicated Agency Panel?",
        a: "Yes. Talent agencies manage creator rosters, brand retainers, inquiries, and commission tracking inside /agency.",
      },
      {
        id: "agency-starter-plan",
        q: "What does Agency Starter include?",
        a: "₹0/month: up to 5 roster creators, 2 team seats, 5 active campaigns, basic deal pipeline, and an 8% agency deal fee.",
      },
      {
        id: "agency-pro-plan",
        q: "What does Agency Pro include?",
        a: "$49/month (₹3,999): up to 30 creators, 10 team seats with RBAC, Verified Agency badge, CSV exports, and a 3% deal fee.",
      },
      {
        id: "agency-network-plan",
        q: "What does Agency Network include?",
        a: "$149/month (₹12,499): unlimited roster creators, up to 50 team seats (fair usage), priority settlement, and a 1% deal fee.",
      },
      {
        id: "agency-consent-required",
        q: "Can an agency add a creator without permission?",
        a: "No. Multi-creator management is strictly consent-based and only covers creators who explicitly approve access.",
      },
      {
        id: "team-payout-override",
        q: "Can agency team members change a creator's payout account?",
        a: "No. Scoped team RBAC permissions never allow overriding creator payout destinations.",
      },
      {
        id: "agency-multi-store-reports",
        q: "Do agencies get consolidated reporting?",
        a: "Yes. Agency Studio and Agency Pro/Network plans include consolidated multi-creator reporting and CSV exports.",
      },
      {
        id: "agency-verified-badge",
        q: "Do agencies receive a Verified badge?",
        a: "Yes. Agency Pro and Agency Network plans include the Verified Agency badge after standard review.",
      },
    ],
  },
  {
    id: "payments",
    title: "Payments, Currencies, Invoices & Refunds",
    shortLabel: "Payments",
    description: "Supported gateways, currencies, digital delivery, cancellation, refund eligibility, and timelines.",
    relatedHref: "/refund-policy",
    relatedLabel: "Refund Policy",
    items: [
      {
        id: "payment-gateways",
        q: "Which payment gateways does Degepe support?",
        a: "Razorpay and Cashfree Payments (UPI, Cards, NetBanking, Wallets, international cards), plus Stripe and PayPal where eligible.",
      },
      {
        id: "accepted-methods",
        q: "Can I pay via UPI, debit/credit card, or NetBanking?",
        a: "Yes. Indian buyers can pay with UPI, cards, NetBanking, and wallets; international buyers can use eligible cards and PayPal.",
      },
      {
        id: "supported-currencies",
        q: "Which checkout currencies are supported?",
        a: "USD is the base accounting currency. Local checkout snapshots support INR, EUR, GBP, CAD, and AUD.",
        link: { label: "Supported Countries", href: "/supported-countries" },
      },
      {
        id: "digital-delivery-time",
        q: "How fast is a paid listing activated?",
        a: "Immediately in auto-confirm mode after payment settlement, or within 24 hours when manual safety verification is enabled.",
      },
      {
        id: "invoice-issued",
        q: "Will I receive a digital invoice?",
        a: "Yes. Every settled transaction generates an electronic invoice (e.g., DG-2026-1006) accessible inside your account.",
      },
      {
        id: "cancel-before-live",
        q: "Can I cancel a listing before it goes live?",
        a: "Yes. Email support@degepe.com with your invoice number before the listing is published or activated.",
      },
      {
        id: "cancel-subscription",
        q: "How do I cancel a recurring Bio or Studio plan?",
        a: "Cancel or downgrade anytime in /dashboard/plans. Access continues until the end of the current paid billing cycle.",
      },
      {
        id: "refund-eligible",
        q: "When am I eligible for a refund?",
        a: "Duplicate charges, verified unauthorized payments, failed delivery/activation, rejected listings, or materially misrepresented digital goods.",
      },
      {
        id: "refund-non-eligible",
        q: "What situations are NOT refundable?",
        a: "Being outbid after live placement began, choosing the wrong arena after checkout review, low traffic/sales, or rule violations.",
      },
      {
        id: "refund-timeline",
        q: "How long do approved refunds take?",
        a: "Requests are reviewed within 2 business days. Approved refunds reach your original payment method in 5–7 business days.",
      },
      {
        id: "how-to-request-refund",
        q: "How do I request a refund?",
        a: "Email support@degepe.com with your invoice number, payment gateway used, and a brief reason for the request.",
      },
      {
        id: "refund-fx-rounding",
        q: "How are refunds handled for INR/EUR/GBP payments?",
        a: "All ledger amounts are stored in integer USD cents. Non-USD refunds settle via your original gateway at its prevailing FX rate.",
      },
    ],
  },
  {
    id: "security-privacy",
    title: "Verification, Security, Privacy & Compliance",
    shortLabel: "Security & Privacy",
    description: "Zero-password verification, technical safeguards, DPDP/GDPR/CCPA rights, and prohibited content.",
    relatedHref: "/security",
    relatedLabel: "Security Policy",
    items: [
      {
        id: "asks-social-password",
        q: "Does Degepe ever ask for my social media password?",
        a: "Never. We never request passwords for YouTube, Instagram, X, TikTok, or any third-party account.",
      },
      {
        id: "how-ownership-verified",
        q: "How does ownership verification work?",
        a: "Using safe public checks such as placing a temporary verification code in your bio or verifying your domain.",
      },
      {
        id: "stores-card-details",
        q: "Does Degepe store my card number or CVV?",
        a: "No. All card, UPI, and banking credentials are handled strictly by certified payment gateways — never on Degepe servers.",
      },
      {
        id: "technical-security",
        q: "What security controls protect accounts and webhooks?",
        a: "Password hashing (bcryptjs), HTTP-only secure cookies, RBAC, Zod validation, SSRF-safe URL checks, HMAC-SHA256 webhooks, and replay protection.",
      },
      {
        id: "privacy-laws",
        q: "Which privacy frameworks does Degepe follow?",
        a: "Degepe is structured for India's DPDP Act, EU/UK GDPR, and US CCPA/CPRA privacy and transparency rights.",
        link: { label: "Privacy Policy", href: "/privacy" },
      },
      {
        id: "data-export-delete",
        q: "How can I export or delete my personal data?",
        a: "Email support@degepe.com. Access, portability, and deletion requests are processed under applicable DPDP, GDPR, and CCPA timelines.",
      },
      {
        id: "prohibited-content",
        q: "What content is strictly banned on Degepe?",
        a: "Phishing, malware, scams, Ponzi/crypto fraud, unlicensed gambling, adult content, weapons, hate/harassment, impersonation, and IP infringement.",
        link: { label: "Acceptable Use", href: "/acceptable-use" },
      },
      {
        id: "restricted-countries",
        q: "Are any countries restricted from checkout?",
        a: "Yes. Regions under international sanctions, export restrictions, or gateway prohibitions are automatically disabled.",
      },
      {
        id: "listing-moderation",
        q: "Are listings reviewed before going live?",
        a: "Yes. Listings are screened against Acceptable Use rules; rejected submissions receive a clear written reason so you can edit and resubmit.",
      },
      {
        id: "report-security-bug",
        q: "How can security researchers report a vulnerability?",
        a: "Email support@degepe.com with subject 'Security Report' plus reproduction steps. Never access other users' data or run DoS tests.",
      },
      {
        id: "guaranteed-followers",
        q: "Do sponsored placements guarantee followers, clicks, or income?",
        a: "No. Sponsorships buy transparent leaderboard visibility — never guaranteed followers, views, sales, or earnings.",
      },
      {
        id: "legal-counsel-notice",
        q: "Are compliance pages considered legal advice?",
        a: "No. Policy templates guide platform compliance and transparency; always consult qualified counsel for specific legal or tax advice.",
      },
    ],
  },
  {
    id: "discovery-support",
    title: "Growth Tools, Ecosystem & Support",
    shortLabel: "Tools & Support",
    description: "AI Creator Assistant, Academy, Events, Community, Awards, Grievance Desk, and contact info.",
    relatedHref: "/contact",
    relatedLabel: "Contact Support",
    items: [
      {
        id: "ai-assistant-tools",
        q: "Which tools are inside the AI Creator Assistant?",
        a: "Six writing tools: Bio Generator, Social Caption, Hashtags, Content Ideas, Brand Pitch, and 30–60s Video Script Hook.",
        link: { label: "AI Assistant", href: "/ai-assistant" },
      },
      {
        id: "ai-assistant-local-mode",
        q: "Does the AI Assistant work without an external API key?",
        a: "Yes. When external LLM keys aren't configured, it runs a fast local structured draft generator — always review before posting.",
      },
      {
        id: "creator-academy",
        q: "What is Creator Academy?",
        a: "A free learning hub (/academy) featuring step-by-step lessons on growth, monetization, media kits, and brand pitching.",
        link: { label: "Academy", href: "/academy" },
      },
      {
        id: "events-community",
        q: "What are Events and Community on Degepe?",
        a: "Events (/events) lists workshops, webinars, and meetups; Community (/community) highlights creator stories and fan clubs.",
      },
      {
        id: "awards-hall-of-fame",
        q: "How do Awards and the Hall of Fame stay fair?",
        a: "Recognition is separated into Organic (votes/battles) and Sponsored categories so paid spend never alters community honors.",
        link: { label: "Hall of Fame", href: "/hall-of-fame" },
      },
      {
        id: "check-system-status",
        q: "Where can I check platform uptime and status?",
        a: "Visit /status anytime for live service availability notes.",
        link: { label: "System Status", href: "/status" },
      },
      {
        id: "report-impersonation",
        q: "How do I report impersonation, scams, or copyright abuse?",
        a: "Use /report-abuse for quick moderation review or email our Grievance Desk via /grievance.",
        link: { label: "Grievance Desk", href: "/grievance" },
      },
      {
        id: "contact-support-email",
        q: "What is the official Degepe support email?",
        a: `Reach our global support, billing, privacy, and grievance desk anytime at ${BRAND.supportEmail}.`,
      },
      {
        id: "how-to-check-rules",
        q: "Where can I read the full platform rules?",
        a: "Visit /rules for plain-English rules on sponsorships, leaderboards, moderation, and fair play.",
        link: { label: "Platform Rules", href: "/rules" },
      },
      {
        id: "ecosystem-modules",
        q: "Where can I see all connected Degepe modules in one place?",
        a: "Open /ecosystem to explore all 18 connected discovery, voting, battle, storefront, brand, agency, and growth modules.",
        link: { label: "Ecosystem Hub", href: "/ecosystem" },
      },
    ],
  },
];

export const ALL_FAQ_ITEMS: FaqItem[] = FAQ_SEGMENTS.flatMap((segment) => segment.items);

export const TOTAL_FAQ_COUNT = ALL_FAQ_ITEMS.length;
export const TOTAL_FAQ_SEGMENTS = FAQ_SEGMENTS.length;
