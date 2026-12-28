"use client";

import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import {
  getDeterministicGradient,
  getDeterministicInitials,
  type BannerFitMode,
  type CreatorImageType,
} from "@/services/media";

export interface CreatorAvatarProps {
  name: string;
  initials?: string;
  src?: string | null;
  imageType?: CreatorImageType;
  accentGradient?: string;
  sizePx?: number;
  roundedClass?: string;
  cropZoom?: number;
  cropX?: number;
  cropY?: number;
  rotation?: number;
  className?: string;
}

/**
 * Universal creator image & logo renderer:
 * - PHOTO / SOCIAL_IMAGE -> `object-cover` with focal point, zoom, rotation
 * - LOGO -> `object-contain` with safe internal padding, neutral bg, no distortion
 * - Missing / INITIALS -> crisp deterministic initials fallback (zero broken images)
 */
export function CreatorAvatar({
  name,
  initials,
  src,
  imageType = "INITIALS",
  accentGradient,
  sizePx = 44,
  roundedClass = "rounded-full",
  cropZoom = 1,
  cropX = 50,
  cropY = 50,
  rotation = 0,
  className,
}: CreatorAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const safeInitials = initials || getDeterministicInitials(name);
  const safeGradient = accentGradient || getDeterministicGradient(name);
  const fontSize = Math.max(10, Math.round(sizePx * 0.28));

  const showImage = Boolean(src) && !imgFailed && imageType !== "INITIALS";
  const isLogo = imageType === "LOGO";

  if (!showImage) {
    return (
      <div
        role="img"
        aria-label={name}
        style={{ width: sizePx, height: sizePx, fontSize }}
        className={cn(
          "flex shrink-0 items-center justify-center bg-gradient-to-br font-bold text-white select-none",
          roundedClass,
          safeGradient,
          className
        )}
      >
        {safeInitials}
      </div>
    );
  }

  return (
    <div
      style={{ width: sizePx, height: sizePx }}
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden border border-[var(--border)]",
        isLogo ? "bg-[var(--surface-muted)] p-1.5" : "bg-[var(--surface)]",
        roundedClass,
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src!}
        alt={name}
        loading="lazy"
        onError={() => setImgFailed(true)}
        style={{
          objectFit: isLogo ? "contain" : "cover",
          objectPosition: `${cropX}% ${cropY}%`,
          transform: `scale(${cropZoom}) rotate(${rotation}deg)`,
        }}
        className="h-full w-full transition-transform duration-150"
      />
    </div>
  );
}

interface PlatformBrandSpec {
  bg: string;
  match: (key: string) => boolean;
  svg: React.ReactNode;
}

const PLATFORM_BRANDS: PlatformBrandSpec[] = [
  {
    bg: "#FF0000",
    match: (k) => k.includes("youtube"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[72%] h-[72%]" fill="currentColor">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
      </svg>
    ),
  },
  {
    bg: "linear-gradient(135deg,#F58529 0%,#DD2A7B 50%,#8134AF 100%)",
    match: (k) => k.includes("instagram"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[70%] h-[70%]" fill="none" stroke="currentColor" strokeWidth="2.2">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    bg: "#1877F2",
    match: (k) => k.includes("facebook"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[70%] h-[70%]" fill="currentColor">
        <path d="M14 13.5h2.5l1-4H14v-2c0-1 .5-2 2-2h1.5V2.1C17.2 2 16 2 14.6 2 11.9 2 10 3.7 10 6.7V9.5H7v4h3V22h4v-8.5Z" />
      </svg>
    ),
  },
  {
    bg: "#0A66C2",
    match: (k) => k.includes("linkedin"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]" fill="currentColor">
        <path d="M6.9 8.6H3.4V20h3.5V8.6ZM5.1 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM20.6 13.2c0-3.2-1.7-4.8-4.1-4.8a3.6 3.6 0 0 0-3.2 1.8V8.6H9.9V20h3.4v-6.1c0-1.6.3-3.1 2.2-3.1s1.9 1.8 1.9 3.2V20h3.2v-6.8Z" />
      </svg>
    ),
  },
  {
    bg: "#0F172A",
    match: (k) => k === "x" || k.includes("twitter") || k.startsWith("xtwitter"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="currentColor">
        <path d="M18.2 2h3.3l-7.2 8.2L22.8 22h-6.6l-5.2-6.8L5 22H1.7l7.7-8.8L1.2 2h6.8l4.7 6.2L18.2 2Zm-1.2 18h1.8L7.1 3.9H5.2L17 20Z" />
      </svg>
    ),
  },
  {
    bg: "#111827",
    match: (k) => k.includes("tiktok"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]" fill="currentColor">
        <path d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-3.4v13.6a2.9 2.9 0 1 1-2-2.7V9.4a6.3 6.3 0 1 0 5.4 6.2V8.8a8.2 8.2 0 0 0 4.8 1.5V6.9a4.8 4.8 0 0 1-1-.2Z" />
      </svg>
    ),
  },
  {
    bg: "#1DB954",
    match: (k) => k.includes("spotify"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[74%] h-[74%]" fill="currentColor">
        <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.6 14.4a.7.7 0 0 1-1 .2c-2.4-1.5-5.4-1.8-9-.9a.7.7 0 0 1-.4-1.4c4-.9 7.4-.5 10.1 1.1.3.2.4.6.3 1Zm1.2-2.7a.85.85 0 0 1-1.2.3c-2.7-1.7-6.8-2.2-10-1.2a.85.85 0 0 1-.5-1.6c3.7-1.1 8.3-.6 11.4 1.3.4.2.5.8.3 1.2Zm.1-2.8C14.7 9 9.3 8.8 6.2 9.8a1 1 0 0 1-.6-1.9c3.6-1.1 9.6-.9 13.3 1.3a1 1 0 0 1-1 1.7Z" />
      </svg>
    ),
  },
  {
    bg: "#181717",
    match: (k) => k.includes("github"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[72%] h-[72%]" fill="currentColor">
        <path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.3 1.2-3.2-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.9 1.2 1.9 1.2 3.2 0 4.5-2.7 5.5-5.3 5.8.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5Z" />
      </svg>
    ),
  },
  {
    bg: "#9146FF",
    match: (k) => k.includes("twitch"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]" fill="currentColor">
        <path d="M4.3 2 2 5.4V20h5.4v2.3h3l2.3-2.3h3.4L22 14.1V2H4.3Zm15.4 11.1-3 3h-4.6l-2.3 2.3v-2.3H5.9V4.3h13.8v8.8ZM16 7.4h-2v4.6h2V7.4Zm-4.6 0h-2v4.6h2V7.4Z" />
      </svg>
    ),
  },
  {
    bg: "#1B2838",
    match: (k) => k.includes("steam"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[74%] h-[74%]" fill="currentColor">
        <path d="M12 2a10 10 0 0 0-9.9 8.7l5.4 2.2a2.9 2.9 0 0 1 1.6-.5l2.4-3.5v-.1a3.8 3.8 0 1 1 3.8 3.8h-.1l-3.4 2.4a2.9 2.9 0 0 1-5.8.4L2.2 14A10 10 0 1 0 12 2Zm3.3 8.8a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6Zm-6.3 7.6a2 2 0 0 0 2.6-1.1 2 2 0 0 0-1-2.6l-1.5-.6a1.5 1.5 0 0 1 1.2 2.8l-1.3-.5a2 2 0 0 0 0 2Z" />
      </svg>
    ),
  },
  {
    bg: "#95BF47",
    match: (k) => k.includes("shopify"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]" fill="currentColor">
        <path d="M18.4 6.5a.4.4 0 0 0-.4-.3h-1.6c-.1-.9-.7-2.6-2.5-2.8a2.4 2.4 0 0 0-1.6.4A3.1 3.1 0 0 0 9.2 6H7.6a.4.4 0 0 0-.4.3L5.6 20.1l13.9 2.4 1.9-.5L18.4 6.5ZM11.8 5.2a1.7 1.7 0 0 1 1.1-.4c.8.1 1.1 1 1.2 1.4h-3.4a2 2 0 0 1 1.1-1Zm1.3 10.6c-.6 1.2-2.2 1.5-3.4 1l.4-1.3c1 .4 1.8.3 2-.2.2-.5-.4-.8-1-1.1-1-.5-1.9-1.2-1.6-2.6.3-1.2 1.4-2 2.8-1.9.7 0 1.4.2 1.9.6l-.5 1.2a2.6 2.6 0 0 0-1.5-.5c-.7 0-1.2.3-1.2.8s.5.8 1.2 1.1c1 .5 1.8 1.2 1.5 2.5Z" />
      </svg>
    ),
  },
  {
    bg: "#F1641E",
    match: (k) => k.includes("etsy"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[64%] h-[64%]" fill="currentColor">
        <path d="M9 5.5h8.2l-.3 3.3h-.8c-.3-1.3-.8-1.7-2-1.7h-3.2v4.3h2.8c1 0 1.3-.4 1.6-1.4h.8v4.2h-.8c-.3-1.1-.6-1.3-1.6-1.3h-2.8v4.8c0 1 .4 1.2 1.6 1.2h2.6c1.4 0 2-.5 2.6-2h.9l-.6 3.6H6.6v-.9c1.3-.1 1.5-.4 1.5-1.6V7c0-1.2-.2-1.5-1.5-1.6v-.9H9Z" />
      </svg>
    ),
  },
  {
    bg: "#EA4C89",
    match: (k) => k.includes("dribbble"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[70%] h-[70%]" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9.2" />
        <path d="M8.5 3.6c3.8 5 6.4 10.2 7.8 16.5M3.3 10.5c5.7 0 10.8-1 15.1-4.1M6.3 19.3c2.8-4.7 6.8-6.6 14.3-5.2" />
      </svg>
    ),
  },
  {
    bg: "#229ED9",
    match: (k) => k.includes("telegram"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]" fill="currentColor">
        <path d="M21.9 4.3a1 1 0 0 0-1.3-.3L2.8 11.1a.9.9 0 0 0 0 1.7l4.6 1.6 1.7 5.4a.8.8 0 0 0 1.3.4l2.7-2.4 4.7 3.5a.9.9 0 0 0 1.4-.5l3-15.4a1 1 0 0 0-.3-1.1Zm-4.7 4.4-7.4 6.6-.4 3.2-1.1-3.6 8.9-6.2Z" />
      </svg>
    ),
  },
  {
    bg: "#5865F2",
    match: (k) => k.includes("discord"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[72%] h-[72%]" fill="currentColor">
        <path d="M19.3 5.3A17.7 17.7 0 0 0 15 4a12 12 0 0 0-.6 1.2 16 16 0 0 0-4.8 0A12 12 0 0 0 9 4a17.7 17.7 0 0 0-4.3 1.3C2 9.4 1.2 13.4 1.6 17.3a17.8 17.8 0 0 0 5.3 2.7 13 13 0 0 0 1.1-1.9 11.6 11.6 0 0 1-1.8-.9l.4-.3a12.7 12.7 0 0 0 10.8 0l.4.3a11.6 11.6 0 0 1-1.8.9 13 13 0 0 0 1.1 1.9 17.8 17.8 0 0 0 5.3-2.7c.5-4.5-.8-8.5-3.1-12ZM8.5 15c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1S9.6 15 8.5 15Zm7 0c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1S16.6 15 15.5 15Z" />
      </svg>
    ),
  },
  {
    bg: "#FF4500",
    match: (k) => k.includes("reddit"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[74%] h-[74%]" fill="currentColor">
        <circle cx="12" cy="13.5" r="5" fill="none" stroke="currentColor" strokeWidth="1.9" />
        <circle cx="9.8" cy="13" r="1.1" />
        <circle cx="14.2" cy="13" r="1.1" />
        <path d="M9.5 15.8c.7.6 1.6.9 2.5.9s1.8-.3 2.5-.9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M12 8.5l1.2-4 3 .8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="17" cy="5.5" r="1.2" />
      </svg>
    ),
  },
  {
    bg: "#E60023",
    match: (k) => k.includes("pinterest"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[70%] h-[70%]" fill="currentColor">
        <path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.1-2 0-2.9l1-4.3s-.3-.6-.3-1.4c0-1.3.8-2.3 1.7-2.3.8 0 1.2.6 1.2 1.3 0 .8-.5 2-.8 3.1-.2.9.5 1.7 1.4 1.7 1.7 0 2.9-1.8 2.9-4.3 0-2.2-1.6-3.8-3.9-3.8-2.7 0-4.2 2-4.2 4.1 0 .8.3 1.7.7 2.2a.3.3 0 0 1 .1.3l-.3 1.1c0 .2-.1.2-.3.1-1.2-.6-2-2.4-2-3.8 0-3.1 2.3-6 6.5-6 3.4 0 6.1 2.4 6.1 5.7 0 3.4-2.1 6.1-5.1 6.1-1 0-1.9-.5-2.3-1.1l-.6 2.4c-.2.9-.8 2-1.2 2.7A10 10 0 1 0 12 2Z" />
      </svg>
    ),
  },
  {
    bg: "#FF6719",
    match: (k) => k.includes("substack"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="currentColor">
        <path d="M4 4h16v2.2H4V4Zm0 4.4h16v2.2H4V8.4Zm0 4.4h16V21l-8-4.5L4 21v-8.2Z" />
      </svg>
    ),
  },
  {
    bg: "#1769FF",
    match: (k) => k.includes("behance"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[74%] h-[74%]" fill="currentColor">
        <path d="M3 7h5c2 0 3.2 1 3.2 2.6 0 1-.5 1.8-1.4 2.1 1.2.3 1.9 1.2 1.9 2.5C11.7 16 10.4 17 8.2 17H3V7Zm2.2 4h2.4c.8 0 1.3-.4 1.3-1.1S8.4 8.8 7.6 8.8H5.2V11Zm0 4.2h2.7c.9 0 1.5-.4 1.5-1.2s-.6-1.2-1.5-1.2H5.2v2.4ZM14.3 7.4h4.8v1.4h-4.8V7.4ZM17 9.6c2.5 0 4 1.7 4 4.1v.5h-5.8c.2 1 .9 1.5 1.9 1.5.7 0 1.3-.3 1.6-.8l1.9.6c-.6 1.2-1.9 1.9-3.5 1.9-2.5 0-4.2-1.6-4.2-3.9s1.7-3.9 4.1-3.9Zm1.8 3.2c-.2-.9-.8-1.5-1.8-1.5s-1.6.6-1.8 1.5h3.6Z" />
      </svg>
    ),
  },
  {
    bg: "#111827",
    match: (k) => k.includes("threads"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M19 12a7 7 0 1 0-2.5 5.4" />
        <path d="M15.5 12c0 2-1.5 3.5-3.5 3.5S8.5 14 8.5 12 10 8.5 12 8.5c2 0 3.5 1.5 3.5 3.5v1a2 2 0 0 0 4 0v-1" />
      </svg>
    ),
  },
  {
    bg: "#000000",
    match: (k) => k.includes("medium"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[74%] h-[74%]" fill="currentColor">
        <circle cx="7" cy="12" r="4.8" />
        <ellipse cx="15.2" cy="12" rx="2.5" ry="4.5" />
        <ellipse cx="20.2" cy="12" rx="1.1" ry="4.1" />
      </svg>
    ),
  },
  {
    bg: "#DA552F",
    match: (k) => k.includes("producthunt"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[62%] h-[62%]" fill="currentColor">
        <path d="M7 5h6.5a4.5 4.5 0 0 1 0 9H9.5v5H7V5Zm2.5 2.5v4h4a2 2 0 0 0 0-4h-4Z" />
      </svg>
    ),
  },
  {
    bg: "#25D366",
    match: (k) => k.includes("whatsapp"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[70%] h-[70%]" fill="currentColor">
        <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.5 14.1c-.2.7-1.4 1.3-2 1.4-.5.1-1.2.1-1.9-.1-.5-.2-1.1-.4-1.9-.7-3.3-1.4-5.4-4.7-5.6-4.9-.2-.2-1.3-1.7-1.3-3.3 0-1.6.8-2.4 1.1-2.7.3-.3.7-.4.9-.4h.7c.2 0 .5 0 .7.6.3.6.9 2.2 1 2.3.1.2.1.4 0 .6-.1.2-.2.3-.3.5-.2.2-.3.4-.5.5-.2.2-.3.4-.1.7.2.3.9 1.5 2 2.4 1.4 1.2 2.5 1.6 2.9 1.8.3.2.5.1.7-.1.2-.2.8-.9 1-1.3.2-.3.4-.3.7-.2.3.1 1.9.9 2.2 1.1.3.2.5.2.6.4.1.2.1.9-.1 1.5Z" />
      </svg>
    ),
  },
  {
    bg: "#FFFC00",
    match: (k) => k.includes("snapchat"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[72%] h-[72%] text-[#111827]" fill="currentColor">
        <path d="M12 3c-3 0-4.9 2-4.9 5v1.6c-.5.2-1 .1-1.4 0-.4-.1-.8.2-.7.6.1.4.6.7 1.2.9.2.1.3.3.2.5-.5 1.4-1.6 2.5-3 3-.4.1-.5.6-.1.9.8.5 1.8.8 2.8 1 .2.1.3.3.3.5.1.5.5.8 1 .7.7-.1 1.4-.2 2.1.2.7.4 1.5.7 2.5.7s1.8-.3 2.5-.7c.7-.4 1.4-.3 2.1-.2.5.1.9-.2 1-.7 0-.2.1-.4.3-.5 1-.2 2-.5 2.8-1 .4-.3.3-.8-.1-.9-1.4-.5-2.5-1.6-3-3-.1-.2 0-.4.2-.5.6-.2 1.1-.5 1.2-.9.1-.4-.3-.7-.7-.6-.4.1-.9.2-1.4 0V8c0-3-1.9-5-4.9-5Z" />
      </svg>
    ),
  },
  {
    bg: "#0085FF",
    match: (k) => k.includes("bluesky"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[70%] h-[70%]" fill="currentColor">
        <path d="M12 11.4C9.9 7.4 5.5 4.2 3.3 5.7c-1.8 1.2-.8 5.2.3 7.5 1 2.2 3.2 2.9 5.3 2.6-2.9.6-4.7 2.3-2.6 4.7 2.6 2.9 4.9-.5 5.7-2.2.8 1.7 3.1 5.1 5.7 2.2 2.1-2.4.3-4.1-2.6-4.7 2.1.3 4.3-.4 5.3-2.6 1.1-2.3 2.1-6.3.3-7.5-2.2-1.5-6.6 1.7-8.7 5.7Z" />
      </svg>
    ),
  },
  {
    bg: "#2563EB",
    match: (k) => k.includes("saas") || k.includes("startup") || k.includes("company") || k.includes("website"),
    svg: (
      <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M3.5 9h17M3.5 15h17M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18" />
      </svg>
    ),
  },
];

const DEFAULT_PLATFORM_BRAND: PlatformBrandSpec = {
  bg: "var(--accent)",
  match: () => true,
  svg: (
    <svg viewBox="0 0 24 24" className="w-[68%] h-[68%]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M3.5 9h17M3.5 15h17M12 3a13.5 13.5 0 0 1 0 18M12 3a13.5 13.5 0 0 0 0 18" />
    </svg>
  ),
};

/**
 * Independent platform logo badge displaying real recognizable brand SVGs
 * instead of two-letter text placeholders.
 */
export function PlatformIcon({
  platform,
  sizePx = 18,
  className,
}: {
  platform: string;
  sizePx?: number;
  className?: string;
}) {
  const key = platform.toLowerCase().replace(/[^a-z]/g, "");
  const match = PLATFORM_BRANDS.find((b) => b.match(key)) ?? DEFAULT_PLATFORM_BRAND;
  const isGradient = match.bg.startsWith("linear-gradient");

  return (
    <span
      title={platform}
      aria-label={platform}
      style={{
        width: sizePx,
        height: sizePx,
        background: isGradient ? match.bg : undefined,
        backgroundColor: isGradient ? undefined : match.bg,
      }}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-md text-white leading-none shadow-xs",
        className
      )}
    >
      {match.svg}
    </span>
  );
}

/**
 * Renders a creator/channel avatar underneath with its social category/platform
 * icon badge cleanly stacked above it in normal flow so the badge never clips
 * inside cards, tables, dropdowns, or overflow-hidden containers.
 */
export function CreatorAvatarWithBadge({
  platform,
  badgeSizePx,
  surfaceClassName = "bg-[var(--surface)]",
  wrapperClassName,
  ...avatarProps
}: CreatorAvatarProps & {
  platform: string;
  badgeSizePx?: number;
  surfaceClassName?: string;
  wrapperClassName?: string;
}) {
  const sizePx = avatarProps.sizePx ?? 44;
  const resolvedBadgePx =
    badgeSizePx ?? Math.max(12, Math.min(22, Math.round(sizePx * 0.34)));
  const overlapPx = Math.max(4, Math.round(resolvedBadgePx * 0.38));

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 flex-col items-center justify-center overflow-visible",
        wrapperClassName
      )}
    >
      <span
        style={{ marginBottom: -overlapPx }}
        className={cn(
          "relative z-10 inline-flex shrink-0 items-center justify-center rounded-full p-[2px] shadow-xs ring-1 ring-[var(--border)]",
          surfaceClassName
        )}
      >
        <PlatformIcon
          platform={platform}
          sizePx={resolvedBadgePx}
          className="rounded-full"
        />
      </span>
      <CreatorAvatar {...avatarProps} />
    </span>
  );
}

/**
 * Social link / account avatar that renders the auto-fetched profile picture
 * underneath with the social category/platform icon badge cleanly stacked on top
 * (in normal flow so it never clips), and falls back to the official PlatformIcon
 * when no image is available or loading fails.
 */
export function SocialLinkAvatar({
  platform,
  label,
  src,
  sizePx = 36,
  className,
}: {
  platform: string;
  label: string;
  src?: string | null;
  sizePx?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <PlatformIcon
        platform={platform}
        sizePx={sizePx}
        className={cn("rounded-xl shrink-0", className)}
      />
    );
  }

  const badgePx = Math.max(12, Math.min(20, Math.round(sizePx * 0.36)));
  const overlapPx = Math.max(4, Math.round(badgePx * 0.38));

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 flex-col items-center justify-center overflow-visible",
        className
      )}
    >
      <span
        style={{ marginBottom: -overlapPx }}
        className="relative z-10 inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--surface)] p-[2px] shadow-xs ring-1 ring-[var(--border)]"
      >
        <PlatformIcon platform={platform} sizePx={badgePx} className="rounded-full" />
      </span>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={label}
        loading="lazy"
        onError={() => setFailed(true)}
        style={{ width: sizePx, height: sizePx }}
        className="shrink-0 rounded-xl border border-[var(--border)] bg-[var(--surface)] object-cover"
      />
    </span>
  );
}

export function BannerImage({
  src,
  alt,
  fitMode = "SMART_FIT",
  aspectClass = "aspect-[2/1]",
  fallbackGradient = "from-[#0B1221] via-[#172554] to-[#2563EB]",
  className,
}: {
  src?: string | null;
  alt: string;
  fitMode?: BannerFitMode;
  aspectClass?: string;
  fallbackGradient?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative w-full overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface-muted)]",
        aspectClass,
        className
      )}
    >
      {src ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src}
          alt={alt}
          loading="lazy"
          className={cn(
            "h-full w-full",
            fitMode === "SMART_FIT" ? "object-contain p-2" : "object-cover"
          )}
        />
      ) : (
        <div className={cn("h-full w-full bg-gradient-to-br", fallbackGradient)} />
      )}
    </div>
  );
}
