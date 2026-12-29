// Tìm đường theo giờ tàu thật.
//  · fastest(): RAPTOR — giờ đến sớm nhất theo từng số lần đổi tàu.
//  · fares():   McRAPTOR nhiều tiêu chí (giờ đến, tiền vé, số lần đổi) với luật giá theo từng hãng.
// Cả hai chạy được trên giờ tàu xuôi hoặc bản soi gương (đi lùi từ giờ phải đến).
import { Heap } from './heap.js';

const INF = 30000;

export class Router {
  constructor(net, tt, fares) { this.net = net; this.tt = tt; this.fr = fares; net.join(tt); fares.join(net); this.N = net.nAll; this.foot = new Map(); }

  // mọi đường đi bộ giữa hai nút: trong khu ga + sang khu ga bên cạnh. Trả danh sách kề nén.
  footpaths({ speed, buffer, maxLink, far = Infinity, stay = false }) { // stay: chỉ đổi tàu trong cùng một ga
    const key = [speed, buffer, maxLink, far, stay].join('|'); if (this.foot.has(key)) return this.foot.get(key);
    const net = this.net, to = [], mi = [], kd = [], me = [], off = new Uint32Array(this.N + 1), links = net.walkLinks(maxLink, far);
    for (let s = 0; s < net.nStops; s++) for (let d = 0; d < 2; d++) {
      const u = s * 2 + d; off[u] = to.length;
      const one = (v, m, k, x) => { to.push(v); mi.push(m); kd.push(k); me.push(x); }, add = (v, m, k, x = 0) => { one(v, m, k, x); for (const w of net.like.get(v) || []) one(w, m, k, x); };
      const pair = (v, m, k, x) => { const q = net.near.get(u * 65536 + v); if (q !== undefined) add(v, 1, q); else add(v, m + buffer, k, x); };
      add(u, net.pk.pSelf[u], 0);         // cùng tuyến cùng hướng, chờ chuyến sau (1 phút; 2–3 phút nếu hướng đó dùng nhiều sân)
      pair(u ^ 1, 2, 2);                  // sân chiều ngược lại
      for (let k = net.xOff[s]; k < net.xOff[s + 1]; k++) { const o = net.other(s, net.xTo[k]), m = o ? net.between(s, net.xTo[k]) : 0; if (!(o && stay) && m < far) for (let e = 0; e < 2; e++) pair(net.xTo[k] * 2 + e, net.xMin[k], 2, m); }
      if (!stay) for (const [o, m] of links[net.sta[s]]) { const w = Math.ceil(m / speed) + 4 + buffer; for (const v of net.staStops[o]) { add(v * 2, w, 3, m); add(v * 2 + 1, w, 3, m); } }
    }
    // xuống từ tàu chạy suốt: đi tiếp từ đúng chỗ tàu đứng
    for (let u = net.nNodes; u < this.N; u++) { off[u] = to.length; const b = net.phys[u]; if (net.orig[u] === b) continue; for (let x = off[b], e = off[b + 1]; x < e; x++) if (to[x] < net.nNodes) { to.push(to[x]); mi.push(mi[x]); kd.push(kd[x]); me.push(me[x]); } }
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

  /* Đường tới sớm nhất trong số các đường CÓ đi ít nhất một đoạn của tuyến isY, trả về vài chuỗi chặng (nhanh nhất, và ít đổi tàu hơn).
     Ba bước: tới chỗ lên tàu (res = fastest() tới mọi nút) → một chuyến có chạy qua tuyến đó → đi tiếp tới đích. */
  through(day, foot, res, t0, dst, isY, { bound = INF } = {}) {
    const net = this.net, N = this.N, Y = v => isY(net.line[v >> 1]), sta = v => net.sta[v >> 1], out = [];
    const memo = day._thr ||= new Map(); if (!memo.has(isY)) { const L = []; for (let p = 0; p < day.P; p++) { const o = day.pOff[p]; for (let i = 1; i < day.len[p]; i++) { const a = day.nodes[o + i - 1], b = day.nodes[o + i]; if (Y(a) && Y(b) && sta(a) !== sta(b)) { L.push(p); break; } } } memo.set(isY, L); }
    for (const most of [0, 1, 99]) { // số chuyến tối đa trước khi lên tàu tuyến đó
      const ready = new Int16Array(N).fill(INF), at = new Uint8Array(N); res.R.slice(0, most + 1).forEach(({ rdT }, k) => { for (let v = 0; v < N; v++) if (rdT[v] < ready[v]) { ready[v] = rdT[v]; at[v] = k; } });
      const ar = new Int16Array(N).fill(INF), leg = new Array(N), nx = new Map(); let goal = INF, gv = -1;
      for (const p of memo.get(isY)) {
        const n = day.len[p], o = day.pOff[p], base = day.base[p]; if (!day.trips(p)) continue; let a = -1, ab = 0, c = -1, cb = 0; // a: chuyến lên được, chưa qua tuyến; c: đã qua tuyến
        for (let i = 0; i < n; i++) {
          const v = day.nodes[o + i]; if (i && a >= 0 && (c < 0 || a < c)) { const u = day.nodes[o + i - 1]; if (Y(u) && Y(v) && sta(u) !== sta(v)) { c = a; cb = ab; } }
          if (c >= 0 && sta(v) !== sta(day.nodes[o + cb])) { const t = day.arr[base + c * n + i]; if (t < ar[v]) { ar[v] = t; leg[v] = { p, trip: c, i: cb, j: i, from: day.nodes[o + cb], to: v }; } }
          if (i < n - 1 && ready[v] < INF) { const f = day.first(p, i, ready[v]); if (f >= 0 && (a < 0 || f < a)) { a = f; ab = i; } }
        }
      }
      for (let u = 0; u < N; u++) if (ar[u] < bound) { if (ar[u] + dst[u] < goal) { goal = ar[u] + dst[u]; gv = u; } for (let x = foot.off[u]; x < foot.off[u + 1]; x++) { const v = foot.to[x], t = ar[u] + foot.min[x], z = nx.get(v); if (!z || t < z[0]) nx.set(v, [t, u]); } }
      const head = u => { const l = leg[u], k = at[l.from]; return [...(k ? this.unwind(res, k, Math.floor(res.R[k].rdFrom[l.from] / 65536)) : []), l]; }; if (gv >= 0 && goal < bound) out.push(head(gv));
      const r = this.fastest(day, foot, [...nx].map(([v, [t]]) => [v, t - t0]), t0, dst, { rounds: 5, bound: Math.min(bound, goal) }); let b = Math.min(bound, goal);
      r.tgt.forEach(([t, v], k) => { if (t < b) { b = t; const L = this.unwind(r, k + 1, v); out.push([...head(nx.get(L[0].from)[1]), ...L]); } });
    }
    return out;
  }

  /* Cận dưới tiền vé tới đích, bỏ qua giờ tàu (Dijkstra tĩnh đi lùi từ đích).
     B[m][khu ga]: sắp lên tàu; W[m][khu ga]: vừa xuống tàu, còn được đi bộ một đoạn; X[u][mạng][ga vé]: đang trong mạng, vào từ ga đó.
     m: phần vé vừa trả là của Metro (1) / Toei (2) / hãng khác (0), hoặc đã giảm 70 yên Metro ⇄ Toei rồi (3). u: đã giảm rồi (1) hay chưa (0).
     ok[nút]: nút còn kịp ghé qua (tới được sớm hơn giờ muộn nhất); ga nào không kịp thì bỏ khỏi đồ thị.
     Không cho đi bộ hai đoạn liền nhau: nếu cho, cả trung tâm Tokyo thành "miễn phí" và cận dưới vô dụng. */
  fareBound(freeCx, links, limit, kind, ok = null) {
    const fr = this.fr, nC = this._nC ||= this.net.cx.reduce((a, b) => Math.max(a, b), 0) + 1, { M, T } = fr, h = new Heap();
    const X = [0, 1].map(() => fr.nets.map(n => new Float32Array(n.n).fill(Infinity))), S = Array.from({ length: 8 }, () => new Float32Array(nC).fill(Infinity)); // m*2 + (0: B, 1: W)
    const push = (c, s, v) => { if (v < 0) v = 0; if (v <= limit && v < S[s][c]) { S[s][c] = v; h.push(v, c * 8 + s); } };
    for (const c of freeCx) for (let m = 0; m < 4; m++) push(c, m * 2 + 1, 0);
    // ga vé dùng được: để trống = mọi ga
    let use = null; if (ok) { use = fr.nets.map(n => new Uint8Array(n.n)); for (let s = 0; s < this.N / 2; s++) if ((ok[s * 2] || ok[s * 2 + 1]) && fr.netOf[s] >= 0) use[fr.netOf[s]][fr.nodeOf[s]] = 1; }
    const F = [];
    while (h.size) {
      const q = h.pop(), K = h.lastKey, c = q >> 3, s = q & 7, m = s >> 1; if (K > S[s][c]) continue;
      if (!(s & 1)) { push(c, s + 1, K); if (!m) { push(c, 2, K); push(c, 4, K); } for (const d of links.get(c) || []) push(d, s + 1, K); continue; }
      for (const [n, y] of fr.cxNodes.get(c) || []) {
        if (use && !use[n][y]) continue; const free = !!(fr.pass && fr.pass.get(n)), paid = m === 3 || m === (n === M ? 1 : n === T ? 2 : 0); if (!paid && !free) continue;
        const f = F[n] ||= fr.matrix(n, kind), sz = fr.nets[n].n, d = X[m === 3 ? 1 : 0][n], less = m === 3 ? (n === T ? 2 : n === M ? 4 : 0) : 0;
        if (paid && K > 0) for (const [b] of fr.cxNodes.get(c)) { const L = fr.mate[n].get(b); if (L) for (const [x, y2] of L) { const p = f[y * sz + x], v = K + p - y2; if (x === y || !(p > 0) || v > limit || use && !use[n][x]) continue; if (v < d[x]) d[x] = v; for (const a of fr.nodeCx[n][x]) { push(a, m === 3 ? 6 : 0, v); if (less) push(a, less, v - 70); } } } // còn phần vé sau của hãng kia → có thể được giảm giá cặp hãng
        for (let x = 0, q = y * sz; x < sz; x++, q++) {
          const p = f[q], v = K + p; if (x === y || v > limit || use && !use[n][x]) continue;
          if (p > 0) { if (!paid) continue; if (v < d[x]) d[x] = v; else if (!free) continue; for (const a of fr.nodeCx[n][x]) { push(a, m === 3 ? 6 : 0, v); if (less) push(a, less, v - 70); } }
          else { if (v < d[x]) d[x] = v; for (const a of fr.nodeCx[n][x]) push(a, m * 2, v); }
        }
      }
    }
    return { X, use, B: [S[0], S[2], S[4], S[6]], W: [S[1], S[3], S[5], S[7]] };
  }
  /* Vào mạng n từ ga a thì đắt hơn vào từ ga b nhiều nhất bao nhiêu? Chỉ xét những ga ra còn dùng được cho người vào từ b
     (nằm trong vùng kịp giờ và chưa vượt trần tiền). Tính dần, nhớ lại trong một lần dò. */
  diffs(F, sz, LB, budget) {
    const fr = this.fr, out = [], list = [], pool = this._dp ||= [], V = [];
    const exit = n => out[n] ||= Float32Array.from({ length: sz[n] }, (_, z) => { let b = Infinity; if (!LB.use || LB.use[n][z]) for (const c of fr.nodeCx[n][z]) b = Math.min(b, LB.W[0][c], LB.W[1][c], LB.W[2][c], LB.W[3][c]); return b; });
    return (n, a, b) => {
      const k = sz[n], v = V[n] ||= (pool[n] ||= new Float32Array(k * k)).fill(NaN), i = a * k + b; let r = v[i]; if (r === r) return r; r = -Infinity;
      const f = F[n], L = (list[n] ||= new Map()); let Z = L.get(b); if (!Z) { const e = exit(n), q = []; for (let z = 0; z < k; z++) if (z !== b && f[b * k + z] + e[z] <= budget) q.push(z); L.set(b, Z = Int16Array.from(q)); }
      for (let x = 0; x < Z.length; x++) { const z = Z[x], d = f[a * k + z] - f[b * k + z]; if (d > r) r = d; } return v[i] = r;
    };
  }
  // khu ga ↔ khu ga đi bộ được
  cxLinks(maxLink, far = Infinity) {
    const key = maxLink + '|' + far; this._cl ||= new Map(); if (this._cl.has(key)) return this._cl.get(key); const net = this.net, L = net.walkLinks(maxLink, far), M = new Map();
    for (let s = 0; s < net.nSta; s++) for (const [o] of L[s]) { const a = net.cx[s], b = net.cx[o]; (M.get(a) || M.set(a, new Set()).get(a)).add(b); (M.get(b) || M.set(b, new Set()).get(b)).add(a); }
    this._cl.set(key, M); return M;
  }

  /* McRAPTOR theo tiền: mọi hành trình không quá `rounds` chuyến, tới đích trước giờ cho phép, giá không quá `budget`.
     LB: kết quả fareBound; isY(line): tuyến ưu tiên (cờ bật khi tàu chạy qua một đoạn của tuyến đó, kể cả tàu chạy thẳng từ tuyến khác sang); rev: day là bản soi gương.
     latest = {t: giờ muộn nhất còn kịp, a: số chuyến ít nhất còn phải đi khi vừa xuống tàu ở nút đó, q: … khi sắp lên tàu}.
     score {vot, per, max, by, walk, out}: chỉ giữ nhánh còn có thể đạt điểm "cân bằng" ≤ max; quãng đi bộ (walk yên mỗi mét) được cộng vào tiền của nhánh, out[nút] = mét đi bộ từ nút tới đích; by = các mốc giờ tới đích tăng dần {t, a, q, cost: số phút tối thiểu nếu tới trong mốc đó}.
     walk {yen, out}: cũng cộng quãng đi bộ vào tiền như thế mà không chấm điểm: để đường ít đi bộ không bị một đường rẻ hơn vài yên nhưng đi bộ nhiều hơn che mất.
     Một nhánh chỉ bị bỏ khi nhánh khác không tệ hơn nó ở MỌI cách đi tiếp (xem beats), nên giá rẻ nhất tìm được là rẻ nhất thật.
     tighten: chỉ cần giá rẻ nhất, nên tới được đích lần nào thì hạ trần tiền xuống giá đó.
     loose: so sánh gọn hơn (giờ, giá nếu ra ngay, cận dưới) – nhanh, dùng để gom thêm ứng viên cho ưu tiên Yūrakuchō. */
  fares(day, foot, src, t0, dst, need, LB, budget, { rounds = 7, kind = 0, isY = null, rev = false, maxLabels = 400000, score = null, walk = null, loose = false, tighten = false } = {}) {
    const { t: latest, a: needA, q: needQ } = need, fr = this.fr, net = this.net, N = this.N, F = fr.nets.map((_, i) => fr.matrix(i, kind)), F0 = fr.nets.map((_, i) => fr.pass && fr.pass.get(i) ? fr.plain(i, kind) : F[i]), sz = fr.nets.map(n => n.n), DF = this.diffs(F, sz, LB, budget);
    const { netOf, nodeOf, M: nM, T: nT, most, pairAt } = fr, cx = net.cx, sta = net.sta, { B: LBb, X: [X0, X1] } = LB;
    // bể nhãn: giờ, tiền đã đóng, mạng đang ở trong, ga vé đã vào, cờ, phần vé trước (để giảm giá cặp hãng), giá nếu ra ngay, cận dưới, cha, loại, nút, 2 số phụ
    const lt = [], lf = [], ln = [], le = [], lg = [], lw = [], lh = [], ll = [], lp = [], lk = [], lv = [], l1 = [], l2 = [];
    const mk = (t, f, n, e, g, w, hh, L, par, kindOf, v, a, b) => { lt.push(t); lf.push(f); ln.push(n); le.push(e); lg.push(g); lw.push(w); lh.push(hh); ll.push(L); lp.push(par); lk.push(kindOf); lv.push(v); l1.push(a); l2.push(b); return lt.length - 1; };
    const A = new Array(N), Q = new Array(N), dest = []; let mark = new Map(), over = Infinity;
    // cờ g: bit0 đã đi tuyến ưu tiên; bit1-2: phần vé có trả tiền ngay trước đó là của Metro (1) / Toei (2) / hãng khác (0); bit3 đã giảm 70 yên
    // w: (mạng*1000 + ga vào + 1) của phần vé có trả tiền ngay trước đó nếu nó có thể được giảm giá cặp hãng, 0 nếu không
    const pairOff = (g, n) => !(g & 8) && ((g >> 1 & 3) === 1 && n === nT || (g >> 1 & 3) === 2 && n === nM) ? 70 : 0;
    const wMost = w => w ? most[Math.floor((w - 1) / 1000)][(w - 1) % 1000] : 0;
    const cut2 = (w, n, nd) => { let b = 0; for (const [m, B, y] of pairAt[Math.floor((w - 1) / 1000)].get((w - 1) % 1000)) if (m === n && y > b && B.has(nd)) b = y; return b; };
    const here = (f, n, e, nd, g, w) => { if (n < 0) return f; const q = e * sz[n] + nd, x = F[n][q]; return x > 0 ? f + x - pairOff(g, n) - (w && F0[n][q] === x ? cut2(w, n, nd) : 0) : f; };
    let sf = 0, sg = 0, sw = 0; // kết quả của shut: rời mạng n ở ga vé nd → tiền đã đóng, cờ, phần vé trước
    const shut = (f, n, e, nd, g, w) => {
      sf = f; sg = g; sw = w; if (n < 0) return; const q = e * sz[n] + nd, x = F[n][q]; if (!(x > 0)) return; const o = pairOff(g, n), own = F0[n][q] === x;
      sf = f + x - o - (w && own ? cut2(w, n, nd) : 0); sg = (g & 9) | (o ? 8 : 0) | (n === nM ? 2 : n === nT ? 4 : 0); sw = own && most[n][e] ? n * 1000 + e + 1 : 0;
    };
    const wAt = (w, n) => { let b = 0; if (w) for (const [m, , y] of pairAt[Math.floor((w - 1) / 1000)].get((w - 1) % 1000)) if (m === n && y > b) b = y; return b; }; // giảm nhiều nhất nếu phần vé kế tiếp thuộc mạng n
    const wCx = (w, c) => { let b = 0; if (w) for (const [n] of fr.cxNodes.get(c) || []) b = Math.max(b, wAt(w, n)); return b; };
    const lbShut = (f, g, w, c) => { const b = LBb[g & 8 ? 3 : g >> 1 & 3][c]; return b > 0 ? f + b - wCx(w, c) : f; };
    const lbOpen = (f, n, e, g, w) => (g & 8 ? f + X1[n][e] : pairOff(g, n) ? Math.min(f + X0[n][e], f - 70 + X1[n][e]) : f + X0[n][e]) - wAt(w, n);
    // y có thể còn được giảm giá mà x thì không?
    const pen = (gx, wx, gy, wy, n) => (wy && wy !== wx ? wMost(wy) : 0) + (gy & 8 ? 0 : gx & 8 ? 70 : (n < 0 || n === nM || n === nT) && (gy >> 1 & 3) && (gx >> 1 & 3) !== (gy >> 1 & 3) ? 70 : 0);
    // cùng chỗ, x tới không muộn hơn y: đi tiếp kiểu gì thì x cũng không đắt hơn y?
    const beats = loose ? (fx, nx, ex, gx, wx, hx, Lx, fy, ny, ey, gy, wy, hy, Ly) => (gx & 1) >= (gy & 1) && hx <= hy && Lx <= Ly
      : (fx, nx, ex, gx, wx, hx, Lx, fy, ny, ey, gy, wy) => {
        if ((gx & 1) < (gy & 1)) return false;
        if (ny < 0) return (nx < 0 ? fx + pen(gx, wx, gy, wy, -1) : hx + wMost(wy) + (gy & 8 ? 0 : 70)) <= fy;
        return nx === ny && fx + pen(gx, wx, gy, wy, nx) + (ex === ey ? 0 : DF(nx, ex, ey) + most[nx][ey]) <= fy;
      };
    const dom = (bag, t, f, n, e, g, w, hh, L) => { for (const x of bag) if (lt[x] <= t && beats(lf[x], ln[x], le[x], lg[x], lw[x], lh[x], ll[x], f, n, e, g, w, hh, L)) return true; return false; };
    const put = (bag, x) => { let k = 0; const t = lt[x]; for (const y of bag) if (!(t <= lt[y] && beats(lf[x], ln[x], le[x], lg[x], lw[x], lh[x], ll[x], lf[y], ln[y], le[y], lg[y], lw[y], lh[y], ll[y]))) bag[k++] = y; bag.length = k; bag.push(x); };
    const later = (v, x) => { (mark.get(v) || mark.set(v, []).get(v)).push(x); };
    const tooMuch = L => { if (L <= budget) return false; if (L < over) over = L; return true; };
    // cận dưới của điểm: với từng mốc giờ tới đích còn kịp, tính thời gian ít nhất + số chuyến ít nhất. x: số chuyến đã đi; on: sắp lên tàu (true) hay vừa xuống (false)
    const low = score ? (L, t, v, x, on) => { for (const b of score.by) if (t <= b.t[v] && L + score.vot * b.cost + score.per * (x + (on ? b.q : b.a)[v] - 1) <= score.max) return false; return true; } : () => false;
    const wy = walk ? walk.yen : score ? score.walk : 0, out = (walk || score)?.out;
    for (const [v, m, far] of src) {
      const t = t0 + m, f = wy * far, L = f + LBb[0][cx[sta[v >> 1]]]; if (t > latest[v] || tooMuch(L) || low(L, t, v, 0, true)) continue;
      const bag = Q[v] ||= []; if (dom(bag, t, f, -1, -1, 0, 0, f, L)) continue; const x = mk(t, f, -1, -1, 0, 0, f, L, -1, 0, v, 0, 0); put(bag, x); later(v, x);
    }
    const first = new Uint8Array(day.P).fill(255); let cut = false;
    for (let k = 1; k <= rounds && mark.size && !cut; k++) {
      const q = [], fresh = new Map();
      for (const v of mark.keys()) for (let x = day.nOff[v]; x < day.nOff[v + 1]; x++) { const p = day.nPat[x], i = day.nPos[x]; if (first[p] === 255) q.push(p); if (i < first[p]) first[p] = i; }
      for (const p of q) {
        const n = day.len[p], o = day.pOff[p], base = day.base[p], i0 = first[p]; first[p] = 255; if (!day.trips(p) || cut) continue;
        let B = []; // người trên tàu: [chuyến, tiền đã đóng, mạng, ga vào, cờ, phần vé trước, cận dưới, nhãn cha, vị trí lên]
        for (let i = i0; i < n; i++) {
          const v = day.nodes[o + i], s = v >> 1, nt = netOf[s], nd = nodeOf[s];
          if (isY && i && B.length && isY(net.line[s])) { const u = day.nodes[o + i - 1] >> 1; if (isY(net.line[u]) && sta[u] !== sta[s]) for (const r of B) r[4] |= 1; }
          for (const r of B) if (r[2] !== nt) { // đổi hãng ngay trên tàu ở ga giáp ranh: đóng vé hãng trước tại đúng ga này
            const G = fr.gate(day.nodes[o + i - 1] >> 1, s), e = G ? G[1] : nd; // G: lướt qua ga giáp ranh không dừng
            shut(r[1], r[2], r[3], G ? G[0] : nodeOf[day.nodes[o + i - 1] >> 1], r[4], r[5]); r[1] = sf; r[4] = sg; r[5] = sw; r[2] = nt; r[3] = e; r[6] = lbOpen(sf, nt, e, sg, sw);
          }
          if (B.length) {
            const bag = A[v] ||= [];
            for (const r of B) {
              const t = day.arr[base + r[0] * n + i]; if (t > latest[v] || k + needA[v] > rounds || sta[day.nodes[o + r[8]] >> 1] === sta[s] || r[3] === nd || tooMuch(r[6]) || low(r[6], t, v, k, false)) continue;
              const hh = here(r[1], nt, r[3], nd, r[4], r[5]); if (dom(bag, t, r[1], nt, r[3], r[4], r[5], hh, r[6])) continue;
              const x = mk(t, r[1], nt, r[3], r[4], r[5], hh, r[6], r[7], 1, v, p * 65536 + r[0], r[8] * 256 + i); put(bag, x); (fresh.get(v) || fresh.set(v, []).get(v)).push(x);
              const e = dst[v]; if (e < Infinity && hh <= budget) { dest.push([t + e, wy ? hh + wy * out[v] : hh, k, x, r[4] & 1]); if (tighten) budget = hh; }
            }
          }
          const rd = mark.get(v);
          if (rd && i < n - 1) for (const x of rd) {
            const trip = day.first(p, i, lt[x]); if (trip < 0) continue; const f = lf[x], g = lg[x], w = lw[x]; let e = le[x]; if (ln[x] < 0) e = nd;
            const L = lbOpen(f, nt, e, g, w); if (tooMuch(L) || low(L, day.dep[base + trip * n + i], v, k - 1, true)) continue; const hh = loose ? here(f, nt, e, nd, g, w) : 0; let bad = false;
            for (const r of B) if (r[0] <= trip && beats(r[1], r[2], r[3], r[4], r[5], loose ? here(r[1], nt, r[3], nd, r[4], r[5]) : 0, r[6], f, nt, e, g, w, hh, L)) { bad = true; break; }
            if (bad) continue; B = B.filter(r => !(trip <= r[0] && beats(f, nt, e, g, w, hh, L, r[1], r[2], r[3], r[4], r[5], loose ? here(r[1], nt, r[3], nd, r[4], r[5]) : 0, r[6]))); B.push([trip, f, nt, e, g, w, L, x, i]);
          }
        }
        if (lt.length > maxLabels) cut = true;
      }
      mark = new Map(); if (cut) break;
      for (const [u, xs] of fresh) { const alive = new Set(A[u]); for (const x of xs) {
        if (!alive.has(x)) continue; const nu = ln[x], su = u >> 1, du = nodeOf[su], t1 = lt[x], cu = cx[sta[su]]; shut(lf[x], nu, le[x], du, lg[x], lw[x]); const cf = sf, cg = sg, cw = sw;
        for (let j = foot.off[u]; j < foot.off[u + 1]; j++) {
          const v = foot.to[j], t = t1 + foot.min[j]; if (t > latest[v] || k + needQ[v] > rounds) continue; const sv = v >> 1, c = cx[sta[sv]];
          const cont = nu >= 0 && netOf[sv] === nu && (nodeOf[sv] === du || foot.kind[j] < 3 && c === cu && (sta[sv] === sta[su] || fr.same[nu].has(du * 1000 + nodeOf[sv])) || fr.same[nu].has(du * 1000 + nodeOf[sv]));
          if (cont && (rev ? fr.back(v, u) : fr.back(u, v))) continue; // quay đầu trong cùng một hãng: không được tính là một vé, nên không bao giờ rẻ
          const f = (cont ? lf[x] : cf) + wy * foot.m[j], n2 = cont ? nu : -1, e = cont ? le[x] : -1, g = cont ? lg[x] : cg, w = cont ? lw[x] : cw, L = cont ? lbOpen(f, nu, e, g, w) : lbShut(f, g, w, c); if (tooMuch(L) || low(L, t, v, k, true)) continue;
          const bag = Q[v] ||= [], hh = cont ? here(f, nu, e, nodeOf[sv], g, w) : f; if (dom(bag, t, f, n2, e, g, w, hh, L)) continue; const y = mk(t, f, n2, e, g, w, hh, L, x, 2, v, j, 0); put(bag, y); later(v, y);
        }
      } }
      for (const [v, xs] of mark) { const b = new Set(Q[v]), w = xs.filter(x => b.has(x)); if (w.length) mark.set(v, w); else mark.delete(v); }
    }
    return { dest, labels: lt.length, cut, over, unwind: x => { const legs = []; while (x >= 0) { if (lk[x] === 1) { const a = l1[x], b = l2[x], p = Math.floor(a / 65536), i = b >> 8; legs.push({ p, trip: a % 65536, i, j: b & 255, from: day.nodes[day.pOff[p] + i], to: lv[x] }); } x = lp[x]; } return legs.reverse(); } };
  }
}
