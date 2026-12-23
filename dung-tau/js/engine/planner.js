// Lập lộ trình cửa-tới-cửa: ghép đi bộ + tàu, chọn 3 loại (rẻ nhất / nhanh nhất / cân bằng), ưu tiên Yūrakuchō,
// vé tháng, giờ muộn nhất phải đi. Kết quả chỉ dựa trên dữ liệu, cùng câu hỏi luôn cho cùng câu trả lời.
import { FLIP } from './timetable.js';
import { DETOUR, kmh, meters } from './network.js';
import { serviceDay, serviceTime, addDays } from './calendar.js';
import { NOFARE } from './fares.js';

export const DEFAULTS = {
  speedKmh: 4.5, buffer: 1, stationMin: 2, maxWalk: 1000, maxLink: 800, paid: false, kind: 0,
  prefY: false, yMaxMin: 15, yMaxYen: 200, vot: 25, perTransfer: 100, walkYen: 10, safety: 5, pass: null,
};
const CATS = ['fastest', 'cheapest', 'balanced'], END = 1620; // 27:00 — sau giờ này không còn tàu nào của ngày khai thác

export class Planner {
  constructor({ net, tt, fares, router }) {
    this.net = net; this.tt = tt; this.fr = fares; this.router = router;
    this.isPaid = t => net.types[t].paid; this.Y = net.lineIx.get('TokyoMetro.Yurakucho'); this.F = net.lineIx.get('TokyoMetro.Fukutoshin'); this.passKey = null;
    // 和光市–池袋: tàu Yūrakuchō và Fukutoshin chạy chung/song song, dừng cùng các ga
    const on = l => { const L = net.lines[l], S = new Set(); for (let i = L.first; i < L.first + L.count; i++) S.add(net.sta[i]); return S; }, f = on(this.F); this.shared = new Set([...on(this.Y)].filter(s => f.has(s)));
  }
  opts(o) { return { ...DEFAULTS, ...o }; }
  setPass(pass) { // {line: 'TokyoMetro.Yurakucho', from, to} hoặc {net, stations:[tên]} → tập ga vé
    const k = JSON.stringify(pass || null); if (k === this.passKey) return; this.passKey = k;
    if (!pass || !pass.stops || !pass.stops.length) { this.passNodes = null; this.fr.setPass(null); return; }
    const by = new Map(); for (const id of pass.stops) { const s = this.net.stopIx.get(id); if (s === undefined || this.fr.netOf[s] < 0) continue; const n = this.fr.netOf[s]; (by.get(n) || by.set(n, new Set()).get(n)).add(this.fr.nodeOf[s]); }
    this.passNodes = by; this.fr.setPass([...by].map(([net, nodes]) => ({ net, nodes })));
  }

  // các ga đi bộ tới được từ một điểm: Map nút → {min, m, exit, sta}
  access(pt, o) {
    const net = this.net, sp = kmh(o.speedKmh), out = new Map();
    const put = (s, min, m, exit) => { for (const v of net.staStops[s]) for (const x of [v * 2, v * 2 + 1]) { const c = out.get(x); if (!c || min < c.min) out.set(x, { min, m, exit, sta: s }); } };
    if (pt.sta != null) {
      put(pt.sta, 0, 0, null); const cx = net.cx[pt.sta];
      for (const a of net.staStops[pt.sta]) for (let k = net.xOff[a]; k < net.xOff[a + 1]; k++) { const s = net.sta[net.xTo[k]]; if (s !== pt.sta && net.cx[s] === cx) put(s, net.xMin[k], 0, null); }
    }
    const la = pt.lat ?? net.sLat[pt.sta], lo = pt.lon ?? net.sLon[pt.sta]; let L = net.around(la, lo, o.maxWalk);
    if (pt.sta == null) for (const r of [2500, 5000, 12000]) { if (L.length >= (r === 2500 ? 2 : 1)) break; L = net.around(la, lo, r).slice(0, 4); }
    for (const x of L) { if (pt.sta != null && net.cx[x.sta] === net.cx[pt.sta]) continue; const m = Math.round(x.m * DETOUR); put(x.sta, Math.ceil(m / sp) + o.stationMin, m, x.exit); }
    return out;
  }

  // --- chặng tàu trực tiếp giữa hai nút (kể cả tuyến khác chung sân ở cả hai đầu)
  twins(v) { const n = this.net; this._tw ||= new Map(); let t = this._tw.get(v); if (!t) { t = [v]; for (const s of n.staStops[n.sta[v >> 1]]) for (const x of [s * 2, s * 2 + 1]) if (x !== v && n.near.get(v * 65536 + x) === 0) t.push(x); this._tw.set(v, t); } return t; }
  /* Các (mẫu, i, j) đi thẳng từ a tới b. Ở ga giáp ranh một đoàn tàu được ghi hai lần liền nhau (vào ga với tên tuyến cũ,
     rời ga với tên tuyến mới): lên tàu lấy lần ghi sau (đúng giờ rời ga, số sân, tên tuyến trên bảng), xuống tàu lấy lần ghi trước. */
  hops(a, b) {
    this._hp ||= new Map(); const key = a * 65536 + b; let r = this._hp.get(key); if (r) return r; r = []; const had = new Set();
    const { nOff, nPat, nPos, pOff, len, nodes } = this.tt, B = new Set(this.twins(b)), st = q => this.net.sta[nodes[q] >> 1];
    for (const v of this.twins(a)) for (let x = nOff[v]; x < nOff[v + 1]; x++) {
      const p = nPat[x], o = pOff[p]; let i = nPos[x], j = i + 1; while (j < len[p] && !B.has(nodes[o + j])) j++; if (j >= len[p] || st(o + j) === st(o + i)) continue;
      while (st(o + i + 1) === st(o + i)) i++; while (st(o + j - 1) === st(o + j)) j--;
      const k = p * 65536 + i * 256 + j; if (!had.has(k)) { had.add(k); r.push([p, i, j]); }
    }
    this._hp.set(key, r); if (this._hp.size > 4000) this._hp.clear(); return r;
  }
  // chuyến tới b sớm nhất trong số các chuyến rời a không trước t
  next(day, a, b, t) { let best = null; for (const [p, i, j] of this.hops(a, b)) { const k = day.first(p, i, t); if (k < 0) continue; const n = day.len[p], o = day.base[p] + k * n, x = { id: day.ids[day.tStart[p] + k], p, i, j, dep: day.dep[o + i], arr: day.arr[o + j] }; if (!best || x.arr < best.arr || (x.arr === best.arr && (x.dep > best.dep || (x.dep === best.dep && x.id < best.id)))) best = x; } return best; }
  // chuyến rời a muộn nhất mà vẫn tới b không sau t
  prev(day, a, b, t) { const r = day.reverse(); let best = null; for (const [p, i, j] of this.hops(a, b)) { const n = day.len[p], k = r.first(p, n - 1 - j, FLIP - t); if (k < 0) continue; const f = day.trips(p) - 1 - k, o = day.base[p] + f * n, x = { id: day.ids[day.tStart[p] + f], p, i, j, dep: day.dep[o + i], arr: day.arr[o + j] }; if (!best || x.dep > best.dep || (x.dep === best.dep && (x.arr < best.arr || (x.arr === best.arr && x.id < best.id)))) best = x; } return best; }

  link(foot, a, b) { for (let j = foot.off[a]; j < foot.off[a + 1]; j++) if (foot.to[j] === b) return { min: foot.min[j], kind: foot.kind[j], m: foot.m[j] }; return null; }

  // --- giá thật của chuỗi chặng
  fareParts(rides, foot) {
    const { netOf, nodeOf } = this.fr, { nodes, pOff } = this.tt, parts = []; let prevNode = -1;
    for (const r of rides) {
      const o = pOff[r.p]; let cur = null;
      for (let q = r.i; q <= r.j; q++) {
        const s = nodes[o + q] >> 1, n = netOf[s], k = nodeOf[s];
        if (!cur || n !== cur.net) {
          if (cur && q === r.j) break; // xuống ngay tại ga giáp ranh: thuộc hãng cũ
          if (!cur && q + 1 <= r.j && this.net.sta[nodes[o + q + 1] >> 1] === this.net.sta[s] && netOf[nodes[o + q + 1] >> 1] !== n) continue; // lên tại ga giáp ranh: tính từ hãng sau
          const last = parts[parts.length - 1];
          if (!cur && last && last.net === n && prevNode >= 0 && this.cont(prevNode, nodes[o + q])) { cur = last; cur.b = k; cur.on.push(k); continue; }
          cur = { net: n, a: k, b: k, on: [k] }; parts.push(cur);
        } else { cur.b = k; cur.on.push(k); }
      }
      prevNode = nodes[o + r.j];
    }
    return parts.filter(p => p.net >= 0 && p.a !== p.b || p.net < 0);
  }
  cont(u, v) { const { netOf, nodeOf, same } = this.fr, a = u >> 1, b = v >> 1, n = netOf[a]; if (n !== netOf[b]) return false; return nodeOf[a] === nodeOf[b] || same[n].has(nodeOf[a] * 1000 + nodeOf[b]) || this.net.sta[a] === this.net.sta[b]; }
  price(rides, o) { const parts = this.fareParts(rides), f = this.fr.journey(parts.filter(p => p.net >= 0), o.kind); if (parts.some(p => p.net < 0)) f.missing.push('?'); return f; }

  // --- dựng hành trình hoàn chỉnh từ chuỗi (nút lên, nút xuống)
  assemble(ctx, pairs, mode, was = null) { // was: các nút trước khi chỉnh ở ga giáp ranh; vẫn là một sân nên lấy thời gian đi bộ ngắn hơn
    const { day, foot, A, E, o } = ctx, n = pairs.length, L = [], less = (a, b) => (!a || (b && b.min < a.min) ? b : a);
    for (let k = 0; k + 1 < n; k++) { const l = less(this.link(foot, pairs[k][1], pairs[k + 1][0]), was && this.link(foot, was[k][1], was[k + 1][0])); if (!l) return null; L.push(l); }
    const acc = less(A.get(pairs[0][0]), was && A.get(was[0][0])), eg = less(E.get(pairs[n - 1][1]), was && E.get(was[n - 1][1])); if (!acc || !eg) return null;
    const fwd = t => { const r = []; for (let k = 0; k < n; k++) { const x = this.next(day, ...pairs[k], t); if (!x) return null; r.push(x); if (k < n - 1) t = x.arr + L[k].min; } return r; };
    const bwd = t => { const r = []; for (let k = n - 1; k >= 0; k--) { const x = this.prev(day, ...pairs[k], t); if (!x) return null; r.unshift(x); if (k) t = x.dep - L[k - 1].min; } return r; };
    let rides;
    if (mode.rev) { // phải đến trước mode.t: lấy muộn nhất có thể, rồi các chặng sau đi sớm nhất
      const b = bwd(mode.t - eg.min); if (!b) return null; rides = fwd(b[0].dep) || b; if (rides[n - 1].arr > b[n - 1].arr) rides = b;
    } else {
      const f = fwd(mode.t + acc.min); if (!f) return null; const b = bwd(f[n - 1].arr); rides = f;
      if (b && b[0].dep >= f[0].dep) { const g = fwd(b[0].dep); rides = g && g[n - 1].arr <= f[n - 1].arr ? g : b; }
    }
    if (!was) { // nút lên/xuống thật của các chuyến đã chọn (kể cả tàu bắt đầu ngay tại ga giáp ranh)
      const at = (r, q, v) => { const c = this.tt.nodes[this.tt.pOff[r.p] + q]; return this.twins(v).includes(c) ? v : c; }, np = rides.map((r, k) => [at(r, r.i, pairs[k][0]), at(r, r.j, pairs[k][1])]);
      if (np.some(([a, b], k) => a !== pairs[k][0] || b !== pairs[k][1])) { const x = this.assemble(ctx, np, mode, pairs); if (x) return x; }
    }
    const j = this.finish(ctx, pairs, L, acc, eg, rides);
    return n > 1 ? this.simplify(ctx, j, mode) : j;
  }
  /* Bỏ lần đổi tàu vô ích: nếu chuyến sau cũng dừng ở ga lên của chuyến trước (và còn kịp), lên thẳng chuyến đó;
     nếu chuyến trước chạy tiếp tới nơi không muộn hơn, ngồi yên. */
  simplify(ctx, j, mode) {
    const { A, E, foot } = ctx, { rides, pairs } = j, { nodes, pOff, len } = this.tt, sta = v => this.net.sta[v >> 1];
    for (let k = 0; k + 1 < rides.length; k++) {
      const a = rides[k], b = rides[k + 1], S1 = sta(pairs[k][0]), S2 = sta(pairs[k + 1][1]), tb = this.tt.times(b.id), ta = this.tt.times(a.id); let np = null;
      for (let q = b.i - 1; q >= 0 && !np; q--) {
        const v = nodes[pOff[b.p] + q]; if (sta(v) !== S1) continue; const dep = tb[2 * q + 1];
        const ready = mode.rev ? a.dep : k ? (l => l ? rides[k - 1].arr + l.min : 1e9)(this.link(foot, pairs[k - 1][1], v)) : mode.t + (A.get(v)?.min ?? 1e9);
        if (dep >= ready && (k || A.has(v))) np = [v, pairs[k + 1][1]];
      }
      for (let q = a.j + 1; q < len[a.p] && !np; q++) { const v = nodes[pOff[a.p] + q]; if (sta(v) === S2 && ta[2 * q] <= b.arr && (k + 2 < pairs.length ? this.link(foot, v, pairs[k + 2][0]) : E.has(v))) np = [pairs[k][0], v]; }
      if (np) { const x = this.assemble(ctx, [...pairs.slice(0, k), np, ...pairs.slice(k + 2)], mode); if (x && x.yen <= j.yen && (mode.rev ? x.depart >= j.depart : x.arrive <= j.arrive)) return x; }
    }
    return j;
  }
  finish(ctx, pairs, L, acc, eg, rides) {
    const { o } = ctx, n = rides.length, f = this.price(rides, o), depart = rides[0].dep - acc.min, arrive = rides[n - 1].arr + eg.min;
    const walkM = acc.m + eg.m + L.reduce((s, l) => s + l.m, 0), sp = kmh(o.speedKmh);
    const walkMin = Math.round(walkM / sp), y = rides.some(r => this.rideLines(r).has(this.Y));
    return { pairs, links: L, access: acc, egress: eg, rides, fare: f, yen: f.yen, depart, arrive, dur: arrive - depart, transfers: n - 1, walkM, walkMin, useY: y, key: pairs.map(p => p.join('-')).join('|') };
  }
  rideLines(r) { const S = new Set(); for (const l of this.tt.desc[this.tt.pk.desc[r.id]]) { const d = this.tt.desc[this.tt.pk.desc[r.id]], k = d.indexOf(l), end = k + 1 < d.length ? d[k + 1].i0 : 255; if (l.i0 < r.j && end > r.i) S.add(l.line); } return S; }
  // điểm "cân bằng": tiền vé + thời gian + số lần đổi + đi bộ, tất cả quy ra yên
  score(j, mode, o) { const wait = mode.rev ? mode.t - j.depart : j.arrive - mode.t; return j.yen + NOFARE * j.fare.missing.length + o.vot * wait + o.perTransfer * j.transfers + o.walkYen * j.walkMin; }

  context(q) {
    const o = this.opts(q.opts); this.setPass(o.pass);
    const sd = serviceDay(q.date), day = this.tt.day(sd.bit, o.paid, this.isPaid);
    const foot = this.router.footpaths({ speed: kmh(o.speedKmh), buffer: o.buffer, maxLink: o.maxLink });
    return { o, sd, day, foot, A: this.access(q.from, o), E: this.access(q.to, o), from: q.from, to: q.to };
  }
  vec(M) { const a = new Float32Array(this.net.nNodes).fill(Infinity); for (const [v, x] of M) a[v] = x.min; return a; }
  far(M) { const a = new Float32Array(this.net.nNodes); for (const [v, x] of M) a[v] = x.m; return a; }
  list(M) { return [...M].map(([v, x]) => [v, x.min, x.m]); }

  /* q: {from:{lat,lon}|{sta}, to, date (ngày khai thác), t (phút, có thể ≥1440), rev (đến trước t?), opts} */
  plan(q) {
    const T0 = Date.now(), ctx = this.context(q), { o, day, foot, A, E } = ctx, R = this.router, net = this.net, rev = !!q.rev, mode = { rev, t: q.t };
    const res = { ok: false, date: q.date, service: ctx.sd, t: q.t, rev, opts: o };
    const d = rev ? day.reverse() : day, S = rev ? E : A, D = rev ? A : E, t0 = rev ? FLIP - q.t : q.t, src = this.list(S), dst = this.vec(D);
    const direct = this.walkOnly(q.from, q.to, o); if (direct.min <= 45) res.walk = direct;
    if (!src.length || !D.size) { res.reason = !src.length ? 'no-station-near-start' : 'no-station-near-end'; return res; }
    const r1 = R.fastest(d, foot, src, t0, dst, { rounds: 8 });
    let g = 30000, k1 = -1; r1.tgt.forEach(([t], k) => { if (t < g) { g = t; k1 = k; } });
    if (k1 < 0) { res.reason = 'no-service'; return res; }
    const cand = new Map(), add = (legs, dd) => { const pairs = legs.map(l => [dd.nodes[dd.pOff[l.p] + l.i], dd.nodes[dd.pOff[l.p] + l.j]]); const pp = rev ? pairs.reverse().map(([a, b]) => [b, a]) : pairs; const key = pp.map(p => p.join('-')).join('|'); if (cand.has(key)) return cand.get(key); const j = this.assemble(ctx, pp, mode); if (j) { j.score = this.score(j, mode, o); if (!cand.has(j.key)) cand.set(j.key, j); } return j; };
    let prevT = 30000; r1.tgt.forEach(([t, v], k) => { if (t < prevT && t < 30000) { prevT = t; add(R.unwind(r1, k + 1, v), d); } });
    // khoảng thời gian chấp nhận thêm để đổi lấy giá rẻ hơn
    const slack = Math.max(45, Math.min(150, Math.round((g - t0) * .75 + 30))), Tmax = g + slack, none = new Float32Array(net.nNodes).fill(Infinity), D0 = this.list(D);
    // giờ muộn nhất phải có mặt ở từng nút để tới đích không quá T: dò ngược tới tận giờ xuất phát, không dừng sớm khi đã chạm điểm đi
    const until = T => { const b = R.fastest(d._r ? d._r : d.reverse(), foot, D0, FLIP - T, none, { rounds: 8, bound: FLIP - t0 + 1 }), N = net.nNodes, L = new Int16Array(N), a = new Uint8Array(N).fill(99), q = new Uint8Array(N).fill(99); for (let v = 0; v < N; v++) { const m = Math.min(b.best[v], b.ready[v]); L[v] = m < 30000 ? FLIP - m : -1; }
      for (let r = b.R.length - 1; r >= 0; r--) { const { rdT, arT } = b.R[r]; for (let v = 0; v < N; v++) { if (rdT[v] < 30000) a[v] = r; if (arT && arT[v] < 30000) q[v] = r; } } return { t: L, a, q }; };
    const cxOf = M => new Set([...M.keys()].map(v => net.cx[net.sta[v >> 1]])), full = j => j.yen + NOFARE * j.fare.missing.length, cheapest = () => Math.min(...[...cand.values()].map(full)), cap = cheapest();
    const extra = this.fr.margin(new Set([...A.keys(), ...E.keys()].map(v => this.fr.netOf[v >> 1]))), top = Math.max(...[...cand.values()].map(j => j.score - o.vot * (g - t0)));
    let latest = until(Tmax); // ga nào tới sớm nhất cũng đã quá giờ muộn nhất thì không thể nằm trên đường đi
    const f1 = R.fastest(d, foot, src, t0, none, { rounds: 8, bound: Tmax + 1 }), ok = new Uint8Array(net.nNodes); for (let v = 0; v < net.nNodes; v++) ok[v] = Math.min(f1.best[v], f1.ready[v]) <= latest.t[v] ? 1 : 0;
    const LB = R.fareBound(cxOf(D), R.cxLinks(o.maxLink), Math.max(top, cap) + extra + o.yMaxYen + 1, o.kind, ok); let lb = Infinity; for (const c of cxOf(S)) lb = Math.min(lb, LB.B[0][c]);
    const st = res.stats = { lb, labels: 0, runs: 0, cut: false };
    const run = (budget, x) => { const m = R.fares(d, foot, src, t0, dst, latest, LB, budget, { rounds: 7, kind: o.kind, maxLabels: 150000, ...x }); st.labels += m.labels; st.runs++; st.cut ||= m.cut; return m; };
    const take = (m, y) => { // chỉ dựng lại những hành trình không thua hành trình khác về cả giờ, tiền và số lần đổi
      const front = []; m.dest.sort((a, b) => a[1] - b[1] || a[0] - b[0] || a[2] - b[2]);
      for (const x of m.dest) { if (front.length > 90) break; if (!front.some(z => z[0] <= x[0] && z[1] <= x[1] && z[2] <= x[2] && (!y || z[4] >= x[4]))) front.push(x); }
      for (const x of front) add(m.unwind(x[3]), d);
    };
    // 1. Rẻ nhất: dò nhanh để có một giá tốt, rồi dò chắc chắn với trần là giá đó. Quá nhiều nhánh thì dừng (st.cut = true).
    take(run(cap, { loose: true, tighten: true })); take(run(cheapest(), { tighten: true })); if (extra) take(run(cheapest() + extra, { loose: true }));
    // 2. Cân bằng: chỉ dò những nhánh còn có thể đạt điểm không kém điểm tốt nhất đang có, xét theo từng mốc giờ tới nơi.
    { const max = Math.min(...[...cand.values()].map(j => j.score)), last = Math.min(Tmax, t0 + Math.floor((max - cheapest()) / o.vot)), n = Math.max(1, Math.min(6, last - g)), by = [], keep = latest; let from = g;
      for (let i = 1; i <= n && from <= last; i++) { const T = i === n ? last : g + Math.floor((last - g) * i / n); if (T < from) continue; by.push({ ...until(T), cost: from - t0 }); from = T + 1; }
      latest = by[by.length - 1] || latest; take(run(max + 5 - o.vot * (g - t0), { score: { vot: o.vot, per: o.perTransfer, max: max + 5, by, walk: o.walkYen / kmh(o.speedKmh), out: this.far(D) } })); latest = keep; }
    // 3. Ưu tiên Yūrakuchō: gom thêm các đường có đi tuyến này trong giới hạn chấp nhận được.
    if (o.prefY) { const b = this.bests([...cand.values()], mode); if (Object.values(b).some(j => !j.useY)) take(run(Math.max(...Object.values(b).map(full)) + o.yMaxYen, { isY: l => l === this.Y, loose: true }), true); }
    const all = [...cand.values()]; if (!all.length) { res.reason = 'no-service'; return res; }
    st.cand = all.length; st.ms = Date.now() - T0;
    this.choose(res, all, mode, o); res.ok = true;
    const seen = new Map(); for (const c of CATS) { const j = res[c].j; if (!seen.has(j)) { this.deadline(ctx, j, mode); this.more(ctx, j); seen.set(j, 1); } }
    res.lastAny = this.lastAny(ctx); res.ctx = ctx; res.stats.msAll = Date.now() - T0;
    return res;
  }
  walkOnly(a, b, o) { const net = this.net, la = a.lat ?? net.sLat[a.sta], lo = a.lon ?? net.sLon[a.sta], m = Math.round(meters(la, lo, b.lat ?? net.sLat[b.sta], b.lon ?? net.sLon[b.sta]) * DETOUR); return { m, min: Math.ceil(m / kmh(o.speedKmh)) }; }

  // thứ tự so sánh của từng loại; bằng nhau hết thì theo mã hành trình để lần nào cũng ra cùng một kết quả
  orders(mode) {
    const time = j => mode.rev ? -j.depart : j.arrive, tie = (a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
    return { time, fastest: (a, b) => time(a) - time(b) || a.score - b.score || tie(a, b), cheapest: (a, b) => a.yen - b.yen || time(a) - time(b) || a.transfers - b.transfers || tie(a, b), balanced: (a, b) => a.score - b.score || a.transfers - b.transfers || tie(a, b) };
  }
  pool(all, c) { const k = c === 'fastest' ? all : all.filter(j => !j.fare.missing.length); return k.length ? k : all; }
  bests(all, mode) { const O = this.orders(mode), out = {}; for (const c of CATS) out[c] = this.pool(all, c).reduce((a, b) => O[c](a, b) <= 0 ? a : b); return out; }
  choose(res, all, mode, o) {
    const O = this.orders(mode), B = this.bests(all, mode);
    for (const c of CATS) {
      const best = B[c]; let j = best, pref = null;
      if (o.prefY) {
        const Ys = this.pool(all, c).filter(x => x.useY).sort(O[c]), ok = Ys.filter(x => x === best || !this.needless(x, best)), D = x => ({ dt: O.time(x) - O.time(best), dd: x.dur - best.dur, dy: x.yen - best.yen });
        if (best.useY) pref = { state: 'same' };
        else if (!ok.length) pref = { state: Ys.length ? 'shared' : 'none' }; // shared: đi tàu Fukutoshin chung đường với Yūrakuchō
        else { const y = ok.find(x => { const d = D(x); return d.dt <= o.yMaxMin && d.dy <= o.yMaxYen; }); if (y) { j = y; pref = { state: 'used', ...D(y), base: this.brief(best) }; } else pref = { state: 'skip', ...D(ok[0]), y: this.brief(ok[0]) }; }
      }
      res[c] = { j, pref };
    }
  }
  // các ga (thuộc tuyến l) mà hành trình đi qua
  onLine(j, l) { const { nodes, pOff } = this.tt, out = []; for (const r of j.rides) { const g = []; for (let q = r.i; q <= r.j; q++) { const s = nodes[pOff[r.p] + q] >> 1; if (this.net.line[s] === l) g.push(this.net.sta[s]); } if (g.length > 1) out.push(g); } return out; }
  /* Đổi sang tàu Yūrakuchō chỉ trong đoạn 和光市–池袋 trong khi đường tốt nhất đã đi tàu Fukutoshin trên chính đoạn đó:
     thêm một lần đổi tàu mà không được gì → không tính là "ưu tiên Yūrakuchō". */
  needless(y, best) { return y.transfers > best.transfers && this.onLine(y, this.Y).every(g => g.every(s => this.shared.has(s))) && this.onLine(best, this.F).some(g => g.filter(s => this.shared.has(s)).length > 1); }
  brief(j) { return { yen: j.yen, depart: j.depart, arrive: j.arrive, dur: j.dur, transfers: j.transfers }; }

  // --- giờ muộn nhất còn kịp: lần ngược từ chuyến cuối của chặng cuối qua từng lần đổi tàu
  deadline(ctx, j, mode) {
    const { day, o } = ctx, n = j.pairs.length, last = []; let t = END;
    for (let k = n - 1; k >= 0; k--) { const x = this.prev(day, ...j.pairs[k], t); if (!x) { j.last = null; return; } last.unshift(x); if (k) t = x.dep - j.links[k - 1].min; }
    const leave = last[0].dep - j.access.min; let margin = Infinity;
    for (let k = 0; k + 1 < n; k++) margin = Math.min(margin, last[k + 1].dep - last[k].arr - (j.links[k].min - (j.links[k].kind >= 2 ? o.buffer : 0)));
    j.last = { rides: last, leave, board: last[0].dep, arrive: last[n - 1].arr + j.egress.min, margin: Number.isFinite(margin) ? margin : null, advise: leave - o.safety };
  }
  // dù đi đường nào, phải rời chỗ này muộn nhất lúc mấy giờ để còn tới được trong đêm
  lastAny(ctx) {
    const { day, foot, A, E } = ctx, r = this.router.fastest(day.reverse(), foot, this.list(E), FLIP - END, this.vec(A), { rounds: 8 }); let g = 30000, k = -1; r.tgt.forEach(([t], i) => { if (t < g) { g = t; k = i; } });
    if (k < 0) return null; const dd = day.reverse(), legs = this.router.unwind(r, k + 1, r.tgt[k][1]).map(l => [dd.nodes[dd.pOff[l.p] + l.j], dd.nodes[dd.pOff[l.p] + l.i]]).reverse();
    const j = this.assemble(ctx, legs, { rev: true, t: END }); return j && { leave: j.depart, arrive: j.arrive, yen: j.yen, transfers: j.transfers, j };
  }
  // các chuyến sau cùng lộ trình
  more(ctx, j, n = 3) {
    const { day } = ctx; j.next = []; let t = j.rides[0].dep + 1;
    for (let i = 0; i < n; i++) {
      const r = []; let s = t; for (let k = 0; k < j.pairs.length; k++) { const x = this.next(day, ...j.pairs[k], s); if (!x) break; r.push(x); if (k < j.pairs.length - 1) s = x.arr + j.links[k].min; }
      if (r.length < j.pairs.length) break; const arr = r[r.length - 1].arr; let d = r[0].dep; let q = this.prev(day, ...j.pairs[0], j.pairs.length > 1 ? r[1].dep - j.links[0].min : arr); if (q && q.dep > d) { r[0] = q; d = q.dep; }
      j.next.push({ depart: d - j.access.min, board: d, arrive: arr + j.egress.min }); t = d + 1;
    }
  }
}
// giờ người dùng chọn → {date, t, rev} theo ngày khai thác
export function resolveWhen(mode, date, min) {
  if (mode === 'first') return { date, t: 180, rev: false };
  if (mode === 'last') return { date, t: END, rev: true };
  const s = serviceTime(date, min); return { date: s.date, t: s.min, rev: mode === 'arrive' };
}
export { addDays };
