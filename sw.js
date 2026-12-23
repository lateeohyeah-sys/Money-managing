// Service worker: lưu ứng dụng vào bộ nhớ đệm để chạy ngoại tuyến.
// KHÔNG lưu hay gửi dữ liệu tài chính — dữ liệu nằm trong IndexedDB, không đi qua đây.
// Khi phát hành bản mới: đổi CACHE (và APP_VERSION trong js/version.js).

const CACHE = 'vi-yen-v1.2.3';
// Thư mục của các app con dùng chung địa chỉ: Ví Yên không được trả lời thay cho chúng.
const SUB_APPS = ['./tap-luyen/', './co-hoac-tu/', './karuta/', './dung-tau/'];
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './js/app.js',
  './js/backup.js',
  './js/charts.js',
  './js/db.js',
  './js/expr.js',
  './js/finance.js',
  './js/icons.js',
  './js/keypad.js',
  './js/manage.js',
  './js/statement.js',
  './js/store.js',
  './js/txsheet.js',
  './js/ui.js',
  './js/util.js',
  './js/version.js',
  './js/views/common.js',
  './js/views/overview.js',
  './js/views/settings.js',
  './js/views/stats.js',
  './js/views/transactions.js',
  './icons/favicon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('vi-yen-') && k !== CACHE).map((k) => caches.delete(k))))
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
  // Chỉ xử lý tài nguyên của chính ứng dụng; không bao giờ chạm vào yêu cầu bên ngoài.
  if (url.origin !== self.location.origin) return;
  // Các app con nằm trong thư mục riêng (Sổ Tập ở tap-luyen/, Cổ Hoặc Tử ở co-hoac-tu/) tự lo phần ngoại tuyến của mình.
  const inSubApp = SUB_APPS.some((dir) => {
    const p = new URL(dir, self.location).pathname;
    return url.pathname.startsWith(p) || url.pathname === p.slice(0, -1);
  });
  if (inSubApp) return;

  if (req.mode === 'navigate') {
    // Trang chính: ưu tiên bộ nhớ đệm để mở tức thì kể cả khi ngoại tuyến
    event.respondWith(
      caches.match('./index.html').then((hit) => hit || fetch(req)).catch(() => caches.match('./')),
    );
    return;
  }
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(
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
