const cacheName = "realityos-" + VERSION;
self.addEventListener("install", (event) =>
  event.waitUntil(caches.open(cacheName).then((c) => c.addAll(ASSETS))),
);
self.addEventListener("activate", (event) =>
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys())
        if (key.startsWith("realityos-") && key !== cacheName)
          await caches.delete(key);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !ASSETS.includes(url.pathname)
  )
    return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(cacheName);
      return (
        (await cache.match(event.request, {
          ignoreSearch: true,
          ignoreVary: true,
        })) || fetch(event.request)
      );
    })(),
  );
});
