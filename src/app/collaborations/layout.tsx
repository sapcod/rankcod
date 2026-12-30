import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Brand Collaborations & Sponsorships";
const description =
  "Connect creators with brands for transparent #sponsored partnerships and paid campaigns on Degepe.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/collaborations",
  badge: "BRAND COLLABS",
  keywords: ["brand collaborations", "creator sponsorships", "influencer campaigns", "Degepe"],
});

export default function CollaborationsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/collaborations" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Collaborations", path: "/collaborations" },
        ])}
      />
      {children}
    </>
  );
}
