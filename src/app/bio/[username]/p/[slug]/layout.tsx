import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo";
import { resolveProductOgData } from "@/lib/og-data";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string; slug: string }>;
}): Promise<Metadata> {
  const { username, slug } = await params;
  const prod = await resolveProductOgData(username, slug);

  return buildPageMetadata({
    title: prod.title,
    description: prod.subtitle || prod.description,
    path: `/bio/${encodeURIComponent(username)}/p/${encodeURIComponent(slug)}`,
    badge: prod.isCourse ? "ONLINE COURSE" : "DIGITAL PRODUCT",
    variant: "product",
    handle: `@${prod.handle}`,
    price: prod.priceLabel,
    meta: [
      prod.fileCount > 0 ? `${prod.fileCount} File${prod.fileCount === 1 ? "" : "s"}` : "Instant Access",
      prod.isCourse ? "Course Modules" : "Protected Download",
      `by @${prod.handle}`,
    ],
    type: "article",
  });
}

export default function OfferCheckoutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
