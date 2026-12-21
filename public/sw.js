/*
 * Inkwell service worker.
 * - Public pages work offline once visited (every tool runs in the browser).
 * - Android "Share to Inkwell": receives the shared file and hands it to /open.
 * Private and token-based routes are never cached.
 */

const VERSION = "v1";
const PAGE_CACHE = `pages-${VERSION}`;
const ASSET_CACHE = `assets-${VERSION}`;
// Holds a shared file only until the /open page reads it, then it is deleted.
const SHARE_CACHE = "share-handoff";
const SHARE_KEY = "/__shared-file";
const SHARE_PATH = "/open";
const PRIVATE_PATHS = [/^\/api\//, /^\/dashboard/, /^\/sign\//, /^\/admin/];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(PAGE_CACHE)
      .then((cache) => cache.add("/"))
      .catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  const keep = new Set([PAGE_CACHE, ASSET_CACHE, SHARE_CACHE]);
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => !keep.has(key)).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

async function receiveShare(request) {
  try {
    const form = await request.formData();
    const file = form.get("file");
    if (file && typeof file === "object" && "name" in file) {
      const cache = await caches.open(SHARE_CACHE);
      await cache.put(
        SHARE_KEY,
        new Response(file, {
          headers: {
            "content-type": file.type || "application/octet-stream",
            "x-file-name": encodeURIComponent(file.name || "shared-file"),
          },
        }),
      );
    }
  } catch {
    // Fall through to the page, which explains that nothing was received.
  }
  return Response.redirect(`${SHARE_PATH}?shared=1`, 303);
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) {
    const cache = await caches.open(ASSET_CACHE);
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstPage(request) {
  try {
    const response = await fetch(request);
    if (response.ok && response.type === "basic") {
      const cache = await caches.open(PAGE_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = (await caches.match(request)) || (await caches.match("/"));
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.method === "POST" && url.pathname === SHARE_PATH) {
    event.respondWith(receiveShare(request));
    return;
  }
  if (request.method !== "GET") return;
  if (PRIVATE_PATHS.some((pattern) => pattern.test(url.pathname))) return;

  // Hashed build files and versioned on-device models never change in place.
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/mediapipe/") || url.pathname.startsWith("/models/")) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith(networkFirstPage(request));
  }
});
