import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Discover Verified Creators Worldwide";
const description =
  "Browse and discover verified creators, channels, influencers, and startups across 32+ platforms on Degepe.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/creators",
  badge: "CREATOR DIRECTORY",
  keywords: ["creator directory", "discover influencers", "verified creators", "Degepe"],
});

export default function CreatorsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/creators" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Creators", path: "/creators" },
        ])}
      />
      {children}
    </>
  );
}
