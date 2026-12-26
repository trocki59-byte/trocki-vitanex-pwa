/* ==========================================================================
   TROÇKİ VİTANEX v1.7.0 — Service Worker (Çevrimdışı PWA Altyapısı)
   ========================================================================== */

const CACHE_NAME = "trocki-vitanex-v1.7.0";
const APP_SHELL = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/maskable-512.png",
  "./assets/apple-touch-icon.png",
  "./css/tokens.css",
  "./css/styles.css",
  "./css/print.css",
  "./js/icons.js",
  "./js/store.js",
  "./js/charts.js",
  "./js/ui.js",
  "./js/views-core.js",
  "./js/views-life.js",
  "./js/app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_SHELL))
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  // Sadece aynı origin uygulama dosyalarını önbellekle; yazı tiplerini stale-while-revalidate yap
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetched = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(() => cached || caches.match("./index.html"));
        return cached || fetched;
      })
    );
  }
});
