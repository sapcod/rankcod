import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import {
  getOgAssets,
  getTintedWordmark,
  resolveOgBannerToDataUrl,
  resolveOgImageToDataUrl,
} from "@/lib/og-logo";
import { resolveCreatorOgData, resolveProductOgData } from "@/lib/og-data";
import { resolveServerOgTheme } from "@/lib/og-theme-server";
import { buildDynamicFaviconDataUrl, hexToRgba } from "@/lib/og-theme";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type OgVariant =
  | "default"
  | "sell"
  | "product"
  | "creator"
  | "leaderboard"
  | "battle"
  | "legal";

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
        cardSub: "Verified Creator",
      };
    case "creator":
      return {
        badge: "CREATOR BIO & LINKS",
        pills: ["Official Links", "Verified Profile", "Degepe"],
        cardLabel: "OFFICIAL PROFILE",
        cardValue: "DG",
        cardSub: "Verified on Degepe",
      };
    case "leaderboard":
      return {
        badge: "LIVE LEADERBOARD",
        pills: ["3 Months ($1+ Min)", "Auto-Shift to Free", "Max #1 Hold: 1 Day"],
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
        pills: ["Sell Products & Courses", "3 Months ($1+ Min)", "Free People's Choice"],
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
    "Sell digital products & courses, sponsor profiles from $1 across Daily to 3-Month leaderboards, and discover verified creators."
  ).slice(0, 145);
  let badge = (searchParams.get("badge") || defaults.badge).slice(0, 38).toUpperCase();
  if (badge.includes("STOREFRONT")) {
    badge = "CREATOR BIO & LINKS";
  }
  let handle = (searchParams.get("handle") || "").trim().replace(/^@/, "");
  let price = (searchParams.get("price") || "").trim();
  let pills: string[] = defaults.pills;
  let avatarDataUrl: string | null = null;
  let bannerDataUrl: string | null = null;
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

  // Auto-fetch REAL data from MySQL when sharing a bio link, social channel, or product/course URL
  const productMatch = rawPath.match(/^\/bio\/([^/]+)\/p\/([^/]+)/i);
  const creatorChannelMatch = rawPath.match(/^\/creator\/([^/]+)/i);
  const bioMatch = rawPath.match(/^\/bio\/([^/]+)/i);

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
    [avatarDataUrl, bannerDataUrl] = await Promise.all([
      resolveOgImageToDataUrl(prod.avatarUrl, 220),
      resolveOgBannerToDataUrl(prod.coverUrl, 1200, 220),
    ]);
  } else if (creatorChannelMatch || bioMatch || (variant === "creator" && handle)) {
    const isSocialChannel = Boolean(creatorChannelMatch);
    const targetHandle = creatorChannelMatch?.[1] || bioMatch?.[1] || handle;
    const creator = await resolveCreatorOgData(targetHandle);
    if (creator.displayName) title = creator.displayName.slice(0, 72);
    if (creator.bio) subtitle = creator.bio.slice(0, 145);
    handle = creator.handle;
    isVerified = creator.isVerified;

    if (isSocialChannel) {
      const plat = creator.platformPrimary?.trim();
      badge = plat
        ? `${plat.toUpperCase()} PROFILE`
        : creator.isVerified
          ? "VERIFIED CHANNEL"
          : "SOCIAL CHANNEL";
      cardLabel = creator.isVerified ? "VERIFIED" : plat ? plat.toUpperCase() : "CHANNEL";
    } else {
      badge = creator.offersCount > 0 ? "CREATOR BIO & STORE" : "CREATOR BIO & LINKS";
      cardLabel = creator.isVerified ? "VERIFIED" : "OFFICIAL LINKS";
    }

    cardValue = getInitials(creator.displayName || creator.handle);
    cardSub = `@${creator.handle}`;

    const dynamicPills: string[] = [];
    if (creator.linksCount > 0) {
      dynamicPills.push(`${creator.linksCount} Official Link${creator.linksCount === 1 ? "" : "s"}`);
    }
    if (creator.offersCount > 0) {
      dynamicPills.push(`${creator.offersCount} Product${creator.offersCount === 1 ? "" : "s"} / Course${creator.offersCount === 1 ? "" : "s"}`);
    }
    if (creator.platforms.length > 0) {
      dynamicPills.push(creator.platforms.slice(0, 3).join(" · "));
    }
    if (creator.topBidUsd && isSocialChannel) {
      dynamicPills.push(`Top Bid ${creator.topBidUsd}`);
    }
    if (dynamicPills.length > 0) pills = dynamicPills.slice(0, 3);

    [avatarDataUrl, bannerDataUrl] = await Promise.all([
      resolveOgImageToDataUrl(creator.avatarUrl, 220),
      resolveOgBannerToDataUrl(creator.coverUrl, 1200, 220),
    ]);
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
  const theme = await resolveServerOgTheme({
    tc: searchParams.get("tc"),
    pc: searchParams.get("pc"),
    hc: searchParams.get("hc"),
    bg: searchParams.get("bg"),
    sf: searchParams.get("sf"),
  });
  const [{ wordmarkWhite, fonts }, wordmarkThemed, siteBgDataUrl] = await Promise.all([
    getOgAssets(),
    getTintedWordmark(theme.rgb, 40),
    resolveOgBannerToDataUrl("/backgrounds/og-share-banner.webp", 1200, 630, 0),
  ]);
  const themedFaviconUrl = buildDynamicFaviconDataUrl(theme.primary);
  const hasBanner = Boolean(bannerDataUrl);

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: theme.bg,
          backgroundImage: `radial-gradient(circle at 92% 8%, ${hexToRgba(theme.bright, 0.36)} 0%, transparent 46%), radial-gradient(circle at 8% 95%, ${hexToRgba(theme.primary, 0.28)} 0%, transparent 44%), linear-gradient(135deg, ${theme.bg} 0%, ${theme.bgMid} 55%, ${theme.bgEnd} 100%)`,
          color: "#FFFFFF",
          fontFamily: "Inter, system-ui, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Full-bleed Creators Banner Background (crisp, unobstructed creators) */}
        {siteBgDataUrl && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "1200px",
              height: "630px",
              display: "flex",
              overflow: "hidden",
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={siteBgDataUrl}
              alt=""
              width={1200}
              height={630}
              style={{
                width: 1200,
                height: 630,
                objectFit: "cover",
                opacity: hasBanner ? 0.45 : 1,
              }}
            />
            {/* Gentle top & bottom edge scrims so header/footer stay legible while keeping both creators bright */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "1200px",
                height: "630px",
                display: "flex",
                backgroundImage:
                  "linear-gradient(180deg, rgba(12,14,22,0.46) 0%, rgba(12,14,22,0.04) 24%, rgba(12,14,22,0.05) 70%, rgba(10,12,18,0.88) 100%)",
              }}
            />
          </div>
        )}
        {/* Full-Width Real Banner Background Strip (when creator/bio/product has a banner!) */}
        {hasBanner && bannerDataUrl && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "1200px",
              height: "220px",
              display: "flex",
              overflow: "hidden",
              borderBottom: `1.5px solid ${hexToRgba(theme.bright, 0.45)}`,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={bannerDataUrl}
              alt=""
              width={1200}
              height={220}
              style={{
                width: 1200,
                height: 220,
                objectFit: "cover",
              }}
            />
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "1200px",
                height: "220px",
                display: "flex",
                backgroundImage: `linear-gradient(180deg, ${hexToRgba(theme.bg, 0.45)} 0%, ${hexToRgba(theme.bg, 0.1)} 45%, ${hexToRgba(theme.bg, 0.78)} 100%)`,
              }}
            />
          </div>
        )}

        {/* Top Theme Accent Strip */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "1200px",
            height: "6px",
            backgroundImage: `linear-gradient(90deg, ${theme.primary} 0%, ${theme.bright} 55%, ${theme.hover} 100%)`,
            display: "flex",
          }}
        />

        {/* Foreground Content Wrapper */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: "100%",
            height: "100%",
            padding: "28px 44px 26px 44px",
            position: "relative",
          }}
        >
          {/* Header Row: Dynamic Theme-Colored Favicon + Wordmark Logo + Clean Badge Pill */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: "11px",
                backgroundColor: "rgba(255,255,255,0.96)",
                borderRadius: "15px",
                padding: "8px 18px",
                boxShadow: "0 10px 28px rgba(0,0,0,0.32)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={themedFaviconUrl}
                alt=""
                width={34}
                height={34}
                style={{ width: 34, height: 34, borderRadius: "9px" }}
              />
              {wordmarkThemed ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={wordmarkThemed.dataUrl}
                  alt="degepe"
                  width={wordmarkThemed.width}
                  height={wordmarkThemed.height}
                  style={{ width: wordmarkThemed.width, height: wordmarkThemed.height }}
                />
              ) : (
                <div style={{ fontSize: "30px", fontWeight: 800, color: theme.primary, letterSpacing: "-0.04em" }}>
                  degepe
                </div>
              )}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "9px 20px",
                borderRadius: "999px",
                border: `1.5px solid ${theme.bright}`,
                backgroundColor: "rgba(12,16,28,0.82)",
                fontSize: "14px",
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: "#FFFFFF",
                boxShadow: "0 10px 24px rgba(0,0,0,0.28)",
              }}
            >
              {badge}
            </div>
          </div>

          {/* Center Editorial Card — framed cleanly in the sunlit gap between both creators */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: "100%",
              flex: 1,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                width: "436px",
                borderRadius: "26px",
                border: "1.5px solid rgba(255,255,255,0.26)",
                backgroundColor: "rgba(12,16,26,0.84)",
                backgroundImage: `linear-gradient(165deg, rgba(16,20,34,0.88) 0%, ${hexToRgba(theme.bg, 0.88)} 100%)`,
                boxShadow: "0 24px 60px rgba(0,0,0,0.48)",
                padding: avatarDataUrl ? "20px 26px 22px 26px" : "24px 28px",
                gap: "11px",
                textAlign: "center",
                position: "relative",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  width: "436px",
                  height: "4px",
                  backgroundImage: `linear-gradient(90deg, ${theme.primary} 0%, ${theme.bright} 55%, #F59E0B 100%)`,
                  display: "flex",
                }}
              />

              {avatarDataUrl && (
                <div
                  style={{
                    display: "flex",
                    width: "76px",
                    height: "76px",
                    borderRadius: "999px",
                    overflow: "hidden",
                    border: "3px solid #FFFFFF",
                    boxShadow: `0 10px 26px ${hexToRgba(theme.primary, 0.45)}`,
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={avatarDataUrl}
                    alt=""
                    width={76}
                    height={76}
                    style={{ width: 76, height: 76, objectFit: "cover" }}
                  />
                </div>
              )}

              {handle && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                    fontSize: "17px",
                    fontWeight: 800,
                    color: theme.bright,
                  }}
                >
                  <span>@{handle}</span>
                  {isVerified && (
                    <div
                      style={{
                        display: "flex",
                        padding: "2px 9px",
                        borderRadius: "999px",
                        backgroundColor: "rgba(16,185,129,0.22)",
                        border: "1px solid rgba(52,211,153,0.65)",
                        fontSize: "11px",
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
                  fontSize: title.length > 52 ? "27px" : title.length > 32 ? "32px" : "37px",
                  fontWeight: 800,
                  lineHeight: 1.12,
                  letterSpacing: "-0.03em",
                  color: "#FFFFFF",
                  textAlign: "center",
                }}
              >
                {title}
              </div>

              <div
                style={{
                  fontSize: "15px",
                  fontWeight: 500,
                  lineHeight: 1.38,
                  color: "rgba(241,245,249,0.88)",
                  textAlign: "center",
                }}
              >
                {subtitle}
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px",
                  marginTop: "4px",
                  padding: "8px 18px",
                  borderRadius: "999px",
                  backgroundImage: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.bright} 100%)`,
                  boxShadow: `0 10px 24px ${hexToRgba(theme.primary, 0.4)}`,
                }}
              >
                <span style={{ fontSize: "15px", fontWeight: 800, color: "#FFFFFF" }}>
                  {price || cardValue}
                </span>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "rgba(255,255,255,0.88)" }}>
                  · {cardSub}
                </span>
              </div>
            </div>
          </div>

          {/* Footer Row: Dynamic Meta Pills + Exact Domain Path + Small White Wordmark */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              paddingTop: "14px",
              borderTop: "1px solid rgba(255,255,255,0.22)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "10px" }}>
              {pills.map((pill, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    padding: "8px 15px",
                    borderRadius: "11px",
                    backgroundColor:
                      i === 0
                        ? theme.primary
                        : "rgba(15,20,34,0.82)",
                    border:
                      i === 0
                        ? `1.5px solid ${theme.bright}`
                        : "1.5px solid rgba(255,255,255,0.24)",
                    fontSize: "14px",
                    fontWeight: 800,
                    color: "#FFFFFF",
                  }}
                >
                  {pill}
                </div>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "10px" }}>
              {wordmarkWhite && (
                <div style={{ display: "flex", opacity: 0.85 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={wordmarkWhite.dataUrl}
                    alt=""
                    width={Math.round(wordmarkWhite.width * 0.5)}
                    height={Math.round(wordmarkWhite.height * 0.5)}
                    style={{
                      width: Math.round(wordmarkWhite.width * 0.5),
                      height: Math.round(wordmarkWhite.height * 0.5),
                    }}
                  />
                </div>
              )}
              <div style={{ display: "flex", fontSize: "18px", fontWeight: 800, color: "#FFFFFF" }}>
                {displayPath}
              </div>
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
        "Cache-Control": theme.isSnapshotLocked
          ? "public, max-age=86400, s-maxage=604800, immutable"
          : "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
