// Kiểm thử đầu-cuối Sổ Tập trên Chromium giả lập iPhone 13 (giờ Tokyo).
// Chạy từ thư mục gốc của dự án: node tap-luyen/tests/e2e.cjs
// Script tự mở máy chủ tĩnh (python3) trên 127.0.0.1 cho:
//  1. thư mục dự án hiện tại (Ví Yên + Sổ Tập);
//  2. Ví Yên bản cũ (mặc định git f537568 = 1.0.1) + Sổ Tập hiện tại: trường hợp máy còn service
//     worker cũ của Ví Yên, vốn trả lời thay cho cả thư mục tap-luyen/.
// Biến môi trường: SHOTS (thư mục lưu ảnh chụp, tuỳ chọn), OLD_VI_YEN (mã git của Ví Yên bản cũ).

const { chromium, devices } = require('playwright');
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const net = require('net');

const ROOT = path.resolve(__dirname, '..', '..');
const SHOTS = process.env.SHOTS || '';
const OLD_VI_YEN = process.env.OLD_VI_YEN || 'f537568';
const THU = new Date('2026-12-10T09:00:00+09:00');
const FRI = new Date('2026-12-11T10:00:00+09:00');

let failures = 0;
const ok = (cond, msg) => {
  if (cond) console.log('  ✓', msg);
  else {
    failures++;
    console.log('  ✗', msg);
  }
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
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
      if ((await fetch(url)).ok) return url;
    } catch {
      /* chưa sẵn sàng */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`Không mở được máy chủ thử cho ${dir}`);
}

async function newPhone(browser) {
  const ctx = await browser.newContext({
    ...devices['iPhone 13'],
    deviceScaleFactor: 1,
    locale: 'vi-VN',
    timezoneId: 'Asia/Tokyo',
    acceptDownloads: true,
    serviceWorkers: 'allow',
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  return { ctx, page, errors };
}

(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'so-tap-e2e-'));
  const base = await serve(ROOT);
  const BASE = `${base}tap-luyen/`;
  const browser = await chromium.launch();
  const { ctx, page, errors } = await newPhone(browser);
  const external = [];
  ctx.on('request', (r) => {
    if (!r.url().startsWith(base)) external.push(r.url());
  });

  const settle = () => page.waitForTimeout(450);
  const top = () => page.locator('.sheet-wrap.open').last();
  const shot = async (name) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) });
  const txt = async (sel) => ((await page.locator(sel).first().textContent()) || '').replace(/\s+/g, ' ').trim();
  const toastText = () => txt('#toast .toast-msg');
  const counts = () => page.$$eval('#view-week .act-count', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
  const tab = async (name) => {
    await page.locator(`.tab[data-tab="${name}"]`).click();
    await settle();
  };
  const closeSheet = async () => {
    await top().locator('.sheet-close').click();
    await settle();
  };

  console.log('1. Mở lần đầu vào Thứ năm 10/12/2026 (giữa tuần)');
  await page.clock.install({ time: THU });
  await page.goto(BASE);
  await page.waitForSelector('#view-week .act-card');
  await settle();
  ok((await page.getAttribute('html', 'data-app')) === 'so-tap', 'Đúng trang Sổ Tập');
  ok((await txt('#view-week .title')) === 'Thứ năm', 'Tiêu đề là hôm nay: Thứ năm');
  ok((await txt('#view-week .eyebrow')) === 'Tuần 7/12 – 13/12', 'Tuần 7/12 – 13/12');
  const c0 = await counts();
  ok(same(c0, ['0/30 cái', '0/7 cái', '0/3 cái', '0/2 video']), `Tuần đầu: mục tiêu chia theo số buổi còn lại (${c0.join(' · ')})`);
  ok((await txt('.card.welcome')).includes('bắt đầu giữa tuần'), 'Thẻ chào giải thích tuần đầu');
  ok(await page.locator('.card.install').isVisible(), 'Safari iPhone: hướng dẫn thêm vào màn hình chính');
  ok((await page.locator('.today-item').count()) === 1 && (await page.locator('.today-item [data-log="video"]').count()) === 1, 'Thứ năm chỉ có nghe video');
  await shot('e01-week-thu');
  await page.locator('[data-act="welcome-ok"]').click();
  await page.locator('[data-act="install-x"]').click();
  await settle();
  ok((await page.locator('.card.welcome, .card.install').count()) === 0, 'Ẩn được thẻ chào và hướng dẫn');

  console.log('2. Ghi nhanh rồi hoàn tác');
  await page.locator('#fab').click();
  await settle();
  ok((await top().locator('.quick-row').count()) === 4, 'Ghi nhanh: 4 bài');
  await top().locator('[data-quick="hop"]').click();
  await settle();
  ok((await page.locator('.sheet-wrap.open').count()) === 0, 'Ghi xong thì bảng tự đóng');
  ok((await toastText()).startsWith('Đã ghi 1 hiệp × 3 cái'), 'Ghi 1 hiệp 3 hop');
  ok((await counts())[0] === '3/30 cái', 'Hop: 3/30');
  await page.locator('#toast .toast-action').click();
  await settle();
  ok((await toastText()) === 'Đã bỏ bản ghi vừa rồi', 'Hoàn tác được');
  ok((await counts())[0] === '0/30 cái', 'Không còn bản ghi vừa bỏ');

  console.log('3. Video nghe: chặn link lạ, đủ 4 bước mới tính');
  await page.locator('.today-item [data-log="video"]').click();
  await settle();
  await top().locator('[name="title"]').fill('TED-Ed: How does memory work?');
  await top().locator('[name="link"]').fill('javascript:alert(1)');
  ok((await top().locator('[data-bind="open"]').textContent()).includes('Link chưa hợp lệ'), 'Báo link không hợp lệ');
  await top().locator('[data-act="save"]').click();
  await settle();
  ok((await toastText()).startsWith('Link không hợp lệ'), 'Không lưu link javascript:');
  await top().locator('[name="link"]').fill('youtu.be/abc123');
  const a = top().locator('[data-bind="open"] a');
  ok((await a.getAttribute('href')) === 'https://youtu.be/abc123' && (await a.getAttribute('rel')).includes('noopener'), 'Nút "Mở video" an toàn');
  await top().locator('[data-step="nosub"]').click();
  await top().locator('[data-step="sub"]').click();
  await top().locator('[data-act="save"]').click();
  await settle();
  ok((await toastText()) === 'Đã thêm video', 'Đã thêm video');
  await tab('videos');
  ok((await txt('#view-videos .big-stat')) === '0/ 2 video', 'Chưa đủ 4 bước: chưa tính');
  await page.locator('#view-videos [data-toggle][data-step="analyze"]').click();
  await settle();
  await page.locator('#view-videos [data-toggle][data-step="relisten"]').click();
  await settle();
  ok((await toastText()).startsWith('Xong video'), 'Đủ 4 bước: xong video');
  ok((await txt('#view-videos .big-stat')) === '1/ 2 video', 'Tính 1/2 video tuần này');
  await shot('e02-videos');

  console.log('4. Sang Thứ sáu: app tự chuyển ngày');
  await page.clock.setSystemTime(FRI);
  await page.clock.runFor(61000);
  await tab('week');
  ok((await txt('#view-week .title')) === 'Thứ sáu', 'Tự chuyển sang Thứ sáu');
  ok((await page.locator('.today-item').count()) === 4, 'Hôm nay có 4 bài');
  await page.locator('.today-item [data-quick="hop"]').click();
  await settle();
  await page.locator('.today-item [data-quick="hop"]').click();
  await settle();
  ok((await counts())[0] === '6/30 cái', 'Ghi nhanh 2 hiệp: 6/30');
  await page.locator('.today-item [data-log="hop"]').click();
  await settle();
  await top().locator('.key[data-key="4"]').click();
  await top().locator('[data-act="plus"]').click();
  ok((await top().locator('[data-bind="total"]').textContent()).includes('8'), 'Bàn phím: 4 cái × 2 hiệp = 8');
  await top().locator('.log-note').fill('hông còn đá ra sau ở cái cuối');
  await shot('e03-log');
  await top().locator('[data-act="save"]').click();
  await settle();
  ok((await counts())[0] === '14/30 cái', 'Hop: 14/30');
  await page.locator('.today-item [data-log="hspu"]').click();
  await settle();
  await top().locator('.key[data-key="2"]').click();
  await top().locator('[data-act="save"]').click();
  await settle();
  ok((await counts())[1] === '2/7 cái', 'HSPU: 2/7');

  console.log('5. Chi tiết bài: cách tính phần hôm nay');
  await page.locator('#view-week .act-card[data-open="hop"]').click();
  await settle();
  const calc = await top()
    .locator('.calc-line')
    .evaluateAll((els) => Object.fromEntries(els.map((l) => [l.querySelector('span').textContent.trim(), l.querySelector('b').childNodes[0].textContent.trim()])));
  ok(calc['Mục tiêu tuần'] === '30 cái', 'Mục tiêu tuần đầu: 30 hop');
  ok(calc['Hôm nay nên làm'] === '15 cái', 'Hôm nay nên làm 15 hop (30 chia 2 buổi)');
  ok(calc['Tối đa một buổi'] === '23 cái', 'Tối đa 23/buổi (1,5 × buổi thường)');
  await shot('e04-activity');
  await closeSheet();

  console.log('6. Kiểm tra mức tối đa → mục tiêu mới');
  await tab('settings');
  await page.locator('#view-settings [data-act="test"]').click();
  await settle();
  for (let i = 0; i < 2; i++) await top().locator('[data-step="hspu"][data-dir="1"]').click();
  for (let i = 0; i < 5; i++) await top().locator('[data-step="hop"][data-dir="1"]').click();
  const reco = (await top().locator('[data-bind="reco"]').textContent()).replace(/\s+/g, ' ');
  ok(reco.includes('20/tuần · 1/hiệp') && reco.includes('80/tuần · 4/hiệp'), 'Đề xuất: HSPU 20/tuần, hop 80/tuần (4/hiệp)');
  await top().locator('[data-act="apply"]').click();
  await settle();
  ok((await toastText()).includes('cập nhật mục tiêu'), 'Đã áp dụng mục tiêu mới');
  await tab('week');
  const c1 = await counts();
  ok(same(c1, ['19/40 cái', '4/7 cái', '0/3 cái', '1/2 video']), `Hop 80/tuần → tuần đầu 40; lần kiểm tra được tính vào tổng (${c1.join(' · ')})`);

  console.log('7. Giao diện tối không chặn các mục khác trong Cài đặt');
  await tab('settings');
  await page.locator('[data-theme-opt="dark"]').click();
  await settle();
  ok((await page.getAttribute('html', 'data-resolved-theme')) === 'dark', 'Đã chuyển giao diện tối');
  await page.locator('#view-settings [data-act="privacy"]').click();
  await settle();
  ok((await page.locator('.sheet-wrap.open').count()) === 1, 'Vẫn mở được mục khác sau khi chọn giao diện');
  await closeSheet();
  await page.locator('[data-theme-opt="light"]').click();
  await settle();
  ok((await page.getAttribute('html', 'data-resolved-theme')) === 'light', 'Trở lại giao diện sáng');

  console.log('8. Sửa bài: tạm dừng rồi bật lại');
  await page.locator('[data-edit="neg"]').click();
  await settle();
  await top().locator('.toggle-row').click();
  await top().locator('[data-act="save"]').click();
  await settle();
  await tab('week');
  ok((await page.locator('#view-week .act-card').count()) === 3, 'Tạm dừng: ẩn khỏi tuần');
  await tab('settings');
  await page.locator('[data-edit="neg"]').click();
  await settle();
  await top().locator('.toggle-row').click();
  await top().locator('[data-act="save"]').click();
  await settle();
  await tab('week');
  ok((await page.locator('#view-week .act-card').count()) === 4, 'Bật lại: hiện lại');

  console.log('9. Nhật ký');
  await tab('journal');
  ok((await page.locator('#view-journal .hist-card').count()) === 3, 'Biểu đồ 8 tuần cho hop, HSPU, video (hạ chậm chưa có dữ liệu)');
  ok((await page.locator('#view-journal').textContent()).includes('TED-Ed: How does memory work?'), 'Lịch sử có video đã nghe');
  await shot('e05-journal');

  console.log('10. Sao lưu → xoá toàn bộ → khôi phục');
  await tab('settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act="backup"]').click()]);
  const backupPath = path.join(tmp, dl.suggestedFilename());
  await dl.saveAs(backupPath);
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  ok(/^so-tap-sao-luu-2026-12-11\.json$/.test(dl.suggestedFilename()), `Tên file: ${dl.suggestedFilename()}`);
  ok(backup.app === 'so-tap' && backup.data.logs.length === 6 && backup.data.videos.length === 1, 'Bản sao lưu đủ 6 bản ghi, 1 video');
  await settle();
  ok((await txt('[data-act="backup"] .row-sub')) === 'Lần gần nhất: hôm nay', 'Ghi nhận lần sao lưu');
  await page.locator('[data-act="wipe"]').click();
  await page.locator('.alert [data-v="1"]').click();
  await settle();
  await page.locator('.alert-input').fill('XOA');
  await page.locator('.alert [data-v="1"]').click();
  await settle();
  ok((await toastText()) === 'Đã xoá toàn bộ dữ liệu', 'Xoá sau 2 lần xác nhận');
  await tab('week');
  ok((await counts()).every((c) => c.startsWith('0/')), 'Không còn dữ liệu');
  await tab('settings');
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-act="restore"]').click()]);
  await fc.setFiles(backupPath);
  await page.waitForSelector('.alert');
  ok((await txt('.alert')).includes('6 bản ghi tập'), 'Xác nhận khôi phục có tóm tắt');
  await page.locator('.alert [data-v="1"]').click();
  await settle();
  ok((await toastText()) === 'Đã khôi phục 6 bản ghi và 1 video', 'Khôi phục xong');
  await tab('week');
  ok(same(await counts(), c1), 'Dữ liệu trở lại như trước khi xoá');
  // File sai: không đụng dữ liệu
  const wrong = path.join(tmp, 'vi-yen.json');
  fs.writeFileSync(wrong, JSON.stringify({ app: 'vi-yen', version: 1, data: {} }));
  await tab('settings');
  const [fc2] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-act="restore"]').click()]);
  await fc2.setFiles(wrong);
  await page.waitForSelector('.alert');
  ok((await txt('.alert')).includes('bản sao lưu của Ví Yên'), 'Nhận ra file của Ví Yên và từ chối');
  await page.locator('.alert [data-v="1"]').click();
  await settle();
  await tab('week');
  ok(same(await counts(), c1), 'Dữ liệu giữ nguyên');

  console.log('11. Ngoại tuyến');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForSelector('#view-week .act-card');
  ok(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/tap-luyen/sw.js')), 'Service worker của Sổ Tập đang chạy');
  await ctx.setOffline(true);
  await page.goto(BASE);
  await page.waitForSelector('#view-week .act-card');
  await page.clock.setSystemTime(FRI);
  await page.clock.runFor(61000);
  await settle();
  ok(same(await counts(), c1), 'Mất mạng vẫn mở được, dữ liệu còn nguyên');
  await ctx.setOffline(false);

  console.log('12. Lỗi & kết nối ra ngoài');
  ok(errors.length === 0, `Không có lỗi JavaScript${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  ok(external.length === 0, `Không có yêu cầu mạng ra ngoài${external.length ? `: ${external.join(', ')}` : ''}`);
  await ctx.close();

  console.log(`13. Máy còn Ví Yên bản cũ (${OLD_VI_YEN})`);
  let old = null;
  try {
    old = path.join(tmp, 'old');
    fs.mkdirSync(old);
    execSync(`git -C "${ROOT}" archive ${OLD_VI_YEN} | tar -x -C "${old}"`, { stdio: ['ignore', 'ignore', 'pipe'] });
    fs.rmSync(path.join(old, 'tap-luyen'), { recursive: true, force: true });
    fs.cpSync(path.join(ROOT, 'tap-luyen'), path.join(old, 'tap-luyen'), { recursive: true });
  } catch (e) {
    old = null;
    console.log(`  – bỏ qua: không lấy được Ví Yên bản ${OLD_VI_YEN} (${String(e.message).split('\n')[0]})`);
  }
  if (old) {
    const oldBase = await serve(old);
    const p = await newPhone(browser);
    await p.page.goto(oldBase);
    await p.page.waitForSelector('#view-overview');
    await p.page.evaluate(() => navigator.serviceWorker.ready);
    await p.page.reload();
    await p.page.waitForSelector('#view-overview');
    ok(await p.page.evaluate(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/sw.js')), 'Ví Yên bản cũ đã cài service worker');
    // Bản cũ trả lời thay cho tap-luyen/ bằng giao diện của Ví Yên → Sổ Tập phải tự gỡ
    const shells = [];
    p.page.on('domcontentloaded', async () => {
      shells.push(await p.page.evaluate(() => document.documentElement.dataset.app || 'vi-yen').catch(() => '?'));
    });
    await p.page.goto(`${oldBase}tap-luyen/`);
    await p.page.waitForFunction(() => document.documentElement.dataset.app === 'so-tap' && document.querySelector('#view-week .act-card'), null, { timeout: 30000 });
    ok(shells[0] === 'vi-yen', `Lần đầu: Ví Yên bản cũ trả về giao diện của nó (${shells.join(' → ')})`);
    ok(shells[shells.length - 1] === 'so-tap', 'Sổ Tập tự gỡ và mở đúng');
    ok(await p.page.evaluate(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/tap-luyen/sw.js')), 'Sổ Tập đã có service worker riêng');
    ok((await p.page.evaluate(() => sessionStorage.getItem('so-tap-shell-fix'))) === null, 'Đã dọn cờ tạm');
    await p.page.goto(oldBase);
    await p.page.waitForSelector('#view-overview');
    ok(true, 'Ví Yên vẫn mở bình thường');
    await p.ctx.setOffline(true);
    await p.page.goto(`${oldBase}tap-luyen/`);
    await p.page.waitForSelector('#view-week .act-card');
    ok((await p.page.getAttribute('html', 'data-app')) === 'so-tap', 'Mất mạng: Sổ Tập vẫn mở đúng');
    await p.page.goto(oldBase);
    await p.page.waitForSelector('#view-overview');
    ok(true, 'Mất mạng: Ví Yên vẫn mở đúng');
    await p.ctx.setOffline(false);
    const pageErrors = p.errors.filter((e) => !/Failed to load resource/.test(e));
    ok(pageErrors.length === 0, `Không có lỗi JavaScript${pageErrors.length ? `: ${pageErrors.join(' | ')}` : ''}`);
    await p.ctx.close();
  }

  await browser.close();
  console.log(failures ? `\n${failures} kiểm tra THẤT BẠI` : '\nTất cả kiểm tra đều đạt');
  return failures;
})()
  .then((f) => {
    servers.forEach((s) => s.kill());
    process.exit(f ? 1 : 0);
  })
  .catch((e) => {
    console.error(e);
    servers.forEach((s) => s.kill());
    process.exit(1);
  });
