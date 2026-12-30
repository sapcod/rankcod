import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Creator Services Marketplace";
const description =
  "Hire verified creators directly for Reels, YouTube integrations, threads, and sponsorships with transparent pricing and deliverables.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/marketplace",
  badge: "MARKETPLACE",
  keywords: ["creator marketplace", "hire influencers", "sponsorship gigs", "Degepe"],
});

export default function MarketplaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/marketplace" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Marketplace", path: "/marketplace" },
        ])}
      />
      {children}
    </>
  );
}
