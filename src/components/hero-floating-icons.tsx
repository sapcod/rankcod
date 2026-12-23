import type { CSSProperties } from "react";

interface AmbientIcon {
  id: string;
  name: string;
  color: string;
  pos: string;
  sizeClass: string;
  opacityFactor: number;
  rotate: string;
  baseDurationSec: number;
  delay: string;
  drift: "cr-drift-a" | "cr-drift-b" | "cr-drift-c";
  tier: "HIGH" | "MEDIUM" | "LOW";
  mobileVisible?: boolean;
  svg: React.ReactNode;
}

const YT_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full" fill="currentColor">
    <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
  </svg>
);
const IG_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="2" y="2" width="20" height="20" rx="5" />
    <circle cx="12" cy="12" r="4" />
    <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
  </svg>
);
const FB_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full" fill="currentColor">
    <path d="M14 13.5h2.5l1-4H14v-2c0-1 .5-2 2-2h1.5V2.1C17.2 2 16 2 14.6 2 11.9 2 10 3.7 10 6.7V9.5H7v4h3V22h4v-8.5Z" />
  </svg>
);
const X_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full dark:text-white" fill="currentColor">
    <path d="M18.2 2h3.3l-7.2 8.2L22.8 22h-6.6l-5.2-6.8L5 22H1.7l7.7-8.8L1.2 2h6.8l4.7 6.2L18.2 2Zm-1.2 18h1.8L7.1 3.9H5.2L17 20Z" />
  </svg>
);
const LI_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full" fill="currentColor">
    <path d="M20.4 20.4h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6h.1c.5-.9 1.7-1.9 3.4-1.9 3.6 0 4.3 2.4 4.3 5.5v6.2ZM5.3 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2ZM7.1 20.4H3.6V9h3.5v11.4ZM22.2 0H1.8C.8 0 0 .8 0 1.7v20.6c0 .9.8 1.7 1.8 1.7h20.4c1 0 1.8-.8 1.8-1.7V1.7C24 .8 23.2 0 22.2 0Z" />
  </svg>
);
const TT_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full dark:text-white" fill="currentColor">
    <path d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-3.4v13.6a2.9 2.9 0 1 1-2-2.7V9.4a6.3 6.3 0 1 0 5.4 6.2V8.8a8.2 8.2 0 0 0 4.8 1.5V6.9a4.8 4.8 0 0 1-1-.2Z" />
  </svg>
);
const SP_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full" fill="currentColor">
    <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.6 14.4a.6.6 0 0 1-.9.2c-2.4-1.5-5.4-1.8-9-.9a.6.6 0 0 1-.3-1.2c3.9-.9 7.2-.5 9.9 1.1.3.2.4.5.3.8Zm1.2-2.7a.8.8 0 0 1-1.1.3c-2.7-1.7-6.9-2.2-10.1-1.2a.8.8 0 0 1-.4-1.5c3.7-1.1 8.3-.6 11.4 1.3.4.2.5.7.2 1.1Zm.1-2.8C14.7 9 9.3 8.8 6.2 9.8a1 1 0 0 1-.5-1.8c3.6-1.1 9.5-.9 13.3 1.3a1 1 0 0 1-1.1 1.6Z" />
  </svg>
);
const TG_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full" fill="currentColor">
    <path d="M21.9 4.3a1 1 0 0 0-1.3-.3L2.8 11.1a.9.9 0 0 0 0 1.7l4.6 1.6 1.7 5.4a.8.8 0 0 0 1.3.4l2.7-2.4 4.7 3.5a.9.9 0 0 0 1.4-.5l3-15.4a1 1 0 0 0-.3-1.1Zm-4.7 4.4-7.4 6.6-.4 3.2-1.1-3.6 8.9-6.2Z" />
  </svg>
);
const DC_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full" fill="currentColor">
    <path d="M19.3 5.3A17.7 17.7 0 0 0 15 4a12 12 0 0 0-.6 1.2 16 16 0 0 0-4.8 0A12 12 0 0 0 9 4a17.7 17.7 0 0 0-4.3 1.3C2 9.4 1.2 13.4 1.6 17.3a17.8 17.8 0 0 0 5.3 2.7 13 13 0 0 0 1.1-1.9 11.6 11.6 0 0 1-1.8-.9l.4-.3a12.7 12.7 0 0 0 10.8 0l.4.3a11.6 11.6 0 0 1-1.8.9 13 13 0 0 0 1.1 1.9 17.8 17.8 0 0 0 5.3-2.7c.5-4.5-.8-8.5-3.1-12ZM8.5 15c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1S9.6 15 8.5 15Zm7 0c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1S16.6 15 15.5 15Z" />
  </svg>
);
const PI_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full" fill="currentColor">
    <path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.1-2 0-2.9l1-4.3s-.3-.6-.3-1.4c0-1.3.8-2.3 1.7-2.3.8 0 1.2.6 1.2 1.3 0 .8-.5 2-.8 3.1-.2.9.5 1.7 1.4 1.7 1.7 0 2.9-1.8 2.9-4.3 0-2.2-1.6-3.8-3.9-3.8-2.7 0-4.2 2-4.2 4.1 0 .8.3 1.7.7 2.2a.3.3 0 0 1 .1.3l-.3 1.1c0 .2-.1.2-.3.1-1.2-.6-2-2.4-2-3.8 0-3.1 2.3-6 6.5-6 3.4 0 6.1 2.4 6.1 5.7 0 3.4-2.1 6.1-5.1 6.1-1 0-1.9-.5-2.3-1.1l-.6 2.4c-.2.9-.8 2-1.2 2.7A10 10 0 1 0 12 2Z" />
  </svg>
);
const RD_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full" fill="currentColor">
    <circle cx="12" cy="13.5" r="5" fill="none" stroke="currentColor" strokeWidth="1.9" />
    <circle cx="9.8" cy="13" r="1" />
    <circle cx="14.2" cy="13" r="1" />
    <path d="M9.5 15.8c.7.6 1.6.9 2.5.9s1.8-.3 2.5-.9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M12 8.5l1.2-4 3 .8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="17" cy="5.5" r="1.2" />
  </svg>
);
const GH_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full dark:text-white" fill="currentColor">
    <path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.3 1.2-3.2-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.9 1.2 1.9 1.2 3.2 0 4.5-2.7 5.5-5.3 5.8.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5Z" />
  </svg>
);
const TW_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full" fill="currentColor">
    <path d="M4.3 2 2 5.4V20h5.4v2.3h3l2.3-2.3h3.4L22 14.1V2H4.3Zm15.4 11.1-3 3h-4.6l-2.3 2.3v-2.3H5.9V4.3h13.8v8.8ZM16 7.4h-2v4.6h2V7.4Zm-4.6 0h-2v4.6h2V7.4Z" />
  </svg>
);
const TH_SVG = (
  <svg viewBox="0 0 24 24" className="w-full h-full dark:text-white" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <path d="M19 12a7 7 0 1 0-2.5 5.4" />
    <path d="M15.5 12c0 2-1.5 3.5-3.5 3.5S8.5 14 8.5 12 10 8.5 12 8.5c2 0 3.5 1.5 3.5 3.5v1a2 2 0 0 0 4 0v-1" />
  </svg>
);

const AMBIENT_ICONS: AmbientIcon[] = [
  // Left band
  { id: "i1", name: "YouTube", color: "#FF0000", pos: "top-[10%] left-[3%]", sizeClass: "w-14 h-14", opacityFactor: 1.15, rotate: "-10deg", baseDurationSec: 16, delay: "0s", drift: "cr-drift-a", tier: "LOW", mobileVisible: true, svg: YT_SVG },
  { id: "i2", name: "Instagram", color: "#E1306C", pos: "top-[48%] left-[5%]", sizeClass: "w-12 h-12", opacityFactor: 1.1, rotate: "12deg", baseDurationSec: 19, delay: "-4s", drift: "cr-drift-b", tier: "LOW", mobileVisible: true, svg: IG_SVG },
  { id: "i3", name: "Facebook", color: "#1877F2", pos: "bottom-[14%] left-[4%]", sizeClass: "w-11 h-11", opacityFactor: 1.05, rotate: "-8deg", baseDurationSec: 22, delay: "-7s", drift: "cr-drift-c", tier: "LOW", mobileVisible: true, svg: FB_SVG },
  { id: "i4", name: "Twitch", color: "#9146FF", pos: "top-[18%] left-[13%]", sizeClass: "w-10 h-10", opacityFactor: 0.95, rotate: "14deg", baseDurationSec: 24, delay: "-2s", drift: "cr-drift-b", tier: "MEDIUM", mobileVisible: true, svg: TW_SVG },
  { id: "i5", name: "Reddit", color: "#FF4500", pos: "bottom-[22%] left-[14%]", sizeClass: "w-11 h-11", opacityFactor: 1.0, rotate: "-12deg", baseDurationSec: 18, delay: "-10s", drift: "cr-drift-a", tier: "MEDIUM", svg: RD_SVG },
  { id: "i6", name: "TikTok", color: "#111827", pos: "top-[64%] left-[18%]", sizeClass: "w-8 h-8", opacityFactor: 0.72, rotate: "10deg", baseDurationSec: 26, delay: "-5s", drift: "cr-drift-c", tier: "HIGH", svg: TT_SVG },
  { id: "i7", name: "X", color: "#0F172A", pos: "top-[6%] left-[22%]", sizeClass: "w-8 h-8", opacityFactor: 0.68, rotate: "-14deg", baseDurationSec: 21, delay: "-9s", drift: "cr-drift-a", tier: "MEDIUM", svg: X_SVG },
  { id: "i8", name: "Spotify", color: "#1DB954", pos: "top-[34%] left-[20%]", sizeClass: "w-9 h-9", opacityFactor: 0.8, rotate: "6deg", baseDurationSec: 25, delay: "-13s", drift: "cr-drift-b", tier: "HIGH", svg: SP_SVG },

  // Inner subtle scattered field (softly faded by center transparent mask)
  { id: "i9", name: "Telegram", color: "#229ED9", pos: "top-[10%] left-[34%]", sizeClass: "w-7 h-7", opacityFactor: 0.62, rotate: "-8deg", baseDurationSec: 27, delay: "-3s", drift: "cr-drift-c", tier: "HIGH", svg: TG_SVG },
  { id: "i10", name: "Pinterest", color: "#E60023", pos: "bottom-[8%] left-[28%]", sizeClass: "w-8 h-8", opacityFactor: 0.68, rotate: "12deg", baseDurationSec: 23, delay: "-8s", drift: "cr-drift-a", tier: "HIGH", svg: PI_SVG },
  { id: "i11", name: "Threads", color: "#111827", pos: "top-[8%] left-[48%]", sizeClass: "w-7 h-7", opacityFactor: 0.5, rotate: "9deg", baseDurationSec: 29, delay: "-6s", drift: "cr-drift-b", tier: "HIGH", svg: TH_SVG },
  { id: "i12", name: "YouTube2", color: "#FF0000", pos: "bottom-[6%] left-[42%]", sizeClass: "w-8 h-8", opacityFactor: 0.55, rotate: "-6deg", baseDurationSec: 20, delay: "-11s", drift: "cr-drift-c", tier: "HIGH", svg: YT_SVG },
  { id: "i13", name: "Discord2", color: "#5865F2", pos: "top-[6%] right-[36%]", sizeClass: "w-7 h-7", opacityFactor: 0.58, rotate: "11deg", baseDurationSec: 22, delay: "-1s", drift: "cr-drift-a", tier: "HIGH", svg: DC_SVG },
  { id: "i14", name: "Instagram2", color: "#E1306C", pos: "bottom-[8%] right-[34%]", sizeClass: "w-8 h-8", opacityFactor: 0.62, rotate: "-10deg", baseDurationSec: 25, delay: "-14s", drift: "cr-drift-b", tier: "HIGH", svg: IG_SVG },

  // Right band
  { id: "i15", name: "LinkedIn", color: "#0A66C2", pos: "top-[10%] right-[3%]", sizeClass: "w-13 h-13", opacityFactor: 1.12, rotate: "10deg", baseDurationSec: 17, delay: "-3s", drift: "cr-drift-b", tier: "LOW", mobileVisible: true, svg: LI_SVG },
  { id: "i16", name: "Spotify2", color: "#1DB954", pos: "top-[44%] right-[4%]", sizeClass: "w-12 h-12", opacityFactor: 1.1, rotate: "-11deg", baseDurationSec: 20, delay: "-8s", drift: "cr-drift-a", tier: "LOW", mobileVisible: true, svg: SP_SVG },
  { id: "i17", name: "Telegram2", color: "#229ED9", pos: "bottom-[14%] right-[5%]", sizeClass: "w-12 h-12", opacityFactor: 1.1, rotate: "8deg", baseDurationSec: 23, delay: "-12s", drift: "cr-drift-c", tier: "LOW", mobileVisible: true, svg: TG_SVG },
  { id: "i18", name: "Discord", color: "#5865F2", pos: "top-[20%] right-[13%]", sizeClass: "w-11 h-11", opacityFactor: 0.98, rotate: "-9deg", baseDurationSec: 18, delay: "-5s", drift: "cr-drift-c", tier: "MEDIUM", mobileVisible: true, svg: DC_SVG },
  { id: "i19", name: "Pinterest2", color: "#E60023", pos: "bottom-[24%] right-[14%]", sizeClass: "w-10 h-10", opacityFactor: 0.95, rotate: "14deg", baseDurationSec: 24, delay: "-9s", drift: "cr-drift-a", tier: "MEDIUM", mobileVisible: true, svg: PI_SVG },
  { id: "i20", name: "GitHub", color: "#181717", pos: "top-[60%] right-[19%]", sizeClass: "w-9 h-9", opacityFactor: 0.78, rotate: "-12deg", baseDurationSec: 21, delay: "-4s", drift: "cr-drift-b", tier: "HIGH", svg: GH_SVG },
  { id: "i21", name: "Facebook2", color: "#1877F2", pos: "top-[8%] right-[23%]", sizeClass: "w-8 h-8", opacityFactor: 0.74, rotate: "-7deg", baseDurationSec: 28, delay: "-11s", drift: "cr-drift-a", tier: "MEDIUM", svg: FB_SVG },
  { id: "i22", name: "Twitch2", color: "#9146FF", pos: "top-[32%] right-[22%]", sizeClass: "w-8 h-8", opacityFactor: 0.76, rotate: "15deg", baseDurationSec: 19, delay: "-15s", drift: "cr-drift-b", tier: "HIGH", svg: TW_SVG },
  { id: "i23", name: "Reddit2", color: "#FF4500", pos: "bottom-[10%] right-[24%]", sizeClass: "w-8 h-8", opacityFactor: 0.72, rotate: "6deg", baseDurationSec: 26, delay: "-2s", drift: "cr-drift-c", tier: "MEDIUM", svg: RD_SVG },
  { id: "i24", name: "GitHub2", color: "#181717", pos: "top-[28%] left-[10%]", sizeClass: "w-8 h-8", opacityFactor: 0.75, rotate: "13deg", baseDurationSec: 22, delay: "-14s", drift: "cr-drift-c", tier: "HIGH", svg: GH_SVG },
];

interface HeroFloatingIconsProps {
  enabled?: boolean;
  density?: "LOW" | "MEDIUM" | "HIGH";
  speed?: "SLOW" | "NORMAL" | "LIVELY";
  opacityPercent?: number; // e.g. 22 => 0.22
  mobileEnabled?: boolean;
}

/**
 * Full-width transparent colorful animated social media background layer.
 * Zero boxes, borders, or white cards — blends seamlessly into active theme `var(--bg)`.
 */
export function HeroFloatingIcons({
  enabled = true,
  density = "HIGH",
  speed = "NORMAL",
  opacityPercent = 22,
  mobileEnabled = true,
}: HeroFloatingIconsProps) {
  if (!enabled) return null;

  const speedMultiplier = speed === "SLOW" ? 1.55 : speed === "LIVELY" ? 0.68 : 1;
  const baseOpacity = Math.max(0.08, Math.min(0.32, opacityPercent / 100));

  const visibleIcons = AMBIENT_ICONS.filter((icon) => {
    if (density === "LOW") return icon.tier === "LOW";
    if (density === "MEDIUM") return icon.tier === "LOW" || icon.tier === "MEDIUM";
    return true;
  });

  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0 overflow-hidden select-none",
        !mobileEnabled && "hidden sm:block"
      )}
    >
      {visibleIcons.map((icon) => (
        <div
          key={icon.id}
          className={`${icon.drift} absolute ${icon.pos} ${icon.sizeClass} ${
            icon.mobileVisible ? "block" : "hidden md:block"
          }`}
          style={
            {
              color: icon.color,
              opacity: Math.min(0.32, Number((baseOpacity * icon.opacityFactor).toFixed(3))),
              "--r": icon.rotate,
              "--d": `${Math.round(icon.baseDurationSec * speedMultiplier)}s`,
              "--delay": icon.delay,
            } as CSSProperties
          }
        >
          {icon.svg}
        </div>
      ))}

      {/* Soft transparent mask matching active page bg so foreground text stays razor-sharp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 46% 68% at 50% 50%, var(--bg) 28%, transparent 100%)",
        }}
      />
    </div>
  );
}

function cn(...classes: Array<string | false | undefined>) {
  return classes.filter(Boolean).join(" ");
}
