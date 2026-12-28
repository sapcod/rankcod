import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const decoded = decodeURIComponent(username);
  const cleanName = decoded
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");

  return buildPageMetadata({
    title: `${cleanName} — Creator Profile & Rankings`,
    description: `Explore @${decoded}'s verified creator profile, leaderboard rankings, battle history, store & collaboration links on Degepe.`,
    path: `/creator/${encodeURIComponent(username)}`,
    badge: "VERIFIED CREATOR",
    variant: "creator",
    handle: `@${decoded}`,
    meta: ["Live Rankings", "Free Community Votes", "Bio Store & Collabs"],
    type: "profile",
  });
}

export default function CreatorProfileLayout({ children }: { children: React.ReactNode }) {
  return children;
}
