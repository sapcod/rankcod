import type { NextRequest } from "next/server";
import { buildDynamicFaviconSvg, normalizeHex } from "@/lib/og-theme";
import { resolveServerOgTheme } from "@/lib/og-theme-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const colorParam = req.nextUrl.searchParams.get("c");
  const explicitHex = normalizeHex(colorParam);

  let primaryHex = explicitHex;
  if (!primaryHex) {
    const theme = await resolveServerOgTheme({
      tc: req.nextUrl.searchParams.get("tc"),
    });
    primaryHex = theme.primary;
  }

  const svg = buildDynamicFaviconSvg(primaryHex);
  return new Response(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": explicitHex
        ? "public, max-age=86400, s-maxage=604800, immutable"
        : "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
    },
  });
}
