import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Hall of Fame — Top Creators & Cycle Champions";
const description =
  "Explore the Degepe Hall of Fame recognizing standout Organic People's Choice favorites and Sponsored leaderboard champions separately.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/hall-of-fame",
  badge: "HALL OF FAME",
  variant: "leaderboard",
  keywords: ["creator hall of fame", "top creators archive", "Degepe winners"],
});

export default function HallOfFameLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/hall-of-fame" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Hall of Fame", path: "/hall-of-fame" },
        ])}
      />
      {children}
    </>
  );
}
