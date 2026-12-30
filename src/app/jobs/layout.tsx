import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Creator Jobs & Freelance Gigs";
const description = "Find video editing, growth, sponsorship, and creator-economy roles on Degepe.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/jobs",
  badge: "JOBS & GIGS",
  keywords: ["creator jobs", "video editing gigs", "freelance creator roles", "Degepe"],
});

export default function JobsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/jobs" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Jobs & Gigs", path: "/jobs" },
        ])}
      />
      {children}
    </>
  );
}
