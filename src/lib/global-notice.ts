export type GlobalNoticeType = "success" | "error";

export interface GlobalNoticeDetail {
  type: GlobalNoticeType;
  title?: string;
  message: string;
  durationMs?: number;
}

export const GLOBAL_NOTICE_EVENT = "degepe:global-notice";

const STORE_KEY_LABELS: Record<string, string> = {
  crestrank_demo_state_v5: "Platform Data & Listings",
  crestrank_platform_v1: "Platform Settings",
  degepe_ecosystem_v1: "Ecosystem Data",
  crestrank_engagement_v4: "Votes & Engagement",
  degepe_account_profiles_v1: "Account Profile",
  crestrank_theme_config_v1: "Global Color Theme",
  degepe_creator_studio_v1: "Creator Studio",
  degepe_promo_popups_v1: "Promotional Popups",
  degepe_gallery_v1: "Degepe Gallery",
  degepe_community_v1: "Creator Community",
  degepe_site_background_v1: "Website Background",
};

export function getStoreKeyLabel(key?: string | null): string {
  if (!key) return "Changes";
  return STORE_KEY_LABELS[key] || "Changes";
}

export function showGlobalNotice(
  type: GlobalNoticeType,
  message: string,
  title?: string,
  durationMs?: number
) {
  if (typeof window === "undefined") return;
  const detail: GlobalNoticeDetail = {
    type,
    message,
    title: title || (type === "success" ? "Update Successful" : "Update Failed"),
    durationMs: durationMs ?? (type === "success" ? 3800 : 5500),
  };
  window.dispatchEvent(new CustomEvent<GlobalNoticeDetail>(GLOBAL_NOTICE_EVENT, { detail }));
}
