import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Creator Agencies & Talent Management Directory";
const description =
  "Explore verified creator agencies managing talent rosters with explicit creator consent, media kits, brand partnerships, and 1%-fee Agency Studio plans on Degepe.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/agencies",
  badge: "AGENCIES",
  keywords: ["creator agencies", "talent management", "influencer agency directory", "Degepe"],
});

export default function AgenciesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/agencies" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Agencies", path: "/agencies" },
        ])}
      />
      {children}
    </>
  );
}
