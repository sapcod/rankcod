import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

export const metadata = buildPageMetadata({
  title: "Challenge a Creator — 1v1 Battle Arena",
  description: "Send a friendly 1v1 creator battle challenge decided 100% by free community votes with zero paid bias.",
  path: "/battles/challenge",
  badge: "CHALLENGE DUEL",
  variant: "battle",
  keywords: ["challenge creator", "1v1 battle", "free voting duel", "Degepe"],
});

export default function BattleChallengeLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Creator Battles", path: "/battles" },
          { name: "Challenge", path: "/battles/challenge" },
        ])}
      />
      {children}
    </>
  );
}
