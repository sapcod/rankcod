import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

export const metadata = buildPageMetadata({
  title: "Creator Tournaments & Bracket Contests",
  description: "Follow live knockout brackets and multi-round Creator Tournaments powered by 100% free community votes on Degepe.",
  path: "/battles/tournaments",
  badge: "TOURNAMENTS",
  variant: "battle",
  keywords: ["creator tournaments", "bracket contest", "free community voting", "Degepe"],
});

export default function BattleTournamentsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Creator Battles", path: "/battles" },
          { name: "Tournaments", path: "/battles/tournaments" },
        ])}
      />
      {children}
    </>
  );
}
