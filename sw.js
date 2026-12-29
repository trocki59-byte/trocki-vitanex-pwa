/* ==========================================================================
   TROÇKİ VİTANEX v1.8.0 — Service Worker (Çevrimdışı PWA & Eşzamanlı Güncelleme)
   ========================================================================== */

const APP_VERSION = "1.8.0";
const CACHE_NAME = "trocki-vitanex-v1.8.0";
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
  "./js/sync.js",
  "./js/charts.js",
  "./js/ui.js",
  "./js/views-core.js",
  "./js/views-life.js",
  "./js/app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(
        APP_SHELL.map((url) =>
          cache.add(new Request(url, { cache: "reload" }))
        )
      )
    )
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data) return;
  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
  } else if (data.type === "CLEAR_CACHES") {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
    );
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Sürüm bildirimi ve SW dosyası hiçbir zaman önbellekten servis edilmez
  if (url.origin === self.location.origin) {
    if (url.pathname.endsWith("/version.json") || url.pathname.endsWith("/sw.js")) {
      event.respondWith(
        fetch(new Request(req, { cache: "no-store" }))
      );
      return;
    }

    // Aynı origin dosyalarında ağ öncelikli strateji:
    // Bilgisayar ve telefon çevrimiçiyken her zaman aynı güncel sürümü alır;
    // çevrimdışıyken önbellekten sorunsuz çalışır.
    event.respondWith(
      fetch(req, { cache: "no-cache" })
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            const cacheKey = req.mode === "navigate" && url.search.includes("v=")
              ? new Request(url.origin + url.pathname)
              : req;
            caches.open(CACHE_NAME).then((c) => c.put(cacheKey, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req, { ignoreSearch: req.mode === "navigate" }).then((cached) => {
            if (cached) return cached;
            if (req.mode === "navigate") {
              return caches.match("./index.html", { ignoreSearch: true });
            }
            return caches.match(req);
          })
        )
    );
    return;
  }

  // Supabase API ve oturum istekleri asla önbelleğe yazılmaz;
  // yalnızca Google Fonts için stale-while-revalidate uygulanır.
  if (url.hostname === "fonts.googleapis.com" || url.hostname === "fonts.gstatic.com") {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetched = fetch(req)
          .then((res) => {
            if (res && (res.status === 200 || res.type === "opaque")) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((c) => c.put(req, copy));
            }
            return res;
          })
          .catch(() => cached);
        return cached || fetched;
      })
    );
  }
});
