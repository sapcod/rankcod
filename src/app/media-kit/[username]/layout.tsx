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

  return buildPageMetadata({
    title: `${data.displayName} — Official Media Kit`,
    description: `Live audience metrics, growth score, and brand collaboration media kit for ${data.displayName} (@${data.handle}) on Degepe.`,
    path: `/media-kit/${encodeURIComponent(username)}`,
    badge: "MEDIA KIT",
    variant: "creator",
    handle: `@${data.handle}`,
    type: "profile",
  });
}

export default async function MediaKitLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const data = await resolveCreatorOgData(username);
  const path = `/media-kit/${encodeURIComponent(username)}`;

  return (
    <>
      <JsonLd
        data={buildProfilePageJsonLd({
          handle: data.handle,
          name: data.displayName,
          description: `Official brand collaboration media kit for ${data.displayName}.`,
          path,
          image: data.avatarUrl,
          isVerified: data.isVerified,
          platforms: data.platforms,
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: data.displayName, path: `/creator/${encodeURIComponent(username)}` },
          { name: "Media Kit", path },
        ])}
      />
      {children}
    </>
  );
}
