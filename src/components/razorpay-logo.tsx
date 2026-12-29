"use client";

import { cn } from "@/lib/utils";

/**
 * Authentic Razorpay brand mark (angled chevron/R bolt) + wordmark.
 * Supports light/dark backgrounds via `variant`.
 */
export function RazorpayLogo({
  className,
  iconOnly = false,
  variant = "color",
  height = 20,
}: {
  className?: string;
  iconOnly?: boolean;
  variant?: "color" | "white";
  height?: number;
}) {
  const isWhite = variant === "white";
  const glyphFill = isWhite ? "#FFFFFF" : "#3395FF";
  const secondaryFill = isWhite ? "rgba(255,255,255,0.78)" : "#072654";

  if (iconOnly) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ height, width: height }}
        className={cn("shrink-0", className)}
        aria-label="Razorpay"
      >
        <path
          d="M14.52 2L9.92 14.37L17.4 9.52L11.88 22H16.15L22 2H14.52Z"
          fill={glyphFill}
        />
        <path
          d="M9.68 15.27L8.15 19.35L2 22H10.52L12.78 16.03L9.68 15.27Z"
          fill={secondaryFill}
        />
      </svg>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-1.5 select-none", className)}>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ height, width: height }}
        className="shrink-0"
        aria-hidden="true"
      >
        <path
          d="M14.52 2L9.92 14.37L17.4 9.52L11.88 22H16.15L22 2H14.52Z"
          fill={glyphFill}
        />
        <path
          d="M9.68 15.27L8.15 19.35L2 22H10.52L12.78 16.03L9.68 15.27Z"
          fill={isWhite ? "rgba(255,255,255,0.75)" : "#0C2451"}
        />
      </svg>
      <span
        className={cn(
          "font-extrabold italic tracking-tight leading-none",
          isWhite ? "text-white" : "text-[#0C2451] dark:text-white"
        )}
        style={{ fontSize: Math.round(height * 0.78) }}
      >
        Razorpay
      </span>
    </span>
  );
}
