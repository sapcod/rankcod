import { PrismaClient, PlatformCategory, CompetitionType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const PLATFORMS: Array<{
  name: string;
  slug: string;
  officialDomain: string;
  platformCategory: PlatformCategory;
  supportedListingType: string;
}> = [
  // SOCIAL
  { name: "Instagram", slug: "instagram", officialDomain: "instagram.com", platformCategory: "SOCIAL", supportedListingType: "PROFILE" },
  { name: "Facebook", slug: "facebook", officialDomain: "facebook.com", platformCategory: "SOCIAL", supportedListingType: "PAGE" },
  { name: "X", slug: "x", officialDomain: "x.com", platformCategory: "SOCIAL", supportedListingType: "PROFILE" },
  { name: "Threads", slug: "threads", officialDomain: "threads.net", platformCategory: "SOCIAL", supportedListingType: "PROFILE" },
  { name: "LinkedIn", slug: "linkedin", officialDomain: "linkedin.com", platformCategory: "SOCIAL", supportedListingType: "PROFILE" },
  { name: "TikTok", slug: "tiktok", officialDomain: "tiktok.com", platformCategory: "SOCIAL", supportedListingType: "PROFILE" },
  { name: "Snapchat", slug: "snapchat", officialDomain: "snapchat.com", platformCategory: "SOCIAL", supportedListingType: "PROFILE" },
  { name: "Pinterest", slug: "pinterest", officialDomain: "pinterest.com", platformCategory: "SOCIAL", supportedListingType: "PROFILE" },
  { name: "Reddit", slug: "reddit", officialDomain: "reddit.com", platformCategory: "SOCIAL", supportedListingType: "COMMUNITY" },
  { name: "Bluesky", slug: "bluesky", officialDomain: "bsky.app", platformCategory: "SOCIAL", supportedListingType: "PROFILE" },
  { name: "Mastodon", slug: "mastodon", officialDomain: "mastodon.social", platformCategory: "SOCIAL", supportedListingType: "PROFILE" },
  { name: "Tumblr", slug: "tumblr", officialDomain: "tumblr.com", platformCategory: "SOCIAL", supportedListingType: "BLOG" },
  { name: "VK", slug: "vk", officialDomain: "vk.com", platformCategory: "SOCIAL", supportedListingType: "PROFILE" },
  { name: "Weibo", slug: "weibo", officialDomain: "weibo.com", platformCategory: "SOCIAL", supportedListingType: "PROFILE" },
  { name: "Quora", slug: "quora", officialDomain: "quora.com", platformCategory: "SOCIAL", supportedListingType: "PROFILE" },
  // VIDEO
  { name: "YouTube", slug: "youtube", officialDomain: "youtube.com", platformCategory: "VIDEO", supportedListingType: "CHANNEL" },
  { name: "YouTube Shorts", slug: "youtube-shorts", officialDomain: "youtube.com", platformCategory: "VIDEO", supportedListingType: "CHANNEL" },
  { name: "Twitch", slug: "twitch", officialDomain: "twitch.tv", platformCategory: "VIDEO", supportedListingType: "CHANNEL" },
  { name: "Vimeo", slug: "vimeo", officialDomain: "vimeo.com", platformCategory: "VIDEO", supportedListingType: "CHANNEL" },
  { name: "Dailymotion", slug: "dailymotion", officialDomain: "dailymotion.com", platformCategory: "VIDEO", supportedListingType: "CHANNEL" },
  { name: "Kick", slug: "kick", officialDomain: "kick.com", platformCategory: "VIDEO", supportedListingType: "CHANNEL" },
  { name: "Rumble", slug: "rumble", officialDomain: "rumble.com", platformCategory: "VIDEO", supportedListingType: "CHANNEL" },
  // MUSIC_AUDIO
  { name: "Spotify", slug: "spotify", officialDomain: "open.spotify.com", platformCategory: "MUSIC_AUDIO", supportedListingType: "ARTIST" },
  { name: "Apple Music", slug: "apple-music", officialDomain: "music.apple.com", platformCategory: "MUSIC_AUDIO", supportedListingType: "ARTIST" },
  { name: "SoundCloud", slug: "soundcloud", officialDomain: "soundcloud.com", platformCategory: "MUSIC_AUDIO", supportedListingType: "ARTIST" },
  { name: "Bandcamp", slug: "bandcamp", officialDomain: "bandcamp.com", platformCategory: "MUSIC_AUDIO", supportedListingType: "ARTIST" },
  { name: "Deezer", slug: "deezer", officialDomain: "deezer.com", platformCategory: "MUSIC_AUDIO", supportedListingType: "ARTIST" },
  { name: "Audiomack", slug: "audiomack", officialDomain: "audiomack.com", platformCategory: "MUSIC_AUDIO", supportedListingType: "ARTIST" },
  { name: "Apple Podcasts", slug: "apple-podcasts", officialDomain: "podcasts.apple.com", platformCategory: "MUSIC_AUDIO", supportedListingType: "PODCAST" },
  // PROFESSIONAL
  { name: "GitHub", slug: "github", officialDomain: "github.com", platformCategory: "PROFESSIONAL", supportedListingType: "PROFILE" },
  { name: "GitLab", slug: "gitlab", officialDomain: "gitlab.com", platformCategory: "PROFESSIONAL", supportedListingType: "PROFILE" },
  { name: "Behance", slug: "behance", officialDomain: "behance.net", platformCategory: "PROFESSIONAL", supportedListingType: "PORTFOLIO" },
  { name: "Dribbble", slug: "dribbble", officialDomain: "dribbble.com", platformCategory: "PROFESSIONAL", supportedListingType: "PORTFOLIO" },
  { name: "ResearchGate", slug: "researchgate", officialDomain: "researchgate.net", platformCategory: "PROFESSIONAL", supportedListingType: "PROFILE" },
  { name: "Academia.edu", slug: "academia-edu", officialDomain: "academia.edu", platformCategory: "PROFESSIONAL", supportedListingType: "PROFILE" },
  { name: "CodePen", slug: "codepen", officialDomain: "codepen.io", platformCategory: "PROFESSIONAL", supportedListingType: "PROFILE" },
  { name: "Xing", slug: "xing", officialDomain: "xing.com", platformCategory: "PROFESSIONAL", supportedListingType: "PROFILE" },
  { name: "Wellfound", slug: "wellfound", officialDomain: "wellfound.com", platformCategory: "PROFESSIONAL", supportedListingType: "COMPANY" },
  // PUBLISHING
  { name: "Medium", slug: "medium", officialDomain: "medium.com", platformCategory: "PUBLISHING", supportedListingType: "PUBLICATION" },
  { name: "Substack", slug: "substack", officialDomain: "substack.com", platformCategory: "PUBLISHING", supportedListingType: "NEWSLETTER" },
  { name: "WordPress", slug: "wordpress", officialDomain: "wordpress.com", platformCategory: "PUBLISHING", supportedListingType: "BLOG" },
  { name: "Blogger", slug: "blogger", officialDomain: "blogspot.com", platformCategory: "PUBLISHING", supportedListingType: "BLOG" },
  { name: "Ghost", slug: "ghost", officialDomain: "ghost.io", platformCategory: "PUBLISHING", supportedListingType: "PUBLICATION" },
  // GAMING
  { name: "Steam", slug: "steam", officialDomain: "store.steampowered.com", platformCategory: "GAMING", supportedListingType: "GAME" },
  { name: "Roblox", slug: "roblox", officialDomain: "roblox.com", platformCategory: "GAMING", supportedListingType: "COMMUNITY" },
  // BUSINESS
  { name: "Shopify Store", slug: "shopify", officialDomain: "myshopify.com", platformCategory: "BUSINESS", supportedListingType: "STORE" },
  { name: "Etsy Shop", slug: "etsy", officialDomain: "etsy.com", platformCategory: "BUSINESS", supportedListingType: "STORE" },
  { name: "Amazon Brand Page", slug: "amazon-brand", officialDomain: "amazon.com", platformCategory: "BUSINESS", supportedListingType: "STORE" },
  { name: "SaaS Product", slug: "saas-product", officialDomain: "", platformCategory: "BUSINESS", supportedListingType: "WEBSITE" },
  { name: "Startup Website", slug: "startup-website", officialDomain: "", platformCategory: "BUSINESS", supportedListingType: "WEBSITE" },
  { name: "Company Website", slug: "company-website", officialDomain: "", platformCategory: "BUSINESS", supportedListingType: "WEBSITE" },
  // OTHER
  { name: "Mobile App", slug: "mobile-app", officialDomain: "", platformCategory: "OTHER", supportedListingType: "APP" },
  { name: "Digital Portfolio", slug: "digital-portfolio", officialDomain: "", platformCategory: "OTHER", supportedListingType: "WEBSITE" },
  { name: "Personal Website", slug: "personal-website", officialDomain: "", platformCategory: "OTHER", supportedListingType: "WEBSITE" },
  { name: "Public Community", slug: "public-community", officialDomain: "", platformCategory: "OTHER", supportedListingType: "COMMUNITY" },
  { name: "Online Magazine", slug: "online-magazine", officialDomain: "", platformCategory: "OTHER", supportedListingType: "PUBLICATION" },
  { name: "Educational Resource", slug: "educational-resource", officialDomain: "", platformCategory: "OTHER", supportedListingType: "WEBSITE" },
];

const CATEGORIES: Array<{ name: string; slug: string; icon: string; description: string }> = [
  { name: "Social Media", slug: "social-media", icon: "Share2", description: "Cross-platform social creators, communities, and channels." },
  { name: "Video & Streaming", slug: "video-streaming", icon: "Video", description: "Long-form video, live streams, and short-form video brands." },
  { name: "Instagram Creators", slug: "instagram-creators", icon: "Camera", description: "Reels, photography, and lifestyle creators on Instagram." },
  { name: "YouTube Creators", slug: "youtube-creators", icon: "PlaySquare", description: "YouTube channels, educators, vloggers, and Shorts creators." },
  { name: "TikTok Creators", slug: "tiktok-creators", icon: "Clapperboard", description: "Short-form video creators and viral storytellers on TikTok." },
  { name: "Facebook Communities", slug: "facebook-communities", icon: "Users", description: "Facebook pages, groups, and public community hubs." },
  { name: "X / Twitter Creators", slug: "x-twitter-creators", icon: "AtSign", description: "Builders, commentators, and writers on X." },
  { name: "LinkedIn Professionals", slug: "linkedin-professionals", icon: "Briefcase", description: "Founders, executives, B2B creators, and industry voices." },
  { name: "Music & Audio", slug: "music-audio", icon: "Music", description: "Independent artists, labels, producers, and audio brands." },
  { name: "Podcasts", slug: "podcasts", icon: "Mic", description: "Shows, interview series, and audio storytelling." },
  { name: "Bloggers & Writers", slug: "bloggers-writers", icon: "PenTool", description: "Newsletters, essayists, authors, and independent blogs." },
  { name: "News & Publications", slug: "news-publications", icon: "Newspaper", description: "Online magazines, media outlets, and niche publications." },
  { name: "Gaming & Esports", slug: "gaming-esports", icon: "Gamepad2", description: "Streamers, teams, esports portals, and gaming channels." },
  { name: "Technology & Developers", slug: "technology-developers", icon: "Code2", description: "Open-source maintainers, dev tools, and engineering brands." },
  { name: "AI Tools & Creators", slug: "ai-tools-creators", icon: "Sparkles", description: "AI apps, research labs, prompt libraries, and AI educators." },
  { name: "Startups & SaaS", slug: "startups-saas", icon: "Rocket", description: "Early-stage startups, B2B SaaS, and indie software products." },
  { name: "Business & Brands", slug: "business-brands", icon: "Building2", description: "Established companies, consumer brands, and enterprises." },
  { name: "E-commerce", slug: "ecommerce", icon: "ShoppingBag", description: "Shopify stores, Etsy shops, D2C brands, and marketplaces." },
  { name: "Education & Learning", slug: "education-learning", icon: "GraduationCap", description: "Courses, tutors, academic portals, and edtech platforms." },
  { name: "Photography", slug: "photography", icon: "Aperture", description: "Photographers, studios, presets, and visual archives." },
  { name: "Art & Design", slug: "art-design", icon: "Palette", description: "Illustrators, UI/UX designers, 3D artists, and creative studios." },
  { name: "Personal Brands", slug: "personal-brands", icon: "UserCheck", description: "Independent consultants, speakers, and personal websites." },
  { name: "Public Figures", slug: "public-figures", icon: "Award", description: "Verified public personalities, authors, and commentators." },
  { name: "Fitness & Sports", slug: "fitness-sports", icon: "Dumbbell", description: "Coaches, athletes, gyms, and wellness creators." },
  { name: "Travel & Tourism", slug: "travel-tourism", icon: "Plane", description: "Travel guides, photographers, hospitality, and tourism brands." },
  { name: "Food & Lifestyle", slug: "food-lifestyle", icon: "UtensilsCrossed", description: "Chefs, food bloggers, recipes, and everyday lifestyle." },
  { name: "Entertainment", slug: "entertainment", icon: "Film", description: "Comedy, pop culture, film reviewers, and media creators." },
  { name: "Finance & Business Education", slug: "finance-business-education", icon: "TrendingUp", description: "Educational content on investing, budgeting, and business." },
  { name: "Crypto & Web3", slug: "crypto-web3", icon: "Globe2", description: "Public blockchain projects, education, and Web3 tools." },
  { name: "Communities & Forums", slug: "communities-forums", icon: "MessageSquare", description: "Discord hubs, subreddits, forums, and peer communities." },
  { name: "Mobile Applications", slug: "mobile-applications", icon: "Smartphone", description: "iOS and Android apps across productivity, utility, and fun." },
  { name: "Websites & Domains", slug: "websites-domains", icon: "Globe", description: "Directories, web tools, utilities, and original sites." },
  { name: "Nonprofits & NGOs", slug: "nonprofits-ngos", icon: "HeartHandshake", description: "Charities, social impact organizations, and foundations." },
  { name: "Events & Conferences", slug: "events-conferences", icon: "CalendarDays", description: "Summits, hackathons, meetups, and virtual conferences." },
  { name: "Marketing & Agencies", slug: "marketing-agencies", icon: "Megaphone", description: "Growth studios, PR firms, SEO and creative agencies." },
  { name: "Other", slug: "other", icon: "Layers", description: "Original digital properties outside primary categories." },
];

const COMPETITIONS: Array<{ type: CompetitionType; name: string; description: string }> = [
  {
    type: "DAILY",
    name: "Daily Spotlight",
    description: "Independent 24-hour competition resetting every day at 00:00 UTC.",
  },
  {
    type: "WEEKLY",
    name: "Weekly Arena",
    description: "Independent 7-day competition running Monday 00:00 UTC through Sunday 23:59:59 UTC.",
  },
  {
    type: "MONTHLY",
    name: "Monthly Summit",
    description: "Independent calendar-month competition resetting on the 1st of every month at 00:00 UTC.",
  },
  {
    type: "ALL_TIME",
    name: "All-Time Hall",
    description: "Permanent cumulative competition that never resets.",
  },
];

async function main() {
  // 1. Seed Roles & Permissions
  const permissions = [
    "listings:review",
    "listings:suspend",
    "platforms:manage",
    "categories:manage",
    "payments:refund",
    "users:manage",
    "audit:read",
    "settings:manage",
  ];
  for (const key of permissions) {
    await prisma.permission.upsert({
      where: { key },
      update: {},
      create: { key, description: `Permission for ${key}` },
    });
  }

  const roles = [
    { name: "USER", description: "Standard registered creator or brand" },
    { name: "MODERATOR", description: "Reviews and moderates listing submissions" },
    { name: "FINANCE", description: "Views financial ledger and processes refunds" },
    { name: "SUPER_ADMIN", description: "Full administrative access" },
  ];
  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role.name },
      update: { description: role.description },
      create: role,
    });
  }

  // 2. Seed Platforms
  for (let i = 0; i < PLATFORMS.length; i++) {
    const p = PLATFORMS[i];
    await prisma.platform.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        officialDomain: p.officialDomain,
        platformCategory: p.platformCategory,
        supportedListingType: p.supportedListingType,
        displayOrder: i + 1,
      },
      create: {
        name: p.name,
        slug: p.slug,
        officialDomain: p.officialDomain,
        platformCategory: p.platformCategory,
        supportedListingType: p.supportedListingType,
        displayOrder: i + 1,
      },
    });
  }

  // 3. Seed 36 Main Categories
  for (let i = 0; i < CATEGORIES.length; i++) {
    const c = CATEGORIES[i];
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: {
        name: c.name,
        icon: c.icon,
        description: c.description,
        displayOrder: i + 1,
      },
      create: {
        name: c.name,
        slug: c.slug,
        icon: c.icon,
        description: c.description,
        displayOrder: i + 1,
      },
    });
  }

  // 4. Seed 4 Independent Competitions + Initial Active Periods
  const now = new Date();
  const utcYear = now.getUTCFullYear();
  const utcMonth = now.getUTCMonth();
  const utcDate = now.getUTCDate();

  const dayStart = new Date(Date.UTC(utcYear, utcMonth, utcDate, 0, 0, 0, 0));
  const dayEnd = new Date(Date.UTC(utcYear, utcMonth, utcDate, 23, 59, 59, 999));
  const dayKey = dayStart.toISOString().slice(0, 10);

  const dayOfWeek = dayStart.getUTCDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const weekStart = new Date(dayStart);
  weekStart.setUTCDate(dayStart.getUTCDate() + diffToMonday);
  const weekEnd = new Date(weekStart);
  weekEnd.setUTCDate(weekStart.getUTCDate() + 6);
  weekEnd.setUTCHours(23, 59, 59, 999);
  const weekKey = `W-${weekStart.toISOString().slice(0, 10)}`;

  const monthStart = new Date(Date.UTC(utcYear, utcMonth, 1, 0, 0, 0, 0));
  const monthEnd = new Date(Date.UTC(utcYear, utcMonth + 1, 0, 23, 59, 59, 999));
  const monthKey = monthStart.toISOString().slice(0, 7);

  for (const comp of COMPETITIONS) {
    const created = await prisma.competition.upsert({
      where: { type: comp.type },
      update: { name: comp.name, description: comp.description },
      create: {
        type: comp.type,
        name: comp.name,
        description: comp.description,
        minInitialBidCents: 100,
        minIncrementCents: 100,
      },
    });

    const periodConfig =
      comp.type === "DAILY"
        ? { periodKey: dayKey, startsAt: dayStart, endsAt: dayEnd }
        : comp.type === "WEEKLY"
          ? { periodKey: weekKey, startsAt: weekStart, endsAt: weekEnd }
          : comp.type === "MONTHLY"
            ? { periodKey: monthKey, startsAt: monthStart, endsAt: monthEnd }
            : { periodKey: "all-time", startsAt: new Date(Date.UTC(2026, 0, 1, 0, 0, 0, 0)), endsAt: null };

    await prisma.competitionPeriod.upsert({
      where: {
        competitionId_periodKey: {
          competitionId: created.id,
          periodKey: periodConfig.periodKey,
        },
      },
      update: {},
      create: {
        competitionId: created.id,
        periodKey: periodConfig.periodKey,
        startsAt: periodConfig.startsAt,
        endsAt: periodConfig.endsAt,
        status: "ACTIVE",
      },
    });
  }

  // 5. Seed Currency Rates Snapshot
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const rates = [
    { quoteCurrency: "USD", rateDecimal: "1.0000" },
    { quoteCurrency: "INR", rateDecimal: "84.5000" },
    { quoteCurrency: "EUR", rateDecimal: "0.9200" },
    { quoteCurrency: "GBP", rateDecimal: "0.7900" },
    { quoteCurrency: "CAD", rateDecimal: "1.3900" },
    { quoteCurrency: "AUD", rateDecimal: "1.5200" },
  ];
  for (const r of rates) {
    await prisma.currencyRate.create({
      data: {
        baseCurrency: "USD",
        quoteCurrency: r.quoteCurrency,
        rateDecimal: r.rateDecimal,
        source: "seed-reference-rate",
        expiresAt,
      },
    });
  }

  // 6. Seed Default Payment Provider Account (Sandbox)
  await prisma.paymentProviderAccount.upsert({
    where: { providerCode: "sandbox" },
    update: {},
    create: {
      providerCode: "sandbox",
      displayName: "Degepe Social Marketplace Sandbox Provider (Replace for Production)",
      supportedCurrencies: ["USD", "INR", "EUR", "GBP", "CAD", "AUD"],
      merchantCountry: "IN",
      isEnabled: true,
      isSandbox: true,
    },
  });

  // 7. Seed Feature Flags
  const flags = [
    { key: "local_currency_checkout", isEnabled: true, description: "Show FX checkout quotes in supported local currencies." },
    { key: "public_activity_feed", isEnabled: true, description: "Show recent verified bidding activity." },
    { key: "email_otp_verification", isEnabled: true, description: "Require email OTP verification for new accounts." },
    { key: "admin_2fa_enforcement", isEnabled: false, description: "Enforce 2FA for admin sessions in production." },
  ];
  for (const f of flags) {
    await prisma.featureFlag.upsert({
      where: { key: f.key },
      update: { description: f.description },
      create: f,
    });
  }

  // 8. Seed Demo Admin User (Password should be rotated in production)
  const adminEmail = "admin@degepe.com";
  const adminPasswordHash = await bcrypt.hash("ChangeMeAdmin!2026", 12);
  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      passwordHash: adminPasswordHash,
      emailVerifiedAt: new Date(),
      profile: {
        create: {
          displayName: "Degepe Social Marketplace Admin",
          countryCode: "IN",
          preferredCurrency: "USD",
        },
      },
    },
  });
  const superAdminRole = await prisma.role.findUnique({ where: { name: "SUPER_ADMIN" } });
  if (superAdminRole) {
    await prisma.userRoleAssignment.upsert({
      where: {
        userId_roleId: {
          userId: adminUser.id,
          roleId: superAdminRole.id,
        },
      },
      update: {},
      create: {
        userId: adminUser.id,
        roleId: superAdminRole.id,
      },
    });
  }

  console.log(
    `Seed complete: ${PLATFORMS.length} platforms, ${CATEGORIES.length} categories, ${COMPETITIONS.length} competitions.`
  );
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
