// Giá vé, vé tháng, công tắc ưu tiên tuyến Yūrakuchō.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { core, net, tt, planner, WED, Y, PASS, at, id, go, cat, rides, questions } from './kit.mjs';

test('vé tháng 地下鉄成増 ⇄ 飯田橋: trong đoạn 0¥, đi quá chỉ trả phần ngoài, tắt vé thì giá đầy đủ', () => {
  const on = { pass: PASS }, y = (a, b, o) => cat(go(a, b, { opts: o }), 'cheapest').yen;
  assert.equal(PASS.stops.length, 12); for (const s of ['Ikebukuro', 'Gokokuji', 'Heiwadai']) { assert.equal(y(Y + s, Y + 'Iidabashi', on), 0, s); assert.equal(y(Y + 'ChikatetsuNarimasu', Y + s, on), 0, s); }
  const full = y(Y + 'ChikatetsuNarimasu', Y + 'Iidabashi', {}), beyond = y(Y + 'ChikatetsuNarimasu', Y + 'Shintomicho', on), from = y(Y + 'Iidabashi', Y + 'Shintomicho', {}); assert.ok(full > 0); assert.ok(beyond > 0 && beyond <= from, `${beyond} ≤ ${from}`); assert.ok(beyond < y(Y + 'ChikatetsuNarimasu', Y + 'Shintomicho', {}));
  for (const q of questions(25, 33)) { const p = { from: { id: core.stopId(q.a) }, to: { id: core.stopId(q.b) }, date: WED, min: at(11), mode: 'depart' }, A = core.plan({ ...p, opts: on }), B = core.plan({ ...p, opts: {} }); if (A.ok && B.ok && !cat(B, 'cheapest').data.fareMissing) assert.ok(cat(A, 'cheapest').yen <= cat(B, 'cheapest').yen, 'có vé tháng mà đắt hơn'); }
});

test('giảm 70¥ khi đi liền Metro và Toei; đủ nhiều hãng trong một chuyến', () => {
  const r = go('TokyoMetro.Tozai.Kudanshita', 'Toei.Shinjuku.Ogawamachi'.replace('Ogawamachi', 'Morishita')); assert.ok(r.ok);
  const F = core.fares, M = net.stopIx.get('TokyoMetro.Tozai.Waseda'), K = net.stopIx.get('TokyoMetro.Tozai.Kudanshita'), T = net.stopIx.get('Toei.Shinjuku.Kudanshita'), O = net.stopIx.get('Toei.Shinjuku.Morishita'), one = (a, b) => F.fare(F.netOf[a], F.nodeOf[a], F.nodeOf[b], 0), R = cat(go('TokyoMetro.Tozai.Waseda', 'Toei.Shinjuku.Morishita'), 'fastest');
  assert.equal(R.fare.parts.length, 2); assert.equal(R.yen, one(M, K) + one(T, O) - 70);
});

test('bật vé tháng không làm mất giảm giá đổi hãng của chặng nằm ngoài vé', () => {
  const F = core.fares, M = F.ix.get('TokyoMetro'), price = (pass, parts) => { planner.setPass(pass); try { return F.journey(parts); } finally { planner.setPass(null); } }; let n = 0, off = 0;
  for (const d of F.disc.filter(d => d.a === M || d.b === M)) for (const x of d.A) for (const y of d.B) for (const flip of [false, true]) {
    const A = { net: d.a, a: x, b: [...d.A].find(z => z !== x) ?? x + 1, on: [] }, B = { net: d.b, a: [...d.B].find(z => z !== y) ?? y + 1, b: y, on: [] }, parts = flip ? [{ ...B, a: B.b, b: B.a }, { ...A, a: A.b, b: A.a }] : [A, B], on = price(PASS, parts), no = price(null, parts);
    if (on.parts.some(p => p.pass)) continue; n++; off += no.discounts.length; assert.deepEqual([on.yen, on.discounts], [no.yen, no.discounts], JSON.stringify(parts));
  }
  assert.ok(n > 100 && off > 100, `${n} cặp, ${off} lần giảm`);
  const via = o => go('亀有', '新宿', { min: at(8), date: '2027-01-08', opts: o }).routes.filter(R => R.fare.parts.length === 3).map(R => R.yen); assert.deepEqual(via({ pass: PASS }), via({})); assert.ok(via({}).includes(597)); // 155 + 209 + 253 − 20
});

test('thiếu bảng giá thì nói thiếu, không đoán (真岡鐵道)', () => { const R = cat(go('Moka.Moka.Moka', 'Moka.Moka.Motegi'), 'cheapest'); assert.equal(R.data.fareMissing, true); assert.ok(R.fare.missing.length); });

test('ưu tiên Yūrakuchō: dùng khi hợp lý, nói rõ tốn thêm bao nhiêu; không hợp lý thì thôi và giải thích', () => {
  const fair = d => d.dy <= 200 && (d.dx ?? 0) <= 1 && d.dt <= (d.dy <= -100 ? 30 : 15); // rẻ hơn hẳn thì được chậm gấp đôi
  const base = go(Y + 'ChikatetsuNarimasu', '東京', { opts: { pass: PASS } }), on = go(Y + 'ChikatetsuNarimasu', '東京', { opts: { pass: PASS, prefY: true } }); assert.ok(cat(on, 'fastest').useY); assert.equal(base.pick.fastest.pref ?? null, null);
  const p = on.pick.fastest.pref; assert.ok(['same', 'used'].includes(p.state), p.state); if (p.state === 'used') { assert.equal(p.dt, cat(on, 'fastest').arrive - cat(base, 'fastest').arrive); assert.ok(fair(p)); }
  const far = go('上野', '横浜', { opts: { prefY: true } }), q = far.pick.fastest.pref; assert.equal(cat(far, 'fastest').useY, false); assert.equal(q.state, 'skip'); assert.ok(!fair(q), 'bỏ qua thì phải vì vượt giới hạn');
  const mid = go('池袋', '東京', { opts: { prefY: true } }).pick.fastest.pref; assert.equal(mid.state === 'used', fair(mid), JSON.stringify(mid));
  for (const q of questions(25, 12)) { const x = { from: { id: core.stopId(q.a) }, to: { id: core.stopId(q.b) }, date: q.date, min: q.t, mode: 'depart' }, A = core.plan({ ...x, opts: {} }), B = core.plan({ ...x, opts: { prefY: true } }); assert.equal(A.ok, B.ok); if (A.ok) for (const c of ['cheapest', 'fastest', 'balanced']) { const a = cat(A, c), b = cat(B, c), d = { dt: b.arrive - a.arrive, dy: b.yen - a.yen, dx: b.transfers - a.transfers }; assert.ok(a === b || fair(d), `${c} vòng quá xa: ${JSON.stringify(d)}`); } }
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

test('giá đúng như các hãng và báo đã đăng sau đợt tăng giá 2026 (nguồn: docs/ACCURACY.md)', () => {
  const F = core.fares, IC = 0, VE = 1;
  for (const [n, a, b, k, y] of [['JR-East', '東京', '有楽町', IC, 155], ['JR-East', '東京', '有楽町', VE, 160], ['JR-East', '東京', '新宿', VE, 260], ['JR-East', '東京', '横浜', VE, 530], ['JR-East', '東京', '八王子', VE, 910], ['JR-East', '綾瀬', '北千住', IC, 155], ['TokyoMetro', '綾瀬', '北千住', IC, 155], ['TokyoMetro', '綾瀬', '北千住', VE, 160],
    ['MIR', '秋葉原', '新御徒町', IC, 180], ['MIR', '秋葉原', '北千住', IC, 320], ['MIR', '秋葉原', '八潮', IC, 513], ['SaitamaRailway', '赤羽岩淵', '浦和美園', IC, 480], ['TokyoMonorail', 'モノレール浜松町', '羽田空港第1ターミナル', IC, 519], ['ChibaMonorail', '千葉', '千城台', IC, 471], ['Fujikyu', '大月', '河口湖', VE, 1170], ['Fujikyu', '大月', '富士山', VE, 1040]]) {
    const i = F.ix.get(n), N = F.nets[i].nodes; assert.equal(F.fare(i, N.indexOf(a), N.indexOf(b), k), y, `${n} ${a}–${b} ${k ? 'vé giấy' : 'IC'}`);
  }
});

test('bốn cặp ga Tokyo Metro có giá công bố khác giá theo km', () => {
  const F = core.fares, i = F.ix.get('TokyoMetro'), N = F.nets[i].nodes;
  for (const [a, b, ic, ve] of [['北千住', '押上', 178, 260], ['目黒', '中目黒', 227, 260], ['江戸川橋', '御茶ノ水', 209, 210], ['護国寺', '御茶ノ水', 209, 210]]) assert.deepEqual([0, 1].map(k => F.fare(i, N.indexOf(a), N.indexOf(b), k)), [ic, ve], a + '–' + b);
});
test('tàu nhanh chạy lướt qua ga giáp ranh hai hãng vẫn phải tính đủ tiền hai bên', () => {
  // mọi chỗ trong bảng giờ mà hai trạm liền nhau thuộc hai mạng giá vé khác nhau đều phải biết chia tiền ở ga nào
  const fr = planner.fr, { netOf } = fr, lost = new Set(); for (let p = 0; p < tt.P; p++) for (let i = 1; i < tt.len[p]; i++) { const a = tt.nodes[tt.pOff[p] + i - 1] >> 1, b = tt.nodes[tt.pOff[p] + i] >> 1; if (netOf[a] !== netOf[b] && net.cx[net.sta[a]] !== net.cx[net.sta[b]] && !fr.gate(a, b)) lost.add(`${net.meta.ja[net.sta[a]]}→${net.meta.ja[net.sta[b]]}`); }
  assert.deepEqual([...lost], []);
  // 成田空港→日暮里 bằng スカイライナー: 995 tới 京成高砂 + 272; vé giấy 1,000 + 280 = 1,280 yên, đúng giá bán (スカイライナー 2,580 = 1,280 + 1,300 phụ phí); 鹿島神宮→荒野台: tàu không dừng ở 鹿島サッカースタジアム
  const via = (a, b, type, o) => { const r = go(a, b, { min: at(17, 10), ...o }), R = r.routes.find(x => rides(x)[0].type.ja === type && rides(x).length === 1); assert.ok(R, `${a}→${b} ${type}`); return R; };
  assert.equal(via('成田空港', '日暮里', 'スカイライナー', { opts: { paid: true } }).yen, 1267); assert.equal(via('成田空港', '日暮里', 'スカイライナー', { opts: { paid: true, kind: 1 } }).yen, 1280); assert.equal(via('空港第2ビル', '京成上野', 'スカイライナー', { opts: { paid: true } }).yen, 1267);
  assert.equal(via('東松戸', '青砥', 'アクセス特急').yen, 379 + 146); assert.equal(via('鹿島神宮', '荒野台', '普通').yen, 199 + 230);
  // đi quá tới 日暮里 rồi quay lại 青砥: hai vé
  const back = go('成田空港', '青砥', { min: at(18, 30), opts: { paid: true } }).routes.find(R => rides(R)[0].type.ja === 'スカイライナー' && rides(R)[0].to.ja === '日暮里'); if (back) assert.equal(back.yen, 1267 + 199);
});
