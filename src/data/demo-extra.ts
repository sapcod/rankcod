import type { DemoListing } from "@/data/demo-data";

const EXTRA_SEED: Array<[string, string, string, string, string, string, string, string]> = [
  // [displayName, platform, handle, category, categorySlug, country, title, initials]
  ["PulseMetrics", "SaaS Product", "pulsemetrics.io", "Startups & SaaS", "startups-saas", "US", "Privacy-first real-time SaaS revenue & churn analytics", "PM"],
  ["ByteSizedTech", "YouTube", "@bytesizedtech", "Technology & Developers", "technology-developers", "IN", "Fast 5-minute deep dives into AI systems & cloud infra", "BT"],
  ["LunaLoom Studio", "Instagram", "@lunaloom", "Art & Design", "art-design", "GB", "Minimalist brand identity kits & editorial typography", "LL"],
  ["DevOpsDaily", "X", "@devopsdaily", "Technology & Developers", "technology-developers", "DE", "Kubernetes tips, Terraform patterns & incident lessons", "DD"],
  ["ChefAarav", "YouTube", "@chefaarav", "Food & Lifestyle", "food-lifestyle", "IN", "Quick high-protein Indian recipes for busy creators", "CA"],
  ["AeroFit Club", "Instagram", "@aerofitclub", "Fitness & Sports", "fitness-sports", "AU", "Mobility flows, strength plans & daily runner tips", "AF"],
  ["VectorForge", "GitHub", "github.com/vectorforge", "AI Tools & Creators", "ai-tools-creators", "US", "Open-source local embedding search & RAG toolkit", "VF"],
  ["FounderMemo", "Substack", "foundermemo.substack.com", "Bloggers & Writers", "bloggers-writers", "SG", "Weekly essays on bootstrapped growth & product pricing", "FM"],
  ["PixelArena GG", "Twitch", "twitch.tv/pixelarena", "Gaming & Esports", "gaming-esports", "BR", "Live indie game showcases & weekend speedrun cups", "PA"],
  ["RoamJournal", "Instagram", "@roamjournal", "Travel & Tourism", "travel-tourism", "JP", "Slow travel guides, café maps & hidden city gems", "RJ"],
  ["BeatCraft FM", "Spotify", "beatcraftfm", "Music & Audio", "music-audio", "FR", "Lo-fi study mixes & weekly ambient synth releases", "BC"],
  ["PitchDeck Lab", "LinkedIn", "@pitchdecklab", "Business & Brands", "business-brands", "US", "Teardowns of winning seed & Series A startup decks", "PD"],
  ["LensCraft Co", "Instagram", "@lenscraftco", "Photography", "photography", "IT", "Street photography presets & lighting breakdowns", "LC"],
  ["SnapShop D2C", "Shopify Store", "snapshop.store", "E-commerce", "ecommerce", "IN", "Everyday carry pouches & minimalist travel gear", "SS"],
  ["CodeMentorPro", "YouTube", "@codementorpro", "Education & Learning", "education-learning", "IN", "Full-stack system design & interview prep tutorials", "CM"],
  ["PromptVault", "SaaS Product", "promptvault.app", "AI Tools & Creators", "ai-tools-creators", "US", "Curated team library for tested AI workflows & evals", "PV"],
  ["ChainPulse", "X", "@chainpulse", "Crypto & Web3", "crypto-web3", "CH", "Neutral protocol research & on-chain data summaries", "CP"],
  ["GreenLeaf Org", "Company Website", "greenleaf.org", "Nonprofits & NGOs", "nonprofits-ngos", "NL", "Community tree-planting & urban micro-forest projects", "GL"],
  ["BrandBoost HQ", "LinkedIn", "@brandboosthq", "Marketing & Agencies", "marketing-agencies", "GB", "Performance creative & B2B positioning studio", "BB"],
  ["IndieMaker Hub", "Reddit", "r/indiemakerhub", "Communities & Forums", "communities-forums", "US", "Daily builder feedback & launch retrospectives", "IM"],
  ["PocketNote App", "Mobile App", "pocketnote.app", "Mobile Applications", "mobile-applications", "CA", "Lightning-fast offline markdown notes for iOS & Android", "PN"],
  ["CineCut Reviews", "YouTube", "@cinecutreviews", "Entertainment", "entertainment", "US", "Spoiler-free film essays & cinematography studies", "CC"],
  ["TaxSmart Edu", "LinkedIn", "@taxsmartedu", "Finance & Business Education", "finance-business-education", "IN", "Plain-English GST, bookkeeping & startup finance guides", "TS"],
  ["DesignTokens IO", "GitHub", "github.com/designtokens", "Art & Design", "art-design", "SE", "Multi-theme CSS variable & Figma sync utilities", "DT"],
  ["SummitSync", "Startup Website", "summitsync.co", "Events & Conferences", "events-conferences", "US", "Simple scheduling & speaker hubs for tech conferences", "SU"],
  ["NewsBrief AI", "Medium", "medium.com/newsbrief", "News & Publications", "news-publications", "GB", "Concise morning tech & global business digests", "NB"],
  ["VoiceCast Studio", "Apple Podcasts", "voicecaststudio", "Podcasts", "podcasts", "US", "Conversations with indie founders & digital creators", "VC"],
  ["OrbitDomains", "SaaS Product", "orbitdomains.co", "Websites & Domains", "websites-domains", "US", "Short brandable domain finder & availability alerts", "OD"],
  ["SpeakEasy Labs", "YouTube", "@speakeasylabs", "Education & Learning", "education-learning", "ES", "Practical daily English & Spanish conversation drills", "SE"],
  ["EchoSound Co", "SoundCloud", "echosoundco", "Music & Audio", "music-audio", "NL", "Royalty-free creator sound effects & podcast intros", "ES"],
  ["MayaBuilds", "X", "@mayabuilds", "Personal Brands", "personal-brands", "US", "Building micro-SaaS products transparently from zero", "MB"],
  ["PeakCoach", "LinkedIn", "@peakcoach", "Personal Brands", "personal-brands", "AU", "Executive productivity & async team leadership notes", "PC"],
  ["FreshBake Daily", "Instagram", "@freshbakedaily", "Food & Lifestyle", "food-lifestyle", "FR", "Sourdough guides, pastry reels & weekend brunch ideas", "FB"],
  ["SteamIndie Hub", "Steam", "store.steampowered.com", "Gaming & Esports", "gaming-esports", "PL", "Curated co-op indie releases & developer Q&As", "SI"],
  ["FlowChartify", "SaaS Product", "flowchartify.com", "Startups & SaaS", "startups-saas", "DE", "Clean architecture diagrams straight from Markdown", "FC"],
  ["CivicSpark", "Public Community", "civicspark.org", "Nonprofits & NGOs", "nonprofits-ngos", "US", "Open civic tech projects helping local neighborhoods", "CS"],
  ["CraftMarket", "Etsy Shop", "craftmarket.etsy.com", "E-commerce", "ecommerce", "GB", "Handmade ceramic mugs & studio desk planters", "CM"],
  ["AlgoSprint", "YouTube", "@algosprint", "Technology & Developers", "technology-developers", "IN", "Visual animations of graphs, DP & distributed systems", "AS"],
  ["UrbanFrame", "Behance", "behance.net/urbanframe", "Photography", "photography", "JP", "Architectural minimalism & night neon studies", "UF"],
  ["SoloScale", "Substack", "soloscale.substack.com", "Marketing & Agencies", "marketing-agencies", "US", "One-person agency playbooks & client retention tips", "SC"],
];

const PALETTES = [
  "from-blue-600 to-indigo-600",
  "from-emerald-500 to-teal-600",
  "from-violet-600 to-fuchsia-500",
  "from-rose-500 to-orange-500",
  "from-cyan-500 to-blue-600",
  "from-amber-500 to-orange-600",
  "from-slate-700 to-slate-900",
  "from-teal-500 to-emerald-600",
];

export const EXTRA_DEMO_LISTINGS: DemoListing[] = EXTRA_SEED.map((row, idx) => {
  const num = idx + 11;
  const [displayName, platform, handle, category, categorySlug, countryCode, title, initials] = row;
  const slug = displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const allTimeDollars = Math.max(5, 220 - idx * 5);
  const monthlyDollars = Math.max(3, Math.round(allTimeDollars * 0.42));
  const weeklyDollars = Math.max(2, Math.round(allTimeDollars * 0.22));
  const dailyDollars = Math.max(1, Math.round(allTimeDollars * 0.1));

  return {
    id: `lst-${num}`,
    slug,
    ownerEmail: idx % 4 === 0 ? "creator@crestrank.com" : `creator${num}@example.com`,
    displayName,
    title,
    description: `${title}. Curated demo profile on ${platform}.`,
    platform,
    platformSlug: platform.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    handle,
    category,
    categorySlug,
    countryCode,
    publicUrl: `https://example.com/${slug}`,
    accentColor: PALETTES[idx % PALETTES.length],
    initials,
    isVerified: idx % 3 === 0,
    status: "ACTIVE",
    outboundClicks: 45 + (40 - idx) * 14,
    bids: {
      ALL_TIME: allTimeDollars * 100,
      MONTHLY: monthlyDollars * 100,
      WEEKLY: weeklyDollars * 100,
      DAILY: dailyDollars * 100,
    },
    firstPaidAt: new Date(Date.UTC(2026, 11, Math.max(1, 22 - (idx % 20)), 10, idx % 60)).toISOString(),
    createdAt: new Date(Date.UTC(2026, 11, Math.max(1, 20 - (idx % 18)), 8, idx % 60)).toISOString(),
  };
});

export const EXTRA_DEMO_VOTES: Record<string, number> = Object.fromEntries(
  EXTRA_DEMO_LISTINGS.map((l, idx) => [l.id, Math.max(12, 310 - idx * 7)])
);
