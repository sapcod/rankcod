"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Check, Heart, Loader2, RotateCcw, ShieldCheck } from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);
  return reduced;
}

/* ──────────────────────────────────────────────────────────────────────────
 * 1. SKELETON HANDOFF — CLS-free matched skeletons + smooth content reveal
 * ────────────────────────────────────────────────────────────────────────── */

export function Skeleton({
  className,
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn("cr-skeleton block rounded-xl bg-[var(--surface-muted)]", className)}
      style={style}
    />
  );
}

export function FadeHandoff({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn("cr-handoff-in", className)}>{children}</div>;
}

export function LeaderboardRowSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex items-center gap-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5"
    >
      <Skeleton className="h-7 w-7 shrink-0 rounded-lg" />
      <Skeleton className="h-11 w-11 shrink-0 rounded-full" />
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-4 w-2/5 rounded-md" />
        <Skeleton className="h-3 w-3/5 rounded-md" />
      </div>
      <div className="hidden sm:flex flex-col items-end gap-1.5">
        <Skeleton className="h-5 w-20 rounded-md" />
        <Skeleton className="h-3 w-14 rounded-md" />
      </div>
    </div>
  );
}

export function StoreCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col overflow-hidden rounded-2xl border border-[var(--studio-border,var(--border))] bg-[var(--studio-surface,var(--surface))]"
    >
      <Skeleton className="h-[148px] w-full rounded-none" />
      <div className="flex flex-1 flex-col p-4 space-y-3">
        <Skeleton className="h-4 w-4/5 rounded-md" />
        <Skeleton className="h-3 w-2/3 rounded-md" />
        <div className="flex gap-1.5 pt-1">
          <Skeleton className="h-4 w-16 rounded-full" />
          <Skeleton className="h-4 w-14 rounded-full" />
        </div>
        <div className="flex items-center justify-between pt-3 border-t border-[var(--studio-border,var(--border))]">
          <Skeleton className="h-6 w-16 rounded-md" />
          <div className="flex gap-1.5">
            <Skeleton className="h-9 w-16 rounded-xl" />
            <Skeleton className="h-9 w-20 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function StorePageSkeleton() {
  return (
    <div className="bio-scope min-h-screen w-full">
      <div className="mx-auto max-w-[1160px] min-h-screen flex flex-col bg-[var(--studio-bg,var(--bg))] sm:border-x sm:border-[var(--studio-border,var(--border))]">
        <div className="flex h-[54px] items-center justify-between border-b border-[var(--studio-border,var(--border))] bg-[var(--studio-surface,var(--surface))] px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Skeleton className="h-7 w-24 rounded-full" />
            <Skeleton className="h-6 w-20 rounded-md" />
          </div>
          <Skeleton className="h-8 w-28 rounded-full" />
        </div>
        <div className="border-b border-[var(--studio-border,var(--border))] bg-[var(--studio-surface,var(--surface))]">
          <Skeleton className="h-[96px] sm:h-[120px] w-full rounded-none" />
          <div className="px-4 sm:px-6 pb-5 -mt-9 flex flex-col sm:flex-row sm:items-end justify-between gap-4 relative z-10">
            <div className="flex items-end gap-3.5">
              <Skeleton className="h-[72px] w-[72px] sm:h-[84px] sm:w-[84px] rounded-2xl border-4 border-[var(--studio-surface,var(--surface))]" />
              <div className="space-y-2 pb-1">
                <Skeleton className="h-4 w-24 rounded-full" />
                <Skeleton className="h-6 w-44 rounded-md" />
                <Skeleton className="h-3 w-56 rounded-md" />
              </div>
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-8 w-20 rounded-xl" />
              <Skeleton className="h-8 w-28 rounded-xl" />
            </div>
          </div>
        </div>
        <div className="px-4 sm:px-6 pt-5 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex gap-1.5">
            <Skeleton className="h-8 w-20 rounded-full" />
            <Skeleton className="h-8 w-32 rounded-full" />
            <Skeleton className="h-8 w-24 rounded-full" />
          </div>
          <Skeleton className="h-9 w-full sm:w-64 rounded-full" />
        </div>
        <div className="px-4 sm:px-6 pb-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StoreCardSkeleton />
          <StoreCardSkeleton />
          <StoreCardSkeleton />
        </div>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * 2. TAB PILL GLIDE — Smooth spring-based sliding indicator + full a11y
 * ────────────────────────────────────────────────────────────────────────── */

export interface GlideTabItem<T extends string> {
  value: T;
  label: ReactNode;
  ariaLabel?: string;
  className?: string;
}

export function TabPillGlide<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  className,
  pillClassName,
  buttonClassName,
  activeTextClassName = "text-white",
  inactiveTextClassName = "text-[var(--fg-muted)] hover:text-[var(--fg)]",
  pillStyle,
  fullWidthOnMobile = false,
}: {
  items: GlideTabItem<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  className?: string;
  pillClassName?: string;
  buttonClassName?: string;
  activeTextClassName?: string;
  inactiveTextClassName?: string;
  pillStyle?: CSSProperties;
  fullWidthOnMobile?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [indicator, setIndicator] = useState<{ left: number; top: number; width: number; height: number; ready: boolean }>({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
    ready: false,
  });

  const measure = useCallback(() => {
    const idx = items.findIndex((i) => i.value === value);
    const btn = btnRefs.current[idx];
    const container = containerRef.current;
    if (!btn || !container) return;
    setIndicator({
      left: btn.offsetLeft,
      top: btn.offsetTop,
      width: btn.offsetWidth,
      height: btn.offsetHeight,
      ready: true,
    });
  }, [items, value]);

  useIsoLayoutEffect(() => {
    measure();
  }, [measure]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => measure());
    ro.observe(container);
    return () => ro.disconnect();
  }, [measure]);

  function handleKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    const currentIndex = items.findIndex((i) => i.value === value);
    if (currentIndex === -1) return;
    let nextIndex = -1;
    if (e.key === "ArrowRight") nextIndex = (currentIndex + 1) % items.length;
    else if (e.key === "ArrowLeft") nextIndex = (currentIndex - 1 + items.length) % items.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = items.length - 1;
    if (nextIndex !== -1) {
      e.preventDefault();
      triggerHaptic("switch");
      onChange(items[nextIndex].value);
      btnRefs.current[nextIndex]?.focus();
    }
  }

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative inline-flex items-center p-1",
        fullWidthOnMobile && "grid w-full sm:inline-flex sm:w-auto",
        className
      )}
      style={
        fullWidthOnMobile
          ? { gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }
          : undefined
      }
    >
      {/* Gliding spring pill */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute rounded-xl shadow-xs transition-[transform,width,height,opacity] duration-300 ease-[cubic-bezier(0.22,1.15,0.36,1)] motion-reduce:transition-none",
          indicator.ready ? "opacity-100" : "opacity-0",
          pillClassName
        )}
        style={{
          width: indicator.width,
          height: indicator.height,
          transform: `translate3d(${indicator.left}px, ${indicator.top}px, 0)`,
          backgroundColor: "var(--accent)",
          ...pillStyle,
        }}
      />

      {items.map((item, idx) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            ref={(el) => {
              btnRefs.current[idx] = el;
            }}
            type="button"
            role="tab"
            tabIndex={active ? 0 : -1}
            aria-selected={active}
            aria-label={item.ariaLabel}
            onClick={() => {
              if (!active) triggerHaptic("switch");
              onChange(item.value);
            }}
            className={cn(
              "relative z-10 inline-flex items-center justify-center gap-1.5 rounded-xl font-bold whitespace-nowrap transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/60",
              active ? activeTextClassName : inactiveTextClassName,
              buttonClassName,
              item.className
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * 3. LIQUID HEART — Tactile bounce + expanding halo ripple + haptic detent
 * ────────────────────────────────────────────────────────────────────────── */

export function LiquidHeart({
  active,
  className,
  sizeClass = "h-3 w-3",
}: {
  active: boolean;
  className?: string;
  sizeClass?: string;
}) {
  const [pulseKey, setPulseKey] = useState(0);
  const prevRef = useRef(active);

  useEffect(() => {
    if (!prevRef.current && active) {
      setPulseKey((k) => k + 1);
      triggerHaptic("heart");
    }
    prevRef.current = active;
  }, [active]);

  return (
    <span className={cn("relative inline-flex items-center justify-center", className)}>
      {pulseKey > 0 && active && (
        <span
          key={pulseKey}
          aria-hidden="true"
          className="cr-heart-ring pointer-events-none absolute inset-[-4px] rounded-full border border-rose-500/70"
        />
      )}
      <Heart
        className={cn(
          sizeClass,
          "transition-transform duration-200",
          active ? "fill-rose-500 text-rose-500 cr-heart-pop" : "text-current"
        )}
      />
    </span>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * 4. VELOCITY TILT — 60 FPS pointer/touch 3D card tilt + specular sheen
 * ────────────────────────────────────────────────────────────────────────── */

export function VelocityTilt({
  children,
  className,
  maxTiltDeg = 6,
  glare = true,
  disabled = false,
}: {
  children: ReactNode;
  className?: string;
  maxTiltDeg?: number;
  glare?: boolean;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (disabled || reduced || e.pointerType === "touch") return;
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      const rx = (0.5 - py) * maxTiltDeg * 2;
      const ry = (px - 0.5) * maxTiltDeg * 2;

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        el.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0,-2px,0)`;
        el.style.transition = "transform 110ms cubic-bezier(0.22, 1, 0.36, 1)";
        if (glare && glareRef.current) {
          glareRef.current.style.opacity = "1";
          glareRef.current.style.background = `radial-gradient(280px circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255,255,255,0.16), transparent 65%)`;
        }
      });
    },
    [disabled, glare, maxTiltDeg, reduced]
  );

  const handleLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    el.style.transition = "transform 480ms cubic-bezier(0.22, 1.12, 0.36, 1)";
    el.style.transform = "perspective(900px) rotateX(0deg) rotateY(0deg) translate3d(0,0,0)";
    if (glareRef.current) {
      glareRef.current.style.opacity = "0";
    }
  }, []);

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onPointerCancel={handleLeave}
      className={cn("relative will-change-transform", className)}
    >
      {children}
      {glare && !reduced && !disabled && (
        <div
          ref={glareRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300"
        />
      )}
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * 5. NUMBER ROLL — Animates ONLY changed digits, preserves decimals/currency
 * ────────────────────────────────────────────────────────────────────────── */

function RollingDigit({ digit, direction }: { digit: string; direction: "up" | "down" | "none" }) {
  const [animId, setAnimId] = useState(0);
  const prevRef = useRef(digit);

  useEffect(() => {
    if (prevRef.current !== digit) {
      setAnimId((n) => n + 1);
      prevRef.current = digit;
    }
  }, [digit]);

  const animClass =
    direction === "up"
      ? "cr-digit-up"
      : direction === "down"
        ? "cr-digit-down"
        : "";

  return (
    <span className="inline-block overflow-hidden align-bottom tabular-nums">
      <span key={animId} className={cn("inline-block", animId > 0 && animClass)}>
        {digit}
      </span>
    </span>
  );
}

export function NumberRoll({
  value,
  formatted,
  className,
}: {
  value: number;
  formatted: string;
  className?: string;
}) {
  const prevValRef = useRef(value);
  const direction = useMemo<"up" | "down" | "none">(() => {
    if (value > prevValRef.current) return "up";
    if (value < prevValRef.current) return "down";
    return "none";
  }, [value]);

  useEffect(() => {
    prevValRef.current = value;
  }, [value]);

  const chars = formatted.split("");

  return (
    <span className={cn("inline-flex items-baseline tabular-nums", className)}>
      <span className="sr-only">{formatted}</span>
      <span aria-hidden="true" className="inline-flex items-baseline">
        {chars.map((ch, idx) =>
          /\d/.test(ch) ? (
            <RollingDigit key={`${chars.length - idx}`} digit={ch} direction={direction} />
          ) : (
            <span key={`s-${chars.length - idx}`}>{ch}</span>
          )
        )}
      </span>
    </span>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * 6. STACK RECEDE — Scales & pushes background layer subtly while modal open
 * ────────────────────────────────────────────────────────────────────────── */

export function useStackRecede(active: boolean) {
  useEffect(() => {
    if (typeof document === "undefined") return;
    const shell = document.getElementById("cr-app-shell");
    if (!shell) return;
    if (active) {
      const count = Number(shell.dataset.recedeCount || "0") + 1;
      shell.dataset.recedeCount = String(count);
      shell.dataset.stackRecede = "true";
      return () => {
        const next = Math.max(0, Number(shell.dataset.recedeCount || "1") - 1);
        shell.dataset.recedeCount = String(next);
        if (next === 0) delete shell.dataset.stackRecede;
      };
    }
  }, [active]);
}

/* ──────────────────────────────────────────────────────────────────────────
 * 7. HOLD TO CONFIRM — Deliberate press-and-hold payment/action safety gate
 * ────────────────────────────────────────────────────────────────────────── */

export function HoldToConfirmButton({
  label,
  holdingLabel = "Keep holding to confirm…",
  confirmedLabel = "Confirmed",
  durationMs = 850,
  disabled = false,
  onConfirm,
  className,
}: {
  label: string;
  holdingLabel?: string;
  confirmedLabel?: string;
  durationMs?: number;
  disabled?: boolean;
  onConfirm: () => void | Promise<void>;
  className?: string;
}) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const firedRef = useRef(false);

  const clearAll = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => clearAll, [clearAll]);

  const startHold = useCallback(() => {
    if (disabled || done || firedRef.current) return;
    clearAll();
    setHolding(true);
    setProgress(0);
    startRef.current = performance.now();
    triggerHaptic("selection");

    const tick = (now: number) => {
      const pct = Math.min(1, (now - startRef.current) / durationMs);
      setProgress(pct);
      if (pct < 1) {
        rafRef.current = requestAnimationFrame(tick);
      }
    };
    rafRef.current = requestAnimationFrame(tick);

    timerRef.current = window.setTimeout(() => {
      if (firedRef.current) return;
      firedRef.current = true;
      setHolding(false);
      setProgress(1);
      setDone(true);
      triggerHaptic("confirm");
      void Promise.resolve(onConfirm()).finally(() => {
        window.setTimeout(() => {
          firedRef.current = false;
          setDone(false);
          setProgress(0);
        }, 900);
      });
    }, durationMs);
  }, [clearAll, disabled, done, durationMs, onConfirm]);

  const cancelHold = useCallback(() => {
    if (firedRef.current) return;
    clearAll();
    setHolding(false);
    setProgress(0);
  }, [clearAll]);

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          cancelHold();
        }
      }}
      aria-label={`${label}. Press and hold to confirm safely.`}
      className={cn(
        "relative inline-flex h-11 select-none items-center justify-center gap-2 overflow-hidden rounded-xl bg-[var(--accent)] px-5 text-sm font-bold text-white shadow-sm transition-transform active:scale-[0.98] disabled:opacity-55 cursor-pointer touch-none",
        className
      )}
    >
      {/* Safe fill progress bar */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 bg-white/25 transition-opacity duration-150"
        style={{
          width: `${(progress * 100).toFixed(1)}%`,
          opacity: holding || done ? 1 : 0,
        }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">
        {done ? (
          <>
            <Check className="h-4 w-4" />
            <span>{confirmedLabel}</span>
          </>
        ) : holding ? (
          <>
            <ShieldCheck className="h-4 w-4 animate-pulse" />
            <span>{holdingLabel}</span>
          </>
        ) : (
          <>
            <ShieldCheck className="h-4 w-4 opacity-90" />
            <span>{label}</span>
          </>
        )}
      </span>
    </button>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
 * 8. BUTTON TO PROGRESS — Idempotent lock + loading / success / retry states
 * ────────────────────────────────────────────────────────────────────────── */

export type ActionButtonStatus = "idle" | "loading" | "success" | "error";

export function ProgressActionButton({
  status,
  idleLabel,
  loadingLabel = "Processing…",
  successLabel = "Done",
  errorLabel = "Retry",
  onClick,
  disabled = false,
  className,
}: {
  status: ActionButtonStatus;
  idleLabel: ReactNode;
  loadingLabel?: string;
  successLabel?: string;
  errorLabel?: string;
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const locked = disabled || status === "loading";

  return (
    <button
      type="button"
      disabled={locked}
      aria-busy={status === "loading"}
      onClick={() => {
        if (locked) return;
        triggerHaptic("confirm");
        onClick?.();
      }}
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold text-white transition-all duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-75 cursor-pointer",
        status === "success"
          ? "bg-emerald-600"
          : status === "error"
            ? "bg-rose-600 hover:bg-rose-500"
            : "bg-[var(--accent)] hover:brightness-110",
        className
      )}
    >
      {status === "loading" ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>{loadingLabel}</span>
        </>
      ) : status === "success" ? (
        <>
          <Check className="h-4 w-4" />
          <span>{successLabel}</span>
        </>
      ) : status === "error" ? (
        <>
          <RotateCcw className="h-4 w-4" />
          <span>{errorLabel}</span>
        </>
      ) : (
        idleLabel
      )}
    </button>
  );
}
