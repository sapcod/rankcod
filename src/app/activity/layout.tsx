import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Live Leaderboard & Platform Activity";
const description =
  "Follow live sponsored bids, community votes, battle results, and newly verified creator listings across Degepe in real time.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/activity",
  badge: "LIVE ACTIVITY",
  keywords: ["live leaderboard activity", "creator updates", "recent bids", "Degepe"],
});

export default function ActivityLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/activity" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Activity", path: "/activity" },
        ])}
      />
      {children}
    </>
  );
}
