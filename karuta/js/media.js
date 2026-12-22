// Tải sẵn hình và giọng đọc để dùng được khi mất mạng (chỉ khi chạy như trang web, có service worker).
// Để riêng một ngăn, không bị tải lại mỗi khi app có bản mới.
import { TOTAL, WORDY_ART, imgOf } from './cards.js';

export const MEDIA_CACHE = 'karuta-media-v1';
const EXTRA = ['di-xe', 'an-mung', 'truong-phong', 'tien-boi', 'dong-khoa', 'nguoi-moi'];

export const mediaList = () => [
  ...EXTRA.map((f) => `img/${f}.webp`),
  ...Array.from({ length: TOTAL }, (_, i) => imgOf(i + 1)),
  ...WORDY_ART.map((n) => imgOf(n, true)),
  ...Array.from({ length: 15 }, (_, i) => `audio/${String(i + 1).padStart(2, '0')}.mp3`),
];

let state = { done: 0, total: 0, running: false };
export const mediaState = () => state;
let tell = null;
/** Gọi fn mỗi khi tải thêm được một file hoặc ngừng tải. Chỉ một nơi nghe: dòng "Học khi mất mạng" ở màn Tiến độ. */
export const watchMedia = (fn) => (tell = fn);

export async function fetchMedia() {
  if (!('caches' in window) || state.running) return;
  const list = mediaList();
  state = { done: 0, total: list.length, running: true };
  try {
    const cache = await caches.open(MEDIA_CACHE);
    const have = new Set((await cache.keys()).map((r) => new URL(r.url).pathname));
    const left = list.filter((u) => !have.has(new URL(u, location.href).pathname));
    state.done = list.length - left.length;
    // Mỗi lúc ba file, nhẹ mạng để không giành với phần đang xem
    await Promise.all(
      [0, 1, 2].map(async () => {
        while (left.length) {
          const u = left.shift();
          const res = await fetch(u);
          if (!res.ok) throw new Error(`${u}: ${res.status}`);
          await cache.put(new URL(u, location.href).href, res);
          state.done++;
          tell?.();
        }
      }),
    );
  } catch {
    /* mất mạng giữa chừng: lần mở sau tải tiếp phần còn thiếu */
  }
  state.running = false;
  tell?.();
}
