import crypto from "crypto";
import { sendNotification } from "web-push";
import { getPushSettings, type PushSettings } from "@/lib/push-settings";
import {
  listActiveSubscriptionsForAudience,
  markSubscriptionFailure,
  markSubscriptionSuccess,
  recordPushCampaign,
  type PushAudience,
  type PushCampaignRecord,
  type PushSubscriptionRecord,
} from "@/lib/push-store";

export interface PushMessagePayload {
  title: string;
  body: string;
  category?: string;
  actionUrl?: string;
  imageUrl?: string | null;
  mediaUrl?: string | null;
  mediaType?: "IMAGE" | "PDF" | null;
  extraUrl?: string | null;
  extraUrlLabel?: string | null;
  iconUrl?: string;
  tag?: string;
}

export interface PushDeliveryResult {
  totalTargeted: number;
  sentCount: number;
  failedCount: number;
  webSent: number;
  fcmSent: number;
  errors: string[];
  campaign?: PushCampaignRecord;
}

function base64Url(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

// Cached Google OAuth2 token for FCM HTTP v1
let cachedFcmToken: { token: string; expMs: number; keyFingerprint: string } | null = null;

async function getFcmAccessToken(settings: PushSettings): Promise<string> {
  const fingerprint = `${settings.fcmProjectId}:${settings.fcmClientEmail}`;
  if (
    cachedFcmToken &&
    cachedFcmToken.keyFingerprint === fingerprint &&
    Date.now() < cachedFcmToken.expMs - 60_000
  ) {
    return cachedFcmToken.token;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64Url(
    JSON.stringify({
      iss: settings.fcmClientEmail,
      scope: "https://www.googleapis.com/auth/firebase.messaging",
      aud: "https://oauth2.googleapis.com/token",
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const unsigned = `${header}.${claim}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(unsigned);
  signer.end();
  const signature = base64Url(signer.sign(settings.fcmPrivateKey));
  const assertion = `${unsigned}.${signature}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`FCM OAuth error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = (await res.json()) as { access_token?: string; expires_in?: number };
  if (!data.access_token) {
    throw new Error("FCM OAuth did not return an access_token.");
  }
  const expMs = Date.now() + (data.expires_in ?? 3500) * 1000;
  cachedFcmToken = { token: data.access_token, expMs, keyFingerprint: fingerprint };
  return data.access_token;
}

function sanitizeActionUrl(url?: string): string {
  const trimmed = (url || "/").trim();
  if (!trimmed) return "/";
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return trimmed;
  } catch {
    // fallback
  }
  return "/";
}

function sanitizeOptionalUrl(url?: string | null): string | null {
  const trimmed = (url || "").trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/")) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return trimmed;
  } catch {
    // ignore invalid URL
  }
  return null;
}

async function sendToWebSubscription(
  sub: PushSubscriptionRecord,
  payload: PushMessagePayload,
  settings: PushSettings
): Promise<{ ok: true } | { ok: false; error: string; gone: boolean }> {
  if (!settings.vapidPublicKey || !settings.vapidPrivateKey) {
    return { ok: false, error: "VAPID keys are not configured.", gone: false };
  }
  if (!sub.p256dh || !sub.auth) {
    return { ok: false, error: "Incomplete Web Push subscription keys.", gone: true };
  }

  const safeMediaUrl = sanitizeOptionalUrl(payload.mediaUrl);
  const safeExtraUrl = sanitizeOptionalUrl(payload.extraUrl);
  const resolvedImage =
    sanitizeOptionalUrl(payload.imageUrl) ||
    (payload.mediaType === "IMAGE" ? safeMediaUrl : null) ||
    undefined;

  const notificationPayload = JSON.stringify({
    title: payload.title,
    body: payload.body,
    icon: payload.iconUrl || settings.defaultIconUrl || "/degepe-notification-icon.png",
    badge: "/notification-badge.png",
    image: resolvedImage,
    mediaUrl: safeMediaUrl || undefined,
    mediaType: payload.mediaType || undefined,
    extraUrl: safeExtraUrl || undefined,
    extraUrlLabel: payload.extraUrlLabel?.trim() || undefined,
    openInNewTab: true,
    tag: payload.tag || `degepe-${(payload.category || "offer").toLowerCase()}`,
    url: sanitizeActionUrl(payload.actionUrl || settings.defaultClickUrl),
    category: payload.category || "OFFER",
    ts: Date.now(),
  });

  try {
    await sendNotification(
      {
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth,
        },
      },
      notificationPayload,
      {
        vapidDetails: {
          subject: settings.vapidSubject || "mailto:support@degepe.com",
          publicKey: settings.vapidPublicKey,
          privateKey: settings.vapidPrivateKey,
        },
        TTL: 60 * 60 * 24, // 24 hours
        urgency: "high",
      }
    );
    return { ok: true };
  } catch (err: unknown) {
    const e = err as { statusCode?: number; body?: string; message?: string };
    const status = e.statusCode ?? 0;
    const gone = status === 404 || status === 410;
    return {
      ok: false,
      error: e.message || e.body || `Web Push failed (${status || "unknown"})`,
      gone,
    };
  }
}

async function sendToFcmToken(
  sub: PushSubscriptionRecord,
  payload: PushMessagePayload,
  settings: PushSettings,
  accessToken: string
): Promise<{ ok: true } | { ok: false; error: string; gone: boolean }> {
  const actionUrl = sanitizeActionUrl(payload.actionUrl || settings.defaultClickUrl);
  const safeMediaUrl = sanitizeOptionalUrl(payload.mediaUrl);
  const safeExtraUrl = sanitizeOptionalUrl(payload.extraUrl);
  const resolvedImage =
    sanitizeOptionalUrl(payload.imageUrl) ||
    (payload.mediaType === "IMAGE" ? safeMediaUrl : null);
  const fcmUrl = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(
    settings.fcmProjectId
  )}/messages:send`;

  const message: Record<string, unknown> = {
    token: sub.endpoint,
    notification: {
      title: payload.title,
      body: payload.body,
      ...(resolvedImage ? { image: resolvedImage } : {}),
    },
    data: {
      url: actionUrl,
      category: payload.category || "OFFER",
      click_action: actionUrl,
      title: payload.title,
      body: payload.body,
      ...(resolvedImage ? { image: resolvedImage } : {}),
      ...(safeMediaUrl ? { media_url: safeMediaUrl } : {}),
      ...(payload.mediaType ? { media_type: payload.mediaType } : {}),
      ...(safeExtraUrl ? { extra_url: safeExtraUrl } : {}),
      ...(payload.extraUrlLabel?.trim() ? { extra_url_label: payload.extraUrlLabel.trim() } : {}),
    },
    android: {
      priority: "HIGH",
      notification: {
        channel_id: "degepe_offers",
        icon: "ic_stat_degepe",
        color: "#7B30CF",
        sound: "default",
        ...(resolvedImage ? { image: resolvedImage } : {}),
      },
    },
  };

  try {
    const res = await fetch(fcmUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message }),
    });
    if (res.ok) return { ok: true };

    const text = await res.text().catch(() => "");
    const gone =
      res.status === 404 ||
      text.includes("UNREGISTERED") ||
      text.includes("NotRegistered") ||
      text.includes("registration-token-not-registered");
    return {
      ok: false,
      error: `FCM (${res.status}): ${text.slice(0, 160)}`,
      gone,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "FCM network error";
    return { ok: false, error: msg, gone: false };
  }
}

export async function dispatchPushToSubscriptions(
  subs: PushSubscriptionRecord[],
  payload: PushMessagePayload,
  settings: PushSettings
): Promise<Omit<PushDeliveryResult, "campaign">> {
  let sentCount = 0;
  let failedCount = 0;
  let webSent = 0;
  let fcmSent = 0;
  const errors: string[] = [];

  const hasFcmTargets = subs.some((s) => s.channel === "FCM_ANDROID");
  let fcmAccessToken: string | null = null;
  let fcmTokenError: string | null = null;

  if (hasFcmTargets && settings.fcmEnabled && settings.fcmProjectId && settings.fcmClientEmail && settings.fcmPrivateKey) {
    try {
      fcmAccessToken = await getFcmAccessToken(settings);
    } catch (err) {
      fcmTokenError = err instanceof Error ? err.message : "FCM auth failed";
      errors.push(fcmTokenError);
    }
  }

  // Send in small concurrent batches (12 at a time)
  const CHUNK_SIZE = 12;
  for (let i = 0; i < subs.length; i += CHUNK_SIZE) {
    const chunk = subs.slice(i, i + CHUNK_SIZE);
    await Promise.all(
      chunk.map(async (sub) => {
        if (sub.channel === "FCM_ANDROID") {
          if (!settings.fcmEnabled || !fcmAccessToken) {
            failedCount += 1;
            if (errors.length < 5) {
              errors.push(
                fcmTokenError || "FCM Android is not enabled or configured in Push Settings."
              );
            }
            return;
          }
          const res = await sendToFcmToken(sub, payload, settings, fcmAccessToken);
          if (res.ok) {
            sentCount += 1;
            fcmSent += 1;
            await markSubscriptionSuccess(sub.id);
          } else {
            failedCount += 1;
            if (errors.length < 5) errors.push(res.error);
            await markSubscriptionFailure(sub.id, res.gone);
          }
          return;
        }

        // Web Push (Desktop, Android Chrome, Android PWA/TWA, iOS PWA)
        const res = await sendToWebSubscription(sub, payload, settings);
        if (res.ok) {
          sentCount += 1;
          webSent += 1;
          await markSubscriptionSuccess(sub.id);
        } else {
          failedCount += 1;
          if (errors.length < 5) errors.push(res.error);
          await markSubscriptionFailure(sub.id, res.gone);
        }
      })
    );
  }

  return {
    totalTargeted: subs.length,
    sentCount,
    failedCount,
    webSent,
    fcmSent,
    errors,
  };
}

export async function sendPushCampaign(input: {
  title: string;
  body: string;
  category: string;
  audience: PushAudience;
  targetEmail?: string | null;
  actionUrl?: string;
  imageUrl?: string | null;
  mediaUrl?: string | null;
  mediaType?: "IMAGE" | "PDF" | null;
  extraUrl?: string | null;
  extraUrlLabel?: string | null;
  createdBy: string;
}): Promise<PushDeliveryResult> {
  const { settings } = await getPushSettings();
  if (!settings.enabled) {
    return {
      totalTargeted: 0,
      sentCount: 0,
      failedCount: 0,
      webSent: 0,
      fcmSent: 0,
      errors: ["Push notifications are currently disabled in Admin Push Settings."],
    };
  }

  const subs = await listActiveSubscriptionsForAudience(input.audience, input.targetEmail);
  const actionUrl = sanitizeActionUrl(input.actionUrl || settings.defaultClickUrl);
  const mediaUrl = sanitizeOptionalUrl(input.mediaUrl);
  const mediaType = input.mediaType || null;
  const extraUrl = sanitizeOptionalUrl(input.extraUrl);
  const extraUrlLabel = input.extraUrlLabel?.trim() || null;

  const delivery = await dispatchPushToSubscriptions(
    subs,
    {
      title: input.title,
      body: input.body,
      category: input.category,
      actionUrl,
      imageUrl: input.imageUrl || null,
      mediaUrl,
      mediaType,
      extraUrl,
      extraUrlLabel,
      iconUrl: settings.defaultIconUrl || "/icon-192.png",
    },
    settings
  );

  const campaign = await recordPushCampaign({
    title: input.title,
    body: input.body,
    category: input.category,
    audience: input.audience,
    targetEmail: input.targetEmail || null,
    actionUrl,
    imageUrl: input.imageUrl || null,
    mediaUrl,
    mediaType,
    extraUrl,
    extraUrlLabel,
    totalTargeted: delivery.totalTargeted,
    sentCount: delivery.sentCount,
    failedCount: delivery.failedCount,
    webSent: delivery.webSent,
    fcmSent: delivery.fcmSent,
    createdBy: input.createdBy,
  });

  return { ...delivery, campaign };
}
