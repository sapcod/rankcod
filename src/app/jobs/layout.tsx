import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Creator Jobs & Freelance Gigs",
  description: "Find video editing, growth, sponsorship, and creator-economy roles on Degepe.",
  path: "/jobs",
  badge: "JOBS & GIGS",
});

export default function JobsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
