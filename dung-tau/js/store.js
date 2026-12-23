// Dữ liệu riêng của người dùng: chỉ nằm trên máy (localStorage), không gửi đi đâu.
const KEY = 'dung-tau.v1', Y = 'TokyoMetro.Yurakucho.';
const BASE = {
  lang: 'vi', theme: 'auto', prefY: false, speedKmh: 4.5, buffer: 1, safety: 5, maxWalk: 1000, longWalk: 600, paid: false, kind: 0, vot: 25, yMaxMin: 15, yMaxYen: 200,
  // vé tháng: Narimasu ⇄ Iidabashi (đi tuyến Yūrakuchō của Tokyo Metro). Sửa được trong Cài đặt.
  pass: { on: true, seen: false, segs: [{ a: Y + 'ChikatetsuNarimasu', b: Y + 'Iidabashi' }] },
  net: { gsi: true, map: true, walk: true },
  fav: [], hist: [], places: [], saved: [], flip: null,
};
const clone = x => JSON.parse(JSON.stringify(x));
export const S = clone(BASE);
const subs = new Set();
export const onChange = f => { subs.add(f); return () => subs.delete(f); };

export function loadStore() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d || typeof d !== 'object') return;
    for (const k of Object.keys(BASE)) if (d[k] !== undefined && typeof d[k] === typeof BASE[k] || (k === 'flip' && k in d)) S[k] = BASE[k] && typeof BASE[k] === 'object' && !Array.isArray(BASE[k]) ? { ...clone(BASE[k]), ...d[k] } : d[k];
    if (d.longWalk === undefined && d.maxLink < 800) S.longWalk = 400; // bản cũ: đã chọn không muốn đi bộ xa giữa hai ga
    if (!Array.isArray(S.pass.segs) || !S.pass.segs.length) S.pass.segs = clone(BASE.pass.segs);
    for (const k of ['fav', 'hist', 'places', 'saved']) if (!Array.isArray(S[k])) S[k] = [];
  } catch { /* máy chặn lưu trữ hoặc dữ liệu hỏng: chạy với mặc định */ }
}
export function set(patch) { Object.assign(S, patch); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* hết chỗ hoặc bị chặn: vẫn dùng được trong lần mở này */ } for (const f of subs) f(patch); }

export const samePlace = (a, b) => !!a && !!b && (a.id || b.id ? a.id === b.id : Math.abs(a.lat - b.lat) < 2e-4 && Math.abs(a.lon - b.lon) < 2e-4 && a.name === b.name);
// bản gọn để lưu và đưa vào địa chỉ trang
export const slim = p => (p.id ? { id: p.id, ja: p.ja, en: p.en } : { name: p.name, lat: +(+p.lat).toFixed(5), lon: +(+p.lon).toFixed(5), ...(p.city ? { city: p.city } : {}), ...(p.here ? { here: 1 } : {}) });
export const isFav = p => S.fav.some(x => samePlace(x, p));
export const toggleFav = p => set({ fav: isFav(p) ? S.fav.filter(x => !samePlace(x, p)) : [...S.fav, slim(p)].slice(-30) });
export const recentPlace = p => { if (!p.here) set({ places: [slim(p), ...S.places.filter(x => !samePlace(x, p))].slice(0, 12) }); };
export const remember = q => set({ hist: [{ from: slim(q.from), to: slim(q.to) }, ...S.hist.filter(x => !(samePlace(x.from, q.from) && samePlace(x.to, q.to)))].slice(0, 12) });
export const wipe = () => set({ fav: [], hist: [], places: [], saved: [] });

// tuỳ chọn gửi cho bộ tìm đường
export function planOpts(passStops) { const { prefY, speedKmh, buffer, safety, maxWalk, longWalk, paid, kind, vot, yMaxMin, yMaxYen } = S; return { prefY, speedKmh, buffer, safety, maxWalk, longWalk, paid, kind, vot, yMaxMin, yMaxYen, pass: S.pass.on && passStops?.length ? { stops: passStops } : null }; }
