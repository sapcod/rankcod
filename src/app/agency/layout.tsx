import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Agency Workspace",
  description: "Private Degepe agency roster and campaign workspace.",
  path: "/agency",
  noIndex: true,
});

export default function AgencyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
