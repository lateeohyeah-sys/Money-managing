// facts/fares.json → data/fares.bin.gz: giá IC và vé giấy của MỌI cặp ga trong từng mạng, tính sẵn bằng farecalc.
import fs from 'node:fs';
import { Fares } from './lib/farecalc.mjs';
import { writePack } from './lib/pack.mjs';
const t0 = Date.now();
const F = JSON.parse(fs.readFileSync(new URL('./facts/fares.json', import.meta.url)));
const calc = new Fares(F), nets = [], chunks = []; let total = 0, exc = 0;
for (const [id, d] of Object.entries(F.nets)) {
  const N = calc.nets[id], n = N.n, noAt = new Set(d.noICAt || []),   // ga không quẹt được thẻ: giá "IC" chính là giá vé giấy
     ic = new Uint16Array(n * (n - 1) / 2), tk = new Uint16Array(ic.length); let k = 0;
  for (let b = 1; b < n; b++) for (let a = 0; a < b; a++, k++) {
    let [x, y] = N.fare(a, b); if (noAt.has(a) || noAt.has(b)) x = y; ic[k] = Number.isFinite(x) ? x : 65535; tk[k] = Number.isFinite(y) ? y : 65535;
  }
  // vé giấy gần như luôn suy được từ giá IC → chỉ lưu ngoại lệ
  const cnt = new Map(); for (let i = 0; i < k; i++) { const m = cnt.get(ic[i]) || cnt.set(ic[i], new Map()).get(ic[i]); m.set(tk[i], (m.get(tk[i]) || 0) + 1); }
  const map = {}; for (const [x, m] of cnt) map[x] = [...m].sort((p, q) => q[1] - p[1] || p[0] - q[0])[0][0];
  const ex = []; for (let i = 0; i < k; i++) if (map[ic[i]] !== tk[i]) ex.push(i, tk[i]);
  exc += ex.length / 2; total += k;
  // các cặp "ga đổi ngoài cổng mà vẫn tính liền vé" = cạnh dài 0 km
  const same = (d.edges || []).filter(e => e[2] === 0).map(e => [e[0], e[1]]);
  nets.push({ id, n, nodes: d.nodes, off: 0, rev: d.rev, src: d.src, noIC: d.noIC ? 1 : 0, noAt: d.noICAt || [], missing: d.missing || null, t: map, ex, same });
  chunks.push(ic);
}
const all = new Uint16Array(total); let o = 0; nets.forEach((x, i) => { x.off = o; all.set(chunks[i], o); o += chunks[i].length; });
const stops = Object.entries(F.stops).map(([s, [n, i]]) => [s, Object.keys(F.nets).indexOf(n), i]);
const out = process.env.PIPELINE_DATA || new URL('../data', import.meta.url).pathname; fs.mkdirSync(out, { recursive: true });
const sz = writePack(out + '/fares.bin.gz', { v: 1, nets, stops, discounts: F.discounts }, { ic: all });
console.log('mạng', nets.length, 'cặp', total, 'ngoại lệ vé giấy', exc, 'thô/nén', sz, Date.now() - t0, 'ms');
