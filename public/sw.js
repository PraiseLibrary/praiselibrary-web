// Praise Library service worker: makes the site installable and usable with a weak or no signal.
// - Page code and styles (hashed files in assets/) are kept once downloaded.
// - Pages and page data: the network is tried first (2.5 s); if it is slow or offline, the saved copy is used.
// - Home, All songs, By Bible and every book list are saved when the app is installed or first opened,
//   so a hymn can be found by number at a meeting with no signal. Song pages are saved once visited.
// Audio and video still need a connection (they stream from their own sites).
const VERSION = "v2";
const STATIC = `pl-static-${VERSION}`;
const PAGES = `pl-pages-${VERSION}`;
const scope = new URL(self.registration.scope).pathname; // "/" or "/praiselibrary-web/"
const PRECACHE = ["", "songs", "bible", "books/orange", "books/blue", "books/purple", "books/green", "books/blue-hymn-book"]
  .flatMap((p) => [scope + (p ? `${p}/` : ""), scope + (p ? `${p}.data` : "_.data")])
  .concat([scope + "song-ids.json", scope + "search-index.json", scope + "manifest.webmanifest", scope + "icon-192.png"]);

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(PAGES).then((c) => Promise.all(PRECACHE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => ![STATIC, PAGES].includes(k)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

function timeout(ms) { return new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), ms)); }
async function networkFirst(req) {
  const cache = await caches.open(PAGES);
  try {
    const res = await Promise.race([fetch(req), timeout(2500)]);
    if (res.ok && !res.redirected) cache.put(req, res.clone());
    return res;
  } catch {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    // Still waiting on a slow network? Give it longer rather than failing.
    try { return await fetch(req); } catch {
      if (req.mode === "navigate") return (await cache.match(scope, { ignoreSearch: true })) || Response.error();
      return Response.error();
    }
  }
}
async function cacheFirst(req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) cache.put(req, res.clone());
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(scope)) return; // Supabase, embeds, images: browser default
  if (url.pathname.startsWith(scope + "assets/") || /\.(png|svg|webmanifest|woff2?)$/.test(url.pathname)) e.respondWith(cacheFirst(req));
  else e.respondWith(networkFirst(req));
});
