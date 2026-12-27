import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Discover Verified Creators Worldwide",
  description: "Browse and discover verified creators, channels, influencers, and startups across platforms on Degepe.",
  path: "/creators",
  badge: "CREATOR DIRECTORY",
  keywords: ["creator directory", "discover influencers", "verified creators", "Degepe"],
});

export default function CreatorsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
