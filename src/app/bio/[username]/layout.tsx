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
  const cleanName = decodeURIComponent(username)
    .split("-")
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
    .join(" ");

  return buildPageMetadata({
    title: `${cleanName} — Link in Bio`,
    description: `All official links, social profiles, and verified badges for ${cleanName} on Degepe.`,
    path: `/bio/${encodeURIComponent(username)}`,
    badge: "LINK IN BIO",
    type: "profile",
  });
}

export default function BioLayout({ children }: { children: React.ReactNode }) {
  return <div className={inter.variable}>{children}</div>;
}
