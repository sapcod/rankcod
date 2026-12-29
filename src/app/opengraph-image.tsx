import { ImageResponse } from "next/og";
import { BRAND } from "@/config/brand";
import { getOgAssets, getTintedWordmark } from "@/lib/og-logo";
import { resolveServerOgTheme } from "@/lib/og-theme-server";
import { buildDynamicFaviconDataUrl, hexToRgba } from "@/lib/og-theme";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = `${BRAND.name} — ${BRAND.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const theme = await resolveServerOgTheme();
  const [{ fonts }, wordmarkThemed] = await Promise.all([
    getOgAssets(),
    getTintedWordmark(theme.rgb, 44),
  ]);
  const themedFaviconUrl = buildDynamicFaviconDataUrl(theme.primary);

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
          backgroundColor: theme.bg,
          backgroundImage: `radial-gradient(circle at 92% 8%, ${hexToRgba(theme.bright, 0.44)} 0%, transparent 46%), radial-gradient(circle at 8% 95%, ${hexToRgba(theme.primary, 0.34)} 0%, transparent 44%), linear-gradient(135deg, ${theme.bg} 0%, ${theme.bgMid} 55%, ${theme.bgEnd} 100%)`,
          color: "#FFFFFF",
          fontFamily: "Inter, system-ui, sans-serif",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "6px",
            backgroundImage: `linear-gradient(90deg, ${theme.primary} 0%, ${theme.bright} 55%, ${theme.hover} 100%)`,
            display: "flex",
          }}
        />

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              backgroundColor: "#FFFFFF",
              borderRadius: "16px",
              padding: "9px 20px",
              boxShadow: `0 12px 30px ${hexToRgba(theme.primary, 0.28)}`,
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
              <div style={{ fontSize: "34px", fontWeight: 800, color: theme.primary }}>degepe</div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 22px",
              borderRadius: "999px",
              border: `1.5px solid ${theme.bright}`,
              backgroundColor: theme.soft,
              fontSize: "16px",
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: theme.softText,
            }}
          >
            GLOBAL CREATOR ECOSYSTEM
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "38px", width: "100%" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "18px", flex: 1, maxWidth: "770px" }}>
            <div
              style={{
                fontSize: "62px",
                fontWeight: 800,
                lineHeight: 1.06,
                letterSpacing: "-0.035em",
                color: "#FFFFFF",
              }}
            >
              Rank, Vote, Sell &amp; Grow Globally
            </div>
            <div
              style={{
                fontSize: "23px",
                fontWeight: 500,
                lineHeight: 1.4,
                color: theme.softText,
              }}
            >
              Sell digital products &amp; courses, sponsor profiles for 6 months ($1+) or 1 year ($2+), and join fair community rankings.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: "264px",
              height: "260px",
              borderRadius: "30px",
              border: `2px solid ${theme.bright}`,
              backgroundColor: theme.surface,
              backgroundImage: `linear-gradient(160deg, ${hexToRgba(theme.primary, 0.24)} 0%, ${hexToRgba(theme.surface, 0.94)} 100%)`,
              gap: "12px",
              padding: "22px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "13px", fontWeight: 800, letterSpacing: "0.1em", color: theme.mutedText }}>
              CREATOR NET SHARE
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
                height: "92px",
                borderRadius: "22px",
                backgroundImage: `linear-gradient(135deg, ${theme.primary} 0%, ${theme.bright} 100%)`,
                fontSize: "40px",
                fontWeight: 800,
                color: "#FFFFFF",
              }}
            >
              95%–99%
            </div>
            <div style={{ fontSize: "17px", fontWeight: 700, color: theme.softText }}>
              PDFs · Courses · Bios
            </div>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            paddingTop: "20px",
            borderTop: "1.5px solid rgba(255,255,255,0.16)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ display: "flex", padding: "9px 18px", borderRadius: "12px", backgroundColor: theme.primary, border: `1.5px solid ${theme.bright}`, fontSize: "16px", fontWeight: 800, color: "#FFFFFF" }}>
              Sell Products &amp; Courses
            </div>
            <div style={{ display: "flex", padding: "9px 18px", borderRadius: "12px", backgroundColor: "rgba(255,255,255,0.12)", border: "1.5px solid rgba(255,255,255,0.2)", fontSize: "16px", fontWeight: 800, color: "#FFFFFF" }}>
              6 Mo $1+ · 1 Yr $2+
            </div>
            <div style={{ display: "flex", padding: "9px 18px", borderRadius: "12px", backgroundColor: theme.soft, border: "1.5px solid rgba(255,255,255,0.2)", fontSize: "16px", fontWeight: 800, color: "#FFFFFF" }}>
              Free People&apos;s Choice
            </div>
          </div>
          <div style={{ fontSize: "20px", fontWeight: 800, color: theme.softText }}>{BRAND.domain}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: fonts.length > 0 ? fonts : undefined,
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600",
      },
    }
  );
}
