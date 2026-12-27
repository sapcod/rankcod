import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "All Categories & Social Platforms",
  description: "Browse creator leaderboards across YouTube, Instagram, TikTok, X, LinkedIn, GitHub, Twitch, Spotify, and more.",
  path: "/categories",
  badge: "CATEGORIES",
  keywords: ["social media categories", "YouTube leaderboard", "Instagram creators", "Degepe"],
});

export default function CategoriesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
