// Keeps the app available offline. Speech engine files are cached by the page itself.
const SHELL = "voicenotes-shell-v3";
const FILES = ["./", "manifest.webmanifest", "icon.svg", "engine/icon-192.png", "engine/icon-512.png"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: "reload" })).catch(() => {})))));
});
self.addEventListener("activate", e => e.waitUntil(caches.delete("voicenotes-shell-v1").then(() => caches.delete("voicenotes-shell-v2")).then(() => self.clients.claim())));

self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin) return;
  if (/\.(wasm|gz)$/.test(u.pathname)) return;
  const key = r.mode === "navigate" ? new URL("./", self.registration.scope).href : u.origin + u.pathname;
  e.respondWith((async () => {
    const c = await caches.open(SHELL);
    const net = fetch(r).then(res => { if (res.ok) c.put(key, res.clone()); return res; });
    const hit = await c.match(key);
    if (!hit) return net;
    net.catch(() => {});
    const slow = new Promise(ok => setTimeout(() => ok(hit), 3000));
    return Promise.race([net.then(res => res.ok ? res : hit, () => hit), slow]);
  })());
});
