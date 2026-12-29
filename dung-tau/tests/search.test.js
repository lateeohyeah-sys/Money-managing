// Tìm ga và địa điểm: chữ Hán, hiragana, katakana, La-tinh, Việt, gõ sai, gõ tắt, địa chỉ, quán nhỏ. Không dùng mạng.
// Phép đo lớn (hơn 3.600 câu) nằm ở tests/measure-places.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { core } from './kit.mjs';
import { kanaRoma } from '../js/engine/text.js';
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

test('cửa hàng đã tra địa chỉ: gõ tên Nhật hay tên Anh như trên Google Maps đều ra đúng chỗ đó đầu tiên', async () => {
  const S = await core.search(), dist = (a, b) => Math.hypot((a.lat - b[3]) * 111000, (a.lon - b[4]) * 90200), bare = (n, me) => S.pl.shops.some(x => x !== me && [x[0], ...x[1]].some(y => y.toLowerCase().startsWith(n.toLowerCase())));
  assert.ok(S.pl.shops.length >= 40);
  for (const s of S.pl.shops) for (const n of [s[0], ...s[1]]) { const r = await core.find(n, HOME), at = s[6] && r.list[0], hit = at ? at.kind === 'sta' && at.ja === '秋葉原' && at.inside?.gate === 'JR' : bare(n, s) ? r.list.slice(0, 8).some(x => dist(x, s) < 60) : dist(r.list[0], s) < 60; assert.ok(hit, `${n}: ${r.list.slice(0, 3).map(x => x.name || x.ja).join(' | ')}`); assert.equal(r.weak, false, n); }
  for (const [q, re] of [['SHEEP（シープ）', /SHEEP ラフォーレ原宿/], ['COYSEIO PARCO SHIBUYA', /COYSEIO/], ['Meltmoa 新大久保店', /Melt moa/], ['ローストビーフ大野 原宿店', /ローストビーフ大野 原宿/], ['HARBS 有楽町', /HARBS ルミネ有楽町/], ['Junie Moon 原宿', /Junie Moon 原宿/], ['TAKIYA Tea & Yogurt', /TAKIYA/], ['Laforet Harajuku', /^ラフォーレ原宿/]]) assert.match((await top(q)).name, re, q);
  const H = (await find('HARBS')).filter(x => /harbs/i.test(x.name)); assert.ok(H.length >= 6 && new Set(H.map(x => x.name)).size >= 6, 'các chi nhánh HARBS phải phân biệt được bằng tên');
});

test('địa chỉ chép từ Google Maps: tiếng Nhật, tiếng Anh, giao diện tiếng Việt đều ra đúng khu, có mạng thì ra đúng số nhà', async () => {
  const asked = [], fetchJson = async u => { const q = decodeURIComponent(u.split('q=')[1]); asked.push(q); return q.includes('神宮前') ? [{ geometry: { coordinates: [139.70862, 35.66937] }, properties: { title: '東京都渋谷区神宮前四丁目２５番３号' } }] : [{ geometry: { coordinates: [139.7, 35.6] }, properties: { title: '東京都渋谷区恵比寿西二丁目' } }]; };
  const S = await core.search(), get = async (q, on) => { core.json = fetchJson; return core.find(q, { ...HOME, online: on }); };
  for (const q of ['4 Chome-25-3 Jingumae, Shibuya, Tokyo 150-0001', '4-chōme-25-3 Jingūmae, Shibuya, Tokyo 150-0001, Japan', 'Nhật Bản, 〒150-0001 Tokyo, Shibuya, Jingumae, 4-chōme−25−3 AG神宮前 1A', '日本、〒150-0001 東京都渋谷区神宮前４丁目２５−３ AG神宮前 1A', 'Junie Moon\n4 Chome-25-3 Jingumae, Shibuya, Tokyo 150-0001', 'Junie Moon 4 Chome-25-3 Jingumae, Shibuya, Tokyo 150-0001 https://maps.app.goo.gl/abc']) {
    const off = await get(q, false); assert.deepEqual(off.list.map(x => [x.kind, x.name]), [['town', '渋谷区神宮前4丁目']], q); assert.equal(off.near, true, 'chưa tra được số nhà thì phải nói');
    const on = await get(q, true); assert.equal(on.list.length, 1); assert.equal(on.list[0].name, '渋谷区神宮前四丁目25番3号', q); assert.equal(on.near, false); assert.equal(asked.at(-1), '東京都渋谷区神宮前4丁目25-3');
  }
  const other = await get('1 Chome-15-8 Ebisunishi, Shibuya, Tokyo 150-0021', true); assert.deepEqual(other.list.map(x => x.name), ['渋谷区恵比寿西1丁目'], 'máy tra trả về chỗ khác thì không nhận'); assert.equal(other.near, true);
  for (const [q, ask] of [['4-3 Sarugakucho, Shibuya, Tokyo 150-0033', '東京都渋谷区猿楽町4-3'], ['Shibuya Parco 15-1 Udagawacho, Shibuya, Tokyo 150-0042', '東京都渋谷区宇田川町15-1'], ['4 Chome-6-3 Kichijoji Honcho, Musashino, Tokyo 180-0004', '東京都武蔵野市吉祥寺本町4丁目6-3'], ['4 Chome-5-5 Taito, Taito City, Tokyo 110-0016', '東京都台東区台東4丁目5-5'], ['2 Chome-2-1 Minatomirai, Nishi Ward, Yokohama, Kanagawa 220-0012', '神奈川県横浜市西区みなとみらい2丁目2-1'], ['1 Chome-4-1 Hanakawado, Taito City, Tokyo 111-0033', '東京都台東区花川戸1丁目4-1'], ['1-1 Maihama, Urayasu, Chiba 279-0031', '千葉県浦安市舞浜1-1']]) assert.equal(S.postal(q)?.ask, ask, q);
  for (const q of ['Shibuya Parco', '109 Shibuya', 'HARBS Tokyo Midtown', '3 Bikinokoneko Ikebukuro', '365 Sakaba Ikebukuro', '1 chome', 'từ ikebukuro đến shinjuku', '東京都']) assert.equal(S.postal(q), null, q + ' không phải địa chỉ');
  const lost = await get('5 Chome-1-1 Khongcotenay, Shibuya, Tokyo 150-9999', false); assert.equal(lost.list.length, 0, 'không nhận ra khu thì nói không có, không đưa ga Tokyo');
});

test('địa chỉ kiểu La-tinh: mọi khu phố của 23 quận Tokyo đọc ngược lại đúng', async () => {
  const S = await core.search(); await S.loadTowns(); S.postal('1-1 Maihama, Urayasu, Chiba 279-0031'); const T = S.towns, C = T.meta.cities, R = new Map(); for (const [k, L] of S._kana) for (const i of L) if (!R.has(i)) R.set(i, k.split('|')[1]);
  let n = 0; T.list.forEach((x, i) => { const c = C[T.city[i]]; if (c[0] !== '東京都' || !/区$/.test(c[1])) return; const no = x.match(/(\d+)丁目$/)?.[1], q = `${no ? no + ' Chome-3-2' : '3-2'} ${R.get(i)}, ${kanaRoma(c[4]).replace(/ku$/, '')} City, Tokyo 100-0001`; n++; assert.equal(S.postal(q)?.ask, `東京都${c[1]}${x}3-2`, q); }); assert.ok(n > 3000, n);
});

test('nơi có toạ độ cãi lại địa chỉ: đi theo địa chỉ tới đúng khu phố và nói là chưa chắc', async () => {
  // ga có trong tên chi nhánh; trước đây kho gốc ghim chúng cách đó từ 2 tới 14 km
  for (const [q, sta, town] of [['Tamayose 東急プラザ渋谷店', '渋谷', '渋谷区道玄坂1丁目'], ['シャトレーゼ 雪が谷大塚店', '雪が谷大塚', '大田区南雪谷1丁目'], ['牛繁 - ぎゅうしげ西葛西店', '西葛西', '江戸川区西葛西6丁目']]) {
    const x = (await core.find(q, HOME)).list.find(x => x.doubt !== undefined); assert.equal(x?.doubt, town, q); assert.equal(x.near.ja, sta, q); assert.ok(x.near.m < 700, q);
  }
  for (const q of ['Afternoon Tea LOVE&TABLE ルミネ新宿', 'Shibuya Parco', 'Iyoshi Cola', 'JOHN\'S ICE CREAM']) assert.equal((await find(q))[0].doubt, undefined, q + ' chắc chỗ thì không báo');
  const S = await core.search(); assert.ok(S.doubt.size > 10000 && S.doubt.size < 30000); let odd = 0, n = 0; // mã tính trong app phải khớp mã do pipeline ghi
  for (let i = 0; i < 1536; i += 48) { const X = await S.shard(`poi/s/${i.toString(16).padStart(3, '0')}.bin.gz`, true); n += X.n; odd += X.odd.size; for (const [k, [c, t]] of X.odd) if (t) assert.ok(c && t && Math.abs(X.lat[k] - 35.8) < 2, X.names[k]); } assert.ok(odd / n > .005 && odd / n < .03, `${odd}/${n}`);
});

test('chỉ trùng một chữ thì không được đưa nơi nổi tiếng lên đầu, và phải nói là tên gần giống', async () => {
  for (const [q, no] of [['stussy harajuku', /竹下通り/], ['cosme tokyo', /東京タワー|国立/], ['Tokyo Banana', /東京タワー/], ['chiikawa land', /よみうりランド/], ['kinji harajuku', /竹下通り/], ['beams harajuku', /竹下通り/]]) assert.doesNotMatch((await top(q)).name || '', no, q);
  for (const q of ['WORLD BREAKFAST ALLDAY 銀座', 'qwerty shop']) assert.equal((await core.find(q, HOME)).weak, true, q);
  for (const q of ['スタバ 渋谷', 'uniqlo ginza', 'tokyo tower', 'ramen shibuya', 'narimasu', 'ueno park', '神宮前4丁目', 'nhà thuốc ueno', 'ichiran shinjuku']) assert.equal((await core.find(q, HOME)).weak, false, q);
});
test('kiểu gõ lắt léo mà vẫn phải ra đúng ga: nhà ga sân bay, cửa ra, chữ đệm bỏ bớt, tên lóng, chữ Trung, cả câu nói thường', async () => {
  for (const [q, ja] of [['Narita T2', '空港第2ビル'], ['narita terminal 3', '空港第2ビル'], ['narita t1', '成田空港'], ['成田空港 第2ターミナル', '空港第2ビル'], ['sân bay narita nhà ga 1', '成田空港'], ['haneda t3', '羽田空港第3ターミナル'], ['sân bay haneda quốc tế', '羽田空港第3ターミナル'], ['羽田空港国際線', '羽田空港第3ターミナル'],
    ['新宿駅東口', '新宿'], ['shinjuku east exit', '新宿'], ['ga shinjuku lối ra phía đông', '新宿'], ['新宿三丁目 e2', '新宿三丁目'], ['渋谷駅ハチ公口', '渋谷'], ['明治神宮前 2番出口', '明治神宮前'], ['新宿西口', '新宿西口'], ['川口', '川口'], ['溝の口', '溝の口'],
    ['四谷', '四ツ谷'], ['市谷', '市ケ谷'], ['虎門', '虎ノ門'], ['お茶の水', '御茶ノ水'], ['akiba', '秋葉原'], ['シモキタ', '下北沢'], ['yurakucho line', '有楽町'], ['东京站', '東京'], ['银座', '銀座'], ['淺草', '浅草'],
    ['đi đến ga shinjuku lúc 8h', '新宿'], ['làm sao để đến shibuya', '渋谷'], ['muốn ra sân bay narita', '成田空港'], ['đi tàu mấy giờ tới ginza', '銀座'], ['渋谷 新宿', '新宿']]) { const r = await core.find(q, HOME), x = r.list[0]; assert.ok(x?.kind === 'sta' && x.ja === ja && !r.weak, `${q}: ${x?.ja || x?.name}${r.weak ? ' (yếu)' : ''}`); }
  for (const q of ['（35.6586，139.7454）', 'geo:35.6586,139.7454?z=17', 'N35.6586 E139.7454', 'lat: 35.6586, lng: 139.7454']) { const x = await top(q); assert.ok(x.kind === 'point' && x.lat === 35.6586 && x.lon === 139.7454, q); }
  assert.match((await top('吉祥寺 井の頭公園')).name || '', /井の頭公園/); assert.match((await top('laforet')).name, /ラフォーレ原宿/); assert.match((await top('đi mua đồ ở don quijote shibuya')).name, /ドン・キホーテ/); assert.match((await top('すし京辰 第2ターミナル')).name, /すし京辰/);
});
test('ga 地下鉄X mà quanh đó không có ga X: gõ X là ra ga ấy, không phải ga trùng tên ở tỉnh xa; có cả hai thì ga đúng tên đứng trước', async () => {
  const S = await core.search(), n = core.net; let k = 0; for (let s = 0; s < n.nSta; s++) { const x = n.meta.ja[s]; if (!/^地下鉄/.test(x) || !core.live(s)) continue; const w = x.replace(/^地下鉄/, ''), twin = [...Array(n.nSta).keys()].some(o => n.meta.ja[o] === w && core.live(o) && Math.hypot(n.sLat[o] - n.sLat[s], n.sLon[o] - n.sLon[s]) < .03), L = (await core.find(w, { limit: 8, online: false })).list; k++; assert.equal(L[0].ja, twin ? w : x, w); assert.ok(L.some(y => y.ja === x)); } assert.ok(k >= 2 && S);
});
test('thủy cung, sở thú: chỉ ra thủy cung và sở thú thật, gần đứng trước; gõ đúng tên một nơi thì nơi đó đứng trước chỗ chỉ na ná', async () => {
  const AT = { ...HOME, lat: 35.7776, lon: 139.6312 }, names = async q => (await core.find(q, AT)).list.slice(0, 6).map(x => x.name || x.ja);
  for (const q of ['thủy cung', 'aquarium', '水族館', 'thủy cung gần đây']) { const L = await names(q); assert.match(L[0], /サンシャイン水族館/, q); for (const n of L) assert.match(n, /水族|アクアパーク|シーパラダイス|シーワールド/, q); }
  for (const q of ['sở thú', 'zoo', '動物園']) { const L = await names(q); assert.ok(L.some(n => /上野動物園/.test(n)), q); for (const n of L) assert.match(n, /動物|自然文化園|ズーラシア/, q); }
  assert.match((await names('水族館 品川'))[0], /アクアパーク品川/); assert.match((await names('動物園 横浜'))[0], /野毛山動物園/); assert.match((await names('khu vui chơi'))[0], /スタジオツアー/);
  for (const [q, re] of [['サンシャイン水族館', /^サンシャイン水族館/], ['thủy cung sunshine', /^サンシャイン水族館/], ['アクアパーク品川', /アクアパーク品川/], ['しながわ水族館', /^しながわ水族館/], ['カワスイ', /川崎水族館/], ['ueno zoo', /^上野動物園/],
    ['富岡八幡宮', /^富岡八幡宮/], ['鶴岡八幡宮', /^鶴岡八幡宮/], ['御岳山', /^御岳山/], ['御嶽山', /^御嶽山/], ['KITTE', /^KITTE/], ['ミヤシタパーク', /^MIYASHITA PARK/], ['アキバカルチャーズゾーン', /^AKIBAカルチャーズZONE/], ['銀座シックス', /^GINZA SIX/], ['東京都庁展望室', /^東京都庁/],
    ['プラネタリウム満天', /プラネタリウム 満天/], ['アンパンマンミュージアム', /^横浜アンパンマンこどもミュージアム/], ['深川不動堂', /^深川不動尊/], ['昭和記念公園', /^国営昭和記念公園/]]) assert.match((await names(q))[0], re, q);
});
