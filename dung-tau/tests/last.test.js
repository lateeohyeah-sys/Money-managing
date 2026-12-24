// Giờ muộn nhất còn đi được, chuyến đầu, chuyến cuối, sau nửa đêm.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { core, tt, planner, WED, Y, at, hm, go, cat, questions } from './kit.mjs';

test('giờ muộn nhất: đi đúng giờ đó vẫn kịp cả chuỗi tàu, trễ thêm một phút là không', () => {
  for (const q of questions(40, 21)) {
    const x = { from: { sta: q.a }, to: { sta: q.b }, date: q.date, t: q.t, rev: false }, r = planner.plan(x); if (!r.ok) continue;
    for (const k of ['cheapest', 'fastest', 'balanced']) {
      const j = r[k].j, L = j.last; if (!L) continue; const A = j.access.min, foot = r.ctx.foot; assert.ok(L.leave + A <= L.rides[0].dep); L.rides.forEach((x, i) => { assert.ok(x.arr > x.dep); if (i) assert.ok(L.rides[i - 1].arr + L.links[i - 1].min <= x.dep, 'hụt chuyến nối'); });
      assert.ok(L.leave >= j.depart - 0, `${hm(L.leave)} < ${hm(j.depart)}`); assert.ok(L.advise <= L.leave); assert.ok(r.lastAny.leave >= L.leave, 'mọi cách đi: không thể sớm hơn cách này');
      let t = L.leave + 1 + A, late = false; j.pairs.forEach(([a, b]) => { if (late) return; const z = planner.next(tt.day(r.ctx.sd.bit, false, planner.isPaid), a, b, t); if (!z || z.arr > 1620) { late = true; return; } t = v => z.arr + (planner.link(foot, planner.stand(z), v)?.min ?? 1e6); }); assert.ok(late, `còn đi được sau ${hm(L.leave)}`);
    }
  }
});

test('地下鉄成増 → 飯田橋: chuyến đầu 5:03, chuyến cuối 23:43 (bảng giờ ngày thường)', () => { const d = core.direct(Y + 'ChikatetsuNarimasu', Y + 'Iidabashi', WED, at(10)); assert.equal(hm(d.first.dep), '5:03'); assert.equal(hm(d.last.dep), '23:43'); assert.equal(d.list.length, 4); });

test('kiểu tìm: chuyến đầu, chuyến cuối, đến trước', () => {
  const f = go(Y + 'ChikatetsuNarimasu', '横浜', { mode: 'first', min: 0 }), l = go(Y + 'ChikatetsuNarimasu', '横浜', { mode: 'last', min: 0 }), a = go(Y + 'ChikatetsuNarimasu', '横浜', { mode: 'arrive', min: at(9) });
  assert.ok(cat(f, 'fastest').depart < at(5, 30)); assert.ok(cat(l, 'fastest').depart > at(22, 30)); assert.ok(cat(a, 'fastest').arrive <= at(9)); assert.equal(cat(l, 'fastest').depart, l.lastAny.leave);
});

test('sau nửa đêm: 0:10 vẫn thuộc ngày khai thác hôm trước; ga không còn tàu thì báo hết tàu', () => {
  const r = go('JR-East.Yamanote.Shinjuku', 'JR-East.Yamanote.Ikebukuro', { date: '2026-12-24', min: 10 }); assert.ok(r.ok); assert.equal(r.date, WED); assert.ok(cat(r, 'fastest').depart >= 1450);
  const n = go('新宿', 'JR-East.Chuo.Kofu', { date: '2026-12-24', min: 30 }); assert.equal(n.ok, false); assert.equal(n.reason, 'no-service');
});
