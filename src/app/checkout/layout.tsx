import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Secure Checkout",
  description: "Complete your Degepe sponsorship or digital purchase securely.",
  path: "/checkout",
  noIndex: true,
});

export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
