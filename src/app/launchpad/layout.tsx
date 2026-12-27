import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Creator Launchpad — Rising Stars & New Apps",
  description: "Discover new creators, startups, apps, and daily rising stars featured on the Degepe Launchpad.",
  path: "/launchpad",
  badge: "LAUNCHPAD",
});

export default function LaunchpadLayout({ children }: { children: React.ReactNode }) {
  return children;
}
