// Service worker de Wolf Gym: permite instalar la app y muestra un aviso si no hay conexión.
// No guarda datos de la API ni de los paneles: siempre se ven actualizados.
const VERSION = "wg-v1";
const OFFLINE = "/offline";
const PRECARGA = [OFFLINE, "/pwa/icono-192.png", "/logosinfondo.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECARGA)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((claves) => Promise.all(claves.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;

  // Pantallas: siempre de la red; si no hay conexión, el aviso
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
    return;
  }

  // Archivos que no cambian (JS/CSS con hash, íconos, fotos): de la caché si ya están
  if (url.pathname.startsWith("/_next/static/") || /\.(png|jpe?g|gif|svg|webp|ico|woff2?)$/.test(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (guardado) =>
          guardado ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copia = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copia));
            }
            return res;
          })
      )
    );
  }
});
