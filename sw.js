// Based on web/sw.js from tinyasr (https://github.com/dkaraush/tinyasr), Apache License 2.0.
// Changed here: only this site's own files get the cross-origin isolation headers,
// so files loaded from GitHub and Hugging Face pass through untouched.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", ev => ev.waitUntil(self.clients.claim()));
self.addEventListener("fetch", ev => {
  const r = ev.request;
  if (new URL(r.url).origin !== self.location.origin) return;
  ev.respondWith(fetch(r).then(res => {
    if (res.status === 0) return res;
    const h = new Headers(res.headers);
    h.set("Cross-Origin-Opener-Policy", "same-origin");
    h.set("Cross-Origin-Embedder-Policy", "require-corp");
    return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
  }));
});
