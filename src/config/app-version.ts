export const APP_VERSION_CONFIG = {
  /** Semantic app version — bump whenever you release a new web/PWA/Android update */
  version: "1.1.0",
  /** Monotonically increasing build number for reliable comparisons */
  build: 2,
  /** Minimum build required before showing a mandatory update notice */
  minSupportedBuild: 1,
  /** Short changelog shown to users in the update banner */
  releaseNotes:
    "Live Hostinger MySQL sync enabled across Web & Android, improved Creator Dashboard, and automatic update alerts.",
  /** Optional Play Store or direct APK download URL for installed Android wrapper users */
  androidDownloadUrl: "",
  /** Optional release timestamp */
  releasedAt: "2026-12-25T18:00:00.000Z",
} as const;

export interface AppVersionPayload {
  version: string;
  build: number;
  minSupportedBuild: number;
  releaseNotes: string;
  androidDownloadUrl: string;
  releasedAt: string;
}
