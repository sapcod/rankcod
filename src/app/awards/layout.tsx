import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Global Creator Awards — Organic & Sponsored Honors";
const description =
  "Celebrate top creators recognized across strictly separated Organic People's Choice and Sponsored leaderboard awards on Degepe.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/awards",
  badge: "CREATOR AWARDS",
  keywords: ["creator awards", "influencer honors", "People's Choice awards", "Degepe"],
});

export default function AwardsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/awards" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Awards", path: "/awards" },
        ])}
      />
      {children}
    </>
  );
}
