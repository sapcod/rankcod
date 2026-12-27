import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Degepe Ecosystem — 18 Connected Creator Modules",
  description: "Explore the complete Degepe ecosystem: leaderboards, battles, brand collaborations, launchpad, jobs, media kits, academy, and AI growth tools.",
  path: "/ecosystem",
  badge: "ECOSYSTEM HUB",
  keywords: ["creator ecosystem", "creator tools", "brand partnerships", "Degepe"],
});

export default function EcosystemLayout({ children }: { children: React.ReactNode }) {
  return children;
}
