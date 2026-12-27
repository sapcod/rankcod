import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Plans & Pricing — Start from $1+",
  description: "Transparent Degepe pricing for sponsored rankings, CPC ad packages, and creator growth plans.",
  path: "/pricing",
  badge: "PRICING",
});

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return children;
}
