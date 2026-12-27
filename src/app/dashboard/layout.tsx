import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Creator Dashboard",
  description: "Private Degepe creator dashboard.",
  path: "/dashboard",
  noIndex: true,
});

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return children;
}
