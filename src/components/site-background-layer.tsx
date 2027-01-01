"use client";

import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import {
  useSiteBackgroundStore,
  PANEL_EXCLUDED_PREFIXES,
} from "@/lib/site-background-store";

/**
 * Ultra-lightweight, zero-CLS, GPU-composited site-wide background layer.
 * - Uses fixed <picture> instead of `background-attachment: fixed` to avoid mobile scroll jank.
 * - Uses `decoding="async"` and `fetchPriority="low"` so hero text & LCP always paint first.
 * - Respects Light/Dark opacity sliders managed by Admin.
 */
export function SiteBackgroundLayer() {
  const pathname = usePathname();
  const { resolvedTheme } = useTheme();
  const { background } = useSiteBackgroundStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!background.enabled || !background.imageUrl) return null;

  if (
    background.excludePanels &&
    PANEL_EXCLUDED_PREFIXES.some((prefix) => (pathname || "/").startsWith(prefix))
  ) {
    return null;
  }

  const isDark = mounted && resolvedTheme === "dark";
  const effectiveOpacity = isDark ? background.darkOpacity : background.opacity;
  if (effectiveOpacity <= 0) return null;

  const fitClass =
    background.fitMode === "contain"
      ? "object-contain"
      : background.fitMode === "fill"
        ? "object-fill"
        : "object-cover";

  const blurStyle = background.blurPx > 0 ? `blur(${background.blurPx}px)` : undefined;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      style={{
        opacity: effectiveOpacity,
        transform: "translateZ(0)",
      }}
    >
      <picture className="block h-full w-full">
        {background.mobileImageUrl && (
          <source media="(max-width: 768px)" srcSet={background.mobileImageUrl} />
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={background.imageUrl}
          alt=""
          decoding="async"
          loading="eager"
          fetchPriority="low"
          className={`h-full w-full ${fitClass}`}
          style={{
            objectPosition: background.position || "center center",
            filter: blurStyle,
            transform: background.blurPx > 0 ? "scale(1.04)" : undefined,
          }}
        />
      </picture>
    </div>
  );
}
