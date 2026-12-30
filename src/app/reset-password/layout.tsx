import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Set New Password",
  description: "Complete your Degepe password reset.",
  path: "/reset-password",
  noIndex: true,
});

export default function ResetPasswordLayout({ children }: { children: React.ReactNode }) {
  return children;
}
