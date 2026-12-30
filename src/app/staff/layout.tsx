import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Staff Operations Panel",
  description: "Private Degepe moderation and staff workspace.",
  path: "/staff",
  noIndex: true,
});

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return children;
}
