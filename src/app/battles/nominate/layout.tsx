import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

export const metadata = buildPageMetadata({
  title: "Nominate a Creator for Battles",
  description: "Nominate your favorite creators for upcoming free-voting 1v1 Battles and bracket tournaments on Degepe.",
  path: "/battles/nominate",
  badge: "NOMINATE CREATOR",
  variant: "battle",
  keywords: ["nominate creator", "creator battles", "Degepe"],
});

export default function BattleNominateLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Creator Battles", path: "/battles" },
          { name: "Nominate", path: "/battles/nominate" },
        ])}
      />
      {children}
    </>
  );
}
