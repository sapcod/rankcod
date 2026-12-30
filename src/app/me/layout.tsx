import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "My Purchases",
  description: "Access your purchased digital downloads, courses, and receipts on Degepe.",
  path: "/me/purchases",
  noIndex: true,
});

export default function MeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
