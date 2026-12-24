// Vét cạn xem có hành trình nào RẺ HƠN "Rẻ nhất" của app trong cùng khung giờ không.
// Dò tuần tự từng đoạn tàu chạy, mang theo mọi trạng thái vé (đang trong mạng nào, vào từ ga nào, đã đóng bao nhiêu).
// Viết riêng, không gọi tới raptor.js; giá cuối cùng tính lại bằng luật giá đầy đủ rồi mới kết luận.
export class Cheaper {
  constructor({ net, tt, fares, planner }, checker) { this.net = net; this.tt = tt; this.fr = fares; this.pl = planner; this.ck = checker; }
  mat(n) { const m = this.fr.matrix(n, 0); return m; }
  // cận dưới số tiền từ mỗi khu ga tới đích (bỏ qua giờ tàu), lặp tới khi không đổi.
  // on[c]: sắp lên tàu ở khu ga c; off[c]: vừa xuống tàu ở c, còn được đi bộ MỘT đoạn sang khu ga cạnh đó
  bound(E, maxLink, far) {
    const { net, fr } = this, nC = net.cx.reduce((a, b) => Math.max(a, b), 0) + 1, on = new Float64Array(nC).fill(Infinity), off = new Float64Array(nC).fill(Infinity), C = fr.nodeCx.map(a => a.map(s => [...s])), W = Array.from({ length: nC }, () => new Set()), wl = net.walkLinks(maxLink, far);
    for (let s = 0; s < net.nSta; s++) for (const [o] of wl[s]) { W[net.cx[s]].add(net.cx[o]); W[net.cx[o]].add(net.cx[s]); }
    for (const v of E.keys()) off[net.cx[net.sta[v >> 1]]] = 0;
    const X = fr.nets.map(n => new Float64Array(n.n).fill(Infinity)); let more = true;
    while (more) {
      more = false;
      for (let n = 0; n < fr.nets.length; n++) {
        const k = fr.nets[n].n, F = this.mat(n), H = Float64Array.from({ length: k }, (_, y) => Math.min(Infinity, ...C[n][y].map(c => off[c])));
        for (let x = 0; x < k; x++) { let b = X[n][x]; for (let y = 0; y < k; y++) if (y !== x) { const t = F[x * k + y] + H[y]; if (t < b) b = t; } if (b < X[n][x]) { X[n][x] = b; for (const c of C[n][x]) if (b < on[c]) { on[c] = b; more = true; } } }
      }
      for (let c = 0; c < nC; c++) { let b = Math.min(off[c], on[c]); for (const d of W[c]) if (on[d] < b) b = on[d]; if (b < off[c]) { off[c] = b; more = true; } }
    }
    return { on, off, X };
  }
  /* Tìm hành trình tốt hơn kết quả của app, hoặc null.
     Không có sc: rẻ hơn `max` yên, tới đích không muộn hơn tMax.  Có sc {vot, per, walk, g}: điểm "cân bằng" thấp hơn `max`.
     rev: t0, tMax là giờ soi gương (3000 − t), dò ngược từ đích về điểm đi. */
  find(bit, ctx, t0, tMax, max, { sc = null, rev = false, maxMs = 60000, check } = {}) {
    const { net, tt, fr, pl } = this, { foot, o } = ctx, A = rev ? ctx.E : ctx.A, E = rev ? ctx.A : ctx.E, c = rev ? this.ck.mirror(bit) : this.ck.conns(bit), { on: Von, off: Voff, X } = this.bound(E, o.maxLink, ctx.far), T0 = Date.now(), sp = o.speedKmh * 1000 / 60;
    const { netOf, nodeOf, M, T } = fr, F = fr.nets.map((n, i) => this.mat(i)), K = fr.nets.map(n => n.n), dn = new Set(fr.disc.flatMap(d => [d.a, d.b])), extra = 30; // extra: phần giảm giá cặp hãng còn có thể nhận
    // đóng vé mạng n từ ga e tới ga x. Trạng thái: f tiền đã đóng, n mạng đang ở trong, e ga vào, u đã giảm 70 yên, ln/le phần vé trước, h điểm phụ (đổi tàu, đi bộ)
    const close = (s, x) => { const { n, e } = s; if (n < 0) return s; const f = F[n][e * K[n] + x]; if (!(f > 0)) return { ...s, n: -1, e: -1 }; let off = 0, u = s.u; if (!u && (s.ln === M && n === T || s.ln === T && n === M)) { off = 70; u = 1; } else if (s.ln >= 0) for (const d of fr.disc) if (d.a === s.ln && d.b === n && d.A.has(s.le) && d.B.has(x) || d.b === s.ln && d.a === n && d.B.has(s.le) && d.A.has(x)) off = Math.max(off, d.yen); return { ...s, f: s.f + f - off, n: -1, e: -1, u, ln: n, le: dn.has(n) ? e : -1 }; };
    const low = (s, cx, just, t) => s.f + s.h + (s.n < 0 ? (just ? Voff : Von)[cx] : X[s.n][s.e]) - (s.u ? 0 : 70) - extra + (sc ? sc.vot * (Math.max(t, sc.g) - t0) : 0), key = s => s.n * 1e9 + s.e * 1e6 + (s.ln + 1) * 1e4 + (s.le + 1) * 2 + s.u + 5e9;
    const ready = Array.from({ length: net.nAll }, () => new Map()), got = Array.from({ length: net.nAll }, () => new Map()), on = new Map(), done = new Set(); let n = 0, best = null, checked = 0;
    const put = (map, s, t) => { const k = key(s), g = s.f + s.h, L = map.get(k); if (!L) { map.set(k, [[t, s]]); return true; } for (const [a, x] of L) if (a <= t && x.f + x.h <= g) return false; map.set(k, L.filter(([a, x]) => !(t <= a && g <= x.f + x.h)).concat([[t, s]])); return true; };
    const keep = (B, s, k) => { const y = B.get(k); if (!y || s.f + s.h < y.f + y.h) B.set(k, s); };
    for (const [v, x] of A) { const t = t0 + x.min, s = { f: 0, h: sc ? sc.walk * x.m / sp - sc.per : 0, n: -1, e: -1, u: 0, ln: -1, le: -1, from: null, v }; if (low(s, net.cx[net.sta[v >> 1]], false, t) < max) put(ready[v], s, t); }
    let lo = 0, hi = c.dep.length; while (lo < hi) { const m = (lo + hi) >> 1; if (c.dep[m] < t0) lo = m + 1; else hi = m; }
    for (let q = lo; q < c.dep.length && c.dep[q] < tMax; q++) {
      const id = c.trip[q], i = c.i[q], p = tt.tripPat[id], off = tt.pOff[p], iu = rev ? i + 1 : i, iw = rev ? i : i + 1, u = tt.run.nodes[off + iu], w = tt.run.nodes[off + iw], su = net.sta[u >> 1], sw = net.sta[w >> 1], dep = c.dep[q], arr = c.arr[q]; let B = on.get(id);
      if (ready[u].size) for (const L of ready[u].values()) for (const [t, s0] of L) {
        if (t > dep) continue; if (su === sw && netOf[u >> 1] !== netOf[w >> 1]) { // ga giáp ranh: vé bắt đầu từ hãng sau
          const s = s0.n >= 0 ? close(s0, nodeOf[u >> 1]) : s0; B ||= new Map(); const x = { ...s, h: s.h + (sc ? sc.per : 0), b: iu, st: su, from: s0, wait: 1 }; keep(B, x, key(x) + .5); continue; }
        const nn = netOf[u >> 1]; let s = s0; if (s.n >= 0 && s.n !== nn) s = close(s, nodeOf[u >> 1]); if (s.n < 0) s = { ...s, n: nn, e: nodeOf[u >> 1] };
        const x = { ...s, h: s.h + (sc ? sc.per : 0), b: iu, st: su, from: s0 }; if (low(x, net.cx[su], false, dep) >= max) continue; B ||= new Map(); keep(B, x, key(x));
      }
      if (!B) continue; const nn = netOf[w >> 1], nd = nodeOf[w >> 1], C2 = new Map(), cx = net.cx[sw];
      for (const x of B.values()) {
        n++; const diff = !x.wait && x.n !== nn, loop = !x.wait && x.e === (diff ? nodeOf[u >> 1] : nd); // loop: đi vòng rồi ra lại đúng ga đã vào, không hợp lệ
        const out = diff ? close(x, nodeOf[u >> 1]) : x; // xuống ngay ở ga giáp ranh: vẫn thuộc hãng cũ
        if (sw !== x.st && arr <= tMax && !loop && !x.wait) {
          const a = { ...out, wait: 0, v: w, ride: { id, p, i: Math.min(x.b, iw), j: Math.max(x.b, iw) }, from: x.from };
          if (low(a, cx, true, arr) < max && put(got[w], a, arr)) {
            const e = E.get(w); if (e && arr + e.min <= tMax) { const z = a.n >= 0 ? close(a, nd) : a; if (z.f + z.h - extra - 5 + (sc ? sc.walk * e.m / sp + sc.vot * (arr + e.min - t0) : 0) < max) { const r = []; for (let y = a; y; y = y.from) if (y.ride) r.unshift(y.ride); if (rev) r.reverse(); const k = r.map(y => y.p + ':' + y.i + ':' + y.j).join(); if (!done.has(k)) { done.add(k); checked++; const g = check(r); if (g && g.v < max - .5 && (!best || g.v < best.v)) best = { ...g, rides: r }; } } }
            for (let j = foot.off[w]; j < foot.off[w + 1]; j++) {
              const v = foot.to[j], t = arr + foot.min[j]; if (a.n >= 0 && (rev ? fr.back(v, w) && pl.cont(v, w, false) : fr.back(w, v) && pl.cont(w, v, false))) continue; const s = a.n >= 0 && pl.cont(w, v, false) ? a : a.n >= 0 ? close(a, nd) : a, y = { ...s, h: s.h + (sc ? sc.walk * foot.m[j] / sp : 0), from: a, ride: null, v }; if (t <= tMax && low(y, net.cx[net.sta[v >> 1]], false, t) < max) put(ready[v], y, t);
            }
          }
        }
        const z = x.wait ? { ...x, n: nn, e: nd, wait: 0 } : diff ? { ...out, n: nn, e: nd } : x; if (low(z, cx, false, arr) < max) keep(C2, z, key(z));
      }
      on.set(id, C2); if ((q & 1023) === 0 && Date.now() - T0 > maxMs) return { timeout: true, best, n };
    }
    return { best, n, checked, ms: Date.now() - T0 };
  }
}
