import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildServiceJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Plans & Pricing — Start from $1+";
const description =
  "Transparent Degepe pricing for 3-month ($1+ USD) sponsored rankings, CPC ad packages, and Creator Studio plans (Free 5%, Pro ₹299/mo 2%, Agency ₹999/mo 1%).";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/pricing",
  badge: "PRICING",
  keywords: ["Degepe pricing", "sponsored leaderboard cost", "creator store fees", "influencer promotion pricing"],
});

export default function PricingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={buildServiceJsonLd({
          name: "Degepe Sponsorship & Creator Studio Pricing",
          description,
          path: "/pricing",
          offers: [
            { name: "3 Months Sponsored Listing", price: "1.00", priceCurrency: "USD", description: "Minimum entry for 90-day sponsored leaderboard listing." },
            { name: "Creator Studio Free", price: "0", priceCurrency: "INR", description: "Up to 3 active offers, 5% platform fee." },
            { name: "Creator Pro", price: "299", priceCurrency: "INR", description: "Unlimited offers, 2% platform fee." },
            { name: "Agency Studio", price: "999", priceCurrency: "INR", description: "Up to 10 consenting creators, 1% platform fee." },
          ],
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Pricing", path: "/pricing" },
        ])}
      />
      {children}
    </>
  );
}
