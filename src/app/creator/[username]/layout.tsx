import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const cleanName = decodeURIComponent(username)
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");

  return buildPageMetadata({
    title: `${cleanName} — Creator Profile & Rankings`,
    description: `Explore ${cleanName}'s verified creator profile, leaderboard rankings, battle history, and collaboration links on Degepe.`,
    path: `/creator/${encodeURIComponent(username)}`,
    badge: "VERIFIED CREATOR",
    type: "profile",
  });
}

export default function CreatorProfileLayout({ children }: { children: React.ReactNode }) {
  return children;
}
