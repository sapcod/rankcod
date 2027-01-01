"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Swords, PlusCircle, User } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Creators", href: "/creators", icon: Compass },
  { label: "Battles", href: "/battles", icon: Swords },
  { label: "Collab", href: "/collaborations", icon: PlusCircle },
  { label: "Panel", href: "/dashboard", icon: User },
];

export function MobileBottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Mobile navigation"
      data-mobile-bottom-nav="true"
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border)]/80 bg-[var(--surface)]/95 backdrop-blur-xl shadow-[0_-8px_28px_-12px_rgba(11,18,33,0.12)] dark:shadow-[0_-8px_28px_-12px_rgba(0,0,0,0.45)] md:hidden pb-[env(safe-area-inset-bottom)] transition-all duration-200"
    >
      <div className="flex h-[60px] items-center justify-around px-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex flex-1 flex-col items-center justify-center gap-0.5 py-1 text-[10.5px] transition-all active:scale-95",
                active ? "font-bold text-[var(--accent)]" : "font-medium text-[var(--fg-muted)] hover:text-[var(--fg)]"
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-12 items-center justify-center rounded-full transition-all duration-200",
                  active ? "bg-[var(--accent-soft)] shadow-xs" : "bg-transparent"
                )}
              >
                <Icon className={cn("h-[18px] w-[18px] transition-transform", active && "scale-105 stroke-[2.3]")} />
              </span>
              <span className="leading-none tracking-tight">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
