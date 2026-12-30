import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Creator Academy — Free Growth Courses & Lessons";
const description =
  "Learn audience growth, monetization, brand deals, content systems, and digital product selling inside Degepe Creator Academy.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/academy",
  badge: "CREATOR ACADEMY",
  keywords: ["creator academy", "creator growth lessons", "influencer education", "Degepe"],
});

export default function AcademyLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/academy" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Creator Academy", path: "/academy" },
        ])}
      />
      {children}
    </>
  );
}
