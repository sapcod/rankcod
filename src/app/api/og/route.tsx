import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { getOgBrandLogos } from "@/lib/og-logo";

export const runtime = "nodejs";

type OgVariant =
  | "default"
  | "sell"
  | "product"
  | "creator"
  | "leaderboard"
  | "battle"
  | "legal";

interface VariantTheme {
  accent: string;
  accentSoft: string;
  bgEnd: string;
  defaultBadge: string;
  defaultPills: string[];
  cardLabel: string;
  cardValue: string;
  cardSub: string;
}

const VARIANT_THEMES: Record<OgVariant, VariantTheme> = {
  default: {
    accent: "#1818F5",
    accentSoft: "rgba(24,24,245,0.22)",
    bgEnd: "#111A33",
    defaultBadge: "GLOBAL CREATOR ECOSYSTEM",
    defaultPills: ["Sell Products & Courses", "6 Mo $1+ · 1 Yr $2+", "Free People's Choice"],
    cardLabel: "ALL-IN-ONE PLATFORM",
    cardValue: "degepe",
    cardSub: "Promote · Sell · Vote Free",
  },
  sell: {
    accent: "#EA580C",
    accentSoft: "rgba(234,88,12,0.24)",
    bgEnd: "#1F130D",
    defaultBadge: "CREATOR COMMERCE",
    defaultPills: ["PDFs & Templates", "Online Courses", "5% Free · 2% Pro · 1% Agency"],
    cardLabel: "CREATOR NET SHARE",
    cardValue: "95%–99%",
    cardSub: "Instant Digital Delivery",
  },
  product: {
    accent: "#EA580C",
    accentSoft: "rgba(234,88,12,0.24)",
    bgEnd: "#1E1410",
    defaultBadge: "DIGITAL PRODUCT / COURSE",
    defaultPills: ["Instant Access", "Protected Download", "Razorpay · Cashfree Ready"],
    cardLabel: "FEATURED OFFER",
    cardValue: "Instant",
    cardSub: "Verified Creator Store",
  },
  creator: {
    accent: "#0D9488",
    accentSoft: "rgba(13,148,136,0.22)",
    bgEnd: "#0C1C1F",
    defaultBadge: "VERIFIED CREATOR",
    defaultPills: ["Bio Storefront", "Free Voting", "Direct Brand Deals"],
    cardLabel: "CREATOR PROFILE",
    cardValue: "LIVE",
    cardSub: "Links · Store · Rankings",
  },
  leaderboard: {
    accent: "#2563EB",
    accentSoft: "rgba(37,99,235,0.24)",
    bgEnd: "#0D1730",
    defaultBadge: "LIVE LEADERBOARD",
    defaultPills: ["6 Mo Default ($1+)", "1 Yr Layout ($2+)", "Max #1 Hold: 1 Day"],
    cardLabel: "SPONSORED ARENA",
    cardValue: "Top 50",
    cardSub: "Auto-shifts to Free on expiry",
  },
  battle: {
    accent: "#E11D48",
    accentSoft: "rgba(225,29,72,0.24)",
    bgEnd: "#220E19",
    defaultBadge: "1V1 CREATOR BATTLE",
    defaultPills: ["100% Free Voting", "Zero Paid Bias", "Live Crowd Crown"],
    cardLabel: "ARENA DUEL",
    cardValue: "VS",
    cardSub: "Fair Community Votes",
  },
  legal: {
    accent: "#059669",
    accentSoft: "rgba(5,150,105,0.22)",
    bgEnd: "#0B1B17",
    defaultBadge: "TRUST & COMPLIANCE",
    defaultPills: ["Global Compliance", "Razorpay · Cashfree Ready", "support@degepe.com"],
    cardLabel: "VERIFIED POLICY",
    cardValue: "100%",
    cardSub: "Transparent & Audited",
  },
};

function sanitizeHex(raw: string | null, fallback: string): string {
  if (!raw) return fallback;
  const cleaned = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(cleaned)) return cleaned;
  return fallback;
}

function sanitizeVariant(raw: string | null): OgVariant {
  const v = (raw || "").toLowerCase().trim();
  if (v in VARIANT_THEMES) return v as OgVariant;
  return "default";
}

function safeDisplayPath(raw: string | null): string {
  if (!raw) return "www.degepe.com";
  const cleaned = raw.replace(/^https?:\/\/(www\.)?degepe\.com/i, "").trim();
  if (!cleaned || cleaned === "/") return "www.degepe.com";
  return `www.degepe.com${cleaned.startsWith("/") ? cleaned : `/${cleaned}`}`.slice(0, 56);
}

function getInitials(text: string): string {
  return text
    .replace(/^@/, "")
    .split(/[\s\-_]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "DG";
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const variant = sanitizeVariant(searchParams.get("variant"));
  const theme = VARIANT_THEMES[variant];

  const title = (searchParams.get("title") || "Rank, Vote, Sell & Grow Globally").slice(0, 88);
  const subtitle = (
    searchParams.get("subtitle") ||
    "Sell digital products & courses, sponsor profiles for 6 months ($1+) or 1 year ($2+), and discover verified creators worldwide."
  ).slice(0, 145);
  const badge = (searchParams.get("badge") || theme.defaultBadge).slice(0, 38).toUpperCase();
  const accent = sanitizeHex(searchParams.get("accent"), theme.accent);
  const handle = (searchParams.get("handle") || "").trim().slice(0, 34);
  const price = (searchParams.get("price") || "").trim().slice(0, 24);
  const displayPath = safeDisplayPath(searchParams.get("path"));
  const initials = (searchParams.get("initials") || getInitials(handle || title)).slice(0, 3).toUpperCase();

  const metaParam = searchParams.get("meta");
  const pills = metaParam
    ? metaParam
        .split("|")
        .map((s) => s.trim().slice(0, 30))
        .filter(Boolean)
        .slice(0, 3)
    : theme.defaultPills;

  const { wordmarkWhiteDataUrl, iconDataUrl } = await getOgBrandLogos();

  const showCreatorBadge = variant === "creator" || Boolean(handle);
  const cardTopLabel = price ? "PRICE / PLAN" : showCreatorBadge ? "CREATOR" : theme.cardLabel;
  const cardMainValue = price || (showCreatorBadge ? initials : theme.cardValue);
  const cardSubLabel = handle ? (handle.startsWith("@") ? handle : `@${handle}`) : theme.cardSub;

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "48px 56px",
          backgroundColor: "#0B1221",
          backgroundImage: `radial-gradient(circle at 90% 10%, ${accent}52 0%, transparent 45%), radial-gradient(circle at 8% 92%, ${accent}2E 0%, transparent 42%), linear-gradient(135deg, #0B1221 0%, ${theme.bgEnd} 100%)`,
          color: "#FFFFFF",
          fontFamily: "system-ui, -apple-system, sans-serif",
          position: "relative",
        }}
      >
        {/* Top Row: Real Company Logo + Variant Badge */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            {iconDataUrl && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "52px",
                  height: "52px",
                  borderRadius: "14px",
                  backgroundColor: "rgba(255,255,255,0.10)",
                  border: `1.5px solid ${accent}88`,
                  padding: "6px",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={iconDataUrl} alt="" width={40} height={40} style={{ width: "40px", height: "40px" }} />
              </div>
            )}
            {wordmarkWhiteDataUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={wordmarkWhiteDataUrl}
                alt="Degepe"
                height={44}
                style={{ height: "44px", width: "auto", objectFit: "contain" }}
              />
            ) : (
              <div style={{ fontSize: "40px", fontWeight: 900, letterSpacing: "-0.04em", color: "#FFFFFF" }}>
                degepe
              </div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 22px",
              borderRadius: "999px",
              border: `1.5px solid ${accent}`,
              backgroundColor: `${accent}30`,
              fontSize: "16px",
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: "#F8FAFC",
            }}
          >
            {badge}
          </div>
        </div>

        {/* Center Row: Dynamic Content Left + Premium Highlight Card Right */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "36px",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "18px", flex: 1, maxWidth: "770px" }}>
            <div
              style={{
                fontSize: title.length > 56 ? "44px" : title.length > 34 ? "52px" : "60px",
                fontWeight: 900,
                lineHeight: 1.07,
                letterSpacing: "-0.03em",
                color: "#FFFFFF",
              }}
            >
              {title}
            </div>
            <div
              style={{
                fontSize: "22px",
                fontWeight: 500,
                lineHeight: 1.4,
                color: "#CBD5E1",
              }}
            >
              {subtitle}
            </div>
          </div>

          {/* Premium Side Showcase Card */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: "256px",
              height: "240px",
              borderRadius: "28px",
              border: `1.5px solid ${accent}99`,
              backgroundColor: "rgba(255,255,255,0.06)",
              boxShadow: `0 24px 60px rgba(0,0,0,0.45)`,
              padding: "24px",
              gap: "12px",
              textAlign: "center",
              flexShrink: 0,
            }}
          >
            <div
              style={{
                fontSize: "13px",
                fontWeight: 800,
                letterSpacing: "0.1em",
                color: "#94A3B8",
              }}
            >
              {cardTopLabel}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: showCreatorBadge && !price ? "999px" : "20px",
                width: showCreatorBadge && !price ? "96px" : "100%",
                height: showCreatorBadge && !price ? "96px" : "86px",
                backgroundColor: accent,
                fontSize: cardMainValue.length > 6 ? "34px" : "46px",
                fontWeight: 900,
                color: "#FFFFFF",
                letterSpacing: "-0.03em",
              }}
            >
              {cardMainValue}
            </div>
            <div
              style={{
                fontSize: "17px",
                fontWeight: 700,
                color: "#E2E8F0",
                maxWidth: "212px",
              }}
            >
              {cardSubLabel}
            </div>
          </div>
        </div>

        {/* Bottom Row: Dynamic Pills + Exact Share URL */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            paddingTop: "22px",
            borderTop: "1px solid rgba(255,255,255,0.14)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {pills.map((pill, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  padding: "8px 18px",
                  borderRadius: "10px",
                  backgroundColor:
                    i === 0
                      ? `${accent}36`
                      : i === 1
                        ? "rgba(16,185,129,0.20)"
                        : "rgba(255,255,255,0.09)",
                  border:
                    i === 0
                      ? `1px solid ${accent}88`
                      : "1px solid rgba(255,255,255,0.12)",
                  fontSize: "16px",
                  fontWeight: 700,
                  color: i === 1 ? "#6EE7B7" : "#F8FAFC",
                }}
              >
                {pill}
              </div>
            ))}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: "19px",
              fontWeight: 800,
              color: "#93C5FD",
            }}
          >
            {displayPath}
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
