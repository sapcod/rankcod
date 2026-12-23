import type { CSSProperties } from "react";

interface FloatingBadge {
  label: string;
  color: string;
  pos: string;
  size: string;
  rotate: string;
  duration: string;
  delay: string;
  svg: React.ReactNode;
}

const BADGES: FloatingBadge[] = [
  // ---- LEFT CLUSTER (7 icons) ----
  {
    label: "YouTube",
    color: "#FF0000",
    pos: "top-0 left-0",
    size: "h-12 w-12",
    rotate: "-7deg",
    duration: "6.2s",
    delay: "0s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.2 31.2 0 0 0 0 12a31.2 31.2 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.2 31.2 0 0 0 24 12a31.2 31.2 0 0 0-.5-5.8ZM9.6 15.6V8.4l6.3 3.6-6.3 3.6Z" />
      </svg>
    ),
  },
  {
    label: "Instagram",
    color: "#E1306C",
    pos: "top-4 left-16",
    size: "h-10 w-10",
    rotate: "8deg",
    duration: "7.1s",
    delay: "0.7s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    label: "X",
    color: "#111827",
    pos: "top-16 left-3",
    size: "h-9 w-9",
    rotate: "-4deg",
    duration: "5.7s",
    delay: "1.2s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 dark:text-white" fill="currentColor" aria-hidden="true">
        <path d="M18.2 2h3.3l-7.2 8.2L22.8 22h-6.6l-5.2-6.8L5 22H1.7l7.7-8.8L1.2 2h6.8l4.7 6.2L18.2 2Zm-1.2 18h1.8L7.1 3.9H5.2L17 20Z" />
      </svg>
    ),
  },
  {
    label: "Facebook",
    color: "#1877F2",
    pos: "top-20 left-20",
    size: "h-11 w-11",
    rotate: "6deg",
    duration: "6.8s",
    delay: "0.4s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M14 13.5h2.5l1-4H14v-2c0-1 .5-2 2-2h1.5V2.1C17.2 2 16 2 14.6 2 11.9 2 10 3.7 10 6.7V9.5H7v4h3V22h4v-8.5Z" />
      </svg>
    ),
  },
  {
    label: "Reddit",
    color: "#FF4500",
    pos: "top-32 left-1",
    size: "h-10 w-10",
    rotate: "9deg",
    duration: "6.4s",
    delay: "1.8s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <circle cx="12" cy="13.5" r="6" opacity="0.2" />
        <circle cx="12" cy="13.5" r="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="9.8" cy="13" r="1" />
        <circle cx="14.2" cy="13" r="1" />
        <path d="M9.5 15.8c.7.6 1.6.9 2.5.9s1.8-.3 2.5-.9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M12 8.5l1.2-4 3 .8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="17" cy="5.5" r="1.2" />
      </svg>
    ),
  },
  {
    label: "Twitch",
    color: "#9146FF",
    pos: "top-36 left-16",
    size: "h-10 w-10",
    rotate: "-8deg",
    duration: "7.4s",
    delay: "1s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M4.3 2 2 5.4V20h5.4v2.3h3l2.3-2.3h3.4L22 14.1V2H4.3Zm15.4 11.1-3 3h-4.6l-2.3 2.3v-2.3H5.9V4.3h13.8v8.8ZM16 7.4h-2v4.6h2V7.4Zm-4.6 0h-2v4.6h2V7.4Z" />
      </svg>
    ),
  },
  {
    label: "TikTok",
    color: "#000000",
    pos: "top-44 left-32",
    size: "h-9 w-9",
    rotate: "5deg",
    duration: "5.9s",
    delay: "1.5s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 dark:text-white" fill="currentColor" aria-hidden="true">
        <path d="M19.6 6.7a4.8 4.8 0 0 1-3.8-4.2V2h-3.4v13.6a2.9 2.9 0 1 1-2-2.7V9.4a6.3 6.3 0 1 0 5.4 6.2V8.8a8.2 8.2 0 0 0 4.8 1.5V6.9a4.8 4.8 0 0 1-1-.2Z" />
      </svg>
    ),
  },

  // ---- RIGHT CLUSTER (7 icons) ----
  {
    label: "LinkedIn",
    color: "#0A66C2",
    pos: "top-0 right-0",
    size: "h-12 w-12",
    rotate: "7deg",
    duration: "6.5s",
    delay: "0.3s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M20.4 20.4h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.3V9h3.4v1.6h.1c.5-.9 1.7-1.9 3.4-1.9 3.6 0 4.3 2.4 4.3 5.5v6.2ZM5.3 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2ZM7.1 20.4H3.6V9h3.5v11.4ZM22.2 0H1.8C.8 0 0 .8 0 1.7v20.6c0 .9.8 1.7 1.8 1.7h20.4c1 0 1.8-.8 1.8-1.7V1.7C24 .8 23.2 0 22.2 0Z" />
      </svg>
    ),
  },
  {
    label: "Spotify",
    color: "#1DB954",
    pos: "top-4 right-16",
    size: "h-10 w-10",
    rotate: "-6deg",
    duration: "7.3s",
    delay: "0.9s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.6 14.4a.6.6 0 0 1-.9.2c-2.4-1.5-5.4-1.8-9-.9a.6.6 0 0 1-.3-1.2c3.9-.9 7.2-.5 9.9 1.1.3.2.4.5.3.8Zm1.2-2.7a.8.8 0 0 1-1.1.3c-2.7-1.7-6.9-2.2-10.1-1.2a.8.8 0 0 1-.4-1.5c3.7-1.1 8.3-.6 11.4 1.3.4.2.5.7.2 1.1Zm.1-2.8C14.7 9 9.3 8.8 6.2 9.8a1 1 0 0 1-.5-1.8c3.6-1.1 9.5-.9 13.3 1.3a1 1 0 0 1-1.1 1.6Z" />
      </svg>
    ),
  },
  {
    label: "Telegram",
    color: "#229ED9",
    pos: "top-16 right-3",
    size: "h-9 w-9",
    rotate: "5deg",
    duration: "6.0s",
    delay: "1.3s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="currentColor" aria-hidden="true">
        <path d="M21.9 4.3a1 1 0 0 0-1.3-.3L2.8 11.1a.9.9 0 0 0 0 1.7l4.6 1.6 1.7 5.4a.8.8 0 0 0 1.3.4l2.7-2.4 4.7 3.5a.9.9 0 0 0 1.4-.5l3-15.4a1 1 0 0 0-.3-1.1Zm-4.7 4.4-7.4 6.6-.4 3.2-1.1-3.6 8.9-6.2Z" />
      </svg>
    ),
  },
  {
    label: "GitHub",
    color: "#181717",
    pos: "top-20 right-20",
    size: "h-11 w-11",
    rotate: "-7deg",
    duration: "6.9s",
    delay: "0.5s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5 dark:text-white" fill="currentColor" aria-hidden="true">
        <path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.8 0-1.3.5-2.3 1.2-3.2-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.9 1.2 1.9 1.2 3.2 0 4.5-2.7 5.5-5.3 5.8.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5Z" />
      </svg>
    ),
  },
  {
    label: "Discord",
    color: "#5865F2",
    pos: "top-32 right-1",
    size: "h-10 w-10",
    rotate: "-9deg",
    duration: "6.3s",
    delay: "1.9s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M19.3 5.3A17.7 17.7 0 0 0 15 4a12 12 0 0 0-.6 1.2 16 16 0 0 0-4.8 0A12 12 0 0 0 9 4a17.7 17.7 0 0 0-4.3 1.3C2 9.4 1.2 13.4 1.6 17.3a17.8 17.8 0 0 0 5.3 2.7 13 13 0 0 0 1.1-1.9 11.6 11.6 0 0 1-1.8-.9l.4-.3a12.7 12.7 0 0 0 10.8 0l.4.3a11.6 11.6 0 0 1-1.8.9 13 13 0 0 0 1.1 1.9 17.8 17.8 0 0 0 5.3-2.7c.5-4.5-.8-8.5-3.1-12ZM8.5 15c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1S9.6 15 8.5 15Zm7 0c-1 0-1.9-1-1.9-2.1s.8-2.1 1.9-2.1 1.9 1 1.9 2.1S16.6 15 15.5 15Z" />
      </svg>
    ),
  },
  {
    label: "Pinterest",
    color: "#E60023",
    pos: "top-36 right-16",
    size: "h-10 w-10",
    rotate: "8deg",
    duration: "7.6s",
    delay: "1.1s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
        <path d="M12 2a10 10 0 0 0-3.6 19.3c-.1-.8-.1-2 0-2.9l1-4.3s-.3-.6-.3-1.4c0-1.3.8-2.3 1.7-2.3.8 0 1.2.6 1.2 1.3 0 .8-.5 2-.8 3.1-.2.9.5 1.7 1.4 1.7 1.7 0 2.9-1.8 2.9-4.3 0-2.2-1.6-3.8-3.9-3.8-2.7 0-4.2 2-4.2 4.1 0 .8.3 1.7.7 2.2a.3.3 0 0 1 .1.3l-.3 1.1c0 .2-.1.2-.3.1-1.2-.6-2-2.4-2-3.8 0-3.1 2.3-6 6.5-6 3.4 0 6.1 2.4 6.1 5.7 0 3.4-2.1 6.1-5.1 6.1-1 0-1.9-.5-2.3-1.1l-.6 2.4c-.2.9-.8 2-1.2 2.7A10 10 0 1 0 12 2Z" />
      </svg>
    ),
  },
  {
    label: "Threads",
    color: "#111827",
    pos: "top-44 right-32",
    size: "h-9 w-9",
    rotate: "-5deg",
    duration: "5.8s",
    delay: "1.6s",
    svg: (
      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 dark:text-white" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M19 12a7 7 0 1 0-2.5 5.4" />
        <path d="M15.5 12c0 2-1.5 3.5-3.5 3.5S8.5 14 8.5 12 10 8.5 12 8.5c2 0 3.5 1.5 3.5 3.5v1a2 2 0 0 0 4 0v-1" />
      </svg>
    ),
  },
];

export function HeroFloatingIcons() {
  return (
    <div aria-hidden="true" className="pointer-events-none hidden lg:block">
      {BADGES.map((b) => (
        <div
          key={b.label}
          className={`cr-float absolute ${b.pos} ${b.size} flex items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)]/92 shadow-xs backdrop-blur-xs opacity-85`}
          style={
            {
              color: b.color,
              "--r": b.rotate,
              "--d": b.duration,
              "--delay": b.delay,
            } as CSSProperties
          }
          title={b.label}
        >
          {b.svg}
        </div>
      ))}
    </div>
  );
}
