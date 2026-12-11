// Kiểm thử đầu-cuối trên Chromium giả lập iPhone (390×844).
// Chạy: python3 -m http.server 8765 (trong thư mục dự án), rồi: node tests/e2e.cjs
// Biến môi trường: BASE_URL (mặc định http://127.0.0.1:8765/), SHOTS (thư mục lưu ảnh chụp, tuỳ chọn)

const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const os = require('os');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:8765/';
const SHOTS = process.env.SHOTS || '';
const W = Number(process.env.W || 390);
const H = Number(process.env.H || 844);
let failures = 0;
const ok = (cond, msg) => {
  if (cond) console.log('  ✓', msg);
  else {
    failures++;
    console.log('  ✗', msg);
  }
};
const yen = (n) => '¥' + Math.round(n).toLocaleString('ja-JP');

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: W, height: H }, deviceScaleFactor: Number(process.env.DSF || 1), isMobile: true, hasTouch: true,
    locale: 'vi-VN', timezoneId: 'Asia/Tokyo', acceptDownloads: true, serviceWorkers: 'allow',
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  });
  const page = await ctx.newPage();
  await page.clock.setFixedTime(new Date('2026-12-09T10:00:00+09:00'));
  const errors = [];
  const external = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  ctx.on('request', (r) => {
    if (!r.url().startsWith(BASE)) external.push(r.url());
  });
  const shot = async (name) => SHOTS && page.screenshot({ path: path.join(SHOTS, name + '.png') });
  const top = () => page.locator('.sheet-wrap.open').last();
  const settle = () => page.waitForTimeout(450);
  const typeAmount = async (expr) => {
    for (const ch of expr) await top().locator(`.key[data-key="${ch}"]`).click();
  };
  const heroValue = async () => Number(await page.locator('#view-overview [data-hero]').getAttribute('data-value'));
  const text = async (sel) => (await page.locator(sel).first().innerText()).replace(/\s+/g, ' ');

  console.log('1. Mở ứng dụng');
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await settle();
  ok(await page.locator('.hero-empty').isVisible(), 'Hiện thẻ hướng dẫn đặt kế hoạch');
  ok(await page.locator('.install').isVisible(), 'Safari iPhone: hiện hướng dẫn thêm vào màn hình chính');
  await page.locator('[data-act="dismiss-install"]').click();
  await settle();
  ok((await page.locator('.install').count()) === 0, 'Ẩn được hướng dẫn cài đặt');
  await shot('01-overview-empty');

  console.log('2. Đặt kế hoạch: thu nhập 250.000, tiết kiệm 50.000');
  await page.locator('.hero').click();
  await settle();
  await top().locator('[data-act="income"]').click();
  await settle();
  await typeAmount('250000');
  await top().locator('[data-done]').click();
  await settle();
  await top().locator('[data-act="savings"]').click();
  await settle();
  await typeAmount('50000');
  await top().locator('[data-done]').click();
  await settle();
  ok((await text('.sheet-wrap.open .plan-big')) === yen(200000), 'Ngân sách = ¥200,000');
  await shot('02-plan');
  await top().locator('.sheet-close').click();
  await settle();
  ok((await heroValue()) === Math.floor(200000 / 23), `Hạn mức hôm nay = ${yen(200000 / 23)} (23 ngày còn lại)`);

  console.log('3. Thêm khoản định kỳ tiền nhà ¥70,000 ngày 27');
  await page.locator('#fab').click();
  await settle();
  await typeAmount('70000');
  await top().locator('[data-cat="c-rent"]').click();
  await top().locator('.date-input').fill('2026-12-27');
  await top().locator('[data-act="repeat"]').click();
  await settle();
  await top().locator('.pick-row[data-value="monthly"]').click();
  await settle();
  await top().locator('[data-act="save"]').click();
  await settle();
  const allow1 = Math.floor(130000 / 23);
  ok((await heroValue()) === allow1, `Trừ trước tiền nhà sắp tới → hạn mức ${yen(allow1)}`);

  console.log('4. Thêm chi tiêu bằng phép tính 1200+350×2');
  await page.locator('#fab').click();
  await settle();
  await typeAmount('1200+350*2');
  ok((await text('.sheet-wrap.open .amount-value')) === '¥1,900', 'Hiển thị kết quả ¥1,900');
  ok((await text('.sheet-wrap.open .amount-expr')).includes('1,200 + 350 × 2'), 'Hiển thị biểu thức');
  await shot('03-add-expression');
  await top().locator('[data-act="save"]').click();
  await settle();
  ok(await page.locator('.toast.show').isVisible(), 'Có thông báo đã lưu + Hoàn tác');
  const left1 = allow1 - 1900;
  ok((await heroValue()) === left1, `Hôm nay còn được tiêu ${yen(left1)}`);
  const after1 = Math.floor((130000 - 1900) / 22);
  ok((await text('.hero-foot')).includes(yen(after1)), `Từ mai mỗi ngày ${yen(after1)}`);

  console.log('5. Chuyển tiền Ngân hàng → Suica ¥5,000 (không tính vào chi)');
  await page.locator('#fab').click();
  await settle();
  await top().locator('[data-txtype="transfer"]').click();
  await top().locator('[data-act="from"]').click();
  await settle();
  await top().locator('.pick-row[data-value="a-bank"]').click();
  await settle();
  await top().locator('[data-act="to"]').click();
  await settle();
  await top().locator('.pick-row[data-value="a-ic"]').click();
  await settle();
  await typeAmount('5000');
  await shot('04-transfer');
  await top().locator('[data-act="save"]').click();
  await settle();
  ok((await heroValue()) === left1, 'Hạn mức không đổi sau khi chuyển tiền');

  console.log('6. Ghi thu nhập lương ¥250,000');
  await page.locator('#fab').click();
  await settle();
  await top().locator('[data-txtype="income"]').click();
  await typeAmount('250000');
  await top().locator('[data-act="save"]').click();
  await settle();
  const month = await text('#view-overview .card .kv-grid');
  ok(month.includes('¥250,000'), 'Thu nhập tháng ¥250,000');
  ok(month.includes(yen(250000 - 1900)), 'Tiết kiệm được = thu − chi (không tính chuyển khoản)');
  const wallet = await text('#view-overview .wallet-scroll');
  ok(wallet.includes(yen(250000 - 5000)) && wallet.includes('¥5,000') && wallet.includes('−¥1,900'), 'Số dư tài khoản đúng (ngân hàng, Suica, tiền mặt)');
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('05-overview');
  await page.evaluate(() => window.scrollTo(0, 700));
  await shot('06-overview-bottom');
  await page.evaluate(() => window.scrollTo(0, 0));

  console.log('6b. Số dư tài khoản, mục tiêu, danh mục mới');
  await page.locator('[data-act="accounts"]').first().click();
  await settle();
  await top().locator('.row[data-id="a-cash"]').click();
  await settle();
  await top().locator('[data-act="balance"]').click();
  await settle();
  await typeAmount('30000');
  await top().locator('[data-done]').click();
  await settle();
  await top().locator('[data-act="save"]').click();
  await settle();
  await top().locator('.sheet-close').click();
  await settle();
  ok((await text('#view-overview .wallet-scroll')).includes('¥30,000'), 'Chỉnh số dư tiền mặt hiện tại = ¥30,000');
  ok((await heroValue()) === left1, 'Chỉnh số dư không ảnh hưởng hạn mức chi tiêu');
  await page.locator('[data-act="addgoal"]').click();
  await settle();
  await top().locator('[name="name"]').fill('Vé về Việt Nam');
  await top().locator('[data-act="target"]').click();
  await settle();
  await typeAmount('120000');
  await top().locator('[data-done]').click();
  await settle();
  await top().locator('[name="deadline"]').fill('2027-06-09');
  await top().locator('[data-act="addmoney"]').click();
  await settle();
  await typeAmount('30000');
  await top().locator('[data-done]').click();
  await settle();
  ok((await text('.sheet-wrap.open [data-bind="calc"]')).includes('¥15,000'), 'Mục tiêu: còn thiếu ¥90,000 → ¥15,000/tháng trong 6 tháng');
  await top().locator('[data-act="save"]').click();
  await settle();
  ok((await text('#view-overview .goal-grid')).includes('¥30,000'), 'Mục tiêu hiện ở Tổng quan');
  await page.locator('#fab').click();
  await settle();
  await top().locator('[data-act="newcat"]').click();
  await settle();
  await top().locator('[name="name"]').fill('Gửi về nhà');
  await top().locator('[data-act="save"]').click();
  await settle();
  ok((await top().locator('.cat-chip.on').innerText()).includes('Gửi về nhà'), 'Tạo danh mục mới ngay khi nhập và tự chọn');
  await top().locator('.sheet-close').click();
  await settle();

  console.log('7. Danh sách, tìm kiếm, lọc');
  await page.locator('.tab[data-tab="transactions"]').click();
  await settle();
  ok((await page.locator('#view-transactions .tx-row').count()) === 3, 'Có 3 giao dịch');
  await page.locator('.tx-search').fill('an uong');
  await page.waitForTimeout(300);
  ok((await page.locator('#view-transactions .tx-row').count()) === 1, 'Tìm "an uong" (không dấu) → 1 kết quả');
  await page.locator('.tx-search').fill('');
  await page.waitForTimeout(300);
  await page.locator('[data-ftype="transfer"]').click();
  ok((await page.locator('#view-transactions .tx-row').count()) === 1, 'Lọc Chuyển tiền → 1');
  await page.locator('[data-ftype="all"]').click();
  await shot('07-transactions');

  console.log('8. Sửa giao dịch: 1.900 → 2.000');
  await page.locator('#view-transactions .tx-row', { hasText: 'Ăn uống' }).click();
  await settle();
  for (let i = 0; i < 6; i++) await top().locator('.key[data-key="back"]').click();
  await typeAmount('2000');
  await top().locator('[data-act="save"]').click();
  await settle();
  await page.locator('.tab[data-tab="overview"]').click();
  await settle();
  ok((await heroValue()) === allow1 - 2000, `Hạn mức cập nhật: ${yen(allow1 - 2000)}`);

  console.log('9. Xoá có xác nhận + hoàn tác');
  await page.locator('.tab[data-tab="transactions"]').click();
  await settle();
  await page.locator('#view-transactions .tx-row', { hasText: 'Chuyển tiền' }).click();
  await settle();
  await top().locator('[data-act="delete"]').click();
  await page.waitForTimeout(250);
  ok(await page.locator('.alert-wrap').isVisible(), 'Hiện hộp thoại xác nhận xoá');
  await page.locator('.alert-btn[data-v="1"]').click();
  await settle();
  ok((await page.locator('#view-transactions .tx-row').count()) === 2, 'Đã xoá → còn 2');
  await page.locator('.toast-action').click();
  await settle();
  ok((await page.locator('#view-transactions .tx-row').count()) === 3, 'Hoàn tác → lại 3');

  console.log('10. Ngân sách danh mục và cảnh báo');
  await page.locator('.tab[data-tab="settings"]').click();
  await settle();
  await page.locator('[data-act="categories"]').click();
  await settle();
  await top().locator('.row[data-id="c-food"]').click();
  await settle();
  await top().locator('[data-act="budget"]').click();
  await settle();
  await typeAmount('2400');
  await top().locator('[data-done]').click();
  await settle();
  await top().locator('[data-act="save"]').click();
  await settle();
  await top().locator('.sheet-close').click();
  await settle();
  await page.locator('#fab').click();
  await settle();
  await typeAmount('300');
  await top().locator('[data-cat="c-food"]').click();
  await top().locator('[data-act="save"]').click();
  await page.waitForTimeout(300);
  ok((await text('.toast')).includes('Ăn uống') && (await page.locator('.toast.warn').count()) === 1, 'Cảnh báo khi Ăn uống dùng ≥80% ngân sách');
  await page.locator('.tab[data-tab="overview"]').click();
  await settle();
  ok(await page.locator('#view-overview .alerts').isVisible(), 'Thẻ cảnh báo ngân sách hiện ở Tổng quan');

  console.log('11. Thống kê');
  await page.locator('.tab[data-tab="stats"]').click();
  await settle();
  const tiles = await text('#view-stats .tiles');
  ok(tiles.includes(yen(2300)) && tiles.includes('¥250,000'), 'Ô thống kê thu/chi đúng');
  ok(tiles.includes('99%'), 'Tỷ lệ tiết kiệm 99%');
  await shot('08-stats');
  await page.evaluate(() => window.scrollTo(0, 900));
  await shot('09-stats-bottom');

  console.log('12. Giải thích cách tính');
  await page.locator('.tab[data-tab="overview"]').click();
  await settle();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.locator('.hero').click();
  await settle();
  ok((await text('.sheet-wrap.open .calc')).includes(yen(200000)), 'Bảng giải thích hiển thị ngân sách');
  await shot('10-explain');
  await top().locator('.sheet-close').click();
  await settle();

  console.log('13. Sao lưu JSON, xuất CSV');
  await page.locator('.tab[data-tab="settings"]').click();
  await settle();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'viyen-'));
  const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act="backup"]').click()]);
  const backupPath = path.join(tmp, dl.suggestedFilename());
  await dl.saveAs(backupPath);
  const backup = JSON.parse(fs.readFileSync(backupPath, 'utf8'));
  ok(backup.app === 'vi-yen' && backup.data.transactions.length === 4, 'File sao lưu có 4 giao dịch');
  const [dl2] = await Promise.all([page.waitForEvent('download'), page.locator('[data-act="csv"]').click()]);
  const csvPath = path.join(tmp, dl2.suggestedFilename());
  await dl2.saveAs(csvPath);
  const csv = fs.readFileSync(csvPath, 'utf8');
  ok(csv.startsWith('﻿Ngày,Loại,Số tiền (JPY)') && csv.split('\r\n').length === 5, 'CSV có tiêu đề + 4 dòng');

  console.log('14. Xoá toàn bộ (xác nhận 2 lần) rồi khôi phục');
  await page.locator('[data-act="wipe"]').click();
  await page.waitForTimeout(250);
  await page.locator('.alert-btn[data-v="1"]').click();
  await page.waitForTimeout(300);
  ok(await page.locator('.alert-btn[data-v="1"]').isDisabled(), 'Nút xoá bị khoá đến khi gõ XOA');
  await page.locator('.alert-input').fill('XOA');
  await page.locator('.alert-btn[data-v="1"]').click();
  await settle();
  await page.locator('.tab[data-tab="overview"]').click();
  await settle();
  ok(await page.locator('.hero-empty').isVisible(), 'Dữ liệu đã bị xoá');
  await page.locator('.tab[data-tab="settings"]').click();
  await settle();
  // File hỏng phải bị từ chối
  const badPath = path.join(tmp, 'bad.json');
  fs.writeFileSync(badPath, JSON.stringify({ ...backup, data: { ...backup.data, transactions: [{ ...backup.data.transactions[0], amount: -1 }] } }));
  let [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-act="restore"]').click()]);
  await fc.setFiles(badPath);
  await page.waitForTimeout(400);
  ok((await text('.alert-wrap')).includes('không hợp lệ'), 'File bị sửa/hỏng bị từ chối');
  await page.locator('.alert-btn[data-v="1"]').click();
  await page.waitForTimeout(250);
  [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-act="restore"]').click()]);
  await fc.setFiles(backupPath);
  await page.waitForTimeout(400);
  ok((await text('.alert-wrap')).includes('4 giao dịch'), 'Xem trước nội dung trước khi khôi phục');
  await page.locator('.alert-btn[data-v="1"]').click();
  await settle();
  await page.locator('.tab[data-tab="overview"]').click();
  await settle();
  ok((await heroValue()) === allow1 - 2300, 'Khôi phục xong, số liệu trở lại như cũ');
  ok((await page.locator('.install').count()) === 0, 'Gợi ý cài đặt đã ẩn vẫn ẩn sau khi khôi phục');

  console.log('14b. Nhập thêm từ file (gộp, không xoá)');
  const todayKey = await page.evaluate(() => new Date().toLocaleDateString('sv'));
  const base = backup.data.transactions.find((t) => t.type === 'expense');
  const mergePath = path.join(tmp, 'merge.json');
  fs.writeFileSync(mergePath, JSON.stringify({
    app: 'vi-yen', version: 1,
    data: {
      transactions: [
        { ...base, amount: base.amount + 100 },
        { ...base, id: 'merge-new-1', amount: 400, note: 'Lawson' },
      ],
      recurring: [{ id: 'r-salary', type: 'income', amount: 200000, accountId: base.accountId, categoryId: 'i-salary', note: 'Lương', freq: 'monthly', startDate: todayKey, endDate: null, active: true, lastPosted: null }],
    },
  }));
  await page.locator('.tab[data-tab="settings"]').click();
  await settle();
  // Lỡ chọn file nhập thêm ở mục Khôi phục → app chuyển sang gộp, không báo lỗi, không xoá gì
  [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-act="restore"]').click()]);
  await fc.setFiles(mergePath);
  await page.waitForTimeout(400);
  const viaRestore = await text('.alert-wrap');
  ok(viaRestore.includes('Nhập thêm từ file?') && viaRestore.includes('không phải bản sao lưu đầy đủ') && viaRestore.includes('1 mới, 1 cập nhật'), 'Chọn file nhập thêm ở mục Khôi phục → chuyển sang nhập thêm');
  await page.locator('.alert-btn[data-v="0"]').click();
  await page.waitForTimeout(300);
  [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-act="merge"]').click()]);
  await fc.setFiles(mergePath);
  await page.waitForTimeout(400);
  const mergeMsg = await text('.alert-wrap');
  ok(mergeMsg.includes('giao dịch: 1 mới, 1 cập nhật') && mergeMsg.includes('Lương ¥200,000 hằng tháng'), 'Xem trước: số mục mới/cập nhật và khoản lương');
  await page.locator('.alert-btn[data-v="1"]').click();
  await settle();
  ok((await text('.toast')).includes('Đã nhập 3 mục'), 'Báo đã nhập');
  const nTx = await page.evaluate(() => new Promise((res) => {
    const rq = indexedDB.open('vi-yen');
    rq.onsuccess = () => { const c = rq.result.transaction('transactions').objectStore('transactions').count(); c.onsuccess = () => res(c.result); };
  }));
  ok(nTx === backup.data.transactions.length + 2, `Giữ dữ liệu cũ, thêm giao dịch mới và khoản lương tự ghi (${nTx})`);
  // Nhập lại cùng file: không thêm gì trùng (lương không bị ghi bù lần nữa)
  [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-act="merge"]').click()]);
  await fc.setFiles(mergePath);
  await page.waitForTimeout(400);
  ok((await text('.alert-wrap')).includes('khoản định kỳ: 1 cập nhật'), 'Nhập lại: khoản lương chỉ là cập nhật');
  await page.locator('.alert-btn[data-v="1"]').click();
  await settle();
  const nTx2 = await page.evaluate(() => new Promise((res) => {
    const rq = indexedDB.open('vi-yen');
    rq.onsuccess = () => { const c = rq.result.transaction('transactions').objectStore('transactions').count(); c.onsuccess = () => res(c.result); };
  }));
  ok(nTx2 === nTx, `Nhập lại cùng file không tạo giao dịch trùng (${nTx2})`);
  await page.locator('.tab[data-tab="overview"]').click();
  await settle();
  const heroAfterMerge = await heroValue();
  ok(heroAfterMerge !== allow1 - 2300, `Tổng quan cập nhật sau khi nhập (${yen(heroAfterMerge)})`);
  // Khôi phục lại bản sao lưu để các bước sau dùng đúng số liệu ban đầu
  await page.locator('.tab[data-tab="settings"]').click();
  await settle();
  [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-act="restore"]').click()]);
  await fc.setFiles(backupPath);
  await page.waitForTimeout(400);
  await page.locator('.alert-btn[data-v="1"]').click();
  await settle();
  await page.locator('.tab[data-tab="overview"]').click();
  await settle();
  ok((await heroValue()) === allow1 - 2300, 'Khôi phục lại → về số liệu ban đầu');

  console.log('14c. Thẻ tín dụng: lịch trả thẻ, trả góp, sao kê, tự ghi khoản trả');
  await page.locator('[data-act="accounts"]').first().click();
  await settle();
  await top().locator('.row[data-id="a-card"]').click();
  await settle();
  ok(await top().locator('[data-bind="billing"]').isVisible(), 'Thẻ tín dụng có mục Thanh toán thẻ');
  ok((await top().locator('[data-bind="payfrom"]').innerText()) === 'Ngân hàng' && (await top().locator('[data-bind="payday"]').innerText()).includes('27'), 'Mặc định: trừ ngày 27 từ Ngân hàng');
  await top().locator('[data-act="save"]').click();
  await settle();
  await top().locator('.sheet-close').click();
  await settle();
  const addCard = async (expr, date, inst = 0) => {
    await page.locator('#fab').click();
    await settle();
    await typeAmount(expr);
    await top().locator('[data-act="account"]').click();
    await settle();
    await top().locator('.pick-row[data-value="a-card"]').click();
    await settle();
    if (date) await top().locator('.date-input').fill(date);
    if (inst) {
      await top().locator('[data-act="inst"]').click();
      await settle();
      const sub = await top().locator(`.pick-row[data-value="${inst}"]`).innerText();
      await top().locator(`.pick-row[data-value="${inst}"]`).click();
      await settle();
      await top().locator('[data-act="save"]').click();
      await settle();
      return sub.replace(/\s+/g, ' ');
    }
    await top().locator('[data-act="save"]').click();
    await settle();
    return '';
  };
  await addCard('1500', '2026-11-20');
  const instSub = await addCard('100800', '2026-11-01', 2);
  ok(instSub.includes('2 × ¥50,400') && instSub.includes('28/12/2026'), `Trả góp 2 kỳ: ${instSub}`);
  ok((await text('.toast')).includes('trả góp 2 kỳ'), 'Báo đã lưu trả góp');
  await addCard('3000', '');
  const cardRow = await text('#view-overview .card-pay');
  ok(cardRow.includes('¥51,900') && cardRow.includes('Trừ T2 28/12') && cardRow.includes('chưa chốt'), `Tổng quan: thẻ trừ ¥51,900 thứ Hai 28/12 (${cardRow})`);
  const wcard = (await text('.wcard[data-acc="a-card"]')).toLowerCase();
  ok(wcard.includes('trừ 28/12') && wcard.includes('¥51,900'), `Thẻ ở ví hiện ngày trừ và số tiền kỳ tới (${wcard})`);
  await page.evaluate(() => window.scrollTo(0, document.querySelector('.card-pay').getBoundingClientRect().top + window.scrollY - 120));
  await shot('15b-overview-card');
  await page.locator('.wcard[data-acc="a-card"]').click();
  await settle();
  ok((await text('.sheet-stmt .stmt-tab.on')).includes('Kỳ 12/2026'), 'Sao kê mở đúng kỳ sắp trừ tiền');
  ok((await text('.sheet-stmt .stmt-amount')) === '¥51,900', 'Kỳ 12/2026 = ¥1,500 + kỳ góp 1 ¥50,400');
  ok((await text('.sheet-stmt .stmt-lines')).includes('Thứ hai, 28/12/2026'), 'Ngày trừ tiền: 27/12 là Chủ nhật → thứ Hai 28/12');
  ok((await text('.sheet-stmt .stmt-badge')) === 'Chưa chốt số tiền', 'Trạng thái: chưa chốt (trước ngày 12)');
  ok((await page.locator('.sheet-stmt .stmt-row').count()) === 2, 'Kỳ 12/2026 có 2 dòng');
  ok((await text('.sheet-stmt .stmt-proj b')) === yen(245000 - 51900), `Ngân hàng sau khi trừ ${yen(245000 - 51900)}`);
  await shot('16-statement');
  await top().locator('.stmt-tab[data-month="2027-01"]').click();
  await settle();
  ok((await text('.sheet-stmt .stmt-amount')) === '¥53,400' && (await text('.sheet-stmt .stmt-badge')) === 'Tháng đang dùng', 'Kỳ 1/2027 = ¥3,000 + kỳ góp 2 ¥50,400 (đang dùng)');
  await top().locator('.stmt-row', { hasText: 'Trả góp 2/2' }).click();
  await settle();
  ok((await text('.sheet-wrap.open .tx-meta')).includes('Trả góp 2/2 · tổng ¥100,800'), 'Sửa kỳ góp: hiện "Trả góp 2/2"');
  await top().locator('[data-act="delete"]').click();
  await page.waitForTimeout(250);
  ok((await text('.alert-wrap')).includes('Xoá cả 2 kỳ'), 'Xoá món trả góp: hỏi xoá cả 2 kỳ hay một kỳ');
  await page.locator('.alert-btn[data-v="0"]').click();
  await page.waitForTimeout(250);
  await top().locator('.sheet-close').click();
  await settle();
  await top().locator('.sheet-close').click();
  await settle();
  // Đến ngày trừ tiền: tự ghi khoản trả thẻ, chỉ một lần
  await page.clock.setFixedTime(new Date('2026-12-28T09:00:00+09:00'));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await settle();
  ok((await text('.toast')).includes('Đã ghi khoản trả thẻ ¥51,900'), 'Ngày 28/12: tự ghi khoản trả thẻ ¥51,900');
  await page.locator('.wcard[data-acc="a-card"]').click();
  await settle();
  ok((await text('.sheet-stmt .stmt-tab.on')).includes('Kỳ 1/2027'), 'Sau khi trả, sao kê mở kỳ tiếp theo');
  await top().locator('.stmt-tab[data-month="2026-12"]').click();
  await settle();
  ok((await text('.sheet-stmt .stmt-badge')) === 'Đã thanh toán' && (await text('.sheet-stmt .stmt-pay')).includes('¥51,900'), 'Kỳ 12/2026: đã thanh toán, có dòng "Đã trừ"');
  await shot('17-statement-paid');
  await page.reload({ waitUntil: 'networkidle' });
  await settle();
  const payments = await page.evaluate(() => new Promise((res) => {
    const rq = indexedDB.open('vi-yen');
    rq.onsuccess = () => { const g = rq.result.transaction('transactions').objectStore('transactions').getAll(); g.onsuccess = () => res(g.result.filter((t) => t.stmt).length); };
  }));
  ok(payments === 1, `Mở lại không ghi trùng khoản trả thẻ (${payments})`);
  // Trả lại dữ liệu và ngày ban đầu cho các bước sau
  await page.clock.setFixedTime(new Date('2026-12-09T10:00:00+09:00'));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await settle();
  await page.locator('.tab[data-tab="settings"]').click();
  await settle();
  [fc] = await Promise.all([page.waitForEvent('filechooser'), page.locator('[data-act="restore"]').click()]);
  await fc.setFiles(backupPath);
  await page.waitForTimeout(400);
  await page.locator('.alert-btn[data-v="1"]').click();
  await settle();
  await page.locator('.tab[data-tab="overview"]').click();
  await settle();
  ok((await heroValue()) === allow1 - 2300 && (await page.locator('.card-pay').count()) === 0, 'Khôi phục lại → về số liệu ban đầu');

  console.log('15. Giao diện tối');
  await page.locator('.tab[data-tab="settings"]').click();
  await settle();
  await page.locator('[data-theme-opt="dark"]').click();
  await settle();
  ok((await page.evaluate(() => getComputedStyle(document.body).backgroundColor)) === 'rgb(0, 0, 0)', 'Nền tối');
  await page.locator('[data-act="plan"]').click();
  await settle();
  ok((await page.locator('.sheet-wrap').count()) === 1, 'Sau khi chọn giao diện Tối, các mục khác trong Cài đặt vẫn bấm được');
  await top().locator('.sheet-close').click();
  await settle();
  await page.locator('.tab[data-tab="overview"]').click();
  await settle();
  await shot('11-overview-dark');
  await page.locator('#fab').click();
  await settle();
  await typeAmount('980');
  await shot('12-add-dark');
  await top().locator('.sheet-close').click();
  await settle();
  await page.locator('.tab[data-tab="stats"]').click();
  await settle();
  await shot('13-stats-dark');
  await page.locator('.tab[data-tab="settings"]').click();
  await settle();
  await shot('14-settings-dark');
  await page.locator('[data-theme-opt="light"]').click();
  await settle();
  await shot('15-settings-light');

  console.log('16. Ngoại tuyến & lưu trữ bền vững');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload({ waitUntil: 'networkidle' });
  ok(await page.evaluate(() => !!navigator.serviceWorker.controller), 'Service worker đang kiểm soát trang');
  await ctx.setOffline(true);
  await page.goto(BASE, { waitUntil: 'load' }); // như khi mở từ màn hình chính
  await settle();
  ok(await page.locator('#view-overview .hero').isVisible(), 'Mở được khi mất mạng');
  ok((await heroValue()) === allow1 - 2300, 'Dữ liệu còn nguyên sau khi tải lại (IndexedDB)');
  await ctx.setOffline(false);

  console.log('16b. Đến ngày 27: tự ghi tiền nhà');
  await page.clock.setFixedTime(new Date('2026-12-27T09:00:00+09:00'));
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await settle();
  ok((await text('.toast')).includes('Đã tự ghi 1 khoản định kỳ'), 'Thông báo đã tự ghi khoản định kỳ');
  await page.locator('.tab[data-tab="transactions"]').click();
  await settle();
  ok((await page.locator('#view-transactions .tx-row', { hasText: 'Tiền nhà' }).count()) === 1, 'Giao dịch tiền nhà ¥70,000 đã được ghi');
  await page.reload({ waitUntil: 'networkidle' });
  await settle();
  ok((await page.locator('#view-transactions .tx-row', { hasText: 'Tiền nhà' }).count()) === 1, 'Mở lại không ghi trùng');
  await page.locator('.tab[data-tab="overview"]').click();
  await settle();
  const allow27 = Math.floor((200000 - 2300 - 70000) / 5);
  ok((await heroValue()) === allow27, `Ngày 27: hạn mức ${yen(allow27)}/ngày cho 5 ngày cuối`);

  console.log('17. Kiểm tra lỗi & kết nối ngoài');
  ok(errors.length === 0, `Không có lỗi JavaScript${errors.length ? ': ' + errors.join(' | ') : ''}`);
  ok(external.length === 0, `Không có yêu cầu mạng ra ngoài${external.length ? ': ' + external.join(', ') : ''}`);

  await browser.close();
  console.log(failures ? `\n${failures} kiểm tra THẤT BẠI` : '\nTất cả kiểm tra đều đạt');
  process.exit(failures ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
