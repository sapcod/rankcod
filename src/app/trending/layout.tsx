import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Trending Creators & Rising Channels";
const description =
  "See the fastest-rising creators, profiles, and websites trending organically right now on Degepe — separate from paid spend.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/trending",
  badge: "TRENDING NOW",
  keywords: ["trending creators", "rising channels", "organic discovery", "Degepe"],
});

export default function TrendingLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/trending" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Trending", path: "/trending" },
        ])}
      />
      {children}
    </>
  );
}
