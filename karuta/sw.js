// Service worker của Karuta công sở: lưu ứng dụng vào bộ nhớ đệm để học được trên tàu, không cần mạng.
// Khi phát hành bản mới: đổi CACHE (và APP_VERSION trong js/version.js). Hình và giọng đọc nằm riêng trong
// MEDIA nên không phải tải lại. File tiếng đọc lại thì tự đổi tên, máy tự tải (js/media.js); chỉ đổi MEDIA (cả ở đó)
// khi sửa một hình mà giữ nguyên tên.
//
// App dùng chung địa chỉ với Ví Yên (thư mục cha), nên:
//  - chỉ xoá bộ nhớ đệm của mình ('karuta-v…', 'karuta-media-…'), không đụng của Ví Yên, Sổ Tập hay Cổ Hoặc Tử;
//  - chỉ đọc từ bộ nhớ đệm của mình (không dùng caches.match chung cho cả trang web).

const CACHE = 'karuta-v1.6.1';
const MEDIA = 'karuta-media-v1';
const MINE = /^karuta-(v|media-)/;
const SCOPE = new URL('./', self.location).pathname;
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './fonts/but-long.woff2',
  './fonts/ja-500.woff2',
  './fonts/ja-700.woff2',
  './fonts/la-400.woff2',
  './fonts/la-600.woff2',
  './fonts/la-800.woff2',
  './fonts/vi-400.woff2',
  './fonts/vi-600.woff2',
  './fonts/vi-800.woff2',
  './js/app.js',
  './js/audio.js',
  './js/backup.js',
  './js/cards.js',
  './js/data/am-doc.js',
  './js/data/am-thanh.js',
  './js/data/bo.js',
  './js/data/cao-do.js',
  './js/data/chu-han.js',
  './js/data/de-hon.js',
  './js/data/han-viet.js',
  './js/data/khoa-hoc.js',
  './js/data/lo-trinh.js',
  './js/data/mau.js',
  './js/data/nhin-hinh.js',
  './js/data/phan-biet.js',
  './js/data/the.js',
  './js/data/thoai-bo.js',
  './js/data/thoai.js',
  './js/days.js',
  './js/face.js',
  './js/fsrs.js',
  './js/han.js',
  './js/main.js',
  './js/marks.js',
  './js/media.js',
  './js/platform.js',
  './js/rank.js',
  './js/scene.js',
  './js/search.js',
  './js/session.js',
  './js/sim.js',
  './js/state.js',
  './js/store.js',
  './js/text.js',
  './js/ui.js',
  './js/version.js',
  './js/views/card.js',
  './js/views/cards.js',
  './js/views/han.js',
  './js/views/home.js',
  './js/views/install.js',
  './js/views/karuta.js',
  './js/views/learn.js',
  './js/views/listen.js',
  './js/views/play.js',
  './js/views/progress.js',
  './js/views/quiz.js',
  './js/views/report.js',
  './icons/favicon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

const fromCache = (name, req) => caches.open(name).then((c) => c.match(req, { ignoreSearch: true }));

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => MINE.test(k) && k !== CACHE && k !== MEDIA).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Chỉ xử lý tài nguyên của chính app; không bao giờ chạm vào yêu cầu bên ngoài.
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;

  if (req.mode === 'navigate') {
    // Trang chính: ưu tiên bộ nhớ đệm để mở tức thì kể cả khi ngoại tuyến
    event.respondWith(
      fromCache(CACHE, './index.html')
        .then((hit) => hit || fetch(req))
        .catch(() => fromCache(CACHE, './')),
    );
    return;
  }
  const media = /^(img|audio)\//.test(url.pathname.slice(SCOPE.length));
  if (media && req.cache === 'reload') return; // js/media.js đang tải sẵn và tự cất
  const name = media ? MEDIA : CACHE;
  event.respondWith(
    fromCache(name, req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.status === 200 && res.type === 'basic') {
            const copy = res.clone();
            event.waitUntil(caches.open(name).then((c) => c.put(req, copy)));
          }
          return res;
        }),
    ),
  );
});
