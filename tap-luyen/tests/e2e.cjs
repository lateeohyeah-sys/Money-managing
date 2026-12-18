// Kiểm thử đầu-cuối Sổ Tập 2.0 (lịch tập) trên Chromium giả lập iPhone 13 (giờ Tokyo).
// Chạy từ thư mục gốc của dự án: node tap-luyen/tests/e2e.cjs
// Script tự mở máy chủ tĩnh (python3) trên 127.0.0.1 cho:
//  1. thư mục dự án hiện tại (Ví Yên + Sổ Tập): cài mới Thứ sáu 18/12/2026, đi qua tuần 0, tuần 1,
//     cổng test 1 (16–18/1/2027), tạm nghỉ tuần, sửa giờ, sao lưu / khôi phục, ngoại tuyến;
//  2. Ví Yên bản cũ (mặc định git f537568 = 1.0.1) + Sổ Tập hiện tại: trường hợp máy còn service
//     worker cũ của Ví Yên, vốn trả lời thay cho cả thư mục tap-luyen/;
//  3. Sổ Tập bản cũ (git 83066d3 = 1.0.0, 588c961 = 1.1.0, 66e3645 = 1.2.0) rồi thay bằng bản hiện tại
//     trên cùng địa chỉ: cập nhật như trên máy thật và chuyển dữ liệu cũ sang dạng mới.
// Biến môi trường: SHOTS (thư mục lưu ảnh chụp, tuỳ chọn), OLD_VI_YEN (mã git của Ví Yên bản cũ),
// OLD_SO_TAP, PREV_SO_TAP, LAST_SO_TAP (mã git của Sổ Tập 1.0, 1.1, 1.2).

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
const LAST_SO_TAP = process.env.LAST_SO_TAP || '66e3645'; // 1.2.0
const THU = new Date('2026-12-10T09:00:00+09:00'); // dùng cho các bản cũ
const at = (s) => new Date(`${s}+09:00`);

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
  const norm = (t) => (t || '').replace(/\s+/g, ' ').trim();
  const txt = async (sel) => norm(await page.locator(sel).first().textContent());
  const toastText = () => txt('#toast .toast-msg');
  const tab = async (name) => {
    await page.locator(`.tab[data-tab="${name}"]`).click();
    await settle();
  };
  const closeSheet = async () => {
    await top().locator('.sheet-close').click();
    await settle();
  };
  const goTo = async (when) => {
    await page.clock.setSystemTime(at(when));
    await page.clock.runFor(61000);
    await settle();
  };
  const dose = (id) => txt(`[data-item="${id}"] .item-dose`);
  const itemTitle = (id) => txt(`[data-item="${id}"] .item-title`);
  const confirmAlert = async () => {
    await page.locator('.alert [data-v="1"]').click();
    await settle();
  };
  const pain = async (v) => {
    if (await page.locator('#view-today [data-act="checkin-edit"]').count()) {
      await page.locator('#view-today [data-act="checkin-edit"]').click();
      await settle();
    }
    await page.locator(`#view-today [data-pain="${v}"]`).click();
    await settle();
  };
  const idb = () =>
    page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open('so-tap');
          req.onerror = () => reject(req.error);
          req.onsuccess = () => {
            const tx = req.result.transaction(['days', 'logs']);
            const out = {};
            tx.objectStore('days').getAll().onsuccess = (e) => (out.days = e.target.result);
            tx.objectStore('logs').getAll().onsuccess = (e) => (out.logs = e.target.result);
            tx.oncomplete = () => {
              req.result.close();
              resolve(out);
            };
          };
        }),
    );

  console.log('1. Cài mới vào Thứ sáu 18/12/2026: tuần 0, hôm nay nghỉ');
  await page.clock.install({ time: at('2026-12-18T10:00:00') });
  await page.goto(BASE);
  await page.waitForSelector('#view-today .top');
  await settle();
  ok((await page.getAttribute('html', 'data-app')) === 'so-tap', 'Đúng trang Sổ Tập');
  ok((await txt('#view-today .title')) === 'Thứ sáu', 'Tiêu đề là hôm nay: Thứ sáu');
  ok((await txt('#view-today .eyebrow')) === 'Tuần 0 · 14/12 – 20/12', 'Tuần 0 · 14/12 – 20/12');
  ok((await txt('#view-today .top-sub')) === 'Hôm nay nghỉ', 'Thứ sáu là ngày nghỉ');
  ok((await txt('.start-card h3')).includes('bắt đầu thứ hai 21/12/2026'), 'Lịch 12 tuần bắt đầu Thứ hai 21/12');
  ok((await txt('.card.welcome')).includes('Sổ Tập 2.0'), 'Thẻ chào 2.0');
  ok(await page.locator('.card.install').isVisible(), 'Safari iPhone: hướng dẫn thêm vào màn hình chính');
  ok((await page.locator('#view-today .today-item').count()) === 1 && (await page.locator('.today-item [data-log="video"]').count()) === 1, 'Hôm nay chỉ có nghe video');
  ok((await page.locator('#view-today .tl li').count()) >= 10, 'Có lịch trong ngày');
  ok((await txt('#view-today .tl-sleep')).includes('8,5 tiếng'), 'Tối thứ Sáu ngủ 8,5 tiếng (dậy 07:30 thứ Bảy)');
  await shot('e01-fri-week0');
  await page.locator('[data-act="welcome-ok"]').click();
  await page.locator('[data-act="install-x"]').click();
  await settle();
  ok((await page.locator('.card.welcome, .card.install').count()) === 0, 'Ẩn được thẻ chào và hướng dẫn');
  await page.locator('.today-item [data-quick="video"]').click();
  await settle();
  ok((await toastText()).startsWith('Đã ghi 1 video'), 'Bấm +1: ghi 1 video');

  console.log('2. Check-in buổi sáng: đau khuỷu, ngủ ít');
  await page.locator('#view-today .checkin-sleep').click();
  await settle();
  await page.locator('#view-today [data-pain="1"]').click();
  await settle();
  ok((await txt('.checkin-done')).includes('khuỷu 1/10 · ngủ dưới 6 tiếng'), 'Thu gọn: khuỷu 1/10, ngủ dưới 6 tiếng');
  await page.locator('[data-act="checkin-edit"]').click();
  await settle();
  ok(await page.locator('#view-today .card.checkin').isVisible(), 'Bấm Sửa: mở lại');
  await page.locator('#view-today .checkin-sleep').click();
  await settle();
  await page.locator('#view-today [data-pain="0"]').click();
  await settle();
  ok((await txt('.checkin-done')).includes('khuỷu 0/10 · ngủ đủ'), 'Đổi được: 0/10, ngủ đủ');

  console.log('3. Thứ bảy 19/12: test đầu vào, breaking chính');
  await goTo('2026-12-19T08:30:00');
  ok((await txt('#view-today .title')) === 'Thứ bảy', 'Tự chuyển sang Thứ bảy');
  ok((await txt('#sess-C h3')) === 'Test đầu vào' && (await txt('#sess-BM h3')) === 'Breaking chính', 'Buổi C là test đầu vào, chiều breaking chính');
  ok((await txt('#sess-BM .item-count')) === '0/30', 'Hand hop 0/30 (khoảng 10 hiệp × 3)');
  await page.locator('.start-card [data-act="test"]').click();
  await settle();
  ok((await txt('.sheet-wrap.open .test-kind')) === 'Test đầu vào', 'Bảng test: test đầu vào');
  await top().locator('[data-variant="chair"]').click();
  for (let i = 0; i < 2; i++) await top().locator('[data-step="tuckPara"][data-dir="1"]').click();
  await top().locator('[data-pick="nowMax"]').click();
  await settle();
  await top().locator('.key[data-key="1"]').click();
  await top().locator('.key[data-key="6"]').click();
  await top().locator('[data-act="ok"]').click();
  await settle();
  for (let i = 0; i < 2; i++) await top().locator('[data-step="hspu"][data-dir="1"]').click();
  await shot('e02-entry-test');
  await top().locator('[data-act="save"]').click();
  await settle();
  ok((await toastText()) === 'Đã lưu kết quả test', 'Đã lưu test đầu vào');
  ok((await txt('.start-card')).includes('Đã có kết quả test đầu vào'), 'Thẻ bắt đầu: đã có test');
  await page.locator('#sess-BM [data-add="hop"]').click();
  await settle();
  await page.locator('#sess-BM [data-add="hop"]').click();
  await settle();
  ok((await txt('#sess-BM .item-count')) === '6/30', 'Bấm +3 hai lần: 6/30');
  await page.locator('#toast .toast-action').click();
  await settle();
  ok((await toastText()) === 'Đã bỏ bản ghi vừa rồi' && (await txt('#sess-BM .item-count')) === '3/30', 'Hoàn tác: 3/30');
  await page.locator('#fab').click();
  await settle();
  ok((await txt('.sheet-wrap.open .quick-row:first-child .row-sub')) === 'Breaking chính · hôm nay 3/30', 'Ghi nhanh: hop theo buổi hôm nay');
  await closeSheet();
  await shot('e03-sat');

  console.log('4. Thứ hai 21/12: tuần 1, buổi A theo đúng thứ tự');
  await goTo('2026-12-21T18:00:00');
  ok((await txt('#view-today .eyebrow')) === 'Khối 1 · tuần 1/4 · 21/12 – 27/12', 'Khối 1 · tuần 1/4');
  ok((await txt('#view-today .top-sub')) === 'Planche A lúc 18:40', 'Planche A lúc 18:40');
  const order = await page.$$eval('#sess-A .item-main', (els) => els.map((e) => e.dataset.item));
  ok(same(order, ['A.warm', 'A.primer', 'A.next', 'A.now', 'A.pppu', 'A.row', 'A.core', 'A.protect', 'A.stretch']), 'Thứ tự: khởi động → mồi → mức tiếp → mức hiện tại → PPPU → row → core → bảo vệ khớp → giãn');
  ok((await itemTitle('A.next')).endsWith('Mức tiếp · Tuck trên para') && (await dose('A.next')) === '6 × 2–3 s', 'Mức tiếp: tuck trên para 6 × 2–3 s');
  ok((await itemTitle('A.now')).endsWith('Mức hiện tại · Tuck chân kê ghế') && (await dose('A.now')) === '4 × 8 s', 'Mức hiện tại: kê ghế, 50% của 16 s = 4 × 8 s');
  ok((await txt('#sess-A .sess-prog')) === '0/9', 'Buổi A: 0/9');
  await page.locator('#sess-A [data-check="A.warm"]').click();
  await settle();
  ok((await txt('#sess-A .sess-prog')) === '1/9', 'Tích khởi động: 1/9');
  await page.locator('#sess-A [data-short="1"]').click();
  await settle();
  ok((await page.locator('#sess-A .item').count()) === 3 && (await txt('#sess-A h3')) === 'Planche A · bản 30 phút', 'Bản 30 phút: khởi động, mức tiếp, mức hiện tại');
  await page.locator('#sess-A [data-short="0"]').click();
  await settle();
  ok((await page.locator('#sess-A .item').count()) === 9, 'Trở lại bản đầy đủ');
  await page.locator('#sess-A [data-rpe="A:8"]').click();
  await settle();
  ok((await page.locator('#sess-A [data-rpe="A:8"].on').count()) === 1, 'Ghi gắng sức 8/10');
  await page.locator('[data-item="A.now"]').click();
  await settle();
  ok((await top().textContent()).includes('50% của max 16 s'), 'Chi tiết bài: % tính từ lần test gần nhất');
  await closeSheet();
  await shot('e04-mon-A');

  console.log('5. Thứ tư 23/12: buổi B, HSPU theo tuần');
  await goTo('2026-12-23T18:00:00');
  ok((await dose('B.lean')) === '4 × 15 s' && (await dose('B.hspu')) === '5 × 1 + 3 lần hạ chậm 5 s', 'Lean 4 × 15 s; HSPU 5 × 1 + 3 lần hạ chậm');
  await page.locator('#sess-B [data-add="hspu"]').click();
  await settle();
  ok((await toastText()).startsWith('Đã ghi 1 hiệp × 1 cái') && (await txt('#sess-B .item-count')) === '1/5', 'Bấm +1: HSPU 1/5');

  console.log('6. Thứ năm 24/12: hand hop chỉ khi khuỷu ≤ 2/10');
  await goTo('2026-12-24T18:00:00');
  ok((await txt('#sess-BL .item-warn')) === 'Ghi khuỷu sáng nay trước: chỉ hop khi ≤ 2/10.', 'Chưa ghi khuỷu: chưa mở hand hop');
  ok((await page.locator('#sess-BL [data-add="hop"]').count()) === 0, 'Không có nút +3 khi chưa được hop');
  await pain(3);
  ok((await txt('#sess-BL .item-warn')).includes('bỏ hand hop'), 'Khuỷu 3/10: bỏ hand hop');
  await pain(1);
  ok((await page.locator('#sess-BL [data-add="hop"]').count()) === 1 && (await txt('#sess-BL .item-count')) === '0/18', 'Khuỷu 1/10: hop tối đa 6 hiệp × 3 (0/18)');
  await shot('e05-thu-BL');

  console.log('7. Tab Lịch: tuần, lộ trình, test');
  await tab('plan');
  ok((await txt('#view-plan .title')) === 'Khối 1 · tuần 1', 'Lịch: Khối 1 · tuần 1');
  ok((await page.locator('#view-plan .wl-row').count()) === 7, '7 ngày trong tuần');
  ok((await page.locator('#view-plan .road').count()) === 5, 'Lộ trình: tuần 0, 3 khối, sau 12 tuần');
  ok((await txt('#view-plan .road:nth-child(2) .pill')) === 'Test T7 16/1', 'Cổng 1: test thứ Bảy 16/1');
  ok((await txt('#view-plan [data-test]')).includes('tuck para 2 s · mức hiện tại 16 s · HSPU 2'), 'Kết quả test đầu vào trong danh sách');
  for (let i = 0; i < 3; i++) await page.locator('#view-plan [data-nav="1"]').click();
  await settle();
  ok((await txt('#view-plan .week-nav-t span')).includes('tuần 4/4 · giảm tải + test'), 'Tuần 4: giảm tải + test');
  ok((await txt('#view-plan .wl-row:nth-child(6)')).includes('Test cổng 1'), 'Thứ Bảy tuần 4: Test cổng 1');
  await shot('e06-plan-week4');
  await page.locator('#view-plan .wl-row:nth-child(6)').click();
  await settle();
  ok((await top().textContent()).includes('chỉ xem trước'), 'Xem trước ngày chưa tới');
  await closeSheet();
  await page.locator('#view-plan [data-nav="0"]').click();
  await settle();
  await page.locator('#view-plan [data-nav="1"]').click();
  await settle();
  await page.locator('#view-plan [data-week="off"]').click();
  await settle();
  await confirmAlert();
  ok((await toastText()) === 'Tuần này tạm nghỉ', 'Tạm nghỉ tuần 28/12 – 3/1');
  ok((await txt('#view-plan .road:nth-child(2) .pill')) === 'Test T7 23/1', 'Lộ trình lùi 1 tuần: test cổng 1 sang 23/1');
  await page.locator('#view-plan [data-week="clear"]').click();
  await settle();
  ok((await txt('#view-plan .road:nth-child(2) .pill')) === 'Test T7 16/1', 'Bỏ tạm nghỉ: trở lại 16/1');
  await page.locator('#view-plan [data-tip="rules"]').click();
  await settle();
  ok((await top().textContent()).includes('Chuyển ngay sang tuần giảm tải'), 'Quy tắc: luật đau & giảm tải khẩn');
  await closeSheet();

  console.log('8. Cổng 1: test 16/1, đau sáng 17/1, lên khối 2 từ 18/1');
  await goTo('2027-01-16T08:30:00');
  await tab('today');
  ok((await txt('#sess-C h3')) === 'Test cổng 1', 'Thứ Bảy tuần 4: Test cổng 1');
  ok((await page.locator('#sess-BM [data-item="BM.hop"]').count()) === 0, 'Chiều sau test: không hand hop');
  await page.locator('#sess-C [data-act="test"]').click();
  await settle();
  ok((await txt('.sheet-wrap.open .test-kind')) === 'Test cổng 1 · Khối 1', 'Bảng test: cổng 1');
  for (let i = 0; i < 6; i++) await top().locator('[data-step="tuckPara"][data-dir="1"]').click();
  await top().locator('.toggle-row:has([data-bool="lean20"])').click();
  await settle();
  ok((await top().locator('.calc-line.strong').count()) === 2, 'Đạt cả 2 tiêu chí số giây');
  await shot('e07-gate-test');
  await top().locator('[data-act="save"]').click();
  await settle();
  ok((await toastText()).includes('Sáng mai nhớ ghi đau khuỷu'), 'Nhắc ghi đau sáng mai');
  ok((await txt('.gate-card .gate-msg')) === 'Chờ số đau khuỷu sáng 17/1.', 'Cổng 1 đang chờ');
  await goTo('2027-01-17T08:00:00');
  ok((await txt('.gate-card .gate-msg')) === 'Ghi đau khuỷu sáng nay ở ô bên dưới để chốt cổng.', 'Sáng CN: nhắc ghi đau');
  await pain(1);
  ok((await page.locator('.gate-card.pass').count()) === 1 && (await txt('.gate-card .gate-msg')).startsWith('Qua cổng 1 ✓ Khối 2 bắt đầu thứ Hai 18/1'), 'Qua cổng 1 → khối 2 từ 18/1');
  await shot('e08-gate-pass');
  await goTo('2027-01-18T18:00:00');
  ok((await txt('#view-today .eyebrow')) === 'Khối 2 · tuần 1/4 · 18/1 – 24/1', 'Khối 2 · tuần 1/4');
  ok((await itemTitle('A.next')).endsWith('Mức tiếp · Tuck sàn'), 'Mức tiếp mới: tuck sàn');
  ok((await itemTitle('A.now')).endsWith('Mức hiện tại · Tuck trên para đúng dáng') && (await dose('A.now')) === '4 × 3 s', 'Mức hiện tại mới: tuck para, 50% của 6 s');

  console.log('9. Cài đặt: giờ các buổi, cảnh báo 48 giờ');
  await tab('settings');
  ok((await txt('#view-settings [data-act="start"] .row-value')) === '21/12/2026', 'Tuần 1 bắt đầu 21/12/2026');
  await page.locator('#view-settings [data-act="schedule"]').click();
  await settle();
  await top().locator('[data-day="B:2"]').click();
  await settle();
  ok((await top().locator('.note').textContent()).includes('Planche A → Planche B chỉ cách 24 giờ'), 'B Thứ ba: cảnh báo A → B chỉ 24 giờ');
  await top().locator('[data-act="reset"]').click();
  await settle();
  ok((await top().textContent()).includes('Khoảng cách giữa các buổi ổn'), 'Mặc định: khoảng cách ổn');
  await closeSheet();
  await page.locator('#view-settings [data-act="times"]').click();
  await settle();
  ok((await top().locator('[data-t="wake"]').inputValue()) === '06:30' && (await top().locator('[data-t="bed"]').inputValue()) === '23:00', 'Giờ trong ngày: dậy 06:30, ngủ 23:00');
  await closeSheet();
  ok((await txt('#view-settings [data-edit="hop"] .row-sub')) === 'Theo lịch tập', 'Hop: theo lịch tập');
  await page.locator('[data-theme-opt="dark"]').click();
  await settle();
  ok((await page.getAttribute('html', 'data-resolved-theme')) === 'dark', 'Đã chuyển giao diện tối');
  await page.locator('#view-settings [data-act="privacy"]').click();
  await settle();
  ok((await page.locator('.sheet-wrap.open').count()) === 1, 'Vẫn mở được mục khác sau khi chọn giao diện');
  await closeSheet();
  await page.locator('[data-theme-opt="light"]').click();
  await settle();

  console.log('10. Nhật ký');
  await tab('journal');
  ok((await page.locator('#view-journal .hist-card').count()) === 3, 'Biểu đồ 8 tuần cho hop, HSPU, video');
  ok((await txt('#view-journal .hist-card')).includes('lịch tuần này'), 'Hop: mục tiêu theo lịch tuần này');

  console.log('11. Sao lưu → xoá toàn bộ → khôi phục');
  const before = await idb();
  await tab('settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act="backup"]').click()]);
  const backupPath = path.join(tmp, dl.suggestedFilename());
  await dl.saveAs(backupPath);
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  ok(/^so-tap-sao-luu-2027-01-18\.json$/.test(dl.suggestedFilename()), `Tên file: ${dl.suggestedFilename()}`);
  ok(backup.app === 'so-tap' && backup.version === 3 && backup.dataVersion === 4, 'Bản sao lưu dạng 3, dữ liệu dạng 4');
  ok(backup.data.days.length === before.days.length && backup.data.logs.length === before.logs.length, `Đủ ${before.days.length} ngày và ${before.logs.length} bản ghi`);
  ok(backup.data.settings.program?.start === '2026-12-21', 'Có lịch tập trong bản sao lưu');
  await settle();
  await page.locator('[data-act="wipe"]').click();
  await confirmAlert();
  await page.locator('.alert-input').fill('XOA');
  await confirmAlert();
  ok((await toastText()) === 'Đã xoá toàn bộ dữ liệu', 'Xoá sau 2 lần xác nhận');
  await tab('today');
  ok((await txt('#view-today .eyebrow')) === 'Tuần 0 · 18/1 – 24/1', 'Không còn dữ liệu: lịch mới bắt đầu tuần sau');
  await tab('settings');
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-act="restore"]').click()]);
  await fc.setFiles(backupPath);
  await page.waitForSelector('.alert');
  ok((await txt('.alert')).includes(`${before.days.length} ngày của lịch tập`), 'Xác nhận khôi phục có tóm tắt');
  await confirmAlert();
  ok((await toastText()).startsWith('Đã khôi phục'), 'Khôi phục xong');
  await tab('today');
  ok((await txt('#view-today .eyebrow')) === 'Khối 2 · tuần 1/4 · 18/1 – 24/1', 'Dữ liệu trở lại: khối 2, tuần 1');
  const wrong = path.join(tmp, 'vi-yen.json');
  fs.writeFileSync(wrong, JSON.stringify({ app: 'vi-yen', version: 1, data: {} }));
  await tab('settings');
  const [fc2] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-act="restore"]').click()]);
  await fc2.setFiles(wrong);
  await page.waitForSelector('.alert');
  ok((await txt('.alert')).includes('bản sao lưu của Ví Yên'), 'Nhận ra file của Ví Yên và từ chối');
  await confirmAlert();

  console.log('12. Ngoại tuyến');
  await tab('today');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForSelector('#view-today .top');
  ok(await page.evaluate(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/tap-luyen/sw.js')), 'Service worker của Sổ Tập đang chạy');
  await ctx.setOffline(true);
  await page.goto(BASE);
  await page.waitForSelector('#view-today .top');
  await settle();
  ok((await txt('#view-today .eyebrow')) === 'Khối 2 · tuần 1/4 · 18/1 – 24/1', 'Mất mạng vẫn mở được, dữ liệu còn nguyên');
  await tab('plan');
  ok((await page.locator('#view-plan .road').count()) >= 4, 'Mất mạng: tab Lịch vẫn mở');
  await ctx.setOffline(false);

  console.log('13. Lỗi & kết nối ra ngoài');
  ok(errors.length === 0, `Không có lỗi JavaScript${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  ok(external.length === 0, `Không có yêu cầu mạng ra ngoài${external.length ? `: ${external.join(', ')}` : ''}`);
  await ctx.close();

  console.log(`14. Máy còn Ví Yên bản cũ (${OLD_VI_YEN})`);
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
    await p.page.waitForFunction(() => document.documentElement.dataset.app === 'so-tap' && document.querySelector('#view-today .top'), null, { timeout: 30000 });
    ok(shells[0] === 'vi-yen', `Lần đầu: Ví Yên bản cũ trả về giao diện của nó (${shells.join(' → ')})`);
    ok(shells[shells.length - 1] === 'so-tap', 'Sổ Tập tự gỡ và mở đúng');
    ok(await p.page.evaluate(() => navigator.serviceWorker.controller?.scriptURL.endsWith('/tap-luyen/sw.js')), 'Sổ Tập đã có service worker riêng');
    ok((await p.page.evaluate(() => sessionStorage.getItem('so-tap-shell-fix'))) === null, 'Đã dọn cờ tạm');
    await p.page.goto(oldBase);
    await p.page.waitForSelector('#view-overview');
    ok(true, 'Ví Yên vẫn mở bình thường');
    await p.ctx.setOffline(true);
    await p.page.goto(`${oldBase}tap-luyen/`);
    await p.page.waitForSelector('#view-today .top');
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
  // newCounts: [hop tuần này, HSPU tuần này, video tuần này] ở màn Hôm nay của bản mới.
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
      newCounts: async () => {
        const read = (sel) => p.page.$$eval(sel, (els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
        return [...(await read('#view-today .wk-tot-n')), ...(await read('#view-today .act-card .act-count'))];
      },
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
    await p.page.waitForSelector('.tab[data-tab="plan"]');
    await p.page.waitForSelector('#view-today .top');
    await P.settle();
    const msg = ((await p.page.locator('#toast .toast-msg').textContent().catch(() => '')) || '').trim();
    ok(msg === notice, `Báo một lần những gì đã đổi (${msg})`);
    const after = await P.newCounts();
    ok(same(after, newCounts), `Bản mới: dữ liệu sau khi chuyển (${after.join(' · ')})`);
    ok((await p.page.locator('#view-today .eyebrow').textContent()).trim() === 'Tuần 0 · 7/12 – 13/12', 'Lịch 12 tuần bắt đầu Thứ hai tuần sau (14/12)');
    const db = await p.page.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open('so-tap');
          req.onerror = () => reject(req.error);
          req.onsuccess = () => {
            const tx = req.result.transaction(['activities', 'logs', 'videos', 'settings', 'days']);
            const out = {};
            const get = (store, key, name) => {
              const r = key == null ? tx.objectStore(store).getAll() : tx.objectStore(store).get(key);
              r.onsuccess = () => (out[name] = r.result);
            };
            get('activities', null, 'activities');
            get('logs', null, 'logs');
            get('videos', null, 'videos');
            get('settings', 'dataVersion', 'dataVersion');
            get('settings', 'program', 'program');
            get('days', null, 'days');
            tx.oncomplete = () => {
              req.result.close();
              resolve(out);
            };
          };
        }),
    );
    db.act = Object.fromEntries(db.activities.map((a) => [a.id, a]));
    ok(db.videos.length === 0 && db.dataVersion.value === 4, 'CSDL: dạng dữ liệu 4, không còn danh sách video cũ');
    ok(Array.isArray(db.days) && db.program?.value?.start === '2026-12-14', 'Có kho "days" và lịch tập (tuần 1 từ 14/12)');
    ok(db.act.video.weeklyTarget === 30 && db.act.video.kind === 'count', 'Video nghe: đếm số lượng, 30/tuần');
    ok(!db.act.neg, 'Không còn bài HSPU hạ chậm (chưa ghi lần nào nên xoá hẳn)');
    ok(db.act.hop.weeklyTarget === 0 && db.act.hop.perSet === 3 && db.act.hspu.weeklyTarget === 0 && db.act.hspu.perSet === 1, 'Hop và HSPU theo lịch tập (không còn 500 / 75 mỗi tuần)');
    await check(db);
    await p.page.reload();
    await p.page.waitForSelector('#view-today .top');
    await P.settle();
    const again = (await p.page.locator('#toast .toast-msg').count()) ? await p.page.locator('#toast .toast-msg').textContent() : '';
    ok(!again.includes('Sổ Tập 2.0'), 'Mở lại: không báo lại');
    ok(same(await P.newCounts(), newCounts), 'Mở lại: không chuyển dữ liệu lần nữa');
    const pageErrors = p.errors.filter((e) => !/Failed to load resource/.test(e));
    ok(pageErrors.length === 0, `Không có lỗi JavaScript${pageErrors.length ? `: ${pageErrors.join(' | ')}` : ''}`);
    ok(ext.length === 0, `Không có yêu cầu mạng ra ngoài${ext.length ? `: ${ext.join(', ')}` : ''}`);
    await p.ctx.close();
  }

  await upgradeFrom('15.', OLD_SO_TAP, {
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
    newCounts: ['3/30 cái', '0/0 cái', '1/12 video'],
    notice: 'Đã lên Sổ Tập 2.0: lịch tập 12 tuần, hop và HSPU theo từng buổi · video nghe chỉ đếm số lượng · video nghe 30/tuần · bỏ HSPU hạ chậm',
    async check(db) {
      const vlog = db.logs.find((l) => l.activityId === 'video');
      ok(db.logs.length === 2 && vlog && vlog.date === '2026-12-10' && vlog.reps === 1 && vlog.note === 'TED-Ed: memory', 'Video xong đủ 4 bước thành "1 video" vào ngày xong, tên giữ trong ghi chú; video dở bỏ qua');
      ok(same(db.act.hspu.days, []), 'HSPU không còn ngày cố định (theo buổi B)');
    },
  });

  await upgradeFrom('16.', PREV_SO_TAP, {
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
    newCounts: ['3/30 cái', '0/0 cái', '1/12 video'],
    notice: 'Đã lên Sổ Tập 2.0: lịch tập 12 tuần, hop và HSPU theo từng buổi · video nghe 30/tuần · bỏ HSPU hạ chậm',
    async check(db) {
      ok(db.logs.length === 2, 'Bản ghi cũ còn đủ');
    },
  });

  await upgradeFrom('17.', LAST_SO_TAP, {
    // Bản 1.2 (đang dùng): 1 hiệp hop, 1 video
    async prepare(P) {
      ok((await P.page.locator('#view-week .act-card').count()) === 3 && (await P.page.locator('.tab[data-tab="tips"]').count()) === 1, 'Đang chạy bản 1.2');
      await P.page.locator('.today-item [data-quick="video"]').click();
      await P.settle();
      await P.page.locator('#fab').click();
      await P.settle();
      await P.top().locator('[data-quick="hop"]').click();
      await P.settle();
    },
    oldCounts: ['3/250 cái', '0/25 cái', '1/12 video'],
    newCounts: ['3/30 cái', '0/0 cái', '1/12 video'],
    notice: 'Đã lên Sổ Tập 2.0: lịch tập 12 tuần, hop và HSPU theo từng buổi',
    async check(db) {
      ok(db.logs.length === 2 && db.logs.some((l) => l.activityId === 'hop' && l.reps === 3), 'Bản ghi cũ còn đủ (hop 3 cái, 1 video)');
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
