import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Trending Creators & Rising Channels",
  description: "See the fastest-rising creators, profiles, and websites trending right now on Degepe.",
  path: "/trending",
  badge: "TRENDING NOW",
});

export default function TrendingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
