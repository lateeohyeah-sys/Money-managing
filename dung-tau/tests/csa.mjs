// Máy kiểm tra độc lập: dò tuần tự từng đoạn tàu chạy (Connection Scan) để biết giờ đến sớm nhất tuyệt đối.
// Không dùng lại dòng nào của bộ tìm đường trong js/engine/raptor.js; chỉ chung bảng giờ và bảng đi bộ.
export class Checker {
  constructor(net, tt, isPaid) { this.net = net; this.tt = tt; this.isPaid = isPaid; this.day = new Map(); }
  conns(bit) {
    if (this.day.has(bit)) return this.day.get(bit);
    const { tt } = this, T = [], I = [], D = [], A = [], bad = tt.desc.map(d => d.some(l => this.isPaid(l.type)));
    for (let id = 0; id < tt.start.length; id++) { if (!(tt.pk.mask[id] & bit) || bad[tt.pk.desc[id]]) continue; const x = tt.times(id), n = tt.len[tt.tripPat[id]]; for (let i = 0; i + 1 < n; i++) { T.push(id); I.push(i); D.push(x[2 * i + 1]); A.push(x[2 * i + 2]); } }
    const ord = Uint32Array.from(D.keys()).sort((a, b) => D[a] - D[b] || T[a] - T[b] || I[a] - I[b]), pick = (X, C) => C.from(ord, k => X[k]);
    const c = { trip: pick(T, Uint32Array), i: pick(I, Uint8Array), dep: pick(D, Int16Array), arr: pick(A, Int16Array) }; this.day.set(bit, c); return c;
  }
  // bản soi gương (t' = 3000 − t), để kiểm tra kiểu "đến trước giờ…"
  mirror(bit) { const k = 'r' + bit; if (this.day.has(k)) return this.day.get(k); const c = this.conns(bit), n = c.dep.length, ord = Uint32Array.from({ length: n }, (_, i) => i).sort((a, b) => c.arr[b] - c.arr[a] || c.trip[a] - c.trip[b] || c.i[b] - c.i[a]), r = { trip: Uint32Array.from(ord, i => c.trip[i]), i: Uint8Array.from(ord, i => c.i[i]), dep: Int16Array.from(ord, i => 3000 - c.arr[i]), arr: Int16Array.from(ord, i => 3000 - c.dep[i]) }; this.day.set(k, r); return r; }
  /* giờ đến sớm nhất: A, E là Map nút → {min} (đi bộ từ điểm xuất phát / tới điểm đến), foot là bảng đổi tàu */
  earliest(bit, A, E, foot, t0, limit = 32000) {
    const { net, tt } = this, c = this.conns(bit), ready = new Int32Array(net.nAll).fill(1e6), on = new Map(); let best = 1e6;
    for (const [v, x] of A) ready[v] = Math.min(ready[v], t0 + x.min);
    let lo = 0, hi = c.dep.length; while (lo < hi) { const m = (lo + hi) >> 1; if (c.dep[m] < t0) lo = m + 1; else hi = m; }
    for (let k = lo; k < c.dep.length && c.dep[k] < Math.min(best, limit); k++) {
      const id = c.trip[k], i = c.i[k], o = tt.pOff[tt.tripPat[id]], u = tt.run.nodes[o + i], v = tt.run.nodes[o + i + 1]; let b = on.get(id);
      if (b === undefined) { if (ready[u] > c.dep[k]) continue; b = net.sta[u >> 1]; on.set(id, b); }
      if (net.sta[v >> 1] === b) { if (net.sta[u >> 1] === b) on.set(id, b); continue; } // chưa rời khỏi ga lên tàu
      const a = c.arr[k], e = E.get(v); if (e && a + e.min < best) best = a + e.min;
      for (let x = foot.off[v]; x < foot.off[v + 1]; x++) { const w = foot.to[x], t = a + foot.min[x]; if (t < ready[w]) ready[w] = t; }
    }
    return best;
  }
}
// số ngẫu nhiên có hạt giống, để lần nào chạy cũng ra đúng những câu hỏi đó
export const rng = s => () => { s |= 0; s = s + 0x6d2b79f5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
