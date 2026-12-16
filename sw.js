/* جمعية السكن - service worker
   بيجيب آخر نسخة من الموقع كل مرة والنت شغال، ولو مفيش نت بيستخدم آخر نسخة محفوظة. */
const CACHE = "jameiya-sw-v2";
const INDEX = new Request("./index.html");

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) {
      if (k !== CACHE) await caches.delete(k);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);

  if (u.origin === location.origin) {
    // ملفات الموقع نفسه: النت الأول، والمحفوظ لو مفيش نت
    const key = r.mode === "navigate" ? INDEX : r;
    e.respondWith(
      fetch(r, { cache: "no-store" })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(key, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(key, { ignoreSearch: true }).then((m) => m || caches.match(INDEX))
        )
    );
  } else if (u.hostname.endsWith("gstatic.com") || u.hostname.endsWith("googleapis.com")) {
    // مكتبات Firebase والخطوط: المحفوظ الأول عشان يشتغل بدون نت، ويتحدث في الخلفية
    e.respondWith(
      caches.open(CACHE).then(async (c) => {
        const m = await c.match(r);
        const net = fetch(r)
          .then((res) => {
            if (res.ok || res.type === "opaque") c.put(r, res.clone());
            return res;
          })
          .catch(() => m);
        return m || net;
      })
    );
  }
});
