// VDM sin internet: guarda la página y sus piezas. Siempre pide lo más nuevo y usa lo guardado solo si no hay señal.
const VERSION = "vdm-2026-12-28b";
const BASE = ["/", "/index.html", "/styles.css", "/js/app.js", "/js/qr.js", "/js/negocio.js", "/privacidad.html", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/apple-touch-icon.png", "/og.jpg"];
const TRES_D = ["/js/vitrina3d.js", "/vendor/three/build/three.module.js", "/vendor/three/build/three.core.js", "/vendor/three/examples/jsm/controls/OrbitControls.js", "/vendor/three/examples/jsm/environments/RoomEnvironment.js", "/vendor/three/examples/jsm/geometries/RoundedBoxGeometry.js"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then(async (c) => {
    await c.addAll(BASE);
    await c.addAll(TRES_D).catch(() => {});
  }).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.startsWith("/api/")) return;
  e.respondWith(fetch(r).then((resp) => {
    if (resp && resp.ok && resp.type === "basic") { const copia = resp.clone(); caches.open(VERSION).then((c) => c.put(r, copia)); }
    return resp;
  }).catch(async () => (await caches.match(r, { ignoreSearch: true })) || (r.mode === "navigate" ? caches.match("/") : Response.error())));
});
