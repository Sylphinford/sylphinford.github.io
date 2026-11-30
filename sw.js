/* Sumline 计算本 —— 离线壳
   只接管本页自己的资源，不碰站点里其他工具页（避免把 common.css 之类缓存旧）。
   改完 sumline.html 记得把 VERSION 加一，否则离线时还会读到旧壳。 */
const VERSION = 'v32';
const CACHE = 'sumline-' + VERSION;

const APP = './sumline.html';
const SHELL = [
  APP,
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

const APP_PATH = new URL(APP, self.location).pathname;
const SHELL_PATHS = SHELL.map(function (p) { return new URL(p, self.location).pathname; });

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE)
      .then(function (c) { return c.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* 只接管计算本这一页的导航：在线拿新版，断网回缓存 */
  if (req.mode === 'navigate') {
    if (url.pathname !== APP_PATH) return;
    e.respondWith(
      fetch(req).catch(function () { return caches.match(APP); })
    );
    return;
  }

  /* 壳资源：缓存优先；不在清单里的资源直接放行 */
  if (SHELL_PATHS.indexOf(url.pathname) === -1) return;
  e.respondWith(
    caches.match(req).then(function (hit) {
      return hit || fetch(req);
    })
  );
});
