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
    title: `${cleanName} — Official Media Kit`,
    description: `Live audience metrics, growth score, and brand collaboration media kit for ${cleanName} on Degepe.`,
    path: `/media-kit/${encodeURIComponent(username)}`,
    badge: "MEDIA KIT",
    type: "profile",
  });
}

export default function MediaKitLayout({ children }: { children: React.ReactNode }) {
  return children;
}
