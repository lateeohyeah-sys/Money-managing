// Kiểm thử đầu-cuối Sổ Tập trên Chromium giả lập iPhone 13 (giờ Tokyo).
// Chạy từ thư mục gốc của dự án: node tap-luyen/tests/e2e.cjs
// Script tự mở máy chủ tĩnh (python3) trên 127.0.0.1 cho:
//  1. thư mục dự án hiện tại (Ví Yên + Sổ Tập);
//  2. Ví Yên bản cũ (mặc định git f537568 = 1.0.1) + Sổ Tập hiện tại: trường hợp máy còn service
//     worker cũ của Ví Yên, vốn trả lời thay cho cả thư mục tap-luyen/.
//  3. Sổ Tập bản cũ (git 83066d3 = 1.0.0 và 588c961 = 1.1.0) rồi thay bằng bản hiện tại trên cùng địa chỉ:
//     cập nhật như trên máy thật (service worker báo bản mới) và chuyển dữ liệu cũ sang dạng mới.
// Biến môi trường: SHOTS (thư mục lưu ảnh chụp, tuỳ chọn), OLD_VI_YEN (mã git của Ví Yên bản cũ),
// OLD_SO_TAP, PREV_SO_TAP (mã git của Sổ Tập 1.0 và 1.1).

const { chromium, devices } = require('playwright');
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const net = require('net');

const ROOT = path.resolve(__dirname, '..', '..');
const SHOTS = process.env.SHOTS || '';
const OLD_VI_YEN = process.env.OLD_VI_YEN || 'f537568';
const OLD_SO_TAP = process.env.OLD_SO_TAP || '83066d3'; // 1.0.0
const PREV_SO_TAP = process.env.PREV_SO_TAP || '588c961'; // 1.1.0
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
  ok(same(c0, ['0/250 cái', '0/25 cái', '0/12 video']), `Tuần đầu: hop 500 → 250, HSPU 75 → 25, video 30 → 12 theo số buổi còn lại; không còn hạ chậm (${c0.join(' · ')})`);
  const welcome = await txt('.card.welcome');
  ok(welcome.includes('bắt đầu giữa tuần'), 'Thẻ chào giải thích tuần đầu');
  ok(welcome.includes('500 Handstand hop · 75 HSPU') && welcome.includes('30 Video nghe') && !welcome.includes('hạ chậm'), 'Thẻ chào liệt kê mục tiêu tuần: 500 hop, 75 HSPU, 30 video');
  ok(await page.locator('.card.install').isVisible(), 'Safari iPhone: hướng dẫn thêm vào màn hình chính');
  ok((await page.locator('.today-item').count()) === 1 && (await page.locator('.today-item [data-log="video"]').count()) === 1, 'Thứ năm chỉ có nghe video');
  ok((await txt('.today-item [data-log="video"]')).includes('Còn 6 video'), 'Video: "Còn 6 video" (12 video chia cho Thứ năm, Thứ sáu)');
  await shot('e01-week-thu');
  await page.locator('[data-act="welcome-ok"]').click();
  await page.locator('[data-act="install-x"]').click();
  await settle();
  ok((await page.locator('.card.welcome, .card.install').count()) === 0, 'Ẩn được thẻ chào và hướng dẫn');

  console.log('2. Ghi nhanh rồi hoàn tác');
  await page.locator('#fab').click();
  await settle();
  ok((await top().locator('.quick-row').count()) === 3, 'Ghi nhanh: 3 bài');
  await top().locator('[data-quick="hop"]').click();
  await settle();
  ok((await page.locator('.sheet-wrap.open').count()) === 0, 'Ghi xong thì bảng tự đóng');
  ok((await toastText()).startsWith('Đã ghi 1 hiệp × 3 cái'), 'Ghi 1 hiệp 3 hop');
  ok((await counts())[0] === '3/250 cái', 'Hop: 3/250');
  await page.locator('#toast .toast-action').click();
  await settle();
  ok((await toastText()) === 'Đã bỏ bản ghi vừa rồi', 'Hoàn tác được');
  ok((await counts())[0] === '0/250 cái', 'Không còn bản ghi vừa bỏ');

  console.log('3. Video nghe: chỉ đếm số lượng');
  const vq = page.locator('.today-item [data-quick="video"]');
  ok((await vq.textContent()).trim() === '+1', 'Nút ghi nhanh video là +1');
  await vq.click();
  await settle();
  ok((await toastText()).startsWith('Đã ghi 1 video'), 'Bấm +1: ghi 1 video');
  ok((await counts())[2] === '1/12 video', 'Video: 1/12');
  await page.locator('.today-item [data-log="video"]').click();
  await settle();
  ok((await top().locator('.sheet-head h2').textContent()) === 'Ghi số lượng', 'Bảng ghi video: "Ghi số lượng"');
  ok((await top().locator('[name="title"], [name="link"], [data-step]').count()) === 0, 'Không còn tên video, link hay 4 bước');
  ok(!(await top().locator('[data-bind="setsRow"]').isVisible()), 'Không có số hiệp');
  ok((await txt('.sheet-wrap.open [data-bind="cap"]')) === 'Số video', 'Chỉ nhập số video');
  await shot('e02-video-count');
  await top().locator('.key[data-key="1"]').click();
  await top().locator('[data-act="save"]').click();
  await settle();
  ok((await toastText()).startsWith('Đã ghi 1 video · Video nghe'), 'Đã ghi 1 video');
  ok((await counts())[2] === '2/12 video', 'Video: 2/12');

  console.log('4. Sang Thứ sáu: app tự chuyển ngày');
  await page.clock.setSystemTime(FRI);
  await page.clock.runFor(61000);
  await tab('week');
  ok((await txt('#view-week .title')) === 'Thứ sáu', 'Tự chuyển sang Thứ sáu');
  ok((await page.locator('.today-item').count()) === 3, 'Hôm nay có 3 bài');
  await page.locator('.today-item [data-quick="hop"]').click();
  await settle();
  await page.locator('.today-item [data-quick="hop"]').click();
  await settle();
  ok((await counts())[0] === '6/250 cái', 'Ghi nhanh 2 hiệp: 6/250');
  await page.locator('.today-item [data-log="hop"]').click();
  await settle();
  await top().locator('.key[data-key="4"]').click();
  await top().locator('[data-act="plus"]').click();
  ok((await top().locator('[data-bind="total"]').textContent()).includes('8'), 'Bàn phím: 4 cái × 2 hiệp = 8');
  await top().locator('.log-note').fill('hông còn đá ra sau ở cái cuối');
  await shot('e03-log');
  await top().locator('[data-act="save"]').click();
  await settle();
  ok((await counts())[0] === '14/250 cái', 'Hop: 14/250');
  ok((await txt('.today-item [data-log="hspu"]')).includes('5 hiệp × 5'), 'HSPU hôm nay: 5 hiệp × 5');
  await page.locator('.today-item [data-log="hspu"]').click();
  await settle();
  ok((await txt('.sheet-wrap.open [data-bind="value"]')) === '5', 'HSPU: mặc định 5 cái mỗi hiệp');
  await top().locator('.key[data-key="2"]').click();
  await top().locator('[data-act="save"]').click();
  await settle();
  ok((await counts())[1] === '2/25 cái', 'Chưa làm liền được 5: ghi hiệp 2 cái, HSPU 2/25');

  console.log('5. Chi tiết bài: cách tính phần hôm nay');
  await page.locator('#view-week .act-card[data-open="hop"]').click();
  await settle();
  const calc = await top()
    .locator('.calc-line')
    .evaluateAll((els) => Object.fromEntries(els.map((l) => [l.querySelector('span').textContent.trim(), l.querySelector('b').childNodes[0].textContent.trim()])));
  ok(calc['Mục tiêu tuần'] === '250 cái', 'Mục tiêu tuần đầu: 250 hop');
  ok(calc['Hôm nay nên làm'] === '125 cái', 'Hôm nay nên làm 125 hop (250 chia 2 buổi)');
  ok(calc['Tối đa một buổi'] === '188 cái', 'Tối đa 188/buổi (1,5 × 125)');
  await shot('e04-activity');
  await closeSheet();

  console.log('6. Kiểm tra mức tối đa: lưu kết quả, mục tiêu của bạn giữ nguyên');
  await tab('settings');
  await page.locator('#view-settings [data-act="test"]').click();
  await settle();
  for (let i = 0; i < 2; i++) await top().locator('[data-step="hspu"][data-dir="1"]').click();
  for (let i = 0; i < 5; i++) await top().locator('[data-step="hop"][data-dir="1"]').click();
  const reco = (await top().locator('[data-bind="reco"]').textContent()).replace(/\s+/g, ' ');
  ok(reco.includes('20/tuần · 1/hiệp') && reco.includes('80/tuần · 4/hiệp'), 'Gợi ý theo nghiên cứu: HSPU 20/tuần, hop 80/tuần (4/hiệp)');
  ok(reco.includes('đang 75/tuần · 5/hiệp') && reco.includes('đang 500/tuần · 3/hiệp'), 'Hiện mục tiêu đang dùng để so sánh');
  ok(await top().locator('[data-act="saveOnly"].primary').isVisible(), 'Nút chính là "Lưu kết quả"');
  await shot('e05-test');
  await top().locator('[data-act="saveOnly"]').click();
  await settle();
  ok((await toastText()) === 'Đã lưu kết quả kiểm tra', 'Đã lưu kết quả kiểm tra');
  await tab('week');
  const c1 = await counts();
  ok(same(c1, ['19/250 cái', '4/25 cái', '2/12 video']), `Mục tiêu giữ nguyên; lần kiểm tra được tính vào tổng (${c1.join(' · ')})`);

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
  await page.locator('[data-edit="hspu"]').click();
  await settle();
  await top().locator('.toggle-row').click();
  await top().locator('[data-act="save"]').click();
  await settle();
  await tab('week');
  ok((await page.locator('#view-week .act-card').count()) === 2, 'Tạm dừng: ẩn khỏi tuần');
  await tab('settings');
  await page.locator('[data-edit="hspu"]').click();
  await settle();
  await top().locator('.toggle-row').click();
  await top().locator('[data-act="save"]').click();
  await settle();
  await tab('week');
  ok((await page.locator('#view-week .act-card').count()) === 3, 'Bật lại: hiện lại');

  console.log('9. Nhật ký');
  await tab('journal');
  ok((await page.locator('#view-journal .hist-card').count()) === 3, 'Biểu đồ 8 tuần cho hop, HSPU, video');
  const journal = (await page.locator('#view-journal').textContent()).replace(/\s+/g, ' ');
  ok(journal.includes('8 bản ghi'), 'Nhật ký: 8 bản ghi');
  ok((journal.match(/1 video/g) || []).length >= 2, 'Lịch sử ghi "1 video" cho mỗi lần nghe');
  await shot('e06-journal');

  console.log('10. Sao lưu → xoá toàn bộ → khôi phục');
  await tab('settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act="backup"]').click()]);
  const backupPath = path.join(tmp, dl.suggestedFilename());
  await dl.saveAs(backupPath);
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  ok(/^so-tap-sao-luu-2026-12-11\.json$/.test(dl.suggestedFilename()), `Tên file: ${dl.suggestedFilename()}`);
  ok(backup.app === 'so-tap' && backup.version === 2 && backup.data.logs.length === 8 && !('videos' in backup.data), 'Bản sao lưu (dạng 2): đủ 8 bản ghi, không còn danh sách video');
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
  ok((await txt('.alert')).includes('8 bản ghi'), 'Xác nhận khôi phục có tóm tắt');
  await page.locator('.alert [data-v="1"]').click();
  await settle();
  ok((await toastText()) === 'Đã khôi phục 8 bản ghi', 'Khôi phục xong');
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

  console.log('12. Tab Mẹo');
  await tab('tips');
  ok((await txt('#view-tips .title')) === 'Mẹo tập', 'Tab Mẹo');
  ok((await txt('#view-tips .tip-focus h3')) === 'Hông đá ra sau là sao?', 'Mẹo sửa hông đá ra sau ở đầu trang');
  ok((await page.locator('#view-tips .row[data-tip]').count()) === 3, 'Mẹo cho 3 bài (không còn hạ chậm)');
  await shot('e07-tips');
  await page.locator('#view-tips .row[data-tip="hspu"]').click();
  await settle();
  ok((await top().textContent()).includes('5 hiệp × 5 cái'), 'Mẹo HSPU theo kế hoạch 5 hiệp × 5');
  await closeSheet();
  await page.locator('#view-tips .row[data-tip="listen"]').click();
  await settle();
  ok((await top().textContent()).includes('bấm +1'), 'Nghe 4 bước: xong thì bấm +1');
  await closeSheet();
  await page.locator('#view-tips [data-act="sources"]').click();
  await settle();
  ok((await top().textContent()).includes('Handstand hop 500 cái/tuần'), 'Cơ sở: giải thích mục tiêu 500 hop');
  await closeSheet();

  console.log('13. "Dùng gợi ý" mới đổi mục tiêu');
  await page.locator('#view-tips [data-act="test"]').click();
  await settle();
  for (let i = 0; i < 5; i++) await top().locator('[data-step="hop"][data-dir="1"]').click();
  await top().locator('[data-act="apply"]').click();
  await settle();
  ok((await toastText()) === 'Đã lưu kết quả và dùng mục tiêu gợi ý', 'Đã dùng mục tiêu gợi ý');
  await tab('week');
  ok((await counts())[0] === '24/40 cái', 'Hop 80/tuần → tuần đầu 40');

  console.log('14. Lỗi & kết nối ra ngoài');
  ok(errors.length === 0, `Không có lỗi JavaScript${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  ok(external.length === 0, `Không có yêu cầu mạng ra ngoài${external.length ? `: ${external.join(', ')}` : ''}`);
  await ctx.close();

  console.log(`15. Máy còn Ví Yên bản cũ (${OLD_VI_YEN})`);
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

  // Chạy Sổ Tập bản `rev`, tạo dữ liệu, rồi phát hành bản hiện tại lên cùng địa chỉ và cập nhật như trên iPhone.
  async function upgradeFrom(label, rev, { prepare, oldCounts, newCounts, notice, check }) {
    console.log(`${label} Cập nhật từ Sổ Tập bản ${rev} trên cùng địa chỉ`);
    let up = null;
    try {
      up = fs.mkdtempSync(path.join(tmp, 'up-'));
      execSync(`git -C "${ROOT}" archive ${rev} tap-luyen | tar -x -C "${up}"`, { stdio: ['ignore', 'ignore', 'pipe'] });
    } catch (e) {
      console.log(`  – bỏ qua: không lấy được Sổ Tập bản ${rev} (${String(e.message).split('\n')[0]})`);
      return;
    }
    const upRoot = await serve(up);
    const upBase = `${upRoot}tap-luyen/`;
    const p = await newPhone(browser);
    const ext = [];
    p.ctx.on('request', (r) => {
      if (!r.url().startsWith(upRoot)) ext.push(r.url());
    });
    const P = {
      page: p.page,
      top: () => p.page.locator('.sheet-wrap.open').last(),
      settle: () => p.page.waitForTimeout(450),
      counts: () => p.page.$$eval('#view-week .act-count', (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim())),
    };
    await p.page.clock.install({ time: THU });
    await p.page.goto(upBase);
    await p.page.waitForSelector('#view-week .act-card');
    await P.settle();
    await prepare(P);
    const before = await P.counts();
    ok(same(before, oldCounts), `Bản cũ: dữ liệu ban đầu (${before.join(' · ')})`);
    await p.page.evaluate(() => navigator.serviceWorker.ready);
    // Phát hành bản mới lên cùng địa chỉ
    fs.rmSync(path.join(up, 'tap-luyen'), { recursive: true, force: true });
    fs.cpSync(path.join(ROOT, 'tap-luyen'), path.join(up, 'tap-luyen'), { recursive: true });
    const offered = () =>
      p.page
        .waitForFunction(() => document.querySelector('#toast .toast-msg')?.textContent.includes('phiên bản mới'), null, { timeout: 15000 })
        .then(() => true)
        .catch(() => false);
    await p.page.reload();
    await p.page.waitForSelector('#view-week .act-card');
    await p.page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r && r.update()));
    let shown = await offered();
    if (!shown) {
      await p.page.reload();
      shown = await offered();
    }
    ok(shown, 'Bản cũ báo "Đã có phiên bản mới"');
    await Promise.all([p.page.waitForEvent('load'), p.page.locator('#toast .toast-action').click()]);
    await p.page.waitForSelector('.tab[data-tab="tips"]');
    await p.page.waitForSelector('#view-week .act-card');
    await P.settle();
    const msg = ((await p.page.locator('#toast .toast-msg').textContent().catch(() => '')) || '').trim();
    ok(msg === notice, `Báo một lần những gì đã đổi (${msg})`);
    const after = await P.counts();
    ok(same(after, newCounts), `Bản mới: dữ liệu sau khi chuyển (${after.join(' · ')})`);
    const db = await p.page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open('so-tap');
          req.onerror = () => reject(req.error);
          req.onsuccess = () => {
            const tx = req.result.transaction(['activities', 'logs', 'videos', 'settings']);
            const out = {};
            const get = (store, key, name) => {
              const r = key == null ? tx.objectStore(store).getAll() : tx.objectStore(store).get(key);
              r.onsuccess = () => (out[name] = r.result);
            };
            get('activities', null, 'activities');
            get('logs', null, 'logs');
            get('videos', null, 'videos');
            get('settings', 'dataVersion', 'dataVersion');
            tx.oncomplete = () => {
              req.result.close();
              resolve(out);
            };
          };
        }),
    );
    db.act = Object.fromEntries(db.activities.map((a) => [a.id, a]));
    ok(db.videos.length === 0 && db.dataVersion.value === 3, 'CSDL: dạng dữ liệu 3, không còn danh sách video cũ');
    ok(db.act.video.weeklyTarget === 30 && db.act.video.kind === 'count', 'Video nghe: đếm số lượng, 30/tuần');
    ok(!db.act.neg, 'Không còn bài HSPU hạ chậm (chưa ghi lần nào nên xoá hẳn)');
    ok(db.act.hop.weeklyTarget === 500 && db.act.hspu.weeklyTarget === 75 && db.act.hspu.perSet === 5, 'Hop 500, HSPU 75 (5/hiệp)');
    await check(db);
    await p.page.reload();
    await p.page.waitForSelector('#view-week .act-card');
    await P.settle();
    const again = (await p.page.locator('#toast .toast-msg').count()) ? await p.page.locator('#toast .toast-msg').textContent() : '';
    ok(!again.includes('Đã cập nhật'), 'Mở lại: không báo lại');
    ok(same(await P.counts(), newCounts), 'Mở lại: không chuyển dữ liệu lần nữa');
    const pageErrors = p.errors.filter((e) => !/Failed to load resource/.test(e));
    ok(pageErrors.length === 0, `Không có lỗi JavaScript${pageErrors.length ? `: ${pageErrors.join(' | ')}` : ''}`);
    ok(ext.length === 0, `Không có yêu cầu mạng ra ngoài${ext.length ? `: ${ext.join(', ')}` : ''}`);
    await p.ctx.close();
  }

  await upgradeFrom('16.', OLD_SO_TAP, {
    // Bản 1.0: 1 video xong đủ 4 bước, 1 video mới xong 2 bước, 1 hiệp hop
    async prepare(P) {
      ok((await P.page.locator('.tab[data-tab="videos"]').count()) === 1, 'Đang chạy bản 1.0 (có tab Luyện nghe)');
      for (const [title, steps] of [['TED-Ed: memory', ['nosub', 'sub', 'analyze', 'relisten']], ['Tin tức', ['nosub', 'sub']]]) {
        await P.page.locator('.today-item [data-log="video"]').click();
        await P.settle();
        await P.top().locator('[name="title"]').fill(title);
        for (const st of steps) await P.top().locator(`[data-step="${st}"]`).click();
        await P.top().locator('[data-act="save"]').click();
        await P.settle();
      }
      await P.page.locator('#fab').click();
      await P.settle();
      await P.top().locator('[data-quick="hop"]').click();
      await P.settle();
    },
    oldCounts: ['3/30 cái', '0/7 cái', '0/3 cái', '1/2 video'],
    newCounts: ['3/250 cái', '0/25 cái', '1/12 video'],
    notice: 'Đã cập nhật: video nghe chỉ đếm số lượng · hop 500 cái/tuần · HSPU 3 buổi × 5 hiệp × 5 cái · video nghe 30/tuần · bỏ HSPU hạ chậm',
    async check(db) {
      const vlog = db.logs.find((l) => l.activityId === 'video');
      ok(db.logs.length === 2 && vlog && vlog.date === '2026-12-10' && vlog.reps === 1 && vlog.note === 'TED-Ed: memory', 'Video xong đủ 4 bước thành "1 video" vào ngày xong, tên giữ trong ghi chú; video dở bỏ qua');
      ok(same(db.act.hspu.days, [1, 3, 5]), 'HSPU tập T2 T4 T6');
    },
  });

  await upgradeFrom('17.', PREV_SO_TAP, {
    // Bản 1.1: 1 hiệp hop, 1 video
    async prepare(P) {
      ok((await P.page.locator('#view-week .act-card[data-open="neg"]').count()) === 1, 'Đang chạy bản 1.1 (còn bài hạ chậm)');
      await P.page.locator('.today-item [data-quick="video"]').click();
      await P.settle();
      await P.page.locator('#fab').click();
      await P.settle();
      await P.top().locator('[data-quick="hop"]').click();
      await P.settle();
    },
    oldCounts: ['3/250 cái', '0/25 cái', '0/3 cái', '1/2 video'],
    newCounts: ['3/250 cái', '0/25 cái', '1/12 video'],
    notice: 'Đã cập nhật: video nghe 30/tuần · bỏ HSPU hạ chậm',
    async check(db) {
      ok(db.logs.length === 2, 'Bản ghi cũ còn đủ');
    },
  });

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
