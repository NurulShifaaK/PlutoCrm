// Pluto service worker: keeps the salesman app shell available offline.
const CACHE = "pluto-v1";
self.addEventListener("install", (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["/rep"]).catch(() => {}))); });
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || req.url.includes("/api/")) return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // Static assets: cache first. Pages: network first, fall back to cache.
  if (url.pathname.startsWith("/_next/static") || url.pathname.startsWith("/icon")) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; })));
  } else if (url.pathname.startsWith("/rep")) {
    e.respondWith(fetch(req).then((res) => { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); return res; }).catch(() => caches.match(req).then((r) => r || caches.match("/rep"))));
  }
});
