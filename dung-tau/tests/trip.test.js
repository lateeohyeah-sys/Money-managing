// Lịch đi chơi: giờ của cả ngày phải ăn khớp với từng chặng tàu, giờ "muộn nhất phải rời" phải đúng thật, lịch khoá phải kín.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { at, big, core, hm, PASS, rides, SAT, WED } from './kit.mjs';
import { rng } from './csa.mjs';
import { bring, choose, cleanTrip, dayNow, digits, got, keyOf, latest, mergeDone, mix, musts, pickLeg, schedule, shop, shut, skip, spot, step, todo, unlock } from '../js/trip.js';

const st = (id, ja) => ({ id, ja, en: '' }), W = st('TokyoMetro.Yurakucho.Wakoshi', '和光市'), G = st('TokyoMetro.Ginza.Ginza', '銀座'), U = st('JR-East.Yamanote.Ueno', '上野'), K = st('JR-East.ChuoRapid.Kichijoji', '吉祥寺'), PK = { name: '井の頭公園', lat: 35.70036, lon: 139.57375, city: '武蔵野市' };
const ask = async q => core.plan({ ...q, opts: { pass: PASS, prefY: true } }), day = (stops, o = {}) => ({ date: SAT, name: '', start: { p: W, min: at(10) }, stops: stops.map(s => ({ k: 'choi', t: s.p.ja || s.p.name, stay: 40, ...s })), end: { p: W }, ...o }), T = d => cleanTrip({ id: 'x', name: 'Thử', days: [d] });
const plan = async d => { const t = T(d); return schedule(t, t.days[0], ask); }, bad = P => P.rows.some(r => r.warn.length) || (P.end && !P.end.leg);
/** Giờ trong ngày phải nối nhau: rời chỗ này rồi mới lên tàu, xuống tàu rồi mới tới chỗ kia. */
function chain(P) {
  let t = P.start.min; for (const r of P.rows) { if (r.done) { t = r.leave; continue; } assert.ok(r.leg, r.s.t); assert.ok(r.leg.depart >= t, `${r.s.t}: đi ${hm(r.leg.depart)} trước khi rời ${hm(t)}`); assert.equal(r.arrive, r.leg.arrive); assert.equal(r.wait, r.begin - r.arrive); assert.ok(r.wait >= 0 && r.leave === (r.more ? r.leave : r.begin + r.s.stay)); if (r.leg.R) { const s = rides(r.leg.R); assert.ok(s[0].dep >= r.leg.depart && s.at(-1).arr <= r.leg.arrive); } t = r.leave; }
  if (P.end?.leg) assert.ok(P.end.leg.depart >= t);
}

test('một ngày bốn chỗ: giờ nối nhau, tiền là tổng các chặng, có cả giá không vé tháng', async () => {
  const P = await plan(day([{ p: G }, { p: U }, { p: K, stay: 60 }, { p: PK }])); chain(P); assert.equal(P.rows.length, 4); assert.ok(!bad(P)); assert.equal(P.rows[3].leg.R, null); assert.ok(P.rows[3].leg.walk.m > 300 && P.rows[3].leg.walk.m < 900, 'từ ga ra công viên thì đi bộ');
  const L = [...P.rows.map(r => r.leg), P.end.leg].filter(l => l.R); assert.equal(P.yen, L.reduce((a, l) => a + l.R.yen, 0)); assert.ok(P.full > P.yen); assert.equal(P.full, L.reduce((a, l) => a + l.R.full, 0));
  const no = await core.plan({ from: W, to: G, mode: 'depart', date: SAT, min: at(10), opts: { prefY: true } }); assert.equal(P.rows[0].leg.R.full, no.routes[no.pick.balanced.route].yen, 'giá không vé tháng = giá khi hỏi không có vé tháng');
});
test('chỗ có giờ mở cửa, giờ hẹn: ở lại chỗ trước thêm rồi đi chuyến vừa kịp, không ra đứng chờ', async () => {
  const P = await plan(day([{ p: G, stay: 30 }, { p: U, at: at(15) }])); chain(P); const [a, b] = P.rows; assert.ok(a.more > 60 && b.arrive <= at(15) && b.wait <= 12, `${hm(b.arrive)}`); assert.equal(b.begin, at(15));
  const Q = await plan(day([{ p: G, open: [at(11), at(20)] }], { start: { p: W, min: at(8) } })); assert.ok(Q.start.min > at(9, 30) && Q.rows[0].begin === at(11) && Q.rows[0].wait <= 12, 'chỗ đầu mở 11:00 thì ra khỏi nhà muộn hơn');
  const R = await plan(day([{ p: G, stay: 30, open: [at(10), at(12)] }, { p: U, at: at(15) }])); assert.ok(R.rows[0].leave <= at(12), 'chỗ trước đóng cửa thì không ở lại được nữa');
});
test('hẹn giờ mà muốn có mặt sớm để lấy số: tới trước chừng đó, giờ hẹn và giờ muộn nhất phải rời vẫn theo giờ hẹn', async () => {
  const mk = early => plan(day([{ p: G, stay: 30 }, { p: U, at: at(14, 30), stay: 40, ...(early ? { early } : {}) }])), A = await mk(0), B = await mk(20); chain(A); chain(B);
  assert.ok(A.rows[1].arrive > at(14, 15) && A.rows[1].arrive <= at(14, 30)); assert.ok(B.rows[1].arrive > at(13, 55) && B.rows[1].arrive <= at(14, 10), hm(B.rows[1].arrive)); for (const P of [A, B]) assert.deepEqual([P.rows[1].begin, P.rows[1].leave, P.rows[1].warn], [at(14, 30), at(15, 10), []]);
  assert.equal(B.rows[1].wait, at(14, 30) - B.rows[1].arrive); assert.deepEqual([...await latest(B, ask)][1], [...await latest(A, ask)][1]); const c = s => T(day([s])).days[0].stops[0].early; assert.deepEqual([c({ p: U, at: 900, early: 20 }), c({ p: U, early: 20 }), c({ p: U, at: 900, early: 'x' }), c({ p: U, at: 900, early: -5 }), c({ p: U, at: 900, early: 500 })], [20, undefined, undefined, undefined, undefined]);
});
test('hẹn giờ phải về: báo khi về trễ hơn, "muộn nhất phải rời" tính theo giờ hẹn chứ không theo chuyến cuối', async () => {
  const S = [{ p: G, stay: 60 }, { p: U, stay: 60 }], go = (by, stops = S, start = at(19)) => plan(day(stops, { start: { p: W, min: start }, end: { p: W, ...(by ? { by } : {}) } })), A = await go(0), last = A.rows.at(-1).i; assert.equal(A.end.by, undefined);
  const B = await go(at(23)); assert.equal(B.end.tooLate, B.end.arrive > at(23)); const z = (await latest(B, ask)).get(last); assert.ok(z < (await latest(A, ask)).get(last), 'sớm hơn chuyến cuối');
  const C = await go(at(23), [S[0], { ...S[1], done: z }]); assert.ok(C.end.leg.arrive <= at(23), `rời ${hm(z)} về tới ${hm(C.end.leg.arrive)}`); assert.equal(C.end.tooLate, false);
  const E = await go(at(20)); assert.equal(E.end.tooLate, true); assert.ok((await latest(E, ask)).get(last) < E.rows.at(-1).leave); assert.equal(T(day(S, { end: { p: W, by: 'x' } })).days[0].end.by, undefined);
});
test('tới lúc đã đóng cửa, không đủ giờ, trễ hẹn: nói ra', async () => {
  const w = async s => (await plan(day([{ p: G, ...s }]))).rows[0].warn; assert.deepEqual(await w({ open: [at(8), at(10, 20)] }), ['shut']); assert.deepEqual(await w({ open: [at(8), at(11, 10)] }), ['short']); assert.deepEqual(await w({ open: [at(8), at(20)], lo: at(10, 20) }), ['shut']); assert.deepEqual(await w({ at: at(10, 5) }), ['late']); assert.deepEqual(await w({ open: [at(8), at(20)] }), []);
});
test('bấm "Rời bây giờ" thì mọi chỗ sau tính lại từ giờ đó; bỏ qua một chỗ thì đi thẳng tới chỗ sau', async () => {
  const S = [{ p: G }, { p: U }, { p: K }], A = await plan(day(S)), late = A.rows[0].leave + 50, B = await plan(day([{ ...S[0], done: late }, S[1], S[2]])); chain(B); assert.ok(B.rows[0].done && B.rows[1].leg.depart >= late && B.rows[1].arrive > A.rows[1].arrive);
  const C = await plan(day([S[0], { ...S[1], off: 1 }, S[2]])); assert.equal(C.rows.length, 2); assert.equal(C.rows[1].i, 2); assert.deepEqual(C.rows[1].leg.from, G);
});
test('"muộn nhất phải rời" đúng thật: rời đúng giờ ấy thì mọi chỗ sau vẫn kịp và còn tàu về', async () => {
  const R = rng(20261229), pick = () => { const s = big[Math.floor(R() * big.length)]; return { id: core.stopId(s), ja: core.net.meta.ja[s] }; }; let n = 0, tight = 0;
  for (let k = 0; k < 14; k++) {
    const S = [0, 1, 2].map(j => ({ p: pick(), stay: 20 + 10 * Math.floor(R() * 5), ...(R() < .6 ? { open: [at(9), at(16 + Math.floor(R() * 7))] } : {}), ...(j === 2 && R() < .4 ? { at: at(18) } : {}) })), d = day(S), P = await plan(d); if (bad(P)) continue; const Z = await latest(P, ask);
    for (const [i, z] of Z) { if (z < P.rows[i].leave) continue; const go = v => plan(day(S.map((s, j) => (j < i ? { ...s, done: P.rows[j].leave } : j === i ? { ...s, done: v } : s)))), B = await go(z); n++; assert.ok(!bad(B), `${S.map(s => s.p.ja)} rời chỗ ${i + 1} lúc ${hm(z)}: ${JSON.stringify(B.rows.map(r => r.warn))}`); if (bad(await go(z + 12))) tight++; }
  }
  assert.ok(n >= 20 && tight >= n * .6, `${n} lần thử, ${tight} lần trễ thêm 12 phút là hỏng`);
});
test('hai chỗ cùng một ga nhưng khác hãng, khởi hành lúc khuya: giờ vẫn đúng, không ra số lạ', async () => {
  const A = st('JR-East.Yamanote.Ikebukuro', '池袋'), B = st('TokyoMetro.Marunouchi.Ikebukuro', '池袋'), P = await plan(day([{ p: A }, { p: B }, { p: G }])); chain(P); const L = P.rows[1].leg; assert.equal(L.R, null); assert.equal(L.arrive, P.rows[0].leave); assert.ok(Number.isFinite(P.end.arrive)); for (const z of (await latest(P, ask)).values()) assert.ok(Number.isFinite(z));
  const Q = T(day([{ p: B }], { start: { p: W, min: 90 } })); assert.equal(Q.days[0].start.min, 1530, '1:30 là khuya'); const E = await schedule(Q, Q.days[0], ask); assert.deepEqual(E.rows[0].warn, ['noway']); assert.ok(E.rows[0].begin >= 1530);
});
test('đang ở đâu trong ngày: theo đồng hồ, và theo chỗ đã bấm "Rời bây giờ"', () => {
  const r = (arrive, leave, done) => ({ arrive, begin: arrive, leave, ...(done ? { done: 1 } : {}) }), P = { rows: [r(600, 660), r(690, 750), r(780, 840)] }; const at = m => { const x = spot(P, m); return [x.at, x.on]; };
  assert.deepEqual([590, 600, 659, 660, 689, 690, 760, 839, 840].map(at), [[0, 2], [0, 1], [0, 1], [1, 2], [1, 2], [1, 1], [2, 2], [2, 1], [3, 2]]); P.rows[0].done = 1; assert.deepEqual(at(600), [1, 2], 'đi sớm hơn lịch thì đang trên đường tới chỗ sau'); assert.deepEqual(spot({ rows: [] }, 600), { at: 0, on: 2 });
});

test('step: lúc này phải làm gì (chưa đi, ra ga, trên tàu, đổi tàu, đi bộ nốt, đang ở, đang về, xong ngày)', () => {
  const ride = (dep, arr, a, b) => ({ kind: 'ride', dep, arr, from: { ja: a }, to: { ja: b } }), R = d => ({ segs: [ride(d + 5, d + 15, 'A', 'B'), { kind: 'walk', how: 'near' }, ride(d + 20, d + 35, 'B', 'C')] });
  const r = { arrive: 648, begin: 650, leave: 700, leg: { R: R(605), depart: 605, arrive: 648 } }, q = { arrive: 710, begin: 710, leave: 740, leg: { R: null, walk: { m: 500, min: 8 }, depart: 702, arrive: 710 } }, P = { rows: [r, q], end: { leg: { R: R(745), depart: 745, arrive: 790 }, arrive: 790 } };
  const at = m => { const x = step(P, m); return [x.k, x.s ? `${x.s.from.ja}→${x.s.to.ja}${x.last ? ' xuống' : ''}` : '', x.r === r ? 1 : x.r === q ? 2 : 0].filter(Boolean).join(' '); };
  assert.deepEqual([600, 605, 606, 610, 619, 620, 624, 625, 639, 640, 648, 699].map(at), ['go 1', 'go 1', 'board A→B 1', 'ride A→B 1', 'ride A→B 1', 'board B→C xuống 1', 'board B→C xuống 1', 'ride B→C xuống 1', 'ride B→C xuống 1', 'walk 1', 'at 1', 'at 1']);
  assert.deepEqual([700, 703, 710, 739, 740, 746, 751, 781, 789, 790, 791].map(at), ['go 2', 'walk 2', 'at 2', 'at 2', 'go', 'board A→B', 'ride A→B', 'walk', 'walk', 'over', 'over']); assert.equal(step(P, 650).next, q); assert.equal(step(P, 720).next, undefined);
  assert.equal(step({ rows: [] }, 600).k, 'over'); assert.equal(step({ rows: [{ ...r, leg: null }] }, 600).k, 'go', 'không có đường thì vẫn nói chỗ kế tiếp'); assert.equal(step({ rows: [r] }, 800).k, 'over', 'ngày không có chặng về');
});
test('lịch ghi điểm nhấn của ngày; chỗ có nhiều cách chọn mà thiếu nơi thì lấy theo cách đang chọn', () => {
  const o = [{ p: G, s: 'A' }, { p: U, s: 'B' }], t = cleanTrip({ id: 'x', days: [{ date: SAT, hi: 'x'.repeat(300), start: { p: W }, stops: [{ t: 'Ăn', opts: o, pick: 1 }, { t: 'Uống', opts: o }] }] }); assert.equal(t.days[0].hi.length, 160); assert.equal(t.days[0].wx, undefined);
  const wx = x => cleanTrip({ id: 'x', days: [{ date: SAT, start: { p: W }, stops: [], ...x }] }).days[0]; assert.deepEqual([wx({ wx: 'Nắng', wxu: 'https://example.com/a' }).wx, wx({ wx: 'Nắng', wxu: 'https://example.com/a' }).wxu], ['Nắng', 'https://example.com/a']); assert.equal(wx({ wx: 'Nắng', wxu: 'javascript:alert(1)' }).wxu, undefined, 'chỉ nhận trang https'); assert.equal(wx({ wx: 7, wxu: 'https://example.com/a' }).wxu, undefined); assert.deepEqual(t.days[0].stops.map(s => [s.s, s.p.ja, s.pick]), [['B', '上野', 1], ['A', '銀座', 0]]);
});
test('không chọn đi bộ dài khi có tàu; đi bộ gần mà không muộn hơn thì đi bộ', async () => {
  const A = { name: 'A', lat: 35.6712, lon: 139.7648 }, B = { name: 'B', lat: 35.6741, lon: 139.7672 }; for (const [a, b] of [[A, B], [U, K]]) { const p = await ask({ from: a, to: b, mode: 'depart', date: WED, min: at(12) }), L = pickLeg(p); if (a === A) assert.ok(L.walk && L.walk.m < 600); else assert.ok(L.R); }
});
test('lịch hỏng trong bộ nhớ hay trong tệp: bỏ phần hỏng, không làm sập app', () => {
  for (const x of [null, 5, 'a', {}, { days: [] }, { days: [{ date: '2026-13-40', start: { p: W }, stops: [] }] }, { days: [{ date: SAT, start: { p: 'home' }, stops: [] }] }]) assert.equal(cleanTrip(x), null);
  const t = cleanTrip({ days: [{ date: SAT, start: { p: W, min: 'x' }, stops: [null, { p: {} }, { p: G, t: 'a', stay: 1e9, k: 'lạ', open: [900, 100], at: -3, sure: 9, list: [1, 'b'] }], end: { p: 'home' } }], src: [['a', 'javascript:alert(1)'], ['b', 'https://example.jp/']] });
  assert.deepEqual(t.days[0].stops, [{ p: G, t: 'a', stay: 600, k: 'choi', list: ['b'] }]); assert.equal(t.days[0].start.min, 600); assert.equal(t.days[0].end, null); assert.deepEqual(t.src, [['b', 'https://example.jp/']]);
  assert.equal(dayNow({ days: [{ date: WED }, { date: SAT }] }, '2026-12-24'), 1); assert.equal(dayNow({ days: [{ date: WED }, { date: SAT }] }, '2027-01-24'), 1);
});
test('lịch khoá: đúng mã mới mở được, tệp công khai chỉ có chữ đã mã hoá', async () => {
  const t = T(day([{ p: G }])), salt = new Uint8Array(16).fill(7), iv = new Uint8Array(12).fill(9), b = x => Buffer.from(x).toString('base64'), code = '0000111122223333', file = { plans: [{ salt: b(salt), it: 1000, iv: b(iv), data: b(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(code, salt, 1000, 'encrypt'), gzipSync(JSON.stringify(t)))) }] };
  assert.deepEqual((await unlock(file, '0000 1111 2222 3333')).days, t.days); assert.equal(digits('００００-1111'), '00001111'); assert.equal(await unlock(file, '0000111122223334'), null); assert.equal(await unlock({}, code), null);
  const F = JSON.parse(readFileSync(new URL('../data/lich.json', import.meta.url), 'utf8')); assert.deepEqual(Object.keys(F), ['v', 'plans']);
  for (const p of F.plans) { assert.deepEqual(Object.keys(p), ['salt', 'it', 'iv', 'data']); assert.ok(p.it >= 1e6); const d = Buffer.from(p.data, 'base64'); assert.notEqual(d.readUInt16BE(0), 0x1f8b); assert.ok(new Set(d).size > 200, 'trông phải như byte ngẫu nhiên'); }
});
test('bản lịch mới: giữ chỗ đã đi, đã bỏ qua, đã thêm vào', () => {
  const old = T(day([{ p: G, t: 'a', done: 700 }, { p: U, t: 'b', off: 1 }, { p: K, t: 'c' }])), N = mergeDone(old, { ...T(day([{ p: G, t: 'a', stay: 90 }, { p: U, t: 'b' }, { p: K, t: 'c', off: 1 }, { p: PK, t: 'd', off: 1 }])), id: 'y', rev: 2 }); assert.equal(N.id, 'x'); assert.equal(N.rev, 2);
  assert.deepEqual(N.days[0].stops.map(s => [s.t, s.done ?? null, s.off ?? 0]), [['a', 700, 0], ['b', null, 1], ['c', null, 0], ['d', null, 1]]); assert.equal(N.days[0].stops[0].stay, 90);
});
test('bản lịch mới: chỗ nay để dự phòng thì theo bản mới nếu người dùng chưa đụng tới; chỗ và ngày người dùng tự thêm vẫn còn', () => {
  const mk = (l, r) => ({ ...T(day(l)), rev: r }), S = (p, t, o = {}) => ({ p, t, s: 'ghi chú', ...o }), names = N => N.days[0].stops.map(s => [s.t, s.off ?? 0]);
  const a = [S(G, 'đền'), S(U, 'quán'), S(K, 'dự phòng', { off: 1 })], b = [S(G, 'đền', { off: 1, flip: [2] }), S(U, 'quán'), S(K, 'dự phòng', { off: 1 })];
  assert.deepEqual(names(mergeDone(mk(a, 1), mk(b, 2))), [['đền', 1], ['quán', 0], ['dự phòng', 1]], 'chưa đụng tới: theo bản mới'); assert.equal(mergeDone(mk(a, 1), mk(b, 2)).days[0].stops.some(s => s.flip), false);
  const back = [S(G, 'đền', { off: 1 }), S(U, 'quán'), S(K, 'dự phòng')], now = [S(G, 'đền', { flip: [2] }), S(U, 'quán'), S(K, 'dự phòng', { off: 1 })]; assert.deepEqual(names(mergeDone(mk(back, 1), mk(now, 2))), [['đền', 0], ['quán', 0], ['dự phòng', 0]], 'bản mới bật lên thì bật; chỗ người dùng tự bật lại vẫn bật');
  assert.deepEqual(names(mergeDone(mk([S(G, 'đền', { done: 700 }), S(U, 'quán', { off: 1 })], 1), mk(b, 2))), [['đền', 0], ['quán', 1], ['dự phòng', 1]], 'đã đi rồi thì vẫn hiện là đã đi');
  const mine = mk([S(G, 'đền'), { p: PK, t: 'tiệm mình thêm', stay: 60, k: 'choi', at: 900 }, S(U, 'quán'), S(PK, 'chỗ bản cũ')], 1), other = { ...day([{ p: G, t: 'đi thêm' }]), date: '2027-02-01' }; mine.days.push(T(other).days[0]);
  const N = mergeDone(mine, mk(b, 2)); assert.deepEqual(names(N), [['đền', 1], ['tiệm mình thêm', 0], ['quán', 0], ['dự phòng', 1]]); assert.equal(N.days[0].stops[1].at, 900); assert.deepEqual(N.days.map(d => d.date).slice(-1), ['2027-02-01']); assert.deepEqual(cleanTrip(JSON.parse(JSON.stringify(N))).days, N.days);
});
test('bản lịch mới: máy bỏ qua vài bản hay cập nhật từng bản đều ra đúng, không đảo nhầm chỗ người dùng tự thêm', () => {
  const S = (t, o) => ({ p: G, t, s: 'ghi chú', ...o }), at = (r, off, flip, nowOff, now = 6) => { const N = mergeDone({ ...T(day([S('a', off ? { off: 1 } : {})])), rev: r }, cleanTrip({ ...T(day([S('a')])), rev: now, days: [{ ...day([{ ...S('a'), flip, ...(nowOff ? { off: 1 } : {}) }]) }] })); return N.days[0].stops[0].off ? 'ngoài' : 'đi'; };
  assert.equal(at(5, false, [3], true), 'đi', 'bản 3 đã đưa ra ngoài, ở bản 5 người dùng tự thêm vào: vẫn đi'); assert.equal(at(5, true, [3], true), 'ngoài'); assert.equal(at(2, false, [3], true), 'ngoài', 'máy ở bản 2 chưa đụng tới: theo bản mới'); assert.equal(at(2, true, [3], true), 'ngoài');
  assert.equal(at(2, false, [3, 6], false), 'đi', 'đổi ra rồi đổi vào lại: như chưa đổi'); assert.equal(at(5, true, [3, 6], false), 'đi', 'máy ở bản 5 chưa đụng tới: theo bản mới'); assert.equal(at(5, false, [3, 6], true, 6), 'ngoài'); assert.deepEqual(cleanTrip({ ...T(day([])), days: [day([{ ...S('a'), flip: [3, 'x', null, 6] }, { ...S('b'), flip: 1 }])] }).days[0].stops.map(s => s.flip ?? null), [[3, 6], null]);
});
const OPTS = [{ p: G, s: 'Quán A', dish: 'lẩu', open: [at(17), at(23)], tel: '03-1111-1111', book: 'can', how: 'Gọi trước', url: 'https://example.com/a' }, { p: U, s: 'Quán B', dish: 'sushi', book: 'khong' }, { p: K, s: 'Quán C', sure: 0, how: 'Hỏi giờ Tết' }], MEAL = { t: 'Ăn tối', k: 'an', at: at(18), stay: 60, opts: OPTS };
test('chọn quán khác cho một bữa: đổi hết những gì thuộc về quán, giờ hẹn giữ nguyên, tàu tính lại', async () => {
  const t = cleanTrip({ id: 'x', name: '', days: [day([]), day([])].map(d => ({ ...d, stops: [MEAL] })) }), s = t.days[0].stops[0]; assert.equal(s.pick, 0); assert.equal(s.s, 'Quán A'); assert.deepEqual(s.p.ja, '銀座'); assert.equal(s.opts.length, 3);
  const b = choose(s, 1); assert.deepEqual([b.t, b.at, b.stay, b.s, b.dish, b.book, b.p.ja, b.pick], ['Ăn tối', at(18), 60, 'Quán B', 'sushi', 'khong', '上野', 1]); for (const k of ['open', 'tel', 'how', 'url']) assert.equal(b[k], undefined, k + ' là của quán cũ'); assert.equal(s.s, 'Quán A', 'không sửa vào bản cũ'); assert.deepEqual(choose(b, 0), { ...s, pick: 0 }); assert.equal(choose(s, 9), s);
  const w = cleanTrip({ id: 'x', days: [{ ...day([]), stops: [{ t: 'Tối', k: 'choi', stay: 25, opts: [{ p: G, s: 'Vườn', stay: 25 }, { p: U, s: 'Hát', stay: 90 }, { p: K, s: 'Dạo' }] }] }] }).days[0].stops[0]; assert.deepEqual([w.stay, choose(w, 1).stay, choose(choose(w, 1), 0).stay, choose(choose(w, 1), 2).stay, w.opts[2].stay], [25, 90, 25, 90, undefined], 'chỗ nào có thời gian riêng thì theo chỗ đó');
  const A = await schedule(t, t.days[0], ask), B = await schedule(t, { ...t.days[0], stops: [b] }, ask); chain(A); chain(B); assert.equal(A.rows[0].begin, at(18)); assert.equal(B.rows[0].begin, at(18)); assert.notDeepEqual(A.rows[0].leg.to, B.rows[0].leg.to);
  const z = cleanTrip({ id: 'x', name: '', days: [{ ...day([]), stops: [{ ...MEAL, opts: [{ p: null, s: 'hỏng' }, 7, { ...OPTS[0], url: 'javascript:alert(1)', book: 'x' }] }, { t: 'không chỗ' }] }] }).days[0].stops; assert.equal(z.length, 1); assert.equal(z[0].s, 'Quán A'); assert.equal(z[0].url, undefined); assert.equal(z[0].book, undefined); assert.equal(z[0].opts, undefined, 'còn một quán thì không phải chọn');
});
test('chỗ do app tự thêm có dấu riêng: theo quán đang chọn, đếm đúng, bản lịch mới không coi là chỗ người dùng tự thêm', () => {
  const t = cleanTrip({ id: 'x', name: '', days: [{ ...day([]), stops: [{ ...MEAL, opts: [{ ...OPTS[0], add: true }, OPTS[1], { ...OPTS[2], add: 1 }] }, { p: G, t: 'Tiệm', s: 'của khách' }, { p: U, t: 'Đền', add: 1, off: 1 }, { p: K, t: 'Lấy số', k: 'nghi', add: 1 }] }, { ...day([{ p: G, t: 'a' }]), date: WED }] }), d = t.days.find(x => x.stops.length > 1), n = () => mix(t, d);
  assert.deepEqual(d.stops.map(s => s.add ?? 0), [1, 0, 1, 1]); assert.deepEqual(n(), { own: 1, add: 1 }, 'chỗ để ngoài và việc lặt vặt không tính'); d.stops[0] = choose(d.stops[0], 1); assert.equal(d.stops[0].add, undefined, 'quán của khách thì hết dấu'); assert.deepEqual(n(), { own: 2, add: 0 }); d.stops[0] = choose(d.stops[0], 2); assert.equal(d.stops[0].add, 1); delete d.stops[2].off; assert.deepEqual(n(), { own: 1, add: 2 });
  assert.deepEqual(mix(t, t.days.find(x => x !== d)), { own: 1, add: 0 }, 'ngày khác trong cùng lịch: vẫn đếm'); const m = T(day([{ p: G, t: 'a' }])); assert.equal(mix(m, m.days[0]), null, 'lịch tự tạo thì không nhắc'); assert.deepEqual(cleanTrip(JSON.parse(JSON.stringify(t))).days, t.days, 'cất rồi mở lại y nguyên');
  const old = T(day([{ p: G, t: 'đền', add: 1 }, { p: U, t: 'quán', s: 'x' }, { p: K, t: 'mình tự thêm' }])), N = mergeDone(old, { ...T(day([{ p: U, t: 'quán', s: 'x' }])), rev: 2 }); assert.deepEqual(N.days[0].stops.map(s => s.t), ['quán', 'mình tự thêm'], 'bản mới bỏ chỗ app thêm thì máy cũng bỏ');
});
test('việc cần làm trước: lấy từ quán đang chọn, bỏ chỗ đã qua, đã bỏ, đã đặt; bản lịch mới vẫn nhớ quán đã chọn', () => {
  const mk = () => cleanTrip({ id: 'x', name: '', days: [{ ...day([]), date: WED, stops: [MEAL] }, { ...day([]), date: SAT, stops: [MEAL, { p: G, t: 'Tiệm', sure: 0, how: 'Hỏi giờ' }, { p: U, t: 'Chỗ khác', sure: 0 }] }] }), t = mk(), L = d => todo(t, d).map(x => [x.date, shop(x.s), x.ok]);
  const all = [WED, SAT].sort(); assert.deepEqual(L(SAT < WED ? SAT : WED).map(x => x[1]).sort(), ['Quán A', 'Quán A', 'Tiệm']); assert.deepEqual(L(all[1]).every(x => x[0] === all[1]), true);
  const s = t.days[1].stops; s[0] = choose(s[0], 1); assert.deepEqual(L(SAT).map(x => x[1]), ['Tiệm'], 'quán không nhận đặt thì không có việc'); s[0] = choose(s[0], 2); assert.deepEqual(L(SAT).map(x => x[1]), ['Quán C', 'Tiệm']); s[0].ok = shop(s[0]); assert.deepEqual(L(SAT).map(x => x[2]), [true, false]); s[0] = choose(s[0], 0); assert.equal(L(SAT)[0][2], false, 'đổi quán thì dấu đã đặt của quán cũ không tính'); s[0] = choose(s[0], 2); s[1].off = 1;
  assert.deepEqual(cleanTrip(JSON.parse(JSON.stringify(t))).days, t.days, 'cất rồi mở lại y nguyên');
  const N = mk(); N.days[1].stops[0].opts.reverse(); N.days[1].stops[0] = choose(N.days[1].stops[0], 2); const m = mergeDone(t, N).days[1].stops; assert.deepEqual([m[0].s, m[0].pick, m[0].ok, m[1].off], ['Quán C', 0, 'Quán C', 1]);
});
test('đi đường cân bằng mà trễ hẹn hay lỡ giờ đóng cửa thì đổi sang đường nhanh nhất; không có chỗ nào hỏng thì giữ đường cân bằng', async () => {
  const R = rng(20270103), pick = () => { const s = big[Math.floor(R() * big.length)]; return { id: core.stopId(s), ja: core.net.meta.ja[s] }; }; let n = 0;
  for (let k = 0; k < 40 && n < 4; k++) {
    const a = pick(), b = pick(); if (a.id === b.id) continue; const p = await ask({ from: W, to: a, mode: 'depart', date: SAT, min: at(10) }), g = p.ok && p.routes[p.pick.balanced.route], f = p.ok && p.routes[p.pick.fastest.route]; if (!g || g.arrive - f.arrive < 8 || (await plan(day([{ p: a }]))).rows[0].leg.walk) continue; n++;
    const easy = await plan(day([{ p: a }, { p: b }])), rush = await plan(day([{ p: a, at: f.arrive }, { p: b }])); assert.equal(easy.rows[0].arrive, g.arrive); assert.equal(rush.rows[0].arrive, f.arrive, a.ja); assert.deepEqual(rush.rows[0].warn, []);
    const shut = await plan(day([{ p: a, open: [at(8), g.arrive] }])); assert.ok(shut.rows[0].arrive < g.arrive && !shut.rows[0].warn.includes('shut'), a.ja); }
  assert.ok(n >= 3);
});
test('chỗ trước đóng cửa thì đi trước giờ đóng; ngày không có chặng về vẫn nhắc chuyến cuối', async () => {
  const P = await plan(day([{ p: G, stay: 30, open: [at(10), at(12, 7)] }, { p: U, at: at(15) }])); chain(P); assert.ok(P.rows[0].leave <= at(12, 7) && P.rows[0].leave > at(11, 45), hm(P.rows[0].leave));
  const d = day([{ p: G, stay: 30 }, { p: K, stay: 60 }], { end: null }), Q = await plan(d), z = (await latest(Q, ask)).get(0); assert.ok(z > at(22) && z < at(25), hm(z)); const go = v => plan({ ...d, stops: [{ ...d.stops[0], done: v }, d.stops[1]] }); assert.ok((await go(z)).rows[1].leg); assert.equal((await go(z + 1)).rows[1].leg, null, 'trễ thêm một phút là hết tàu');
});
// ---------- chỗ phải đi bằng được
const MS = (t, o) => ({ p: G, t, stay: 10, k: 'mua', sure: 0, ...o }), MD = (date, stops) => ({ date, name: '', start: { p: W, min: 600 }, stops, end: { p: W } });
const mustTrip = () => cleanTrip({ id: 'x', name: 'Thử', rev: 1, musts: [{ k: 'a', t: 'Tiệm A' }, { k: 'b', t: 'Tiệm B' }, { k: 'z', t: 'Tiệm Z', why: 'nghỉ luôn' }], days: [MD('2026-12-31', [MS('A', { must: 'a' }), MS('B', { must: 'b' })]), MD('2027-01-01', [MS('A ở nơi khác', { must: 'a', off: 1 })]), MD('2027-01-05', [MS('A', { must: 'a', off: 1 }), MS('B', { must: 'b', off: 1 })])] });
const see = (T, from) => musts(T, from).map(x => [x.k, x.done ? 'xong' : x.at ? x.at.date.slice(5) : '-', x.back.map(b => b.date.slice(5)).join(' ')].join('|'));
test('chỗ phải đi: hôm nay lỡ thì lần dự phòng kế tiếp tự vào lịch, thêm lại thì lần sau tự cất đi', () => {
  const T = mustTrip(), D = '2026-12-31'; assert.deepEqual(see(T, D), ['a|12-31|01-01 01-05', 'b|12-31|01-05', 'z|-|']); assert.equal(musts(T, D)[2].why, 'nghỉ luôn');
  const n = skip(T, 0, 0, D); assert.equal(n.date, '2027-01-01'); assert.deepEqual(see(T, D), ['a|01-01|01-05', 'b|12-31|01-05', 'z|-|']); assert.ok(!T.days[1].stops[0].off && T.days[2].stops[0].off);
  assert.equal(skip(T, 1, 0, '2027-01-01').date, '2027-01-05'); assert.equal(see(T, '2027-01-01')[0], 'a|01-05|'); assert.equal(skip(T, 2, 0, '2027-01-05'), null, 'hết ngày dự phòng thì thôi'); assert.equal(see(T, '2027-01-05')[0], 'a|-|01-05');
  const U = mustTrip(); skip(U, 0, 0, D); bring(U, 0, 0); assert.deepEqual(see(U, D)[0], 'a|12-31|01-01 01-05', 'bấm nhầm Bỏ qua rồi thêm lại'); assert.equal(U.days.flatMap(d => d.stops).filter(s => s.must === 'a' && !s.off).length, 1, 'chỉ một lần nằm trong lịch');
  const V = mustTrip(); assert.equal(skip(V, 0, 0, '2027-01-02').date, '2027-01-05', 'ngày dự phòng đã qua thì không dùng'); const X = mustTrip(); bring(X, 1, 0); assert.equal(skip(X, 1, 0, D), null, 'lần chính vẫn còn trong lịch thì không gọi thêm lần nào');
});
test('chỗ phải đi: tới nơi mà tiệm nghỉ thì không tính là đã đi, ngày dự phòng vào lịch, chặng sau tính từ chính chỗ đó', async () => {
  const D = '2026-12-31', T = cleanTrip({ id: 'x', name: '', musts: [{ k: 'a', t: 'Tiệm A' }], days: [MD(D, [{ ...MS('A', { must: 'a' }), p: U }, { ...MS('C'), p: K }]), MD('2027-01-05', [MS('A', { must: 'a', off: 1 })])] });
  const n = shut(T, 0, 0, 665, D); assert.equal(n.date, '2027-01-05'); assert.deepEqual(see(T, D), ['a|01-05|']); assert.ok(!T.days[1].stops[0].off); const P = await schedule(T, T.days[0], ask), Q = P.rows[1].leg; assert.ok(P.rows[0].done); assert.equal(P.rows[1].i, 1); assert.deepEqual([Q.from.ja || Q.from.name, Q.min], [U.ja || U.name, 665], 'đi tiếp từ chỗ đang đứng, lúc bấm'); assert.ok(Q.depart >= 665);
  assert.deepEqual(cleanTrip(JSON.parse(JSON.stringify(T))), T); const M = mergeDone(T, cleanTrip({ ...JSON.parse(JSON.stringify(T)), rev: 9, days: [MD(D, [{ ...MS('A', { must: 'a' }), p: U }, { ...MS('C'), p: K }]), MD('2027-01-05', [MS('A', { must: 'a', off: 1 })])] })); assert.deepEqual(see(M, D), ['a|01-05|'], 'cập nhật lịch vẫn nhớ là tiệm nghỉ'); assert.equal(M.days[0].stops[0].miss, 1);
  delete T.days[0].stops[0].done; bring(T, 0, 0); assert.deepEqual(see(T, D), ['a|12-31|01-05'], 'bỏ dấu thì về như cũ'); assert.ok(!('miss' in T.days[0].stops[0])); const X = cleanTrip({ id: 'x', name: '', days: [MD(D, [MS('A', { miss: 1 })])] }); assert.ok(!('miss' in X.days[0].stops[0]), 'chưa tới thì không có chuyện tiệm nghỉ');
  const Z = cleanTrip({ id: 'x', name: '', musts: [{ k: 'a', t: 'Tiệm A' }], days: [MD(D, [MS('A', { must: 'a' })])] }); assert.equal(shut(Z, 0, 0, 700, D), null); assert.deepEqual(see(Z, D), ['a|-|'], 'hết ngày dự phòng');
});
test('chỗ phải đi: bấm rời chỗ đó hay tự đánh dấu đều là đã đi; đã đi rồi thì không kéo lần dự phòng nào vào nữa', () => {
  const D = '2026-12-31', T = mustTrip(); T.days[0].stops[0].done = 700; assert.equal(see(T, D)[0], 'a|xong|');
  const U = mustTrip(); skip(U, 0, 1, D); assert.equal(see(U, D)[1], 'b|01-05|'); got(U, 'b', D); assert.equal(see(U, D)[1], 'b|xong|'); assert.ok(U.days[2].stops[1].off, 'đã ghé rồi thì ngày 5 khỏi đi nữa'); got(U, 'b', D); assert.equal(see(U, D)[1], 'b|01-05|', 'bỏ dấu thì phải có một lần nằm trong lịch');
  const V = mustTrip(); got(V, 'a', D); assert.ok(!V.days[0].stops[0].off, 'chỗ của hôm nay vẫn nằm yên trong lịch hôm nay'); assert.equal(skip(V, 0, 0, D), null); assert.ok(V.days[1].stops[0].off);
  assert.equal(see(mustTrip(), '2027-01-03')[0], 'a|12-31|01-05', 'ngày đã qua mà chưa đánh dấu: vẫn nói ngày đó, còn ngày 5 để bù');
});
test('chỗ phải đi: dữ liệu lạ bị lọc, cập nhật lịch vẫn giữ dấu đã đi, chỗ mới thành bắt buộc thì vào lịch dù trước đó đã bỏ qua', () => {
  const T = mustTrip(); assert.deepEqual(T.musts.map(m => m.k), ['a', 'b', 'z']); assert.equal(T.days[0].stops[0].must, 'a'); assert.deepEqual(cleanTrip(JSON.parse(JSON.stringify(T))), T);
  const X = cleanTrip({ id: 'x', name: '', musts: [null, { k: 'a' }, { t: 'x' }, { k: 5, t: 'x' }, { k: 'c', t: 'C', why: 7, got: 'có', la: 1 }], days: [MD('2026-12-31', [MS('A', { must: 7 }), MS('B', { must: { a: 1 } })])] }); assert.deepEqual(X.musts, [{ k: 'c', t: 'C', got: 1 }]); assert.ok(X.days[0].stops.every(s => !('must' in s))); assert.ok(!('musts' in cleanTrip({ id: 'x', name: '', days: [MD('2026-12-31', [])] })));
  const old = mustTrip(); got(old, 'b', '2026-12-31'); skip(old, 0, 0, '2026-12-31'); const M = mergeDone(old, { ...mustTrip(), rev: 2 }); assert.deepEqual(see(M, '2026-12-31'), ['a|01-01|01-05', 'b|xong|', 'z|-|']); assert.equal(M.rev, 2);
  const plain = cleanTrip({ id: 'x', name: '', rev: 1, days: [MD('2026-12-31', [MS('A', { off: 1 }), MS('B')])] }); assert.deepEqual(see(mergeDone(plain, mustTrip()), '2026-12-31'), ['a|12-31|01-01 01-05', 'b|12-31|01-05', 'z|-|']); assert.deepEqual(musts(plain, '2026-12-31'), []);
});
