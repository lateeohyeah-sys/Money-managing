// Tìm đường theo giờ tàu thật.
//  · fastest(): RAPTOR — giờ đến sớm nhất theo từng số lần đổi tàu.
//  · fares():   McRAPTOR nhiều tiêu chí (giờ đến, tiền vé, số lần đổi) với luật giá theo từng hãng.
// Cả hai chạy được trên giờ tàu xuôi hoặc bản soi gương (đi lùi từ giờ phải đến).
import { Heap } from './heap.js';
import { DETOUR } from './network.js';

const INF = 30000;

export class Router {
  constructor(net, tt, fares) { this.net = net; this.tt = tt; this.fr = fares; this.N = net.nNodes; this.foot = new Map(); }

  // mọi đường đi bộ giữa hai nút: trong khu ga + sang khu ga bên cạnh. Trả danh sách kề nén.
  footpaths({ speed, buffer, maxLink }) {
    const key = speed + '|' + buffer + '|' + maxLink; if (this.foot.has(key)) return this.foot.get(key);
    const net = this.net, to = [], mi = [], kd = [], me = [], off = new Uint32Array(this.N + 1), links = net.walkLinks(maxLink);
    for (let s = 0; s < net.nStops; s++) for (let d = 0; d < 2; d++) {
      const u = s * 2 + d; off[u] = to.length;
      const add = (v, m, k, x = 0) => { to.push(v); mi.push(m); kd.push(k); me.push(x); };
      const pair = (v, m, k) => { const q = net.near.get(u * 65536 + v); if (q !== undefined) add(v, 1, q); else add(v, m + buffer, k); };
      add(u, 1, 0);                       // cùng sân, chờ chuyến sau
      pair(u ^ 1, 2, 2);                  // sân chiều ngược lại
      for (let k = net.xOff[s]; k < net.xOff[s + 1]; k++) for (let e = 0; e < 2; e++) pair(net.xTo[k] * 2 + e, net.xMin[k], 2);
      for (const [o, m] of links[net.sta[s]]) { const w = Math.ceil(m * DETOUR / speed) + 4 + buffer; for (const v of net.staStops[o]) { add(v * 2, w, 3, Math.round(m * DETOUR)); add(v * 2 + 1, w, 3, Math.round(m * DETOUR)); } }
    }
    off[this.N] = to.length;
    const f = { off, to: Uint16Array.from(to), min: Uint8Array.from(mi, x => Math.min(x, 255)), kind: Uint8Array.from(kd), m: Uint16Array.from(me) };
    this.foot.set(key, f); return f;
  }

  /* RAPTOR. src: [[nút, phút]] ; t0: giờ bắt đầu; dst: Float32Array phút từ nút tới đích (Infinity nếu không).
     Trả { arr: giờ đến tốt nhất từng nút, best: [giờ đến đích theo từng vòng], … } để dựng lại hành trình. */
  fastest(day, foot, src, t0, dst, { rounds = 8, bound = INF } = {}) {
    const N = this.N, P = day.P, net = this.net, best = new Int16Array(N).fill(INF), ready = new Int16Array(N).fill(INF), R = [], tgt = [];
    let goal = bound, mark = [];
    const r0 = { rdT: new Int16Array(N).fill(INF), rdFrom: new Int32Array(N).fill(-1), arT: null };
    for (const [v, m] of src) { const t = t0 + m; if (t < r0.rdT[v]) { r0.rdT[v] = t; ready[v] = t; mark.push(v); } }
    R.push(r0); const first = new Uint8Array(P).fill(255);
    for (let k = 1; k <= rounds && mark.length; k++) {
      const prev = R[k - 1].rdT, ar = new Int16Array(N).fill(INF), pt = new Int16Array(N).fill(-1), tr = new Int32Array(N), bd = new Uint8Array(N), al = new Uint8Array(N);
      const q = [];
      for (const v of new Set(mark)) for (let x = day.nOff[v]; x < day.nOff[v + 1]; x++) { const p = day.nPat[x], i = day.nPos[x]; if (first[p] === 255) q.push(p); if (i < first[p]) first[p] = i; }
      const upd = [];
      for (const p of q) {
        const n = day.len[p], o = day.pOff[p], cnt = day.trips(p), base = day.base[p]; let trip = -1, b = 0; const i0 = first[p]; first[p] = 255;
        if (!cnt) continue;
        for (let i = i0; i < n; i++) {
          const v = day.nodes[o + i];
          if (trip >= 0) {
            const a = day.arr[base + trip * n + i];
            if (a < best[v] && a < goal && net.sta[v >> 1] !== net.sta[day.nodes[o + b] >> 1]) { best[v] = a; if (ar[v] === INF) upd.push(v); ar[v] = a; pt[v] = p; tr[v] = trip; bd[v] = b; al[v] = i; if (a + dst[v] < goal) goal = a + dst[v]; }
          }
          const r = prev[v];
          if (r < INF && i < n - 1 && (trip < 0 || r <= day.dep[base + (trip - 1) * n + i] || trip === 0 && false)) {
            if (trip === 0) continue;
            const f = day.first(p, i, r); if (f >= 0 && (trip < 0 || f < trip)) { trip = f; b = i; }
          }
        }
      }
      const rd = new Int16Array(N).fill(INF), rf = new Int32Array(N).fill(-1); mark = [];
      for (const u of upd) { const a = ar[u]; for (let x = foot.off[u]; x < foot.off[u + 1]; x++) { const v = foot.to[x], t = a + foot.min[x]; if (t < ready[v] && t < goal) { if (rd[v] === INF) mark.push(v); ready[v] = t; rd[v] = t; rf[v] = x + 1 > 0 ? u * 65536 + (x - foot.off[u]) : -1; } } }
      R.push({ rdT: rd, rdFrom: rf, arT: ar, pt, tr, bd, al });
      let g = INF, gv = -1; for (const u of upd) if (ar[u] + dst[u] < g) { g = ar[u] + dst[u]; gv = u; }
      tgt.push([g, gv]);
    }
    return { R, tgt, best, ready, foot, day };
  }
  // dựng lại các chặng của kết quả RAPTOR kết thúc ở vòng k tại nút v
  unwind(res, k, v) {
    const legs = [];
    for (; k > 0; k--) {
      const r = res.R[k]; const p = r.pt[v], i = r.bd[v], j = r.al[v], trip = r.tr[v]; const u = res.day.nodes[res.day.pOff[p] + i];
      const f = res.R[k - 1].rdFrom[u]; legs.push({ p, trip, i, j, from: u, to: v, via: f });
      if (k > 1) v = Math.floor(f / 65536); else v = u;
    }
    return legs.reverse();
  }

  /* Cận dưới tiền vé từ mỗi khu ga / mỗi (mạng, ga vé) tới đích, bỏ qua giờ tàu. Dijkstra tĩnh.
     free: các khu ga nối bộ được tới đích. */
  fareBound(freeCx, links, limit, kind) {
    const fr = this.fr, net = this.net, X = fr.nets.map(n => new Float32Array(n.n).fill(Infinity)), D = [new Map(), new Map(), new Map()], h = new Heap();
    const push = (c, m, v) => { if (v <= limit && v < (D[m].get(c) ?? Infinity)) { D[m].set(c, v); h.push(v, c * 3 + m); } };
    for (const c of freeCx) push(c, 0, 0);
    const F = [], done = new Set();
    while (h.size) {
      const s = h.pop(), K = h.lastKey, c = (s / 3) | 0, m = s % 3; if (K > D[m].get(c) || done.has(s)) continue; done.add(s);
      for (const [n, x] of fr.cxNodes.get(c) || []) {
        if (m === 1 && n !== fr.M || m === 2 && n !== fr.T) continue;
        const f = F[n] ||= fr.matrix(n, kind), sz = fr.nets[n].n, d = X[n];
        for (let y = 0, q = x * sz; y < sz; y++, q++) {
          if (y === x) { if (K < d[y]) d[y] = K; continue; }
          const v = K + f[q]; if (v >= d[y] || v > limit) continue; d[y] = v;
          for (const cc of fr.nodeCx[n][y]) { push(cc, 0, v); if (f[q] > 0) { if (n === fr.T) push(cc, 1, v - 70); else if (n === fr.M) push(cc, 2, v - 70); } }
        }
      }
      if (m === 0) for (const cc of links.get(c) || []) push(cc, 0, K);
    }
    return { X, D };
  }
  // khu ga ↔ khu ga đi bộ được
  cxLinks(maxLink) {
    if (this._cl && this._clMax === maxLink) return this._cl; const net = this.net, L = net.walkLinks(maxLink), M = new Map();
    for (let s = 0; s < net.nSta; s++) for (const [o] of L[s]) { const a = net.cx[s], b = net.cx[o]; (M.get(a) || M.set(a, new Set()).get(a)).add(b); (M.get(b) || M.set(b, new Set()).get(b)).add(a); }
    this._cl = M; this._clMax = maxLink; return M;
  }

  /* McRAPTOR theo tiền. latest: giờ muộn nhất còn kịp tại mỗi nút (từ RAPTOR lùi) để cắt nhánh.
     LB: kết quả fareBound; budget: trần tiền; wantY: phân biệt nhãn đã đi tuyến ưu tiên (isY(line)). */
  fares(day, foot, src, t0, dst, latest, LB, budget, { rounds = 7, kind = 0, isY = null, maxLabels = 400000 } = {}) {
    const fr = this.fr, net = this.net, N = this.N, F = fr.nets.map((_, i) => fr.matrix(i, kind)), sz = fr.nets.map(n => n.n);
    const { netOf, nodeOf } = fr, cx = net.cx, sta = net.sta, D0 = LB.D[0], DM = LB.D[1], DT = LB.D[2], LX = LB.X;
    // bể nhãn
    const lt = [], lf = [], ln = [], le = [], lg = [], lh = [], ll = [], lp = [], lk = [], lv = [], l1 = [], l2 = [];
    const mk = (t, f, n, e, g, hh, L, par, kindOf, v, a, b) => { lt.push(t); lf.push(f); ln.push(n); le.push(e); lg.push(g); lh.push(hh); ll.push(L); lp.push(par); lk.push(kindOf); lv.push(v); l1.push(a); l2.push(b); return lt.length - 1; };
    const A = new Array(N), Q = new Array(N), dest = []; let mark = new Map();
    // g: bit0 đã đi tuyến ưu tiên; bit1-2: phần vé có trả tiền ngay trước đó là của Metro (1) / Toei (2) / hãng khác (0); bit3 đã giảm 70 yên
    const pairOff = (g, n) => !(g & 8) && ((g >> 1 & 3) === 1 && n === fr.T || (g >> 1 & 3) === 2 && n === fr.M) ? 70 : 0;
    const shut = (f, n, e, nd, g) => { // rời mạng n ở ga vé nd → [tiền đã đóng, cờ mới]
      if (n < 0) return [f, g]; const x = F[n][e * sz[n] + nd]; if (!(x > 0)) return [f, g];
      const o = pairOff(g, n); return [f + x - o, (g & 9) | (o ? 8 : 0) | (n === fr.M ? 2 : n === fr.T ? 4 : 0)];
    };
    const here = (f, n, e, nd, g) => { if (n < 0) return f; const x = F[n][e * sz[n] + nd]; return x > 0 ? f + x - pairOff(g, n) : f; };
    const lbOpen = (f, n, e, g, c) => n < 0 ? f + (D0.get(c) ?? Infinity) : f + LX[n][e] - pairOff(g, n);
    const dom = (bag, t, hh, L, g) => { for (const x of bag) if (lt[x] <= t && lh[x] <= hh && ll[x] <= L && (lg[x] & 1) >= (g & 1)) return true; return false; };
    const put = (bag, x) => { let w = 0; for (const y of bag) if (!(lt[x] <= lt[y] && lh[x] <= lh[y] && ll[x] <= ll[y] && (lg[x] & 1) >= (lg[y] & 1))) bag[w++] = y; bag.length = w; bag.push(x); };
    const lbClosed = (c, last, used) => { const a = D0.get(c) ?? Infinity; if (used || !last) return a; return Math.min(a, (last === 1 ? DM : DT).get(c) ?? Infinity); };
    for (const [v, m] of src) {
      const t = t0 + m, L = D0.get(cx[sta[v >> 1]]) ?? Infinity; if (t > latest[v] || L > budget) continue;
      const bag = Q[v] ||= []; if (dom(bag, t, 0, L, 0)) continue; const x = mk(t, 0, -1, -1, 0, 0, L, -1, 0, v, 0, 0); put(bag, x); (mark.get(v) || mark.set(v, []).get(v)).push(x);
    }
    const first = new Uint8Array(day.P).fill(255); let cut = false;
    for (let k = 1; k <= rounds && mark.size; k++) {
      const q = [], fresh = new Map();
      for (const v of mark.keys()) for (let x = day.nOff[v]; x < day.nOff[v + 1]; x++) { const p = day.nPat[x], i = day.nPos[x]; if (first[p] === 255) q.push(p); if (i < first[p]) first[p] = i; }
      for (const p of q) {
        const n = day.len[p], o = day.pOff[p], base = day.base[p], i0 = first[p]; first[p] = 255; if (!day.trips(p)) continue;
        let B = []; // nhãn trên tàu: [chuyến, F, mạng, ga vào, cờ, cận dưới, nhãn cha, vị trí lên]
        for (let i = i0; i < n; i++) {
          const v = day.nodes[o + i], s = v >> 1, nt = netOf[s], nd = nodeOf[s], c = cx[sta[s]];
          for (const r of B) {
            // đổi hãng ngay trên tàu ở ga giáp ranh
            if (r[2] !== nt) { // ga giáp ranh lặp lại với tên của hãng sau: đóng vé hãng trước tại đúng ga này
              const prevS = day.nodes[o + i - 1] >> 1; [r[1], r[4]] = shut(r[1], r[2], r[3], nodeOf[prevS], r[4]);
              r[2] = nt; r[3] = nd; r[5] = lbOpen(r[1], nt, nd, r[4], c);
            }
          }
          if (B.length) {
            const bag = A[v] ||= [];
            for (const r of B) {
              const t = day.arr[base + r[0] * n + i]; if (t > latest[v] || r[5] > budget || sta[day.nodes[o + r[7]] >> 1] === sta[s] || (nt >= 0 && r[3] === nd)) continue;
              const hh = here(r[1], nt, r[3], nd, r[4]);
              if (dom(bag, t, hh, r[5], r[4])) continue;
              const x = mk(t, r[1], nt, r[3], r[4], hh, r[5], r[6], 1, v, p * 65536 + r[0], r[7] * 256 + i); put(bag, x); (fresh.get(v) || fresh.set(v, []).get(v)).push(x);
              const e = dst[v]; if (e < Infinity && hh <= budget) dest.push([t + e, hh, k, x]);
            }
          }
          const rd = mark.get(v);
          if (rd && i < n - 1) for (const x of rd) {
            if (lk[x] < 0) continue; const trip = day.first(p, i, lt[x]); if (trip < 0) continue;
            let f = lf[x], net2 = ln[x], e = le[x], g = lg[x];
            if (net2 < 0) { net2 = nt; e = nd; }
            if (isY && isY(net.line[s])) g |= 1;
            const L = lbOpen(f, nt, e, g, c); if (L > budget) continue;
            const hh = here(f, nt, e, nd, g); let bad = false;
            for (const r of B) if (r[0] <= trip && r[5] <= L && here(r[1], r[2], r[3], nd, r[4]) <= hh && (r[4] & 1) >= (g & 1)) { bad = true; break; }
            if (bad) continue;
            B = B.filter(r => !(trip <= r[0] && L <= r[5] && hh <= here(r[1], r[2], r[3], nd, r[4]) && (g & 1) >= (r[4] & 1)));
            B.push([trip, f, net2, e, g, L, x, i]);
          }
        }
      }
      mark = new Map(); if (lt.length > maxLabels) { cut = true; break; }
      for (const [u, xs] of fresh) for (const x of xs) {
        const nu = ln[x], su = u >> 1, du = nodeOf[su], t1 = lt[x], g1 = lg[x], [hcl, gcl] = shut(lf[x], nu, le[x], du, g1);
        if (!A[u].includes(x)) continue; // đã bị nhãn khác vượt
        for (let j = foot.off[u]; j < foot.off[u + 1]; j++) {
          const v = foot.to[j], t = t1 + foot.min[j]; if (t > latest[v]) continue; const sv = v >> 1, c = cx[sta[sv]];
          const cont = nu >= 0 && netOf[sv] === nu && (nodeOf[sv] === du || foot.kind[j] < 3 && c === cx[sta[su]] && (sta[sv] === sta[su] || fr.same[nu].has(du * 1000 + nodeOf[sv])) || fr.same[nu].has(du * 1000 + nodeOf[sv]));
          let f, n2, e, g, hh, L;
          if (cont) { f = lf[x]; n2 = nu; e = le[x]; g = g1; hh = here(f, nu, e, nodeOf[sv], g); L = ll[x]; }
          else { f = hcl; n2 = -1; e = -1; g = gcl; hh = f; L = f + lbClosed(c, (g >> 1) & 3, g & 8); }
          if (L > budget) continue; const bag = Q[v] ||= []; if (dom(bag, t, hh, L, g)) continue;
          const y = mk(t, f, n2, e, g, hh, L, x, 2, v, j, 0); put(bag, y); (mark.get(v) || mark.set(v, []).get(v)).push(y);
        }
      }
      for (const [v, xs] of mark) { const b = Q[v]; const w = xs.filter(x => b.includes(x)); if (w.length) mark.set(v, w); else mark.delete(v); }
    }
    return { dest, labels: lt.length, cut, unwind: x => { const legs = []; while (x >= 0) { if (lk[x] === 1) { const par = lp[x], a = l1[x], b = l2[x]; const p = Math.floor(a / 65536), i = b >> 8; legs.push({ p, trip: a % 65536, i, j: b & 255, from: day.nodes[day.pOff[p] + i], to: lv[x] }); x = par; } else x = lp[x]; } return legs.reverse(); } };
  }
}
