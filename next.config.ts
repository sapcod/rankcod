import type { NextConfig } from "next";

const NOINDEX_HEADER = [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }];

const NOINDEX_SOURCES = [
  "/admin/:path*",
  "/dashboard/:path*",
  "/studio/:path*",
  "/staff/:path*",
  "/brand/:path*",
  "/business/:path*",
  "/agency/:path*",
  "/advertiser/:path*",
  "/checkout/:path*",
  "/payment/:path*",
  "/account/:path*",
  "/me/:path*",
  "/invoice/:path*",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/api/v1/:path*",
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  experimental: {
    optimizePackageImports: ["lucide-react"],
  },
  images: {
    unoptimized: true,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        source: "/backgrounds/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=31536000, immutable" },
        ],
      },
      {
        source: "/(products|campaigns|dev-fixture|banners)/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/:file(favicon\\.png|icon-192\\.png|icon-512\\.png|apple-touch-icon\\.png|degepe-logo-uploaded\\.png|degepe-logo-square\\.png)",
        headers: [
          { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
        ],
      },
      ...NOINDEX_SOURCES.map((source) => ({
        source,
        headers: NOINDEX_HEADER,
      })),
    ];
  },
};

export default nextConfig;
