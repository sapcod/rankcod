import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { getOgAssets, resolveOgImageToDataUrl } from "@/lib/og-logo";
import { resolveCreatorOgData, resolveProductOgData } from "@/lib/og-data";

export const runtime = "nodejs";

type OgVariant =
  | "default"
  | "sell"
  | "product"
  | "creator"
  | "leaderboard"
  | "battle"
  | "legal";

const ORANGE = "#EB5000";
const ORANGE_BRIGHT = "#FF6B1A";
const ORANGE_SOFT = "rgba(235,80,0,0.22)";

function getInitials(text: string): string {
  return (
    text
      .replace(/^@/, "")
      .split(/[\s\-_]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "DG"
  );
}

function safeDisplayPath(raw: string | null): string {
  if (!raw) return "www.degepe.com";
  const cleaned = raw.replace(/^https?:\/\/(www\.)?degepe\.com/i, "").trim();
  if (!cleaned || cleaned === "/") return "www.degepe.com";
  return `www.degepe.com${cleaned.startsWith("/") ? cleaned : `/${cleaned}`}`.slice(0, 56);
}

function parseVariant(raw: string | null): OgVariant {
  const v = (raw || "").toLowerCase().trim();
  if (
    v === "sell" ||
    v === "product" ||
    v === "creator" ||
    v === "leaderboard" ||
    v === "battle" ||
    v === "legal"
  ) {
    return v;
  }
  return "default";
}

function getDefaultContent(variant: OgVariant) {
  switch (variant) {
    case "sell":
      return {
        badge: "CREATOR COMMERCE",
        pills: ["PDFs & Templates", "Online Courses", "5% Free · 2% Pro · 1% Agency"],
        cardLabel: "CREATOR SHARE",
        cardValue: "95%–99%",
        cardSub: "Instant Digital Delivery",
      };
    case "product":
      return {
        badge: "DIGITAL PRODUCT",
        pills: ["Instant Access", "Protected Download", "Razorpay · Cashfree Ready"],
        cardLabel: "FEATURED OFFER",
        cardValue: "BUY",
        cardSub: "Verified Creator Store",
      };
    case "creator":
      return {
        badge: "BIO STOREFRONT",
        pills: ["Official Links", "Digital Store", "Verified Presence"],
        cardLabel: "CREATOR",
        cardValue: "DG",
        cardSub: "Verified on Degepe",
      };
    case "leaderboard":
      return {
        badge: "LIVE LEADERBOARD",
        pills: ["6 Mo Default ($1+)", "1 Yr Layout ($2+)", "Max #1 Hold: 1 Day"],
        cardLabel: "TOP RANKINGS",
        cardValue: "TOP 50",
        cardSub: "Auto-shifts to Free",
      };
    case "battle":
      return {
        badge: "1V1 CREATOR BATTLE",
        pills: ["100% Free Voting", "Zero Paid Bias", "Live Crowd Crown"],
        cardLabel: "ARENA DUEL",
        cardValue: "VS",
        cardSub: "Community Decides",
      };
    case "legal":
      return {
        badge: "TRUST & COMPLIANCE",
        pills: ["Global Compliance", "Razorpay · Cashfree Ready", "support@degepe.com"],
        cardLabel: "VERIFIED POLICY",
        cardValue: "100%",
        cardSub: "Transparent Platform",
      };
    default:
      return {
        badge: "GLOBAL CREATOR ECOSYSTEM",
        pills: ["Sell Products & Courses", "6 Mo $1+ · 1 Yr $2+", "Free People's Choice"],
        cardLabel: "CREATOR SHARE",
        cardValue: "95%–99%",
        cardSub: "Rank · Vote · Sell · Grow",
      };
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const variant = parseVariant(searchParams.get("variant"));
  const defaults = getDefaultContent(variant);
  const rawPath = searchParams.get("path") || "";

  let title = (searchParams.get("title") || "Rank, Vote, Sell & Grow Globally").slice(0, 88);
  let subtitle = (
    searchParams.get("subtitle") ||
    "Sell digital products & courses, sponsor profiles for 6 months ($1+) or 1 year ($2+), and discover verified creators worldwide."
  ).slice(0, 145);
  let badge = (searchParams.get("badge") || defaults.badge).slice(0, 38).toUpperCase();
  let handle = (searchParams.get("handle") || "").trim().replace(/^@/, "");
  let price = (searchParams.get("price") || "").trim();
  let pills: string[] = defaults.pills;
  let avatarDataUrl: string | null = null;
  let isVerified = false;
  let cardLabel = defaults.cardLabel;
  let cardValue = defaults.cardValue;
  let cardSub = defaults.cardSub;

  const metaParam = searchParams.get("meta");
  if (metaParam) {
    const parsed = metaParam
      .split("|")
      .map((s) => s.trim().slice(0, 28))
      .filter(Boolean)
      .slice(0, 3);
    if (parsed.length > 0) pills = parsed;
  }

  // Auto-fetch REAL data from MySQL when sharing a creator, bio store, or product/course URL
  const productMatch = rawPath.match(/^\/bio\/([^/]+)\/p\/([^/]+)/i);
  const creatorMatch =
    rawPath.match(/^\/bio\/([^/]+)/i) || rawPath.match(/^\/creator\/([^/]+)/i);

  if (productMatch) {
    const prod = await resolveProductOgData(productMatch[1], productMatch[2]);
    title = prod.title.slice(0, 84);
    subtitle = (prod.subtitle || prod.description).slice(0, 140);
    badge = prod.isCourse ? "ONLINE COURSE" : "DIGITAL PRODUCT";
    handle = prod.handle;
    price = prod.priceLabel;
    cardLabel = prod.isCourse ? "ENROLL NOW" : "INSTANT ACCESS";
    cardValue = prod.priceLabel;
    cardSub = `@${prod.handle}`;
    pills = [
      prod.fileCount > 0 ? `${prod.fileCount} File${prod.fileCount === 1 ? "" : "s"} Included` : "Digital Delivery",
      prod.isCourse ? "Course Modules" : "Protected Download",
      `by @${prod.handle}`,
    ];
    avatarDataUrl = await resolveOgImageToDataUrl(prod.coverUrl || prod.avatarUrl, 220);
  } else if (creatorMatch || (variant === "creator" && handle)) {
    const targetHandle = creatorMatch?.[1] || handle;
    const creator = await resolveCreatorOgData(targetHandle);
    if (creator.displayName) title = creator.displayName.slice(0, 72);
    if (creator.bio) subtitle = creator.bio.slice(0, 145);
    handle = creator.handle;
    isVerified = creator.isVerified;
    cardLabel = creator.isVerified ? "VERIFIED CREATOR" : "BIO STOREFRONT";
    cardValue = getInitials(creator.displayName || creator.handle);
    cardSub = `@${creator.handle}`;
    badge = creator.offersCount > 0 ? "BIO STORE & LINKS" : "CREATOR BIO & LINKS";

    const dynamicPills: string[] = [];
    if (creator.linksCount > 0) dynamicPills.push(`${creator.linksCount} Official Link${creator.linksCount === 1 ? "" : "s"}`);
    if (creator.offersCount > 0) dynamicPills.push(`${creator.offersCount} Product${creator.offersCount === 1 ? "" : "s"} / Course${creator.offersCount === 1 ? "" : "s"}`);
    if (creator.platforms.length > 0) dynamicPills.push(creator.platforms.slice(0, 3).join(" · "));
    if (creator.topBidUsd) dynamicPills.push(`Top Bid ${creator.topBidUsd}`);
    if (dynamicPills.length > 0) pills = dynamicPills.slice(0, 3);

    avatarDataUrl = await resolveOgImageToDataUrl(creator.avatarUrl, 220);
  } else {
    if (price) {
      cardLabel = "PRICE / PLAN";
      cardValue = price;
    }
    if (handle) {
      cardSub = `@${handle}`;
    }
  }

  const displayPath = safeDisplayPath(rawPath);
  const { wordmarkOrange, wordmarkWhite, iconDataUrl, fonts } = await getOgAssets();

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "44px 54px",
          backgroundColor: "#140A05",
          backgroundImage: `radial-gradient(circle at 92% 8%, rgba(255,107,26,0.48) 0%, transparent 46%), radial-gradient(circle at 8% 95%, rgba(235,80,0,0.34) 0%, transparent 44%), linear-gradient(135deg, #160B05 0%, #261006 55%, #120804 100%)`,
          color: "#FFFFFF",
          fontFamily: "Inter, system-ui, sans-serif",
          position: "relative",
        }}
      >
        {/* Top Orange Accent Strip */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "6px",
            backgroundImage: `linear-gradient(90deg, ${ORANGE} 0%, ${ORANGE_BRIGHT} 50%, #F59E0B 100%)`,
            display: "flex",
          }}
        />

        {/* Header Row: FULL Real Degepe Logo (explicit numeric width & height!) + Orange Pill Badge */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              backgroundColor: "#FFFFFF",
              borderRadius: "16px",
              padding: "9px 20px",
              boxShadow: "0 12px 30px rgba(235,80,0,0.28)",
            }}
          >
            {wordmarkOrange ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={wordmarkOrange.dataUrl}
                alt="degepe"
                width={wordmarkOrange.width}
                height={wordmarkOrange.height}
                style={{ width: wordmarkOrange.width, height: wordmarkOrange.height }}
              />
            ) : (
              <>
                {iconDataUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={iconDataUrl} alt="" width={38} height={38} style={{ width: 38, height: 38 }} />
                )}
                <div style={{ fontSize: "34px", fontWeight: 800, color: ORANGE, letterSpacing: "-0.04em" }}>
                  degepe
                </div>
              </>
            )}
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              padding: "10px 22px",
              borderRadius: "999px",
              border: `1.5px solid ${ORANGE_BRIGHT}`,
              backgroundColor: ORANGE_SOFT,
              fontSize: "16px",
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: "#FFEDD5",
            }}
          >
            {badge}
          </div>
        </div>

        {/* Center Row: Real Bold Info Left + Premium Creator / Highlight Card Right */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "38px",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "16px", flex: 1, maxWidth: "770px" }}>
            {handle && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  fontSize: "22px",
                  fontWeight: 800,
                  color: ORANGE_BRIGHT,
                }}
              >
                <span>@{handle}</span>
                {isVerified && (
                  <div
                    style={{
                      display: "flex",
                      padding: "3px 12px",
                      borderRadius: "999px",
                      backgroundColor: "rgba(16,185,129,0.22)",
                      border: "1px solid rgba(52,211,153,0.6)",
                      fontSize: "13px",
                      fontWeight: 800,
                      color: "#6EE7B7",
                    }}
                  >
                    VERIFIED
                  </div>
                )}
              </div>
            )}
            <div
              style={{
                fontSize: title.length > 54 ? "44px" : title.length > 32 ? "54px" : "64px",
                fontWeight: 800,
                lineHeight: 1.06,
                letterSpacing: "-0.035em",
                color: "#FFFFFF",
              }}
            >
              {title}
            </div>
            <div
              style={{
                fontSize: "23px",
                fontWeight: 500,
                lineHeight: 1.38,
                color: "#FED7AA",
              }}
            >
              {subtitle}
            </div>
          </div>

          {/* Right Showcase Card (Real Avatar Photo OR Bold Orange Stat) */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: "268px",
              height: "268px",
              borderRadius: "30px",
              border: `2px solid ${ORANGE_BRIGHT}`,
              backgroundImage: "linear-gradient(160deg, rgba(235,80,0,0.24) 0%, rgba(255,255,255,0.06) 100%)",
              boxShadow: "0 24px 64px rgba(0,0,0,0.55)",
              padding: "22px",
              gap: "12px",
              textAlign: "center",
              flexShrink: 0,
            }}
          >
            {avatarDataUrl ? (
              <>
                <div
                  style={{
                    display: "flex",
                    width: variant === "product" ? "216px" : "152px",
                    height: variant === "product" ? "138px" : "152px",
                    borderRadius: variant === "product" ? "18px" : "999px",
                    overflow: "hidden",
                    border: "4px solid #FFFFFF",
                    boxShadow: "0 12px 32px rgba(235,80,0,0.38)",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={avatarDataUrl}
                    alt=""
                    width={variant === "product" ? 216 : 152}
                    height={variant === "product" ? 138 : 152}
                    style={{
                      width: variant === "product" ? 216 : 152,
                      height: variant === "product" ? 138 : 152,
                      objectFit: "cover",
                    }}
                  />
                </div>
                <div style={{ fontSize: "20px", fontWeight: 800, color: "#FFFFFF" }}>
                  {price || cardSub}
                </div>
                <div style={{ fontSize: "13px", fontWeight: 800, letterSpacing: "0.08em", color: "#FDBA74" }}>
                  {cardLabel}
                </div>
              </>
            ) : (
              <>
                <div
                  style={{
                    fontSize: "13px",
                    fontWeight: 800,
                    letterSpacing: "0.1em",
                    color: "#FDBA74",
                  }}
                >
                  {cardLabel}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: variant === "creator" && !price ? "999px" : "22px",
                    width: variant === "creator" && !price ? "112px" : "100%",
                    height: variant === "creator" && !price ? "112px" : "92px",
                    backgroundImage: `linear-gradient(135deg, ${ORANGE} 0%, ${ORANGE_BRIGHT} 100%)`,
                    fontSize: cardValue.length > 6 ? "34px" : "46px",
                    fontWeight: 800,
                    color: "#FFFFFF",
                    letterSpacing: "-0.03em",
                    boxShadow: "0 14px 30px rgba(235,80,0,0.45)",
                  }}
                >
                  {cardValue}
                </div>
                <div style={{ fontSize: "17px", fontWeight: 700, color: "#FFF7ED" }}>
                  {cardSub}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer Row: Dynamic Meta Pills + Exact Domain Path + Small White Wordmark Fallback */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            paddingTop: "20px",
            borderTop: "1.5px solid rgba(255,237,213,0.18)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {pills.map((pill, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  padding: "9px 18px",
                  borderRadius: "12px",
                  backgroundColor:
                    i === 0
                      ? ORANGE
                      : i === 1
                        ? "rgba(255,255,255,0.12)"
                        : "rgba(235,80,0,0.22)",
                  border:
                    i === 0
                      ? `1.5px solid ${ORANGE_BRIGHT}`
                      : "1.5px solid rgba(255,237,213,0.22)",
                  fontSize: "16px",
                  fontWeight: 800,
                  color: "#FFFFFF",
                }}
              >
                {pill}
              </div>
            ))}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {wordmarkWhite && (
              <div style={{ display: "flex", opacity: 0.7 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={wordmarkWhite.dataUrl}
                  alt=""
                  width={Math.round(wordmarkWhite.width * 0.55)}
                  height={Math.round(wordmarkWhite.height * 0.55)}
                  style={{
                    width: Math.round(wordmarkWhite.width * 0.55),
                    height: Math.round(wordmarkWhite.height * 0.55),
                  }}
                />
              </div>
            )}
            <div style={{ fontSize: "20px", fontWeight: 800, color: "#FDBA74" }}>
              {displayPath}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: fonts.length > 0 ? fonts : undefined,
      headers: {
        "Cache-Control": "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
      },
    }
  );
}
