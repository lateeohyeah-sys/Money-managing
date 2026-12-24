// LÊN TÀU NÀY / ĐỪNG LÊN: nhận đúng tàu, đúng ga cuối, đúng loại tàu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { core, net, tt, trains, planner, Y, PASS, at, hm, go, cat, rides, questions } from './kit.mjs';

test('地下鉄成増 → 飯田橋: tìm chữ 新木場 ở sân 1; tàu 副都心線 và tàu dừng ở 池袋 thì đừng lên', () => {
  const r = go(Y + 'ChikatetsuNarimasu', Y + 'Iidabashi', { opts: { pass: PASS } }), i = r.pick.cheapest.route, R = r.routes[i], b = core.board(r.id, i, 0);
  assert.equal(R.transfers, 0); assert.equal(r.pick.balanced.route, i, 'cùng giá, hơn kém 5 phút thì đi thẳng, khỏi đổi tàu'); assert.equal(R.yen, 0, 'vé tháng phủ cả chặng'); assert.deepEqual(R.segs[0].platform.nums.map(String), ['1']); assert.ok(R.segs[0].platform.status >= 1);
  assert.equal(b.valid[0].dest.ja, '新木場'); assert.ok(b.valid.every(g => g.line.id === 'TokyoMetro.Yurakucho'), 'chỉ tàu 有楽町線');
  const bad = new Map(b.invalid.map(g => [g.dest.ja + '|' + g.line.id, g])); assert.equal(bad.get('元町・中華街|TokyoMetro.Fukutoshin').why, 'branch'); assert.equal(bad.get('元町・中華街|TokyoMetro.Fukutoshin').at.ja, '池袋'); assert.ok(b.invalid.some(g => g.dest.ja === '池袋' && g.why === 'short'));
});

test('飯田橋 → 地下鉄成増: sân 4, lên tàu 和光市/川越市/森林公園, đừng lên tàu rẽ sang 西武 ở 小竹向原', () => {
  const r = go(Y + 'Iidabashi', Y + 'ChikatetsuNarimasu', { opts: { pass: PASS } }), i = r.pick.fastest.route, b = core.board(r.id, i, 0), ok = new Set(b.valid.map(g => g.dest.ja));
  assert.deepEqual(r.routes[i].segs[0].platform.nums.map(String), ['4']); for (const d of ['和光市', '川越市', '森林公園']) assert.ok(ok.has(d), d);
  for (const d of ['保谷', '石神井公園', '小手指', '飯能']) { const g = b.invalid.find(x => x.dest.ja === d); assert.ok(g, 'thiếu ' + d); assert.equal(g.why, 'branch'); assert.equal(g.at.ja, '小竹向原'); assert.ok(!ok.has(d)); }
});

test('tàu nhanh chạy thẳng qua ga thì không bao giờ được khuyên lên (成増 → 大山 trên 東上線)', () => {
  const r = go('Tobu.Tojo.Narimasu', 'Tobu.Tojo.Oyama'), i = r.pick.fastest.route, b = core.board(r.id, i, rides(r.routes[i]).length - 1);
  assert.ok(b.valid.length && b.valid.every(g => g.type.ja === '普通'), 'chỉ tàu 普通 dừng ở 大山');
  for (const T of ['急行', '準急']) { const g = b.invalid.find(x => x.type.ja === T); assert.ok(g, T); assert.equal(g.why, 'skip'); assert.equal(g.at.ja, '大山'); }
});

test('山手線 chạy vòng qua 大崎 vẫn là một chuyến; chỉ tàu ghi 大崎/品川/池袋 mới dừng giữa đường', () => {
  const r = go('JR-East.Yamanote.Shimbashi', 'JR-East.Yamanote.Meguro'), i = r.pick.fastest.route, b = core.board(r.id, i, 0), loop = b.valid.find(g => g.dest.ja === '外回り');
  assert.equal(r.routes[i].transfers, 0); assert.ok(loop.count > 200, 'cả ngày ' + loop.count); assert.ok(!b.invalid.some(g => g.dest.ja === '外回り')); assert.ok(b.invalid.some(g => g.dest.ja === '大崎' && g.why === 'short'));
});

test('cùng chữ trên bảng mà có chuyến không tới: báo phải nhìn đúng giờ và nói rõ khác ở đâu (明治神宮前 → 日吉)', () => {
  const r = go('TokyoMetro.Fukutoshin.MeijiJingumae', 'Tokyu.Toyoko.Hiyoshi'), i = r.pick.fastest.route, b = core.board(r.id, i, 0), key = g => g.type.ja + g.dest.ja + g.line.id, good = new Set(b.valid.map(key)), both = b.invalid.filter(g => good.has(key(g)));
  assert.ok(both.length, 'có tàu 急行【元町・中華街】 dừng và không dừng ở 日吉'); assert.ok(both.every(g => g.mixed)); assert.ok(b.valid.filter(g => both.some(x => key(x) === key(g))).every(g => g.mixed)); assert.ok(both.some(g => g.as?.type?.ja === '特急'), 'sang 東横線 chạy như 特急');
});

test('tàu tách đôi: nói ga tách và toa cần ngồi (東京 → 成東, 18:32 【上総一ノ宮・成東】)', () => {
  const r = go('JR-East.Keiyo.Tokyo', '成東', { min: at(18, 20) }), s = rides(cat(r, 'fastest'))[0];
  assert.equal(s.dest.ja, '上総一ノ宮・成東'); assert.equal(s.split.at.ja, '大網'); assert.equal(s.split.end.ja, '成東'); assert.equal(s.platform.area, '京葉地下ホーム');
  const b = core.board(r.id, r.pick.fastest.route, 0); assert.ok(b.invalid.every(g => !/山手|中央|総武/.test(g.line.ja)), 'không lẫn tàu ở khu sân khác của ga 東京');
  assert.equal(rides(cat(go(Y + 'ChikatetsuNarimasu', Y + 'Iidabashi'), 'fastest'))[0].split, null);
});

test('mọi tàu trong bảng xanh đều dừng ở ga xuống, mọi tàu trong bảng đỏ thì không (dò lại từng chuyến)', () => {
  let ok = 0, no = 0;
  for (const q of questions(60, 71)) {
    const r = planner.plan({ from: { sta: q.a }, to: { sta: q.b }, date: q.date, t: q.t, rev: q.rev }); if (!r.ok) continue; const j = r.fastest.j;
    j.pairs.forEach((_, k) => { const b = trains.board(r.ctx, j, k); for (const row of b.board) {
      const p = tt.tripPat[row.id], o = tt.pOff[p], calls = []; for (let i = row.i + 1; i < tt.len[p]; i++) calls.push(net.sta[tt.nodes[o + i] >> 1]); const paid = tt.desc[tt.pk.desc[row.id]].some(l => net.types[l.type].paid);
      if (row.ok) { ok++; assert.ok(calls.includes(b.to), `${net.meta.ja[b.from]}→${net.meta.ja[b.to]} ${hm(row.dep)} ${row.dest}`); assert.equal(row.arr, tt.times(row.id)[2 * (row.i + 1 + calls.indexOf(b.to))]); } else { no++; assert.ok(!calls.includes(b.to) || paid, `${net.meta.ja[b.from]}→${net.meta.ja[b.to]} ${hm(row.dep)} ${row.dest} bị cấm oan`); }
    } assert.ok(b.valid.some(g => g.own), 'chuyến của khách phải nằm trong bảng xanh'); });
  }
  assert.ok(ok > 500 && no > 200, `${ok} / ${no}`);
});

test('đổi tên tuyến giữa đường mà ngồi yên thì không tính là đổi tàu (直通運転)', () => {
  const r = go(Y + 'ChikatetsuNarimasu', 'Tokyu.Toyoko.JiyuGaoka'.replace('JiyuGaoka', 'Jiyugaoka'), { opts: { perTransfer: 2000 } }), R = cat(r, 'balanced');
  assert.equal(R.transfers, 0); const [s] = rides(R); assert.ok(s.through.some(t => t.at.ja === '渋谷' && t.line.ja === '東横線'), JSON.stringify(s.through.map(t => t.line.ja))); assert.equal(s.line.ja, '副都心線');
});

test('tàu phải mua thêm vé không được đề nghị khi chưa cho phép, và nằm trong bảng đỏ', () => {
  const r = go('新宿', 'JR-East.Chuo.Kofu'), P = go('新宿', 'JR-East.Chuo.Kofu', { opts: { paid: true } });
  for (const x of r.routes) for (const s of rides(x)) assert.ok(!s.type.paid, s.type.ja); assert.ok(rides(cat(P, 'fastest')).some(s => s.type.paid)); assert.ok(cat(P, 'fastest').arrive < cat(r, 'fastest').arrive); assert.ok(cat(P, 'fastest').paid.length, 'phải báo là cần vé thêm');
});

test('ga giáp hai tuyến: lên tàu theo giờ RỜI ga, đúng tuyến và sân của phần đi tiếp (新宿 → 初台, 東京 → 品川)', () => {
  const a = rides(cat(go('新宿', '初台', { min: at(10, 57) }), 'fastest'))[0]; assert.equal(hm(a.dep), '10:58', 'tàu tới 新宿 10:56 nhưng 10:58 mới rời'); assert.equal(a.line.ja, '京王新線'); assert.deepEqual(a.platform.nums, ['4']);
  const b = rides(cat(go('東京', '品川', { min: at(12, 47) }), 'fastest'))[0]; assert.equal(hm(b.dep), '12:47'); assert.equal(b.line.ja, '東海道線'); assert.deepEqual(b.platform.nums, ['9', '10']);
});

test('tàu ngược chiều dùng chung sân: lý do là "đi hướng khác", không phải "rẽ sang tuyến … từ chính ga đang đứng"', () => {
  const r = go('酒折', '高尾', { date: '2026-12-25', min: at(11, 40) }), b = core.board(r.id, r.pick.fastest.route, 0, {}), I = b.invalid.filter(g => g.why === 'away'); assert.ok(I.some(g => g.dest.ja === '甲府'), JSON.stringify(b.invalid.map(g => [g.dest.ja, g.why]))); for (const g of I) assert.equal(g.toLine, null);
  let n = 0; for (const q of questions(90, 23)) { const x = core.plan({ from: { id: core.stopId(q.a) }, to: { id: core.stopId(q.b) }, date: q.date, min: q.t, mode: 'depart' }); if (!x.ok) continue; const R = cat(x, 'fastest'); rides(R).forEach((s, k) => { const B = core.board(x.id, x.pick.fastest.route, k, {}); for (const g of [...B.invalid, ...B.board.filter(z => !z.ok)]) { n++; if (g.why === 'branch') assert.notEqual(g.at.ja, s.from.ja, `${s.from.ja}: rẽ ngay từ ga đang đứng`); if (g.why === 'away') assert.equal(g.at.ja, s.from.ja); if (g.toLine) assert.notEqual(g.toLine.id, g.why === 'away' ? s.line.id : null); } }); } assert.ok(n > 500, `${n}`);
});
