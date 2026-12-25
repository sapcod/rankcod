"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className = "",
  heightClass = "h-11 sm:h-12",
}: {
  className?: string;
  heightClass?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href="/"
      aria-label="Degepe — Home"
      className={cn(
        "group inline-flex items-center select-none rounded-xl px-1.5 py-1 transition-transform hover:scale-[1.02] dark:bg-white/95 dark:px-2.5 dark:py-1 dark:shadow-sm",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/degepe-logo-uploaded.png"
        alt="DEGEPE"
        className={cn(heightClass, "w-auto object-contain")}
      />
    </Link>
  );
}
