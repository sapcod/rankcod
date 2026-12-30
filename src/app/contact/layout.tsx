import { buildPageMetadata } from "@/lib/seo";
import { BRAND } from "@/config/brand";
import { buildBreadcrumbJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

export const metadata = buildPageMetadata({
  title: `Contact ${BRAND.name} Support & Grievance Desk`,
  description: `Reach ${BRAND.name} support (${BRAND.supportEmail}) for sponsorship inquiries, billing help, data/privacy requests, partnerships, or grievance resolution.`,
  path: "/contact",
  badge: "CONTACT SUPPORT",
  variant: "legal",
  keywords: ["contact Degepe", "Degepe support", "grievance desk", BRAND.supportEmail],
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ])}
      />
      {children}
    </>
  );
}
