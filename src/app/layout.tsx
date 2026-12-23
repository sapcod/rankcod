import type { Metadata } from "next";
import { BRAND } from "@/config/brand";
import { ThemeProvider } from "@/components/theme-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CookieBanner } from "@/components/cookie-banner";
import { GlobalThemeApplier } from "@/components/global-theme-applier";
import { AuthModalProvider } from "@/components/auth-modal";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: `${BRAND.name} — ${BRAND.tagline}`,
    template: `%s | ${BRAND.name}`,
  },
  description: BRAND.description,
  metadataBase: new URL(BRAND.url),
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/degepe-logo.png",
    shortcut: "/degepe-logo.png",
    apple: "/degepe-logo.png",
  },
  openGraph: {
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description: BRAND.description,
    type: "website",
    siteName: BRAND.name,
    images: [{ url: "/degepe-logo.png", alt: BRAND.name }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description: BRAND.description,
    images: ["/degepe-logo.png"],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased flex flex-col bg-[var(--bg)] text-[var(--fg)]">
        <ThemeProvider>
          <AuthModalProvider>
            <GlobalThemeApplier />
            <SiteHeader />
            <main className="flex-1 pb-16 md:pb-0">{children}</main>
            <SiteFooter />
            <MobileBottomNav />
            <CookieBanner />
          </AuthModalProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
