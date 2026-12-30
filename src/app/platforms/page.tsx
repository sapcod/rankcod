import Link from "next/link";
import { Globe2 } from "lucide-react";
import { LegalPageShell } from "@/components/legal-page-shell";
import { JsonLd } from "@/components/json-ld";
import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd, buildItemListJsonLd } from "@/lib/aeo";

const title = "Supported Social Media Platforms";
const description =
  "Explore 50+ social media, video, streaming, messaging, audio, developer, regional, and website platforms supported on Degepe.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/platforms",
  badge: "PLATFORM DIRECTORY",
  keywords: [
    "supported social media platforms",
    "promote YouTube",
    "promote Instagram",
    "promote TikTok",
    "promote website",
    "Degepe platforms",
  ],
});

const EXTENDED_PLATFORM_GROUPS = [
  {
    group: "Mainstream Social",
    items: ["YouTube", "Instagram", "Facebook", "X", "LinkedIn", "TikTok", "Threads", "Snapchat", "Pinterest", "Reddit", "Bluesky", "Mastodon", "Tumblr", "Quora"],
  },
  {
    group: "Messaging & Communities",
    items: ["Telegram", "WhatsApp Channels", "Discord", "LINE", "WeChat", "Viber Communities"],
  },
  {
    group: "Video & Streaming",
    items: ["Twitch", "Kick", "Vimeo", "Dailymotion", "Rumble", "Bilibili", "Douyin", "Kuaishou"],
  },
  {
    group: "Professional & Creative",
    items: ["GitHub", "GitLab", "Behance", "Dribbble", "Medium", "Substack", "DEV Community", "Hashnode", "Product Hunt", "Stack Overflow"],
  },
  {
    group: "Music, Audio & Podcasts",
    items: ["Spotify", "SoundCloud", "Apple Podcasts", "YouTube Music", "Bandcamp", "Mixcloud", "Audiomack"],
  },
  {
    group: "Regional Platforms",
    items: ["ShareChat", "Moj", "Josh", "Roposo", "Weibo", "Xiaohongshu", "VK", "OK", "Naver Blog", "KakaoStory"],
  },
  {
    group: "Websites & Creator Destinations",
    items: ["Website", "Personal Websites", "Portfolio Websites", "Blogs", "Newsletter Pages", "Link-in-bio Pages", "Business Websites", "Startup Websites", "Creator Storefronts"],
  },
];

function toSlug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default function PlatformsPage() {
  const allPlatforms = EXTENDED_PLATFORM_GROUPS.flatMap((g) => g.items);

  return (
    <LegalPageShell
      title="Supported Platforms Directory"
      subtitle="Browse every social media, streaming, community, audio, regional, and website platform eligible for human-reviewed promotional discovery. Disabled or discontinued platforms remain inactive by default."
      badge="Platform Directory"
    >
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/platforms" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Platforms", path: "/platforms" },
        ])}
      />
      <JsonLd
        data={buildItemListJsonLd({
          name: title,
          description,
          path: "/platforms",
          items: allPlatforms.slice(0, 40).map((name) => ({
            name,
            url: `/platform/${toSlug(name)}`,
          })),
        })}
      />
      <div className="space-y-5">
        {EXTENDED_PLATFORM_GROUPS.map((g) => (
          <section
            key={g.group}
            className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-3"
          >
            <h2 className="flex items-center gap-2 text-sm font-bold text-[var(--fg)]">
              <Globe2 className="h-4 w-4 text-[#2563EB]" />
              {g.group}
            </h2>
            <div className="flex flex-wrap gap-2">
              {g.items.map((item) => (
                <Link
                  key={item}
                  href={`/platform/${toSlug(item)}`}
                  className="rounded-full border border-[var(--border)] bg-[var(--surface-muted)]/60 px-3.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[#2563EB] hover:text-[#2563EB] transition-colors"
                >
                  {item}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </LegalPageShell>
  );
}
