const CACHE_NAME = "emsi-treasure-hunt-v2";

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  // Always bypass cache for API requests
  if (event.request.url.includes("/api/")) {
    return;
  }
});
