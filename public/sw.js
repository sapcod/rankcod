const SW_CACHE_VERSION = "degepe-shell-v8";

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== SW_CACHE_VERSION)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

const IMMUTABLE_STATIC_RE =
  /^\/(_next\/static\/|backgrounds\/|products\/|campaigns\/|banners\/|dev-fixture\/)|(\.(?:png|jpg|jpeg|webp|avif|svg|woff2|ico))$/i;

// Cache-first for immutable static assets (instant repeat loads & better Core Web Vitals).
// Network-first for HTML & API-free pages; never cache /api/ so Hostinger MySQL stays authoritative.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  if (IMMUTABLE_STATIC_RE.test(url.pathname)) {
    event.respondWith(
      caches.open(SW_CACHE_VERSION).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        const res = await fetch(req);
        if (res && res.status === 200 && res.type === "basic") {
          cache.put(req, res.clone()).catch(() => {});
        }
        return res;
      })
    );
    return;
  }

  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === "basic") {
          const clone = res.clone();
          caches.open(SW_CACHE_VERSION).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req))
  );
});

// Handle incoming Web Push notifications (Desktop, Android Chrome, Android PWA/TWA, iOS 16.4+ PWA)
self.addEventListener("push", (event) => {
  let payload = {
    title: "Degepe",
    body: "You have a new update!",
    icon: "/degepe-notification-icon.png",
    badge: "/notification-badge.png",
    url: "/",
    tag: "degepe-notification",
    image: undefined,
    mediaUrl: undefined,
    mediaType: undefined,
    extraUrl: undefined,
    extraUrlLabel: undefined,
    openInNewTab: true,
    category: "OFFER",
  };

  if (event.data) {
    try {
      const parsed = event.data.json();
      payload = {
        ...payload,
        ...parsed,
        title: parsed.title || payload.title,
        body: parsed.body || payload.body,
      };
    } catch {
      const text = event.data.text();
      if (text) payload.body = text;
    }
  }

  const actions = [{ action: "open", title: "Open" }];
  const secondaryUrl =
    payload.extraUrl || (payload.mediaType === "PDF" ? payload.mediaUrl : undefined);
  if (secondaryUrl) {
    actions.push({
      action: "extra",
      title:
        payload.extraUrlLabel ||
        (payload.mediaType === "PDF" && !payload.extraUrl ? "Open PDF" : "Open Link"),
    });
  }

  const bannerImage =
    payload.image || (payload.mediaType === "IMAGE" ? payload.mediaUrl : undefined);

  const options = {
    body: payload.body,
    icon: payload.icon || "/degepe-notification-icon.png",
    badge: "/notification-badge.png",
    tag: payload.tag || "degepe-notification",
    renotify: true,
    vibrate: [160, 80, 160],
    data: {
      url: payload.url || "/",
      mediaUrl: payload.mediaUrl || null,
      mediaType: payload.mediaType || null,
      extraUrl: payload.extraUrl || null,
      openInNewTab: payload.openInNewTab !== false,
      category: payload.category || "OFFER",
    },
    ...(bannerImage ? { image: bannerImage } : {}),
    actions,
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = (event.notification && event.notification.data) || {};

  // Clicking the secondary action button opens the extra URL or attached PDF in a new tab
  let targetUrl = data.url || "/";
  let forceNewTab = Boolean(data.openInNewTab);

  if (event.action === "extra") {
    targetUrl =
      data.extraUrl || (data.mediaType === "PDF" && data.mediaUrl ? data.mediaUrl : targetUrl);
    forceNewTab = true;
  } else if (data.mediaType === "PDF" && data.mediaUrl && targetUrl === "/") {
    targetUrl = data.mediaUrl;
    forceNewTab = true;
  }

  let resolvedUrl;
  try {
    resolvedUrl = new URL(targetUrl, self.location.origin).href;
  } catch {
    resolvedUrl = self.location.origin;
  }

  const isExternal = !resolvedUrl.startsWith(self.location.origin);
  const isPdf = data.mediaType === "PDF" || resolvedUrl.toLowerCase().includes(".pdf");

  event.waitUntil(
    (async () => {
      // Dynamic URLs, external URLs, and PDFs open directly in a new tab
      if ((forceNewTab || isExternal || isPdf) && self.clients.openWindow) {
        const opened = await self.clients.openWindow(resolvedUrl);
        if (opened) return opened;
      }

      const windowClients = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      for (const client of windowClients) {
        if (client.url.startsWith(self.location.origin) && "focus" in client) {
          if ("navigate" in client) {
            return client.navigate(resolvedUrl).then((c) => (c ? c.focus() : client.focus()));
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(resolvedUrl);
      }
      return undefined;
    })()
  );
});

// Automatically re-sync rotated push subscriptions
self.addEventListener("pushsubscriptionchange", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const res = await fetch("/api/v1/push/public-config", { cache: "no-store" });
        if (!res.ok) return;
        const cfg = await res.json();
        if (!cfg.enabled || !cfg.vapidPublicKey) return;

        const base64 = cfg.vapidPublicKey.replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
        const raw = atob(padded);
        const keyBytes = new Uint8Array(raw.length);
        for (let i = 0; i < raw.length; i += 1) keyBytes[i] = raw.charCodeAt(i);

        const nextSub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: keyBytes,
        });
        await fetch("/api/v1/push/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channel: "WEB_PUSH",
            subscription: nextSub.toJSON(),
            platform: "web",
          }),
        });
      } catch {
        // silent retry on next visit
      }
    })()
  );
});
