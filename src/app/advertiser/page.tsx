import { redirect } from "next/navigation";

/**
 * Advertiser Panel has been merged into the unified Business Panel (/brand?tab=ads).
 * Keeping this redirect preserves all legacy bookmarks, emails, and links.
 */
export default function AdvertiserRedirectPage() {
  redirect("/brand?tab=ads");
}
