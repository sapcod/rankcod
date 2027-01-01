"use client";

export type HapticDetent =
  | "selection"
  | "switch"
  | "confirm"
  | "heart"
  | "warning"
  | "error";

const PATTERNS: Record<HapticDetent, number | number[]> = {
  selection: 8,
  switch: 12,
  heart: [10, 28, 16],
  confirm: [14, 32, 22],
  warning: [18, 40, 18],
  error: [28, 42, 28, 42, 20],
};

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Triggers subtle mobile haptic detents when supported by the device/browser.
 * Always fails silently on desktop, iOS Safari, or reduced-motion setups.
 */
export function triggerHaptic(detent: HapticDetent = "selection"): void {
  if (typeof navigator === "undefined" || typeof navigator.vibrate !== "function") {
    return;
  }
  if (prefersReducedMotion()) return;
  try {
    navigator.vibrate(PATTERNS[detent]);
  } catch {
    // Graceful no-op when vibration is blocked by user-agent policy
  }
}
