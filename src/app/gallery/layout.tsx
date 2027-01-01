import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Degepe Gallery — Creator Visual Showcase";
const description =
  "Explore Degepe's Pinterest-style masonry gallery featuring creator milestones, battle highlights, campaigns, events, and visual stories in every frame size.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/gallery",
  badge: "GALLERY",
  keywords: [
    "Degepe gallery",
    "creator photo gallery",
    "Pinterest style gallery",
    "creator highlights",
    "event photos",
  ],
});

export default function GalleryLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/gallery" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Gallery", path: "/gallery" },
        ])}
      />
      {children}
    </>
  );
}
