// Tìm đường: so với máy dò độc lập, ba lựa chọn nhất quán. Phép đo lớn (hàng nghìn câu) nằm ở tests/quality.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Checker } from './csa.mjs';
import { core, net, tt, planner, WED, SAT, SUN, PASS, at, hm, id, go, cat, rides, questions } from './kit.mjs';

test('đường nhanh nhất trùng với máy dò độc lập (đi lúc, đến trước, lần cuối)', () => {
  const ck = new Checker(net, tt, planner.isPaid), bit = { [WED]: 1, [SAT]: 2, [SUN]: 4 }; let n = 0;
  for (const q of questions(70, 5)) {
    const x = { from: { sta: q.a }, to: { sta: q.b }, date: q.date, t: q.t, rev: q.rev }, r = planner.plan(x), C = planner.context(x), E = t => ck.earliest(bit[q.date], C.A, C.E, C.foot, t, 1620), name = `${net.meta.ja[q.a]}→${net.meta.ja[q.b]} ${q.date} ${hm(q.t)} ${q.rev}`; n++;
    if (!q.rev) { const b = E(q.t); if (!r.ok) assert.ok(b > 1e5, name); else assert.equal(r.fastest.j.arrive, b, name); }
    else if (r.ok) { const d = r.fastest.j.depart; assert.ok(E(d) <= q.t && E(d + 1) > q.t, name); }
    if (r.lastAny) { const d = r.lastAny.leave; assert.ok(E(d) <= 1620 && E(d + 1) > 1e5, name + ' lần cuối'); }
  }
  assert.equal(n, 70);
});

test('ba lựa chọn nhất quán: giờ nối nhau, tiền cộng đúng, rẻ nhất không đắt hơn, nhanh nhất không chậm hơn', () => {
  for (const q of questions(60, 9)) {
    const r = core.plan({ from: { id: core.stopId(q.a) }, to: { id: core.stopId(q.b) }, date: q.date, min: q.t, mode: q.rev ? 'arrive' : 'depart' }); if (!r.ok) continue; const [c, f, b] = ['cheapest', 'fastest', 'balanced'].map(k => cat(r, k)), name = `${net.meta.ja[q.a]}→${net.meta.ja[q.b]} ${q.date} ${hm(q.t)}`;
    if (!c.data.fareMissing && !f.data.fareMissing) assert.ok(c.yen <= f.yen && c.yen <= b.yen, name); if (q.rev) assert.ok(f.depart >= c.depart && f.depart >= b.depart && f.arrive <= q.t, name); else assert.ok(f.arrive <= c.arrive && f.arrive <= b.arrive && f.depart >= q.t, name);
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
