/**
 * Zero-password Social Profile & Website Ownership Verification Engine
 * - Normalizes URLs canonically so tracking params / www. / trailing slashes cannot bypass locks.
 * - Automatically detects whether a URL is a known Social Media platform or a custom Website/Domain.
 * - Generates industry-standard verification methods (DNS TXT, HTML meta tag, .well-known file,
 *   GitHub public API, platform-specific public bio codes) with step-by-step guides.
 * - NEVER asks users for passwords.
 */

export type VerificationTargetType = "WEBSITE" | "SOCIAL";
export type VerificationMethodId =
  | "DNS_TXT"
  | "META_TAG"
  | "WELL_KNOWN_FILE"
  | "GITHUB_BIO"
  | "BIO_CODE"
  | "MANUAL_REVIEW";
export type VerificationTrustLevel = "HIGH" | "MEDIUM" | "STANDARD";

export interface VerificationMethodGuide {
  id: VerificationMethodId;
  label: string;
  shortLabel: string;
  badge?: string;
  trustLevel: VerificationTrustLevel;
  eta: string;
  whereToPlace: string;
  copyLabel: string;
  copyValue: string;
  secondaryLabel?: string;
  secondaryValue?: string;
  steps: Array<{ title: string; desc: string }>;
}

export interface DetectedOwnershipTarget {
  targetType: VerificationTargetType;
  platform: string;
  categorySlug: string;
  domain: string;
  handle: string;
  normalizedUrl: string | null;
  code: string;
  confidence: "HIGH" | "MEDIUM";
  supportsAutoFavicon: boolean;
  supportsDirectApi: boolean;
  methods: VerificationMethodGuide[];
}

interface SocialPlatformRule {
  domains: string[];
  platform: string;
  categorySlug: string;
  bioLocation: string;
  bioSteps: (handle: string, code: string) => Array<{ title: string; desc: string }>;
  supportsDirectApi?: boolean;
}

const SOCIAL_PLATFORM_RULES: SocialPlatformRule[] = [
  {
    domains: ["youtube.com", "youtu.be"],
    platform: "YouTube",
    categorySlug: "youtube",
    bioLocation: "YouTube Studio → Customization → Profile → Description",
    bioSteps: (handle, code) => [
      { title: "Open YouTube Studio", desc: `Sign in to your YouTube channel (${handle}) and open Studio.` },
      { title: "Go to Customization → Profile / Basic info", desc: "Locate the public Channel Description box." },
      { title: `Paste ${code} and click Publish`, desc: "Add the code anywhere at the end of your description and publish changes." },
      { title: "Click Verify Now", desc: "Once verified, you may safely remove the code from your description." },
    ],
  },
  {
    domains: ["instagram.com"],
    platform: "Instagram",
    categorySlug: "instagram",
    bioLocation: "Profile → Edit Profile → Bio",
    bioSteps: (handle, code) => [
      { title: "Open Instagram Profile", desc: `Go to ${handle} and make sure your account is Public for a few minutes.` },
      { title: "Tap Edit Profile → Bio", desc: "Open the Bio text field on your mobile app or desktop." },
      { title: `Paste ${code} and tap Done / Save`, desc: "Place it at the end of your bio and save." },
      { title: "Click Verify Now", desc: "If Instagram restricts automated access, request quick Manual Review below." },
    ],
  },
  {
    domains: ["x.com", "twitter.com"],
    platform: "X",
    categorySlug: "x-twitter",
    bioLocation: "Profile → Edit Profile → Bio",
    bioSteps: (handle, code) => [
      { title: "Open your X (Twitter) Profile", desc: `Navigate to ${handle} and tap Edit Profile.` },
      { title: "Update your Bio", desc: `Paste ${code} anywhere in your Bio (or Website field) and click Save.` },
      { title: "Keep profile Public", desc: "Protected/private accounts cannot be read automatically." },
      { title: "Click Verify Now", desc: "Remove the temporary code once your green Verified badge appears." },
    ],
  },
  {
    domains: ["github.com"],
    platform: "GitHub",
    categorySlug: "github",
    bioLocation: "Settings → Public Profile → Bio",
    supportsDirectApi: true,
    bioSteps: (handle, code) => [
      { title: "Open GitHub Profile Settings", desc: `Sign in to ${handle} and go to github.com/settings/profile.` },
      { title: "Paste code in your Bio", desc: `Add ${code} anywhere in your Bio field and click Update profile.` },
      { title: "Instant Official API Verification", desc: "We verify directly via GitHub's official public REST API — zero scraping, zero password." },
      { title: "Remove anytime after approval", desc: "Once verified, you can clean up your bio immediately." },
    ],
  },
  {
    domains: ["linkedin.com"],
    platform: "LinkedIn",
    categorySlug: "linkedin",
    bioLocation: "Profile → Edit Intro / About",
    bioSteps: (handle, code) => [
      { title: "Open LinkedIn Profile", desc: `Go to your public LinkedIn profile (${handle}).` },
      { title: "Edit About or Headline", desc: `Add ${code} temporarily to your public About section and save.` },
      { title: "Confirm public visibility", desc: "Ensure Settings → Visibility → Edit your public profile is enabled." },
      { title: "Click Verify Now", desc: "If LinkedIn limits bot reads, use Manual Review for fast team confirmation." },
    ],
  },
  {
    domains: ["tiktok.com"],
    platform: "TikTok",
    categorySlug: "tiktok",
    bioLocation: "Profile → Edit Profile → Bio",
    bioSteps: (handle, code) => [
      { title: "Open TikTok Profile", desc: `Open ${handle} and make sure your account is set to Public.` },
      { title: "Tap Edit Profile → Bio", desc: `Paste ${code} anywhere in your bio and tap Save.` },
      { title: "Wait 30 seconds", desc: "Allow TikTok's public profile cache to refresh." },
      { title: "Click Verify Now", desc: "After verification succeeds, you can remove the code anytime." },
    ],
  },
  {
    domains: ["facebook.com", "fb.com"],
    platform: "Facebook",
    categorySlug: "facebook",
    bioLocation: "Page → About → Intro / Bio",
    bioSteps: (_h, code) => [
      { title: "Open your Facebook Page", desc: "Switch into your Page profile." },
      { title: "Edit Intro / Bio", desc: `Paste ${code} in your public Page Bio or About description and Save.` },
      { title: "Click Verify Now", desc: "If Facebook blocks automated checks, submit Manual Review below." },
    ],
  },
  {
    domains: ["twitch.tv"],
    platform: "Twitch",
    categorySlug: "twitch",
    bioLocation: "Settings → Profile → Bio",
    bioSteps: (_h, code) => [
      { title: "Open Twitch Settings", desc: "Go to twitch.tv/settings/profile." },
      { title: "Paste code into Bio", desc: `Add ${code} to your channel Bio or About panel and Save Changes.` },
      { title: "Click Verify Now", desc: "We verify against your public channel metadata automatically." },
    ],
  },
  {
    domains: ["kick.com"],
    platform: "Kick",
    categorySlug: "kick",
    bioLocation: "Creator Dashboard → Settings → Bio",
    bioSteps: (_h, code) => [
      { title: "Open Kick Channel Settings", desc: "Go to your Creator Dashboard profile settings." },
      { title: "Add code to Bio", desc: `Paste ${code} in your public Bio and save.` },
      { title: "Click Verify Now", desc: "You can remove the code as soon as verification completes." },
    ],
  },
  {
    domains: ["t.me", "telegram.me", "telegram.org"],
    platform: "Telegram",
    categorySlug: "telegram",
    bioLocation: "Channel Info → Edit → Description",
    bioSteps: (_h, code) => [
      { title: "Open your Telegram Channel", desc: "Ensure it is a Public channel with a username." },
      { title: "Edit Description", desc: `Paste ${code} in the channel description and save.` },
      { title: "Click Verify Now", desc: "We read the public t.me preview page safely with zero login." },
    ],
  },
  {
    domains: ["whatsapp.com", "chat.whatsapp.com"],
    platform: "WhatsApp Channels",
    categorySlug: "whatsapp",
    bioLocation: "Channel Info → Edit → Description",
    bioSteps: (_h, code) => [
      { title: "Open WhatsApp Channel Info", desc: "Tap your public channel name → Edit." },
      { title: "Add code to Description", desc: `Paste ${code} temporarily in your channel description and save.` },
      { title: "Click Verify Now", desc: "If WhatsApp limits public previews, request Manual Review." },
    ],
  },
  {
    domains: ["reddit.com"],
    platform: "Reddit",
    categorySlug: "reddit",
    bioLocation: "User Settings → Profile → About",
    bioSteps: (_h, code) => [
      { title: "Open Reddit Profile Settings", desc: "Go to Settings → Profile → About (or Subreddit description)." },
      { title: "Paste verification code", desc: `Add ${code} and save changes.` },
      { title: "Click Verify Now", desc: "Remove the code after getting your green Verified badge." },
    ],
  },
  {
    domains: ["pinterest.com"],
    platform: "Pinterest",
    categorySlug: "pinterest",
    bioLocation: "Settings → Edit Profile → About",
    bioSteps: (_h, code) => [
      { title: "Open Pinterest Edit Profile", desc: "Navigate to Settings → Edit Profile." },
      { title: "Paste code into About", desc: `Add ${code} to your public About box and click Save.` },
      { title: "Click Verify Now", desc: "Remove it anytime after verification succeeds." },
    ],
  },
  {
    domains: ["threads.net", "threads.com"],
    platform: "Threads",
    categorySlug: "threads",
    bioLocation: "Profile → Edit Profile → Bio",
    bioSteps: (_h, code) => [
      { title: "Open Threads Profile", desc: "Ensure your profile is Public." },
      { title: "Edit Bio", desc: `Paste ${code} into your Threads bio and tap Done.` },
      { title: "Click Verify Now", desc: "Remove it after verification completes." },
    ],
  },
  {
    domains: ["discord.gg", "discord.com"],
    platform: "Discord",
    categorySlug: "discord",
    bioLocation: "Server Settings → Overview → Description",
    bioSteps: (_h, code) => [
      { title: "Open Discord Server Settings", desc: "Go to Overview → Server Description (or invite welcome)." },
      { title: "Add code to Description", desc: `Paste ${code} and save changes.` },
      { title: "Click Verify Now", desc: "Use Manual Review if your server invite hides descriptions." },
    ],
  },
  {
    domains: ["spotify.com", "open.spotify.com"],
    platform: "Spotify",
    categorySlug: "spotify",
    bioLocation: "Spotify for Artists / Podcasters → Bio",
    bioSteps: (_h, code) => [
      { title: "Open Spotify for Artists / Creators", desc: "Go to your public artist or show profile editor." },
      { title: "Paste code in Bio / Description", desc: `Add ${code} temporarily and save.` },
      { title: "Click Verify Now", desc: "Clean up your bio after verification completes." },
    ],
  },
  {
    domains: ["substack.com"],
    platform: "Substack",
    categorySlug: "substack",
    bioLocation: "Dashboard → Settings → Publication Description",
    bioSteps: (_h, code) => [
      { title: "Open Substack Publication Settings", desc: "Navigate to Dashboard → Settings → Basics." },
      { title: "Paste code in Short Description", desc: `Add ${code} and save your publication.` },
      { title: "Click Verify Now", desc: "We read your public Substack homepage automatically." },
    ],
  },
  {
    domains: ["medium.com"],
    platform: "Medium",
    categorySlug: "medium",
    bioLocation: "Profile → Edit Profile → Short Bio",
    bioSteps: (_h, code) => [
      { title: "Open Medium Profile", desc: "Click Edit Profile on your public Medium page." },
      { title: "Paste code in Short Bio", desc: `Add ${code} and click Save.` },
      { title: "Click Verify Now", desc: "Remove the code after you see Verified." },
    ],
  },
  {
    domains: ["bsky.app"],
    platform: "Bluesky",
    categorySlug: "bluesky",
    bioLocation: "Profile → Edit Profile → Description",
    bioSteps: (_h, code) => [
      { title: "Open Bluesky Profile", desc: "Click Edit Profile on bsky.app." },
      { title: "Paste code in Description", desc: `Add ${code} and save changes.` },
      { title: "Click Verify Now", desc: "Remove anytime after verification completes." },
    ],
  },
  {
    domains: ["dribbble.com"],
    platform: "Dribbble",
    categorySlug: "dribbble",
    bioLocation: "Account → Edit Profile → Bio",
    bioSteps: (_h, code) => [
      { title: "Open Dribbble Profile Settings", desc: "Go to Edit Profile → Bio." },
      { title: "Add code & save", desc: `Paste ${code} anywhere in your bio and save.` },
      { title: "Click Verify Now", desc: "Remove once verified." },
    ],
  },
  {
    domains: ["behance.net"],
    platform: "Behance",
    categorySlug: "behance",
    bioLocation: "Edit Profile → About Me",
    bioSteps: (_h, code) => [
      { title: "Open Behance Profile", desc: "Go to Edit Profile → About Me." },
      { title: "Add code & save", desc: `Paste ${code} in your About section and save.` },
      { title: "Click Verify Now", desc: "Remove once verified." },
    ],
  },
  {
    domains: ["snapchat.com"],
    platform: "Snapchat",
    categorySlug: "snapchat",
    bioLocation: "Public Profile → Edit → Bio",
    bioSteps: (_h, code) => [
      { title: "Open Snapchat Public Profile", desc: "Edit your public creator profile bio." },
      { title: "Paste code & save", desc: `Add ${code} temporarily and save.` },
      { title: "Click Verify Now", desc: "Use Manual Review if Snapchat restricts web fetch." },
    ],
  },
  {
    domains: ["vimeo.com"],
    platform: "Vimeo",
    categorySlug: "vimeo",
    bioLocation: "Settings → Profile → Bio",
    bioSteps: (_h, code) => [
      { title: "Open Vimeo Profile Settings", desc: "Edit your public Vimeo profile bio." },
      { title: "Paste code & save", desc: `Add ${code} and click Save.` },
      { title: "Click Verify Now", desc: "Remove once verified." },
    ],
  },
  {
    domains: ["rumble.com"],
    platform: "Rumble",
    categorySlug: "rumble",
    bioLocation: "My Channels → Edit → Description",
    bioSteps: (_h, code) => [
      { title: "Open Rumble Channel Settings", desc: "Edit your public channel description." },
      { title: "Paste code & save", desc: `Add ${code} and save.` },
      { title: "Click Verify Now", desc: "Remove once verified." },
    ],
  },
  {
    domains: ["soundcloud.com"],
    platform: "SoundCloud",
    categorySlug: "soundcloud",
    bioLocation: "Profile → Edit → Bio",
    bioSteps: (_h, code) => [
      { title: "Open SoundCloud Profile", desc: "Click Edit on your profile page." },
      { title: "Paste code in Bio", desc: `Add ${code} and Save changes.` },
      { title: "Click Verify Now", desc: "Remove once verified." },
    ],
  },
  {
    domains: ["quora.com"],
    platform: "Quora",
    categorySlug: "quora",
    bioLocation: "Profile → Edit Description",
    bioSteps: (_h, code) => [
      { title: "Open Quora Profile", desc: "Click Edit on your profile description." },
      { title: "Add code & save", desc: `Paste ${code} and save.` },
      { title: "Click Verify Now", desc: "Remove once verified." },
    ],
  },
  {
    domains: ["tumblr.com"],
    platform: "Tumblr",
    categorySlug: "tumblr",
    bioLocation: "Blog Settings → Description",
    bioSteps: (_h, code) => [
      { title: "Open Tumblr Blog Settings", desc: "Edit your public blog description." },
      { title: "Add code & save", desc: `Paste ${code} and save.` },
      { title: "Click Verify Now", desc: "Remove once verified." },
    ],
  },
  {
    domains: ["mastodon.social"],
    platform: "Mastodon",
    categorySlug: "mastodon",
    bioLocation: "Preferences → Profile → Bio",
    bioSteps: (_h, code) => [
      { title: "Open Mastodon Profile Preferences", desc: "Edit your public Bio or Profile Metadata." },
      { title: "Paste code & save", desc: `Add ${code} and click Save Changes.` },
      { title: "Click Verify Now", desc: "Remove once verified." },
    ],
  },
];

const TRACKING_QUERY_PARAMS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "ref",
  "igsh",
  "igshid",
  "si",
  "feature",
  "fbclid",
  "gclid",
];

export function normalizeSocialUrlForLock(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let candidate = trimmed;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    return null;
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return null;
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "");
  for (const param of TRACKING_QUERY_PARAMS) {
    parsed.searchParams.delete(param);
  }
  const pathname = parsed.pathname.replace(/\/+$/, "").toLowerCase();
  const search = parsed.searchParams.toString();

  return `${host}${pathname}${search ? `?${search}` : ""}`;
}

export function generateBioVerificationCode(seed: string): string {
  let h = 2166136261 >>> 0;
  const input = seed.trim().toLowerCase() || "crestrank";
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const num = 10000 + (h % 90000);
  return `CR-${num}`;
}

function extractHandleFromSocialUrl(parsed: URL, platform: string): string {
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts.length === 0) return parsed.hostname.replace(/^www\./, "");
  const first = parts[0];
  const second = parts[1];
  if (platform === "YouTube" && ["c", "channel", "user"].includes(first.toLowerCase()) && second) {
    return second;
  }
  if (platform === "LinkedIn" && ["in", "company"].includes(first.toLowerCase()) && second) {
    return second;
  }
  if (platform === "Reddit" && ["u", "user", "r"].includes(first.toLowerCase()) && second) {
    return `${first}/${second}`;
  }
  return first.startsWith("@") ? first : `@${first}`;
}

export function detectOwnershipTarget(rawUrl: string): DetectedOwnershipTarget {
  const trimmed = rawUrl.trim();
  const candidate = trimmed && !/^https?:\/\//i.test(trimmed) ? `https://${trimmed}` : trimmed;
  let parsed: URL | null = null;
  try {
    parsed = candidate ? new URL(candidate) : null;
  } catch {
    parsed = null;
  }

  const host = parsed ? parsed.hostname.toLowerCase().replace(/^www\./, "").replace(/^m\./, "") : "";
  const normalizedUrl = normalizeSocialUrlForLock(rawUrl);
  const code = generateBioVerificationCode(normalizedUrl ?? rawUrl);

  const matchedRule = host
    ? SOCIAL_PLATFORM_RULES.find((rule) =>
        rule.domains.some((d) => host === d || host.endsWith(`.${d}`))
      )
    : undefined;

  if (matchedRule && parsed) {
    // Substack subdomains (e.g. myblog.substack.com) are social publishing; custom domains go to Website
    const handle = extractHandleFromSocialUrl(parsed, matchedRule.platform);
    const bioMethod: VerificationMethodGuide = {
      id: matchedRule.supportsDirectApi ? "GITHUB_BIO" : "BIO_CODE",
      label: matchedRule.supportsDirectApi
        ? `Official ${matchedRule.platform} API Bio Check`
        : `${matchedRule.platform} Public Bio / About Check`,
      shortLabel: matchedRule.supportsDirectApi ? "Official API" : "Bio Code",
      badge: "Recommended",
      trustLevel: matchedRule.supportsDirectApi ? "HIGH" : "MEDIUM",
      eta: matchedRule.supportsDirectApi ? "Instant (< 2 sec)" : "30 sec – 1 min",
      whereToPlace: matchedRule.bioLocation,
      copyLabel: "Verification Code",
      copyValue: code,
      steps: matchedRule.bioSteps(handle, code),
    };

    const manualMethod: VerificationMethodGuide = {
      id: "MANUAL_REVIEW",
      label: "Manual Team Verification",
      shortLabel: "Manual Review",
      trustLevel: "STANDARD",
      eta: "Within 24 hours",
      whereToPlace: "Contact Support with profile screenshot or email",
      copyLabel: "Reference Code",
      copyValue: code,
      steps: [
        { title: "Use only if auto-check is blocked", desc: `Some platforms (like Instagram or LinkedIn) temporarily limit automated server reads.` },
        { title: `Keep ${code} visible in your bio`, desc: "Our trust team verifies directly from a standard browser session." },
        { title: "Submit your request on Contact / Report Abuse", desc: `Mention your URL (${host}) and code ${code}.` },
      ],
    };

    return {
      targetType: "SOCIAL",
      platform: matchedRule.platform,
      categorySlug: matchedRule.categorySlug,
      domain: host,
      handle,
      normalizedUrl,
      code,
      confidence: "HIGH",
      supportsAutoFavicon: false,
      supportsDirectApi: Boolean(matchedRule.supportsDirectApi),
      methods: [bioMethod, manualMethod],
    };
  }

  // Otherwise treat as a Website / Domain (Google Search Console / Cloudflare-grade legal verification)
  const displayDomain = host || "yourdomain.com";
  const txtValue = `degepe-site-verification=${code}`;
  const metaTag = `<meta name="degepe-site-verification" content="${code}" />`;
  const wellKnownUrl = `https://${displayDomain}/.well-known/degepe-verify.txt`;

  const dnsMethod: VerificationMethodGuide = {
    id: "DNS_TXT",
    label: "DNS TXT Record",
    shortLabel: "DNS TXT",
    badge: "Recommended",
    trustLevel: "HIGH",
    eta: "1–5 min (DNS propagation)",
    whereToPlace: `DNS Zone for ${displayDomain} (Cloudflare, GoDaddy, Namecheap, Hostinger, Route53)`,
    copyLabel: "TXT Value",
    copyValue: txtValue,
    secondaryLabel: "Host / Record Name",
    secondaryValue: `_degepe-verify`,
    steps: [
      { title: "Open your Domain DNS Settings", desc: `Sign in to your registrar or DNS provider managing ${displayDomain}.` },
      { title: "Add a new TXT Record", desc: `Set Type: TXT, Name/Host: _degepe-verify (or @ for root domain).` },
      { title: "Paste the TXT Value & Save", desc: `Value: ${txtValue}. No downtime or code changes required.` },
      { title: "Click Verify Now", desc: "We query live authoritative DNS records securely to confirm ownership." },
    ],
  };

  const metaMethod: VerificationMethodGuide = {
    id: "META_TAG",
    label: "HTML <meta> Tag",
    shortLabel: "Meta Tag",
    badge: "Fastest",
    trustLevel: "HIGH",
    eta: "Instant",
    whereToPlace: `Homepage <head>…</head> on https://${displayDomain}`,
    copyLabel: "HTML Meta Tag",
    copyValue: metaTag,
    steps: [
      { title: "Open your Website Editor or Code", desc: "Works with WordPress, Shopify, Wix, Webflow, Next.js, or plain HTML." },
      { title: "Paste the tag inside <head>", desc: `Copy the <meta> tag above and add it to the homepage <head> section.` },
      { title: "Publish / Deploy live", desc: "Make sure the homepage is publicly accessible over HTTPS (no password gate)." },
      { title: "Click Verify Now", desc: "We verify your homepage securely with zero cookies or passwords." },
    ],
  };

  const fileMethod: VerificationMethodGuide = {
    id: "WELL_KNOWN_FILE",
    label: "Well-Known Verification File",
    shortLabel: "Verify File",
    badge: "Zero HTML Edit",
    trustLevel: "HIGH",
    eta: "Instant",
    whereToPlace: wellKnownUrl,
    copyLabel: "File Content (degepe-verify.txt)",
    copyValue: code,
    secondaryLabel: "Upload Path",
    secondaryValue: `/.well-known/degepe-verify.txt`,
    steps: [
      { title: "Create a plain text file", desc: "Name it degepe-verify.txt and paste only the code above inside it." },
      { title: "Upload to /.well-known/", desc: `Place it so it opens publicly at ${wellKnownUrl}.` },
      { title: "Open URL to double-check", desc: `Verify your browser displays ${code} with HTTP 200 status.` },
      { title: "Click Verify Now", desc: "Standard RFC 8615 well-known proof — no DNS or theme edits needed." },
    ],
  };

  return {
    targetType: "WEBSITE",
    platform: "Website",
    categorySlug: "website",
    domain: displayDomain,
    handle: displayDomain,
    normalizedUrl,
    code,
    confidence: host.includes(".") ? "HIGH" : "MEDIUM",
    supportsAutoFavicon: true,
    supportsDirectApi: false,
    methods: [dnsMethod, metaMethod, fileMethod],
  };
}

export function getVerificationMethodLabel(method?: string): string {
  switch (method) {
    case "DNS_TXT":
      return "DNS TXT Verified";
    case "META_TAG":
      return "Meta Tag Verified";
    case "WELL_KNOWN_FILE":
      return "File Verified";
    case "GITHUB_BIO":
      return "GitHub API Verified";
    case "BIO_CODE":
      return "Bio Code Verified";
    case "MANUAL_REVIEW":
      return "Team Verified";
    default:
      return "Verified";
  }
}

export function findDuplicateListingByUrl<
  T extends { id: string; displayName: string; publicUrl: string }
>(listings: T[], rawUrl: string, excludeListingId?: string): T | null {
  const lockKey = normalizeSocialUrlForLock(rawUrl);
  if (!lockKey) return null;

  for (const item of listings) {
    if (excludeListingId && item.id === excludeListingId) continue;
    const existingKey = normalizeSocialUrlForLock(item.publicUrl);
    if (existingKey && existingKey === lockKey) {
      return item;
    }
  }
  return null;
}
