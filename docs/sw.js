// bacforge — Lightweight offline service worker (cache-first)
const CACHE_NAME = "bacforge-v1";
const CORE_ASSETS = [
  "./",
  "index.html",
  "manifest.json",
  "css/styles.css",
  "icons/icon.svg",
  "js/app.js",
  "js/home.js",
  "js/grade.js",
  "js/math_eval.js",
  "js/math_plot.js",
  "js/math.js",
  "js/physics.js",
  "js/chem.js",
  "js/cards.js",
  "js/quiz.js",
  "js/pomodoro.js",
  "js/planner.js",
  "js/exams.js",
  "js/export.js",
  "data/syllabus_math.json",
  "data/syllabus_pc.json",
  "data/syllabus_other.json",
  "data/formulas_math.json",
  "data/formulas_physics.json",
  "data/formulas_chem.json",
  "data/quiz_2bac_pc.json",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return response;
      }).catch(() => caches.match("index.html"));
    })
  );
});
