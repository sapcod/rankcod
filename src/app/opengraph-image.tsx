import { ImageResponse } from "next/og";
import { BRAND } from "@/config/brand";
import { getOgAssets, getTintedWordmark, resolveOgBannerToDataUrl } from "@/lib/og-logo";
import { resolveServerOgTheme } from "@/lib/og-theme-server";
import { buildDynamicFaviconDataUrl, hexToRgba } from "@/lib/og-theme";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = `${BRAND.name} — ${BRAND.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const theme = await resolveServerOgTheme();
  const [{ wordmarkWhite, fonts }, wordmarkThemed, siteBgDataUrl] = await Promise.all([
    getOgAssets(),
    getTintedWordmark(theme.rgb, 40),
    resolveOgBannerToDataUrl("/backgrounds/og-share-banner.webp", 1200, 630, 0),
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
          backgroundColor: theme.bg,
          color: "#FFFFFF",
          fontFamily: "Inter, system-ui, sans-serif",
          position: "relative",
          overflow: "hidden",
        }}
      >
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
              style={{ width: 1200, height: 630, objectFit: "cover" }}
            />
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
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
            <div
              style={{
                display: "flex",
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
                <div style={{ fontSize: "30px", fontWeight: 800, color: theme.primary }}>degepe</div>
              )}
            </div>

            <div
              style={{
                display: "flex",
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
              GLOBAL CREATOR ECOSYSTEM
            </div>
          </div>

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
                padding: "24px 28px",
                gap: "12px",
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
              <div
                style={{
                  fontSize: "37px",
                  fontWeight: 800,
                  lineHeight: 1.12,
                  letterSpacing: "-0.03em",
                  color: "#FFFFFF",
                }}
              >
                Rank, Vote, Sell &amp; Grow Globally
              </div>
              <div
                style={{
                  fontSize: "15px",
                  fontWeight: 500,
                  lineHeight: 1.38,
                  color: "rgba(241,245,249,0.88)",
                }}
              >
                Sell digital products &amp; courses, sponsor profiles for 3 months ($1+ USD), and join fair community rankings.
              </div>
              <div
                style={{
                  display: "flex",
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
                <span style={{ fontSize: "15px", fontWeight: 800, color: "#FFFFFF" }}>95%–99%</span>
                <span style={{ fontSize: "12px", fontWeight: 700, color: "rgba(255,255,255,0.88)" }}>
                  · Creator Net Share
                </span>
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              paddingTop: "14px",
              borderTop: "1px solid rgba(255,255,255,0.22)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div style={{ display: "flex", padding: "8px 15px", borderRadius: "11px", backgroundColor: theme.primary, border: `1.5px solid ${theme.bright}`, fontSize: "14px", fontWeight: 800, color: "#FFFFFF" }}>
                Sell Products &amp; Courses
              </div>
              <div style={{ display: "flex", padding: "8px 15px", borderRadius: "11px", backgroundColor: "rgba(15,20,34,0.82)", border: "1.5px solid rgba(255,255,255,0.24)", fontSize: "14px", fontWeight: 800, color: "#FFFFFF" }}>
                3 Months · $1+ Min
              </div>
              <div style={{ display: "flex", padding: "8px 15px", borderRadius: "11px", backgroundColor: "rgba(15,20,34,0.82)", border: "1.5px solid rgba(255,255,255,0.24)", fontSize: "14px", fontWeight: 800, color: "#FFFFFF" }}>
                Free People&apos;s Choice
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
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
              <div style={{ fontSize: "18px", fontWeight: 800, color: "#FFFFFF" }}>{BRAND.domain}</div>
            </div>
          </div>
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
