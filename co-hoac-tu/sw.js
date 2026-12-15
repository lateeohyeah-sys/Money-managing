// Service worker của Cổ Hoặc Tử: lưu ứng dụng vào bộ nhớ đệm để chạy ngoại tuyến.
// KHÔNG lưu hay gửi ảnh người dùng — ảnh nằm trong IndexedDB, không đi qua đây.
// Khi phát hành bản mới: đổi CACHE (và APP_VERSION trong js/version.js).
//
// Cổ Hoặc Tử dùng chung địa chỉ với Ví Yên (thư mục cha), nên:
//  - chỉ xoá bộ nhớ đệm có tiền tố của mình ('co-hoac-tu-'), không đụng của Ví Yên hay Sổ Tập;
//  - chỉ đọc từ bộ nhớ đệm của mình (không dùng caches.match chung cho cả trang web).

const CACHE = 'co-hoac-tu-v1.3.0';
const PREFIX = 'co-hoac-tu-';
const SCOPE = new URL('./', self.location).pathname;
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './fonts/oswald.woff2',
  './fonts/serif-tc.woff2',
  './js/app.js',
  './js/data/doc-xa.js',
  './js/data/doc-xa-2.js',
  './js/data/dong-anh.js',
  './js/data/dong-anh-2.js',
  './js/data/hong-hung-1.js',
  './js/data/hong-hung-2.js',
  './js/data/hong-hung-3.js',
  './js/data/index.js',
  './js/data/ja-doc-xa.js',
  './js/data/ja-doc-xa-2.js',
  './js/data/ja-dong-anh.js',
  './js/data/ja-dong-anh-2.js',
  './js/data/ja-hong-hung-1.js',
  './js/data/ja-hong-hung-2.js',
  './js/data/ja-hong-hung-3.js',
  './js/data/ja-khac.js',
  './js/data/ja-khac-2.js',
  './js/data/ja-phan-bo.js',
  './js/data/khac.js',
  './js/data/phan-bo.js',
  './js/data/the-gioi.js',
  './js/images.js',
  './js/main.js',
  './js/version.js',
  './icons/favicon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

const fromCache = (req) => caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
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
  // Chỉ xử lý tài nguyên của chính Cổ Hoặc Tử; không bao giờ chạm vào yêu cầu bên ngoài.
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;

  if (req.mode === 'navigate') {
    // Trang chính: ưu tiên bộ nhớ đệm để mở tức thì kể cả khi ngoại tuyến
    event.respondWith(
      fromCache('./index.html')
        .then((hit) => hit || fetch(req))
        .catch(() => fromCache('./')),
    );
    return;
  }
  event.respondWith(
    fromCache(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
