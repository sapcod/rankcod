import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildServiceJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "Advertise on Degepe — Sponsored Slots & CPC Campaigns";
const description =
  "Reach creators, founders, and engaged audiences through transparent banner placements, inline leaderboard slots, and fraud-protected CPC ad campaigns on Degepe.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/advertise",
  badge: "ADVERTISE WITH US",
  keywords: ["advertise to creators", "creator economy ads", "CPC advertising", "sponsored banners", "Degepe"],
});

export default function AdvertiseLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildServiceJsonLd({ name: title, description, path: "/advertise" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Advertise", path: "/advertise" },
        ])}
      />
      {children}
    </>
  );
}
