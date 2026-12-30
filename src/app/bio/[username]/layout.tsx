import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildProfilePageJsonLd } from "@/lib/aeo";
import { resolveCreatorOgData } from "@/lib/og-data";
import { JsonLd } from "@/components/json-ld";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const data = await resolveCreatorOgData(username);
  const metaPills: string[] = [];
  if (data.linksCount > 0) metaPills.push(`${data.linksCount} Official Link${data.linksCount === 1 ? "" : "s"}`);
  if (data.offersCount > 0) metaPills.push(`${data.offersCount} Product${data.offersCount === 1 ? "" : "s"}`);
  if (data.platforms.length > 0) metaPills.push(data.platforms.slice(0, 3).join(" · "));

  return buildPageMetadata({
    title: data.displayName,
    description: data.bio,
    path: `/bio/${encodeURIComponent(username)}`,
    badge: data.offersCount > 0 ? "CREATOR BIO & STORE" : "CREATOR BIO & LINKS",
    variant: "creator",
    handle: `@${data.handle}`,
    meta: metaPills.length > 0 ? metaPills : ["Official Links", "Digital Store", "Verified"],
    type: "profile",
  });
}

export default async function BioLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const data = await resolveCreatorOgData(username);
  const path = `/bio/${encodeURIComponent(username)}`;

  return (
    <div className={inter.variable}>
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
    </div>
  );
}
