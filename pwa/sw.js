/* Reels Studio — service worker
 * - App shell + templates + fontes: stale-while-revalidate (abre offline, atualiza em segundo plano)
 * - renders/index.json: sempre da rede (galeria fresca), cache só como reserva offline
 * - vídeos .mp4 e API do GitHub: nunca passam pelo cache (range requests / dados ao vivo)
 */
const VERSION = "rs-v47";
const SHELL = [
  "./", "index.html", "styles.css", "app.js", "publicacao.js", "cortes.js", "preview-engine.js", "manifest.json",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png",
  "templates/master.html", "templates/themes.css", "templates/motion.js", "templates/diagram.js", "templates/live.js", "templates/book.js", "livefeed.js", "fonts/fonts.css",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;               // api.github.com etc.
  if (/\.mp4$/.test(url.pathname) || req.headers.has("range")) return;

  if (url.pathname.endsWith("/renders/index.json")) {
    e.respondWith(fetch(req).then((r) => { const c = r.clone(); caches.open(VERSION).then((ca) => ca.put(url.pathname, c)); return r; })
      .catch(() => caches.match(url.pathname)));
    return;
  }

  // código do app (html/js/css): rede primeiro, para atualização valer já na primeira abertura;
  // cache só quando estiver offline. Fontes/ícones: cache primeiro.
  const code = req.mode === "navigate" || /\.(html|js|css|json)$/.test(url.pathname) || url.pathname.endsWith("/");
  e.respondWith(
    caches.open(VERSION).then(async (cache) => {
      const hit = await cache.match(req, { ignoreSearch: true });
      const net = fetch(req, code ? { cache: "no-cache" } : undefined)
        .then((r) => { if (r.ok && r.type === "basic") cache.put(req, r.clone()); return r; });
      if (code) return net.catch(() => hit || Response.error());
      return hit || net.catch(() => hit);
    })
  );
});
