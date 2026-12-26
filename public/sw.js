// Praise Library service worker: makes the site installable and usable with a weak or no signal.
// - Page code and styles (hashed files in assets/) are all saved at install (asset-list.json, written by
//   postbuild), so the app works offline even if a page's code was downloaded before this worker took over.
//   postbuild stamps BUILD with a hash of those files, so each deploy installs a fresh worker.
//   The logo, home-screen icons, topic pictures and source icons are on that list too.
// - Pages and page data: the network is tried first (2.5 s); if it is slow or offline, the saved copy is used.
// - Home, All songs, By Bible and every book list are saved when the app is installed or first opened,
//   so a hymn can be found by number at a meeting with no signal. Song pages are saved once visited.
// Audio and video still need a connection (they stream from their own sites).
const BUILD = "__BUILD__";
const STATIC = `pl-static-${BUILD}`;
const PAGES = "pl-pages-v3";
const scope = new URL(self.registration.scope).pathname; // "/" or "/praiselibrary-web/"
const PRECACHE = ["", "songs", "search", "bible", "books/orange", "books/blue", "books/purple", "books/green", "books/blue-hymn-book"]
  // Page, its data for in-app links ("songs.data") and for addresses ending in "/" ("songs/_.data", used by Back).
  .flatMap((p) => p ? [scope + `${p}/`, scope + `${p}.data`, scope + `${p}/_.data`] : [scope, scope + "_.data"])
  .concat([scope + "404.html", scope + "song-ids.json", scope + "search-index.json", scope + "playlist-picks.json", scope + "playlist-export.json", scope + "manifest.webmanifest"]);

async function precacheAssets() {
  try {
    const list = await (await fetch(scope + "asset-list.json", { cache: "no-store" })).json();
    const cache = await caches.open(STATIC);
    await Promise.all(list.map((f) => cache.add(scope + f).catch(() => {})));
  } catch { /* first run offline, or no list: assets are still saved as they are used */ }
}
self.addEventListener("install", (e) => {
  e.waitUntil(Promise.all([
    caches.open(PAGES).then((c) => Promise.all(PRECACHE.map((u) => c.add(u).catch(() => {})))),
    precacheAssets(),
  ]).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  // Keep the app files of the last three deploys: saved pages from before a deploy still point at them.
  e.waitUntil(caches.keys().then((keys) => {
    const statics = keys.filter((k) => k.startsWith("pl-static-") && k !== STATIC);
    const keep = new Set([STATIC, PAGES, ...statics.slice(-2)]);
    return Promise.all(keys.filter((k) => !keep.has(k)).map((k) => caches.delete(k)));
  }).then(() => self.clients.claim()));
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
      // A page never visited: the app shell (404.html) loads the app, which shows its "you're offline" message.
      if (req.mode === "navigate") return (await cache.match(scope + "404.html")) || (await cache.match(scope, { ignoreSearch: true })) || Response.error();
      return Response.error();
    }
  }
}
async function cacheFirst(req) {
  const cache = await caches.open(STATIC);
  // Files in assets/ never change once named, so older deploys' copies are good too. Pictures can change.
  const hit = (await cache.match(req)) || (req.url.includes("/assets/") && (await caches.match(req)));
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
  if (url.pathname.startsWith(scope + "assets/") || /\.(png|svg|ico|webp|woff2?)$/.test(url.pathname)) e.respondWith(cacheFirst(req));
  else e.respondWith(networkFirst(req));
});
