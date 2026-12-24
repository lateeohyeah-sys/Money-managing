// Tìm ga và địa điểm: chữ Hán, hiragana, katakana, La-tinh, Việt, gõ sai, gõ tắt, địa chỉ, quán nhỏ. Không dùng mạng.
// Phép đo lớn (hơn 3.600 câu) nằm ở tests/measure-places.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { core } from './kit.mjs';
import { load, loadSearch } from './load.mjs';

const HOME = { lat: 35.7746, lon: 139.6327, limit: 8, online: false }, UENO = { ...HOME, lat: 35.7138, lon: 139.7773 };
const find = async (q, ctx = HOME) => (await core.find(q, ctx)).list, top = async (q, ctx) => (await find(q, ctx))[0];

test('ga: mọi cách viết ra cùng một ga', async () => {
  for (const q of ['飯田橋', '飯田橋駅', 'いいだばし', 'イイダバシ', 'iidabashi', 'Iidabashi Station', 'ga Iidabashi', 'iidabasi', 'IIDABASHI']) { const x = await top(q); assert.equal(x.kind, 'sta', q); assert.equal(x.ja, '飯田橋', q); }
  for (const [q, ja] of [['shinjuku', '新宿'], ['しぶや', '渋谷'], ['市が谷', '市ケ谷'], ['市ヶ谷', '市ケ谷'], ['ōmiya', '大宮'], ['oomiya', '大宮'], ['tokyo', '東京'], ['Tōkyō', '東京'], ['shin-yokohama', '新横浜'], ['shin yokohama', '新横浜']]) assert.equal((await top(q)).ja, ja, q);
});

test('gõ sai một chữ vẫn ra; gõ dở thì gợi ý ngay', async () => {
  for (const [q, ja] of [['shinjku', '新宿'], ['ikebukro', '池袋'], ['takadanobba', '高田馬場'], ['kichijoij', '吉祥寺'], ['akihabra', '秋葉原']]) assert.equal((await top(q)).ja, ja, q);
  const q = await core.quick('naka', HOME); assert.ok(q.length > 3); assert.ok(q.every(x => x.kind === 'sta' || x.name));
  assert.ok((await find('ikebu')).some(x => x.ja === '池袋'));
});

test('hai ga gần tên: cả 成増 (東武) lẫn 地下鉄成増 (Metro) đều hiện để khách chọn đúng', async () => { const L = (await find('narimasu')).slice(0, 3).map(x => x.ja); assert.ok(L.includes('成増') && L.includes('地下鉄成増'), L.join()); assert.equal((await top('地下鉄成増')).ja, '地下鉄成増'); });

test('nơi nổi tiếng: gõ tiếng Nhật, Anh hay Việt đều ra đúng chỗ', async () => {
  const near = (x, lat, lon) => Math.hypot((x.lat - lat) * 111, (x.lon - lon) * 90) < .6;
  for (const q of ['東京タワー', 'Tokyo Tower', 'tháp Tokyo', 'thap tokyo']) assert.ok(near(await top(q), 35.6586, 139.7454), q); for (const q of ['上野動物園', 'Ueno Zoo', 'sở thú Ueno']) assert.ok(near(await top(q), 35.7165, 139.7713), q);
  assert.ok((await find('sân bay Haneda')).slice(0, 3).every(x => /羽田空港/.test(x.ja || x.name)));
});

test('loại địa điểm bằng ba thứ tiếng: ra nơi gần chỗ đang đứng nhất', async () => {
  for (const [q, cat] of [['コンビニ', 'convenience'], ['cửa hàng tiện lợi', 'convenience'], ['hospital', 'hospital'], ['bệnh viện', 'hospital'], ['siêu thị', 'supermarket'], ['スーパー', 'supermarket'], ['pharmacy', 'drugstore'], ['khách sạn', 'hotel']]) {
    const L = (await find(q, UENO)).slice(0, 5); assert.ok(L.length >= 3, q); assert.ok(L.filter(x => x.cat === cat).length >= 3, `${q}: ${L.map(x => x.cat)}`); const d = Math.hypot((L[0].lat - UENO.lat) * 111, (L[0].lon - UENO.lon) * 90); assert.ok(d < 1.5, `${q} cách ${d.toFixed(1)} km`);
  }
});

test('chuỗi cửa hàng: chi nhánh gần trước; thêm tên khu thì ra đúng khu', async () => {
  const a = await find('ローソン', UENO), d = x => Math.hypot((x.lat - UENO.lat) * 111, (x.lon - UENO.lon) * 90); assert.ok(d(a[0]) < 1.5 && /ローソン|Lawson/i.test(a[0].name));
  const names = new Set(a.map(x => `${x.lat.toFixed(4)},${x.lon.toFixed(4)}`)); assert.equal(names.size, a.length, 'không lặp cùng một chỗ');
  const b = await find('スターバックス 横浜市', HOME); assert.ok(b.slice(0, 3).some(x => /横浜市/.test(x.city || '')), b.slice(0, 3).map(x => x.city).join());
});

test('địa chỉ tới 丁目 tìm được không cần mạng, viết số kiểu nào cũng được', async () => {
  for (const q of ['東京都板橋区成増1丁目', '板橋区成増一丁目', '板橋区成増１丁目', '成増1-1']) { const x = (await find(q)).slice(0, 3).find(y => /成増/.test(y.name || y.ja || '')); assert.ok(x, q); assert.ok(Math.hypot((x.lat - 35.777) * 111, (x.lon - 139.632) * 90) < 1.6, q); }
});

test('tra địa chỉ qua mạng: kết quả khớp lên đầu, kết quả lạc đề xuống dưới, máy tra lỗi thì vẫn có kết quả trên máy', async () => {
  const S = loadSearch(await load()), item = (title, lon, lat) => ({ geometry: { coordinates: [lon, lat], type: 'Point' }, properties: { title } }), ask = (q, R) => S.find(q, { ...HOME, online: true, fetchJson: async u => { assert.match(u, /^https:\/\/msearch\.gsi\.go\.jp\/address-search\/AddressSearch\?q=/); if (R instanceof Error) throw R; return R; } });
  const ok = await ask('東京都千代田区九段南1-6', [item('東京都千代田区九段南一丁目６番', 139.7528, 35.6938)]); assert.equal(ok.list[0].name, '千代田区九段南一丁目6番');
  const off = await ask('板橋区成増3丁目', [item('東京都千代田区九段南一丁目６番', 139.7528, 35.6938)]); assert.match(off.list[0].name, /成増/); const err = await ask('板橋区成増3丁目', new Error('mất mạng')); assert.match(err.list[0].name, /成増/);
});

test('tên ga viết bằng chữ hiếm: gõ chữ thường dùng vẫn ra (麹町 → 麴町)', async () => { for (const [q, ja] of [['麹町', '麴町'], ['麴町', '麴町'], ['鴬谷', '鶯谷'], ['薮塚', '藪塚'], ['篭原', '籠原'], ['市ヶ谷', '市ケ谷'], ['自由ヶ丘', '自由が丘']]) { assert.equal((await top(q)).ja, ja, q); assert.equal((await core.quick(q, HOME))[0]?.ja, ja, q + ' (gợi ý ngay)'); } });

test('tên gọi tắt và một phần tên của nơi nổi tiếng; chuỗi cửa hàng thì chi nhánh gần đứng trước', async () => {
  for (const [q, re] of [['ディズニーランド', /東京ディズニーランド/], ['disneyland', /東京ディズニーランド/], ['アメ横', /アメヤ横丁/], ['ベトナム大使館', /ベトナム社会主義共和国大使館/], ['スカイツリー', /スカイツリー/]]) assert.match((await top(q)).name || (await top(q)).ja, re, q);
  for (const q of ['業務スーパー', 'ニトリ', 'ドンキ', 'ダイソー', '松屋']) { const L = (await find(q)).slice(0, 4), d = L.map(x => x.dist); assert.ok(L.length === 4 && d.every((x, i) => !i || x >= d[i - 1] - 1500), `${q}: ${d}`); }
});

test('câu nói tự nhiên: bỏ chữ thừa quanh tên chỗ; câu có hai ga thì ra cả hai', async () => {
  for (const [q, ja] of [['đi shibuya', '渋谷'], ['tới ga tokyo', '東京'], ['về narimasu', '成増'], ['cách đi asakusa', '浅草'], ['渋谷に行きたい', '渋谷'], ['池袋へ', '池袋'], ['go to ueno', '上野'], ['😀池袋', '池袋'], ['池袋😀', '池袋']]) assert.equal((await top(q)).ja, ja, q);
  for (const q of ['từ ikebukuro đến shinjuku', 'ikebukuro → shinjuku', '池袋から新宿', '池袋駅から新宿駅まで', 'ikebukuro to shinjuku', 'ikebukuro - shinjuku']) { assert.deepEqual((await find(q)).map(x => x.ja), ['新宿', '池袋'], q); assert.deepEqual((await find(q, { ...HOME, w: 'from' })).map(x => x.ja), ['池袋', '新宿'], q); }
  for (const [q, ja] of [['tokorozawa', '所沢'], ['toda', '戸田'], ['tsukiji', '築地'], ['totsuka', '戸塚'], ['denenchofu', '田園調布']]) assert.equal((await top(q)).ja, ja, q + ': không được cắt nhầm đầu tên');
});

test('đồ dán vào: đường dẫn Google Maps, toạ độ mọi kiểu, chữ rất dài', async () => {
  const S = await core.search(), at = async q => { const x = await top(q); return [x.kind, +x.lat.toFixed(3), +x.lon.toFixed(3)]; };
  for (const q of ['35.7295,139.7109', '139.7109, 35.7295', '35°43\'46.2"N 139°42\'39.2"E', 'https://www.google.com/maps/@35.7295,139.7109,17z', 'https://maps.google.com/?q=35.7295,139.7109']) assert.deepEqual(await at(q), ['point', 35.73, 139.711], q);
  assert.equal((await top('https://www.google.com/maps/place/%E6%B1%A0%E8%A2%8B%E9%A7%85/')).ja, '池袋'); assert.equal((await top('成増駅 https://maps.app.goo.gl/abc')).ja, '成増');
  const s = await core.find('https://maps.app.goo.gl/abc123', HOME); assert.equal(s.list.length, 0); assert.equal(s.link, true, 'đường dẫn rút gọn: nói rõ là không mở được');
  await S.find('新宿', HOME); const t = performance.now(); await core.find('新宿 '.repeat(300), HOME); await core.find('a'.repeat(5000), HOME); assert.ok(performance.now() - t < 800, 'chữ dài không làm đứng máy');
});

test('loại chỗ và chuỗi cửa hàng: không đưa chỗ sai loại, không nhận nhầm tên ngắn, ngoài vùng thì nói thẳng', async () => {
  for (const q of ['nhà thuốc ueno', '薬局 上野']) { const L = (await find(q)).slice(0, 6).map(x => x.name); assert.ok(L.every(n => /薬|ドラッグ|drug|くすり|ファーマ|マツモト|アインズ|コクミン|スギ|ウエルシア|トモズ|ココカラ|サンドラ|pharm/i.test(n)), `${q}: ${L.join(' | ')}`); }
  const m = (await find('siêu thị gần đây')).slice(0, 3); assert.ok(m.every(x => x.cat === 'supermarket' && x.dist < 1500), m.map(x => x.name).join()); assert.ok(!(await find('gu ikebukuro')).slice(0, 2).some(x => /gucci|gua|ジュ/i.test(x.name || '')));
  assert.match((await top('ヨドバシ')).name, /ヨドバシカメラ/); assert.equal((await top('núi phú sĩ')).ja, '富士山'); assert.match((await top('bệnh viện đại học tokyo')).name, /附属病院/); assert.ok((await find('trường nhật ngữ')).slice(0, 3).every(x => /日本語学校/.test(x.name)));
  for (const q of ['osaka', '大阪', 'kyoto', '京都', 'sapporo']) assert.equal((await core.find(q, HOME)).outside, true, q); for (const q of ['shinjuku', '高田馬場', 'narita', 'takasaki']) assert.equal((await core.find(q, HOME)).outside, false, q);
});

test('chữ vô nghĩa thì trả lời không có, không bịa', async () => { assert.equal((await find('qzxwvkjhqq')).length, 0); assert.equal((await find('   ')).length, 0); });
