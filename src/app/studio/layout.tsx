import { Inter } from "next/font/google";
import { buildPageMetadata } from "@/lib/seo";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata = buildPageMetadata({
  title: "Creator Studio",
  description: "One link for your content, bookings and sales on Degepe.",
  path: "/studio",
  noIndex: true,
});

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return <div className={inter.variable}>{children}</div>;
}
