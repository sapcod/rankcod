import type { Metadata, Viewport } from "next";
import { BRAND } from "@/config/brand";
import { buildOgImageUrl } from "@/lib/seo";
import { ThemeProvider } from "@/components/theme-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CookieBanner } from "@/components/cookie-banner";
import { GlobalThemeApplier } from "@/components/global-theme-applier";
import { AuthModalProvider } from "@/components/auth-modal";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { AppSyncAndUpdate } from "@/components/app-sync-and-update";
import { PushNotificationManager } from "@/components/push-notification-manager";
import { AppLaunchSplash } from "@/components/app-launch-splash";
import { WelcomeGuideModal } from "@/components/welcome-guide-modal";
import { HideOnStudioChrome } from "@/components/creator-studio/studio-chrome-guard";
import "./globals.css";

const DEFAULT_OG_IMAGE = buildOgImageUrl({
  title: `${BRAND.name} — Rank, Vote & Grow Globally`,
  subtitle: BRAND.description,
  badge: "GLOBAL CREATOR ECOSYSTEM",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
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
  keywords: [
    "Degepe",
    "creator leaderboard",
    "promote social media",
    "creator battles",
    "free creator voting",
    "brand collaborations",
    "influencer marketing platform",
    "promote YouTube channel",
    "promote Instagram profile",
    "promote website",
    "creator growth ecosystem",
    "sponsored leaderboard",
    "creator marketplace",
    "media kit builder",
  ],
  authors: [{ name: BRAND.name, url: BRAND.url }],
  creator: BRAND.name,
  publisher: BRAND.name,
  category: "Social Media & Creator Economy",
  metadataBase: new URL(BRAND.url),
  alternates: {
    canonical: BRAND.url,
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

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${BRAND.url}/#organization`,
      name: BRAND.name,
      url: BRAND.url,
      logo: {
        "@type": "ImageObject",
        url: `${BRAND.url}/icon-512.png`,
        width: 512,
        height: 512,
      },
      contactPoint: {
        "@type": "ContactPoint",
        email: BRAND.supportEmail,
        contactType: "customer support",
      },
    },
    {
      "@type": "WebSite",
      "@id": `${BRAND.url}/#website`,
      url: BRAND.url,
      name: BRAND.name,
      description: BRAND.description,
      publisher: { "@id": `${BRAND.url}/#organization` },
      potentialAction: {
        "@type": "SearchAction",
        target: `${BRAND.url}/creators?q={search_term_string}`,
        "query-input": "required name=search_term_string",
      },
    },
    {
      "@type": "WebApplication",
      name: BRAND.name,
      url: BRAND.url,
      applicationCategory: "SocialNetworkingApplication",
      operatingSystem: "All",
      description: BRAND.description,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
    },
  ],
};

const THEME_BOOT_SCRIPT = `(function(){try{var raw=localStorage.getItem("crestrank_theme_vars_v1");if(!raw)return;var vars=JSON.parse(raw);var root=document.documentElement;for(var k in vars){if(Object.prototype.hasOwnProperty.call(vars,k)&&typeof vars[k]==="string"){root.style.setProperty(k,vars[k]);}}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased flex flex-col bg-[var(--bg)] text-[var(--fg)]">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
        />
        <ThemeProvider>
          <AuthModalProvider>
            <GlobalThemeApplier />
            <HideOnStudioChrome>
              <AppLaunchSplash />
              <SiteHeader />
            </HideOnStudioChrome>
            <main className="flex-1 pb-16 md:pb-0">{children}</main>
            <HideOnStudioChrome>
              <SiteFooter />
              <MobileBottomNav />
              <CookieBanner />
              <WelcomeGuideModal />
              <AppSyncAndUpdate />
              <PushNotificationManager />
            </HideOnStudioChrome>
          </AuthModalProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
