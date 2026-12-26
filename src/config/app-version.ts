export const APP_VERSION_CONFIG = {
  /** Semantic app version — bump whenever you release a new web/PWA/Android update */
  version: "1.2.0",
  /** Monotonically increasing build number for reliable comparisons */
  build: 3,
  /** Minimum build required before showing a mandatory update notice */
  minSupportedBuild: 1,
  /** Short changelog shown to users in the update banner */
  releaseNotes:
    "Real-time Hostinger MySQL sync with retry queue across Web & Android, optimistic conflict protection, and transparent auto-color dark-theme logo.",
  /** Optional Play Store or direct APK download URL for installed Android wrapper users */
  androidDownloadUrl: "",
  /** Optional release timestamp */
  releasedAt: "2026-12-26T05:30:00.000Z",
} as const;

export interface AppVersionPayload {
  version: string;
  build: number;
  minSupportedBuild: number;
  releaseNotes: string;
  androidDownloadUrl: string;
  releasedAt: string;
}
