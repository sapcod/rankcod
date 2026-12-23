"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandLogo({
  className = "",
  heightClass = "h-10 sm:h-11",
}: {
  className?: string;
  heightClass?: string;
}) {
  return (
    <Link
      href="/"
      aria-label="Degepe — Home"
      className={cn(
        "group inline-flex items-center select-none transition-transform hover:scale-[1.03]",
        className
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/degepe-logo.png"
        alt="Degepe"
        className={cn(heightClass, "w-auto object-contain")}
      />
    </Link>
  );
}
