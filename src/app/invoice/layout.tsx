import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Invoice",
  description: "Private Degepe transaction invoice.",
  path: "/invoice",
  noIndex: true,
});

export default function InvoiceLayout({ children }: { children: React.ReactNode }) {
  return children;
}
