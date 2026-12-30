import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Creator Challenges — Community Contests & Submissions";
const description =
  "Join live creative challenges, submit your best work, earn community recognition, and climb organic rankings on Degepe.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/challenges",
  badge: "CHALLENGES",
  keywords: ["creator challenges", "content contests", "community competitions", "Degepe"],
});

export default function ChallengesLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/challenges" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Challenges", path: "/challenges" },
        ])}
      />
      {children}
    </>
  );
}
