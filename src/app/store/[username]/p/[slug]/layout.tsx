import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildProductOrCourseJsonLd } from "@/lib/aeo";
import { resolveProductOgData } from "@/lib/og-data";
import { JsonLd } from "@/components/json-ld";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}): Promise<Metadata> {
  const { username, slug } = await params;
  const prod = await resolveProductOgData(username, slug);

  return buildPageMetadata({
    title: prod.title,
    description: prod.subtitle || prod.description,
    path: `/store/${encodeURIComponent(username)}/p/${encodeURIComponent(slug)}`,
    badge: prod.isCourse ? "ONLINE COURSE" : "DIGITAL PRODUCT",
    variant: "product",
    handle: `@${prod.handle}`,
    price: prod.priceLabel,
    meta: [
      prod.fileCount > 0 ? `${prod.fileCount} File${prod.fileCount === 1 ? "" : "s"}` : "Instant Access",
      prod.isCourse ? "Course Modules" : "Protected Download",
      `by @${prod.handle}`,
    ],
    type: "article",
  });
}

export default async function StoreProductLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ username: string; slug: string }>;
}) {
  const { username, slug } = await params;
  const prod = await resolveProductOgData(username, slug);
  const path = `/store/${encodeURIComponent(username)}/p/${encodeURIComponent(slug)}`;

  return (
    <>
      <JsonLd
        data={buildProductOrCourseJsonLd({
          handle: prod.handle,
          creatorName: prod.creatorName,
          title: prod.title,
          description: prod.description || prod.subtitle,
          path,
          priceMinor: prod.priceMinor,
          currency: prod.currency,
          isCourse: prod.isCourse,
          coverUrl: prod.coverUrl,
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: `${prod.creatorName} Store`, path: `/store/${encodeURIComponent(username)}` },
          { name: prod.title, path },
        ])}
      />
      {children}
    </>
  );
}
