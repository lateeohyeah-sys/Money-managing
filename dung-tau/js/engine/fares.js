// Giá vé lúc chạy: tra bảng mọi cặp ga đã tính sẵn (data/fares.bin.gz), cộng luật đổi hãng và vé tháng.
// Không có bảng giá → NaN và cờ "missing"; không bao giờ đoán.

export const NOFARE = 20000;

/* Đi quá rồi quay đầu (折返し) trong cùng một hãng: luật là hai vé riêng, không phải một vé tính từ ga đầu tới ga cuối.
   JR có một chỗ cho quay lại không tính thêm (特定の分岐区間に対する区間外乗車の特例, jreast.co.jp/kippu/1106.html): 日暮里–東京, khi đi giữa tuyến 常磐 và phía 西日暮里.
   Tàu nhanh chạy qua ga rẽ (代々木–新宿, 神田–東京) cũng được miễn; các tuyến ấy trong dữ liệu không có ga bị bỏ qua nên vốn không bị coi là quay đầu. */
const TURN_OK = { at: new Set(['鶯谷', '上野', '御徒町', '秋葉原', '神田', '東京']), branch: /^JR-East\.Joban/ };
/* Tàu nhanh chạy thẳng qua ga giáp ranh giữa hai hãng mà không dừng (スカイライナー, アクセス特急 qua 京成高砂; ロマンスカー qua 代々木上原; Sトレイン qua 小竹向原…):
   giá vẫn chia ở đúng ga đó. [mạng, ga vé, mạng, ga vé] */
const GATES = [['KeiseiSkyAccess', '京成高砂', 'Keisei', '京成高砂'], ['Odakyu', '代々木上原', 'TokyoMetro', '代々木上原'], ['Seibu', '小竹向原', 'TokyoMetro', '小竹向原'], ['Tobu', '北千住', 'TokyoMetro', '北千住'],
  ['JR-East', '栗橋', 'Tobu', '栗橋'], ['JR-Central', '松田', 'Odakyu', '新松田'], ['JR-East', '鹿島サッカースタジアム', 'KashimaRinkai', '鹿島サッカースタジアム'], ['Seibu', '西武秩父', 'Chichibu', '御花畑']];
export class Fares {
  constructor(pk, net) {
    this.pk = pk; this.net = net; const m = pk.meta; this.ic = pk.ic;
    this.nets = m.nets.map((n, i) => ({ ...n, i, noAt: new Set(n.noAt), ex: new Map(Array.from({ length: n.ex.length / 2 }, (_, k) => [n.ex[2 * k], n.ex[2 * k + 1]])) }));
    this.ix = new Map(this.nets.map(n => [n.id, n.i]));
    this.netOf = new Int16Array(net.nStops).fill(-1); this.nodeOf = new Int16Array(net.nStops).fill(-1);
    for (const [id, n, k] of m.stops) { const s = net.stopIx.get(id); if (s !== undefined) { this.netOf[s] = n; this.nodeOf[s] = k; } }
    this.gates = new Map(); for (const [a, x, b, y] of GATES) { const i = this.ix.get(a), j = this.ix.get(b), k = this.nets[i].nodes.indexOf(x), q = this.nets[j].nodes.indexOf(y); if (k < 0 || q < 0) throw new Error('gate ' + x); this.gates.set(i * 1000 + j, [k, q]).set(j * 1000 + i, [q, k]); }
    this.same = this.nets.map(n => new Set((n.same || []).flatMap(([a, b]) => [a * 1000 + b, b * 1000 + a])));
    // ga vé → các khu ga
    this.nodeCx = this.nets.map(n => Array.from({ length: n.n }, () => new Set()));
    for (let s = 0; s < net.nStops; s++) if (this.netOf[s] >= 0) this.nodeCx[this.netOf[s]][this.nodeOf[s]].add(net.cx[net.sta[s]]);
    this.cxNodes = new Map(); // khu ga → [(mạng, ga vé)]
    this.nodeCx.forEach((v, n) => v.forEach((c, k) => { for (const x of c) (this.cxNodes.get(x) || this.cxNodes.set(x, []).get(x)).push([n, k]); }));
    this.M = this.ix.get('TokyoMetro'); this.T = this.ix.get('Toei');
    this.flat = m.discounts.filter(d => d.kind === 'flat');
    this.disc = m.discounts.filter(d => d.kind === 'pair').map(d => ({ a: this.ix.get(d.a), A: new Set(d.A), b: this.ix.get(d.b), B: new Set(d.B), yen: d.yen, src: d.src }));
    // giảm giá cặp hãng, xếp sẵn cho thuật toán dò: ga vào của phần vé trước → [mạng sau, tập ga ra, số yên]; most = giảm nhiều nhất có thể
    this.pairAt = this.nets.map(() => new Map()); this.most = this.nets.map(n => new Float32Array(n.n)); this.mate = this.nets.map(() => new Map()); // mate[n]: mạng kia → các ga của n được giảm khi đi tiếp bằng mạng kia
    const add = (n, x, v) => { (this.pairAt[n].get(x) || this.pairAt[n].set(x, []).get(x)).push(v); if (v[2] > this.most[n][x]) this.most[n][x] = v[2]; const M = this.mate[n].get(v[0]) || this.mate[n].set(v[0], new Map()).get(v[0]); M.set(x, Math.max(M.get(x) || 0, v[2])); };
    for (const d of this.disc) { for (const x of d.A) add(d.a, x, [d.b, d.B, d.yen]); for (const x of d.B) add(d.b, x, [d.a, d.A, d.yen]); }
    this.hok = m.discounts.find(d => d.kind === 'hokusoToei'); this.chi = m.discounts.find(d => d.kind === 'chihara');
  }
  // các nút riêng cho lần ghi đầu ở ga giáp ranh (Network.join) dùng ga vé của tuyến cũ
  join(net) { for (const k of ['netOf', 'nodeOf']) this[k] = Int16Array.from({ length: net.nAll / 2 }, (_, s) => { const a = net.orig[net.virt[net.sta[s]].find(w => w >> 1 === s) ?? s * 2] >> 1; return this[k][a]; }); }
  // hai trạm liền nhau trên cùng chuyến tàu (a rồi b) thuộc hai mạng mà không cùng một ga: tàu vừa chạy lướt qua ga giáp ranh → [ga vé bên a, ga vé bên b]
  gate(a, b) { const n = this.net; return n.sta[a] === n.sta[b] || n.cx[n.sta[a]] === n.cx[n.sta[b]] ? null : this.gates.get(this.netOf[a] * 1000 + this.netOf[b]) || null; }
  // xuống ở nút u rồi lên ở nút v có phải là quay đầu phải trả vé mới không
  back(u, v) { const n = this.net; return n.turns(u, v) && !(TURN_OK.at.has(n.nodeName(u)) && [u, v].some(x => TURN_OK.branch.test(n.lines[n.line[x >> 1]].id))); }
  raw(n, a, b) { if (a === b) return 0; const v = this.ic[this.nets[n].off + (a > b ? a * (a - 1) / 2 + b : b * (b - 1) / 2 + a)]; return v === 65535 ? NaN : v; }
  // hai luật giảm riêng (Hokusō–Toei 40 yên, Chihara–Keisei tới 80 yên) không nằm trong thuật toán dò: dò dư ra bấy nhiêu rồi tính giá thật
  margin(nets) { return this.chi && nets.has(this.ix.get('KeiseiChihara')) ? 80 : this.hok && nets.has(this.ix.get('Hokuso')) ? this.hok.yen : 0; }
  /* Chỗ không dùng được thẻ IC trên hành trình: nets = cả hãng/tuyến không nhận thẻ; at = [mạng, ga vé] không có máy quẹt; cross = [mạng, ga vé]
     nơi đi xuyên từ vùng Suica (JR Đông) sang vùng TOICA (JR Trung), thẻ không tính tiền liền được. */
  noCard(parts) {
    const nets = new Set(), at = new Map(), E = this.ix.get('JR-East'), C = this.ix.get('JR-Central'); let cross = null;
    parts.forEach((p, i) => {
      const a = p.a0 ?? p.a, b = p.b0 ?? p.b, N = this.nets[p.net], q = parts[i + 1]; if (N.noIC) nets.add(p.net); else for (const k of [a, b]) if (N.noAt.has(k)) at.set(p.net + '|' + k, [p.net, k]);
      if (q && ((p.net === E && q.net === C) || (p.net === C && q.net === E))) cross = [p.net, b];
    });
    return { nets: [...nets], at: [...at.values()], cross };
  }
  // mạng chưa có bảng giá nào (WataraseKeikoku, Moka): thuật toán coi như rất đắt để chỉ đi khi không còn đường khác; màn hình báo "chưa có giá"
  none(n) { const N = this.nets[n]; return N.none ??= N.n > 1 && this.ic.subarray(N.off, N.off + N.n * (N.n - 1) / 2).every(v => v === 65535); }
  // giá giữa hai ga vé cùng mạng; kind 0 = IC, 1 = vé giấy
  fare(n, a, b, kind = 0) {
    if (a === b) return 0;
    const N = this.nets[n], i = a > b ? a * (a - 1) / 2 + b : b * (b - 1) / 2 + a, v = this.ic[N.off + i];
    if (v === 65535) return NaN;
    return kind ? (N.ex.get(i) ?? N.t[v]) : v;
  }
  // vé tháng: pass = [{net, nodes:Set}] → bảng "đi ké" cho cận dưới và giá thật
  setPass(pass) {
    this.pass = new Map(); if (!pass) return;
    for (const p of pass) this.pass.set(p.net, p.nodes);
  }
  // giá một chặng trong mạng n từ a tới b khi có vé tháng; on = các ga vé (thuộc vùng vé tháng) mà tàu thật sự đi qua
  withPass(n, a, b, kind, on) {
    const base = this.fare(n, a, b, kind), Z = this.pass && this.pass.get(n);
    if (!Z) return { yen: base, pass: 0 };
    const ia = Z.has(a), ib = Z.has(b);
    if (ia && ib) return { yen: 0, pass: 2, a, b };
    let best = base, use = 0, za = -1, zb = -1;
    if (ia || ib) { const o = ia ? b : a; for (const z of Z) { const f = this.fare(n, z, o, kind); if (f < best) { best = f; use = 1; if (ia) za = z; else zb = z; } } return use ? { yen: best, pass: 1, a: ia ? za : a, b: ib ? zb : b } : { yen: base, pass: 0 }; }
    const S = on ? on.filter(z => Z.has(z)) : [];
    for (const x of S) for (const y of S) if (x !== y) { const f = this.fare(n, a, x, kind) + this.fare(n, y, b, kind); if (f < best) { best = f; use = 1; za = x; zb = y; } }
    return use ? { yen: best, pass: 1, a: za, b: zb } : { yen: base, pass: 0 }; // không đụng tới vé tháng: giữ nguyên ga đầu, ga cuối để còn xét giảm giá đổi hãng
  }
  // cận dưới cho thuật toán: coi vùng vé tháng là miễn phí
  matrix(n, kind = 0) {
    const N = this.nets[n], k = N.n, Z = this.pass && this.pass.get(n), key = kind;
    if (!Z && N._m && N._m[key]) return N._m[key]; if (Z && this._z?.Z === Z && this._z.key === key) return this._z.F;
    const F = new Float32Array(k * k), gap = this.none(n) ? NOFARE : Infinity; let i = N.off;
    for (let b = 1; b < k; b++) for (let a = 0; a < b; a++, i++) { let v = this.ic[i]; v = v === 65535 ? gap : kind ? (N.ex.get(i - N.off) ?? N.t[v]) : v; F[a * k + b] = F[b * k + a] = v; }
    if (!Z) { (N._m ||= [])[key] = F; return F; }
    const z = [...Z], m = new Float32Array(k).fill(Infinity);
    for (let a = 0; a < k; a++) for (const y of z) { const v = F[a * k + y]; if (v < m[a]) m[a] = v; }
    for (const y of z) m[y] = 0;
    for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) { const v = m[a] + m[b]; if (v < F[a * k + b]) F[a * k + b] = v; }
    this._z = { Z, key, F }; return F;
  }
  plain(n, kind = 0) { const p = this.pass; this.pass = null; try { return this.matrix(n, kind); } finally { this.pass = p; } }
  /* Giá thật của cả hành trình.
     parts: [{net, a, b, on:[ga vé đi qua]}] theo thứ tự; hai phần liền nhau cùng mạng đã được gộp nếu đi liền không ra khỏi hệ thống.
     Trả {yen, parts:[{…, yen, pass}], discounts:[{yen, why}], missing:[tên mạng], hole: các đoạn chưa rõ giá}. Hai hành trình cùng hole thì phần chênh tiền vẫn đúng. */
  journey(parts, kind = 0) {
    const out = [], ds = [], missing = [], hole = [];
    for (const p of parts) {
      const r = this.withPass(p.net, p.a, p.b, kind, p.on); if (Number.isNaN(r.yen)) { missing.push(this.nets[p.net].id); hole.push(`${this.nets[p.net].id}:${p.a}-${p.b}`); r.yen = 0; }
      out.push({ ...p, a0: p.a, b0: p.b, ...r, full: this.fare(p.net, p.a, p.b, kind) });
    }
    let sum = out.reduce((s, p) => s + p.yen, 0);
    const seq = out.filter(p => p.yen > 0);
    // Metro ⇄ Toei: giảm 70 yên, một lần cho cả hành trình. Khi phần Metro đã nằm trọn trong vé tháng thì không tính giảm.
    for (const f of this.flat) { const a = this.ix.get(f.a), b = this.ix.get(f.b); if (this.adjacent(out, (x, y) => (x.net === a && y.net === b) || (x.net === b && y.net === a), true)) ds.push({ yen: f.yen, a: f.a, b: f.b }); }
    // Hokuso ⇄ Keisei ⇄ Toei: 30 hoặc 40 yên
    if (this.hok) { const H = this.ix.get('Hokuso'), K = this.ix.get('Keisei'); for (let i = 0; i + 2 < seq.length; i++) { const [x, y, z] = seq.slice(i, i + 3); const h = x.net === H ? x : z.net === H ? z : null, t = x.net === this.T ? x : z.net === this.T ? z : null; if (h && t && y.net === K && !(t.a === this.hok.not_ && t.b === this.hok.not_)) ds.push({ yen: this.hok.far.includes(h.a) || this.hok.far.includes(h.b) ? this.hok.yen : this.hok.near, a: 'Hokuso', b: 'Toei' }); } }
    // tuyến Chihara nối tuyến Chiba của Keisei
    if (this.chi) { const C = this.ix.get('KeiseiChihara'), K = this.ix.get('Keisei'); for (let i = 0; i + 1 < seq.length; i++) { const x = seq[i], y = seq[i + 1], c = x.net === C ? x : y.net === C ? y : null, k = x.net === K ? x : y.net === K ? y : null; if (c && k) { const far = c === x ? c.a : c.b, o = k === x ? k.a : k.b; ds.push({ yen: 10, a: 'Keisei', b: 'KeiseiChihara' }); if (this.chi.near.includes(o)) ds.push({ yen: o === this.chi.chiba ? (this.chi.c50.includes(far) ? 50 : 70) : 40, a: 'Keisei', b: 'KeiseiChihara' }); } } }
    // các cặp ga gần ranh giới hai hãng
    for (let i = 0; i + 1 < seq.length; i++) {
      const x = seq[i], y = seq[i + 1]; if (x.pass || y.pass) continue; let best = 0;
      for (const d of this.disc) if ((d.a === x.net && d.b === y.net && d.A.has(x.a) && d.B.has(y.b)) || (d.b === x.net && d.a === y.net && d.B.has(x.a) && d.A.has(y.b))) best = Math.max(best, d.yen);
      if (best) ds.push({ yen: best, a: this.nets[x.net].id, b: this.nets[y.net].id });
    }
    const off = ds.reduce((s, d) => s + d.yen, 0);
    return { yen: Math.max(0, sum - off), parts: out, discounts: ds, missing, hole: hole.sort().join() };
  }
  adjacent(out, f, paidOnly) { const s = paidOnly ? out.filter(p => p.yen > 0) : out; for (let i = 0; i + 1 < s.length; i++) if (f(s[i], s[i + 1])) return true; return false; }
}
