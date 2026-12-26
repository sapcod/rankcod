import crypto from "crypto";

/**
 * Shared Destination Registry & Detection Engine
 * Single source of truth used by Home, /promote, /checkout, Edit, Import, and APIs.
 *
 * Rules enforced:
 * - Standards-based URL parsing only.
 * - Bare @handle requires an explicit platform selection (never guesses silently).
 * - Known platform hosts NEVER fall back to Website when a path is forbidden/invalid.
 * - Private invites, personal chat links, opaque groups, individual posts, jobs,
 *   offers, files, and payment links cannot become independent leaderboard entries.
 * - Shared hosts (e.g., substack.com, github.io, medium.com, vercel.app, shopify.com)
 *   preserve tenant subdomains/paths for ownership isolation.
 * - Federated identities (Mastodon, Bluesky) handled explicitly.
 * - Enabled platform counts are derived dynamically from ENABLED_DESTINATION_ADAPTERS.
 */

export type DestinationType =
  | "SOCIAL_PROFILE"
  | "PUBLIC_CHANNEL"
  | "FEDERATED_IDENTITY"
  | "WEBSITE";

export type VerificationMethod =
  | "OAUTH_MINIMAL"
  | "BIO_CHALLENGE"
  | "DNS_TXT"
  | "HTTPS_FILE"
  | "META_TAG"
  | "MANUAL_EVIDENCE";

export type ApiAvailability = "OFFICIAL_OAUTH" | "PUBLIC_READ" | "MANUAL_ONLY";
export type RegionalStatus = "GLOBAL" | "RESTRICTED_REGIONS";

export interface DestinationAdapter {
  id: string;
  name: string;
  slug: string;
  destinationType: DestinationType;
  categoryGroup: string;
  enabled: boolean;
  exactHosts: string[];
  /** Matches tenant subdomains like username.substack.com */
  allowTenantSubdomains?: boolean;
  /** Disallow bare homepage / generic paths */
  reservedPaths: string[];
  /** Disallow non-profile/post/invite/payment/chat paths on this host */
  forbiddenPathPatterns: RegExp[];
  /** Recognized valid public profile/channel path patterns (empty = Website rules) */
  validPathPatterns: RegExp[];
  /** Query parameters that actually identify a destination (e.g., FB profile.php?id=) */
  identityQueryParams?: string[];
  verificationMethods: VerificationMethod[];
  apiAvailability: ApiAvailability;
  regionalStatus: RegionalStatus;
  requiresInspectablePublicContent?: boolean;
  /** Build canonical URL from a bare @handle */
  handleToUrl?: (handle: string) => string;
  /** Extract normalized canonical identity string (used for duplicate locks across aliases) */
  extractCanonicalId?: (url: URL) => string | null;
}

const COMMON_TRACKING_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "utm_id",
  "ref",
  "ref_src",
  "ref_url",
  "fbclid",
  "gclid",
  "gclsrc",
  "dclid",
  "msclkid",
  "igshid",
  "igsh",
  "si",
  "feature",
  "s",
  "t",
  "share",
  "source",
  "mc_cid",
  "mc_eid",
  "yclid",
]);

const KNOWN_SHORTENERS = new Set([
  "bit.ly",
  "tinyurl.com",
  "t.co",
  "goo.gl",
  "rb.gy",
  "is.gd",
  "ow.ly",
  "buff.ly",
  "tiny.cc",
  "cutt.ly",
  "shorturl.at",
  "rebrand.ly",
  "grabify.link",
  "iplogger.org",
]);

const PAYMENT_LINK_HOSTS = new Set([
  "buy.stripe.com",
  "checkout.stripe.com",
  "paypal.me",
  "razorpay.me",
  "rzp.io",
  "cash.app",
  "venmo.com",
  "ko-fi.com",
  "gofundme.com",
]);

const SHARED_TENANT_SUFFIXES = [
  "github.io",
  "gitlab.io",
  "substack.com",
  "medium.com",
  "vercel.app",
  "netlify.app",
  "pages.dev",
  "web.app",
  "firebaseapp.com",
  "myshopify.com",
  "notion.site",
  "webflow.io",
  "wordpress.com",
  "blogspot.com",
  "wixsite.com",
  "carrd.co",
  "gumroad.com",
  "etsy.com",
  "bsky.app",
  "bsky.social",
];

const RESERVED_GENERIC_PATHS = [
  "",
  "/",
  "/home",
  "/explore",
  "/search",
  "/login",
  "/signin",
  "/signup",
  "/register",
  "/settings",
  "/account",
  "/privacy",
  "/terms",
  "/help",
  "/support",
  "/about",
  "/notifications",
  "/messages",
  "/inbox",
  "/feed",
  "/trending",
  "/discover",
  "/reels",
  "/shorts",
  "/watch",
  "/live",
];

export const DESTINATION_ADAPTERS: DestinationAdapter[] = [
  {
    id: "youtube",
    name: "YouTube",
    slug: "youtube",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Social & Video",
    enabled: true,
    exactHosts: ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/results", "/gaming", "/music", "/playlist", "/premium"],
    forbiddenPathPatterns: [/^\/watch/i, /^\/shorts\//i, /^\/embed\//i, /^\/live\//i, /^\/clip\//i, /^\/post\//i, /^\/playlist/i, /^\/feed/i],
    validPathPatterns: [
      /^\/@[A-Za-z0-9._-]{2,60}$/,
      /^\/channel\/UC[A-Za-z0-9_-]{20,28}$/,
      /^\/c\/[A-Za-z0-9._-]{2,60}$/,
      /^\/user\/[A-Za-z0-9._-]{2,60}$/,
    ],
    verificationMethods: ["OAUTH_MINIMAL", "BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "OFFICIAL_OAUTH",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://www.youtube.com/@${h.replace(/^@/, "")}`,
    extractCanonicalId: (url) => {
      if (url.hostname.toLowerCase() === "youtu.be") return null;
      const p = url.pathname.replace(/\/+$/, "");
      if (/^\/channel\/(UC[A-Za-z0-9_-]+)/.test(p)) return `yt:channel:${RegExp.$1}`;
      if (/^\/@([A-Za-z0-9._-]+)/i.test(p)) return `yt:handle:${RegExp.$1.toLowerCase()}`;
      if (/^\/(?:c|user)\/([A-Za-z0-9._-]+)/i.test(p)) return `yt:alias:${RegExp.$1.toLowerCase()}`;
      return null;
    },
  },
  {
    id: "instagram",
    name: "Instagram",
    slug: "instagram",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Social Media",
    enabled: true,
    exactHosts: ["instagram.com", "www.instagram.com", "m.instagram.com", "instagr.am"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/direct", "/accounts", "/stories", "/p", "/reel", "/tv", "/tags"],
    forbiddenPathPatterns: [/^\/p\//i, /^\/reel\//i, /^\/reels\//i, /^\/tv\//i, /^\/stories\//i, /^\/direct\//i, /^\/accounts\//i, /^\/explore\//i],
    validPathPatterns: [/^\/[A-Za-z0-9._]{2,30}$/],
    verificationMethods: ["OAUTH_MINIMAL", "BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "OFFICIAL_OAUTH",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://www.instagram.com/${h.replace(/^@/, "")}`,
    extractCanonicalId: (url) => {
      const m = url.pathname.replace(/\/+$/, "").match(/^\/([A-Za-z0-9._]{2,30})$/);
      return m ? `ig:${m[1].toLowerCase()}` : null;
    },
  },
  {
    id: "facebook",
    name: "Facebook Pages",
    slug: "facebook",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Social Media",
    enabled: true,
    exactHosts: ["facebook.com", "www.facebook.com", "m.facebook.com", "fb.com", "fb.me"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/marketplace", "/events", "/watch", "/gaming", "/bookmarks", "/friends"],
    forbiddenPathPatterns: [/^\/groups\//i, /^\/messages\//i, /^\/marketplace/i, /^\/events\//i, /^\/photo/i, /^\/videos\//i, /^\/posts\//i, /^\/share\//i, /^\/sharer/i],
    validPathPatterns: [/^\/profile\.php$/i, /^\/pages\/[A-Za-z0-9._-]+\/\d+$/i, /^\/[A-Za-z0-9.]{3,60}$/],
    identityQueryParams: ["id"],
    verificationMethods: ["OAUTH_MINIMAL", "BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "OFFICIAL_OAUTH",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://www.facebook.com/${h.replace(/^@/, "")}`,
    extractCanonicalId: (url) => {
      if (/^\/profile\.php$/i.test(url.pathname)) {
        const id = url.searchParams.get("id");
        return id && /^\d+$/.test(id) ? `fb:id:${id}` : null;
      }
      const p = url.pathname.replace(/\/+$/, "");
      if (/^\/pages\/[^/]+\/(\d+)$/i.test(p)) return `fb:id:${RegExp.$1}`;
      const m = p.match(/^\/([A-Za-z0-9.]{3,60})$/);
      return m ? `fb:page:${m[1].toLowerCase()}` : null;
    },
  },
  {
    id: "tiktok",
    name: "TikTok",
    slug: "tiktok",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Social & Video",
    enabled: true,
    exactHosts: ["tiktok.com", "www.tiktok.com", "m.tiktok.com", "vm.tiktok.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/foryou", "/following", "/upload", "/shop"],
    forbiddenPathPatterns: [/^\/@[^/]+\/video\//i, /^\/t\//i, /^\/tag\//i, /^\/music\//i, /^\/discover\//i],
    validPathPatterns: [/^\/@[A-Za-z0-9._]{2,32}$/],
    verificationMethods: ["OAUTH_MINIMAL", "BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "OFFICIAL_OAUTH",
    regionalStatus: "RESTRICTED_REGIONS",
    handleToUrl: (h) => `https://www.tiktok.com/@${h.replace(/^@/, "")}`,
    extractCanonicalId: (url) => {
      if (url.hostname.toLowerCase() === "vm.tiktok.com") return null;
      const m = url.pathname.replace(/\/+$/, "").match(/^\/@([A-Za-z0-9._]{2,32})$/);
      return m ? `tt:${m[1].toLowerCase()}` : null;
    },
  },
  {
    id: "x",
    name: "X",
    slug: "x-twitter",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Social Media",
    enabled: true,
    exactHosts: ["x.com", "www.x.com", "mobile.x.com", "twitter.com", "www.twitter.com", "mobile.twitter.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/i", "/intent", "/compose", "/hashtag"],
    forbiddenPathPatterns: [/\/status\//i, /^\/i\//i, /^\/intent\//i, /^\/compose\//i, /^\/hashtag\//i, /^\/search/i, /^\/messages/i],
    validPathPatterns: [/^\/[A-Za-z0-9_]{1,15}$/],
    verificationMethods: ["OAUTH_MINIMAL", "BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "OFFICIAL_OAUTH",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://x.com/${h.replace(/^@/, "")}`,
    extractCanonicalId: (url) => {
      const m = url.pathname.replace(/\/+$/, "").match(/^\/([A-Za-z0-9_]{1,15})$/);
      return m ? `x:${m[1].toLowerCase()}` : null;
    },
  },
  {
    id: "linkedin",
    name: "LinkedIn",
    slug: "linkedin",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Professional",
    enabled: true,
    exactHosts: ["linkedin.com", "www.linkedin.com", "m.linkedin.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/jobs", "/messaging", "/mynetwork", "/posts", "/pulse"],
    forbiddenPathPatterns: [/^\/posts\//i, /^\/feed\//i, /^\/jobs\//i, /^\/messaging\//i, /^\/groups\//i, /^\/events\//i, /^\/pulse\//i],
    validPathPatterns: [
      /^\/in\/[A-Za-z0-9%-]{2,100}$/,
      /^\/company\/[A-Za-z0-9._-]{2,100}$/,
      /^\/school\/[A-Za-z0-9._-]{2,100}$/,
    ],
    verificationMethods: ["OAUTH_MINIMAL", "BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "OFFICIAL_OAUTH",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://www.linkedin.com/in/${h.replace(/^@/, "")}`,
    extractCanonicalId: (url) => {
      const m = url.pathname.replace(/\/+$/, "").match(/^\/(in|company|school)\/([A-Za-z0-9._%-]+)$/i);
      return m ? `li:${m[1].toLowerCase()}:${m[2].toLowerCase()}` : null;
    },
  },
  {
    id: "threads",
    name: "Threads",
    slug: "threads",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Social Media",
    enabled: true,
    exactHosts: ["threads.net", "www.threads.net", "threads.com", "www.threads.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/activity"],
    forbiddenPathPatterns: [/\/post\//i, /^\/t\//i],
    validPathPatterns: [/^\/@[A-Za-z0-9._]{2,30}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "PUBLIC_READ",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://www.threads.net/@${h.replace(/^@/, "")}`,
    extractCanonicalId: (url) => {
      const m = url.pathname.replace(/\/+$/, "").match(/^\/@([A-Za-z0-9._]{2,30})$/);
      return m ? `threads:${m[1].toLowerCase()}` : null;
    },
  },
  {
    id: "twitch",
    name: "Twitch",
    slug: "twitch",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Streaming",
    enabled: true,
    exactHosts: ["twitch.tv", "www.twitch.tv", "m.twitch.tv"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/directory", "/downloads", "/jobs", "/p", "/turbo", "/videos"],
    forbiddenPathPatterns: [/^\/videos\//i, /\/clip\//i, /^\/directory\//i, /^\/p\//i],
    validPathPatterns: [/^\/[A-Za-z0-9_]{3,25}$/],
    verificationMethods: ["OAUTH_MINIMAL", "BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "OFFICIAL_OAUTH",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://www.twitch.tv/${h.replace(/^@/, "")}`,
    extractCanonicalId: (url) => {
      const m = url.pathname.replace(/\/+$/, "").match(/^\/([A-Za-z0-9_]{3,25})$/);
      return m ? `twitch:${m[1].toLowerCase()}` : null;
    },
  },
  {
    id: "github",
    name: "GitHub",
    slug: "github",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Developer",
    enabled: true,
    exactHosts: ["github.com", "www.github.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/features", "/marketplace", "/pricing", "/orgs", "/topics", "/sponsors", "/enterprise"],
    forbiddenPathPatterns: [/\/blob\//i, /\/issues\//i, /\/pull\//i, /\/releases\//i, /\/actions\//i, /\/commits\//i, /\/archive\//i],
    validPathPatterns: [/^\/[A-Za-z0-9-]{1,39}$/, /^\/[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/],
    verificationMethods: ["OAUTH_MINIMAL", "BIO_CHALLENGE", "HTTPS_FILE"],
    apiAvailability: "OFFICIAL_OAUTH",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://github.com/${h.replace(/^@/, "")}`,
    extractCanonicalId: (url) => {
      const p = url.pathname.replace(/\/+$/, "").toLowerCase();
      return p && p !== "/" ? `gh:${p.slice(1)}` : null;
    },
  },
  {
    id: "spotify",
    name: "Spotify",
    slug: "spotify",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Audio & Music",
    enabled: true,
    exactHosts: ["open.spotify.com", "spotify.com", "www.spotify.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/genre", "/search", "/browse"],
    forbiddenPathPatterns: [/^\/track\//i, /^\/episode\//i, /^\/intl-/i, /^\/user\/.+\/playlist/i],
    validPathPatterns: [/^\/artist\/[A-Za-z0-9]{15,30}$/, /^\/show\/[A-Za-z0-9]{15,30}$/, /^\/user\/[A-Za-z0-9._-]{2,64}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "PUBLIC_READ",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://open.spotify.com/artist/${h.replace(/^@/, "")}`,
    extractCanonicalId: (url) => {
      const m = url.pathname.replace(/\/+$/, "").match(/^\/(artist|show|user)\/([A-Za-z0-9._-]+)$/);
      return m ? `spotify:${m[1]}:${m[2]}` : null;
    },
  },
  {
    id: "telegram",
    name: "Telegram",
    slug: "telegram",
    destinationType: "PUBLIC_CHANNEL",
    categoryGroup: "Messaging",
    enabled: true,
    exactHosts: ["t.me", "telegram.me", "www.t.me"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/s", "/proxy", "/socks", "/share", "/addstickers"],
    // Reject private invites (+hash, joinchat), direct message bots/posts
    forbiddenPathPatterns: [/^\/\+/i, /^\/joinchat\//i, /^\/proxy/i, /^\/socks/i, /^\/share/i, /^\/[^/]+\/\d+$/i, /^\/addstickers\//i],
    validPathPatterns: [/^\/s\/[A-Za-z][A-Za-z0-9_]{4,31}$/, /^\/[A-Za-z][A-Za-z0-9_]{4,31}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "PUBLIC_READ",
    regionalStatus: "RESTRICTED_REGIONS",
    requiresInspectablePublicContent: true,
    handleToUrl: (h) => `https://t.me/${h.replace(/^@/, "")}`,
    extractCanonicalId: (url) => {
      const p = url.pathname.replace(/\/+$/, "").replace(/^\/s\//i, "/");
      const m = p.match(/^\/([A-Za-z][A-Za-z0-9_]{4,31})$/);
      return m ? `tg:${m[1].toLowerCase()}` : null;
    },
  },
  {
    id: "whatsapp",
    name: "WhatsApp Channels",
    slug: "whatsapp",
    destinationType: "PUBLIC_CHANNEL",
    categoryGroup: "Messaging",
    enabled: true,
    exactHosts: ["whatsapp.com", "www.whatsapp.com", "chat.whatsapp.com", "wa.me"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/download", "/business", "/features"],
    // Reject personal chat links (wa.me), private group invites (chat.whatsapp.com), direct messages
    forbiddenPathPatterns: [/^\/[0-9+]+$/i, /^\/send/i, /^\/message\//i],
    validPathPatterns: [/^\/channel\/[A-Za-z0-9_-]{12,64}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "MANUAL_ONLY",
    regionalStatus: "GLOBAL",
    requiresInspectablePublicContent: true,
    extractCanonicalId: (url) => {
      if (url.hostname.toLowerCase() === "chat.whatsapp.com" || url.hostname.toLowerCase() === "wa.me") return null;
      const m = url.pathname.replace(/\/+$/, "").match(/^\/channel\/([A-Za-z0-9_-]{12,64})$/);
      return m ? `wa:channel:${m[1]}` : null;
    },
  },
  {
    id: "reddit",
    name: "Reddit",
    slug: "reddit",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Communities",
    enabled: true,
    exactHosts: ["reddit.com", "www.reddit.com", "old.reddit.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/r", "/u", "/user", "/submit"],
    forbiddenPathPatterns: [/\/comments\//i, /\/s\//i],
    validPathPatterns: [/^\/r\/[A-Za-z0-9_]{3,24}$/, /^\/(?:u|user)\/[A-Za-z0-9_-]{3,24}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "PUBLIC_READ",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => {
      const clean = h.replace(/^@/, "");
      return /^r\//i.test(clean) ? `https://www.reddit.com/${clean}` : `https://www.reddit.com/user/${clean.replace(/^u\//i, "")}`;
    },
    extractCanonicalId: (url) => {
      const p = url.pathname.replace(/\/+$/, "").toLowerCase();
      if (/^\/r\/([a-z0-9_]+)$/.test(p)) return `reddit:r:${RegExp.$1}`;
      if (/^\/(?:u|user)\/([a-z0-9_-]+)$/.test(p)) return `reddit:u:${RegExp.$1}`;
      return null;
    },
  },
  {
    id: "pinterest",
    name: "Pinterest",
    slug: "pinterest",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Social Media",
    enabled: true,
    exactHosts: ["pinterest.com", "www.pinterest.com", "in.pinterest.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/pin", "/ideas"],
    forbiddenPathPatterns: [/^\/pin\//i, /^\/ideas\//i],
    validPathPatterns: [/^\/[A-Za-z0-9_]{3,35}$/],
    verificationMethods: ["BIO_CHALLENGE", "META_TAG", "MANUAL_EVIDENCE"],
    apiAvailability: "MANUAL_ONLY",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://www.pinterest.com/${h.replace(/^@/, "")}`,
  },
  {
    id: "snapchat",
    name: "Snapchat",
    slug: "snapchat",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Social Media",
    enabled: true,
    exactHosts: ["snapchat.com", "www.snapchat.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/spotlight", "/lens"],
    forbiddenPathPatterns: [/^\/p\//i, /^\/spotlight\//i],
    validPathPatterns: [/^\/add\/[A-Za-z0-9._-]{3,30}$/, /^\/@[A-Za-z0-9._-]{3,30}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "MANUAL_ONLY",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://www.snapchat.com/add/${h.replace(/^@/, "")}`,
  },
  {
    id: "discord",
    name: "Discord",
    slug: "discord",
    destinationType: "PUBLIC_CHANNEL",
    categoryGroup: "Communities",
    enabled: true,
    exactHosts: ["discord.com", "www.discord.com", "discord.gg"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/app", "/channels", "/nitro", "/safety"],
    // Private opaque invite codes & direct channels cannot be auto-approved without verifiable public community discovery
    forbiddenPathPatterns: [/^\/channels\//i, /^\/users\//i, /^\/oauth2\//i],
    validPathPatterns: [/^\/servers\/[A-Za-z0-9-]{4,80}$/, /^\/invite\/[A-Za-z0-9-]{2,32}$/],
    verificationMethods: ["MANUAL_EVIDENCE"],
    apiAvailability: "MANUAL_ONLY",
    regionalStatus: "GLOBAL",
    requiresInspectablePublicContent: true,
  },
  {
    id: "kick",
    name: "Kick",
    slug: "kick",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Streaming",
    enabled: true,
    exactHosts: ["kick.com", "www.kick.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/categories", "/browse"],
    forbiddenPathPatterns: [/^\/video\//i, /\/clips\//i],
    validPathPatterns: [/^\/[A-Za-z0-9_-]{3,30}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "MANUAL_ONLY",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://kick.com/${h.replace(/^@/, "")}`,
  },
  {
    id: "bluesky",
    name: "Bluesky",
    slug: "bluesky",
    destinationType: "FEDERATED_IDENTITY",
    categoryGroup: "Social Media",
    enabled: true,
    exactHosts: ["bsky.app", "www.bsky.app"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/profile"],
    forbiddenPathPatterns: [/\/post\//i, /\/lists\//i],
    validPathPatterns: [/^\/profile\/[A-Za-z0-9.:-]{3,120}$/],
    verificationMethods: ["DNS_TXT", "BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "PUBLIC_READ",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://bsky.app/profile/${h.replace(/^@/, "")}`,
    extractCanonicalId: (url) => {
      const m = url.pathname.replace(/\/+$/, "").match(/^\/profile\/([A-Za-z0-9.:-]+)$/i);
      return m ? `bsky:${m[1].toLowerCase()}` : null;
    },
  },
  {
    id: "mastodon",
    name: "Mastodon",
    slug: "mastodon",
    destinationType: "FEDERATED_IDENTITY",
    categoryGroup: "Social Media",
    enabled: true,
    exactHosts: ["mastodon.social", "mastodon.online", "mstdn.social", "fosstodon.org", "hachyderm.io", "infosec.exchange"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/explore", "/public"],
    forbiddenPathPatterns: [/\/@[A-Za-z0-9_]+\/\d+$/i],
    validPathPatterns: [/^\/@[A-Za-z0-9._-]{2,40}$/],
    verificationMethods: ["BIO_CHALLENGE", "META_TAG", "MANUAL_EVIDENCE"],
    apiAvailability: "PUBLIC_READ",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => {
      const cleaned = h.replace(/^@/, "");
      if (cleaned.includes("@")) {
        const [user, host] = cleaned.split("@");
        return `https://${host}/@${user}`;
      }
      return `https://mastodon.social/@${cleaned}`;
    },
    extractCanonicalId: (url) => {
      const m = url.pathname.replace(/\/+$/, "").match(/^\/@([A-Za-z0-9._-]+)$/i);
      return m ? `fedi:${url.hostname.toLowerCase()}:@${m[1].toLowerCase()}` : null;
    },
  },
  {
    id: "substack",
    name: "Substack",
    slug: "substack",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Publishing",
    enabled: true,
    exactHosts: ["substack.com", "www.substack.com"],
    allowTenantSubdomains: true,
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/publish", "/leaderboard", "/reader"],
    forbiddenPathPatterns: [/^\/p\//i, /^\/note\//i],
    validPathPatterns: [/^\/@[A-Za-z0-9._-]{2,50}$/, /^\/$/],
    verificationMethods: ["DNS_TXT", "META_TAG", "BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "PUBLIC_READ",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://substack.com/@${h.replace(/^@/, "")}`,
  },
  {
    id: "medium",
    name: "Medium",
    slug: "medium",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Publishing",
    enabled: true,
    exactHosts: ["medium.com", "www.medium.com"],
    allowTenantSubdomains: true,
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/m", "/plans", "/membership", "/tag"],
    forbiddenPathPatterns: [/^\/@[^/]+\/.+-[a-f0-9]{8,}$/i, /^\/tag\//i],
    validPathPatterns: [/^\/@[A-Za-z0-9._-]{2,50}$/, /^\/[A-Za-z0-9._-]{2,60}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "PUBLIC_READ",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://medium.com/@${h.replace(/^@/, "")}`,
  },
  {
    id: "soundcloud",
    name: "SoundCloud",
    slug: "soundcloud",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Audio & Music",
    enabled: true,
    exactHosts: ["soundcloud.com", "www.soundcloud.com", "m.soundcloud.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/discover", "/stream", "/upload", "/charts"],
    forbiddenPathPatterns: [/^\/[^/]+\/sets\//i],
    validPathPatterns: [/^\/[A-Za-z0-9_-]{3,50}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "PUBLIC_READ",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://soundcloud.com/${h.replace(/^@/, "")}`,
  },
  {
    id: "vimeo",
    name: "Vimeo",
    slug: "vimeo",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Social & Video",
    enabled: true,
    exactHosts: ["vimeo.com", "www.vimeo.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/watch", "/channels", "/ondemand"],
    forbiddenPathPatterns: [/^\/\d+$/],
    validPathPatterns: [/^\/[A-Za-z0-9_-]{3,50}$/, /^\/channels\/[A-Za-z0-9_-]{3,50}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "PUBLIC_READ",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://vimeo.com/${h.replace(/^@/, "")}`,
  },
  {
    id: "rumble",
    name: "Rumble",
    slug: "rumble",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Social & Video",
    enabled: true,
    exactHosts: ["rumble.com", "www.rumble.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/editor-picks"],
    forbiddenPathPatterns: [/^\/v[a-z0-9]+-/i],
    validPathPatterns: [/^\/c\/[A-Za-z0-9_-]{2,50}$/, /^\/user\/[A-Za-z0-9_-]{2,50}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "MANUAL_ONLY",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://rumble.com/c/${h.replace(/^@/, "")}`,
  },
  {
    id: "quora",
    name: "Quora",
    slug: "quora",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Communities",
    enabled: true,
    exactHosts: ["quora.com", "www.quora.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/answer", "/spaces"],
    forbiddenPathPatterns: [/\/answer\//i],
    validPathPatterns: [/^\/profile\/[A-Za-z0-9._-]{2,80}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "MANUAL_ONLY",
    regionalStatus: "GLOBAL",
  },
  {
    id: "tumblr",
    name: "Tumblr",
    slug: "tumblr",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Social Media",
    enabled: true,
    exactHosts: ["tumblr.com", "www.tumblr.com"],
    allowTenantSubdomains: true,
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/dashboard", "/tagged"],
    forbiddenPathPatterns: [/\/post\//i, /^\/tagged\//i],
    validPathPatterns: [/^\/[A-Za-z0-9-]{2,50}$/, /^\/$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "MANUAL_ONLY",
    regionalStatus: "GLOBAL",
  },
  {
    id: "dribbble",
    name: "Dribbble",
    slug: "dribbble",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Creative",
    enabled: true,
    exactHosts: ["dribbble.com", "www.dribbble.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/shots", "/designers", "/jobs"],
    forbiddenPathPatterns: [/^\/shots\//i, /^\/jobs\//i],
    validPathPatterns: [/^\/[A-Za-z0-9_-]{2,40}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "MANUAL_ONLY",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://dribbble.com/${h.replace(/^@/, "")}`,
  },
  {
    id: "behance",
    name: "Behance",
    slug: "behance",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Creative",
    enabled: true,
    exactHosts: ["behance.net", "www.behance.net"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/galleries", "/joblist"],
    forbiddenPathPatterns: [/^\/gallery\//i, /^\/joblist/i],
    validPathPatterns: [/^\/[A-Za-z0-9_-]{2,40}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "MANUAL_ONLY",
    regionalStatus: "GLOBAL",
    handleToUrl: (h) => `https://www.behance.net/${h.replace(/^@/, "")}`,
  },
  {
    id: "apple-podcasts",
    name: "Apple Podcasts",
    slug: "apple-podcasts",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Audio & Music",
    enabled: true,
    exactHosts: ["podcasts.apple.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS],
    forbiddenPathPatterns: [/\?i=\d+/i],
    validPathPatterns: [/^\/[a-z]{2}\/podcast\/[A-Za-z0-9-]+\/id\d+$/i, /^\/podcast\/[A-Za-z0-9-]+\/id\d+$/i],
    verificationMethods: ["MANUAL_EVIDENCE"],
    apiAvailability: "MANUAL_ONLY",
    regionalStatus: "GLOBAL",
  },
  {
    id: "vk",
    name: "VK",
    slug: "vk",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Regional",
    enabled: true,
    exactHosts: ["vk.com", "www.vk.com", "m.vk.com"],
    reservedPaths: [...RESERVED_GENERIC_PATHS, "/feed", "/im", "/video", "/audio"],
    forbiddenPathPatterns: [/^\/wall/i, /^\/video/i, /^\/photo/i, /^\/im/i],
    validPathPatterns: [/^\/[A-Za-z0-9._]{3,40}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "MANUAL_ONLY",
    regionalStatus: "RESTRICTED_REGIONS",
  },
  {
    id: "weibo",
    name: "Weibo",
    slug: "weibo",
    destinationType: "SOCIAL_PROFILE",
    categoryGroup: "Regional",
    enabled: true,
    exactHosts: ["weibo.com", "www.weibo.com", "m.weibo.cn"],
    reservedPaths: [...RESERVED_GENERIC_PATHS],
    forbiddenPathPatterns: [/\/\d+\/[A-Za-z0-9]+$/],
    validPathPatterns: [/^\/u\/\d{5,15}$/, /^\/[A-Za-z0-9._]{2,40}$/],
    verificationMethods: ["BIO_CHALLENGE", "MANUAL_EVIDENCE"],
    apiAvailability: "MANUAL_ONLY",
    regionalStatus: "RESTRICTED_REGIONS",
  },
  {
    id: "website",
    name: "Website",
    slug: "website",
    destinationType: "WEBSITE",
    categoryGroup: "Websites & Domains",
    enabled: true,
    exactHosts: [],
    reservedPaths: [],
    forbiddenPathPatterns: [
      // Reject direct file downloads / scripts / executables as primary entries
      /\.(zip|tar|gz|rar|7z|exe|dmg|pkg|apk|ipa|msi|bat|sh|pdf|docx?|xlsx?|pptx?|csv)$/i,
      // Reject payment/checkout/chat endpoints as standalone leaderboard destinations
      /^\/(checkout|pay|payment|invoice|download-file)\b/i,
    ],
    validPathPatterns: [],
    verificationMethods: ["DNS_TXT", "HTTPS_FILE", "META_TAG", "MANUAL_EVIDENCE"],
    apiAvailability: "PUBLIC_READ",
    regionalStatus: "GLOBAL",
    requiresInspectablePublicContent: true,
  },
];

export function getEnabledAdapters(): DestinationAdapter[] {
  return DESTINATION_ADAPTERS.filter((a) => a.enabled);
}

export function getEnabledPlatformCount(): number {
  return getEnabledAdapters().length;
}

export function getEnabledSocialPlatformCount(): number {
  return getEnabledAdapters().filter((a) => a.destinationType !== "WEBSITE").length;
}

export function getAdapterByIdOrName(input: string): DestinationAdapter | null {
  const key = input.trim().toLowerCase();
  if (!key) return null;
  return (
    DESTINATION_ADAPTERS.find(
      (a) =>
        a.id === key ||
        a.slug === key ||
        a.name.toLowerCase() === key ||
        (key === "twitter" && a.id === "x") ||
        (key === "facebook" && a.id === "facebook") ||
        (key === "whatsapp" && a.id === "whatsapp") ||
        (key === "x / twitter" && a.id === "x")
    ) ?? null
  );
}

function matchAdapterByHost(hostname: string): DestinationAdapter | null {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  for (const adapter of DESTINATION_ADAPTERS) {
    if (adapter.id === "website") continue;
    if (adapter.exactHosts.some((h) => h.toLowerCase() === host)) {
      return adapter;
    }
    if (
      adapter.allowTenantSubdomains &&
      adapter.exactHosts.some((h) => {
        const bare = h.replace(/^www\./, "").toLowerCase();
        return host.endsWith(`.${bare}`) && host !== bare;
      })
    ) {
      return adapter;
    }
  }
  return null;
}

function isSharedTenantHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return SHARED_TENANT_SUFFIXES.some((s) => host === s || host.endsWith(`.${s}`));
}

function isPrivateOrMetadataHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/^\[|\]$/g, "");
  return (
    h === "localhost" ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h === "metadata.google.internal" ||
    /^127\./.test(h) ||
    /^10\./.test(h) ||
    /^192\.168\./.test(h) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(h) ||
    /^169\.254\./.test(h) ||
    /^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(h) ||
    /^fe80:/i.test(h) ||
    /^fc/i.test(h) ||
    /^fd/i.test(h) ||
    /^::ffff:(127\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[0-1])\.)/i.test(h) ||
    h.endsWith(".local") ||
    h.endsWith(".internal") ||
    h.endsWith(".localhost")
  );
}

export interface DestinationDetectionResult {
  ok: boolean;
  code:
    | "VALID"
    | "EMPTY"
    | "HANDLE_NEEDS_PLATFORM"
    | "INVALID_URL"
    | "UNSAFE_PROTOCOL"
    | "CREDENTIALS_FORBIDDEN"
    | "PRIVATE_HOST_FORBIDDEN"
    | "SHORTENER_FORBIDDEN"
    | "PAYMENT_LINK_FORBIDDEN"
    | "PLATFORM_MISMATCH"
    | "GENERIC_PLATFORM_HOMEPAGE"
    | "FORBIDDEN_PLATFORM_PATH"
    | "PRIVATE_INVITE_FORBIDDEN"
    | "INVALID_WEBSITE_PATH";
  message: string;
  adapter: DestinationAdapter | null;
  detectedPlatformName?: string;
  canonicalUrl?: string;
  canonicalLockKey?: string;
  tenantKey?: string;
  isFederated?: boolean;
  requiresManualReview?: boolean;
  suggestedPlatform?: string;
}

/**
 * Shared detection + validation used across Home, /promote, /checkout, Edit, Import, and APIs.
 */
export function detectAndValidateDestination(
  rawInput: string,
  selectedPlatform?: string | null
): DestinationDetectionResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { ok: false, code: "EMPTY", message: "Enter a public HTTPS URL or @handle.", adapter: null };
  }

  const explicitAdapter = selectedPlatform ? getAdapterByIdOrName(selectedPlatform) : null;

  // Bare @handle case — must have explicit non-Website platform selected
  const looksLikeHandle =
    trimmed.startsWith("@") ||
    (!trimmed.includes("/") && !trimmed.includes(".") && !/^https?:/i.test(trimmed));

  if (looksLikeHandle) {
    // Handle federated @user@instance.tld
    if (/^@[A-Za-z0-9._-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(trimmed)) {
      const parts = trimmed.slice(1).split("@");
      const user = parts[0];
      const host = parts[1].toLowerCase();
      if (isPrivateOrMetadataHost(host)) {
        return {
          ok: false,
          code: "PRIVATE_HOST_FORBIDDEN",
          message: "Private or reserved federated instances are forbidden.",
          adapter: null,
        };
      }
      const mastodon = getAdapterByIdOrName("mastodon")!;
      const canonicalUrl = `https://${host}/@${user}`;
      return {
        ok: true,
        code: "VALID",
        message: "Federated Mastodon identity detected.",
        adapter: mastodon,
        detectedPlatformName: mastodon.name,
        canonicalUrl,
        canonicalLockKey: `fedi:${host}:@${user.toLowerCase()}`,
        isFederated: true,
        requiresManualReview: true,
        suggestedPlatform: mastodon.name,
      };
    }

    if (!explicitAdapter || explicitAdapter.destinationType === "WEBSITE") {
      return {
        ok: false,
        code: "HANDLE_NEEDS_PLATFORM",
        message: "For a bare @handle, please select the matching social platform (not Website).",
        adapter: null,
      };
    }

    if (!explicitAdapter.handleToUrl) {
      return {
        ok: false,
        code: "HANDLE_NEEDS_PLATFORM",
        message: `${explicitAdapter.name} requires a full public HTTPS URL instead of a bare @handle.`,
        adapter: explicitAdapter,
        suggestedPlatform: explicitAdapter.name,
      };
    }

    const builtUrl = explicitAdapter.handleToUrl(trimmed);
    return detectAndValidateDestination(builtUrl, explicitAdapter.name);
  }

  // Ensure URL has scheme before parsing
  let candidate = trimmed;
  if (/^[a-z][a-z0-9+.-]*:/i.test(candidate) && !/^https?:/i.test(candidate)) {
    return {
      ok: false,
      code: "UNSAFE_PROTOCOL",
      message: "Only public https:// URLs are allowed (javascript:, data:, mailto:, ftp: are blocked).",
      adapter: null,
    };
  }
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return {
      ok: false,
      code: "INVALID_URL",
      message: "Enter a valid public URL (e.g., https://youtube.com/@handle or https://yourdomain.com).",
      adapter: null,
    };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return {
      ok: false,
      code: "UNSAFE_PROTOCOL",
      message: "Only public HTTPS URLs are permitted.",
      adapter: null,
    };
  }

  if (parsed.username || parsed.password) {
    return {
      ok: false,
      code: "CREDENTIALS_FORBIDDEN",
      message: "URLs with embedded username/password credentials are forbidden.",
      adapter: null,
    };
  }

  // Reject non-standard ports
  if (parsed.port && parsed.port !== "443" && parsed.port !== "80") {
    return {
      ok: false,
      code: "INVALID_URL",
      message: "Custom ports are not permitted for public leaderboard destinations.",
      adapter: null,
    };
  }

  // Internationalized domain normalization via WHATWG URL (already punycode ASCII)
  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  const bareHost = hostname.replace(/^www\./, "");

  if (isPrivateOrMetadataHost(hostname)) {
    return {
      ok: false,
      code: "PRIVATE_HOST_FORBIDDEN",
      message: "Local, loopback, link-local, metadata, and private network hosts are forbidden.",
      adapter: null,
    };
  }

  if (KNOWN_SHORTENERS.has(bareHost) || [...KNOWN_SHORTENERS].some((s) => bareHost.endsWith(`.${s}`))) {
    return {
      ok: false,
      code: "SHORTENER_FORBIDDEN",
      message: `URL shorteners (${bareHost}) are not accepted. Submit the final canonical destination URL.`,
      adapter: null,
    };
  }

  if (PAYMENT_LINK_HOSTS.has(bareHost)) {
    return {
      ok: false,
      code: "PAYMENT_LINK_FORBIDDEN",
      message: "Direct payment links cannot become independent leaderboard entries. Promote your official website or profile instead.",
      adapter: null,
    };
  }

  // Detect known platform adapter by hostname
  const matchedAdapter = matchAdapterByHost(hostname);

  // Strip tracking parameters while keeping meaningful identity params
  const keepParams = new Set(matchedAdapter?.identityQueryParams ?? []);
  const cleanedParams = new URLSearchParams();
  for (const [k, v] of parsed.searchParams.entries()) {
    const lk = k.toLowerCase();
    if (COMMON_TRACKING_PARAMS.has(lk)) continue;
    if (keepParams.size > 0 && !keepParams.has(lk)) continue;
    cleanedParams.set(k, v);
  }
  const pathname = parsed.pathname.replace(/\/+$/, "") || "/";
  const search = cleanedParams.toString();
  const canonicalUrl = `https://${hostname}${pathname === "/" ? "" : pathname}${search ? `?${search}` : ""}`;

  // CASE 1: Known platform host — MUST NEVER fall back to Website!
  if (matchedAdapter) {
    // Reject platform mismatch if user picked a different specific platform
    if (
      explicitAdapter &&
      explicitAdapter.id !== matchedAdapter.id &&
      explicitAdapter.destinationType !== "WEBSITE"
    ) {
      return {
        ok: false,
        code: "PLATFORM_MISMATCH",
        message: `This URL belongs to ${matchedAdapter.name}, not ${explicitAdapter.name}. Switch the platform selector to ${matchedAdapter.name}.`,
        adapter: matchedAdapter,
        suggestedPlatform: matchedAdapter.name,
        detectedPlatformName: matchedAdapter.name,
      };
    }

    // Reject WhatsApp personal/group links explicitly
    if (matchedAdapter.id === "whatsapp" && (bareHost === "chat.whatsapp.com" || bareHost === "wa.me")) {
      return {
        ok: false,
        code: "PRIVATE_INVITE_FORBIDDEN",
        message: "Personal WhatsApp chat links and private group invites are ineligible. Submit a public WhatsApp Channel URL (/channel/...).",
        adapter: matchedAdapter,
        suggestedPlatform: matchedAdapter.name,
      };
    }

    // Reject Telegram private invites explicitly
    if (matchedAdapter.id === "telegram" && (/^\/\+/i.test(pathname) || /^\/joinchat\//i.test(pathname))) {
      return {
        ok: false,
        code: "PRIVATE_INVITE_FORBIDDEN",
        message: "Private Telegram invite links (+hash / joinchat) are ineligible. Submit a public channel (@username).",
        adapter: matchedAdapter,
        suggestedPlatform: matchedAdapter.name,
      };
    }

    // Reject Discord opaque private invite links from instant eligibility (note: still allow /servers/ public listing review)
    if (matchedAdapter.id === "discord" && (bareHost === "discord.gg" || /^\/invite\//i.test(pathname))) {
      return {
        ok: false,
        code: "PRIVATE_INVITE_FORBIDDEN",
        message: "Private or opaque Discord invite links cannot be auto-listed. Provide a public discoverable server page with verifiable control.",
        adapter: matchedAdapter,
        suggestedPlatform: matchedAdapter.name,
        requiresManualReview: true,
      };
    }

    // Reject forbidden paths (posts, reels, videos, jobs, messages, etc.) — never fall back to Website
    if (matchedAdapter.forbiddenPathPatterns.some((rx) => rx.test(pathname) || rx.test(`${pathname}${search ? `?${search}` : ""}`))) {
      return {
        ok: false,
        code: "FORBIDDEN_PLATFORM_PATH",
        message: `Individual posts, videos, reels, jobs, or private chat paths on ${matchedAdapter.name} cannot become leaderboard entries. Submit your main public profile or channel URL.`,
        adapter: matchedAdapter,
        suggestedPlatform: matchedAdapter.name,
      };
    }

    // Reject generic platform homepages / reserved paths
    const lowerPath = pathname.toLowerCase();
    const isTenantSub =
      matchedAdapter.allowTenantSubdomains &&
      matchedAdapter.exactHosts.every((h) => h.replace(/^www\./, "").toLowerCase() !== bareHost);

    if (!isTenantSub && matchedAdapter.reservedPaths.includes(lowerPath)) {
      return {
        ok: false,
        code: "GENERIC_PLATFORM_HOMEPAGE",
        message: `Generic ${matchedAdapter.name} homepage or reserved route ("${pathname}") is not allowed. Submit your exact public profile or channel URL.`,
        adapter: matchedAdapter,
        suggestedPlatform: matchedAdapter.name,
      };
    }

    // Validate recognized public profile path when patterns exist
    if (
      matchedAdapter.validPathPatterns.length > 0 &&
      !isTenantSub &&
      !matchedAdapter.validPathPatterns.some((rx) => rx.test(pathname))
    ) {
      return {
        ok: false,
        code: "FORBIDDEN_PLATFORM_PATH",
        message: `Unrecognized ${matchedAdapter.name} path ("${pathname}"). Use a valid public profile or channel URL.`,
        adapter: matchedAdapter,
        suggestedPlatform: matchedAdapter.name,
      };
    }

    const tempUrl = new URL(canonicalUrl);
    const extracted = matchedAdapter.extractCanonicalId?.(tempUrl);
    const lockKey = extracted ?? `${matchedAdapter.id}:${bareHost}${lowerPath === "/" ? "" : lowerPath}`;

    return {
      ok: true,
      code: "VALID",
      message: `${matchedAdapter.name} public destination detected.`,
      adapter: matchedAdapter,
      detectedPlatformName: matchedAdapter.name,
      suggestedPlatform: matchedAdapter.name,
      canonicalUrl,
      canonicalLockKey: lockKey,
      tenantKey: isTenantSub ? bareHost : undefined,
      isFederated: matchedAdapter.destinationType === "FEDERATED_IDENTITY",
      requiresManualReview: matchedAdapter.requiresInspectablePublicContent === true,
    };
  }

  // CASE 2: Ordinary public HTTPS Website
  const websiteAdapter = getAdapterByIdOrName("website")!;
  if (!bareHost.includes(".")) {
    return {
      ok: false,
      code: "INVALID_URL",
      message: "Enter a valid domain name (e.g., https://yourdomain.com).",
      adapter: null,
    };
  }

  if (websiteAdapter.forbiddenPathPatterns.some((rx) => rx.test(pathname))) {
    return {
      ok: false,
      code: "INVALID_WEBSITE_PATH",
      message: "Direct downloadable files, checkout links, or payment endpoints cannot become independent leaderboard entries.",
      adapter: websiteAdapter,
    };
  }

  // Distinguish independently controlled tenants on shared hosts
  const sharedTenant = isSharedTenantHost(bareHost);
  const tenantKey = sharedTenant
    ? pathname !== "/"
      ? `${bareHost}${pathname.toLowerCase()}`
      : bareHost
    : bareHost;

  // Reject bare shared host root without tenant path
  if (SHARED_TENANT_SUFFIXES.includes(bareHost) && pathname === "/") {
    return {
      ok: false,
      code: "GENERIC_PLATFORM_HOMEPAGE",
      message: `Generic shared host "${bareHost}" is not allowed without your specific tenant subdomain or path.`,
      adapter: websiteAdapter,
    };
  }

  const lockKey = `web:${bareHost}${pathname === "/" ? "" : pathname.toLowerCase()}${search ? `?${search}` : ""}`;

  return {
    ok: true,
    code: "VALID",
    message: sharedTenant
      ? "Shared-host tenant website detected. Ownership verification required."
      : "Public HTTPS website detected. Ownership verification and review required before promotion.",
    adapter: websiteAdapter,
    detectedPlatformName: "Website",
    suggestedPlatform: "Website",
    canonicalUrl,
    canonicalLockKey: lockKey,
    tenantKey,
    requiresManualReview: true,
  };
}

// ============================================================
// OWNERSHIP VERIFICATION CHALLENGES & DELEGATIONS
// ============================================================

export interface VerificationChallengeRecord {
  id: string;
  ownerId: string;
  canonicalLockKey: string;
  method: VerificationMethod;
  token: string;
  expiresAt: string;
  consumedAt?: string | null;
  status: "PENDING" | "VERIFIED" | "EXPIRED" | "REVOKED";
  evidenceNote?: string;
}

export function createVerificationChallenge(input: {
  ownerId: string;
  canonicalLockKey: string;
  method: VerificationMethod;
  ttlHours?: number;
  now?: Date;
}): VerificationChallengeRecord {
  const now = input.now ?? new Date();
  const ttlHours = input.ttlHours ?? 48;
  const randomBytes = crypto.randomBytes(6).toString("hex").toUpperCase();
  const token =
    input.method === "DNS_TXT"
      ? `degepe-verify=${randomBytes}`
      : input.method === "HTTPS_FILE" || input.method === "META_TAG"
        ? `DG-${randomBytes}`
        : `DG-${randomBytes.slice(0, 6)}`;

  return {
    id: `chg-${crypto.randomUUID()}`,
    ownerId: input.ownerId,
    canonicalLockKey: input.canonicalLockKey,
    method: input.method,
    token,
    expiresAt: new Date(now.getTime() + ttlHours * 3600 * 1000).toISOString(),
    consumedAt: null,
    status: "PENDING",
  };
}

export function verifyChallengeBinding(
  challenge: VerificationChallengeRecord,
  context: { ownerId: string; canonicalLockKey: string; token: string; now?: Date }
): { ok: boolean; reason?: string } {
  const now = context.now ?? new Date();
  if (challenge.status !== "PENDING") return { ok: false, reason: `Challenge is ${challenge.status}.` };
  if (challenge.ownerId !== context.ownerId) return { ok: false, reason: "Challenge belongs to a different owner." };
  if (challenge.canonicalLockKey !== context.canonicalLockKey) {
    return { ok: false, reason: "Destination changed; re-verification required." };
  }
  if (new Date(challenge.expiresAt).getTime() <= now.getTime()) {
    return { ok: false, reason: "Verification challenge has expired." };
  }
  if (challenge.token.trim().toUpperCase() !== context.token.trim().toUpperCase()) {
    return { ok: false, reason: "Verification token mismatch." };
  }
  return { ok: true };
}

export type DelegationScope =
  | "PROFILE_DISPLAY"
  | "PITCHING"
  | "CAMPAIGN_MANAGEMENT"
  | "SPENDING";

export interface DelegateConsentRecord {
  id: string;
  listingId: string;
  ownerId: string;
  delegateOrgId: string;
  scopes: DelegationScope[];
  spendLimitUsdCents: number;
  expiresAt: string;
  revokedAt?: string | null;
  grantedAt: string;
}

export function isDelegationAuthorized(
  delegation: DelegateConsentRecord,
  requiredScope: DelegationScope,
  options?: { amountUsdCents?: number; now?: Date }
): { authorized: boolean; reason?: string } {
  const now = options?.now ?? new Date();
  if (delegation.revokedAt) {
    return { authorized: false, reason: "Delegation consent was revoked by the creator." };
  }
  if (new Date(delegation.expiresAt).getTime() <= now.getTime()) {
    return { authorized: false, reason: "Delegation consent has expired." };
  }
  if (!delegation.scopes.includes(requiredScope)) {
    return { authorized: false, reason: `Missing required scope: ${requiredScope}.` };
  }
  if (
    requiredScope === "SPENDING" &&
    typeof options?.amountUsdCents === "number" &&
    options.amountUsdCents > delegation.spendLimitUsdCents
  ) {
    return { authorized: false, reason: "Requested spend exceeds delegated spend limit." };
  }
  return { authorized: true };
}
