import type { Metadata } from "next";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = INITIAL_CATEGORIES.find((c) => c.slug === slug);
  const name =
    cat?.name ??
    slug
      .split("-")
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
      .join(" ");

  return buildPageMetadata({
    title: `${name} Promotion & Discovery`,
    description: `List and promote your ${name} profile or channel globally on Degepe. Start ranking from $1+ with free organic discovery.`,
    path: `/platform/${slug}`,
    badge: `${name.toUpperCase()} HUB`,
    keywords: [`promote ${name}`, `${name} growth`, `${name} leaderboard`, "Degepe"],
  });
}

export default function PlatformSlugLayout({ children }: { children: React.ReactNode }) {
  return children;
}
