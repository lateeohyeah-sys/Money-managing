// Lịch đi chơi: giờ của cả ngày phải ăn khớp với từng chặng tàu, giờ "muộn nhất phải rời" phải đúng thật, lịch khoá phải kín.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { at, big, core, hm, PASS, rides, SAT, WED } from './kit.mjs';
import { rng } from './csa.mjs';
import { cleanTrip, dayNow, digits, keyOf, latest, mergeDone, pickLeg, schedule, unlock } from '../js/trip.js';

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
