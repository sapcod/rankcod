import { describe, it, expect } from "vitest";
import {
  generateVapidKeyPair,
  parseServiceAccountJson,
  savePushSettings,
  getPushSettings,
  toPublicAdminPushSettings,
  toPublicClientPushConfig,
} from "@/lib/push-settings";
import {
  upsertPushSubscription,
  listActiveSubscriptionsForAudience,
  removePushSubscriptionById,
  recordPushCampaign,
  getPushStats,
} from "@/lib/push-store";

describe("push notification settings & security", () => {
  it("generates valid VAPID keypair", () => {
    const keys = generateVapidKeyPair();
    expect(keys.publicKey.length).toBeGreaterThan(40);
    expect(keys.privateKey.length).toBeGreaterThan(20);
  });

  it("parses valid Firebase service account JSON and rejects invalid JSON", () => {
    const valid = JSON.stringify({
      type: "service_account",
      project_id: "degepe-test",
      client_email: "firebase-adminsdk@degepe-test.iam.gserviceaccount.com",
      private_key: "-----BEGIN PRIVATE KEY-----\\nABC\\n-----END PRIVATE KEY-----\\n",
    });
    const ok = parseServiceAccountJson(valid);
    expect(ok.ok).toBe(true);
    if (ok.ok) {
      expect(ok.projectId).toBe("degepe-test");
      expect(ok.privateKey).toContain("\nABC\n");
    }

    const bad = parseServiceAccountJson("{not json");
    expect(bad.ok).toBe(false);

    const missing = parseServiceAccountJson(JSON.stringify({ project_id: "only-id" }));
    expect(missing.ok).toBe(false);
  });

  it("masks private keys in admin public projection and hides them in client config", async () => {
    const keys = generateVapidKeyPair();
    const saved = await savePushSettings({
      enabled: true,
      vapidPublicKey: keys.publicKey,
      vapidPrivateKey: keys.privateKey,
      fcmEnabled: true,
      fcmProjectId: "degepe-app",
      fcmClientEmail: "bot@degepe-app.iam.gserviceaccount.com",
      fcmPrivateKey: "-----BEGIN PRIVATE KEY-----\nSECRET\n-----END PRIVATE KEY-----",
    });

    expect(saved.webPushReady).toBe(true);
    expect(saved.fcmReady).toBe(true);
    expect(saved.hasVapidPrivateKey).toBe(true);
    expect(saved.hasFcmPrivateKey).toBe(true);
    expect("vapidPrivateKey" in saved).toBe(false);
    expect("fcmPrivateKey" in saved).toBe(false);

    const { settings, source } = await getPushSettings();
    const adminView = toPublicAdminPushSettings(settings, source);
    expect("vapidPrivateKey" in adminView).toBe(false);

    const clientView = toPublicClientPushConfig(settings);
    expect(clientView.enabled).toBe(true);
    expect(clientView.vapidPublicKey).toBe(keys.publicKey);
    expect("vapidPrivateKey" in clientView).toBe(false);
    expect("fcmPrivateKey" in clientView).toBe(false);
  });
});

describe("push subscription store & audience filtering", () => {
  it("upserts Web & Android FCM subscriptions, filters by audience, and deletes cleanly", async () => {
    const webSub = await upsertPushSubscription({
      channel: "WEB_PUSH",
      endpoint: "https://fcm.googleapis.com/fcm/send/web-test-endpoint-1",
      p256dh: "p256dh_key_test_value_123456",
      auth: "auth_key_1234",
      userEmail: "creator@example.com",
      userRole: "CREATOR",
      platform: "desktop",
      deviceLabel: "Chrome Desktop",
    });

    const fcmSub = await upsertPushSubscription({
      channel: "FCM_ANDROID",
      endpoint: "fcm_android_token_test_1234567890_abcdefghijklmnopqrstuvwxyz",
      userEmail: "brand@example.com",
      userRole: "BRAND",
      platform: "android-app",
      deviceLabel: "Pixel 8",
    });

    const all = await listActiveSubscriptionsForAudience("ALL");
    expect(all.some((s) => s.id === webSub.id)).toBe(true);
    expect(all.some((s) => s.id === fcmSub.id)).toBe(true);

    const androidOnly = await listActiveSubscriptionsForAudience("ANDROID");
    expect(androidOnly.some((s) => s.id === fcmSub.id)).toBe(true);
    expect(androidOnly.some((s) => s.id === webSub.id)).toBe(false);

    const creatorsOnly = await listActiveSubscriptionsForAudience("CREATORS");
    expect(creatorsOnly.some((s) => s.id === webSub.id)).toBe(true);
    expect(creatorsOnly.some((s) => s.id === fcmSub.id)).toBe(false);

    const emailOnly = await listActiveSubscriptionsForAudience("EMAIL", "brand@example.com");
    expect(emailOnly.length).toBeGreaterThanOrEqual(1);
    expect(emailOnly.every((s) => s.userEmail === "brand@example.com")).toBe(true);

    await recordPushCampaign({
      title: "Test Offer",
      body: "50% off boost!",
      category: "OFFER",
      audience: "ALL",
      targetEmail: null,
      actionUrl: "/pricing",
      imageUrl: null,
      totalTargeted: 2,
      sentCount: 2,
      failedCount: 0,
      webSent: 1,
      fcmSent: 1,
      createdBy: "admin@degepe.com",
    });

    const stats = await getPushStats();
    expect(stats.campaignsSent).toBeGreaterThanOrEqual(1);
    expect(stats.androidAppFcmCount).toBeGreaterThanOrEqual(1);

    await removePushSubscriptionById(webSub.id);
    await removePushSubscriptionById(fcmSub.id);
  });
});
