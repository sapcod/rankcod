import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd, buildServiceJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

const title = "AI Creator Assistant — 6 Growth & Content Tools";
const description =
  "Generate creator bios, pitch emails, hooks, campaign briefs, collaboration ideas, and growth plans with the Degepe AI Creator Assistant.";

export const metadata = buildPageMetadata({
  title,
  description,
  path: "/ai-assistant",
  badge: "AI ASSISTANT",
  keywords: ["AI creator assistant", "creator bio generator", "brand pitch generator", "Degepe"],
});

export default function AiAssistantLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={buildServiceJsonLd({ name: title, description, path: "/ai-assistant" })} />
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "AI Assistant", path: "/ai-assistant" },
        ])}
      />
      {children}
    </>
  );
}
