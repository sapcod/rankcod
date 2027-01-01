import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import {
  getOgAssets,
  getTintedWordmark,
  resolveOgBannerToDataUrl,
  resolveOgImageToDataUrl,
} from "@/lib/og-logo";
import { resolveCreatorOgData, resolveProductOgData } from "@/lib/og-data";
import { resolveServerOgTheme, resolveServerSiteBackgroundUrl } from "@/lib/og-theme-server";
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
  const siteBgUrl = await resolveServerSiteBackgroundUrl();
  const [{ wordmarkWhite, fonts }, wordmarkThemed, siteBgDataUrl] = await Promise.all([
    getOgAssets(),
    getTintedWordmark(theme.rgb, 44),
    resolveOgBannerToDataUrl(siteBgUrl, 1200, 630, 8),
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
        {/* Full-bleed Website Background Image for cohesive, premium previews */}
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
                opacity: hasBanner ? 0.34 : 0.46,
              }}
            />
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "1200px",
                height: "630px",
                display: "flex",
                backgroundImage: `radial-gradient(circle at 86% 18%, ${hexToRgba(theme.primary, 0.24)} 0%, transparent 48%), linear-gradient(115deg, ${hexToRgba(theme.bg, 0.9)} 0%, ${hexToRgba(theme.bg, 0.72)} 55%, ${hexToRgba(theme.bgEnd, 0.8)} 100%)`,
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
            padding: hasBanner ? "34px 54px 38px 54px" : "44px 54px",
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
                gap: "12px",
                backgroundColor: "#FFFFFF",
                borderRadius: "16px",
                padding: "9px 20px",
                boxShadow: "0 12px 30px rgba(0,0,0,0.45)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={themedFaviconUrl}
                alt=""
                width={38}
                height={38}
                style={{ width: 38, height: 38, borderRadius: "10px" }}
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
                <div style={{ fontSize: "34px", fontWeight: 800, color: theme.primary, letterSpacing: "-0.04em" }}>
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
                border: `1.5px solid ${theme.bright}`,
                backgroundColor: hasBanner ? hexToRgba(theme.bg, 0.8) : theme.soft,
                fontSize: "15px",
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: theme.softText,
              }}
            >
              {badge}
            </div>
          </div>

          {/* Center Row: Real Bold Info Left + Clean Stacked Avatar Showcase Card Right */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "flex-end",
              justifyContent: "space-between",
              gap: "38px",
              width: "100%",
              marginTop: hasBanner ? "54px" : "0px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "14px",
                flex: 1,
                maxWidth: "760px",
                paddingBottom: "8px",
              }}
            >
              {handle && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    gap: "10px",
                    fontSize: "24px",
                    fontWeight: 800,
                    color: theme.bright,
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
                        border: "1px solid rgba(52,211,153,0.65)",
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
                  lineHeight: 1.35,
                  color: theme.softText,
                }}
              >
                {subtitle}
              </div>
            </div>

            {/* Right Showcase Card — NO React Fragment so Satori stacks cleanly vertically! */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                width: "268px",
                height: "268px",
                borderRadius: "30px",
                border: `2px solid ${theme.bright}`,
                backgroundColor: theme.surface,
                backgroundImage: `linear-gradient(160deg, ${hexToRgba(theme.primary, 0.28)} 0%, ${hexToRgba(theme.surface, 0.94)} 100%)`,
                boxShadow: "0 24px 64px rgba(0,0,0,0.6)",
                padding: "22px",
                gap: "12px",
                flexShrink: 0,
              }}
            >
              {avatarDataUrl ? (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "12px",
                    width: "100%",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      width: "152px",
                      height: "152px",
                      borderRadius: "999px",
                      overflow: "hidden",
                      border: "4px solid #FFFFFF",
                      boxShadow: `0 12px 32px ${hexToRgba(theme.primary, 0.4)}`,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={avatarDataUrl}
                      alt=""
                      width={152}
                      height={152}
                      style={{
                        width: 152,
                        height: 152,
                        objectFit: "cover",
                      }}
                    />
                  </div>
                  <div
                    style={{
                      display: "flex",
                      fontSize: "21px",
                      fontWeight: 800,
                      color: "#FFFFFF",
                      textAlign: "center",
                    }}
                  >
                    {price || cardSub}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      fontSize: "12px",
                      fontWeight: 800,
                      letterSpacing: "0.1em",
                      color: theme.mutedText,
                      textAlign: "center",
                    }}
                  >
                    {cardLabel}
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "14px",
                    width: "100%",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      fontSize: "12px",
                      fontWeight: 800,
                      letterSpacing: "0.1em",
                      color: theme.mutedText,
                      textAlign: "center",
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
                      width: variant === "creator" && !price ? "116px" : "100%",
                      height: variant === "creator" && !price ? "116px" : "92px",
                      backgroundImage: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.bright} 100%)`,
                      fontSize: cardValue.length > 6 ? "34px" : "46px",
                      fontWeight: 800,
                      color: "#FFFFFF",
                      letterSpacing: "-0.03em",
                      boxShadow: `0 14px 30px ${hexToRgba(theme.primary, 0.45)}`,
                    }}
                  >
                    {cardValue}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      fontSize: "17px",
                      fontWeight: 700,
                      color: theme.softText,
                      textAlign: "center",
                    }}
                  >
                    {cardSub}
                  </div>
                </div>
              )}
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
              paddingTop: "18px",
              borderTop: "1.5px solid rgba(255,255,255,0.16)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "12px" }}>
              {pills.map((pill, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    padding: "9px 18px",
                    borderRadius: "12px",
                    backgroundColor:
                      i === 0
                        ? theme.primary
                        : i === 1
                          ? "rgba(255,255,255,0.12)"
                          : theme.soft,
                    border:
                      i === 0
                        ? `1.5px solid ${theme.bright}`
                        : "1.5px solid rgba(255,255,255,0.2)",
                    fontSize: "15px",
                    fontWeight: 800,
                    color: "#FFFFFF",
                  }}
                >
                  {pill}
                </div>
              ))}
            </div>

            <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "12px" }}>
              {wordmarkWhite && (
                <div style={{ display: "flex", opacity: 0.72 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={wordmarkWhite.dataUrl}
                    alt=""
                    width={Math.round(wordmarkWhite.width * 0.52)}
                    height={Math.round(wordmarkWhite.height * 0.52)}
                    style={{
                      width: Math.round(wordmarkWhite.width * 0.52),
                      height: Math.round(wordmarkWhite.height * 0.52),
                    }}
                  />
                </div>
              )}
              <div style={{ display: "flex", fontSize: "19px", fontWeight: 800, color: theme.softText }}>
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
