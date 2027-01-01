"use client";

import { useEffect } from "react";

/**
 * Tracks the visual viewport height when a mobile soft keyboard opens.
 * Sets `--vvh` on <html> and toggles `data-keyboard-open="true"` so fixed
 * bottom navigation and modals keep primary action buttons reachable.
 */
export function KeyboardViewportGuard() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const root = document.documentElement;
    const vv = window.visualViewport;
    let baselineHeight = vv ? vv.height : window.innerHeight;
    let rafId = 0;

    const isEditableElement = (el: Element | null) => {
      if (!el) return false;
      const tag = el.tagName;
      if (tag === "TEXTAREA" || tag === "SELECT") return true;
      if (tag === "INPUT") {
        const type = ((el as HTMLInputElement).type || "text").toLowerCase();
        return ![
          "button",
          "submit",
          "reset",
          "checkbox",
          "radio",
          "range",
          "file",
          "color",
          "image",
        ].includes(type);
      }
      return (el as HTMLElement).isContentEditable === true;
    };

    const update = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const currentHeight = vv ? vv.height : window.innerHeight;
        // Refresh baseline when orientation changes or viewport grows
        if (currentHeight > baselineHeight) {
          baselineHeight = currentHeight;
        }
        const heightDiff = baselineHeight - currentHeight;
        const active = document.activeElement;
        const keyboardOpen = heightDiff > 140 && isEditableElement(active);

        root.style.setProperty("--vvh", `${Math.round(currentHeight)}px`);
        if (keyboardOpen) {
          root.dataset.keyboardOpen = "true";
          root.style.setProperty("--keyboard-offset", `${Math.round(heightDiff)}px`);
        } else {
          delete root.dataset.keyboardOpen;
          root.style.setProperty("--keyboard-offset", "0px");
        }
      });
    };

    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!isEditableElement(target)) return;
      // Give the soft keyboard a moment to finish animating, then ensure field is visible
      window.setTimeout(() => {
        update();
        if (target && typeof target.scrollIntoView === "function") {
          target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
        }
      }, 220);
    };

    const onFocusOut = () => {
      window.setTimeout(update, 120);
    };

    const onOrientationChange = () => {
      window.setTimeout(() => {
        baselineHeight = vv ? vv.height : window.innerHeight;
        update();
      }, 250);
    };

    update();
    vv?.addEventListener("resize", update);
    vv?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", onOrientationChange);
    document.addEventListener("focusin", onFocusIn, true);
    document.addEventListener("focusout", onFocusOut, true);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      vv?.removeEventListener("resize", update);
      vv?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", onOrientationChange);
      document.removeEventListener("focusin", onFocusIn, true);
      document.removeEventListener("focusout", onFocusOut, true);
      delete root.dataset.keyboardOpen;
      root.style.removeProperty("--vvh");
      root.style.removeProperty("--keyboard-offset");
    };
  }, []);

  return null;
}
