// Ga, tuyến, đường đổi tàu, sân ga, lối ra. Dữ liệu tĩnh, dùng chung cho mọi lần tìm.
export const kmh = v => v * 1000 / 60;            // km/h → m/phút
const RAD = Math.PI / 180;
export function meters(la1, lo1, la2, lo2) {
  const x = (lo2 - lo1) * RAD * Math.cos((la1 + la2) / 2 * RAD), y = (la2 - la1) * RAD;
  return Math.sqrt(x * x + y * y) * 6371008.8;
}
export const DETOUR = 1.28; // đường bộ thật dài hơn đường chim bay

export class Network {
  constructor(pk) {
    this.pk = pk; const m = this.meta = pk.meta;
    this.nStops = pk.pSta.length; this.nNodes = this.nStops * 2; this.nSta = pk.sLat.length;
    this.sta = pk.pSta; this.line = pk.pLine; this.sLat = pk.sLat; this.sLon = pk.sLon; this.cx = pk.sCx;
    this.lines = m.lines.map(([id, op, ja, en, color, code, asc, desc, upd, first, count, loop]) => ({ id, op, ja, en, color, code, dirs: [asc, desc], upd, first, count, loop }));
    this.ops = m.ops.map(([id, ja, en]) => ({ id, ja, en })); this.types = m.types.map(([id, ja, en, paid]) => ({ id, ja, en, paid: !!paid }));
    this.terms = m.terms.map(([ja, en, stop]) => ({ ja, en, stop }));
    this.lineIx = new Map(this.lines.map((l, i) => [l.id, i]));
    this.stopId = i => this.lines[this.line[i]].id + '.' + m.ids[i];
    this.stopIx = new Map(Array.from({ length: this.nStops }, (_, i) => [this.stopId(i), i]));
    this.staStops = Array.from({ length: this.nSta }, () => []); for (let i = 0; i < this.nStops; i++) this.staStops[this.sta[i]].push(i);
    this.cxStops = new Map(); for (let i = 0; i < this.nStops; i++) { const c = this.cx[this.sta[i]]; (this.cxStops.get(c) || this.cxStops.set(c, []).get(c)).push(i); }
    // đổi tàu trong khu ga: danh sách kề theo ga×tuyến
    const n = this.nStops, off = new Uint32Array(n + 1); for (const a of pk.xA) off[a + 1]++; for (let i = 0; i < n; i++) off[i + 1] += off[i];
    this.xOff = off; const at = off.slice(); this.xTo = new Uint16Array(pk.xA.length); this.xMin = new Uint8Array(pk.xA.length);
    for (let i = 0; i < pk.xA.length; i++) { const k = at[pk.xA[i]]++; this.xTo[k] = pk.xB[i]; this.xMin[k] = pk.xM[i]; }
    this.near = new Map(); for (let i = 0; i < pk.nA.length; i++) this.near.set(pk.nA[i] * 65536 + pk.nB[i], pk.nK[i]);
    // hai số sân nằm ở hai mép của cùng một thềm (chỉ khi nguồn nói vậy)
    this.island = (stop, x, y) => !!m.isl[stop]?.some(p => p.includes(String(x)) && p.includes(String(y)));
    // khu sân của từng nút (地下ホーム, 京葉地下ホーム…), '' nếu nguồn không chia khu
    this.area = v => m.plat[v]?.[1].find(r => r[4])?.[4] || '';
    // hai ga×tuyến nằm đúng một chỗ trong nguồn (chung sân được); khác chỗ thì trùng số sân cũng là sân khác
    this.sameSpot = (a, b) => a === b || meters(pk.pLat[a], pk.pLon[a], pk.pLat[b], pk.pLon[b]) < 10;
    // lưới ga theo toạ độ (ô ~1,1 km)
    this.grid = new Map(); for (let i = 0; i < this.nSta; i++) { const k = this.cell(this.sLat[i], this.sLon[i]); (this.grid.get(k) || this.grid.set(k, []).get(k)).push(i); }
    this.exits = Array.from({ length: this.nSta }, () => []); for (let i = 0; i < pk.eSta.length; i++) this.exits[pk.eSta[i]].push({ label: m.exits[i], lat: pk.eLat[i], lon: pk.eLon[i] });
  }
  /* Ở ga giáp ranh, một đoàn tàu chạy suốt được ghi hai lần liền nhau: vào ga với tên tuyến cũ (nút a), rời ga với tên tuyến mới (nút b), nhưng nó chỉ
     đứng ở MỘT sân, là sân của b. Người xuống ở đó vì vậy bước ra sân của b (北千住: tàu Tōbu chạy sang Hibiya đứng ở sân 6–7 trên tầng 3, không phải sân
     3–4 ở tầng trệt), còn vé thì vẫn tính theo hãng của a. Bộ tìm đường dùng một nút riêng cho lần ghi đầu: tuyến, hãng và vé của a (orig), chỗ đứng của b (phys).
     tt.nodes giữ nguyên để hiển thị; tt.run là bản dành cho bộ tìm đường. */
  join(tt) {
    const at = Uint16Array.from(tt.nodes), W = new Map(), st = q => this.sta[tt.nodes[q] >> 1];
    for (let p = 0; p < tt.P; p++) for (let o = tt.pOff[p], e = o + tt.len[p] - 1, q = o; q < e; q++) {
      let z = q; while (z < e && st(z + 1) === st(q)) z++; if (z === q) continue; const k = tt.nodes[q] * 65536 + tt.nodes[z];
      if (!W.has(k)) W.set(k, (this.nStops + W.size) * 2 + (tt.nodes[q] & 1)); at[q] = W.get(k);
    }
    const n = this.nStops + W.size, sta = new Uint16Array(n), line = new Uint16Array(n); sta.set(this.sta); line.set(this.line); this.nAll = n * 2;
    this.orig = Uint16Array.from({ length: n * 2 }, (_, v) => v); this.phys = this.orig.slice(); this.virt = this.staStops.map(() => []); this.like = new Map();
    for (const [k, w] of W) { const a = Math.floor(k / 65536), b = k % 65536; sta[w >> 1] = sta[a >> 1]; line[w >> 1] = line[a >> 1]; this.orig[w] = a; this.phys[w] = b; this.orig[w ^ 1] = this.phys[w ^ 1] = a ^ 1; this.virt[sta[a >> 1]].push(w); (this.like.get(b) || this.like.set(b, []).get(b)).push(w); }
    this.sta = sta; this.line = line; tt.run = { nodes: at, ...tt.index(at, n * 2) };
  }
  cell(la, lo) { return Math.floor(la * 100) * 100000 + Math.floor(lo * 90); }
  // các ga trong bán kính r mét (tính tới lối ra gần nhất nếu biết lối ra)
  around(la, lo, r) {
    const out = [], n = Math.ceil((r + 500) / 1000), a = Math.floor(la * 100), b = Math.floor(lo * 90);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const s of this.grid.get((a + i) * 100000 + b + j) || []) {
      let d = meters(la, lo, this.sLat[s], this.sLon[s]), ex = null;
      for (const e of this.exits[s]) { const q = meters(la, lo, e.lat, e.lon); if (q < d || (!ex && this.exits[s].length > 2)) { d = q; ex = e; } }
      if (d <= r) out.push({ sta: s, m: d, exit: ex });
    }
    return out.sort((x, y) => x.m - y.m || x.sta - y.sta);
  }
  // cặp ga khác khu nhưng đi bộ được với nhau (để tiết kiệm tiền hoặc thời gian); far: bỏ các đoạn dài từ `far` mét đường bộ trở lên
  walkLinks(max, far = Infinity) {
    this._wl ||= new Map(); const key = max + '|' + far; if (this._wl.has(key)) return this._wl.get(key);
    if (far < Infinity) { const L = this.walkLinks(max).map(x => x.filter(([, m]) => Math.round(m * DETOUR) < far)); this._wl.set(key, L); return L; }
    const L = Array.from({ length: this.nSta }, () => []);
    for (let s = 0; s < this.nSta; s++) for (const o of this.around(this.sLat[s], this.sLon[s], max)) if (o.sta !== s && this.cx[o.sta] !== this.cx[s]) L[s].push([o.sta, meters(this.sLat[s], this.sLon[s], this.sLat[o.sta], this.sLon[o.sta])]);
    // đi được chiều này thì đi được chiều kia (khoảng cách tới lối ra gần nhất của mỗi ga khác nhau nên phải ghép hai chiều)
    const have = L.map(x => new Set(x.map(y => y[0]))); L.forEach((x, s) => { for (const [o, m] of [...x]) if (!have[o].has(s)) { have[o].add(s); L[o].push([s, m]); } });
    this._wl.set(key, L); return L;
  }
  // khu ga của `k` ga kế trên tuyến, tính từ nút v theo chiều tàu chạy (back: ngược chiều, tức các ga vừa đi qua)
  ahead(v, k, back = false) {
    v = this.orig[v]; const s = v >> 1, L = this.lines[this.line[s]], step = (v & 1 ? -1 : 1) * (back ? -1 : 1), out = [];
    for (let i = 1, x = s - L.first; i <= k; i++) { x += step; if (L.loop) x = (x + L.count) % L.count; else if (x < 0 || x >= L.count) break; out.push(this.cx[this.sta[L.first + x]]); }
    return out;
  }
  /* Xuống ở nút u rồi lên ở nút v là quay đầu (折返し)? Tức là tàu sau chạy ngược lại chính đoạn vừa đi qua, kể cả bằng tuyến song song. */
  turns(u, v) {
    this._tn ||= new Map(); const k = u * 65536 + v; let r = this._tn.get(k); if (r !== undefined) return r;
    const P = this.ahead(u, 3, true); r = u !== v && this.ahead(v, 3).some(c => P.includes(c)); this._tn.set(k, r); return r;
  }
  staName(s) { return this.meta.ja[s]; }
  nodeName(v) { return this.meta.ja[this.sta[v >> 1]]; }
}
