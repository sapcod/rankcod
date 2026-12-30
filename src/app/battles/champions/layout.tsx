import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

export const metadata = buildPageMetadata({
  title: "Battle Champions — Past Free-Vote Winners",
  description: "Archive of creators crowned champions in Degepe's 100% free community-voted 1v1 Battles and tournaments.",
  path: "/battles/champions",
  badge: "BATTLE CHAMPIONS",
  variant: "battle",
  keywords: ["battle champions", "creator winners", "Degepe"],
});

export default function BattleChampionsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Creator Battles", path: "/battles" },
          { name: "Champions", path: "/battles/champions" },
        ])}
      />
      {children}
    </>
  );
}
