import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Creator Launchpad — Rising Stars & New Apps";
const description =
  "Discover new creators, startups, apps, and daily rising stars featured on the Degepe Launchpad.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/launchpad",
  badge: "LAUNCHPAD",
  keywords: ["creator launchpad", "startup launch", "rising creators", "Degepe"],
});

export default function LaunchpadLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/launchpad" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Launchpad", path: "/launchpad" },
        ])}
      />
      {children}
    </>
  );
}
