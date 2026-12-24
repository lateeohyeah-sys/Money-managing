// Tìm đường: so với máy dò độc lập, ba lựa chọn nhất quán. Phép đo lớn (hàng nghìn câu) nằm ở tests/quality.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Checker } from './csa.mjs';
import { core, net, tt, planner, WED, SAT, SUN, PASS, Y, at, hm, id, go, cat, rides, questions } from './kit.mjs';

test('đường nhanh nhất trùng với máy dò độc lập (đi lúc, đến trước, lần cuối)', () => {
  const ck = new Checker(net, tt, planner.isPaid), bit = { [WED]: 1, [SAT]: 2, [SUN]: 4 }; let n = 0;
  for (const q of questions(70, 5)) {
    const x = { from: { sta: q.a }, to: { sta: q.b }, date: q.date, t: q.t, rev: q.rev }, r = planner.plan(x), C = planner.context(x), W = planner.context(x, true), E = (t, c = r.onlyLong ? W : C) => ck.earliest(bit[q.date], c.A, c.E, c.foot, t, 1620), name = `${net.meta.ja[q.a]}→${net.meta.ja[q.b]} ${q.date} ${hm(q.t)} ${q.rev}`; n++;
    if (!q.rev) { const b = E(q.t); if (!r.ok) assert.ok(b > 1e5 && E(q.t, W) > 1e5, name); else { assert.equal(r.fastest.j.arrive + (r.quick?.dt || 0), b, name); if (r.quick) assert.ok(r.quick.dw >= -150 * r.quick.dt && r.quick.dt >= -3, name); } }
    else if (r.ok) { const d = r.fastest.j.depart - (r.quick?.dt || 0); assert.ok(E(d) <= q.t && E(d + 1) > q.t, name); }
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
  for (const q of [S('下北沢', '神楽坂', WED, at(19, 18), true), S('杉田', '青山一丁目', WED, at(9, 46), true), S('品川', '練馬', WED, at(13, 6), false), S('花小金井', '北千住', SAT, at(10, 38), true), S('吉祥寺', '石神井公園', WED, at(15, 54), false), S('杉田', '門前仲町', WED, at(22, 15), false), ...questions(20, 5)]) {
    const r = core.plan({ from: { id: core.stopId(q.a) }, to: { id: core.stopId(q.b) }, date: q.date, min: q.t, mode: q.rev ? 'arrive' : 'depart', opts: { prefY: true } }), x = r.ok && r.extra.find(e => e.kind === 'y'); if (!x) continue; seen++;
    const R = r.routes[x.route], F = cat(r, x.vs), late = (a, b) => (q.rev ? b.depart - a.depart : a.arrive - b.arrive); assert.ok(R.useY && CATS.every(c => !cat(r, c).useY)); assert.deepEqual([x.dt, x.dy, x.dx], [late(R, F), R.yen - F.yen, R.transfers - F.transfers]);
    for (const c of CATS) { const P = cat(r, c); assert.ok(late(R, P) < 0 || R.yen < P.yen || R.transfers < P.transfers, 'thẻ thêm mà thua mọi mặt'); } assert.ok(R.last && R.next, 'thẻ thêm cũng đủ giờ cuối và chuyến sau');
  }
  assert.ok(seen >= 3, `${seen} lần`);
});

test('ưu tiên không làm ra chuyện vô lý: tàu Fukutoshin chung đường được tính là đúng ý; không thẻ nào vừa chậm vừa đắt hơn thẻ bên cạnh', () => {
  const r = go('原宿', '成増', { date: SAT, min: at(8, 16), opts: { pass: PASS, prefY: true } }); for (const c of CATS) { const R = cat(r, c); assert.ok(linesOf(R).includes('TokyoMetro.Fukutoshin') && !linesOf(R).includes('Tobu.Tojo'), c); assert.ok(['shared', 'usedF'].includes(r.pick[c].pref.state)); }
  for (const q of questions(70, 41)) {
    const r = planner.plan({ from: { sta: q.a }, to: { sta: q.b }, date: q.date, t: q.t, rev: q.rev, opts: { prefY: true, pass: PASS } }); if (!r.ok) continue; const time = j => (q.rev ? -j.depart : j.arrive);
    for (const a of CATS) for (const b of CATS) { const x = r[a].j, y = r[b].j; assert.ok(x === y || !(time(x) >= time(y) + 15 && x.yen >= y.yen && !(y.fare.missing.length > x.fare.missing.length)), `${net.meta.ja[q.a]}→${net.meta.ja[q.b]} ${q.date} ${hm(q.t)} ${a} thua ${b}`); }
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
    for (const c of CATS) assert.ok(r[c].j.egress.m < 600, `${net.meta.ja[q.a]}→gần ${net.meta.ja[q.b]} ${c}: đi bộ ${r[c].j.egress.m} m dù có ga cách ${m} m`);
  }
  // giữa 池袋 và 東池袋 về phía 雑司が谷: ga Yūrakuchō xa hơn một chút vẫn được dùng khi bật ưu tiên
  const s = net.sta[net.stopIx.get('TokyoMetro.Yurakucho.HigashiIkebukuro')]; for (let k = 0; k < 40 && !usual; k++) { const p = { lat: net.sLat[s] + (k % 8 - 4) * .0012, lon: net.sLon[s] + (Math.floor(k / 8) - 2) * .002 }, L = [...planner.access(p, planner.opts({})).values()], m = Math.min(...L.map(x => x.m)), y = L.find(x => x.sta === s); if (!y || y.m < 600 || y.m >= m + 300 || m >= 600) continue; const on = planner.context({ from: p, to: p, date: WED, opts: { prefY: true } }), off = planner.context({ from: p, to: p, date: WED, opts: {} }), has = c => [...c.A.values()].some(x => x.sta === s); assert.ok(has(on) && !has(off)); usual++; }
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
    if (r.onlyLong) { only++; const C = planner.context(x); assert.ok(ck.earliest(bit[q.date], C.A, C.E, C.foot, q.t, 1620) > 1e5, name + ': còn đường không phải đi bộ dài'); } else for (const c of CATS) assert.ok(!far(r[c].j), name);
    for (const e of r.extra) { extra++; assert.ok(e.kind === 'long' && far(e.j) && (e.dt <= -10 || e.dy <= -100), name); }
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
  const tram = ask('地下鉄成増', '王子', '2026-12-25', at(8)).cheapest.j; assert.equal(nameOf(tram.pairs.at(-1)[1]), '王子駅前'); assert.equal(tram.walkM, 0);
  for (const c of CATS) { const j = ask('地下鉄成増', '銀座', SAT, at(8, 10))[c].j; assert.equal(nameOf(j.pairs.at(-1)[1]), '銀座一丁目', c); assert.equal(j.walkM, 0); }
  const r = ask('王子', '銀座', SUN, at(7, 21)); assert.equal(r.fastest.j.walkM, 0); assert.deepEqual([r.quick.dt, r.quick.dw], [-1, 432], 'và nói rõ là đi bộ thì sớm hơn 1 phút');
});
test('rẻ nhất: không bắt đi thêm cả tiếng để đỡ 7 yên, nhưng nói rõ là có đường đó', () => {
  const r = ask('有楽町', '大宮', SAT, at(21, 25)); assert.equal(r.cheapest.j, r.fastest.j); assert.equal(r.floor.dy, -7); assert.ok(r.floor.dt >= 40);
  const v = go('有楽町', '大宮', { date: SAT, min: at(21, 25), opts: { pass: PASS, prefY: true } }); assert.deepEqual(v.floor, r.floor);
  const w = ask('地下鉄成増', '六本木', '2026-12-25', at(8)); assert.ok(w.fastest.j.yen - w.cheapest.j.yen > 200 && !w.floor, 'đỡ được nhiều tiền thì vẫn là rẻ nhất');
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
