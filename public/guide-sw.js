// Scoped Service Worker for Casa del Pantano Digital Guest Guide (/guide)
// Provides offline resilience in the pine forest without touching admin, auth, or payment endpoints.

const CACHE_NAME = "cdp-guide-v1";

const PRECACHE_URLS = [
  "/guide",
  "/images/photos/photo-31-rear-facade-pines.jpg",
  "/images/photos/photo-07-front-entrance-gate.jpg",
];

const EXCLUDED_PREFIXES = [
  "/admin",
  "/api/admin",
  "/api/checkout",
  "/api/auth",
  "/api/",
];

function isExcludedRequest(url) {
  if (url.origin !== self.location.origin) {
    return true;
  }
  const pathname = url.pathname;
  for (const prefix of EXCLUDED_PREFIXES) {
    if (pathname === prefix || pathname.startsWith(prefix)) {
      return true;
    }
  }
  if (url.hostname.includes("stripe.com")) {
    return true;
  }
  return false;
}

function isCacheableGuideAsset(url) {
  const pathname = url.pathname;
  if (pathname === "/guide" || pathname.startsWith("/guide/")) {
    return true;
  }
  if (
    pathname === "/images/photos/photo-31-rear-facade-pines.jpg" ||
    pathname === "/images/photos/photo-07-front-entrance-gate.jpg"
  ) {
    return true;
  }
  if (pathname.startsWith("/_next/static/")) {
    return true;
  }
  if (pathname === "/manifest.webmanifest") {
    return true;
  }
  return false;
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((assetUrl) =>
            cache.add(new Request(assetUrl, { cache: "reload" }))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("cdp-guide-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }

  if (isExcludedRequest(url) || !isCacheableGuideAsset(url)) {
    return;
  }

  // Network-first with Cache API fallback
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (
          networkResponse &&
          networkResponse.ok &&
          networkResponse.type === "basic"
        ) {
          const responseClone = networkResponse.clone();
          // Strip query params when caching /guide so PIN or booking tokens are never persisted in SW cache
          const cacheKey =
            url.pathname === "/guide" || url.pathname.startsWith("/guide/")
              ? new Request(url.pathname, { method: "GET" })
              : request;
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(cacheKey, responseClone))
            .catch(() => {});
        }
        return networkResponse;
      })
      .catch(async () => {
        const cache = await caches.open(CACHE_NAME);
        if (url.pathname === "/guide") {
          const cachedShell = await cache.match("/guide");
          if (cachedShell) return cachedShell;
        }
        const cached = await cache.match(request);
        if (cached) return cached;
        return new Response("Offline", {
          status: 503,
          statusText: "Service Unavailable",
          headers: { "Content-Type": "text/plain; charset=utf-8" },
        });
      })
  );
});
