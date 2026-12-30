import type { MetadataRoute } from "next";
import { BRAND } from "@/config/brand";

const BASE = BRAND.url.replace(/\/+$/, "");

const PUBLIC_ALLOW = ["/", "/api/og", "/api/favicon", "/llms.txt", "/llms-full.txt", "/feed.xml"];

const PRIVATE_DISALLOW = [
  "/admin",
  "/admin/",
  "/dashboard",
  "/dashboard/",
  "/studio",
  "/studio/",
  "/staff",
  "/staff/",
  "/brand",
  "/business",
  "/agency",
  "/advertiser",
  "/checkout",
  "/checkout/",
  "/payment/",
  "/account/",
  "/me/",
  "/invoice/",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/api/",
];

const AI_SEARCH_AND_RETRIEVAL_BOTS = [
  "OAI-SearchBot",
  "ChatGPT-User",
  "GPTBot",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "GoogleOther",
  "Applebot",
  "Applebot-Extended",
  "DuckAssistBot",
  "Bingbot",
  "Googlebot",
  "Amazonbot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
        other: {
          "Content-Signal": "search=yes, ai-input=yes, ai-train=yes",
        },
      },
      {
        userAgent: AI_SEARCH_AND_RETRIEVAL_BOTS,
        allow: PUBLIC_ALLOW,
        disallow: PRIVATE_DISALLOW,
      },
    ],
    host: BASE,
    sitemap: `${BASE}/sitemap.xml`,
  };
}
