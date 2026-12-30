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
  const description =
    cat?.description ??
    `Discover top ${name} creators, channels, and communities on Degepe. Vote free and promote your profile from $1+.`;

  return buildPageMetadata({
    title: `Top ${name} Creators & Leaderboard`,
    description,
    path: `/categories/${slug}`,
    badge: `${name.toUpperCase()} LEADERBOARD`,
    keywords: [name, `${name} creators`, `best ${name} channels`, "Degepe"],
  });
}

export default async function CategorySlugLayout({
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
  const description =
    cat?.description ??
    `Discover top ${name} creators, channels, and communities on Degepe.`;
  const path = `/categories/${slug}`;

  return (
    <>
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: `Top ${name} Creators & Leaderboard`,
          description,
          path,
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Categories", path: "/categories" },
          { name, path },
        ])}
      />
      {children}
    </>
  );
}
