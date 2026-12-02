/*  PRODUCE AI 3.0 service worker.
 *  - Precaches the app shell and static educational data so the Encyclopedia works offline.
 *  - Same-origin GET only. Cross-origin requests (CDN libraries, Teachable Machine model, the backend API) are never touched,
 *    so live data is never served from this cache and is never presented as current when it is not.
 *  - Retires the older "produce-ai-v2" cache. Only caches whose names start with "produce-ai" are ever deleted
 *    (GitHub Pages shares one origin across a user's project sites). */
const CACHE = "produce-ai-v3.0.1";
const SHELL = [
  "./",
  "./assets/fruits/apple.svg",
  "./assets/fruits/banana.svg",
  "./assets/fruits/grape.svg",
  "./assets/fruits/guava.svg",
  "./assets/fruits/orange.svg",
  "./assets/fruits/pomegranate.svg",
  "./assets/fruits/strawberry.svg",
  "./assets/icons/apple-touch-icon.png",
  "./assets/icons/favicon-16.png",
  "./assets/icons/favicon-32.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable-512.png",
  "./assets/logo/logo-mark.svg",
  "./css/assistant.css",
  "./css/components.css",
  "./css/main.css",
  "./css/responsive.css",
  "./css/scanner.css",
  "./data/fruits.js",
  "./data/nutrition-fallback.js",
  "./index.html",
  "./js/app.js",
  "./js/assessment.js",
  "./js/assistant.js",
  "./js/charts.js",
  "./js/config.js",
  "./js/dashboard.js",
  "./js/gemini-client.js",
  "./js/encyclopedia.js",
  "./js/food-safety.js",
  "./js/history.js",
  "./js/live-data.js",
  "./js/model.js",
  "./js/nutrition.js",
  "./js/predictions.js",
  "./js/results.js",
  "./js/scanner.js",
  "./js/settings.js",
  "./js/utils.js",
  "./manifest.webmanifest"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(SHELL.map(u => c.add(new Request(u, { cache: "reload" })).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith("produce-ai") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, url = new URL(r.url);
  if (r.method !== "GET" || url.origin !== self.location.origin) return;
  if (r.mode === "navigate") {   // network first so updates arrive; cached shell when offline
    e.respondWith(fetch(r).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put("./index.html", copy)); return res; }).catch(() => caches.match("./index.html")));
    return;
  }
  e.respondWith(caches.match(r).then(hit => {   // stale-while-revalidate for static files
    const net = fetch(r).then(res => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(r, copy)); } return res; }).catch(() => hit);
    return hit || net;
  }));
});
