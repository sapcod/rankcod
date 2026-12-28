import { ImageResponse } from "next/og";
import { BRAND } from "@/config/brand";
import { getOgBrandLogos } from "@/lib/og-logo";

export const runtime = "nodejs";
export const alt = `${BRAND.name} — ${BRAND.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const accent = "#1818F5";
  const { wordmarkWhiteDataUrl, iconDataUrl } = await getOgBrandLogos();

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
          backgroundImage: `radial-gradient(circle at 88% 12%, ${accent}55 0%, transparent 46%), radial-gradient(circle at 12% 92%, #EA580C38 0%, transparent 44%), linear-gradient(135deg, #0B1221 0%, #111A33 100%)`,
          color: "#FFFFFF",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            {iconDataUrl && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "54px",
                  height: "54px",
                  borderRadius: "14px",
                  backgroundColor: "rgba(255,255,255,0.10)",
                  border: `1.5px solid ${accent}88`,
                  padding: "6px",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={iconDataUrl} alt="" width={42} height={42} style={{ width: "42px", height: "42px" }} />
              </div>
            )}
            {wordmarkWhiteDataUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={wordmarkWhiteDataUrl} alt="Degepe" height={46} style={{ height: "46px", width: "auto" }} />
            ) : (
              <div style={{ fontSize: "42px", fontWeight: 900, letterSpacing: "-0.04em", color: "#FFFFFF" }}>
                degepe
              </div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 22px",
              borderRadius: "999px",
              border: `1.5px solid ${accent}`,
              backgroundColor: `${accent}2E`,
              fontSize: "16px",
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: "#E0E7FF",
            }}
          >
            GLOBAL CREATOR ECOSYSTEM
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "36px", width: "100%" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "18px", flex: 1, maxWidth: "780px" }}>
            <div
              style={{
                fontSize: "60px",
                fontWeight: 900,
                lineHeight: 1.07,
                letterSpacing: "-0.03em",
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
                color: "#CBD5E1",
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
              width: "252px",
              height: "236px",
              borderRadius: "28px",
              border: "1.5px solid rgba(234,88,12,0.7)",
              backgroundColor: "rgba(255,255,255,0.06)",
              gap: "12px",
              padding: "20px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "13px", fontWeight: 800, letterSpacing: "0.1em", color: "#94A3B8" }}>
              CREATOR NET SHARE
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: "100%",
                height: "84px",
                borderRadius: "20px",
                backgroundColor: "#EA580C",
                fontSize: "40px",
                fontWeight: 900,
                color: "#FFFFFF",
              }}
            >
              95%–99%
            </div>
            <div style={{ fontSize: "16px", fontWeight: 700, color: "#E2E8F0" }}>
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
            paddingTop: "22px",
            borderTop: "1px solid rgba(255,255,255,0.14)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: "10px",
                backgroundColor: "rgba(234,88,12,0.26)",
                border: "1px solid rgba(234,88,12,0.55)",
                fontSize: "16px",
                fontWeight: 700,
                color: "#FFEDD5",
              }}
            >
              Sell Products &amp; Courses
            </div>
            <div
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: "10px",
                backgroundColor: "rgba(16,185,129,0.20)",
                fontSize: "16px",
                fontWeight: 700,
                color: "#6EE7B7",
              }}
            >
              6 Mo $1+ · 1 Yr $2+
            </div>
            <div
              style={{
                display: "flex",
                padding: "8px 18px",
                borderRadius: "10px",
                backgroundColor: "rgba(255,255,255,0.09)",
                fontSize: "16px",
                fontWeight: 700,
                color: "#F8FAFC",
              }}
            >
              Free People&apos;s Choice
            </div>
          </div>

          <div style={{ fontSize: "20px", fontWeight: 800, color: "#93C5FD" }}>
            {BRAND.domain}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
