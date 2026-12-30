import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { resolveCreatorOgData } from "@/lib/og-data";
import { JsonLd } from "@/components/json-ld";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const data = await resolveCreatorOgData(username);
  return buildPageMetadata({
    title: `${data.displayName} — Official Store`,
    description: `Browse and buy digital products, templates, and online courses directly from ${data.displayName} (@${data.handle}) on Degepe.`,
    path: `/store/${encodeURIComponent(username)}`,
    badge: "CREATOR STORE",
    variant: "sell",
    handle: `@${data.handle}`,
    meta: [
      data.offersCount > 0 ? `${data.offersCount} Products` : "Digital Store",
      "Instant Delivery",
      "Verified Checkout",
    ],
  });
}

export default async function StoreLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const data = await resolveCreatorOgData(username);
  const path = `/store/${encodeURIComponent(username)}`;

  return (
    <>
      <JsonLd
        data={buildCollectionPageJsonLd({
          name: `${data.displayName} — Official Digital Store`,
          description: data.bio,
          path,
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: data.displayName, path: `/bio/${encodeURIComponent(username)}` },
          { name: "Store", path },
        ])}
      />
      {children}
    </>
  );
}
