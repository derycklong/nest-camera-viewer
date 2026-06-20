const CACHE_NAME = "nest-camera-gifs-v2";
const MAX_ENTRIES = 600;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

async function trim(cache) {
  const keys = await cache.keys();
  if (keys.length <= MAX_ENTRIES) return;
  const toDelete = keys.slice(0, keys.length - MAX_ENTRIES);
  await Promise.all(toDelete.map((k) => cache.delete(k)));
}

function normalizeRequest(req) {
  const url = new URL(req.url);
  url.searchParams.delete("v");
  return new Request(url.toString(), {
    method: req.method,
    headers: req.headers,
    mode: req.mode,
    credentials: req.credentials,
    redirect: req.redirect,
  });
}

async function cachePreview(cache, req) {
  const normalized = normalizeRequest(req);
  const cached = await cache.match(normalized);
  if (cached) return cached;

  try {
    const response = await fetch(req);
    if (response.ok && response.status === 200) {
      await cache.put(normalized, response.clone());
      await trim(cache);
    }
    return response;
  } catch (err) {
    if (cached) return cached;
    throw err;
  }
}

self.addEventListener("message", (event) => {
  if (event.data?.type !== "PREVIEW_WARM") return;
  const urls = event.data?.urls ?? [];
  if (!Array.isArray(urls) || urls.length === 0) return;

  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      await Promise.all(
        urls.map(async (url) => {
          try {
            const req = new Request(String(url), { credentials: "same-origin" });
            await cachePreview(cache, req);
          } catch {
            // ignore individual failures
          }
        }),
      );
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith("/api/preview/")) return;

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      try {
        return await cachePreview(cache, req);
      } catch {
        return new Response("Offline", { status: 503 });
      }
    })(),
  );
});
