// Bảng đi bộ thật quanh từng ga → data/walk.bin.gz. Cần: data/network.bin.gz, WORK/walk/ (build_walk_graph.py), facts/station_sides.json.
// Từ mỗi ga dò đường ngắn nhất trên mạng đường bộ, rồi mỗi ô vuông ghi trung vị của (đường thật / đường chim bay) ở các điểm trên đường trong ô.
// node build_walk.mjs            chia 4 phần chạy cùng lúc rồi ghép
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { writePack } from './lib/pack.mjs'; import { readPack } from '../js/engine/pack.js'; import { Network, WALK, local, meters } from '../js/engine/network.js'; import { Heap } from '../js/engine/heap.js';
const HERE = path.dirname(fileURLToPath(import.meta.url)), DATA = process.env.PIPELINE_DATA || path.join(HERE, '../data'), WORK = process.env.PIPELINE_WORK || path.join(process.env.PIPELINE_HOME || path.join(HERE, '.work'), 'build');
const KY = 110950, KX = Math.cos(35.7 * Math.PI / 180) * 111320, CELL = 250, W = 2 * WALK.half + 1, REACH = 9000;   // REACH: dò xa nhất chừng này mét
const DOOR = { exit: 40, one: 60, two: 160, air: 350 };   // quanh cửa ra / giữa ga một phía / ga ra được hai phía / nhà ga sân bay: trong chừng này mét coi như bước ra là tới đường
const AIR = /^(羽田空港第|成田空港$|空港第2ビル$)/;
export async function network() { const net = new Network(await readPack(fs.readFileSync(path.join(DATA, 'network.bin.gz')))); const both = new Set(JSON.parse(fs.readFileSync(path.join(HERE, 'facts/station_sides.json')))); return { net, two: net.staStops.map(L => L.some(x => both.has(net.stopId(x)))) }; }
/** Mạng đường bộ: tìm điểm gần nhất, dò đường ngắn nhất có giới hạn. buf: các mảng dùng chung giữa các luồng. */
export class Ways {
  static read() { const f = (n, T) => { const b = fs.readFileSync(path.join(WORK, 'walk', n + '.bin')), s = new SharedArrayBuffer(b.length); new Uint8Array(s).set(b); return new T(s); }; return { lat: f('lat', Float64Array), lon: f('lon', Float64Array), off: f('off', Uint32Array), to: f('to', Uint32Array), len: f('len', Float32Array) }; }
  constructor(b) {
    Object.assign(this, b); const { lat, off, to } = this, N = this.N = lat.length; if (!b.size) { // cụm đường nối được với nhau; mẩu rời (trong sân, trên mái) thì bỏ
      const comp = new Int32Array(new SharedArrayBuffer(N * 4)).fill(-1), st = new Int32Array(N), n = []; for (let i = 0; i < N; i++) if (comp[i] < 0) { let k = 1, c = 0; st[0] = i; comp[i] = n.length; while (k) { const u = st[--k]; c++; for (let e = off[u]; e < off[u + 1]; e++) if (comp[to[e]] < 0) { comp[to[e]] = n.length; st[k++] = to[e]; } } n.push(c); }
      this.comp = comp; this.size = Int32Array.from(n);
    }
    this.row = new Map(); for (let i = 0, c = null; i <= N; i++) { const r = i < N ? Math.floor(lat[i] * KY / CELL) : null; if (r !== c) { if (c !== null) this.row.get(c)[1] = i; if (r !== null) this.row.set(r, [i, N]); c = r; } if (i === N) break; }
    this.dist = new Float32Array(N).fill(Infinity); this.hit = [];
  }
  share() { const { lat, lon, off, to, len, comp, size } = this; return { lat, lon, off, to, len, comp, size }; }
  // các nút trong hình vuông cạnh 2r quanh một điểm
  *around(la, lo, r) { const { lon, row } = this, a = Math.floor((lo * KX - r) / CELL), z = Math.floor((lo * KX + r) / CELL); for (let y = Math.floor((la * KY - r) / CELL); y <= Math.floor((la * KY + r) / CELL); y++) { const R = row.get(y); if (!R) continue; let i = R[0], b = R[1]; while (i < b) { const m = (i + b) >> 1; if (Math.floor(lon[m] * KX / CELL) < a) i = m + 1; else b = m; } for (; i < R[1] && Math.floor(lon[i] * KX / CELL) <= z; i++) if (this.size[this.comp[i]] > 3000) yield i; } }
  // các nút trong vòng r mét, gần trước; không có thì nút gần nhất trong 300 m
  snap(la, lo, r) { const L = []; for (const i of this.around(la, lo, 300)) { const d = meters(la, lo, this.lat[i], this.lon[i]); if (d <= 300) L.push([i, d]); } L.sort((x, y) => x[1] - y[1]); return L.filter((x, k) => !k || x[1] <= r); }
  run(src, max) {
    const { off, to, len, dist } = this; for (const x of this.hit) dist[x] = Infinity; this.hit = []; const H = new Heap(), put = (v, x) => { const d = Math.fround(x); if (d < dist[v] && d <= max) { if (dist[v] === Infinity) this.hit.push(v); dist[v] = d; H.push(d, v); } }; for (const [v, d] of src) put(v, d);
    while (H.size) { const u = H.pop(), d = H.lastKey; if (d > dist[u]) continue; for (let e = off[u]; e < off[u + 1]; e++) put(to[e], d + len[e]); } return dist;
  }
}
/** Bước ra khỏi ga là đứng ở những nút nào, đã đi bao nhiêu mét. */
export function doors(net, ways, two, s) {
  const E = net.exits[s]; if (E.length > 2) return E.flatMap(e => ways.snap(e.lat, e.lon, DOOR.exit));
  const r = AIR.test(net.staName(s)) ? DOOR.air : two[s] ? DOOR.two : DOOR.one, k = r > DOOR.one ? 1.28 : 1; return [...ways.snap(net.sLat[s], net.sLon[s], r).map(([i, d]) => [i, d * k]), ...E.flatMap(e => ways.snap(e.lat, e.lon, DOOR.exit))];
}
const code = r => { let b = 0; for (let i = 1; i < WALK.ratio.length; i++) if (Math.abs(Math.log(r / WALK.ratio[i])) < Math.abs(Math.log(r / WALK.ratio[b]))) b = i; return b; };
export function grids(net, ways, two, s) {
  const src = doors(net, ways, two, s), la = net.sLat[s], lo = net.sLon[s], H = WALK.half, G = WALK.cells.map(() => new Uint8Array(W * W).fill(WALK.none)); if (!src.length) return G;
  const D = ways.run(src, REACH), B = WALK.cells.map(() => Array.from({ length: W * W }, () => []));
  for (const i of ways.around(la, lo, (H + .5) * WALK.cells.at(-1))) { const a = ways.lat[i], b = ways.lon[i], [x, y] = local(a, b, la, lo), m = net.straight(s, a, b).m; if (m < WALK.near) continue; const r = Math.min(D[i], REACH) / m; WALK.cells.forEach((c, k) => { const p = Math.round(x / c), q = Math.round(y / c); if (Math.abs(p) <= H && Math.abs(q) <= H) B[k][(q + H) * W + p + H].push(r); }); }
  B.forEach((L, k) => L.forEach((v, j) => { if (v.length) { v.sort((x, y) => x - y); G[k][j] = code(v[v.length >> 1]); } })); return G;
}
/** Ga nhiều cửa: tỉ số đường thật / đường chim bay từ từng cửa tới mỗi ô, để chọn đúng cửa ở bên này đường ray. */
export function gates(net, ways, s) {
  const E = net.exits[s]; if (E.length < 3) return []; const { cell, half: H, near } = WALK.gate, n = 2 * H + 1, la = net.sLat[s], lo = net.sLon[s];
  const N = [...ways.around(la, lo, (H + .5) * cell)].map(i => { const [x, y] = local(ways.lat[i], ways.lon[i], la, lo); return [i, Math.round(x / cell), Math.round(y / cell)]; }).filter(([, p, q]) => Math.abs(p) <= H && Math.abs(q) <= H);
  return E.map(e => {
    const D = ways.run(ways.snap(e.lat, e.lon, DOOR.exit), 4000), B = Array.from({ length: n * n }, () => []); for (const [i, p, q] of N) { const m = meters(e.lat, e.lon, ways.lat[i], ways.lon[i]); if (m >= near) B[(q + H) * n + p + H].push(Math.min(D[i], 4000) / m); }
    return Uint8Array.from(B, v => (v.length ? code(v.sort((x, y) => x - y)[v.length >> 1]) : WALK.none));
  });
}
const file = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (!isMainThread && workerData?.walk) {
  const { net, two } = await network(), ways = new Ways(workerData.walk), out = []; for (let s = workerData.part; s < net.nSta; s += workerData.of) out.push([s, grids(net, ways, two, s), gates(net, ways, s)]); parentPort.postMessage(out);
} else if (file) {
  const t0 = Date.now(), { net } = await network(), ways = new Ways(Ways.read()), walk = ways.share(), of = Math.max(1, Math.min(4, os.cpus().length)), near = new Uint8Array(net.nSta * W * W), wide = new Uint8Array(net.nSta * W * W);
  const parts = await Promise.all(Array.from({ length: of }, (_, part) => new Promise((ok, no) => { const w = new Worker(fileURLToPath(import.meta.url), { workerData: { walk, part, of } }); w.on('message', ok); w.on('error', no); })));
  const all = parts.flat().sort((x, y) => x[0] - y[0]); for (const [s, [a, b]] of all) { near.set(a, s * W * W); wide.set(b, s * W * W); }
  const door = all.flatMap(x => x[2]), n2 = (2 * WALK.gate.half + 1) ** 2, gate = new Uint8Array(door.length * n2); door.forEach((g, i) => gate.set(g, i * n2));
  const n = [near, wide].map(a => a.reduce((x, v) => x + (v !== WALK.none), 0)); const at = JSON.parse(fs.readFileSync(path.join(WORK, 'walk/spots.json'))), P = Array.from({ length: net.nStops }, (_, i) => at[net.stopId(i)]);
  const [raw, gz] = writePack(path.join(DATA, 'walk.bin.gz'), { v: 1, sta: net.nSta }, { near, wide, lat: Float32Array.from(P, p => p[0]), lon: Float32Array.from(P, p => p[1]), floor: Int8Array.from(P, p => p[2]), gate });
  console.log(`đi bộ thật quanh ${net.nSta} ga: ${n[0]} ô ${WALK.cells[0]} m, ${n[1]} ô ${WALK.cells[1]} m; ${door.length} cửa; ${(raw / 1e3).toFixed(0)} → ${(gz / 1e3).toFixed(0)} KB, ${((Date.now() - t0) / 1e3).toFixed(0)} s`);
}
