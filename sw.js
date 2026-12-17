// RC Pierrefeu : ouverture du site sans réseau
const V = "rcp-v3";
const CORE = ["./", "./index.html", "./1797458196552.png", "./icon-192.png", "./manifest.json"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then(c => Promise.all(CORE.map(u => c.add(u).catch(() => {})))));
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  const same = u.origin === self.location.origin;
  const lib = u.hostname === "www.gstatic.com" || u.hostname === "fonts.googleapis.com" || u.hostname === "fonts.gstatic.com";
  if (!same && !lib) return;

  // La page : réseau d'abord (pour avoir la dernière version), sinon copie gardée
  if (same && (r.mode === "navigate" || u.pathname.endsWith("/") || u.pathname.endsWith(".html"))) {
    e.respondWith(
      fetch(r).then(res => { const c = res.clone(); caches.open(V).then(x => x.put("./index.html", c)); return res; })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }
  // Bibliothèques et polices (adresses figées) : copie gardée d'abord
  const save = res => { if (res.ok || res.type === "opaque") { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); } return res; };
  if (lib) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(save)));
    return;
  }
  // Fichiers du site (logo, icônes, manifeste) : copie gardée tout de suite, mise à jour en arrière-plan
  e.respondWith(caches.match(r).then(hit => {
    const net = fetch(r).then(save).catch(() => hit);
    return hit || net;
  }));
});
