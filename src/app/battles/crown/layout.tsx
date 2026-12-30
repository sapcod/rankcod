import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

export const metadata = buildPageMetadata({
  title: "Weekly & Daily Crown — Battle Standings",
  description: "Track who holds the community-voted Creator Battle Crown across live matchups on Degepe.",
  path: "/battles/crown",
  badge: "BATTLE CROWN",
  variant: "battle",
  keywords: ["battle crown", "creator standings", "free voting", "Degepe"],
});

export default function BattleCrownLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Creator Battles", path: "/battles" },
          { name: "Crown", path: "/battles/crown" },
        ])}
      />
      {children}
    </>
  );
}
