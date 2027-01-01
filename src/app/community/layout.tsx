import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Creator Community — Connect, Discuss & Collaborate";
const description =
  "Join Degepe's moderated, compliance-ready creator community with topic channels, polls, threaded discussions, showcase wins, creator badges, and fan clubs.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/community",
  badge: "COMMUNITY",
  keywords: [
    "creator community",
    "influencer forum",
    "creator discussions",
    "creator collaborations",
    "fan clubs",
    "Degepe community",
  ],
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
