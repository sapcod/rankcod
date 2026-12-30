import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Brand Workspace",
  description: "Private Degepe brand campaign and ads workspace.",
  path: "/brand",
  noIndex: true,
});

export default function BrandLayout({ children }: { children: React.ReactNode }) {
  return children;
}
