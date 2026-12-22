// Kiểm thử đầu-cuối Cổ Hoặc Tử trên Chromium giả lập iPhone 13.
// Chạy từ thư mục gốc của dự án: node co-hoac-tu/tests/e2e.cjs
// Script tự mở máy chủ tĩnh (python3) trên 127.0.0.1, phục vụ dưới /Money-managing/ như GitHub Pages:
//  1. thư mục dự án hiện tại: mở lần đầu, xem tiểu sử, ngoại tuyến, không đụng tới Ví Yên;
//  2. Ví Yên bản cũ (mặc định git 867776c = 1.2.0, chưa biết thư mục co-hoac-tu/) + Cổ Hoặc Tử hiện tại:
//     service worker cũ của Ví Yên trả lời thay bằng giao diện của nó → Cổ Hoặc Tử phải tự gỡ;
//  3. máy đang có Ví Yên 1.2.0, rồi bản hiện tại được phát hành lên cùng địa chỉ (gộp vào main):
//     mở Ví Yên trước (báo bản mới → Cập nhật) hoặc mở thẳng Cổ Hoặc Tử trước, cả hai đều phải vào được;
//  4. máy đã cài Cổ Hoặc Tử bản trước (mặc định git a3a924a = 1.1.0) và đã thêm ảnh, rồi bản hiện tại được
//     phát hành: app báo bản mới → Cập nhật → lên bản mới, ảnh vẫn còn.
// Biến môi trường: OLD_VI_YEN (mã git của Ví Yên bản cũ), OLD_CHT (mã git của Cổ Hoặc Tử bản trước),
// SHOTS (thư mục lưu ảnh chụp, tuỳ chọn).

const { chromium, devices } = require('playwright');
const { spawn, execSync } = require('child_process');
const { pathToFileURL } = require('url');
const fs = require('fs');
const path = require('path');
const os = require('os');
const net = require('net');

const ROOT = path.resolve(__dirname, '..', '..');
const OLD_VI_YEN = process.env.OLD_VI_YEN || '867776c';
const OLD_CHT = process.env.OLD_CHT || 'a3a924a';
const VERSION = fs.readFileSync(path.join(ROOT, 'co-hoac-tu', 'js', 'version.js'), 'utf8').match(/APP_VERSION = '([^']+)'/)[1];
const VI_YEN = fs.readFileSync(path.join(ROOT, 'js', 'version.js'), 'utf8').match(/APP_VERSION = '([^']+)'/)[1];
const SHOTS = process.env.SHOTS || '';
const SUB = 'Money-managing/';
let TOTAL = 0; // số nhân vật của bản hiện tại, đọc từ dữ liệu khi chạy

// Số nhân vật của một bản app (thư mục gốc dự án của bản ấy).
const countCharacters = async (root) =>
  (await import(pathToFileURL(path.join(root, 'co-hoac-tu', 'js', 'data', 'index.js')).href)).CHARACTERS.length;

let failures = 0;
const ok = (cond, msg) => {
  if (cond) console.log('  ✓', msg);
  else {
    failures++;
    console.log('  ✗', msg);
  }
};
const servers = [];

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
  const proc = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', dir], { stdio: 'ignore' });
  servers.push(proc);
  const url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 100; i++) {
    try {
      await fetch(url);
      return url;
    } catch {
      /* chưa sẵn sàng */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`Không mở được máy chủ thử cho ${dir}`);
}

// Chép dự án hiện tại (bỏ .git, node_modules, dist) — như những gì GitHub Pages phát hành sau khi gộp.
function copyProject(src, dest) {
  fs.cpSync(src, dest, {
    recursive: true,
    force: true,
    filter: (p) => !path.relative(src, p).split(path.sep).some((s) => s === '.git' || s === 'node_modules' || s === 'dist'),
  });
}

function archive(rev, dest) {
  fs.mkdirSync(dest, { recursive: true });
  execSync(`git -C "${ROOT}" archive ${rev} | tar -x -C "${dest}"`, { stdio: ['ignore', 'ignore', 'pipe'] });
}
const oldViYen = (dest) => archive(OLD_VI_YEN, dest);

async function newPhone(browser, origin) {
  const ctx = await browser.newContext({
    ...devices['iPhone 13'],
    deviceScaleFactor: 1,
    locale: 'vi-VN',
    serviceWorkers: 'allow',
  });
  const page = await ctx.newPage();
  const errors = [];
  const external = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('request', (r) => {
    if (!r.url().startsWith(origin) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) external.push(r.url());
  });
  // Giao diện nào đang hiện sau mỗi lần tải trang: 'co-hoac-tu', 'so-tap' hoặc 'vi-yen' (Ví Yên không có data-app).
  const shells = [];
  page.on('domcontentloaded', async () => {
    shells.push(await page.evaluate(() => document.documentElement.dataset.app || 'vi-yen').catch(() => '?'));
  });
  return { ctx, page, errors, external, shells };
}

// Chờ danh sách hiện đủ nhân vật. n: một số, hoặc mảng các số chấp nhận được (bản cũ hay bản mới).
const listReady = (page, { n = TOTAL, timeout = 15000 } = {}) =>
  page.waitForFunction(
    (ns) => document.documentElement.dataset.app === 'co-hoac-tu' && ns.includes(document.querySelectorAll('#view-list a.card').length),
    [].concat(n),
    { timeout },
  );
// Trang có bị tràn ngang không (khổ điện thoại).
const noOverflowX = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const controller = (page) => page.evaluate(() => navigator.serviceWorker.controller?.scriptURL || '');
const cacheKeys = (page) => page.evaluate(() => caches.keys());
const fontsOk = (page) =>
  page.evaluate(async () => {
    const han = await document.fonts.load('900 40px "CHT Serif TC"', '南');
    const latin = await document.fonts.load('600 40px "CHT Oswald"', 'Ạ');
    return han.length > 0 && latin.length > 0;
  });
const realErrors = (errs) => errs.filter((e) => !/Failed to load resource|Failed to fetch dynamically imported module|module script/i.test(e));
// Ảnh chụp chỉ để xem lại, nên chụp hỏng không làm hỏng lượt kiểm thử.
const shot = async (page, name) => {
  if (!SHOTS) return;
  try {
    await page.screenshot({ path: path.join(SHOTS, `${name}.png`), timeout: 10000 });
  } catch (e) {
    console.log(`    (không chụp được ${name}: ${String(e.message).split('\n')[0]})`);
  }
};

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'co-hoac-tu-e2e-'));
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  TOTAL = await countCharacters(ROOT);
  const browser = await chromium.launch();
  try {
    // ---------------------------------------------------------------
    console.log('1. Mở lần đầu (dự án hiện tại)');
    const site1 = path.join(tmp, 'site1');
    fs.mkdirSync(site1);
    fs.symlinkSync(ROOT, path.join(site1, 'Money-managing'));
    const origin1 = await serve(site1);
    const base1 = origin1 + SUB;
    {
      const p = await newPhone(browser, origin1);
      await p.page.goto(base1 + 'co-hoac-tu/');
      await listReady(p.page);
      ok(p.shells[0] === 'co-hoac-tu', `Hiện ngay danh sách ${TOTAL} nhân vật`);
      await p.page.evaluate(() => navigator.serviceWorker.ready);
      await p.page.reload();
      await listReady(p.page);
      ok((await controller(p.page)).endsWith('/co-hoac-tu/sw.js'), 'Đã có service worker riêng');
      ok(await fontsOk(p.page), 'Font chữ Hán và Oswald tải được');
      await p.page.click('a.card[href="#tran-hao-nam"]');
      await p.page.waitForSelector('#view-detail h1');
      ok((await p.page.textContent('#view-detail h1')) === 'Trần Hạo Nam', 'Bấm tên → mở tiểu sử Trần Hạo Nam');
      const search = await p.page.$eval('#view-detail [data-img-search]', (a) => ({ href: a.href, target: a.target, rel: a.rel }));
      ok(
        search.href.startsWith('https://www.google.com/search?tbm=isch&q=') &&
          decodeURIComponent(search.href).includes('陳浩南 古惑仔') &&
          search.target === '_blank' &&
          /noopener/.test(search.rel),
        'Nút Tìm ảnh mở Google Hình ảnh với tên 陳浩南 ở thẻ mới',
      );
      await shot(p.page, '1-detail');
      ok(/^≈ \d+ phút đọc$/.test((await p.page.textContent('#view-detail .read-time')).trim()), 'Tiểu sử ghi thời gian đọc');
      ok(await noOverflowX(p.page), 'Tiểu sử không tràn ngang trên khổ iPhone');
      await p.page.click('#view-detail .toc summary');
      const steps = await p.page.$$eval('#view-detail .life > .step', (els) => els.length);
      const k = Math.min(4, steps - 1);
      await p.page.click(`#view-detail .toc button[data-step="${k}"]`);
      await p.page.waitForFunction(
        (i) => {
          const top = document.querySelectorAll('#view-detail .life > .step')[i].getBoundingClientRect().top;
          return top >= 0 && top < 160;
        },
        k,
        { timeout: 5000 },
      );
      ok(
        (await p.page.evaluate(() => location.hash)) === '#tran-hao-nam' &&
          (await p.page.evaluate((i) => document.activeElement === document.querySelectorAll('#view-detail .life > .step h3')[i], k)),
        `Mục lục: bấm chặng ${k + 1} → cuộn tới đúng chặng, địa chỉ vẫn #tran-hao-nam`,
      );
      await shot(p.page, '1-toc');
      await p.page.click('#view-detail [data-act="to-ja"]');
      await p.page.waitForFunction(
        () => {
          const top = document.querySelector('#view-detail .ja-sec').getBoundingClientRect().top;
          return top >= 0 && top < 160;
        },
        null,
        { timeout: 5000 },
      );
      const ja = await p.page.evaluate(() => {
        const story = document.querySelector('#view-detail .ja-story');
        const links = [...story.querySelectorAll('a.xref')].map((a) => a.textContent);
        return {
          hash: location.hash,
          focus: document.activeElement?.id,
          lang: story.lang,
          kana: /[぀-ヿ]/.test(story.textContent),
          heads: story.querySelectorAll('h4').length,
          links: links.length,
          hanNames: links.length > 0 && links.every((t) => /\p{Script=Han}/u.test(t) && !/[àáạảãâăèéẹêìíòóọôơùúụưđ]/i.test(t)),
          meta: story.querySelector('.ja-meta')?.textContent.trim(),
        };
      });
      ok(
        ja.hash === '#tran-hao-nam' && ja.focus === 'h-ja' && ja.lang === 'ja' && ja.kana && ja.heads > 5 && ja.links > 10 && ja.hanNames && /^約\d+分$/.test(ja.meta),
        'Nút Bản tiếng Nhật → cuộn tới bản kể tiếng Nhật (lang=ja, có chương, tên người ghi bằng chữ Hán, thời gian đọc)',
      );
      ok(await noOverflowX(p.page), 'Bản tiếng Nhật không tràn ngang trên khổ iPhone');
      await shot(p.page, '1-ja');
      await p.page.click('.tab[data-tab="events"]');
      await p.page.waitForSelector('#view-events .timeline');
      const evInfo = await p.page.evaluate(() => ({
        tags: [...document.querySelectorAll('#view-events .ev-tag')].map((t) => t.textContent),
        arcs: document.querySelectorAll('#view-events .ev-arc').length,
      }));
      ok(
        evInfo.tags.includes('Năm phát hành') && evInfo.tags.includes('Độc giả suy ra') && evInfo.tags.includes('Ngoài đời') && evInfo.arcs > 10,
        'Sự kiện: mỗi năm có nhãn nguồn gốc, kèm tên chặng truyện',
      );
      ok(await noOverflowX(p.page), 'Trang Sự kiện không tràn ngang');
      await shot(p.page, '1-events');

      await p.ctx.setOffline(true);
      await p.page.goto('about:blank');
      await p.page.goto(base1 + 'co-hoac-tu/#son-ke');
      await p.page.waitForSelector('#view-detail h1');
      ok((await p.page.textContent('#view-detail h1')) === 'Sơn Kê', 'Mất mạng: vẫn mở được tiểu sử Sơn Kê');
      ok(await fontsOk(p.page), 'Mất mạng: font vẫn có');
      await p.page.goto(base1 + 'co-hoac-tu/#su-kien');
      await p.page.waitForSelector('#view-events .timeline, #view-events h1');
      ok(!(await p.page.isHidden('#view-events')), 'Mất mạng: tab Sự kiện mở được');
      await p.ctx.setOffline(false);

      await p.page.goto(base1);
      await p.page.waitForSelector('#view-overview');
      await p.page.evaluate(() => navigator.serviceWorker.ready);
      ok(true, 'Ví Yên vẫn mở bình thường');
      await p.page.goto(base1 + 'co-hoac-tu/');
      await listReady(p.page);
      ok(p.shells[p.shells.length - 1] === 'co-hoac-tu', `Có Ví Yên ${VI_YEN}: Cổ Hoặc Tử vẫn mở thẳng`);
      const stray = await p.page.evaluate(async () => {
        for (const k of await caches.keys()) {
          if (!k.startsWith('vi-yen-')) continue;
          const reqs = await (await caches.open(k)).keys();
          if (reqs.some((r) => r.url.includes('/co-hoac-tu/'))) return true;
        }
        return false;
      });
      ok(!stray, 'Bộ nhớ đệm của Ví Yên không chứa file của Cổ Hoặc Tử');
      ok(p.external.length === 0, `Không có yêu cầu mạng ra ngoài${p.external.length ? `: ${p.external.join(', ')}` : ''}`);
      const errs = realErrors(p.errors);
      ok(errs.length === 0, `Không có lỗi JavaScript${errs.length ? `: ${errs.join(' | ')}` : ''}`);
      await p.ctx.close();
    }

    // ---------------------------------------------------------------
    console.log(`2. Máy còn Ví Yên bản cũ (${OLD_VI_YEN}), máy chủ cũng còn Ví Yên cũ`);
    let app2 = path.join(tmp, 'site2', 'Money-managing');
    try {
      oldViYen(app2);
      copyProject(path.join(ROOT, 'co-hoac-tu'), path.join(app2, 'co-hoac-tu'));
    } catch (e) {
      app2 = null;
      console.log(`  – bỏ qua: không lấy được Ví Yên bản ${OLD_VI_YEN} (${String(e.message).split('\n')[0]})`);
    }
    if (app2) {
      const origin2 = await serve(path.dirname(app2));
      const base2 = origin2 + SUB;
      const q = await newPhone(browser, origin2);
      await q.page.goto(base2);
      await q.page.waitForSelector('#view-overview');
      await q.page.evaluate(() => navigator.serviceWorker.ready);
      await q.page.reload();
      await q.page.waitForSelector('#view-overview');
      ok((await controller(q.page)).endsWith(`/${SUB}sw.js`), 'Ví Yên bản cũ đã cài service worker');
      q.shells.length = 0;
      await q.page.goto(base2 + 'co-hoac-tu/');
      await listReady(q.page, { timeout: 30000 });
      ok(q.shells[0] === 'vi-yen', `Lần đầu: Ví Yên cũ trả về giao diện của nó (${q.shells.join(' → ')})`);
      ok(q.shells[q.shells.length - 1] === 'co-hoac-tu', 'Cổ Hoặc Tử tự gỡ và mở đúng');
      ok((await controller(q.page)).endsWith('/co-hoac-tu/sw.js'), 'Cổ Hoặc Tử đã có service worker riêng');
      ok((await q.page.evaluate(() => sessionStorage.getItem('co-hoac-tu-shell-fix'))) === null, 'Đã dọn cờ tạm');
      await q.page.goto(base2);
      await q.page.waitForSelector('#view-overview');
      ok(true, 'Ví Yên vẫn mở bình thường');
      await q.ctx.setOffline(true);
      await q.page.goto(base2 + 'co-hoac-tu/');
      await listReady(q.page);
      ok(true, 'Mất mạng: Cổ Hoặc Tử vẫn mở đúng');
      await q.page.goto(base2);
      await q.page.waitForSelector('#view-overview');
      ok(true, 'Mất mạng: Ví Yên vẫn mở đúng');
      await q.ctx.setOffline(false);
      const errs = realErrors(q.errors);
      ok(errs.length === 0, `Không có lỗi JavaScript${errs.length ? `: ${errs.join(' | ')}` : ''}`);
      await q.ctx.close();
    }

    // ---------------------------------------------------------------
    console.log(`3. Máy đang có Ví Yên ${OLD_VI_YEN}, rồi bản hiện tại được phát hành (gộp vào main)`);
    let app3 = path.join(tmp, 'site3', 'Money-managing');
    try {
      oldViYen(app3);
    } catch (e) {
      app3 = null;
      console.log(`  – bỏ qua: không lấy được Ví Yên bản ${OLD_VI_YEN} (${String(e.message).split('\n')[0]})`);
    }
    if (app3) {
      const origin3 = await serve(path.dirname(app3));
      const base3 = origin3 + SUB;
      const a = await newPhone(browser, origin3); // mở Ví Yên trước
      const b = await newPhone(browser, origin3); // mở thẳng Cổ Hoặc Tử trước
      for (const x of [a, b]) {
        await x.page.goto(base3);
        await x.page.waitForSelector('#view-overview');
        await x.page.evaluate(() => navigator.serviceWorker.ready);
        await x.page.reload();
        await x.page.waitForSelector('#view-overview');
      }
      // Trước khi gộp: thư mục co-hoac-tu/ chưa có trên trang → không mở được.
      await b.page.goto(base3 + 'co-hoac-tu/');
      await b.page.waitForTimeout(1500);
      ok((await b.page.getAttribute('html', 'data-app')) !== 'co-hoac-tu', 'Trước khi gộp: Cổ Hoặc Tử chưa có trên trang');

      copyProject(ROOT, app3); // gộp vào main → GitHub Pages phát hành bản mới

      // a: mở Ví Yên → báo bản mới → Cập nhật → mở Cổ Hoặc Tử
      await a.page.goto(base3);
      await a.page.waitForSelector('#view-overview');
      let toastSeen = true;
      try {
        await a.page.waitForSelector('#toast.show .toast-action', { timeout: 20000 });
      } catch {
        toastSeen = false;
      }
      ok(toastSeen && (await a.page.textContent('#toast .toast-msg')) === 'Đã có phiên bản mới', 'Mở Ví Yên: báo "Đã có phiên bản mới"');
      if (toastSeen) {
        await Promise.all([a.page.waitForEvent('load', { timeout: 20000 }), a.page.click('#toast .toast-action')]);
        await a.page.waitForSelector('#view-overview');
      }
      const keysA = await cacheKeys(a.page);
      ok(keysA.includes(`vi-yen-v${VI_YEN}`) && !keysA.includes('vi-yen-v1.2.0'), `Bấm Cập nhật: Ví Yên lên ${VI_YEN} (${keysA.join(', ')})`);
      a.shells.length = 0;
      await a.page.goto(base3 + 'co-hoac-tu/');
      await listReady(a.page, { timeout: 30000 });
      ok(a.shells[0] === 'co-hoac-tu', `Sau đó Cổ Hoặc Tử mở thẳng (${a.shells.join(' → ')})`);
      await shot(a.page, '3-list');

      // b: Ví Yên cũ vẫn đang giữ, mở thẳng Cổ Hoặc Tử (như mở link trong Safari)
      b.shells.length = 0;
      await b.page.goto(base3 + 'co-hoac-tu/');
      await listReady(b.page, { timeout: 30000 });
      ok(b.shells[b.shells.length - 1] === 'co-hoac-tu', `Mở thẳng Cổ Hoặc Tử: vào được (${b.shells.join(' → ')})`);
      ok((await controller(b.page)).endsWith('/co-hoac-tu/sw.js'), 'Cổ Hoặc Tử có service worker riêng');
      await b.page.goto(base3);
      await b.page.waitForSelector('#view-overview');
      const keysB = await cacheKeys(b.page);
      console.log(`    (Ví Yên trên máy này: ${keysB.filter((k) => k.startsWith('vi-yen-')).join(', ')})`);
      ok(true, 'Ví Yên vẫn mở bình thường');

      for (const x of [a, b]) {
        const errs = realErrors(x.errors);
        ok(errs.length === 0, `Không có lỗi JavaScript${errs.length ? `: ${errs.join(' | ')}` : ''}`);
        await x.ctx.close();
      }
    }

    // ---------------------------------------------------------------
    console.log(`4. Đã cài Cổ Hoặc Tử bản trước (${OLD_CHT}) và thêm ảnh, rồi bản ${VERSION} được phát hành`);
    let app4 = path.join(tmp, 'site4', 'Money-managing');
    try {
      archive(OLD_CHT, app4);
    } catch (e) {
      app4 = null;
      console.log(`  – bỏ qua: không lấy được bản ${OLD_CHT} (${String(e.message).split('\n')[0]})`);
    }
    if (app4) {
      const oldTotal = await countCharacters(app4);
      const origin4 = await serve(path.dirname(app4));
      const base4 = origin4 + SUB;
      const u = await newPhone(browser, origin4);
      await u.page.goto(base4 + 'co-hoac-tu/');
      await listReady(u.page, { n: oldTotal });
      await u.page.evaluate(() => navigator.serviceWorker.ready);
      await u.page.reload();
      await listReady(u.page, { n: oldTotal });
      ok((await controller(u.page)).endsWith('/co-hoac-tu/sw.js'), `Bản trước (${oldTotal} nhân vật) đã cài service worker`);
      await u.page.goto(base4 + 'co-hoac-tu/#dai-phi');
      await u.page.waitForSelector('#view-detail h1');
      const [chooser] = await Promise.all([u.page.waitForEvent('filechooser'), u.page.click('[data-act="img-add"]')]);
      await chooser.setFiles(path.join(ROOT, 'co-hoac-tu', 'icons', 'icon-512.png'));
      await u.page.waitForSelector('#view-detail .hero img');
      ok(true, 'Bản trước: đã thêm ảnh cho Đại Phi');

      copyProject(ROOT, app4); // phát hành bản hiện tại lên cùng địa chỉ

      await u.page.goto(base4 + 'co-hoac-tu/');
      await listReady(u.page, { n: [oldTotal, TOTAL] }); // lần mở này có thể vẫn là bản cũ trong bộ nhớ đệm
      let seen = true;
      try {
        await u.page.waitForSelector('#toast:not([hidden]) button', { timeout: 20000 });
      } catch {
        seen = false;
      }
      ok(seen && (await u.page.textContent('#toast span')) === 'Đã có phiên bản mới', 'Mở app: báo "Đã có phiên bản mới"');
      if (seen) {
        await Promise.all([u.page.waitForEvent('load', { timeout: 20000 }), u.page.click('#toast button')]);
        await listReady(u.page);
        ok(true, `Sau khi cập nhật: danh sách có ${TOTAL} nhân vật`);
      }
      const keys = await cacheKeys(u.page);
      ok(
        keys.includes(`co-hoac-tu-v${VERSION}`) && keys.filter((k) => k.startsWith('co-hoac-tu-')).length === 1,
        `Bấm Cập nhật: chỉ còn bộ nhớ đệm co-hoac-tu-v${VERSION} (${keys.join(', ')})`,
      );
      await u.page.click('.tab[data-tab="about"]');
      await u.page.waitForSelector('#view-about .foot');
      ok((await u.page.textContent('#view-about .foot')).includes(`Cổ Hoặc Tử ${VERSION}`), `Trang Giới thiệu ghi bản ${VERSION}`);
      await u.page.goto(base4 + 'co-hoac-tu/#dai-phi');
      await u.page.waitForSelector('#view-detail h1');
      ok((await u.page.$('#view-detail .hero img')) !== null, 'Ảnh đã thêm vẫn còn sau khi cập nhật');
      ok((await u.page.$('#view-detail [data-img-search]')) !== null, 'Tiểu sử có nút Tìm ảnh');
      await shot(u.page, '4-updated');
      const errs = realErrors(u.errors);
      ok(errs.length === 0, `Không có lỗi JavaScript${errs.length ? `: ${errs.join(' | ')}` : ''}`);
      await u.ctx.close();
    }
  } catch (e) {
    failures++;
    console.log('  ✗ Lỗi khi chạy:', e.message);
  } finally {
    await browser.close();
    servers.forEach((s) => s.kill());
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(failures ? `\n${failures} kiểm tra không đạt` : '\nTất cả kiểm tra đều đạt');
  process.exit(failures ? 1 : 0);
})();
