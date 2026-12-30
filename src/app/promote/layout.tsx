import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildServiceJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Promote Your Profile or Website from $1+";
const description =
  "List your YouTube, Instagram, X, TikTok, or website URL on Degepe leaderboards starting at $1.00 USD (3 months) with free organic discovery included.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/promote",
  badge: "PROMOTE FROM $1+",
  keywords: ["promote YouTube channel", "promote Instagram", "promote website", "paid creator ranking"],
});

export default function PromoteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={buildServiceJsonLd({
          name: title,
          description,
          path: "/promote",
          offers: [
            { name: "Sponsored Leaderboard Entry", price: "1.00", priceCurrency: "USD", description: "Minimum bid for Daily, Weekly, Monthly & 3 Months arenas." },
          ],
        })}
      />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Promote", path: "/promote" },
        ])}
      />
      {children}
    </>
  );
}
