/* Service worker Cozy Pet Arcade: game bisa dibuka offline setelah
   kunjungan pertama, update tetap sampai ke pemain. */
"use strict";

const CACHE = "cozy-pet-arcade-v4";
const PRECACHE = [
  "./",
  "index.html",
  "manifest.json",
  "icon.svg",
  "icon-maskable.svg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isPage = req.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith("/index.html");

  if (isPage) {
    /* Stale-while-revalidate: tampilkan versi cache secepatnya,
       ambil versi terbaru di latar untuk kunjungan berikutnya. */
    event.respondWith(
      caches.open(CACHE).then(cache =>
        cache.match("index.html").then(cached => {
          const network = fetch(req).then(res => {
            if (res && res.ok) cache.put("index.html", res.clone());
            return res;
          }).catch(() => cached);
          return cached || network;
        }))
    );
    return;
  }

  /* Ikon dan manifest: cache-first. */
  event.respondWith(
    caches.match(req).then(cached => cached || fetch(req).then(res => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(cache => cache.put(req, copy));
      }
      return res;
    }))
  );
});
