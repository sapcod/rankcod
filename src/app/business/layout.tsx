import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Business Console",
  description: "Private Degepe business workspace.",
  path: "/business",
  noIndex: true,
});

export default function BusinessLayout({ children }: { children: React.ReactNode }) {
  return children;
}
