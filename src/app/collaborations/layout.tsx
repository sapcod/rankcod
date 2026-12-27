import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Brand Collaborations & Sponsorships",
  description: "Connect creators with brands for transparent #sponsored partnerships and paid campaigns on Degepe.",
  path: "/collaborations",
  badge: "BRAND COLLABS",
});

export default function CollaborationsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
