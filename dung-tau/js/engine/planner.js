// Lập lộ trình cửa-tới-cửa: ghép đi bộ + tàu, chọn 3 loại (rẻ nhất / nhanh nhất / cân bằng), ưu tiên Yūrakuchō,
// vé tháng, giờ muộn nhất phải đi. Kết quả chỉ dựa trên dữ liệu, cùng câu hỏi luôn cho cùng câu trả lời.
import { FLIP } from './timetable.js';
import { street, kmh, meters } from './network.js';
import { serviceDay, serviceTime, addDays } from './calendar.js';
import { NOFARE } from './fares.js';

export const DEFAULTS = {
  speedKmh: 4.5, buffer: 1, stationMin: 2, maxWalk: 1000, maxLink: 800, longWalk: 600, oneStation: false, paid: false, kind: 0,
  prefY: false, yMaxMin: 15, yMaxYen: 200, vot: 25, perTransfer: 150, walkYen: 10, safety: 5, pass: null,
};
const CATS = ['fastest', 'cheapest', 'balanced'], END = 1620; // 27:00 — sau giờ này không còn tàu nào của ngày khai thác
const ROUNDS = 12;                         // dò tối đa bấy nhiêu chuyến tàu nối nhau; ít hơn thì có hôm báo hết tàu trong khi vẫn còn tới được (北八王子 → 富士山下: 9 chuyến)
const BACK = { min: 4, yen: 50 };           // "nhanh nhất": đi quá vài ga rồi quay lại, trả thêm từ `yen` yên mà chỉ sớm hơn không quá `min` phút thì không đáng, nói rõ trên thẻ chứ không chọn
const Y_SAVE = 100;                        // đường qua Yūrakuchō rẻ hơn từ mức này (yên) thì ở thẻ rẻ nhất được chậm tới gấp đôi yMaxMin
const Y_SHOW = { min: 45, yen: 300, x: 1 };      // thua đường nhanh nhất quá mức này (phút, yên, lần đổi) thì khỏi đưa ra
const EASE = { min: 3, m: 150 };             // cùng chuyến tàu: thà ngồi thêm tối đa chừng này phút, cứ mỗi m mét bớt phải đi bộ thì được trễ 1 phút
const sitOn = m => Math.max(0, Math.min(EASE.min, Math.floor(m / EASE.m))), hard = l => (l.kind < 2 ? 0 : l.min), onFoot = j => j.access.m + j.egress.m;
const FLOOR = .15;                          // phút cho mỗi tầng sâu hơn thường (hệ số tìm được khi khớp phút đổi tàu, pipeline/change_times.py)
const THRIFT = { yen: 50, x: 13, less: 10, m: 13 };   // "rẻ nhất": rẻ hơn không quá mức này mà mỗi phút mất thêm đỡ chưa tới 1 yên thì không đáng; một lần đổi tàu tính 13 yên, bằng chuyến lâu hơn chừng 9 phút, hay lùi cả chuyến 13 phút (trả thêm tiền để bớt một lần đổi thì chỉ tính less yên: chữ "rẻ nhất" phải giữ cho đúng); đỡ được 1 yên cho mỗi m mét đi bộ thêm mới đáng đi bộ
const SAME = 200;                           // ga xa hơn ga gần nhất không quá chừng này mét thì coi như xa bằng nhau
const EASY = { x: 2, min: 20, part: .2, yen: 200, dear: .3 }; // "ít đổi tàu hơn": bớt ít nhất x lần, tới muộn hơn không quá min phút hay một phần năm chuyến đi, đắt hơn không quá yen hay ba phần mười
const SLOWER = 20;                         // chỉ đổi tàu trong cùng một ga mà tới muộn hơn quá chừng này phút thì coi như không có cách nào: đành sang ga khác, và nói rõ
const LONG_GAIN = { min: 10, yen: 100, m: 1500, same: 20 }; // same: hoặc không đắt hơn đường rẻ nhất mà sớm hơn chừng này phút; đường phải đi bộ dài chỉ được nhắc tới khi sớm hơn hoặc rẻ hơn ít nhất chừng này, và tổng đoạn đi bộ không quá m mét, hay không hơn thẻ ít đi bộ nhất quá 1 km (nơi đến vốn xa ga)

export class Planner {
  constructor({ net, tt, fares, router }) {
    this.net = net; this.tt = tt; this.fr = fares; this.router = router;
    this.isPaid = t => net.types[t].paid; this.Y = net.lineIx.get('TokyoMetro.Yurakucho'); this.F = net.lineIx.get('TokyoMetro.Fukutoshin'); this.isY = l => l === this.Y; this.isF = l => l === this.F; this.passKey = null;
    // 和光市–池袋: tàu Yūrakuchō và Fukutoshin chạy chung/song song, dừng cùng các ga
    const on = l => { const L = net.lines[l], S = new Set(); for (let i = L.first; i < L.first + L.count; i++) S.add(net.sta[i]); return S; }, f = on(this.F); this.shared = new Set([...on(this.Y)].filter(s => f.has(s)));
    this.T = net.lineIx.get('Tobu.Tojo'); const at = n => net.stopIx.get('Tobu.Tojo.' + n), [a, b] = [at('Ikebukuro'), at('Wakoshi')].sort((x, y) => x - y); this.beside = new Set(Array.from({ length: b - a + 1 }, (_, i) => net.sta[a + i]));
  }
  opts(o) { return { ...DEFAULTS, ...o }; }
  setPass(pass) { // {line: 'TokyoMetro.Yurakucho', from, to} hoặc {net, stations:[tên]} → tập ga vé
    const k = JSON.stringify(pass || null); if (k === this.passKey) return; this.passKey = k;
    if (!pass || !pass.stops || !pass.stops.length) { this.passNodes = null; this.fr.setPass(null); return; }
    const by = new Map(); for (const id of pass.stops) { const s = this.net.stopIx.get(id); if (s === undefined || this.fr.netOf[s] < 0) continue; const n = this.fr.netOf[s]; (by.get(n) || by.set(n, new Set()).get(n)).add(this.fr.nodeOf[s]); }
    this.passNodes = by; this.fr.setPass([...by].map(([net, nodes]) => ({ net, nodes })));
  }

  // các ga đi bộ tới được từ một điểm: Map nút → {min, m, exit, sta, way}. way: ga khác tên nhưng cùng một cụm với chính ga khách chọn (銀座 ↔ 銀座一丁目) thì coi như đã tới nơi, chỉ ghi lại số mét còn phải đi để nói ra
  access(pt, o) {
    const net = this.net, sp = kmh(o.speedKmh), out = new Map();
    const one = (x, s, min, m, exit, way) => { const c = out.get(x); if (!c || min < c.min) out.set(x, { min, m, exit, sta: s, ...(way ? { way } : {}) }); }, put = (s, min, m, exit, way) => { for (const x of [...net.staStops[s].flatMap(v => [v * 2, v * 2 + 1]), ...net.virt[s]]) one(x, s, min, m, exit, way); };
    if (pt.sta != null) {
      put(pt.sta, 0, 0, null); const cx = net.cx[pt.sta];
      for (const a of net.staStops[pt.sta]) for (let k = net.xOff[a]; k < net.xOff[a + 1]; k++) { const b = net.xTo[k], s = net.sta[b]; if (s !== pt.sta && net.cx[s] === cx) put(s, net.xMin[k], 0, null, net.other(a, b) ? Math.round(net.between(a, b)) : 0); }
    }
    const la = pt.lat ?? net.sLat[pt.sta], lo = pt.lon ?? net.sLon[pt.sta]; let L = net.around(la, lo, o.maxWalk).filter(x => x.w <= o.maxWalk * 1.5); // gần theo đường chim bay mà phải vòng qua cầu thì không gần
    if (pt.sta == null) for (const r of [2500, 5000, 12000]) { if (L.length >= (r === 2500 ? 2 : 1)) break; L = net.around(la, lo, r).slice(0, 4); }
    // từ ga sang ga bên cạnh: cùng một số mét, cùng một giới hạn với lúc đổi tàu. Hai chỗ lệch nhau thì app bảo đi tàu ra ga kế rồi vòng về chỉ để được "đổi tàu" (本川越 → 川越市)
    const W = pt.sta != null ? new Map(net.walkLinks(o.maxLink)[pt.sta]) : null; if (W) { const had = new Set(L.map(x => x.sta)); for (const sta of W.keys()) if (!had.has(sta)) L.push({ sta }); }
    for (const x of L) { if (pt.sta != null && net.cx[x.sta] === net.cx[pt.sta]) continue; for (const [v, door, exit, deep] of net.doors(x.sta, la, lo)) { const m = Math.min(door, W?.get(x.sta) ?? Infinity), min = Math.ceil(m / sp + deep * FLOOR) + o.stationMin; for (const y of [v * 2, v * 2 + 1, ...net.virt[x.sta].filter(w => net.phys[w] >> 1 === v)]) one(y, x.sta, min, m, exit); } }
    return out;
  }

  // --- chặng tàu trực tiếp giữa hai nút (kể cả tuyến khác chung sân ở cả hai đầu)
  twins(v) { const n = this.net; this._tw ||= new Map(); let t = this._tw.get(v); if (!t) { t = [v]; for (const s of n.staStops[n.sta[v >> 1]]) for (const x of [s * 2, s * 2 + 1]) if (x !== v && n.near.get(v * 65536 + x) === 0) t.push(x); this._tw.set(v, t); } return t; }
  /* Các (mẫu, i, j, nút lên, nút xuống) đi thẳng từ a tới b. Ở ga giáp ranh một đoàn tàu được ghi hai lần liền nhau (vào ga với tên tuyến cũ,
     rời ga với tên tuyến mới): lên tàu lấy lần ghi sau (đúng giờ rời ga, số sân, tên tuyến trên bảng), xuống tàu lấy lần ghi trước, với chỗ đứng thật (Network.join). */
  hops(a, b) {
    a = this.net.phys[a]; b = this.net.orig[b]; this._hp ||= new Map(); const key = a * 65536 + b; let r = this._hp.get(key); if (r) return r; r = []; const had = new Set();
    const { nOff, nPat, nPos, pOff, len, nodes, run } = this.tt, B = new Set(this.twins(b)), st = q => this.net.sta[nodes[q] >> 1];
    for (const v of this.twins(a)) for (let x = nOff[v]; x < nOff[v + 1]; x++) {
      const p = nPat[x], o = pOff[p]; let i = nPos[x], j = i + 1; while (j < len[p] && !B.has(nodes[o + j])) j++; if (j >= len[p] || st(o + j) === st(o + i)) continue;
      while (st(o + i + 1) === st(o + i)) i++; while (st(o + j - 1) === st(o + j)) j--;
      const k = p * 65536 + i * 256 + j; if (!had.has(k)) { had.add(k); r.push([p, i, j, nodes[o + i], run.nodes[o + j]]); }
    }
    this._hp.set(key, r); if (this._hp.size > 4000) this._hp.clear(); return r;
  }
  /* Chuyến từ a tới b xong việc sớm nhất. ready: giờ có mặt ở sân (số, hoặc hàm theo nút lên tàu); cost: số phút còn phải đi sau khi xuống ở từng nút
     (cùng một ga nhưng tàu chạy suốt và tàu tới đó là hết có thể đứng ở hai sân khác hẳn nhau). */
  next(day, a, b, ready, cost = () => 0) {
    let best = null; for (const [p, i, j, v, u] of this.hops(a, b)) {
      const t = typeof ready === 'number' ? ready : ready(v), c = cost(u); if (!(t < 9999 && c < 9999)) continue; const k = day.first(p, i, t); if (k < 0) continue;
      const n = day.len[p], o = day.base[p] + k * n, x = { id: day.ids[day.tStart[p] + k], p, i, j, dep: day.dep[o + i], arr: day.arr[o + j], end: day.arr[o + j] + c };
      if (!best || x.end < best.end || (x.end === best.end && (x.dep > best.dep || (x.dep === best.dep && x.id < best.id)))) best = x;
    } return best;
  }
  // chuyến rời a muộn nhất mà tới b, đi thêm cost phút, vẫn không quá giờ t
  prev(day, a, b, t, cost = () => 0) {
    const r = day.reverse(); let best = null; for (const [p, i, j, , u] of this.hops(a, b)) {
      const c = cost(u); if (!(c < 9999)) continue; const n = day.len[p], k = r.first(p, n - 1 - j, FLIP - t + c); if (k < 0) continue;
      const f = day.trips(p) - 1 - k, o = day.base[p] + f * n, x = { id: day.ids[day.tStart[p] + f], p, i, j, dep: day.dep[o + i], arr: day.arr[o + j], end: day.arr[o + j] + c };
      if (!best || x.dep > best.dep || (x.dep === best.dep && (x.end < best.end || (x.end === best.end && x.id < best.id)))) best = x;
    } return best;
  }

  link(foot, a, b) { const M = foot.links ||= new Map(), k = a * 65536 + b; let l = M.get(k); if (l !== undefined) return l; l = null; for (let j = foot.off[a]; j < foot.off[a + 1]; j++) if (foot.to[j] === b) { l = { min: foot.min[j], kind: foot.kind[j], m: foot.m[j] }; break; } if (M.size > 60000) M.clear(); M.set(k, l); return l; }
  mins(foot, a, b) { return this.link(foot, a, b)?.min ?? Infinity; }
  // chuỗi chuyến đi xuôi từ lúc có mặt ở sân đầu (số hoặc hàm), và chuỗi muộn nhất để tới đích không quá t (off: phút từ sân cuối tới đích)
  forth(ctx, pairs, ready) {
    const { day, foot, E } = ctx, n = pairs.length, r = []; for (let k = 0; k < n; k++) {
      const z = r[k - 1], u = z && this.stand(z), x = this.next(day, ...pairs[k], z ? v => z.arr + this.mins(foot, u, v) : ready, k < n - 1 ? w => this.mins(foot, w, pairs[k + 1][0]) : w => E.get(w)?.min ?? Infinity); if (!x) return null; r.push(x);
    } return r;
  }
  back(ctx, pairs, t, off = w => ctx.E.get(w)?.min ?? Infinity) {
    const { day, foot } = ctx, r = []; for (let k = pairs.length - 1; k >= 0; k--) { const z = r[0], v = z && this.start(z), x = this.prev(day, ...pairs[k], z ? z.dep : t, z ? w => this.mins(foot, w, v) : off); if (!x) return null; r.unshift(x); } return r;
  }
  links(foot, rides) { return rides.slice(1).map((r, k) => this.link(foot, this.stand(rides[k]), this.start(r))); }

  // --- giá thật của chuỗi chặng
  fareParts(rides, turn = true) { // turn = false: bỏ qua luật quay đầu, tức số tiền cổng soát vé thật sự trừ
    const { netOf, nodeOf } = this.fr, { nodes, pOff } = this.tt, parts = []; let prevNode = -1;
    for (const r of rides) {
      const o = pOff[r.p]; let cur = null;
      for (let q = r.i; q <= r.j; q++) {
        const s = nodes[o + q] >> 1, n = netOf[s], k = nodeOf[s];
        if (!cur || n !== cur.net) {
          const G = cur && this.fr.gate(nodes[o + q - 1] >> 1, s); if (G) { cur.b = G[0]; cur.on.push(G[0]); cur = { net: n, a: G[1], b: k, on: [G[1], k] }; parts.push(cur); continue; } // lướt qua ga giáp ranh không dừng
          if (cur && q === r.j) break; // xuống ngay tại ga giáp ranh: thuộc hãng cũ
          if (!cur && q + 1 <= r.j && this.net.sta[nodes[o + q + 1] >> 1] === this.net.sta[s] && netOf[nodes[o + q + 1] >> 1] !== n) continue; // lên tại ga giáp ranh: tính từ hãng sau
          const last = parts[parts.length - 1];
          if (!cur && last && last.net === n && prevNode >= 0 && this.cont(prevNode, nodes[o + q], turn)) { cur = last; cur.b = k; cur.on.push(k); continue; }
          cur = { net: n, a: k, b: k, on: [k] }; parts.push(cur);
        } else { cur.b = k; cur.on.push(k); }
      }
      prevNode = nodes[o + r.j];
    }
    return parts.filter(p => p.net >= 0 && p.a !== p.b || p.net < 0);
  }
  // xuống ở nút u, lên ở nút v: vẫn là một vé? (cùng hãng, không ra cổng, không quay đầu)
  cont(u, v, turn = true) { const { netOf, nodeOf, same } = this.fr, a = u >> 1, b = v >> 1, n = netOf[a]; if (n !== netOf[b] || turn && this.fr.back(u, v)) return false; return nodeOf[a] === nodeOf[b] || same[n].has(nodeOf[a] * 1000 + nodeOf[b]) || this.net.sta[a] === this.net.sta[b]; }
  price(rides, o) {
    const cost = turn => { const parts = this.fareParts(rides, turn), f = this.fr.journey(parts.filter(p => p.net >= 0), o.kind); if (parts.some(p => p.net < 0)) { f.missing.push('?'); f.hole = '?'; } return f; }, a = cost(true);
    if (!rides.some((r, k) => k && this.fr.back(this.end(rides[k - 1]), this.start(r)))) return a; const b = cost(false); return b.yen > a.yen ? b : a; // quay đầu trong cùng một hãng: không bao giờ báo thấp hơn số phải trả
  }
  start(r) { return this.tt.nodes[this.tt.pOff[r.p] + r.i]; }
  end(r) { return this.tt.nodes[this.tt.pOff[r.p] + r.j]; }
  stand(r) { return this.tt.run.nodes[this.tt.pOff[r.p] + r.j]; } // chỗ tàu đứng thật lúc xuống

  // --- dựng hành trình hoàn chỉnh từ chuỗi (nút lên, nút xuống)
  assemble(ctx, pairs, mode) {
    const { foot, A, E } = ctx, n = pairs.length, { orig, phys } = this.net; pairs = pairs.map(([a, b]) => [phys[a], orig[b]]); let rides;
    if (mode.rev) { // phải đến trước mode.t: lấy muộn nhất có thể, rồi các chặng sau đi sớm nhất
      const b = this.back(ctx, pairs, mode.t); if (!b) return null; rides = this.forth(ctx, pairs, b[0].dep) || b; if (rides[n - 1].end > b[n - 1].end) rides = b;
    } else {
      const f = this.forth(ctx, pairs, v => mode.t + (A.get(v)?.min ?? Infinity)); if (!f) return null; const b = this.back(ctx, pairs, f[n - 1].end); rides = f;
      if (b && b[0].dep >= f[0].dep) { const g = this.forth(ctx, pairs, b[0].dep); rides = g && g[n - 1].end <= f[n - 1].end ? g : b; }
    }
    pairs = rides.map(r => [this.start(r), this.end(r)]); const L = this.links(foot, rides), acc = A.get(pairs[0][0]), eg = E.get(this.stand(rides[n - 1])); if (!acc || !eg || L.includes(null)) return null; // nút lên, xuống thật của các chuyến đã chọn
    const j = this.finish(ctx, pairs, L, acc, eg, rides);
    return n > 1 ? this.simplify(ctx, j, mode) : j;
  }
  /* Bỏ lần đổi tàu vô ích: nếu chuyến sau cũng dừng ở ga lên của chuyến trước (trước hay sau chỗ đổi, và còn kịp), lên thẳng chuyến đó;
     nếu chuyến trước chạy tiếp tới nơi không muộn hơn, ngồi yên; nếu chuyến sau quay lại một ga mà chuyến trước đã dừng, đổi ngay ở ga đó. */
  simplify(ctx, j, mode) {
    const { A, E, foot } = ctx, { rides, pairs } = j, { nodes, pOff, len, run } = this.tt, sta = v => this.net.sta[v >> 1];
    for (let k = 0; k + 1 < rides.length; k++) {
      const a = rides[k], b = rides[k + 1], S1 = sta(pairs[k][0]), S2 = sta(pairs[k + 1][1]), tb = this.tt.times(b.id), ta = this.tt.times(a.id); let np = null;
      for (let q = b.j - 1; q >= 0 && !np; q--) {
        const v = nodes[pOff[b.p] + q]; if (sta(v) !== S1) continue; const dep = tb[2 * q + 1];
        const ready = mode.rev ? a.dep : k ? rides[k - 1].arr + this.mins(foot, this.stand(rides[k - 1]), v) : mode.t + (A.get(v)?.min ?? 1e9);
        if (dep >= ready && (k || A.has(v))) np = [v, pairs[k + 1][1]];
      }
      for (let q = a.i + 1; q < len[a.p] && !np; q++) { const v = run.nodes[pOff[a.p] + q]; if (sta(v) === S2 && ta[2 * q] <= b.arr && (k + 2 < pairs.length ? this.link(foot, v, pairs[k + 2][0]) : E.has(v))) np = [pairs[k][0], v]; }
      const ok = x => x && x.yen <= j.yen && (mode.rev ? x.depart >= j.depart : x.arrive <= j.arrive);
      if (np) { const x = this.assemble(ctx, [...pairs.slice(0, k), np, ...pairs.slice(k + 2)], mode); if (ok(x)) return x; }
      const cx = v => this.net.cx[sta(v)], A1 = new Map(); for (let q = a.i + 1; q < a.j; q++) { const v = run.nodes[pOff[a.p] + q]; if (sta(v) !== S1 && !A1.has(cx(v))) A1.set(cx(v), [v, ta[2 * q]]); }
      for (let q = b.j - 1; q > b.i; q--) { const v = nodes[pOff[b.p] + q], z = A1.get(cx(v)); if (!z || sta(v) === S2) continue; const l = this.link(foot, z[0], v); if (!l || z[1] + l.min > tb[2 * q + 1]) continue;
        const x = this.assemble(ctx, [...pairs.slice(0, k), [pairs[k][0], z[0]], [v, pairs[k + 1][1]], ...pairs.slice(k + 2)], mode); if (ok(x)) return x; break; }
    }
    return j;
  }
  /* Vẫn những chuyến đó nhưng lên, đổi, xuống ở chỗ đỡ mệt hơn: đổi ngay trên một thềm thay vì chạy sang tầng khác, ngồi tới ga sát nơi đến
     thay vì xuống sớm rồi đi bộ. Không đắt hơn, không trễ hơn. */
  smooth(ctx, j, mode) {
    const time = x => (mode.rev ? -x.depart : x.arrive), effort = x => x.links.reduce((s, l) => s + hard(l), 0) + onFoot(x) / 50;
    for (let n = 0; n < 6; n++) { const x = this.easier(ctx, j).map(P => this.assemble(ctx, P, mode)).find(x => x && effort(x) < effort(j) && x.yen <= j.yen && x.fare.missing.length <= j.fare.missing.length && x.transfers <= j.transfers && x.dur <= j.dur && time(x) <= time(j)); if (!x) break; j = x; }
    return j;
  }
  // cũng là ngồi thêm một ga cho khỏi đi bộ, nhưng trễ hơn 1–3 phút hoặc đắt hơn một nấc giá vé: không thay thế, chỉ thêm vào danh sách để chọn (xem seat)
  sitting(ctx, j, mode) { const time = x => (mode.rev ? -x.depart : x.arrive); return onFoot(j) < EASE.m ? [] : this.easier(ctx, j, true).map(P => this.assemble(ctx, P, mode)).filter(x => x && x.yen >= j.yen && x.yen <= j.yen + THRIFT.yen && onFoot(x) < onFoot(j) && x.transfers <= j.transfers && time(x) - time(j) <= sitOn(onFoot(j) - onFoot(x))); }
  easier(ctx, j, ends = false) { // các cách lên/đổi/xuống khác trên đúng những chuyến này, đáng thử trước đứng trước (ends: chỉ đầu và cuối)
    const { A, E, foot } = ctx, { rides: R, pairs, links } = j, { nodes, pOff, len, run } = this.tt, cx = v => this.net.cx[this.net.sta[v >> 1]], out = [], n = R.length, tm = R.map(r => this.tt.times(r.id)), at = (k, q) => nodes[pOff[R[k].p] + q];
    const end = (k, M, m, t, lo, hi, set) => { let b = null; for (let q = lo; q < hi; q++) { const v = at(k, q), e = M.get(v); if (e && e.m < m - 50 && t(q, e) <= sitOn(m - e.m) && (!b || e.m < b.m)) b = { m: e.m, v }; } if (b) { const P = pairs.map(p => [...p]); set(P, b.v); out.push(P); } };
    end(n - 1, E, j.egress.m, (q, e) => tm[n - 1][2 * q] + e.min - j.arrive, R[n - 1].i + 1, len[R[n - 1].p], (P, v) => { P[n - 1][1] = v; });
    end(0, A, j.access.m, (q, e) => j.depart - (tm[0][2 * q + 1] - e.min), 0, R[0].j, (P, v) => { P[0][0] = v; });
    if (!ends) for (let k = 0; k + 1 < n; k++) {
      const h = hard(links[k]); if (!h) continue; const by = new Map(); let b = null; for (let w = 0; w < R[k + 1].j; w++) { const v = at(k + 1, w), c = cx(v); if (w + 1 < R[k + 1].j && cx(at(k + 1, w + 1)) === c) continue; /* ga ghi hai lần vì tàu chạy sang tuyến khác: lên ở sân của tuyến sau */ (by.get(c) || by.set(c, []).get(c)).push([v, tm[k + 1][2 * w + 1]]); }
      for (let q = R[k].i + 1; q < len[R[k].p]; q++) { const u = run.nodes[pOff[R[k].p] + q]; for (const [v, dep] of by.get(cx(u)) || []) { const l = this.link(foot, u, v); if (!l || hard(l) > h - 2 && hard(l)) continue; const spare = dep - tm[k][2 * q] - l.min; if (spare >= 0 && (!b || hard(l) < b.h || hard(l) === b.h && spare > b.spare)) b = { h: hard(l), spare, u, v }; } }
      if (b) { const P = pairs.map(p => [...p]); P[k][1] = b.u; P[k + 1][0] = b.v; out.push(P); }
    }
    return out;
  }
  finish(ctx, pairs, L, acc, eg, rides) {
    const { o } = ctx, n = rides.length, f = this.price(rides, o), depart = rides[0].dep - acc.min, arrive = rides[n - 1].arr + eg.min;
    const walkM = acc.m + eg.m + L.reduce((s, l) => s + l.m, 0), sp = kmh(o.speedKmh);
    const walkMin = Math.round(walkM / sp), y = rides.some(r => this.rideLines(r).has(this.Y)), long = [], far = (m, at, k = 0, out = false) => { if (out || o.longWalk && m >= o.longWalk) long.push({ at, k, m, ...(out ? { out: true } : {}) }); }, one = o.oneStation;
    far(acc.m, 'start', 0, one && ctx.from.sta != null && acc.m > 0); L.forEach((l, k) => far(l.m, 'change', k, one && this.net.other(this.stand(rides[k]) >> 1, this.start(rides[k + 1]) >> 1))); far(eg.m, 'end', 0, one && ctx.to.sta != null && eg.m > 0);
    return { pairs, links: L, access: acc, egress: eg, rides, fare: f, yen: f.yen, depart, arrive, dur: arrive - depart, transfers: n - 1, walkM, walkMin, long, useY: y, key: pairs.map(p => p.join('-')).join('|') };
  }
  rideLines(r) { const S = new Set(); for (const l of this.tt.desc[this.tt.pk.desc[r.id]]) { const d = this.tt.desc[this.tt.pk.desc[r.id]], k = d.indexOf(l), end = k + 1 < d.length ? d[k + 1].i0 : 255; if (l.i0 < r.j && end > r.i) S.add(l.line); } return S; }
  // điểm "cân bằng": tiền vé + thời gian + số lần đổi + đi bộ, tất cả quy ra yên
  score(j, mode, o) { const wait = mode.rev ? mode.t - j.depart : j.arrive - mode.t; return j.yen + NOFARE * j.fare.missing.length + o.vot * wait + o.perTransfer * j.transfers + o.walkYen * j.walkMin; }

  /* Không ai muốn đi bộ xa giữa hai ga, nên mặc định bỏ hẳn các đoạn đi bộ ngoài đường dài từ `longWalk` mét trở lên
     (với đoạn từ nhà ra ga và từ ga tới nơi cũng vậy, trừ khi quanh đó không có ga nào gần hơn; ga trong vé tháng hoặc trên tuyến
     đang ưu tiên thì được xa hơn một chút, vì đó là ga người dùng vẫn đi). Tránh chỉ có nghĩa khi đỡ được nhiều: ga gần nhất đã 570 m thì
     ga 605 m cũng thế thôi, đừng bắt đi vòng ba chuyến tàu để né nó (Shibuya → 代官山). any = true: giữ tất cả, dùng khi không còn đường nào khác.
     Bật "chỉ đổi tàu trong cùng một ga" (oneStation) thì bỏ luôn mọi chỗ phải ra khỏi ga để sang ga khác, và ga gần nhất mới được đi quá `longWalk`;
     any = 'out': cho sang ga khác nhưng vẫn né đi bộ dài. */
  context(q, any = false) {
    const o = this.opts(q.opts), far = any !== true && o.longWalk || Infinity, one = !any && o.oneStation; this.setPass(o.pass);
    const sd = serviceDay(q.date), day = this.tt.day(sd.bit, o.paid, this.isPaid);
    const foot = this.router.footpaths({ speed: kmh(o.speedKmh), buffer: o.buffer, maxLink: o.maxLink, far, stay: one });
    const near = (M, pt) => { if (one && pt.sta != null) return new Map([...M].filter(([, x]) => !x.m)); if (far === Infinity) return M; let m = Infinity; for (const x of M.values()) m = Math.min(m, x.m); if (o.oneStation) return new Map([...M].filter(([, x]) => x.m < far || x.m <= m + (m >= far ? SAME : SAME / 2)));
      return new Map([...M].filter(([, x]) => x.m < far || x.m < m + far / 2 && (m >= far || this.usual(x.sta, o)) || x.m <= m + SAME)); };
    return { o, sd, day, foot, A: near(this.access(q.from, o), q.from), E: near(this.access(q.to, o), q.to), from: q.from, to: q.to, far };
  }
  usual(sta, o) { const { netOf, nodeOf } = this.fr; return this.net.staStops[sta].some(s => o.prefY && this.net.line[s] === this.Y || !!this.passNodes?.get(netOf[s])?.has(nodeOf[s])); }
  vec(M) { const a = new Float32Array(this.net.nAll).fill(Infinity); for (const [v, x] of M) a[v] = x.min; return a; }
  far(M) { const a = new Float32Array(this.net.nAll); for (const [v, x] of M) a[v] = x.m; return a; }
  list(M) { return [...M].map(([v, x]) => [v, x.min, x.m]); }

  /* q: {from:{lat,lon}|{sta}, to, date (ngày khai thác), t (phút, có thể ≥1440), rev (đến trước t?), opts} */
  plan(q) {
    const T0 = Date.now(), rev = !!q.rev, mode = { rev, t: q.t }; let ctx = this.context(q), g = this.gather(ctx, mode), only = false, out = false;
    if (g.reason && g.reason !== 'walk-only' && ctx.o.oneStation) { const c = this.context(q, 'out'), x = this.gather(c, mode); if (!x.reason) { ctx = c; g = x; out = true; } } // không có cách nào ở yên trong ga: cho sang ga khác
    if (g.reason && g.reason !== 'walk-only' && ctx.o.longWalk) { const c = this.context(q, true), x = this.gather(c, mode); if (!x.reason) { ctx = c; g = x; only = true; } else if (x.reason === 'walk-only') g = x; } // không có đường nào khác: đành đi bộ dài
    const { o } = ctx, res = { ok: false, date: q.date, service: ctx.sd, t: q.t, rev, opts: o, stats: g.st }, direct = this.walkOnly(q.from, q.to, o); if (direct.min <= 45) res.walk = direct;
    if (g.reason) { res.reason = g.reason === 'no-service' && direct.m < (o.longWalk || DEFAULTS.longWalk) ? 'walk-only' : g.reason; if (res.reason === 'walk-only') res.walk = direct; return res; } // hết tàu mà nơi đến ngay gần đó: cứ đi bộ
    let B = this.choose(res, g.all, mode, o), L = only || !o.longWalk ? null : this.longer(q, B, mode);
    if (L && o.oneStation && !out && this.stuck(L.all, B, mode)) { const c = this.context(q, 'out'), x = this.gather(c, mode); if (!x.reason && this.stuck(x.all, B, mode)) { ctx = c; g = x; out = true; for (const k of ['floor', 'quick']) delete res[k]; B = this.choose(res, g.all, mode, o); L = this.longer(q, B, mode); } }
    const st = res.stats; st.cand = g.all.length; st.ms = Date.now() - T0; res.ok = true; res.onlyLong = only; res.onlyOut = out; const near = this.widen(res, L, g.all, mode, o), y = this.otherY(res, g.all, mode, o);
    res.onlyOut = out && CATS.some(c => res[c].j.long.some(l => l.out)); // được phép sang ga khác nhưng rốt cuộc không thẻ nào cần: đừng nói là hết cách
    res.extra = [y, near && near.j !== y?.j ? near : null, L && this.otherLong(L, B, res, mode)].filter(Boolean); const e = this.otherEasy(res, g.all, mode, o); if (e) res.extra.push(e);
    res.skip = L && o.oneStation && !res.onlyOut ? this.skipped(L, res, mode, o) : null;
    const seen = new Set(), done = (c, j) => { if (!seen.has(j)) { seen.add(j); this.deadline(c, j, mode); this.more(c, j); } }; for (const c of CATS) done(res.wide.includes(c) ? L.ctx : ctx, res[c].j); for (const x of [...res.extra, res.skip]) if (x) done(x.ctx || ctx, x.j);
    res.lastAny = this.lastAny(ctx.far === Infinity ? ctx : this.context(q, true)); res.ctx = ctx; st.msAll = Date.now() - T0;
    return res;
  }
  /* Gom các hành trình đáng xét. quick: chỉ lấy đường nhanh nhất và dò nhanh đường rẻ (dùng cho phần "cách khác"). */
  gather(ctx, mode, quick = null) { // quick = số yên: chỉ dò các đường không đắt hơn mức này. Hoặc là hàm (giờ sớm nhất, giá của nó) → [số yên, [{yen, m, t}…]]: mỗi {yen, m, t} là một lượt dò thêm mọi đường tới không muộn hơn t, không đắt hơn yen, đi bộ không quá m mét
    const { o, day, foot, A, E } = ctx, R = this.router, net = this.net, { rev } = mode;
    const d = rev ? day.reverse() : day, S = rev ? E : A, D = rev ? A : E, t0 = rev ? FLIP - mode.t : mode.t, src = this.list(S), dst = this.vec(D), st = { lb: 0, labels: 0, runs: 0, cut: false };
    if (!A.size || !E.size) return { reason: !A.size ? 'no-station-near-start' : 'no-station-near-end', st };
    const r1 = R.fastest(d, foot, src, t0, dst, { rounds: o.straight ? 1 : ROUNDS }); // straight: chỉ tàu đi thẳng (thẻ vé tháng ở màn hình chính)
    let g = 30000, k1 = -1; r1.tgt.forEach(([t], k) => { if (t < g) { g = t; k1 = k; } });
    if (k1 < 0) return { reason: 'no-service', st };
    const cand = new Map(), add = (legs, dd) => { const pairs = legs.map(l => [dd.nodes[dd.pOff[l.p] + l.i], dd.nodes[dd.pOff[l.p] + l.j]]); const pp = (rev ? pairs.reverse().map(([a, b]) => [b, a]) : pairs).map(([a, b]) => [net.phys[a], net.orig[b]]); const key = pp.map(p => p.join('-')).join('|'); if (cand.has(key)) return cand.get(key); const j = this.assemble(ctx, pp, mode); if (j) { j.score = this.score(j, mode, o); if (!cand.has(j.key)) cand.set(j.key, j); } return j; };
    let prevT = 30000; r1.tgt.forEach(([t, v], k) => { if (t < prevT && t < 30000) { prevT = t; add(R.unwind(r1, k + 1, v), d); } });
    let also = []; if (typeof quick === 'function') [quick, also] = quick(rev ? g - FLIP : g, Math.min(Infinity, ...[...cand.values()].filter(j => (rev ? FLIP - j.depart : j.arrive) <= g).map(j => j.yen)));
    // khoảng thời gian chấp nhận thêm để đổi lấy giá rẻ hơn
    const slack = Math.max(45, Math.min(150, Math.round((g - t0) * .75 + 30))), Tmax = g + slack, none = new Float32Array(net.nAll).fill(Infinity), D0 = this.list(D);
    if (o.straight) return { all: [...cand.values()], st }; if (quick !== null && quick < 0 && !also.length) return this.useful(ctx, mode, cand, st);
    // giờ muộn nhất phải có mặt ở từng nút để tới đích không quá T: dò ngược tới tận giờ xuất phát, không dừng sớm khi đã chạm điểm đi
    const until = T => { const b = R.fastest(d._r ? d._r : d.reverse(), foot, D0, FLIP - T, none, { rounds: ROUNDS, bound: FLIP - t0 + 1 }), N = net.nAll, L = new Int16Array(N), a = new Uint8Array(N).fill(99), q = new Uint8Array(N).fill(99); for (let v = 0; v < N; v++) { const m = Math.min(b.best[v], b.ready[v]); L[v] = m < 30000 ? FLIP - m : -1; }
      for (let r = b.R.length - 1; r >= 0; r--) { const { rdT, arT } = b.R[r]; for (let v = 0; v < N; v++) { if (rdT[v] < 30000) a[v] = r; if (arT && arT[v] < 30000) q[v] = r; } } return { t: L, a, q }; };
    const cxOf = M => new Set([...M.keys()].map(v => net.cx[net.sta[v >> 1]])), full = j => j.yen + NOFARE * j.fare.missing.length, cheapest = () => Math.min(...[...cand.values()].map(full)), cap = quick === null ? cheapest() : Math.min(quick, cheapest());
    const extra = this.fr.margin(new Set([...A.keys(), ...E.keys()].map(v => this.fr.netOf[v >> 1]))), top = Math.max(...[...cand.values()].map(j => j.score - o.vot * (g - t0)));
    let latest = until(Tmax); // ga nào tới sớm nhất cũng đã quá giờ muộn nhất thì không thể nằm trên đường đi
    const f1 = R.fastest(d, foot, src, t0, none, { rounds: ROUNDS, bound: Tmax + 1 }), ok = new Uint8Array(net.nAll); for (let v = 0; v < net.nAll; v++) ok[v] = Math.min(f1.best[v], f1.ready[v]) <= latest.t[v] ? 1 : 0;
    const LB = R.fareBound(cxOf(D), R.cxLinks(o.maxLink, ctx.far), quick === null ? Math.max(top, cap) + extra + o.yMaxYen + 1 : Math.max(cap, ...also.map(x => x.yen)) + 1, o.kind, ok); let lb = Infinity; for (const c of cxOf(S)) lb = Math.min(lb, LB.B[0][c]); st.lb = lb;
    const run = (budget, x) => { const m = R.fares(d, foot, src, t0, dst, latest, LB, budget, { rounds: 7, kind: o.kind, rev, maxLabels: 150000, ...x }); st.labels += m.labels; st.runs++; st.cut ||= m.cut; return m; };
    const take = (m, y) => { // chỉ dựng lại những hành trình không thua hành trình khác về cả giờ, tiền và số lần đổi; y: chỉ lấy các đường có đi tuyến ưu tiên
      const front = [], L = y ? m.dest.filter(x => x[4]) : m.dest; L.sort((a, b) => a[1] - b[1] || a[0] - b[0] || a[2] - b[2]);
      for (const x of L) { if (front.length > 90) break; if (!front.some(z => z[0] <= x[0] && z[1] <= x[1] && z[2] <= x[2])) front.push(x); }
      for (const x of front) add(m.unwind(x[3]), d);
    };
    // 1. Rẻ nhất: dò nhanh để có một giá tốt, rồi dò chắc chắn với trần là giá đó. Quá nhiều nhánh thì dừng (st.cut = true).
    if (cap >= 0) take(run(cap, { loose: true, tighten: true })); const wy = o.walkYen / kmh(o.speedKmh); for (const x of also) if (x.yen >= lb) { latest = until(Math.min(Tmax, rev ? x.t + FLIP : x.t)); take(run(x.yen + wy * x.m, { loose: true, walk: { yen: wy, out: this.far(D) } })); } if (quick !== null) return this.useful(ctx, mode, cand, st); take(run(cheapest(), { tighten: true })); if (extra) take(run(cheapest() + extra, { loose: true }));
    // 2. Cân bằng: chỉ dò những nhánh còn có thể đạt điểm không kém điểm tốt nhất đang có, xét theo từng mốc giờ tới nơi.
    { const max = Math.min(...[...cand.values()].map(j => j.score)), last = Math.min(Tmax, t0 + Math.floor((max - cheapest()) / o.vot)), n = Math.max(1, Math.min(6, last - g)), by = [], keep = latest; let from = g;
      for (let i = 1; i <= n && from <= last; i++) { const T = i === n ? last : g + Math.floor((last - g) * i / n); if (T < from) continue; by.push({ ...until(T), cost: from - t0 }); from = T + 1; }
      latest = by[by.length - 1] || latest; take(run(max + 5 - o.vot * (g - t0), { score: { vot: o.vot, per: o.perTransfer, max: max + 5, by, walk: o.walkYen / kmh(o.speedKmh), out: this.far(D) } })); latest = keep; }
    // 3. Ưu tiên Yūrakuchō: đường nhanh nhất có đi tuyến này, và các đường qua tuyến này không đắt quá mức chấp nhận.
    // Chưa tính tuyến ưu tiên mà đã nên đi bộ thì ưu tiên không biến đoạn đi bộ thành đi tàu vòng
    if (o.prefY && this.walkOnly(ctx.from, ctx.to, o).min <= 45) { const plain = this.useful(ctx, mode, new Map(cand), st); if (plain.reason) return plain; }
    if (o.prefY) { const b = this.bests([...cand.values()], mode), { isY, isF } = this; if (CATS.some(c => !this.keen(b[c]))) { for (const f of [isY, isF]) for (const L of R.through(d, foot, f1, t0, dst, f)) add(L, d); take(run(Math.max(...CATS.map(c => full(b[c]))) + o.yMaxYen, { isY, loose: true }), true); } }
    return this.useful(ctx, mode, cand, st);
  }
  useful(ctx, mode, cand, st) {
    const net = this.net, { o } = ctx; // lên và xuống ở cùng một ga (đi một vòng rồi quay về), hoặc riêng phần đi bộ đã bằng đi bộ thẳng tới nơi, hoặc bớt chưa tới EASE.m mét (chưa tới một phần năm) quãng đi bộ mà lại lâu hơn đi bộ: đi tàu chỉ thêm việc.
    // Đường bớt được từ EASE.m mét tới một phần năm vẫn giữ khi nó sớm hơn mọi đường còn lại từ 10 phút: bỏ nó thì thẻ "nhanh nhất" sai
    const cxAt = v => net.cx[net.sta[v >> 1]], W = this.walkOnly(ctx.from, ctx.to, o), idle = (j, less = Math.max(EASE.m, W.m / 5)) => { const m = onFoot(j); return m >= Math.max(W.m, 1) || m > 0 && m > W.m - less && j.dur >= W.min; }, fine = new Map(), keep = j => { j.score = this.score(j, mode, o); if (!fine.has(j.key)) fine.set(j.key, j); };
    for (const c of cand.values()) { const j = this.smooth(ctx, c, mode); keep(j); this.sitting(ctx, j, mode).forEach(keep); }
    const { time } = this.orders(mode), L = [...fine.values()].filter(j => cxAt(j.pairs[0][0]) !== cxAt(j.pairs[j.pairs.length - 1][1]) && !idle(j, EASE.m)), first = Math.min(...L.filter(j => !idle(j)).map(time)), all = first < Infinity ? L.filter(j => !idle(j) || time(j) <= first - LONG_GAIN.min) : []; return all.length ? { all, st } : { reason: cand.size ? 'walk-only' : 'no-service', st };
  }
  walkOnly(a, b, o) {
    const net = this.net, at = p => (p.sta != null ? [net.sLat[p.sta], net.sLon[p.sta]] : [p.lat, p.lon]), A = at(a), B = at(b), L = [a, b].map((p, i) => (p.sta != null ? net.walk(p.sta, ...(i ? A : B)) : 0)).filter(Boolean); let m = L.length ? Math.min(...L) : street(meters(...A, ...B));
    if (L.length === 2) m = net.apart(a.sta, b.sta); // ga tới ga: cùng một số với lúc đổi tàu
    // giữa hai điểm bất kỳ: không thể ngắn hơn (từ ga cạnh điểm này tới điểm kia) − (từ ga đó tới điểm này); nhờ vậy biết có sông, có đường ray chắn giữa
    // nhưng cũng không dài hơn đi vòng qua chính một ga gần đó (bảng đi bộ quanh ga ở xa chỉ biết thô)
    if (!L.length) { const near = (r, n) => [[A, B], [B, A]].flatMap(([p, q]) => net.around(...p, r).slice(0, n).map(x => [x, p, q])), far = Math.max(...near(800, 6).map(([x, , q]) => net.walk(x.sta, ...q) - x.w), 0); if (far > m * 1.15) m = Math.round(Math.max(m, Math.min(far, ...near(o.maxWalk || DEFAULTS.maxWalk, 12).map(([x, p, q]) => net.through(x.sta, p, q))))); }
    return { m, min: Math.ceil(m / kmh(o.speedKmh)) };
  }

  /* Thứ tự so sánh của từng loại. Hoà ở tiêu chí chính thì lấy đường nhẹ nhàng hơn: ít đổi tàu, ít đi bộ, ra khỏi nhà muộn hơn;
     vẫn hoà thì theo mã hành trình để lần nào cũng ra cùng một kết quả. */
  orders(mode) {
    const time = j => mode.rev ? -j.depart : j.arrive, ease = j => j.score + 5 * j.dur, tie = (a, b) => ease(a) - ease(b) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);
    const effort = j => time(j) + j.dur / 2 + THRIFT.x * j.transfers + j.walkMin; return { time, effort, fastest: (a, b) => time(a) - time(b) || tie(a, b), cheapest: (a, b) => a.yen - b.yen || effort(a) - effort(b) || time(a) - time(b) || tie(a, b), balanced: (a, b) => a.score - b.score || tie(a, b) };
  }
  pool(all, c) { const k = c === 'fastest' ? all : all.filter(j => !j.fare.missing.length); return k.length ? k : all; }
  /* Đường tốt nhất của loại c trong một danh sách. "Rẻ nhất": không ai đi lâu thêm nửa tiếng để đỡ 7 yên, nên trong các đường chỉ đắt hơn vài chục yên
     mà không tới muộn hơn, lấy đường có (tiền + 1 yên mỗi phút tới muộn hơn, nửa yên mỗi phút cả chuyến lâu hơn, 1 yên mỗi phút đi bộ, 13 yên mỗi lần đổi tàu thêm, 10 yên mỗi lần bớt được) thấp nhất; bằng giá thì cũng so như vậy. */
  top(L, c, mode) {
    const O = this.orders(mode), m = L.reduce((a, b) => O[c](a, b) <= 0 ? a : b); if (c !== 'cheapest') return m;
    const gain = x => m.yen - x.yen + O.effort(m) - O.effort(x) - (THRIFT.x - THRIFT.less) * Math.max(0, m.transfers - x.transfers);
    return L.reduce((a, x) => { if (x.yen <= m.yen || x.yen > m.yen + THRIFT.yen || O.time(x) > O.time(m)) return a; const d = gain(x) - gain(a); return d > 0 || !d && O.cheapest(x, a) < 0 ? x : a; }, m);
  }
  /* Cùng những chuyến đó mà ngồi thêm một ga là khỏi phải đi bộ (trễ hơn vài phút hoặc thêm vài chục yên): ngồi thêm.
     Chuyến khác cũng vậy, miễn không tới muộn hơn và không đổi tàu nhiều hơn: 新宿 → 西船橋 đừng đi bộ 500 m sang 新宿三丁目 để đỡ 31 yên mà còn tới sau 15 phút. */
  seat(m, L, mode) {
    if (onFoot(m) < EASE.m) return m; const { time } = this.orders(mode), same = x => x.rides.length === m.rides.length && x.rides.every((r, k) => r.id === m.rides[k].id), fine = x => x.yen <= m.yen + THRIFT.yen && x.transfers <= m.transfers && time(x) <= time(m);
    return L.reduce((a, x) => { const w = onFoot(m) - onFoot(x); return onFoot(x) < onFoot(a) && (same(x) || fine(x)) && x.yen - m.yen <= w / THRIFT.m && time(x) - time(m) <= sitOn(w) ? x : a; }, m);
  }
  // đường nhanh nhất m phải đi quá rồi quay lại (vé thứ hai): có đường không quay lại, rẻ hơn, mà chỉ chậm hơn vài phút thì lấy đường đó
  ahead(m, L, mode) { const n = this.turns(m), { time, fastest } = this.orders(mode); if (!n) return m; const S = L.filter(x => m.yen - x.yen >= BACK.yen && time(x) - time(m) <= BACK.min && this.turns(x) < n && x.transfers <= m.transfers); return S.length ? S.reduce((a, b) => (fastest(a, b) <= 0 ? a : b)) : m; }
  // đường nhanh nhất m bắt đi bộ nhiều: có đường không đắt hơn, không đổi tàu nhiều hơn, bớt được cứ 150 m mới trễ thêm 1 phút (tối đa 3 phút) thì lấy đường đó
  light(m, L, mode) { const { time, fastest } = this.orders(mode); if (m.walkM < EASE.m) return m; const S = L.filter(x => { const w = m.walkM - x.walkM; return w >= EASE.m && x.yen <= m.yen && x.transfers <= m.transfers && time(x) - time(m) <= sitOn(w); }); return S.length ? S.reduce((a, b) => (fastest(a, b) <= 0 ? a : b)) : m; }
  bests(all, mode) { const out = {}; for (const c of CATS) out[c] = this.top(this.pool(all, c), c, mode); const f = out.fastest, P = this.pool(all, 'fastest'), a = this.ahead(f, P, mode); out.fastest = this.light(a, P, mode); out.over = out.fastest === f ? null : f; out.turn = a !== f; return out; }
  gap(x, best, mode) { const { time } = this.orders(mode); return { dt: time(x) - time(best), dd: x.dur - best.dur, dy: x.yen - best.yen, dx: x.transfers - best.transfers, dw: x.walkM - best.walkM, ...((x.fare?.missing.length || best.fare?.missing.length) && (x.fare?.hole !== best.fare?.hole || x.fare?.hole === '?') ? { du: true } : {}) }; } // du: có đường chưa biết đủ giá, dy không nói lên gì (cùng thiếu đúng một đoạn thì vẫn so được)
  /* Ưu tiên Yūrakuchō: nhận đường qua tuyến này khi không chậm hơn (tới muộn hơn, hay cả chuyến lâu hơn) yMaxMin phút, không đắt hơn yMaxYen yên, không thêm quá một lần đổi tàu;
     nếu nó còn rẻ hơn hẳn (nhờ vé tháng chẳng hạn) thì chấp nhận chậm tới gấp đôi, nhưng chỉ ở thẻ rẻ nhất, hoặc khi đường kia đi Tōjō
     (đúng cái người bật ưu tiên muốn tránh). Đường kia là tàu Fukutoshin chạy thẳng thì không: 地下鉄成増 → 中目黒 đừng chậm thêm nửa tiếng. */
  worthY(d, o, more) { return d.dy <= o.yMaxYen && d.dx <= 1 && Math.max(d.dt, d.dd) <= (more && d.dy <= -Y_SAVE ? 2 : 1) * o.yMaxMin; }
  // y có đáng đi so với MỌI đường khác tới sớm hơn hoặc cùng lúc mà không đổi tàu nhiều hơn (không chỉ so với đường tốt nhất)? Nếu không, sẽ có thẻ vừa chậm vừa không rẻ hơn
  sound(y, all, mode, o, c) { return all.every(x => { if (x === y) return true; const d = this.gap(y, x, mode); return d.dx < 0 && Math.max(d.dt, d.dd) <= o.yMaxMin - 10 * d.dx && d.dy <= o.yMaxYen - 100 * d.dx || (this.keen(x) ? d.dt <= 0 || d.dy < 0 : d.dt < 0 || this.worthY(d.dy < 0 ? { ...d, dd: d.dt } : d, o, c === 'cheapest' || this.alongT(x)) && !(d.dy >= 0 && this.needless(y, x) || d.dy > -THRIFT.yen && this.token(y, x))); }); } // rẻ hơn vài yên không đáng để đổi thêm một lần tàu mà ngồi Yūrakuchō có một hai ga
  choose(res, all, mode, o) {
    const rank = j => this.liked(j, o), O = this.orders(mode), B = this.bests(all, mode), sat = {}, least = this.pool(all, 'cheapest').reduce((a, b) => O.cheapest(a, b) <= 0 ? a : b);
    for (const c of CATS) {
      const best = B[c], P = this.pool(all, c); let j = best, pref = null;
      if (o.prefY) {
        const D = x => this.gap(x, best, mode), first = (L, bad) => (L = L.filter(x => !bad(x, best) && !(x.long.length > best.long.length && (o.oneStation || c !== 'cheapest' && this.alongF(best))) && this.worthY(D(x), o, c === 'cheapest' || this.alongT(best)) && (c !== 'cheapest' || x.yen - least.yen <= (this.alongF(least) ? Math.min(THRIFT.yen, o.yMaxYen) : o.yMaxYen)) && this.sound(x, c === 'cheapest' ? P.filter(z => z.yen <= x.yen + THRIFT.yen) : P, mode, o, c))).length ? this.top(L, c, mode) : null, Ys = P.filter(x => x.useY), real = Ys.filter(x => !this.needless(x, best)); let y;
        if (this.keen(best)) pref = { state: 'same' };
        else if ((y = first(Ys.filter(x => this.keen(x)), (a, b) => this.needless(a, b)) || !best.useY && first(Ys, (a, b) => this.needless(a, b)))) { // có đường qua Yūrakuchō nào hơn hẳn nó thì lấy đường đó, dù chỉ đi tuyến này một hai ga
          const w = y, G = Ys.filter(z => !this.fake(z, best) && O.time(z) <= O.time(w) && (z.yen <= w.yen && z.transfers <= w.transfers || O[c](z, w) < 0 && !this.needless(z, best) && z.yen < best.yen && z.transfers <= w.transfers)); if (G.length) y = this.top(G, c, mode); j = y; pref = { state: 'used', ...D(y), base: this.brief(best) };
        } else if (best.useY) pref = { state: 'same' }; // đi Tōjō tới 池袋 rồi mới sang Yūrakuchō: hết cách khác thì thôi
        else if (this.alongF(best)) pref = { state: 'shared' }; // đi tàu Fukutoshin trên đoạn chung đường với Yūrakuchō
        else if (this.alongT(best) && (y = first(P.filter(x => !x.useY && this.alongF(x)), (a, b) => a.yen > b.yen || this.turns(a) > this.turns(b) || this.loops(a) > this.loops(b)))) { j = y; pref = { state: 'usedF', ...D(y), base: this.brief(best) }; }
        else if (!real.length) pref = { state: 'none' };
        else { let r = this.top(real, c, mode); const w = this.top(Ys, c, mode); if (O.time(r) - O.time(w) > o.yMaxMin) r = w; pref = { state: 'skip', ...D(r), y: this.brief(r) }; } // nói về đường tốt nhất qua tuyến này, đừng nêu một đường tệ hơn thế
      }
      let s = this.seat(j, P.filter(x => rank(x) >= rank(j)), mode); if (s !== j) { // ngồi thêm rồi thì so lại: có đường nào không thua gì mà hơn thì lấy
        const w = s; s = P.filter(x => O.time(x) <= O.time(w) && x.yen <= w.yen && x.transfers <= w.transfers && x.walkMin <= w.walkMin && rank(x) >= rank(w) && (!this.needless(x, best) || this.needless(w, best))).reduce((a, x) => (O[c](x, a) < 0 ? x : a), w); sat[c] = j; j = s; if (pref?.base) Object.assign(pref, this.gap(j, best, mode)); }
      res[c] = { j, pref };
    }
    // thẻ "nhanh nhất" không được chậm hơn, hay đắt hơn hẳn mà không được gì, so với một thẻ khác cũng hợp ý ưu tiên
    const over = (x, j) => j.yen < x.yen - THRIFT.yen && O.time(j) <= O.time(x) && j.transfers <= x.transfers && j.dur <= x.dur; // x đắt hơn hẳn j mà không hơn được điều gì
    if (o.prefY) for (const c of ['cheapest', 'balanced']) { const x = res[c].j, f = res.fastest.j; if ((O.time(x) < O.time(f) || over(f, x)) && rank(x)) res.fastest = (rank(B.fastest) > 1 || rank(B.fastest) && rank(x) < 2) && B.fastest !== f ? { j: B.fastest, pref: { state: B.fastest.useY ? 'same' : 'shared' } } : { j: x, pref: { state: x.useY ? 'used' : 'usedF', ...this.gap(x, B.fastest, mode), base: this.brief(B.fastest) } }; }
    // và hai thẻ kia không được thua hẳn thẻ bên cạnh khi thẻ đó cũng đi đúng đoạn khách thích: không rẻ hơn mà chậm hơn nhiều (bớt được một lần đổi tàu thì được chậm thêm 10 phút); hay ghi "rẻ nhất" mà thẻ kia rẻ hơn
    if (o.prefY) for (const c of ['cheapest', 'balanced']) {
      const x = res[c].j, least = c === 'cheapest', worse = j => over(x, j) || (j.yen <= x.yen && O.time(j) <= O.time(x) && Math.max(O.time(x) - O.time(j), j.transfers > x.transfers ? x.dur - j.dur : 0) - 10 * Math.max(0, j.transfers - x.transfers) > o.yMaxMin / 2) || (least && j.yen < x.yen && (O.time(j) <= O.time(x) || j.yen < x.yen - THRIFT.yen));
      const Z = CATS.map(k => res[k].j).filter(j => j !== x && (rank(j) > 1 || rank(j) && rank(x) < 2) && worse(j)); if (!Z.length) continue; const j = Z.reduce((a, b) => (O[c](a, b) <= 0 ? a : b));
      res[c] = { j, pref: j === B[c] ? { state: j.useY ? 'same' : 'shared' } : { state: j.useY ? 'used' : 'usedF', ...this.gap(j, B[c], mode), base: this.brief(B[c]) } };
    }
    // Ưu tiên mà chỉ hợp ở một thẻ, trong khi thẻ bên cạnh (không qua Yūrakuchō) vừa rẻ hơn vừa sớm hơn, không đổi nhiều hơn: ghi "rẻ nhất" lên đường thua đó là sai nhãn. Trả thẻ về đường tốt nhất; đường qua Yūrakuchō vẫn có thẻ riêng (otherY)
    if (o.prefY) for (const c of CATS) { const x = res[c].j; if (x === B[c] || !rank(x)) continue; if (CATS.some(k => { const j = res[k].j; return rank(j) < Math.min(2, rank(x)) && j.yen <= x.yen && O.time(j) <= O.time(x) && (j.yen < x.yen || O.time(j) < O.time(x) || j.dur < x.dur && j.transfers < x.transfers) && (c === 'cheapest' && j.yen < x.yen || j.transfers <= x.transfers && j.dur <= x.dur + EASE.min); })) res[c] = { j: B[c], pref: { state: 'skip', ...this.gap(x, B[c], mode), y: this.brief(x) } }; }
    // "rẻ nhất" chịu đắt hơn vài yên để khỏi đổi tàu, nhưng khi thẻ bên cạnh vừa rẻ hơn vừa không muộn hơn thì nhãn ấy sai: lấy đúng đường rẻ nhất
    { const x = res.cheapest, k = x.j; if (k !== least && CATS.some(c => res[c].j.yen < k.yen && O.time(res[c].j) <= O.time(k))) res.cheapest = { j: least, pref: !o.prefY ? null : least.useY ? { state: 'same' } : this.alongF(least) ? { state: 'shared' } : x.pref?.y ? { state: 'skip', ...this.gap(x.pref.y, least, mode), ...(x.pref.du ? { du: true } : {}), y: x.pref.y } : { state: 'none' } }; }
    // có đường rẻ hơn vài yên, hoặc sớm hơn vài phút, nhưng không đáng: không chọn mà nói rõ trên thẻ
    const but = (x, j) => this.gap(x, j, mode), C = res.cheapest.j, F = res.fastest.j;
    if (least.yen < C.yen) { const g = but(least, C); if (!g.du && g.dy < 0 && (g.dt > 0 || g.dx > 0 || g.dw > 0)) res.floor = g; }
    if (sat.fastest && O.time(sat.fastest) < O.time(F)) res.quick = but(sat.fastest === B.fastest && B.over || sat.fastest, F); else if (B.over && F === B.fastest) res.quick = { ...but(B.over, F), ...(B.turn ? { turn: true } : {}) };
    return B;
  }
  // Bật ưu tiên mà cả ba lựa chọn đều không qua Yūrakuchō: đường qua Yūrakuchō tốt nhất vẫn có một thẻ riêng, miễn là nó hơn mỗi thẻ kia ít nhất một điều (giờ, tiền, số lần đổi)
  /* Cả ba thẻ đều đổi tàu nhiều, mà có đường đổi ít hơn từ hai lần trở lên, không lâu hơn, đắt hơn hay đi bộ nhiều hơn bao nhiêu: nhắc ở "cách khác".
     Ứng viên lúc nào cũng có, vì bước tìm đường nhanh nhất giữ đường sớm nhất cho từng số lần đổi tàu. */
  otherEasy(res, all, mode, o) {
    const S = [...CATS.map(c => res[c].j), ...res.extra.map(x => x.j)], x0 = Math.min(...S.map(j => j.transfers)), F = res.fastest.j, C = res.cheapest.j, m = Math.max(...CATS.map(c => res[c].j.walkM));
    const L = this.pool(all, 'balanced').filter(x => { const d = this.gap(x, F, mode); return x.transfers <= x0 - EASY.x && d.dt <= Math.max(EASY.min, F.dur * EASY.part) && x.yen - C.yen <= Math.max(EASY.yen, C.yen * EASY.dear) && x.walkM <= m + SAME && x.long.length <= F.long.length && this.liked(x, o) >= this.liked(F, o); });
    if (!L.length) return null; const j = L.reduce((a, b) => (this.orders(mode).balanced(a, b) <= 0 ? a : b)); return { kind: 'easy', j, vs: 'fastest', ...this.gap(j, F, mode) };
  }
  otherY(res, all, mode, o) {
    const F = res.fastest.j; if (!o.prefY || CATS.some(c => res[c].j.useY || this.alongF(res[c].j))) return null; const O = this.orders(mode);
    const Ys = this.pool(all, 'balanced').filter(x => { const d = this.gap(x, F, mode); return x.useY && d.dt <= Y_SHOW.min && d.dy <= Y_SHOW.yen && d.dx <= Y_SHOW.x && !this.needless(x, F) && CATS.every(c => { const g = this.gap(x, res[c].j, mode); return g.dt < 0 || g.dy < 0 || g.dx < 0; }); }); if (!Ys.length) return null; const j = Ys.reduce((a, b) => O.balanced(a, b) <= 0 ? a : b); return { kind: 'y', j, vs: 'fastest', ...this.gap(j, F, mode) };
  }
  // Đường phải đi bộ dài không bao giờ được chọn khi còn đường khác; chỉ nhắc tới (có đánh dấu) khi nó sớm hơn hoặc rẻ hơn hẳn
  longer(q, B, mode) { // mọi đường, kể cả phải đi bộ dài. Dò kỹ phần có thể hơn hẳn một thẻ, và phần sớm hơn hẳn thẻ nhanh nhất mà rẻ hơn đường sớm nhất
    const ctx = this.context(q, true), { time } = this.orders(mode), C = CATS.map(c => B[c]), yen = Math.max(...C.map(j => j.yen)) + THRIFT.yen, m = Math.max(LONG_GAIN.m, ...C.map(j => j.walkM + 2 * SAME)), g = this.gather(ctx, mode, (t, y) => [B.cheapest.yen - (time(B.cheapest) - t >= LONG_GAIN.min ? 0 : LONG_GAIN.yen),
      [{ yen, m, t: Math.max(...C.map(time)) + EASE.min }, ...(time(B.fastest) - t >= LONG_GAIN.min && y > yen + 1 ? [{ yen: y - 1, m, t: time(B.fastest) - LONG_GAIN.min }] : [])]]);
    return g.reason ? null : { ctx, all: this.pool(g.all, 'balanced').filter(j => j.long.length) };
  }
  /* Né một đoạn đi bộ dài mà mất nhiều hơn được thì né làm gì. Đường x (có đoạn đi bộ dài) hơn hẳn thẻ j khi: đỡ được từ một "phần" trở lên, mỗi phần là 10 phút,
     100 yên hay hai lần đổi tàu (đắt hơn hay muộn hơn chút ít thì trừ đi, quá 50 yên hay 3 phút thì thôi; đổi tàu thì không được nhiều hơn); và cả chuyến đi bộ thêm
     không quá SAME mét, cứ thêm một phần thì nới 100 m, tới gấp đôi là hết. Đỡ được nửa phần trở lên thì cũng tính, nhưng chỉ được đi bộ thêm đúng theo phần ấy
     (nửa phần: 100 m): 大宮 → gần 上野 đừng đổi tàu đi thêm một ga chỉ để bớt 170 m. */
  gain(x, j, mode) {
    const d = this.gap(x, j, mode); return x === j || d.dy > THRIFT.yen || d.dx > 0 || d.dt > EASE.min || x.fare.missing.length > j.fare.missing.length ? 0 : -d.dt / LONG_GAIN.min - d.dy / LONG_GAIN.yen - d.dx / 2;
  }
  beats(x, j, mode) { const n = this.gain(x, j, mode), d = this.gap(x, j, mode); return n >= .5 && x.walkM <= j.walkM + SAME * (n < 1 ? n : Math.min(2, (n + 1) / 2)) || n > 0 && d.dt <= 0 && d.dd <= 0 && d.dy <= 0 && d.dw <= 0 && x.long.length <= j.long.length; } // vế sau: thẻ cũng đã bắt đi bộ dài mà x không thua điều gì
  // ở yên trong ga thì muộn hơn quá nhiều: trong số `all` có đường sớm hơn đường nhanh nhất quá SLOWER phút
  stuck(all, B, mode) { const { time } = this.orders(mode), t = time(B.fastest); return all.some(x => t - time(x) > SLOWER); }
  // khách chỉ chịu đi bộ khoảng 10 phút và không muốn sang ga khác: thẻ chính chỉ được đổi sang đường quá mức ấy một chút. Đường còn lại vẫn nằm ở "cách khác"
  slight(x, o, out) { return !o.oneStation || x.long.every(l => (out || !l.out) && l.m < o.longWalk + SAME / 2); }
  widen(res, L, all, mode, o) { // mỗi thẻ xét riêng, rồi giữ cho nhãn đúng: không thẻ nào rẻ hơn thẻ "rẻ nhất" hay sớm hơn thẻ "nhanh nhất"
    res.wide = []; if (!L) return null; const O = this.orders(mode), { time } = O, was = CATS.map(c => res[c].j), base = Object.fromEntries(CATS.map(c => [c, res[c].j])), set = (c, x, r = {}) => { res[c] = x; res.wide.push(c); const k = { cheapest: 'floor', fastest: 'quick' }[c]; if (k) { delete res[k]; if (r[k]) res[k] = r[k]; } };
    for (const c of CATS) { const X = L.all.filter(x => this.slight(x, o, res.onlyOut) && this.beats(x, base[c], mode)); if (!X.length) continue; let r = {}; this.choose(r, [...all, ...X], mode, o); if (!X.includes(r[c].j)) continue;
      const w = r[c].j.walkM, r2 = {}; this.choose(r2, [...all, ...L.all.filter(x => X.includes(x) || x.walkM <= w && this.slight(x, o, res.onlyOut))], mode, o); if (L.all.includes(r2[c].j)) r = r2; set(c, r[c], r); } // đã chịu đi bộ chừng ấy thì mọi đường đi bộ không hơn thế đều được xét
    for (const [c, bad] of [['cheapest', (x, j) => x.yen < j.yen && (time(x) <= time(j) || x.yen < j.yen - THRIFT.yen)], ['fastest', (x, j) => time(x) < time(j)]]) { const Z = res.wide.map(k => res[k].j).filter(x => bad(x, res[c].j)); if (Z.length && !res.wide.includes(c)) set(c, { j: Z.reduce((a, b) => (O[c](a, b) <= 0 ? a : b)), pref: null }); }
    // ba thẻ phải nhất quán với nhau: cùng giá mà thẻ bên cạnh đỡ đi bộ hẳn thì đừng giữ đường đi bộ dài (trừ khi nó đáng); ngược lại, thẻ bên cạnh đi bộ thêm chút ít mà
    // hơn hẳn (大宮 → gần 上野: cùng giá, sớm hơn, khỏi đổi tàu) thì dùng chung đường ấy
    const share = (C, ok) => { for (const c of C) { const x = res[c].j, Z = CATS.map(k => res[k].j).filter(j => j !== x && x.long.length && this.liked(j, o) >= this.liked(x, o) && ok(j, x, c)); if (Z.length) set(c, { j: Z.reduce((a, b) => (O[c](a, b) <= 0 ? a : b)), pref: null }); } };
    share(['cheapest', 'balanced'], (j, x) => x.walkM - j.walkM >= EASE.m && j.yen <= x.yen && !this.beats(x, j, mode)); share(CATS, (j, x, c) => O[c](j, x) < 0 && this.beats(j, x, mode));
    // cả ba thẻ đều đi bộ nhiều hơn hẳn đường đã bị thay: giữ đường ít đi bộ ấy ở "cách khác" cho người ngại đi bộ
    const now = CATS.map(c => res[c].j), least = Math.min(...now.map(j => j.walkM)), like = Math.min(...now.map(j => this.liked(j, o)));
    if (!like && o.prefY) { const r = {}; this.choose(r, all, mode, { ...o, prefY: false }); was.push(...CATS.map(c => r[c].j)); } // các thẻ đã không theo tuyến ưu tiên thì đường này cũng không cần theo
    const Z = was.filter(j => !now.includes(j) && j.walkM <= least - EASE.m && this.liked(j, o) >= like); if (!Z.length) return null;
    const j = Z.reduce((a, b) => (O.balanced(a, b) <= 0 ? a : b)); return { kind: 'near', j, vs: 'cheapest', ...this.gap(j, now[CATS.indexOf('cheapest')], mode), dw: j.walkM - res.cheapest.j.walkM };
  }
  // hợp ý ưu tiên tới đâu: 3 đi Yūrakuchō, 2 đi Fukutoshin trên đoạn chung, 1 có Yūrakuchō nhưng phải đi Tōjō song song tới 池袋 rồi mới sang (chỉ hơn không có), 0 không
  liked(j, o) { return !o.prefY ? 0 : this.keen(j) ? 3 : this.alongF(j) ? 2 : j.useY ? 1 : 0; }
  otherLong(L, B, res, mode) { // so với đường tốt nhất: sớm hơn hẳn, rẻ hơn hẳn, hay giá xấp xỉ mà sớm hơn nhiều. Lượt hai nới thêm SAME mét để khỏi bỏ đường hay hơn chỉ vì xa hơn chút ít
    const { ctx, all } = L, { o } = ctx, most = Math.max(...CATS.map(c => res[c].j.walkM + 2 * SAME)), room = d => Math.max(LONG_GAIN.m, Math.min(...CATS.map(c => res[c].j.walkM)) + 1000) + SAME / 2 * Math.min(5, Math.max(-d.dt / LONG_GAIN.min, -d.dy / LONG_GAIN.yen)), at = c => (res.wide.includes(c) ? res[c].j : B[c]), { time } = this.orders(mode); let best = null;
    const worse = j => CATS.some(c => { const x = res[c].j; return x.key === j.key || time(x) <= time(j) && x.yen <= j.yen && x.transfers <= j.transfers && x.walkM <= j.walkM + EASE.m; }); // thẻ đang có đã hơn nó mọi mặt: không nhắc
    const fine = { fastest: (d, j) => d.dt <= -LONG_GAIN.min || !d.du && d.dy <= -LONG_GAIN.yen && d.dx <= 0 && d.dt <= LONG_GAIN.min && this.gap(j, at('cheapest'), mode).dt < 0, cheapest: d => !d.du && (d.dy <= -LONG_GAIN.yen && d.dt <= o.yMaxMin || d.dy <= THRIFT.yen && d.dt <= -LONG_GAIN.same) };
    // khách đã nói không muốn sang ga khác thì không nhắc đường sang ga khác nữa, trừ khi chính các thẻ cũng hết cách; đi bộ dài thì chỉ nhắc khi phải phiền đúng một chỗ, và được lợi thật so với thẻ đang có
    const dull = (j, c) => { if (!o.oneStation) return false; if (!res.onlyOut && j.long.some(l => l.out)) return true; const d = this.gap(j, res[c].j, mode); return j.long.length > 1 || j.long.some(l => l.m >= o.longWalk + 2 * SAME) || !(d.dt <= -LONG_GAIN.min || !d.du && d.dy <= -LONG_GAIN.yen); };
    for (let n = 0, more = 0; n < 2; n++, more = best ? best.j.walkM + SAME : 0) for (const j of all) if (!worse(j)) for (const c of ['fastest', 'cheapest']) { if (dull(j, c)) continue; const d = this.gap(j, at(c), mode); if (!fine[c](d, j) || j.walkM > Math.max(most, room(d), more) || best && this.orders(mode).balanced(best.j, j) <= 0) continue; best = { kind: 'long', j, vs: c, ...d, ctx }; }
    if (best) { const own = this.gap(best.j, res[best.vs].j, mode); Object.assign(best, own); } return best;
  }
  /* Khách không muốn ra khỏi ga để sang ga khác nên cách ấy không thành thẻ. Nhưng nó sớm hơn hẳn mọi thẻ thì nhắc đúng một dòng (bấm vào mới mở ra): để chữ "nhanh nhất" không nói quá,
     và để biết ý thích này đang mất bao nhiêu phút. Chỉ nhắc cách phải ra ga đúng một lần, đi bộ ngắn. */
  skipped({ all, ctx }, res, mode, o) {
    const { time } = this.orders(mode), t = Math.min(...CATS.map(c => time(res[c].j))), near = o.longWalk || DEFAULTS.longWalk, first = L => L.reduce((b, j) => (!b || time(j) < time(b) || time(j) === time(b) && j.yen < b.yen ? j : b), null);
    const L = all.filter(j => j.long.length === 1 && j.long[0].out && j.long[0].m < near && !(o.prefY && this.alongT(j))), b = first(L), y = b && o.prefY ? first(L.filter(j => j.useY && time(j) - time(b) <= o.yMaxMin && j.yen - b.yen <= o.yMaxYen)) : null, j = y || b; // đang ưu tiên Yūrakuchō thì cách nhắc tới cũng nên qua Yūrakuchō, và không bao giờ là Tōjō chạy song song
    return j && t - time(j) >= LONG_GAIN.min ? { j, ctx, gain: t - time(j) } : null;
  }
  // các ga (thuộc tuyến l) mà hành trình đi qua
  onLine(j, l) { const { nodes, pOff } = this.tt, out = []; for (const r of j.rides) { const g = []; for (let q = r.i; q <= r.j; q++) { const s = nodes[pOff[r.p] + q] >> 1; if (this.net.line[s] === l) g.push(this.net.sta[s]); } if (g.length > 1) out.push(g); } return out; }
  /* Đổi sang tàu Yūrakuchō chỉ trong đoạn 和光市–池袋 trong khi đường tốt nhất đã đi tàu Fukutoshin trên chính đoạn đó:
     thêm một lần đổi tàu, hay đang ngồi tàu Fukutoshin lại xuống giữa chừng chờ tàu Yūrakuchō (cả chuyến lâu hơn), mà không được gì → không tính là "ưu tiên Yūrakuchō". */
  sharedOnly(y, best) { return (y.transfers > best.transfers || y.dur > best.dur && this.onLine(y, this.F).length > 0) && this.onLine(y, this.Y).every(g => g.every(s => this.shared.has(s))) && this.alongF(best); }
  // đúng ý người bật ưu tiên: có đi Yūrakuchō, mà không phải kiểu đi Tōjō song song tới 池袋 rồi mới sang
  keen(j) { return j.useY && !this.alongT(j); }
  // đi Tōbu Tōjō trên đoạn 和光市–池袋, song song với Yūrakuchō
  alongT(j) { return this.onLine(j, this.T).some(g => g.filter(s => this.beside.has(s)).length > 1); }
  alongF(j) { return this.onLine(j, this.F).some(g => g.filter(s => this.shared.has(s)).length > 1); }
  // số ga đi qua hai lần (không kể chỗ đổi tàu): dấu hiệu của đường vòng
  loops(j) { const { nodes, pOff } = this.tt, seen = new Set(); let n = 0; j.rides.forEach((r, k) => { const L = new Set(); for (let q = r.i; q <= r.j; q++) L.add(this.net.cx[this.net.sta[nodes[pOff[r.p] + q] >> 1]]); let first = k > 0; for (const c of L) { if (!first && seen.has(c)) n++; first = false; } for (const c of L) seen.add(c); }); return n; }
  turns(j) { let n = 0; for (let k = 0; k + 1 < j.pairs.length; k++) if (this.net.turns(j.pairs[k][1], j.pairs[k + 1][0])) n++; return n; }
  // Đi Yūrakuchō cho có: chung đường với Fukutoshin, phải quay đầu hay đi vòng lại ga cũ mới có, hoặc thêm một lần đổi tàu chỉ để ngồi một hai ga
  fake(y, best) { return this.sharedOnly(y, best) || this.turns(y) > this.turns(best) || this.loops(y) > this.loops(best); }
  token(y, best) { return y.transfers > best.transfers && this.onLine(y, this.Y).reduce((n, g) => n + new Set(g).size - 1, 0) <= 2; }
  needless(y, best) { return this.fake(y, best) || this.token(y, best); }
  brief(j) { return Object.defineProperty({ yen: j.yen, depart: j.depart, arrive: j.arrive, dur: j.dur, transfers: j.transfers }, 'walkM', { value: j.walkM }); } // walkM chỉ để gap() tính tiếp, không đưa ra ngoài

  // --- giờ muộn nhất còn kịp: lần ngược từ chuyến cuối của chặng cuối qua từng lần đổi tàu
  deadline(ctx, j, mode) {
    const { o, foot } = ctx, n = j.pairs.length, last = this.back(ctx, j.pairs, END, () => 0); if (!last) { j.last = null; return; }
    const leave = last[0].dep - j.access.min, L = this.links(foot, last); let margin = Infinity;
    for (let k = 0; k + 1 < n; k++) margin = Math.min(margin, last[k + 1].dep - last[k].arr - (L[k].min - (L[k].kind >= 2 ? o.buffer : 0)));
    j.last = { rides: last, links: L, leave, board: last[0].dep, arrive: last[n - 1].arr + j.egress.min, margin: Number.isFinite(margin) ? margin : null, advise: leave - o.safety };
  }
  // dù đi đường nào, phải rời chỗ này muộn nhất lúc mấy giờ để còn tới được trong đêm
  lastAny(ctx) {
    const { day, foot, A, E } = ctx, r = this.router.fastest(day.reverse(), foot, this.list(E), FLIP - END, this.vec(A), { rounds: ROUNDS }); let g = 30000, k = -1; r.tgt.forEach(([t], i) => { if (t < g) { g = t; k = i; } });
    if (k < 0) return null; const dd = day.reverse(), legs = this.router.unwind(r, k + 1, r.tgt[k][1]).map(l => [dd.nodes[dd.pOff[l.p] + l.j], dd.nodes[dd.pOff[l.p] + l.i]]).reverse();
    const j = this.assemble(ctx, legs, { rev: true, t: END }); return j && { leave: j.depart, arrive: j.arrive, yen: j.yen, transfers: j.transfers, j };
  }
  // các chuyến sau cùng lộ trình
  more(ctx, j, n = 3) {
    const { day, foot } = ctx; j.next = []; let t = j.rides[0].dep + 1;
    for (let i = 0; i < n; i++) {
      const r = this.forth(ctx, j.pairs, t); if (!r) break; const arr = r[r.length - 1].arr, v = r[1] && this.start(r[1]); let d = r[0].dep;
      const q = this.prev(day, ...j.pairs[0], r[1] ? r[1].dep : arr, r[1] ? w => this.mins(foot, w, v) : () => 0); if (q && q.dep > d) d = q.dep;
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
