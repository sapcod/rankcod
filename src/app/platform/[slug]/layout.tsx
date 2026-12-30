import type { Metadata } from "next";
import { INITIAL_CATEGORIES } from "@/data/catalog";
import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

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

export default async function PlatformSlugLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = INITIAL_CATEGORIES.find((c) => c.slug === slug);
  const name =
    cat?.name ??
    slug
      .split("-")
      .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
      .join(" ");
  const path = `/platform/${slug}`;

  return (
    <>
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: `${name} Promotion & Discovery`,
          description: `List and promote your ${name} profile or channel globally on Degepe.`,
          path,
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Platforms", path: "/platforms" },
          { name, path },
        ])}
      />
      {children}
    </>
  );
}
