"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  ChevronRight,
  Layers,
  Sparkles,
  Code2,
  Rocket,
  Video,
  Camera,
  Music,
  Gamepad2,
  ShoppingBag,
  Globe2,
  PenTool,
  Megaphone,
  TrendingUp,
  LogIn,
  LogOut,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { useLocalAuth } from "@/lib/client-auth";
import { cn } from "@/lib/utils";

const QUICK_CATEGORIES = [
  { label: "All", slug: "", icon: null },
  { label: "Startups", slug: "startups-saas", icon: Rocket },
  { label: "AI Tools", slug: "ai-tools-creators", icon: Sparkles },
  { label: "Developers", slug: "technology-developers", icon: Code2 },
  { label: "YouTube", slug: "youtube-creators", icon: Video },
  { label: "Instagram", slug: "instagram-creators", icon: Camera },
  { label: "Marketing", slug: "marketing-agencies", icon: Megaphone },
  { label: "Music", slug: "music-audio", icon: Music },
  { label: "Gaming", slug: "gaming-esports", icon: Gamepad2 },
  { label: "E-commerce", slug: "ecommerce", icon: ShoppingBag },
  { label: "Writers", slug: "bloggers-writers", icon: PenTool },
  { label: "Finance", slug: "finance-business-education", icon: TrendingUp },
  { label: "Web3", slug: "crypto-web3", icon: Globe2 },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useLocalAuth();

  const showCategoryStrip =
    pathname === "/" ||
    pathname.startsWith("/leaderboard") ||
    pathname.startsWith("/categories");

  function handleLogout() {
    logout();
    router.push("/");
  }

  return (
    <header className="w-full bg-[var(--bg)]">
      {/* Top Tier — Clean Public Menu (No Dashboard / Admin shown when logged out) */}
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <BrandLogo />
        </div>

        <nav className="flex items-center gap-1.5 sm:gap-2">
          <Link
            href="/battles"
            className={cn(
              "hidden md:inline-flex rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
              pathname.startsWith("/battles")
                ? "bg-[var(--surface-muted)] text-[var(--fg)] font-semibold"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            )}
          >
            Battles
          </Link>
          <Link
            href="/categories"
            className={cn(
              "hidden md:inline-flex rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
              pathname.startsWith("/categories")
                ? "bg-[var(--surface-muted)] text-[var(--fg)] font-semibold"
                : "text-[var(--fg-muted)] hover:text-[var(--fg)] hover:bg-[var(--surface-muted)]"
            )}
          >
            Categories
          </Link>

          <Link
            href="/leaderboard"
            aria-label="Search leaderboards"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-[var(--fg)] transition-colors"
          >
            <Search className="h-4 w-4" />
          </Link>
          <ThemeToggle />

          {user ? (
            <>
              <Link
                href={user.role === "ADMIN" ? "/admin" : "/dashboard"}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap"
              >
                {user.role === "ADMIN" ? "Admin Panel" : "My Panel"}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Logout"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--fg-muted)] hover:text-rose-500 transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors whitespace-nowrap"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>Login</span>
            </Link>
          )}

          <Link
            href="/promote"
            className="hidden sm:inline-flex rounded-full px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:opacity-90 transition-opacity whitespace-nowrap"
            style={{ backgroundColor: "var(--accent)" }}
          >
            Promote
          </Link>
        </nav>
      </div>

      {/* Second Tier: Scrollable Category Pill Strip */}
      {showCategoryStrip && (
        <div className="mx-auto max-w-6xl px-4 pb-2 sm:px-6">
          <div className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-muted)]/75 p-1">
            <div className="flex flex-1 items-center gap-1 overflow-x-auto no-scrollbar">
              {QUICK_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const isAll = cat.slug === "";
                const active = isAll
                  ? pathname === "/" || pathname === "/leaderboard"
                  : pathname === `/categories/${cat.slug}`;
                return (
                  <Link
                    key={cat.label}
                    href={isAll ? "/" : `/categories/${cat.slug}`}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs sm:text-[13px] font-medium transition-colors whitespace-nowrap",
                      active
                        ? "text-white shadow-sm"
                        : "text-[var(--fg-muted)] hover:bg-[var(--surface)] hover:text-[var(--fg)]"
                    )}
                    style={active ? { backgroundColor: "var(--accent)" } : undefined}
                  >
                    {Icon && <Icon className="h-3.5 w-3.5 opacity-80" />}
                    <span>{cat.label}</span>
                  </Link>
                );
              })}
            </div>
            <Link
              href="/categories"
              className="hidden sm:inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3.5 py-1.5 text-xs sm:text-[13px] font-medium text-[var(--fg)] hover:bg-[var(--surface-muted)] transition-colors"
            >
              <Layers className="h-3.5 w-3.5" style={{ color: "var(--accent)" }} />
              Explore
              <ChevronRight className="h-3.5 w-3.5 text-[var(--fg-muted)]" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
