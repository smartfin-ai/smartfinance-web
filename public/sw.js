const offlineCache = "smartfinance-offline-v1";
const offlinePaths = { he: "/api/offline/he", en: "/api/offline/en" };

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(offlineCache);
    await cache.addAll(Object.values(offlinePaths).map((path) => new Request(path, { credentials: "omit" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys
      .filter((key) => key.startsWith("smartfinance-offline-") && key !== offlineCache)
      .map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || request.mode !== "navigate" || url.origin !== self.location.origin
    || url.pathname.startsWith("/auth/") || url.pathname.startsWith("/api/")) return;
  const language = url.pathname.split("/")[1] === "en" ? "en" : "he";
  event.respondWith(fetch(request).catch(async () => {
    const cache = await caches.open(offlineCache);
    return await cache.match(offlinePaths[language]) ?? Response.error();
  }));
});
