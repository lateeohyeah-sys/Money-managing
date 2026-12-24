// Số sân: lên ở sân nào, xuống ở sân nào, đổi sang mép bên kia hay sang sân khác. Mỗi phép thử đối chiếu với câu ghi trong bài của ga đó.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { core, net, tt, trains, planner, WED, at, go, cat, rides } from './kit.mjs';

const day = tt.day(1, true), node = (code, d) => { const v = net.stopIx.get(code); assert.ok(v != null, 'không có ' + code); return v * 2 + d; }, P = x => (x ? x.nums.join() + (x.alt.length ? '~' + x.alt.join() : '') : '?');
/** Mọi chuyến ngày thường ở một ga×tuyến theo một hướng → {số sân: [chuyến…]}. how: start = bắt đầu ở đây, pass = đi qua hoặc từ tuyến khác vào, end = hết ở đây. */
const at_ = (code, d, how) => { const v = node(code, d), G = {}; for (let p = 0; p < tt.P; p++) for (let i = 0, o = tt.pOff[p], n = tt.len[p]; i < n; i++) { if (tt.nodes[o + i] !== v) continue; const is = i === n - 1 ? 'end' : i === 0 ? 'start' : 'pass'; if (is !== how) continue; for (let q = day.tStart[p]; q < day.tStart[p + 1]; q++) { const k = P(how === 'end' ? trains.arrival(day.ids[q], i) : trains.platform(day.ids[q], i)); (G[k] ||= []).push(day.ids[q]); } } return G; };
const keys = G => Object.keys(G).sort(), kind = (a, b) => { const l = planner.link(planner.context({ from: { sta: 0 }, to: { sta: 1 }, date: WED, t: at(10) }).foot, a, b); return l && [l.kind, l.min]; };

test('tàu xuất phát tại ga đứng sân khác tàu chạy suốt: 品川, 立川, 上野, 大崎', () => {
  assert.deepEqual(keys(at_('JR-East.Yokosuka.Shinagawa', 1, 'pass')), ['13']); assert.deepEqual(keys(at_('JR-East.Yokosuka.Shinagawa', 1, 'start')), ['14']); assert.deepEqual(keys(at_('JR-East.Tokaido.Shinagawa', 0, 'start')), ['10,11']); assert.deepEqual(keys(at_('JR-East.Tokaido.Shinagawa', 0, 'pass')), ['12']);
  assert.deepEqual(keys(at_('JR-East.Ome.Tachikawa', 0, 'start')), ['1,2~4,5']); assert.deepEqual(keys(at_('JR-East.Ome.Tachikawa', 0, 'pass')), ['5,6~4']);
  assert.deepEqual(keys(at_('JR-East.JobanRapid.Ueno', 0, 'pass')), ['6', '8']); assert.ok(keys(at_('JR-East.JobanRapid.Ueno', 0, 'start')).every(k => /^1[02]~/.test(k)));
  for (const [d, go, turn] of [[0, '3', '4'], [1, '1', '2']]) { assert.deepEqual(keys(at_('JR-East.Yamanote.Osaki', d, 'pass')), [go]); assert.deepEqual(keys(at_('JR-East.Yamanote.Osaki', d, 'start')), [turn]); assert.deepEqual(keys(at_('JR-East.Yamanote.Osaki', d, 'end')), [turn]); }
});
test('đường sắt bốn làn của 東武: tàu nhanh và tàu thường không chung sân (西新井, 草加, 新越谷, 越谷, 北越谷)', () => {
  const T = { 'Nishiarai:0': [3, 4], 'Nishiarai:1': [6, 5], 'Soka:0': [5, 4], 'Soka:1': [2, 3], 'ShinKoshigaya:0': [4, 3], 'ShinKoshigaya:1': [1, 2], 'Koshigaya:0': [4, 3], 'Koshigaya:1': [1, 2], 'KitaKoshigaya:0': [4, 3], 'KitaKoshigaya:1': [1, 2] };
  for (const [k, [fast, slow]] of Object.entries(T)) { const [s, d] = k.split(':'), G = at_('Tobu.TobuSkytree.' + s, +d, 'pass'); assert.deepEqual(keys(G), [fast, slow].map(String).sort(), k); for (const [n, L] of Object.entries(G)) for (const id of L) { const p = tt.tripPat[id], i = tt.nodes.subarray(tt.pOff[p], tt.pOff[p + 1]).indexOf(node('Tobu.TobuSkytree.' + s, +d)), local = net.meta.types[tt.legAt(id, i).type][1] === '普通'; assert.equal(+n, local ? slow : fast, k); } }
});
test('lúc xuống tàu hết ở ga: chỉ nói số sân khi biết; bảng ghi sân lên tàu không phải là sân tàu đến', () => {
  for (const [c, d] of [['TokyoMetro.Ginza.Shibuya', 1], ['JR-East.JobanRapid.Ueno', 1], ['TokyoMetro.Hibiya.KitaSenju', 0], ['JR-East.Tokaido.Shinagawa', 0]]) assert.deepEqual(keys(at_(c, d, 'end')), ['?'], c);
  assert.deepEqual(keys(at_('TokyoMetro.Chiyoda.YoyogiUehara', 1, 'end')), ['2']); assert.deepEqual(keys(at_('Tobu.TobuSkytree.KitaSenju', 0, 'end')), ['2']);
});
test('tàu chạy suốt từ tuyến này sang tuyến khác chỉ đứng ở một sân: 北千住 tầng 3, 和光市', () => {
  const both = (a, b, want) => { let n = 0; for (let p = 0; p < tt.P; p++) for (let i = 0, o = tt.pOff[p]; i + 1 < tt.len[p]; i++) if (tt.nodes[o + i] === node(...a) && tt.nodes[o + i + 1] === node(...b)) for (let q = day.tStart[p]; q < day.tStart[p + 1]; q++) { const x = trains.platform(day.ids[q], i), y = trains.platform(day.ids[q], i + 1); assert.equal(P(x), P(y)); assert.ok(want.includes(P(x)), P(x)); n++; } assert.ok(n > 20, a + ' ' + n); };
  both(['TokyoMetro.Hibiya.KitaSenju', 0], ['Tobu.TobuSkytree.KitaSenju', 0], ['5']); both(['Tobu.TobuSkytree.KitaSenju', 1], ['TokyoMetro.Hibiya.KitaSenju', 1], ['6,7']);
  both(['TokyoMetro.Yurakucho.Wakoshi', 1], ['Tobu.Tojo.Wakoshi', 0], ['2']); both(['Tobu.Tojo.Wakoshi', 1], ['TokyoMetro.Yurakucho.Wakoshi', 0], ['3']);
});
test('đổi sang mép bên kia của cùng thềm là 1 phút; trùng số sân mà khác khu thì không', () => {
  const X = [['JR-East.Yamanote.Tokyo', 0, 'JR-East.KeihinTohokuNegishi.Tokyo', 0], ['JR-East.Yamanote.Hamamatsucho', 1, 'JR-East.KeihinTohokuNegishi.Hamamatsucho', 1], ['TokyoMetro.Ginza.OmoteSando', 0, 'TokyoMetro.Hanzomon.OmoteSando', 0], ['TokyoMetro.Hanzomon.Kudanshita', 0, 'Toei.Shinjuku.Kudanshita', 1], ['Tokyu.Toyoko.DenEnChofu', 0, 'Tokyu.Meguro.DenEnChofu', 0], ['Tokyu.DenEnToshi.FutakoTamagawa', 1, 'Tokyu.Oimachi.FutakoTamagawa', 1], ['TokyoMetro.Yurakucho.Wakoshi', 0, 'Tobu.Tojo.Wakoshi', 1]];
  for (const [a, d, b, e] of X) { assert.deepEqual(kind(node(a, d), node(b, e)), [1, 1], a); assert.deepEqual(kind(node(b, e), node(a, d)), [1, 1], b); }
  for (const [a, d, b, e] of [['JR-East.Tokaido.Shimbashi', 0, 'JR-East.Yokosuka.Shimbashi', 0], ['Keisei.NaritaSkyAccess.ShinKamagaya', 1, 'Keisei.Matsudo.ShinKamagaya', 0], ['Toei.Asakusa.Kuramae', 0, 'Toei.Oedo.Kuramae', 0], ['JR-East.Yamanote.Tokyo', 0, 'JR-East.KeihinTohokuNegishi.Tokyo', 1]]) { const k = kind(node(a, d), node(b, e)); assert.ok(!k || (k[0] === 2 && k[1] >= 3), a + ' ' + k); }
});
test('chữ ghi ở chỗ đổi tàu khớp với số sân hai đầu', () => {
  let n = 0; for (const [a, b] of [['有楽町', '大宮'], ['浅草', '渋谷'], ['千川', '元町・中華街'], ['押上', '新宿'], ['成増', '新木場'], ['西新井', '六本木'], ['立川', '横浜'], ['自由が丘', '大手町'], ['松戸', '川崎'], ['北千住', '春日部'], ['京成大久保', '日暮里'], ['京成佐倉', '上野'], ['新鹿沼', '北千住']]) for (const R of go(a, b, { min: at(9) }).routes) R.segs.forEach((s, i) => { if (s.kind !== 'change' || s.how === 'out') return; const p = R.segs[i - 1].arrPlatform?.nums, q = R.segs[i + 1].platform?.nums; if (!p || !q) return; n++; const hit = p.some(x => q.includes(x)), one = p.length === 1 && q.length === 1, m = `${s.from.ja} ${p}→${q} ${s.how}`;
    if (s.how === 'same') assert.ok(one && hit, m); if (s.how === 'cross') assert.ok(!hit, m); if (s.how === 'near') assert.ok(hit && !one, m); if (one && !hit) assert.notEqual(s.how, 'same', m); });
  assert.ok(n >= 10, n);
});

test('tàu chạy suốt 上野–東京: thẻ ghi thêm "上野東京ライン" như bảng ở ga, chỉ khi đoạn đó còn ở phía trước', () => {
  const sg = (a, b, m = 0) => rides(cat(go(a, b, { min: at(11, m) }), 'fastest')).map(s => s.sign?.ja || ''); assert.deepEqual(sg('上野', '小田原'), ['上野東京ライン']); assert.deepEqual(sg('赤羽', '横浜'), ['上野東京ライン']); assert.deepEqual(sg('籠原', '高崎'), ['']); assert.deepEqual(sg('上野', '宇都宮').filter(Boolean), [], 'đã qua đoạn 上野–東京'); assert.deepEqual(sg('東京', '品川', 3), ['上野東京ライン'], 'tàu 常磐線 chạy tới 品川'); assert.deepEqual(sg('新宿', '横浜').filter(Boolean), []);
});
