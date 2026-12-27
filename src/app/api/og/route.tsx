import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

function sanitizeHex(raw: string | null): string {
  if (!raw) return "#1818F5";
  const cleaned = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned;
  return "#1818F5";
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const title = (searchParams.get("title") || "Rank, Vote & Grow Globally").slice(0, 90);
  const subtitle = (
    searchParams.get("subtitle") ||
    "Promote social profiles, channels, apps, and websites from $1+. Free fair voting, creator battles & brand deals."
  ).slice(0, 150);
  const badge = (searchParams.get("badge") || "DEGEPE • GLOBAL ECOSYSTEM").slice(0, 42).toUpperCase();
  const accent = sanitizeHex(searchParams.get("accent"));

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          backgroundColor: "#0B1221",
          backgroundImage: `radial-gradient(circle at 88% 14%, ${accent}55 0%, transparent 48%), radial-gradient(circle at 12% 92%, ${accent}33 0%, transparent 42%)`,
          color: "#FFFFFF",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Top Row: Brand Mark + Dynamic Badge */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "60px",
                height: "60px",
                borderRadius: "16px",
                backgroundColor: accent,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "38px",
                fontWeight: 900,
                color: "#FFFFFF",
                boxShadow: `0 12px 32px ${accent}66`,
              }}
            >
              d
            </div>
            <div style={{ fontSize: "40px", fontWeight: 900, letterSpacing: "-0.04em", color: "#FFFFFF" }}>
              degepe
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 22px",
              borderRadius: "999px",
              border: `1.5px solid ${accent}`,
              backgroundColor: `${accent}26`,
              fontSize: "17px",
              fontWeight: 800,
              letterSpacing: "0.06em",
              color: "#E0E7FF",
            }}
          >
            {badge}
          </div>
        </div>

        {/* Center Content: Dynamic Title & Subtitle */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px", maxWidth: "980px" }}>
          <div
            style={{
              fontSize: title.length > 52 ? "50px" : "62px",
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              color: "#FFFFFF",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "24px",
              fontWeight: 500,
              lineHeight: 1.4,
              color: "#CBD5E1",
            }}
          >
            {subtitle}
          </div>
        </div>

        {/* Bottom Row: Value Pills + Domain */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            paddingTop: "24px",
            borderTop: "1px solid rgba(255,255,255,0.14)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: "10px",
                backgroundColor: "rgba(255,255,255,0.09)",
                fontSize: "18px",
                fontWeight: 700,
                color: "#F8FAFC",
              }}
            >
              Rank from $1+
            </div>
            <div
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: "10px",
                backgroundColor: "rgba(16,185,129,0.18)",
                fontSize: "18px",
                fontWeight: 700,
                color: "#6EE7B7",
              }}
            >
              100% Free Voting
            </div>
            <div
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: "10px",
                backgroundColor: "rgba(124,58,237,0.22)",
                fontSize: "18px",
                fontWeight: 700,
                color: "#DDD6FE",
              }}
            >
              Verified Creators
            </div>
          </div>

          <div style={{ fontSize: "22px", fontWeight: 800, color: "#93C5FD" }}>
            www.degepe.com
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      },
    }
  );
}
