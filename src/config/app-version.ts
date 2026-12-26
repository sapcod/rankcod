export const APP_VERSION_CONFIG = {
  /** Semantic app version — bump whenever you release a new web/PWA/Android update */
  version: "1.3.0",
  /** Monotonically increasing build number for reliable comparisons */
  build: 4,
  /** Minimum build required before showing a mandatory update notice */
  minSupportedBuild: 1,
  /** Short changelog shown to users in the update banner */
  releaseNotes:
    "Android & iOS app download options, Welcome Guide popup with Don't Show Again, Save confirmation popups, and Admin custom theme layout color controls.",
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
