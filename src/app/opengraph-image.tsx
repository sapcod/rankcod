import { ImageResponse } from "next/og";
import { BRAND } from "@/config/brand";
import { getOgAssets } from "@/lib/og-logo";

export const runtime = "nodejs";
export const alt = `${BRAND.name} — ${BRAND.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ORANGE = "#EB5000";
const ORANGE_BRIGHT = "#FF6B1A";

export default async function OpenGraphImage() {
  const { wordmarkOrange, fonts } = await getOgAssets();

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
          backgroundImage:
            "radial-gradient(circle at 92% 8%, rgba(255,107,26,0.48) 0%, transparent 46%), radial-gradient(circle at 8% 95%, rgba(235,80,0,0.34) 0%, transparent 44%), linear-gradient(135deg, #160B05 0%, #261006 55%, #120804 100%)",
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
            backgroundImage: `linear-gradient(90deg, ${ORANGE} 0%, ${ORANGE_BRIGHT} 50%, #F59E0B 100%)`,
            display: "flex",
          }}
        />

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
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
              <div style={{ fontSize: "34px", fontWeight: 800, color: ORANGE }}>degepe</div>
            )}
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 22px",
              borderRadius: "999px",
              border: `1.5px solid ${ORANGE_BRIGHT}`,
              backgroundColor: "rgba(235,80,0,0.22)",
              fontSize: "16px",
              fontWeight: 800,
              letterSpacing: "0.08em",
              color: "#FFEDD5",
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
                color: "#FED7AA",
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
              border: `2px solid ${ORANGE_BRIGHT}`,
              backgroundImage: "linear-gradient(160deg, rgba(235,80,0,0.24) 0%, rgba(255,255,255,0.06) 100%)",
              gap: "12px",
              padding: "22px",
              textAlign: "center",
            }}
          >
            <div style={{ fontSize: "13px", fontWeight: 800, letterSpacing: "0.1em", color: "#FDBA74" }}>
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
                backgroundImage: `linear-gradient(135deg, ${ORANGE} 0%, ${ORANGE_BRIGHT} 100%)`,
                fontSize: "40px",
                fontWeight: 800,
                color: "#FFFFFF",
              }}
            >
              95%–99%
            </div>
            <div style={{ fontSize: "17px", fontWeight: 700, color: "#FFF7ED" }}>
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
            borderTop: "1.5px solid rgba(255,237,213,0.18)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div style={{ display: "flex", padding: "9px 18px", borderRadius: "12px", backgroundColor: ORANGE, border: `1.5px solid ${ORANGE_BRIGHT}`, fontSize: "16px", fontWeight: 800, color: "#FFFFFF" }}>
              Sell Products &amp; Courses
            </div>
            <div style={{ display: "flex", padding: "9px 18px", borderRadius: "12px", backgroundColor: "rgba(255,255,255,0.12)", border: "1.5px solid rgba(255,237,213,0.22)", fontSize: "16px", fontWeight: 800, color: "#FFFFFF" }}>
              6 Mo $1+ · 1 Yr $2+
            </div>
            <div style={{ display: "flex", padding: "9px 18px", borderRadius: "12px", backgroundColor: "rgba(235,80,0,0.22)", border: "1.5px solid rgba(255,237,213,0.22)", fontSize: "16px", fontWeight: 800, color: "#FFFFFF" }}>
              Free People&apos;s Choice
            </div>
          </div>
          <div style={{ fontSize: "20px", fontWeight: 800, color: "#FDBA74" }}>{BRAND.domain}</div>
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length > 0 ? fonts : undefined }
  );
}
