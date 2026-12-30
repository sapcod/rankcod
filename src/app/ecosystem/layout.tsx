import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Degepe Ecosystem — 18 Connected Creator Modules";
const description =
  "Explore the complete Degepe ecosystem: leaderboards, battles, brand collaborations, launchpad, jobs, media kits, academy, and AI growth tools.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/ecosystem",
  badge: "ECOSYSTEM HUB",
  keywords: ["creator ecosystem", "creator tools", "brand partnerships", "Degepe"],
});

export default function EcosystemLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/ecosystem" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Ecosystem", path: "/ecosystem" },
        ])}
      />
      {children}
    </>
  );
}
