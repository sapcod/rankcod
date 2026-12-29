# Degepe Native Android WebView + FCM Wrapper

Ready-to-build Kotlin Android project wired directly to Degepe's Push Notification API (`/api/v1/push/subscribe`) and `window.DegepePush.registerFcmToken(...)` bridge.

## Setup Steps

1. **Firebase Project & `google-services.json`:**
   - Open [Firebase Console](https://console.firebase.google.com/) → Add Android app with package name `com.degepe.app`.
   - Download `google-services.json` and place it at:
     `android/app/google-services.json` (do NOT commit private credentials).

2. **Enable FCM in Admin Panel:**
   - In Firebase Console → **Project Settings → Service accounts → Generate new private key**.
   - Open **Degepe Admin Panel → Platform Settings → Push Notifications → Settings & Android Setup**.
   - Paste the downloaded Service Account JSON into the **Firebase Service Account JSON** field.
   - Check **Enable FCM Android** and click **Save Push Settings**.

3. **Build APK / AAB:**
   - Open the `android/` folder in **Android Studio**.
   - Sync Gradle and run **Build → Build APK(s)** or install directly on a test phone.

## What's Included
- `DegepeApplication.kt` — Creates the high-priority `degepe_offers` notification channel.
- `MainActivity.kt` — Requests Android 13+ `POST_NOTIFICATIONS` permission, syncs FCM token to `window.DegepePush.registerFcmToken(...)`, sets `window.__DEGEPE_APP_BUILD__`, and opens deep-link URLs on notification tap.
- `DegepeFirebaseMessagingService.kt` — Displays rich notifications (including optional banner image), handles token rotation, and reports new tokens directly to `/api/v1/push/subscribe`.
