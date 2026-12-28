export interface CatalogCategory {
  name: string;
  slug: string;
  icon: string;
  description: string;
  group: string;
}

export const INITIAL_CATEGORIES: CatalogCategory[] = [
  { name: "YouTube", slug: "youtube", icon: "YouTube", description: "YouTube channels, vloggers, educators, and Shorts creators.", group: "Social & Video" },
  { name: "Instagram", slug: "instagram", icon: "Instagram", description: "Reels, creators, influencers, and visual pages on Instagram.", group: "Social Media" },
  { name: "Facebook", slug: "facebook", icon: "Facebook", description: "Facebook pages, public communities, and video creators.", group: "Social Media" },
  { name: "TikTok", slug: "tiktok", icon: "TikTok", description: "Short-form video creators and viral storytellers on TikTok.", group: "Social & Video" },
  { name: "X / Twitter", slug: "x-twitter", icon: "X", description: "Builders, commentators, journalists, and writers on X.", group: "Social Media" },
  { name: "WhatsApp Channels", slug: "whatsapp", icon: "WhatsApp", description: "Public WhatsApp Channels, updates, and broadcast creators.", group: "Messaging" },
  { name: "LinkedIn", slug: "linkedin", icon: "LinkedIn", description: "Founders, industry voices, and professional creators on LinkedIn.", group: "Professional" },
  { name: "Telegram", slug: "telegram", icon: "Telegram", description: "Public Telegram channels, groups, and community hubs.", group: "Messaging" },
  { name: "Snapchat", slug: "snapchat", icon: "Snapchat", description: "Snapchat Spotlight creators, lenses, and public stories.", group: "Social Media" },
  { name: "Reddit", slug: "reddit", icon: "Reddit", description: "Public subreddits, moderators, and community discussions.", group: "Communities" },
  { name: "Pinterest", slug: "pinterest", icon: "Pinterest", description: "Design boards, visual inspiration, and lifestyle creators.", group: "Social Media" },
  { name: "Discord", slug: "discord", icon: "Discord", description: "Public Discord servers, gaming hubs, and creator communities.", group: "Communities" },
  { name: "Threads", slug: "threads", icon: "Threads", description: "Conversations, micro-blogging, and creators on Threads.", group: "Social Media" },
  { name: "Twitch", slug: "twitch", icon: "Twitch", description: "Live gaming, IRL, music, and creative streamers on Twitch.", group: "Streaming" },
  { name: "Spotify", slug: "spotify", icon: "Spotify", description: "Artists, playlists, podcasters, and audio creators on Spotify.", group: "Audio & Music" },
  { name: "Kick", slug: "kick", icon: "Kick", description: "Live streamers and interactive creator channels on Kick.", group: "Streaming" },
  { name: "Bluesky", slug: "bluesky", icon: "Bluesky", description: "Independent feeds, builders, and writers on Bluesky.", group: "Social Media" },
  { name: "GitHub", slug: "github", icon: "GitHub", description: "Open-source creators, developers, and public repositories.", group: "Developer" },
  { name: "SoundCloud", slug: "soundcloud", icon: "SoundCloud", description: "Independent musicians, DJs, and remix creators.", group: "Audio & Music" },
  { name: "Vimeo", slug: "vimeo", icon: "Vimeo", description: "Filmmakers, studios, and high-quality video portfolios.", group: "Social & Video" },
  { name: "Rumble", slug: "rumble", icon: "Rumble", description: "Independent video channels and live commentators.", group: "Social & Video" },
  { name: "Substack", slug: "substack", icon: "Substack", description: "Independent newsletters, essays, and subscriber communities.", group: "Publishing" },
  { name: "Medium", slug: "medium", icon: "Medium", description: "Writers, publications, and tech/design bloggers on Medium.", group: "Publishing" },
  { name: "Quora", slug: "quora", icon: "Quora", description: "Public Spaces, Q&A writers, and topic educators.", group: "Communities" },
  { name: "Mastodon", slug: "mastodon", icon: "Mastodon", description: "Fediverse communities, creators, and independent instances.", group: "Social Media" },
  { name: "Tumblr", slug: "tumblr", icon: "Tumblr", description: "Art, fandoms, visual blogs, and micro-communities.", group: "Social Media" },
  { name: "Dribbble", slug: "dribbble", icon: "Dribbble", description: "UI/UX designers, illustrators, and shot showcases.", group: "Creative" },
  { name: "Behance", slug: "behance", icon: "Behance", description: "Creative portfolios, branding case studies, and visual artists.", group: "Creative" },
  { name: "Apple Podcasts", slug: "apple-podcasts", icon: "Apple Podcasts", description: "Shows, interview series, and audio storytelling.", group: "Audio & Music" },
  { name: "VK", slug: "vk", icon: "VK", description: "Public pages, groups, and creators on VK.", group: "Regional" },
  { name: "Weibo", slug: "weibo", icon: "Weibo", description: "Public micro-blogs and creator channels on Weibo.", group: "Regional" },
  { name: "Website", slug: "website", icon: "Globe", description: "Official websites, blogs, SaaS products, portfolios, and online stores with auto favicon/logo & domain ownership verification.", group: "Web & Domains" },
];

export const PLATFORM_GROUPS = [
  {
    group: "Top Global Social",
    items: [
      "YouTube",
      "Instagram",
      "Facebook",
      "TikTok",
      "X",
      "WhatsApp Channels",
      "LinkedIn",
      "Telegram",
      "Snapchat",
      "Reddit",
      "Pinterest",
      "Discord",
      "Threads",
      "Bluesky",
      "Mastodon",
      "Quora",
      "Tumblr",
      "VK",
      "Weibo",
    ],
  },
  { group: "Video & Streaming", items: ["YouTube Shorts", "Twitch", "Kick", "Vimeo", "Dailymotion", "Rumble"] },
  { group: "Music & Audio", items: ["Spotify", "Apple Music", "SoundCloud", "Bandcamp", "Deezer", "Audiomack", "Apple Podcasts"] },
  { group: "Professional", items: ["GitHub", "GitLab", "Behance", "Dribbble"] },
  { group: "Publishing", items: ["Medium", "Substack"] },
  { group: "Web & Domains", items: ["Website"] },
];

export const COMPETITION_META = [
  {
    type: "DAILY" as const,
    slug: "daily",
    title: "Daily Spotlight",
    shortTitle: "Daily",
    description: "Resets every day at 00:00 UTC. Maximum #1 hold per cycle is 1 day (24 hours).",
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
    type: "HALF_YEARLY" as const,
    slug: "half-yearly",
    title: "Half-Yearly Board",
    shortTitle: "Half-Yearly",
    description: "6-month (180-day) standard sponsored leaderboard ($1+ USD min). Auto-shifts to Free upon expiry.",
    accent: "from-amber-500 to-orange-600",
  },
  {
    type: "YEARLY" as const,
    slug: "yearly",
    title: "Yearly Hall",
    shortTitle: "Yearly",
    description: "12-month (365-day) sponsored leaderboard ($2+ USD min). No permanent #1 spot; auto-shifts to Free upon expiry.",
    accent: "from-slate-900 to-blue-700",
  },
];
