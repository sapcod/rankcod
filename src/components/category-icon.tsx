import {
  Share2,
  Video,
  Camera,
  PlaySquare,
  Clapperboard,
  Users,
  AtSign,
  Briefcase,
  Music,
  Mic,
  PenTool,
  Newspaper,
  Gamepad2,
  Code2,
  Sparkles,
  Rocket,
  Building2,
  ShoppingBag,
  GraduationCap,
  Aperture,
  Palette,
  UserCheck,
  Award,
  Dumbbell,
  Plane,
  UtensilsCrossed,
  Film,
  TrendingUp,
  Globe2,
  MessageSquare,
  Smartphone,
  Globe,
  HeartHandshake,
  CalendarDays,
  Megaphone,
  Layers,
  type LucideIcon,
} from "lucide-react";

/**
 * Allowlisted safe Lucide icon registry — zero arbitrary SVG/HTML injection.
 * Every category inherits the active global theme color (`var(--accent)`).
 */
export const CATEGORY_ICON_MAP: Record<string, LucideIcon> = {
  Share2,
  Video,
  Camera,
  PlaySquare,
  Clapperboard,
  Users,
  AtSign,
  Briefcase,
  Music,
  Mic,
  PenTool,
  Newspaper,
  Gamepad2,
  Code2,
  Sparkles,
  Rocket,
  Building2,
  ShoppingBag,
  GraduationCap,
  Aperture,
  Palette,
  UserCheck,
  Award,
  Dumbbell,
  Plane,
  UtensilsCrossed,
  Film,
  TrendingUp,
  Globe2,
  MessageSquare,
  Smartphone,
  Globe,
  HeartHandshake,
  CalendarDays,
  Megaphone,
  Layers,
};

export const ALLOWLISTED_ICON_NAMES = Object.keys(CATEGORY_ICON_MAP);

import { PlatformIcon } from "@/components/creator-media";

export function CategoryIcon({
  name,
  slug,
  className = "h-5 w-5",
}: {
  name: string;
  slug?: string;
  className?: string;
}) {
  const platformKey = slug ?? name;
  // Render official social media brand logo directly via centralized PlatformIcon
  if (
    [
      "youtube",
      "instagram",
      "facebook",
      "tiktok",
      "x-twitter",
      "whatsapp",
      "linkedin",
      "telegram",
      "snapchat",
      "reddit",
      "pinterest",
      "discord",
      "threads",
      "twitch",
      "spotify",
      "bluesky",
      "github",
      "substack",
      "medium",
      "dribbble",
      "behance",
    ].some((k) => platformKey.toLowerCase().includes(k) || name.toLowerCase().includes(k))
  ) {
    return <PlatformIcon platform={name} sizePx={24} className="rounded-lg" />;
  }

  const Icon = CATEGORY_ICON_MAP[name] ?? Layers;
  return <Icon className={className} />;
}
