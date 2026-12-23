// Giá vé, vé tháng, công tắc ưu tiên tuyến Yūrakuchō.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { core, net, WED, Y, PASS, at, id, go, cat, questions } from './kit.mjs';

test('vé tháng 地下鉄成増 ⇄ 飯田橋: trong đoạn 0¥, đi quá chỉ trả phần ngoài, tắt vé thì giá đầy đủ', () => {
  const on = { pass: PASS }, y = (a, b, o) => cat(go(a, b, { opts: o }), 'cheapest').yen;
  assert.equal(PASS.stops.length, 12); for (const s of ['Ikebukuro', 'Gokokuji', 'Heiwadai']) { assert.equal(y(Y + s, Y + 'Iidabashi', on), 0, s); assert.equal(y(Y + 'ChikatetsuNarimasu', Y + s, on), 0, s); }
  const full = y(Y + 'ChikatetsuNarimasu', Y + 'Iidabashi', {}), beyond = y(Y + 'ChikatetsuNarimasu', Y + 'Shintomicho', on), from = y(Y + 'Iidabashi', Y + 'Shintomicho', {}); assert.ok(full > 0); assert.ok(beyond > 0 && beyond <= from, `${beyond} ≤ ${from}`); assert.ok(beyond < y(Y + 'ChikatetsuNarimasu', Y + 'Shintomicho', {}));
  for (const q of questions(25, 33)) { const p = { from: { id: core.stopId(q.a) }, to: { id: core.stopId(q.b) }, date: WED, min: at(11), mode: 'depart' }, A = core.plan({ ...p, opts: on }), B = core.plan({ ...p, opts: {} }); if (A.ok && B.ok && !cat(B, 'cheapest').data.fareMissing) assert.ok(cat(A, 'cheapest').yen <= cat(B, 'cheapest').yen, 'có vé tháng mà đắt hơn'); }
});

test('giảm 70¥ khi đi liền Metro và Toei; đủ nhiều hãng trong một chuyến', () => {
  const r = go('TokyoMetro.Tozai.Kudanshita', 'Toei.Shinjuku.Ogawamachi'.replace('Ogawamachi', 'Morishita')); assert.ok(r.ok);
  const F = core.fares, M = net.stopIx.get('TokyoMetro.Tozai.Waseda'), K = net.stopIx.get('TokyoMetro.Tozai.Kudanshita'), T = net.stopIx.get('Toei.Shinjuku.Kudanshita'), O = net.stopIx.get('Toei.Shinjuku.Morishita'), one = (a, b) => F.fare(F.netOf[a], F.nodeOf[a], F.nodeOf[b], 0), R = cat(go('TokyoMetro.Tozai.Waseda', 'Toei.Shinjuku.Morishita'), 'cheapest');
  if (R.fare.parts.length === 2) assert.equal(R.yen, one(M, K) + one(T, O) - 70);
});

test('thiếu bảng giá thì nói thiếu, không đoán (真岡鐵道)', () => { const R = cat(go('Moka.Moka.Moka', 'Moka.Moka.Motegi'), 'cheapest'); assert.equal(R.data.fareMissing, true); assert.ok(R.fare.missing.length); });

test('ưu tiên Yūrakuchō: dùng khi hợp lý, nói rõ tốn thêm bao nhiêu; không hợp lý thì thôi và giải thích', () => {
  const base = go(Y + 'ChikatetsuNarimasu', '東京', { opts: { pass: PASS } }), on = go(Y + 'ChikatetsuNarimasu', '東京', { opts: { pass: PASS, prefY: true } }); assert.ok(cat(on, 'fastest').useY); assert.equal(base.pick.fastest.pref ?? null, null);
  const p = on.pick.fastest.pref; assert.ok(['same', 'used'].includes(p.state), p.state); if (p.state === 'used') { assert.equal(p.dt, cat(on, 'fastest').arrive - cat(base, 'fastest').arrive); assert.ok(p.dt <= 15 && p.dy <= 200); }
  const far = go('池袋', '東京', { opts: { prefY: true } }); assert.equal(cat(far, 'fastest').useY, false); assert.equal(far.pick.fastest.pref.state, 'skip'); assert.ok(far.pick.fastest.pref.dt > 0);
  for (const q of questions(25, 12)) { const x = { from: { id: core.stopId(q.a) }, to: { id: core.stopId(q.b) }, date: q.date, min: q.t, mode: 'depart' }, A = core.plan({ ...x, opts: {} }), B = core.plan({ ...x, opts: { prefY: true } }); assert.equal(A.ok, B.ok); if (A.ok) assert.ok(cat(B, 'fastest').arrive - cat(A, 'fastest').arrive <= 15, 'vòng quá 15 phút'); }
});

test('chỗ không quẹt được Suica/PASMO: nói tên hãng, tên ga, chỗ qua vùng TOICA; và tính theo vé giấy', () => {
  const card = (a, b) => cat(go(a, b, { min: at(10) }), 'fastest').noIC, none = { nets: [], stations: [], cross: null };
  assert.deepEqual(card(Y + 'Iidabashi', Y + 'Ikebukuro'), none); assert.deepEqual(card('木更津', '館山'), none); assert.deepEqual(card('中之条', '高崎'), none);
  assert.deepEqual(card('五井', '上総牛久'), { nets: ['Kominato'], stations: [], cross: null }); assert.deepEqual(card('木更津', '久留里'), { nets: [], stations: ['久留里'], cross: null });
  assert.deepEqual(card('渋川', '川原湯温泉').stations, ['川原湯温泉']); assert.equal(card('小田原', '沼津').cross, '熱海'); assert.equal(card('国府津', '御殿場').cross, null);
  const F = core.fares, n = F.ix.get('JR-East'), k = x => F.nets[n].nodes.indexOf(x);
  for (const [a, b] of [['渋川', '川原湯温泉'], ['東京', '久留里'], ['宝積寺', '烏山']]) assert.equal(F.fare(n, k(a), k(b), 0), F.fare(n, k(a), k(b), 1), `${a}→${b}`);
  assert.notEqual(F.fare(n, k('高崎'), k('長野原草津口'), 0), F.fare(n, k('高崎'), k('長野原草津口'), 1));
});
