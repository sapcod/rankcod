import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Create Account",
  description: "Register your free Degepe account to vote, list profiles, or launch a creator store.",
  path: "/register",
  noIndex: true,
});

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
