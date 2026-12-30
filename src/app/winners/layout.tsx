import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Winners Archive — Daily, Weekly, Monthly & 3 Months";
const description =
  "Browse past cycle winners across Degepe's Daily, Weekly, Monthly, and 3 Months leaderboards with transparent Organic vs Sponsored labels.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/winners",
  badge: "WINNERS ARCHIVE",
  variant: "leaderboard",
  keywords: ["leaderboard winners", "past champions", "creator rankings archive", "Degepe"],
});

export default function WinnersLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/winners" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Winners", path: "/winners" },
        ])}
      />
      {children}
    </>
  );
}
