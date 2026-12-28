import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}): Promise<Metadata> {
  const { username, slug } = await params;
  const decodedUser = decodeURIComponent(username);
  const productTitle = decodeURIComponent(slug)
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");

  return buildPageMetadata({
    title: productTitle,
    description: `Instant digital access & protected delivery from @${decodedUser} on Degepe.`,
    path: `/bio/${encodeURIComponent(username)}/p/${encodeURIComponent(slug)}`,
    badge: "DIGITAL PRODUCT / COURSE",
    variant: "product",
    handle: `@${decodedUser}`,
    price: "Buy Now",
    meta: ["Instant Access", "Protected Delivery", "Razorpay · Cashfree Ready"],
    type: "article",
  });
}

export default function OfferCheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
