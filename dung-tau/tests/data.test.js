// Dữ liệu mạng lưới, giờ tàu, lịch và số sân ga: những điều không bao giờ được sai.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { core, net, tt, trains, WED, SAT, SUN, Y, at, go, cat, rides, live } from './kit.mjs';

test('mạng lưới phủ cả 7 tỉnh Kantō, ga nào cũng có tên Nhật, kana, chữ La-tinh và toạ độ', async () => {
  const S = await core.search(); await S.loadTowns(); const pref = new Map();
  for (const s of live) { for (const k of ['ja', 'kana', 'en']) assert.ok(net.meta[k][s], `${net.meta.ja[s]} thiếu ${k}`); assert.ok(net.sLat[s] > 34 && net.sLat[s] < 37.5 && net.sLon[s] > 138 && net.sLon[s] < 141, net.meta.ja[s]); const c = S.townsPref ? '' : (S.towns && S.address ? S.city(net.sLat[s], net.sLon[s]) : ''); const T = S.towns.meta.cities.find(x => x[1] === c); if (T) pref.set(T[0], (pref.get(T[0]) || 0) + 1); }
  for (const p of ['東京都', '神奈川県', '埼玉県', '千葉県', '茨城県', '栃木県', '群馬県']) assert.ok(pref.get(p) > 90, `${p}: ${pref.get(p)}`);
  const i = core.info(); assert.ok(i.stations > 1950 && i.lines > 170 && i.ops >= 45 && i.trips > 60000, JSON.stringify(i));
});

test('giờ trong từng chuyến không bao giờ lùi, mọi giờ nằm trong một ngày khai thác', () => {
  for (let k = 0; k < tt.start.length; k++) { const x = tt.times(k), n = tt.len[tt.tripPat[k]]; assert.ok(x[1] >= 180 && x[2 * (n - 1)] <= 1620 + 60, `chuyến ${k}: ${x[1]}–${x[2 * (n - 1)]}`); for (let i = 1; i < 2 * n - 1; i++) if (x[i] < x[i - 1]) assert.fail(`chuyến ${k} lùi giờ ở vị trí ${i}`); }
});

test('màu và ký hiệu tuyến: đủ cho mọi tuyến, đúng màu chính thức ở các tuyến hay dùng', () => {
  for (const L of net.lines) assert.match(L.color, /^#[0-9A-Fa-f]{6}$/, L.id);
  const col = (l, r, g, b) => { const c = net.lines[net.lineIx.get(l)].color, d = [1, 3, 5].map((i, k) => Math.abs(parseInt(c.slice(i, i + 2), 16) - [r, g, b][k])); assert.ok(Math.max(...d) <= 40, `${l} ${c}`); };
  col('TokyoMetro.Yurakucho', 0xc1, 0xa4, 0x70); col('TokyoMetro.Marunouchi', 0xf6, 0x2e, 0x36); col('TokyoMetro.Fukutoshin', 0x9c, 0x5e, 0x31); col('JR-East.Yamanote', 0x80, 0xc2, 0x41); col('JR-East.ChuoRapid', 0xf1, 0x5a, 0x22); col('Toei.Oedo', 0xb6, 0x00, 0x7a);
  assert.equal(net.lines[net.lineIx.get('TokyoMetro.Yurakucho')].code, 'Y');
  // số hiệu ga đối chiếu với bài của chính ga đó; 京成松戸線 đã bỏ mã SL cũ của 新京成
  for (const [s, c] of Object.entries({ 'JR-East.JobanRapid.Matsudo': 'JJ06', 'JR-East.ShonanShinjuku.Shibuya': 'JS19', 'JR-East.Yokosuka.Shinagawa': 'JO17', 'Keisei.Matsudo.Matsudo': 'KS88', 'Keisei.Matsudo.Tokiwadaira': 'KS83', 'TokyoMetro.MarunouchiBranch.Honancho': 'Mb03', 'Ryutetsu.Nagareyama.Nagareyama': 'RN6', 'ShonanMonorail.ShonanMonorail.Ofuna': 'SMR1' })) assert.equal(net.meta.codes[net.stopIx.get(s)], c, s);
  for (const L of net.lines) if (L.ja === '武蔵野線') assert.equal(L.code, 'JM', L.id); assert.equal(net.lines[net.lineIx.get('JR-East.JobanRapid')].code, 'JJ'); assert.equal(net.lines[net.lineIx.get('Keisei.Matsudo')].code, 'KS'); assert.ok(!net.meta.codes.some(c => /^SL/.test(c)));
  assert.equal(net.meta.codes[net.stopIx.get(Y + 'ChikatetsuNarimasu')], 'Y02'); assert.equal(net.meta.codes[net.stopIx.get(Y + 'Iidabashi')], 'Y13');
});

test('ngày thường, thứ bảy, chủ nhật, ngày lễ, cuối năm dùng đúng bảng giờ', () => {
  const s = (d, m = at(8)) => go(Y + 'ChikatetsuNarimasu', Y + 'Iidabashi', { date: d, min: m }).service;
  assert.equal(s(WED).bit, 1); assert.equal(s(SAT).bit, 2); assert.equal(s(SUN).bit, 4); assert.equal(s('2027-01-11').bit, 4, '成人の日'); assert.equal(s('2027-03-22').bit, 4, '振替休日'); for (const d of ['2026-12-30', '2026-12-31', '2027-01-01', '2027-01-03']) { assert.equal(s(d).bit, 4, d); assert.equal(s(d).note, 'yearend', d); } assert.equal(s('2027-01-04').bit, 1);
  const list = d => core.direct(Y + 'ChikatetsuNarimasu', Y + 'Iidabashi', d, at(8)).list.map(x => x.dep).join(); assert.notEqual(list(WED), list(SUN));
});

test('khác tuyến mà trùng số sân thì không được coi là cùng sân (蔵前, 上野, 新橋, 新宿三丁目)', () => {
  const kind = (a, b) => { const x = net.stopIx.get(a), y = net.stopIx.get(b), out = []; for (const p of [0, 1]) for (const q of [0, 1]) { const k = net.near.get((x * 2 + p) * 65536 + y * 2 + q); if (k !== undefined) out.push(k); } return out; };
  for (const [a, b] of [['Toei.Asakusa.Kuramae', 'Toei.Oedo.Kuramae'], ['TokyoMetro.Ginza.Ueno', 'TokyoMetro.Hibiya.Ueno'], ['JR-East.Tokaido.Shimbashi', 'JR-East.Yokosuka.Shimbashi'], ['TokyoMetro.Marunouchi.ShinjukuSanchome', 'TokyoMetro.Fukutoshin.ShinjukuSanchome']]) assert.deepEqual(kind(a, b), [], `${a} ↔ ${b}`);
  assert.ok(kind(Y + 'Hikawadai', 'TokyoMetro.Fukutoshin.Hikawadai').includes(0), '有楽町線 và 副都心線 chung sân ở 氷川台');
  assert.ok(kind('JR-East.Yamanote.Tabata', 'JR-East.KeihinTohokuNegishi.Tabata').includes(1), '山手線 và 京浜東北線 hai mép một sân ở 田端');
});

test('phút đổi tàu theo chỗ đỗ thật: ga sâu, ga dài không bị tính như đổi sân bên cạnh', () => {
  const m = (a, b) => { const x = net.stopIx.get(a), y = net.stopIx.get(b); for (let k = net.xOff[x]; k < net.xOff[x + 1]; k++) if (net.xTo[k] === y) return net.xMin[k]; }, J = 'JR-East.', T = 'TokyoMetro.';
  for (const [a, b, lo, hi] of [[J + 'Yamanote.Tokyo', J + 'Keiyo.Tokyo', 7, 10], [J + 'Tokaido.Tokyo', J + 'Keiyo.Tokyo', 9, 12], [J + 'Yamanote.Tokyo', J + 'SobuRapid.Tokyo', 4, 8], [T + 'Fukutoshin.Shibuya', T + 'Ginza.Shibuya', 5, 7], [T + 'Yurakucho.Nagatacho', T + 'Ginza.AkasakaMitsuke', 10, 15],
    [J + 'Nambu.MusashiKosugi', J + 'Yokosuka.MusashiKosugi', 5, 7], [Y + 'Iidabashi', 'Toei.Oedo.Iidabashi', 5, 7], [Y + 'Iidabashi', T + 'Namboku.Iidabashi', 2, 3], [J + 'Yamanote.Ikebukuro', Y + 'Ikebukuro', 3, 5],
    [J + 'Yamanote.Tokyo', J + 'Tokaido.Tokyo', 2, 3], [J + 'Yamanote.Tokyo', J + 'ChuoRapid.Tokyo', 2, 4], [J + 'Yamanote.Akihabara', J + 'ChuoSobuLocal.Akihabara', 2, 3]]) for (const [p, q] of [[a, b], [b, a]]) { const v = m(p, q); assert.ok(v >= lo && v <= hi, `${p} → ${q}: ${v} phút, phải trong ${lo}–${hi}`); }
  for (const v of net.pk.xM) assert.ok(v >= 2 && v <= 25);
  // dò ngược thời gian ("đến trước", chuyến cuối) dùng chung bảng này, nên hai chiều phải bằng nhau
  const X = new Map(); for (let a = 0; a + 1 < net.xOff.length; a++) for (let k = net.xOff[a]; k < net.xOff[a + 1]; k++) X.set(`${a}>${net.xTo[k]}`, net.xMin[k]); for (const [k, v] of X) { const [a, b] = k.split('>'); assert.equal(X.get(`${b}>${a}`), v, k); }
});

test('sân ga: chỉ số có trong nguồn; không có dữ liệu thì trả null để app nhắc nhìn bảng', () => {
  for (const [v, [st, rows]] of Object.entries(net.meta.plat)) { assert.ok([0, 1, 2].includes(st)); assert.ok(+v < net.nNodes); for (const r of rows) for (const n of r[0]) assert.match(String(n), /^(\d{1,3}|[東西南北]側|特急ホーム)$/); }
  const r = go('Choshi.Choshi.Choshi', 'Choshi.Choshi.Tokawa'); assert.ok(r.ok); assert.equal(rides(cat(r, 'fastest'))[0].platform, null);
  const day = tt.day(1, true); let known = 0, all = 0; for (let p = 0; p < tt.P; p++) for (let q = day.tStart[p]; q < day.tStart[p + 1]; q++) for (let i = 0; i + 1 < tt.len[p]; i++) { const o = tt.pOff[p] + i; if (net.sta[tt.nodes[o] >> 1] === net.sta[tt.nodes[o + 1] >> 1]) continue; all++; if (trains.platform(day.ids[q], i)) known++; } assert.ok(known / all > .96, (known / all).toFixed(3));
});

/** Sân ga của mọi chuyến ngày thường ở một ga×tuyến×chiều, gom theo khoá do f đặt. */
function platsBy(stop, d, f) {
  const v = net.stopIx.get(stop) * 2 + d, day = tt.day(1, true), G = {};
  for (let x = tt.nOff[v]; x < tt.nOff[v + 1]; x++) { const p = tt.nPat[x], i = tt.nPos[x], o = tt.pOff[p]; let q = i - 1; while (q >= 0 && net.sta[tt.nodes[o + q] >> 1] === net.sta[v >> 1]) q--; const from = q >= 0 ? net.meta.ja[net.sta[tt.nodes[o + q] >> 1]] : ''; for (let z = day.tStart[p]; z < day.tStart[p + 1]; z++) { const P = trains.platform(day.ids[z], i); (G[f({ from, type: net.types[tt.legAt(day.ids[z], i).type].ja })] ||= new Set()).add(P ? P.nums.join('・') : '—'); } }
  return Object.fromEntries(Object.entries(G).map(([k, s]) => [k, [...s].join(' | ')]));
}
test('cùng tuyến cùng hướng nhưng tàu đến từ hai ngả thì vào hai sân khác nhau (練馬, 大宮, 笹塚, 代々木上原)', () => {
  const by = (s, d) => platsBy(s, d, x => x.from);
  const n = by('Seibu.Ikebukuro.Nerima', 0); assert.equal(n['新桜台'], '1'); assert.equal(n['桜台'], '2');
  const o = by('JR-East.ShonanShinjuku.Omiya', 1); assert.equal(o['土呂'], '3・4'); assert.equal(o['宮原'], '6');
  const k = by('Keio.Keio.Sasazuka', 0); assert.equal(k['新宿'], '1'); assert.equal(k['幡ヶ谷'], '2');
  const y = by('Odakyu.Odawara.YoyogiUehara', 0); assert.equal(y['代々木八幡'], '1'); assert.equal(y['代々木公園'], '2');
});

test('sân ga theo loại tàu: 急行 không lẫn với 快速急行 (西武新宿, 池袋, 東武 池袋)', () => {
  const by = (s, d) => platsBy(s, d, x => x.type);
  const a = by('Seibu.Shinjuku.SeibuShinjuku', 0); assert.equal(a['急行'], '3'); assert.equal(a['各駅停車'], '1');
  const b = by('Seibu.Ikebukuro.Ikebukuro', 0); assert.equal(b['各駅停車'], '2・3'); assert.equal(b['急行'], '5'); assert.equal(b['特急'], '特急ホーム');
  const c = by('Tobu.Tojo.Ikebukuro', 0); assert.equal(c['普通'], '4'); assert.equal(c['急行'], '2');
});

test('số sân lấy từ bảng hiện hành, không từ bảng cũ, không lẫn Shinkansen (北千住, 調布, 東京, 品川)', () => {
  const all = (s, d) => [...new Set(net.meta.plat[net.stopIx.get(s) * 2 + d][1].flatMap(r => r[0]))].sort().join();
  assert.equal(all('Keio.Keio.Chofu', 0), '1,2'); assert.equal(all('Keio.Keio.Chofu', 1), '3,4'); assert.equal(all('TokyoMetro.Hibiya.KitaSenju', 1), '6,7'); assert.equal(all('Tobu.TobuSkytree.KitaSenju', 1), '3,4');
  for (const s of ['JR-East.Takasaki.Tokyo', 'JR-East.Utsunomiya.Tokyo', 'JR-East.Yokosuka.Tokyo', 'JR-East.Yokosuka.Shinagawa', 'JR-East.Takasaki.Takasaki']) for (const d of [0, 1]) for (const r of net.meta.plat[net.stopIx.get(s) * 2 + d]?.[1] || []) for (const n of r[0]) assert.ok(+n < (s.endsWith('Tokyo') ? 14 : s.endsWith('Takasaki') ? 9 : 16), `${s} sân ${n}`);
});
