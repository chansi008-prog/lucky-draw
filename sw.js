// 인터넷이 끊겨도 돌아가도록 모든 파일을 미리 저장. 고칠 때마다 VERSION과 ?v= 를 함께 올림
const VERSION = 'ld-v4';
const MUSIC = 'ld-music';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png', 'style.css?v=4',
  'js/app.js?v=4', 'js/stage.js?v=4', 'js/sound.js?v=4', 'js/fx.js?v=4', 'js/stars.js?v=4', 'js/music.js?v=4',
  'js/wheel.js?v=4', 'js/fish.js?v=4', 'js/claw.js?v=4', 'js/lotto.js?v=4', 'js/slot.js?v=4', 'js/gift.js?v=4', 'vendor/three.module.js', 'vendor/addons/RoomEnvironment.js'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => Promise.all(FILES.map((f) => fetch(new Request(f, { cache: 'reload' })).then((r) => { if (!r.ok) throw new Error(f); return c.put(f, r); })))));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== MUSIC).map((k) => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', (e) => {
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' })).then((r) => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then((c) => c.put('index.html', cp)); } return r; }).catch(() => caches.match('index.html')));
    return;
  }
  if (/\/music\/[^/]+\.(mp3|m4a)$/.test(new URL(e.request.url).pathname)) {   // 음악: 처음 틀 때 한 번 받아 저장
    e.respondWith(caches.open(MUSIC).then((c) => c.match(e.request.url).then((r) => r || fetch(e.request).then((res) => { if (res.status === 200 && !e.request.headers.has('range')) c.put(e.request.url, res.clone()); return res; }))));
    return;
  }
  e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
});
