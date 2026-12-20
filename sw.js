// 소리블룸 service worker
// 화면·코드(html/js/css/json)는 '인터넷 먼저' → 배포하면 다음 열 때 바로 새 버전. 인터넷이 없을 때만 저장본.
// 그림·소리는 '저장본 먼저'(파일이 바뀌면 이름이나 ?v= 가 바뀐다).
const VERSION = 'soribloom-v14';
const V = '?v=14';
const SHELL = ['index.html', 'manifest.webmanifest', 'favicon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'css/style.css' + V, 'js/config.js' + V, 'js/words.js' + V, 'js/store.js' + V, 'js/app.js' + V];
self.addEventListener('install', e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).catch(() => {}).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;          // Supabase 등 외부 요청은 그대로
  if (u.pathname.includes('/private/')) return;                                      // 비공개 폴더는 캐시하지 않음
  const asset = /\/(audio|img)\//.test(u.pathname);
  if (asset) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); }
      return res;
    })));
    return;
  }
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(e.request, cp)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' })));
});
