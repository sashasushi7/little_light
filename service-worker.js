// service-worker.js = a small helper that saves a copy of the app's files
// on your phone, so the app still opens with no internet.
// If you change a file and your phone keeps showing the old version,
// change "v1" below to "v2" (then "v3", and so on).

const CACHE = "little-light-v2";
const FILES = [
  "./", "./index.html", "./style.css", "./app.js", "./quotes.js",
  "./manifest.json", "./images/icon-192.png", "./images/icon-512.png",
];

// When the app is first installed: save the files.
self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES)));
});

// When an old version is replaced: delete old saved copies.
self.addEventListener("activate", event => {
  event.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
});

// Whenever the app asks for a file: try the internet first,
// and use the saved copy if there's no connection.
self.addEventListener("fetch", event => {
  event.respondWith(
    fetch(event.request)
      .then(response => {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request))
  );
});
