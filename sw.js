/* Simply Fitness service worker: network first, cached copy when offline. */
const VERSION = "14"; // must match ?v= in index.html
const CACHE = "simply-fitness-v" + VERSION;
const FILES = ["./", "index.html", "css/style.css?v=" + VERSION, "js/app.js?v=" + VERSION,
  "data/workouts.js?v=" + VERSION, "data/library-v0.3.js?v=" + VERSION, "data/library-v0.4.js?v=" + VERSION, "data/library-gym-v0.1.js?v=" + VERSION, "data/library-gym-v0.2.js?v=" + VERSION, "data/library-v0.5.js?v=" + VERSION, "data/workouts-b-v0.1.js?v=" + VERSION, "data/first-weeks-v1.js?v=" + VERSION, "data/helpers-v1.js?v=" + VERSION, "data/chat-v1.3.js?v=" + VERSION, "data/chat-v1.4.js?v=" + VERSION, "data/chat-v1.5.js?v=" + VERSION, "data/reduce-guards-v1.js?v=" + VERSION, "data/warm-cool-v1.js?v=" + VERSION, "data/strength-bw-v1.js?v=" + VERSION, "data/strength-gym-v1.js?v=" + VERSION,
  "data/plan-v0.2.js?v=" + VERSION, "data/workouts-gym-v0.1.js?v=" + VERSION, "data/goals-v1.js?v=" + VERSION, "data/goals-v1.1.js?v=" + VERSION, "data/easier-week-v1.js?v=" + VERSION, "data/demos-v0.1.js?v=" + VERSION, "data/privacy-v1.js?v=" + VERSION, "data/chat.js?v=" + VERSION, "data/chat-v1.1.js?v=" + VERSION, "data/chat-v1.2.js?v=" + VERSION,
  "js/howto.js?v=" + VERSION, "js/setup.js?v=" + VERSION, "js/custom.js?v=" + VERSION, "js/extras.js?v=" + VERSION,
  "manifest.webmanifest", "icons/icon.svg", "icons/icon-192.png", "icons/icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.status === 200) { // skip errors and partial video responses
      const copy = res.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
    }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});
