/* OPCM 점검일지 서비스워커: 홈 화면 앱 + 오프라인 실행 */
const CACHE = 'opcm-log-v1';          // 앱을 수정해 올릴 때 v2, v3 … 로 올리면 폰의 옛 캐시가 교체됨
const ASSETS = ['./', 'index.html', 'manifest.webmanifest',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;        // 절감 데이터 API 등 외부 요청은 건드리지 않음
  if (r.mode === 'navigate') {                     // 화면: 네트워크 우선(최신판), 느리거나 오프라인이면 저장본
    e.respondWith(
      Promise.race([
        fetch(r),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))
      ]).then(res => {
        if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put('index.html', cp)); }
        return res;
      }).catch(() => caches.match('index.html').then(x => x || caches.match('./')))
    );
    return;
  }
  e.respondWith(caches.match(r).then(h => h || fetch(r).then(res => {
    if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  })));
});
