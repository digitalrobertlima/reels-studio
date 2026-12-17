/* Reels Studio — service worker
 * - App shell + templates + fontes: stale-while-revalidate (abre offline, atualiza em segundo plano)
 * - renders/index.json: sempre da rede (galeria fresca), cache só como reserva offline
 * - vídeos .mp4 e API do GitHub: nunca passam pelo cache (range requests / dados ao vivo)
 */
const VERSION = "rs-v60";
// Motor da IA do celular (biblioteca do CDN): cache próprio, que sobrevive às atualizações do app.
// O modelo em si (2 a 3,5 GB) vem do Hugging Face e vai para o armazenamento privado (OPFS), nunca para cá.
const AI_LIB_CACHE = "ai-lib-v1";
const AI_LIB_HOSTS = ["cdn.jsdelivr.net", "unpkg.com", "esm.sh", "storage.googleapis.com"];
const AI_LIB_MAX = 150 * 1024 * 1024;

// Modo isolado (?isolar=1): alguns motores de IA precisam de "cross-origin isolation" (SharedArrayBuffer).
// O GitHub Pages não deixa configurar cabeçalhos, então o service worker coloca os cabeçalhos ele mesmo.
async function isolateIfAsked(event, res) {
  let on = false;
  try {
    if (event.request.mode === "navigate") on = new URL(event.request.url).searchParams.get("isolar") === "1";
    else if (event.clientId) { const c = await self.clients.get(event.clientId); on = Boolean(c && new URL(c.url).searchParams.get("isolar") === "1"); }
  } catch { on = false; }
  if (!on || !res || res.type === "opaque" || res.status === 0) return res;
  const h = new Headers(res.headers);
  h.set("Cross-Origin-Opener-Policy", "same-origin"); h.set("Cross-Origin-Embedder-Policy", "require-corp"); h.set("Cross-Origin-Resource-Policy", "same-origin");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}
const SHELL = [
  "./", "index.html", "styles.css", "app.js", "publicacao.js", "cortes.js", "preview-engine.js", "manifest.json",
  "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png",
  "templates/master.html", "templates/themes.css", "templates/motion.js", "templates/diagram.js", "templates/live.js", "templates/book.js", "livefeed.js", "ia-local.js", "ia-worker.js", "fonts/fonts.css",
  "biblioteca-focinhos.json", "templates/marcas/focinhos/focinhos.js", "templates/marcas/focinhos/focinhos.css", "assets/marcas/focinhos-amados/logo-1024.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== AI_LIB_CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (AI_LIB_HOSTS.includes(url.hostname)) {                // motor da IA: guarda na primeira vez, funciona offline depois
    e.respondWith((async () => {
      const cache = await caches.open(AI_LIB_CACHE), hit = await cache.match(req);
      if (hit) return hit;
      const res = await fetch(req), size = Number(res.headers.get("content-length")) || 0;
      if (res.ok && size <= AI_LIB_MAX) cache.put(req, res.clone());
      return res;
    })());
    return;
  }
  if (url.origin !== location.origin) return;               // api.github.com, Hugging Face etc.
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
    }).then((r) => isolateIfAsked(e, r))
  );
});
