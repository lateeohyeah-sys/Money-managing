// Kiểm thử đầu-cuối Sổ Tập 3.0 trên Chromium giả lập iPhone 13 (giờ Tokyo).
// Chạy từ thư mục gốc của dự án: node tap-luyen/tests/e2e.cjs [phần…]
// Mỗi phần có máy chủ và điện thoại giả lập riêng nên chạy song song; không ghi tên phần thì chạy hết:
//  lich      cài mới Thứ sáu 18/12/2026, đi qua tuần 0, tuần 1, cổng test 1 (16–18/1/2027), tạm nghỉ tuần,
//            sửa giờ, nhật ký, sao lưu / khôi phục, ngoại tuyến
//  dan-tap   dẫn tập từng set: vào thế, giữ, đếm nhịp, nghỉ, sửa kết quả, đổi bản, tập tiếp, tổng kết
//  tu-chay   ba kiểu chuyển set: chờ bấm, tự sang set, tự chạy hết cả buổi không chạm máy
//  pin       để quên màn hình dẫn tập: 5 phút không chạm, không sang bước mới thì thôi giữ sáng; đang tập thì luôn sáng
//  thu-vien  45 động tác: hình, mấu chốt, bảng góc; tìm kiếm; tập thử
//  vi-yen    Ví Yên bản cũ (git f537568 = 1.0.1) + Sổ Tập hiện tại: máy còn service worker cũ của Ví Yên,
//            vốn trả lời thay cho cả thư mục tap-luyen/
//  tu-1.0, tu-1.1, tu-1.2, tu-2.0
//            Sổ Tập bản cũ (git 83066d3, 588c961, 66e3645, b032872) rồi thay bằng bản hiện tại trên cùng
//            địa chỉ: cập nhật như trên máy thật và chuyển dữ liệu cũ sang dạng mới
// Biến môi trường: SHOTS (thư mục lưu ảnh chụp, tuỳ chọn), JOBS (số phần chạy cùng lúc, mặc định 3),
// OLD_VI_YEN, OLD_SO_TAP, PREV_SO_TAP, LAST_SO_TAP, V2_SO_TAP (mã git của các bản cũ).

const { chromium, devices } = require('playwright');
const { spawn, execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const net = require('net');

const ROOT = path.resolve(__dirname, '..', '..');
const SHOTS = process.env.SHOTS || '';
const JOBS = Math.max(1, Number(process.env.JOBS) || 3);
const OLD_VI_YEN = process.env.OLD_VI_YEN || 'f537568';
const OLD_SO_TAP = process.env.OLD_SO_TAP || '83066d3'; // 1.0.0
const PREV_SO_TAP = process.env.PREV_SO_TAP || '588c961'; // 1.1.0
const LAST_SO_TAP = process.env.LAST_SO_TAP || '66e3645'; // 1.2.0
const V2_SO_TAP = process.env.V2_SO_TAP || 'b032872'; // 2.0.2
const THU = new Date('2026-12-10T09:00:00+09:00'); // dùng cho các bản cũ
const at = (s) => new Date(`${s}+09:00`);

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const norm = (t) => (t || '').replace(/\s+/g, ' ').trim();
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
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  return { ctx, page, errors };
}

/** Đọc thẳng CSDL của Sổ Tập trong trang. */
const readDB = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('so-tap');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const names = ['activities', 'logs', 'videos', 'settings', 'days'];
          const tx = req.result.transaction(names);
          const out = {};
          for (const n of names) tx.objectStore(n).getAll().onsuccess = (e) => (out[n] = e.target.result);
          tx.oncomplete = () => {
            req.result.close();
            out.set = Object.fromEntries(out.settings.map((x) => [x.key, x.value]));
            out.act = Object.fromEntries(out.activities.map((a) => [a.id, a]));
            out.day = Object.fromEntries(out.days.map((d) => [d.id, d]));
            resolve(out);
          };
        };
      }),
  );

/** Các thao tác hay dùng trên một điện thoại giả lập đang mở Sổ Tập 3.0. */
function hands(page) {
  const h = {
    settle: () => page.waitForTimeout(450),
    top: () => page.locator('.sheet-wrap.open').last(),
    txt: async (sel) => norm(await page.locator(sel).first().textContent()),
    toastText: () => h.txt('#toast .toast-msg'),
    /** Các tab ở thanh dưới; Cài đặt mở bằng nút bánh răng ở góc trên. */
    async tab(name) {
      await page.locator(name === 'settings' ? '[data-go="settings"]:visible' : `.tab[data-tab="${name}"]`).click();
      await h.settle();
    },
    async closeSheet() {
      await h.top().locator('.sheet-close').click();
      await h.settle();
    },
    async goTo(when) {
      await page.clock.setSystemTime(at(when));
      await page.clock.runFor(61000);
      await h.settle();
    },
    async confirmAlert() {
      await page.locator('.alert [data-v="1"]').click();
      await h.settle();
    },
    async pain(v) {
      if (await page.locator('#view-today [data-act="checkin-edit"]').count()) {
        await page.locator('#view-today [data-act="checkin-edit"]').click();
        await h.settle();
      }
      await page.locator(`#view-today [data-pain="${v}"]`).click();
      await h.settle();
    },
    shot: async (name) => SHOTS && page.screenshot({ path: path.join(SHOTS, `${name}.png`) }),
  };
  return h;
}

/** Cài mới Sổ Tập vào Thứ sáu 18/12/2026 (lịch 12 tuần bắt đầu Thứ hai 21/12) và ẩn các thẻ chào. */
async function freshInstall(browser) {
  const base = await serve(ROOT);
  const phone = await newPhone(browser);
  const external = [];
  phone.ctx.on('request', (r) => {
    // Hình nhỏ vẽ tại máy có địa chỉ blob: của chính trang, không phải kết nối ra ngoài
    if (!r.url().startsWith(base) && !r.url().startsWith(`blob:${base}`)) external.push(r.url());
  });
  await phone.page.clock.install({ time: at('2026-12-18T10:00:00') });
  await phone.page.goto(`${base}tap-luyen/`);
  await phone.page.waitForSelector('#view-today .top');
  const h = hands(phone.page);
  await h.settle();
  return { ...phone, h, base, BASE: `${base}tap-luyen/`, external };
}

// ---------- Các phần ----------

const parts = [];
const part = (id, title, run) => parts.push({ id, title, run });

part('lich', 'Lịch tập 12 tuần, cổng test, sao lưu, ngoại tuyến', async ({ ok, log, browser, tmp }) => {
  const { ctx, page, errors, h, BASE, external } = await freshInstall(browser);
  const { settle, top, txt, toastText, tab, closeSheet, goTo, confirmAlert, pain, shot } = h;
  const dose = (id) => txt(`[data-item="${id}"] .item-dose`);
  const itemTitle = (id) => txt(`[data-item="${id}"] .item-title`);

  log('1. Cài mới vào Thứ sáu 18/12/2026: tuần 0, hôm nay nghỉ');
  ok((await page.getAttribute('html', 'data-app')) === 'so-tap', 'Đúng trang Sổ Tập');
  ok((await txt('#view-today .title')) === 'Thứ sáu', 'Tiêu đề là hôm nay: Thứ sáu');
  ok((await txt('#view-today .eyebrow')) === 'Tuần 0 · 14/12 – 20/12', 'Tuần 0 · 14/12 – 20/12');
  ok((await txt('#view-today .top-sub')) === 'Hôm nay nghỉ', 'Thứ sáu là ngày nghỉ');
  ok((await txt('.start-card h3')).includes('bắt đầu thứ hai 21/12/2026'), 'Lịch 12 tuần bắt đầu Thứ hai 21/12');
  ok((await txt('.card.welcome')).includes('Sổ Tập 3.0'), 'Thẻ chào 3.0');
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

  log('2. Check-in buổi sáng: đau khuỷu, ngủ ít');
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

  log('3. Thứ bảy 19/12: test đầu vào, breaking chính');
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
  await tab('journal');
  await page.locator('#view-journal [data-act="add"]').click();
  await settle();
  ok((await txt('.sheet-wrap.open .quick-row:first-child .row-sub')) === 'Breaking chính · hôm nay 3/30', 'Nhật ký, nút Ghi: hop theo buổi hôm nay');
  await closeSheet();
  await tab('today');
  await shot('e03-sat');

  log('4. Thứ hai 21/12: tuần 1, buổi A theo đúng thứ tự');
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
  await page.locator('.item-main[data-item="A.now"]').click();
  await settle();
  ok((await top().textContent()).includes('50% của max 16 s'), 'Chi tiết bài: % tính từ lần test gần nhất');
  await closeSheet();
  await shot('e04-mon-A');

  log('5. Thứ tư 23/12: buổi B, HSPU theo tuần');
  await goTo('2026-12-23T18:00:00');
  ok((await dose('B.lean')) === '4 × 15 s' && (await dose('B.hspu')) === '5 × 1 + 3 lần hạ chậm 5 s', 'Lean 4 × 15 s; HSPU 5 × 1 + 3 lần hạ chậm');
  await page.locator('#sess-B [data-add="hspu"]').click();
  await settle();
  ok((await toastText()).startsWith('Đã ghi 1 hiệp × 1 cái') && (await txt('#sess-B .item-count')) === '1/5', 'Bấm +1: HSPU 1/5');

  log('6. Thứ năm 24/12: hand hop chỉ khi khuỷu ≤ 2/10');
  await goTo('2026-12-24T18:00:00');
  ok((await txt('#sess-BL .item-warn')) === 'Ghi khuỷu sáng nay trước: chỉ hop khi ≤ 2/10.', 'Chưa ghi khuỷu: chưa mở hand hop');
  ok((await page.locator('#sess-BL [data-add="hop"]').count()) === 0, 'Không có nút +3 khi chưa được hop');
  await pain(3);
  ok((await txt('#sess-BL .item-warn')).includes('bỏ hand hop'), 'Khuỷu 3/10: bỏ hand hop');
  await pain(1);
  ok((await page.locator('#sess-BL [data-add="hop"]').count()) === 1 && (await txt('#sess-BL .item-count')) === '0/18', 'Khuỷu 1/10: hop tối đa 6 hiệp × 3 (0/18)');
  await shot('e05-thu-BL');

  log('7. Tab Lịch: tuần, lộ trình, test');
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

  log('8. Cổng 1: test 16/1, đau sáng 17/1, lên khối 2 từ 18/1');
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

  log('9. Cài đặt: giờ các buổi, cảnh báo 48 giờ');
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

  log('10. Nhật ký');
  await tab('journal');
  ok((await page.locator('#view-journal .hist-card').count()) === 3, 'Biểu đồ 8 tuần cho hop, HSPU, video');
  ok((await txt('#view-journal .hist-card')).includes('lịch tuần này'), 'Hop: mục tiêu theo lịch tuần này');

  log('11. Sao lưu → xoá toàn bộ → khôi phục');
  const before = await readDB(page);
  await tab('settings');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act="backup"]').click()]);
  const backupPath = path.join(tmp, dl.suggestedFilename());
  await dl.saveAs(backupPath);
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  ok(/^so-tap-sao-luu-2027-01-18\.json$/.test(dl.suggestedFilename()), `Tên file: ${dl.suggestedFilename()}`);
  ok(backup.app === 'so-tap' && backup.version === 4 && backup.dataVersion === 4, 'Bản sao lưu dạng 4, dữ liệu dạng 4');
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

  log('12. Ngoại tuyến');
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
  await page.locator('#train').click();
  await page.waitForSelector('.tr.open[data-phase="ready"]');
  ok((await page.locator('.tr .figv-stage svg text').count()) > 0, 'Mất mạng: dẫn tập vẫn chạy, có hình và nhãn');
  await page.locator('[data-tr="close"]').click();
  await settle();
  await ctx.setOffline(false);

  log('13. Lỗi & kết nối ra ngoài');
  ok(errors.length === 0, `Không có lỗi JavaScript${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  ok(external.length === 0, `Không có yêu cầu mạng ra ngoài${external.length ? `: ${external.join(', ')}` : ''}`);
  await ctx.close();
});

part('dan-tap', 'Dẫn tập từng set', async ({ ok, log, browser }) => {
  const { ctx, page, errors, h, external } = await freshInstall(browser);
  const { settle, top, txt, toastText, tab, closeSheet, goTo, pain, shot } = h;
  const phase = () => page.getAttribute('.tr', 'data-phase');
  const waitPhase = (p) => page.waitForFunction((x) => document.querySelector('.tr')?.dataset.phase === x, p, { timeout: 8000 });
  const skip = (s) => page.clock.fastForward(Math.round(s * 1000));
  const work = async (day, key) => (await readDB(page)).day[day]?.work?.[key];
  const jump = async (item) => {
    await page.locator('.tr-title').click();
    await top().locator(`[data-item="${item}"]`).click();
    await waitPhase('ready');
    await settle();
  };
  await page.locator('[data-act="welcome-ok"]').click();
  await page.locator('[data-act="install-x"]').click();

  log('1. Bấm "Bắt đầu tập": xem hình, mấu chốt rồi mới vào thế');
  await goTo('2026-12-21T18:41:00');
  ok((await txt('.go-card .go-title b')) === 'Planche A' && (await txt('.go-card .go-lead b')) === 'Tuck planche trên para', 'Hôm nay: thẻ Planche A, bài chính là tuck planche trên para');
  ok((await txt('.go-card .go-gear')).includes('Parallettes'), 'Có danh sách đồ cần mang');
  await page.locator('.go-btn').click();
  await page.waitForSelector('.tr.open');
  ok((await phase()) === 'ready' && (await txt('.tr-title span')).startsWith('Bài 1/9'), 'Mở dẫn tập ở bài 1/9');
  ok((await txt('.tr .key-box p')).length > 20 && (await page.locator('.tr .figv-stage svg').count()) === 1, 'Có hình và ô Mấu chốt');
  await page.locator('.tr-title').click();
  await settle();
  ok((await top().locator('.row[data-item]').count()) === 9, 'Danh sách 9 bài trong buổi');
  await top().locator('[data-item="A.next"]').click();
  await waitPhase('ready');
  await settle();
  const labels = (await page.locator('.tr .figv-stage svg text').allTextContents()).map(norm);
  ok((await txt('.tr-name')) === 'Tuck planche trên para' && ['tay nghiêng 22°', 'khuỷu 180°', 'vai vượt cổ tay 21 cm', 'hông ngang vai'].every((x) => labels.includes(x)), `Nhãn góc trên hình: ${labels.join(', ')}`);
  ok((await txt('.tr-dose b')) === '6 × 2–3 s' && (await txt('.tr-dose span')) === 'set 1/6 · nghỉ 2:00', 'Liều: 6 × 2–3 s, nghỉ 2:00');
  await shot('t01-ready');

  log('2. Vào thế 5 giây, giữ 3 giây, nghỉ 2 phút; tự lưu');
  await page.locator('[data-tr="start"]').click();
  ok((await phase()) === 'prep' && (await txt('.tr-num')) === '5', 'Đếm vào thế từ 5');
  await skip(5.1);
  await waitPhase('work');
  await skip(2.2);
  await page.waitForFunction(() => document.querySelector('.tr [data-bind="state"]')?.textContent.startsWith('Đủ 2 giây'));
  ok(true, 'Đủ mức dưới 2 giây thì báo giữ thêm');
  await shot('t02-work');
  await skip(1);
  await waitPhase('rest');
  ok(/^(2:00|1:59)$/.test(await txt('.tr-ring [data-t]')), 'Đủ 3 giây: tự chuyển sang nghỉ 2:00');
  ok(same(await work('2026-12-21', 'A.next.tuck_para'), { v: [3], f: [1] }), 'Đã lưu set 1: 3 giây, đúng dáng');
  await shot('t03-rest');
  await page.locator('[data-tr="res"][data-d="-1"]').click();
  await page.locator('[data-tr="good"]').click();
  await settle();
  ok(same(await work('2026-12-21', 'A.next.tuck_para'), { v: [2], f: [0] }), 'Sửa lại được: 2 giây, hỏng dáng');
  await skip(60);
  await page.locator('[data-tr="more"]').click();
  ok(/^1:(2[5-9]|30)$/.test(await txt('.tr-ring [data-t]')), 'Bấm +30 giây: còn khoảng 1:29');
  await skip(91);
  await waitPhase('prep');
  ok((await txt('.tr-sub')).startsWith('Set 2/6'), 'Hết giờ nghỉ: tự đếm vào thế cho set 2');

  log('3. Dừng sớm, hỏng dáng hai set liền: gợi ý đổi bản dễ hơn');
  await page.locator('[data-tr="now"]').click();
  await skip(1.2);
  await page.locator('.tr-foot [data-tr="stop"]').click();
  await waitPhase('rest');
  await page.locator('[data-tr="good"]').click();
  await settle();
  ok(same(await work('2026-12-21', 'A.next.tuck_para'), { v: [2, 1], f: [0, 0] }), 'Bấm Dừng sau 1 giây: ghi 1 giây');
  ok((await txt('.res .note')).startsWith('Hai set liền hỏng dáng'), 'Hai set liền hỏng dáng: có lời khuyên');
  await page.locator('[data-tr="swap-prev"]').click();
  await settle();
  await top().locator('[data-ex="tuck_touch"]').click();
  await waitPhase('ready');
  await settle();
  ok((await txt('.tr-name')) === 'Tuck, một mũi chân chạm nhẹ' && (await txt('.tr-wait')).includes('1:'), 'Đổi sang bản mũi chân chạm nhẹ, giờ nghỉ vẫn chạy');
  await page.locator('[data-tr="start"]').click();
  await page.locator('[data-tr="now"]').click();
  await skip(3.2);
  await waitPhase('rest');
  await settle();
  ok(same(await work('2026-12-21', 'A.next.tuck_para'), { v: [2, 1, 3], f: [0, 0, 1], ex: 'tuck_touch' }), 'Set 3 lưu theo bản mới');

  log('4. Thoát giữa chừng, tải lại trang, tập tiếp đúng chỗ');
  await page.locator('[data-tr="close"]').click();
  await settle();
  ok((await toastText()).startsWith('Đã lưu các set vừa tập'), 'Báo đã lưu');
  ok((await txt('.go-btn')) === 'Tập tiếp' && (await txt('.go-lead small')) === 'Đang tới · set 4/6', 'Hôm nay: Tập tiếp, set 4/6');
  ok((await txt('.item-main[data-item="A.next"] .item-sub')) === 'Đã tập 3/6 set', 'Trong danh sách: đã tập 3/6 set');
  await page.reload();
  await page.waitForSelector('.go-btn');
  await page.locator('#train').click();
  await page.waitForSelector('.tr.open');
  ok((await txt('.tr-name')) === 'Tuck, một mũi chân chạm nhẹ' && (await txt('.tr-dose')).includes('set 4/6'), 'Tải lại trang: vẫn ở set 4/6, vẫn bản đã đổi');

  log('5. Bài đếm lần: máy đếm nhịp, chọn độ nghiêng, xen kẽ từng bên');
  await jump('A.pppu');
  await page.locator('[data-tr="load-up"]').click();
  ok((await txt('.tr .tune-row')).includes('20 cm'), 'Chọn độ nghiêng: bắt đầu từ 20 cm');
  await page.locator('[data-tr="start"]').click();
  await skip(4.1);
  await waitPhase('work');
  await skip(6);
  await page.waitForFunction(() => Number(document.querySelector('.tr-rep [data-t]')?.textContent) >= 2);
  ok(['Hạ', 'Đẩy', 'Giữ đáy'].includes(await txt('.tr [data-bind="state"]')), 'Đếm lần và gọi tên từng pha');
  await skip(30);
  await waitPhase('ready');
  await settle();
  ok(same(await work('2026-12-21', 'A.pppu.pppu'), { v: [5], f: [1], load: 20 }), 'Đủ 5 lần: tự lưu cùng độ nghiêng 20 cm');
  ok((await txt('.tr-name')) === 'Row ba lô một tay' && /^0:4\d$/.test(await txt('.tr-wait [data-t]')), 'Xen kẽ: tiếp theo là row, nghỉ 0:45');
  await page.locator('[data-tr="load-up"]').click();
  await page.locator('[data-tr="start"]').click();
  await skip(4.1);
  await waitPhase('work');
  ok((await txt('.tr-center > .tr-sub')).includes('Bên trái'), 'Row: bên trái trước');
  await skip(120);
  await page.waitForFunction(() => document.querySelector('.tr')?.dataset.phase !== 'work');
  if ((await phase()) === 'rest') await page.locator('[data-tr="start"]').click();
  await waitPhase('prep');
  ok((await txt('.tr-state')) === 'Đổi bên' && (await txt('.tr-sub')).includes('Bên phải'), 'Rồi đổi sang bên phải');
  await page.locator('[data-tr="now"]').click();
  await skip(120);
  await waitPhase('rest');
  await settle();
  const row = await work('2026-12-21', 'A.row.row');
  ok(row.v.length === 2 && row.v.every((x) => x === 12) && row.load === 6, `Lưu hai bên, có số kg (${JSON.stringify(row)})`);

  log('6. Rời app khi đang giữ: làm lại set đó; bỏ bài; làm lại set');
  await jump('A.next');
  await page.locator('[data-tr="start"]').click();
  await page.locator('[data-tr="now"]').click();
  const hide = (v) =>
    page.evaluate((x) => {
      Object.defineProperty(document, 'hidden', { value: x, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, v);
  await hide(true);
  await skip(1);
  await hide(false);
  await waitPhase('ready');
  ok((await toastText()).includes('Làm lại set này'), 'Quay lại app: báo làm lại set');
  ok((await work('2026-12-21', 'A.next.tuck_para')).v.length === 3, 'Set bị ngắt không ghi vào nhật ký');
  await page.locator('[data-tr="start"]').click();
  await page.locator('[data-tr="now"]').click();
  await skip(3.2);
  await waitPhase('rest');
  await page.locator('[data-tr="menu"]').click();
  await settle();
  await top().locator('[data-menu="redo"]').click();
  await waitPhase('ready');
  await settle();
  ok((await work('2026-12-21', 'A.next.tuck_para')).v.length === 3, 'Làm lại set vừa rồi: bỏ kết quả của set đó');
  await page.locator('[data-tr="skip-item"]').click();
  await waitPhase('ready');
  ok((await txt('.tr-title span')).startsWith('Bài 4/9'), 'Bỏ bài này: sang bài 4');
  await page.locator('[data-tr="menu"]').click();
  await settle();
  await top().locator('[data-pref="rest"][data-v="150"]').click();
  await settle();
  await closeSheet();
  ok((await readDB(page)).set.trainer.rest === 150, 'Đổi giờ nghỉ 2:30 ngay trong buổi');
  await page.locator('[data-tr="close"]').click();
  await settle();

  log('7. Tập hết một buổi (bản 30 phút), tổng kết, gắng sức');
  await goTo('2026-12-28T18:41:00');
  await page.locator('#sess-A [data-short="1"]').click();
  await settle();
  ok((await txt('.go-card .go-title b')) === 'Planche A · bản 30 phút', 'Chọn bản 30 phút');
  await page.locator('.go-btn').click();
  await page.waitForSelector('.tr.open');
  /** Bấm đúng nút của từng pha cho tới hết buổi. */
  const runAll = async () => {
    for (let n = 0; n < 160; n++) {
      const p = await phase();
      if (p === 'done') return n;
      if (p === 'ready' || p === 'rest') await page.locator('.tr-foot .primary').click();
      else if (p === 'prep') await page.locator('[data-tr="now"]').click();
      else if (p === 'count') await page.locator('[data-tr="count-save"]').click();
      else if ((await page.locator('.tr-foot [data-tr="finish-do"]').count()) > 0) await page.locator('[data-tr="finish-do"]').click();
      else {
        await skip(20);
        if ((await phase()) === 'work') await page.locator('.tr-foot [data-tr="stop"]').click().catch(() => {});
      }
      await page.waitForTimeout(30);
    }
    return -1;
  };
  ok((await runAll()) > 10, 'Đi hết các set của buổi');
  await settle();
  ok((await txt('.tr-name')) === 'Xong Planche A · bản 30 phút', 'Màn tổng kết');
  ok((await txt('.tr-kv')).includes('Đúng dáng100%') && (await txt('.tr-kv')).includes('Giữ tĩnh'), `Tổng kết: ${(await page.locator('.tr-kv > div').allTextContents()).map(norm).join(' · ')}`);
  await page.locator('[data-tr="rpe"][data-v="8"]').click();
  await settle();
  await shot('t04-done');
  await page.locator('.tr-foot [data-tr="close"]').click();
  await settle();
  const d28 = (await readDB(page)).day['2026-12-28'];
  ok(d28.rpe.A === 8 && same([...d28.checks].sort(), ['A.next', 'A.now', 'A.warm']), 'Lưu gắng sức 8/10 và tự tích đủ 3 bài');
  ok((await page.locator('#sess-A .sess-prog.ok').count()) === 1 && (await page.locator('.go-card').count()) === 0, 'Hôm nay: buổi A đã xong');
  ok((await txt('.item-main[data-item="A.next"] .item-sub')).startsWith('Đã tập 3 · 3'), 'Bài đã xong hiện kết quả từng set');
  await page.locator('#train').click();
  await settle();
  ok((await txt('.sheet-wrap.open h2')) === 'Hôm nay đã xong', 'Bấm Tập khi đã xong: khuyên nghỉ');
  await closeSheet();

  log('8. HSPU và hop trong dẫn tập tính vào bộ đếm');
  await goTo('2026-12-30T18:41:00');
  await page.locator('#sess-B [data-add="hspu"]').click();
  await settle();
  await page.locator('.go-btn').click();
  await page.waitForSelector('.tr.open');
  await jump('B.hspu');
  ok((await txt('.tr-dose')).includes('set 2/'), 'Set đã ghi tay bằng nút +1 được tính: dẫn tiếp từ set 2');
  await page.locator('[data-tr="start"]').click();
  await page.locator('[data-tr="now"]').click();
  await page.locator('.tr-foot [data-tr="stop"]').click();
  await waitPhase('rest');
  await settle();
  const logs = (await readDB(page)).logs.filter((l) => l.activityId === 'hspu' && l.date === '2026-12-30');
  ok(logs.length === 2 && logs.some((l) => l.id === 'w-2026-12-30-B-hspu-hspu-0'), 'Một bản ghi tay, một bản ghi từ dẫn tập');
  await page.locator('[data-tr="close"]').click();
  await settle();
  const n2 = await txt('#sess-B .item-count');
  ok(/^2\/\d+$/.test(n2), `Bộ đếm HSPU ở Hôm nay: ${n2}`);
  // Bỏ tích một bài đã tập: xoá kết quả, hoàn tác được
  await goTo('2026-12-28T20:00:00');
  const kept = await work('2026-12-28', 'A.next.tuck_para');
  await page.locator('[data-check="A.next"]').click();
  await settle();
  ok(!(await work('2026-12-28', 'A.next.tuck_para')) && (await txt('#sess-A .sess-prog')) === '2/3', 'Bỏ tích: xoá kết quả từng set');
  await page.locator('#toast .toast-action').click();
  await settle();
  ok(same(await work('2026-12-28', 'A.next.tuck_para'), kept) && (await page.locator('#sess-A .sess-prog.ok').count()) === 1, 'Hoàn tác: kết quả trở lại');

  log('9. Buổi sau nhắc lần trước; hand hop chờ số đau khuỷu');
  await goTo('2027-01-04T18:41:00');
  await page.locator('.go-btn').click();
  await page.waitForSelector('.tr.open');
  await jump('A.next');
  ok((await txt('.tr .tune')).startsWith('Lần trước: 3 · 3 · 3'), 'Nhắc kết quả lần trước');
  await page.locator('[data-tr="close"]').click();
  await settle();
  await goTo('2026-12-31T18:41:00');
  const items = async () => {
    await page.locator('.go-btn').click();
    await page.waitForSelector('.tr.open');
    await page.locator('.tr-title').click();
    await settle();
    const ids = await top().locator('.row[data-item]').evaluateAll((els) => els.map((e) => e.dataset.item));
    await closeSheet();
    await page.locator('[data-tr="close"]').click();
    await settle();
    return ids;
  };
  ok(!(await items()).includes('BL.hop'), 'Chưa ghi khuỷu sáng nay: dẫn tập không có hand hop');
  await pain(1);
  ok((await items()).includes('BL.hop'), 'Khuỷu 1/10: có hand hop');

  log('10. Ngày nghỉ: chỉ giãn nhẹ, không ghi vào nhật ký; buổi đã lỡ tập bù được');
  await goTo('2027-01-01T10:00:00');
  await page.locator('#train').click();
  await settle();
  ok((await txt('.sheet-wrap.open h2')) === 'Hôm nay nghỉ', 'Bấm Tập ngày nghỉ: bảng gợi ý');
  await top().locator('[data-pick="stretch"]').click();
  await page.waitForSelector('.tr.open');
  ok((await txt('.tr-title span')) === 'Không ghi vào nhật ký', 'Tập thử: không ghi vào nhật ký');
  ok((await runAll()) > 2, 'Giãn cẳng tay chạy hết');
  await page.locator('.tr-foot [data-tr="close"]').click();
  await settle();
  ok(!(await readDB(page)).day['2027-01-01']?.work, 'Không có gì được lưu');
  await page.locator('#view-today [data-day="2026-12-30"]').click();
  await settle();
  ok((await top().locator('[data-act="train"]').count()) === 1, 'Buổi B còn dở: có nút tập bù');
  await closeSheet();

  log('11. Nhật ký: tiến bộ từng động tác');
  await tab('journal');
  ok((await page.locator('#view-journal .prog-row').count()) >= 3, 'Danh sách tiến bộ có các động tác đã tập');
  ok((await txt('#view-journal .prog-row[data-ex="tuck_para"]')).includes('3s'), 'Tuck planche trên para: tốt nhất 3 s');
  await page.locator('#view-journal .prog-row[data-ex="tuck_touch"]').click();
  await settle();
  ok((await top().locator('.chart .ch-line').count()) === 1 && (await top().locator('.hist-line').count()) === 2, 'Bảng chi tiết: biểu đồ 2 buổi và danh sách từng buổi');
  await closeSheet();
  await page.locator('#view-journal .log-row[data-day="2026-12-28"]').click();
  await settle();
  ok((await top().textContent()).includes('Đã tập 3 · 3'), 'Lịch sử: mở lại buổi 28/12 thấy kết quả từng set');
  await closeSheet();

  ok(errors.length === 0, `Không có lỗi JavaScript${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  ok(external.length === 0, `Không có yêu cầu mạng ra ngoài${external.length ? `: ${external.join(', ')}` : ''}`);
  await ctx.close();
});

part('tu-chay', 'Dẫn tập: chờ bấm, tự sang set, tự chạy hết', async ({ ok, log, browser }) => {
  const { ctx, page, errors, h } = await freshInstall(browser);
  const { settle, top, txt, closeSheet, goTo } = h;
  const phase = () => page.getAttribute('.tr', 'data-phase');
  const waitPhase = (p) => page.waitForFunction((x) => document.querySelector('.tr')?.dataset.phase === x, p, { timeout: 8000 });
  const skip = (s) => page.clock.fastForward(Math.round(s * 1000));
  const setAuto = async (v) => {
    await page.locator('[data-tr="menu"]').click();
    await settle();
    await top().locator(`[data-pref="auto"][data-v="${v}"]`).click();
    await settle();
    await closeSheet();
  };
  await page.locator('[data-act="welcome-ok"]').click();
  await page.locator('[data-act="install-x"]').click();
  await goTo('2026-12-21T18:41:00');
  await page.locator('#sess-A [data-short="1"]').click();
  await settle();
  await page.locator('.go-btn').click();
  await page.waitForSelector('.tr.open');

  log('1. "Chờ bấm": hết giờ nghỉ thì đứng chờ');
  await setAuto('off');
  await page.locator('.tr-title').click();
  await settle();
  await top().locator('[data-item="A.next"]').click();
  await waitPhase('ready');
  await page.locator('[data-tr="start"]').click();
  await skip(5.1);
  await waitPhase('work');
  await skip(3.2);
  await waitPhase('rest');
  await skip(125);
  await page.waitForFunction(() => document.querySelector('.tr')?.classList.contains('over'));
  ok((await phase()) === 'rest' && (await txt('.tr-ring small')) === 'Hết giờ nghỉ' && (await txt('.tr-ring [data-t]')).startsWith('+0:0'), 'Hết giờ nghỉ: báo và chờ bấm, đếm giờ quá');

  log('2. "Tự chạy hết": bấm Khoan đã thì chờ, không tự chạy tiếp');
  await setAuto('all');
  await waitPhase('prep');
  await page.locator('[data-tr="back"]').click();
  await waitPhase('ready');
  await skip(60);
  await settle();
  ok((await phase()) === 'ready' && (await page.locator('.tr-wait').count()) === 0, 'Khoan đã: đứng yên cho tới khi bấm');

  log('3. "Tự chạy hết": đặt máy xuống, buổi tự đi tới tổng kết');
  await page.locator('[data-tr="start"]').click();
  let sec = 0;
  for (; sec < 3000 && (await phase()) !== 'done'; sec++) await skip(1);
  ok(sec < 3000, `Tự đi hết buổi sau ${Math.round(sec / 60)} phút, không chạm máy`);
  await settle();
  const d = (await readDB(page)).day['2026-12-21'];
  ok(['A.next', 'A.now'].every((x) => d.checks.includes(x)) && Object.values(d.work).every((w) => w.v.every((x) => x > 0)), `Đủ set, tự tích (${Object.values(d.work).reduce((n, w) => n + w.v.length, 0)} lượt)`);
  ok(errors.length === 0, `Không có lỗi JavaScript${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  await ctx.close();
});

part('pin', 'Không để màn hình sáng mãi', async ({ ok, browser }) => {
  const { ctx, page, errors, h } = await freshInstall(browser);
  const { settle, top, closeSheet, goTo } = h;
  const phase = () => page.getAttribute('.tr', 'data-phase');
  const held = () => page.waitForTimeout(150).then(() => page.evaluate(() => window.held));
  const sound = () => page.evaluate(() => window.acs.map((c) => c.state).join());
  await page.locator('[data-act="welcome-ok"]').click();
  await page.locator('[data-act="install-x"]').click();
  await goTo('2026-12-21T18:41:00');
  await page.evaluate(() => {
      window.held = 0;
      window.acs = [];
      const { AudioContext: AC } = window;
      window.AudioContext = class extends AC { constructor(...a) { super(...a); window.acs.push(this); } };
      const request = async () => { window.held++; let on = true; const l = new EventTarget(); l.release = async () => { if (on) { on = false; window.held--; l.dispatchEvent(new Event('release')); } }; return l; };
      Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
    });
  await page.locator('#sess-A [data-short="1"]').click();
  await settle();
  ok((await held()) === 0, 'Hôm nay: không giữ sáng');
  await page.locator('.go-btn').click();
  await page.waitForSelector('.tr.open');
  ok((await held()) === 1 && (await sound()) === 'running', 'Mở dẫn tập: giữ sáng');
  await page.clock.fastForward(280e3);
  ok((await held()) === 1, 'Đứng chờ gần 5 phút: vẫn sáng');
  await page.clock.fastForward(30e3);
  ok((await held()) === 0, 'Hơn 5 phút không ai chạm: thôi giữ sáng');
  await page.clock.fastForward(4e3);
  await page.waitForTimeout(150);
  ok((await sound()) === 'suspended', 'Bộ phát tiếng cũng nghỉ');
  await page.locator('[data-tr="menu"]').click();
  await settle();
  ok((await held()) === 1 && (await sound()) === 'running', 'Chạm lại: sáng và có tiếng');
  await top().locator('[data-pref="auto"][data-v="all"]').click();
  await settle();
  await closeSheet();
  if ((await phase()) === 'ready') await page.locator('[data-tr="start"]').click();
  let dark = 0;
  let sec = 0;
  for (; sec < 3000 && (await phase()) !== 'done'; sec++) {
    await page.clock.fastForward(1000);
    if (!(await page.evaluate(() => window.held)) && (await phase()) !== 'done') dark++;
  }
  ok(sec > 300 && sec < 3000 && dark === 0, `Tự chạy hết ${Math.round(sec / 60)} phút không chạm: màn hình luôn sáng${dark ? ` (tắt ${dark} giây)` : ''}`);
  await page.clock.fastForward(310e3);
  ok((await held()) === 0, 'Xong buổi mà để quên: thôi giữ sáng');
  ok(errors.length === 0, `Không có lỗi JavaScript${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  await ctx.close();
});

part('thu-vien', 'Thư viện 45 động tác', async ({ ok, log, browser }) => {
  const { ctx, page, errors, h, external } = await freshInstall(browser);
  const { settle, top, txt, tab, closeSheet, shot } = h;
  await tab('moves');
  log('1. Tab Động tác: danh sách, tìm kiếm, nhóm');
  const all = await page.locator('#view-moves .ex-card').count();
  ok(all === 45, `Đủ ${all} động tác`);
  await page.locator('#view-moves .lib-search input').fill('co tay');
  await settle();
  const found = await page.locator('#view-moves .ex-card b').allTextContents();
  ok(found.includes('Lắc cổ tay 4 hướng') && found.length < all, `Tìm không dấu "co tay": ${found.length} kết quả`);
  await page.locator('#view-moves .lib-search input').fill('');
  await settle();
  await page.locator('#view-moves [data-group="planche"]').click();
  await settle();
  ok((await page.locator('#view-moves .ex-card:visible').count()) === 12, 'Nhóm Planche: 12 động tác');
  await shot('m01-library');

  log('2. Bảng chi tiết của từng động tác');
  const bad = await page.evaluate(async () => {
    const { EX } = await import('./js/exercises.js');
    const { openExSheet } = await import('./js/exsheet.js');
    const out = [];
    for (const id of Object.keys(EX)) {
      const s = openExSheet(id);
      await new Promise((r) => setTimeout(r, 20));
      const n = (sel) => s.body.querySelectorAll(sel).length;
      const miss = [
        n('.figv-stage svg') === 1 && s.body.querySelector('.figv-stage svg').getBoundingClientRect().height > 100 ? '' : 'hình',
        n('.figv-stage svg text') || n('.figv-chip') > 1 ? '' : 'nhãn trên hình',
        (s.body.querySelector('.key-box p')?.textContent || '').length > 15 ? '' : 'mấu chốt',
        n('.angle-row') >= 2 ? '' : 'bảng góc',
        n('.ex-steps li') >= 2 ? '' : 'cách làm',
        n('.ex-wrong li') >= 1 ? '' : 'lỗi hay gặp',
        n('.doc a[href^="https://"]') >= 1 ? '' : 'nguồn',
        n('[data-act="practice"]') === 1 ? '' : 'nút tập thử',
      ].filter(Boolean);
      if (miss.length) out.push(`${id}: thiếu ${miss.join(', ')}`);
      s.close();
    }
    return out;
  });
  ok(bad.length === 0, `45 động tác đều có hình, mấu chốt, bảng góc, cách làm, lỗi, nguồn${bad.length ? `: ${bad.join(' | ')}` : ''}`);
  await page.waitForFunction(() => !document.querySelector('.sheet-wrap'));

  log('3. Hình: khung đúng, khung sai, chuyển động; chọn bậc; tập thử');
  await page.locator('#view-moves .ex-card[data-ex="tuck_para"]').click();
  await settle();
  const right = await top().locator('.figv-stage svg').innerHTML();
  await top().locator('.figv-chip.bad').click();
  await settle();
  ok((await top().locator('.figv-stage svg').innerHTML()) !== right && (await top().locator('.figv-stage svg text').allTextContents()).some((x) => /tụt/.test(x)), 'Khung sai: hông tụt, có nhãn riêng');
  await shot('m02-wrong');
  await closeSheet();
  await page.locator('#view-moves [data-group="core"]').click();
  await settle();
  await page.locator('#view-moves .ex-card[data-ex="hollow"]').click();
  await settle();
  await top().locator('[data-stage="1"]').click();
  await settle();
  ok((await top().locator('.stage-row.on').getAttribute('data-stage')) === '1' && (await readDB(page)).set.stages.hollow === 1, 'Hollow: chọn bậc 2, lưu vào cài đặt');
  await top().locator('[data-act="practice"]').click();
  await page.waitForSelector('.tr.open[data-phase="ready"]');
  await page.locator('[data-tr="start"]').click();
  await page.locator('[data-tr="now"]').click();
  ok((await page.getAttribute('.tr', 'data-phase')) === 'work', 'Tập thử hollow: đồng hồ giữ chạy');
  await page.locator('.tr-top [data-tr="close"]').click();
  await settle();
  ok((await readDB(page)).days.every((d) => !d.work), 'Tập thử không ghi vào nhật ký');
  ok((await txt('#view-moves .title')) === 'Động tác', 'Quay lại đúng tab Động tác');

  ok(errors.length === 0, `Không có lỗi JavaScript${errors.length ? `: ${errors.join(' | ')}` : ''}`);
  ok(external.length === 0, `Không có yêu cầu mạng ra ngoài${external.length ? `: ${external.join(', ')}` : ''}`);
  await ctx.close();
});

part('vi-yen', 'Máy còn Ví Yên bản cũ', async ({ ok, log, browser, tmp }) => {
  log(`Máy còn Ví Yên bản cũ (${OLD_VI_YEN})`);
  let old = null;
  try {
    old = path.join(tmp, 'old');
    fs.mkdirSync(old);
    execSync(`git -C "${ROOT}" archive ${OLD_VI_YEN} | tar -x -C "${old}"`, { stdio: ['ignore', 'ignore', 'pipe'] });
    fs.rmSync(path.join(old, 'tap-luyen'), { recursive: true, force: true });
    fs.cpSync(path.join(ROOT, 'tap-luyen'), path.join(old, 'tap-luyen'), { recursive: true });
  } catch (e) {
    old = null;
    log(`  – bỏ qua: không lấy được Ví Yên bản ${OLD_VI_YEN} (${String(e.message).split('\n')[0]})`);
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
});

/** Lấy Sổ Tập bản cũ từ git ra một thư mục riêng; null nếu không có bản đó. */
function checkout(rev, tmp, log) {
  try {
    const up = fs.mkdtempSync(path.join(tmp, 'up-'));
    execSync(`git -C "${ROOT}" archive ${rev} tap-luyen | tar -x -C "${up}"`, { stdio: ['ignore', 'ignore', 'pipe'] });
    return up;
  } catch (e) {
    log(`  – bỏ qua: không lấy được Sổ Tập bản ${rev} (${String(e.message).split('\n')[0]})`);
    return null;
  }
}

/** Phát hành bản hiện tại lên địa chỉ của bản cũ rồi cập nhật như trên máy thật. ready: phần tử có khi bản cũ đã mở. */
async function release(page, up, ready) {
  fs.rmSync(path.join(up, 'tap-luyen'), { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'tap-luyen'), path.join(up, 'tap-luyen'), { recursive: true });
  const offered = () =>
    page
      .waitForFunction(() => document.querySelector('#toast .toast-msg')?.textContent.includes('phiên bản mới'), null, { timeout: 15000 })
      .then(() => true)
      .catch(() => false);
  await page.reload();
  await page.waitForSelector(ready);
  await page.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r && r.update()));
  let shown = await offered();
  if (!shown) {
    await page.reload();
    shown = await offered();
  }
  await Promise.all([page.waitForEvent('load'), page.locator('#toast .toast-action').click()]);
  return shown;
}

// Chạy Sổ Tập bản `rev`, tạo dữ liệu, rồi phát hành bản hiện tại lên cùng địa chỉ và cập nhật như trên iPhone.
// newCounts: [hop tuần này, HSPU tuần này, video tuần này] ở màn Hôm nay của bản mới.
async function upgradeFrom({ ok, log, browser, tmp }, rev, { prepare, oldCounts, newCounts, notice, check }) {
  const up = checkout(rev, tmp, log);
  if (!up) return;
  const upRoot = await serve(up);
  const upBase = `${upRoot}tap-luyen/`;
  const p = await newPhone(browser);
  const ext = [];
  p.ctx.on('request', (r) => {
    if (!r.url().startsWith(upRoot) && !r.url().startsWith(`blob:${upRoot}`)) ext.push(r.url());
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
  ok(await release(p.page, up, '#view-week .act-card'), 'Bản cũ báo "Đã có phiên bản mới"');
  await p.page.waitForSelector('.tab[data-tab="plan"]');
  await p.page.waitForSelector('#view-today .top');
  await P.settle();
  const msg = ((await p.page.locator('#toast .toast-msg').textContent().catch(() => '')) || '').trim();
  ok(msg === notice, `Báo một lần những gì đã đổi (${msg})`);
  const after = await P.newCounts();
  ok(same(after, newCounts), `Bản mới: dữ liệu sau khi chuyển (${after.join(' · ')})`);
  ok((await p.page.locator('#view-today .eyebrow').textContent()).trim() === 'Tuần 0 · 7/12 – 13/12', 'Lịch 12 tuần bắt đầu Thứ hai tuần sau (14/12)');
  const db = await readDB(p.page);
  ok(db.videos.length === 0 && db.set.dataVersion === 4, 'CSDL: dạng dữ liệu 4, không còn danh sách video cũ');
  ok(Array.isArray(db.days) && db.set.program?.start === '2026-12-14', 'Có kho "days" và lịch tập (tuần 1 từ 14/12)');
  ok(db.act.video.weeklyTarget === 30 && db.act.video.kind === 'count', 'Video nghe: đếm số lượng, 30/tuần');
  ok(!db.act.neg, 'Không còn bài HSPU hạ chậm (chưa ghi lần nào nên xoá hẳn)');
  ok(db.act.hop.weeklyTarget === 0 && db.act.hop.perSet === 3 && db.act.hspu.weeklyTarget === 0 && db.act.hspu.perSet === 1, 'Hop và HSPU theo lịch tập (không còn 500 / 75 mỗi tuần)');
  await check(db);
  await p.page.reload();
  await p.page.waitForSelector('#view-today .top');
  await P.settle();
  const again = (await p.page.locator('#toast .toast-msg').count()) ? await p.page.locator('#toast .toast-msg').textContent() : '';
  ok(!again.includes('Sổ Tập 3.0'), 'Mở lại: không báo lại');
  ok(same(await P.newCounts(), newCounts), 'Mở lại: không chuyển dữ liệu lần nữa');
  const pageErrors = p.errors.filter((e) => !/Failed to load resource/.test(e));
  ok(pageErrors.length === 0, `Không có lỗi JavaScript${pageErrors.length ? `: ${pageErrors.join(' | ')}` : ''}`);
  ok(ext.length === 0, `Không có yêu cầu mạng ra ngoài${ext.length ? `: ${ext.join(', ')}` : ''}`);
  await p.ctx.close();
}

part('tu-1.0', `Cập nhật từ Sổ Tập 1.0 (${OLD_SO_TAP}) trên cùng địa chỉ`, (t) =>
  upgradeFrom(t, OLD_SO_TAP, {
    // Bản 1.0: 1 video xong đủ 4 bước, 1 video mới xong 2 bước, 1 hiệp hop
    async prepare(P) {
      t.ok((await P.page.locator('.tab[data-tab="videos"]').count()) === 1, 'Đang chạy bản 1.0 (có tab Luyện nghe)');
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
    notice: 'Đã lên Sổ Tập 3.0: lịch tập 12 tuần, hop và HSPU theo từng buổi · video nghe chỉ đếm số lượng · video nghe 30/tuần · bỏ HSPU hạ chậm',
    async check(db) {
      const vlog = db.logs.find((l) => l.activityId === 'video');
      t.ok(db.logs.length === 2 && vlog && vlog.date === '2026-12-10' && vlog.reps === 1 && vlog.note === 'TED-Ed: memory', 'Video xong đủ 4 bước thành "1 video" vào ngày xong, tên giữ trong ghi chú; video dở bỏ qua');
      t.ok(same(db.act.hspu.days, []), 'HSPU không còn ngày cố định (theo buổi B)');
    },
  }));

part('tu-1.1', `Cập nhật từ Sổ Tập 1.1 (${PREV_SO_TAP}) trên cùng địa chỉ`, (t) =>
  upgradeFrom(t, PREV_SO_TAP, {
    // Bản 1.1: 1 hiệp hop, 1 video
    async prepare(P) {
      t.ok((await P.page.locator('#view-week .act-card[data-open="neg"]').count()) === 1, 'Đang chạy bản 1.1 (còn bài hạ chậm)');
      await P.page.locator('.today-item [data-quick="video"]').click();
      await P.settle();
      await P.page.locator('#fab').click();
      await P.settle();
      await P.top().locator('[data-quick="hop"]').click();
      await P.settle();
    },
    oldCounts: ['3/250 cái', '0/25 cái', '0/3 cái', '1/2 video'],
    newCounts: ['3/30 cái', '0/0 cái', '1/12 video'],
    notice: 'Đã lên Sổ Tập 3.0: lịch tập 12 tuần, hop và HSPU theo từng buổi · video nghe 30/tuần · bỏ HSPU hạ chậm',
    async check(db) {
      t.ok(db.logs.length === 2, 'Bản ghi cũ còn đủ');
    },
  }));

part('tu-1.2', `Cập nhật từ Sổ Tập 1.2 (${LAST_SO_TAP}) trên cùng địa chỉ`, (t) =>
  upgradeFrom(t, LAST_SO_TAP, {
    // Bản 1.2 (đang dùng): 1 hiệp hop, 1 video
    async prepare(P) {
      t.ok((await P.page.locator('#view-week .act-card').count()) === 3 && (await P.page.locator('.tab[data-tab="tips"]').count()) === 1, 'Đang chạy bản 1.2');
      await P.page.locator('.today-item [data-quick="video"]').click();
      await P.settle();
      await P.page.locator('#fab').click();
      await P.settle();
      await P.top().locator('[data-quick="hop"]').click();
      await P.settle();
    },
    oldCounts: ['3/250 cái', '0/25 cái', '1/12 video'],
    newCounts: ['3/30 cái', '0/0 cái', '1/12 video'],
    notice: 'Đã lên Sổ Tập 3.0: lịch tập 12 tuần, hop và HSPU theo từng buổi',
    async check(db) {
      t.ok(db.logs.length === 2 && db.logs.some((l) => l.activityId === 'hop' && l.reps === 3), 'Bản ghi cũ còn đủ (hop 3 cái, 1 video)');
    },
  }));

part('tu-2.0', `Cập nhật từ Sổ Tập 2.0 (${V2_SO_TAP}) trên cùng địa chỉ`, async ({ ok, log, browser, tmp }) => {
  const up = checkout(V2_SO_TAP, tmp, log);
  if (!up) return;
  const root = await serve(up);
  const { ctx, page, errors } = await newPhone(browser);
  const h = hands(page);
  const { settle, txt, goTo, pain, tab } = h;
  await page.clock.install({ time: at('2026-12-18T10:00:00') });
  await page.goto(`${root}tap-luyen/`);
  await page.waitForSelector('#view-today .top');
  await settle();
  ok((await page.locator('.tab[data-tab="settings"]').count()) === 1 && (await txt('.card.welcome')).includes('Sổ Tập 2.0'), 'Đang chạy bản 2.0');
  log('1. Dùng bản 2.0 tới Thứ tư tuần 1');
  await goTo('2026-12-21T18:41:00');
  await pain(1);
  for (const id of ['A.warm', 'A.next', 'A.now']) {
    await page.locator(`#sess-A [data-check="${id}"]`).click();
    await settle();
  }
  await page.locator('#sess-A [data-rpe="A:7"]').click();
  await settle();
  await goTo('2026-12-23T18:41:00');
  await page.locator('#sess-B [data-check="B.warm"]').click();
  await settle();
  await page.locator('#sess-B [data-add="hspu"]').click();
  await settle();
  await page.locator('.tab[data-tab="settings"]').click();
  await settle();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act="backup"]').click()]);
  const file = path.join(tmp, 'v2.json');
  await dl.saveAs(file);
  ok(JSON.parse(fs.readFileSync(file, 'utf8')).version === 3, 'Bản sao lưu của 2.0 là dạng 3');
  await page.locator('.tab[data-tab="today"]').click();
  await settle();
  const before = await readDB(page);
  await page.evaluate(() => navigator.serviceWorker.ready);

  log('2. Lên 3.0: dữ liệu và ngày bắt đầu giữ nguyên');
  ok(await release(page, up, '#view-today .top'), 'Bản cũ báo "Đã có phiên bản mới"');
  await page.waitForSelector('.tab[data-tab="moves"]');
  await page.waitForSelector('#view-today .top');
  await settle();
  const after = await readDB(page);
  ok(same(after.set.program, before.set.program) && after.set.program.start === '2026-12-21', 'Lịch 12 tuần giữ nguyên, bắt đầu 21/12/2026');
  ok(same(after.logs, before.logs) && same(after.activities, before.activities), 'Bản ghi và bài tập giữ nguyên');
  const slim = (d) => ({ id: d.id, checks: d.checks, pain: d.pain, rpe: d.rpe, sleepShort: d.sleepShort });
  ok(same(after.days.map(slim), before.days.map(slim)) && after.days.length === 2, 'Bài đã tích, đau khuỷu, gắng sức giữ nguyên');
  ok((await txt('.card.welcome')).includes('Sổ Tập 3.0') && (await txt('.card.welcome')).includes('Dữ liệu cũ còn nguyên'), 'Thẻ chào 3.0');
  ok((await txt('#view-today .eyebrow')) === 'Khối 1 · tuần 1/4 · 21/12 – 27/12' && (await txt('#sess-B .sess-prog')) === '1/8', 'Hôm nay: buổi B 1/8');
  await page.locator('.go-btn').click();
  await page.waitForSelector('.tr.open');
  ok((await txt('.tr-title span')).startsWith('Bài 2/8') && (await txt('.tr-name')) === 'Planche lean chân sàn', 'Dẫn tập bỏ qua khởi động đã tích, vào bài 2');
  await page.locator('[data-tr="close"]').click();
  await settle();

  log('3. Khôi phục bản sao lưu của 2.0 trên 3.0');
  await tab('settings');
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-act="restore"]').click()]);
  await fc.setFiles(file);
  await page.waitForSelector('.alert');
  await h.confirmAlert();
  ok((await h.toastText()).startsWith('Đã khôi phục'), 'Khôi phục xong');
  const back = await readDB(page);
  ok(same(back.days.map(slim), before.days.map(slim)) && back.logs.length === before.logs.length && back.set.program.start === '2026-12-21', 'Đủ dữ liệu của 2.0');
  ok(back.set.trainer?.rest === 120 || back.set.trainer === undefined, 'Cài đặt dẫn tập ở mức mặc định');
  const pageErrors = errors.filter((e) => !/Failed to load resource/.test(e));
  ok(pageErrors.length === 0, `Không có lỗi JavaScript${pageErrors.length ? `: ${pageErrors.join(' | ')}` : ''}`);
  await ctx.close();
});

// ---------- Chạy ----------

(async () => {
  const want = process.argv.slice(2);
  const unknown = want.filter((x) => !parts.some((p) => p.id === x));
  if (unknown.length) throw new Error(`Không có phần: ${unknown.join(', ')}. Các phần: ${parts.map((p) => p.id).join(', ')}`);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'so-tap-e2e-'));
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch();
  const todo = parts.filter((p) => !want.length || want.includes(p.id));
  let failures = 0;
  const runPart = async (p) => {
    const lines = [];
    let bad = 0;
    const ok = (cond, msg) => {
      if (!cond) bad++;
      lines.push(`  ${cond ? '✓' : '✗'} ${msg}`);
    };
    const t0 = Date.now();
    try {
      await p.run({ ok, log: (s) => lines.push(s), browser, tmp });
    } catch (e) {
      ok(false, `Dừng giữa chừng: ${e.stack}`);
    }
    failures += bad;
    console.log(`\n=== ${p.title} (${p.id}, ${Math.round((Date.now() - t0) / 1000)} giây${bad ? `, ${bad} lỗi` : ''})\n${lines.join('\n')}`);
  };
  const queue = [...todo];
  await Promise.all(
    Array.from({ length: Math.min(JOBS, queue.length) }, async () => {
      while (queue.length) await runPart(queue.shift());
    }),
  );
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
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
