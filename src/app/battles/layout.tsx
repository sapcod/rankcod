import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Creator Battles — 100% Free Voting Arena",
  description: "Vote 100% free in live 1v1 Creator Battles on Degepe. Zero paid advantage — 1 fair community vote per matchup to crown daily champions.",
  path: "/battles",
  badge: "FREE BATTLES ARENA",
  keywords: ["creator battles", "free voting", "influencer competitions", "Degepe"],
});

export default function BattlesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
