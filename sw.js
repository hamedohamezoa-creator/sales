/* خدمة العمل بدون إنترنت — نسخة 17 */
var CACHE = 'sales-app-v17';
var ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
];
/* ملفات قارئ الصور — تتخزن عشان تقرأ الصور أوفلاين بعد أول استخدام */
var LIBS = [
  'tesseract/tesseract.min.js',
  'tesseract/worker.min.js',
  'tesseract/tesseract-core-simd-lstm.wasm.js',
  'tesseract/tesseract-core-simd-lstm.wasm',
  'tesseract/tesseract-core-lstm.wasm.js',
  'tesseract/tesseract-core-lstm.wasm',
  'tesseract/lang/eng.traineddata.gz'
];

function warm(c) {
  return Promise.all(LIBS.map(function (u) {
    return c.match(u).then(function (hit) {
      if (hit) return;
      return fetch(u).then(function (res) {
        if (res && res.ok) return c.put(u, res.clone());
      }).catch(function () {});
    });
  })).catch(function () {});
}

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(ASSETS).catch(function () {
        return Promise.all(ASSETS.map(function (u) {
          return fetch(u).then(function (res) {
            if (res && res.ok) return c.put(u, res.clone());
          }).catch(function () {});
        }));
      });
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
        return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    }).then(function () {
      /* تحميل ملفات القارئ في الخلفية بعد التثبيت */
      return caches.open(CACHE).then(warm);
    }).catch(function () {})
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;

  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); }).catch(function () {});
        return res;
      }).catch(function () {
        return caches.match('./index.html', { ignoreSearch: true }).then(function (hit) {
          return hit || caches.match('./', { ignoreSearch: true });
        });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        return res;
      });
    })
  );
});
