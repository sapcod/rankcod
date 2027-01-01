import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import { BRAND } from "@/config/brand";
import { buildOgImageUrl } from "@/lib/seo";
import { buildOrganizationAndSiteGraph } from "@/lib/aeo";
import { JsonLd } from "@/components/json-ld";
import { ThemeProvider } from "@/components/theme-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CookieBanner } from "@/components/cookie-banner";
import { GlobalThemeApplier } from "@/components/global-theme-applier";
import { SiteBackgroundLayer } from "@/components/site-background-layer";
import { AuthModalProvider } from "@/components/auth-modal";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { AppSyncAndUpdate } from "@/components/app-sync-and-update";
import { PushNotificationManager } from "@/components/push-notification-manager";
import { AppLaunchSplash } from "@/components/app-launch-splash";
import { WelcomeGuideModal } from "@/components/welcome-guide-modal";
import { PromoPopupModal } from "@/components/promo-popup-modal";
import { KeyboardViewportGuard } from "@/components/keyboard-viewport-guard";
import { HideOnStudioChrome } from "@/components/creator-studio/studio-chrome-guard";
import "./globals.css";

const DEFAULT_OG_IMAGE = buildOgImageUrl({
  title: `${BRAND.name} — Rank, Vote, Sell & Grow Globally`,
  subtitle: BRAND.description,
  badge: "GLOBAL CREATOR ECOSYSTEM",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1818F5" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1221" },
  ],
};

export const metadata: Metadata = {
  title: {
    default: `${BRAND.name} — ${BRAND.tagline}`,
    template: `%s | ${BRAND.name}`,
  },
  description: BRAND.description,
  applicationName: BRAND.name,
  keywords: [
    "Degepe",
    "creator leaderboard",
    "promote social media",
    "creator battles",
    "free creator voting",
    "People's Choice leaderboard",
    "sell digital products",
    "sell online courses",
    "brand collaborations",
    "influencer marketing platform",
    "promote YouTube channel",
    "promote Instagram profile",
    "promote website",
    "creator growth ecosystem",
    "sponsored leaderboard",
    "creator marketplace",
    "link in bio storefront",
    "media kit builder",
  ],
  authors: [{ name: BRAND.name, url: BRAND.url }],
  creator: BRAND.name,
  publisher: BRAND.name,
  category: "Social Media & Creator Economy",
  referrer: "origin-when-cross-origin",
  metadataBase: new URL(BRAND.url),
  alternates: {
    canonical: BRAND.url,
    types: {
      "application/rss+xml": `${BRAND.url}/feed.xml`,
      "text/plain": `${BRAND.url}/llms.txt`,
    },
  },
  verification: {
    google:
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
      "pEY3CZnmfK6YMk5z2koIv5t4uIOsx_ofj3EbeqPdgxo",
    ...(process.env.NEXT_PUBLIC_YANDEX_VERIFICATION
      ? { yandex: process.env.NEXT_PUBLIC_YANDEX_VERIFICATION }
      : {}),
    other: {
      "msvalidate.01":
        process.env.NEXT_PUBLIC_BING_VERIFICATION ||
        "406543F111B3CCD510A566EA11F729F2",
    },
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: BRAND.name,
  },
  icons: {
    icon: [
      { url: "/favicon.png", sizes: "64x64", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/favicon.png",
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  openGraph: {
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description: BRAND.description,
    url: BRAND.url,
    type: "website",
    locale: "en_US",
    siteName: BRAND.name,
    images: [
      {
        url: DEFAULT_OG_IMAGE,
        width: 1200,
        height: 630,
        alt: `${BRAND.name} — ${BRAND.tagline}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description: BRAND.description,
    images: [DEFAULT_OG_IMAGE],
  },
};

const displayFont = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  variable: "--font-display",
  display: "swap",
});

const STRUCTURED_DATA = buildOrganizationAndSiteGraph();

const THEME_BOOT_SCRIPT = `(function(){try{var raw=localStorage.getItem("crestrank_theme_vars_v1");if(!raw)return;var vars=JSON.parse(raw);var root=document.documentElement;for(var k in vars){if(Object.prototype.hasOwnProperty.call(vars,k)&&typeof vars[k]==="string"){root.style.setProperty(k,vars[k]);}}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={displayFont.variable} suppressHydrationWarning>
      <head>
        <link rel="alternate" type="text/plain" href="/llms.txt" title="LLMs.txt Summary" />
        <link rel="alternate" type="text/plain" href="/llms-full.txt" title="LLMs Full Reference" />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased flex flex-col bg-[var(--bg)] text-[var(--fg)]">
        <JsonLd data={STRUCTURED_DATA} />
        <ThemeProvider>
          <AuthModalProvider>
            <GlobalThemeApplier />
            <KeyboardViewportGuard />
            <SiteBackgroundLayer />
            <HideOnStudioChrome>
              <AppLaunchSplash />
            </HideOnStudioChrome>
            <div id="cr-app-shell" className="relative z-10 flex min-h-screen flex-col">
              <HideOnStudioChrome>
                <SiteHeader />
              </HideOnStudioChrome>
              <main className="flex-1">{children}</main>
              <HideOnStudioChrome>
                <SiteFooter />
              </HideOnStudioChrome>
            </div>
            <HideOnStudioChrome>
              <MobileBottomNav />
              <CookieBanner />
              <WelcomeGuideModal />
              <PromoPopupModal />
            </HideOnStudioChrome>
            <AppSyncAndUpdate />
            <PushNotificationManager />
          </AuthModalProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
