"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Flame,
  Clock,
  TrendingUp,
  Swords,
  Sparkles,
  Trophy,
  Crown,
  Award,
  CheckCircle2,
  Landmark,
  CalendarDays,
  Scale,
  HelpCircle,
  MoreHorizontal,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface BattleNavItem {
  label: string;
  href: string;
  icon: typeof Flame;
  group: "Discover" | "Participate" | "Championships" | "History" | "Info";
  primary?: boolean;
}

const BATTLE_NAV_ITEMS: BattleNavItem[] = [
  { label: "Live Battles", href: "/battles", icon: Flame, group: "Discover", primary: true },
  { label: "Upcoming", href: "/battles/calendar", icon: Clock, group: "Discover", primary: true },
  { label: "Trending", href: "/trending", icon: TrendingUp, group: "Discover", primary: true },
  { label: "Challenge", href: "/battles/challenge", icon: Swords, group: "Participate", primary: true },
  { label: "Nominate", href: "/battles/nominate", icon: Sparkles, group: "Participate", primary: true },
  { label: "Tournaments", href: "/battles/tournaments", icon: Trophy, group: "Championships", primary: true },
  { label: "Defend Crown", href: "/battles/crown", icon: Crown, group: "Championships", primary: true },
  { label: "Champions", href: "/battles/champions", icon: Award, group: "Championships" },
  { label: "Results", href: "/winners", icon: CheckCircle2, group: "History" },
  { label: "Hall of Fame", href: "/hall-of-fame", icon: Landmark, group: "History" },
  { label: "Calendar", href: "/battles/calendar", icon: CalendarDays, group: "History" },
  { label: "Rules", href: "/battle-rules", icon: Scale, group: "Info" },
  { label: "FAQ", href: "/faq", icon: HelpCircle, group: "Info" },
];

export function BattleArenaNav() {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const primaryItems = BATTLE_NAV_ITEMS.filter((i) => i.primary);
  const secondaryItems = BATTLE_NAV_ITEMS.filter((i) => !i.primary);
  const hasActiveSecondary = secondaryItems.some((i) => i.href === pathname);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const secondaryGroups = Array.from(new Set(secondaryItems.map((i) => i.group)));

  return (
    <nav
      aria-label="Battle Arena Navigation"
      className="relative flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2"
    >
      <div className="flex flex-1 items-center gap-1 overflow-x-auto no-scrollbar pb-1">
        {primaryItems.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href && item.label !== "Upcoming";
          return (
            <Link
              key={`${item.label}-${item.href}`}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-all whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
                active
                  ? "text-[var(--accent)] bg-[var(--accent-soft)]/70"
                  : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" />
              <span>{item.label}</span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 bottom-0 h-0.5 rounded-full"
                  style={{ backgroundColor: "var(--accent)" }}
                />
              )}
            </Link>
          );
        })}
      </div>

      {/* Grouped Overflow More Menu */}
      <div ref={menuRef} className="relative shrink-0">
        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          aria-haspopup="menu"
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors cursor-pointer",
            hasActiveSecondary
              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
              : "text-[var(--fg-muted)] hover:bg-[var(--surface-muted)] hover:text-[var(--fg)]"
          )}
        >
          <MoreHorizontal className="h-3.5 w-3.5" />
          <span>More</span>
          <ChevronDown className={cn("h-3 w-3 transition-transform", moreOpen && "rotate-180")} />
        </button>

        {moreOpen && (
          <div
            role="menu"
            className="absolute right-0 top-full mt-2 z-40 w-56 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-xl space-y-2"
          >
            {secondaryGroups.map((group) => (
              <div key={group} className="space-y-0.5">
                <p className="px-2.5 pt-1 text-[10px] font-bold uppercase tracking-wider text-[var(--fg-muted)]">
                  {group}
                </p>
                {secondaryItems
                  .filter((i) => i.group === group)
                  .map((item) => {
                    const Icon = item.icon;
                    const active = pathname === item.href;
                    return (
                      <Link
                        key={`${item.label}-${item.href}`}
                        href={item.href}
                        role="menuitem"
                        onClick={() => setMoreOpen(false)}
                        className={cn(
                          "flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors",
                          active
                            ? "text-white"
                            : "text-[var(--fg)] hover:bg-[var(--surface-muted)]"
                        )}
                        style={active ? { backgroundColor: "var(--accent)" } : undefined}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
              </div>
            ))}
          </div>
        )}
      </div>
    </nav>
  );
}
