"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className = "",
  heightClass = "h-11 sm:h-12",
  href = "/",
  ariaLabel,
  onClick,
}: {
  className?: string;
  heightClass?: string;
  compact?: boolean;
  href?: string;
  ariaLabel?: string;
  onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}) {
  return (
    <Link
      href={href}
      onClick={onClick}
      aria-label={ariaLabel ?? (href === "/" ? "Degepe — Home" : "Degepe — Panel Home")}
      className={cn(
        "group inline-flex items-center select-none bg-transparent px-1 py-0.5 transition-transform hover:scale-[1.02]",
        className
      )}
    >
      {/* Theme-adaptive logo: automatically matches admin --accent theme color */}
      <span className="relative inline-flex items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/degepe-logo-uploaded.png"
          alt="DEGEPE"
          decoding="async"
          className={cn(heightClass, "w-auto object-contain opacity-0 pointer-events-none select-none")}
        />
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[var(--accent,#1818F5)] transition-colors duration-300"
          style={{
            WebkitMaskImage: "url(/degepe-logo-uploaded.png)",
            maskImage: "url(/degepe-logo-uploaded.png)",
            WebkitMaskSize: "contain",
            maskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
          }}
        />
      </span>
    </Link>
  );
}
