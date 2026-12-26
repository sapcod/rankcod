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
        "group inline-flex items-center select-none bg-transparent px-1 py-0.5 transition-transform hover:scale-[1.02]",
        className
      )}
    >
      {/* Light theme: original transparent navy + emerald logo */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/degepe-logo-uploaded.png"
        alt="DEGEPE"
        className={cn(heightClass, "w-auto object-contain block dark:hidden")}
      />
      {/* Dark theme: transparent white + emerald logo (zero white background box) */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/degepe-logo-dark.png"
        alt="DEGEPE"
        className={cn(heightClass, "w-auto object-contain hidden dark:block")}
      />
    </Link>
  );
}
