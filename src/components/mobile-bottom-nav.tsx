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
      className="fixed bottom-0 left-0 right-0 z-30 flex h-[56px] items-center justify-around border-t border-[var(--border)] bg-[var(--surface)]/95 px-2 backdrop-blur-md md:hidden"
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[10px] font-semibold transition-colors",
              active ? "text-[var(--accent)]" : "text-[var(--fg-muted)]"
            )}
          >
            <Icon className="h-4 w-4" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
