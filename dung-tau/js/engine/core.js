// Mọi việc nặng của ứng dụng, tách khỏi giao diện: dùng chung cho Web Worker trên điện thoại, máy chủ API và test.
// Nơi gọi chỉ cần đưa vào hàm đọc file; ở đây không có gì phụ thuộc trình duyệt.
import { readPack, gunzip } from './pack.js';
import { Network } from './network.js';
import { Timetable } from './timetable.js';
import { Fares } from './fares.js';
import { Router } from './raptor.js';
import { Planner, resolveWhen, DEFAULTS } from './planner.js';
import { Trains } from './trains.js';
import { View, Shapes, REVISION } from './view.js';
import { Search } from './search.js';
import { serviceDay, tokyoNow } from './calendar.js';

export class Core {
  /* file(path) → ArrayBuffer (hoặc null nếu không có mạng và chưa lưu); json(url) → đối tượng JSON từ dịch vụ ngoài */
  constructor({ file, json }) { this.file = file; this.json = json; this.plans = new Map(); this.n = 0; }
  async init() {
    const [a, b, c, w] = await Promise.all(['network', 'timetable', 'fares', 'walk'].map(f => this.file(`data/${f}.bin.gz`, f === 'walk').then(x => x && readPack(x))));
    this.net = new Network(a); if (w) this.net.setWalk(w); // thiếu bảng đi bộ thì vẫn chạy, chỉ kém chính xác hơn
    this.tt = new Timetable(b, this.net.nNodes); this.fares = new Fares(c, this.net); this.router = new Router(this.net, this.tt, this.fares);
    this.planner = new Planner(this); this.trains = new Trains(this); this.view = new View(this);
    return this.info();
  }
  info() { const n = this.net; return { built: n.meta.built, src: n.meta.src, revision: REVISION, stations: n.nSta, stops: n.nStops, lines: n.lines.length, ops: n.ops.length, trips: this.tt.start.length }; }
  shapesReady() { return (this._sh ||= this.file('data/shapes.bin.gz').then(readPack).then(p => { this.view.sh = new Shapes(p); return true; }).catch(e => { this._sh = null; throw e; })); }
  search() {
    return (this._se ||= this.file('data/places.json').then(b => {
      const places = JSON.parse(new TextDecoder().decode(b)), get = async p => { const x = await this.file('data/' + p, true); return x && gunzip(x); };
      return new Search({ net: this.net, tt: this.tt, places, get, getTowns: () => this.file('data/towns.bin.gz').then(readPack), getDoubt: () => this.file('data/doubt.bin.gz').then(gunzip) });
    }).catch(e => { this._se = null; throw e; }));
  }

  // ---------- điểm đi/đến
  stopId(s) { return this.net.stopId(this.net.staStops[s][0]); }
  staOf(id) { const i = this.net.stopIx.get(id); return i === undefined ? -1 : this.net.sta[i]; }
  // các tuyến đi qua một ga, để hiện huy hiệu
  badges(s) { const n = this.net, seen = new Set(), out = []; for (const i of n.staStops[s]) { const L = n.lines[n.line[i]], k = L.ja + L.color; if (seen.has(k)) continue; seen.add(k); out.push({ ja: L.ja, en: L.en, color: L.color, code: n.meta.codes[i], line: L.code }); } return out; }
  station(s) { return { kind: 'sta', id: this.stopId(s), ...this.view.sta(s), lines: this.badges(s) }; }
  who(id) { const s = this.staOf(id); return s < 0 ? null : this.station(s); }
  row(x) {
    if (x.kind === 'sta') return { ...this.station(x.sta), dist: x.dist, score: x.score, ...(x.inside ? { inside: x.inside } : {}) };
    return { kind: x.kind, name: x.name, cat: x.cat, lat: x.lat, lon: x.lon, city: x.city || x.pref || '', pref: x.pref, near: x.nearSta != null ? { ja: this.net.meta.ja[x.nearSta], en: this.net.meta.en[x.nearSta], m: x.nearM } : null, dist: x.dist, src: x.src || null, ...(x.doubt != null ? { doubt: x.doubt } : {}) };
  }
  async quick(text, ctx = {}) { const S = await this.search(); return S.quick(text, ctx).map(x => this.row(x)); }
  async find(text, ctx = {}) {
    const S = await this.search(), r = await S.find(text, { ...ctx, fetchJson: ctx.online === false ? null : this.json });
    return { list: r.list.map(x => this.row(x)), cat: r.cat || null, missed: !!r.missed, gsi: r.gsi || 0, link: !!r.link, outside: !!r.outside, weak: !!r.weak, near: !!r.near };
  }
  async near(lat, lon, limit = 8) { const L = this.net.around(lat, lon, 4000).filter(x => this.live(x.sta)); return L.slice(0, limit).map(x => ({ ...this.station(x.sta), dist: x.w })); }
  live(s) { return this.net.staStops[s].some(v => this.tt.nOff[v * 2 + 2] > this.tt.nOff[v * 2]); }
  async place(lat, lon) { const S = await this.search(); await S.loadTowns(); return { kind: 'point', lat, lon, city: S.city(lat, lon), near: (await this.near(lat, lon, 1)).map(s => ({ ja: s.ja, en: s.en, m: s.dist }))[0] || null }; }

  // ---------- tìm đường. q: {from, to: {sta: id ga} | {lat, lon}, mode, date, min, opts}
  point(p) { if (p.id) { const s = this.staOf(p.id); if (s < 0) throw new Error('unknown station ' + p.id); return { sta: s }; } if (!Number.isFinite(p.lat) || !Number.isFinite(p.lon)) throw new Error('bad point'); return { lat: p.lat, lon: p.lon }; }
  plan(q) {
    const w = resolveWhen(q.mode || 'depart', q.date, q.min), a = this.point(q.from), b = this.point(q.to);
    if (a.sta != null && a.sta === b.sta) return { ok: false, reason: 'same-place', routes: [], pick: {} };
    const r = this.planner.plan({ from: a, to: b, ...w, opts: q.opts || {} }), v = this.view.plan(r), id = ++this.n; if (r.ok) this.fullFare(r, v); if (r.ok) { this.plans.set(id, { r, js: v.js }); if (this.plans.size > 6) this.plans.delete(this.plans.keys().next().value); }
    delete v.js; return { ...v, id, mode: q.mode || 'depart' };
  }
  // người đi cùng không có vé tháng thì trả bao nhiêu cho đúng đường đó
  fullFare(r, v) { const P = this.planner; if (!r.opts.pass) { for (const R of v.routes) R.full = R.yen; return; } P.setPass(null); try { v.routes.forEach((R, i) => { R.full = P.price(v.js[i].rides, r.opts).yen; }); } finally { P.setPass(r.opts.pass); } }
  board(id, route, k, opt) { const p = this.plans.get(id); if (!p) return null; this.planner.setPass(p.r.opts.pass); return this.view.board(p.r.ctx, p.js[route], k, opt); }
  /* Bấm "đã lên tàu" lúc `now` mà chuyến đã chọn chạy từ trước đó: khách đang ngồi trên chuyến lên được gần nhất vừa rời ga
     (chưa có chuyến nào thì là chuyến kế tiếp). Trả chặng tàu thật của chuyến ấy; null = vẫn là chuyến đã chọn. */
  took(id, route, k, now) {
    const p = this.plans.get(id), j = p?.js[route], r = j?.rides[k]; if (!r || now <= r.dep + 1) return null; const ask = (from, span) => this.view.tr.board(p.r.ctx, j, k, { from, span, limit: 80 }).board.filter(x => x.ok);
    const x = ask(now - 12, 13).pop() || ask(now, 60)[0]; if (!x || x.id === r.id || x.dep <= r.dep) return null; const m = this.tt.times(x.id), out = this.view.ride({ id: x.id, p: this.tt.tripPat[x.id], i: x.i, j: x.j, dep: x.dep, arr: m[2 * x.j] }, null); delete out._a; return out;
  }
  // đường ray + đoạn đi bộ để vẽ lên bản đồ
  async track(id, route) {
    await this.shapesReady(); const p = this.plans.get(id); if (!p) return null; const j = p.js[route], n = this.net, at = s => [n.sLon[s], n.sLat[s]], { from, to } = p.r.ctx, foot = [];
    const A = j.access, E = j.egress, r0 = n.sta[j.pairs[0][0] >> 1], r1 = n.sta[j.pairs[j.pairs.length - 1][1] >> 1];
    if (from.sta == null || A.m > 0) foot.push({ a: from.sta == null ? [from.lon, from.lat] : at(from.sta), b: A.exit ? [A.exit.lon, A.exit.lat] : at(r0) }); if (to.sta == null || E.m > 0) foot.push({ a: E.exit ? [E.exit.lon, E.exit.lat] : at(r1), b: to.sta == null ? [to.lon, to.lat] : at(to.sta) });
    j.links.forEach((l, k) => { if (l.kind === 3) foot.push({ a: at(n.sta[j.pairs[k][1] >> 1]), b: at(n.sta[j.pairs[k + 1][0] >> 1]) }); });
    return { rides: j.rides.map(r => { const L = n.lines[this.tt.legAt(r.id, r.i).line]; return { color: L.color, ja: L.ja, coords: this.view.track(r), stops: this.trains.path(r.id, r.i, r.j).filter(x => x.stop).map(x => ({ ja: n.meta.ja[x.sta], en: n.meta.en[x.sta], at: at(x.sta) })) }; }), foot };
  }
  // cả mạng lưới, để vẽ nền bản đồ
  async network() { await this.shapesReady(); const n = this.net; return { lines: n.lines.map((L, i) => ({ ja: L.ja, en: L.en, color: L.color, coords: this.view.sh.whole(n, i) })), stations: Array.from({ length: n.nSta }, (_, s) => s).filter(s => this.live(s)).map(s => [n.sLon[s], n.sLat[s], n.meta.ja[s], n.meta.en[s], this.stopId(s), n.staStops[s].length]) }; }

  // ---------- vé tháng
  passLines() { const n = this.net; return n.lines.map((L, i) => ({ ix: i, id: L.id, ja: L.ja, en: L.en, color: L.color, op: n.ops[L.op].ja, opEn: n.ops[L.op].en, stops: Array.from({ length: L.count }, (_, k) => ({ id: n.stopId(L.first + k), ja: n.meta.ja[n.sta[L.first + k]], en: n.meta.en[n.sta[L.first + k]], code: n.meta.codes[L.first + k] })) })).filter(L => L.stops.some(s => this.live(this.staOf(s.id)))); }
  zone(a, b) { const n = this.net, x = n.stopIx.get(a), y = n.stopIx.get(b); if (x === undefined || y === undefined || n.line[x] !== n.line[y]) return null; const out = []; for (let i = Math.min(x, y); i <= Math.max(x, y); i++) out.push(n.stopId(i)); return x > y ? out.reverse() : out; }
  // tàu chạy thẳng từ ga a tới ga b: vài chuyến sau giờ t, chuyến đầu, chuyến cuối
  direct(a, b, date, min, o = {}) {
    const n = this.net, x = n.stopIx.get(a), y = n.stopIx.get(b); if (x === undefined || y === undefined) return null; const P = this.planner, w = resolveWhen('depart', date, min), sd = serviceDay(w.date), day = this.tt.day(sd.bit, false, P.isPaid), S = v => [v * 2, v * 2 + 1];
    const nx = t => { let r = null; for (const u of S(x)) for (const v of S(y)) { const z = P.next(day, u, v, t); if (z && (!r || z.arr < r.arr || (z.arr === r.arr && z.dep > r.dep))) r = z; } return r; };
    const row = z => { const D = this.trains.dest(z.id, z.i), L = this.tt.legAt(z.id, z.i); return { dep: z.dep, arr: z.arr, dest: { ja: D.ja, en: D.en }, type: this.view.type(L.type), line: this.view.line(L.line), plat: this.view.plat(this.trains.platform(z.id, z.i)) }; };
    const list = []; let t = w.t; for (let i = 0; i < (o.count || 4); i++) { const z = nx(t); if (!z) break; list.push(row(z)); t = z.dep + 1; }
    let last = null; for (const u of S(x)) for (const v of S(y)) { const z = P.prev(day, u, v, 1620); if (z && (!last || z.dep > last.dep)) last = z; }
    const first = nx(180); return { from: this.view.sta(n.sta[x], x), to: this.view.sta(n.sta[y], y), date: w.date, t: w.t, service: sd, list, first: first && row(first), last: last && row(last) };
  }
  timetable(id, date, min, span) { const s = this.staOf(id); if (s < 0) return null; const w = resolveWhen('depart', date, min), sd = serviceDay(w.date); return { ...this.view.station(s, sd, w.t, span), date: w.date, t: w.t, service: sd, lines: this.badges(s) }; }
  coverage() { const n = this.net; return n.lines.map((L, i) => ({ id: L.id, ja: L.ja, en: L.en, op: n.ops[L.op].ja, opEn: n.ops[L.op].en, color: L.color, upd: L.upd, old: L.upd < REVISION, stops: L.count })); }
  walk(a, b, speed) { return this.planner.walkOnly(a, b, { speedKmh: speed || DEFAULTS.speedKmh }); }
}
export { DEFAULTS, tokyoNow };
