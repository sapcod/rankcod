import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Promote Your Profile or Website from $1+",
  description: "List your YouTube, Instagram, X, TikTok, or website URL on Degepe leaderboards starting at $1.00 USD with free organic discovery included.",
  path: "/promote",
  badge: "PROMOTE FROM $1+",
  keywords: ["promote YouTube channel", "promote Instagram", "promote website", "paid creator ranking"],
});

export default function PromoteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
