// Tải sẵn mảnh dữ liệu địa điểm vào bộ nhớ đệm để tìm quán cả khi mất mạng.
export const POI_CACHE = 'dung-tau-poi-v1'; // trùng với sw.js
const base = new URL('../', import.meta.url).href; let meta = null;
async function info() { if (!meta) { const r = await fetch(base + 'data/places.json'); if (!r.ok) throw new Error('places'); meta = await r.json(); meta.paths = [...Array.from({ length: meta.shards }, (_, i) => `data/poi/s/${i.toString(16).padStart(3, '0')}.bin.gz`), ...meta.cells.map(c => `data/poi/n/${c}.bin.gz`)]; } return meta; }
export const preload = {
  async status() { const m = await info(), c = await caches.open(POI_CACHE), have = new Set((await c.keys()).map(r => new URL(r.url).pathname)); return { total: m.paths.length, have: m.paths.filter(p => have.has(new URL(p, base).pathname)).length, count: m.count, mb: 40 }; },
  async run(tick, job) {
    const m = await info(), c = await caches.open(POI_CACHE), have = new Set((await c.keys()).map(r => new URL(r.url).pathname)), todo = m.paths.filter(p => !have.has(new URL(p, base).pathname)); let done = m.paths.length - todo.length, bad = 0; navigator.storage?.persist?.().catch(() => 0);
    const next = async () => { while (todo.length && !job.stop && bad < 5) { const p = todo.pop(); try { const r = await fetch(`${base}${p}?tai`, { cache: 'reload' }); if (r.status !== 200) throw 0; await c.put(base + p, r); tick(++done, m.paths.length); } catch { bad++; todo.push(p); } } };
    await Promise.all(Array.from({ length: 8 }, next)); if (bad >= 5) throw new Error('network');
  },
};
