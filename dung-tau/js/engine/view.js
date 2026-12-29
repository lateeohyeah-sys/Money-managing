// Đổi kết quả của bộ tìm đường thành dữ liệu thuần (JSON) cho giao diện và cho máy chủ API.
// Không có chữ dịch ở đây: chỉ tên Nhật/Anh/kana, số và mã; giao diện tự dịch.
import { hm } from './calendar.js';

// Lần đổi giờ tàu toàn vùng gần nhất (ダイヤ改正 của JR và đa số hãng). Lịch lấy trước ngày này có thể đã đổi vài phút.
export const REVISION = '2026-03-14';

const PER_LINE = new Set(['TokyoMetro', 'Toei', 'YokohamaMunicipal']);
export class View {
  constructor({ net, tt, fares, planner, trains, shapes }) { this.net = net; this.tt = tt; this.fr = fares; this.pl = planner; this.tr = trains; this.sh = shapes; }

  sta(s, stop = -1) { const n = this.net, m = n.meta; return { sta: s, ja: m.ja[s], en: m.en[s], kana: m.kana[s], code: stop >= 0 ? m.codes[stop] || '' : '', lat: +n.sLat[s].toFixed(5), lon: +n.sLon[s].toFixed(5) }; }
  line(l) { const L = this.net.lines[l], o = this.net.ops[L.op]; return { ix: l, id: L.id, ja: L.ja, en: L.en, color: L.color, code: L.code, op: o.id, opJa: o.ja, opEn: o.en, upd: L.upd }; }
  type(t) { const T = this.net.types[t]; return { ix: t, id: T.id, k: T.id.split('.').pop(), ja: T.ja, en: T.en, paid: T.paid }; }
  dir(l, d) { const x = this.net.lines[l].dirs[d]; return x ? { ja: x[0], en: x[1] } : null; }
  plat(p, stop = -1) { return p ? { nums: p.nums, alt: p.alt, status: p.status, area: p.area || '', island: p.nums.length === 2 && this.net.island(stop, ...p.nums) } : null; }
  number(id) { const n = this.tt.numbers; return n ? n[id] || '' : ''; }

  // một chặng tàu
  ride(r, day) {
    const { tt, net } = this, cut = day ? this.tr.split(r, day) : null, L = tt.legAt(r.id, r.i), tm = tt.times(r.id), o = tt.pOff[r.p], path = this.tr.path(r.id, r.i, r.j), stops = [];
    let q = r.i, skipped = 0;
    for (const x of path) {
      if (!x.stop) { skipped++; continue; }
      while (q <= r.j && net.sta[tt.nodes[o + q] >> 1] !== x.sta) q++;
      let e = q; while (e + 1 <= r.j && net.sta[tt.nodes[o + e + 1] >> 1] === x.sta) e++;
      stops.push({ ...this.sta(x.sta, tt.nodes[o + (x.sta === net.sta[tt.nodes[o + r.j] >> 1] ? q : e)] >> 1), arr: tm[2 * q], dep: tm[2 * e + 1], skip: skipped }); skipped = 0; q = e + 1;
    }
    const a = tt.nodes[o + r.i] >> 1, b = tt.nodes[o + r.j] >> 1, D = this.tr.dest(r.id, r.i), lines = [...this.pl.rideLines(r)].map(l => this.line(l)), upd = lines.reduce((m, l) => (l.upd < m ? l.upd : m), '9');
    stops[0].code = net.meta.codes[a] || ''; stops[stops.length - 1].code = net.meta.codes[b] || '';
    return {
      kind: 'ride', id: r.id, no: this.number(r.id), name: tt.names[L.name] || '', line: this.line(L.line), lines, type: this.type(L.type), dir: this.dir(L.line, L.dir), dest: { ja: D.ja, en: D.en, loop: !!D.loop }, sign: this.tr.sign(r),
      from: this.sta(net.sta[a], a), to: this.sta(net.sta[b], b), dep: r.dep, arr: r.arr, stops, nStops: stops.length - 1, ends: r.j === tt.len[r.p] - 1,
      platform: this.plat(this.tr.platform(r.id, r.i), a), arrPlatform: this.plat(this.tr.arrival(r.id, r.j), net.phys[tt.run.nodes[o + r.j]] >> 1), _a: a,
      through: this.tr.through(r).map(t => ({ at: this.sta(t.sta), line: this.line(t.line), type: this.type(t.type), sameLine: t.sameLine })),
      split: cut && { at: this.sta(cut.at), end: this.sta(cut.end) }, upd, old: upd < REVISION,
    };
  }
  /* Đổi tàu giữa hai chặng. how: same = cùng sân chờ chuyến sau; cross = sang mép bên kia của cùng thềm; near = cùng cụm sân, chưa rõ mép nào (nhìn bảng);
     move = sang sân khác; out = ra khỏi cổng, đi bộ ngoài đường. Số sân hai đầu nói khác thì tin số sân, không tin chữ "cùng tuyến". */
  change(a, b, l, o) {
    let how = ['same', 'cross', 'move', 'out'][l.kind]; const p = a.arrPlatform?.nums || [], q = b.platform?.nums || [];
    if (l.kind === 0 && p.length && q.length && !(p.length === 1 && q.length === 1 && p[0] === q[0])) { const two = [...new Set([...p, ...q])]; how = p.some(x => q.includes(x)) ? 'near' : two.length === 2 && this.net.island(b._a, ...two) ? 'cross' : 'move'; }
    if (l.kind === 0 && !p.length && a.ends) how = 'near'; // tàu trước hết ở đây, không rõ vào sân nào trong cụm
    // đã biết là cùng thềm: số sân hai đầu trùng nhau thì đứng yên, có thể trùng có thể không thì bảo nhìn bảng
    if (l.kind === 1 && p.some(x => q.includes(x))) how = p.length === 1 && q.length === 1 ? 'same' : 'near';
    // cùng hãng, cùng khu sân, cùng một số sân (南船橋: 京葉線 và 武蔵野線 sân 4) thì chính là sân đó; ba hãng dưới đây đánh số sân riêng theo từng tuyến nên không suy ra được
    if (l.kind === 2 && a.to.sta === b.from.sta && p.length === 1 && q.length === 1 && p[0] === q[0] && a.lines[a.lines.length - 1].op === b.line.op && !PER_LINE.has(b.line.op) && (a.arrPlatform.area || '') === (b.platform.area || '')) how = 'same';
    const g = this.net.cx[a.to.sta] === this.net.cx[b.from.sta], x = o.at.map(v => v >> 1); if (this.net.other(...x)) how = 'out'; // khác ga: ra cổng, đi sang, dù nguồn gộp chung một khu
    return { kind: 'change', how, min: l.min, need: l.kind >= 2 ? l.min - o.buffer : l.min, m: l.m, long: !!o.longWalk && l.m >= o.longWalk, wait: b.dep - a.arr, spare: b.dep - a.arr - l.min, from: a.to, to: b.from, gate: how === 'out' || (how === 'move' && a.lines[a.lines.length - 1].op !== b.line.op), sameArea: g, ...(how === 'move' && this.net.regate(...x) ? { regate: true } : {}), ...(how === 'out' ? { toLine: b.line.ja } : {}) };
  }
  fare(f) {
    const N = this.fr.nets, nm = (n, k) => N[n].nodes[k];
    return {
      yen: f.yen, missing: f.missing, hole: f.hole, discounts: f.discounts.map(d => ({ yen: d.yen, a: d.a, b: d.b })),
      parts: f.parts.map(p => ({ net: N[p.net].id, from: nm(p.net, p.a0 ?? p.a), to: nm(p.net, p.b0 ?? p.b), yen: p.yen, full: p.full, pass: p.pass, noIC: !!N[p.net].noIC, rev: N[p.net].rev ?? null })),
    };
  }
  // Chỗ nào không quẹt được Suica/PASMO: tên hãng, tên ga, và ga nối hai vùng thẻ
  card(parts) { const c = this.fr.noCard(parts), nm = ([n, k]) => this.fr.nets[n].nodes[k]; return { nets: c.nets.map(n => this.fr.nets[n].id), stations: c.at.map(nm), cross: c.cross ? nm(c.cross) : null }; }
  route(ctx, j, res) {
    const { o } = ctx, day = this.tt.day(ctx.sd.bit, true), R = j.rides.map(r => this.ride(r, day)), segs = [], n = R.length;
    R.forEach((r, k) => { segs.push(r); if (k + 1 < n) segs.push(this.change(r, R[k + 1], j.links[k], { ...o, at: [this.pl.stand(j.rides[k]), this.pl.start(j.rides[k + 1])] })); }); for (const r of R) delete r._a;
    const end = (x, pt, v, r) => ({ min: x.min, m: x.m || x.way || 0, sta: this.sta(x.sta), ...(pt.sta != null && this.net.alone(v >> 1) ? { lone: { line: r.ja, m: this.net.alone(v >> 1) } } : {}), exit: x.exit?.label ? { label: x.exit.label, lat: +x.exit.lat.toFixed(5), lon: +x.exit.lon.toFixed(5) } : null, pt: pt.sta != null ? null : { lat: pt.lat, lon: pt.lon } });
    const paid = R.filter(r => r.type.paid || r.through.some(t => t.type.paid)), L = j.last;
    const last = L && {
      leave: L.leave, board: L.board, arrive: L.arrive, margin: L.margin, advise: L.advise,
      legs: L.rides.map((x, k) => { const D = this.tr.dest(x.id, x.i), g = this.tt.legAt(x.id, x.i); return { from: this.sta(this.net.sta[j.pairs[k][0] >> 1]), to: this.sta(this.net.sta[j.pairs[k][1] >> 1]), dep: x.dep, arr: x.arr, dest: { ja: D.ja, en: D.en }, line: this.line(g.line), type: this.type(g.type), need: k + 1 < n ? L.links[k].min : 0 }; }),
    };
    const way = (j.access.way || 0) + (j.egress.way || 0), at = v => this.sta(this.net.sta[v >> 1]), long = j.long.map(x => ({ at: x.at, m: x.m, ...(x.out ? { out: true } : {}), min: x.at === 'start' ? j.access.min : x.at === 'end' ? j.egress.min : j.links[x.k].min - o.buffer, from: x.at === 'start' ? null : at(j.pairs[x.at === 'end' ? n - 1 : x.k][1]), to: x.at === 'end' ? null : at(j.pairs[x.at === 'start' ? 0 : x.k + 1][0]), ...(x.at === 'change' && at(j.pairs[x.k][1]).ja === at(j.pairs[x.k + 1][0]).ja ? { toLine: this.line(this.net.line[j.pairs[x.k + 1][0] >> 1]).ja } : {}) })), plats = R.map(r => (r.platform ? r.platform.status : -1));
    // ga cuối khác tên ga khách chọn mà xa từ mức "đi bộ dài" trở lên (khách đặt mức 400 m: 築地 mà xuống 新富町…) thì cũng phải mang nhãn ấy
    if (o.longWalk && j.access.way >= o.longWalk) long.unshift({ at: 'start', m: j.access.way, min: j.access.min, from: null, to: at(j.pairs[0][0]) }); if (o.longWalk && j.egress.way >= o.longWalk) long.push({ at: 'end', m: j.egress.way, min: j.egress.min, from: at(j.pairs[n - 1][1]), to: null });
    return {
      key: j.key, yen: j.yen, fare: this.fare(j.fare), depart: j.depart, arrive: j.arrive, dur: j.dur, transfers: j.transfers, walkM: j.walkM + way, walkMin: j.walkMin + [j.access, j.egress].reduce((s, x) => s + (x.way ? x.min : 0), 0), long, useY: j.useY, access: end(j.access, ctx.from, this.pl.start(j.rides[0]), R[0].line), egress: end(j.egress, ctx.to, this.pl.stand(j.rides[n - 1]), R[n - 1].lines[R[n - 1].lines.length - 1]), segs, next: j.next || [], last,
      paid: paid.map(r => r.type.ja), noIC: this.card(j.fare.parts),
      data: { old: R.filter(r => r.old).map(r => ({ ja: r.line.ja, en: r.line.en, upd: r.upd })), platforms: { ok: plats.filter(x => x === 2).length, one: plats.filter(x => x === 1).length, none: plats.filter(x => x < 1).length }, fareMissing: j.fare.missing.length > 0, yearend: ctx.sd.note === 'yearend' },
    };
  }
  // toàn bộ câu trả lời
  plan(res) {
    const out = { ok: res.ok, reason: res.reason || null, date: res.date, t: res.t, rev: res.rev, service: res.service, walk: res.walk || null, prefY: !!res.opts.prefY, routes: [], pick: {}, stats: res.stats }; if (!res.ok) return out;
    const ix = new Map(), add = (j, ctx = res.ctx) => { if (!ix.has(j)) { ix.set(j, out.routes.length); out.routes.push(this.route(ctx, j, res)); } return ix.get(j); };
    for (const c of ['cheapest', 'fastest', 'balanced']) out.pick[c] = { route: add(res[c].j), pref: res[c].pref };
    out.onlyLong = res.onlyLong; out.onlyOut = !!res.onlyOut; out.floor = res.floor || null; out.quick = res.quick || null; out.extra = res.extra.map(x => ({ kind: x.kind, route: add(x.j, x.ctx), vs: x.vs, dt: x.dt, dd: x.dd, dy: x.dy, dx: x.dx, ...(x.du ? { du: true } : {}), ...(x.kind === 'near' ? { dw: x.dw } : {}) }));
    if (res.skip) out.skip = { route: add(res.skip.j, res.skip.ctx), gain: res.skip.gain };
    out.lastAny = res.lastAny && { leave: res.lastAny.leave, arrive: res.lastAny.arrive, yen: res.lastAny.yen, transfers: res.lastAny.transfers, long: res.lastAny.j.long.length > 0 };
    out.js = [...ix.keys()]; return out;
  }
  // bảng "lên tàu này / đừng lên" cho chặng thứ k
  board(ctx, j, k, opt = {}) {
    const b = this.tr.board(ctx, j, k, opt), g = x => ({ line: this.line(x.line), type: this.type(x.type), dest: { ja: x.dest, en: x.destEn }, why: x.why || null, at: x.at != null ? this.sta(x.at) : null, toLine: x.toLine != null ? this.line(x.toLine) : null, plats: x.plats, next: x.next, first: x.first, last: x.last, count: x.count, ...(x.mixed ? { mixed: true } : {}), ...(x.as ? { as: { line: this.line(x.as.line), type: x.as.same ? null : this.type(x.as.type) } } : {}), ...(x.split != null ? { split: this.sta(x.split) } : {}), ...(x.own ? { own: true } : {}) });
    return {
      from: this.sta(b.from), to: this.sta(b.to), platform: this.plat(b.platform, this.tt.nodes[this.tt.pOff[j.rides[k].p] + j.rides[k].i] >> 1), valid: b.valid.map(g), invalid: b.invalid.map(g),
      board: b.board.map(r => ({ dep: r.dep, arr: r.arr, ok: r.ok, why: r.why || null, at: r.at != null ? this.sta(r.at) : null, toLine: r.toLine != null ? this.line(r.toLine) : null, line: this.line(r.line), type: this.type(r.type), dest: { ja: r.dest, en: r.destEn }, name: r.name, no: this.number(r.id), plat: this.plat(r.pf) })),
    };
  }
  // đường ray của một chặng: [[lon, lat], …]
  track(r) {
    const { tt, net, sh } = this, o = tt.pOff[r.p], out = []; if (!sh) return out;
    for (let q = r.i; q < r.j; q++) { const a = tt.nodes[o + q] >> 1, b = tt.nodes[o + q + 1] >> 1; if (net.line[a] !== net.line[b]) continue; for (const c of sh.between(net, a, b)) out.push(c); }
    if (!out.length) for (const s of [tt.nodes[o + r.i] >> 1, tt.nodes[o + r.j] >> 1]) out.push([net.sLon[net.sta[s]], net.sLat[net.sta[s]]]);
    return out;
  }
  // bảng giờ của một ga: mọi tuyến, mọi hướng
  station(s, ctx, from, span = 90) {
    const { net, tt } = this, day = tt.day(ctx.bit, true), out = [];
    for (const v0 of net.staStops[s]) for (let d = 0; d < 2; d++) {
      const v = v0 * 2 + d, rows = [], seen = new Set();
      for (let x = tt.nOff[v]; x < tt.nOff[v + 1]; x++) {
        const p = tt.nPat[x], i = tt.nPos[x], n = tt.len[p]; if (i >= n - 1 || (net.sta[tt.nodes[tt.pOff[p] + i + 1] >> 1] === s && i + 1 < n - 1) || net.sta[tt.nodes[tt.pOff[p] + i + 1] >> 1] === s) continue;
        for (let q = day.tStart[p]; q < day.tStart[p + 1]; q++) { const dep = day.dep[day.base[p] + (q - day.tStart[p]) * n + i]; if (dep < from || dep > from + span) continue; const id = day.ids[q], L = tt.legAt(id, i), D = this.tr.dest(id, i), k = dep + D.ja + L.type; if (seen.has(k)) continue; seen.add(k); rows.push({ dep, type: this.type(L.type), dest: { ja: D.ja, en: D.en }, plat: this.plat(this.tr.platform(id, i)) }); }
      }
      if (rows.length) out.push({ line: this.line(net.line[v0]), dir: this.dir(net.line[v0], d), code: net.meta.codes[v0], rows: rows.sort((a, b) => a.dep - b.dep).slice(0, 30) });
    }
    return { ...this.sta(s), dirs: out, exits: net.exits[s].filter(e => e.label) };
  }
}

// hình dạng đường ray để vẽ bản đồ
export class Shapes {
  constructor(pk) { this.pk = pk; const n = pk.n.length, off = this.off = new Uint32Array(n + 1); for (let i = 0; i < n; i++) off[i + 1] = off[i] + Math.max(0, pk.n[i] - 1); }
  piece(i) { const { n, x0, y0, dx, dy } = this.pk; if (!n[i]) return []; let x = x0[i], y = y0[i]; const out = [[x / 1e5, y / 1e5]]; for (let k = this.off[i]; k < this.off[i + 1]; k++) out.push([(x += dx[k]) / 1e5, (y += dy[k]) / 1e5]); return out; }
  // từ ga×tuyến a tới b trên cùng một tuyến (kể cả các ga chạy thẳng ở giữa; tuyến vòng: chiều ngắn hơn)
  between(net, a, b) {
    const L = net.lines[net.line[a]], out = [], put = (i, rev) => { const p = this.piece(i); if (rev) p.reverse(); for (const c of p) { const z = out[out.length - 1]; if (!z || z[0] !== c[0] || z[1] !== c[1]) out.push(c); } };
    const f = L.first, n = L.count, up = (b - a + n) % n, dn = (a - b + n) % n, fwd = L.loop ? up <= dn : b > a;
    if (fwd) for (let k = 0, i = a; k < (L.loop ? up : b - a); k++) { put(i, false); i = i + 1 < f + n ? i + 1 : f; } else for (let k = 0, i = a; k < (L.loop ? dn : a - b); k++) { i = i > f ? i - 1 : f + n - 1; put(i, true); }
    return out;
  }
  // cả tuyến, để vẽ nền
  whole(net, l) { const L = net.lines[l], out = []; for (let i = L.first; i < L.first + L.count; i++) { const p = this.piece(i); if (p.length > 1) out.push(p); } const m = []; for (const p of out) { const z = m[m.length - 1]; if (z) m.push(...p.slice(1)); else m.push(...p); } return m; }
}
export { hm };
