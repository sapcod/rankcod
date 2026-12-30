import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Advertiser Console",
  description: "Private Degepe advertiser workspace.",
  path: "/advertiser",
  noIndex: true,
});

export default function AdvertiserLayout({ children }: { children: React.ReactNode }) {
  return children;
}
