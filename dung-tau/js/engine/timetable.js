// Giờ tàu: giải nén mọi chuyến tàu theo loại ngày, sẵn cho thuật toán tìm đường.
// "Nút" = ga×tuyến × hướng (stop*2 + dir). Giờ là phút tính từ 0:00 của ngày khai thác; sau nửa đêm ≥ 1440.

export const FLIP = 3000; // giờ ngược: t' = FLIP - t

export class Timetable {
  constructor(pk, nNodes) {
    this.pk = pk; this.names = pk.meta.names;
    this.numbers = pk.meta.numbers ? pk.meta.numbers.split('\n') : null;
    const P = this.P = pk.plen.length; this.nNodes = nNodes;
    this.pOff = new Uint32Array(P + 1); this.tOff = new Uint32Array(P + 1); this.bOff = new Uint32Array(P + 1);
    for (let p = 0; p < P; p++) {
      this.pOff[p + 1] = this.pOff[p] + pk.plen[p]; this.tOff[p + 1] = this.tOff[p] + pk.ptrips[p];
      this.bOff[p + 1] = this.bOff[p] + pk.pprofs[p] * 2 * (pk.plen[p] - 1);
    }
    this.nodes = pk.pstops; this.len = pk.plen;
    this.start = new Uint16Array(pk.start.length);
    this.tripPat = new Uint16Array(pk.start.length);
    for (let p = 0; p < P; p++) { let s = 0; for (let t = this.tOff[p]; t < this.tOff[p + 1]; t++) { s = t === this.tOff[p] ? pk.start[t] : s + pk.start[t]; this.start[t] = s; this.tripPat[t] = p; } }
    // mô tả từng chặng của chuyến: tuyến, loại tàu, hướng, tên, ga cuối hiển thị
    this.desc = []; let q = 0;
    for (const n of pk.dcount) { const a = []; for (let i = 0; i < n; i++) { const [i0, line, type, dir, nm, k] = pk.dlegs.subarray(q, q + 6); a.push({ i0, line, type, dir, name: nm, dest: Array.from(pk.dlegs.subarray(q + 6, q + 6 + k)) }); q += 6 + k; } this.desc.push(a); }
    Object.assign(this, this.index(this.nodes, nNodes)); this.run = this; // run: bản dùng để tìm đường (xem Network.join)
    this.days = new Map();
  }
  // nút → các (mẫu, vị trí)
  index(nodes, n) {
    const nOff = new Uint32Array(n + 1), nPat = new Uint16Array(nodes.length), nPos = new Uint8Array(nodes.length);
    for (let i = 0; i < nodes.length; i++) nOff[nodes[i] + 1]++;
    for (let i = 0; i < n; i++) nOff[i + 1] += nOff[i];
    const at = nOff.slice(); for (let p = 0; p < this.P; p++) for (let i = 0; i < this.len[p]; i++) { const k = at[nodes[this.pOff[p] + i]]++; nPat[k] = p; nPos[k] = i; }
    return { nOff, nPat, nPos };
  }
  // giờ của một chuyến: [đến, đi, đến, đi, …]
  times(trip) {
    const p = this.tripPat[trip], n = this.len[p], np = this.pk.pprofs[p], pr = this.pk.prof[trip], b = this.bOff[p] + pr, by = this.pk.pbytes;
    const out = new Int16Array(2 * n); let t = this.start[trip]; out[0] = out[1] = t;
    for (let i = 1; i < n; i++) { t += by[b + (2 * i - 2) * np]; out[2 * i] = t; t += by[b + (2 * i - 1) * np]; out[2 * i + 1] = t; }
    return out;
  }
  legAt(trip, i) { const d = this.desc[this.pk.desc[trip]]; let k = 0; while (k + 1 < d.length && d[k + 1].i0 <= i) k++; return d[k]; }
  // bit: 1 ngày thường, 2 thứ bảy, 4 chủ nhật/lễ. paid(type) = true nếu loại tàu phải mua thêm vé
  day(bit, allowPaid, paid) {
    const key = bit * 2 + (allowPaid ? 1 : 0); let d = this.days.get(key);
    if (!d) this.days.set(key, d = new Day(this, bit, allowPaid ? null : paid));
    return d;
  }
}

export class Day {
  constructor(tt, bit, paid) {
    this.tt = tt; this.bit = bit; this.rev = false;
    this.P = tt.P; this.pOff = tt.pOff; this.len = tt.len; const { nodes, nOff, nPat, nPos } = tt.run; Object.assign(this, { nodes, nOff, nPat, nPos });
    const { mask, desc } = tt.pk, bad = tt.desc.map(d => paid ? d.some(l => paid(l.type)) : false);
    const ids = []; this.tStart = new Uint32Array(tt.P + 1); this.base = new Uint32Array(tt.P + 1); let ev = 0;
    for (let p = 0; p < tt.P; p++) {
      for (let t = tt.tOff[p]; t < tt.tOff[p + 1]; t++) if (mask[t] & bit && !bad[desc[t]]) ids.push(t);
      this.tStart[p + 1] = ids.length; ev += (ids.length - this.tStart[p]) * tt.len[p]; this.base[p + 1] = ev;
    }
    this.ids = Uint32Array.from(ids); this.arr = new Int16Array(ev); this.dep = new Int16Array(ev);
    const by = tt.pk.pbytes; let o = 0;
    for (let p = 0; p < tt.P; p++) {
      const n = tt.len[p], np = tt.pk.pprofs[p];
      for (let k = this.tStart[p]; k < this.tStart[p + 1]; k++) {
        const id = this.ids[k]; let t = tt.start[id], b = tt.bOff[p] + tt.pk.prof[id];
        this.arr[o] = this.dep[o] = t; o++;
        for (let i = 1; i < n; i++) { t += by[b]; b += np; this.arr[o] = t; t += by[b]; b += np; this.dep[o] = t; o++; }
      }
    }
  }
  trips(p) { return this.tStart[p + 1] - this.tStart[p]; }
  // bản soi gương: chạy ngược thời gian, dùng cho "đến trước giờ…" và "chuyến cuối"
  reverse() {
    if (this._r) return this._r;
    const r = Object.create(Day.prototype), tt = this.tt; r.tt = tt; r.bit = this.bit; r.rev = true; r._r = this; this._r = r;
    r.P = this.P; r.pOff = this.pOff; r.len = this.len; r.nOff = this.nOff; r.nPat = this.nPat; r.tStart = this.tStart; r.base = this.base;
    r.nodes = new Uint16Array(this.nodes.length); r.nPos = new Uint8Array(this.nPos.length); r.ids = new Uint32Array(this.ids.length);
    r.arr = new Int16Array(this.arr.length); r.dep = new Int16Array(this.dep.length);
    for (let i = 0; i < this.nPos.length; i++) r.nPos[i] = this.len[this.nPat[i]] - 1 - this.nPos[i];
    for (let p = 0; p < this.P; p++) {
      const n = this.len[p], c = this.trips(p), b = this.base[p], a0 = this.pOff[p], s = this.tStart[p];
      for (let i = 0; i < n; i++) r.nodes[a0 + i] = this.nodes[a0 + n - 1 - i];
      for (let k = 0; k < c; k++) {
        r.ids[s + k] = this.ids[s + c - 1 - k];
        for (let i = 0, x = b + k * n, y = b + (c - 1 - k) * n + n - 1; i < n; i++, x++, y--) { r.arr[x] = FLIP - this.dep[y]; r.dep[x] = FLIP - this.arr[y]; }
      }
    }
    return r;
  }
  // chuyến đầu tiên của mẫu p rời vị trí i không sớm hơn t (−1 nếu hết tàu)
  first(p, i, t) {
    const n = this.len[p], b = this.base[p] + i; let lo = 0, hi = this.trips(p);
    while (lo < hi) { const m = (lo + hi) >> 1; if (this.dep[b + m * n] >= t) hi = m; else lo = m + 1; }
    return lo < this.trips(p) ? lo : -1;
  }
}
