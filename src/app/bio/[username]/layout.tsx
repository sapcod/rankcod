import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { buildPageMetadata } from "@/lib/seo";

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
  const decoded = decodeURIComponent(username);
  const cleanName = decoded
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");

  return buildPageMetadata({
    title: `${cleanName} — Store & Link in Bio`,
    description: `Shop digital products & courses, explore official links, and verify ownership for @${decoded} on Degepe.`,
    path: `/bio/${encodeURIComponent(username)}`,
    badge: "BIO STOREFRONT",
    variant: "creator",
    handle: `@${decoded}`,
    meta: ["Digital Products & Courses", "Official Links", "Verified Store"],
    type: "profile",
  });
}

export default function BioLayout({ children }: { children: React.ReactNode }) {
  return <div className={inter.variable}>{children}</div>;
}
