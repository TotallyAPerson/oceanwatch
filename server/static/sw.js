/* Service worker: keeps the app shell available offline so citizens can still file reports
   (they are queued in localStorage and sent when the connection returns). */
const CACHE = "oceanwatch-v2";
const SHELL = ["/", "/static/styles.css", "/static/app.js",
  "/static/vendor/leaflet/leaflet.css", "/static/vendor/leaflet/leaflet.js",
  "/static/vendor/leaflet/leaflet-heat.js", "/static/vendor/basemap-india.js", "/static/vendor/chart.umd.js",
  "/static/vendor/fonts/atkinson-hyperlegible-latin-400-normal.woff2",
  "/static/vendor/fonts/atkinson-hyperlegible-latin-700-normal.woff2",
  "/static/vendor/fonts/saira-condensed-latin-600-normal.woff2"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.pathname.startsWith("/api/")) return; // live data always goes to the network
  // Network first for the shell so updates arrive; fall back to cache when offline.
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok && url.origin === location.origin) {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match("/"))),
  );
});
