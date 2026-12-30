import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Creator Community & Fan Clubs";
const description =
  "Read creator stories, follow community discussions, and join fan clubs supporting rising talent on Degepe.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/community",
  badge: "COMMUNITY",
  keywords: ["creator community", "fan clubs", "creator stories", "Degepe"],
});

export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/community" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Community", path: "/community" },
        ])}
      />
      {children}
    </>
  );
}
