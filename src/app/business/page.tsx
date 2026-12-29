import { redirect } from "next/navigation";

/**
 * Canonical alias for the unified Business Panel (Brand Campaigns + Paid Ads).
 */
export default function BusinessPanelRedirectPage() {
  redirect("/brand");
}
