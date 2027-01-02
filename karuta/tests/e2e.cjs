// Kiểm thử đầu-cuối Karuta công sở trên Chromium giả lập iPhone 13.
// Chạy từ thư mục gốc của dự án: node karuta/tests/e2e.cjs [tên phần…]
// Script tự mở máy chủ tĩnh (python3) trên 127.0.0.1, phục vụ dưới /Money-managing/ như GitHub Pages.
// Các phần chạy song song, mỗi phần một "điện thoại" riêng:
//  hoc       mở lần đầu, chọn nhịp, học trọn lượt 5 thẻ, quay lại một bước, nghỉ giữa chừng, tải lại trang;
//  cai-dat   mở bằng Safari trên iPhone thì chỉ cách cài trước; mở từ biểu tượng thì vào học luôn;
//  loa       thẻ nào cũng có loa đọc cả câu, bấm là nghe đúng câu đó; đang tắt tiếng thì mời bật lại;
//  doi-cau   người đã học truyện từ bản 1.4 lên bản đổi câu: số thẻ còn nguyên, câu mới được dạy lại, đang dở lượt vẫn học tiếp;
//  truyen    người đã học thẻ công sở lên bản có lời thoại: tiến độ cũ còn nguyên, chọn học truyện trước, dịch lời thoại;
//  offline   tải sẵn hình và giọng đọc, mất mạng vẫn ôn và nghe được;
//  du-lieu   tìm thẻ, tự viết mẹo, luyện riêng, sao lưu, học lại từ đầu, khôi phục;
//  kho       kho dữ liệu của máy rớt giữa chừng, kẹt, hay trang đóng ngay lúc đang ghi: tiến độ vẫn còn;
//  choi      chơi trọn một ván karuta, phân biệt, bẫy âm đọc, nghe rảnh tay;
//  pin       để quên app đang học: 2 phút không chạm thì thôi giữ sáng màn hình, bộ phát tiếng cũng nghỉ;
//  man-hinh  mọi màn hình ở máy nhỏ, máy lớn, sáng, tối: không tràn ngang, không lỗi; mọi kiểu bước học đủ hình;
//  vi-yen    máy còn Ví Yên bản cũ (mặc định git 867776c = 1.2.0, chưa biết thư mục karuta/), rồi bản hiện tại
//            được phát hành lên cùng địa chỉ: mở thẳng Karuta hay mở Ví Yên trước đều phải vào được;
//  nang-cap  máy đã cài Karuta bản cũ (mặc định git b032872 = 1.0.0): lên bản này còn nguyên tiến độ, chỉ tải lại
//            phần tiếng đã đổi, không lẫn tiếng cũ với mục lục mới;
//  claude    chạy trong Claude (window.claude giả): lưu theo tài khoản, mở máy khác thấy lại tiến độ.
// Biến môi trường: OLD_VI_YEN, OLD_KARUTA (mã git của bản cũ), SHOTS (thư mục lưu ảnh chụp, tuỳ chọn).

const { chromium, devices } = require('playwright');
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const net = require('net');

const ROOT = path.resolve(__dirname, '..', '..');
const OLD_VI_YEN = process.env.OLD_VI_YEN || '867776c';
const OLD_KARUTA = process.env.OLD_KARUTA || 'b032872';
const SHOTS = process.env.SHOTS || '';
const SUB = 'Money-managing/';
const versionOf = (dir) => fs.readFileSync(path.join(ROOT, dir, 'js', 'version.js'), 'utf8').match(/APP_VERSION = '([^']+)'/)[1];
const VERSION = versionOf('karuta');
const VI_YEN = versionOf('.');

let failures = 0;
const servers = [];

// ---------- Máy chủ, bản cũ ----------

function freePort() {
  return new Promise((resolve, reject) => {
    const s = net.createServer();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });
}
async function serve(dir) {
  const port = await freePort();
  servers.push(spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dir], { stdio: 'ignore' }));
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(url);
      return url;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  throw new Error(`Không mở được máy chủ thử cho ${dir}`);
}
// Chép dự án hiện tại (bỏ .git, node_modules, dist) — như những gì GitHub Pages phát hành sau khi gộp.
function copyProject(src, dest) {
  fs.cpSync(src, dest, { recursive: true, force: true, filter: (p) => !path.relative(src, p).split(path.sep).some((s) => s === '.git' || s === 'node_modules' || s === 'dist') });
}
function archive(rev, dest) {
  fs.mkdirSync(dest, { recursive: true });
  execSync(`git -C "${ROOT}" archive ${rev} | tar -x -C "${dest}"`, { stdio: ['ignore', 'ignore', 'pipe'] });
}

// ---------- Điện thoại ----------

async function phone(browser, origin, { init = null, ...opts } = {}) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], deviceScaleFactor: 1, locale: 'vi-VN', timezoneId: 'Asia/Tokyo', serviceWorkers: 'allow', ...opts });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  browser.pages = [...(browser.pages || []), page];
  const errors = [];
  const external = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.stack || e.message));
  page.on('request', (r) => {
    if (!r.url().startsWith(origin) && !/^(data|blob):/.test(r.url())) external.push(r.url());
  });
  // Giao diện nào đang hiện sau mỗi lần tải trang: 'karuta', 'so-tap'… hoặc 'vi-yen' (Ví Yên không có data-app)
  const shells = [];
  page.on('domcontentloaded', async () => shells.push(await page.evaluate(() => document.documentElement.dataset.app || 'vi-yen').catch(() => '?')));
  return { ctx, page, errors, external, shells };
}
const realErrors = (errs) => errs.filter((e) => !/Failed to load resource|Failed to fetch dynamically imported module|module script/i.test(e));
/** Chờ tới khi hàm chạy trong trang trả về giá trị đúng. (page.waitForFunction không chờ được hàm async.) */
async function until(page, fn, arg, timeout = 6000) {
  const end = Date.now() + timeout;
  for (;;) {
    const v = await page.evaluate(fn, arg);
    if (v) return v;
    if (Date.now() > end) throw new Error(`chờ quá ${timeout} ms: ${String(fn).slice(0, 120)}`);
    await page.waitForTimeout(60);
  }
}
const noOverflowX = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const controller = (page) => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL || '');
const home = (page, timeout = 15000) => page.waitForSelector('html[data-app="karuta"] .home', { timeout });
const goto = async (page, hash, sel) => {
  await page.evaluate((x) => (location.hash = x), hash);
  await page.waitForSelector(sel, { timeout: 8000 });
};
const shot = async (page, name) => {
  if (!SHOTS) return;
  await page.screenshot({ path: path.join(SHOTS, `${name}.png`), timeout: 10000 }).catch(() => {});
};
/** Đọc tiến độ đang có trong app. */
const saved = (page) =>
  page.evaluate(async () => {
    const { state } = await import('./js/store.js');
    return structuredClone(state());
  });
/** Dựng tiến độ như đã học N ngày, chạy bằng chính bộ máy của app. deck: chỉ lấy thẻ mới từ bộ nào. */
const seed = (page, days, deck = '') =>
  page.evaluate(async ([days, deck]) => {
    const [S, { emptyState }, { replace }, { dayOf }] = await Promise.all(['session', 'state', 'store', 'days'].map((m) => import(`./js/${m}.js`)));
    const st = emptyState();
    if (deck) st.set.deck = deck;
    const rnd = S.seeded(7);
    for (let d = dayOf() - days; d < dayOf(); d++) {
      for (const hour of [8, 18]) {
        st.session = S.compose(st, d, { hour, rnd });
        if (!st.session.q.length) continue;
        while (!st.session.done) S.answer(st, { g: rnd() < 0.85 ? 3 : 1 + Math.floor(rnd() * 2), hour, ms: 8000 });
      }
    }
    st.session = null;
    replace(st);
    return Object.keys(st.cards).length;
  }, [days, deck]);

/** Làm bước đang hiện như người dùng: chạm thật vào nút. Trả về kiểu bài, null nếu đã hết lượt. */
async function doStep(page) {
  const now = await page.evaluate(async () => {
    const { state } = await import('./js/store.js');
    const s = state().session;
    return { kind: document.querySelector('.run')?.dataset.step || null, i: s?.i };
  });
  if (!now.kind) return null;
  const click = (sel) => page.click(sel, { timeout: 5000 });
  if (now.kind === 'cloze' || (await page.$('.pieces'))) {
    const pick = now.kind === 'cloze' ? '.opt:not([disabled])' : '.piece:not(.used)';
    // Thử từng lựa chọn như người đang mò; sai thì app cho chọn lại
    for (let k = 0; k < 60 && !(await page.$('.dock .btn')); k++) {
      const list = await page.$$(pick);
      if (list.length) await list[k % list.length].click({ timeout: 3000 }).catch(() => {});
    }
    await click('.dock .btn');
  } else {
    await click('.dock .btn');
    await click(now.kind === 'intro' || now.kind === 'scene' ? '.dock .btn.main' : '.dock .g3');
  }
  await until(page, async (i) => (await import('./js/store.js')).state().session.i > i, now.i);
  return now.kind;
}
async function finishRide(page, max = 90) {
  const kinds = [];
  while (kinds.length < max) {
    const k = await doStep(page);
    if (!k) break;
    kinds.push(k);
  }
  await page.waitForSelector('.report .paper', { timeout: 5000 });
  return kinds;
}

// ---------- Các phần ----------

const PARTS = {
  async hoc({ ok, browser, origin }) {
    const p = await phone(browser, origin);
    const { page } = p;
    await page.goto(`${origin}${SUB}karuta/`);
    await home(page);
    ok(p.shells[0] === 'karuta', 'Mở lần đầu thấy ngay Karuta');
    ok(await page.isVisible('text=Mỗi ngày bạn có bao nhiêu phút?'), 'Hỏi quỹ thời gian mỗi ngày');
    ok(await noOverflowX(page), 'Không tràn ngang');
    const fonts = await page.evaluate(async () => {
      const list = await Promise.all([document.fonts.load('700 30px "Zen Maru Gothic"', '根回し'), document.fonts.load('400 16px "Be Vietnam Pro"', 'Ạ')]);
      return list.every((x) => x.length);
    });
    ok(fonts, 'Font tiếng Nhật và tiếng Việt đã tải');
    await shot(page, 'hoc-1-mo-dau');

    // Tiếng mồi để mở khoá loa (unlock trong js/audio.js), giả đúng phản ứng của Safari: lần đầu không cho,
    // lần sau thì mở được nhưng báo AbortError vì câu thật tới thay chỗ
    await page.evaluate(() => {
      window.moi = 0;
      const { play } = HTMLMediaElement.prototype;
      HTMLMediaElement.prototype.play = function () {
        if (!/unlock/.test(new Error().stack)) return play.call(this);
        return Promise.reject(new DOMException('thử', window.moi++ ? 'AbortError' : 'NotAllowedError'));
      };
    });
    await page.click('.pace-row .pace:nth-child(3)');
    ok((await saved(page)).set.pace === 20, 'Chọn được nhịp 20 thẻ mỗi ngày');
    await page.click('.start .btn');
    await page.waitForSelector('.run[data-step="intro"]');
    ok(await page.evaluate(() => performance.getEntriesByType('resource').some((r) => /audio\/01-/.test(r.name)) || new Promise((r) => setTimeout(() => r(performance.getEntriesByType('resource').some((x) => /audio\/01-/.test(x.name))), 1500))), 'Giọng đọc của tầng 1 được tải');

    // Lật thẻ đầu: câu được đọc và sáng dần theo giọng
    await page.click('.dock .btn');
    await page.waitForSelector('.sent .reading [data-i].on', { timeout: 6000 });
    ok(true, 'Câu sáng theo giọng đọc');
    await shot(page, 'hoc-2-the-moi');
    await page.click('.dock .btn.main');
    await until(page, async () => (await import('./js/store.js')).state().session.i === 1);

    // Lỡ tay thì quay lại được một bước
    await page.click('[aria-label="Quay lại bước vừa rồi"]');
    await until(page, async () => (await import('./js/store.js')).state().session.i === 0);
    ok(Object.keys((await saved(page)).cards).length === 0, 'Quay lại một bước, thẻ vừa chấm được bỏ');

    for (let i = 0; i < 7; i++) await doStep(page);
    ok((await page.evaluate(() => window.moi)) === 2, 'Loa chưa mở thì chạm sau thử lại; mở rồi thì tiếng mồi không chen vào câu đang đọc');
    const before = await saved(page);
    await page.click('[aria-label="Nghỉ, để lát học tiếp"]');
    await home(page);
    ok(/Đang dở/.test(await page.textContent('.todo')), 'Nghỉ giữa chừng: trang chính báo đang dở');
    await page.reload();
    await home(page);
    ok((await saved(page)).session?.i === before.session.i, 'Tải lại trang vẫn giữ đúng chỗ');
    await page.click('text=Đi tiếp');
    await page.waitForSelector('.run');
    const kinds = await finishRide(page);
    ok(kinds.includes('recall') && (kinds.includes('build') || kinds.includes('cloze')), `Học trọn lượt đầu (${kinds.length + 7} bước)`);
    const st = await saved(page);
    ok(Object.keys(st.cards).length === 5 && Object.values(st.cards).every((c) => c.reps === 1), 'Năm thẻ đầu đã nhớ ra được');
    ok(/Thẻ mới|新規/.test(await page.textContent('.paper')), 'Có tờ nhật báo cuối lượt');
    ok(await noOverflowX(page), 'Nhật báo không tràn ngang');
    await page.waitForTimeout(500);
    await shot(page, 'hoc-3-nhat-bao');
    await page.click('.dock .btn.main');
    await home(page);
    ok(/15 thẻ mới/.test(await page.textContent('.todo')), 'Còn 15 thẻ mới cho hôm nay');
    await page.waitForTimeout(400);
    await page.reload();
    await home(page);
    ok(Object.keys((await saved(page)).cards).length === 5, 'Mở lại app vẫn còn tiến độ');

    // Lúc ôn, câu hỏi bằng câu tiếng Nhật hiện chữ sẵn: không đeo tai nghe vẫn trả lời được
    const heard = () => page.evaluate(() => window.phat);
    await page.evaluate(async () => {
      window.phat = 0;
      const { play } = HTMLMediaElement.prototype;
      HTMLMediaElement.prototype.play = function () {
        window.phat++;
        return play.call(this);
      };
      const [{ state }, { dayOf }] = await Promise.all([import('./js/store.js'), import('./js/days.js')]);
      const n = Number(Object.keys(state().cards)[0]);
      state().session = { day: dayOf(), kind: 'ride', q: [{ k: 'listen', n, why: 'due' }], i: 0, nw: {}, ok: 0, rv: 0, ms: 0, bad: [] };
    });
    await goto(page, '#hoc', '.run[data-step="listen"]');
    await page.waitForTimeout(700);
    ok((await page.isVisible('.run .sent .line')) && /Đọc câu này/.test(await page.textContent('.run')) && !(await heard()), 'Ôn bằng câu tiếng Nhật: chữ hiện sẵn, không tự đọc');
    await shot(page, 'hoc-4-doc-hieu');
    await page.click('.run [aria-label="Nghe cả câu"]');
    await until(page, () => window.phat > 0);
    ok(true, 'Muốn nghe thì bấm loa');
    return p;
  },

  async 'cai-dat'({ ok, browser, origin }) {
    // Chỉ Safari trên iPhone, iPad mới có navigator.standalone: false trong Safari, true khi mở từ màn hình chính
    const [p, q] = await Promise.all([
      phone(browser, origin, { init: () => Object.defineProperty(Navigator.prototype, 'standalone', { get: () => false }) }),
      phone(browser, origin, { init: () => Object.defineProperty(Navigator.prototype, 'standalone', { get: () => true }) }),
    ]);
    const { page } = p;
    await Promise.all([p, q].map((x) => x.page.goto(`${origin}${SUB}karuta/`).then(() => home(x.page))));
    ok((await page.$$('.install li')).length === 3 && /Thêm vào MH chính/.test(await page.textContent('.install')), 'Mở bằng Safari: thấy ngay ba bước cài');
    ok(!(await page.$('.start')), 'Chưa mời học khi chưa cài');
    const fit = await page.evaluate(() => document.querySelector('.tabbar').getBoundingClientRect().top - document.querySelector('.put .link').getBoundingClientRect().bottom);
    ok(fit >= 0, `Vừa một màn hình, không phải cuộn (dư ${Math.round(fit)} px)`);
    await shot(page, 'cai-dat-1-safari');
    await page.click('text=Học thử ngay trong Safari');
    await page.waitForSelector('.pace-row');
    ok(!(await page.$('.install')), 'Vẫn học thử được ngay trong Safari');
    await goto(page, '#tien-do', '.rows');
    await page.click('.row:has-text("Cài lên màn hình chính")');
    await page.waitForSelector('.sheet .install');
    ok(/Sao lưu và khôi phục/.test(await page.textContent('.sheet')), 'Trong Tiến độ xem lại được cách cài và cách mang tiến độ theo');
    ok(!!(await q.page.$('.pace-row')) && !(await q.page.$('.install')), 'Mở từ biểu tượng: vào thẳng câu hỏi đầu tiên');
    await goto(q.page, '#tien-do', '.rows');
    ok(!(await q.page.$('.row:has-text("Cài lên màn hình chính")')), 'Đã cài thì không nhắc nữa');
    p.errors.push(...q.errors);
    return p;
  },

  async loa({ ok, browser, origin }) {
    const p = await phone(browser, origin);
    const { page } = p;
    await page.goto(`${origin}${SUB}karuta/`);
    await home(page);
    const silent = await page.evaluate(async () => {
      const [{ sentence, extraRow, easier }, { CARDS, extras, easyOf }] = await Promise.all([import('./js/face.js'), import('./js/cards.js')]);
      const dumb = (n) => extras(n).some((x) => !extraRow(x).querySelector('svg')) || !!easyOf(n) !== !!easier(n)?.querySelector('svg');
      return CARDS.filter((c) => !sentence(c.n).el.querySelector(':scope > .say-btn') || dumb(c.n)).map((c) => c.n);
    });
    ok(!silent.length, `Cả 350 thẻ có loa đọc cả câu, câu phụ và câu dễ hơn nào cũng có dấu loa${silent.length ? `, thiếu ở ${silent}` : ''}`);
    // Mỗi đoạn đọc một cỡ khác nhau: ghi lại cỡ của đoạn vừa phát là biết đúng câu nào được đọc
    await page.evaluate(() => {
      window.heard = 0;
      const make = URL.createObjectURL;
      URL.createObjectURL = (b) => ((window.heard = b.size), make.call(URL, b));
    });
    const plays = (id) => until(page, async (id) => (await import('./js/data/am-thanh.js')).CLIPS[id][2] === window.heard, id, 4000).then(() => true, () => false);
    for (const [n, extra] of [[10, 'a10_0'], [62, 'c62_0']]) {
      await page.evaluate(async (n) => void (await import('./js/views/card.js')).openCard(n), n);
      await page.click('.detail .sent [aria-label="Nghe cả câu"]');
      const lit = await page.waitForSelector('.detail .sent .reading .on', { timeout: 4000 }).then(() => true, () => false);
      ok((await plays(`s${n}`)) && lit, `Thẻ ${n}: bấm loa cạnh câu thì nghe đúng câu mẫu, chữ sáng theo giọng`);
      await page.click('.detail .head [aria-label="Nghe lại"]');
      const word = await plays(`h${n}`);
      await page.click('.detail .extras .extra');
      ok(word && (await plays(extra)), `Thẻ ${n}: loa trên vẫn đọc từ, chạm câu phụ thì đọc câu phụ`);
      if (await page.$('.detail .easier')) {
        await page.click('.detail .easier .extra');
        ok(await plays(`d${n}`), `Thẻ ${n}: chạm câu Nói dễ hơn thì đọc câu đó`);
      }
      if (n === 10) await shot(page, 'loa-the');
      await page.keyboard.press('Escape');
      await page.waitForSelector('.detail', { state: 'detached' });
    }
    // Đang tắt tiếng mà bấm loa: nói rõ vì sao im, bật lại được ngay tại chỗ
    await page.evaluate(async () => void ((await import('./js/store.js')).state().set.sound = false));
    await page.click('.start .btn');
    await page.waitForSelector('.run[data-step="intro"]');
    await page.click('.dock .btn');
    await page.evaluate(() => (window.heard = 0));
    await page.click('.sent [aria-label="Nghe cả câu"]');
    ok(/đang tắt/.test(await page.textContent('#toast')) && !(await page.evaluate(() => window.heard)), 'Đang tắt tiếng: bấm loa thì được báo, máy không tự kêu');
    await page.click('#toast button');
    const n = (await saved(page)).session.q[0].n;
    ok((await plays(`s${n}`)) && (await saved(page)).set.sound && !!(await page.$('[aria-label="Tắt giọng đọc"]')), 'Bấm Bật và nghe: câu được đọc, nút loa trên góc cũng bật');
    return p;
  },

  async truyen({ ok, browser, origin }) {
    const p = await phone(browser, origin);
    const { page } = p;
    await page.goto(`${origin}${SUB}karuta/`);
    await home(page);
    // Bốn ngày học thẻ công sở, chưa từng nghe hỏi muốn học bộ nào trước
    await seed(page, 4, 'cs');
    await page.evaluate(async () => {
      const { state, save } = await import('./js/store.js');
      state().set.deck = '';
      state().tips[39] = 'mẹo cũ của mình';
      await save();
    });
    await page.waitForTimeout(400);
    await page.reload();
    await home(page);
    const st0 = await saved(page);
    ok(Object.keys(st0.cards).length >= 40 && Object.keys(st0.cards).every((n) => n <= 150), `Trước khi có truyện: ${Object.keys(st0.cards).length} thẻ công sở`);
    ok(/Có thêm 200 câu thoại/.test(await page.textContent('.ask-deck')), 'Trang chính báo có 200 câu thoại, hỏi muốn học bộ nào trước');
    await shot(page, 'truyen-1-hoi');
    await page.click('.ask-deck .seg:has-text("Truyện")');
    await until(page, () => !document.querySelector('.ask-deck'));
    ok((await saved(page)).set.deck === 'cht', 'Chọn xong thì thôi hỏi, nhớ lựa chọn');

    // Học 5 thẻ truyện đầu tiên
    await page.evaluate(() => void (location.hash = 'hoc/more'));
    await page.waitForSelector('.run');
    const q = (await saved(page)).session.q.filter((x) => x.k === 'intro').map((x) => x.n);
    ok(q.join() === '151,152,153,154,155', `Thẻ mới là 5 câu đầu của truyện: ${q}`);
    while ((await page.getAttribute('.run', 'data-step')) !== 'intro') await doStep(page);
    await page.click('.dock .btn');
    ok(/^Chap 16: /.test(await page.textContent('.run .from')), 'Lật thẻ: thấy số chap và tình huống câu đó xuất hiện');
    await shot(page, 'truyen-2-lat');
    await page.click('.dock .btn.main');
    await finishRide(page);
    const st1 = await saved(page);
    ok(q.every((n) => st1.cards[n]?.reps >= 1), 'Học trọn lượt, 5 câu thoại đã vào lịch ôn');
    const changed = Object.keys(st0.cards).filter((n) => JSON.stringify(st1.cards[n]) !== JSON.stringify(st0.cards[n]) && !(st1.cards[n]?.last > st0.cards[n].last));
    ok(!changed.length && st1.tips[39] === 'mẹo cũ của mình', `Thẻ công sở và mẹo cũ còn nguyên, thẻ nào vừa ôn mới đổi lịch${changed.length ? `, sai ở ${changed}` : ''}`);

    // Dịch lời thoại: tiếng Việt trong truyện → nói tiếng Nhật
    await goto(page, '#choi', '.page');
    await page.click('text=Dịch lời thoại');
    await page.waitForSelector('.run[data-step="say"]');
    const [n, vi] = await page.evaluate(async () => {
      const [{ state }, { card }] = await Promise.all([import('./js/store.js'), import('./js/cards.js')]);
      const s = state().session;
      return [s.q[s.i].n, card(s.q[s.i].n).ex[1].replaceAll('*', '')];
    });
    const front = await page.textContent('.run');
    ok(n > 150 && front.includes(vi) && /Chap [0-9]+/.test(front), 'Dịch lời thoại: mặt trước là lời thoại tiếng Việt, kèm chap và tình huống');
    await shot(page, 'truyen-3-dich');
    await finishRide(page);
    await goto(page, '#the', '.cards');
    ok((await page.$$('h2.deck')).length === 2 && (await page.$$('.group')).length === 35, 'Tab Thẻ chia hai phần: công sở, lời thoại');
    await page.click('.deck .link');
    await page.waitForTimeout(900);
    const y = await page.evaluate(() => document.getElementById('bo-1').getBoundingClientRect().top);
    ok(y >= 0 && y < 120, 'Bấm một cái là tới phần lời thoại');
    ok(await noOverflowX(page), 'Không tràn ngang');
    return p;
  },

  async 'doi-cau'({ ok, browser, origin }) {
    const p = await phone(browser, origin);
    const { page } = p;
    await page.goto(`${origin}${SUB}karuta/`);
    await home(page);
    // Tiến độ như ở bản 1.4: chưa ghi thẻ nào học câu của lần soạn nào
    await seed(page, 4, 'cht');
    const old = await page.evaluate(async () => {
      const [{ state, save }, { card }, S, { dayOf }] = await Promise.all(['store', 'cards', 'session', 'days'].map((m) => import(`./js/${m}.js`)));
      const st = state();
      st.set.pace = 10;
      st.tips[153] = 'mẹo cũ của mình';
      for (const c of Object.values(st.cards)) delete c.ed;
      // Đang dở một lượt: bước đầu đã làm, còn hai thẻ cũ, trong đó một thẻ đã đổi câu
      const same = Object.keys(st.cards).map(Number).filter((n) => !card(n).ed);
      st.session = { ...S.composePractice(st, dayOf(), [same[0], same[1]]), kind: 'ride', i: 1 };
      st.session.q.splice(1, 0, { k: 'recall', n: 153, why: 'due' });
      await save();
      return { cards: structuredClone(st.cards), renewed: Object.keys(st.cards).map(Number).filter((n) => card(n).ed) };
    });
    ok(old.renewed.length >= 10, `Đã học ${Object.keys(old.cards).length} câu trong truyện, ${old.renewed.length} câu nay đổi cách nói`);
    await page.waitForTimeout(400);
    await page.reload();
    await home(page);
    await page.click('.home .btn.main');
    await page.waitForSelector('.run');
    const left = (await saved(page)).session;
    ok(left.q.length === 2 && !left.q.some((x) => x.n === 153), 'Lượt đang dở: học tiếp được, bỏ bước hỏi câu đã đổi');
    await finishRide(page);
    await goto(page, '#hom-nay', '.home');
    const st1 = await saved(page);
    ok(old.renewed.every((n) => JSON.stringify(st1.cards[n]) === JSON.stringify(old.cards[n])) && st1.tips[153] === 'mẹo cũ của mình', 'Thẻ đổi câu giữ nguyên số liệu và mẹo cho tới lúc gặp lại');
    ok(/Trong số thẻ mới có 10 thẻ cũ vừa đổi sang câu người Nhật hay nói hơn/.test(await page.textContent('.todo')), 'Trang chính nói rõ vì sao có thẻ cũ phải học lại');
    await shot(page, 'doi-cau-1-nha');

    await page.click('.home .btn.main');
    await page.waitForSelector('.run');
    while ((await page.getAttribute('.run', 'data-step')) !== 'intro') await doStep(page);
    ok(/^Câu mới cho thẻ cũ/.test(await page.textContent('.run .cap')), 'Gặp lại thẻ: báo đây là câu mới cho thẻ cũ');
    await shot(page, 'doi-cau-2-gap');
    await page.click('.dock .btn');
    ok(!/Trước bản|Mẹo của bạn/.test(await page.textContent('.run-body')), 'Lật ra: chỉ có câu mới, không còn câu cũ hay mẹo viết cho câu cũ');
    await shot(page, 'doi-cau-3-lat');
    await page.click('.dock .btn.main');
    await finishRide(page);
    const st2 = await saved(page);
    const redone = old.renewed.filter((n) => st2.cards[n].ed >= 2);
    ok(redone.length === 10 && redone.every((n) => st2.cards[n].first === old.cards[n].first), 'Học lại 10 thẻ, vẫn nhớ ngày gặp lần đầu');
    ok(Object.keys(st2.cards).length === Object.keys(old.cards).length, `Vẫn đủ ${Object.keys(st2.cards).length} thẻ`);
    const wait = old.renewed.find((n) => !st2.cards[n].ed);
    const pageOf = async (n) => {
      await page.evaluate(async (n) => void (await import('./js/views/card.js')).openCard(n), n);
      await page.waitForSelector('.detail');
      const r = { text: await page.textContent('.detail'), tip: await page.$eval('.detail textarea', (x) => x.value).catch(() => null) };
      await page.keyboard.press('Escape');
      await until(page, () => !document.querySelector('.sheet'));
      return r;
    };
    const [met, not] = [await pageOf(153), await pageOf(wait)];
    ok(redone.includes(153) && met.tip === '' && !st2.tips[153], 'Đã gặp lại: mẹo viết cho câu cũ tự bỏ, có chỗ trống để viết mẹo mới');
    ok(/Thẻ này vừa đổi câu/.test(not.text) && not.tip === null, `Chưa gặp lại (thẻ ${wait}): trang thẻ nói rõ là vừa đổi câu`);
    await page.keyboard.press('Escape');
    return p;
  },

  async 'han-viet'({ ok, browser, origin }) {
    const p = await phone(browser, origin);
    const { page } = p;
    await page.goto(`${origin}${SUB}karuta/`);
    await home(page);
    // Dựng thử phần Hán Việt của cả 350 thẻ: không được sót chữ hay ký hiệu
    const bad = await page.evaluate(async () => {
      const [{ pieces, sentenceWords }, { card }, { KANJI, kanjiIn }, { plain }] = await Promise.all([import('./js/views/han.js'), import('./js/cards.js'), import('./js/han.js'), import('./js/text.js')]);
      const out = [];
      for (let n = 1; n <= 350; n++) {
        const text = pieces(n).textContent + (sentenceWords(n)?.textContent || '');
        if (/undefined|null|\[object|[{}|*]/.test(text)) out.push(`${n} sót ký hiệu`);
        if (kanjiIn(plain(card(n).jp)).some((c) => !text.includes(c) || !KANJI.has(c))) out.push(`${n} thiếu chữ`);
      }
      return out;
    });
    ok(!bad.length, `Cả 350 thẻ đều gỡ được từng chữ${bad.length ? `: ${bad.join(', ')}` : ''}`);
    await goto(page, '#the', '.cards');
    await page.fill('input[type=search]', 'dung thong');
    ok((await page.textContent('.mini')).includes('融通'), 'Gõ "dung thong" ra 融通が利く');
    await page.click('.mini');
    await page.waitForSelector('.detail .bits');
    ok(/dung thông.*tan ra.*lợi/s.test(await page.textContent('.detail .bits')) && !!(await page.$('.detail .pitch .up')), 'Trang thẻ: có gỡ từng chữ và lên xuống giọng');
    await page.click('.detail .bit >> nth=0');
    await page.waitForSelector('.kanji-big');
    ok((await page.$$('.kanji')).length === 2, 'Chạm vào 融通 thì xem được cả hai chữ');
    await shot(page, 'han-viet-chu');
    await page.click('text=Xem cách đoán >> nth=0');
    await page.waitForSelector('.rules');
    ok((await page.$$('.rule')).length >= 10, 'Có bảng đoán cách đọc');
    for (let i = 3; i > 0; i--) {
      await page.keyboard.press('Escape');
      await until(page, (k) => document.querySelectorAll('.sheet').length < k, i);
    }
    await page.fill('input[type=search]', '');
    await page.click('.seg:has-text("Chữ Hán")');
    await page.click('.group summary >> nth=0');
    await page.waitForSelector('.group[open] .mini');
    ok((await page.$$('.group[open] .mini')).length >= 2, 'Tab Chữ Hán: mở một chữ ra thấy các thẻ của nó');
    // Lượt học: mặt trước chỉ gợi âm, lật rồi mới thấy lời giải
    await page.evaluate(async () => {
      const { state, save } = await import('./js/store.js');
      const { dayOf } = await import('./js/days.js');
      state().session = { day: dayOf(), kind: 'ride', q: [{ k: 'intro', n: 123 }], i: 0, nw: {}, ok: 0, rv: 0, ms: 0, bad: [] };
      save();
    });
    await goto(page, '#hoc', '.run[data-step="intro"]');
    ok(!(await page.$('.run .bits')) && /Hán Việt/.test(await page.textContent('.run .hint-line')), 'Thẻ mới: mặt trước chỉ gợi âm Hán Việt');
    // Dấu chỉ nằm khít trên hình, câu tả hình có ở mặt đoán và mất đi khi đã biết nghĩa
    const cue = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      const [a, b] = [r('.run-art img'), r('.run-art .marks')];
      return { fit: ['left', 'top', 'width', 'height'].every((k) => Math.abs(a[k] - b[k]) < 0.6), arrows: document.querySelectorAll('.run-art .marks .poke').length, look: document.querySelector('.run .look').textContent };
    });
    ok(cue.fit && cue.arrows === 1 && /^Trong hình: vướng hai cây cột/.test(cue.look), 'Thẻ mới: mũi tên nằm khít trên hình, kèm câu tả hình');
    await page.click('.dock .btn');
    await page.waitForSelector('.run .bits .bit');
    ok(!(await page.$('.run .look')) && (await page.$('.run-art .marks')), 'Lật ra: hết câu tả hình, mũi tên vẫn ở trên hình');
    const seen = await page.evaluate(() => {
      const top = (s) => document.querySelector(`.run ${s}`).getBoundingClientRect();
      return top('.gloss').top < top('.sent').top && top('.sent').bottom <= top('.run-body').bottom && top('.sent').top < top('.bits').top;
    });
    ok(seen, 'Lật ra: nghĩa, câu mẫu nằm trọn trong màn hình, rồi tới gỡ từng chữ');
    return p;
  },

  async offline({ ok, browser, origin }) {
    const p = await phone(browser, origin);
    const { page, ctx } = p;
    await page.goto(`${origin}${SUB}karuta/`);
    await home(page);
    await seed(page, 3);
    await page.evaluate(() => navigator.serviceWorker.ready);
    // Hình và giọng đọc tải ngầm hết vào ngăn riêng, xong thì màn Tiến độ báo
    await goto(page, '#tien-do', '.row.status');
    await page.waitForFunction(() => /Đã sẵn sàng/.test(document.querySelector('.row.status').textContent), null, { timeout: 45000 });
    const [have, want] = await page.evaluate(async () => [(await (await caches.open('karuta-media-v1')).keys()).length, (await import('./js/media.js')).mediaList().length]);
    ok(have === want, `Tải sẵn đủ ${want} file hình và giọng đọc, màn Tiến độ báo đã sẵn sàng`);
    await goto(page, '#hom-nay', '.home');
    await page.reload();
    await home(page);
    ok((await controller(page)).endsWith('/karuta/sw.js'), 'Có service worker riêng');
    ok((await page.evaluate(() => caches.keys())).includes(`karuta-v${VERSION}`), `Đã lưu app bản ${VERSION}`);
    await ctx.setOffline(true);
    await page.goto(`${origin}${SUB}karuta/?tu=man-hinh-chinh`);
    await home(page);
    ok(true, 'Mất mạng vẫn mở được');
    await goto(page, '#hoc/review', '.run');
    await page.waitForFunction(() => document.querySelector('.run-art img')?.naturalWidth > 0 || !document.querySelector('.run-art img'));
    for (let i = 0; i < 3; i++) await doStep(page);
    ok(true, 'Mất mạng vẫn ôn được, hình vẫn hiện');
    const heard = await page.evaluate(async () => {
      const a = await import('./js/audio.js');
      return a.play('h71');
    });
    ok(heard === true, 'Mất mạng vẫn nghe được giọng đọc');
    await goto(page, '#the', '.search');
    ok((await page.$$('.group')).length === 35, 'Mất mạng vẫn tra được 35 bộ thẻ');
    return p;
  },

  async 'du-lieu'({ ok, browser, origin }) {
    const p = await phone(browser, origin);
    const { page } = p;
    await page.goto(`${origin}${SUB}karuta/`);
    await home(page);
    await seed(page, 4);
    await goto(page, '#the', '.search input');
    for (const [q, want] of [['nemawashi', '根回し'], ['phản tác dụng', '逆効果'], ['phan tac dung', '逆効果'], ['まにあわない', '間に合わない']]) {
      await page.fill('.search input', q);
      await page.waitForFunction((w) => document.querySelector('.cards-out .mini')?.innerText.replace(/\s/g, '').includes(w[0]), [want]).catch(() => {});
      const first = await page.$eval('.cards-out .mini', (x) => x.getAttribute('aria-label')).catch(() => '');
      ok(first.startsWith(want), `Tìm "${q}" ra ${want}`);
    }
    await page.fill('.search input', '71');
    await page.click('.cards-out .mini');
    await page.fill('.sheet textarea', 'chăm rễ trước, nhớ anh Tanaka');
    await page.press('.sheet textarea', 'Tab');
    await page.keyboard.press('Escape');
    await until(page, async () => (await import('./js/store.js')).state().tips[71]?.includes('Tanaka'));
    ok(true, 'Tự viết mẹo nhớ cho thẻ');

    // Đang học dở mà luyện riêng vài thẻ: xong thì lượt học dở còn nguyên
    await goto(page, '#hoc', '.run');
    await doStep(page);
    const ride = (await saved(page)).session;
    await page.click('[aria-label="Nghỉ, để lát học tiếp"]');
    await home(page);
    await goto(page, '#luyen/10-62', '.run[data-step="recall"]');
    ok((await finishRide(page)).length === 2, 'Luyện riêng hai thẻ');
    await page.click('.dock .btn.main');
    await page.waitForFunction(() => location.hash === '#choi');
    const back = (await saved(page)).session;
    ok(back?.i === ride.i && back.q.length === ride.q.length, 'Lượt đang học dở vẫn còn nguyên');

    // Sao lưu → học lại từ đầu → khôi phục
    await goto(page, '#tien-do', '.progress');
    const count = Object.keys((await saved(page)).cards).length;
    await page.click('text=Sao lưu và khôi phục');
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('text=Lưu file tiến độ')]);
    const to = path.join(os.tmpdir(), `karuta-e2e-${process.pid}.json`);
    await file.saveAs(to);
    ok(/^karuta-cong-so-\d{4}-\d\d-\d\d\.json$/.test(file.suggestedFilename()), `Lưu file ${file.suggestedFilename()}`);
    await page.click('text=Học lại từ đầu');
    await page.click('button:text-is("Xoá tiến độ")');
    await until(page, async () => !Object.keys((await import('./js/store.js')).state().cards).length);
    ok((await saved(page)).start === 0, 'Học lại từ đầu: tiến độ đã xoá');
    await goto(page, '#tien-do', '.progress');
    await page.click('text=Sao lưu và khôi phục');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.click('text=Khôi phục từ file')]);
    await chooser.setFiles(to);
    await page.click('.sheet .btn.main:has-text("Khôi phục")');
    await until(page, async (n) => Object.keys((await import('./js/store.js')).state().cards).length === n, count);
    const st = await saved(page);
    ok(st.tips[71]?.includes('Tanaka'), `Khôi phục đủ ${count} thẻ và mẹo tự viết`);
    fs.rmSync(to, { force: true });

    // Cài đặt có tác dụng ngay và còn sau khi mở lại
    await page.click('.row:has-text("Cài đặt")');
    await page.click('.seg:has-text("Tối")');
    ok((await page.getAttribute('html', 'data-theme')) === 'dark', 'Đổi sang giao diện tối');
    await page.click('[role=switch][aria-label="Furigana"]');
    await page.waitForTimeout(400);
    await page.reload();
    await page.waitForSelector('.progress');
    ok((await page.getAttribute('html', 'data-theme')) === 'dark' && (await page.evaluate(() => document.documentElement.classList.contains('no-furi'))), 'Cài đặt còn sau khi mở lại');
    return p;
  },

  async kho({ ok, browser, origin }) {
    const p = await phone(browser, origin, {
      serviceWorkers: 'block',
      init: () => {
        // Kho kẹt: hỏi mà không bao giờ có trả lời
        if (sessionStorage.getItem('kho') === 'ket') IDBFactory.prototype.open = () => ({});
      },
    });
    const { page } = p;
    const learnt = () => page.evaluate(async () => Object.keys((await import('./js/store.js')).state().cards).length);
    const inDb = () => page.evaluate(() => new Promise((done) => (indexedDB.open('karuta', 1).onsuccess = (e) => (e.target.result.transaction('kv').objectStore('kv').get('tien-do').onsuccess = (g) => done(Object.keys(g.target.result?.cards || {}).length)))));
    const learnOne = async () => {
      const n = await learnt();
      while ((await learnt()) === n) await doStep(page);
      return n + 1;
    };
    await page.goto(`${origin}${SUB}karuta/`);
    await home(page);
    await goto(page, '#hoc', '.run');
    let n = await learnOne();
    await page.waitForTimeout(400);
    // Rớt một lần: app tự nối lại
    await page.evaluate(() => {
      const real = IDBDatabase.prototype.transaction;
      IDBDatabase.prototype.transaction = function () {
        IDBDatabase.prototype.transaction = real;
        throw new DOMException('Connection to Indexed Database server lost', 'UnknownError');
      };
    });
    n = await learnOne();
    await page.waitForTimeout(400);
    ok((await inDb()) === n, 'Kho dữ liệu rớt kết nối một lần: app nối lại và ghi tiếp');
    // Rớt hẳn tới lúc tắt app
    await page.evaluate(() => {
      IDBDatabase.prototype.transaction = () => {
        throw new DOMException('Connection to Indexed Database server lost', 'UnknownError');
      };
    });
    n = await learnOne();
    await page.waitForTimeout(400);
    await page.reload();
    await page.waitForSelector('.run');
    await page.waitForTimeout(200);
    ok((await learnt()) === n && (await inDb()) === n, `Kho rớt hẳn giữa buổi học: lần mở sau vẫn còn đủ ${n} thẻ, hai nơi khớp lại`);
    // Đóng trang ngay sau khi chấm, chưa kịp ghi
    n = await learnOne();
    await page.reload();
    await page.waitForSelector('.run');
    ok((await learnt()) === n, 'Đóng app ngay sau khi chấm thẻ: thẻ đó vẫn được lưu');
    // Kho kẹt lúc mở app
    await page.evaluate(() => sessionStorage.setItem('kho', 'ket'));
    await page.reload();
    await page.waitForSelector('.run', { timeout: 6000 });
    ok((await learnt()) === n, 'Kho kẹt lúc mở app: vẫn vào được, tiến độ còn nguyên');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForSelector('.slow', { timeout: 8000 });
    ok((await learnt()) === 0 && !(await page.evaluate(() => localStorage.getItem('karuta-tien-do'))), 'Kẹt mà không có bản dự phòng: app nói rõ và chờ, không ghi đè tiến độ trống');
    await page.evaluate(() => sessionStorage.clear());
    await page.reload();
    await page.waitForSelector('.run');
    ok((await learnt()) === n, 'Hết kẹt thì mở lại thấy đủ tiến độ');
    return p;
  },

  async choi({ ok, browser, origin }) {
    const p = await phone(browser, origin);
    const { page } = p;
    await page.goto(`${origin}${SUB}karuta/`);
    await home(page);
    await seed(page, 5);
    await goto(page, '#choi', '.modes');
    await page.click('.modes [role=radio]:has-text("Đọc nghĩa")');
    await page.click('text=Vào sân');
    await page.waitForSelector('.tatami .fuda');
    const total = (await page.$$('.tatami .fuda')).length;
    // Chơi như người thật: đọc nghĩa rồi chạm đúng lá, cố ý chạm sai lá đầu tiên
    let wrong = 0;
    for (let k = 0; k < 14 && !(await page.$('.k-end')); k++) {
      const vi = await page.waitForFunction((old) => { const t = document.querySelector('.k-vi')?.textContent; return document.querySelector('.k-end') ? 'het' : t && t !== old ? t : false; }, await page.evaluate(() => window.lastVi || ''), { timeout: 9000 }).then((x) => x.jsonValue());
      if (vi === 'het') break;
      const n = await page.evaluate(async (vi) => {
        window.lastVi = vi;
        const { CARDS } = await import('./js/cards.js');
        return CARDS.filter((c) => c.vi === vi).map((c) => c.n).find((n) => document.querySelector(`.tatami .fuda[data-n="${n}"]:not(.taken)`));
      }, vi);
      if (!wrong) {
        wrong = 1;
        await page.click(`.tatami .fuda:not([data-n="${n}"]):not(.taken)`);
      } else await page.click(`.tatami .fuda[data-n="${n}"]`);
    }
    await page.waitForSelector('.k-end', { timeout: 6000 });
    const result = await page.textContent('.k-end .lead');
    ok(result.startsWith(`${total - 1} – 1`), `Chơi trọn ván karuta (${result.trim()})`);
    const st = await saved(page);
    ok(Object.values(st.games.wins).reduce((a, x) => a + x, 0) === 1 && st.games.best.nghia > 0, 'Ghi nhận ván thắng và thời gian trung bình');
    ok((await page.$$('.k-end .mini')).length === 1, 'Chỉ ra lá bị mất');
    await shot(page, 'choi-ket-qua');

    for (const [hash, name] of [['#phan-biet', 'Phân biệt thẻ dễ lẫn'], ['#am-doc', 'Bẫy âm đọc'], ['#han-viet', 'Bẫy Hán Việt']]) {
      await goto(page, hash, '.run.plain .opt');
      for (let k = 0; k < 40 && (await page.$('.run.plain')); k++) {
        const o = await page.$('.opt:not([disabled])');
        if (o) await o.click({ timeout: 2000 }).catch(() => {});
        const next = await page.$('.dock .btn');
        if (next) await next.click({ timeout: 2000 }).catch(() => {});
      }
      ok(await page.waitForFunction(() => !document.querySelector('.run.plain') && document.querySelector('.page'), null, { timeout: 5000 }).then(() => true, () => false), `${name}: làm hết lượt`);
    }
    const reads = Object.keys((await saved(page)).reads);
    const hv = reads.filter((k) => k.startsWith('hv:')).length;
    ok(reads.length - hv === 10 && hv === 10, 'Bẫy âm đọc và Bẫy Hán Việt nhớ riêng chữ nào đã đúng');

    await goto(page, '#nghe', '.listen');
    await page.click('[aria-label="Phát"]');
    await page.waitForSelector('[aria-label="Tạm dừng"]', { timeout: 8000 });
    const at = () => page.textContent('.listen .cap');
    const a = await at();
    await page.click('[aria-label="Thẻ sau"]');
    ok(a.startsWith('1 trên') && (await at()).startsWith('2 trên'), 'Nghe rảnh tay: phát và chuyển thẻ');
    return p;
  },

  async pin({ ok, browser, origin }) {
    const p = await phone(browser, origin);
    const { page } = p;
    await page.clock.install();
    await page.goto(`${origin}${SUB}karuta/`);
    await home(page);
    await page.evaluate(() => {
      window.held = 0;
      window.acs = [];
      const { AudioContext: AC } = window;
      window.AudioContext = class extends AC { constructor(...a) { super(...a); window.acs.push(this); } };
      const request = async () => { window.held++; let on = true; const l = new EventTarget(); l.release = async () => { if (on) { on = false; window.held--; l.dispatchEvent(new Event('release')); } }; return l; };
      Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
    });
    const held = () => page.waitForTimeout(150).then(() => page.evaluate(() => window.held));
    const sound = () => page.evaluate(() => window.acs.map((c) => c.state).join());
    ok((await held()) === 0, 'Màn chính: không giữ sáng');
    await page.click('.start .btn');
    await page.waitForSelector('.run[data-step="intro"]');
    ok((await held()) === 1 && (await sound()) === 'running', 'Đang học: giữ sáng');
    await page.clock.fastForward(100e3);
    ok((await held()) === 1, 'Nghĩ hơn một phút rưỡi: vẫn sáng');
    ok((await sound()) === 'suspended', 'Im tiếng một lúc: bộ phát tiếng đã nghỉ');
    await page.clock.fastForward(30e3);
    ok((await held()) === 0, 'Hơn hai phút không chạm: thôi giữ sáng');
    const before = JSON.stringify(await saved(page));
    await page.click('.dock .btn');
    ok((await held()) === 1, 'Chạm lại: giữ sáng tiếp, học tiếp đúng chỗ');
    ok(JSON.stringify(await saved(page)) === before, 'Tiến độ không đổi khi màn hình nghỉ');
    await page.evaluate(async () => (await import('./js/audio.js')).sfx('good'));
    await page.waitForTimeout(200);
    ok((await sound()) === 'running', 'Có tiếng động thì bộ phát tiếng bật lại');
    await page.evaluate(() => (location.hash = '#nha'));
    await page.waitForSelector('.run', { state: 'detached' });
    ok((await held()) === 0, 'Rời lượt học: thôi giữ sáng');
    return p;
  },

  async 'man-hinh'({ ok, browser, origin }) {
    const list = ['#hom-nay', '#choi', '#the', '#tien-do', '#hoc', '#karuta', '#phan-biet', '#am-doc', '#han-viet', '#nghe', '#ghep-cau', '#tinh-huong', '#khong-co-trang-nay'];
    const all = { errors: [], external: [], ctx: { close: async () => {} } };
    await Promise.all(
      [[320, 568, 'light'], [390, 844, 'dark'], [820, 1180, 'light'], [1280, 800, 'dark']].map(async ([width, height, colorScheme]) => {
        const p = await phone(browser, origin, { viewport: { width, height }, colorScheme, serviceWorkers: 'block' });
        await p.page.goto(`${origin}${SUB}karuta/`);
        await home(p.page);
        await seed(p.page, 9);
        const bad = [];
        for (const hash of list) {
          await p.page.evaluate((x) => (location.hash = x), hash);
          await p.page.waitForTimeout(250);
          const r = await p.page.evaluate(() => {
            const v = document.getElementById('view');
            const small = [...v.querySelectorAll('button')].filter((b) => { const x = b.getBoundingClientRect(); return x.width && (x.width < 43.5 || x.height < 43.5) && !b.closest('svg'); }).length;
            return { over: document.documentElement.scrollWidth - document.documentElement.clientWidth, empty: !v.children.length, small };
          });
          if (r.over > 0 || r.empty || r.small) bad.push(`${hash} ${JSON.stringify(r)}`);
        }
        ok(!bad.length, `${width}×${height} ${colorScheme === 'dark' ? 'tối' : 'sáng'}: ${list.length} màn hình${bad.length ? `: ${bad.join('; ')}` : ''}`);
        if (width === 390) {
          // Furigana dài hơn chữ (急|きゅう) phải nằm ngay giữa và không đẩy chữ hai bên ra
          const r = await p.page.evaluate(async () => {
            const [{ CARDS }, { jp }] = await Promise.all([import('./js/cards.js'), import('./js/ui.js')]);
            const all = [];
            const walk = (x) => (typeof x === 'string' ? x.includes('|') && all.push(x) : x && typeof x === 'object' && Object.values(x).forEach(walk));
            walk(CARDS);
            const box = document.createElement('div');
            document.getElementById('view').replaceChildren(box);
            for (const x of all) box.appendChild(document.createElement('p')).append(jp(x, 'line'));
            const rect = (node) => { const g = document.createRange(); g.selectNodeContents(node); return g.getBoundingClientRect(); };
            const off = [...box.querySelectorAll('.spill')].map((el) => { const a = rect(el.firstChild); const b = rect(el.querySelector('rt span')); return Math.max(Math.abs(a.left + a.right - b.left - b.right) / 2, Math.abs(el.getBoundingClientRect().width - a.width)); });
            return { n: off.length, worst: Math.max(...off) };
          });
          // Mọi kiểu bước, trước và sau khi lật: chỗ để hình không được trống, không tràn ngang
          const steps = await p.page.evaluate(async () => {
            const [S, { emptyState }, { replace, state }, { dayOf }, { default: learn }, { isPattern }] = await Promise.all(['session', 'state', 'store', 'days', 'views/learn', 'cards'].map((m) => import(`./js/${m}.js`)));
            const st = emptyState();
            const rnd = S.seeded(3);
            const kinds = new Map(); // kiểu bước (tách mẫu câu và từ) → một bước thật do app soạn ra
            for (let d = dayOf() - 40; d < dayOf(); d++) {
              for (const hour of [8, 18]) {
                st.session = S.compose(st, d, { hour, rnd });
                while (st.session.q.length && !st.session.done) {
                  const it = st.session.q[st.session.i];
                  const key = it.n ? `${it.k} ${isPattern(it.n) ? 'mẫu' : 'từ'}` : it.k;
                  if (!kinds.has(key)) kinds.set(key, { ...it });
                  S.answer(st, { g: 3, hour, ms: 8000 });
                }
              }
            }
            st.session = null;
            replace(st);
            HTMLMediaElement.prototype.play = () => Promise.resolve();
            const v = document.getElementById('view');
            const bad = [];
            const look = (key, when) => {
              const art = v.querySelector('.run-art');
              if (art.offsetHeight > 0 && !art.querySelector('img, .back')) bad.push(`${key} ${when}: trống ${art.offsetHeight} px`);
              if ([...v.querySelectorAll('.sent')].some((x) => !x.querySelector(':scope > .say-btn')?.offsetWidth)) bad.push(`${key} ${when}: câu thiếu loa`);
              if ([...v.querySelectorAll('.say-btn')].some((x) => x.offsetWidth < 44 || x.offsetHeight < 44)) bad.push(`${key} ${when}: loa quá nhỏ để bấm`);
              if (document.documentElement.scrollWidth > innerWidth || v.querySelector('.run-body').scrollWidth > v.querySelector('.run-body').clientWidth) bad.push(`${key} ${when}: tràn ngang`);
            };
            for (const [key, it] of kinds) {
              state().session = { day: dayOf(), kind: 'ride', q: [it, it], i: 0, t0: Date.now(), done: false, nw: {}, log: [] };
              v.replaceChildren();
              const leave = learn.render(v, { name: 'hoc', arg: '', go: () => {} });
              await new Promise((r) => setTimeout(r, 260));
              look(key, 'lúc hỏi');
              v.querySelector('.dock .btn')?.click();
              await new Promise((r) => setTimeout(r, 260));
              look(key, 'sau khi lật');
              leave?.();
            }
            return { bad, kinds: [...kinds.keys()] };
          });
          ok(!steps.bad.length && steps.kinds.length >= 10, `${steps.kinds.length} kiểu bước (${steps.kinds.join(', ')}): chỗ để hình không trống, câu nào cũng có loa${steps.bad.length ? `: ${steps.bad.join('; ')}` : ''}`);
          ok(r.n > 90 && r.worst < 0.6, `Furigana dài nằm giữa chữ ở cả ${r.n} chỗ (lệch nhiều nhất ${r.worst.toFixed(1)} px)`);
        }
        all.errors.push(...p.errors);
        all.external.push(...p.external);
        await p.ctx.close();
      }),
    );
    return all;
  },

  async 'vi-yen'({ ok, browser, tmp, note }) {
    const site = path.join(tmp, 'site-cu', 'Money-managing');
    try {
      archive(OLD_VI_YEN, site);
    } catch (e) {
      note(`bỏ qua: không lấy được Ví Yên bản ${OLD_VI_YEN} (${String(e.message).split('\n')[0]})`);
      return null;
    }
    const origin = await serve(path.dirname(site));
    const base = origin + SUB;
    const [a, b] = await Promise.all([phone(browser, origin), phone(browser, origin)]); // a: mở Ví Yên trước · b: mở thẳng Karuta
    for (const x of [a, b]) {
      await x.page.goto(base);
      await x.page.waitForSelector('#view-overview');
      await x.page.evaluate(() => navigator.serviceWorker.ready);
      await x.page.reload();
      await x.page.waitForSelector('#view-overview');
    }
    ok((await controller(b.page)).endsWith(`/${SUB}sw.js`), `Máy đang có Ví Yên bản cũ (${OLD_VI_YEN})`);
    copyProject(ROOT, site); // gộp vào main → GitHub Pages phát hành bản mới

    // Ứng dụng đang mở tự dò bản mới (như khi quay lại app); thông báo chỉ hiện 12 giây nên chờ ngay ở trang đang mở
    await a.page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
    await a.page.waitForSelector('#toast.show .toast-action', { timeout: 20000 });
    await Promise.all([a.page.waitForEvent('load', { timeout: 20000 }), a.page.click('#toast .toast-action')]);
    await a.page.waitForSelector('#view-overview');
    ok((await a.page.evaluate(() => caches.keys())).includes(`vi-yen-v${VI_YEN}`), `Mở Ví Yên, bấm Cập nhật: lên bản ${VI_YEN}`);
    a.shells.length = 0;
    await a.page.goto(`${base}karuta/`);
    await home(a.page, 30000);
    ok(a.shells[0] === 'karuta', 'Sau đó Karuta mở thẳng');
    const stray = await a.page.evaluate(async () => {
      for (const k of await caches.keys()) if (k.startsWith('vi-yen-') && (await (await caches.open(k)).keys()).some((r) => r.url.includes('/karuta/'))) return true;
      return false;
    });
    ok(!stray, 'Bộ nhớ đệm của Ví Yên không chứa file của Karuta');

    b.shells.length = 0;
    await b.page.goto(`${base}karuta/`);
    await home(b.page, 30000);
    ok(b.shells.at(-1) === 'karuta', `Mở thẳng Karuta: vào được (${b.shells.join(' → ')})`);
    ok((await controller(b.page)).endsWith('/karuta/sw.js'), 'Karuta có service worker riêng');
    ok((await b.page.evaluate(() => sessionStorage.getItem('karuta-shell-fix'))) === null, 'Đã dọn cờ tạm');
    await b.page.goto(base);
    await b.page.waitForSelector('#view-overview');
    ok(true, 'Ví Yên vẫn mở bình thường');
    await b.ctx.setOffline(true);
    await b.page.goto(`${base}karuta/`);
    await home(b.page);
    await b.page.goto(base);
    await b.page.waitForSelector('#view-overview');
    ok(true, 'Mất mạng: cả hai app đều mở đúng');
    b.errors.push(...a.errors);
    await a.ctx.close();
    return b;
  },

  async 'nang-cap'({ ok, browser, tmp, note }) {
    const site = path.join(tmp, 'site-karuta-cu', 'Money-managing');
    try {
      archive(OLD_KARUTA, site);
    } catch (e) {
      note(`bỏ qua: không lấy được Karuta bản ${OLD_KARUTA} (${String(e.message).split('\n')[0]})`);
      return null;
    }
    const origin = await serve(path.dirname(site));
    const p = await phone(browser, origin, { init: () => Object.defineProperty(Navigator.prototype, 'standalone', { get: () => true }) });
    const { page } = p;
    const ready = () => page.waitForFunction(() => /Đã sẵn sàng/.test(document.querySelector('.row.status')?.textContent), null, { timeout: 45000 });
    const cached = () => page.evaluate(async () => (await (await caches.open('karuta-media-v1')).keys()).map((r) => new URL(r.url).pathname.split('/karuta/')[1]).sort());
    await page.goto(`${origin}${SUB}karuta/`);
    await home(page);
    await seed(page, 4);
    // Từ lần mở thứ hai, như app đã cài trên máy
    await until(page, () => !!navigator.serviceWorker.controller, null, 20000);
    await page.goto(`${origin}${SUB}karuta/?tu=man-hinh-chinh#tien-do`);
    await page.waitForSelector('.row.status');
    await ready();
    const [st0, media0] = [await saved(page), await cached()];
    // Phát hành: thư mục trên máy chủ thành đúng bản mới, file tiếng cũ không còn
    fs.rmSync(path.join(site, 'karuta'), { recursive: true, force: true });
    copyProject(ROOT, site);
    const asked = [];
    page.on('request', (r) => asked.push(r.url().split('/karuta/')[1] || ''));
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
    await page.waitForSelector('#toast:not([hidden]) button', { timeout: 20000 });
    asked.length = 0;
    await Promise.all([page.waitForEvent('load', { timeout: 20000 }), page.click('#toast button')]);
    await page.waitForSelector('.row.status');
    ok((await page.evaluate(async () => (await import('./js/version.js')).APP_VERSION)) === VERSION && !(await page.evaluate(() => caches.keys())).some((k) => /^karuta-v/.test(k) && k !== `karuta-v${VERSION}`), `Bấm Cập nhật: từ bản cũ (${OLD_KARUTA}) lên ${VERSION}`);
    const st1 = await saved(page);
    // So từng phần: thẻ, nhật ký, mẹo, điểm… phải y hệt; cài đặt thì mục nào của bản cũ cũng giữ giá trị cũ (bản mới có thể thêm mục)
    const lost = Object.keys(st0).filter((k) => k !== 'set' && JSON.stringify(st1[k]) !== JSON.stringify(st0[k])).concat(Object.keys(st0.set).filter((k) => st1.set[k] !== st0.set[k]));
    ok(Object.keys(st1.cards).length > 10 && !lost.length, `Tiến độ ${Object.keys(st1.cards).length} thẻ và cài đặt còn nguyên${lost.length ? `, lệch ở: ${lost}` : ''}`);
    await ready();
    const [media1, want] = [await cached(), await page.evaluate(async () => (await import('./js/media.js')).mediaList().sort())];
    ok(JSON.stringify(media1) === JSON.stringify(want), `Ngăn hình và tiếng đúng ${want.length} file của bản mới, không còn file cũ`);
    const again = asked.filter((u) => /^(img|audio)\//.test(u) && media0.includes(u));
    const fresh = want.filter((u) => !media0.includes(u));
    ok(!again.filter((u) => u.startsWith('audio/')).length, `Chỉ tải ${fresh.length} file mới`);
    // Từng file tiếng trong máy đúng là file mà mục lục mới cần
    const wrong = await page.evaluate(async () => {
      const [{ PACKS }, { packUrl }, cache] = await Promise.all([import('./js/data/am-thanh.js'), import('./js/audio.js'), caches.open('karuta-media-v1')]);
      const bad = [];
      for (const [i, name] of PACKS.entries()) {
        const res = await cache.match(new URL(packUrl(i + 1), location.href));
        const sum = res && new Uint8Array(await crypto.subtle.digest('SHA-256', await res.arrayBuffer()));
        if (!sum || !name.endsWith([...sum.slice(0, 4)].map((x) => x.toString(16).padStart(2, '0')).join(''))) bad.push(name);
      }
      return bad;
    });
    ok(!wrong.length, `Tiếng trong máy khớp mục lục mới${wrong.length ? `, sai ${wrong}` : ''}`);
    await p.ctx.setOffline(true);
    await page.goto(`${origin}${SUB}karuta/`);
    await home(page);
    ok((await page.evaluate(async () => (await import('./js/audio.js')).play('s10'))) === true, 'Lên bản mới xong, mất mạng vẫn nghe được');

    // Cài xong để mở liền tới lúc có bản sau, chưa tắt lần nào: bấm Cập nhật cũng phải lên ngay
    const q = await phone(browser, origin);
    await q.page.goto(`${origin}${SUB}karuta/`);
    await home(q.page);
    await until(q.page, () => !!navigator.serviceWorker.controller, null, 20000);
    for (const f of ['sw.js', 'js/version.js']) {
      const at = path.join(site, 'karuta', f);
      fs.writeFileSync(at, fs.readFileSync(at, 'utf8').replace(VERSION, '99.0.0'));
    }
    await q.page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
    await q.page.waitForSelector('#toast:not([hidden]) button', { timeout: 20000 });
    const reloaded = await Promise.all([q.page.waitForEvent('load', { timeout: 8000 }), q.page.click('#toast button')]).then(() => true, () => false);
    ok(reloaded && (await q.page.evaluate(async () => (await import('./js/version.js')).APP_VERSION)) === '99.0.0', 'Mở liền từ lúc cài tới lúc có bản sau: bấm Cập nhật cũng lên ngay');
    p.errors.push(...q.errors);
    p.external.push(...q.external);
    await q.ctx.close();
    return p;
  },

  async claude({ ok, browser, origin }) {
    // Nơi cất giả, dùng chung cho hai "máy" của cùng một người
    const cloud = { data: null, writes: 0 };
    const open = async () => {
      const p = await phone(browser, origin, { serviceWorkers: 'block' });
      await p.page.exposeFunction('cloudGet', () => cloud.data);
      await p.page.exposeFunction('cloudSet', (v) => ((cloud.data = v), cloud.writes++, undefined));
      await p.page.addInitScript(() => {
        const listeners = [];
        const emit = async () => {
          const d = await window.cloudGet();
          listeners.forEach((fn) => fn({ exists: d !== null, data: () => d, metadata: { fromCache: false, hasPendingWrites: false } }));
        };
        const doc = (at) => ({ path: at, onSnapshot: (fn) => (listeners.push(fn), setTimeout(emit, 150), () => {}), set: async (v) => (await window.cloudSet({ ...v, path: at }), emit()) });
        window.claude = { use: async (name) => ({ db: { doc }, user: { id: async () => 'nguoi-hoc' }, downloads: { save: async (f) => void (window.savedFile = f) } })[name] || null };
      });
      await p.page.goto(`${origin}${SUB}karuta/`);
      await home(p.page);
      return p;
    };
    const p = await open();
    ok(!(await p.page.evaluate(() => navigator.serviceWorker?.getRegistration().then((r) => !!r))), 'Trong Claude: không cài service worker');
    await p.page.waitForTimeout(300);
    ok(cloud.writes === 0, 'Chưa học gì thì chưa ghi gì');
    await p.page.click('.start .btn');
    await p.page.waitForSelector('.run');
    for (let i = 0; i < 3; i++) await doStep(p.page);
    await p.page.click('[aria-label="Nghỉ, để lát học tiếp"]');
    await home(p.page);
    await until(p.page, async () => (await window.cloudGet())?.json?.includes('"lay"'), null, 9000);
    ok(cloud.data.path === 'data/users/nguoi-hoc/tien-do', 'Tiến độ lưu vào chỗ riêng của người học');
    ok(Object.keys(JSON.parse(cloud.data.json).cards).length === 3, 'Ba thẻ vừa gặp đã được lưu');
    await goto(p.page, '#tien-do', '.progress');
    ok(/theo tài khoản Claude/.test(await p.page.textContent('.progress')), 'Phần sao lưu nói rõ tiến độ lưu ở đâu');
    await p.page.click('text=Sao lưu và khôi phục');
    await p.page.click('text=Lưu file tiến độ');
    await p.page.waitForFunction(() => window.savedFile?.filename?.endsWith('.json'));
    ok(true, 'Lưu file qua Claude');
    await p.page.keyboard.press('Escape');
    // Khung xem của Claude tự đặt sáng tối cho trang
    const theme = () => p.page.getAttribute('html', 'data-theme');
    const frame = (v) => p.page.evaluate((v) => (document.documentElement.dataset.theme = v), v);
    await frame('dark');
    await p.page.click('.row:has-text("Cài đặt")');
    await p.page.click('.seg:has-text("Sáng")');
    const mine = await theme();
    await frame('dark');
    await p.page.waitForTimeout(50);
    const kept = await theme();
    await p.page.click('.seg:has-text("Theo máy")');
    ok(mine === 'light' && kept === 'light' && (await theme()) === 'dark', 'Sáng tối: theo khung của Claude, tự chọn thì giữ lựa chọn');
    const q = await open();
    await until(q.page, async () => Object.keys((await import('./js/store.js')).state().cards).length === 3);
    await q.page.waitForSelector('text=Đi tiếp');
    ok(true, 'Mở trên máy khác: thấy lại tiến độ và chỗ đang học dở');
    p.errors.push(...q.errors);
    await q.ctx.close();
    return p;
  },
};

// ---------- Chạy ----------

(async () => {
  const names = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(PARTS);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'karuta-e2e-'));
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const site = path.join(tmp, 'site');
  fs.mkdirSync(site);
  fs.symlinkSync(ROOT, path.join(site, 'Money-managing'));
  const origin = await serve(site);
  const run = async (name) => {
    const lines = [];
    const ok = (cond, msg) => {
      if (!cond) failures++;
      lines.push(`  ${cond ? '✓' : '✗'} ${msg}`);
    };
    const t0 = Date.now();
    const browser = await chromium.launch();
    try {
      const p = await PARTS[name]({ ok, browser, origin, tmp, note: (m) => lines.push(`  – ${m}`) });
      if (p) {
        ok(!p.external.length, `Không có yêu cầu mạng ra ngoài${p.external.length ? `: ${p.external.join(', ')}` : ''}`);
        const errs = realErrors(p.errors);
        ok(!errs.length, `Không có lỗi JavaScript${errs.length ? `: ${errs.join(' | ')}` : ''}`);
      }
    } catch (e) {
      ok(false, `dừng giữa chừng: ${e.stack}`);
      for (const [i, page] of (browser.pages || []).entries()) if (!page.isClosed()) await shot(page, `hong-${name}-${i}`);
    } finally {
      await browser.close();
    }
    console.log(`${name} (${((Date.now() - t0) / 1000).toFixed(0)} giây)\n${lines.join('\n')}`);
  };
  try {
    // Ba phần một lúc: đủ nhanh mà máy yếu vẫn chạy nổi
    const left = [...names];
    await Promise.all([0, 1, 2].map(async () => { while (left.length) await run(left.shift()); }));
  } finally {
    servers.forEach((s) => s.kill());
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(failures ? `\n✗ ${failures} chỗ hỏng` : '\n✓ Tất cả đều đạt');
  process.exit(failures ? 1 : 0);
})().catch((e) => {
  servers.forEach((s) => s.kill());
  console.error(e);
  process.exit(1);
});
