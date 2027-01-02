/* ملفات الريسيفر فقط: الصفحات والبيانات من الشبكة أولًا، والملفات المرقمة من الذاكرة. البث لا يمر من هنا */
var N = 'rx-bd0c0786';
self.addEventListener('install', function (e) { e.waitUntil(caches.open(N).then(function (c) { return c.addAll(['./', 'app.css?v=bd0c0786', 'app.js?v=bd0c0786', 'hls.min.js?v=1.7.5', 'data/channels.json?v=bd0c0786']); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) { var p = self.registration.scope; e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (n) { return n.indexOf('rx-') === 0 && n !== N && !/tv-beta/.test(p); }).map(function (n) { return caches.delete(n); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.indexOf(new URL(self.registration.scope).pathname) || /\.m3u8?$|version\.json|\/v1\//.test(u.pathname)) return;
  var keep = function (x) { if (x.ok) { var c = x.clone(); caches.open(N).then(function (k) { k.put(r.mode === 'navigate' ? u.pathname : r, c); }); } return x; };
  if (u.search.indexOf('?v=') === 0 || /\.(woff2|webp|png)$/.test(u.pathname)) e.respondWith(caches.match(r).then(function (m) { return m || fetch(r).then(keep); }));
  else e.respondWith(fetch(r).then(keep).catch(function () { return caches.match(r.mode === 'navigate' ? u.pathname : r).then(function (m) { return m || caches.match('./'); }); }));
});
