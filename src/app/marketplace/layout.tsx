import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Creator Services Marketplace",
  description: "Hire verified creators directly for Reels, YouTube integrations, threads, and sponsorships with transparent pricing and deliverables.",
  path: "/marketplace",
  badge: "MARKETPLACE",
  keywords: ["creator marketplace", "hire influencers", "sponsorship gigs", "Degepe"],
});

export default function MarketplaceLayout({ children }: { children: React.ReactNode }) {
  return children;
}
