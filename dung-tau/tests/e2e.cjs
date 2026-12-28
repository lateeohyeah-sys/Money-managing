// Kiểm thử đầu-cuối Đúng Tàu trên Chromium giả lập iPhone 13.
// Chạy từ thư mục gốc của dự án: node dung-tau/tests/e2e.cjs [tên phần…]
// Script tự mở máy chủ tĩnh (python3) trên 127.0.0.1, phục vụ dưới /Money-managing/ như GitHub Pages.
// Không ra mạng thật: mọi yêu cầu ra ngoài bị chặn, trừ câu trả lời giả cho phần tra địa chỉ và đường đi bộ.
//  duong     gõ tên ga, xem ba lựa chọn, mở chi tiết (LÊN TÀU NÀY / ĐỪNG LÊN), đi hết chế độ ở ga, nút quay lại;
//  gio       đến trước giờ, tàu đầu, tàu cuối, sau nửa đêm, chuyến trước/sau, công tắc Yūrakuchō nhớ qua lần mở sau;
//  cach-chon bật ưu tiên Yūrakuchō thì không bị đẩy sang tàu Tōjō; đường phải đi bộ dài không được chọn và luôn có nhãn;
//  noi       tìm quán, địa chỉ, loại địa điểm, tiếng Việt, vị trí hiện tại, chọn trên bản đồ, yêu thích;
//  offline   service worker thật: mất mạng vẫn mở, tìm đường, xem bản đồ; tải sẵn địa điểm rồi tìm quán khi mất mạng;
//  cai-dat   vé tháng, tuỳ chọn, ngôn ngữ, xoá dữ liệu, dữ liệu hỏng, thẻ cách cài lên màn hình chính;
//  doi-tau   đường có đổi tàu cùng sân (ga 御茶ノ水): xem chi tiết rồi đi từng bước, không khối nào đè lên khối khác;
//  de-quen   để quên app tới hôm sau, lỡ chuyến rồi lên chuyến sau, màn kết quả và chi tiết cũ, ngày ngoài đợt giờ tàu;
//  pin       chế độ ở ga: 3 phút không chạm thì thôi giữ sáng màn hình, chạm lại thì giữ tiếp;
//  bam-loan  bấm, gõ, quay lại lung tung ở bốn múi giờ, địa chỉ trang hỏng: không trắng, không lỗi, không chữ lạ;
//  man-hinh  mọi màn hình ở máy nhỏ, máy lớn, sáng, tối, ba thứ tiếng: không tràn ngang, đủ tương phản, nút đủ to;
//  vi-yen    máy còn Ví Yên bản cũ (mặc định git c879401 = 1.2.2, chưa biết thư mục dung-tau/), rồi bản hiện tại được
//            phát hành lên cùng địa chỉ: mở thẳng Đúng Tàu hay mở Ví Yên trước đều phải vào được.
// Biến môi trường: OLD_VI_YEN (mã git của bản cũ), SHOTS (thư mục lưu ảnh chụp, tuỳ chọn).
const { chromium, devices } = require('playwright'); const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os'), net = require('net');

const ROOT = path.resolve(__dirname, '..', '..'), SUB = 'Money-managing/', OLD = process.env.OLD_VI_YEN || 'c879401', SHOTS = process.env.SHOTS || '';
const versionOf = d => fs.readFileSync(path.join(ROOT, d, 'js', 'version.js'), 'utf8').match(/APP_VERSION = '([^']+)'/)[1], VI_YEN = versionOf('.');
let failures = 0; const servers = [];

const freePort = () => new Promise((res, rej) => { const s = net.createServer(); s.on('error', rej); s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => res(port)); }); });
async function serve(dir) {
  const port = await freePort(), url = `http://127.0.0.1:${port}/`; servers.push(spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dir], { stdio: 'ignore' }));
  for (let i = 0; i < 100; i++) { try { await fetch(url); return url; } catch { await new Promise(r => setTimeout(r, 100)); } } throw new Error(`Không mở được máy chủ thử cho ${dir}`);
}
const copyProject = (src, dest) => fs.cpSync(src, dest, { recursive: true, force: true, filter: p => !path.relative(src, p).split(path.sep).some(s => s === '.git' || s === 'node_modules' || s === 'dist') });
const archive = (rev, dest) => { fs.mkdirSync(dest, { recursive: true }); execSync(`git -C "${ROOT}" archive ${rev} | tar -x -C "${dest}"`, { stdio: ['ignore', 'ignore', 'pipe'] }); };

// ---------- Điện thoại ----------
const T0 = '2026-12-23T08:20:00+09:00'; // thứ Tư, giờ đi làm
async function phone(browser, origin, { time = T0, store = null, stub = true, ...opts } = {}) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, locale: 'vi-VN', timezoneId: 'Asia/Tokyo', serviceWorkers: 'block', geolocation: { latitude: 35.7772, longitude: 139.6318 }, permissions: ['geolocation'], ...opts });
  const external = [], errors = [], shells = [];
  if (stub) await ctx.route(u => !u.href.startsWith(origin) && /^https?:/.test(u.protocol), r => {
    const u = r.request().url(); external.push(u);
    if (u.startsWith('https://msearch.gsi.go.jp/')) return r.fulfill({ json: [{ geometry: { coordinates: [139.7528, 35.6938], type: 'Point' }, type: 'Feature', properties: { addressCode: '', title: '東京都千代田区九段南一丁目６番' } }], headers: { 'access-control-allow-origin': '*' } });
    if (u.startsWith('https://routing.openstreetmap.de/')) { const c = u.match(/\/foot\/([\d.,;-]+)\?/)[1].split(';').map(x => x.split(',').map(Number)); return r.fulfill({ json: { routes: [{ distance: 321, geometry: { type: 'LineString', coordinates: c } }] }, headers: { 'access-control-allow-origin': '*' } }); }
    return r.abort();
  });
  if (store) await ctx.addInitScript(s => { if (location.protocol !== 'about:' && !localStorage.getItem('dung-tau.v1')) localStorage.setItem('dung-tau.v1', JSON.stringify(s)); }, store);
  const page = await ctx.newPage(); browser.pages = [...(browser.pages || []), page]; if (time) await page.clock.install({ time: new Date(time) });
  page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('pageerror', e => errors.push(e.stack || e.message));
  page.on('domcontentloaded', async () => shells.push(await page.evaluate(() => document.documentElement.dataset.app || 'vi-yen').catch(() => '?')));
  return { ctx, page, errors, external, shells, base: `${origin}${SUB}dung-tau/` };
}
const realErrors = e => e.filter(x => !/Failed to load resource|Failed to fetch dynamically imported module|module script|net::ERR_/i.test(x));
async function until(page, fn, arg, timeout = 8000) { const end = Date.now() + timeout; for (;;) { const v = await page.evaluate(fn, arg); if (v) return v; if (Date.now() > end) throw new Error(`chờ quá ${timeout} ms: ${String(fn).slice(0, 120)}`); await new Promise(r => setTimeout(r, 60)); } }
const home = (page, timeout = 20000) => page.waitForSelector('html[data-app="dung-tau"] .home .form', { timeout }), text = (page, sel) => page.locator(sel).first().innerText(), texts = (page, sel) => page.locator(sel).allInnerTexts();
const noOverflowX = page => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const shot = async (page, name, full) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: !!full, timeout: 10000 }).catch(() => {}); };
const N = { id: 'TokyoMetro.Yurakucho.ChikatetsuNarimasu', ja: '地下鉄成増', en: 'Chikatetsu-narimasu' }, I = { id: 'TokyoMetro.Yurakucho.Iidabashi', ja: '飯田橋', en: 'Iidabashi' }, YK = { id: 'Tokyu.Toyoko.Yokohama', ja: '横浜', en: 'Yokohama' };
const Q = (f, t, m = 'now', d, n) => encodeURIComponent(JSON.stringify({ f, t, m, ...(m !== 'now' ? { d, n } : {}) }));
/** Gõ vào ô tìm rồi chọn dòng có tên khớp. */
async function choose(page, which, q, name) {
  await page.click(`.fields .field >> nth=${which === 'from' ? 0 : 1}`); await page.waitForSelector('.picker .q'); await page.fill('.picker .q', q);
  const row = page.locator('.results .rowbtn').filter({ hasText: name || q }).first(); await row.waitFor({ timeout: 10000 }); await row.click(); await home(page);
}

const PARTS = {
  async duong({ ok, browser, origin }) {
    const p = await phone(browser, origin), { page } = p; await page.goto(p.base); await home(page); await page.waitForSelector('.pass .deps li');
    ok(/¥0|0¥|0 ¥/.test(await text(page, '.pass .free')) && /地下鉄成増[\s\S]*飯田橋/.test(await text(page, '.pass .pr')), 'Mở app là thấy vé tháng 地下鉄成増 → 飯田橋, 0 yên');
    const d0 = await text(page, '.pass .deps li'); ok(/8:2\d|8:3\d/.test(d0) && /新木場|豊洲/.test(d0), `Chuyến gần nhất sau 8:20: ${d0.replace(/\s+/g, ' ')}`);
    await page.click('.home .btn.pri.big'); ok(!(await page.evaluate(() => document.querySelector('#toast').hidden)), 'Chưa chọn ga mà bấm tìm: app nhắc, không lỗi');
    await choose(page, 'from', 'iidabashi', '飯田橋'); await choose(page, 'to', 'kawagoeshi', '川越市'); await shot(page, 'duong-1');
    await page.click('.home .btn.pri.big'); await page.waitForSelector('.route'); const tags = (await texts(page, '.route .tag')).map(x => x.trim());
    ok(new Set(tags).size === 3 && tags.length === 3, `Đủ ba lựa chọn: ${tags.join(', ')} trên ${await page.locator('.route').count()} thẻ`); ok((await text(page, '.trade')).length > 20, 'Có câu so sánh được mất giữa ba lựa chọn'); await shot(page, 'duong-2', true);
    const card = await text(page, '.route'); ok(/¥/.test(card) && /\d+:\d\d/.test(card) && /番線|Sân/.test(card), 'Thẻ có giá, giờ, sân ga'); ok(await page.locator('.route .dl').count() === await page.locator('.route').count(), 'Thẻ nào cũng có giờ muộn nhất phải đi');
    // tới thẳng Kawagoeshi bằng tàu chạy thẳng Yūrakuchō → Tōbu Tōjō: chỉ lên tàu đi xa hơn Wakōshi
    const y = page.locator('.route').filter({ hasText: '有楽町線' }).first(); await (await y.count() ? y : page.locator('.route').first()).locator('.more').click(); await page.waitForSelector('.panel.yes');
    const yes = await text(page, '.panel.yes'), no = await text(page, '.panel.no'); ok(/和光市/.test(yes) && /川越市/.test(yes) && !/新木場|小手指/.test(yes), `LÊN: ${yes.replace(/\s+/g, ' ').slice(0, 120)}`); ok(/小手指|石神井公園|保谷|飯能|所沢|清瀬/.test(no) && /西武/.test(no), `ĐỪNG LÊN (tàu rẽ sang tuyến Seibu): ${no.replace(/\s+/g, ' ').slice(0, 140)}`);
    ok(await page.evaluate(() => { const c = s => getComputedStyle(document.querySelector(s)).borderLeftColor + getComputedStyle(document.querySelector(s)).borderColor + getComputedStyle(document.querySelector(s)).backgroundColor; return c('.panel.yes') !== c('.panel.no'); }), 'Hai khung lên / đừng lên khác màu'); await shot(page, 'duong-3', true);
    // chế độ ở ga: đi từng bước tới lúc xong
    await page.click('.acts .btn.pri'); await page.waitForSelector('.bmf'); const seen = []; for (let i = 0; i < 14; i++) { seen.push(await page.evaluate(() => (document.querySelector('.bmp') ? 'chờ tàu' : document.querySelector('.bmo') ? 'trên tàu' : document.querySelector('.bmc.done') ? 'xong' : document.querySelector('.bmc') ? 'đi bộ/đổi tàu' : '?'))); if (seen.at(-1) === 'chờ tàu') ok(await page.locator('.panel.yes li').count() > 0 && await page.locator('.live li.ok').count() > 0, `Ở ga: có ga cuối cần tìm (${(await texts(page, '.panel.yes .dest')).slice(0, 3).join(', ').replace(/\s+/g, ' ')}) và bảng tàu sắp tới`); if (seen.at(-1) === 'xong') break; const cur = () => [...document.querySelectorAll('.prog i')].findIndex(x => x.classList.contains('cur')), c0 = await page.evaluate(cur); await page.click('.bmf .btn.pri'); await until(page, x => { const c = [...document.querySelectorAll('.prog i')].findIndex(y => y.classList.contains('cur')); return c >= 0 && c !== x; }, c0); }
    ok(seen.at(-1) === 'xong' && seen.includes('chờ tàu') && seen.includes('trên tàu') && !seen.includes('?'), `Đi hết các bước ở ga: ${seen.join(' → ')}`);
    await page.click('.bmf .ibtn'); await page.waitForSelector('.bmo, .bmp, .bmc:not(.done)'); ok(true, 'Bấm lùi một bước được'); await page.click('.bmh .ibtn'); await page.waitForSelector('.det .tl'); await page.goBack(); await page.waitForSelector('.route'); await page.goBack(); await home(page); ok(/飯田橋[\s\S]*川越市/.test(await text(page, '.fields')), 'Quay lại ba lần về màn hình chính, hai ga vẫn còn');
    // xem trước cho hôm khác: danh sách bắt đầu quanh chuyến của mình; loại tàu đậu sân khác thì ghi rõ sân
    await page.goto('about:blank'); await page.goto(`${p.base}#/ga?q=${Q({ id: 'Tobu.Tojo.Ikebukuro', ja: '池袋', en: 'Ikebukuro' }, { id: 'Tobu.Tojo.Kawagoe', ja: '川越', en: 'Kawagoe' }, 'depart', '2026-12-26', 600)}&k=*`); await page.waitForSelector('.live .mine'); const live = await text(page, '.live'); ok(await page.locator('.live li').nth(0).locator('b').first().innerText() >= '9:5' && !/còn \d{3,} phút/.test(live), `Xem trước cho thứ Bảy: tàu đầu danh sách ${(await text(page, '.live li b'))}, không đếm phút`); ok(await page.locator('.panel.yes .offp').count() > 0, `Tàu lên được mà đậu sân khác: ghi rõ (${(await texts(page, '.panel.yes .ty')).slice(0, 3).join(' | ').replace(/\s+/g, ' ')})`);
    // JR → Metro → JR: phần tiền vé phải nói giá thật có thể thấp hơn; đường không như vậy thì không nói
    const KM = { id: 'JR-East.JobanLocal.Kameari', ja: '亀有', en: 'Kameari' }, SJ = { id: 'JR-East.Yamanote.Shinjuku', ja: '新宿', en: 'Shinjuku' }, note = async (a, b) => { await page.goto('about:blank'); await page.goto(`${p.base}#/kq?q=${Q(a, b, 'depart', '2027-01-08', 480)}`); await page.waitForSelector('.route'); const out = []; for (let i = 0; i < await page.locator('.route').count(); i++) { await page.locator('.route .more').nth(i).click(); await page.waitForSelector('.det .tl'); const t = await text(page, '.det'); out.push([(t.match(/JR東日本 [^\n]* → /g) || []).length, /giá thật có thể thấp hơn/.test(t)]); await page.goBack(); await page.waitForSelector('.route'); } return out; };
    const th = await note(KM, SJ), no2 = await note(N, I); ok(th.some(x => x[1]) && !no2.some(x => x[1]), `JR → Metro → JR có ghi chú giá vé: ${th.filter(x => x[1]).length}/${th.length} đường; đường chỉ đi Metro thì không`);
    // chặng nhiều lần đổi tàu: mỗi chặng đều có hai khung
    // giữa 下高井戸 và 松原: đi bộ thêm 200 m tới 京王線 thì rẻ hơn 128 yên hoặc hơn nữa, cùng giờ tới. Chọn, ghi rõ, và vẫn giữ đường ít đi bộ
    await page.goto('about:blank'); await page.goto(`${p.base}#/kq?q=${Q({ name: '甲州街道', lat: 35.6623, lon: 139.6394 }, { id: 'TokyoMetro.Hibiya.Hibiya', ja: '日比谷', en: 'Hibiya' }, 'depart', '2026-12-25', 689)}`); await page.waitForSelector('.route'); const near = page.locator('.others ~ .route'); ok(await page.locator('.route .tag.longWalk').count() > 0 && await near.count() === 1 && /^Ít đi bộ hơn/.test((await near.innerText()).trim()) && /đi bộ bớt \d+ m/.test(await near.innerText()), `Đường đi bộ dài đáng chọn thì chọn và ghi rõ; đường ít đi bộ nằm ở "Cách khác": ${(await near.allInnerTexts()).map(x => x.replace(/\s+/g, ' ').slice(0, 60)).join(' | ')}`);
    await page.goto('about:blank');
    await page.goto(`${p.base}#/kq?q=${Q(N, { id: 'Enoden.Enoden.Enoshima', ja: '江ノ島', en: 'Enoshima' })}`); await page.waitForSelector('.route'); await page.locator('.route .more').first().click(); await page.waitForSelector('.panel.yes'); const nr = await page.locator('.tl .ride, .tl .rd').count(), ny = await page.locator('.panel.yes').count(); ok(ny >= 2, `Đường nhiều chặng: ${ny} khung LÊN TÀU NÀY cho ${nr || ny} chặng, ${await page.locator('.change').count()} lần đổi tàu`);
    return p;
  },

  async gio({ ok, browser, origin }) {
    const p = await phone(browser, origin), { page } = p, open = async q => { await page.goto('about:blank'); await page.goto(`${p.base}#/kq?q=${q}`); await page.waitForSelector('.route, .empty', { timeout: 20000 }); }, times = async () => (await texts(page, '.route .time')).map(x => x.match(/(\d+:\d\d) → (\d+:\d\d)/).slice(1, 3)), m = x => { const [a, b] = x.split(':').map(Number); return a * 60 + b; };
    await open(Q(N, YK, 'arrive', '2026-12-26', 720)); let L = await times(); ok(L.length && L.every(x => m(x[1]) <= 720), `Đến trước 12:00 thứ Bảy: ${L.map(x => x.join('→')).join(', ')}`); ok(/Thứ Bảy|thứ Bảy|T7/.test(await text(page, '.rbody')), 'Nói rõ đang dùng giờ tàu thứ Bảy');
    await open(Q(N, YK, 'first', '2026-12-24')); L = await times(); ok(L.every(x => m(x[0]) >= 270 && m(x[0]) < 330), `Tàu đầu ngày: ${L.map(x => x.join('→')).join(', ')}`);
    await open(Q(I, N, 'last', '2026-12-23')); L = await times(); ok(L.some(x => m(x[1]) < 120 || m(x[1]) > 1440), `Tàu cuối về tới sau nửa đêm: ${L.map(x => x.join('→')).join(', ')}`); await shot(page, 'gio-cuoi', true);
    await open(Q(YK, N, 'depart', '2026-12-24', 160)); ok(await page.locator('.empty').count() || (await times()).every(x => m(x[0]) >= 160), 'Hỏi lúc 2:40 sáng: không bịa tàu đêm'); if (await page.locator('.empty .btn.pri').count()) { await page.click('.empty .btn.pri'); await page.waitForSelector('.route'); ok(true, 'Bấm "xem tàu đầu ngày" ra kết quả'); }
    // chuyến trước, chuyến sau
    // so mọi thẻ chứ không chỉ thẻ đầu: thẻ rẻ nhất có thể giữ nguyên chuyến trong khi thẻ nhanh nhất đổi chuyến
    const all = () => [...document.querySelectorAll('.route .time')].map(x => x.innerText).join('|'), press = async i => { const was = await page.evaluate(all); await page.locator('.shift .btn').nth(i).click(); await until(page, x => { const y = [...document.querySelectorAll('.route .time')].map(z => z.innerText).join('|'); return y && y !== x; }, was); return times(); }, early = L => Math.min(...L.map(x => m(x[0])));
    await open(Q(N, I, 'depart', '2026-12-23', 600)); const a = await times(), b = await press(1), c = await press(0); ok(early(b) > early(a) && early(c) < early(b), `Chuyến sau rồi chuyến trước: ${[a, b, c].map(L => L.map(x => x[0]).join(', ')).join(' → ')}`);
    // hỏi lúc 23:59 rồi bấm chuyến sau: qua ngày mới vẫn đúng
    await open(Q(I, N, 'depart', '2026-12-23', 1430)); if (await page.locator('.route').count()) { await page.locator('.shift .btn').nth(1).click(); await page.waitForTimeout(300); await page.waitForSelector('.route, .empty'); ok(true, `Bấm chuyến sau quanh nửa đêm không lỗi (${(await texts(page, '.route .time, .empty p'))[0].replace(/\s+/g, ' ')})`); }
    // công tắc ưu tiên tuyến Yūrakuchō
    await page.goto(p.base); await home(page); const sw = page.locator('.home .ytoggle .toggle'); ok(await sw.getAttribute('aria-checked') === 'false', 'Công tắc Yūrakuchō nằm ngay màn hình chính, lúc đầu tắt'); await sw.click(); await page.reload(); await home(page); ok(await page.locator('.home .ytoggle .toggle').getAttribute('aria-checked') === 'true', 'Bật rồi mở lại app: vẫn bật');
    await open(Q(N, { name: '銀座三越', lat: 35.6714, lon: 139.7656, city: '中央区' }, 'depart', '2026-12-23', 540)); ok(await page.locator('.route .yb').count() > 0, 'Đang bật: có đường đi tuyến Yūrakuchō'); const on = (await texts(page, '.route .note')).join(' '); await page.locator('.ytoggle.slim .toggle').click(); await page.waitForSelector('.route'); ok(await page.locator('.ytoggle.slim .toggle').getAttribute('aria-checked') === 'false', `Tắt ngay ở trang kết quả được (lúc bật app giải thích: ${on.replace(/\s+/g, ' ').slice(0, 110) || 'không cần đánh đổi gì'})`);
    // địa chỉ trang hỏng
    await page.goto('about:blank'); await page.goto(`${p.base}#/kq?q=%7Bhong`); await home(page); ok(true, 'Địa chỉ trang hỏng: về màn hình chính'); await page.goto('about:blank'); await page.goto(`${p.base}#/duong?q=${Q(N, I)}&k=khong-co`); await page.waitForSelector('.route'); ok(true, 'Đường đã hết hạn: mở lại danh sách kết quả'); return p;
  },

  async 'cach-chon'({ ok, browser, origin }) {
    const p = await phone(browser, origin, { store: { lang: 'vi', prefY: true } }), { page } = p, open = async q => { await page.goto('about:blank'); await page.goto(`${p.base}#/kq?q=${q}`); await page.waitForSelector('.route, .empty', { timeout: 20000 }); }, FAR = /Phải đi bộ dài/;
    await open(Q(N, { id: 'JR-East.JobanRapid.KitaSenju', ja: '北千住', en: 'Kita-Senju' }, 'first', '2026-12-24')); let L = await texts(page, '.route'); ok(L.length && L.every(x => /有楽町線/.test(x) && !/東上線/.test(x)), `Bật ưu tiên, 地下鉄成増 → 北千住 chuyến đầu: ${L.length} thẻ đều đi Yūrakuchō, không thẻ nào đi Tōjō`); await shot(page, 'chon-1', true);
    const KD = Q(N, { id: 'TokyoMetro.Tozai.Kudanshita', ja: '九段下', en: 'Kudanshita' }, 'depart', '2026-12-23', 600), main = '.rbody > .route:not(.others ~ .route)', more = '.others ~ .route';
    await open(KD); const A = await texts(page, main), B = await texts(page, more); ok(A.length && A.every(x => !FAR.test(x)), `地下鉄成増 → 九段下: ${A.length} thẻ được chọn, không thẻ nào bắt đi bộ dài`); ok(B.length === 1 && FAR.test(B[0]) && /Phải đi bộ dài từ ga 飯田橋: (\d{3} m|1,\d km)/.test(B[0]), `Đi bộ 飯田橋 → 九段下 chỉ nằm ở "Cách khác", có nhãn: ${(B[0] || '').split('\n').find(x => /Phải đi bộ dài từ/.test(x)) || '?'}`); await shot(page, 'chon-2', true);
    await page.locator(more).first().locator('.more').click(); await page.waitForSelector('.det .tl'); ok(FAR.test(await text(page, '.det')), 'Trang chi tiết cũng ghi phải đi bộ dài'); await shot(page, 'chon-3', true);
    await page.click('.acts .btn.pri'); await page.waitForSelector('.bmf'); let said = false; for (let i = 0; i < 8 && !said; i++) { said = FAR.test(await text(page, '#view')); if (await page.locator('.bmc.done').count()) break; if (!said) { await page.click('.bmf .btn.pri'); await page.waitForTimeout(80); } } ok(said, 'Chế độ ở ga cũng ghi phải đi bộ dài');
    await open(Q({ id: 'JR-East.Yamanote.Ueno', ja: '上野', en: 'Ueno' }, { id: 'JR-East.Tokaido.Odawara', ja: '小田原', en: 'Odawara' }, 'depart', '2026-12-23', 660)); await page.locator('.route').filter({ hasText: 'Nhanh nhất' }).first().locator('.more').click(); await page.waitForSelector('.det .tl'); ok(/Bảng ở ga có thể ghi 上野東京ライン/.test((await text(page, '.det')).replace(/\s+/g, ' ')), '上野 → 小田原: ghi thêm tên trên bảng là 上野東京ライン');
    await page.goto('about:blank'); await page.goto(`${p.base}#/caidat`); await page.waitForSelector('.segline'); const row = page.locator('.set .seg').filter({ hasText: '800' }).last(); await row.locator('button').filter({ hasText: /^1.?000|^1 km/ }).first().click(); await open(KD); ok(!(await texts(page, '.route')).some(x => FAR.test(x)), 'Đặt "đi bộ dài" từ 1 km: đoạn 飯田橋 → 九段下 không còn bị coi là dài');
    // gần quá thì đi bộ còn nhanh hơn chờ tàu: nói ngay ở đầu trang, và không nói thêm chuyện "đi bộ dài"
    await open(Q({ id: 'TokyoMetro.Ginza.Ginza', ja: '銀座', en: 'Ginza' }, { id: 'Toei.Asakusa.HigashiGinza', ja: '東銀座', en: 'Higashi-ginza' }, 'depart', '2026-12-25', 1440)); const top = (await text(page, '.rbody')).replace(/\s+/g, ' '); ok(/^Đi bộ luôn còn nhanh hơn: \d phút/.test(top.trim()) && !/Nếu chịu đi bộ dài/.test(top), `銀座 → 東銀座 lúc nửa đêm: ${top.trim().slice(0, 48)}`);
    // hỏi theo giờ tới: câu so sánh nói theo giờ RA KHỎI NHÀ và khớp với giờ ghi trên thẻ
    let said2 = 0; for (const [b, t] of [[{ id: 'JR-East.Yamanote.Okachimachi', ja: '御徒町', en: 'Okachimachi' }, 779], [{ id: 'JR-East.KeihinTohokuNegishi.ShinKoyasu', ja: '新子安', en: 'Shin-Koyasu' }, 1025], [{ id: 'JR-East.Yamanote.Shinagawa', ja: '品川', en: 'Shinagawa' }, 560]]) {
      await open(Q(N, b, 'arrive', '2026-12-23', t)); const w = (await text(page, '.trade')).replace(/\s+/g, ' '), C = (await texts(page, main)).map(x => ({ x, dep: (([, h, m]) => h * 60 + +m)(x.match(/(\d+):(\d\d)\s*→/)) })), of = k => C.find(c => c.x.split('¥')[0].includes(k)); ok(!/(tới (muộn|sớm)|chậm|nhanh) hơn \d+ (phút|giờ)/.test(w), `Hỏi giờ tới ở ${b.ja}: so giờ đi, không so giờ tới`);
      const m = w.match(/Nhanh nhất được đi muộn hơn (?:(\d+) giờ ?)?(?:(\d+) phút)?/); if (m) { said2++; const d = (m[1] | 0) * 60 + (m[2] | 0); ok(of('Nhanh nhất').dep - of('Rẻ nhất').dep === d, `"${m[0]}" đúng với giờ đi trên hai thẻ`); }
    } ok(said2 > 0, `Có ${said2} lần so được`);
    await open(Q({ name: 'Gần ga', lat: 35.7062, lon: 139.7452 }, I)); ok(/đi bộ thẳng/.test(await text(page, '.empty')), `Hai chỗ gần nhau: ${(await text(page, '.empty')).replace(/\s+/g, ' ')}`);
    return p;
  },

  async noi({ ok, browser, origin }) {
    const p = await phone(browser, origin), { page } = p; await page.goto(p.base); await home(page);
    const list = async q => { await page.fill('.picker .q', q); await until(page, x => document.querySelector('.pbody').dataset.q === x, q, 10000); return (await texts(page, '.results li .rn')).map(x => x.replace(/\s+/g, ' ')); };
    await page.click('.fields .field >> nth=1'); await page.waitForSelector('.picker .q'); ok(await page.evaluate(() => document.activeElement?.classList.contains('q')), 'Mở ô tìm là gõ được ngay');
    let L = await list('tháp tokyo'); ok(/東京タワー/.test(L[0]), `"tháp tokyo" → ${L[0]}`); L = await list('siêu thị'); ok(L.length >= 5, `"siêu thị" → ${L.slice(0, 3).join(' / ')}`); L = await list('ローソン 成増'); ok(/ローソン/.test(L[0]), `"ローソン 成増" → ${L[0]}`);
    L = await list('板橋区成増3丁目'); ok(/成増/.test(L[0]), `Địa chỉ → ${L[0]}`); L = await list('東京都千代田区九段南1-6'); ok(p.external.some(u => u.startsWith('https://msearch.gsi.go.jp/')), `Địa chỉ tới số nhà: hỏi 国土地理院 → ${L[0]}`); L = await list('qzxwvkj'); ok(!L.length && /bản đồ/i.test(await text(page, '.pbody')), 'Không có thì nói không có, mời chọn trên bản đồ');
    L = await list('1 Chome-6 Kudanminami, Chiyoda City, Tokyo 102-0074'); ok(L.length === 1 && /九段南/.test(L[0]), `Địa chỉ chép từ Google Maps → ${L[0]}`); L = await list('4 Chome-25-3 Jingumae, Shibuya, Tokyo 150-0001'); ok(L.length === 1 && /神宮前4丁目/.test(L[0]) && /số nhà/.test(await text(page, '.pbody')), 'Máy tra trả về chỗ khác thì chỉ tới khu phố và nói rõ');
    L = await list('WORLD BREAKFAST ALLDAY 銀座'); ok(/gần giống/.test(await text(page, '.pbody')), 'Không có chỗ đúng tên thì ghi rõ là tên gần giống'); L = await list('HARBS 渋谷'); ok(/HARBS/.test(L[0]) && !/gần giống/.test(await text(page, '.pbody')), `"HARBS 渋谷" → ${L[0]}`); L = await list('Milk Shop Luck Akihabara'); ok(/秋葉原/.test(L[0]) && /trong ga này/.test(await text(page, '.results li')), 'Quán nằm trong ga: chỉ tới ga và nói rõ'); L = await list('シャトレーゼ 雪が谷大塚店'); ok(/Chưa chắc vị trí\. App chỉ tới giữa khu 大田区南雪谷1丁目/.test((await text(page, '.pbody')).replace(/\s+/g, ' ')), 'Vị trí cãi lại địa chỉ: nói app chỉ tới khu nào');
    await page.fill('.picker .q', ''); await page.click('.quick .rowbtn >> nth=0'); await home(page); ok(/Vị trí|vị trí/.test(await text(page, '.fields .field >> nth=1')), 'Dùng vị trí hiện tại');
    // chọn trên bản đồ, nền bản đồ không tải được
    await page.click('.fields .field >> nth=1'); await page.click('.quick .rowbtn >> nth=1'); await page.waitForSelector('.mapinfo .btn.pri', { timeout: 20000 }); await page.waitForSelector('.mapinfo li'); await shot(page, 'noi-bando'); const box = await page.locator('.mapbox').boundingBox(); await page.mouse.move(box.x + 200, box.y + 200); await page.mouse.down(); await page.mouse.move(box.x + 120, box.y + 120, { steps: 6 }); await page.mouse.up(); await page.waitForTimeout(500); await page.click('.mapinfo .btn.pri'); await home(page); ok(/điểm|Điểm/i.test(await text(page, '.fields .field >> nth=1')), `Chọn điểm trên bản đồ khi nền bản đồ không tải được: ${(await text(page, '.fields .field >> nth=1')).replace(/\s+/g, ' ')}`);
    // yêu thích, gần đây
    await page.click('.fields .field >> nth=1'); await page.fill('.picker .q', '上野動物園'); await page.locator('.results li').filter({ hasText: '上野動物園' }).first().locator('.fav').click(); await page.locator('.results .rowbtn').first().click(); await home(page); await page.reload(); await home(page); ok((await texts(page, '.chips .chip')).some(x => /上野動物園/.test(x)), 'Nơi yêu thích còn sau khi mở lại');
    await choose(page, 'from', '成増', '地下鉄成増'); await page.locator('.chips .chip').first().click(); await page.waitForSelector('.route'); const txt = await text(page, '.rbody'); ok(/đi bộ/i.test(txt), 'Từ ga tới sở thú: tính cả đoạn đi bộ'); await page.locator('.route .more').first().click(); await page.waitForSelector('.tl'); ok(await page.locator('.walkrow').count() >= 1, `Đoạn cuối: ${(await text(page, '.walkrow')).replace(/\s+/g, ' ')}`); await page.locator('.acts .btn').nth(1).click(); await page.waitForSelector('.mapbox .mk', { timeout: 20000 }); await until(page, () => /OSRM/.test(document.querySelector('.mapinfo').innerText)); ok(true, 'Bản đồ đường đi: tuyến, ga và đường đi bộ thật (OSRM)'); await shot(page, 'noi-duong');
    const priv = p.external.filter(u => !/^https:\/\/(msearch\.gsi\.go\.jp|tiles\.openfreemap\.org|routing\.openstreetmap\.de)\//.test(u)); ok(!priv.length, `Chỉ hỏi ba nơi đã nêu trong Cài đặt${priv.length ? ': ' + priv[0] : ''}`);
    await page.goto(`${p.base}#/caidat`); for (const i of [0, 1, 2]) await page.locator('.set .card').filter({ has: page.locator('.link') }).last().locator('.toggle').nth(i).click(); p.external.length = 0; await page.goto('about:blank'); await page.goto(`${p.base}#/tim?w=to`); await page.waitForSelector('.picker .q'); await list('東京都千代田区九段南1-6'); await page.goto(`${p.base}#/bando?w=to`); await page.waitForSelector('.mapinfo .btn.pri', { timeout: 20000 }); ok(!p.external.length, 'Tắt ba mục mạng trong Cài đặt: không gửi gì ra ngoài'); return p;
  },

  async offline({ ok, browser, origin }) {
    const p = await phone(browser, origin, { serviceWorkers: 'allow', time: null }), { page, ctx } = p, base = p.base; await page.goto(base); await home(page, 30000); await until(page, () => navigator.serviceWorker.ready.then(r => !!r.active), null, 40000); await page.reload(); await home(page); ok((await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL || '')).endsWith('/dung-tau/sw.js'), 'Service worker của app đang chạy');
    await ctx.setOffline(true); await page.reload(); await home(page); ok(true, 'Mất mạng: app vẫn mở'); ok(await page.locator('.offline').isVisible(), 'Có dòng báo đang mất mạng');
    await page.goto(`${base}#/kq?q=${Q(N, YK, 'depart', '2026-12-24', 540)}`); await page.waitForSelector('.route'); await page.locator('.route .more').first().click(); await page.waitForSelector('.panel.yes'); ok(true, 'Mất mạng: tìm đường, xem tàu nên lên bình thường'); await page.locator('.acts .btn').nth(1).click(); await page.waitForSelector('.mapbox .mk', { timeout: 20000 }); ok(true, 'Mất mạng: bản đồ tuyến vẫn vẽ được'); await page.goto(`${base}#/gio?id=${I.id}`); await page.waitForSelector('.ttd li, .ttbody .hint'); ok(true, 'Mất mạng: bảng giờ của ga vẫn xem được');
    await page.goto(`${base}#/tim?w=to`); await page.fill('.picker .q', 'スターバックス 池袋'); await until(page, () => document.querySelector('.pbody').dataset.q === 'スターバックス 池袋'); const miss = await text(page, '.pbody'); ok(/mạng/i.test(miss), 'Chưa tải địa điểm mà mất mạng: nói rõ là do mạng');
    await ctx.setOffline(false); await page.goto(`${base}#/caidat`); await page.waitForSelector('.meter'); const btn = page.locator('.meter + .btn'); const t = Date.now(); await btn.click(); await until(page, () => document.querySelector('.meter + .btn')?.disabled, null, 90000); ok(true, `Tải sẵn toàn bộ địa điểm xong trong ${Math.round((Date.now() - t) / 1000)} giây`);
    await ctx.setOffline(true); await page.goto('about:blank'); await page.goto(`${base}#/tim?w=to`); await page.waitForSelector('.picker .q'); await page.fill('.picker .q', 'スターバックス 池袋'); await until(page, () => document.querySelector('.pbody').dataset.q && /スターバックス|Starbucks/i.test(document.querySelector('.results')?.innerText || '')); ok(true, `Mất mạng vẫn tìm được quán: ${(await text(page, '.results li .rn')).replace(/\s+/g, ' ')}`);
    const keys = await page.evaluate(() => caches.keys()); ok(keys.every(k => k.startsWith('dung-tau-')), `Bộ nhớ đệm: ${keys.join(', ')}`); return p;
  },

  async 'cai-dat'({ ok, browser, origin }) {
    const p = await phone(browser, origin), { page } = p; await page.goto(`${p.base}#/caidat`); await page.waitForSelector('.segline'); ok(/12/.test(await text(page, '.set .card')), 'Vé tháng mặc định: 12 ga từ 地下鉄成増 tới 飯田橋');
    const sel = page.locator('.segline .two select'); await sel.nth(1).selectOption({ label: await sel.nth(1).locator('option').filter({ hasText: '有楽町' }).first().innerText() }); await until(page, () => /16/.test(document.querySelector('.set .card').innerText)); await page.goto('about:blank'); await page.goto(p.base); await home(page); await page.waitForSelector('.pass .deps'); ok(/有楽町/.test(await text(page, '.pass .pr')), 'Đổi vé tháng thành 地下鉄成増 ⇄ 有楽町: màn hình chính đổi theo');
    await page.goto(`${p.base}#/kq?q=${Q(N, { id: 'TokyoMetro.Yurakucho.Ichigaya', ja: '市ケ谷', en: 'Ichigaya' })}`); await page.waitForSelector('.route'); ok(/^0¥|¥0/.test((await text(page, '.route .fare')).trim()), 'Ga nằm trong vé tháng mới: 0 yên');
    await page.goto(`${p.base}#/caidat`); await page.waitForSelector('.segline'); await page.locator('.set .card .toggle').first().click(); await page.goto('about:blank'); await page.goto(`${p.base}#/kq?q=${Q(N, I)}`); await page.waitForSelector('.route'); ok(/252/.test(await text(page, '.route .fare')), 'Tắt vé tháng: 地下鉄成増 → 飯田橋 252 yên (IC)'); await page.goto(p.base); await home(page); ok(!(await page.locator('.pass').isVisible()), 'Tắt vé tháng: thẻ vé tháng ẩn đi');
    await page.goto(`${p.base}#/caidat`); await page.waitForSelector('.segline, .set .toggle'); await page.locator('.seg button').filter({ hasText: '日本語' }).click(); await until(page, () => document.documentElement.lang === 'ja'); await page.reload(); await page.waitForSelector('.set'); ok(/設定/.test(await text(page, '.bar h1')), 'Đổi sang tiếng Nhật, mở lại vẫn tiếng Nhật'); await page.locator('.seg button').filter({ hasText: 'English' }).click(); await until(page, () => document.documentElement.lang === 'en'); await page.locator('.seg button').filter({ hasText: 'Tiếng Việt' }).click(); await until(page, () => document.documentElement.lang === 'vi');
    await page.locator('.set .link').filter({ hasText: /Xo[áa]/ }).last().click(); await page.waitForSelector('dialog.ask'); await page.locator('dialog.ask .btn').first().click(); ok(!(await page.locator('dialog.ask').count()), 'Hỏi trước khi xoá, bấm huỷ thì thôi'); await page.locator('.set .link').filter({ hasText: /Xo[áa]/ }).last().click(); await page.locator('dialog.ask .btn.pri').click(); ok(await page.evaluate(() => JSON.parse(localStorage.getItem('dung-tau.v1')).hist.length === 0), 'Xoá lịch sử và nơi đã lưu');
    await page.goto(`${p.base}#/dulieu`); await page.waitForSelector('.cov', { state: 'attached' }); ok(/99/.test(await text(page, '.about')) && await page.locator('.cov li').count() === 179, 'Trang dữ liệu: đủ 179 tuyến, có số đo độ đúng');
    await page.evaluate(() => localStorage.setItem('dung-tau.v1', '{"lang":5,"pass":{"segs":"x"},"fav":{"a":1},"net":null}')); await page.goto('about:blank'); await page.goto(p.base); await home(page); ok(await page.locator('.pass').isVisible(), 'Dữ liệu trên máy hỏng: app vẫn mở với mặc định'); await page.evaluate(() => localStorage.setItem('dung-tau.v1', '{{{')); await page.goto('about:blank'); await page.goto(p.base); await home(page); ok(true, 'Dữ liệu không đọc được: vẫn mở');
    const q = await phone(browser, origin); await q.ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'standalone', { get: () => false, configurable: true }); Object.defineProperty(Navigator.prototype, 'maxTouchPoints', { get: () => 5, configurable: true }); }); await q.page.goto(q.base); await home(q.page); ok(await q.page.locator('.install').isVisible() && /màn hình/i.test(await text(q.page, '.install')), 'Mở bằng Safari trên iPhone: chỉ cách đưa ra màn hình chính'); await shot(q.page, 'cai'); const r = await phone(browser, origin); await r.ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'standalone', { get: () => true, configurable: true })); await r.page.goto(r.base); await home(r.page); ok(!(await r.page.locator('.install').isVisible()), 'Mở từ biểu tượng: không nhắc cài nữa'); p.errors.push(...q.errors, ...r.errors); await q.ctx.close(); await r.ctx.close(); return p;
  },

  async 'doi-tau'({ ok, browser, origin }) {
    const all = { errors: [], external: [] }, bad = [], how = new Set(); let n = 0; const over = page => page.evaluate(() => { // hai khối cạnh nhau trong cùng một khung mà đè lên nhau, hoặc khối lệch ra ngoài khung chứa nó
      const out = [], name = e => `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).trim().replace(/ +/g, '.')}`, box = e => e.getBoundingClientRect();
      for (const p of document.querySelectorAll('#view, #view *')) { if (p.closest('svg, [aria-hidden=true], .vh')) continue; const L = [...p.children].filter(e => { const s = getComputedStyle(e), r = box(e); return r.width > 1 && r.height > 1 && s.display !== 'inline' && !['fixed', 'sticky'].includes(s.position) && !e.closest('svg, [aria-hidden=true], .vh'); });
        for (let i = 1; i < L.length; i++) { const a = box(L[i - 1]), b = box(L[i]); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) out.push(`${name(L[i - 1])} đè ${name(L[i])}`); } }
      return out; });
    await Promise.all(['vi', 'ja', 'en'].map(async lang => { for (const width of [320, 390]) {
      const p = await phone(browser, origin, { viewport: { width, height: 740 }, store: { lang } }), { page } = p, look = async at => { n++; if (!(await noOverflowX(page))) bad.push(`${at}: tràn ngang`); bad.push(...(await over(page)).map(x => `${at}: ${x}`)); };
      await page.goto(`${p.base}#/kq?q=${Q(N, { id: 'JR-East.Keiyo.Maihama', ja: '舞浜', en: 'Maihama' }, 'depart', '2027-01-08', 480)}`); await page.waitForSelector('.route'); await page.locator('.route .more').first().click(); await page.waitForSelector('.panel.yes'); (await page.evaluate(() => [...document.querySelectorAll('.change')].map(e => e.className.split(' ')[1]))).forEach(x => how.add(x)); await look(`${lang}/${width} chi tiết`); if (lang === 'vi') await shot(page, `doi-tau-${width}`, true);
      await page.click('.acts .btn.pri'); await page.waitForSelector('.bmf'); for (let i = 0; i < 20; i++) { await look(`${lang}/${width} bước ${i + 1}`); if (lang === 'vi' && width === 390 && await page.locator('.bmc.cross').count()) await shot(page, 'doi-tau-o-ga'); if (await page.locator('.bmc.done').count()) break; await page.click('.bmf .btn.pri'); await page.waitForTimeout(80); }
      all.errors.push(...p.errors); all.external.push(...p.external); await p.ctx.close(); } }));
    ok(how.has('cross') && how.has('move'), `Đường thử có đủ kiểu đổi tàu: ${[...how].join(', ')}`); ok(!bad.length, `${n} lượt xem đường có đổi tàu: không khối nào đè lên nhau${bad.length ? `: ${[...new Set(bad)].slice(0, 10).join(' | ')}` : ''}`); return all;
  },

  async pin({ ok, browser, origin }) {
    const p = await phone(browser, origin), { page } = p; await page.goto(p.base); await page.waitForSelector('.pass .deps li');
    await page.evaluate(() => {
      window.held = 0;
      window.acs = [];
      const { AudioContext: AC } = window;
      window.AudioContext = class extends AC { constructor(...a) { super(...a); window.acs.push(this); } };
      const request = async () => { window.held++; let on = true; const l = new EventTarget(); l.release = async () => { if (on) { on = false; window.held--; l.dispatchEvent(new Event('release')); } }; return l; };
      Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
    });
    const held = async () => { await page.waitForTimeout(200); return page.evaluate(() => window.held); }; ok(await held() === 0, 'Màn chính: không giữ sáng');
    await page.click('.pass .pf .btn'); await page.waitForSelector('.panel.yes'); ok(await held() === 1, 'Chế độ ở ga: giữ sáng');
    await page.clock.fastForward('02:30'); ok(await held() === 1, 'Hai phút rưỡi: vẫn sáng'); await page.clock.fastForward('00:40'); ok(await held() === 0, 'Hơn ba phút không chạm: thôi giữ sáng');
    await page.click('.bmf .btn.pri'); await page.waitForSelector('.bmo'); ok(await held() === 1, 'Chạm lại: giữ sáng tiếp, sang đúng bước sau');
    await page.click('.bmh .iconbtn, .bmh button'); await page.waitForSelector('.pass .deps li'); ok(await held() === 0, 'Đóng: thôi giữ sáng'); await page.click('.home h2, .home'); ok(await held() === 0, 'Chạm ở màn chính: không giữ');
    return p;
  },
  async 'de-quen'({ ok, browser, origin }) {
    const p = await phone(browser, origin), { page } = p, tidy = async s => (await text(page, s)).replace(/\s+/g, ' '), next = async () => { await page.click('.bmf .btn.pri'); await page.waitForTimeout(250); }, station = async () => { await page.click('.pass .pf .btn'); await page.waitForSelector('.panel.yes'); }, first = async () => (await tidy('.pass .deps li')).match(/\d+:\d\d/)[0], mine = async () => (await tidy('.live li.mine')).match(/\d+:\d\d/)[0];
    await page.goto(p.base); await page.waitForSelector('.pass .deps li'); const a = await first(); await station(); ok(await mine() === a, `Thẻ vé tháng ghi ${a} thì chế độ ở ga cũng là chuyến ${a}`);
    // lỡ chuyến, lên chuyến sau
    await page.clock.fastForward('14:00'); await page.waitForTimeout(300); const b = await mine(); await next(); ok(b !== a && (await tidy('.ride-stops')).includes(b) && (await tidy('.took')).includes(a), `Lỡ chuyến ${a}, lên chuyến ${b}: màn trên tàu tính theo ${b} (${(await tidy('.bmo')).slice(0, 60)})`);
    await page.reload(); await page.waitForSelector('.bmo'); ok((await tidy('.ride-stops')).includes(b), 'Tải lại trang giữa đường vẫn đúng chuyến đang ngồi'); await page.click('.took button'); await page.waitForTimeout(200); ok((await tidy('.ride-stops')).includes(a) && !(await page.locator('.took').count()), `Bấm "mình ngồi tàu ${a}" thì tính lại theo ${a}`);
    // để nguyên màn hình tới hôm sau
    await page.clock.fastForward('23:50:00'); await until(page, () => /8:|9:/.test(document.querySelector('.live li')?.innerText || '')); ok(await page.locator('.live li').count() > 3 && await page.locator('.bmp').count() === 1, `Để quên tới hôm sau: tự về bước chờ tàu của hôm nay (${await mine()})`);
    await page.click('.bmh .iconbtn, .bmh button'); await page.waitForSelector('.pass .deps li'); await page.clock.fastForward('10:00:00'); await page.waitForTimeout(400); const c = await first(); await station(); ok(await mine() === c, `Chiều mở lại: thẻ ghi ${c}, chế độ ở ga cũng ${c}, không phải tàu buổi sáng`);
    // kết quả "đi ngay" và màn chi tiết để quên
    const dep = async () => (await tidy('.route .time')).match(/(\d+:\d\d) →/)[1]; await page.goto('about:blank'); await page.goto(`${p.base}#/kq?q=${Q(N, YK)}`); await page.waitForSelector('.route'); const d = await dep(); await page.clock.fastForward('25:00'); await until(page, x => !document.querySelector('.route .time')?.innerText.includes(x), d + ' →'); ok(!(await page.locator('.route .gone').count()), `Để quên màn kết quả 25 phút: ${d} đổi thành ${await dep()}, không còn tàu đã chạy`);
    await page.locator('.route .more').first().click(); await page.waitForSelector('.panel.yes'); ok(!(await page.locator('.gonebox').isVisible()), 'Vừa mở chi tiết: chưa có gì phải nhắc'); await page.clock.fastForward('20:00'); await page.waitForTimeout(300); ok(/đã chạy/.test(await tidy('.gonebox')), `Để quên màn chi tiết: ${await tidy('.gonebox p')}`); await shot(page, 'de-quen-chi-tiet'); await page.click('.gonebox .btn'); await page.waitForSelector('.route'); ok(!(await page.locator('.route .gone').count()), 'Bấm tìm lại thì ra tàu chưa chạy');
    await page.goto('about:blank'); await page.goto(`${p.base}#/kq?q=${Q(N, YK, 'depart', '2027-04-05', 600)}`); await page.waitForSelector('.route'); ok(/14\/3\/2026/.test(await tidy('.rev')), 'Hỏi ngày sau đợt đổi giờ tháng 3 tới: nói rõ giờ có thể khác'); await page.goto('about:blank'); await page.goto(`${p.base}#/kq?q=${Q(N, YK, 'depart', '2027-01-20', 600)}`); await page.waitForSelector('.route'); ok(!(await page.locator('.rev').count()), 'Ngày trong đợt giờ hiện tại thì không nhắc');
    return p;
  },

  async 'bam-loan'({ ok, browser, origin }) {
    const all = { errors: [], external: [] }, bad = new Set(), seen = new Set(); let steps = 0; const TEXT = ['shibuya', '池袋😀', 'từ narimasu đến ginza', '35.7,139.7', 'コンビニ', '%%%', '<b>x</b>', 'nhà thuốc', 'zzzzqqq', '新宿 新宿', 'https://maps.app.goo.gl/x'], BAD = ['#/kq?q=rac', '#/duong?q=%7B%7D&k=x', '#/ga?q=1&k=*', '#/gio?', '#/bando?w=xx', '#%%%', '#/tim', '#/ga?s=99'];
    await Promise.all([[1, T0], [2, '2026-12-24T23:58:00+09:00'], [3, '2027-01-01T02:55:00+09:00'], [4, '2026-12-26T17:05:00+09:00']].map(async ([seed, time]) => {
      let z = seed * 7919 + 13; const R = () => ((z = (z * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff), pick = a => a[Math.floor(R() * a.length)], p = await phone(browser, origin, { time, timezoneId: ['Asia/Tokyo', 'Asia/Ho_Chi_Minh', 'America/Los_Angeles', 'Pacific/Auckland'][seed - 1] }), { page } = p; page.setDefaultTimeout(2500); page.on('dialog', d => d.dismiss().catch(() => 0)); await page.goto(p.base); await home(page); const log = [];
      for (let i = 0; i < 90; i++) {
        steps++; const x = R(); let what = '';
        try {
          if (x < .7) { const el = page.locator('button, summary, input, select'), L = await el.evaluateAll(E => E.map((e, k) => { const r = e.getBoundingClientRect(); return { k, ok: r.width > 0 && r.height > 0 && !e.disabled, type: e.type, tag: e.tagName, t: (e.innerText || e.getAttribute('aria-label') || '').slice(0, 20) }; }).filter(e => e.ok)); const e = pick(L); what = `${e.tag}[${e.t}]`;
            if (e.type === 'search') await el.nth(e.k).fill(pick(TEXT)); else if (e.type === 'date') await el.nth(e.k).fill(pick(['2026-12-25', '2019-01-01', '2035-05-05', '2028-02-29', ''])); else if (e.type === 'time') await el.nth(e.k).fill(pick(['00:00', '02:59', '23:59', ''])); else { await el.nth(e.k).dispatchEvent('click'); if (R() < .2) await el.nth(e.k).dispatchEvent('click'); } }
          else if (x < .85) { what = 'quay lại'; await page.evaluate(() => { if ((history.state?.d || 0) > 0) history.back(); }); } else if (x < .93) { what = 'chờ'; await page.clock.fastForward(pick(['00:31', '20:00', '03:00:00'])); } else { what = pick(BAD); await page.evaluate(h => { location.hash = h; }, what); }
        } catch { /* nút vừa biến mất: bấm loạn thì có lúc trượt */ }
        log.push(what); await page.waitForTimeout(R() < .3 ? 5 : 90); const c = await page.evaluate(() => { const t = document.querySelector('#view').innerText, m = t.match(/.{0,20}\b(undefined|NaN|null|Infinity)\b.{0,20}|.{0,20}\[object.{0,20}|.{0,10}\{[a-z]\}.{0,20}/), W = document.documentElement; return { v: location.hash.split('?')[0], m: m && m[0].replace(/\s+/g, ' '), ov: W.scrollWidth > W.clientWidth, n: document.querySelector('#view').childElementCount }; }).catch(() => null); if (!c) continue; seen.add(c.v);
        if (c.m) bad.add(`chữ lạ "${c.m}" sau ${log.slice(-3).join(' → ')}`); if (c.ov) bad.add(`tràn ngang ở ${c.v}`); if (!c.n) { await page.waitForTimeout(900); if (await page.evaluate(() => !document.querySelector('#view').childElementCount)) bad.add(`màn hình trắng ở ${c.v}`); }
      }
      await page.goto('about:blank'); await page.goto(p.base); await home(page); all.errors.push(...p.errors); all.external.push(...p.external); await p.ctx.close(); }));
    ok(!bad.size, `${steps} lần bấm loạn ở bốn múi giờ, qua ${seen.size} màn hình: không trắng, không chữ lạ, không tràn, mở lại vẫn chạy${bad.size ? ': ' + [...bad].slice(0, 6).join(' | ') : ''}`); return all;
  },

  async 'man-hinh'({ ok, browser, origin }) {
    const all = { errors: [], external: [] }, bad = [], low = [], small = []; let n = 0; const combos = []; for (const lang of ['vi', 'ja', 'en']) for (const theme of ['light', 'dark']) for (const width of [320, 390, 844]) if (width !== 844 || lang === 'vi') combos.push([lang, theme, width]);
    const FAR = { id: 'JR-East.Joetsu.Minakami', ja: '水上', en: 'Minakami' }, SHOP = { name: 'ユニバーサル・スタジオのとても長い名前のレストラン渋谷店', lat: 35.6595, lon: 139.7005, city: '渋谷区' }, NIGHT = Q(YK, N, 'depart', '2026-12-24', 160);
    const S = [['', '.pass .deps'], ['#/tim?w=to', '.quick'], [`#/kq?q=${Q(N, SHOP, 'depart', '2026-12-23', 540)}`, '.route'], [`#/kq?q=${Q(N, FAR, 'depart', '2026-12-26', 480)}`, '.route'], [`#/kq?q=${NIGHT}`, '.route, .empty'], ['DETAIL', '.panel.yes'], ['STATION', '.bmf'], ['#/caidat', '.segline'], ['#/dulieu', '.cov'], [`#/gio?id=${I.id}`, '.ttd']];
    const run = async () => {
      for (let c; (c = combos.shift());) {
        const [lang, theme, width] = c, p = await phone(browser, origin, { colorScheme: theme, viewport: { width, height: width === 844 ? 390 : 740 }, store: { lang, prefY: true, fav: [N, SHOP], hist: [{ from: N, to: SHOP }], saved: [{ from: N, to: FAR }] } }), { page } = p; await page.goto(p.base); await home(page);
        for (const [hash, sel] of S) {
          if (hash === 'DETAIL') { await page.goto(`${p.base}#/kq?q=${Q(N, FAR, 'depart', '2026-12-26', 480)}`); await page.waitForSelector('.route'); await page.locator('.route .more').first().click(); } else if (hash === 'STATION') await page.click('.acts .btn.pri'); else await page.goto(p.base + hash);
          await page.waitForSelector(sel, { state: 'attached', timeout: 20000 }); await page.waitForTimeout(60); n++; const at = `${lang}/${theme}/${width} ${hash.slice(0, 9) || 'chính'}`; if (!(await noOverflowX(page))) bad.push(at);
          const r = await page.evaluate(() => { // tương phản chữ–nền và cỡ nút
            const lum = c => { const f = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; }, rgb = s => (s.match(/[\d.]+/g) || []).map(Number), out = { low: [], small: [] }, seen = new Set();
            const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), px = s => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = s; cv.fillRect(0, 0, 1, 1); return [...cv.getImageData(0, 0, 1, 1).data]; };
            const w = document.createTreeWalker(document.querySelector('#view'), NodeFilter.SHOW_TEXT); for (let t; (t = w.nextNode());) { const e = t.parentElement; if (!t.data.trim() || seen.has(e) || !e.offsetWidth || e.closest('.vh, option, [hidden], [disabled]')) continue; seen.add(e); const cs = getComputedStyle(e); let b = e, bg = null, img = false, op = 1; for (; b; b = b.parentElement) { const s = getComputedStyle(b); op *= +s.opacity; if (!bg) { if (s.backgroundImage !== 'none') img = true; const c = px(s.backgroundColor); if (c[3] > 250) bg = c; } } if (img || !bg) continue; const c = px(cs.color), k = c[3] / 255 * op, f = c.slice(0, 3).map((x, i) => x * k + bg[i] * (1 - k)), a = lum(f), d = lum(bg), q = (Math.max(a, d) + .05) / (Math.min(a, d) + .05), big = parseFloat(cs.fontSize) >= 24 || (parseFloat(cs.fontSize) >= 18.6 && +cs.fontWeight >= 700) || !!e.closest('.sl, .lcode, .mini, .bmp'); /* nhãn đậm trên màu của tuyến: mức 3 */ if (q < (big ? 3 : 4.5) - .02) out.low.push(`${q.toFixed(1)} "${t.data.trim().slice(0, 16)}" ${e.className || e.parentElement.className}`); }
            for (const b of document.querySelectorAll('#view button, #view a, #view select, #view input')) { const r = b.getBoundingClientRect(); if (r.width && (r.height < 32 || r.width < 32) && !b.closest('.vh') && b.tagName !== 'A') out.small.push(`${Math.round(r.width)}×${Math.round(r.height)} "${(b.innerText || b.getAttribute('aria-label') || '').slice(0, 20)}" ${b.className}`); } return out; });
          low.push(...r.low.map(x => `${at}: ${x}`)); small.push(...r.small.map(x => `${at}: ${x}`)); if (width === 320 || SHOTS) await shot(page, `mh-${lang}-${theme}-${width}-${S.findIndex(x => x[0] === hash)}`, true);
        }
        all.errors.push(...p.errors); all.external.push(...p.external); await p.ctx.close();
      }
    };
    await Promise.all([run(), run(), run()]); const uniq = L => [...new Map(L.map(x => [x.split(': ').slice(1).join(': '), x])).values()];
    ok(!bad.length, `${n} lượt màn hình × ngôn ngữ × sáng/tối × cỡ máy: không tràn ngang${bad.length ? ': ' + bad.slice(0, 6).join('; ') : ''}`); ok(!low.length, `Chữ nào cũng đủ tương phản với nền${low.length ? `, ${uniq(low).length} chỗ chưa đủ: ${uniq(low).slice(0, 25).join(' | ')}` : ''}`); ok(!small.length, `Nút nào cũng đủ to để bấm${small.length ? `, trừ: ${uniq(small).slice(0, 12).join(' | ')}` : ''}`); return all;
  },

  async 'vi-yen'({ ok, browser, tmp, note }) {
    const site = path.join(tmp, 'site-cu', 'Money-managing'); try { archive(OLD, site); } catch (e) { note(`bỏ qua: không lấy được Ví Yên bản ${OLD} (${String(e.message).split('\n')[0]})`); return null; }
    fs.rmSync(path.join(site, 'dung-tau'), { recursive: true, force: true }); const origin = await serve(path.dirname(site)), base = origin + SUB, opt = { serviceWorkers: 'allow', time: null, stub: false }, [a, b] = await Promise.all([phone(browser, origin, opt), phone(browser, origin, opt)]); // a: mở Ví Yên trước · b: mở thẳng Đúng Tàu
    for (const x of [a, b]) { await x.page.goto(base); await x.page.waitForSelector('#view-overview'); await x.page.evaluate(() => navigator.serviceWorker.ready); await x.page.reload(); await x.page.waitForSelector('#view-overview'); }
    const ctl = p => p.evaluate(() => navigator.serviceWorker.controller?.scriptURL || ''); ok((await ctl(b.page)).endsWith(`/${SUB}sw.js`), `Máy đang có Ví Yên bản cũ (${OLD})`); copyProject(ROOT, site); // gộp vào main → GitHub Pages phát hành bản mới
    await a.page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update())); await a.page.waitForSelector('#toast.show .toast-action', { timeout: 20000 }); await Promise.all([a.page.waitForEvent('load', { timeout: 20000 }), a.page.click('#toast .toast-action')]); await a.page.waitForSelector('#view-overview'); ok((await a.page.evaluate(() => caches.keys())).includes(`vi-yen-v${VI_YEN}`), `Mở Ví Yên, bấm Cập nhật: lên bản ${VI_YEN}`);
    a.shells.length = 0; await a.page.goto(a.base); await home(a.page, 40000); ok(a.shells[0] === 'dung-tau', 'Sau đó Đúng Tàu mở thẳng'); ok(!(await a.page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('vi-yen-') && (await (await caches.open(k)).keys()).some(r => r.url.includes('/dung-tau/'))) return true; return false; })), 'Bộ nhớ đệm của Ví Yên không chứa tệp của Đúng Tàu');
    b.shells.length = 0; await b.page.goto(b.base); await home(b.page, 60000); ok(b.shells.at(-1) === 'dung-tau', `Mở thẳng Đúng Tàu khi máy còn Ví Yên cũ: vào được (${b.shells.join(' → ')})`); await until(b.page, () => (navigator.serviceWorker.controller?.scriptURL || '').endsWith('/dung-tau/sw.js'), null, 30000); ok(true, 'Đúng Tàu có service worker riêng'); ok(await b.page.evaluate(() => sessionStorage.getItem('dung-tau-shell-fix')) === null, 'Đã dọn cờ tạm');
    await b.page.goto(base); await b.page.waitForSelector('#view-overview'); ok(true, 'Ví Yên vẫn mở bình thường'); await b.ctx.setOffline(true); await b.page.goto(b.base); await home(b.page); await b.page.goto(base); await b.page.waitForSelector('#view-overview'); ok(true, 'Mất mạng: cả hai app đều mở đúng'); b.errors.push(...a.errors); await a.ctx.close(); return b;
  },
};

(async () => {
  const want = process.argv.slice(2), names = Object.keys(PARTS).filter(k => !want.length || want.includes(k)); if (!names.length) { console.error('Không có phần nào tên như vậy. Các phần:', Object.keys(PARTS).join(', ')); process.exit(1); } if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dung-tau-e2e-')), www = path.join(tmp, 'www'); fs.mkdirSync(www); fs.symlinkSync(ROOT, path.join(www, 'Money-managing')); const origin = await serve(www), queue = names.slice();
  const worker = async () => {
    for (let name; (name = queue.shift());) {
      const lines = [], t = Date.now(), browser = await chromium.launch(), ok = (c, m) => { lines.push(`  ${c ? '✓' : '✗'} ${m}`); if (!c) failures++; }, note = m => lines.push(`  · ${m}`);
      try { const p = await PARTS[name]({ ok, note, browser, origin, tmp }); if (p) { const e = realErrors(p.errors); ok(!e.length, `Không có lỗi JavaScript${e.length ? ': ' + [...new Set(e)].slice(0, 4).join(' | ') : ''}`); } } catch (e) { ok(false, `Dừng giữa chừng: ${(e.stack || e.message).split('\n').slice(0, 6).join('\n    ')}`); if (SHOTS) for (const [i, pg] of (browser.pages || []).entries()) await pg.screenshot({ path: path.join(SHOTS, `loi-${name}-${i}.png`) }).catch(() => {}); }
      await browser.close().catch(() => {}); console.log(`${name} (${((Date.now() - t) / 1000).toFixed(1)} s)\n${lines.join('\n')}`);
    }
  };
  try { await Promise.all([worker(), worker(), worker()]); } finally { for (const s of servers) s.kill(); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(failures ? `\n${failures} lỗi` : '\nTất cả đạt'); process.exit(failures ? 1 : 0);
})();
