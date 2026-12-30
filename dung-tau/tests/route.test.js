// Tìm đường: so với máy dò độc lập, ba lựa chọn nhất quán. Phép đo lớn (hàng nghìn câu) nằm ở tests/quality.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Checker, rng } from './csa.mjs';
import { meters } from '../js/engine/network.js';
import { core, net, tt, planner, WED, SAT, SUN, PASS, Y, at, hm, id, go, cat, rides, questions } from './kit.mjs';

test('đường nhanh nhất trùng với máy dò độc lập (đi lúc, đến trước, lần cuối)', () => {
  const ck = new Checker(net, tt, planner.isPaid), bit = { [WED]: 1, [SAT]: 2, [SUN]: 4 }; let n = 0;
  for (const q of questions(70, 5)) {
    const x = { from: { sta: q.a }, to: { sta: q.b }, date: q.date, t: q.t, rev: q.rev }, r = planner.plan(x), C = planner.context(x), W = planner.context(x, true), E = (t, c = r.onlyLong ? W : C) => ck.earliest(bit[q.date], c.A, c.E, c.foot, t, 1620), name = `${net.meta.ja[q.a]}→${net.meta.ja[q.b]} ${q.date} ${hm(q.t)} ${q.rev}`; n++;
    if (!q.rev) { const b = E(q.t); if (!r.ok) assert.ok(b > 1e5 && E(q.t, W) > 1e5, name); else if (r.wide.includes('fastest')) assert.ok(r.fastest.j.arrive <= b && E(q.t, W) <= r.fastest.j.arrive, name); else { assert.equal(r.fastest.j.arrive + (r.quick?.dt || 0), b, name); if (r.quick) assert.ok(r.quick.turn ? r.quick.dt >= -4 && r.quick.dy >= 50 : r.quick.dw >= -150 * r.quick.dt && r.quick.dt >= -3, name); } }
    else if (r.ok) { const d = r.fastest.j.depart - (r.quick?.dt || 0); assert.ok(E(d, r.wide.includes('fastest') ? W : C) <= q.t && E(d + 1) > q.t, name); }
    if (r.lastAny) { const d = r.lastAny.leave; assert.ok(E(d, W) <= 1620 && E(d + 1, W) > 1e5, name + ' lần cuối'); }
  }
  assert.equal(n, 70);
});

test('ba lựa chọn nhất quán: giờ nối nhau, tiền cộng đúng, rẻ nhất không đắt hơn, nhanh nhất không chậm hơn', () => {
  for (const q of questions(60, 9)) {
    const r = core.plan({ from: { id: core.stopId(q.a) }, to: { id: core.stopId(q.b) }, date: q.date, min: q.t, mode: q.rev ? 'arrive' : 'depart' }); if (!r.ok) continue; const [c, f, b] = ['cheapest', 'fastest', 'balanced'].map(k => cat(r, k)), name = `${net.meta.ja[q.a]}→${net.meta.ja[q.b]} ${q.date} ${hm(q.t)}`;
    if (!c.data.fareMissing && !f.data.fareMissing) { const low = c.yen + (r.floor?.dy || 0); assert.ok(low <= f.yen && low <= b.yen && c.yen - low <= 50, name); } if (q.rev) assert.ok(f.depart >= c.depart && f.depart >= b.depart && f.arrive <= q.t, name); else assert.ok(f.arrive <= c.arrive && f.arrive <= b.arrive && f.depart >= q.t, name);
    for (const R of r.routes) {
      assert.equal(R.yen, R.fare.parts.reduce((a, p) => a + p.yen, 0) - R.fare.discounts.reduce((a, d) => a + d.yen, 0), name + ' cộng tiền'); assert.equal(R.transfers, rides(R).length - 1); let t = R.depart + R.access.min;
      for (const s of R.segs) { if (s.kind === 'ride') { assert.ok(s.dep >= t, `${name}: tàu ${hm(s.dep)} nhưng ${hm(t)} mới tới sân`); assert.ok(s.arr > s.dep); t = s.arr; } else { assert.ok(s.spare >= 0, name); t += s.min; } } assert.equal(R.arrive, t + R.egress.min, name);
    }
  }
});

test('hỏi lại y hệt thì trả lời y hệt', () => { const f = () => { const r = go('橋本', '取手', { min: at(17, 42) }); return JSON.stringify([r.routes, r.pick, r.lastAny]); }; const a = f(); go('千葉', '高尾'); assert.equal(f(), a); });

test('điểm đi/đến là toạ độ: tự chọn ga gần, có lối ra và đường đi bộ hai đầu', () => {
  const r = go({ lat: 35.7746, lon: 139.6327 }, { lat: 35.6896, lon: 139.6917 }, { opts: { pass: PASS } }), R = cat(r, 'fastest');
  assert.ok(R.access.min > 0 && R.egress.min > 0 && R.walkM > 100); assert.ok(['地下鉄成増', '成増', '下赤塚', '地下鉄赤塚'].includes(R.access.sta.ja), R.access.sta.ja); assert.ok(R.egress.exit?.label, 'có số lối ra');
});

// ---------- bản 1.0.2: ưu tiên Yūrakuchō, đi bộ dài, đi lui, hoà
const stop = i => net.stopIx.get(i), stationAt = i => net.sta[stop(i)], CATS = ['cheapest', 'fastest', 'balanced'];
const NARI = (() => { const a = stationAt(Y + 'ChikatetsuNarimasu'), b = stationAt('Tobu.Tojo.Narimasu'); return { lat: (net.sLat[a] + net.sLat[b]) / 2, lon: (net.sLon[a] + net.sLon[b]) / 2 }; })(); // giữa hai ga: ra ga nào cũng gần
const linesOf = R => rides(R).flatMap(s => s.lines.map(l => l.id));

test('bật ưu tiên: từ Narimasu chuyến đầu đi Yūrakuchō tới 池袋, không đi Tōjō dù Tōjō chạy sớm hơn; và nói rõ được mất', () => {
  const ask = prefY => go(NARI, '北千住', { mode: 'first', date: '2026-12-24', opts: { pass: PASS, prefY } }), off = ask(false), on = ask(true);
  assert.ok(linesOf(cat(off, 'fastest')).includes('Tobu.Tojo'), 'tắt ưu tiên thì nhanh nhất là Tōjō, nếu không thì bài này vô nghĩa');
  for (const c of CATS) { const R = cat(on, c); assert.ok(R.useY && !linesOf(R).includes('Tobu.Tojo'), c); assert.equal(rides(R)[0].line.id, 'TokyoMetro.Yurakucho'); }
  const p = on.pick.fastest.pref, a = cat(off, 'fastest'), b = cat(on, 'fastest'); assert.equal(p.state, 'used'); assert.deepEqual([p.dt, p.dy], [b.arrive - a.arrive, b.yen - a.yen]); assert.ok(p.dt > 15 && p.dt <= 30 && p.dy <= -100, JSON.stringify(p));
});

test('ưu tiên mà không mục nào hợp để đi Yūrakuchō: đường qua Yūrakuchō vẫn có thẻ riêng nếu nó hơn mỗi thẻ kia một điều gì đó', () => {
  let seen = 0; const S = (a, b, date, t, rev) => ({ a: net.sta[net.stopIx.get(id(a))], b: net.sta[net.stopIx.get(id(b))], date, t, rev });
  for (const q of [S('東長崎', '浜松町', WED, at(16, 43), false), S('多摩川', '中野', WED, at(6, 12), false), S('荻窪', '池袋', WED, at(14, 1), true), S('花小金井', '北千住', SAT, at(10, 38), true), S('吉祥寺', '石神井公園', WED, at(15, 54), false), S('御徒町', '中野', WED, at(14, 4), false), ...questions(20, 5)]) {
    const r = core.plan({ from: { id: core.stopId(q.a) }, to: { id: core.stopId(q.b) }, date: q.date, min: q.t, mode: q.rev ? 'arrive' : 'depart', opts: { prefY: true } }), x = r.ok && r.extra.find(e => e.kind === 'y'); if (!x) continue; seen++;
    const R = r.routes[x.route], F = cat(r, x.vs), late = (a, b) => (q.rev ? b.depart - a.depart : a.arrive - b.arrive); assert.ok(R.useY && CATS.every(c => !cat(r, c).useY)); assert.deepEqual([x.dt, x.dy, x.dx], [late(R, F), R.yen - F.yen, R.transfers - F.transfers]);
    for (const c of CATS) { const P = cat(r, c); assert.ok(late(R, P) < 0 || R.yen < P.yen || R.transfers < P.transfers, 'thẻ thêm mà thua mọi mặt'); } assert.ok(R.last && R.next, 'thẻ thêm cũng đủ giờ cuối và chuyến sau');
  }
  assert.ok(seen >= 3, `${seen} lần`);
});

// (bớt được từ hai lần đổi tàu thì không gọi là thua: 上野 → 江曽島 cùng 1.403 yên, đổi 2 lần thay vì 4 lần, đi muộn hơn 44 phút, tới muộn hơn 24 phút)
test('ưu tiên không làm ra chuyện vô lý: tàu Fukutoshin chung đường được tính là đúng ý; không thẻ nào vừa chậm vừa đắt hơn thẻ bên cạnh', () => {
  const r = go('原宿', '成増', { date: SAT, min: at(8, 16), opts: { pass: PASS, prefY: true } }); for (const c of CATS) { const R = cat(r, c); assert.ok(linesOf(R).includes('TokyoMetro.Fukutoshin') && !linesOf(R).includes('Tobu.Tojo'), c); assert.ok(['shared', 'usedF'].includes(r.pick[c].pref.state)); }
  for (const q of questions(70, 41)) {
    const r = planner.plan({ from: { sta: q.a }, to: { sta: q.b }, date: q.date, t: q.t, rev: q.rev, opts: { prefY: true, pass: PASS } }); if (!r.ok) continue; const time = j => (q.rev ? -j.depart : j.arrive);
    for (const a of CATS) for (const b of CATS) { const x = r[a].j, y = r[b].j; assert.ok(x === y || !(time(x) >= time(y) + 15 && x.yen >= y.yen && x.transfers > y.transfers - 2 && !(y.fare.missing.length > x.fare.missing.length)), `${net.meta.ja[q.a]}→${net.meta.ja[q.b]} ${q.date} ${hm(q.t)} ${a} thua ${b}`); }
  }
});

test('ưu tiên không làm thẻ nhanh nhất và cân bằng chậm quá giới hạn: 地下鉄成増 → 中目黒 không vòng qua 有楽町', () => {
  for (const [to, min] of [['中目黒', at(9)], ['渋谷', at(9)], ['横浜', at(9)], ['中目黒', at(18, 30)]]) {
    const on = go('地下鉄成増', to, { min, opts: { pass: PASS, prefY: true } }), off = go('地下鉄成増', to, { min, opts: { pass: PASS, prefY: false } }), lim = planner.defaults?.yMaxMin ?? 15;
    for (const c of ['fastest', 'balanced']) { const a = cat(on, c), b = cat(off, 'fastest'); if (c === 'fastest') assert.ok(a.arrive - b.arrive <= lim, `${to} ${c}: ưu tiên đến ${hm(a.arrive)}, không ưu tiên ${hm(b.arrive)}`); }
    assert.ok(cat(on, 'cheapest').yen <= cat(on, 'fastest').yen, to);
  }
});

test('ưu tiên không vòng vèo: 和光市 → 恵比寿 không đi Tōjō một ga rồi đi bộ sang 地下鉄成増 khi có Yūrakuchō đi thẳng, đến sớm hơn', () => {
  const r = go('和光市', '恵比寿', { date: '2026-12-26', min: at(21, 30), opts: { pass: PASS, prefY: true } });
  for (const c of ['fastest', 'balanced']) { const R = cat(r, c); assert.ok(R.useY && !linesOf(R).includes('Tobu.Tojo'), c + ' ' + linesOf(R)); assert.equal(R.long.length, 0); assert.ok(R.arrive <= at(22, 24), hm(R.arrive)); }
});

test('thẻ nhanh nhất không vừa chậm vừa đắt hơn thẻ khác; hai chỗ gần nhau thì chỉ khuyên đi bộ', () => {
  const r = go('神田', '池袋', { date: WED, min: at(9, 47), opts: { pass: PASS, prefY: true } }); assert.ok(cat(r, 'fastest').arrive <= cat(r, 'cheapest').arrive || cat(r, 'fastest').yen < cat(r, 'cheapest').yen);
  const s = net.sta[net.stopIx.get(id('飯田橋'))], w = planner.plan({ from: { lat: net.sLat[s] + .0045, lon: net.sLon[s] }, to: { sta: s }, date: WED, t: at(8, 18), opts: { pass: PASS, prefY: true } }); assert.equal(w.ok, false); assert.equal(w.reason, 'walk-only'); assert.ok(w.walk.min > 0 && w.walk.min < 20);
  const f = planner.plan({ from: { lat: 35.7062, lon: 139.7452 }, to: { sta: s }, date: WED, t: at(8, 18), opts: { longWalk: 1000 } }); assert.equal(f.reason, 'walk-only', 'đi bộ ra ga khác xa hơn đi bộ thẳng tới nơi');
});

test('đi bộ dài ở đầu đi và đầu đến: có ga gần thì không chọn ga xa, trừ ga trong vé tháng hoặc trên tuyến đang ưu tiên', () => {
  let near = 0, usual = 0; const Q = questions(60, 77).map((q, k) => ({ ...q, d: [(k % 7 - 3) * .0016, (k % 5 - 2) * .002] }));
  for (const q of Q) {
    const to = { lat: net.sLat[q.b] + q.d[0], lon: net.sLon[q.b] + q.d[1] }, r = planner.plan({ from: { sta: q.a }, to, date: q.date, t: q.t, rev: q.rev }); if (!r.ok || r.onlyLong) continue; const m = Math.min(...[...planner.access(to, planner.opts({})).values()].map(x => x.m)); if (m >= 600) continue; near++;
    for (const c of CATS) assert.ok(r[c].j.egress.m < 600 || (r[c].j.egress.m <= m + 200 || r.wide.includes(c)) && r[c].j.long.length, `${net.meta.ja[q.a]}→gần ${net.meta.ja[q.b]} ${c}: đi bộ ${r[c].j.egress.m} m dù có ga cách ${m} m`);
  }
  // giữa 池袋 và 東池袋 về phía 雑司が谷: ga Yūrakuchō xa hơn một chút vẫn được dùng khi bật ưu tiên
  const s = net.sta[net.stopIx.get('TokyoMetro.Yurakucho.HigashiIkebukuro')]; for (let k = 0; k < 80 && !usual; k++) { const p = { lat: net.sLat[s] + (k % 8 - 4) * .0012, lon: net.sLon[s] + (Math.floor(k / 8) - 2) * .002 }, L = [...planner.access(p, planner.opts({})).values()], m = Math.min(...L.map(x => x.m)), y = L.find(x => x.sta === s); if (!y || y.m < 600 || y.m <= m + 200 || y.m >= m + 300 || m >= 600) continue; const on = planner.context({ from: p, to: p, date: WED, opts: { prefY: true } }), off = planner.context({ from: p, to: p, date: WED, opts: {} }), has = c => [...c.A.values()].some(x => x.sta === s); assert.ok(has(on) && !has(off)); usual++; }
  assert.ok(near >= 25 && usual, `${near} câu, ${usual} ga quen`);
});

test('đi bộ dài giữa hai ga: không bao giờ được chọn khi còn đường khác, và luôn được đánh dấu', () => {
  const r = go(NARI, '九段下', { opts: { pass: PASS, prefY: true } }); for (const c of CATS) { const R = cat(r, c); assert.equal(R.long.length, 0); assert.ok(R.walkM < 600, `${c} đi bộ ${R.walkM} m`); }
  const x = r.extra.find(e => e.kind === 'long'), R = r.routes[x.route]; assert.ok(R.long[0].m >= 600 && R.long[0].from.ja === '飯田橋' && x.dy <= -100, 'đường đi bộ 飯田橋 → 九段下 rẻ hơn hẳn: chỉ nằm ở “cách khác”');
  const all = go(NARI, '九段下', { opts: { pass: PASS, longWalk: 0 } }); assert.equal(cat(all, 'cheapest').yen, 0); assert.deepEqual([all.extra, all.onlyLong], [[], false]);
  const bit = { [WED]: 1, [SAT]: 2, [SUN]: 4 }, ck = new Checker(net, tt, planner.isPaid); let only = 0, extra = 0;
  for (const q of [...questions(60, 21)].map(q => ({ ...q, rev: false, t: q.t > 1200 ? q.t + 170 : q.t }))) {
    const x = { from: { sta: q.a }, to: { sta: q.b }, date: q.date, t: q.t, rev: false, opts: { pass: PASS } }, r = planner.plan(x), name = `${net.meta.ja[q.a]}→${net.meta.ja[q.b]} ${q.date} ${hm(q.t)}`; if (!r.ok) continue;
    const far = j => j.links.some(l => l.m >= 600) || j.access.m >= 600 || j.egress.m >= 600; for (const c of CATS) assert.equal(far(r[c].j), r[c].j.long.length > 0, name);
    if (r.onlyLong) { only++; const C = planner.context(x); assert.ok(ck.earliest(bit[q.date], C.A, C.E, C.foot, q.t, 1620) > 1e5, name + ': còn đường không phải đi bộ dài'); } else for (const c of CATS) assert.ok(!far(r[c].j) || r.wide.includes(c), name);
    for (const e of r.extra) if (e.kind === 'long') { extra++; assert.ok(far(e.j) && (e.dt <= -10 || e.dy <= -100), name); }
  }
  assert.ok(extra > 0, 'có gặp thẻ “cách khác”');
});

test('điểm bất kỳ: chỉ bỏ ga xa hẳn hơn ga gần nhất; chỗ hẻo lánh thì vẫn chỉ đường và ghi phải đi bộ dài', () => {
  const s = stationAt('JR-East.Ome.OkuTama'), r = go({ lat: net.sLat[s] + .02, lon: net.sLon[s] }, '青梅', { min: at(9) }); assert.ok(r.ok); assert.equal(r.onlyLong, false); for (const c of CATS) { const R = cat(r, c); assert.equal(R.long[0].at, 'start'); assert.equal(R.long[0].to.ja, '奥多摩'); assert.equal(R.long[0].min, R.access.min); }
});

test('không đi qua cùng một ga hai lần, và quay đầu trong cùng một hãng không bao giờ bị báo giá thấp', () => {
  for (const q of questions(90, 77)) {
    const r = planner.plan({ from: { sta: q.a }, to: { sta: q.b }, date: q.date, t: q.t, rev: q.rev, opts: { prefY: true, pass: PASS } }); if (!r.ok) continue;
    for (const c of ['cheapest', 'balanced']) { const j = r[c].j, seen = new Set(); j.rides.forEach((x, k) => { const o = tt.pOff[x.p], here = new Set(); for (let i = x.i; i <= x.j; i++) here.add(net.cx[net.sta[tt.nodes[o + i] >> 1]]); const L = [...here]; if (k && planner.turns(j)) return; for (const z of k ? L.slice(1) : L) assert.ok(!seen.has(z), `${net.meta.ja[q.a]}→${net.meta.ja[q.b]} ${q.date} ${hm(q.t)} ${c}`); L.forEach(z => seen.add(z)); }); }
  }
  const node = (l, s, d) => stop(l + '.' + s) * 2 + d, F = core.fares, up = node('JR-East.KeihinTohokuNegishi', 'Kawaguchi', 0), dn = up ^ 1;
  assert.ok(net.turns(up, dn) && net.turns(dn, up) && !net.turns(up, up)); assert.ok(F.back(up, dn)); assert.ok(!planner.cont(up, dn) && planner.cont(up, dn, false));
  // 日暮里–東京: đi giữa tuyến 常磐 và phía 西日暮里 thì JR cho quay lại, không tính thêm
  const j = node('JR-East.JobanRapid', 'Ueno', 0), k = [0, 1].map(d => node('JR-East.Yamanote', 'Ueno', d)); assert.ok(k.some(x => [j, j ^ 1].some(y => net.turns(y, x)))); assert.ok(k.every(x => [j, j ^ 1].every(y => !F.back(y, x))));
});

test('hoà giờ và giá thì lấy đường nhẹ hơn: không có ứng viên nào hơn hẳn mà bị bỏ', () => {
  const choose = planner.choose; let all; planner.choose = function (res, a, ...z) { all = a; return choose.call(this, res, a, ...z); };
  try { for (const q of questions(60, 31)) { const r = planner.plan({ from: { sta: q.a }, to: { sta: q.b }, date: q.date, t: q.t, rev: q.rev }); if (!r.ok) continue; for (const c of CATS) { const j = r[c].j, x = all.find(x => x.arrive <= j.arrive && x.depart >= j.depart && x.yen <= j.yen && x.transfers <= j.transfers && x.walkMin <= j.walkMin && x.fare.missing.length <= j.fare.missing.length && (x.arrive < j.arrive || x.depart > j.depart || x.yen < j.yen || x.transfers < j.transfers || x.walkMin < j.walkMin)); assert.ok(!x, `${net.meta.ja[q.a]}→${net.meta.ja[q.b]} ${c}`); } } } finally { delete planner.choose; }
});

// ---------- bản 1.0.4: hợp lý như người đi tàu thật
const lineOf = r => net.lines[net.line[tt.nodes[tt.pOff[r.p] + r.i] >> 1]].ja, nameOf = v => net.staName(net.sta[v >> 1]), ask = (a, b, date, t, o = {}) => { const S = x => net.sta[net.stopIx.get(id(x))]; return planner.plan({ from: { sta: S(a) }, to: { sta: S(b) }, date, t, rev: !!o.rev, opts: { pass: PASS, prefY: true, ...o.opts } }); };
test('小竹向原: Yūrakuchō ⇄ Fukutoshin ⇄ Seibu cùng hướng là đổi ngay trên một thềm; 新横浜: ブルーライン và 東急 trùng số sân nhưng khác tầng thì không', () => {
  const node = (l, s, d) => net.stopIx.get(l + '.' + s) * 2 + d, foot = planner.context({ from: { sta: 0 }, to: { sta: 1 }, date: WED, t: at(10) }).foot, K = 'KotakeMukaihara';
  for (const d of [0, 1]) { const a = node('TokyoMetro.Yurakucho', K, d), b = node('TokyoMetro.Fukutoshin', K, d), c = node('Seibu.SeibuYurakucho', K, 1 - d); for (const [x, y] of [[a, b], [b, a], [a, c], [b, c]]) { const l = planner.link(foot, x, y); assert.deepEqual([l.kind, l.min], [1, 1]); } assert.equal(planner.link(foot, a, b ^ 1).kind, 2, 'ngược hướng là thềm bên kia'); }
  for (const d of [0, 1]) for (const e of [0, 1]) assert.equal(planner.link(foot, node('YokohamaMunicipal.Blue', 'ShinYokohama', d), node('Tokyu.TokyuShinYokohama', 'ShinYokohama', e)).kind, 2);
});
test('đổi tàu ở chỗ dễ nhất: từ 市ケ谷 về 地下鉄成増, đổi ở 小竹向原 (cùng thềm) chứ không ở 要町 (khác tầng)', () => {
  const j = ask('市ケ谷', '地下鉄成増', SAT, at(18, 30)).fastest.j; assert.deepEqual(j.pairs.map(p => p.map(nameOf)), [['市ケ谷', '小竹向原'], ['小竹向原', '地下鉄成増']]); assert.equal(j.links[0].kind, 1);
});
test('không xuống sớm rồi đi bộ khi chính chuyến đó chạy tới sát nơi đến', () => {
  const tram = ask('地下鉄成増', '王子', '2026-12-25', at(8)).cheapest.j; assert.equal(nameOf(tram.pairs.at(-1)[1]), '王子駅前'); assert.deepEqual([tram.egress.m, tram.walkM], [0, 174], 'chỉ có đoạn từ ga 東池袋 ra bến 東池袋四丁目');
  for (const c of CATS) { const j = ask('地下鉄成増', '銀座', SAT, at(8, 10))[c].j; assert.equal(nameOf(j.pairs.at(-1)[1]), '銀座一丁目', c); assert.equal(j.walkM, 0); }
  const r = planner.plan({ from: { sta: net.meta.ja.indexOf('高崎') }, to: { lat: 35.7220, lon: 139.7670, name: 'x' }, date: '2026-12-23', t: at(10, 3), rev: false, opts: {} }); assert.deepEqual([r.quick.dt, r.quick.dw > 100], [-1, true], 'và nói rõ là đi bộ thì sớm hơn 1 phút');
});
test('rẻ nhất: không bắt đi thêm cả tiếng để đỡ 7 yên, nhưng nói rõ là có đường đó', () => {
  const r = ask('有楽町', '大宮', SAT, at(21, 25)); assert.equal(r.cheapest.j, r.fastest.j); assert.equal(r.floor.dy, -7); assert.ok(r.floor.dt >= 40);
  const v = go('有楽町', '大宮', { date: SAT, min: at(21, 25), opts: { pass: PASS, prefY: true } }); assert.deepEqual(v.floor, r.floor);
  const w = ask('地下鉄成増', '六本木', '2026-12-25', at(8)); assert.ok(w.fastest.j.yen - w.cheapest.j.yen > 200 && w.cheapest.j.arrive > w.fastest.j.arrive, 'đỡ được nhiều tiền thì vẫn là rẻ nhất'); assert.deepEqual([w.cheapest.j.walkM, w.floor.dy], [290, -31], 'thêm 31 yên thì chỉ đi bộ 290 m sang 日比谷, khỏi đi bộ 570 m từ 乃木坂'); assert.ok(w.floor.dw > 250);
});
test('日暮里 → 千葉: đổi ngay cùng sân ở 京成船橋, đừng chạy sang sân tuyến 千葉 ở 京成津田沼', () => {
  const r = ask('日暮里', '千葉', '2026-12-26', at(20, 10), { rev: true, opts: { prefY: false } }), j = r.fastest.j; assert.deepEqual([j.transfers, hm(j.depart), hm(j.arrive), j.links[0].kind], [1, '19:11', '20:06', 0]); assert.equal(net.staName(net.sta[j.pairs[0][1] >> 1]), '京成船橋');
});
test('trên các câu hỏi ngẫu nhiên: không thẻ nào đổi tàu ở chỗ khó hơn, hay đi bộ nhiều hơn, khi vẫn những chuyến đó làm được tốt hơn', () => {
  const { nodes, pOff, len } = tt, cx = v => net.cx[net.sta[v >> 1]], hard = l => (l.kind < 2 ? 0 : l.min); let cards = 0;
  for (const q of questions(60, 41)) {
    const r = planner.plan({ from: { sta: q.a }, to: { sta: q.b }, date: q.date, t: q.t, rev: q.rev, opts: { pass: PASS, prefY: q.t % 2 > 0 } }); if (!r.ok) continue; const C = r.ctx, mode = { rev: q.rev, t: q.t }, name = `${net.meta.ja[q.a]}→${net.meta.ja[q.b]} ${q.date} ${hm(q.t)}`;
    for (const j of new Set(CATS.map(c => r[c].j))) {
      cards++; const R = j.rides, tm = R.map(x => tt.times(x.id)), at = (k, i) => nodes[pOff[R[k].p] + i];
      const better = (pairs, w) => { const x = planner.assemble(C, pairs, mode); return x && x.yen <= j.yen && x.arrive <= j.arrive && x.depart >= j.depart && x.links.reduce((s, l) => s + hard(l), 0) + (x.access.m + x.egress.m) / 50 < w; }, now = j.links.reduce((s, l) => s + hard(l), 0) + (j.access.m + j.egress.m) / 50;
      for (let k = 0; k + 1 < R.length; k++) if (hard(j.links[k])) for (let a = R[k].i + 1; a < len[R[k].p]; a++) for (let b = 0; b < R[k + 1].j; b++) { const u = at(k, a), v = at(k + 1, b); if (cx(u) !== cx(v)) continue; const l = planner.link(C.foot, u, v); if (!l || hard(l) > hard(j.links[k]) - 2 || tm[k][2 * a] + l.min > tm[k + 1][2 * b + 1]) continue; const P = j.pairs.map(p => [...p]); P[k][1] = u; P[k + 1][0] = v; assert.ok(!better(P, now), `${name}: đổi ở ${nameOf(u)} dễ hơn ${nameOf(j.pairs[k][1])}`); }
      const n = R.length - 1; for (let i = R[n].i + 1; i < len[R[n].p]; i++) { const e = C.E.get(at(n, i)); if (e && e.m < j.egress.m - 50 && tm[n][2 * i] + e.min <= j.arrive) { const P = j.pairs.map(p => [...p]); P[n][1] = at(n, i); assert.ok(!better(P, now), `${name}: ngồi tới ${nameOf(at(n, i))} thì khỏi đi bộ`); } }
    }
  }
  assert.ok(cards > 80, cards + ' thẻ');
});

// ---------- bản 1.0.6: đi bộ theo đường phố thật
const walkTo = (a, lat, lon, o = {}) => go(a, { lat, lon }, { min: at(11), ...o }), end = r => cat(r, 'fastest').egress;
test('bên kia sông không phải là "gần ga": khoảng cách theo cầu và đường phố, không theo đường chim bay', async () => {
  // bờ Edogawa-ku nhìn sang 行徳: chim bay 770 m, đi thật phải vòng cầu gần 5 km
  const L = await core.near(35.688056, 139.908558, 8); assert.equal(L[0].ja, '瑞江'); assert.ok(!L.some(s => s.ja === '行徳' && s.dist < 3000)); assert.equal(end(walkTo('池袋', 35.688056, 139.908558)).sta.ja, '瑞江');
  // 府中 nhìn sang 中野島 qua Tamagawa
  const T = await core.near(35.638236, 139.553192, 8); assert.ok(['国領', '布田', '調布'].includes(T[0].ja), T[0].ja); assert.ok(!T.some(s => s.ja === '中野島' && s.dist < 3000));
  assert.ok(core.walk({ lat: 35.688056, lon: 139.908558 }, { lat: 35.6826, lon: 139.9147 }).m > 4000, 'đi bộ thẳng giữa hai bờ cũng phải vòng cầu');
  // chỗ bình thường thì vẫn gần
  assert.ok((await core.near(35.71112, 139.79634, 1))[0].dist < 200, '雷門 sát ga 浅草');
});
test('ga lớn ra được cả hai phía: không bắt vòng qua cầu vượt khi trong ga có lối đi', async () => {
  for (const [n, lat, lon] of [['大宮', 35.90725, 139.62235], ['大宮', 35.90640, 139.62640], ['川口', 35.80230, 139.71560], ['川口', 35.80180, 139.71880]]) { const s = (await core.near(lat, lon, 1))[0]; assert.equal(s.ja, n); assert.ok(s.dist < 520, `${n} ${lat} ${lon}: ${s.dist} m`); }
});
test('đi trong ga cũng tính giờ: từ sân 京葉線 ra 丸の内 lâu hơn từ sân 丸ノ内線; cửa ra là cửa người ta đọc được trên biển', () => {
  const far = end(walkTo('舞浜', 35.6813, 139.76375)), close = end(walkTo('池袋', 35.6813, 139.76375)); assert.ok(far.sta.ja === '東京' && far.min >= 7, `${far.min} phút`); assert.ok(close.min <= 5, `${close.min} phút`);
  assert.ok(end(walkTo('つくば', 35.71112, 139.79634)).min >= 7, 'つくばエクスプレス 浅草 cách 雷門 hơn 400 m');
  for (const E of net.exits) for (const e of E) assert.ok(!/^EV/.test(e.label), e.label);
});
test('bảng đi bộ: đường phố không bao giờ ngắn hơn đường chim bay, và phủ gần hết quanh ga', () => {
  let n = 0, m = 0; for (const q of questions(400, 77)) { const la = net.sLat[q.a] + ((q.t % 17) - 8) / 1500, lo = net.sLon[q.a] + ((q.t % 13) - 6) / 1200, d = net.straight(q.a, la, lo).m; n++; assert.ok(net.walk(q.a, la, lo, d) >= Math.floor(d), net.staName(q.a)); if (net.ratio(q.a, la, lo, d)) m++; } assert.ok(m / n > .85, `${m}/${n}`);
});
test('ưu tiên Yūrakuchō: thẻ bên cạnh đã đi đúng đoạn chung mà cùng giá, sớm hơn 15 phút thì không đưa đường chậm hơn', () => {
  const r = go('東吾野', '湯島', { min: at(12, 39), opts: { pass: PASS, prefY: true } }), a = cat(r, 'cheapest'), b = cat(r, 'fastest'); assert.ok(a.arrive - b.arrive <= 7 || a.yen < b.yen, `${hm(a.arrive)} và ${hm(b.arrive)}`);
});
test('大江戸線 hình số 6: 若松河田 → 都庁前 → 大門 là đi tiếp cùng chiều, một vé 272¥, không phải quay đầu', () => {
  for (const m of [at(8, 20), at(11, 40), at(15)]) { const r = go('若松河田', '大門', { min: m }), F = cat(r, 'fastest'); assert.equal(F.yen, 272); assert.equal(F.fare.parts.length, 1); } // 178 + 220 là giá của hai vé
  const O = net.lines.find(l => l.id === 'Toei.Oedo'), i = [...Array(O.count).keys()].map(k => O.first + k).filter(s => net.staName(net.sta[s]) === '都庁前'); assert.equal(i.length, 2); assert.ok(!net.turns(i[0] * 2 + 1, i[1] * 2 + 1)); assert.ok(net.turns(i[1] * 2 + 1, i[1] * 2), 'cùng tuyến khác chiều thì vẫn là quay đầu');
});
test('nhanh nhất: không đi quá rồi quay lại, trả thêm một vé, chỉ để sớm hơn vài phút; và nói rõ là có cách đó', () => {
  let n = 0; for (const [a, b, m, rev] of [['日比谷', '青山一丁目', at(15, 15)], ['有楽町', '大鳥居', at(12, 46)], ['戸越', '国領', at(12, 32)], ['京成曳舟', '国領', at(10, 58)], ['大森海岸', '北千束', at(8, 56), true]]) {
    const r = go(a, b, { min: m, ...(rev ? { mode: 'arrive' } : {}) }), F = cat(r, 'fastest'); if (!r.quick?.turn) continue; n++; assert.ok(r.quick.dt < 0 && r.quick.dt >= -4 && r.quick.dy >= 50, JSON.stringify(r.quick)); assert.equal(new Set(F.fare.parts.map(p => p.net)).size, F.fare.parts.length, `${a}→${b}: một hãng một vé`);
  } assert.ok(n >= 3, `${n}`);
});
test('nhãn ba thẻ đúng nghĩa: "rẻ nhất" không đắt hơn thẻ bên cạnh, "nhanh nhất" không tới sau', () => {
  const r = go('地下鉄成増', '和田塚', { date: '2026-12-27', min: at(8, 33), opts: { pass: PASS, prefY: true } }); assert.ok(cat(r, 'cheapest').yen <= Math.min(cat(r, 'fastest').yen, cat(r, 'balanced').yen));
  for (const q of questions(70, 41)) for (const prefY of [true, false]) { const x = core.plan({ from: { id: core.stopId(q.a) }, to: { id: core.stopId(q.b) }, date: q.date, min: q.t, mode: q.rev ? 'arrive' : 'depart', opts: { prefY, pass: PASS } }); if (!x.ok) continue; const [c, f, b] = ['cheapest', 'fastest', 'balanced'].map(k => cat(x, k)), T = j => (q.rev ? -j.depart : j.arrive), say = `${net.staName(q.a)}→${net.staName(q.b)} ${hm(q.t)}`; if ([c, f, b].some(j => j.data.fareMissing)) continue;
    for (const o of [f, b]) assert.ok(c.yen <= o.yen || c.yen <= o.yen + 50 && T(c) < T(o), `${say}: rẻ nhất ${c.yen} > ${o.yen}`); for (const o of [c, b]) assert.ok(T(f) <= T(o) || x.quick, `${say}: nhanh nhất chậm hơn`); }
});
test('đứng ở ga cạnh một ga khác: đi bộ sang luôn, không bảo đi tàu ra ga kế rồi vòng về; số mét như lúc đổi tàu', () => {
  for (const [a, b] of [['本川越', '霞ヶ関'], ['本川越', '坂戸'], ['逸見', '衣笠'], ['川越市', '所沢']]) for (const m of [at(11), at(18, 11)]) {
    const r = go(a, b, { min: m }); for (const c of ['cheapest', 'fastest', 'balanced']) { const j = cat(r, c), s = rides(j); assert.ok(!s.slice(0, -1).some(x => x.to.ja === a), `${a}→${b} ${c}: quay lại ${a}`); }
  }
  const s = n => net.meta.ja.indexOf(n), W = new Map(net.walkLinks(800)[s('本川越')]); assert.ok(W.get(s('川越市')) < 500); assert.ok(cat(go('本川越', '霞ヶ関', { min: at(11) }), 'fastest').walkM <= W.get(s('川越市')));
});
test('đường phải nối hơn 8 chuyến tàu vẫn tìm ra, không báo hết tàu', () => {
  const S = n => ({ sta: net.meta.ja.indexOf(n) }), q = { from: S('北八王子'), to: S('富士山下'), date: '2027-01-11', rev: true, t: at(23, 38), opts: { buffer: 1, speedKmh: 3.6, maxWalk: 600, longWalk: 400 } }, a = planner.plan(q); assert.ok(a.ok);
  const d = a.fastest.j.depart; assert.ok(d >= at(19, 7), hm(d)); const b = planner.plan({ ...q, rev: false, t: d }); assert.ok(b.ok && b.fastest.j.arrive <= at(23, 38), 'đi đúng giờ đó thì tới kịp');
});
test('hai chỗ gần nhau: hết tàu thì bảo đi bộ, không báo "hết tàu"; ga tới ga đo như lúc đổi tàu', () => {
  const S = n => net.meta.ja.indexOf(n), near = { lat: 35.62647, lon: 139.71866, name: 'x' }; for (const [t, rev] of [[at(4, 56), true], [at(3), false], [at(26), false]]) { const r = planner.plan({ from: { sta: S('五反田') }, to: near, date: '2027-01-04', t, rev, opts: {} }); assert.equal(r.reason, 'walk-only', hm(t)); assert.ok(r.walk.m < 600); }
  for (const [a, b] of [['新宿三丁目', '新宿'], ['銀座', '東銀座'], ['日本橋', '三越前'], ['本川越', '川越市']]) { const m = new Map(net.walkLinks(800)[S(a)]).get(S(b)), w = planner.walkOnly({ sta: S(a) }, { sta: S(b) }, planner.opts({})).m; assert.equal(w, m, `${a}→${b}`); }
});
test('rẻ nhất: không bắt đi bộ sang ga kế để đỡ vài chục yên khi lên ngay ở đây còn tới sớm hơn; vẫn nói còn cách rẻ hơn', () => {
  for (const [a, b, o] of [['新宿', '西船橋', { date: SUN, min: at(14, 4) }], ['門前仲町', '赤坂', { date: WED, mode: 'arrive', min: at(11, 36) }]]) { const r = go(a, b, o), c = cat(r, 'cheapest'); assert.equal(c.walkM, 0, `${a}→${b}`); assert.ok(r.floor.dy < 0 && r.floor.dy >= -50 && r.floor.dw > 500 && r.floor.dt >= 0, JSON.stringify(r.floor)); }
  assert.equal(cat(go('日本橋', '西船橋', { date: WED, min: at(9, 19) }), 'cheapest').yen, 252, 'đi bộ 380 m đỡ 41 yên thì vẫn là rẻ nhất');
});
test('đi tàu mà vẫn phải đi bộ gần bằng đi bộ thẳng, lại lâu hơn: không đưa ra, bảo đi bộ', () => {
  const P = (lat, lon) => ({ lat, lon, name: 'x' }), o = { paid: true, buffer: 0, speedKmh: 5.4, maxWalk: 2000, longWalk: 600, safety: 0 }; let r = planner.plan({ from: P(35.69317, 139.7764), to: { sta: net.meta.ja.indexOf('神田') }, date: '2026-12-26', t: at(4, 39), rev: false, opts: o }); assert.equal(r.reason, 'walk-only'); assert.ok(r.walk.min <= 8);
  r = planner.plan({ from: P(35.61128, 140.11932), to: P(35.61004, 140.11255), date: '2027-01-04', t: at(24, 16), rev: false, opts: { ...o, paid: false, buffer: 5, speedKmh: 3.6 } }); assert.equal(r.reason, 'walk-only', '千葉, hai điểm cách 758 m, nửa đêm: đi bộ được, không phải "hết tàu"'); assert.ok(r.walk.m < 900);
  const R = rng(77), L = [...Array(net.nSta).keys()].filter(s => net.staStops[s]?.length), off = (la, lo, d) => { const a = R() * 6.283; return P(la + d * Math.cos(a) / 111e3, lo + d * Math.sin(a) / 905e2); }; let n = 0;
  for (let i = 0; i < 250; i++) { const s = L[Math.floor(R() * L.length)], A = off(net.sLat[s], net.sLon[s], R() * 700), B = off(A.lat, A.lon, 300 + R() * 2e3), x = planner.plan({ from: A, to: B, date: WED, t: 360 + Math.floor(R() * 1e3), rev: R() < .3, opts: {} }), W = planner.walkOnly(A, B, x.opts);
    if (x.ok) for (const c of CATS) { const j = x[c].j, m = j.access.m + j.egress.m; n++; const less = Math.max(150, W.m / 5), foot = y => y.access.m + y.egress.m; assert.ok(!m || m <= W.m - less || m < W.m && j.dur < W.min || m <= W.m - 150 && CATS.every(k => foot(x[k].j) > W.m - less || x[k].j.arrive >= j.arrive + 10), `${net.meta.ja[s]}: bộ ${m} m, ${j.dur}′; đi thẳng ${W.m} m, ${W.min}′`); } else if (x.reason === 'walk-only') assert.ok(x.walk.m > 0); } assert.ok(n > 100, `${n} thẻ`);
});
test('đi bộ giữa hai điểm sát một ga không thể dài hơn đi ngang qua chính ga đó', () => {
  const R = rng(5); let n = 0; for (const g of ['空港第2ビル', '成田空港', '弁天橋', '富士岡', '新宿', '地下鉄成増', '浦安']) { const s = net.meta.ja.indexOf(g); for (let i = 0; i < 60; i++) { const [p, q] = [0, 1].map(() => { const a = R() * 6.283, d = 80 + R() * 400; return [net.sLat[s] + d * Math.cos(a) / 111e3, net.sLon[s] + d * Math.sin(a) / 905e2]; }), w = core.walk({ lat: p[0], lon: p[1] }, { lat: q[0], lon: q[1] }).m; n++; assert.ok(w <= Math.max(net.through(s, p, q), meters(...p, ...q) * 1.45) + 5, `${g}: ${w} m, qua ga ${net.through(s, p, q).toFixed(0)} m`); } } assert.equal(n, 420);
});
test('né đi bộ dài phải đỡ được thật: không bắt đi vòng ba chuyến tàu để né một ga chỉ xa hơn ga gần nhất vài chục mét', () => {
  // điểm giữa Shibuya và Harajuku: sân 東横線 605 m, sân 田園都市線 569 m
  const r = go({ lat: 35.6646, lon: 139.7032, name: 'x' }, '代官山', { date: '2027-01-08', min: at(15) }); for (const c of CATS) { const R = cat(r, c); assert.equal(R.transfers, 0, `${c}: ${rides(R).map(s => s.line.ja)}`); assert.ok(R.arrive - R.depart <= 25, `${c}: ${R.arrive - R.depart} phút`); }
  // mọi thẻ: không có đường nào không đắt hơn, không đổi nhiều hơn, tổng đi bộ hơn không quá 200 m mà sớm hơn 10 phút
  const R = rng(3), L = [...Array(net.nSta).keys()].filter(s => net.staStops[s].length > 1), off = s => { const a = R() * 6.283, d = R() * 900; return { lat: net.sLat[s] + d * Math.cos(a) / 111e3, lon: net.sLon[s] + d * Math.sin(a) / 905e2, name: 'x' }; }; let n = 0, bad = 0, wide = 0, near = 0;
  for (let i = 0; i < 90; i++) { const [a, b] = [0, 1].map(() => L[Math.floor(R() * L.length)]), q = { from: off(a), to: i % 2 ? { sta: b } : off(b), date: WED, t: 360 + Math.floor(R() * 960), rev: i % 4 === 0, opts: {} }, x = planner.plan(q); if (!x.ok || x.onlyLong || a === b) continue; n++; wide += x.wide.length;
    const mode = { rev: q.rev, t: q.t }, all = planner.gather(planner.context(q, true), mode).all || []; for (const c of CATS) if (!x.wide.includes(c) && all.some(z => z.long.length && planner.beats(z, x[c].j, mode) && planner.orders(mode)[c](z, x[c].j) < 0)) { bad++; break; }
    // nhãn phải đúng, và khi cả ba thẻ đi bộ nhiều hơn đường bị thay thì đường ấy vẫn còn ở "cách khác"
    const tm = j => (q.rev ? -j.depart : j.arrive), C = x.cheapest.j, F = x.fastest.j; for (const c of CATS) { const j = x[c].j; assert.ok(!(j.yen < C.yen && tm(j) <= tm(C)) && j.yen >= C.yen - 50, 'rẻ hơn cả "rẻ nhất"'); assert.ok(tm(j) >= tm(F) - 3, 'sớm hơn cả "nhanh nhất"'); }
    if (x.wide.includes('cheapest')) assert.ok(!all.some(z => !z.fare.missing.length && z.walkM <= C.walkM && z.yen < C.yen - 50), 'đã chịu đi bộ chừng ấy mà vẫn còn đường rẻ hơn hẳn');
    for (const e of x.extra) if (e.kind === 'near') { near++; assert.ok(CATS.every(c => x[c].j.walkM >= e.j.walkM + 150)); } }
  assert.ok(n > 60 && wide > 0 && near > 0 && bad === 0, `${n} câu, ${bad} câu còn đường hơn hẳn, ${wide} thẻ`);
});
test('ít đổi tàu hơn: cả ba thẻ đều đổi nhiều mà có tàu đi thẳng, không lâu hơn bao nhiêu, thì phải nhắc', () => {
  for (const [a, b, date, m, n] of [['五井', '大船', '2026-12-23', 841, 0], ['市川大野', '大崎', '2026-12-26', 546, 1], ['武蔵小杉', '練馬', '2026-12-26', 765, 0]]) {
    const r = go(a, b, { date, min: m }), e = r.extra.find(x => x.kind === 'easy'), R = r.routes[e?.route]; assert.ok(R && R.transfers === n && CATS.every(c => cat(r, c).transfers >= n + 2) && R.dur <= cat(r, 'fastest').dur * 1.2, `${a} → ${b}`);
  }
  for (const q of questions(40, 63)) { const r = planner.plan({ from: { sta: q.a }, to: { sta: q.b }, date: q.date, t: q.t, rev: q.rev }); if (r.ok) for (const e of r.extra) if (e.kind === 'easy') assert.ok(CATS.every(c => e.j.transfers <= r[c].j.transfers - 2) && e.j.long.length <= r.fastest.j.long.length); }
});
test('"ít đi bộ hơn" khi bật ưu tiên: cả ba thẻ đã không đi Yūrakuchō thì đường này cũng là đường tốt nhất, không phải đường qua Yūrakuchō vừa đắt vừa muộn', () => {
  const q = o => { const r = planner.plan({ from: { lat: 35.6623, lon: 139.6394, name: 'x' }, to: { sta: net.sta[net.stopIx.get(id('日比谷'))] }, date: '2026-12-25', t: at(11, 29), rev: false, opts: o }); return [r, r.extra.find(e => e.kind === 'near')]; };
  const [r, e] = q({ prefY: true }), [, f] = q({}); assert.ok(CATS.every(c => !r[c].j.useY) && e && f); assert.equal(e.j.key, f.j.key); assert.ok(e.j.yen <= 536 && e.j.walkM <= r.cheapest.j.walkM - 150);
});
test('"phải đi bộ dài" ở "cách khác" không bao giờ thua mọi mặt một thẻ đang có, kể cả khi nơi đến chỉ có ga ở xa', () => {
  const T = (r, j) => (r.rev ? -j.depart : j.arrive), look = (q, say) => { const r = planner.plan(q); if (!r.ok) return 0; const L = r.extra.filter(e => e.kind === 'long'); for (const { j } of L) assert.ok(!CATS.some(c => { const x = r[c].j; return T(q, x) <= T(q, j) && x.yen <= j.yen && x.transfers <= j.transfers && x.walkM <= j.walkM; }), say); return L.length; };
  const s = net.sta[net.stopIx.get(id('小室'))], P = (s, a, w) => ({ lat: net.sLat[s] + a * Math.cos(w), lon: net.sLon[s] + a * Math.sin(w), name: 'x' }); look({ from: { sta: net.sta[net.stopIx.get(id('表参道'))] }, to: P(s, .0108, 3.98), date: SAT, t: 874, rev: false, opts: {} }, '表参道 → 小室');
  let n = 0, k = 0; for (const q of questions(60, 77)) k += look({ from: { sta: q.a }, to: P(q.b, .01, n++), date: q.date, t: q.t, rev: q.rev, opts: {} }, `${net.meta.ja[q.a]} → ${net.meta.ja[q.b]} ${q.date} ${hm(q.t)}`); assert.ok(k > 0);
});
test('"rẻ nhất" chịu đắt hơn vài yên để khỏi đổi tàu, nhưng không khi thẻ bên cạnh vừa rẻ hơn vừa không muộn hơn', () => {
  const r = go('秋葉原', '明大前', { date: SAT, min: at(16, 28), mode: 'arrive' }), [c, f, b] = CATS.map(k => cat(r, k)); assert.equal(c.yen, 369); assert.ok(f.yen >= c.yen && f.depart >= c.depart); assert.equal(b.transfers, 0);
  for (const q of questions(120, 91)) { const x = planner.plan({ from: { sta: q.a }, to: { sta: q.b }, date: q.date, t: q.t, rev: q.rev, opts: { prefY: q.t % 2 === 0 } }); if (!x.ok || CATS.some(k => x[k].j.fare.missing.length)) continue; const T = j => (q.rev ? -j.depart : j.arrive), C = x.cheapest.j; for (const k of CATS) { const j = x[k].j; assert.ok(j.yen >= C.yen || T(j) > T(C) && j.yen >= C.yen - 50, `${net.meta.ja[q.a]} → ${net.meta.ja[q.b]} ${q.date} ${hm(q.t)}`); } }
});
test('đi bộ thẳng nhanh hơn mọi chuyến tàu: vẫn không giấu chuyến tới sớm hơn hẳn các chuyến còn lại', () => {
  const r = planner.plan({ from: { lat: 35.71447, lon: 139.75747, name: 'a' }, to: { lat: 35.71341, lon: 139.77197, name: 'b' }, date: '2027-01-04', rev: false, t: 372, opts: { buffer: 2, maxWalk: 600, longWalk: 800, safety: 15 } }); assert.ok(r.walk.min < r.fastest.j.dur && r.fastest.j.arrive <= at(6, 47));
});
test('chọn cửa ga ở đúng bên đường ray, không phải cửa gần theo đường chim bay', () => {
  const S = id => net.sta[net.stopIx.get(id)], door = (id, lat, lon) => { const v = net.stopIx.get(id); return net.doors(S(id), lat, lon).find(d => d[0] === v)[2]; }, mid = net.sLon[S('JR-East.Yamanote.Ikebukuro')];
  for (const [lat, lon] of [[35.7281, 139.7121], [35.7277, 139.7145], [35.7295, 139.7161]]) { const e = door('TokyoMetro.Fukutoshin.Ikebukuro', lat, lon); assert.ok(e.lon > mid, `phía đông 池袋: cửa ${e.label}`); } // sân Fukutoshin ở phía tây, chỗ tới ở phía đông
  for (const [lat, lon] of [[35.7298, 139.7079], [35.7313, 139.7057]]) { const e = door('JR-East.Yamanote.Ikebukuro', lat, lon); assert.ok(e.lon < mid, `phía tây 池袋: cửa ${e.label}`); }
  assert.equal(net.gate.length, 289 * net.exits.reduce((n, E, s) => n + (E.length > 2 ? E.length : 0) + net.side[s].length, 0)); assert.ok([...net.gates(S('JR-East.Yamanote.Ikebukuro'), 35.7281, 139.7121).values()].every(m => m > 0 && m < 2000));
});
test('khách JR và tàu tư nhân không bị chỉ ra cửa đánh số của Metro; cửa lớn của JR nói đúng tên', () => {
  const door = (id, lat, lon) => { const v = net.stopIx.get(id); return net.doors(net.sta[v], lat, lon).find(d => d[0] === v); };
  // phố cạnh ga, theo bản đồ in của ga: 上野公園, phía 不忍池, 恵比寿西, 東池袋, 丸の内 và 八重洲 của ga 東京, 高田馬場1丁目 gần 戸山公園, 秋葉原 phía phố điện tử
  for (const [id, lat, lon, name] of [['JR-East.Yamanote.Ueno', 35.71479, 139.77596, '公園口'], ['JR-East.Yamanote.Ebisu', 35.64816, 139.70732, '西口'], ['JR-East.Yamanote.Ikebukuro', 35.7295, 139.7161, '東口'], ['JR-East.Yamanote.Tokyo', 35.6796, 139.7649, '丸の内南口'],
    ['JR-East.Yamanote.Tokyo', 35.6800, 139.7702, '八重洲南口'], ['JR-East.Yamanote.Takadanobaba', 35.7103, 139.7030, '戸山口'], ['JR-East.Yamanote.Takadanobaba', 35.7111, 139.7040, '戸山口'], ['JR-East.Yamanote.Takadanobaba', 35.7142, 139.7052, '早稲田口'], ['JR-East.Yamanote.Okachimachi', 35.7070, 139.7730, '南口'], ['JR-East.Yamanote.Okachimachi', 35.7085, 139.7747, '北口'], ['JR-East.Yamanote.Akihabara', 35.6992, 139.7712, '電気街改札'], ['JR-East.ChuoRapid.Kichijoji', 35.7046, 139.5795, '北口']]) assert.equal(door(id, lat, lon)[2]?.label, name, id);
  assert.ok(door('JR-East.Yamanote.Ueno', 35.71479, 139.77596)[1] < 220, 'viện bảo tàng ngay trước 公園口'); assert.match(door('TokyoMetro.Ginza.Ueno', 35.71479, 139.77596)[2].label, /^[0-9]/, 'đi Metro thì vẫn là số cửa');
  const SUB = new Set(['TokyoMetro', 'Toei']); let seen = 0; // mọi tuyến không có danh sách cửa của riêng mình: tên cửa phải là chữ (東口, 公園口), không bao giờ là số
  for (let v = 0; v < net.nStops; v++) { if (net.own[v] || SUB.has(net.meta.ops[net.lines[net.line[v]].op][0])) continue; for (const [a, b] of [[.002, .002], [-.002, .002], [.002, -.002], [-.002, -.002]]) { const e = net.doors(net.sta[v], net.pk.pLat[v] + a, net.pk.pLon[v] + b).find(d => d[0] === v)[2]; if (e?.label) { seen++; assert.match(e.label, /^[^0-9A-Za-z]+(口|改札)$/); } } }
  assert.ok(seen > 700, seen + ' lần nêu tên cửa');
});
test('chỗ gần ngay ga thì bảo đi bộ, bật hay tắt ưu tiên Yūrakuchō cũng vậy', () => {
  // 霞ケ関 → 虎ノ門 (350 m), 西新宿 (230 m), 赤坂見附 (430 m), 末広町 (390 m): từng bày đi tàu vòng 24–42 phút khi bật ưu tiên
  for (const [ja, lat, lon, t] of [['霞ケ関', 35.66894, 139.75087, 975], ['西新宿', 35.69299, 139.69896, 1243], ['赤坂見附', 35.67469, 139.73957, 638], ['末広町', 35.70555, 139.77378, 1244]]) for (const prefY of [true, false]) {
    const r = planner.plan({ from: { sta: net.sta[net.stopIx.get(id(ja))] }, to: { lat, lon, name: 'x' }, date: '2026-12-27', t, rev: false, opts: { prefY, pass: PASS } }); assert.equal(r.reason, 'walk-only', `${ja} ${prefY}`); assert.ok(r.walk.m < 600);
  }
});
test('đường chưa biết đủ giá: không lấy phần giá đã biết ra so', () => {
  const r = go('相老', '国定', { date: '2026-12-25', min: at(16, 2) }), f = cat(r, 'fastest'); assert.ok(f.data.fareMissing && !cat(r, 'cheapest').data.fareMissing && f.yen < cat(r, 'cheapest').yen);
  const x = planner.plan({ from: { sta: net.sta[net.stopIx.get(id('相老'))] }, to: { sta: net.sta[net.stopIx.get(id('国定'))] }, date: '2026-12-25', t: at(16, 2), rev: false }), m = { rev: false }; assert.equal(planner.gap(x.fastest.j, x.cheapest.j, m).du, true); assert.ok(!('du' in planner.gap(x.cheapest.j, x.balanced.j, m)));
});
test('nhanh nhất: không bắt đi bộ cả cây số và trả thêm tiền chỉ để sớm hơn vài phút, nhưng có nói', () => {
  const r = go('本川越', '西武新宿', { min: at(11, 3) }), F = cat(r, 'fastest'); assert.equal(F.transfers, 0); assert.equal(F.walkM, 0); assert.ok(r.quick.dt < 0 && r.quick.dt >= -3 && r.quick.dw > 600 && !r.quick.turn, JSON.stringify(r.quick));
});
test('thẻ bên cạnh sớm hơn thì không ghi "nhanh nhất"; thẻ đã bắt đi bộ dài thì không được thua mọi mặt một đường đi bộ ít hơn', () => {
  const a = ask('地下鉄成増', '上州新屋', '2026-12-27', at(22, 44), { rev: true, opts: { pass: null } }); for (const c of ['cheapest', 'balanced']) assert.ok(a[c].j.depart <= a.fastest.j.depart, c + ' rời muộn hơn thẻ nhanh nhất');
  const b = planner.plan({ from: { lat: 35.72871, lon: 139.78456, name: 'x' }, to: { sta: net.sta[net.stopIx.get(id('武蔵小杉'))] }, date: '2026-12-23', t: at(20, 50), rev: false, opts: { prefY: true, pass: PASS } }).balanced.j; assert.ok(b.yen <= 440 && b.arrive <= at(21, 49) && b.walkM <= 1030, `${b.yen}¥, đi bộ ${b.walkM} m`);
  const u = (lat, lon) => planner.plan({ from: { sta: net.sta[net.stopIx.get(id('大宮'))] }, to: { lat, lon, name: 'x' }, date: '2026-12-27', t: at(19, 37), rev: false, opts: { prefY: false } });
  for (const lat of [35.7102, 35.7106]) for (const [r, c] of CATS.map(c => [u(lat, 139.7718), c])) assert.equal(r[c].j.transfers, 0, c + ': đừng đổi tàu đi thêm một ga chỉ để bớt 160 m đi bộ mà còn tới muộn hơn');
  const w = u(35.7098, 139.7695); assert.ok(w.cheapest.j.walkM <= w.balanced.j.walkM + 150 || w.cheapest.j.yen < w.balanced.j.yen, 'cùng giá mà thẻ bên cạnh đỡ đi bộ 300 m thì thẻ rẻ nhất không được bắt đi bộ dài');
});
test('đường qua Yūrakuchō cùng giờ, đổi tàu như nhau, thêm 74 yên: phải nhận, dù có đường rẻ hơn mà đổi tàu thêm hai lần', () => {
  const r = ask('西早稲田', '行川アイランド', '2026-12-26', at(12, 57), { opts: { pass: null } }); for (const c of ['fastest', 'balanced']) assert.ok(r[c].j.useY && hm(r[c].j.arrive) === '16:20' && r[c].j.transfers === 3, `${c} ${r[c].j.yen}¥`);
});
test('đi bộ thêm chưa tới 200 m mà bằng giá, sớm hơn cả nửa tiếng: chọn, và ghi rõ phải đi bộ dài; thẻ bên cạnh vẫn có đường khỏi đi bộ', () => {
  const r = go('地下鉄成増', '代官山', { date: '2026-12-25', min: at(8), opts: { pass: PASS, prefY: true } }), C = cat(r, 'cheapest'), F = cat(r, 'fastest'); assert.equal(C.yen, 209); assert.ok(C.arrive <= at(9), hm(C.arrive)); assert.equal(C.long.length, 1); assert.ok(C.long[0].m >= 600 && C.long[0].m < 800, C.long[0].m); assert.equal(F.walkM, 0); assert.ok(F.useY);
});
test('rẻ nhất: tính cả chuyến dài bao lâu, không chỉ giờ ở một đầu', () => {
  const o = { opts: { pass: null, prefY: false } }, a = ask('中河原', '新川崎', '2026-12-23', at(8, 49), { rev: true, ...o }).cheapest.j; assert.ok(a.depart >= at(7, 50) && a.transfers <= 2 && a.yen === 580, `${hm(a.depart)} ${a.yen}¥`); // đỡ 30 yên mà phải đi sớm hơn 20 phút, thêm một lần đổi thì không đáng
  const b = ask('武蔵大和', '赤羽岩淵', '2026-12-23', at(17, 35), { rev: true, ...o }).cheapest.j; assert.ok(b.walkM < 100 && b.transfers <= 3, `${b.yen}¥ đi bộ ${b.walkM}`);
});
test('rẻ nhất: đường Fukutoshin chung ray với Yūrakuchō mà rẻ hơn hẳn thì lấy nó', () => {
  const r = ask('地下鉄成増', '鎌倉', '2026-12-25', at(8)); assert.ok(planner.alongF(r.cheapest.j) && r.cheapest.pref.state === 'shared' && r.cheapest.j.yen <= r.fastest.j.yen - 70, `${r.cheapest.j.yen}¥ / ${r.fastest.j.yen}¥`); assert.ok(r.fastest.j.useY && !r.floor);
  const m = ask('明大前', '地下鉄成増', '2026-12-26', at(9, 29), { rev: true, opts: { pass: null } }); assert.ok(m.fastest.j.depart >= at(8, 46) && m.fastest.j.depart >= m.cheapest.j.depart, 'nhanh nhất không được phải đi sớm hơn thẻ rẻ nhất');
  const k = ask('地下鉄成増', '西鎌倉', '2026-12-26', at(17, 37)); for (const c of CATS) assert.ok(k[c].j.yen <= 1149 && hm(k[c].j.arrive) === '19:31' && planner.alongF(k[c].j), `${c} ${k[c].j.yen}¥`); // đắt hơn 175 yên mà tới cùng giờ, đổi tàu như nhau thì không
  assert.equal(hm(ask('舞岡', '地下鉄成増', '2026-12-27', at(14, 11), { opts: { pass: null } }).cheapest.j.arrive), '15:57', 'đang ngồi tàu Fukutoshin thì không xuống 小竹向原 chờ 11 phút');
  for (const day of ['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26']) { const L = CATS.map(c => ask('二子玉川', '地下鉄成増', day, at(18, 30))[c].j); // cùng giá, cùng hợp ý ưu tiên: thẻ này không được chậm hơn thẻ kia quá xa, trừ khi bớt được lần đổi tàu
    for (const x of L) for (const y of L) assert.ok(x.yen < y.yen || y.arrive > x.arrive || x.arrive - y.arrive - 10 * Math.max(0, y.transfers - x.transfers) <= 7.5, `${day}: ${hm(x.arrive)} và ${hm(y.arrive)}`); }
});
test('ưu tiên Yūrakuchō: cùng giá mà cả chuyến lâu hơn quá mức đã đặt thì không ép đi', () => {
  const sh = j => [hm(j.depart), hm(j.arrive), j.yen, j.transfers].join(), P = (a, b, date, t, rev) => ask(a, b, date, t, { rev, opts: { pass: null } });
  const a = P('地下鉄成増', '二子玉川', '2026-12-25', at(8)); for (const c of CATS) { assert.equal(sh(a[c].j), '8:12,9:01,479,1', c); assert.ok(planner.alongF(a[c].j)); } // qua 永田町 tới 9:10, lâu hơn 18 phút mà bằng giá
  const b = P('八街', '青山一丁目', '2026-12-27', at(11, 34), true); assert.ok(!b.cheapest.j.useY && b.cheapest.j.yen < b.fastest.j.yen); assert.equal(b.cheapest.pref.state, 'skip');
  const c = P('渋谷', '上総清川', '2026-12-27', at(8, 24)); assert.equal(c.cheapest.pref.state, 'skip'); assert.ok(c.cheapest.pref.dt <= 15 && c.cheapest.pref.dd > 15, 'nói về đường tốt nhất qua Yūrakuchō, không phải đường tới muộn 8 tiếng');
  const d = ask('地下鉄成増', '六本木', '2026-12-25', at(8)); for (const c of ['cheapest', 'balanced']) assert.ok(d[c].j.useY, c); assert.equal(d.cheapest.j.transfers, 1); assert.ok(d.balanced.j.walkM === 0 && d.balanced.j.yen < 300, 'cân bằng: khỏi ra ga 有楽町 đi bộ sang 日比谷'); assert.ok(d.cheapest.pref.dw < -250, 'nói rõ đỡ được đoạn đi bộ');
});
test('chỉ đổi tàu trong cùng một ga: không bắt ra khỏi ga sang ga khác; hết cách mới phải, và nói rõ', () => {
  const one = { oneStation: true, pass: PASS, prefY: true }, hops = r => CATS.flatMap(c => cat(r, c).segs.filter(s => s.kind === 'change')), out = r => hops(r).filter(s => s.how === 'out').map(s => `${s.from.ja}–${s.to.ja}`);
  // 銀座一丁目 và 銀座, 京成船橋 và 船橋, 蔵前 của hai hãng: nguồn gộp một khu nhưng phải ra tận ngoài
  for (const [a, b, m, d] of [['東池袋', '浅草', at(12), '2027-01-01'], ['浅草', '地下鉄成増', at(18, 30), '2027-01-01'], ['成田空港', '地下鉄成増', at(16, 50), '2026-12-30'], ['蔵前', '地下鉄成増', at(14), WED]]) {
    const r = go(a, b, { date: d, min: m, opts: one }); assert.deepEqual(out(r), [], `${a} → ${b}`); assert.equal(r.onlyOut, false); for (const c of CATS) assert.ok(cat(r, c).walkM < 700);
  }
  const old = go('浅草', '地下鉄成増', { date: '2027-01-01', min: at(18, 30), opts: { pass: PASS, prefY: true } }); assert.ok(out(old).some(x => /銀座/.test(x)), 'không bật thì vẫn như cũ, và nói đúng là phải ra khỏi ga');
  // không còn cách nào ở yên trong ga (世田谷線 chỉ có 山下 cạnh 豪徳寺, ở yên thì lâu hơn cả hai chục phút)
  const far = go('梅ヶ丘', '西太子堂', { date: SAT, min: at(7, 19), opts: one }); assert.equal(far.onlyOut, true); const f = cat(far, 'fastest'); assert.deepEqual(f.long.map(x => [x.at, x.out]), [['change', true]]); assert.equal(f.segs.find(s => s.kind === 'change').toLine, '世田谷線');
});
test('chỉ đổi tàu trong cùng một ga: thẻ "cách khác" cũng không bắt sang ga khác; có đường trong ga thì không nói là hết cách', () => {
  const Q = [['飯田橋', '川越市', at(8, 20), '2026-12-23', {}], ['地下鉄成増', '北千住', null, '2026-12-24', { prefY: true }], ['地下鉄成増', '成田空港', at(12, 30), '2026-12-30', {}], ['浅草', '西新井', at(20), '2026-12-31', { prefY: true }]];
  for (const [a, b, min, date, o] of Q) { const r = go(a, b, { date, ...(min == null ? { mode: 'first' } : { min }), opts: { oneStation: true, pass: PASS, ...o } }), away = R => R.segs.some(s => s.how === 'out') || R.long.some(l => l.out); assert.equal(r.onlyOut, CATS.some(c => away(cat(r, c))), `${a} → ${b}: nói hết cách khi đúng là hết cách`); if (!r.onlyOut) assert.ok(r.routes.every((R, i) => !away(R) || i === r.skip?.route), `${a} → ${b}: không thẻ nào ra khỏi ga`); }
});
test('chỉ đổi tàu trong cùng một ga: cùng hãng mà phải quẹt thẻ ra rồi vào lại thì có báo trước', () => {
  const r = go('田原町', '三ノ輪', { date: '2026-12-30', min: at(14), opts: { oneStation: true } }), g = r.routes.flatMap(R => R.segs).filter(s => s.kind === 'change' && s.from.ja === '上野' && s.to.ja === '上野' && s.how === 'move'); assert.ok(g.length && g.every(s => s.regate), 'Ginza ⇄ Hibiya ở 上野');
  const s = net.staStops[net.meta.ja.indexOf('銀座')]; assert.ok(s.every(a => s.every(b => !net.other(a, b) && !net.regate(a, b))), '銀座: ba tuyến Metro ở chung trong cổng');
});
test('ga cuối khác tên ga khách chọn thì nói rõ còn phải đi bộ bao xa; ra khỏi ga mà sớm hơn hẳn thì nhắc một dòng chứ không đưa vào thẻ', () => {
  const o = { pass: PASS, prefY: true, oneStation: true }, D = { date: '2027-01-07', min: 600 };
  for (const [to, off] of [['京成船橋', '船橋'], ['銀座', '銀座一丁目'], ['築地', '新富町'], ['原宿', '明治神宮前']]) { const p = go('地下鉄成増', to, { ...D, opts: o }), R = p.routes.find(r => r.egress.sta.ja === off); assert.ok(R, to); assert.ok(R.egress.m > 100 && R.egress.min >= 4 && R.walkM >= R.egress.m, `${to}: ${R.egress.m} m`); assert.equal(R.long.length, 0, 'gần chính ga khách chọn thì không phải là "sang ga khác"'); }
  const inside = go('地下鉄成増', '赤坂見附', { ...D, opts: o }).routes.find(r => r.egress.sta.ja === '永田町'); assert.ok(inside && inside.egress.m === 0 && inside.egress.min > 0, '永田町 và 赤坂見附 thông nhau trong ga');
  for (const [to, mode, min] of [['大宮', 'depart', 600], ['八王子', 'depart', 600], ['立川', 'depart', 600], ['大宮', 'arrive', 1125]]) {
    const p = go('地下鉄成増', to, { ...D, mode, min, opts: o }), shown = [...new Set([...['cheapest', 'fastest', 'balanced'].map(c => p.pick[c].route), ...p.extra.map(x => x.route)])]; assert.ok(shown.every(i => !p.routes[i].long.length), `${to}: các thẻ đều đổi trong ga`);
    if (!p.skip) { assert.equal(mode, 'arrive'); continue; } const x = p.routes[p.skip.route], F = p.routes[p.pick.fastest.route]; assert.ok(!shown.includes(p.skip.route) && p.skip.gain >= 10 && x.long.length === 1 && x.long[0].out && x.long[0].from && x.long[0].to && x.last, to); assert.equal(mode === 'arrive' ? x.depart - F.depart : F.arrive - x.arrive, p.skip.gain, to); }
  assert.equal(go('地下鉄成増', '大宮', { ...D, opts: { ...o, oneStation: false } }).skip, undefined);
  assert.equal(go('地下鉄成増', '新宿三丁目', { ...D, opts: o }).skip, undefined);
});

test('ga trùng tên nhưng đứng riêng một chỗ: sang tuyến kia là phải ra đường, xuống ở ga lẻ đó thì nói trước', () => {
  const node = (ja, line) => Array.from({ length: net.nStops }, (_, s) => s).find(s => net.meta.ja[net.sta[s]] === ja && net.lines[net.line[s]].id === line), o = { min: at(11), opts: { pass: PASS, prefY: true, oneStation: true } };
  for (const [n, l, k, m] of [['浅草', 'MIR.TsukubaExpress', 'TokyoMetro.Ginza', 600], ['早稲田', 'Toei.Arakawa', 'TokyoMetro.Tozai', 700], ['弘明寺', 'Keikyu.Main', 'YokohamaMunicipal.Blue', 450], ['天王洲アイル', 'TokyoMonorail.HanedaAirport', 'TWR.Rinkai', 250]]) { const a = node(n, l), b = node(n, k); assert.ok(net.other(a, b) && net.between(a, b) >= m && net.alone(a) >= m, n); }
  const x = go('八潮', '浅草', o).routes[0].egress.lone; assert.ok(x?.line === 'つくばエクスプレス' && x.m >= 600); assert.equal(cat(go('上野', '浅草', o), 'fastest').egress.lone, undefined);
  const far = go('大井競馬場前', '品川シーサイド', o); assert.ok(far.onlyOut); for (const R of far.routes) assert.ok(R.segs.some(s => s.how === 'out' && s.m >= 250) && R.long.some(l => l.out));
  assert.ok(go('八潮', '上野広小路', o).routes.every(R => R.segs.every(s => s.how !== 'out')));
});

test('ưu tiên Yūrakuchō: không bắt đi Tōjō tới 池袋 rồi mới đổi sang Yūrakuchō khi có tàu Yūrakuchō đi thẳng', () => {
  const o = { pass: PASS, prefY: true, oneStation: true }, D = '2027-01-08';
  for (const [from, to, mode, min] of [[id('和光市'), '新木場', 'depart', at(10)], [id('和光市'), '飯田橋', 'arrive', at(19, 5)], [null, '飯田橋', 'arrive', at(19, 5)], [null, '有楽町', 'arrive', at(9, 20)], [null, '月島', 'arrive', at(19, 5)], [id('川越'), '飯田橋', 'depart', at(10)]]) {
    const p = core.plan({ from: from ? { id: from } : NARI, to: { id: id(to) }, date: D, min, mode, opts: o }), name = `${from || 'giữa hai ga'} → ${to} ${hm(min)}`;
    for (const c of CATS) { const L = linesOf(cat(p, c)); assert.ok(L.some(l => l.startsWith('TokyoMetro.Yurakucho')), name); assert.ok(!cat(p, c).segs.some(s => s.kind === 'ride' && s.line.ja === '東上線' && s.to.ja === '池袋'), `${name} ${c}: ${L}`); }
  }
  const off = core.plan({ from: { id: id('和光市') }, to: { id: id('新木場') }, date: D, min: at(10), mode: 'depart', opts: { ...o, prefY: false } }); assert.ok(linesOf(cat(off, 'fastest')).includes('Tobu.Tojo'), 'tắt ưu tiên thì đường nhanh nhất vẫn là Tōjō');
});

test('ưu tiên Yūrakuchō: đổi thêm một lần chỉ để ngồi hai ga, tới muộn hơn mà rẻ hơn 11 yên thì không được mang nhãn "nhanh nhất"', () => {
  const p = go('有楽町', '元住吉', { date: '2027-01-02', min: at(10, 19), opts: { prefY: true, oneStation: true, longWalk: 1000, speedKmh: 5.4, buffer: 0 } }), F = cat(p, 'fastest'), C = cat(p, 'cheapest');
  for (const c of CATS) assert.ok(F.arrive <= cat(p, c).arrive, c); assert.ok(C.yen <= F.yen); assert.ok(p.extra.some(e => e.kind === 'y' && p.routes[e.route].useY), 'đường qua Yūrakuchō vẫn có ở "cách khác"');
});
test('cửa hàng tự chỉ cửa ra trên trang của họ thì theo cửa đó, chỗ khác quanh ga vẫn tính theo quãng đường', async () => {
  const s = net.sta[net.stopIx.get('Toei.Shinjuku.Akebonobashi')], door = (la, lo) => net.doors(s, la, lo)[0][2].label; assert.equal(door(35.693737, 139.71843), 'A2'); assert.equal(door(35.6909, 139.7216), 'A1'); assert.equal(door(35.6928, 139.7237), 'A3');
  const p = await core.plan({ from: { id: 'JR-East.Yamanote.Shinjuku' }, to: { name: '合羽坂の店', lat: 35.69374, lon: 139.71843, city: '新宿区' }, mode: 'depart', date: WED, min: 11 * 60, opts: {} }), R = p.routes[p.pick.balanced.route]; assert.equal(R.egress.sta.ja, '曙橋'); assert.equal(R.egress.exit.label, 'A2'); assert.ok(R.egress.m > 300 && R.egress.m < 500, String(R.egress.m));
});
