import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Creator Battles — 100% Free Voting Arena";
const description =
  "Vote 100% free in live 1v1 Creator Battles on Degepe. Zero paid advantage — 1 fair community vote per matchup to crown daily champions.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/battles",
  badge: "FREE BATTLES ARENA",
  variant: "battle",
  keywords: ["creator battles", "free voting", "influencer competitions", "Degepe"],
});

export default function BattlesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/battles" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Creator Battles", path: "/battles" },
        ])}
      />
      {children}
    </>
  );
}
