import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Compare Creators — Growth Score & Audience Metrics";
const description =
  "Compare creators side-by-side by category, platform, verified ownership, and Growth Score (where paid spend counts for 0%) on Degepe.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/compare",
  badge: "COMPARE CREATORS",
  keywords: ["compare creators", "creator growth score", "influencer comparison", "Degepe"],
});

export default function CompareLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/compare" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Compare Creators", path: "/compare" },
        ])}
      />
      {children}
    </>
  );
}
