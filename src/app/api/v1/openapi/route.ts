import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    openapi: "3.1.0",
    info: {
      title: "Degepe Creator Economy API",
      version: "1.0.0",
      description:
        "REST API documentation for Degepe (www.degepe.com) by SapCod Innovation Lab. Sensitive mutations require authenticated server sessions and verified webhook signatures.",
    },
    servers: [{ url: "/api/v1" }],
    paths: {
      "/health": {
        get: {
          summary: "System & integration configuration health check",
          responses: { "200": { description: "Healthy response with integration flags" } },
        },
      },
      "/fx/rates": {
        get: {
          summary: "Cached live USD exchange rates (10m TTL)",
          responses: { "200": { description: "Exchange rate map keyed by ISO currency code" } },
        },
      },
      "/media/upload": {
        post: {
          summary: "Validate, strip EXIF/GPS, and optimize image upload to WebP",
          responses: { "200": { description: "Optimized image metadata and URL" } },
        },
      },
      "/social/avatar": {
        get: {
          summary: "SSRF-safe public social profile avatar resolver",
          responses: { "200": { description: "Resolved avatar URL or null" } },
        },
      },
      "/social/verify-ownership": {
        post: {
          summary: "Verify CR-XXXXX ownership code in public bio or HTML meta tag",
          responses: { "200": { description: "Ownership verification result" } },
        },
      },
    },
  });
}
