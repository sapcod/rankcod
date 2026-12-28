import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { buildPageMetadata } from "@/lib/seo";
import { resolveCreatorOgData } from "@/lib/og-data";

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

export default function BioLayout({ children }: { children: React.ReactNode }) {
  return <div className={inter.variable}>{children}</div>;
}
