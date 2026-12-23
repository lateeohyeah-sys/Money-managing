// Tính giá vé theo bảng giá thật của từng hãng (IC và vé giấy, người lớn).
// Mỗi "mạng giá" là một đồ thị ga theo km; giá = tra bảng theo cự ly rẻ nhất, rồi áp luật riêng của hãng.
// Tiền ở đây luôn là số nguyên yên. Không có bảng giá thì trả NaN, không đoán.

export const IC = 0, TICKET = 1;
const INF = 1e9;

class Net {
  constructor(id, d, all) {
    this.id = id; this.d = d; this.all = all;
    this.nodes = d.nodes; this.n = d.nodes.length;
    this.adj = Array.from({ length: this.n }, () => []);
    for (const e of d.edges) {
      const [a, b, km, fkm = km, local = 0] = e;
      const w = { km: Math.round(km * 10), fkm: Math.round(fkm * 10), local, a, b };
      this.adj[a].push([b, w]); this.adj[b].push([a, w]);
    }
    this.pair = new Map();
    for (const [a, b, ic, tk] of d.pairs || []) { this.pair.set(a * 65536 + b, [ic, tk]); this.pair.set(b * 65536 + a, [ic, tk]); }
    const R = d.rules || {};
    this.R = R;
    this.addEdge = new Map((R.addEdge || []).map(([a, b, ic, tk]) => [Math.min(a, b) * 65536 + Math.max(a, b), [ic, tk]]));
    this.rows = new Map(); this.dcache = new Map();
    this.flat = d.bands && d.bands[0][0] >= 99;
    this.step = d.step === 0.1 ? 1 : 10;
    if (R.zones) this.Z = { y: new Set(R.zones.yamanote), t: new Set(R.zones.tokunai), h: new Set(R.zones.yokohama) };
  }
  get priced() { return !this.d.missing; }

  // Dijkstra theo km khai thác (w=0) hoặc km quy đổi (w=1). Trả {dist, prev, pe}
  dijkstra(src, w = 0) {
    const ck = src * 2 + w; let c = this.dcache.get(ck);
    if (c) return c;
    const dist = new Float64Array(this.n).fill(INF), prev = new Int32Array(this.n).fill(-1), pe = new Array(this.n);
    const heap = new Heap(); dist[src] = 0; heap.push(0, src);
    while (heap.size) {
      const u = heap.pop(), du = heap.lastKey;
      if (du > dist[u]) continue;
      for (const [v, e] of this.adj[u]) {
        const nd = du + (w ? (e.local ? e.fkm : e.km) : e.km);
        if (nd < dist[v]) { dist[v] = nd; prev[v] = u; pe[v] = e; heap.push(nd, v); }
      }
    }
    c = { dist, prev, pe }; this.dcache.set(ck, c);
    return c;
  }
  path(tree, dst) { const out = []; for (let v = dst; tree.prev[v] >= 0; v = tree.prev[v]) out.push(tree.pe[v]); return out; }
  km(a, b) { const d = this.dijkstra(a).dist[b]; return d >= INF ? NaN : d / 10; }

  lookup(bands, km10) { // km10: phần mười km; làm tròn lên theo bậc của hãng
    const k = Math.ceil(km10 / this.step - 1e-9) * this.step;
    for (const b of bands) if (k <= Math.round(b[0] * 10)) return [b[1], b[2]];
    const l = bands[bands.length - 1]; return [l[1], l[2]];
  }
  // luật JR: toàn 幹線 / toàn 地方交通線 / lẫn nhau
  priceJR(edges) {
    let km = 0, calc = 0, main = false, local = false;
    for (const e of edges) { km += e.km; calc += e.local ? e.fkm : e.km; if (e.local) local = true; else main = true; }
    if (!local) return this.lookup(this.d.bands, km);
    if (!main || km <= 100) return this.lookup(this.d.local, km);
    return this.lookup(this.d.bands, calc);
  }
  base(a, b) {
    if (a === b) return [0, 0];
    if (this.flat) return [this.d.bands[0][1], this.d.bands[0][2]];
    if (!this.priced) return [NaN, NaN];
    if (!this.d.bands) return this.pair.get(a * 65536 + b) || [NaN, NaN];
    const T = this.dijkstra(a);
    if (T.dist[b] >= INF) return [NaN, NaN];
    let f;
    if (this.d.local) {
      f = this.priceJR(this.path(T, b));
      const g = this.priceJR(this.path(this.dijkstra(a, 1), b));
      if (g[1] < f[1]) f = g;
      const z = this.zone(a, b);
      if (z && z[1] < f[1]) f = z;
    } else f = this.lookup(this.d.bands, T.dist[b]);
    return f;
  }
  // 特定都区市内・東京山手線内: tính từ ga trung tâm khi đi xa
  zone(a, b) {
    if (!this.Z) return null;
    const Z = this.Z, R = this.R.zones;
    for (const [x, y] of [[a, b], [b, a]]) {
      const t = this.dijkstra(R.tokyo).dist[y];
      const hub = Z.y.has(x) && !Z.y.has(y) && t > 1000 && t <= 2000 ? R.tokyo
        : Z.t.has(x) && !Z.t.has(y) && t > 2000 ? R.tokyo
        : Z.h.has(x) && !Z.h.has(y) && this.dijkstra(R.yoko).dist[y] > 2000 ? R.yoko : -1;
      if (hub >= 0) {
        const f = this.priceJR(this.path(this.dijkstra(hub), y)), g = this.priceJR(this.path(this.dijkstra(hub, 1), y));
        return g[1] < f[1] ? g : f;
      }
    }
    return null;
  }
  // [IC, vé giấy] giữa hai ga cùng mạng
  fare(a, b) {
    if (a === b) return [0, 0];
    if (a > b) [a, b] = [b, a];
    const k = a * 65536 + b; let r = this.rows.get(k);
    if (r) return r;
    r = this._fare(a, b); this.rows.set(k, r);
    return r;
  }
  _fare(a, b) {
    const p = this.pair.get(a * 65536 + b);
    if (p && this.id !== 'JR-East') return p;
    let [ic, tk] = this.base(a, b);
    if (this.R.twin && this.R.twin.includes(a) !== this.R.twin.includes(b)) for (const t of this.R.twin) {
      const f = this.R.twin.includes(a) ? this.base(t, b) : this.base(a, t);
      ic = Math.min(ic, f[0]); tk = Math.min(tk, f[1]);
    }
    if (p) return [Math.min(ic, p[0]), Math.min(tk, p[1])];
    const R = this.R; let add = [0, 0];
    if (R.altBands) { // Sky Access: đoạn 京成高砂–印旛日本医大 tính theo giá Hokuso
      const [set, net] = R.altBands;
      if (set.includes(a) && set.includes(b)) return this.lookup(this.all.nets[net].d.bands, this.dijkstra(a).dist[b]);
    }
    if (R.subPairs) for (const [A, B, km] of R.subPairs) if ((A.includes(a) && B.includes(b)) || (A.includes(b) && B.includes(a))) [ic, tk] = this.lookup(this.d.bands, this.dijkstra(a).dist[b] - km * 10);
    if (R.addEdge || R.addSpan) {
      const es = this.path(this.dijkstra(a), b);
      for (const e of es) { const q = this.addEdge.get(Math.min(e.a, e.b) * 65536 + Math.max(e.a, e.b)); if (q) { add[0] += q[0]; add[1] += q[1]; } }
      for (const [span, lim, lo, hi] of R.addSpan || []) {
        let km = 0; for (const e of es) if (span.includes(e.a) && span.includes(e.b)) km += e.km;
        if (km > 0) { const x = Math.ceil(km / 10) <= lim ? lo : hi; add[0] += x; add[1] += x; }
      }
    }
    if (R.addEnd) { const [ends, free, x, y] = R.addEnd, A = ends.includes(a), B = ends.includes(b); if ((A && !B && !free.includes(b)) || (B && !A && !free.includes(a))) { add[0] += x; add[1] += y; } }
    if (R.addPairs) for (const [A, B, x, y] of R.addPairs) if ((A.includes(a) && B.includes(b)) || (A.includes(b) && B.includes(a))) { add[0] += x; add[1] += y; }
    if (R.cap) for (const [u, v, x, y] of R.cap) if (this.on(u, v, a) && this.on(u, v, b)) { ic = Math.min(ic, x); tk = Math.min(tk, y); }
    if (R.capSpan) for (const [span, km, x, y] of R.capSpan) if (span.includes(a) && span.includes(b) && this.dijkstra(a).dist[b] > km * 10) { ic = Math.min(ic, x); tk = Math.min(tk, y); }
    return [ic + add[0], tk + add[1]];
  }
  on(u, v, x) { const D = this.dijkstra(u).dist; return Math.abs(D[x] + this.dijkstra(v).dist[x] - D[v]) < 0.5; }
}

export class Heap {
  constructor() { this.k = []; this.v = []; this.lastKey = 0; }
  get size() { return this.k.length; }
  push(key, val) {
    const k = this.k, v = this.v; let i = k.length; k.push(key); v.push(val);
    while (i > 0) { const p = (i - 1) >> 1; if (k[p] <= key) break; k[i] = k[p]; v[i] = v[p]; i = p; }
    k[i] = key; v[i] = val;
  }
  pop() {
    const k = this.k, v = this.v, top = v[0]; this.lastKey = k[0];
    const key = k.pop(), val = v.pop(), n = k.length;
    if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= key) break; k[i] = k[c]; v[i] = v[c]; i = c; } k[i] = key; v[i] = val; }
    return top;
  }
}

export class Fares {
  constructor(d) {
    this.nets = {}; for (const id of Object.keys(d.nets)) this.nets[id] = new Net(id, d.nets[id], this);
    this.discounts = d.discounts || [];
  }
}
