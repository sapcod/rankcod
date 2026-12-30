import { buildPageMetadata } from "@/lib/seo";
import { buildBreadcrumbJsonLd } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";

export const metadata = buildPageMetadata({
  title: "Report Abuse, Fraud or Impersonation",
  description:
    "Submit a safety, spam, phishing, copyright, or impersonation report to the Degepe Trust & Safety team for prompt review.",
  path: "/report-abuse",
  badge: "TRUST & SAFETY",
  variant: "legal",
  keywords: ["report abuse", "trust and safety", "impersonation report", "Degepe"],
});

export default function ReportAbuseLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd
        data={buildBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Report Abuse", path: "/report-abuse" },
        ])}
      />
      {children}
    </>
  );
}
