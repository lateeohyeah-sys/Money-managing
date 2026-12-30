// Service worker của Đúng Tàu: lưu ứng dụng, giờ tàu, giá vé, sân ga để tìm đường được cả khi mất mạng.
// Phát hành bản mới: đổi CACHE (và APP_VERSION trong js/version.js). Dữ liệu địa điểm (1,4 triệu nơi, chia ~2.600 mảnh)
// nằm riêng trong POI, mảnh nào dùng tới mới lưu; đổi POI (cả ở js/offline.js) khi dựng lại dữ liệu địa điểm.
//
// App dùng chung địa chỉ với Ví Yên (thư mục cha), nên chỉ đọc và chỉ xoá bộ nhớ đệm của mình.

const CACHE = 'dung-tau-v1.3.5';
const POI = 'dung-tau-poi-v1';
const MINE = /^dung-tau-(v|poi-)/;
const SCOPE = new URL('./', self.location).pathname;
const ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/app.css',
  './data/doubt.bin.gz',
  './data/fares.bin.gz',
  './data/lich.json',
  './data/network.bin.gz',
  './data/places.json',
  './data/quality.json',
  './data/shapes.bin.gz',
  './data/timetable.bin.gz',
  './data/towns.bin.gz',
  './data/walk.bin.gz',
  './icons/favicon.svg',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './js/app.js',
  './js/engine/addr.js',
  './js/engine/calendar.js',
  './js/engine/core.js',
  './js/engine/fares.js',
  './js/engine/heap.js',
  './js/engine/network.js',
  './js/engine/pack.js',
  './js/engine/planner.js',
  './js/engine/raptor.js',
  './js/engine/search.js',
  './js/engine/text.js',
  './js/engine/timetable.js',
  './js/engine/trains.js',
  './js/engine/view.js',
  './js/engine/words.js',
  './js/geo.js',
  './js/i18n.js',
  './js/main.js',
  './js/nav.js',
  './js/offline.js',
  './js/rpc.js',
  './js/state.js',
  './js/store.js',
  './js/theme.js',
  './js/trip.js',
  './js/ui/about.js',
  './js/ui/boarding.js',
  './js/ui/detail.js',
  './js/ui/dom.js',
  './js/ui/home.js',
  './js/ui/install.js',
  './js/ui/map.js',
  './js/ui/parts.js',
  './js/ui/picker.js',
  './js/ui/results.js',
  './js/ui/settings.js',
  './js/ui/timetable.js',
  './js/ui/trip.js',
  './js/ui/way.js',
  './js/version.js',
  './js/worker.js',
  './vendor/maplibre-gl/maplibre-gl-csp-worker.js',
  './vendor/maplibre-gl/maplibre-gl-csp.js',
  './vendor/maplibre-gl/maplibre-gl.css',
];

const fromCache = (name, req) => caches.open(name).then((c) => c.match(req, { ignoreSearch: true }));

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => MINE.test(k) && k !== CACHE && k !== POI).map((k) => caches.delete(k))))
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
  // Chỉ xử lý tài nguyên của chính app; không chạm vào yêu cầu ra ngoài hay của app khác.
  if (url.origin !== self.location.origin || !url.pathname.startsWith(SCOPE)) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fromCache(CACHE, './index.html')
        .then((hit) => hit || fetch(req))
        .catch(() => fromCache(CACHE, './')),
    );
    return;
  }
  const poi = url.pathname.slice(SCOPE.length).startsWith('data/poi/');
  if (poi && url.search) return; // js/offline.js đang tải sẵn (địa chỉ có thêm ?tai) và tự cất
  const name = poi ? POI : CACHE;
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
