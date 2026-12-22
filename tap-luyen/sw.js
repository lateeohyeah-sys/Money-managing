// Service worker của Sổ Tập: lưu ứng dụng vào bộ nhớ đệm để chạy ngoại tuyến.
// KHÔNG lưu hay gửi dữ liệu tập luyện — dữ liệu nằm trong IndexedDB, không đi qua đây.
// Khi phát hành bản mới: đổi CACHE (và APP_VERSION trong js/version.js).
//
// Sổ Tập dùng chung địa chỉ với Ví Yên (thư mục cha), nên:
//  - chỉ xoá bộ nhớ đệm có tiền tố của mình ('so-tap-'), không đụng của Ví Yên;
//  - chỉ đọc từ bộ nhớ đệm của mình (không dùng caches.match chung cho cả trang web).

const CACHE = 'so-tap-v3.0.0';
const PREFIX = 'so-tap-';
const SCOPE = new URL('./', self.location).pathname;
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './css/moves.css',
  './css/trainer.css',
  './js/activity.js',
  './js/app.js',
  './js/backup.js',
  './js/chart.js',
  './js/data.js',
  './js/db.js',
  './js/docs.js',
  './js/editors.js',
  './js/exercises.js',
  './js/exsheet.js',
  './js/fig/body.js',
  './js/fig/figures.js',
  './js/fig/paint.js',
  './js/fig/player.js',
  './js/fig/stage.js',
  './js/fig/vec.js',
  './js/icons.js',
  './js/logsheet.js',
  './js/main.js',
  './js/model.js',
  './js/moves.js',
  './js/numpad.js',
  './js/plan.js',
  './js/program.js',
  './js/progstate.js',
  './js/session.js',
  './js/sound.js',
  './js/store.js',
  './js/testsheet.js',
  './js/theme.js',
  './js/tips.js',
  './js/trainer-core.js',
  './js/trainer.js',
  './js/trainerprefs.js',
  './js/ui.js',
  './js/util.js',
  './js/version.js',
  './js/views/common.js',
  './js/views/journal.js',
  './js/views/moves.js',
  './js/views/schedule.js',
  './js/views/settings.js',
  './js/views/today.js',
  './js/worklog.js',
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
  // Chỉ xử lý tài nguyên của chính Sổ Tập; không bao giờ chạm vào yêu cầu bên ngoài.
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
