// Phần của màn hình không cần trình duyệt: dữ liệu lưu trên máy bị hỏng, địa chỉ trang lạ, thẻ vé tháng, lên tàu trễ hơn dự định.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { core, WED, PASS, Y, at } from './kit.mjs';

const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const store = await import('../js/store.js'), { dec, enc, over } = await import('../js/state.js'), A = { id: Y + 'ChikatetsuNarimasu', ja: '地下鉄成増' }, B = { id: Y + 'Iidabashi', ja: '飯田橋' };
const fresh = v => { mem.set('dung-tau.v1', v); const s = store.S; Object.assign(s, JSON.parse(BASE)); store.loadStore(); return s; }, BASE = JSON.stringify(store.S);

test('dữ liệu lưu trên máy bị hỏng: bỏ phần hỏng, giữ phần còn dùng được', () => {
  for (const v of ['{{{', '5', '[]', 'null', '"x"']) assert.equal(JSON.stringify(fresh(v)), BASE, v);
  const s = fresh(JSON.stringify({ lang: 'xx', theme: 'z', speedKmh: 0, buffer: 999, vot: 'a', yMaxMin: 1e9, prefY: true, pass: { on: true, segs: [null, { a: 1 }, { a: A.id, b: B.id }] }, fav: [null, {}, 1, A, { name: 'nhà', lat: 35.7, lon: 139.6 }], hist: [null, {}, { from: A, to: B }], saved: { a: 1 }, places: [{ name: 'x', lat: null }] }));
  assert.deepEqual([s.lang, s.theme, s.speedKmh, s.buffer, s.vot, s.yMaxMin, s.prefY], ['vi', 'auto', 4.5, 1, 25, 15, true]); assert.deepEqual(s.pass.segs, [{ a: A.id, b: B.id }]); assert.equal(s.fav.length, 2); assert.equal(s.hist.length, 1); assert.deepEqual([s.saved, s.places], [[], []]);
  assert.deepEqual(fresh(JSON.stringify({ pass: { on: true, segs: [null] } })).pass.segs, JSON.parse(BASE).pass.segs);
});

test('địa chỉ trang: ngày giờ không có thật thì coi như "đi ngay", không tính bừa', () => {
  const u = x => dec(JSON.stringify({ f: A, t: B, ...x })); for (const d of ['2026-02-31', '9999-12-31', '2026-13-01', 'x', null]) assert.equal(u({ m: 'depart', d, n: 600 }).mode, 'now', d);
  for (const n of [-1, 611.5, 99999, '600', null]) assert.equal(u({ m: 'arrive', d: '2026-12-23', n }).mode, 'now', n); assert.deepEqual([u({ m: 'depart', d: '2028-02-29', n: 600 }).date, u({ m: 'last', d: '2026-12-31' }).mode], ['2028-02-29', 'last']);
  for (const s of ['', '{', 'null', '5', '{}', JSON.stringify({ f: A, t: {} })]) assert.equal(dec(s), null, s); const q = { from: A, to: B, mode: 'arrive', date: WED, min: 600 }; assert.deepEqual(dec(decodeURIComponent(enc(q))).min, 600);
  assert.ok(over({ date: '2020-01-01' }, { arrive: 600 })); assert.ok(!over({ date: '2090-01-01' }, { arrive: 600 }));
});

test('thẻ vé tháng ghi tàu đi thẳng thì chế độ ở ga cũng đúng chuyến đi thẳng đó, cả ngày, hai chiều', async () => {
  let n = 0; for (const [a, b] of [[A, B], [B, A]]) for (let m = 300; m < 1445; m += 23) {
    const d = await core.direct(a.id, b.id, WED, m, { count: 1 }), p = core.plan({ from: { id: a.id }, to: { id: b.id }, mode: 'depart', date: WED, min: m, opts: { pass: PASS, prefY: m % 2 > 0, straight: true } }); if (!d.list.length) { assert.equal(p.ok, false); continue; }
    const R = p.routes[p.pick.fastest.route]; assert.equal(R.segs.length, 1); assert.deepEqual([R.segs[0].dep, R.segs[0].arr], [d.list[0].dep, d.list[0].arr], `${a.ja} ${m}`); n++;
  }
  assert.ok(n > 80);
});

test('lỡ chuyến rồi lên chuyến sau: giờ và các ga tính theo chuyến vừa lên', () => {
  const p = core.plan({ from: { id: A.id }, to: { id: B.id }, mode: 'depart', date: WED, min: at(8, 20), opts: { straight: true } }), k = p.pick.fastest.route, s = p.routes[k].segs[0], rows = core.board(p.id, k, 0, { from: at(8, 20), span: 60 }).board.filter(r => r.ok);
  assert.equal(core.took(p.id, k, 0, s.dep - 3), null, 'chưa tới giờ: vẫn chuyến đã chọn'); assert.equal(core.took(p.id, k, 0, s.dep), null);
  const next = rows.find(r => r.dep > s.dep + 1), t = core.took(p.id, k, 0, next.dep); assert.deepEqual([t.dep, t.arr], [next.dep, next.arr]); assert.equal(t.to.ja, '飯田橋'); assert.equal(t.stops.at(-1).arr, next.arr); assert.ok(t.stops.every((x, i, L) => !i || x.arr >= L[i - 1].dep));
  assert.equal(core.took(p.id, k, 0, next.dep - 2), null, 'bấm trễ vài phút khi chưa có chuyến khác: vẫn chuyến đã chọn'); assert.equal(core.took(999, 0, 0, 600), null);
});
