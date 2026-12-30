import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Brands Directory — Creator Sponsorship Partners";
const description =
  "Discover brands running creator campaigns, sponsorships, and verified partnerships with escrow protection and #sponsored transparency on Degepe.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/brands",
  badge: "BRANDS",
  keywords: ["brand collaborations", "sponsor creators", "influencer marketing brands", "Degepe"],
});

export default function BrandsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/brands" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Brands", path: "/brands" },
        ])}
      />
      {children}
    </>
  );
}
