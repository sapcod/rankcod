import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildCollectionPageJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Creator Events, Workshops & Live Meetups";
const description =
  "RSVP to creator workshops, live growth sessions, brand networking meetups, and community webinars hosted on Degepe.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/events",
  badge: "CREATOR EVENTS",
  keywords: ["creator events", "creator workshops", "influencer meetups", "Degepe"],
});

export default function EventsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildCollectionPageJsonLd({ name: title, description, path: "/events" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Events", path: "/events" },
        ])}
      />
      {children}
    </>
  );
}
