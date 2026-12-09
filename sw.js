/* RUN TO PRAY — offline cache. Bump CACHE when the build changes. */
var CACHE = 'rtp-v7';
var CORE = [
  './', './index.html', './style.css',
  './js/config.js', './js/levels.js', './js/characters.js', './js/player.js',
  './js/world.js', './js/rewards.js', './js/audio.js', './js/ui.js', './js/main.js',
  './art/start.jpg', './art/level1.jpg', './art/level2.jpg', './art/level3.jpg',
  './art/level4.jpg', './art/level5.jpg', './art/level6.jpg',
  './art/yusuf.jpg', './art/maryam.jpg', './snd/istighfar.mp3',
  './manifest.webmanifest', './icons/icon-192.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone();
      caches.open(CACHE).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    if (hit) return hit;
    return fetch(req).then(function (res) {
      if (res && res.status === 200) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    });
  }));
});
