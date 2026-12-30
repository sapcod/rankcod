import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildProfilePageJsonLd } from "@/lib/aeo";
import { resolveCreatorOgData } from "@/lib/og-data";
import { JsonLd } from "@/components/json-ld";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const data = await resolveCreatorOgData(username);
  const metaPills: string[] = [];
  if (data.platformPrimary) metaPills.push(data.platformPrimary);
  if (data.topBidUsd) metaPills.push(`Top Bid ${data.topBidUsd}`);
  if (data.offersCount > 0) metaPills.push(`${data.offersCount} Products`);

  return buildPageMetadata({
    title: data.displayName,
    description: data.bio,
    path: `/creator/${encodeURIComponent(username)}`,
    badge: data.isVerified ? "VERIFIED CREATOR" : "CREATOR PROFILE",
    variant: "creator",
    handle: `@${data.handle}`,
    meta: metaPills.length > 0 ? metaPills : ["Live Rankings", "Free Votes", "Bio Store"],
    type: "profile",
  });
}

export default async function CreatorProfileLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const data = await resolveCreatorOgData(username);
  const path = `/creator/${encodeURIComponent(username)}`;

  return (
    <>
      <JsonLd
        data={buildProfilePageJsonLd({
          handle: data.handle,
          name: data.displayName,
          description: data.bio,
          path,
          image: data.avatarUrl,
          isVerified: data.isVerified,
          platforms: data.platforms,
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Creators", path: "/creators" },
          { name: data.displayName, path },
        ])}
      />
      {children}
    </>
  );
}
