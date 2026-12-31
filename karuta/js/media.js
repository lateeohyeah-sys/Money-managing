// Tải sẵn hình và giọng đọc để dùng được khi mất mạng (chỉ khi chạy như trang web, có service worker).
// Để riêng một ngăn, không bị tải lại mỗi khi app có bản mới. File tiếng mang mã nội dung trong tên (01-3f9a2c….mp3):
// tầng nào đọc lại thì tên đổi, máy chỉ tải tầng đó và bỏ file cũ, không bao giờ lấy mục lục mới cắt file cũ.
import { packUrl } from './audio.js';
import { TOTAL, WORDY_ART, imgOf } from './cards.js';
import { PACKS } from './data/am-thanh.js';

export const MEDIA_CACHE = 'karuta-media-v1';
const EXTRA = ['di-xe', 'an-mung', 'truong-phong', 'tien-boi', 'dong-khoa', 'nguoi-moi'];

export const mediaList = () => [
  ...EXTRA.map((f) => `img/${f}.webp`),
  ...Array.from({ length: TOTAL }, (_, i) => imgOf(i + 1)),
  ...WORDY_ART.map((n) => imgOf(n, true)),
  ...PACKS.map((_, i) => packUrl(i + 1)),
];

let state = { done: 0, total: 0, running: false };
export const mediaState = () => state;
let tell = null;
/** Gọi fn mỗi khi tải thêm được một file hoặc ngừng tải. Chỉ một nơi nghe: dòng "Học khi mất mạng" ở màn Tiến độ. */
export const watchMedia = (fn) => (tell = fn);

let halt = null;
/** Ngưng tải. Service worker cũ còn bận tải thì bản mới phải chờ, nên bấm Cập nhật là ngưng; mở lại sẽ tải tiếp phần còn thiếu. */
export const pauseMedia = () => halt?.abort();

export async function fetchMedia() {
  if (!('caches' in window) || state.running) return;
  const list = mediaList();
  state = { done: 0, total: list.length, running: true };
  halt = new AbortController();
  const { signal } = halt;
  try {
    const cache = await caches.open(MEDIA_CACHE);
    const path = (u) => new URL(u, location.href).pathname;
    const want = new Set(list.map(path));
    const have = new Set();
    for (const r of await cache.keys()) want.has(path(r.url)) ? have.add(path(r.url)) : await cache.delete(r); // file của bản cũ
    const left = list.filter((u) => !have.has(path(u)));
    state.done = list.length - left.length;
    // Mỗi lúc ba file, nhẹ mạng để không giành với phần đang xem
    await Promise.all(
      [0, 1, 2].map(async () => {
        while (left.length && !signal.aborted) {
          const u = left.shift();
          const res = await fetch(u, { cache: 'reload', signal }); // sw.js không xen vào, chỉ một nơi cất nên không bị hai bản
          if (!res.ok) throw new Error(`${u}: ${res.status}`);
          await cache.put(new URL(u, location.href).href, res);
          state.done++;
          tell?.();
        }
      }),
    );
  } catch {
    /* mất mạng hoặc ngưng giữa chừng: lần mở sau tải tiếp phần còn thiếu */
  }
  state.running = false;
  tell?.();
}
