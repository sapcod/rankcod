export interface CatalogCategory {
  name: string;
  slug: string;
  icon: string;
  description: string;
  group: string;
}

export const INITIAL_CATEGORIES: CatalogCategory[] = [
  { name: "Social Media", slug: "social-media", icon: "Share2", description: "Cross-platform social creators, communities, and channels.", group: "Social" },
  { name: "Video & Streaming", slug: "video-streaming", icon: "Video", description: "Long-form video, live streams, and short-form video brands.", group: "Video" },
  { name: "Instagram Creators", slug: "instagram-creators", icon: "Camera", description: "Reels, photography, and lifestyle creators on Instagram.", group: "Social" },
  { name: "YouTube Creators", slug: "youtube-creators", icon: "PlaySquare", description: "YouTube channels, educators, vloggers, and Shorts creators.", group: "Video" },
  { name: "TikTok Creators", slug: "tiktok-creators", icon: "Clapperboard", description: "Short-form video creators and viral storytellers on TikTok.", group: "Video" },
  { name: "Facebook Communities", slug: "facebook-communities", icon: "Users", description: "Facebook pages, groups, and public community hubs.", group: "Social" },
  { name: "X / Twitter Creators", slug: "x-twitter-creators", icon: "AtSign", description: "Builders, commentators, and writers on X.", group: "Social" },
  { name: "LinkedIn Professionals", slug: "linkedin-professionals", icon: "Briefcase", description: "Founders, executives, B2B creators, and industry voices.", group: "Professional" },
  { name: "Music & Audio", slug: "music-audio", icon: "Music", description: "Independent artists, labels, producers, and audio brands.", group: "Audio" },
  { name: "Podcasts", slug: "podcasts", icon: "Mic", description: "Shows, interview series, and audio storytelling.", group: "Audio" },
  { name: "Bloggers & Writers", slug: "bloggers-writers", icon: "PenTool", description: "Newsletters, essayists, authors, and independent blogs.", group: "Publishing" },
  { name: "News & Publications", slug: "news-publications", icon: "Newspaper", description: "Online magazines, media outlets, and niche publications.", group: "Publishing" },
  { name: "Gaming & Esports", slug: "gaming-esports", icon: "Gamepad2", description: "Streamers, teams, esports portals, and gaming channels.", group: "Gaming" },
  { name: "Technology & Developers", slug: "technology-developers", icon: "Code2", description: "Open-source maintainers, dev tools, and engineering brands.", group: "Tech" },
  { name: "AI Tools & Creators", slug: "ai-tools-creators", icon: "Sparkles", description: "AI apps, research labs, prompt libraries, and AI educators.", group: "Tech" },
  { name: "Startups & SaaS", slug: "startups-saas", icon: "Rocket", description: "Early-stage startups, B2B SaaS, and indie software products.", group: "Business" },
  { name: "Business & Brands", slug: "business-brands", icon: "Building2", description: "Established companies, consumer brands, and enterprises.", group: "Business" },
  { name: "E-commerce", slug: "ecommerce", icon: "ShoppingBag", description: "Shopify stores, Etsy shops, D2C brands, and marketplaces.", group: "Business" },
  { name: "Education & Learning", slug: "education-learning", icon: "GraduationCap", description: "Courses, tutors, academic portals, and edtech platforms.", group: "Education" },
  { name: "Photography", slug: "photography", icon: "Aperture", description: "Photographers, studios, presets, and visual archives.", group: "Creative" },
  { name: "Art & Design", slug: "art-design", icon: "Palette", description: "Illustrators, UI/UX designers, 3D artists, and creative studios.", group: "Creative" },
  { name: "Personal Brands", slug: "personal-brands", icon: "UserCheck", description: "Independent consultants, speakers, and personal websites.", group: "People" },
  { name: "Public Figures", slug: "public-figures", icon: "Award", description: "Verified public personalities, authors, and commentators.", group: "People" },
  { name: "Fitness & Sports", slug: "fitness-sports", icon: "Dumbbell", description: "Coaches, athletes, gyms, and wellness creators.", group: "Lifestyle" },
  { name: "Travel & Tourism", slug: "travel-tourism", icon: "Plane", description: "Travel guides, photographers, hospitality, and tourism brands.", group: "Lifestyle" },
  { name: "Food & Lifestyle", slug: "food-lifestyle", icon: "UtensilsCrossed", description: "Chefs, food bloggers, recipes, and everyday lifestyle.", group: "Lifestyle" },
  { name: "Entertainment", slug: "entertainment", icon: "Film", description: "Comedy, pop culture, film reviewers, and media creators.", group: "Media" },
  { name: "Finance & Business Education", slug: "finance-business-education", icon: "TrendingUp", description: "Educational content on investing, budgeting, and business.", group: "Business" },
  { name: "Crypto & Web3", slug: "crypto-web3", icon: "Globe2", description: "Public blockchain projects, education, and Web3 tools.", group: "Tech" },
  { name: "Communities & Forums", slug: "communities-forums", icon: "MessageSquare", description: "Discord hubs, subreddits, forums, and peer communities.", group: "Social" },
  { name: "Mobile Applications", slug: "mobile-applications", icon: "Smartphone", description: "iOS and Android apps across productivity, utility, and fun.", group: "Tech" },
  { name: "Websites & Domains", slug: "websites-domains", icon: "Globe", description: "Directories, web tools, utilities, and original sites.", group: "Other" },
  { name: "Nonprofits & NGOs", slug: "nonprofits-ngos", icon: "HeartHandshake", description: "Charities, social impact organizations, and foundations.", group: "Impact" },
  { name: "Events & Conferences", slug: "events-conferences", icon: "CalendarDays", description: "Summits, hackathons, meetups, and virtual conferences.", group: "Business" },
  { name: "Marketing & Agencies", slug: "marketing-agencies", icon: "Megaphone", description: "Growth studios, PR firms, SEO and creative agencies.", group: "Business" },
  { name: "Other", slug: "other", icon: "Layers", description: "Original digital properties outside primary categories.", group: "Other" },
];

export const PLATFORM_GROUPS = [
  { group: "Social", items: ["Instagram", "Facebook", "X", "Threads", "LinkedIn", "TikTok", "Snapchat", "Pinterest", "Reddit", "Bluesky", "Mastodon", "Tumblr", "VK", "Weibo", "Quora"] },
  { group: "Video", items: ["YouTube", "YouTube Shorts", "Twitch", "Vimeo", "Dailymotion", "Kick", "Rumble"] },
  { group: "Music & Audio", items: ["Spotify", "Apple Music", "SoundCloud", "Bandcamp", "Deezer", "Audiomack", "Apple Podcasts"] },
  { group: "Professional", items: ["GitHub", "GitLab", "Behance", "Dribbble", "ResearchGate", "Academia.edu", "CodePen", "Xing", "Wellfound"] },
  { group: "Publishing", items: ["Medium", "Substack", "WordPress", "Blogger", "Ghost"] },
  { group: "Gaming", items: ["Steam", "Roblox", "Gaming Channels", "Esports Websites"] },
  { group: "Business", items: ["Shopify Stores", "Etsy Shops", "Amazon Brand Pages", "SaaS Products", "Startup Websites", "Company Websites"] },
];

export const COMPETITION_META = [
  {
    type: "DAILY" as const,
    slug: "daily",
    title: "Daily Spotlight",
    shortTitle: "Daily",
    description: "Resets every day at 00:00 UTC. Independent daily bidding balance.",
    accent: "from-blue-600 to-cyan-500",
  },
  {
    type: "WEEKLY" as const,
    slug: "weekly",
    title: "Weekly Arena",
    shortTitle: "Weekly",
    description: "Monday 00:00 UTC to Sunday 23:59:59 UTC. Independent weekly balance.",
    accent: "from-violet-600 to-indigo-500",
  },
  {
    type: "MONTHLY" as const,
    slug: "monthly",
    title: "Monthly Summit",
    shortTitle: "Monthly",
    description: "1st of the UTC month through the final second. Independent monthly balance.",
    accent: "from-emerald-600 to-teal-500",
  },
  {
    type: "ALL_TIME" as const,
    slug: "all-time",
    title: "All-Time Hall",
    shortTitle: "All-Time",
    description: "Permanent cumulative promotional leaderboard. Never resets.",
    accent: "from-slate-900 to-blue-700",
  },
];
