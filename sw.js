// 오프라인에서도 열리도록 앱 파일을 폰에 저장해 둔다. 앱을 고치면 VERSION 숫자를 올린다.
var VERSION = "v14";
var FILES = ["./", "index.html", "app.css", "app.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "v/", "v/index.html", "v/manifest.webmanifest"];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// 인터넷이 되면 최신 파일을 받아 저장하고, 안 되면 저장해 둔 파일을 쓴다. 글씨체 파일도 같이 저장된다.
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  // 공유 보관함과 주고받는 내용은 여기서 저장하지 않는다(앱이 직접 관리).
  if (/\.(firebaseio\.com|firebasedatabase\.app)$/.test(new URL(e.request.url).hostname)) return;
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(function (res) {
    var copy = res.clone();
    caches.open(VERSION).then(function (c) { c.put(e.request, copy); });
    return res;
  }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); }));
});
